// 냥이네 마법의 레시피 - v109 「🎧 감성·소리·일상 연동」
//  · 힐링 ASMR 추천·저장 (audio.js 루프와 UI를 연결)
//  · 고양이 취향 간식(favSnack) 보너스 · 하트 호감도 Lv.1~10 · 오늘의 부탁(1일 1회, KST 자정)
//  · 오늘의 날씨 보너스 & 날씨 손님 (weatherSky.js 실시간 상태 재사용)
// 순수 로직 모듈 — DOM 없이 동작하고, 기존 세이브에는 안전한 기본값으로 병합된다.

import { getKstDateKey } from './limitedShop.js';
import { getWeatherFxState } from './weatherSky.js';

function safeGetLocal(key) {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// ===== 실시간 날씨 입력 (미리보기가 아닌 실제 하늘·KST 시간대) =====
export function getLiveWeatherInput(now = new Date()) {
  const st = getWeatherFxState(now);
  return { hasSnapshot: !!st.hasSnapshot, liveCond: st.liveCond, liveMood: st.liveMood };
}

// ============================================================
// 1) 힐링 ASMR — 상태 저장 & 날씨/시간대 추천
// ============================================================
export const ASMR_STORAGE_KEY = 'nyang_asmr_mode_v1';
export const ASMR_MODES = [
  { id: 'off', label: '꺼짐', icon: '🔇', desc: '조용히 쉬기' },
  { id: 'pot', label: '가마솥', icon: '🍲', desc: '보글보글 거품과 온기' },
  { id: 'rain', label: '빗소리', icon: '🌧️', desc: '창밖 잔잔한 빗방울' },
  { id: 'sun', label: '햇살', icon: '☀️', desc: '햇살 바람결과 은은한 배음' }
];

export function sanitizeAsmrMode(mode) {
  return ASMR_MODES.some(m => m.id === mode) ? mode : 'off';
}

export function getAsmrModeMeta(mode) {
  const id = sanitizeAsmrMode(mode);
  return ASMR_MODES.find(m => m.id === id) || ASMR_MODES[0];
}

export function loadAsmrPref() {
  return sanitizeAsmrMode(safeGetLocal(ASMR_STORAGE_KEY));
}

export function saveAsmrPref(mode) {
  const safe = sanitizeAsmrMode(mode);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(ASMR_STORAGE_KEY, safe);
  } catch { /* 저장소가 막혀 있으면 이번 세션만 유지 */ }
  return safe;
}

// 실시간 날씨/시간대와 어울리는 ASMR 추천: 비→빗소리 · 맑음 낮→햇살 · 그 외/밤/눈→가마솥
export function getAsmrRecommendation(live = {}) {
  const has = !!live.hasSnapshot;
  const cond = live.liveCond || 'clear';
  const mood = live.liveMood || 'day';
  if (has && cond === 'rain') return { mode: 'rain', reason: '비 오는 날엔 잔잔한 빗소리', message: '🌧️ 오늘은 비가 와요 — 잔잔한 빗소리 ASMR을 추천!' };
  if (has && cond === 'snow') return { mode: 'pot', reason: '눈 오는 날엔 따뜻한 가마솥', message: '❄️ 눈 내리는 날 — 보글보글 가마솥 ASMR을 추천!' };
  if (mood === 'night') return { mode: 'pot', reason: '고요한 밤엔 가마솥 온기', message: '🌙 밤이 찾아왔어요 — 따뜻한 가마솥 ASMR을 추천!' };
  if ((!has || cond === 'clear') && (mood === 'day' || mood === 'morning')) return { mode: 'sun', reason: '맑은 낮엔 햇살 바람결', message: '☀️ 맑은 낮이에요 — 햇살 ASMR을 추천!' };
  if (has && cond === 'cloudy') return { mode: 'pot', reason: '흐린 날엔 포근한 가마솥', message: '☁️ 흐린 날 — 보글보글 가마솥 ASMR을 추천!' };
  return { mode: 'pot', reason: '포근한 가마솥 온기', message: '🍲 가마솥 ASMR을 추천!' };
}

export function getCurrentAsmrRecommendation() {
  return getAsmrRecommendation(getLiveWeatherInput());
}

// ============================================================
// 2) 오늘의 날씨 보너스 — 실시간 날씨를 실제 게임 효과로 연결
//   맑음·흐림·밤 → CPS +10% · 비 → 젤리 보상 +15% · 눈 → 별 보상 +15%
// ============================================================
export const WEATHER_BONUS_DEFS = {
  clear: {
    key: 'clear', icon: '☀️', name: '맑음', short: '맑음 · 수익 +10%', label: '맑음 보너스 · 수익 +10%',
    cpsMult: 1.10, jellyMult: 1, starMult: 1,
    tip: '햇살이 포근해요 — 테라스·마을 컨디션 회복이 빨라지고 초당 젤리 수익이 +10%!'
  },
  rain: {
    key: 'rain', icon: '🌧️', name: '비', short: '비 · 젤리 보상 +15%', label: '비 보너스 · 젤리 보상 +15%',
    cpsMult: 1, jellyMult: 1.15, starMult: 1,
    tip: '가마솥 온기가 솟아요 — 캠핑장·노래방 등 젤리 보상이 +15%!'
  },
  snow: {
    key: 'snow', icon: '❄️', name: '눈', short: '눈 · 별 보상 +15%', label: '눈 보너스 · 별 보상 +15%',
    cpsMult: 1, jellyMult: 1, starMult: 1.15,
    tip: '눈 내리는 날 — 소망 별 보상이 +15%!'
  },
  cloudy: {
    key: 'cloudy', icon: '☁️', name: '흐림', short: '흐림 · 수익 +10%', label: '흐림 보너스 · 수익 +10%',
    cpsMult: 1.10, jellyMult: 1, starMult: 1,
    tip: '포근한 흐림 — 초당 젤리 수익이 +10%!'
  },
  night: {
    key: 'night', icon: '🌙', name: '밤', short: '밤 · 수익 +10%', label: '밤 보너스 · 수익 +10%',
    cpsMult: 1.10, jellyMult: 1, starMult: 1,
    tip: '고요한 밤 — 초당 젤리 수익이 +10%!'
  }
};

export const NO_WEATHER_BONUS = {
  key: 'none', icon: '🌦️', name: '날씨 확인 중', short: '날씨 보너스 준비 중', label: '날씨 보너스 준비 중',
  cpsMult: 1, jellyMult: 1, starMult: 1,
  tip: '실시간 날씨를 불러오면 오늘의 날씨 보너스가 켜져요.'
};

export function getWeatherBonusKey(live = {}) {
  if (!live || !live.hasSnapshot) return 'none';
  const cond = live.liveCond || 'clear';
  const mood = live.liveMood || 'day';
  if (cond === 'rain') return 'rain';
  if (cond === 'snow') return 'snow';
  if (mood === 'night') return 'night';
  if (cond === 'cloudy') return 'cloudy';
  return 'clear';
}

export function getWeatherBonus(live = {}) {
  const key = getWeatherBonusKey(live);
  return key === 'none' ? NO_WEATHER_BONUS : WEATHER_BONUS_DEFS[key];
}

export function getCurrentWeatherBonus() {
  return getWeatherBonus(getLiveWeatherInput());
}

export function getWeatherIncomeMultiplier(live = null) {
  return getWeatherBonus(live || getLiveWeatherInput()).cpsMult;
}

export function getWeatherJellyMultiplier(live = null) {
  return getWeatherBonus(live || getLiveWeatherInput()).jellyMult;
}

export function getWeatherStarMultiplier(live = null) {
  return getWeatherBonus(live || getLiveWeatherInput()).starMult;
}

export function applyWeatherJellyBonus(amount, live = null) {
  const v = Number(amount) || 0;
  return Math.round(v * getWeatherJellyMultiplier(live));
}

// ============================================================
// 3) 날씨 손님 (1일 1회 선물 · 기존 DAILY_GUESTS와 별개)
// ============================================================
export const WEATHER_GUESTS = {
  clear: {
    key: 'clear', icon: '🧺', title: '햇살 소풍 손님', catId: 'mochi',
    greet: '햇살이 좋아서 돗자리를 폈어요! 같이 간식 먹을래요?',
    thanks: '따뜻한 햇살 같은 하루 보내요, 주인님 ☀️',
    rewards: { stars: 4, jelly: 150, hearts: 3 }, affection: 4
  },
  rain: {
    key: 'rain', icon: '☂️', title: '우산 쓴 손님', catId: 'cloud',
    greet: '빗소리가 좋아서 우산 쓰고 왔어요. 따뜻한 차 한 잔 나눠요.',
    thanks: '비 오는 날엔 창밖 빗소리 ASMR도 같이 들어요 🌧️',
    rewards: { stars: 5, jelly: 180, hearts: 3 }, affection: 5
  },
  snow: {
    key: 'snow', icon: '🧣', title: '목도리 손님', catId: 'snow',
    greet: '목도리 두르고 눈 구경 왔어요! 눈송이가 참 곱죠?',
    thanks: '눈처럼 반짝이는 소원 별이 잔뜩 모일 거예요 ❄️',
    rewards: { stars: 6, jelly: 170, hearts: 3 }, affection: 5
  },
  cloudy: {
    key: 'cloudy', icon: '☕', title: '따뜻한 차 손님', catId: 'latte',
    greet: '구름이 포근해서 따뜻한 차가 생각나는 날이에요.',
    thanks: '흐린 날엔 가마솥 보글소리와 함께 쉬어 가요 ☁️',
    rewards: { stars: 4, jelly: 120, hearts: 2 }, affection: 4
  },
  night: {
    key: 'night', icon: '🏮', title: '달빛 산책 손님', catId: 'bori',
    greet: '달빛이 밝아서 밤 산책 나왔어요. 같이 걸을래요?',
    thanks: '고요한 밤, 가마솥 ASMR이랑 잘 어울려요 🌙',
    rewards: { stars: 4, jelly: 130, hearts: 2 }, affection: 4
  }
};

export function getWeatherGuest(live = {}) {
  const key = getWeatherBonusKey(live);
  return WEATHER_GUESTS[key === 'none' ? 'clear' : key] || WEATHER_GUESTS.clear;
}

export function createDefaultWeatherGuestState(dateKey = '') {
  return { dateKey, claimed: false, weatherKey: '', claimedAt: 0 };
}

export function sanitizeWeatherGuest(raw) {
  const base = createDefaultWeatherGuestState('');
  if (!raw || typeof raw !== 'object') return base;
  const dateKey = (typeof raw.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dateKey)) ? raw.dateKey : '';
  if (!dateKey) return base;
  return {
    dateKey,
    claimed: !!raw.claimed,
    weatherKey: WEATHER_GUESTS[raw.weatherKey] ? raw.weatherKey : '',
    claimedAt: Math.max(0, Number(raw.claimedAt) || 0)
  };
}

export function ensureWeatherGuestState(state, dateKey = getKstDateKey()) {
  if (!state) return false;
  const prev = sanitizeWeatherGuest(state.weatherGuest);
  if (prev.dateKey !== dateKey) {
    state.weatherGuest = createDefaultWeatherGuestState(dateKey);
    return true;
  }
  state.weatherGuest = prev;
  return false;
}

export function claimWeatherGuest(state, live = {}, dateKey = getKstDateKey(), now = Date.now(), opts = {}) {
  if (!state) return { ok: false, reason: 'no-state' };
  ensureWeatherGuestState(state, dateKey);
  if (state.weatherGuest.claimed) return { ok: false, reason: 'already' };
  const guest = getWeatherGuest(live);
  const starMult = Number(opts.starMult) || 1;
  const jellyMult = Number(opts.jellyMult) || 1;
  const stars = Math.round(guest.rewards.stars * starMult);
  const jelly = Math.round(guest.rewards.jelly * jellyMult);
  state.weatherGuest.claimed = true;
  state.weatherGuest.weatherKey = guest.key;
  state.weatherGuest.claimedAt = now;
  state.stars = (state.stars || 0) + stars;
  state.jelly = (state.jelly || 0) + jelly;
  // v113: 하트 재화를 호감도 XP로 흡수 — 날씨 손님의 하트도 보유 고양이 호감도로 바로 전환
  const heartsAbsorb = absorbHearts(state, guest.rewards.hearts);
  if (state.stats) state.stats.totalJellyEarned = (state.stats.totalJellyEarned || 0) + jelly;
  const owned = Array.isArray(state.ownedCats) ? state.ownedCats : [];
  const affectionRes = owned.includes(guest.catId) ? addAffection(state, guest.catId, guest.affection) : null;
  return { ok: true, guest, stars, jelly, hearts: 0, heartsAbsorbed: heartsAbsorb.affection, affection: affectionRes ? guest.affection : 0, affectionRes };
}

// ============================================================
// 4) 하트 호감도 (고양이별 Lv.1~10) — 레벨업 시 소소한 CPS 보너스
//    Lv.1 = 0% · Lv.2부터 레벨당 +0.15% CPS (보유 고양이 합연산) — v113: 0.5% → 0.15%
// ============================================================
export const AFFECTION_MAX_LV = 10;
export const AFFECTION_THRESHOLDS = [0, 20, 60, 130, 240, 400, 620, 900, 1250, 1700]; // Lv.n 도달 누적 XP
export const AFFECTION_CPS_PCT_PER_LEVEL = 0.15;

// v113: 소비처가 없던 하트 재화를 호감도 XP로 흡수한다 (하트 1개 = 보유 고양이 전체 호감도 +1, 최대치에서 정지)
export function absorbHearts(state, hearts = 0, catId = null) {
  const h = Math.max(0, Math.round(Number(hearts) || 0));
  if (!state || h <= 0) return { hearts: 0, affection: 0, results: [], leveledUp: false };
  const targets = catId ? [catId] : (Array.isArray(state.ownedCats) ? state.ownedCats : []);
  const results = targets.map(id => addAffection(state, id, h));
  return { hearts: h, affection: h, results, leveledUp: results.some(r => r.leveledUp) };
}

export function getAffectionLevel(xp = 0) {
  const v = Math.max(0, Number(xp) || 0);
  let lv = 1;
  for (let i = 1; i < AFFECTION_THRESHOLDS.length; i++) {
    if (v >= AFFECTION_THRESHOLDS[i]) lv = i + 1;
  }
  return lv;
}

export function getAffectionInfo(xp = 0) {
  const v = Math.max(0, Number(xp) || 0);
  const lv = getAffectionLevel(v);
  if (lv >= AFFECTION_MAX_LV) {
    return { lv: AFFECTION_MAX_LV, current: 1, needed: 1, pct: 100, max: true };
  }
  const floor = AFFECTION_THRESHOLDS[lv - 1];
  const next = AFFECTION_THRESHOLDS[lv];
  const current = v - floor;
  const needed = next - floor;
  return { lv, current, needed, pct: Math.max(0, Math.min(100, Math.round((current / needed) * 100))), max: false };
}

export function getAffectionXp(state, catId) {
  return Math.max(0, Number(state?.catAffection?.[catId]) || 0);
}

export function addAffection(state, catId, amount = 0) {
  if (!state || !catId) return { catId, xp: 0, prevLv: 1, lv: 1, leveledUp: false, diff: 0 };
  if (!state.catAffection || typeof state.catAffection !== 'object') state.catAffection = {};
  const inc = Math.max(0, Math.round(Number(amount) || 0));
  const prevXp = getAffectionXp(state, catId);
  const prevLv = getAffectionLevel(prevXp);
  const maxXp = AFFECTION_THRESHOLDS[AFFECTION_MAX_LV - 1];
  const nextXp = Math.min(maxXp, prevXp + inc);
  state.catAffection[catId] = nextXp;
  const lv = getAffectionLevel(nextXp);
  return { catId, xp: nextXp, prevLv, lv, leveledUp: lv > prevLv, diff: lv - prevLv };
}

export function addAffectionToOwned(state, amount = 0) {
  const owned = Array.isArray(state?.ownedCats) ? state.ownedCats : [];
  return owned.map(id => addAffection(state, id, amount));
}

// 보유 고양이 호감도 레벨 합(Lv.1 제외) × 0.15% — Lv.1만 있으면 정확히 1
export function getAffectionCpsMultiplier(state) {
  const owned = Array.isArray(state?.ownedCats) ? state.ownedCats : [];
  let levelUps = 0;
  for (const catId of owned) {
    levelUps += Math.max(0, getAffectionLevel(getAffectionXp(state, catId)) - 1);
  }
  const pct = levelUps * AFFECTION_CPS_PCT_PER_LEVEL;
  return pct > 0 ? Math.round((1 + pct / 100) * 100000) / 100000 : 1;
}

export function sanitizeCatAffection(raw, validCatIds = null) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  const maxXp = AFFECTION_THRESHOLDS[AFFECTION_MAX_LV - 1];
  for (const [catId, val] of Object.entries(raw)) {
    if (validCatIds && !validCatIds.has(catId)) continue;
    const n = Math.max(0, Math.min(maxXp, Math.floor(Number(val) || 0)));
    out[catId] = n;
  }
  return out;
}

// ============================================================
// 5) 취향 간식(favSnack) 보너스
//    좋아하는 간식: EXP ×1.5 · 호감도 ×2 (일반 간식 대비)
// ============================================================
export const FAV_SNACK_EXP_MULT = 1.5;
export const FAV_SNACK_AFFECTION_MULT = 2;

export function isFavSnack(cat, snack) {
  return !!(cat && snack && cat.favSnack && cat.favSnack === snack.name);
}

export function getSnackRewardForCat(cat, snack) {
  const fav = isFavSnack(cat, snack);
  const baseExp = Math.max(0, Math.round(Number(snack?.exp) || 0));
  const baseHearts = Math.max(0, Math.round(Number(snack?.hearts) || 0));
  return {
    fav,
    exp: Math.round(baseExp * (fav ? FAV_SNACK_EXP_MULT : 1)),
    affection: Math.round(baseHearts * (fav ? FAV_SNACK_AFFECTION_MULT : 1))
  };
}

// 보유 고양이 전체에게 간식 지급(기존 '모든 고양이' 방식 유지) + 취향 간식 고양이에게만 추가 보너스
export function applySnackRewards(state, snack, cats = []) {
  if (!state || !snack) return { ok: false, perCat: [], favCats: [], totalExp: 0, totalAffection: 0 };
  if (!state.catExp || typeof state.catExp !== 'object') state.catExp = {};
  if (!state.catAffection || typeof state.catAffection !== 'object') state.catAffection = {};
  const owned = Array.isArray(state.ownedCats) ? state.ownedCats : [];
  const perCat = [];
  for (const catId of owned) {
    const cat = cats.find(c => c.id === catId) || { id: catId, favSnack: '' };
    const r = getSnackRewardForCat(cat, snack);
    state.catExp[catId] = (Number(state.catExp[catId]) || 0) + r.exp;
    const aff = addAffection(state, catId, r.affection);
    perCat.push({
      catId, fav: r.fav, exp: r.exp, affection: r.affection,
      affectionLv: aff.lv, affectionLeveledUp: aff.leveledUp, affectionDiff: aff.diff
    });
  }
  return {
    ok: true,
    perCat,
    favCats: perCat.filter(p => p.fav).map(p => p.catId),
    totalExp: perCat.reduce((n, p) => n + p.exp, 0),
    totalAffection: perCat.reduce((n, p) => n + p.affection, 0)
  };
}

// 성격 반영 — 오늘의 부탁 한마디 & 따뜻한 답례
export const CAT_FAV_LINES = {
  mochi: { ask: "'바삭 멸치 붕어빵'이 먹고 싶어요! 스프 끓이다가 입가심으로 딱이거든요.", thanks: '따끈한 마음이 스프처럼 퍼져요… 정말 고마워요, 주인님! 🍲' },
  oreo: { ask: "'따뜻한 캣밀크' 한 잔이면 완벽한 티타임이에요. 나비넥타이도 매만지고 있을게요!", thanks: '고마워요! 오늘 티타임은 100점 만점이에요 🎀' },
  kong: { ask: "'특제 연어 츄르' 냄새가 벌써 나는 것 같아요! 빨리 주세요옹~", thanks: '히힝 역시 주인님이 최고예요! 꼬리 살랑살랑~ 🐾' },
  cloud: { ask: "'따뜻한 캣밀크'를 마시며 조용히 책을 읽고 싶은 날이에요.", thanks: '마음까지 따뜻해졌어요. 고맙습니다 ☕' },
  latte: { ask: "'특제 연어 츄르'의 섬세한 맛을 오늘따라 음미하고 싶어요.", thanks: '역시 미식의 품격을 아시는군요. 감사합니다 🍤' },
  snow: { ask: "'따뜻한 캣밀크'로 우아한 오후 티타임을 가져볼까요?", thanks: '어머, 이렇게 귀한 대접을… 감사히 즐길게요 🥛' },
  bori: { ask: "나비를 쫓다 보니 '바삭 멸치 붕어빵'이 궁금해졌어요!", thanks: '고마워요! 이제 다시 나비 사냥 나가볼게요 🐟' },
  peach: { ask: "'특제 연어 츄르' 냠냠! 막내한테 제일 맛있는 거 주는 거죠?", thanks: '히히 사랑해요 주인님! 복숭아처럼 달콤한 하루! 🍑' },
  podo: { ask: "'특제 연어 츄르' 성분이 궁금해요! 맛보고 연구해 볼래요.", thanks: '훌륭한 연구 샘플이었어요. 감사합니다 🔬' },
  soli: { ask: "모닥불 옆에서 '바삭 멸치 붕어빵' 구워 먹으면 딱이겠어요.", thanks: '느긋한 오후에 최고의 간식이었어요. 고마워요 🔥' },
  melo: { ask: "무대 위에서 '따뜻한 캣밀크' 한 모금 하고 싶어요!", thanks: '최고의 앵콜 선물이에요! 고마워요 🎤' },
  soda: { ask: "'특제 연어 츄르' 걸고 승부해요! 오늘도 이길 준비 완료!", thanks: '크윽… 맛있어서 완패예요. 고마워요! 🕹️' },
  santany: { ask: "'따뜻한 캣밀크' 한 잔이면 선물 자루도 따뜻해져요.", thanks: '호호, 착한 냥이에게는 복이 와요. 메리 크리스마스! 🎁' }
};

export function getFavLines(cat) {
  if (cat && CAT_FAV_LINES[cat.id]) return CAT_FAV_LINES[cat.id];
  const name = cat?.name || '냥이';
  return {
    ask: `오늘은 ${cat?.favSnack || '맛있는 간식'}이 먹고 싶어요!`,
    thanks: `${name}가 행복하게 갸르릉거려요. 고마워요!`
  };
}

// ============================================================
// 6) 오늘의 부탁 (1일 1회 · KST 자정 갱신 · state.dailyFavRequest)
// ============================================================
export const DAILY_FAV_REWARD = { stars: 8, jelly: 600, affection: 40 };

export function createDefaultDailyFavRequest(dateKey = '') {
  return { dateKey, catId: '', snackId: '', snackName: '', completed: false, completedAt: 0 };
}

export function sanitizeDailyFavRequest(raw) {
  const base = createDefaultDailyFavRequest('');
  if (!raw || typeof raw !== 'object') return base;
  const dateKey = (typeof raw.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dateKey)) ? raw.dateKey : '';
  const catId = typeof raw.catId === 'string' ? raw.catId : '';
  const snackId = typeof raw.snackId === 'string' ? raw.snackId : '';
  const snackName = typeof raw.snackName === 'string' ? raw.snackName : '';
  if (!dateKey || !catId || (!snackId && !snackName)) return base;
  return {
    dateKey, catId, snackId, snackName,
    completed: !!raw.completed,
    completedAt: Math.max(0, Number(raw.completedAt) || 0)
  };
}

function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// 같은 날짜·보유 고양이면 언제나 같은 고양이가 부탁한다 (날짜 해시)
export function pickDailyFavRequest(dateKey, ownedCats = [], cats = [], snacks = []) {
  const ownedSet = new Set(ownedCats);
  const candidates = cats.filter(c => ownedSet.has(c.id) && c.favSnack);
  if (!candidates.length) return null;
  const cat = candidates[hashStr(dateKey) % candidates.length];
  const snack = snacks.find(s => s.name === cat.favSnack) || null;
  return {
    dateKey, catId: cat.id,
    snackId: snack ? snack.id : '',
    snackName: cat.favSnack,
    completed: false, completedAt: 0
  };
}

export function ensureDailyFavRequest(state, dateKey = getKstDateKey(), cats = [], snacks = []) {
  if (!state) return null;
  const prev = sanitizeDailyFavRequest(state.dailyFavRequest);
  const owned = Array.isArray(state.ownedCats) ? state.ownedCats : [];
  if (prev.dateKey === dateKey && prev.catId && owned.includes(prev.catId)) {
    state.dailyFavRequest = prev;
    return prev;
  }
  const next = pickDailyFavRequest(dateKey, owned, cats, snacks);
  state.dailyFavRequest = next || createDefaultDailyFavRequest(dateKey);
  return state.dailyFavRequest;
}

export function completeDailyFavRequest(state, snack, dateKey = getKstDateKey(), opts = {}) {
  if (!state) return { ok: false, reason: 'no-state' };
  const req = state.dailyFavRequest;
  if (!req || req.dateKey !== dateKey || !req.catId) return { ok: false, reason: 'none' };
  if (req.completed) return { ok: false, reason: 'already' };
  if (!snack || snack.name !== req.snackName) return { ok: false, reason: 'mismatch' };
  const starMult = Number(opts.starMult) || 1;
  const jellyMult = Number(opts.jellyMult) || 1;
  const stars = Math.round(DAILY_FAV_REWARD.stars * starMult);
  const jelly = Math.round(DAILY_FAV_REWARD.jelly * jellyMult);
  req.completed = true;
  req.completedAt = Number(opts.now) || Date.now();
  state.stars = (state.stars || 0) + stars;
  state.jelly = (state.jelly || 0) + jelly;
  if (state.stats) state.stats.totalJellyEarned = (state.stats.totalJellyEarned || 0) + jelly;
  const affectionRes = addAffection(state, req.catId, DAILY_FAV_REWARD.affection);
  return {
    ok: true, req, catId: req.catId,
    stars, jelly, affection: DAILY_FAV_REWARD.affection, affectionRes
  };
}
