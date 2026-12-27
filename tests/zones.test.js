// 맵 확장 존 시스템 1단계 단위 테스트 (node --test tests/zones.test.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ZONES, TOTAL_WORLD_WIDTH, TOTAL_WORLD_HEIGHT, ZONE_PREVIEW_WIDTH,
  VILLAGE_X, VILLAGE_Y, ZONE_OVERLAP, WORLD_CORNERS,
  WORLD_RENDER_SCALE, WORLD_RENDER_WIDTH, WORLD_RENDER_HEIGHT,
  getZoneById, isZoneUnlocked, getNextLockedZone, canUnlockZone,
  getCameraBounds, getZonePreviewRect, clampCameraCenterToZones, getZoneIncomePerSec,
  getCatZoneId, sanitizeZoneState, createDefaultZoneState,
  getRoamZoneIds, getRoamAreaCount, getSeamMistCorners, SEAM_CORNER_ZONES
} from '../js/zones.js';
import { ROAM_CONNECTORS, isRoamWalkable, getRoamAreaAt, planRoamPath, getZoneWalkBounds } from '../js/worldCats.js';
import { getIncomePerSec } from '../js/data.js';
import { createInitialState, sanitizeLoadedState, importSaveCode, exportSaveCode } from '../js/storage.js';

const VALID_CATS = new Set(['mochi', 'oreo', 'kong', 'cloud', 'latte', 'snow', 'bori', 'peach']);

test('존 구성(v97): 마을 중앙 + 4방향 존이 280px 겹쳐 전체 4840x3220, 모서리 4타일', () => {
  assert.deepEqual(ZONES.map(z => z.id), ['village', 'lab', 'tent', 'karaoke', 'arcade']);
  assert.deepEqual(ZONES.map(z => z.dir), ['center', 'east', 'west', 'north', 'south']);
  assert.equal(ZONE_OVERLAP, 280);
  assert.equal(VILLAGE_X, 1520);
  assert.equal(VILLAGE_Y, 980);
  assert.equal(TOTAL_WORLD_WIDTH, 4840);
  assert.equal(TOTAL_WORLD_HEIGHT, 3220);
  const v = getZoneById('village');
  assert.deepEqual([v.x, v.y, v.width, v.height], [VILLAGE_X, VILLAGE_Y, 1800, 1260]);
  for (const zone of ZONES.slice(1)) {
    assert.equal(zone.width, 1800, zone.id); // 마을과 같은 크기
    assert.equal(zone.height, 1260, zone.id);
    assert.ok(zone.tabIcon?.endsWith('.webp'), `${zone.id} 탭 아이콘`);
    assert.ok(zone.mascot.img?.endsWith('.webp'), `${zone.id} 마스코트 이미지`);
    assert.ok(zone.bg?.endsWith('.webp'), `${zone.id} 배경`);
  }
  // 각 존이 마을과 해당 방향으로 ZONE_OVERLAP만큼 겹쳐 들어온다
  assert.equal(getZoneById('lab').x, v.x + v.width - ZONE_OVERLAP);
  assert.equal(getZoneById('tent').x + getZoneById('tent').width, v.x + ZONE_OVERLAP);
  assert.equal(getZoneById('karaoke').y + getZoneById('karaoke').height, v.y + ZONE_OVERLAP);
  assert.equal(getZoneById('arcade').y, v.y + v.height - ZONE_OVERLAP);
  // 네 모서리는 VILLAGE_X x VILLAGE_Y 타일로 빈틈없이 채워진다
  assert.deepEqual(WORLD_CORNERS.map(c => c.id), ['nw', 'ne', 'sw', 'se']);
  for (const c of WORLD_CORNERS) {
    assert.equal(c.width, VILLAGE_X, c.id);
    assert.equal(c.height, VILLAGE_Y, c.id);
  }
  assert.deepEqual([WORLD_CORNERS[0].x, WORLD_CORNERS[0].y], [0, 0]);
  assert.deepEqual([WORLD_CORNERS[3].x + WORLD_CORNERS[3].width, WORLD_CORNERS[3].y + WORLD_CORNERS[3].height], [TOTAL_WORLD_WIDTH, TOTAL_WORLD_HEIGHT]);
});

test('존 카탈로그: 신규 존마다 시설 3슬롯×2종, 꾸미기 2슬롯×2종, 마스코트, 고유 id', () => {
  const ids = new Set();
  for (const zone of ZONES.slice(1)) {
    assert.equal(zone.facilities.length, 3, zone.id);
    assert.equal(zone.decor.length, 2, zone.id);
    assert.ok(zone.mascot?.name, `${zone.id} 마스코트`);
    for (const slot of [...zone.facilities, ...zone.decor]) {
      assert.equal(slot.options.length, 2, `${zone.id}/${slot.id}`);
      for (const opt of slot.options) {
        assert.ok(!ids.has(opt.id), `중복 id ${opt.id}`);
        ids.add(opt.id);
        assert.ok(opt.jellyPerSec > 0);
        assert.ok(opt.img?.startsWith('assets/zones/icons/'), `${opt.id} 아이콘 이미지`);
        assert.ok((opt.costJelly || 0) + (opt.costStars || 0) > 0);
      }
      // 고급 옵션이 기본보다 비싸고 수익도 크다
      assert.ok(slot.options[1].jellyPerSec > slot.options[0].jellyPerSec);
    }
  }
});

test('해금 비용 곡선: 단계마다 젤리·별 모두 증가', () => {
  const costs = ZONES.slice(1).map(z => z.unlockCost);
  assert.deepEqual(costs, [
    { jelly: 2000, stars: 12 },
    { jelly: 8000, stars: 30 },
    { jelly: 25000, stars: 70 },
    { jelly: 70000, stars: 140 }
  ]);
});

test('canUnlockZone: 순서 강제, 비용 부족분 계산, 이미 열림/알 수 없음', () => {
  const rich = { jelly: 999999, stars: 999, unlockedZones: ['village'] };
  assert.equal(canUnlockZone(rich, 'lab').ok, true);
  // 돈이 많아도 순서를 건너뛸 수 없다
  const skip = canUnlockZone(rich, 'tent');
  assert.equal(skip.ok, false);
  assert.equal(skip.reason, 'order');
  assert.equal(skip.prevZoneId, 'lab');
  // 비용 부족
  const poor = canUnlockZone({ jelly: 1000, stars: 10, unlockedZones: ['village'] }, 'lab');
  assert.equal(poor.reason, 'cost');
  assert.equal(poor.missingJelly, 1000);
  assert.equal(poor.missingStars, 2);
  // 이미 열림 / 없는 존
  assert.equal(canUnlockZone(rich, 'village').reason, 'already');
  assert.equal(canUnlockZone({ ...rich, unlockedZones: ['village', 'lab'] }, 'lab').reason, 'already');
  assert.equal(canUnlockZone(rich, 'nope').reason, 'unknown');
});

test('카메라 경계: 오픈 존 + 다음 존 방향별 미리보기 560', () => {
  // 마을만: 동쪽 실험실 미리보기만큼만 동쪽으로 확장
  assert.deepEqual(getCameraBounds({ unlockedZones: ['village'] }),
    { minX: VILLAGE_X, minY: VILLAGE_Y, maxX: VILLAGE_X + 1800 + ZONE_PREVIEW_WIDTH, maxY: VILLAGE_Y + 1260 });
  // 실험실 오픈: 서쪽 캠핑장 미리보기까지 서쪽 확장
  const b2 = getCameraBounds({ unlockedZones: ['village', 'lab'] });
  assert.equal(b2.minX, VILLAGE_X - ZONE_PREVIEW_WIDTH);
  assert.equal(b2.maxX, TOTAL_WORLD_WIDTH);
  // 캠핑장까지 오픈: 북쪽 노래방 미리보기
  const b3 = getCameraBounds({ unlockedZones: ['village', 'lab', 'tent'] });
  assert.equal(b3.minX, 0);
  assert.equal(b3.minY, VILLAGE_Y - ZONE_PREVIEW_WIDTH);
  // 노래방까지 오픈: 남쪽 게임존 미리보기
  const b4 = getCameraBounds({ unlockedZones: ['village', 'lab', 'tent', 'karaoke'] });
  assert.equal(b4.minY, 0);
  assert.equal(b4.maxY, VILLAGE_Y + 1260 + ZONE_PREVIEW_WIDTH);
  const all = { unlockedZones: ['village', 'lab', 'tent', 'karaoke', 'arcade'] };
  assert.deepEqual(getCameraBounds(all), { minX: 0, minY: 0, maxX: TOTAL_WORLD_WIDTH, maxY: TOTAL_WORLD_HEIGHT });
  assert.equal(getNextLockedZone(all), null);
  assert.equal(getNextLockedZone({ unlockedZones: ['village', 'lab'] }).id, 'tent');
  // 미리보기 영역은 마을 맞닿은 쪽 560px
  assert.equal(getZonePreviewRect(getZoneById('tent')).maxX, VILLAGE_X);
  assert.equal(getZonePreviewRect(getZoneById('karaoke')).maxY, VILLAGE_Y);
  // 존 필드가 없는 구세이브 객체도 마을 기준으로 동작
  assert.equal(getCameraBounds({}).maxX, VILLAGE_X + 1800 + ZONE_PREVIEW_WIDTH);
  assert.equal(isZoneUnlocked({}, 'village'), true);
  assert.equal(isZoneUnlocked({}, 'lab'), false);
});

test('존 수익 합산: 열린 존 장착 시설·꾸미기만, 잠긴 존/미장착은 0', () => {
  const state = {
    unlockedZones: ['village', 'lab'],
    zoneItems: { lab: { flask: 'lab_flask_pro', herb: 'lab_herb_basic' }, tent: { tent: 'tent_tent_pro' } },
    zoneDecor: { lab: { wall: 'lab_wall_basic' } }
  };
  // 4.6 + 2.2 + 0.3 = 7.1 (tent는 잠겨 있어 제외)
  assert.equal(getZoneIncomePerSec(state), 7.1);
  assert.equal(getZoneIncomePerSec({}), 0);
  assert.equal(getZoneIncomePerSec(createDefaultZoneState()), 0);
});

test('getIncomePerSec 회귀: 존 없는 기존 세이브는 존 보너스 0, 시설 장착 시 정확히 가산', () => {
  const now = Date.now();
  const base = {
    ownedCats: ['mochi'],
    catExp: { mochi: 0 },
    catCostumes: { mochi: 'none' },
    catCare: { mochi: { lastFedAt: now, lastPetAt: now } },
    ownedFurniture: [],
    equippedByFloor: { kitchen: {}, study: {}, terrace: {} },
    unlockedFloors: ['kitchen']
  };
  const before = getIncomePerSec(base);
  assert.equal(getIncomePerSec({ ...base, ...createDefaultZoneState() }), before);
  const withZone = {
    ...base,
    unlockedZones: ['village', 'lab'],
    zoneItems: { lab: { flask: 'lab_flask_basic' } },
    zoneDecor: {}
  };
  assert.equal(getIncomePerSec(withZone), Number((before + 1.6).toFixed(1)));
});

test('sanitizeZoneState: 오염 데이터 정제 (순서 끊김·무효 아이템·무효 고양이 배치)', () => {
  const dirty = {
    unlockedZones: ['village', 'karaoke', 'lab', 'tent', 'hack-zone'],
    zoneItems: {
      lab: { flask: 'lab_flask_pro', herb: 'tent_tent_pro', bogus: 'lab_herb_basic' },
      arcade: { cabinet: 'arcade_cabinet_pro' },
      village: { flask: 'lab_flask_basic' }
    },
    zoneDecor: { lab: { wall: 'lab_wall_pro', floor: 'nope' } },
    zoneOwnedItems: { lab: ['lab_flask_basic', 'evil_item'] },
    zoneOwnedDecor: 'not-an-object',
    catZones: { mochi: 'lab', oreo: 'arcade', kong: 'village', ghost: 'lab', cloud: 42 }
  };
  const clean = sanitizeZoneState(dirty, VALID_CATS);
  // lab, tent까지 연속이라 karaoke도 유지되지만 arcade는 없음
  assert.deepEqual(clean.unlockedZones, ['village', 'lab', 'tent', 'karaoke']);
  assert.deepEqual(clean.zoneItems, { lab: { flask: 'lab_flask_pro' } });
  assert.deepEqual(clean.zoneDecor, { lab: { wall: 'lab_wall_pro' } });
  // 보유 목록: 유효 아이템 + 장착 아이템 자동 포함, 무효 제거
  assert.deepEqual(new Set(clean.zoneOwnedItems.lab), new Set(['lab_flask_basic', 'lab_flask_pro']));
  assert.deepEqual(clean.zoneOwnedDecor, { lab: ['lab_wall_pro'] });
  // 고양이 배치: 열린 존 + 유효 고양이만 (arcade 잠김, village 기본값, ghost 무효)
  assert.deepEqual(clean.catZones, { mochi: 'lab' });
});

test('sanitizeZoneState: 순서가 끊기면 뒤 존과 그 아이템·배치를 버린다', () => {
  const clean = sanitizeZoneState({
    unlockedZones: ['tent', 'karaoke'],
    zoneItems: { tent: { tent: 'tent_tent_basic' } },
    catZones: { mochi: 'tent' }
  }, VALID_CATS);
  assert.deepEqual(clean.unlockedZones, ['village']);
  assert.deepEqual(clean.zoneItems, {});
  assert.deepEqual(clean.catZones, {});
  assert.deepEqual(sanitizeZoneState(null), createDefaultZoneState());
  assert.deepEqual(sanitizeZoneState('junk'), createDefaultZoneState());
  assert.deepEqual(sanitizeZoneState({}), createDefaultZoneState());
});

test('getCatZoneId: 배치 존이 잠겨 있으면 마을로 폴백', () => {
  assert.equal(getCatZoneId({ unlockedZones: ['village', 'lab'], catZones: { mochi: 'lab' } }, 'mochi'), 'lab');
  assert.equal(getCatZoneId({ unlockedZones: ['village'], catZones: { mochi: 'lab' } }, 'mochi'), 'village');
  assert.equal(getCatZoneId({}, 'mochi'), 'village');
});

test('스토리지 마이그레이션: 구세이브(version 5)에 존 기본값 병합 + 기존 값 보존', () => {
  const oldSave = {
    version: 5,
    jelly: 12345,
    stars: 77,
    hearts: 9,
    energy: 33,
    ownedCats: ['mochi', 'oreo'],
    unlockedFloors: ['kitchen', 'study'],
    settings: { sound: false, nickname: '테스터' }
  };
  const state = sanitizeLoadedState(oldSave);
  assert.equal(state.version, 6);
  assert.equal(state.jelly, 12345);
  assert.equal(state.stars, 77);
  assert.deepEqual(state.ownedCats, ['mochi', 'oreo']);
  assert.deepEqual(state.unlockedFloors, ['kitchen', 'study']);
  assert.deepEqual(state.unlockedZones, ['village']);
  assert.deepEqual(state.zoneItems, {});
  assert.deepEqual(state.zoneDecor, {});
  assert.deepEqual(state.catZones, {});
});

test('스토리지 마이그레이션: 유효한 존 진행도는 보존, 오염분만 정제', () => {
  const state = sanitizeLoadedState({
    version: 6,
    jelly: 500,
    stars: 5,
    ownedCats: ['mochi', 'kong'],
    unlockedZones: ['village', 'lab', 'arcade'],
    zoneItems: { lab: { machine: 'lab_machine_pro' }, arcade: { claw: 'arcade_claw_pro' } },
    catZones: { kong: 'lab', mochi: 'arcade' }
  });
  assert.deepEqual(state.unlockedZones, ['village', 'lab']);
  assert.deepEqual(state.zoneItems, { lab: { machine: 'lab_machine_pro' } });
  assert.deepEqual(state.catZones, { kong: 'lab', podo: 'lab' }); // v93 존 고양이 자동 합류
  assert.ok(state.zoneOwnedItems.lab.includes('lab_machine_pro'));
});

test('신규 게임 초기 상태: version 6 + 존 기본값', () => {
  const state = createInitialState();
  assert.equal(state.version, 6);
  assert.deepEqual(state.unlockedZones, ['village']);
  assert.deepEqual(state.zoneItems, {});
  assert.deepEqual(state.catZones, {});
});

test('백업 코드 호환: 구버전 코드 가져오기 시 존 기본값, 새 코드 왕복 시 존 진행도 유지', () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  };
  try {
    const oldCode = exportSaveCode({ version: 5, jelly: 999, stars: 3, ownedCats: ['mochi'] });
    const importedOld = importSaveCode(oldCode);
    assert.equal(importedOld.jelly, 999);
    assert.deepEqual(importedOld.unlockedZones, ['village']);

    const progressed = createInitialState();
    progressed.unlockedZones = ['village', 'lab'];
    progressed.zoneItems = { lab: { flask: 'lab_flask_basic' } };
    progressed.catZones = { mochi: 'lab' };
    const importedNew = importSaveCode(exportSaveCode(progressed));
    assert.deepEqual(importedNew.unlockedZones, ['village', 'lab']);
    assert.deepEqual(importedNew.zoneItems, { lab: { flask: 'lab_flask_basic' } });
    assert.deepEqual(importedNew.catZones, { mochi: 'lab', podo: 'lab' }); // v93: 실험실 고양이 자동 합류
  } finally {
    delete globalThis.localStorage;
  }
});

test('존 좌표 헬퍼: getZoneById (v97~ 280px 겹침 배치 반영)', () => {
  assert.equal(getZoneById('lab').x, VILLAGE_X + 1800 - ZONE_OVERLAP);
  assert.equal(getZoneById('arcade').y + getZoneById('arcade').height, TOTAL_WORLD_HEIGHT);
  assert.equal(getZoneById('nope'), null);
});

import { ZONE_CAT_IDS, grantUnlockedZoneCats } from '../js/zones.js';
import { CATS } from '../js/data.js';

test('v93 존 고양이: 존별 1마리, 존 해금 시에만 지급, 기존 세이브 자동 지급', () => {
  assert.deepEqual(ZONE_CAT_IDS, { lab: 'podo', tent: 'soli', karaoke: 'melo', arcade: 'soda' });
  for (const [zoneId, catId] of Object.entries(ZONE_CAT_IDS)) {
    const cat = CATS.find(c => c.id === catId);
    assert.ok(cat, catId);
    assert.equal(cat.zoneId, zoneId);
    assert.ok(cat.floor && cat.spot && cat.quotes.length && cat.diaries.length, `${catId} 쉐어하우스 데이터`);
  }
  // 존이 잠겨 있으면 지급 없음
  const fresh = createInitialState();
  assert.deepEqual(grantUnlockedZoneCats(fresh), []);
  assert.ok(!fresh.ownedCats.includes('podo'));
  // 존 해금 시 지급 + 배치 존/의상/케어 초기화, 중복 지급 없음
  fresh.unlockedZones.push('lab');
  assert.deepEqual(grantUnlockedZoneCats(fresh), ['podo']);
  assert.ok(fresh.ownedCats.includes('podo'));
  assert.equal(fresh.catZones.podo, 'lab');
  assert.equal(fresh.catCostumes.podo, 'none');
  assert.deepEqual(grantUnlockedZoneCats(fresh), []);
  // 기존 세이브(존만 열려 있고 고양이 없음) 로드 시 자동 지급
  const loaded = sanitizeLoadedState({ ownedCats: ['mochi'], unlockedZones: ['village', 'lab', 'tent'] });
  assert.ok(loaded.ownedCats.includes('podo') && loaded.ownedCats.includes('soli'));
  assert.ok(!loaded.ownedCats.includes('melo'));
  // 잠긴 존 고양이가 세이브에 있어도 제거
  const hacked = sanitizeLoadedState({ ownedCats: ['mochi', 'soda'], unlockedZones: ['village'] });
  assert.ok(!hacked.ownedCats.includes('soda'));
  // 백업 코드 왕복 보존
  const code = exportSaveCode(loaded);
  const restored = importSaveCode(code);
  assert.ok(restored.ownedCats.includes('podo') && restored.ownedCats.includes('soli'));
});

import { HOUSE_FLOORS } from '../js/data.js';
import { POSE_CAT_IDS, getPoseImgPath, getPoseKeyFromSrc } from '../js/art/cats.js';
import fs from 'node:fs';
test('v94 존 고양이 포즈 + 4층 존 라운지', () => {
  for (const catId of Object.values(ZONE_CAT_IDS)) {
    assert.ok(POSE_CAT_IDS.includes(catId), catId);
    assert.equal(CATS.find(c => c.id === catId).floor, 'lounge');
    for (const pose of ['walk_a', 'walk_b', 'run', 'sleep', 'wink']) {
      const p = getPoseImgPath(catId, pose);
      assert.ok(fs.existsSync(new URL('../' + p.replace('./', ''), import.meta.url)), p);
    }
    assert.equal(getPoseKeyFromSrc(getPoseImgPath(catId, 'walk_a')), 'walkA');
    assert.equal(getPoseKeyFromSrc(getPoseImgPath(catId, 'walk_b')), 'walkB');
    assert.equal(getPoseKeyFromSrc(getPoseImgPath(catId, 'run')), 'run');
    assert.notEqual(getPoseImgPath(catId, 'walk_a'), getPoseImgPath(catId, 'walk_b'));
    assert.notEqual(getPoseImgPath(catId, 'run'), getPoseImgPath(catId, 'walk_a'));
  }
  const lounge = HOUSE_FLOORS.find(f => f.id === 'lounge');
  assert.deepEqual(lounge.cats, ['podo', 'soli', 'melo', 'soda', 'santany']);
  const loaded = sanitizeLoadedState({ ownedCats: ['mochi'], unlockedZones: ['village', 'lab'] });
  assert.ok(loaded.unlockedFloors.includes('lounge'));
  assert.ok(loaded.equippedByFloor.lounge.wallpaper);
  const restored = importSaveCode(exportSaveCode(loaded));
  assert.ok(restored.unlockedFloors.includes('lounge') && restored.ownedCats.includes('podo'));
  const fresh = createInitialState();
  assert.ok(!fresh.unlockedFloors.includes('lounge'));
});

test('v98 월드 합성 안전 크기: 논리 월드(4840x3220)를 0.84배로 합성해 가로·세로 모두 4096px 이하', () => {
  assert.equal(WORLD_RENDER_SCALE, 0.84);
  assert.ok(WORLD_RENDER_WIDTH <= 4096, `render width ${WORLD_RENDER_WIDTH}`);
  assert.ok(WORLD_RENDER_HEIGHT <= 4096, `render height ${WORLD_RENDER_HEIGHT}`);
  assert.ok(Math.abs(WORLD_RENDER_WIDTH - TOTAL_WORLD_WIDTH * WORLD_RENDER_SCALE) < 0.01);
  assert.ok(Math.abs(WORLD_RENDER_HEIGHT - TOTAL_WORLD_HEIGHT * WORLD_RENDER_SCALE) < 0.01);
  // 논리 좌표(카메라·고양이·존 배치)는 그대로 유지된다
  assert.equal(TOTAL_WORLD_WIDTH, 4840);
  assert.equal(TOTAL_WORLD_HEIGHT, 3220);
});

test('v97 카메라 모서리 락: 빈 모서리(북서 등)로는 중심이 들어가지 않고, 활성 존 합집합 안으로 당겨진다', () => {
  const all = { unlockedZones: ['village', 'lab', 'tent', 'karaoke', 'arcade'] };
  // 모서리 한가운데(0~1520 x 0~980)는 활성 존 밖 → 합집합 경계로 당겨진다 (여기서는 서쪽 캠핑장 윗변)
  const c = clampCameraCenterToZones(300, 300, all);
  assert.deepEqual(c, { x: 300, y: VILLAGE_Y });
  // 각 활성 존 안의 점은 그대로 유지
  const inside = clampCameraCenterToZones(VILLAGE_X + 900, VILLAGE_Y + 630, all);
  assert.deepEqual(inside, { x: VILLAGE_X + 900, y: VILLAGE_Y + 630 });
  const lab = clampCameraCenterToZones(getZoneById('lab').x + 900, getZoneById('lab').y + 630, all);
  assert.deepEqual(lab, { x: getZoneById('lab').x + 900, y: getZoneById('lab').y + 630 });
  // 마을만 열린 상태에서도 빈 모서리로 나가지 않는다
  const only = clampCameraCenterToZones(200, 200, { unlockedZones: ['village'] });
  assert.ok(only.x >= VILLAGE_X && only.y >= VILLAGE_Y);
  // 다음 잠긴 존 미리보기(동쪽 실험실) 안쪽은 허용 — 잠긴 존 해금 카드로 카메라가 갈 수 있어야 한다
  const prev = clampCameraCenterToZones(VILLAGE_X + 1800 + 280, VILLAGE_Y + 630, { unlockedZones: ['village'] });
  assert.equal(prev.x, VILLAGE_X + 1800 + 280);
  assert.equal(prev.y, VILLAGE_Y + 630);
  // 잠긴 존 미리보기 밖(더 동쪽)은 미리보기 끝으로 당겨진다
  const farPreview = clampCameraCenterToZones(VILLAGE_X + 1800 + 900, VILLAGE_Y + 630, { unlockedZones: ['village'] });
  assert.equal(farPreview.x, VILLAGE_X + 1800 + ZONE_PREVIEW_WIDTH);
});

test('v104 존 아이템 실배치: 모든 시설·꾸미기 옵션에 배치 좌표(place)·그림(art)이 있고 파일이 존재', () => {
  for (const zone of ZONES.slice(1)) {
    assert.ok(zone.mascotLane, `${zone.id} mascotLane`);
    const lane = zone.mascotLane;
    assert.ok(lane.x1 < lane.x2 && lane.y1 < lane.y2, zone.id);
    for (const slot of [...zone.facilities, ...zone.decor]) {
      assert.ok(slot.place && slot.place.x > 0 && slot.place.y > 0 && slot.place.w > 0, `${zone.id}/${slot.id} place`);
      assert.ok(slot.place.x >= 40 && slot.place.x <= 1760, `${zone.id}/${slot.id} place x`);
      assert.ok(slot.place.y >= 80 && slot.place.y <= 1240, `${zone.id}/${slot.id} place y`);
      for (const opt of slot.options) {
        assert.ok(opt.art && opt.art.endsWith('.webp'), `${opt.id} art`);
        assert.ok(fs.existsSync(new URL('../' + opt.art, import.meta.url)), opt.art);
      }
      // 같은 슬롯의 두 옵션은 서로 다른 그림
      assert.notEqual(slot.options[0].art, slot.options[1].art, `${zone.id}/${slot.id} art distinct`);
    }
  }
  // 마스코트 달리기 포즈 4종 파일 존재 (마을 고양이와 같은 5포즈 파이프라인)
  for (const key of ['lab', 'camp', 'karaoke', 'arcade']) {
    const p = `assets/zones/cats/poses/mascot-${key}_run.webp`;
    assert.ok(fs.existsSync(new URL('../' + p, import.meta.url)), p);
  }
});

test('v105 빈 무대 배경·적재적소 재배치: 모든 옵션의 실제 배치가 페더 안쪽 보이는 무대 안에 들어오고, 바닥 장식은 깔개(z=2)·예외 배치는 앵커가 유효하다', () => {
  // 존 배경은 가로 15.5%·세로 19% 코사인 페더가 구워져 있어, 그 안쪽(불투명 구간)에 배치해야 반투명 안개 위에 뜨지 않는다.
  const SAFE = { minX: 280, maxX: 1520, minY: 240, maxY: 1120 };
  for (const zone of ZONES.slice(1)) {
    for (const slot of [...zone.facilities, ...zone.decor]) {
      for (const opt of slot.options) {
        const p = opt.place ? { ...slot.place, ...opt.place } : slot.place;
        const w = p.w * (opt.artScale || 1);
        const half = w / 2;
        assert.ok(p.x >= SAFE.minX && p.x <= SAFE.maxX, `${zone.id}/${slot.id}/${opt.id} x=${p.x}`);
        assert.ok(p.y >= SAFE.minY && p.y <= SAFE.maxY, `${zone.id}/${slot.id}/${opt.id} y=${p.y}`);
        assert.ok(p.anchor === 'center' || p.x - half >= 180 && p.x + half <= 1620, `${zone.id}/${slot.id}/${opt.id} span`);
        assert.ok(fs.existsSync(new URL('../' + opt.art, import.meta.url)), opt.art);
      }
      if (slot.kind === 'floor') assert.equal(slot.place.z, 2, `${zone.id}/${slot.id} floor z=2`);
    }
  }
  // 빈 배경 4종 파일 존재 (둥근 모서리 페더 베이크된 zone-*.webp)
  for (const id of ['lab', 'tent', 'karaoke', 'arcade']) {
    const z = getZoneById(id);
    assert.ok(fs.existsSync(new URL('../' + z.bg, import.meta.url)), z.bg);
  }
  // 캠핑장 가랜드는 두 소나무 사이(중앙 앵커, 하늘 높이), 무대 미러볼은 옵션 예외 배치(무대 지붕 아래 매달림)
  const tentWall = getZoneById('tent').decor.find(d => d.id === 'wall');
  assert.equal(tentWall.place.anchor, 'center');
  assert.ok(tentWall.place.y < 650 && tentWall.place.w >= 800, 'camp garland span');
  const stagePro = getZoneById('karaoke').facilities.find(f => f.id === 'stage').options.find(o => o.id === 'karaoke_stage_pro');
  assert.ok(stagePro.place && stagePro.place.anchor === 'center' && stagePro.place.y < 600, 'disco ball hangs from roof');
});

// ── v106: 통합 자유 산책 · 내부 경계 안개 제거 · 교차 보행 프레임 ──

test('v106 통합 자유 산책: 열린 존이 늘수록 마을과 이어진 산책 영역이 넓어지고, 잠긴 존은 막혀 있다', () => {
  const onlyV = { unlockedZones: ['village'], ownedCats: ['mochi'] };
  const withLab = { unlockedZones: ['village', 'lab'] };
  const withAll = { unlockedZones: ['village', 'lab', 'tent', 'karaoke', 'arcade'] };
  assert.deepEqual(getRoamZoneIds(onlyV), ['village']);
  assert.deepEqual(getRoamZoneIds(withLab), ['village', 'lab']);
  assert.equal(getRoamAreaCount(withAll), 5);

  // 마을 중앙 산책로(스폰 지점)는 기본부터 걸을 수 있다
  const spawn = { x: VILLAGE_X + 1150, y: VILLAGE_Y + 822 };
  assert.ok(isRoamWalkable(spawn.x, spawn.y, onlyV));
  assert.equal(getRoamAreaAt(spawn.x, spawn.y, withLab), 'village');

  // 동쪽 실험실: 잠겨 있으면 못 걷고, 열면 마을에서 경로가 이어진다 (범위가 겹쳐 바로 연결)
  const labZone = getZoneById('lab');
  const labPt = { x: labZone.x + 900, y: labZone.y + 900 };
  assert.equal(isRoamWalkable(labPt.x, labPt.y, onlyV), false);
  assert.ok(isRoamWalkable(labPt.x, labPt.y, withLab));
  assert.equal(getRoamAreaAt(labPt.x, labPt.y, withLab), 'lab');
  assert.equal(planRoamPath(spawn.x, spawn.y, labPt.x, labPt.y, onlyV), null);
  const pLab = planRoamPath(spawn.x, spawn.y, labPt.x, labPt.y, withLab);
  assert.ok(pLab && pLab.length >= 1, 'village -> lab path');
  const lastLab = pLab[pLab.length - 1];
  assert.ok(Math.abs(lastLab.x - labPt.x) < 0.01 && Math.abs(lastLab.y - labPt.y) < 0.01);

  // 서쪽 캠핑장도 범위가 겹쳐 연결된다
  const tentZone = getZoneById('tent');
  // v107: 캠핑장 표본 지점은 모닥불 자리(로컬 824..1036 × 808..1034)를 피한 왼쪽 잔디 (520, 900)
  const tentPt = { x: tentZone.x + 520, y: tentZone.y + 900 };
  const withTent = { unlockedZones: ['village', 'tent'] };
  assert.ok(isRoamWalkable(tentPt.x, tentPt.y, withTent));
  assert.ok(planRoamPath(spawn.x, spawn.y, tentPt.x, tentPt.y, withTent), 'village -> tent path');
  assert.equal(isRoamWalkable(tentPt.x, tentPt.y, onlyV), false);

  // 북(노래방)·남(게임존)은 숲길 커넥터로 마을과 이어진다
  for (const [id, pt] of [['karaoke', { x: 2420, y: 800 }], ['arcade', { x: 2500, y: 2700 }]]) {
    const st = { unlockedZones: ['village', id] };
    const zone = getZoneById(id);
    const b = getZoneWalkBounds(id);
    assert.ok(pt.x >= b.x1 && pt.x <= b.x2 && pt.y >= b.y1 && pt.y <= b.y2, `${id} target in walk bounds`);
    assert.equal(isRoamWalkable(pt.x, pt.y, onlyV), false, `${id} locked`);
    assert.ok(isRoamWalkable(pt.x, pt.y, st), `${id} unlocked`);
    assert.equal(getRoamAreaAt(pt.x, pt.y, st), id);
    const path = planRoamPath(spawn.x, spawn.y, pt.x, pt.y, st);
    assert.ok(path && path.length >= 1, `${id} connected to village`);
    const c = ROAM_CONNECTORS[id];
    assert.ok(c && c.x1 < c.x2 && c.y1 < c.y2, `${id} connector`);
    // 경로가 지나는 실선 구간을 따라가다 커넥터(숲길)를 통과하는지 확인
    let prev = { x: spawn.x, y: spawn.y };
    let crossesConnector = false;
    for (const wp of path) {
      const segLen = Math.hypot(wp.x - prev.x, wp.y - prev.y);
      const n = Math.max(1, Math.ceil(segLen / 8));
      for (let i = 0; i <= n; i++) {
        const x = prev.x + (wp.x - prev.x) * i / n, y = prev.y + (wp.y - prev.y) * i / n;
        if (x >= c.x1 - 1 && x <= c.x2 + 1 && y >= c.y1 - 1 && y <= c.y2 + 1) crossesConnector = true;
      }
      prev = wp;
    }
    assert.ok(crossesConnector, `${id} path uses connector`);
    // 커넥터 밖의 중간 빈틈은 여전히 못 걷는다
    assert.equal(isRoamWalkable(id === 'karaoke' ? 2400 : 2400, id === 'karaoke' ? 1200 : 2220, st), false);
  }

  // 예전 저장 데이터(catZones)는 그대로 보존되고, 배치 지정이 있어도 통합 산책을 막지 않는다
  const legacy = { unlockedZones: ['village', 'lab'], catZones: { mochi: 'tent', podo: 'lab' } };
  assert.deepEqual(getRoamZoneIds(legacy), ['village', 'lab']);
  assert.equal(getCatZoneId(legacy, 'podo'), 'lab');
});

test('v106 내부 경계 정리: 열린 존은 마을과 맞닿은 변의 페더를 없앤 -open 배경을 쓰고, 잠긴 존·월드 모서리 안개는 유지', { skip: typeof Image === 'undefined' ? '브라우저 전용(Image/canvas) — node에서는 건너뜀' : false }, async () => {
  for (const id of ['lab', 'camp', 'karaoke', 'arcade']) {
    assert.ok(fs.existsSync(new URL(`../assets/zones/zone-${id}-open.webp`, import.meta.url)), `zone-${id}-open.webp`);
  }
  const alphaAt = async (src, x, y) => {
    // v120: 좌표는 1080×756 기준 — HD(1800×1260) 배경은 같은 비율 위치로 환산해 샘플한다
    const img = new Image();
    img.src = '/' + src;
    await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
    const sx = Math.min(cv.width - 1, Math.round(x * cv.width / 1080));
    const sy = Math.min(cv.height - 1, Math.round(y * cv.height / 756));
    return cx.getImageData(sx, sy, 1, 1).data[3];
  };
  // [zone, 마을과 맞닿은 변의 한 점, 반대쪽(월드 외곽) 변의 한 점]
  const cases = [
    ['lab', [2, 378], [1077, 378]],
    ['camp', [1077, 378], [2, 378]],
    ['karaoke', [540, 753], [540, 2]],
    ['arcade', [540, 2], [540, 753]]
  ];
  // v125: -open 배경도 마을과 맞닿은 변을 포함해 네 변 모두 유기적 페더로 연속 월드 배경(world-backdrop) 위에 녹아든다.
  //      (v106의 '열린 변 알파 255' 경계 규칙은 v125에서 폐기 — tests/v124.test.js참고)
  const deep = { lab: [230, 378], camp: [850, 378], karaoke: [540, 525], arcade: [540, 230] };
  for (const [id, inner, outer] of cases) {
    assert.ok(await alphaAt(`assets/zones/zone-${id}.webp`, inner[0], inner[1]) < 30, `${id} 기본 배경은 내부 변이 투명`);
    assert.ok(await alphaAt(`assets/zones/zone-${id}-open.webp`, inner[0], inner[1]) < 130, `${id} -open 배경도 내부 변이 유기 페더`);
    assert.ok(await alphaAt(`assets/zones/zone-${id}-open.webp`, outer[0], outer[1]) < 30, `${id} -open 배경도 바깥 변은 페더 유지`);
    assert.ok(await alphaAt(`assets/zones/zone-${id}-open.webp`, deep[id][0], deep[id][1]) > 240, `${id} -open 안쪽(380px)은 불투명`);
  }
  // seam-mist: 모서리에 맞닿은 두 존이 모두 열렸을 때만 걷는다
  assert.deepEqual(SEAM_CORNER_ZONES.ne, ['lab', 'karaoke']);
  assert.deepEqual(getSeamMistCorners({ unlockedZones: ['village'] }).sort(), ['ne', 'nw', 'se', 'sw']);
  assert.deepEqual(getSeamMistCorners({ unlockedZones: ['village', 'lab'] }).sort(), ['ne', 'nw', 'se', 'sw']);
  assert.deepEqual(getSeamMistCorners({ unlockedZones: ['village', 'lab', 'tent', 'karaoke'] }).sort(), ['se', 'sw']);
  assert.deepEqual(getSeamMistCorners({ unlockedZones: ['village', 'lab', 'tent', 'karaoke', 'arcade'] }), []);
});

test('v106 교차 보행: 신규 고양이·마스코트 8종의 walk_a ↔ walk_b가 대각선 교차 보행으로 갈린다', { skip: typeof Image === 'undefined' ? '브라우저 전용(Image/canvas) — node에서는 건너뜀' : false }, async () => {
  const NAMES = ['podo', 'soli', 'melo', 'soda', 'mascot-lab', 'mascot-camp', 'mascot-karaoke', 'mascot-arcade'];
  const loadAlpha = async (src) => {
    const img = new Image(); img.src = '/' + src; await img.decode();
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 320;
    const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, 320, 320);
    const d = cx.getImageData(0, 0, 320, 320).data;
    const out = new Uint8Array(320 * 320);
    for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3];
    return out;
  };
  const bandDiff = (A, B, x0, x1, y0 = 250, y1 = 315) => {
    let n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * 320 + x;
      if ((A[i] > 60) !== (B[i] > 60)) n++;
    }
    return n;
  };
  const bottomIn = (A, x0, x1) => {
    for (let y = 319; y >= 0; y--) for (let x = x0; x < x1; x++) if (A[y * 320 + x] > 60) return y;
    return -1;
  };
  for (const n of NAMES) {
    const A = await loadAlpha(`assets/zones/cats/poses/${n}_walk_a.webp`);
    const B = await loadAlpha(`assets/zones/cats/poses/${n}_walk_b.webp`);
    // 앞뒤 실루엣이 확실히 다르다: 근측 뒷다리·근측 앞다리·그 사이가 넓게 갈린다
    assert.ok(bandDiff(A, B, 0, 100) >= 1200, `${n} 근측 뒷다리 교차`);
    assert.ok(bandDiff(A, B, 155, 225) >= 700, `${n} 근측 앞다리 교차`);
    assert.ok(bandDiff(A, B, 100, 155) >= 250, `${n} 뒷다리 사이 교차`);
    // walk_a는 근측 뒷발이 들려 있고, walk_b는 근측 뒷발이 땅에 닿아 있다
    assert.ok(bottomIn(A, 0, 100) <= 300, `${n} walk_a 근측 뒷발 들림 y=${bottomIn(A, 0, 100)}`);
    assert.ok(bottomIn(B, 0, 100) >= 305, `${n} walk_b 근측 뒷발 착지 y=${bottomIn(B, 0, 100)}`);
  }
});
