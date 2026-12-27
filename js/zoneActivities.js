// 냥이네 마법의 레시피 - v99 「존 DLC 1단계: 4개 존 전용 활동 & 보상 루프」
//  · 🧪 실험실: 버프 포션 3종 조제/사용
//  · 🔥 캠핑장: 호수 낚시(원탭 타이밍) · 모닥불 요리 3종 · 우리 냥이에게 주기
//  · 🎤 노래방: 응원 미니공연(리듬 탭) → C/B/A/S 등급 보상 + 응원 버프
//  · 🕹️ 게임존: 한정 캡슐 뽑기(일일 무료 1회 + 1회/5회) · 스페셜 기념품 고유 ID
//
// 이 모듈은 상태(state.zoneDlc) 정제·로직·뷰(HTML 문자열)를 담는다.
// v100~v102 확장을 위해 완료 횟수(stats), 전용 아이템 ID·수량(inventory/ingredients),
// 기념품 고유 ID(trophies), 뽑기 누적 횟수(stats.arcade)를 모두 state.zoneDlc 안에 버전과 함께 기록한다.
// 데이터·로직만 쓰는 코드는 DOM에 의존하지 않으므로 node:test 또는 브라우저 모듈 테스트로 검증할 수 있다.

import { getKstDateKey } from './limitedShop.js';
import { icon } from './art/icons.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon, niconForEmoji, iconText } from './icons.js';
// v109: 날씨 보너스(눈→별 +15% · 비→젤리 +15%)와 하트 호감도 상승
import { getWeatherStarMultiplier, getWeatherJellyMultiplier, addAffectionToOwned } from './cozyLife.js';
// v110: 존 대표 시설 강화 보너스(실험실 물약 버프 · 캠핑장 간식 · 노래방 응원 · 게임존 뽑기 보상 +4%/Lv)
import { getFacilityZoneRewardMultiplier, applyFacilityZoneReward } from './facilityUpgrade.js';
// v100: 존 한정 수집품 도감 · 영구 보너스 (순수 데이터/로직 모듈)
import {
  getCodexItems, recordCodexItem, rollLabResearchDrop, rollChanceDrop,
  CAMP_FISH_DROP, CAMP_COOK_DROP,
  sanitizeCodexState, createDefaultCodexState,
  getZoneCodexBonuses, getZoneCodexStarMultiplier,
  renderZoneCodexButton
} from './zoneCodex.js';
// v102: 마스코트 스토리·전용 퀘스트 — 존 활동 모달 헤더의 `📜 퀘스트` 버튼(보상 대기 `!` 배지)
// (zoneQuests.js는 이 모듈의 함수를 호출 시점에만 사용하므로 순환 참조가 안전하다)
import { renderZoneQuestButton } from './zoneQuests.js';

// ===== 존별 활동 메타 =====
export const ZONE_ACTIVITY_INFO = {
  lab: {
    zoneId: 'lab', icon: '🧪', title: '마법 물약 연구소', badge: '반짝 실험실 전용 활동',
    desc: '발바닥 젤리와 소망 별로 10분 버프 물약을 조합해요. 만든 물약은 보관했다가 필요할 때 바로 사용!',
    chipLabel: '물약 연구소', chipSub: '버프 포션 3종 조합'
  },
  tent: {
    zoneId: 'tent', icon: '🔥', title: '불멍 요리 & 호수 낚시', badge: '모닥불 캠핑장 전용 활동',
    desc: '호수에서 원탭 타이밍으로 물고기를 낚고, 모닥불 요리로 특별 간식을 만들어 우리 냥이에게 선물해요.',
    chipLabel: '불멍 요리 · 낚시', chipSub: '호수 낚시 · 모닥불 요리'
  },
  karaoke: {
    zoneId: 'karaoke', icon: '🎤', title: '냥냥 응원 미니공연', badge: '냥냥 노래방 전용 활동',
    desc: '7초짜리 리듬 탭 공연! 5개의 박자를 맞혀 콤보 점수를 올리면 등급별 별·젤리와 10분 응원 버프를 받아요.',
    chipLabel: '응원 미니공연', chipSub: '리듬 탭 · 등급 버프'
  },
  arcade: {
    zoneId: 'arcade', icon: '🕹️', title: '한정 캡슐 뽑기', badge: '레트로 게임존 전용 활동',
    desc: '매일 1회 무료! 캡슐을 열면 대량 젤리·별·에너지부터 실험실 물약, 캠핑 간식, 게임존 한정 기념품까지!',
    chipLabel: '캡슐 뽑기', chipSub: '일일 무료 1회 · 기념품'
  }
};

// ===== 버프 정의 =====
// kind: 'cps' = 전체 젤리 수익 배율, 'star' = 별 획득량 배율
export const BUFF_DEFS = {
  lab_gold: { id: 'lab_gold', name: '황금 젤리 물약', icon: '🌟', kind: 'cps', source: 'lab', durationSec: 600 },
  lab_luck: { id: 'lab_luck', name: '행운 별빛 포션', icon: '✨', kind: 'star', source: 'lab', durationSec: 600 },
  camp_mood_marshmallow: { id: 'camp_mood_marshmallow', name: '달콤 기분 버프', icon: '🍡', kind: 'cps', source: 'tent', durationSec: 180 },
  camp_mood_fishgrill: { id: 'camp_mood_fishgrill', name: '든든 기분 버프', icon: '🐠', kind: 'cps', source: 'tent', durationSec: 300 },
  camp_mood_starstew: { id: 'camp_mood_starstew', name: '별빛 기분 버프', icon: '🍲', kind: 'cps', source: 'tent', durationSec: 600 },
  karaoke_support: { id: 'karaoke_support', name: '응원 버프', icon: '🎤', kind: 'cps', source: 'karaoke', durationSec: 600 },
  // v101: 돌발 깜짝 이벤트 「달빛 앙코르 타임」 기분 보너스
  event_encore_mood: { id: 'event_encore_mood', name: '달빛 앙코르 기분 보너스', icon: '🌙', kind: 'cps', source: 'karaoke', durationSec: 300 }
};

export const LAB_CRAFT_COOLDOWN_MS = 8000;
export const POTION_INVENTORY_CAP = 5;

export const POTIONS = [
  {
    id: 'potion_gold', name: '황금 젤리 물약', icon: '🌟', buffId: 'lab_gold', buffMult: 2,
    costJelly: 500, costStars: 5, kind: 'buff',
    short: '10분 · 전체 수익 ×2',
    desc: '반짝이는 황금빛 물약. 10분간 전체 젤리 수익(CPS)이 2배가 돼요.'
  },
  {
    id: 'potion_energy', name: '반짝 에너지 엘릭서', icon: '⚡', energy: 30, kind: 'energy',
    costJelly: 300, costStars: 2,
    short: '즉시 · 에너지 +30',
    desc: '톡 쏘는 민트빛 엘릭서. 마법 에너지를 30 즉시 회복해요.'
  },
  {
    id: 'potion_luck', name: '행운 별빛 포션', icon: '✨', buffId: 'lab_luck', buffMult: 1.5, kind: 'buff',
    costJelly: 400, costStars: 3,
    short: '10분 · 별 획득 +50%',
    desc: '별가루가 반짝이는 보랏빛 포션. 10분간 모든 별 획득량이 50% 늘어요.'
  }
];

// ===== 캠핑장 =====
export const FISHING_COOLDOWN_MS = 30000;
export const FISHING_ENERGY_COST = 2;
export const FISHING_WINDOW_MS = 1500; // 0 → 100% → 0 핑퐁 1회(1.5초)

export const FISH = [
  { id: 'fish_silver', name: '은빛 붕어', icon: '🐟', rarity: 'common', desc: '반짝이는 은비늘 붕어' },
  { id: 'fish_star', name: '별빛 송어', icon: '✨', rarity: 'rare', desc: '몸에 별가루가 흐르는 송어' },
  { id: 'fish_gold', name: '황금 잉어', icon: '🏆', rarity: 'epic', desc: '호수 속 전설의 황금 잉어' }
];

export const CAMP_SNACKS = [
  {
    id: 'camp_marshmallow', name: '마시멜로 꼬치', icon: '🍡',
    costJelly: 180, costStars: 0, fishCost: {},
    buffId: 'camp_mood_marshmallow', buffMult: 1.10,
    hearts: 12, stars: 2, jelly: 300, exp: 40,
    short: '♥+12 · ★+2 · 🐾+300 · 3분 수익 +10%',
    desc: '모닥불에 노릇하게 구운 달콤한 마시멜로'
  },
  {
    id: 'camp_fishgrill', name: '호수 생선구이', icon: '🐠',
    costJelly: 120, costStars: 0, fishCost: { fish_silver: 1 },
    buffId: 'camp_mood_fishgrill', buffMult: 1.15,
    hearts: 25, stars: 5, jelly: 800, exp: 90,
    short: '♥+25 · ★+5 · 🐾+800 · 5분 수익 +15%',
    desc: '방금 낚은 생선을 모닥불에 구워낸 별미'
  },
  {
    id: 'camp_starstew', name: '별빛 스튜', icon: '🍲',
    costJelly: 300, costStars: 2, fishCost: { fish_star: 1, fish_gold: 1 },
    buffId: 'camp_mood_starstew', buffMult: 1.25,
    hearts: 60, stars: 14, jelly: 2500, exp: 260,
    short: '♥+60 · ★+14 · 🐾+2,500 · 10분 수익 +25%',
    desc: '별빛 송어와 황금 잉어를 우려낸 캠핑장 최고급 스튜'
  }
];

// ===== 노래방 =====
export const KARAOKE_DURATION_MS = 7000;
export const KARAOKE_COOLDOWN_MS = 15000;
export const KARAOKE_NOTE_TIMES = [0.14, 0.31, 0.49, 0.67, 0.84]; // 0~1 진행률
export const KARAOKE_PERFECT_MS = 240;
export const KARAOKE_GOOD_MS = 480;

export const KARAOKE_GRADES = [
  { grade: 'S', minScore: 9, label: '전설의 가수!', jelly: 1200, stars: 22, buffMult: 1.80 },
  { grade: 'A', minScore: 7, label: '앵콜 요청!', jelly: 700, stars: 14, buffMult: 1.55 },
  { grade: 'B', minScore: 4, label: '흥겨운 무대', jelly: 400, stars: 9, buffMult: 1.40 },
  { grade: 'C', minScore: 0, label: '따뜻한 박수', jelly: 200, stars: 5, buffMult: 1.30 }
];

export function karaokeGradeForScore(score) {
  const s = Number(score) || 0;
  return KARAOKE_GRADES.find(g => s >= g.minScore) || KARAOKE_GRADES[KARAOKE_GRADES.length - 1];
}

// ===== 게임존 뽑기 =====
export const GACHA_SINGLE_COST = 1000;
export const GACHA_FIVE_COST = 4500; // 10% 할인
export const GACHA_DAILY_FREE_COUNT = 1;
// v113: 반복형 수익 일일 상한 — 노래방 보상 공연 5회/일, 유료 캡슐 뽑기 10회/일
export const KARAOKE_DAILY_REWARD_CAP = 5;
export const GACHA_DAILY_PAID_LIMIT = 10;

export const GACHA_RARITIES = {
  common: { key: 'common', label: '일반', pct: 55, color: '#8A7A68', bg: '#F6F1E8' },
  rare: { key: 'rare', label: '레어', pct: 30, color: '#2F7DC2', bg: '#EAF3FC' },
  epic: { key: 'epic', label: '에픽', pct: 12, color: '#7A4BC2', bg: '#F2EBFC' },
  legend: { key: 'legend', label: '전설', pct: 3, color: '#C98A12', bg: '#FFF4D6' }
};
const RARITY_ORDER = ['common', 'rare', 'epic', 'legend'];

// v100 수집 도감과 바로 이어지는 게임존 한정 스페셜 기념품 (고유 ID 고정 — 도감 게임존 5종과 동일)
export const TROPHIES = getCodexItems('arcade');

// ===== 공통 유틸 =====
function fmtNum(n) {
  const safe = Number.isFinite(Number(n)) ? Number(n) : 0;
  const num = Math.floor(safe);
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 10000) return (num / 1000).toFixed(1) + 'K';
  return num.toLocaleString('ko-KR');
}

function toNonNegInt(v, max = 999999) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

function randInt(min, max, rng) {
  return min + Math.floor(rng() * (max - min + 1));
}

function pickOne(arr, rng) {
  return arr[Math.min(arr.length - 1, Math.max(0, Math.floor(rng() * arr.length)))];
}

// ===== 상태 기본값 · 정제 =====
// v101: 돌발 방문·깜짝 이벤트 상태 기본 골격 (상세 정제는 zoneEvents.js의 sanitizeZoneEventsState)
export function createDefaultZoneEventsShape() {
  return {
    active: null,
    nextSpawnAt: 0,
    historyCount: 0,
    byZone: { lab: 0, tent: 0, karaoke: 0, arcade: 0 },
    lastZoneId: ''
  };
}

// v102: 마스코트 스토리 퀘스트 상태 기본 골격 (상세 정제는 zoneQuests.js의 sanitizeZoneQuestsState)
export const ZONE_QUEST_TITLE_CPS_PCT = 3; // v113: 칭호 1개당 영구 전체 수익 +3% (4개 올클리어 +12%)
export const ZONE_QUEST_IDS = [
  'lab_1', 'lab_2', 'lab_3',
  'tent_1', 'tent_2', 'tent_3',
  'karaoke_1', 'karaoke_2', 'karaoke_3',
  'arcade_1', 'arcade_2', 'arcade_3'
];
export const ZONE_QUEST_TITLE_IDS = ['lab_master', 'tent_master', 'karaoke_master', 'arcade_master'];
const ZONE_QUEST_FINALE_TITLE = { lab_3: 'lab_master', tent_3: 'tent_master', karaoke_3: 'karaoke_master', arcade_3: 'arcade_master' };

export function createDefaultZoneQuestsShape() {
  return { claimed: {}, titles: [], unseenReady: [] };
}

function sanitizeZoneQuestsShallow(raw) {
  const out = createDefaultZoneQuestsShape();
  if (!raw || typeof raw !== 'object') return out;
  const rc = raw.claimed && typeof raw.claimed === 'object' ? raw.claimed : {};
  for (const id of ZONE_QUEST_IDS) {
    const t = Number(rc[id]);
    if (Number.isFinite(t) && t > 0) out.claimed[id] = t;
  }
  if (Array.isArray(raw.titles)) {
    for (const tid of ZONE_QUEST_TITLE_IDS) if (raw.titles.includes(tid) && !out.titles.includes(tid)) out.titles.push(tid);
  }
  // 3화 수령 기록이 있으면 칭호도 함께 보정한다 (무손실)
  for (const [qid, tid] of Object.entries(ZONE_QUEST_FINALE_TITLE)) {
    if (out.claimed[qid] && !out.titles.includes(tid)) out.titles.push(tid);
  }
  if (Array.isArray(raw.unseenReady)) {
    for (const id of raw.unseenReady) {
      if (ZONE_QUEST_IDS.includes(id) && !out.claimed[id] && !out.unseenReady.includes(id)) out.unseenReady.push(id);
    }
  }
  return out;
}

function sanitizeZoneEventsShallow(raw, now) {
  const out = createDefaultZoneEventsShape();
  if (!raw || typeof raw !== 'object') return out;
  out.historyCount = toNonNegInt(raw.historyCount, 999999);
  const bz = raw.byZone && typeof raw.byZone === 'object' ? raw.byZone : {};
  for (const zid of ['lab', 'tent', 'karaoke', 'arcade']) out.byZone[zid] = toNonNegInt(bz[zid], 999999);
  if (['lab', 'tent', 'karaoke', 'arcade'].includes(raw.lastZoneId)) out.lastZoneId = raw.lastZoneId;
  const ns = Number(raw.nextSpawnAt);
  if (Number.isFinite(ns) && ns > 0) out.nextSpawnAt = Math.min(ns, now + 24 * 3600 * 1000);
  const a = raw.active;
  if (a && typeof a === 'object') {
    const startedAt = Number(a.startedAt);
    const endsAt = Number(a.endsAt);
    const templateId = typeof a.templateId === 'string' ? a.templateId.slice(0, 60) : '';
    if (['lab', 'tent', 'karaoke', 'arcade'].includes(a.zoneId) && templateId
      && Number.isFinite(startedAt) && startedAt > 0 && Number.isFinite(endsAt) && endsAt > startedAt) {
      const clean = {
        id: typeof a.id === 'string' && a.id ? a.id.slice(0, 80) : `evt_${startedAt}_${a.zoneId}_${templateId}`,
        zoneId: a.zoneId,
        templateId,
        startedAt,
        endsAt,
        claimed: !!a.claimed
      };
      const claimedAt = Number(a.claimedAt);
      if (Number.isFinite(claimedAt) && claimedAt > 0) clean.claimedAt = claimedAt;
      out.active = clean;
    } else {
      // 망가진 활성 이벤트는 버리고 바로 새 이벤트를 띄울 수 있게 한다
      out.nextSpawnAt = 0;
    }
  }
  return out;
}

export function createDefaultZoneDlcState() {
  return {
    version: 4,
    buffs: [],
    inventory: {},
    ingredients: {},
    trophies: {},
    codex: createDefaultCodexState(),
    events: createDefaultZoneEventsShape(),
    quests: createDefaultZoneQuestsShape(),
    stats: {
      lab: { crafted: 0, used: 0 },
      tent: { fished: 0, cooked: 0, fed: 0 },
      karaoke: { performances: 0, bestScore: 0, bestGrade: '', sGrades: 0 },
      arcade: {
        pulls: 0, paidPulls: 0, freePulls: 0, legendCount: 0,
        rarityCounts: { common: 0, rare: 0, epic: 0, legend: 0 }
      }
    },
    cooldowns: { labCraftUntil: 0, tentFishUntil: 0, karaokeUntil: 0 },
    daily: { dateKey: '', arcadeFreeUsed: false, karaokeRewarded: 0, gachaPaidPulls: 0 }
  };
}

// 구세이브(zoneDlc 없음)도 기본값으로 안전하게 병합한다. 만료된 버프는 불러올 때 걷어낸다.
export function sanitizeZoneDlcState(raw, now = Date.now()) {
  const out = createDefaultZoneDlcState();
  if (!raw || typeof raw !== 'object') return out;

  if (Array.isArray(raw.buffs)) {
    for (const b of raw.buffs) {
      if (!b || typeof b !== 'object') continue;
      const def = BUFF_DEFS[b.id];
      if (!def) continue;
      const endsAt = Number(b.endsAt);
      if (!Number.isFinite(endsAt) || endsAt <= now) continue;
      const mult = Math.max(1, Math.min(3, Number(b.mult) || 1));
      const prev = out.buffs.find(x => x.id === def.id);
      if (prev) {
        if (endsAt > prev.endsAt) prev.endsAt = endsAt;
        prev.mult = Math.max(prev.mult, mult);
        continue;
      }
      out.buffs.push({
        id: def.id, name: def.name, icon: def.icon, kind: def.kind, source: def.source,
        mult, endsAt,
        appliedAt: Number.isFinite(Number(b.appliedAt)) ? Number(b.appliedAt) : now
      });
    }
  }

  const invKeys = new Set([...POTIONS.map(p => p.id), ...CAMP_SNACKS.map(s => s.id)]);
  if (raw.inventory && typeof raw.inventory === 'object') {
    for (const [k, v] of Object.entries(raw.inventory)) {
      if (!invKeys.has(k)) continue;
      const n = toNonNegInt(v, 99);
      if (n > 0) out.inventory[k] = n;
    }
  }

  const fishKeys = new Set(FISH.map(f => f.id));
  if (raw.ingredients && typeof raw.ingredients === 'object') {
    for (const [k, v] of Object.entries(raw.ingredients)) {
      if (!fishKeys.has(k)) continue;
      const n = toNonNegInt(v, 9999);
      if (n > 0) out.ingredients[k] = n;
    }
  }

  const trophyIds = new Set(TROPHIES.map(t => t.id));
  if (raw.trophies && typeof raw.trophies === 'object') {
    for (const [k, v] of Object.entries(raw.trophies)) {
      if (!trophyIds.has(k)) continue;
      if (typeof v === 'number') {
        const c = toNonNegInt(v, 999);
        if (c > 0) out.trophies[k] = { count: c, firstAt: now };
      } else if (v && typeof v === 'object') {
        const c = toNonNegInt(v.count, 999);
        if (c > 0) out.trophies[k] = { count: c, firstAt: Number.isFinite(Number(v.firstAt)) ? Number(v.firstAt) : now };
      }
    }
  }

  const rs = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  const rlab = rs.lab && typeof rs.lab === 'object' ? rs.lab : {};
  const rtent = rs.tent && typeof rs.tent === 'object' ? rs.tent : {};
  const rkar = rs.karaoke && typeof rs.karaoke === 'object' ? rs.karaoke : {};
  const rarc = rs.arcade && typeof rs.arcade === 'object' ? rs.arcade : {};
  const rrc = rarc.rarityCounts && typeof rarc.rarityCounts === 'object' ? rarc.rarityCounts : {};
  out.codex = sanitizeCodexState(raw.codex, now);
  out.events = sanitizeZoneEventsShallow(raw.events, now);
  out.quests = sanitizeZoneQuestsShallow(raw.quests);

  out.stats = {
    lab: { crafted: toNonNegInt(rlab.crafted), used: toNonNegInt(rlab.used) },
    tent: { fished: toNonNegInt(rtent.fished), cooked: toNonNegInt(rtent.cooked), fed: toNonNegInt(rtent.fed) },
    karaoke: {
      performances: toNonNegInt(rkar.performances),
      bestScore: toNonNegInt(rkar.bestScore, 999),
      bestGrade: ['S', 'A', 'B', 'C'].includes(rkar.bestGrade) ? rkar.bestGrade : '',
      sGrades: toNonNegInt(rkar.sGrades, 9999)
    },
    arcade: {
      pulls: toNonNegInt(rarc.pulls),
      paidPulls: toNonNegInt(rarc.paidPulls),
      freePulls: toNonNegInt(rarc.freePulls),
      legendCount: toNonNegInt(rarc.legendCount),
      rarityCounts: {
        common: toNonNegInt(rrc.common), rare: toNonNegInt(rrc.rare),
        epic: toNonNegInt(rrc.epic), legend: toNonNegInt(rrc.legend)
      }
    }
  };

  const rc = raw.cooldowns && typeof raw.cooldowns === 'object' ? raw.cooldowns : {};
  const clampUntil = (v) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.min(n, now + 24 * 3600 * 1000);
  };
  out.cooldowns = {
    labCraftUntil: clampUntil(rc.labCraftUntil),
    tentFishUntil: clampUntil(rc.tentFishUntil),
    karaokeUntil: clampUntil(rc.karaokeUntil)
  };

  const rd = raw.daily && typeof raw.daily === 'object' ? raw.daily : {};
  out.daily = {
    dateKey: typeof rd.dateKey === 'string' ? rd.dateKey : '',
    arcadeFreeUsed: !!rd.arcadeFreeUsed,
    // v113: 반복형 수익 일일 상한 카운터 (노래방 보상 공연 수 · 유료 뽑기 횟수)
    karaokeRewarded: toNonNegInt(rd.karaokeRewarded, 999),
    gachaPaidPulls: toNonNegInt(rd.gachaPaidPulls, 999)
  };
  return out;
}

// 항상 안전한 zoneDlc 객체를 보장한다 (구세이브 필드 병합용)
export function ensureZoneDlcState(state) {
  if (!state || typeof state !== 'object') return createDefaultZoneDlcState();
  if (!state.zoneDlc || typeof state.zoneDlc !== 'object') {
    state.zoneDlc = createDefaultZoneDlcState();
    return state.zoneDlc;
  }
  const z = state.zoneDlc;
  const def = createDefaultZoneDlcState();
  if (typeof z.version !== 'number' || z.version < 4) z.version = 4;
  if (!Array.isArray(z.buffs)) z.buffs = [];
  if (!z.inventory || typeof z.inventory !== 'object') z.inventory = {};
  if (!z.ingredients || typeof z.ingredients !== 'object') z.ingredients = {};
  if (!z.trophies || typeof z.trophies !== 'object') z.trophies = {};
  if (!z.codex || typeof z.codex !== 'object') z.codex = createDefaultCodexState();
  if (!z.codex.discovered || typeof z.codex.discovered !== 'object') z.codex.discovered = {};
  if (!Array.isArray(z.codex.unseen)) z.codex.unseen = [];
  if (!z.events || typeof z.events !== 'object') z.events = createDefaultZoneEventsShape();
  if (!('active' in z.events)) z.events.active = null;
  if (!Number.isFinite(Number(z.events.nextSpawnAt)) || z.events.nextSpawnAt < 0) z.events.nextSpawnAt = 0;
  if (!Number.isFinite(Number(z.events.historyCount)) || z.events.historyCount < 0) z.events.historyCount = 0;
  if (!z.events.byZone || typeof z.events.byZone !== 'object') z.events.byZone = { lab: 0, tent: 0, karaoke: 0, arcade: 0 };
  for (const zid of ['lab', 'tent', 'karaoke', 'arcade']) {
    if (!Number.isFinite(Number(z.events.byZone[zid])) || z.events.byZone[zid] < 0) z.events.byZone[zid] = 0;
  }
  if (typeof z.events.lastZoneId !== 'string') z.events.lastZoneId = '';
  if (!z.quests || typeof z.quests !== 'object') z.quests = createDefaultZoneQuestsShape();
  if (!z.quests.claimed || typeof z.quests.claimed !== 'object') z.quests.claimed = {};
  if (!Array.isArray(z.quests.titles)) z.quests.titles = [];
  if (!Array.isArray(z.quests.unseenReady)) z.quests.unseenReady = [];
  if (!z.stats || typeof z.stats !== 'object') z.stats = def.stats;
  for (const key of ['lab', 'tent', 'karaoke', 'arcade']) {
    if (!z.stats[key] || typeof z.stats[key] !== 'object') z.stats[key] = def.stats[key];
  }
  if (!z.stats.arcade.rarityCounts || typeof z.stats.arcade.rarityCounts !== 'object') {
    z.stats.arcade.rarityCounts = { common: 0, rare: 0, epic: 0, legend: 0 };
  }
  if (!Number.isFinite(Number(z.stats.karaoke.sGrades))) z.stats.karaoke.sGrades = 0;
  if (!z.cooldowns || typeof z.cooldowns !== 'object') z.cooldowns = { ...def.cooldowns };
  if (!z.daily || typeof z.daily !== 'object') z.daily = { ...def.daily };
  if (typeof z.daily.dateKey !== 'string') z.daily.dateKey = '';
  if (!Number.isFinite(Number(z.daily.karaokeRewarded)) || z.daily.karaokeRewarded < 0) z.daily.karaokeRewarded = 0;
  if (!Number.isFinite(Number(z.daily.gachaPaidPulls)) || z.daily.gachaPaidPulls < 0) z.daily.gachaPaidPulls = 0;
  return z;
}

// KST 자정에 일일 무료 뽑기 초기화. 날짜가 바뀌었으면 true
export function ensureZoneDlcDaily(state, now = Date.now()) {
  const z = ensureZoneDlcState(state);
  const today = getKstDateKey(now);
  if (z.daily.dateKey !== today) {
    z.daily.dateKey = today;
    z.daily.arcadeFreeUsed = false;
    z.daily.karaokeRewarded = 0;
    z.daily.gachaPaidPulls = 0;
    return true;
  }
  return false;
}

// 만료된 버프 제거. 제거된 개수를 반환
export function pruneExpiredBuffs(state, now = Date.now()) {
  const z = state && state.zoneDlc;
  if (!z || !Array.isArray(z.buffs)) return 0;
  const before = z.buffs.length;
  z.buffs = z.buffs.filter(b => b && BUFF_DEFS[b.id] && Number(b.endsAt) > now);
  return before - z.buffs.length;
}

// ===== 활성 버프 · 배율 =====
export function getActiveBuffs(state, now = Date.now()) {
  const z = state && state.zoneDlc;
  if (!z || !Array.isArray(z.buffs)) return [];
  return z.buffs
    .filter(b => b && BUFF_DEFS[b.id] && Number(b.endsAt) > now)
    .slice()
    .sort((a, b) => a.endsAt - b.endsAt);
}

// v102/v113: 획득한 마스코트 칭호 수 × 3% (영구 전체 수익 보너스) — 4개 올클리어 +12%
export function getZoneQuestTitleCpsPct(state) {
  const q = state && state.zoneDlc && state.zoneDlc.quests;
  if (!q || !Array.isArray(q.titles)) return 0;
  let count = 0;
  for (const tid of ZONE_QUEST_TITLE_IDS) if (q.titles.includes(tid)) count += 1;
  return count * ZONE_QUEST_TITLE_CPS_PCT;
}

export function getZoneQuestIncomeMultiplier(state) {
  const pct = getZoneQuestTitleCpsPct(state);
  return pct > 0 ? Math.round((1 + pct / 100) * 1000) / 1000 : 1;
}

// 실제 CPS 계산(getIncomePerSec)에 곱해지는 배율 — 켜진 수익 버프를 모두 곱하고,
// v100/v113 도감 영구 보너스(각 존 3종 +3% · 5종 +5%)와 v102 마스코트 칭호 보너스(칭호당 +3%)를
// 합연산(백분율 합) 배율로 곱한다 (×2 · 도감 +30% · 칭호 +20% → ×3.0)
export function getZoneDlcIncomeMultiplier(state, now = Date.now()) {
  let mult = 1;
  for (const b of getActiveBuffs(state, now)) {
    if (b.kind === 'cps') mult *= (Number(b.mult) || 1);
  }
  const permPct = getZoneCodexBonuses(state).cpsPct + getZoneQuestTitleCpsPct(state);
  mult *= Math.round((1 + permPct / 100) * 1000) / 1000;
  return Math.round(mult * 1000) / 1000;
}

// 별 획득량 배율 (행운 별빛 포션 +50% × v100 도감 영구 보너스 별 +0~40% × v109 오늘의 날씨 눈 보너스 +15%)
export function getStarGainMultiplier(state, now = Date.now()) {
  let mult = 1;
  for (const b of getActiveBuffs(state, now)) {
    if (b.kind === 'star') mult *= (Number(b.mult) || 1);
  }
  mult *= getZoneCodexStarMultiplier(state);
  const weatherStar = getWeatherStarMultiplier();
  if (weatherStar !== 1) mult *= weatherStar;
  return Math.round(mult * 1000) / 1000;
}

export function applyBuff(state, def, mult = 1, now = Date.now()) {
  const z = ensureZoneDlcState(state);
  const safeMult = Math.max(1, Math.min(3, Number(mult) || 1));
  const durMs = (def.durationSec || 600) * 1000;
  const existing = z.buffs.find(b => b.id === def.id);
  if (existing) {
    existing.mult = Math.max(Number(existing.mult) || 1, safeMult);
    existing.endsAt = Math.max(Number(existing.endsAt) || now, now + durMs);
    existing.name = def.name;
    existing.icon = def.icon;
    existing.kind = def.kind;
    existing.source = def.source;
    return existing;
  }
  const buff = {
    id: def.id, name: def.name, icon: def.icon, kind: def.kind, source: def.source,
    mult: safeMult, endsAt: now + durMs, appliedAt: now
  };
  z.buffs.push(buff);
  return buff;
}

export function formatBuffRemaining(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function buffValueLabel(buff) {
  if (!buff) return '';
  const mult = Number(buff.mult) || 1;
  if (buff.kind === 'star') return `별 +${Math.round((mult - 1) * 100)}%`;
  if (mult >= 2) return `수익 ×${mult}`;
  return `수익 +${Math.round((mult - 1) * 100)}%`;
}

// ===== 🧪 실험실: 물약 조제 / 사용 =====
export function craftPotion(state, potionId, now = Date.now(), rng = Math.random) {
  const potion = POTIONS.find(p => p.id === potionId);
  if (!potion) return { ok: false, reason: 'unknown' };
  const z = ensureZoneDlcState(state);
  const remainMs = (z.cooldowns.labCraftUntil || 0) - now;
  if (remainMs > 0) return { ok: false, reason: 'cooldown', remainMs };
  const owned = toNonNegInt(z.inventory[potionId], 99);
  if (owned >= POTION_INVENTORY_CAP) return { ok: false, reason: 'cap', cap: POTION_INVENTORY_CAP };
  const jelly = state.jelly || 0;
  const stars = state.stars || 0;
  if (jelly < potion.costJelly || stars < potion.costStars) {
    return {
      ok: false, reason: 'cost',
      missingJelly: Math.max(0, potion.costJelly - jelly),
      missingStars: Math.max(0, potion.costStars - stars)
    };
  }
  state.jelly = jelly - potion.costJelly;
  state.stars = stars - potion.costStars;
  z.inventory[potionId] = owned + 1;
  z.cooldowns.labCraftUntil = now + LAB_CRAFT_COOLDOWN_MS;
  z.stats.lab.crafted += 1;

  // v100 도감: 조제한 물약 자체를 기록 + 1회당 연구 수집품 희귀 발견 기회
  const newCodex = [];
  const ownRec = recordCodexItem(state, potionId, now);
  if (ownRec.ok && ownRec.isNew) newCodex.push(ownRec.item);
  let codexDrop = null;
  const dropId = rollLabResearchDrop(rng);
  if (dropId) {
    const dropRec = recordCodexItem(state, dropId, now);
    if (dropRec.ok) {
      codexDrop = dropRec.item;
      if (dropRec.isNew) newCodex.push(dropRec.item);
    }
  }
  return { ok: true, potion, owned: z.inventory[potionId], codexDrop, newCodex };
}

export function usePotion(state, potionId, now = Date.now(), opts = {}) {
  const potion = POTIONS.find(p => p.id === potionId);
  if (!potion) return { ok: false, reason: 'unknown' };
  const z = ensureZoneDlcState(state);
  const owned = toNonNegInt(z.inventory[potionId], 99);
  if (owned <= 0) return { ok: false, reason: 'empty' };
  if (potion.kind === 'energy') {
    const maxEnergy = Number.isFinite(Number(opts.maxEnergy)) ? Number(opts.maxEnergy) : 50;
    const before = state.energy || 0;
    if (before >= maxEnergy) return { ok: false, reason: 'energy_full', maxEnergy };
    state.energy = Math.min(maxEnergy, before + potion.energy);
    z.inventory[potionId] = owned - 1;
    z.stats.lab.used += 1;
    return { ok: true, potion, energyGained: state.energy - before };
  }
  const def = BUFF_DEFS[potion.buffId];
  if (!def) return { ok: false, reason: 'unknown' };
  if (getActiveBuffs(state, now).some(b => b.id === def.id)) return { ok: false, reason: 'active' };
  // v110: 반짝 실험실 연구대 강화 → 물약 버프 효과 상승 (기본 레벨 1이면 기존과 동일)
  const labMult = Math.round(potion.buffMult * getFacilityZoneRewardMultiplier(state, 'lab') * 1000) / 1000;
  const buff = applyBuff(state, def, labMult, now);
  z.inventory[potionId] = owned - 1;
  z.stats.lab.used += 1;
  return { ok: true, potion, buff: { ...def, mult: buff.mult } };
}

// ===== 🔥 캠핑장: 낚시 · 요리 · 먹이기 =====
export function canFish(state, now = Date.now()) {
  const z = ensureZoneDlcState(state);
  const remainMs = (z.cooldowns.tentFishUntil || 0) - now;
  if (remainMs > 0) return { ok: false, reason: 'cooldown', remainMs };
  if ((state.energy || 0) < FISHING_ENERGY_COST) return { ok: false, reason: 'energy' };
  return { ok: true };
}

// accuracy: 0~1 (가운데 반짝 구역에 가까울수록 희귀 물고기 확률 UP)
export function resolveFishing(state, accuracy = 0.5, now = Date.now(), rng = Math.random) {
  const check = canFish(state, now);
  if (!check.ok) return check;
  const acc = Math.max(0, Math.min(1, Number(accuracy) || 0));
  let weights;
  if (acc >= 0.75) weights = { fish_silver: 20, fish_star: 46, fish_gold: 34 };
  else if (acc >= 0.4) weights = { fish_silver: 52, fish_star: 36, fish_gold: 12 };
  else weights = { fish_silver: 76, fish_star: 20, fish_gold: 4 };

  let r = Math.max(0, Math.min(0.9999, Number(rng()) || 0));
  let picked = FISH[0];
  for (const f of FISH) {
    const w = (weights[f.id] || 0) / 100;
    if (r < w) { picked = f; break; }
    r -= w;
  }

  const z = ensureZoneDlcState(state);
  state.energy = (state.energy || 0) - FISHING_ENERGY_COST;
  z.ingredients[picked.id] = (z.ingredients[picked.id] || 0) + 1;
  z.cooldowns.tentFishUntil = now + FISHING_COOLDOWN_MS;
  z.stats.tent.fished += 1;
  // v109: 캠핑장 낚시 성공 → 보유 고양이 하트 호감도 +2
  addAffectionToOwned(state, 2);

  // v100 도감: 낚은 물고기 자동 기록 + 아주 가끔 별빛 솔방울 배지 발견
  const newCodex = [];
  const fishRec = recordCodexItem(state, picked.id, now);
  if (fishRec.ok && fishRec.isNew) newCodex.push(fishRec.item);
  let codexDrop = null;
  const dropId = rollChanceDrop(CAMP_FISH_DROP, rng);
  if (dropId) {
    const dropRec = recordCodexItem(state, dropId, now);
    if (dropRec.ok) {
      codexDrop = dropRec.item;
      if (dropRec.isNew) newCodex.push(dropRec.item);
    }
  }
  return { ok: true, fish: picked, accuracy: acc, bigBonus: acc >= 0.75, count: z.ingredients[picked.id], codexDrop, newCodex };
}

export function cookCampSnack(state, snackId, now = Date.now(), rng = Math.random) {
  const snack = CAMP_SNACKS.find(s => s.id === snackId);
  if (!snack) return { ok: false, reason: 'unknown' };
  const z = ensureZoneDlcState(state);
  const missing = [];
  for (const [fishId, need] of Object.entries(snack.fishCost)) {
    const have = z.ingredients[fishId] || 0;
    if (have < need) {
      const f = FISH.find(x => x.id === fishId);
      missing.push(`${f ? f.name : fishId} ×${need - have}`);
    }
  }
  const jelly = state.jelly || 0;
  const stars = state.stars || 0;
  if (jelly < snack.costJelly) missing.push(`🐾 ${fmtNum(snack.costJelly - jelly)}개`);
  if (stars < snack.costStars) missing.push(`★ ${snack.costStars - stars}개`);
  if (missing.length) return { ok: false, reason: 'cost', missingText: missing.join(' · ') };

  for (const [fishId, need] of Object.entries(snack.fishCost)) {
    z.ingredients[fishId] = (z.ingredients[fishId] || 0) - need;
    if (z.ingredients[fishId] <= 0) delete z.ingredients[fishId];
  }
  state.jelly = jelly - snack.costJelly;
  state.stars = stars - snack.costStars;
  z.inventory[snackId] = (z.inventory[snackId] || 0) + 1;
  z.stats.tent.cooked += 1;

  // v100 도감: 모닥불 요리 완성 시 가끔 황금 모닥불 랜턴 발견
  const newCodex = [];
  let codexDrop = null;
  const dropId = rollChanceDrop(CAMP_COOK_DROP, rng);
  if (dropId) {
    const dropRec = recordCodexItem(state, dropId, now);
    if (dropRec.ok) {
      codexDrop = dropRec.item;
      if (dropRec.isNew) newCodex.push(dropRec.item);
    }
  }
  return { ok: true, snack, owned: z.inventory[snackId], codexDrop, newCodex };
}

export function feedCampSnack(state, snackId, now = Date.now()) {
  const snack = CAMP_SNACKS.find(s => s.id === snackId);
  if (!snack) return { ok: false, reason: 'unknown' };
  const z = ensureZoneDlcState(state);
  const owned = toNonNegInt(z.inventory[snackId], 99);
  if (owned <= 0) return { ok: false, reason: 'empty' };

  const starMult = getStarGainMultiplier(state, now);
  // v110: 모닥불 캠핑장 화로 강화 → 모닥 간식 보상(별·젤리) 상승 (기본 레벨 1이면 기존과 동일)
  const campMult = getFacilityZoneRewardMultiplier(state, 'tent');
  const starsGained = Math.round(snack.stars * starMult * campMult);
  // v109: 비 오는 날 캠핑장 보상 젤리 +15% · 간식 나눠주기 호감도 +4
  const jellyGained = Math.round(snack.jelly * getWeatherJellyMultiplier() * campMult);
  z.inventory[snackId] = owned - 1;
  // v113: 하트 재화를 호감도 XP로 흡수 — 캠핑 간식의 하트만큼 보유 고양이 호감도 상승
  if (snack.hearts > 0) addAffectionToOwned(state, snack.hearts);
  state.stars = (state.stars || 0) + starsGained;
  state.jelly = (state.jelly || 0) + jellyGained;
  if (state.stats) state.stats.totalJellyEarned = (state.stats.totalJellyEarned || 0) + jellyGained;
  addAffectionToOwned(state, 4);

  const def = BUFF_DEFS[snack.buffId];
  let buff = null;
  if (def) buff = applyBuff(state, def, snack.buffMult, now);
  z.stats.tent.fed += 1;
  return {
    ok: true, snack, hearts: snack.hearts, starsGained, starMult,
    jelly: jellyGained, exp: snack.exp, buff: def ? { ...def, mult: snack.buffMult } : null, buffEndsAt: buff ? buff.endsAt : 0
  };
}

// ===== 🎤 노래방: 응원 미니공연 =====
export function canKaraoke(state, now = Date.now()) {
  const z = ensureZoneDlcState(state);
  const remainMs = (z.cooldowns.karaokeUntil || 0) - now;
  if (remainMs > 0) return { ok: false, reason: 'cooldown', remainMs };
  return { ok: true, maxScore: KARAOKE_NOTE_TIMES.length * 2 };
}

export function finishKaraoke(state, score, now = Date.now()) {
  const check = canKaraoke(state, now);
  if (!check.ok) return check;
  ensureZoneDlcDaily(state, now);
  const z = ensureZoneDlcState(state);
  const safeScore = Math.max(0, Math.min(KARAOKE_NOTE_TIMES.length * 2, Math.floor(Number(score) || 0)));
  const grade = karaokeGradeForScore(safeScore);
  const starMult = getStarGainMultiplier(state, now);
  // v110: 냥냥 노래방 무대 강화 → 공연 응원 보상(별·젤리·버프) 상승 (기본 레벨 1이면 기존과 동일)
  const karaokeMult = getFacilityZoneRewardMultiplier(state, 'karaoke');
  // v113: 하루 5회까지만 별·젤리·호감도 보상. 이후 공연은 버프와 재미만 (무한 별·젤리 방지)
  const rewardedCount = Math.max(0, Number(z.daily.karaokeRewarded) || 0);
  const rewardCapped = rewardedCount >= KARAOKE_DAILY_REWARD_CAP;
  const rewarded = !rewardCapped;
  const starsGained = rewarded ? Math.round(grade.stars * starMult * karaokeMult) : 0;
  const jellyGained = rewarded ? Math.round(grade.jelly * getWeatherJellyMultiplier() * karaokeMult) : 0;
  if (rewarded) {
    z.daily.karaokeRewarded = rewardedCount + 1;
    state.jelly = (state.jelly || 0) + jellyGained;
    state.stars = (state.stars || 0) + starsGained;
    if (state.stats) state.stats.totalJellyEarned = (state.stats.totalJellyEarned || 0) + jellyGained;
    addAffectionToOwned(state, 4);
  }
  // 상한 이후에도 응원 버프는 그대로 유지된다
  const buff = applyBuff(state, BUFF_DEFS.karaoke_support, rewarded ? Math.round(grade.buffMult * karaokeMult * 1000) / 1000 : grade.buffMult, now);
  z.cooldowns.karaokeUntil = now + KARAOKE_COOLDOWN_MS;
  z.stats.karaoke.performances += 1;
  if (safeScore > z.stats.karaoke.bestScore) {
    z.stats.karaoke.bestScore = safeScore;
    z.stats.karaoke.bestGrade = grade.grade;
  }
  if (grade.grade === 'S') z.stats.karaoke.sGrades = (Number(z.stats.karaoke.sGrades) || 0) + 1;

  // v100 도감: 노래방 공연 등급·누적 달성으로 트로피·응원 수집품 자동 기록
  const codexIds = ['karaoke_mic_silver'];                              // 공연 완료
  if (grade.grade === 'A' || grade.grade === 'S') codexIds.push('karaoke_ticket_gold'); // A등급 이상
  if (grade.grade === 'S') codexIds.push('karaoke_ribbon_s');           // S등급
  if (z.stats.karaoke.performances >= 5) codexIds.push('karaoke_vinyl_moon'); // 누적 5회
  if ((Number(z.stats.karaoke.sGrades) || 0) >= 3) codexIds.push('karaoke_crown_idol'); // S등급 누적 3회
  const newCodex = [];
  for (const id of codexIds) {
    const rec = recordCodexItem(state, id, now);
    if (rec.ok && rec.isNew) newCodex.push(rec.item);
  }
  return {
    ok: true, grade, score: safeScore, jelly: jellyGained, starsGained, starMult,
    buffMult: rewarded ? grade.buffMult : grade.buffMult, buffEndsAt: buff.endsAt, newCodex,
    rewarded, rewardCapped, rewardedToday: z.daily.karaokeRewarded, dailyRewardCap: KARAOKE_DAILY_REWARD_CAP
  };
}

// ===== 🕹️ 게임존: 한정 캡슐 뽑기 =====
export function getGachaCost(count) {
  return count === 5 ? GACHA_FIVE_COST : GACHA_SINGLE_COST;
}

export function getGachaDailyView(state, now = Date.now()) {
  const z = ensureZoneDlcState(state);
  const today = getKstDateKey(now);
  const sameDay = z.daily.dateKey === today;
  const paidPulls = sameDay ? Math.max(0, Number(z.daily.gachaPaidPulls) || 0) : 0;
  return {
    dateKey: today,
    freeUsed: sameDay ? !!z.daily.arcadeFreeUsed : false,
    freeLeft: (sameDay && z.daily.arcadeFreeUsed) ? 0 : GACHA_DAILY_FREE_COUNT,
    paidPulls,
    paidLeft: Math.max(0, GACHA_DAILY_PAID_LIMIT - paidPulls),
    paidLimit: GACHA_DAILY_PAID_LIMIT
  };
}

export function canPullGacha(state, count = 1, opts = {}) {
  const now = Number.isFinite(Number(opts.now)) ? Number(opts.now) : Date.now();
  const free = !!opts.free;
  const n = count === 5 ? 5 : 1;
  if (free) {
    const daily = getGachaDailyView(state, now);
    if (daily.freeUsed) return { ok: false, reason: 'daily' };
    return { ok: true, count: 1, cost: 0, free: true };
  }
  // v113: 유료 뽑기는 하루 10회까지 (반복형 수익 일일 상한)
  const daily = getGachaDailyView(state, now);
  if (daily.paidPulls + n > GACHA_DAILY_PAID_LIMIT) {
    return { ok: false, reason: 'daily-limit', limit: GACHA_DAILY_PAID_LIMIT, used: daily.paidPulls, left: daily.paidLeft, count: n };
  }
  const cost = getGachaCost(n);
  const jelly = state.jelly || 0;
  if (jelly < cost) return { ok: false, reason: 'cost', missingJelly: cost - jelly, cost };
  return { ok: true, count: n, cost, free: false };
}

function rollRarity(rng) {
  const r = Math.max(0, Math.min(0.9999, Number(rng()) || 0)) * 100;
  let acc = 0;
  for (const key of RARITY_ORDER) {
    acc += GACHA_RARITIES[key].pct;
    if (r < acc) return key;
  }
  return 'common';
}

function rewardBase(rarity, spec) {
  const info = GACHA_RARITIES[rarity];
  return {
    rarity, rarityKey: rarity, rarityLabel: info.label,
    rarityColor: info.color, rarityBg: info.bg, ...spec
  };
}

function grantJelly(state, rarity, amount, name = '발바닥 젤리') {
  // v110: 레트로 게임존 오락기 강화 → 뽑기 젤리 보상 상승 (기본 레벨 1이면 동일)
  const gain = Math.max(0, Math.floor(applyFacilityZoneReward(state, 'arcade', amount)));
  state.jelly = (state.jelly || 0) + gain;
  if (state.stats) state.stats.totalJellyEarned = (state.stats.totalJellyEarned || 0) + gain;
  return rewardBase(rarity, { type: 'jelly', itemId: 'jelly', icon: '🐾', name, amount: gain, desc: `+${fmtNum(gain)}개` });
}

function grantStars(state, rarity, baseAmount, starMult) {
  const gain = Math.max(0, Math.round(baseAmount * starMult));
  state.stars = (state.stars || 0) + gain;
  return rewardBase(rarity, {
    type: 'stars', itemId: 'stars', icon: '★', name: '소망 별', amount: gain,
    desc: `+${fmtNum(gain)}개${starMult > 1 ? ' · ✨행운 +50%' : ''}`
  });
}

function grantEnergy(state, rarity, amount, maxEnergy) {
  const before = state.energy || 0;
  state.energy = Math.min(maxEnergy + 30, before + amount);
  const gain = Math.max(0, state.energy - before);
  return rewardBase(rarity, {
    type: 'energy', itemId: 'energy', icon: '⚡', name: '마법 에너지', amount: gain,
    desc: gain > 0 ? `+${gain}` : '이미 가득!'
  });
}

function grantPotionItem(state, rarity, potion) {
  const z = ensureZoneDlcState(state);
  z.inventory[potion.id] = (z.inventory[potion.id] || 0) + 1;
  return rewardBase(rarity, {
    type: 'potion', itemId: potion.id, icon: potion.icon, name: potion.name, amount: 1,
    desc: `${potion.short} · 실험실에서 사용!`
  });
}

function grantSnackItem(state, rarity, snack) {
  const z = ensureZoneDlcState(state);
  z.inventory[snack.id] = (z.inventory[snack.id] || 0) + 1;
  return rewardBase(rarity, {
    type: 'snack', itemId: snack.id, icon: snack.icon, name: snack.name, amount: 1,
    desc: '캠핑장에서 냥이에게 선물!'
  });
}

function grantTrophyItem(state, rarity, trophy, now) {
  const z = ensureZoneDlcState(state);
  const prev = z.trophies[trophy.id];
  const count = (prev && prev.count ? prev.count : 0) + 1;
  z.trophies[trophy.id] = { count, firstAt: (prev && prev.firstAt) || now };
  // v100 도감: 게임존 기념품도 도감 게임존 5종에 자동 등록
  const rec = recordCodexItem(state, trophy.id, now);
  return rewardBase(rarity, {
    type: 'trophy', itemId: trophy.id, icon: trophy.icon, name: trophy.name, amount: 1,
    isNewTrophy: !prev, codexItem: rec.ok && rec.isNew ? rec.item : null,
    desc: prev ? `${trophy.desc} · 보유 ×${count}` : trophy.desc
  });
}

function rollGachaReward(state, rarity, now, rng, maxEnergy) {
  const starMult = getStarGainMultiplier(state, now);
  const z = ensureZoneDlcState(state);

  if (rarity === 'common') {
    const r = rng();
    if (r < 0.58) return grantJelly(state, rarity, randInt(600, 1200, rng));
    if (r < 0.82) return grantEnergy(state, rarity, 5, maxEnergy);
    return grantJelly(state, rarity, randInt(1500, 2000, rng), '두둑한 젤리 주머니');
  }
  if (rarity === 'rare') {
    const r = rng();
    if (r < 0.40) return grantJelly(state, rarity, randInt(2500, 3500, rng), '반짝 젤리 항아리');
    if (r < 0.70) return grantStars(state, rarity, randInt(6, 10, rng), starMult);
    if (r < 0.85) return grantEnergy(state, rarity, 10, maxEnergy);
    const snack = pickOne([CAMP_SNACKS[0], CAMP_SNACKS[1]], rng);
    return grantSnackItem(state, rarity, snack);
  }
  if (rarity === 'epic') {
    const r = rng();
    if (r < 0.45) return grantPotionItem(state, rarity, pickOne(POTIONS, rng));
    if (r < 0.70) return grantStars(state, rarity, randInt(16, 26, rng), starMult);
    return grantSnackItem(state, rarity, CAMP_SNACKS[2]);
  }
  // 전설: 아직 없는 게임존 한정 기념품 (고유 ID) — 모두 모으면 완성 보너스
  const unowned = TROPHIES.filter(t => !z.trophies[t.id]);
  if (unowned.length > 0) {
    const trophy = pickOne(unowned, rng);
    return grantTrophyItem(state, rarity, trophy, now);
  }
  const jellyGain = applyFacilityZoneReward(state, 'arcade', 5000);
  const starGain = Math.round(30 * starMult);
  state.jelly = (state.jelly || 0) + jellyGain;
  state.stars = (state.stars || 0) + starGain;
  if (state.stats) state.stats.totalJellyEarned = (state.stats.totalJellyEarned || 0) + jellyGain;
  return rewardBase(rarity, {
    type: 'trophyComp', itemId: 'trophy_comp', icon: '🏆', name: '기념품 완성 보너스', amount: 1,
    desc: `기념품을 모두 모았어요! 🐾 +5,000 · ★ +${starGain}`
  });
}

export function pullGacha(state, count = 1, opts = {}) {
  const now = Number.isFinite(Number(opts.now)) ? Number(opts.now) : Date.now();
  const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
  const maxEnergy = Number.isFinite(Number(opts.maxEnergy)) ? Number(opts.maxEnergy) : 50;
  const check = canPullGacha(state, count, { free: !!opts.free, now });
  if (!check.ok) return check;

  ensureZoneDlcDaily(state, now);
  const z = ensureZoneDlcState(state);
  const n = check.count;

  if (!check.free) state.jelly = (state.jelly || 0) - check.cost;

  const rarities = Array.from({ length: n }, () => rollRarity(rng));
  // 5회 연속은 레어 이상 1개 보장
  if (n === 5 && rarities.every(r => r === 'common')) rarities[4] = 'rare';

  const results = rarities.map(r => rollGachaReward(state, r, now, rng, maxEnergy));

  z.stats.arcade.pulls += n;
  if (check.free) {
    z.stats.arcade.freePulls += 1;
    z.daily.arcadeFreeUsed = true;
  } else {
    z.stats.arcade.paidPulls += n;
    z.daily.gachaPaidPulls = Math.max(0, Number(z.daily.gachaPaidPulls) || 0) + n;
  }
  const newCodex = [];
  for (const res of results) {
    z.stats.arcade.rarityCounts[res.rarity] = (z.stats.arcade.rarityCounts[res.rarity] || 0) + 1;
    if (res.rarity === 'legend') z.stats.arcade.legendCount += 1;
    if (res.codexItem) newCodex.push(res.codexItem);
  }
  return { ok: true, results, free: check.free, cost: check.cost, count: n, newCodex };
}

// ===== 월드/모달 렌더 =====

// 존 전용 활동 버튼 칩에 붙는 동적 배지 (모달을 열지 않아도 무료/가능 여부가 보인다)
export function getZoneActivityChipBadge(state, zoneId, now = Date.now()) {
  const z = ensureZoneDlcState(state);
  if (zoneId === 'lab') {
    const remain = (z.cooldowns.labCraftUntil || 0) - now;
    return remain > 0
      ? { text: `조제 ${Math.ceil(remain / 1000)}s`, tone: 'wait' }
      : { text: '조제 가능', tone: 'ready' };
  }
  if (zoneId === 'tent') {
    const remain = (z.cooldowns.tentFishUntil || 0) - now;
    return remain > 0
      ? { text: `낚시 ${Math.ceil(remain / 1000)}s`, tone: 'wait' }
      : { text: '낚시 가능', tone: 'ready' };
  }
  if (zoneId === 'karaoke') {
    const remain = (z.cooldowns.karaokeUntil || 0) - now;
    return remain > 0
      ? { text: `목쉼 ${Math.ceil(remain / 1000)}s`, tone: 'wait' }
      : { text: '공연 가능', tone: 'ready' };
  }
  if (zoneId === 'arcade') {
    const daily = getGachaDailyView(state, now);
    return daily.freeUsed
      ? { text: '뽑기 가능', tone: 'ready' }
      : { text: '무료 1회', tone: 'free' };
  }
  return null;
}

// 메인 마을 셰어하우스 지붕 아래 표시되는 활성 버프 칩 (아이콘 + 효과 + 남은 시간)
export function renderActiveBuffChipsInner(state, now = Date.now()) {
  const buffs = getActiveBuffs(state, now);
  return buffs.map(b => {
    const def = BUFF_DEFS[b.id] || {};
    const val = b.id === 'karaoke_support'
      ? `수익 +${Math.round(((Number(b.mult) || 1) - 1) * 100)}%`
      : buffValueLabel(b);
    return `<span class="wm-buff-chip za-buff-${b.kind}" data-buff-id="${b.id}" data-buff-ends="${b.endsAt}" title="${b.name}">
      <span class="wm-buff-ico" aria-hidden="true">${niconForEmoji(b.icon || def.icon || '✨')}</span>
      <span class="wm-buff-name">${b.name}</span>
      <span class="wm-buff-val">${val}</span>
      <span class="wm-buff-time" data-buff-time>${formatBuffRemaining(b.endsAt - now)}</span>
    </span>`;
  }).join('');
}

export function renderActiveBuffChips(state, now = Date.now()) {
  const inner = renderActiveBuffChipsInner(state, now);
  if (!inner) return '';
  return `<div class="wm-buff-chips" id="wmBuffChips">${inner}</div>`;
}

function renderActiveBuffsMini(state, now) {
  const buffs = getActiveBuffs(state, now);
  if (!buffs.length) return '';
  return `<div class="za-active-buffs">
    <span class="za-active-label">${nicon('hourglass')} 적용 중</span>
    ${buffs.map(b => `<span class="za-buff-pill za-buff-${b.kind}" data-buff-ends="${b.endsAt}">
      <span>${niconForEmoji(b.icon)}</span><strong>${b.name}</strong>
      <em>${b.id === 'karaoke_support' ? `수익 +${Math.round(((Number(b.mult) || 1) - 1) * 100)}%` : buffValueLabel(b)}</em>
      <span class="za-buff-time" data-buff-time>${formatBuffRemaining(b.endsAt - now)}</span>
    </span>`).join('')}
  </div>`;
}

function renderCost(costJelly, costStars) {
  const parts = [];
  if (costJelly > 0) parts.push(`<span class="za-cost-jelly">${nicon('paw')} ${fmtNum(costJelly)}</span>`);
  if (costStars > 0) parts.push(`<span class="za-cost-star">${nicon('star')} ${fmtNum(costStars)}</span>`);
  return parts.join(' <i>·</i> ');
}

function renderCodexRegisterLine(newCodex) {
  if (!Array.isArray(newCodex) || !newCodex.length) return '';
  return `<span class="za-flash-codex">${nicon('book')} 도감 신규 등록! ${newCodex.map(i => `${niconForEmoji(i.icon)} ${i.name}`).join(' · ')}</span>`;
}

function renderResultFlash(res) {
  const useBtn = res.potionId && res.canUse !== false
    ? `<button type="button" class="za-flash-btn" data-action="za-use-potion" data-potion-id="${res.potionId}">지금 사용</button>`
    : '';
  return `<div class="za-flash ${res.tone || 'good'}${Array.isArray(res.codexNew) && res.codexNew.length ? ' has-codex' : ''}">
    <span class="za-flash-ico" aria-hidden="true">${niconForEmoji(res.icon || '✨')}</span>
    <div class="za-flash-text"><strong>${res.title}</strong><small>${res.sub || ''}</small>${renderCodexRegisterLine(res.codexNew)}</div>
    ${useBtn}
    <button type="button" class="za-flash-close" data-action="za-dismiss-result" aria-label="결과 닫기">${nicon('close')}</button>
  </div>`;
}

// ---------- 🧪 실험실 ----------
function renderLabBody(state, ui, ctx) {
  const { now } = ctx;
  const z = ensureZoneDlcState(state);
  const cdRemain = Math.max(0, (z.cooldowns.labCraftUntil || 0) - now);
  const activeIds = new Set(getActiveBuffs(state, now).map(b => b.id));
  const flash = ui.result && ui.result.zoneId === 'lab' ? renderResultFlash(ui.result) : '';

  const cards = POTIONS.map(p => {
    const owned = toNonNegInt(z.inventory[p.id], 99);
    const active = !!p.buffId && activeIds.has(p.buffId);
    const capReached = owned >= POTION_INVENTORY_CAP;
    const canAfford = (state.jelly || 0) >= p.costJelly && (state.stars || 0) >= p.costStars;
    let craftLabel = `${nicon('flask')} 제조`;
    let craftDisabled = false;
    if (capReached) { craftLabel = '보관 가득'; craftDisabled = true; }
    else if (cdRemain > 0) { craftLabel = `${nicon('flask')} 조제 중 ${Math.ceil(cdRemain / 1000)}s`; craftDisabled = true; }
    else if (!canAfford) { craftLabel = '재료 부족'; craftDisabled = true; }
    const useDisabled = owned <= 0 || active;
    const useLabel = active ? '적용 중' : '사용';
    const cdAttrs = (!capReached && cdRemain > 0)
      ? ` data-za-cd-until="${z.cooldowns.labCraftUntil}" data-za-cd-prefix="조제 중" data-za-cd-suffix="s"`
      : '';
    return `<div class="za-card za-potion-card ${owned > 0 ? 'has-item' : ''}">
      <div class="za-card-ico">${niconForEmoji(p.icon)}</div>
      <div class="za-card-main">
        <div class="za-card-title"><strong>${p.name}</strong><span class="za-count">보유 ×${owned}/${POTION_INVENTORY_CAP}</span></div>
        <p class="za-card-desc">${p.desc}</p>
        <div class="za-card-meta"><span class="za-effect">${iconText(p.short)}</span><span class="za-cost">${renderCost(p.costJelly, p.costStars)}</span></div>
      </div>
      <div class="za-card-actions">
        <button type="button" class="za-btn primary ${craftDisabled ? 'disabled' : ''}" data-action="za-craft-potion" data-potion-id="${p.id}" ${craftDisabled ? 'disabled' : ''}${cdAttrs}>${craftLabel}</button>
        <button type="button" class="za-btn outline ${useDisabled ? 'disabled' : ''}" data-action="za-use-potion" data-potion-id="${p.id}" ${useDisabled ? 'disabled' : ''}>${useLabel}</button>
      </div>
    </div>`;
  }).join('');

  const st = z.stats.lab;
  return `
    ${renderActiveBuffsMini(state, now)}
    ${flash}
    <div class="za-section-head">
      <h4>${nicon('flask')} 버프 포션 3종</h4>
      <span class="za-hint">조제 쿨타임 ${Math.ceil(LAB_CRAFT_COOLDOWN_MS / 1000)}초 · 보관 최대 ${POTION_INVENTORY_CAP}개</span>
    </div>
    <div class="za-card-list">${cards}</div>
    <div class="za-stats-row">
      <span>조제 <strong>${st.crafted}</strong>회</span>
      <span>사용 <strong>${st.used}</strong>회</span>
      <span>현재 전체 수익 배율 <strong>×${getZoneDlcIncomeMultiplier(state, now)}</strong></span>
    </div>
    <p class="za-foot-note">만든 물약은 보관함에 담기고, <strong>사용</strong>을 누르면 바로 효과가 켜져요. 켜진 버프는 메인 마을의 활성 버프 칩과 실제 초당 수익에 반영돼요!</p>
  `;
}

// ---------- 🔥 캠핑장 ----------
function renderCampBody(state, ui, ctx) {
  const { now } = ctx;
  const z = ensureZoneDlcState(state);
  const fishing = ui.fishStartAt && (now - ui.fishStartAt) < FISHING_WINDOW_MS + 400;
  const cdRemain = Math.max(0, (z.cooldowns.tentFishUntil || 0) - now);
  const energy = state.energy || 0;
  const flash = ui.result && ui.result.zoneId === 'tent' ? renderResultFlash(ui.result) : '';

  let fishBtn;
  if (fishing) {
    fishBtn = `<button type="button" class="za-btn primary big za-fish-btn" data-action="za-fish-tap">${nicon('sparkle')} 지금 당기기!</button>`;
  } else if (cdRemain > 0) {
    fishBtn = `<button type="button" class="za-btn primary big disabled" disabled data-za-cd-until="${z.cooldowns.tentFishUntil}" data-za-cd-prefix="물결 잠잠…" data-za-cd-suffix="초">${nicon('bubble')} 물결 잠잠… ${Math.ceil(cdRemain / 1000)}초</button>`;
  } else if (energy < FISHING_ENERGY_COST) {
    fishBtn = `<button type="button" class="za-btn primary big disabled" disabled>${nicon('bolt')} 에너지 부족 (${energy}/${FISHING_ENERGY_COST} 필요)</button>`;
  } else {
    fishBtn = `<button type="button" class="za-btn primary big" data-action="za-fish-start">${nicon('fish')} 낚싯대 던지기 <small>${nicon('bolt')}${FISHING_ENERGY_COST}</small></button>`;
  }

  const pondHtml = `
    <div class="za-pond ${fishing ? 'is-active' : ''}">
      <div class="za-pond-sun"></div>
      <div class="za-pond-water"></div>
      ${fishing ? `
        <div class="za-pond-track">
          <span class="za-pond-sweet"></span>
          <span class="za-pond-marker" id="zaFishMarker"></span>
        </div>
        <div class="za-pond-guide">가운데 <strong>반짝 구역</strong>에서 당기면 희귀 물고기 확률 UP!</div>
      ` : `<div class="za-pond-idle">${cdRemain > 0 ? `${nicon('bubble')} 잔잔한 호수… 물고기가 쉬고 있어요` : `${nicon('fish')} 호수에 낚싯대를 던져 보세요!`}</div>`}
    </div>`;

  const fishInv = `<div class="za-inv-row">
    ${FISH.map(f => `<span class="za-inv-pill za-fish-${f.rarity}" title="${f.desc}"><span>${niconForEmoji(f.icon)}</span>${f.name} <strong>×${z.ingredients[f.id] || 0}</strong></span>`).join('')}
  </div>`;

  const snackCards = CAMP_SNACKS.map(s => {
    const owned = toNonNegInt(z.inventory[s.id], 99);
    const recipeParts = [];
    let fishOk = true;
    for (const [fishId, need] of Object.entries(s.fishCost)) {
      const f = FISH.find(x => x.id === fishId);
      const have = z.ingredients[fishId] || 0;
      if (have < need) fishOk = false;
      recipeParts.push(`${niconForEmoji(f ? f.icon : '🐟')} ${f ? f.name : fishId} ×${need}${have < need ? `(보유 ${have})` : ''}`);
    }
    if (s.costJelly > 0) recipeParts.push(`${nicon('paw')} ${fmtNum(s.costJelly)}`);
    if (s.costStars > 0) recipeParts.push(`${nicon('star')} ${s.costStars}`);
    const canCook = fishOk && (state.jelly || 0) >= s.costJelly && (state.stars || 0) >= s.costStars;
    return `<div class="za-card za-snack-card ${owned > 0 ? 'has-item' : ''}">
      <div class="za-card-ico">${niconForEmoji(s.icon)}</div>
      <div class="za-card-main">
        <div class="za-card-title"><strong>${s.name}</strong><span class="za-count">보유 ×${owned}</span></div>
        <p class="za-card-desc">${s.desc}</p>
        <div class="za-card-meta"><span class="za-effect">${iconText(s.short)}</span></div>
        <div class="za-card-meta"><span class="za-recipe">재료: ${recipeParts.join(' · ')}</span></div>
      </div>
      <div class="za-card-actions">
        <button type="button" class="za-btn primary ${canCook ? '' : 'disabled'}" data-action="za-cook-snack" data-snack-id="${s.id}" ${canCook ? '' : 'disabled'}>${nicon('stew')} 조리</button>
        <button type="button" class="za-btn outline ${owned > 0 ? '' : 'disabled'}" data-action="za-feed-snack" data-snack-id="${s.id}" ${owned > 0 ? '' : 'disabled'}>냠냠 주기</button>
      </div>
    </div>`;
  }).join('');

  const st = z.stats.tent;
  return `
    ${renderActiveBuffsMini(state, now)}
    ${flash}
    <div class="za-section-head">
      <h4>${nicon('fish')} 호수 낚시</h4>
      <span class="za-hint">${nicon('bolt')}${FISHING_ENERGY_COST} 소모 · 쿨타임 ${Math.round(FISHING_COOLDOWN_MS / 1000)}초</span>
    </div>
    ${pondHtml}
    ${fishInv}
    ${fishBtn}
    <div class="za-section-head">
      <h4>${nicon('fire')} 모닥불 요리 · 냠냠 주기</h4>
      <span class="za-hint">일반 간식보다 큰 하트·별·기분 버프!</span>
    </div>
    <div class="za-card-list">${snackCards}</div>
    <div class="za-stats-row">
      <span>낚시 <strong>${st.fished}</strong>회</span>
      <span>조리 <strong>${st.cooked}</strong>회</span>
      <span>냥이 간식 <strong>${st.fed}</strong>회</span>
    </div>
    <p class="za-foot-note">냠냠 주기를 누르면 우리 고양이 모두가 맛있게 먹고 <strong>하트·별·젤리·짧은 수익 기분 버프</strong>를 받아요. (일일 미션 '합성/간식 1회'에도 반영!)</p>
  `;
}

// ---------- 🎤 노래방 ----------
function renderKaraokeGradeTable() {
  return `<div class="za-grade-table">
    ${KARAOKE_GRADES.map(g => `<div class="za-grade-row grade-${g.grade}">
      <span class="za-grade-letter">${g.grade}</span>
      <span class="za-grade-range">${g.minScore}${g.grade === 'S' ? '~' + KARAOKE_NOTE_TIMES.length * 2 : '~' + (KARAOKE_GRADES[KARAOKE_GRADES.indexOf(g) - 1].minScore - 1)}점</span>
      <span class="za-grade-reward">${nicon('star')} ${g.stars} · ${nicon('paw')} ${fmtNum(g.jelly)}</span>
      <span class="za-grade-buff">수익 +${Math.round((g.buffMult - 1) * 100)}%</span>
    </div>`).join('')}
  </div>`;
}

function renderKaraokeResult(state, res, now) {
  const z = ensureZoneDlcState(state);
  const g = res.grade;
  const cdRemain = Math.max(0, (z.cooldowns.karaokeUntil || 0) - now);
  const retryAttrs = cdRemain > 0
    ? ` disabled data-za-cd-until="${z.cooldowns.karaokeUntil}" data-za-cd-prefix="목 쉬는 시간" data-za-cd-suffix="초"`
    : '';
  return `
    <div class="za-karaoke-result">
      <div class="za-grade-badge grade-${g.grade}">${g.grade}</div>
      <div class="za-result-score">${res.score} / ${KARAOKE_NOTE_TIMES.length * 2}점${res.maxCombo >= 3 ? ` · 최대 ${res.maxCombo}콤보` : ''}</div>
      <h4>${g.label}</h4>
      <div class="za-reward-pills">
        <span class="za-pill star">${nicon('star')} +${fmtNum(res.starsGained)}</span>
        <span class="za-pill jelly">${nicon('paw')} +${fmtNum(res.jelly)}</span>
        <span class="za-pill buff">${nicon('mic')} 응원 버프 · 수익 +${Math.round((g.buffMult - 1) * 100)}% · 10분</span>
      </div>
      ${res.starMult > 1 ? `<p class="za-note">${nicon('sparkle')} 별 획득 배율 ×${res.starMult}이 적용됐어요!</p>` : ''}
      ${Array.isArray(res.newCodex) && res.newCodex.length ? `<div class="za-codex-register">${nicon('book')} 도감 신규 등록! ${res.newCodex.map(i => `${niconForEmoji(i.icon)} ${i.name}`).join(' · ')}</div>` : ''}
      <div class="za-btn-row">
        <button type="button" class="za-btn outline" data-action="close-modal">마을로 돌아가기</button>
        <button type="button" class="za-btn primary ${cdRemain > 0 ? 'disabled' : ''}" data-action="za-karaoke-start" ${cdRemain > 0 ? 'disabled' : ''}${retryAttrs}>${cdRemain > 0 ? `${nicon('mic')} 목 쉬는 시간 ${Math.ceil(cdRemain / 1000)}초` : `${nicon('music')} 한 곡 더!`}</button>
      </div>
    </div>`;
}

function renderKaraokeBody(state, ui, ctx) {
  const { now } = ctx;
  const z = ensureZoneDlcState(state);
  const st = z.stats.karaoke;

  if (ui.karaokeResult) {
    return `${renderActiveBuffsMini(state, now)}${renderKaraokeResult(state, ui.karaokeResult, now)}`;
  }

  if (ui.karaoke) {
    const perf = ui.karaoke;
    const notesHtml = KARAOKE_NOTE_TIMES.map((t, i) => {
      const ns = perf.notes[i] || {};
      const cls = ns.hit ? `is-hit ${ns.judge || ''}` : (ns.miss ? 'is-miss' : '');
      return `<span class="za-k-note ${cls}" data-note-idx="${i}" style="left:${(t * 100).toFixed(1)}%">${ns.hit ? nicon('star') : nicon('music')}</span>`;
    }).join('');
    return `
      <div class="za-karaoke-stage is-performing">
        <div class="za-karaoke-lights"><span></span><span></span><span></span></div>
        <div class="za-karaoke-singer" aria-hidden="true">${nicon('mic')}</div>
        <div class="za-karaoke-track">
          <div class="za-karaoke-rail"></div>
          ${notesHtml}
          <span class="za-karaoke-playhead" id="zaKPlayhead"></span>
        </div>
      </div>
      <div class="za-karaoke-hud">
        <div class="za-k-hud-item">점수 <strong id="zaKScore">${perf.score}</strong></div>
        <div class="za-k-hud-item">콤보 <strong id="zaKCombo">${perf.combo}</strong></div>
        <div class="za-k-judge" id="zaKJudge">박자에 맞춰 탭!</div>
      </div>
      <button type="button" class="za-btn primary big za-tap-btn" data-action="za-karaoke-tap">${nicon('music')} TAP!</button>
      <p class="za-foot-note">노래가 <strong>반짝이는 박자(♪)</strong> 위를 지날 때 탭하세요! PERFECT 2점 · GOOD 1점 (총 ${KARAOKE_NOTE_TIMES.length * 2}점 만점)</p>
    `;
  }

  const cdRemain = Math.max(0, (z.cooldowns.karaokeUntil || 0) - now);
  const startAttrs = cdRemain > 0
    ? ` disabled data-za-cd-until="${z.cooldowns.karaokeUntil}" data-za-cd-prefix="목 쉬는 시간" data-za-cd-suffix="초"`
    : '';
  const startDisabled = cdRemain > 0;

  return `
    ${renderActiveBuffsMini(state, now)}
    <div class="za-karaoke-stage">
      <div class="za-karaoke-lights"><span></span><span></span><span></span></div>
      <div class="za-karaoke-singer" aria-hidden="true">${nicon('mic')}</div>
      <div class="za-karaoke-disc" aria-hidden="true">${nicon('vinyl')}</div>
      <div class="za-karaoke-ribbon">${nicon('music')} 오늘의 한 곡 · 7초 리듬 탭 ${nicon('music')}</div>
    </div>
    ${renderKaraokeGradeTable()}
    <button type="button" class="za-btn primary big ${startDisabled ? 'disabled' : ''}" data-action="za-karaoke-start" ${startDisabled ? 'disabled' : ''}${startAttrs}>${startDisabled ? `${nicon('mic')} 목 쉬는 시간 ${Math.ceil(cdRemain / 1000)}초` : `${nicon('music')} 공연 시작!`}</button>
    <div class="za-stats-row">
      <span>공연 <strong>${st.performances}</strong>회</span>
      <span>최고 점수 <strong>${st.bestScore}/${KARAOKE_NOTE_TIMES.length * 2}</strong></span>
      <span>최고 등급 <strong>${st.bestGrade || '-'}</strong></span>
    </div>
    <p class="za-foot-note">등급에 따라 <strong>즉시 별·젤리</strong>와 <strong>10분 응원 버프(전체 수익 +30~80%)</strong>가 켜져요. 공연 뒤에는 목 쉬는 시간 ${Math.round(KARAOKE_COOLDOWN_MS / 1000)}초!</p>
  `;
}

// ---------- 🕹️ 게임존 뽑기 ----------
function renderGachaResults(gacha) {
  const cards = gacha.results.map((r, i) => `
    <div class="za-gacha-card rarity-${r.rarityKey || r.rarity} ${gacha.results.length === 1 ? 'is-single' : ''} ${r.isNewTrophy ? 'is-new-trophy' : ''}"
         style="animation-delay:${i * 90}ms; --za-rarity:${r.rarityColor}; --za-rarity-bg:${r.rarityBg};">
      <span class="za-gacha-rarity">${r.rarityLabel}</span>
      <div class="za-gacha-ico" aria-hidden="true">${niconForEmoji(r.icon)}</div>
      <div class="za-gacha-name">${r.name}</div>
      <div class="za-gacha-desc">${r.desc}</div>
    </div>`).join('');
  return `
    <div class="za-gacha-results-wrap">
      <div class="za-gacha-results-title">
        ${gacha.free ? `${nicon('gift')} 무료 캡슐 오픈!` : `${nicon('joystick')} 캡슐 ${gacha.results.length}개 오픈!`}
        ${gacha.hasLegend ? `<span class="za-legend-flash">${nicon('sparkle')} 전설 등장! ${nicon('sparkle')}</span>` : ''}
      </div>
      <div class="za-gacha-results ${gacha.results.length === 1 ? 'is-single' : ''}">${cards}</div>
      ${Array.isArray(gacha.newCodex) && gacha.newCodex.length ? `<div class="za-codex-register">${nicon('book')} 도감 신규 등록! ${gacha.newCodex.map(i => `${niconForEmoji(i.icon)} ${i.name}`).join(' · ')}</div>` : ''}
    </div>`;
}

function renderArcadeBody(state, ui, ctx) {
  const { now } = ctx;
  const z = ensureZoneDlcState(state);
  const daily = getGachaDailyView(state, now);
  const freeAvailable = !daily.freeUsed;
  const jelly = state.jelly || 0;
  const canSingle = jelly >= GACHA_SINGLE_COST;
  const canFive = jelly >= GACHA_FIVE_COST;
  const ownedTrophies = TROPHIES.filter(t => z.trophies[t.id]);
  const resultsHtml = ui.gacha ? renderGachaResults(ui.gacha) : '';
  const st = z.stats.arcade;

  return `
    ${renderActiveBuffsMini(state, now)}
    <div class="za-gacha-machine">
      <div class="za-gacha-dome">
        <span class="za-cap c1"></span><span class="za-cap c2"></span><span class="za-cap c3"></span>
        <span class="za-cap c4"></span><span class="za-cap c5"></span><span class="za-cap c6"></span>
      </div>
      <div class="za-gacha-base"><span class="za-gacha-knob"></span><span class="za-gacha-slot"></span></div>
    </div>
    <div class="za-gacha-actions">
      <button type="button" class="za-btn free big ${freeAvailable ? '' : 'disabled'}" data-action="za-gacha-pull" data-count="1" data-free="1" ${freeAvailable ? '' : 'disabled'}>${freeAvailable ? `${nicon('gift')} 오늘의 무료 뽑기 1회` : `${nicon('gift')} 오늘 무료 뽑기 사용 완료`}</button>
      <div class="za-gacha-two">
        <button type="button" class="za-btn primary ${canSingle ? '' : 'disabled'}" data-action="za-gacha-pull" data-count="1" ${canSingle ? '' : 'disabled'}>${nicon('joystick')} 1회 뽑기<small>${nicon('paw')} ${fmtNum(GACHA_SINGLE_COST)}</small></button>
        <button type="button" class="za-btn primary gold ${canFive ? '' : 'disabled'}" data-action="za-gacha-pull" data-count="5" ${canFive ? '' : 'disabled'}>${nicon('dice')} 5회 연속<small>${nicon('paw')} ${fmtNum(GACHA_FIVE_COST)} · 10% 할인</small></button>
      </div>
    </div>
    ${resultsHtml}
    <div class="za-section-head"><h4>${nicon('dice')} 확률표</h4><span class="za-hint">5회 연속은 레어 이상 1개 보장!</span></div>
    <div class="za-rarity-table">
      ${RARITY_ORDER.map(k => {
        const r = GACHA_RARITIES[k];
        return `<span class="za-rarity-chip rarity-${k}"><i style="background:${r.color}"></i>${r.label} <strong>${r.pct}%</strong></span>`;
      }).join('')}
    </div>
    <div class="za-trophy-shelf">
      <div class="za-trophy-head"><strong>${nicon('trophy')} 스페셜 기념품 도감</strong><span>${ownedTrophies.length} / ${TROPHIES.length}</span></div>
      <div class="za-trophy-row">
        ${TROPHIES.map(t => {
          const owned = z.trophies[t.id];
          return `<div class="za-trophy ${owned ? 'is-owned' : ''}" title="${owned ? t.name : '아직 발견하지 못했어요'}">
            <span class="za-trophy-ico">${owned ? niconForEmoji(t.icon) : nicon('search')}</span>
            <small>${owned ? t.name : '???'}</small>
            ${owned && owned.count > 1 ? `<em>×${owned.count}</em>` : ''}
          </div>`;
        }).join('')}
      </div>
      <p class="za-note">전설(3%)에서만 나오는 게임존 한정 기념품이에요. 한 번 모으면 <strong>영구 도감</strong>에 보관되고, 다음 업데이트 수집 도감과 이어져요!</p>
    </div>
    <div class="za-stats-row">
      <span>총 뽑기 <strong>${st.pulls}</strong>회</span>
      <span>무료 <strong>${st.freePulls}</strong>회</span>
      <span>전설 <strong>${st.legendCount}</strong>회</span>
    </div>
    <p class="za-foot-note">뽑은 실험실 물약·캠핑 간식은 각 존의 활동 모달 보관함에 들어가요. 무료 뽑기는 매일 한국 시간 자정에 다시 열려요!</p>
  `;
}

// ---------- 모달 전체 ----------
export function renderZoneActivityModal(state, modal, ui = {}, ctx = {}) {
  const zoneId = modal && modal.zoneId;
  const info = ZONE_ACTIVITY_INFO[zoneId];
  if (!info) return '';
  const now = Number.isFinite(Number(ctx.now)) ? Number(ctx.now) : Date.now();
  ensureZoneDlcState(state);
  let body = '';
  if (zoneId === 'lab') body = renderLabBody(state, ui || {}, { now });
  else if (zoneId === 'tent') body = renderCampBody(state, ui || {}, { now });
  else if (zoneId === 'karaoke') body = renderKaraokeBody(state, ui || {}, { now });
  else if (zoneId === 'arcade') body = renderArcadeBody(state, ui || {}, { now });

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card modal-pop zone-activity-modal za-${zoneId}">
        <div class="za-head">
          <div class="za-head-title">
            <span class="za-head-ico" aria-hidden="true">${niconForEmoji(info.icon)}</span>
            <div>
              <span class="za-head-badge">${info.badge}</span>
              <h3>${info.title}</h3>
            </div>
          </div>
          <div class="za-head-actions">
            ${renderZoneQuestButton(state, zoneId)}
            ${renderZoneCodexButton(state)}
            <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${icon('close')}</button>
          </div>
        </div>
        <p class="za-intro">${info.desc}</p>
        <div class="za-body" id="zaBody">${body}</div>
      </div>
    </div>`;
}
