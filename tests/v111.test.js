// 냥이네 마법의 레시피 v111 — 📖 포토카드 앨범(사진첩) · 오늘의 사진 추억 보상 · 수채화 공방 마감
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행)
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  PHOTO_ALBUM_META_VERSION, PHOTO_ALBUM_MAX_PHOTOS, PHOTO_MEMORY_REWARD, PHOTO_FRAME_LABELS,
  createDefaultPhotoAlbumMeta, sanitizePhotoAlbumMeta, ensurePhotoAlbumMeta, getPhotoAlbumMeta,
  isPhotoMemoryRewardClaimed, getPhotoDateKey, getPhotoMonthKeyFromDateKey, formatPhotoMonthLabel,
  formatPhotoTimeLabel, buildPhotoAlbumRecord, createPhotoAlbumId,
  sortPhotosNewestFirst, groupPhotosByMonth, filterPhotosByMonth, enforcePhotoAlbumLimit,
  claimDailyPhotoMemoryReward, createPhotoAlbumStore
} from '../js/photoAlbum.js';
import { createInitialState, sanitizeLoadedState, getEnergyRecoverIntervalSec } from '../js/storage.js';
import { getIncomePerSec, getMaxEnergy } from '../js/data.js';
import { getTotalFacilityLevels, upgradeFacility } from '../js/facilityUpgrade.js';
import { getAffectionXp, getAffectionLevel } from '../js/cozyLife.js';

function rec(id, createdAt, extra = {}) {
  return buildPhotoAlbumRecord({
    id, createdAt, dateKey: extra.dateKey, catIds: extra.catIds || ['mochi'],
    floorId: extra.floorId || 'kitchen', floorName: extra.floorName || '1층 부엌',
    frame: extra.frame || 'parchment', memo: extra.memo || '', thumb: 'data:image/jpeg;base64,AA', full: 'data:image/jpeg;base64,BB'
  });
}

// ===== 1) photoAlbumMeta 마이그레이션 · 오염 정제 =====
test('v111: 구세이브(photoAlbumMeta 없음)는 빈 앨범 기본값으로 안전 병합', () => {
  const legacy = createInitialState();
  delete legacy.photoAlbumMeta;
  const loaded = sanitizeLoadedState(legacy);
  assert.ok(loaded.photoAlbumMeta);
  assert.equal(loaded.photoAlbumMeta.version, PHOTO_ALBUM_META_VERSION);
  assert.equal(loaded.photoAlbumMeta.totalPhotos, 0);
  assert.equal(loaded.photoAlbumMeta.lastRewardDateKey, '');
  assert.equal(loaded.photoAlbumMeta.rewardCount, 0);
  // 새 게임 기본값에도 포함
  const fresh = createInitialState();
  assert.deepEqual(fresh.photoAlbumMeta, createDefaultPhotoAlbumMeta());
});

test('v111: 오염된 photoAlbumMeta 정제 — 음수/문자/잘못된 날짜/범위 초과 정리', () => {
  assert.deepEqual(sanitizePhotoAlbumMeta(null), createDefaultPhotoAlbumMeta());
  assert.deepEqual(sanitizePhotoAlbumMeta('broken'), createDefaultPhotoAlbumMeta());
  const dirty = sanitizePhotoAlbumMeta({ version: 99, totalPhotos: -5, lastRewardDateKey: '2026/12/25', rewardCount: 'abc' });
  assert.equal(dirty.version, PHOTO_ALBUM_META_VERSION);
  assert.equal(dirty.totalPhotos, 0);
  assert.equal(dirty.lastRewardDateKey, '');
  assert.equal(dirty.rewardCount, 0);
  const high = sanitizePhotoAlbumMeta({ totalPhotos: 999999, lastRewardDateKey: '2026-12-25', rewardCount: 1e9 });
  assert.equal(high.totalPhotos, 9999);
  assert.equal(high.lastRewardDateKey, '2026-12-25');
  assert.equal(high.rewardCount, 99999);
  const floaty = sanitizePhotoAlbumMeta({ totalPhotos: 12.8, rewardCount: 3.9 });
  assert.equal(floaty.totalPhotos, 12);
  assert.equal(floaty.rewardCount, 3);
  assert.equal(ensurePhotoAlbumMeta({}).version, PHOTO_ALBUM_META_VERSION);
});

// ===== 2) 오늘의 사진 추억 보상 (KST 1일 1회 · 호감도 연동) =====
test('v111: 오늘의 사진 추억 보상 — 첫 저장 1회만 ★20 · 🐾1,000 · 호감도 +3', () => {
  const state = createInitialState();
  state.ownedCats = ['mochi', 'oreo'];
  state.catAffection = { mochi: 0, oreo: 10 };
  state.stars = 100;
  state.jelly = 500;
  const beforeEarned = state.stats.totalJellyEarned;

  const res = claimDailyPhotoMemoryReward(state, { dateKey: '2026-12-25', now: 1798100000000, catIds: ['mochi', 'oreo', 'kong', 'mochi'] });
  assert.equal(res.ok, true);
  assert.equal(res.stars, PHOTO_MEMORY_REWARD.stars);
  assert.equal(res.jelly, PHOTO_MEMORY_REWARD.jelly);
  assert.equal(state.stars, 120);
  assert.equal(state.jelly, 1500);
  assert.equal(state.stats.totalJellyEarned, beforeEarned + 1000);
  assert.equal(state.photoAlbumMeta.lastRewardDateKey, '2026-12-25');
  assert.equal(state.photoAlbumMeta.rewardCount, 1);
  // 보유 고양이만 호감도 +3 (미보유 kong 제외, 중복 catId 1회만)
  assert.equal(getAffectionXp(state, 'mochi'), 3);
  assert.equal(getAffectionXp(state, 'oreo'), 13);
  assert.equal(state.catAffection.kong, undefined);
  assert.equal(res.catIds.length, 2);
  assert.equal(isPhotoMemoryRewardClaimed(state, '2026-12-25'), true);
  assert.equal(isPhotoMemoryRewardClaimed(state, '2026-12-26'), false);

  // 같은 날 중복 지급 차단
  const dup = claimDailyPhotoMemoryReward(state, { dateKey: '2026-12-25', catIds: ['mochi'] });
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'already');
  assert.equal(state.stars, 120);
  assert.equal(state.jelly, 1500);
  assert.equal(getAffectionXp(state, 'mochi'), 3);
  assert.equal(state.photoAlbumMeta.rewardCount, 1);
});

test('v111: 추억 보상은 KST 자정이 지나면 다시 지급되고 호감도 레벨업도 연동된다', () => {
  const state = createInitialState();
  state.catAffection = { mochi: 18 }; // Lv.2 문턱 20 — +3 이면 21 로 레벨업
  const first = claimDailyPhotoMemoryReward(state, { dateKey: '2026-12-25', catIds: ['mochi'] });
  assert.equal(first.ok, true);
  assert.equal(getAffectionXp(state, 'mochi'), 21);
  assert.equal(getAffectionLevel(state.catAffection.mochi), 2);
  assert.equal(first.leveledUp.includes('mochi'), true);

  const nextDay = claimDailyPhotoMemoryReward(state, { dateKey: '2026-12-26', catIds: ['mochi'] });
  assert.equal(nextDay.ok, true);
  assert.equal(state.photoAlbumMeta.lastRewardDateKey, '2026-12-26');
  assert.equal(state.photoAlbumMeta.rewardCount, 2);
  assert.equal(getAffectionXp(state, 'mochi'), 24);

  // now 기준 KST 날짜가 자동으로 쓰인다 (2026-12-25 00:30 KST)
  const auto = claimDailyPhotoMemoryReward(state, { now: Date.UTC(2026, 11, 24, 15, 30), catIds: [] });
  assert.equal(auto.ok, true);
  assert.equal(auto.dateKey, '2026-12-25');
  assert.equal(claimDailyPhotoMemoryReward(state, { now: Date.UTC(2026, 11, 24, 15, 31) }).ok, false);
});

// ===== 3) 앨범 레코드 · 월별 그룹화/필터 =====
test('v111: 사진 레코드는 KST 날짜·월·프레임·고양이 수를 정규화한다', () => {
  // 2026-12-24T15:30Z = 2026-12-25 00:30 KST
  const r = buildPhotoAlbumRecord({
    createdAt: Date.UTC(2026, 11, 24, 15, 30),
    floorId: 'study', floorName: '2층 독서실', frame: 'sakura',
    memo: '  오늘의   아늑한 독서실  ', catIds: ['mochi', 'oreo', 'mochi', 7, ''],
    weatherKey: 'clear', weatherIcon: '☀️', weatherLabel: '☀️ 맑음',
    thumb: 'data:thumb', full: 'data:full'
  });
  assert.equal(r.dateKey, '2026-12-25');
  assert.equal(r.monthKey, '2026-12');
  assert.equal(r.floorId, 'study');
  assert.equal(r.frame, 'sakura');
  assert.equal(r.memo, '오늘의 아늑한 독서실');
  assert.deepEqual(r.catIds, ['mochi', 'oreo']);
  assert.equal(r.catCount, 2);
  assert.equal(r.weatherLabel, '☀️ 맑음');
  assert.equal(r.width, 1080);
  assert.equal(r.height, 1350);
  // 잘못된 프레임/층은 기본값으로 안전 정리
  const fallback = buildPhotoAlbumRecord({ frame: 'unknown', floorId: '../bad id', catIds: 'x' });
  assert.equal(fallback.frame, 'parchment');
  assert.equal(fallback.floorId, 'badid');
  assert.deepEqual(fallback.catIds, []);
  assert.equal(PHOTO_FRAME_LABELS.parchment, '양피지 클래식');
  assert.ok(createPhotoAlbumId(1798100000000, 0.1234).startsWith('photo_1798100000000_'));
  assert.equal(getPhotoDateKey(Date.UTC(2026, 11, 24, 15, 30)), '2026-12-25');
  assert.equal(getPhotoMonthKeyFromDateKey('2026-12-25'), '2026-12');
  assert.equal(formatPhotoMonthLabel('2026-12'), '2026년 12월');
  assert.equal(formatPhotoMonthLabel('2026-01'), '2026년 1월');
  assert.equal(formatPhotoTimeLabel(Date.UTC(2026, 11, 24, 15, 30)), '00:30');
});

test('v111: 월별 스크랩북 그룹화·필터·최신순 정렬', () => {
  const photos = [
    rec('p_nov_a', Date.UTC(2026, 10, 3, 3, 0)),
    rec('p_dec_old', Date.UTC(2026, 11, 2, 3, 0)),
    rec('p_dec_new', Date.UTC(2026, 11, 24, 3, 0)),
    rec('p_jan', Date.UTC(2026, 0, 5, 3, 0), { dateKey: '2026-01-05' })
  ];
  const sorted = sortPhotosNewestFirst(photos);
  assert.deepEqual(sorted.map(p => p.id), ['p_dec_new', 'p_dec_old', 'p_nov_a', 'p_jan']);
  const groups = groupPhotosByMonth(photos);
  assert.deepEqual(groups.map(g => g.monthKey), ['2026-12', '2026-11', '2026-01']);
  assert.equal(groups[0].label, '2026년 12월');
  assert.equal(groups[0].items.length, 2);
  assert.deepEqual(groups[0].items.map(p => p.id), ['p_dec_new', 'p_dec_old']);
  assert.equal(filterPhotosByMonth(photos, 'all').length, 4);
  assert.deepEqual(filterPhotosByMonth(photos, '2026-12').map(p => p.id), ['p_dec_new', 'p_dec_old']);
  assert.deepEqual(filterPhotosByMonth(photos, '2025-01'), []);
});

test('v111: 최대 저장 장수 상한 — 최신순으로 자르고 오래된 사진부터 정리 대상', () => {
  const photos = [];
  for (let i = 0; i < 6; i++) photos.push(rec(`p${i}`, 1798100000000 + i * 1000));
  const { kept, removed } = enforcePhotoAlbumLimit(photos, 3);
  assert.deepEqual(kept.map(p => p.id), ['p5', 'p4', 'p3']);
  assert.deepEqual(removed.map(p => p.id), ['p2', 'p1', 'p0']);
  assert.equal(enforcePhotoAlbumLimit(photos, 10).removed.length, 0);
  assert.equal(enforcePhotoAlbumLimit(photos, 0).kept.length, 1); // 최소 1장은 남긴다
  const over = enforcePhotoAlbumLimit(photos, PHOTO_ALBUM_MAX_PHOTOS);
  assert.equal(over.removed.length, 0);
});

// ===== 4) 저장소: 메모리 폴백 · 상한 자동 정리 · 삭제 =====
test('v111: IndexedDB 불가 환경은 메모리 폴백으로 저장·조회·삭제가 크래시 없이 동작', async () => {
  const store = createPhotoAlbumStore({ memoryOnly: true });
  assert.equal(store.isMemoryMode(), true);
  await store.clear();
  const added = await store.add(rec('m1', 1798100000000));
  assert.equal(added.total, 1);
  assert.equal(added.record.id, 'm1');
  await store.add(rec('m2', 1798100001000));
  const list = await store.list();
  assert.deepEqual(list.map(p => p.id), ['m2', 'm1']);
  assert.equal((await store.get('m1')).id, 'm1');
  assert.equal(await store.get('nope'), null);
  assert.equal(await store.remove('m1'), true);
  assert.deepEqual((await store.list()).map(p => p.id), ['m2']);
});

test('v111: 저장소 상한(max)을 넘으면 오래된 사진을 자동 정리하고 최신 사진은 남긴다', async () => {
  const store = createPhotoAlbumStore({ memoryOnly: true });
  await store.clear();
  for (let i = 0; i < 5; i++) await store.add(rec(`c${i}`, 1798100000000 + i * 1000), { max: 3 });
  const list = await store.list();
  assert.deepEqual(list.map(p => p.id), ['c4', 'c3', 'c2']);
  const res = await store.add(rec('c5', 1798100006000), { max: 3 });
  assert.deepEqual(res.removedIds, ['c2']);
  assert.equal(res.total, 3);
  assert.deepEqual((await store.list()).map(p => p.id), ['c5', 'c4', 'c3']);
});

test('v111: 기본 사진첩 저장소(IndexedDB 또는 폴백)에 저장·목록·삭제·비우기 왕복', async () => {
  const store = createPhotoAlbumStore();
  await store.clear();
  await store.add(rec('d1', 1798100000000, { dateKey: '2026-12-25' }));
  await store.add(rec('d2', 1798100001000, { dateKey: '2026-12-25' }));
  const list = await store.list();
  assert.equal(list.length >= 2, true);
  assert.equal(list[0].id, 'd2');
  assert.equal(await store.remove('d1'), true);
  const after = await store.list();
  assert.equal(after.some(p => p.id === 'd1'), false);
  await store.clear();
  assert.equal((await store.list()).length, 0);
});

// ===== 5) 기존 v109·v110 연동 영향 없음 =====
test('v111: v110 시설 레벨·v109 호감도/일일 상태가 photoAlbumMeta 추가 후에도 그대로 보존된다', () => {
  const save = createInitialState();
  save.jelly = 500000;
  assert.equal(upgradeFacility(save, 'cauldron').ok, true);
  assert.equal(upgradeFacility(save, 'sharehouse').ok, true);
  save.catAffection = { mochi: 60, oreo: 20 };
  save.stars = 70;
  delete save.photoAlbumMeta;

  const loaded = sanitizeLoadedState(JSON.parse(JSON.stringify(save)));
  assert.equal(loaded.facilityLevels.levels.cauldron, 2);
  assert.equal(loaded.facilityLevels.levels.sharehouse, 2);
  assert.equal(getTotalFacilityLevels(loaded), 9);
  assert.equal(loaded.catAffection.mochi, 60);
  assert.equal(loaded.catAffection.oreo, 20);
  assert.equal(loaded.stars, 70);
  assert.equal(loaded.photoAlbumMeta.lastRewardDateKey, '');
  assert.ok(loaded.dailyFavRequest && loaded.weatherGuest);
});

test('v111: 추억 보상을 받아도 시설 레벨·회복 주기·수익 계산은 깨지지 않는다', () => {
  const state = createInitialState();
  state.facilityLevels = { version: 1, levels: { cauldron: 3, sharehouse: 3, arcade: 2, zone_lab: 1, zone_tent: 1, zone_karaoke: 1, zone_arcade: 1 }, totalUpgrades: 4, totalJellySpent: 5000, lastUpgradedAt: 0 };
  const rateBefore = getIncomePerSec(state);
  const maxE = getMaxEnergy(state);
  const recInterval = getEnergyRecoverIntervalSec(state);
  const flSnapshot = JSON.parse(JSON.stringify(state.facilityLevels));

  const res = claimDailyPhotoMemoryReward(state, { dateKey: '2026-12-25', catIds: ['mochi'] });
  assert.equal(res.ok, true);
  assert.equal(getIncomePerSec(state), rateBefore); // Lv.1 호감도(0→3)는 CPS 배수를 바꾸지 않는다
  assert.equal(getMaxEnergy(state), maxE);
  assert.equal(getEnergyRecoverIntervalSec(state), recInterval);
  assert.deepEqual(state.facilityLevels, flSnapshot);
  assert.equal(getAffectionXp(state, 'mochi'), 3);
});
