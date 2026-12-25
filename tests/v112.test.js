// 냥이네 마법의 레시피 v112 — ✨ 시즌 패스「계절 별빛 여정」피날레
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행 · 고정 시각 2026-12-24 03:20 KST)
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  SEASON_PASS_VERSION, SEASON_TIER_COUNT, SEASON_TIER_THRESHOLDS, SEASON_POINTS,
  SEASON_FRAME_ID, SEASON_FRAME_LABEL,
  createDefaultSeasonPass, sanitizeSeasonPass, ensureSeasonPassState,
  getSeasonForDateKey, getSeasonDescriptor, getSeasonDaysLeft, getSeasonRewards,
  getSeasonAchievedTiers, getSeasonLevel, addSeasonPoints, syncSeasonPassFromState,
  claimSeasonTierReward, claimAllSeasonRewards, getClaimableSeasonTierCount, getSeasonPassStatus,
  getUnlockedSeasonFrameIds, isSeasonFrameUnlocked, getActiveSeasonTitle, describeSeasonReward
} from '../js/seasonPass.js';
import { createInitialState, sanitizeLoadedState } from '../js/storage.js';
import { getIncomePerSec, getMaxEnergy, CATS, SNACKS } from '../js/data.js';
import {
  ensureDailyFavRequest, completeDailyFavRequest, claimWeatherGuest, getAffectionXp
} from '../js/cozyLife.js';
import { upgradeFacility } from '../js/facilityUpgrade.js';
import { claimDailyPhotoMemoryReward } from '../js/photoAlbum.js';
import { PHOTO_CARD_FRAMES, renderPhotoCardModal } from '../js/photoCard.js';
import {
  renderSeasonPassBanner, renderSeasonPassModal, renderChristmasSeasonPassButton, summarizeSeasonClaimResult
} from '../js/views/seasonPassView.js';
import { renderAlbumView } from '../js/views/albumView.js';
import { renderChristmasModal } from '../js/views/worldMapView.js';

// KST 기준 시각 (UTC+9)
const T_BEFORE_MINI = Date.UTC(2026, 11, 23, 14, 59); // 2026-12-23 23:59 KST — 🎄 겨울 별빛 여정(12월)
const T_MINI = Date.UTC(2026, 11, 24, 3, 20);        // 2026-12-24 12:20 KST — 미니 시즌 첫날
const T_MINI_DAY2 = Date.UTC(2026, 11, 25, 3, 20);    // 2026-12-25 12:20 KST — D-6
const T_NEW_YEAR = Date.UTC(2026, 11, 31, 15, 0);     // 2027-01-01 00:00 KST — ❄️ 눈꽃 여정 시작

// ===== 1) 구세이브 마이그레이션 · 오염 정제 =====
test('v112: 구세이브(seasonPass 없음)는 현재 시즌 기본값으로 안전 병합', () => {
  const legacy = createInitialState();
  delete legacy.seasonPass;
  const loaded = sanitizeLoadedState(legacy);
  assert.ok(loaded.seasonPass);
  assert.equal(loaded.seasonPass.version, SEASON_PASS_VERSION);
  assert.equal(loaded.seasonPass.seasonId, 'winter_mini_2026'); // 테스트 고정 시각 2026-12-24 KST
  assert.equal(loaded.seasonPass.points, 0);
  assert.deepEqual(loaded.seasonPass.claimedTiers, []);
  assert.deepEqual(loaded.seasonPass.unlockedTitles, []);
  assert.deepEqual(loaded.seasonPass.unlockedFrames, []);
  assert.equal(loaded.seasonPass.lastSeenCounters.facilityUpgrades, 0);
  // 새 게임 기본값에도 현재 시즌으로 포함
  const fresh = createInitialState();
  assert.deepEqual(fresh.seasonPass, createDefaultSeasonPass());
  assert.equal(fresh.seasonPass.seasonId, 'winter_mini_2026');
});

test('v112: 오염된 seasonPass 정제 — 범위 밖 수치·잘못된 시즌/단계/칭호/카운터 정리', () => {
  assert.equal(sanitizeSeasonPass(null).seasonId, 'winter_mini_2026');
  assert.equal(sanitizeSeasonPass('broken').points, 0);
  assert.equal(sanitizeSeasonPass([]).points, 0);

  const dirty = sanitizeSeasonPass({
    seasonId: 'hack_season', points: -50, totalPointsAllTime: 'abc',
    claimedTiers: [0, 1, 1, 11, '3', 2.7, null],
    unlockedTitles: [
      { id: '', name: 'x' },
      { id: 't1', name: '칭호', icon: '🎖️', seasonId: 'winter_mini_2026' },
      'str',
      { id: 't1', name: '중복' }
    ],
    unlockedFrames: [{ id: 'star light!', label: '액자' }, { id: '' }],
    countedSources: [' a|1 ', '', 5, 'a|1', null],
    dailyCounters: { 'bad-date': { x: 1 }, '2026-12-24': { attendance: 2, neg: -1, str: 'many' } },
    lastSeenCounters: { facilityUpgrades: -3, photoRewards: 99999999 },
    seasonHistory: [{ seasonId: 'bad' }, { seasonId: 'autumn_2026', points: 100, claimedTiers: [1, 99] }]
  }, T_MINI);

  assert.equal(dirty.seasonId, 'winter_mini_2026'); // 알 수 없는 시즌 ID → 현재 시즌으로
  assert.equal(dirty.points, 0);
  assert.equal(dirty.totalPointsAllTime, 0);
  assert.deepEqual(dirty.claimedTiers, [1, 2, 3]);
  assert.equal(dirty.unlockedTitles.length, 1);
  assert.equal(dirty.unlockedTitles[0].id, 't1');
  assert.equal(dirty.unlockedTitles[0].name, '칭호');
  assert.equal(dirty.unlockedFrames.length, 1);
  assert.equal(dirty.unlockedFrames[0].id, 'starlight');
  assert.equal(dirty.unlockedFrames[0].label, '액자');
  assert.deepEqual(dirty.countedSources, ['a|1']);
  assert.deepEqual(dirty.dailyCounters, { '2026-12-24': { attendance: 2 } });
  assert.equal(dirty.lastSeenCounters.facilityUpgrades, 0);
  assert.equal(dirty.lastSeenCounters.photoRewards, 100000);
  assert.equal(dirty.seasonHistory.length, 1);
  assert.equal(dirty.seasonHistory[0].seasonId, 'autumn_2026');
  assert.deepEqual(dirty.seasonHistory[0].claimedTiers, [1]);
});

// ===== 2) 시즌 판별 · 자동 전환 =====
test('v112: 시즌 판별 — 12/24~31 겨울 별빛 미니 시즌과 계절 전환(눈꽃·벚꽃·여름 별빛·단풍·겨울 별빛)', () => {
  assert.equal(getSeasonDescriptor(T_BEFORE_MINI).id, 'winter_2026');
  assert.ok(getSeasonDescriptor(T_BEFORE_MINI).name.includes('겨울 별빛 여정'));

  const mini = getSeasonDescriptor(T_MINI);
  assert.equal(mini.id, 'winter_mini_2026');
  assert.equal(mini.type, 'mini');
  assert.ok(mini.name.includes('겨울 별빛 미니 시즌'));
  assert.equal(mini.startDate, '2026-12-24');
  assert.equal(mini.endDate, '2026-12-31');
  assert.equal(getSeasonDaysLeft(mini, T_MINI).daysLeft, 7); // 12/24 → 12/31
  assert.equal(getSeasonDaysLeft(getSeasonDescriptor(T_MINI_DAY2), T_MINI_DAY2).ddayLabel, 'D-6'); // 12/25 → D-6
  assert.equal(getSeasonDaysLeft(mini, T_MINI).totalDays, 8);
  assert.equal(getSeasonDaysLeft(mini, Date.UTC(2026, 11, 30, 15, 0)).ddayLabel, 'D-DAY'); // 12/31 00:00 KST

  // 2027-01-01 00:00 KST → ❄️ 눈꽃 여정 (1~2월)
  const snow = getSeasonDescriptor(T_NEW_YEAR);
  assert.equal(snow.id, 'snow_2027');
  assert.ok(snow.name.includes('눈꽃 여정'));
  assert.equal(snow.startDate, '2027-01-01');
  assert.equal(snow.endDate, '2027-02-28');
  assert.equal(getSeasonDescriptor(Date.UTC(2027, 1, 28, 14, 59)).id, 'snow_2027'); // 2/28 23:59 KST
  assert.equal(getSeasonDescriptor(Date.UTC(2027, 1, 28, 15, 0)).id, 'blossom_2027'); // 3/1 00:00 KST
  assert.ok(getSeasonDescriptor(Date.UTC(2027, 2, 2, 3, 0)).name.includes('벚꽃 여정')); // 3~5월
  assert.equal(getSeasonDescriptor(Date.UTC(2027, 4, 31, 14, 59)).id, 'blossom_2027');
  assert.equal(getSeasonDescriptor(Date.UTC(2027, 4, 31, 15, 0)).id, 'summer_2027'); // 6/1 00:00 KST
  assert.ok(getSeasonDescriptor(Date.UTC(2027, 6, 1, 3, 0)).name.includes('여름 별빛 여정')); // 6~8월
  assert.equal(getSeasonDescriptor(Date.UTC(2027, 7, 31, 15, 0)).id, 'autumn_2027'); // 9/1 00:00 KST
  assert.ok(getSeasonDescriptor(Date.UTC(2027, 9, 1, 3, 0)).name.includes('단풍 여정')); // 9~11월
  assert.equal(getSeasonDescriptor(Date.UTC(2027, 10, 30, 15, 0)).id, 'winter_2027'); // 12/1 00:00 KST
  assert.ok(getSeasonDescriptor(Date.UTC(2027, 10, 30, 15, 0)).name.includes('겨울 별빛 여정'));
  // 윤년 2월 29일까지
  assert.equal(getSeasonDescriptor(Date.UTC(2028, 1, 28, 15, 0)).endDate, '2028-02-29');
  // 날짜 키 직접 주입
  assert.equal(getSeasonForDateKey('2026-12-31').id, 'winter_mini_2026');
  assert.equal(getSeasonForDateKey('2027-01-01').id, 'snow_2027');
});

test('v112: 시즌 변경 시 진행도는 초기화되고 받은 칭호·프레임·누적 기록은 보존된다', () => {
  const state = createInitialState();
  for (let i = 0; i < 3; i++) addSeasonPoints(state, 250, 'testPoints', { now: T_MINI, uniqueKey: `testPoints|${i}` });
  assert.equal(getSeasonPassStatus(state, T_MINI).points, 750);
  assert.equal(claimSeasonTierReward(state, 8, T_MINI).ok, true);
  const grand = claimSeasonTierReward(state, 10, T_MINI);
  assert.equal(grand.ok, true);
  assert.equal(state.seasonPass.unlockedTitles.length, 2);
  assert.equal(isSeasonFrameUnlocked(state, SEASON_FRAME_ID), true);

  // 2027-01-01 00:00 KST — ❄️ 눈꽃 여정으로 자동 전환
  const rolled = ensureSeasonPassState(state, T_NEW_YEAR);
  assert.equal(rolled.seasonId, 'snow_2027');
  assert.equal(rolled.points, 0);
  assert.deepEqual(rolled.claimedTiers, []);
  assert.deepEqual(rolled.countedSources, []);
  assert.deepEqual(rolled.dailyCounters, {});
  assert.equal(rolled.unlockedTitles.length, 2);
  assert.ok(rolled.unlockedTitles.some(t => t.name === '별빛 겨울 여행자'));
  assert.equal(rolled.unlockedFrames.length, 1);
  assert.equal(rolled.unlockedFrames[0].id, SEASON_FRAME_ID);
  assert.equal(rolled.totalPointsAllTime, 750);
  assert.equal(rolled.seasonHistory[0].seasonId, 'winter_mini_2026');
  assert.equal(rolled.seasonHistory[0].points, 750);

  // 새 시즌 보상은 새 시즌 이름/칭호로 만들어진다
  const snowRewards = getSeasonRewards(getSeasonDescriptor(T_NEW_YEAR));
  assert.ok(snowRewards[7].name.includes('눈꽃 여행자'));
  assert.equal(snowRewards[7].rewards.title.id, 'title_snow_2027_traveler');
  assert.notEqual(snowRewards[7].rewards.title.id, grand.titles[0].id);
  // 새 시즌 포인트는 새 진행도에 적립
  addSeasonPoints(state, 30, 'attendance', { now: T_NEW_YEAR, maxPerDay: 1 });
  assert.equal(state.seasonPass.points, 30);
  assert.equal(state.seasonPass.seasonId, 'snow_2027');
});

// ===== 3) 포인트 적립 · 단계 계산 =====
test('v112: 시즌 포인트 적립 — 단계 임계값(누적 30→750) · 레벨 계산 · 중복/하루 상한 차단', () => {
  assert.deepEqual([...SEASON_TIER_THRESHOLDS], [30, 70, 120, 180, 250, 330, 420, 520, 630, 750]);
  assert.equal(SEASON_TIER_COUNT, 10);
  // v113: 하루 100pt 내외 페이스로 적립량 조정
  assert.equal(SEASON_POINTS.favRequest, 8);
  assert.equal(SEASON_POINTS.weatherGuest, 5);
  assert.equal(SEASON_POINTS.facilityUpgrade, 5);
  assert.equal(SEASON_POINTS.photoMemory, 5);
  assert.equal(SEASON_POINTS.attendance, 10);
  assert.equal(SEASON_POINTS.boardQuest, 5);
  assert.equal(SEASON_POINTS.boardAllClear, 8);
  assert.equal(getSeasonAchievedTiers(0), 0);
  assert.equal(getSeasonAchievedTiers(29), 0);
  assert.equal(getSeasonAchievedTiers(30), 1);
  assert.equal(getSeasonAchievedTiers(750), 10);
  assert.equal(getSeasonAchievedTiers(99999), 10);
  assert.equal(getSeasonLevel(0), 1);
  assert.equal(getSeasonLevel(30), 2);
  assert.equal(getSeasonLevel(520), 9);
  assert.equal(getSeasonLevel(750), 10);

  const state = createInitialState();
  const r1 = addSeasonPoints(state, 30, 'attendance', { now: T_MINI, maxPerDay: 1 });
  assert.equal(r1.ok, true);
  assert.equal(r1.added, 30);
  assert.equal(r1.level, 2);
  assert.equal(r1.tierUp, 1);
  assert.equal(state.seasonPass.points, 30);
  // 같은 날 같은 source 하루 상한(1회) 초과 → 차단
  const dup = addSeasonPoints(state, 30, 'attendance', { now: T_MINI + 3600 * 1000, maxPerDay: 1 });
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'daily-cap');
  // 다음 날(KST 자정 후)에는 다시 적립 가능
  const nextDay = addSeasonPoints(state, 30, 'attendance', { now: T_MINI_DAY2, maxPerDay: 1 });
  assert.equal(nextDay.ok, true);
  assert.equal(state.seasonPass.points, 60);

  // 시즌 1회 한정 source (countedSources) — 같은 uniqueKey 중복 차단
  const u1 = addSeasonPoints(state, 50, 'facilityUpgrade', { now: T_MINI, uniqueKey: 'facilityUpgrades|2' });
  assert.equal(u1.ok, true);
  const u2 = addSeasonPoints(state, 50, 'facilityUpgrade', { now: T_MINI, uniqueKey: 'facilityUpgrades|2' });
  assert.equal(u2.ok, false);
  assert.equal(u2.reason, 'duplicate');
  assert.equal(state.seasonPass.points, 110);

  // 0 이하/빈 source 는 적립하지 않는다
  assert.equal(addSeasonPoints(state, 0, 'x', { now: T_MINI }).ok, false);
  assert.equal(addSeasonPoints(state, -30, 'x', { now: T_MINI }).ok, false);
  assert.equal(addSeasonPoints(state, 10, '', { now: T_MINI }).ok, false);
  assert.equal(state.seasonPass.points, 110);

  const st = getSeasonPassStatus(state, T_MINI_DAY2);
  assert.equal(st.points, 110);
  assert.equal(st.tiersReached, 2); // 30, 70 도달
  assert.equal(st.level, 3);
  assert.equal(st.claimableCount, 2);
  assert.equal(st.overallPct, 15); // 110 / 750
  assert.equal(st.pointsToNext, 10); // 다음 120pt 까지
  assert.equal(st.tiers[0].claimable, true);
  assert.equal(st.tiers[2].claimable, false);
  assert.equal(st.tiers[3].earned, false);
});

// ===== 4) 보상 수령 · 모두 받기 =====
test('v112: 보상 수령 — 젤리·별·에너지·하트·호감도·칭호·프레임이 실제 state에 반영 · 잠김/중복 차단', () => {
  const state = createInitialState();
  state.ownedCats = ['mochi', 'oreo'];
  state.catAffection = { mochi: 0, oreo: 17 };
  state.jelly = 1000;
  state.stars = 100;
  state.energy = 10;
  state.hearts = 5;

  // 잠김 단계는 받을 수 없다
  const locked = claimSeasonTierReward(state, 1, T_MINI);
  assert.equal(locked.ok, false);
  assert.equal(locked.reason, 'locked');
  assert.equal(locked.need, 30);

  for (let i = 0; i < 3; i++) addSeasonPoints(state, 250, 'testPoints', { now: T_MINI, uniqueKey: `testPoints|${i}` });
  assert.equal(state.seasonPass.points, 750);

  const t1 = claimSeasonTierReward(state, 1, T_MINI);
  assert.equal(t1.ok, true);
  assert.equal(t1.jelly, 3000);
  assert.equal(state.jelly, 4000);
  assert.equal(state.stats.totalJellyEarned, 40 + 3000);
  // 중복 수령 차단
  const again = claimSeasonTierReward(state, 1, T_MINI);
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'claimed');
  assert.equal(state.jelly, 4000);

  const t2 = claimSeasonTierReward(state, 2, T_MINI);
  assert.equal(t2.stars, 15); // v113: 시즌 별 보상 30 → 15
  assert.equal(state.stars, 115);
  const t3 = claimSeasonTierReward(state, 3, T_MINI);
  assert.equal(t3.energy, 20);
  assert.equal(state.energy, 30);

  const t5 = claimSeasonTierReward(state, 5, T_MINI);
  assert.equal(t5.ok, true);
  assert.equal(t5.affection, 5);
  assert.equal(getAffectionXp(state, 'mochi'), 5);
  assert.equal(getAffectionXp(state, 'oreo'), 22); // 17 + 5 → Lv.2(문턱 20) 레벨업
  assert.ok(t5.leveledUpCats.includes('oreo'));

  const t8 = claimSeasonTierReward(state, 8, T_MINI);
  assert.equal(t8.titles.length, 1);
  assert.equal(t8.titles[0].name, '별빛 겨울 여행자');
  assert.ok(state.seasonPass.unlockedTitles.some(t => t.id === t8.titles[0].id && t.name === '별빛 겨울 여행자'));
  assert.equal(getActiveSeasonTitle(state).name, '별빛 겨울 여행자');
  assert.ok(describeSeasonReward(getSeasonRewards(getSeasonDescriptor(T_MINI))[7].rewards).includes('별빛 겨울 여행자'));

  const t10 = claimSeasonTierReward(state, 10, T_MINI);
  assert.equal(t10.ok, true);
  assert.equal(t10.stars, 50); // v113: 시즌 별 보상 100 → 50
  assert.equal(t10.frames.length, 1);
  assert.equal(t10.frames[0].id, SEASON_FRAME_ID);
  assert.equal(isSeasonFrameUnlocked(state, SEASON_FRAME_ID), true);
  assert.deepEqual(getUnlockedSeasonFrameIds(state), [SEASON_FRAME_ID]);
  assert.equal(t10.titles[0].name, '별빛 겨울 마스터');
  assert.deepEqual(state.seasonPass.claimedTiers, [1, 2, 3, 5, 8, 10]);
  // 아직 안 받은 4·6·7·9단계는 그대로 남아 있고, 모두 받기로 정리된다
  assert.equal(getSeasonPassStatus(state, T_MINI).claimableCount, 4);
  const rest = claimAllSeasonRewards(state, T_MINI);
  assert.equal(rest.ok, true);
  assert.deepEqual(rest.claimedTiers, [4, 6, 7, 9]);
  // v113: 9단계 하트 보상은 호감도 +5 로 전환 (하트 재화는 호감도 XP로 흡수)
  assert.equal(state.hearts, 5);
  assert.equal(getAffectionXp(state, 'mochi'), 10);
  assert.equal(getAffectionXp(state, 'oreo'), 27);
  assert.equal(getSeasonPassStatus(state, T_MINI).claimableCount, 0);
  assert.equal(claimSeasonTierReward(state, 99, T_MINI).ok, false);
});

test('v112: 모두 받기 — 지금 받을 수 있는 단계만 한 번에 수령하고 잠김 단계는 남긴다', () => {
  const state = createInitialState();
  state.jelly = 0;
  state.stars = 0;
  // 130pt → 1·2·3단계 수령 가능
  addSeasonPoints(state, 100, 'a', { now: T_MINI, once: true });
  addSeasonPoints(state, 30, 'b', { now: T_MINI, once: true });
  assert.equal(getSeasonPassStatus(state, T_MINI).claimableCount, 3);

  const res = claimAllSeasonRewards(state, T_MINI);
  assert.equal(res.ok, true);
  assert.equal(res.count, 3);
  assert.deepEqual(res.claimedTiers, [1, 2, 3]);
  assert.equal(res.jelly, 3000);
  assert.equal(res.stars, 15);
  assert.equal(res.energy, 20);
  assert.equal(state.jelly, 3000);
  assert.equal(state.stars, 15);
  assert.deepEqual(state.seasonPass.claimedTiers, [1, 2, 3]);

  // 받을 보상이 없으면 아무것도 하지 않는다
  const none = claimAllSeasonRewards(state, T_MINI);
  assert.equal(none.ok, false);
  assert.equal(none.reason, 'none');
  assert.equal(none.count, 0);

  // 190pt 까지 올리면 4단계만 새로 수령 가능
  addSeasonPoints(state, 60, 'c', { now: T_MINI, once: true });
  assert.equal(getClaimableSeasonTierCount(state, T_MINI), 1);
  const res2 = claimAllSeasonRewards(state, T_MINI);
  assert.equal(res2.count, 1);
  assert.deepEqual(res2.claimedTiers, [4]);
  assert.equal(state.jelly, 3000 + 6000);
});

// ===== 5) v109 · v110 · v111 연동 =====
test('v113: v109·v110·v111 연동 — 오늘의 부탁 +8 · 날씨 손님 +5 · 시설 강화 +5/회 · 사진 추억 +5', () => {
  const state = createInitialState();
  state.jelly = 500000;
  const dateKey = '2026-12-24';

  // v109 오늘의 부탁 완료
  ensureDailyFavRequest(state, dateKey, CATS, SNACKS);
  const req = state.dailyFavRequest;
  assert.ok(req && req.snackName);
  const snack = SNACKS.find(s => s.name === req.snackName);
  const fav = completeDailyFavRequest(state, snack, dateKey, { now: T_MINI });
  assert.equal(fav.ok, true);

  // v109 날씨 손님 수령
  const wg = claimWeatherGuest(state, { hasSnapshot: true, liveCond: 'clear', liveMood: 'day' }, dateKey, T_MINI, {});
  assert.equal(wg.ok, true);

  // v110 시설 강화 2회
  assert.equal(upgradeFacility(state, 'cauldron').ok, true);
  assert.equal(upgradeFacility(state, 'sharehouse').ok, true);
  assert.equal(state.facilityLevels.totalUpgrades, 2);

  // v111 오늘의 사진 추억 완성
  const photo = claimDailyPhotoMemoryReward(state, { dateKey, catIds: ['mochi'], now: T_MINI });
  assert.equal(photo.ok, true);

  const sync = syncSeasonPassFromState(state, T_MINI);
  assert.equal(sync.ok, true);
  assert.equal(sync.added, 8 + 5 + 5 * 2 + 5); // 28
  assert.equal(state.seasonPass.points, 28);
  assert.equal(getSeasonAchievedTiers(28), 0);
  assert.equal(getSeasonLevel(28), 1);
  assert.deepEqual(sync.events.map(e => e.source).sort(), ['facilityUpgrade', 'favRequest', 'photoMemory', 'weatherGuest']);
  assert.equal(state.seasonPass.countedSources.includes('favRequest|2026-12-24'), true);
  assert.equal(state.seasonPass.countedSources.includes('weatherGuest|2026-12-24'), true);

  // 같은 상태로 다시 동기화 → 중복 적립 0
  const again = syncSeasonPassFromState(state, T_MINI + 1000);
  assert.equal(again.added, 0);
  assert.equal(state.seasonPass.points, 28);

  // 시설 강화 1회 더 → 델타 +5만 적립
  assert.equal(upgradeFacility(state, 'arcade').ok, true);
  const sync2 = syncSeasonPassFromState(state, T_MINI + 2000);
  assert.equal(sync2.added, 5);
  assert.equal(state.seasonPass.points, 33);
  assert.equal(state.seasonPass.lastSeenCounters.facilityUpgrades, 3);
  assert.equal(state.seasonPass.lastSeenCounters.photoRewards, 1);

  // 다음 날 사진 추억 1회 더 → +5
  assert.equal(claimDailyPhotoMemoryReward(state, { dateKey: '2026-12-25', catIds: ['mochi'], now: T_MINI_DAY2 }).ok, true);
  const sync3 = syncSeasonPassFromState(state, T_MINI_DAY2);
  assert.equal(sync3.added, 5);
  assert.equal(state.seasonPass.points, 38);
  assert.equal(state.seasonPass.lastSeenCounters.photoRewards, 2);
});

test('v112: 저장 왕복 — 포인트·수령 단계·칭호·프레임·카운터가 새로고침(직렬화→정제) 후에도 유지', () => {
  const state = createInitialState();
  state.jelly = 500000;
  for (let i = 0; i < 3; i++) addSeasonPoints(state, 250, 'testPoints', { now: T_MINI, uniqueKey: `tp|${i}` });
  assert.equal(claimSeasonTierReward(state, 8, T_MINI).ok, true);
  assert.equal(claimSeasonTierReward(state, 10, T_MINI).ok, true);
  assert.equal(upgradeFacility(state, 'cauldron').ok, true);
  assert.equal(syncSeasonPassFromState(state, T_MINI).added, 5);

  const reloaded = sanitizeLoadedState(JSON.parse(JSON.stringify(state)));
  assert.equal(reloaded.seasonPass.seasonId, 'winter_mini_2026');
  assert.equal(reloaded.seasonPass.points, 755);
  assert.deepEqual(reloaded.seasonPass.claimedTiers, [8, 10]);
  assert.equal(reloaded.seasonPass.unlockedTitles.length, 2);
  assert.equal(reloaded.seasonPass.unlockedFrames.length, 1);
  assert.equal(reloaded.seasonPass.lastSeenCounters.facilityUpgrades, 1);
  assert.equal(isSeasonFrameUnlocked(reloaded, SEASON_FRAME_ID), true);
  // 새로고침 뒤 다시 동기화해도 중복 적립 없음
  assert.equal(syncSeasonPassFromState(reloaded, T_MINI + 500).added, 0);
  assert.equal(reloaded.seasonPass.points, 755);
});

// ===== 6) UI 렌더 =====
test('v112 UI 렌더: 일일 미션 시즌 패스 배너 · ! 배지 · 10단계 트랙 모달 · 연동 칩 · 크리스마스 트리 버튼 · 시즌 액자', () => {
  const state = createInitialState();
  state.ownedCats = ['mochi', 'oreo'];

  // 0pt: 잠김 상태 — ! 배지 없음
  const bannerLocked = renderSeasonPassBanner(state, { now: T_MINI });
  assert.ok(bannerLocked.includes('data-action="open-season-pass"'));
  assert.ok(bannerLocked.includes('시즌 패스 · 겨울 별빛 미니 시즌'));
  assert.ok(bannerLocked.includes('Lv.1 / 10'));
  assert.ok(bannerLocked.includes('sp-banner-bar'));
  assert.equal(bannerLocked.includes('sp-banner-badge'), false, '받을 보상이 없으면 ! 배지 없음');

  // 30pt → 1단계 수령 가능 → 빨간 ! 배지
  addSeasonPoints(state, 30, 'attendance', { now: T_MINI_DAY2, maxPerDay: 1 });
  const bannerReady = renderSeasonPassBanner(state, { now: T_MINI_DAY2 });
  assert.ok(bannerReady.includes('has-claim'));
  assert.ok(bannerReady.includes('sp-banner-badge'));
  assert.ok(bannerReady.includes('받을 시즌 보상 1개'));
  assert.ok(bannerReady.includes('D-6'));
  assert.ok(bannerReady.includes('Lv.2 / 10'));

  const modal = renderSeasonPassModal(state, { now: T_MINI_DAY2, fxTier: 1 });
  assert.ok(modal.includes('season-pass-modal'));
  assert.ok(modal.includes('겨울 별빛 미니 시즌'));
  assert.ok(modal.includes('Lv.2 <span>/ 10</span>'));
  assert.ok(modal.includes('data-action="claim-season-all"'));
  assert.ok(modal.includes('모두 받기 (1)'));
  assert.ok(modal.includes('오늘의 부탁 +8'));
  assert.ok(modal.includes('날씨 손님 +5'));
  assert.ok(modal.includes('시설 강화 +5'));
  assert.ok(modal.includes('사진 추억 +5'));
  assert.ok(modal.includes('출석 +10'));
  assert.ok(modal.includes('존 활동 +4'));
  for (let tier = 1; tier <= 10; tier++) {
    assert.ok(modal.includes(`data-sp-tier="${tier}"`), `tier ${tier}`);
  }
  assert.equal((modal.match(/data-action="claim-season-tier"/g) || []).length, 1); // 1단계만 받기 가능
  assert.ok(modal.includes('just-claimed'));
  assert.ok(modal.includes('Lv.8 칭호'));
  assert.ok(modal.includes(SEASON_FRAME_LABEL));

  // 모두 750pt 돌파 → 모두 받기 → 칭호·액자 배지 요약 + 게시판 랭크 배너 칩
  for (let i = 0; i < 2; i++) addSeasonPoints(state, 250, 'testPoints', { now: T_MINI_DAY2, uniqueKey: `tp|${i}` });
  addSeasonPoints(state, 250, 'testPoints2', { now: T_MINI_DAY2, uniqueKey: 'tp|9' });
  const all = claimAllSeasonRewards(state, T_MINI_DAY2);
  assert.equal(all.ok, true);
  assert.equal(all.count, 10);
  assert.equal(all.titles.length, 2);
  assert.equal(all.frames.length, 1);
  const summary = summarizeSeasonClaimResult(all);
  assert.ok(summary.includes('별빛 겨울 여행자'));
  assert.ok(summary.includes(SEASON_FRAME_LABEL));
  assert.ok(summary.includes('🐾'));

  const modal2 = renderSeasonPassModal(state, { now: T_MINI_DAY2 });
  assert.ok(modal2.includes('별빛 겨울 여행자'));
  assert.ok(modal2.includes('별빛 겨울 마스터'));
  assert.ok(modal2.includes(SEASON_FRAME_LABEL));
  assert.ok(modal2.includes('10 / 10 수령 완료'));
  assert.equal((modal2.match(/data-action="claim-season-tier"/g) || []).length, 0);
  assert.ok(modal2.includes('data-action="claim-season-all" disabled'));

  const dailyHtml = renderAlbumView({ state, albumSubTab: 'daily' });
  assert.ok(dailyHtml.includes('data-action="open-season-pass"'));
  assert.ok(dailyHtml.includes('시즌 패스 · 겨울 별빛 미니 시즌'));
  const stampsHtml = renderAlbumView({ state, albumSubTab: 'stamps' });
  assert.ok(stampsHtml.includes('rank-season-title'));
  assert.ok(stampsHtml.includes('별빛 겨울 마스터')); // 가장 최근에 해금한 시즌 칭호 배지

  const xmas = renderChristmasModal(state);
  assert.ok(xmas.includes('data-action="open-season-pass"'));
  assert.ok(xmas.includes('겨울 별빛 시즌 패스 보기'));
  assert.ok(renderChristmasSeasonPassButton(state, { now: T_MINI_DAY2 }).includes('Lv.10/10'));

  // 포토카드 시즌 액자: 해금 전 잠금 안내 · 해금 후 선택 가능
  const lockedModal = renderPhotoCardModal({ frame: 'parchment', unlockedFrames: [] });
  assert.equal(lockedModal.includes('data-frame="starlight"'), false);
  assert.ok(lockedModal.includes('photo-frame-lock-note'));
  assert.ok(lockedModal.includes('시즌 패스 Lv.10 보상'));
  assert.equal(lockedModal.includes('data-photo-frame="starlight"'), false);
  const unlockedModal = renderPhotoCardModal({ frame: 'starlight', unlockedFrames: [SEASON_FRAME_ID] });
  assert.ok(unlockedModal.includes('data-frame="starlight"'));
  assert.ok(unlockedModal.includes('photo-frame-row is-four'));
  assert.ok(unlockedModal.includes('data-photo-frame="starlight"'));
  assert.ok(PHOTO_CARD_FRAMES.some(f => f.id === 'starlight' && f.season));
});

// ===== 7) 기존 시스템 비파괴 =====
test('v112: 시즌 보상이 기존 v109~v111 상태·수익 계산을 깨지 않는다', () => {
  const state = createInitialState();
  state.ownedCats = ['mochi', 'oreo'];
  state.catAffection = { mochi: 0, oreo: 0 };
  state.facilityLevels = {
    version: 1,
    levels: { cauldron: 3, sharehouse: 3, arcade: 2, zone_lab: 1, zone_tent: 1, zone_karaoke: 1, zone_arcade: 1 },
    totalUpgrades: 4, totalJellySpent: 5000, lastUpgradedAt: 0
  };
  const rateBefore = getIncomePerSec(state);
  const maxE = getMaxEnergy(state);
  const flSnapshot = JSON.parse(JSON.stringify(state.facilityLevels));
  const photoSnapshot = JSON.parse(JSON.stringify(state.photoAlbumMeta));

  for (let i = 0; i < 3; i++) addSeasonPoints(state, 250, 'testPoints', { now: T_MINI, uniqueKey: `tp|${i}` });
  const res = claimAllSeasonRewards(state, T_MINI);
  assert.equal(res.ok, true);
  assert.equal(res.count, 10);

  // 호감도 +5 (Lv.1)는 CPS 배수를 바꾸지 않고, 시설/사진 상태는 그대로
  assert.equal(getIncomePerSec(state), rateBefore);
  assert.equal(getMaxEnergy(state), maxE);
  assert.deepEqual(state.facilityLevels, flSnapshot);
  assert.deepEqual(state.photoAlbumMeta, photoSnapshot);
  assert.equal(state.jelly, 40 + 3000 + 6000 + 10000 + 12000);
  assert.equal(state.stars, 8 + 15 + 25 + 50);
  assert.equal(state.hearts, 0); // v113: 하트 보상은 호감도로 흡수
  assert.equal(state.stats.totalJellyEarned, 40 + 31000);
});
