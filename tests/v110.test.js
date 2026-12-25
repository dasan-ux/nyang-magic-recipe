// 냥이네 마법의 레시피 v110 — 마법 시설 레벨업 (가마솥·셰어하우스·오락실·4개 존 대표 시설)
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행)
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  FACILITY_DEFS, FACILITY_MAX_LEVEL, FACILITY_IDS,
  createDefaultFacilityLevels, sanitizeFacilityLevels, ensureFacilityLevels,
  getFacilityDef, getFacilityLevel, getTotalFacilityLevels, getTotalFacilityUpgrades,
  getFacilityUpgradeCost, isFacilityLocked, canUpgradeFacility, upgradeFacility,
  getFacilityCpsPct, getFacilityCpsMultiplier, getFacilityMaxEnergyBonus,
  getFacilitySoupLv2Chance, getFacilitySoupLv2BonusPct,
  getFacilityEnergyRecoveryReduction, getFacilityEnergyRecoveryInfo,
  getFacilityArcadeRewardMultiplier, applyFacilityArcadeReward,
  getFacilityZoneRewardMultiplier, applyFacilityZoneReward,
  getFacilityEffectLines
} from '../js/facilityUpgrade.js';
import { getIncomePerSec, getMaxEnergy } from '../js/data.js';
import { createInitialState, sanitizeLoadedState, getEnergyRecoverIntervalSec } from '../js/storage.js';
import { finishKaraoke } from '../js/zoneActivities.js';

function richState(jelly = 5000000) {
  const s = createInitialState();
  s.jelly = jelly;
  return s;
}

function upgradeTimes(state, id, times) {
  for (let i = 0; i < times; i++) {
    const res = upgradeFacility(state, id);
    assert.equal(res.ok, true, `${id} upgrade #${i + 1} failed: ${res.reason}`);
  }
}

// ===== 1) 구세이브 마이그레이션 =====
test('v110: 구세이브(facilityLevels 없음)는 모든 시설 Lv.1 기본값으로 안전 병합', () => {
  const legacy = createInitialState();
  delete legacy.facilityLevels;
  const loaded = sanitizeLoadedState(legacy);
  assert.ok(loaded.facilityLevels);
  assert.equal(loaded.facilityLevels.version, 1);
  for (const id of FACILITY_IDS) {
    assert.equal(loaded.facilityLevels.levels[id], 1, id);
    assert.equal(getFacilityLevel(loaded, id), 1);
  }
  assert.equal(loaded.facilityLevels.totalUpgrades, 0);
  assert.equal(loaded.facilityLevels.totalJellySpent, 0);
  // 새 게임 기본값에도 포함
  const fresh = createInitialState();
  assert.equal(getTotalFacilityLevels(fresh), FACILITY_IDS.length);
  assert.equal(getTotalFacilityUpgrades(fresh), 0);
});

test('v110: 오염된 facilityLevels 정제 — 범위 밖/문자/미지 ID/음수 투자 정리', () => {
  const dirty = {
    levels: { cauldron: 99, sharehouse: -3, arcade: 'abc', zone_lab: 2.8, zone_tent: 0, bogus: 7 },
    totalJellySpent: -100,
    totalUpgrades: 999,
    lastUpgradedAt: -5
  };
  const clean = sanitizeFacilityLevels(dirty);
  assert.equal(clean.levels.cauldron, FACILITY_MAX_LEVEL);
  assert.equal(clean.levels.sharehouse, 1);
  assert.equal(clean.levels.arcade, 1);
  assert.equal(clean.levels.zone_lab, 2);
  assert.equal(clean.levels.zone_tent, 1);
  assert.equal(clean.levels.bogus, undefined);
  assert.equal(clean.totalUpgrades, (10 - 1) + (2 - 1));
  assert.equal(clean.totalJellySpent, 0);
  assert.equal(clean.lastUpgradedAt, 0);
  // 문자열/null/배열도 기본값으로
  for (const bad of [null, undefined, 'oops', 42, []]) {
    const def = sanitizeFacilityLevels(bad);
    assert.equal(def.version, 1);
    for (const id of FACILITY_IDS) assert.equal(def.levels[id], 1);
  }
  // 레벨 맵을 바로 넘긴 구형/변형 형태도 받아들인다
  const flat = sanitizeFacilityLevels({ cauldron: 4, arcade: 2 });
  assert.equal(flat.levels.cauldron, 4);
  assert.equal(flat.levels.arcade, 2);
  assert.equal(flat.levels.sharehouse, 1);
  assert.equal(flat.totalUpgrades, 3 + 1);
  // ensureFacilityLevels는 state에 필드를 만들어 준다
  const st = createInitialState();
  delete st.facilityLevels;
  const ensured = ensureFacilityLevels(st);
  assert.equal(ensured.levels.cauldron, 1);
  assert.equal(st.facilityLevels.version, 1);
});

// ===== 2) 비용 곡선 · 레벨업 · 차단 =====
test('v110: 레벨업 비용은 시설별 지수형으로 증가하고 최대 레벨 비용은 0', () => {
  for (const def of FACILITY_DEFS) {
    let prev = 0;
    for (let lv = 1; lv < FACILITY_MAX_LEVEL; lv++) {
      const c = getFacilityUpgradeCost(def.id, lv);
      assert.ok(c > prev, `${def.id} Lv.${lv} cost ${c} should exceed ${prev}`);
      assert.equal(c % 10, 0, `${def.id} cost rounded to 10`);
      prev = c;
    }
    assert.equal(getFacilityUpgradeCost(def.id, FACILITY_MAX_LEVEL), 0);
  }
  assert.equal(getFacilityUpgradeCost('unknown', 1), 0);
  assert.equal(getFacilityDef('zone_lab').zoneId, 'lab');
  assert.equal(getFacilityDef('nope'), null);
});

test('v110: 원탭 레벨업 — 젤리 차감·레벨·투자 집계 반영, 부족 시 거부', () => {
  const state = richState(1000);
  const cost1 = getFacilityUpgradeCost('cauldron', 1);
  assert.equal(cost1, 400);
  const res = upgradeFacility(state, 'cauldron');
  assert.equal(res.ok, true);
  assert.equal(res.prevLevel, 1);
  assert.equal(res.level, 2);
  assert.equal(res.cost, cost1);
  assert.equal(state.jelly, 1000 - cost1);
  assert.equal(getFacilityLevel(state, 'cauldron'), 2);
  assert.equal(state.facilityLevels.totalUpgrades, 1);
  assert.equal(state.facilityLevels.totalJellySpent, cost1);
  assert.ok(state.facilityLevels.lastUpgradedAt > 0);

  // 부족 시 거부 — 상태 변화 없음
  const cost2 = getFacilityUpgradeCost('cauldron', 2);
  state.jelly = cost2 - 1;
  const before = JSON.stringify(state);
  const poor = upgradeFacility(state, 'cauldron');
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'cost');
  assert.equal(poor.missing, 1);
  assert.equal(JSON.stringify(state), before);
  assert.equal(canUpgradeFacility(state, 'cauldron').ok, false);
  assert.equal(upgradeFacility(state, 'no_such_facility').reason, 'unknown');
});

test('v110: 최대 레벨(Lv.10) 차단', () => {
  const state = richState(100000000);
  upgradeTimes(state, 'arcade', 9);
  assert.equal(getFacilityLevel(state, 'arcade'), FACILITY_MAX_LEVEL);
  const check = canUpgradeFacility(state, 'arcade');
  assert.equal(check.ok, false);
  assert.equal(check.reason, 'max');
  const jellyBefore = state.jelly;
  const blocked = upgradeFacility(state, 'arcade');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'max');
  assert.equal(state.jelly, jellyBefore);
  assert.equal(getFacilityLevel(state, 'arcade'), 10);
  // 총 강화 횟수 = 레벨업 누적
  assert.equal(getTotalFacilityUpgrades(state), 9);
});

test('v110: 잠긴 존 대표 시설은 안내만 하고 강화 차단 · 존을 열면 강화 가능', () => {
  const state = richState(1000000);
  assert.deepEqual(state.unlockedZones, ['village']);
  assert.equal(isFacilityLocked(state, 'zone_lab'), true);
  assert.equal(isFacilityLocked(state, 'cauldron'), false);
  const check = canUpgradeFacility(state, 'zone_lab');
  assert.equal(check.ok, false);
  assert.equal(check.reason, 'locked');
  assert.equal(check.zoneName, '반짝 실험실');
  const jellyBefore = state.jelly;
  const res = upgradeFacility(state, 'zone_lab');
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'locked');
  assert.equal(getFacilityLevel(state, 'zone_lab'), 1);
  assert.equal(state.jelly, jellyBefore);

  state.unlockedZones = ['village', 'lab'];
  assert.equal(isFacilityLocked(state, 'zone_lab'), false);
  assert.equal(isFacilityLocked(state, 'zone_tent'), true);
  const ok = upgradeFacility(state, 'zone_lab');
  assert.equal(ok.ok, true);
  assert.equal(getFacilityLevel(state, 'zone_lab'), 2);
});

// ===== 3) 실제 게임플레이 효과 =====
test('v110: getIncomePerSec — 시설 보너스가 기존 곱연산 체인에 합류 (Lv.1은 정확히 ×1)', () => {
  const base = richState(100000000);
  // CPS 가 1자리 소수로 반올림되므로 비율이 보이도록 고양이 3마리 보유 상태에서 검증
  base.ownedCats = ['mochi', 'oreo', 'kong'];
  const buffed = JSON.parse(JSON.stringify(base));
  assert.equal(getFacilityCpsMultiplier(base), 1);
  const incomeBefore = getIncomePerSec(base);

  upgradeFacility(buffed, 'cauldron');    // v113: +2%
  upgradeFacility(buffed, 'sharehouse');  // v113: +3%
  buffed.unlockedZones = ['village', 'lab'];
  upgradeFacility(buffed, 'zone_lab');    // v113: +2%
  assert.equal(getFacilityCpsPct(buffed), 2 + 3 + 2);
  assert.equal(getFacilityCpsMultiplier(buffed), 1.07);
  const incomeAfter = getIncomePerSec(buffed);
  assert.ok(incomeAfter > incomeBefore, `${incomeAfter} should exceed ${incomeBefore}`);
  const ratio = incomeAfter / incomeBefore;
  assert.ok(Math.abs(ratio - 1.07) < 0.03, `ratio ${ratio} should be ~1.07`);
  // 오락실은 CPS 보너스가 없는 대신 보상 배율 담당
  upgradeFacility(buffed, 'arcade');
  assert.equal(getFacilityCpsPct(buffed), 7);
  assert.equal(getFacilityArcadeRewardMultiplier(buffed), 1.08);
});

test('v110: 가마솥 — 최대 에너지 +2/Lv · Lv.2 재료 확률 +1%p/Lv', () => {
  const state = richState(10000000);
  assert.equal(getMaxEnergy(state), 50);
  assert.equal(getFacilityMaxEnergyBonus(state), 0);
  assert.equal(Math.round(getFacilitySoupLv2Chance(state) * 100), 15);

  upgradeFacility(state, 'cauldron');
  assert.equal(getFacilityMaxEnergyBonus(state), 2);
  assert.equal(getMaxEnergy(state), 52);
  assert.equal(Math.round(getFacilitySoupLv2Chance(state) * 100), 16);
  assert.equal(getFacilitySoupLv2BonusPct(state), 1);

  upgradeTimes(state, 'cauldron', 8); // Lv.10
  assert.equal(getFacilityMaxEnergyBonus(state), 18);
  assert.equal(getMaxEnergy(state), 68);
  assert.equal(Math.round(getFacilitySoupLv2Chance(state) * 100), 24);
  const lines = getFacilityEffectLines('cauldron', 10, state);
  assert.ok(lines.some(l => l.includes('최대 에너지 +18')), lines.join(' | '));
  assert.ok(lines.some(l => l.includes('24%')), lines.join(' | '));
});

test('v110: 셰어하우스 — 에너지 회복 주기 단축(하한 3초)이 실제 회복 함수에 반영', () => {
  const state = richState(100000000);
  assert.equal(getEnergyRecoverIntervalSec(state), 8);
  upgradeTimes(state, 'sharehouse', 2); // Lv.3
  assert.equal(getFacilityEnergyRecoveryReduction(state), 1);
  assert.equal(getEnergyRecoverIntervalSec(state), 7);
  upgradeTimes(state, 'sharehouse', 3); // Lv.6
  assert.equal(getEnergyRecoverIntervalSec(state), 6);
  upgradeTimes(state, 'sharehouse', 3); // Lv.9
  assert.equal(getEnergyRecoverIntervalSec(state), 5);
  upgradeTimes(state, 'sharehouse', 1); // Lv.10 — 하한 유지
  assert.equal(getFacilityEnergyRecoveryInfo(state).reduction, 3);
  assert.equal(getEnergyRecoverIntervalSec(state), 5);

  // 복숭아(기본 6초)와 함께라도 안전 하한선 3초
  const peach = richState(100000000);
  peach.ownedCats.push('peach');
  upgradeTimes(peach, 'sharehouse', 9);
  assert.equal(getEnergyRecoverIntervalSec(peach), 3);
  assert.equal(getFacilityEnergyRecoveryInfo(peach).base, 6);
});

test('v110: 오락실·존 시설 보상 배율 헬퍼 (Lv.1은 정확히 ×1)', () => {
  const state = richState(100000000);
  assert.equal(getFacilityArcadeRewardMultiplier(state), 1);
  assert.equal(applyFacilityArcadeReward(state, 17), 17);
  assert.equal(getFacilityZoneRewardMultiplier(state, 'lab'), 1);
  assert.equal(applyFacilityZoneReward(state, 'lab', 100), 100);

  upgradeFacility(state, 'arcade'); // +8%
  assert.equal(getFacilityArcadeRewardMultiplier(state), 1.08);
  assert.equal(applyFacilityArcadeReward(state, 17), 18); // round(18.36)
  assert.equal(applyFacilityArcadeReward(state, 25), 27); // round(27)

  state.unlockedZones = ['village', 'lab', 'tent', 'karaoke', 'arcade'];
  upgradeFacility(state, 'zone_lab');
  upgradeFacility(state, 'zone_tent');
  upgradeFacility(state, 'zone_karaoke');
  upgradeFacility(state, 'zone_arcade');
  for (const z of ['lab', 'tent', 'karaoke', 'arcade']) {
    assert.equal(getFacilityZoneRewardMultiplier(state, z), 1.04, z);
    assert.equal(applyFacilityZoneReward(state, z, 100), 104, z);
  }
  upgradeTimes(state, 'zone_karaoke', 8); // Lv.10 +36%
  assert.equal(getFacilityZoneRewardMultiplier(state, 'karaoke'), 1.36);
});

test('v110: 노래방 공연 응원 보상에 zone_karaoke 강화가 실제 반영', () => {
  const now = 1800000000000;
  const mk = () => {
    const s = richState(100000000);
    s.unlockedZones = ['village', 'lab', 'tent', 'karaoke', 'arcade'];
    return s;
  };
  const a = mk();
  const b = mk();
  upgradeTimes(b, 'zone_karaoke', 2); // Lv.3 → +8%
  const ra = finishKaraoke(a, 10, now);
  const rb = finishKaraoke(b, 10, now);
  assert.equal(ra.ok, true);
  assert.equal(rb.ok, true);
  assert.equal(ra.grade.grade, rb.grade.grade);
  assert.ok(rb.jelly > ra.jelly, `jelly ${rb.jelly} > ${ra.jelly}`);
  assert.ok(rb.starsGained >= ra.starsGained);
  const buffA = (a.zoneDlc.buffs || []).find(x => x.id === 'karaoke_support');
  const buffB = (b.zoneDlc.buffs || []).find(x => x.id === 'karaoke_support');
  assert.ok(buffA && buffB && buffB.mult > buffA.mult, `buff ${buffB && buffB.mult} > ${buffA && buffA.mult}`);
  assert.ok(Math.abs(rb.jelly / ra.jelly - 1.08) < 0.05);
});

// ===== 4) 저장/복원 =====
test('v110: 강화 후 새로고침(직렬화→정제)에서 레벨·투자 기록 유지', () => {
  const state = richState(5000000);
  state.unlockedZones = ['village', 'lab'];
  upgradeFacility(state, 'cauldron');
  upgradeFacility(state, 'cauldron');
  upgradeFacility(state, 'sharehouse');
  upgradeFacility(state, 'zone_lab');
  const savedSpent = state.facilityLevels.totalJellySpent;

  const clone = JSON.parse(JSON.stringify(state));
  const reloaded = sanitizeLoadedState(clone);
  assert.equal(getFacilityLevel(reloaded, 'cauldron'), 3);
  assert.equal(getFacilityLevel(reloaded, 'sharehouse'), 2);
  assert.equal(getFacilityLevel(reloaded, 'zone_lab'), 2);
  assert.equal(getFacilityLevel(reloaded, 'arcade'), 1);
  assert.equal(reloaded.facilityLevels.totalUpgrades, 2 + 1 + 1);
  assert.equal(reloaded.facilityLevels.totalJellySpent, savedSpent);
  assert.equal(getTotalFacilityUpgrades(reloaded), 4);
  assert.equal(getTotalFacilityLevels(reloaded), FACILITY_IDS.length + 4);
  // 복원 후에도 효과가 유지된다
  assert.equal(getFacilityCpsPct(reloaded), 2 * 2 + 3 + 2);
  assert.equal(getMaxEnergy(reloaded), 54);
  assert.equal(getEnergyRecoverIntervalSec(reloaded), 8);
});

test('v110: 효과 문구 — 시설별 현재/다음 레벨 안내가 값과 함께 나온다', () => {
  const state = richState(5000000);
  assert.deepEqual(getFacilityEffectLines('cauldron', 1, state), ['초당 수익 +0%', '최대 에너지 +0', 'Lv.2 재료 등장 15%']);
  assert.deepEqual(getFacilityEffectLines('sharehouse', 1, state), ['초당 수익 +0%', '에너지 회복 8초 (Lv.3부터 단축)']);
  assert.deepEqual(getFacilityEffectLines('sharehouse', 3, state), ['초당 수익 +6%', '에너지 회복 8초 → 7초']);
  assert.deepEqual(getFacilityEffectLines('arcade', 2, state), ['미니게임 보상 +8%']);
  assert.deepEqual(getFacilityEffectLines('zone_lab', 2, state), ['초당 수익 +2%', '물약 버프 효과 +4%']);
  assert.deepEqual(getFacilityEffectLines('zone_tent', 2, state), ['초당 수익 +2%', '모닥 간식 보상 +4%']);
  assert.deepEqual(getFacilityEffectLines('zone_karaoke', 2, state), ['초당 수익 +2%', '공연 응원 보상 +4%']);
  assert.deepEqual(getFacilityEffectLines('zone_arcade', 2, state), ['초당 수익 +2%', '뽑기 젤리 보상 +4%']);
  assert.deepEqual(getFacilityEffectLines('unknown', 2, state), []);
});
