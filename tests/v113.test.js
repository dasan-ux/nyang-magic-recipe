// 냥이네 마법의 레시피 v113 — 구조·메뉴 단순화 + 재화 밸런스 리뉴얼
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행 · 고정 시각 2026-12-24 03:20 KST)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  CATS, SNACKS, getIncomePerSec, getPlacedFurnitureIds, getAllEquippedFurnitureIds,
  getCatEffectiveRate, CAT_LEVEL_CPS_PCT_PER_LEVEL, DAILY_GUESTS
} from '../js/data.js';
import {
  createInitialState, sanitizeLoadedState, ensureDailyState, computeOfflineProgress,
  applyOfflineReward, ECONOMY_VERSION, ECONOMY_V113, ECONOMY_V113_FORMULA, computeEconomyV113,
  MAX_OFFLINE_SEC, OFFLINE_REWARD_RATIO, syncGuestbookNickname, readGuestbookNickname
} from '../js/storage.js';
import {
  STAMP_REWARDS, BOARD_QUESTS, ALL_CLEAR_REWARD, HIDDEN_BOX_REWARD,
  ensureDailyBoardState, getDailyBoardStatus, getDailyHiddenProgress, claimAllToday,
  claimAttendance, claimQuest, trackDailyEvent, syncAttendanceStreak
} from '../js/dailyBoard.js';
import {
  AFFECTION_CPS_PCT_PER_LEVEL, absorbHearts, addAffection, getAffectionXp, AFFECTION_THRESHOLDS
} from '../js/cozyLife.js';
import { FACILITY_DEFS, getFacilityCpsPct, getFacilityCpsMultiplier, upgradeFacility } from '../js/facilityUpgrade.js';
import { CODEX_MILESTONES, getZoneCodexBonuses } from '../js/zoneCodex.js';
import {
  ZONE_QUEST_TITLE_CPS_PCT, finishKaraoke, KARAOKE_DAILY_REWARD_CAP, KARAOKE_COOLDOWN_MS,
  pullGacha, canPullGacha, GACHA_DAILY_PAID_LIMIT, GACHA_SINGLE_COST, getGachaDailyView,
  createDefaultZoneDlcState, ensureZoneDlcDaily
} from '../js/zoneActivities.js';
import { getKstDateKey } from '../js/limitedShop.js';
import { renderAlbumView } from '../js/views/albumView.js';
import { renderWorldMap } from '../js/views/worldMapView.js';
import { renderWeatherGuideModal } from '../js/views/cozyView.js';

const NOW = Date.now(); // 하네스 고정 시각 (2026-12-24 03:20 KST)
const TODAY = getKstDateKey(NOW);
const DAY_MS = 24 * 3600 * 1000;

const neutralCpsState = () => {
  const s = createInitialState();
  s.catCostumes = { mochi: 'none' };
  s.catCare = { mochi: { lastFedAt: NOW - 5 * 3600 * 1000, lastPetAt: NOW - 3 * 3600 * 1000 } };
  return s;
};

// ===== 1) 시작 CPS 누수 수정 (잠긴 층 가구 제외) =====
test('v113 시작 CPS: 잠긴 2·3·4층 기본 가구(wall_vanilla·wall_mint)는 수익에서 제외 → 기본 0.5/s', () => {
  const s = neutralCpsState();
  const placed = [...getPlacedFurnitureIds(s)];
  assert.deepEqual(placed.sort(), ['plant_none', 'prop_yarn', 'rug_none', 'tower_box', 'win_basic', 'wall_cream'].sort());
  assert.equal(placed.includes('wall_vanilla'), false, '잠긴 2층 기본 벽지 제외');
  assert.equal(placed.includes('wall_mint'), false, '잠긴 3·4층 기본 벽지 제외');
  // 잠긴 층 기본 배치는 보관(20%)으로도 세지 않는다
  assert.equal(getAllEquippedFurnitureIds(s).has('wall_vanilla'), true);
  assert.equal(getIncomePerSec(s), 0.5, '시작 CPS = 모찌 기본 0.5/s');

  // 새 게임 기본 상태(셰프 모자 +8% · 최상 컨디션 ×1.4 포함)도 예전 6.22/s 같은 누수가 없다
  const fresh = createInitialState();
  const freshCps = getIncomePerSec(fresh);
  assert.ok(freshCps <= 1.0, `default start cps ${freshCps} should be around 0.8, not 6.22`);

  // 2층 해금 시에만 wall_vanilla(7.0×0.65=4.55) + 추가 층 보너스(+2.0/s)가 수익에 합산된다
  const unlocked = neutralCpsState();
  unlocked.unlockedFloors = ['kitchen', 'study'];
  const withStudy = getIncomePerSec(unlocked);
  assert.ok(Math.abs(withStudy - (0.5 + 7.0 * 0.65 + 2.0)) <= 0.11, `2층 해금 후 ${withStudy}`);
});

test('v113 승수 축소: 친밀도 5%/Lv · 호감도 0.15%/Lv · 시설 +2~3%/Lv · 도감 +3/5% · 칭호 +3%', () => {
  assert.equal(CAT_LEVEL_CPS_PCT_PER_LEVEL, 0.05);
  const s = neutralCpsState();
  const base = getCatEffectiveRate(CATS[0], s);
  assert.equal(base, 0.5);
  // Lv.10: 1 + 9×0.05 = 1.45
  s.catExp = { mochi: 999999 };
  const maxed = getCatEffectiveRate(CATS[0], s);
  assert.ok(Math.abs(maxed - Number((0.5 * 1.45).toFixed(1))) <= 0.001, `Lv.10 ${maxed}`);
  assert.equal(AFFECTION_CPS_PCT_PER_LEVEL, 0.15);

  assert.equal(FACILITY_DEFS.find(d => d.id === 'cauldron').cpsPctPerLevel, 2);
  assert.equal(FACILITY_DEFS.find(d => d.id === 'sharehouse').cpsPctPerLevel, 3);
  for (const d of FACILITY_DEFS.filter(x => x.zoneId)) assert.equal(d.cpsPctPerLevel, 2);
  // 7개 시설 Lv.10 풀강화 합계 +117% (구 +354%)
  const full = createInitialState();
  full.jelly = 100000000;
  full.unlockedZones = ['village', 'lab', 'tent', 'karaoke', 'arcade'];
  for (const d of FACILITY_DEFS) {
    for (let i = 0; i < 9; i++) assert.equal(upgradeFacility(full, d.id).ok, true);
  }
  assert.equal(getFacilityCpsPct(full), 2 * 9 + 3 * 9 + 4 * 2 * 9);
  assert.equal(getFacilityCpsMultiplier(full), 2.17);
  assert.equal(CODEX_MILESTONES.three.cpsPct, 3);
  assert.equal(CODEX_MILESTONES.five.cpsPct, 5);
  assert.equal(CODEX_MILESTONES.five.starPct, 5);
  assert.equal(ZONE_QUEST_TITLE_CPS_PCT, 3);
});

// ===== 2) 통합 「오늘의 할 일」 KST 자정 리셋 =====
test('v113 오늘의 할 일: state.daily·dailyBoard 모두 KST 자정 기준 · 표기 연속 출석 = stampCount', () => {
  const s = createInitialState();
  // 로컬 자정이 아니라 KST 날짜 키로 리셋된다
  s.daily.dateKey = '2026-12-23';
  s.daily.merges = 12;
  assert.equal(ensureDailyState(s, TODAY), true);
  assert.equal(s.daily.dateKey, TODAY);
  assert.equal(s.daily.merges, 0);
  // KST 자정이 지나면(2026-12-25 00:00 KST = 2026-12-24T15:00Z) 새 날짜로 리셋
  const nextKst = getKstDateKey(Date.UTC(2026, 11, 24, 15, 0, 1));
  assert.notEqual(nextKst, TODAY);
  s.daily.merges = 5;
  assert.equal(ensureDailyState(s, nextKst), true);
  assert.equal(s.daily.merges, 0);

  // 7일 출석 도장과 stats.dailyStreak 이 같은 값으로 동기화
  const b = createInitialState();
  assert.equal(claimAttendance(b, TODAY).day, 1);
  assert.equal(b.stats.dailyStreak, 1);
  assert.equal(claimAttendance(b, TODAY).ok, false);
  const t2 = getKstDateKey(NOW + DAY_MS);
  assert.equal(claimAttendance(b, t2).day, 2);
  assert.equal(b.stats.dailyStreak, 2);
  assert.equal(getDailyBoardStatus(b, t2).stampCount, 2);
  syncAttendanceStreak(b);
  assert.equal(b.stats.dailyStreak, 2);
});

test('v113 일일 별 공급 축소: 출석 ★5~20 · 과제 ★4~5 · 올클리어 ★6 · 히든 ★6 → 하루 ★~65', () => {
  assert.deepEqual(STAMP_REWARDS.map(r => r.stars), [5, 6, 8, 10, 12, 15, 20]);
  assert.equal(BOARD_QUESTS.reduce((n, q) => n + q.rewardStars, 0), 17);
  assert.equal(BOARD_QUESTS.length, 4);
  assert.equal(ALL_CLEAR_REWARD.stars, 6);
  assert.equal(HIDDEN_BOX_REWARD.stars, 6);
  for (const g of DAILY_GUESTS) assert.ok(g.rewardStars >= 4 && g.rewardStars <= 7, g.catId);
  const dailyQuest = BOARD_QUESTS.reduce((n, q) => n + q.rewardStars, 0) + ALL_CLEAR_REWARD.stars;
  const stampAvg = STAMP_REWARDS.reduce((n, r) => n + r.stars, 0) / 7;
  assert.ok(stampAvg + dailyQuest < 40, '과제+출석 평균 하루 별 40 미만');
});

test('v113 [받을 것 모두 받기]: 출석 + 과제 4 + 올클리어를 한 번에 정산 · 재호출은 중복 없음', () => {
  const s = createInitialState();
  s.stars = 0; s.jelly = 40;
  // 새 날짜 키로 시작
  ensureDailyBoardState(s, TODAY);
  // 과제 4개 모두 완료
  for (const q of BOARD_QUESTS) trackDailyEvent(s, q.id, q.target, { noSave: true });
  const status = getDailyBoardStatus(s, TODAY);
  assert.equal(status.quests.every(q => q.ready), true);
  assert.equal(status.claimableCount, 5); // 출석 1 + 과제 4
  const res = claimAllToday(s, TODAY);
  assert.equal(res.ok, true);
  assert.equal(res.count, 6, '출석 1 + 과제 4 + 올클리어 1');
  assert.equal(res.attendance.day, 1);
  assert.equal(res.quests.length, 4);
  assert.ok(res.allClear, '과제 4개 수령 직후 올클리어까지 한 번에 정산');
  assert.equal(res.stars, 5 + 17 + 6);
  assert.equal(res.jelly, 200 + 1550 + 800);
  assert.equal(s.stars, 28);
  assert.equal(s.jelly, 40 + 2550);
  // 두 번째 호출: 이미 모두 받았으므로 중복 지급 없음
  const res2 = claimAllToday(s, TODAY);
  assert.equal(res2.ok, false);
  assert.equal(res2.count, 0);
  assert.equal(s.stars, 28);
  assert.equal(s.jelly, 40 + 2550);
});

test('v113 히든 전설 상자: 통합 과제 4/4 + 오락실 서로 다른 게임 4종이면 열린다', () => {
  const s = createInitialState();
  ensureDailyBoardState(s, TODAY);
  assert.equal(getDailyHiddenProgress(s, TODAY).ready, false);
  for (const q of BOARD_QUESTS) trackDailyEvent(s, q.id, q.target, { noSave: true });
  assert.equal(getDailyHiddenProgress(s, TODAY).missionsDone, 4);
  assert.equal(getDailyHiddenProgress(s, TODAY).ready, false, '오락실 4종 전');
  s.daily.arcadeUnique = ['g1', 'g2', 'g3', 'g4'];
  const hp = getDailyHiddenProgress(s, TODAY);
  assert.equal(hp.ready, true);
  assert.equal(hp.totalHiddenItems, 12);
  s.daily.hiddenClaimed = true;
  assert.equal(getDailyHiddenProgress(s, TODAY).ready, false);
});

// ===== 3) 반복형 수익 일일 상한 =====
test('v113 노래방 일일 상한: 하루 5회까지만 별·젤리 보상, 6회부터는 응원 버프만', () => {
  const s = createInitialState();
  s.unlockedZones = ['village', 'lab', 'tent', 'karaoke'];
  s.zoneDlc = createDefaultZoneDlcState();
  ensureZoneDlcDaily(s, NOW);
  let t = NOW;
  for (let i = 1; i <= KARAOKE_DAILY_REWARD_CAP; i++) {
    const before = s.jelly;
    const r = finishKaraoke(s, 10, t);
    assert.equal(r.ok, true);
    assert.equal(r.rewarded, true, `${i}회차 보상`);
    assert.ok(s.jelly > before);
    t += KARAOKE_COOLDOWN_MS;
  }
  assert.equal(s.zoneDlc.daily.karaokeRewarded, 5);
  const j6 = s.jelly, st6 = s.stars;
  const r6 = finishKaraoke(s, 10, t);
  assert.equal(r6.ok, true);
  assert.equal(r6.rewarded, false);
  assert.equal(r6.rewardCapped, true);
  assert.equal(r6.jelly, 0);
  assert.equal(r6.starsGained, 0);
  assert.equal(s.jelly, j6);
  assert.equal(s.stars, st6);
  assert.ok(r6.buffEndsAt > t, '상한 이후에도 응원 버프는 유지');
  // 다음 KST 날짜에는 다시 5회 보상
  const tomorrow = t + DAY_MS;
  assert.equal(ensureZoneDlcDaily(s, tomorrow), true);
  assert.equal(s.zoneDlc.daily.karaokeRewarded, 0);
  const rNext = finishKaraoke(s, 10, tomorrow + 1000);
  assert.equal(rNext.rewarded, true);
});

test('v113 캡슐 뽑기 일일 상한: 유료 뽑기 하루 10회(무료 1회 별도), 11회째는 daily-limit', () => {
  const s = createInitialState();
  s.jelly = 100000;
  s.unlockedZones = ['village', 'lab', 'tent', 'karaoke', 'arcade'];
  s.zoneDlc = createDefaultZoneDlcState();
  ensureZoneDlcDaily(s, NOW);
  assert.equal(GACHA_DAILY_PAID_LIMIT, 10);
  // 무료 1회는 별도
  assert.equal(pullGacha(s, 1, { free: true, now: NOW, rng: () => 0.5, maxEnergy: 50 }).ok, true);
  // 유료 10회
  for (let i = 0; i < 10; i++) {
    const r = pullGacha(s, 1, { now: NOW, rng: () => 0.5, maxEnergy: 50 });
    assert.equal(r.ok, true, `${i + 1}회`);
    assert.equal(r.cost, GACHA_SINGLE_COST);
  }
  assert.equal(getGachaDailyView(s, NOW).paidPulls, 10);
  assert.equal(getGachaDailyView(s, NOW).paidLeft, 0);
  const over = pullGacha(s, 1, { now: NOW, rng: () => 0.5, maxEnergy: 50 });
  assert.equal(over.ok, false);
  assert.equal(over.reason, 'daily-limit');
  assert.equal(canPullGacha(s, 5, { now: NOW }).reason, 'daily-limit');
  // 다음 날 리셋
  const tomorrow = NOW + DAY_MS;
  const next = pullGacha(s, 1, { now: tomorrow, rng: () => 0.5, maxEnergy: 50 });
  assert.equal(next.ok, true);
});

// ===== 4) 하트 → 호감도 흡수 · 오프라인 보상 =====
test('v113 하트는 호감도 XP로 흡수: 보유 고양이 전체 · 최대치 정지', () => {
  const s = createInitialState();
  s.ownedCats = ['mochi', 'oreo'];
  s.catAffection = { mochi: 0, oreo: 15 };
  const abs = absorbHearts(s, 10);
  assert.equal(abs.affection, 10);
  assert.equal(getAffectionXp(s, 'mochi'), 10);
  assert.equal(getAffectionXp(s, 'oreo'), 25);
  assert.equal(s.hearts, 0, '하트 재화는 쌓이지 않는다');
  // 최대치(Lv.10)에서 멈춘다
  absorbHearts(s, 99999);
  assert.equal(s.catAffection.mochi, AFFECTION_THRESHOLDS[9]);
  assert.equal(s.catAffection.oreo, AFFECTION_THRESHOLDS[9]);
  const r = addAffection(s, 'mochi', 5);
  assert.equal(r.leveledUp, false);
});

test('v113 오프라인 보상: CPS × 25% × 최대 2시간 · 자동 지급 시 호감도 흡수', () => {
  assert.equal(MAX_OFFLINE_SEC, 2 * 3600);
  assert.equal(OFFLINE_REWARD_RATIO, 0.25);
  const s = neutralCpsState();
  s.energy = 0;
  s.lastSavedAt = NOW - 5 * 3600 * 1000; // 5시간 자리 비움 → 2시간으로 캡
  const off = computeOfflineProgress(s, NOW);
  assert.equal(off.elapsedSec, 7200);
  assert.equal(off.jelly, Math.floor(0.5 * 7200 * 0.25)); // 900
  assert.equal(off.hearts, 0);
  assert.equal(off.affection, 6);
  const j0 = s.jelly;
  const applied = applyOfflineReward(s, off);
  assert.equal(applied.jelly, 900);
  assert.equal(s.jelly, j0 + 900);
  assert.equal(s.catAffection.mochi, 6);
});

// ===== 5) 기존 세이브 1회성 재화 조정 =====
test('v113 기존 세이브 재화 조정: 공식대로 1회만 · 멱등 · 최소 보장 · 비파괴', () => {
  assert.equal(ECONOMY_VERSION, 'v113');
  // 공식 단독 검증
  assert.deepEqual(computeEconomyV113(40, 8), { jellyAfter: 40, starAfter: 8 }, '소액은 그대로');
  assert.deepEqual(computeEconomyV113(50000, 100), { jellyAfter: 50000, starAfter: 100 }, '소프트캡까지 유지');
  assert.deepEqual(computeEconomyV113(51000, 105), { jellyAfter: 50100, starAfter: 101 });
  assert.deepEqual(computeEconomyV113(1000000, 1000), { jellyAfter: 145000, starAfter: 280 });
  assert.deepEqual(computeEconomyV113(5000000, 60000), { jellyAfter: 545000, starAfter: 12080 });
  assert.deepEqual(computeEconomyV113(500, 40), { jellyAfter: 500, starAfter: 40 }, '하한 미만은 오히려 늘리지 않는다');

  const legacy = {
    version: 6, jelly: 1000000, stars: 1000, hearts: 50,
    ownedCats: ['mochi', 'oreo'], catExp: { mochi: 500, oreo: 10 },
    unlockedFloors: ['kitchen', 'study'], unlockedZones: ['village', 'lab'],
    ownedFurniture: ['wall_cream', 'win_basic', 'tower_box', 'rug_none', 'plant_none', 'prop_yarn', 'wall_vanilla'],
    ownedCostumes: ['none', 'chef', 'ribbon'], costumeCounts: { chef: 1, ribbon: 2 },
    catCostumes: { mochi: 'chef', oreo: 'ribbon' },
    facilityLevels: { version: 1, levels: { cauldron: 5, sharehouse: 3, arcade: 2, zone_lab: 4, zone_tent: 1, zone_karaoke: 1, zone_arcade: 1 }, totalUpgrades: 11, totalJellySpent: 99999, lastUpgradedAt: 1 },
    catAffection: { mochi: 100, oreo: 20 }
  };
  const m = sanitizeLoadedState(legacy);
  assert.equal(m.economyVersion, 'v113');
  assert.equal(m.jelly, 145000);
  assert.equal(m.stars, 280);
  assert.equal(m.hearts, 0);
  // 비파괴: 이미 가진 것은 그대로
  assert.deepEqual(m.ownedCats.slice().sort(), ['mochi', 'oreo', 'podo'].sort());
  assert.ok(m.unlockedFloors.includes('study'));
  assert.deepEqual(m.unlockedZones, ['village', 'lab']);
  assert.ok(m.ownedFurniture.includes('wall_vanilla'));
  assert.ok(m.ownedCostumes.includes('ribbon'));
  assert.equal(m.costumeCounts.chef, 1);
  assert.equal(m.catCostumes.oreo, 'ribbon');
  assert.equal(m.facilityLevels.levels.cauldron, 5);
  assert.equal(m.facilityLevels.levels.zone_lab, 4);
  assert.equal(m.catExp.mochi, 500);
  // 하트 50 → 호감도 XP 로 흡수 (보유 고양이 전체 · 최대치 정지)
  assert.equal(m.catAffection.mochi, 150);
  assert.equal(m.catAffection.oreo, 20 + 50);
  // 안내 정보 기록
  assert.equal(m.economyRebalanced.jellyBefore, 1000000);
  assert.equal(m.economyRebalanced.jellyAfter, 145000);
  assert.equal(m.economyRebalanced.starsBefore, 1000);
  assert.equal(m.economyRebalanced.starsAfter, 280);
  assert.equal(m.economyRebalanced.heartsAbsorbed, 50);
  assert.equal(m.economyRebalanced.changed, true);
  assert.equal(ECONOMY_V113_FORMULA, m.economyRebalanced.formula);

  // 재실행(직렬화→정제)해도 중복 차감 없음 (멱등)
  const again = sanitizeLoadedState(JSON.parse(JSON.stringify(m)));
  assert.equal(again.jelly, 145000);
  assert.equal(again.stars, 280);
  assert.equal(again.catAffection.oreo, 70);
  assert.equal(again.catAffection.mochi, 150);
  assert.deepEqual(again.economyRebalanced, m.economyRebalanced);

  // 새 게임에는 조정 기록이 없다
  const fresh = createInitialState();
  assert.equal(fresh.economyVersion, 'v113');
  assert.equal(fresh.economyRebalanced, null);
  assert.equal(fresh.hearts, 0);
  assert.equal(fresh.jelly, 40);
  assert.equal(fresh.stars, 8);
});

// ===== 6) 닉네임 통일 기반 helper =====
test('v113 닉네임 동기화 helper: settings.nickname ↔ 방명록 닉네임 키', () => {
  const store = new Map();
  const stor = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  const s = createInitialState();
  s.settings.nickname = '주인님';
  assert.equal(syncGuestbookNickname(s, stor), '', '기본값은 방명록에 덮어쓰지 않는다');
  s.settings.nickname = '권경<';
  assert.equal(syncGuestbookNickname(s, stor), '권경');
  assert.equal(store.get('nyang_guestbook_nick_v1'), '권경');
  // 저장된 방명록 닉네임이 있으면 그걸 우선
  assert.equal(readGuestbookNickname(s, stor), '권경');
  // 없으면 settings.nickname 으로 폴백
  store.clear();
  assert.equal(readGuestbookNickname(s, stor), '권경');
  s.settings.nickname = '주인님';
  assert.equal(readGuestbookNickname(s, stor), '주인님');
});

// ===== 7) UI 구조 단순화 렌더 =====
test('v113 UI: 「오늘의 할 일」 카드 + 받을 것 모두 받기 1버튼 · 마을 상단 칩/중복 랜드마크 제거', () => {
  const s = createInitialState();
  ensureDailyBoardState(s, TODAY);
  trackDailyEvent(s, 'pet_cat', 3, { noSave: true });

  const daily = renderAlbumView({ state: s, albumSubTab: 'daily' });
  assert.ok(daily.includes('data-action="claim-all-today"'), '받을 것 모두 받기 1버튼');
  assert.ok(daily.includes('받을 것 모두 받기'));
  assert.equal((daily.match(/data-board-quest="/g) || []).length, BOARD_QUESTS.length, '미니 과제 4행');
  assert.ok(daily.includes('data-today-task="attendance"'), '출석 행');
  assert.ok(daily.includes('data-action="claim-daily-hidden"') || daily.includes('오늘의 히든 전설 상자'));
  assert.ok(daily.includes('db-quick-links'), '바로가기 한 줄');
  assert.equal(daily.includes('오늘의 일일 미션'), false, '구 일일 미션 패널 제거');

  const world = renderWorldMap({
    state: s, activeFloor: 'kitchen', happyCats: new Set(), speechBubble: null,
    allPetCooldown: 0, showSnacks: false, showDecorPanel: false, previewFurnId: null,
    decorSplitEnter: false, houseRestoreAnim: false, selectedFurnCat: null
  });
  assert.equal(world.includes('wm-cozy-bar'), false, '마을 상단 칩 3종 제거');
  assert.equal(world.includes('wm-guest-spot'), false, '손님 벤치 랜드마크 → 요리 화면으로 흡수');
  assert.equal(world.includes('wm-facility-spot'), false, '시설 강화 랜드마크 → 꾸미기·오늘의 할 일로 흡수');
  // v130: 방명록 우체통 랜드마크를 마을 메인화면에 다시 복구 (기록 게시판 바로가기와 공존)
  assert.ok(world.includes('wm-guestbook-spot') && world.includes('data-action="open-guestbook"'), 'v130: 방명록 우편함 랜드마크 복구');
  assert.equal(world.includes('heart-badge'), false, '하트 재화 배지 제거');
  assert.ok(world.includes('wm-board-spot'), '기록 게시판 랜드마크');
  assert.ok(world.includes('wm-cauldron-spot'), '요리 랜드마크');

  const weather = renderWeatherGuideModal(s, { asmrMode: 'off' });
  assert.ok(weather.includes('cozy-fav-mini'), '날씨 안내 모달 안에 오늘의 부탁 통합');
});

test('v113 정리: sw.js 프리캐시는 실제 존재하는 파일만(누락 0) · roomView.js 제거 · 헤더 버튼 3개', async () => {
  assert.equal(fs.existsSync('./js/views/roomView.js'), false, '죽은 roomView.js 제거');
  const swRes = await fetch('./sw.js?cb=v113test');
  const swText = await swRes.text();
  assert.match(swText, /const CACHE_NAME = 'nyang-magic-recipe-v\d+';/);
  const assets = [...swText.matchAll(/'\.\/([^']+)'/g)].map(m => m[1]).filter(a => a && !a.endsWith('/'));
  assert.ok(assets.length > 200);
  const missing = assets.filter(a => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.equal(assets.includes('js/views/roomView.js'), false);

  const idx = await (await fetch('./index.html?cb=v113test')).text();
  assert.equal(idx.includes('headerNewsBtn'), false, '헤더 신문 버튼 제거');
  assert.equal(idx.includes('headerSoundBtn'), false, '헤더 소리 버튼 제거(설정으로 이동)');
  assert.equal(idx.includes('zone-event-badge'), false, '하단 독 이벤트 배지 중복 제거');
  assert.ok(idx.includes('open-daily-quests'));
});
