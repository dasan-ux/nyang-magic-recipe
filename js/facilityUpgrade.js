// 냥이네 마법의 레시피 - v110 「⚒️ 마법 시설 레벨업」
//  · 중앙 마을 핵심 시설 3종(마법의 가마솥 · 냥이네 셰어하우스 · 냥이 오락실)
//  · 4개 존 대표 시설 4종(실험실 연구대 · 캠핑장 화로 · 노래방 무대 · 게임존 오락기) — 열린 존만 강화 가능
//  · 모든 시설 Lv.1~10 · 지수형 젤리 비용 곡선 · 실제 게임플레이 효과에 바로 연결
// 순수 로직 모듈 — DOM 없이 동작하고, 구세이브(필드 없음)에는 안전한 기본값(Lv.1)으로 병합된다.

import { isZoneUnlocked } from './zones.js';

export const FACILITY_STATE_VERSION = 1;
export const FACILITY_MAX_LEVEL = 10;
export const FACILITY_GROUP_LABELS = {
  village: '🏡 중앙 마을 핵심 시설',
  zone: '🗺️ 존 대표 시설'
};

// 효과 수치 (Lv.1 = 0%, 레벨 1 오를 때마다 누적)
export const FACILITY_CAULDRON_ENERGY_PER_LEVEL = 2;     // 최대 에너지 +2 / Lv
export const FACILITY_CAULDRON_SOUP_PCT_PER_LEVEL = 1;   // Lv.2 재료 등장 확률 +1%p / Lv
export const FACILITY_SOUP_BASE_CHANCE = 0.15;           // 모찌의 스프 마법 기본 15%
export const FACILITY_SHAREHOUSE_RECOVERY_MIN = 3;       // 에너지 회복 주기 안전 하한선(초)
export const FACILITY_ARCADE_REWARD_PCT_PER_LEVEL = 8;   // 냥이 오락실 보상 +8% / Lv
export const FACILITY_ZONE_REWARD_PCT_PER_LEVEL = 4;     // 존 시설 활동/버프 보상 +4% / Lv

export const FACILITY_DEFS = [
  {
    id: 'cauldron', group: 'village', name: '마법의 가마솥', shortName: '가마솥', icon: '🍲',
    desc: '보글보글 마법 스프의 심장',
    baseCost: 400, costGrowth: 1.8,
    cpsPctPerLevel: 2, // v113: 8% → 2%/Lv (Lv.10 +18%)
    perkLabel: 'Lv.2 재료 등장 확률'
  },
  {
    id: 'sharehouse', group: 'village', name: '냥이네 셰어하우스', shortName: '셰어하우스', icon: '🏡',
    desc: '고양이들이 포근히 쉬는 집',
    baseCost: 500, costGrowth: 1.8,
    cpsPctPerLevel: 3, // v113: 10% → 3%/Lv (Lv.10 +27%)
    perkLabel: '에너지 회복 주기'
  },
  {
    id: 'arcade', group: 'village', name: '냥이 오락실', shortName: '오락실', icon: '🎮',
    desc: '미니게임과 웃음이 가득한 텐트',
    baseCost: 360, costGrowth: 1.78,
    cpsPctPerLevel: 0,
    arcadeRewardPctPerLevel: FACILITY_ARCADE_REWARD_PCT_PER_LEVEL,
    perkLabel: '미니게임 보상'
  },
  {
    id: 'zone_lab', group: 'zone', zoneId: 'lab', zoneName: '반짝 실험실', name: '반짝 실험실 연구대', shortName: '연구대', icon: '🧪',
    desc: '물약 버프가 더 진해지는 연구대',
    baseCost: 700, costGrowth: 1.78,
    cpsPctPerLevel: 2, // v113: 12% → 2%/Lv (Lv.10 +18%)
    zoneRewardPctPerLevel: FACILITY_ZONE_REWARD_PCT_PER_LEVEL,
    perkLabel: '물약 버프 효과'
  },
  {
    id: 'zone_tent', group: 'zone', zoneId: 'tent', zoneName: '모닥불 캠핑장', name: '모닥불 캠핑장 화로', shortName: '화로', icon: '🔥',
    desc: '모닥불 요리와 낚시의 온기',
    baseCost: 700, costGrowth: 1.78,
    cpsPctPerLevel: 2, // v113: 12% → 2%/Lv (Lv.10 +18%)
    zoneRewardPctPerLevel: FACILITY_ZONE_REWARD_PCT_PER_LEVEL,
    perkLabel: '모닥 간식 보상'
  },
  {
    id: 'zone_karaoke', group: 'zone', zoneId: 'karaoke', zoneName: '냥냥 노래방', name: '냥냥 노래방 무대', shortName: '무대', icon: '🎤',
    desc: '앵콜이 울려 퍼지는 무대',
    baseCost: 700, costGrowth: 1.78,
    cpsPctPerLevel: 2, // v113: 12% → 2%/Lv (Lv.10 +18%)
    zoneRewardPctPerLevel: FACILITY_ZONE_REWARD_PCT_PER_LEVEL,
    perkLabel: '공연 응원 보상'
  },
  {
    id: 'zone_arcade', group: 'zone', zoneId: 'arcade', zoneName: '레트로 게임존', name: '레트로 게임존 오락기', shortName: '오락기', icon: '🕹️',
    desc: '캡슐 뽑기가 더 두둑해지는 오락기',
    baseCost: 700, costGrowth: 1.78,
    cpsPctPerLevel: 2, // v113: 12% → 2%/Lv (Lv.10 +18%)
    zoneRewardPctPerLevel: FACILITY_ZONE_REWARD_PCT_PER_LEVEL,
    perkLabel: '뽑기 젤리 보상'
  }
];

export const FACILITY_IDS = FACILITY_DEFS.map(d => d.id);
const FACILITY_BY_ID = Object.fromEntries(FACILITY_DEFS.map(d => [d.id, d]));

export function getFacilityDef(facilityId) {
  return FACILITY_BY_ID[facilityId] || null;
}

export function getFacilityCpsPctForLevel(facilityId, level) {
  const def = getFacilityDef(facilityId);
  if (!def || !def.cpsPctPerLevel) return 0;
  const lv = clampLevel(level);
  return (lv - 1) * def.cpsPctPerLevel;
}

function clampLevel(v) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(FACILITY_MAX_LEVEL, n));
}

// ============================================================
// state.facilityLevels — 기본값 · 정제(마이그레이션)
//   { version: 1, levels: { cauldron: 1, ... }, totalUpgrades, totalJellySpent, lastUpgradedAt }
// ============================================================
export function createDefaultFacilityLevels() {
  const levels = {};
  for (const id of FACILITY_IDS) levels[id] = 1;
  return { version: FACILITY_STATE_VERSION, levels, totalUpgrades: 0, totalJellySpent: 0, lastUpgradedAt: 0 };
}

function computeTotalUpgrades(levels) {
  let total = 0;
  for (const id of FACILITY_IDS) total += Math.max(0, (Number(levels[id]) || 1) - 1);
  return total;
}

export function sanitizeFacilityLevels(raw) {
  const out = createDefaultFacilityLevels();
  if (!raw || typeof raw !== 'object') return out;
  // levels 객체가 있으면 그 안을, 없으면 raw 자체를 레벨 맵으로 받아들인다(오염/변형 세이브 방어)
  const src = (raw.levels && typeof raw.levels === 'object') ? raw.levels : raw;
  for (const id of FACILITY_IDS) {
    out.levels[id] = clampLevel(src[id]);
  }
  out.totalUpgrades = computeTotalUpgrades(out.levels);
  const spent = Number(raw.totalJellySpent);
  out.totalJellySpent = Number.isFinite(spent) && spent > 0 ? Math.round(spent) : 0;
  const lastAt = Number(raw.lastUpgradedAt);
  out.lastUpgradedAt = Number.isFinite(lastAt) && lastAt > 0 ? Math.round(lastAt) : 0;
  return out;
}

export function ensureFacilityLevels(state) {
  if (!state || typeof state !== 'object') return createDefaultFacilityLevels();
  state.facilityLevels = sanitizeFacilityLevels(state.facilityLevels);
  return state.facilityLevels;
}

export function getFacilityLevel(state, facilityId) {
  if (!getFacilityDef(facilityId)) return 1;
  const fl = state?.facilityLevels;
  const raw = fl?.levels && typeof fl.levels === 'object' ? fl.levels[facilityId] : fl?.[facilityId];
  return clampLevel(raw);
}

export function getTotalFacilityLevels(state) {
  let total = 0;
  for (const id of FACILITY_IDS) total += getFacilityLevel(state, id);
  return total;
}

export function getTotalFacilityUpgrades(state) {
  let total = 0;
  for (const id of FACILITY_IDS) total += getFacilityLevel(state, id) - 1;
  return total;
}

// ============================================================
// 비용 곡선 · 강화 가능 판정 · 원탭 레벨업
// ============================================================
export function getFacilityUpgradeCost(facilityId, currentLevel = 1) {
  const def = getFacilityDef(facilityId);
  if (!def) return 0;
  const lv = clampLevel(currentLevel);
  if (lv >= FACILITY_MAX_LEVEL) return 0;
  const raw = def.baseCost * Math.pow(def.costGrowth, lv - 1);
  return Math.max(10, Math.round(raw / 10) * 10);
}

export function isFacilityLocked(state, facilityId) {
  const def = getFacilityDef(facilityId);
  if (!def || !def.zoneId) return false;
  return !isZoneUnlocked(state, def.zoneId);
}

export function canUpgradeFacility(state, facilityId) {
  const def = getFacilityDef(facilityId);
  if (!def) return { ok: false, reason: 'unknown', facilityId };
  const level = getFacilityLevel(state, facilityId);
  const maxLevel = FACILITY_MAX_LEVEL;
  if (isFacilityLocked(state, facilityId)) {
    return { ok: false, reason: 'locked', facilityId, def, level, maxLevel, zoneId: def.zoneId, zoneName: def.zoneName };
  }
  if (level >= maxLevel) {
    return { ok: false, reason: 'max', facilityId, def, level, cost: 0, maxLevel };
  }
  const cost = getFacilityUpgradeCost(facilityId, level);
  const jelly = Math.max(0, Number(state?.jelly) || 0);
  if (jelly < cost) {
    return { ok: false, reason: 'cost', facilityId, def, level, cost, missing: cost - jelly, maxLevel };
  }
  return { ok: true, reason: 'ok', facilityId, def, level, nextLevel: level + 1, cost, maxLevel };
}

export function upgradeFacility(state, facilityId, now = Date.now()) {
  if (!state || typeof state !== 'object') return { ok: false, reason: 'no-state', facilityId };
  const check = canUpgradeFacility(state, facilityId);
  if (!check.ok) return check;
  const fl = sanitizeFacilityLevels(state.facilityLevels);
  const prevLevel = check.level;
  const level = prevLevel + 1;
  state.jelly = Math.max(0, (Number(state.jelly) || 0) - check.cost);
  fl.levels[facilityId] = level;
  fl.totalUpgrades = computeTotalUpgrades(fl.levels);
  fl.totalJellySpent = Math.round((fl.totalJellySpent || 0) + check.cost);
  fl.lastUpgradedAt = Number.isFinite(Number(now)) ? Number(now) : Date.now();
  state.facilityLevels = fl;
  return {
    ok: true, reason: 'ok', facilityId, def: check.def,
    prevLevel, level, cost: check.cost,
    isMax: level >= FACILITY_MAX_LEVEL,
    totalUpgrades: fl.totalUpgrades, totalJellySpent: fl.totalJellySpent
  };
}

// ============================================================
// 실제 게임플레이 효과 — 기존 곱연산 체인에 배율로 합류
// ============================================================

// 1) 전체 CPS: 강화한 시설의 레벨 보너스를 합연산(%)으로 모아 ×(1 + pct/100) (Lv.1만 있으면 정확히 1)
export function getFacilityCpsPct(state) {
  let pct = 0;
  for (const def of FACILITY_DEFS) {
    if (!def.cpsPctPerLevel) continue;
    pct += (getFacilityLevel(state, def.id) - 1) * def.cpsPctPerLevel;
  }
  return pct;
}

export function getFacilityCpsMultiplier(state) {
  const pct = getFacilityCpsPct(state);
  return pct > 0 ? Math.round((1 + pct / 100) * 1000) / 1000 : 1;
}

// 2) 마법의 가마솥: 최대 에너지 +2 / Lv · Lv.2 재료 등장 확률 +1%p / Lv
export function getFacilityMaxEnergyBonus(state) {
  return (getFacilityLevel(state, 'cauldron') - 1) * FACILITY_CAULDRON_ENERGY_PER_LEVEL;
}

export function getFacilitySoupLv2BonusPct(state) {
  return (getFacilityLevel(state, 'cauldron') - 1) * FACILITY_CAULDRON_SOUP_PCT_PER_LEVEL;
}

export function getFacilitySoupLv2Chance(state) {
  return Math.min(0.99, FACILITY_SOUP_BASE_CHANCE + getFacilitySoupLv2BonusPct(state) / 100);
}

// 3) 냥이네 셰어하우스: 에너지 회복 주기 소폭 단축 (Lv.3·6·9마다 -1초 · 하한 3초)
export function getFacilityBaseEnergyInterval(state) {
  return (state?.ownedCats || []).includes('peach') ? 6 : 8;
}

export function getFacilityEnergyRecoveryReduction(state) {
  const lv = getFacilityLevel(state, 'sharehouse');
  return Math.min(3, Math.floor(lv / 3));
}

export function getFacilityEnergyRecoveryInfo(state) {
  const base = getFacilityBaseEnergyInterval(state);
  const reduction = getFacilityEnergyRecoveryReduction(state);
  return { base, reduction, interval: Math.max(FACILITY_SHAREHOUSE_RECOVERY_MIN, base - reduction) };
}

// 4) 냥이 오락실: 미니게임·젤리 보상 +8% / Lv
export function getFacilityArcadeRewardPct(state) {
  return (getFacilityLevel(state, 'arcade') - 1) * FACILITY_ARCADE_REWARD_PCT_PER_LEVEL;
}

export function getFacilityArcadeRewardMultiplier(state) {
  const pct = getFacilityArcadeRewardPct(state);
  return pct > 0 ? Math.round((1 + pct / 100) * 1000) / 1000 : 1;
}

export function applyFacilityArcadeReward(state, amount) {
  const v = Math.max(0, Number(amount) || 0);
  const mult = getFacilityArcadeRewardMultiplier(state);
  return mult === 1 ? Math.round(v) : Math.max(0, Math.round(v * mult));
}

// 5) 존 대표 시설: 해당 존 활동 보상/버프 +4% / Lv
export function getFacilityZoneDefId(zoneId) {
  return `zone_${zoneId}`;
}

export function getFacilityZoneRewardPct(state, zoneId) {
  const def = getFacilityDef(getFacilityZoneDefId(zoneId));
  if (!def || !def.zoneRewardPctPerLevel) return 0;
  return (getFacilityLevel(state, def.id) - 1) * def.zoneRewardPctPerLevel;
}

export function getFacilityZoneRewardMultiplier(state, zoneId) {
  const pct = getFacilityZoneRewardPct(state, zoneId);
  return pct > 0 ? Math.round((1 + pct / 100) * 1000) / 1000 : 1;
}

export function applyFacilityZoneReward(state, zoneId, amount) {
  const v = Math.max(0, Number(amount) || 0);
  const mult = getFacilityZoneRewardMultiplier(state, zoneId);
  return mult === 1 ? Math.round(v) : Math.max(0, Math.round(v * mult));
}

// ============================================================
// 효과 문구 (UI · 토스트 공용)
// ============================================================
export function getFacilityEffectLines(facilityId, level, state = null) {
  const def = getFacilityDef(facilityId);
  if (!def) return [];
  const lv = clampLevel(level);
  const up = lv - 1;
  const lines = [];
  if (def.cpsPctPerLevel) lines.push(`초당 수익 +${up * def.cpsPctPerLevel}%`);
  if (facilityId === 'cauldron') {
    lines.push(`최대 에너지 +${up * FACILITY_CAULDRON_ENERGY_PER_LEVEL}`);
    lines.push(`Lv.2 재료 등장 ${Math.round((FACILITY_SOUP_BASE_CHANCE + up * FACILITY_CAULDRON_SOUP_PCT_PER_LEVEL / 100) * 100)}%`);
  } else if (facilityId === 'sharehouse') {
    const base = getFacilityBaseEnergyInterval(state);
    const red = Math.min(3, Math.floor(lv / 3));
    lines.push(red > 0
      ? `에너지 회복 ${base}초 → ${Math.max(FACILITY_SHAREHOUSE_RECOVERY_MIN, base - red)}초`
      : `에너지 회복 ${base}초 (Lv.3부터 단축)`);
  } else if (facilityId === 'arcade') {
    lines.push(`미니게임 보상 +${up * FACILITY_ARCADE_REWARD_PCT_PER_LEVEL}%`);
  } else if (def.zoneId) {
    lines.push(`${def.perkLabel} +${up * (def.zoneRewardPctPerLevel || FACILITY_ZONE_REWARD_PCT_PER_LEVEL)}%`);
  }
  return lines;
}
