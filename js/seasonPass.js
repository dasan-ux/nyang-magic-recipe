// 냥이네 마법의 레시피 - v112 ✨ 시즌 패스 「계절 별빛 여정」 피날레
//  · 자동 시즌 스케줄러(KST): 12/24~31 겨울 별빛 미니 시즌 → 월간/계절 시즌(눈꽃·벚꽃·여름 별빛·단풍·겨울 별빛)
//  · 시즌 포인트: 출석·일일 미션·존 활동·깜짝 이벤트 + v109~v111 연동(오늘의 부탁 +30 · 날씨 손님 +20 · 시설 강화 +15 · 사진 추억 +25)
//  · 무료 트랙 10단계(누적 30 → 750pt) · 원탭 수령 · 모두 받기 · 시즌 한정 칭호/포토카드 액자
// 순수 로직 모듈 — DOM 없이 동작하고, 구세이브에는 안전한 기본값으로 병합된다.

import { getKstDateKey } from './limitedShop.js';
import { getMaxEnergy, formatNum } from './data.js';
import { addAffectionToOwned, absorbHearts } from './cozyLife.js';

export const SEASON_PASS_VERSION = 1;
export const SEASON_TIER_COUNT = 10;
// 단계별 필요 포인트 증가량 (30 → 750 누적, 균형 잡힌 곡선)
export const SEASON_TIER_INCREMENTS = Object.freeze([30, 40, 50, 60, 70, 80, 90, 100, 110, 120]);
export const SEASON_TIER_THRESHOLDS = Object.freeze(
  SEASON_TIER_INCREMENTS.reduce((acc, inc) => {
    const prev = acc.length ? acc[acc.length - 1] : 0;
    acc.push(prev + inc);
    return acc;
  }, [])
);
export const SEASON_FRAME_ID = 'starlight';
export const SEASON_FRAME_LABEL = '별빛 여정 액자';

// 시즌 포인트 적립 규칙 (UI 연동 칩 · 적립 호출이 함께 쓰는 단일 출처)
// v113: 8일 시즌(750pt)을 하루 100pt 내외 페이스로 채우도록 적립량 조정 (구 하루 최대 ~365pt → ~104pt)
export const SEASON_POINTS = Object.freeze({
  favRequest: 8,       // v109 오늘의 부탁 완료
  weatherGuest: 5,     // v109 날씨 손님 수령
  facilityUpgrade: 5,  // v110 시설 강화 투자 1회
  photoMemory: 5,      // v111 오늘의 사진 추억 완성
  attendance: 10,      // 출석 도장 (하루 1회)
  boardQuest: 5,       // 오늘의 할 일 과제 1개
  boardAllClear: 8,    // 올클리어 보너스
  dailyHidden: 8,      // 히든 전설 상자
  zoneActivity: 4,     // 존 활동 (하루 최대 5회 = 20)
  zoneEvent: 5,        // 돌발 깜짝 이벤트 (하루 최대 3회 = 15)
  christmasTree: 5,    // 크리스마스 트리 장식
  christmasSanta: 15,  // 산타냥 맞이
  dailyGuest: 5        // 오늘의 손님 선물
});

export const SEASON_SOURCE_LABELS = Object.freeze({
  favRequest: '오늘의 부탁',
  weatherGuest: '날씨 손님',
  facilityUpgrade: '시설 강화',
  photoMemory: '사진 추억',
  attendance: '출석 도장',
  boardQuest: '오늘의 할 일 과제',
  boardAllClear: '올클리어 보너스',
  dailyHidden: '히든 전설 상자',
  zoneActivity: '존 활동',
  zoneEvent: '깜짝 이벤트',
  christmasTree: '크리스마스 트리',
  christmasSanta: '산타냥 맞이',
  dailyGuest: '오늘의 손님'
});

// 1차 미니 시즌 — 2026-12-24 ~ 2026-12-31 KST (8일)
const MINI_SEASONS = Object.freeze([
  Object.freeze({
    id: 'winter_mini_2026', type: 'mini', icon: '🎄',
    name: '🎄 겨울 별빛 미니 시즌', shortName: '겨울 별빛 미니 시즌',
    titleName: '별빛 겨울 여행자', masterTitle: '별빛 겨울 마스터',
    tagline: '크리스마스와 함께하는 8일 한정 미니 시즌',
    startDate: '2026-12-24', endDate: '2026-12-31'
  })
]);

// 자동 월간/계절 시즌 — 매년 반복 (1~2월, 3~5월, 6~8월, 9~11월, 12월)
const SEASON_BLOCKS = [
  { prefix: 'snow', months: [1, 2], icon: '❄️', name: '❄️ 눈꽃 여정', shortName: '눈꽃 여정', titleName: '눈꽃 여행자', masterTitle: '눈꽃 마스터', tagline: '새해 첫 눈꽃과 함께 걷는 여정' },
  { prefix: 'blossom', months: [3, 4, 5], icon: '🌸', name: '🌸 벚꽃 여정', shortName: '벚꽃 여정', titleName: '벚꽃 여행자', masterTitle: '벚꽃 마스터', tagline: '봄바람에 흩날리는 벚꽃길 여정' },
  { prefix: 'summer', months: [6, 7, 8], icon: '🌊', name: '🌊 여름 별빛 여정', shortName: '여름 별빛 여정', titleName: '여름 별빛 여행자', masterTitle: '여름 별빛 마스터', tagline: '반짝이는 여름 밤과 별빛의 여정' },
  { prefix: 'autumn', months: [9, 10, 11], icon: '🍁', name: '🍁 단풍 여정', shortName: '단풍 여정', titleName: '단풍 여행자', masterTitle: '단풍 마스터', tagline: '붉게 물든 단풍길을 걷는 여정' },
  { prefix: 'winter', months: [12], icon: '🎄', name: '🎄 겨울 별빛 여정', shortName: '겨울 별빛 여정', titleName: '별빛 겨울 여행자', masterTitle: '별빛 겨울 마스터', tagline: '별빛이 내리는 겨울 마을의 여정' }
];

const DAY_MS = 24 * 3600 * 1000;

function pad2(n) {
  return String(n).padStart(2, '0');
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate(); // month: 1..12
}

function seasonDateRange(prefix, year) {
  switch (prefix) {
    case 'snow': return [`${year}-01-01`, `${year}-02-${pad2(daysInMonth(year, 2))}`];
    case 'blossom': return [`${year}-03-01`, `${year}-05-31`];
    case 'summer': return [`${year}-06-01`, `${year}-08-31`];
    case 'autumn': return [`${year}-09-01`, `${year}-11-30`];
    default: return [`${year}-12-01`, `${year}-12-31`];
  }
}

export function isSeasonDateKey(v) {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

export function isSeasonId(v) {
  return typeof v === 'string' && /^(winter_mini_2026|(?:snow|blossom|summer|autumn|winter)_\d{4})$/.test(v);
}

// ============================================================
// 1) 시즌 스케줄러 (KST 날짜 기준 · 날짜 주입으로 전환 검증 가능)
// ============================================================
export function getSeasonForDateKey(dateKey) {
  if (!isSeasonDateKey(dateKey)) dateKey = getKstDateKey();
  for (const mini of MINI_SEASONS) {
    if (dateKey >= mini.startDate && dateKey <= mini.endDate) {
      return {
        ...mini,
        year: Number(dateKey.slice(0, 4)),
        month: Number(dateKey.slice(5, 7)),
        tierThresholds: SEASON_TIER_THRESHOLDS
      };
    }
  }
  const year = Number(dateKey.slice(0, 4));
  const month = Number(dateKey.slice(5, 7));
  const block = SEASON_BLOCKS.find(b => b.months.includes(month)) || SEASON_BLOCKS[0];
  const [startDate, endDate] = seasonDateRange(block.prefix, year);
  return {
    id: `${block.prefix}_${year}`,
    type: 'season',
    year, month,
    icon: block.icon,
    name: block.name,
    shortName: block.shortName,
    titleName: block.titleName,
    masterTitle: block.masterTitle,
    tagline: block.tagline,
    startDate, endDate,
    tierThresholds: SEASON_TIER_THRESHOLDS
  };
}

export function getSeasonDescriptor(now = Date.now()) {
  return getSeasonForDateKey(getKstDateKey(now));
}

export function getSeasonDaysLeft(season, now = Date.now()) {
  const s = season || getSeasonDescriptor(now);
  const todayKey = getKstDateKey(now);
  const endMs = Date.parse(`${s.endDate}T00:00:00Z`);
  const startMs = Date.parse(`${s.startDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayKey}T00:00:00Z`);
  const daysLeft = Math.max(0, Math.round((endMs - todayMs) / DAY_MS));
  const totalDays = Math.max(1, Math.round((endMs - startMs) / DAY_MS) + 1);
  return {
    daysLeft,
    ddayLabel: daysLeft <= 0 ? 'D-DAY' : `D-${daysLeft}`,
    totalDays,
    todayKey
  };
}

// ============================================================
// 2) 무료 트랙 10단계 보상
// ============================================================
export function getSeasonRewards(season) {
  const s = season || getSeasonDescriptor();
  const th = SEASON_TIER_THRESHOLDS;
  const travelerTitle = { id: `title_${s.id}_traveler`, name: s.titleName, icon: '🎖️', seasonId: s.id };
  const masterTitle = { id: `title_${s.id}_master`, name: s.masterTitle, icon: '✨', seasonId: s.id };
  const frame = { id: SEASON_FRAME_ID, label: SEASON_FRAME_LABEL, seasonId: s.id };
  return [
    { tier: 1, threshold: th[0], icon: '🐾', name: '발바닥 젤리 3,000', desc: '시즌 여정의 첫걸음 선물', rewards: { jelly: 3000 } },
    { tier: 2, threshold: th[1], icon: '★', name: '소망 별 15', desc: '반짝이는 소망 별을 모아요', rewards: { stars: 15 } },
    { tier: 3, threshold: th[2], icon: '⚡', name: '마법 에너지 20', desc: '여정을 이어 갈 에너지 충전', rewards: { energy: 20 } },
    { tier: 4, threshold: th[3], icon: '🐾', name: '발바닥 젤리 6,000', desc: '든든한 여행 경비', rewards: { jelly: 6000 } },
    { tier: 5, threshold: th[4], icon: '♥', name: '전체 냥이 호감도 +5', desc: '함께 걷는 냥이 가족 모두에게', rewards: { affectionAll: 5 } },
    { tier: 6, threshold: th[5], icon: '★', name: '소망 별 25', desc: '별빛이 한층 더 가까워졌어요', rewards: { stars: 25 } },
    { tier: 7, threshold: th[6], icon: '🐾', name: '발바닥 젤리 10,000', desc: '반환점 보너스', rewards: { jelly: 10000 } },
    { tier: 8, threshold: th[7], icon: '🎖️', name: `시즌 칭호 · ${s.titleName}`, desc: '게시판 랭크 배너에 표시되는 시즌 한정 칭호', rewards: { title: travelerTitle } },
    { tier: 9, threshold: th[8], icon: '♥', name: '전체 냥이 호감도 +5 + 젤리 12,000', desc: '마지막 구간 응원 선물', rewards: { affectionAll: 5, jelly: 12000 } },
    { tier: 10, threshold: th[9], icon: '✨', name: `${SEASON_FRAME_LABEL} · ${s.masterTitle}`, desc: '포토카드 시즌 액자 + 시즌 마스터 칭호 + 소망 별 50', rewards: { title: masterTitle, frame, stars: 50 } }
  ];
}

export function describeSeasonReward(rewards) {
  const parts = [];
  if (!rewards || typeof rewards !== 'object') return '';
  if (rewards.jelly) parts.push(`🐾 +${formatNum(rewards.jelly)}`);
  if (rewards.stars) parts.push(`★ +${formatNum(rewards.stars)}`);
  if (rewards.energy) parts.push(`⚡ +${formatNum(rewards.energy)}`);
  if (rewards.hearts) parts.push(`호감도 +${formatNum(rewards.hearts)}`);
  if (rewards.affectionAll) parts.push(`전체 냥이 호감도 +${rewards.affectionAll}`);
  if (rewards.title) parts.push(`🎖️ 칭호 '${rewards.title.name}'`);
  if (rewards.frame) parts.push(`✨ ${rewards.frame.label || SEASON_FRAME_LABEL}`);
  return parts.join(' · ');
}

// ============================================================
// 3) state.seasonPass — 기본값 · 정제(마이그레이션)
// ============================================================
function safeInt(v, fallback = 0, min = 0, max = Number.MAX_SAFE_INTEGER) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

export function sanitizeSeasonTitle(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, 64) : '';
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 40) : '';
  if (!id || !name) return null;
  return {
    id,
    name,
    icon: (typeof raw.icon === 'string' && raw.icon.trim().slice(0, 8)) || '🎖️',
    seasonId: isSeasonId(raw.seasonId) ? raw.seasonId : '',
    unlockedAt: safeInt(raw.unlockedAt, 0, 0, 9e15)
  };
}

export function sanitizeSeasonFrame(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const id = typeof raw.id === 'string' ? raw.id.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) : '';
  if (!id) return null;
  const label = typeof raw.label === 'string' ? raw.label.trim().slice(0, 40) : '';
  return {
    id,
    label: label || SEASON_FRAME_LABEL,
    seasonId: isSeasonId(raw.seasonId) ? raw.seasonId : '',
    unlockedAt: safeInt(raw.unlockedAt, 0, 0, 9e15)
  };
}

function sanitizeTitleList(raw) {
  if (!Array.isArray(raw)) return [];
  const map = new Map();
  for (const item of raw) {
    const t = sanitizeSeasonTitle(item);
    if (t && !map.has(t.id)) map.set(t.id, t);
  }
  return [...map.values()].slice(-30);
}

function sanitizeFrameList(raw) {
  if (!Array.isArray(raw)) return [];
  const map = new Map();
  for (const item of raw) {
    const f = sanitizeSeasonFrame(item);
    if (f && !map.has(f.id)) map.set(f.id, f);
  }
  return [...map.values()].slice(-20);
}

export function createDefaultSeasonPass(now = Date.now()) {
  const season = getSeasonDescriptor(now);
  return {
    version: SEASON_PASS_VERSION,
    seasonId: season.id,
    points: 0,
    totalPointsAllTime: 0,
    claimedTiers: [],
    unlockedTitles: [],
    unlockedFrames: [],
    countedSources: [],
    dailyCounters: {},
    lastSeenCounters: { facilityUpgrades: 0, photoRewards: 0 },
    seasonHistory: [],
    startedAt: now,
    updatedAt: now
  };
}

export function sanitizeSeasonPass(raw, now = Date.now()) {
  const base = createDefaultSeasonPass(now);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

  const seasonId = isSeasonId(raw.seasonId) ? raw.seasonId : base.seasonId;
  const points = safeInt(raw.points, 0, 0, 99999);
  const totalPointsAllTime = Math.max(points, safeInt(raw.totalPointsAllTime, 0, 0, 9999999));

  const claimedTiers = Array.isArray(raw.claimedTiers)
    ? [...new Set(raw.claimedTiers.map(n => Math.floor(Number(n))).filter(n => Number.isInteger(n) && n >= 1 && n <= SEASON_TIER_COUNT))].sort((a, b) => a - b)
    : [];

  const unlockedTitles = sanitizeTitleList(raw.unlockedTitles);
  const unlockedFrames = sanitizeFrameList(raw.unlockedFrames);

  const countedSources = Array.isArray(raw.countedSources)
    ? [...new Set(raw.countedSources.filter(s => typeof s === 'string' && s.trim()).map(s => s.trim().slice(0, 96)))].slice(-300)
    : [];

  const dailyCounters = {};
  if (raw.dailyCounters && typeof raw.dailyCounters === 'object' && !Array.isArray(raw.dailyCounters)) {
    const dateKeys = Object.keys(raw.dailyCounters).filter(isSeasonDateKey).sort().slice(-6);
    for (const dk of dateKeys) {
      const bucket = raw.dailyCounters[dk];
      if (!bucket || typeof bucket !== 'object' || Array.isArray(bucket)) continue;
      const clean = {};
      for (const [src, cnt] of Object.entries(bucket)) {
        if (typeof src !== 'string' || !src.trim()) continue;
        const n = safeInt(cnt, 0, 0, 999);
        if (n > 0) clean[src.trim().slice(0, 32)] = n;
      }
      if (Object.keys(clean).length) dailyCounters[dk] = clean;
    }
  }

  const lastSeenRaw = (raw.lastSeenCounters && typeof raw.lastSeenCounters === 'object' && !Array.isArray(raw.lastSeenCounters)) ? raw.lastSeenCounters : {};
  const lastSeenCounters = {
    facilityUpgrades: safeInt(lastSeenRaw.facilityUpgrades, 0, 0, 10000),
    photoRewards: safeInt(lastSeenRaw.photoRewards, 0, 0, 100000)
  };

  let seasonHistory = [];
  if (Array.isArray(raw.seasonHistory)) {
    seasonHistory = raw.seasonHistory
      .filter(h => h && typeof h === 'object' && isSeasonId(h.seasonId))
      .map(h => ({
        seasonId: h.seasonId,
        points: safeInt(h.points, 0, 0, 99999),
        claimedTiers: Array.isArray(h.claimedTiers)
          ? [...new Set(h.claimedTiers.map(n => Math.floor(Number(n))).filter(n => Number.isInteger(n) && n >= 1 && n <= SEASON_TIER_COUNT))].sort((a, b) => a - b)
          : [],
        completedAt: safeInt(h.completedAt, 0, 0, 9e15)
      }))
      .slice(0, 6);
  }

  return {
    version: SEASON_PASS_VERSION,
    seasonId,
    points,
    totalPointsAllTime,
    claimedTiers,
    unlockedTitles,
    unlockedFrames,
    countedSources,
    dailyCounters,
    lastSeenCounters,
    seasonHistory,
    startedAt: safeInt(raw.startedAt, base.startedAt, 0, 9e15),
    updatedAt: safeInt(raw.updatedAt, base.updatedAt, 0, 9e15)
  };
}

// 시즌이 바뀌면 진행도(포인트·수령 단계·적립 기록)만 새로 시작하고,
// 받은 칭호·프레임·누적 포인트·마지막으로 본 카운터는 그대로 보존한다.
export function ensureSeasonPassState(state, now = Date.now()) {
  if (!state || typeof state !== 'object') return createDefaultSeasonPass(now);
  const current = getSeasonDescriptor(now);
  if (!state.seasonPass || typeof state.seasonPass !== 'object' || Array.isArray(state.seasonPass)) {
    state.seasonPass = createDefaultSeasonPass(now);
    return state.seasonPass;
  }
  const prev = sanitizeSeasonPass(state.seasonPass, now);
  if (prev.seasonId !== current.id) {
    const history = [];
    if (prev.points > 0 || prev.claimedTiers.length) {
      history.push({ seasonId: prev.seasonId, points: prev.points, claimedTiers: prev.claimedTiers.slice(), completedAt: now });
    }
    state.seasonPass = {
      ...prev,
      seasonId: current.id,
      points: 0,
      claimedTiers: [],
      countedSources: [],
      dailyCounters: {},
      seasonHistory: [...history, ...prev.seasonHistory].slice(0, 6),
      startedAt: now,
      updatedAt: now
    };
    return state.seasonPass;
  }
  state.seasonPass = prev;
  return state.seasonPass;
}

// ============================================================
// 4) 단계 계산 · 포인트 적립
// ============================================================
export function getSeasonAchievedTiers(points) {
  const p = Math.max(0, Number(points) || 0);
  let n = 0;
  for (const th of SEASON_TIER_THRESHOLDS) {
    if (p >= th) n++;
  }
  return n;
}

// 표시용 레벨: 시작 Lv.1 / 10 · 10단계 완주 시 Lv.10 / 10
export function getSeasonLevel(points) {
  return Math.min(SEASON_TIER_COUNT, getSeasonAchievedTiers(points) + 1);
}

// 시즌 포인트 적립
//  · opts.once / opts.uniqueKey → countedSources 에 기록해 시즌 동안 1회만 지급
//  · opts.maxPerDay → dailyCounters[dateKey][source] 하루 상한
export function addSeasonPoints(state, amount, source, opts = {}) {
  if (!state || typeof state !== 'object') return { ok: false, reason: 'no-state', added: 0 };
  const now = Number.isFinite(Number(opts.now)) ? Number(opts.now) : Date.now();
  const sp = ensureSeasonPassState(state, now);
  const src = typeof source === 'string' ? source.trim().slice(0, 32) : '';
  if (!src) return { ok: false, reason: 'no-source', added: 0, points: sp.points };
  const n = safeInt(amount, 0, 0, 500);
  if (n <= 0) return { ok: false, reason: 'zero', added: 0, points: sp.points, source: src };
  const dateKey = isSeasonDateKey(opts.dateKey) ? opts.dateKey : getKstDateKey(now);

  if (opts.once || typeof opts.uniqueKey === 'string') {
    const rawKey = (typeof opts.uniqueKey === 'string' && opts.uniqueKey.trim()) ? opts.uniqueKey.trim() : `${src}|${dateKey}`;
    const key = rawKey.slice(0, 96);
    if (sp.countedSources.includes(key)) {
      return { ok: false, reason: 'duplicate', added: 0, points: sp.points, source: src, dateKey };
    }
    sp.countedSources.push(key);
    if (sp.countedSources.length > 300) sp.countedSources = sp.countedSources.slice(-300);
  }

  const cap = safeInt(opts.maxPerDay, 0, 0, 999);
  if (cap > 0) {
    if (!sp.dailyCounters[dateKey] || typeof sp.dailyCounters[dateKey] !== 'object') sp.dailyCounters[dateKey] = {};
    const bucket = sp.dailyCounters[dateKey];
    const cur = safeInt(bucket[src], 0, 0, 999);
    if (cur >= cap) return { ok: false, reason: 'daily-cap', added: 0, points: sp.points, source: src, dateKey };
    bucket[src] = cur + 1;
    const keys = Object.keys(sp.dailyCounters).sort();
    if (keys.length > 6) for (const k of keys.slice(0, keys.length - 6)) delete sp.dailyCounters[k];
  }

  const prevPoints = sp.points;
  const prevTiers = getSeasonAchievedTiers(prevPoints);
  sp.points = Math.min(99999, prevPoints + n);
  sp.totalPointsAllTime = Math.min(9999999, safeInt(sp.totalPointsAllTime, 0, 0, 9999999) + (sp.points - prevPoints));
  sp.updatedAt = now;
  const tiersReached = getSeasonAchievedTiers(sp.points);
  return {
    ok: true,
    added: sp.points - prevPoints,
    points: sp.points,
    source: src,
    dateKey,
    seasonId: sp.seasonId,
    tiersReached,
    level: getSeasonLevel(sp.points),
    tierUp: tiersReached - prevTiers
  };
}

// v109~v111 연동 델타 동기화 — 액션 직후 또는 시즌 패스를 열 때 호출해도 중복 지급이 없다.
export function syncSeasonPassFromState(state, now = Date.now()) {
  if (!state || typeof state !== 'object') return { ok: false, added: 0, events: [] };
  ensureSeasonPassState(state, now);
  const events = [];
  let added = 0;
  const record = (res, label) => {
    if (res && res.ok) {
      added += res.added;
      events.push({ source: res.source, label, added: res.added, points: res.points, tierUp: res.tierUp || 0 });
    }
  };

  // v109 오늘의 부탁 완료 → +30 (날짜별 1회)
  const fav = state.dailyFavRequest;
  if (fav && fav.completed && isSeasonDateKey(fav.dateKey)) {
    record(addSeasonPoints(state, SEASON_POINTS.favRequest, 'favRequest', { now, uniqueKey: `favRequest|${fav.dateKey}` }), '오늘의 부탁');
  }

  // v109 날씨 손님 수령 → +20 (날짜별 1회)
  const wg = state.weatherGuest;
  if (wg && wg.claimed && isSeasonDateKey(wg.dateKey)) {
    record(addSeasonPoints(state, SEASON_POINTS.weatherGuest, 'weatherGuest', { now, uniqueKey: `weatherGuest|${wg.dateKey}` }), '날씨 손님');
  }

  // v110 시설 강화 투자 1회당 +15 (lastSeenCounters 이후 델타만)
  {
    const totalUpgrades = safeInt(state.facilityLevels?.totalUpgrades, 0, 0, 10000);
    const seenUpgrades = safeInt(state.seasonPass.lastSeenCounters.facilityUpgrades, 0, 0, 10000);
    if (totalUpgrades > seenUpgrades) {
      const delta = totalUpgrades - seenUpgrades;
      record(addSeasonPoints(state, SEASON_POINTS.facilityUpgrade * delta, 'facilityUpgrade', { now, uniqueKey: `facilityUpgrades|${totalUpgrades}` }), '시설 강화');
      state.seasonPass.lastSeenCounters.facilityUpgrades = totalUpgrades;
    } else if (seenUpgrades > totalUpgrades) {
      state.seasonPass.lastSeenCounters.facilityUpgrades = totalUpgrades;
    }
  }

  // v111 오늘의 사진 추억 완성 → +25 (rewardCount 델타만)
  {
    const totalRewards = safeInt(state.photoAlbumMeta?.rewardCount, 0, 0, 100000);
    const seenRewards = safeInt(state.seasonPass.lastSeenCounters.photoRewards, 0, 0, 100000);
    if (totalRewards > seenRewards) {
      const delta = totalRewards - seenRewards;
      record(addSeasonPoints(state, SEASON_POINTS.photoMemory * delta, 'photoMemory', { now, uniqueKey: `photoRewards|${totalRewards}` }), '사진 추억');
      state.seasonPass.lastSeenCounters.photoRewards = totalRewards;
    } else if (seenRewards > totalRewards) {
      state.seasonPass.lastSeenCounters.photoRewards = totalRewards;
    }
  }

  return { ok: true, added, points: state.seasonPass.points, events, seasonId: state.seasonPass.seasonId };
}

// ============================================================
// 5) 보상 수령 (원탭 개별 · 모두 받기)
// ============================================================
function applySeasonReward(state, sp, season, rewards, now) {
  const out = { jelly: 0, stars: 0, energy: 0, hearts: 0, affection: 0, affectionResults: [], titles: [], frames: [] };
  if (!rewards || typeof rewards !== 'object') return out;

  const jelly = safeInt(rewards.jelly, 0, 0, 1000000);
  if (jelly > 0) {
    state.jelly = (Number(state.jelly) || 0) + jelly;
    if (!state.stats || typeof state.stats !== 'object') state.stats = {};
    state.stats.totalJellyEarned = (Number(state.stats.totalJellyEarned) || 0) + jelly;
    out.jelly += jelly;
  }
  const stars = safeInt(rewards.stars, 0, 0, 100000);
  if (stars > 0) {
    state.stars = (Number(state.stars) || 0) + stars;
    out.stars += stars;
  }
  const energy = safeInt(rewards.energy, 0, 0, 1000);
  if (energy > 0) {
    const cap = getMaxEnergy(state) + 20;
    const before = Number(state.energy) || 0;
    state.energy = Math.min(cap, before + energy);
    out.energy += Math.max(0, state.energy - before);
  }
  const hearts = safeInt(rewards.hearts, 0, 0, 1000);
  if (hearts > 0) {
    // v113: 하트 재화는 호감도 XP로 흡수
    const abs = absorbHearts(state, hearts);
    out.hearts += abs.affection;
  }
  const affectionAll = safeInt(rewards.affectionAll, 0, 0, 100);
  if (affectionAll > 0) {
    const results = addAffectionToOwned(state, affectionAll);
    out.affection += affectionAll;
    out.affectionResults.push(...results);
  }
  if (rewards.title) {
    const t = sanitizeSeasonTitle({ ...rewards.title, seasonId: rewards.title.seasonId || season.id, unlockedAt: now });
    if (t && !sp.unlockedTitles.some(x => x.id === t.id)) {
      sp.unlockedTitles.push(t);
      out.titles.push(t);
    }
  }
  if (rewards.frame) {
    const f = sanitizeSeasonFrame({ ...rewards.frame, seasonId: rewards.frame.seasonId || season.id, unlockedAt: now });
    if (f && !sp.unlockedFrames.some(x => x.id === f.id)) {
      sp.unlockedFrames.push(f);
      out.frames.push(f);
    }
  }
  return out;
}

export function claimSeasonTierReward(state, tier, now = Date.now()) {
  if (!state || typeof state !== 'object') return { ok: false, reason: 'no-state' };
  const sp = ensureSeasonPassState(state, now);
  const season = getSeasonDescriptor(now);
  const def = getSeasonRewards(season).find(r => r.tier === Number(tier));
  if (!def) return { ok: false, reason: 'unknown', tier: Number(tier) };
  if (sp.claimedTiers.includes(def.tier)) return { ok: false, reason: 'claimed', tier: def.tier };
  if (sp.points < def.threshold) {
    return { ok: false, reason: 'locked', tier: def.tier, need: def.threshold - sp.points };
  }
  sp.claimedTiers.push(def.tier);
  sp.claimedTiers = [...new Set(sp.claimedTiers)].sort((a, b) => a - b);
  sp.updatedAt = now;
  const granted = applySeasonReward(state, sp, season, def.rewards, now);
  return {
    ok: true,
    tier: def.tier,
    def,
    jelly: granted.jelly,
    stars: granted.stars,
    energy: granted.energy,
    hearts: granted.hearts,
    affection: granted.affection,
    affectionResults: granted.affectionResults,
    leveledUpCats: granted.affectionResults.filter(r => r && r.leveledUp).map(r => r.catId),
    titles: granted.titles,
    frames: granted.frames,
    points: sp.points,
    level: getSeasonLevel(sp.points),
    claimedTiers: sp.claimedTiers.slice(),
    claimableLeft: getClaimableSeasonTierCount(state, now)
  };
}

export function getClaimableSeasonTierCount(state, now = Date.now()) {
  if (!state || typeof state !== 'object') return 0;
  const sp = ensureSeasonPassState(state, now);
  return SEASON_TIER_THRESHOLDS.filter((th, i) => sp.points >= th && !sp.claimedTiers.includes(i + 1)).length;
}

export function claimAllSeasonRewards(state, now = Date.now()) {
  if (!state || typeof state !== 'object') return { ok: false, reason: 'no-state', count: 0, claimedTiers: [] };
  const sp = ensureSeasonPassState(state, now);
  const season = getSeasonDescriptor(now);
  const defs = getSeasonRewards(season).filter(r => sp.points >= r.threshold && !sp.claimedTiers.includes(r.tier));
  const totals = { jelly: 0, stars: 0, energy: 0, hearts: 0, affection: 0, titles: [], frames: [], leveledUpCats: [] };
  const claimedTiers = [];
  for (const def of defs) {
    const res = claimSeasonTierReward(state, def.tier, now);
    if (!res.ok) continue;
    claimedTiers.push(res.tier);
    totals.jelly += res.jelly;
    totals.stars += res.stars;
    totals.energy += res.energy;
    totals.hearts += res.hearts;
    totals.affection += res.affection;
    totals.titles.push(...res.titles);
    totals.frames.push(...res.frames);
    totals.leveledUpCats.push(...res.leveledUpCats);
  }
  return {
    ok: claimedTiers.length > 0,
    reason: claimedTiers.length > 0 ? 'ok' : 'none',
    count: claimedTiers.length,
    claimedTiers,
    ...totals,
    points: state.seasonPass.points,
    claimed: state.seasonPass.claimedTiers.slice(),
    claimableLeft: getClaimableSeasonTierCount(state, now)
  };
}

// ============================================================
// 6) 표시용 스냅샷 · 칭호/프레임 조회
// ============================================================
export function getSeasonPassStatus(state, now = Date.now()) {
  if (!state || typeof state !== 'object') return null;
  const sp = ensureSeasonPassState(state, now);
  const season = getSeasonDescriptor(now);
  const tiers = getSeasonRewards(season).map(r => {
    const earned = sp.points >= r.threshold;
    const claimed = sp.claimedTiers.includes(r.tier);
    return { ...r, earned, claimed, claimable: earned && !claimed };
  });
  const tiersReached = tiers.filter(t => t.earned).length;
  const maxThreshold = SEASON_TIER_THRESHOLDS[SEASON_TIER_COUNT - 1];
  const prevThreshold = tiersReached > 0 ? SEASON_TIER_THRESHOLDS[tiersReached - 1] : 0;
  const nextThreshold = tiersReached >= SEASON_TIER_COUNT ? maxThreshold : SEASON_TIER_THRESHOLDS[tiersReached];
  const tierPct = tiersReached >= SEASON_TIER_COUNT
    ? 100
    : Math.max(0, Math.min(100, Math.round(((sp.points - prevThreshold) / Math.max(1, nextThreshold - prevThreshold)) * 100)));
  const overallPct = Math.max(0, Math.min(100, Math.round((sp.points / maxThreshold) * 100)));
  const { daysLeft, ddayLabel, totalDays } = getSeasonDaysLeft(season, now);
  const claimableCount = tiers.filter(t => t.claimable).length;
  const claimedCount = tiers.filter(t => t.claimed).length;
  const activeTitle = sp.unlockedTitles.length ? sp.unlockedTitles[sp.unlockedTitles.length - 1] : null;
  return {
    season,
    seasonId: sp.seasonId,
    points: sp.points,
    level: Math.min(SEASON_TIER_COUNT, tiersReached + 1),
    tiersReached,
    totalTiers: SEASON_TIER_COUNT,
    thresholds: SEASON_TIER_THRESHOLDS,
    prevThreshold,
    nextThreshold,
    pointsToNext: Math.max(0, nextThreshold - sp.points),
    tierPct,
    overallPct,
    daysLeft,
    ddayLabel,
    totalDays,
    tiers,
    claimableCount,
    claimedCount,
    allClaimed: claimedCount >= SEASON_TIER_COUNT,
    unlockedTitles: sp.unlockedTitles,
    unlockedFrames: sp.unlockedFrames,
    activeTitle,
    totalPointsAllTime: sp.totalPointsAllTime,
    isSeasonComplete: sp.points >= maxThreshold
  };
}

export function getUnlockedSeasonFrameIds(state) {
  const list = Array.isArray(state?.seasonPass?.unlockedFrames) ? state.seasonPass.unlockedFrames : [];
  return [...new Set(list.map(f => (typeof f === 'string' ? f : (f && f.id))).filter(Boolean))];
}

export function isSeasonFrameUnlocked(state, frameId = SEASON_FRAME_ID) {
  return getUnlockedSeasonFrameIds(state).includes(frameId);
}

export function getActiveSeasonTitle(state) {
  const list = Array.isArray(state?.seasonPass?.unlockedTitles) ? state.seasonPass.unlockedTitles : [];
  return list.length ? list[list.length - 1] : null;
}
