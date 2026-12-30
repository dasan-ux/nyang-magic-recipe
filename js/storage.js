// 냥이네 마법의 레시피 - 영구 저장, 층별 인테리어 분리 저장, 오프라인 보상, 백업 코드 (데이터 무결성 강화)

import { CATS, SNACKS, MERGE_CHAINS, getMergeItemMeta, getIncomePerSec, getMaxEnergy } from './data.js';
// v109: 하트 호감도 · 오늘의 부탁 · 날씨 손님 상태 기본값·정제
import {
  sanitizeCatAffection, createDefaultDailyFavRequest, sanitizeDailyFavRequest,
  ensureDailyFavRequest, createDefaultWeatherGuestState, sanitizeWeatherGuest, ensureWeatherGuestState,
  absorbHearts
} from './cozyLife.js';
import { getKstDateKey } from './limitedShop.js';
// v76: 일일 퀘스트 & 7일 출석 보드 전용 state.dailyBoard 기본값·sanitize (기존 세이브 필드는 그대로 보존)
import { createDailyBoardState, sanitizeDailyBoard, ensureDailyBoardState } from './dailyBoard.js';
// v84: 맵 확장 존 상태 정제 (순수 로직 모듈)
import { sanitizeZoneState, createDefaultZoneState, grantUnlockedZoneCats, ZONE_CAT_IDS } from './zones.js';
import { sanitizeChristmasState, createDefaultChristmasState } from './christmas.js';
// v99: 존 DLC 전용 활동(물약·낚시·공연·뽑기) 상태 기본값·정제 — 기존 세이브에는 빈 기본값으로 안전 병합
import { createDefaultZoneDlcState, sanitizeZoneDlcState } from './zoneActivities.js';
// v101: 돌발 방문·깜짝 이벤트 상태 정제 (잠긴 존·모르는 템플릿 이벤트는 버린다)
import { sanitizeZoneEventsState } from './zoneEvents.js';
// v102: 마스코트 스토리 퀘스트 상태 정제 (화이트리스트)
import { sanitizeZoneQuestsState } from './zoneQuests.js';
// v110: 마법 시설 레벨업 상태 기본값·정제 · 셰어하우스 에너지 회복 주기 단축
import {
  sanitizeFacilityLevels, createDefaultFacilityLevels, getFacilityEnergyRecoveryReduction
} from './facilityUpgrade.js';
// v111: 포토카드 앨범 메타(총 사진 수 · 오늘의 추억 보상 기록)
import { sanitizePhotoAlbumMeta, createDefaultPhotoAlbumMeta } from './photoAlbum.js';
// v112: 시즌 패스「계절 별빛 여정」— 구세이브 안전 병합·오염 정제·시즌 전환
import { sanitizeSeasonPass, createDefaultSeasonPass, ensureSeasonPassState } from './seasonPass.js';
// v131: 하단 원목 요리 선반 · 마을 필드 소품 쿨타임 · 계절 숲 테마
import { sanitizeDishShelf, createDefaultDishShelf } from './dishShelf.js';
import { sanitizeVillagePropCooldowns } from './villageProps.js';
import { normalizeVillageTheme } from './villageTheme.js';

const SAVE_KEY = 'nyang_attic_save_v1';
export const MAX_OFFLINE_SEC = 2 * 3600; // v113: 오프라인 보상 최대 누적 2시간(7,200초) · CPS의 25%
export const OFFLINE_REWARD_RATIO = 0.25;
export const GUESTBOOK_NICK_STORAGE_KEY = 'nyang_guestbook_nick_v1';
export const BOARD_SIZE = 25;

const VALID_CAT_IDS = new Set(CATS.map(c => c.id));
const VALID_FLOOR_IDS = new Set(['kitchen', 'study', 'terrace', 'lounge']);

// 닉네임/고양이 이름은 innerHTML 템플릿에 그대로 들어가므로 HTML 특수문자를 제거한다
// (백업 코드 가져오기로 타인의 세이브를 넣을 때의 XSS 방지)
export function sanitizeDisplayName(val, maxLen = 12) {
  return String(val ?? '').replace(/[<>&"'`]/g, '').trim().slice(0, maxLen);
}

function safeNum(val, fallback = 0, min = 0) {
  return typeof val === 'number' && Number.isFinite(val) ? Math.max(min, val) : fallback;
}

export function createDefaultFloorEquipped(floorId = 'kitchen') {
  if (floorId === 'study') {
    return {
      wallpaper: 'wall_vanilla',
      window: 'win_basic',
      cattower: 'tower_box',
      rug: 'rug_none',
      plant: 'plant_none',
      prop: 'prop_yarn'
    };
  }
  if (floorId === 'lounge') {
    return { wallpaper: 'wall_mint', window: 'win_basic', cattower: 'tower_box', rug: 'rug_none', plant: 'plant_none', prop: 'prop_yarn' };
  }
  if (floorId === 'terrace') {
    return {
      wallpaper: 'wall_mint',
      window: 'win_basic',
      cattower: 'tower_box',
      rug: 'rug_none',
      plant: 'plant_none',
      prop: 'prop_yarn'
    };
  }
  return {
    wallpaper: 'wall_cream',
    window: 'win_basic',
    cattower: 'tower_box',
    rug: 'rug_none',
    plant: 'plant_none',
    prop: 'prop_yarn'
  };
}

export function createDailyState(dateKey = getKstDateKey()) {
  return {
    dateKey,
    merges: 0,
    orders: 0,
    pets: 0,
    snacks: 0,
    arcadePlays: 0,
    arcadeUnique: [],
    claimedQuests: [],
    claimedMilestones: [],
    hiddenClaimed: false,
    guestClaimed: false
  };
}

// v113: 일일 퀘스트/미션 이원화 해소 — state.daily 도 KST 자정(getKstDateKey) 기준으로 리셋한다.
export function ensureDailyState(state, dateKey = getKstDateKey()) {
  const today = dateKey;
  if (!state.daily || state.daily.dateKey !== today) {
    state.daily = createDailyState(today);
    return true;
  }
  const baseDaily = createDailyState(today);
  state.daily = {
    ...baseDaily,
    ...state.daily,
    merges: safeNum(state.daily.merges, 0),
    orders: safeNum(state.daily.orders, 0),
    pets: safeNum(state.daily.pets, 0),
    snacks: safeNum(state.daily.snacks, 0),
    arcadePlays: safeNum(state.daily.arcadePlays, 0),
    arcadeUnique: Array.isArray(state.daily.arcadeUnique) ? state.daily.arcadeUnique : [],
    claimedQuests: Array.isArray(state.daily.claimedQuests) ? state.daily.claimedQuests : [],
    claimedMilestones: Array.isArray(state.daily.claimedMilestones) ? state.daily.claimedMilestones : [],
    hiddenClaimed: !!state.daily.hiddenClaimed,
    guestClaimed: !!state.daily.guestClaimed
  };
  return false;
}

export function generateOrder(state, idxSeed = 0) {
  const catPool = CATS;
  const cat = catPool[(Math.floor(Math.random() * catPool.length) + idxSeed) % catPool.length];
  const completedCount = state?.stats?.ordersCompleted || 0;

  const chains = ['soup', 'bakery', 'tea'];
  const pickChain = () => chains[Math.floor(Math.random() * chains.length)];

  const reqs = [];
  const c1 = pickChain();
  const chainMax = MERGE_CHAINS[c1].items.length;
  const maxLv1 = Math.min(chainMax, completedCount < 2 ? 3 : (completedCount < 5 ? 4 : (completedCount < 10 ? 5 : chainMax)));
  const minLv1 = completedCount < 3 ? 2 : (completedCount < 8 ? 3 : 4);
  const lv1 = minLv1 + Math.floor(Math.random() * (Math.max(minLv1, maxLv1) - minLv1 + 1));
  reqs.push(`${c1}_${lv1}`);

  if (completedCount >= 2 && Math.random() < 0.72) {
    let c2 = pickChain();
    if (c2 === c1) c2 = chains[(chains.indexOf(c1) + 1) % chains.length];
    const maxLv2 = Math.min(MERGE_CHAINS[c2].items.length, completedCount < 8 ? 3 : 4);
    const lv2 = 2 + Math.floor(Math.random() * (maxLv2 - 2 + 1));
    reqs.push(`${c2}_${lv2}`);
  }

  let starSum = 0;
  let jellySum = 0;
  for (const id of reqs) {
    const lv = Number(id.split('_')[1]) || 2;
    starSum += Math.round(3.0 * Math.pow(1.75, lv - 1));
    jellySum += Math.round(18 * Math.pow(1.95, lv - 1));
  }
  if (reqs.length >= 2) {
    starSum = Math.round(starSum * 1.18);
    jellySum = Math.round(jellySum * 1.2);
  }

  return {
    id: 'ord_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
    catId: cat.id,
    reqs,
    rewardStars: Math.max(4, starSum),
    rewardJelly: Math.max(25, jellySum)
  };
}

export function createInitialBoard() {
  const board = Array(BOARD_SIZE).fill(null);
  board[6] = 'soup_1';
  board[7] = 'soup_1';
  board[11] = 'bakery_1';
  board[12] = 'bakery_1';
  board[16] = 'tea_1';
  board[17] = 'tea_1';
  return board;
}

export function normalizeCostumeInventory(state) {
  if (!state.costumeCounts || typeof state.costumeCounts !== 'object') {
    state.costumeCounts = {};
  }
  const owned = Array.isArray(state.ownedCostumes) ? state.ownedCostumes : ['none', 'chef'];
  for (const coId of owned) {
    if (coId && coId !== 'none' && (!state.costumeCounts[coId] || state.costumeCounts[coId] < 1)) {
      state.costumeCounts[coId] = 1;
    }
  }
  const usedCounts = {};
  for (const catId of (state.ownedCats || [])) {
    const coId = state.catCostumes?.[catId];
    if (!coId || coId === 'none') continue;
    const cap = state.costumeCounts[coId] || 0;
    const cur = usedCounts[coId] || 0;
    if (cur < cap) {
      usedCounts[coId] = cur + 1;
    } else {
      state.catCostumes[catId] = 'none';
    }
  }
  const nextOwned = new Set(['none']);
  Object.entries(state.costumeCounts).forEach(([id, cnt]) => {
    if (typeof cnt === 'number' && cnt > 0) nextOwned.add(id);
  });
  state.ownedCostumes = [...nextOwned];
}

function normalizeFloorEquipped(parsed) {
  const legacy = (parsed.equipped && typeof parsed.equipped === 'object')
    ? parsed.equipped
    : createDefaultFloorEquipped('kitchen');
  const rawByFloor = (parsed.equippedByFloor && typeof parsed.equippedByFloor === 'object')
    ? parsed.equippedByFloor
    : {};
  return {
    kitchen: { ...createDefaultFloorEquipped('kitchen'), ...legacy, ...(rawByFloor.kitchen || {}) },
    study: { ...createDefaultFloorEquipped('study'), ...(rawByFloor.study || {}) },
    terrace: { ...createDefaultFloorEquipped('terrace'), ...(rawByFloor.terrace || {}) },
    lounge: { ...createDefaultFloorEquipped('lounge'), ...(rawByFloor.lounge || {}) }
  };
}

// v70: 꾸미기 모드에서 드래그로 옮긴 방 가구 좌표(층별 · 카테고리별 left/top %)
// v71: 아이템 크기 조절(scale 0.65~1.45)도 함께 저장·복원
// v72: 회전(rotate -180°~180°)도 함께 저장·복원
const FURN_POS_CATEGORIES = ['window', 'cattower', 'rug', 'plant', 'prop'];
const FURN_SCALE_MIN = 0.65;
const FURN_SCALE_MAX = 1.45;
function sanitizeFurnitureRotate(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  let a = ((n + 180) % 360 + 360) % 360 - 180;
  if (a <= -180) a = 180;
  if (Math.abs(a) < 4) a = 0;
  return Math.round(a * 10) / 10;
}
function sanitizeFurniturePlacements(raw) {
  const out = { kitchen: {}, study: {}, terrace: {}, lounge: {} };
  if (!raw || typeof raw !== 'object') return out;
  for (const floorId of VALID_FLOOR_IDS) {
    const src = raw[floorId];
    if (!src || typeof src !== 'object') continue;
    for (const cat of FURN_POS_CATEGORIES) {
      const p = src[cat];
      if (!p || typeof p !== 'object') continue;
      const left = Number(p.left);
      const top = Number(p.top);
      if (!Number.isFinite(left) || !Number.isFinite(top)) continue;
      const rawScale = Number(p.scale);
      const scale = Number.isFinite(rawScale)
        ? Math.round(Math.max(FURN_SCALE_MIN, Math.min(FURN_SCALE_MAX, rawScale)) * 100) / 100
        : 1;
      out[floorId][cat] = {
        left: Math.max(0, Math.min(100, Math.round(left * 10) / 10)),
        top: Math.max(0, Math.min(100, Math.round(top * 10) / 10)),
        scale,
        // v131: 창문·커튼은 벽에 수평 고정 — 두 손가락 비틀기로 사선이 된 저장값을 바로잡는다
        rotate: cat === 'window' ? 0 : sanitizeFurnitureRotate(p.rotate)
      };
    }
  }
  return out;
}

// ===== v113 재화 밸런스 1회성 마이그레이션 =====
// 기존 세이브의 과잉 보유분만 부드럽게 리스케일한다. 이미 구매한 고양이·가구·의상·존·시설 레벨은 절대 건드리지 않는다.
export const ECONOMY_VERSION = 'v113';
export const ECONOMY_V113 = Object.freeze({
  jellySoftCap: 50000,   // 보유 젤리 50,000까지는 그대로 유지
  jellyExcessRate: 0.10, // 초과분은 10%만 남김
  jellyFloor: 2000,      // 조정 후 최소 보유 보장
  starSoftCap: 100,      // 소망 별 100까지는 그대로 유지
  starExcessRate: 0.20,  // 초과분은 20%만 남김
  starFloor: 100
});
export const ECONOMY_V113_FORMULA = '젤리 50,000까지 유지 · 초과분 ×10%(최소 2,000 보장) / 소망 별 100까지 유지 · 초과분 ×20%(최소 100 보장) · 남은 하트는 호감도로 전환 · 고양이·가구·의상·존·시설 레벨은 그대로';

export function computeEconomyV113(jelly, stars) {
  const j = Math.max(0, Math.floor(Number(jelly) || 0));
  const st = Math.max(0, Math.floor(Number(stars) || 0));
  const jellyRaw = Math.min(j, ECONOMY_V113.jellySoftCap) + Math.floor(Math.max(0, j - ECONOMY_V113.jellySoftCap) * ECONOMY_V113.jellyExcessRate);
  const starRaw = Math.min(st, ECONOMY_V113.starSoftCap) + Math.floor(Math.max(0, st - ECONOMY_V113.starSoftCap) * ECONOMY_V113.starExcessRate);
  const jellyAfter = Math.min(j, Math.max(Math.min(j, ECONOMY_V113.jellyFloor), jellyRaw));
  const starAfter = Math.min(st, Math.max(Math.min(st, ECONOMY_V113.starFloor), starRaw));
  return { jellyAfter, starAfter };
}

// economyVersion 이 'v113' 이 아니면 딱 1회만 실행. 재호출(재실행)해도 중복 차감하지 않는다.
export function applyEconomyV113Migration(state, parsed) {
  if (!state || typeof state !== 'object') return state;
  if (parsed && parsed.economyVersion === ECONOMY_VERSION) {
    state.economyVersion = ECONOMY_VERSION;
    state.economyRebalanced = (parsed.economyRebalanced && typeof parsed.economyRebalanced === 'object') ? parsed.economyRebalanced : null;
    return state;
  }
  const beforeJelly = Math.max(0, Math.floor(Number(state.jelly) || 0));
  const beforeStars = Math.max(0, Math.floor(Number(state.stars) || 0));
  const { jellyAfter, starAfter } = computeEconomyV113(beforeJelly, beforeStars);
  state.jelly = jellyAfter;
  state.stars = starAfter;
  // 기존 하트 잔액은 호감도 XP로 흡수 (보유 고양이 전체, 최대치에서 정지)
  const beforeHearts = Math.max(0, Math.floor(Number(parsed?.hearts) || 0));
  let heartsAbsorbed = 0;
  if (beforeHearts > 0) {
    const abs = absorbHearts(state, beforeHearts);
    heartsAbsorbed = abs.affection;
    state.hearts = 0;
  }
  state.economyVersion = ECONOMY_VERSION;
  state.economyRebalanced = {
    version: ECONOMY_VERSION,
    at: Date.now(),
    jellyBefore: beforeJelly, jellyAfter,
    starsBefore: beforeStars, starsAfter: starAfter,
    heartsBefore: beforeHearts, heartsAbsorbed,
    formula: ECONOMY_V113_FORMULA,
    changed: jellyAfter !== beforeJelly || starAfter !== beforeStars || beforeHearts > 0
  };
  return state;
}

// v114 대비 닉네임 통일 기반: state.settings.nickname ↔ 방명록 닉네임(nyang_guestbook_nick_v1) 동기화 helper
export function getDisplayNickname(state) {
  const n = sanitizeDisplayName(state?.settings?.nickname, 12);
  return (!n || n === '엄마') ? '주인님' : n;
}

export function syncGuestbookNickname(state, storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  const nick = getDisplayNickname(state);
  if (!nick || nick === '주인님' || !storage) return '';
  try { storage.setItem(GUESTBOOK_NICK_STORAGE_KEY, nick); } catch { /* ignore */ }
  return nick;
}

export function readGuestbookNickname(state, storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  try {
    const saved = storage ? storage.getItem(GUESTBOOK_NICK_STORAGE_KEY) : null;
    if (saved && sanitizeDisplayName(saved, 12)) return sanitizeDisplayName(saved, 12);
  } catch { /* ignore */ }
  return getDisplayNickname(state);
}

export function sanitizeLoadedState(parsed) {
  const base = createInitialState();
  const byFloor = normalizeFloorEquipped(parsed);
  const mergedOwnedFurn = Array.from(new Set([
    ...base.ownedFurniture,
    ...(Array.isArray(parsed.ownedFurniture) ? parsed.ownedFurniture.filter(x => typeof x === 'string') : [])
  ]));

  const rawOwnedCats = Array.isArray(parsed.ownedCats)
    ? parsed.ownedCats.filter(id => VALID_CAT_IDS.has(id))
    : [];
  const ownedCats = Array.from(new Set(['mochi', ...rawOwnedCats]));

  const rawUnlockedFloors = Array.isArray(parsed.unlockedFloors)
    ? parsed.unlockedFloors.filter(f => VALID_FLOOR_IDS.has(f))
    : [];
  const unlockedFloors = Array.from(new Set(['kitchen', ...rawUnlockedFloors]));

  const rawBoard = Array.isArray(parsed.mergeBoard) && parsed.mergeBoard.length === BOARD_SIZE
    ? parsed.mergeBoard.map(cell => (cell && getMergeItemMeta(cell) ? cell : null))
    : base.mergeBoard;

  let orders = base.orders;
  if (Array.isArray(parsed.orders) && parsed.orders.length === 3) {
    orders = parsed.orders.map((ord, idx) => {
      if (
        ord &&
        typeof ord === 'object' &&
        Array.isArray(ord.reqs) &&
        ord.reqs.length > 0 &&
        ord.reqs.every(r => !!getMergeItemMeta(r))
      ) {
        return {
          id: typeof ord.id === 'string' ? ord.id : `ord_fix_${Date.now()}_${idx}`,
          catId: VALID_CAT_IDS.has(ord.catId) ? ord.catId : 'mochi',
          reqs: ord.reqs,
          rewardStars: Math.max(1, Math.round(safeNum(ord.rewardStars, 5, 1))),
          rewardJelly: Math.max(10, Math.round(safeNum(ord.rewardJelly, 28, 10)))
        };
      }
      return generateOrder({ stats: parsed.stats }, idx);
    });
  }

  const catChats = {};
  if (parsed.catChats && typeof parsed.catChats === 'object') {
    for (const [cid, list] of Object.entries(parsed.catChats)) {
      if (!VALID_CAT_IDS.has(cid) || !Array.isArray(list)) continue;
      catChats[cid] = list
        .filter(m => m && typeof m.text === 'string' && (m.role === 'user' || m.role === 'cat'))
        .slice(-24);
    }
  }

  const catDiaries = {};
  if (parsed.catDiaries && typeof parsed.catDiaries === 'object') {
    for (const [cid, list] of Object.entries(parsed.catDiaries)) {
      if (!VALID_CAT_IDS.has(cid) || !Array.isArray(list)) continue;
      catDiaries[cid] = list
        .filter(d => d && typeof d.text === 'string' && typeof d.title === 'string')
        .slice(0, 20);
    }
  }

  const recentActivities = Array.isArray(parsed.recentActivities)
    ? parsed.recentActivities
        .filter(a => a && typeof a.text === 'string')
        .slice(0, 28)
    : [];

  const zoneState = sanitizeZoneState(parsed, VALID_CAT_IDS);
  // v93: 존 고양이는 해당 존이 열렸을 때만 보유 가능 — 잠긴 존 고양이는 제거하고,
  // 이미 열린 존의 고양이는 기존 세이브에도 자동 지급한다 (백업 코드 복원 포함)
  const zoneCatZoneById = Object.fromEntries(Object.entries(ZONE_CAT_IDS).map(([z, c]) => [c, z]));
  const ownedCatsFinal = ownedCats.filter(id => !zoneCatZoneById[id] || zoneState.unlockedZones.includes(zoneCatZoneById[id]));

  const state = {
    ...base,
    ...parsed,
    // v84: 맵 확장 존 — 오염/구세이브 모두 화이트리스트 정제 결과로 덮어쓴다
    ...zoneState,
    ...sanitizeChristmasState(parsed),
    version: 6,
    jelly: safeNum(parsed.jelly, base.jelly),
    hearts: safeNum(parsed.hearts, base.hearts),
    stars: safeNum(parsed.stars, base.stars),
    energy: safeNum(parsed.energy, base.energy),
    ownedCats: ownedCatsFinal,
    catCostumes: { ...base.catCostumes, ...(parsed.catCostumes || {}) },
    ownedCostumes: Array.isArray(parsed.ownedCostumes) ? parsed.ownedCostumes : base.ownedCostumes,
    costumeCounts: { ...(parsed.costumeCounts || {}) },
    catNames: (parsed.catNames && typeof parsed.catNames === 'object')
      ? Object.fromEntries(Object.entries(parsed.catNames)
          .filter(([id, v]) => VALID_CAT_IDS.has(id) && typeof v === 'string' && sanitizeDisplayName(v, 8))
          .map(([id, v]) => [id, sanitizeDisplayName(v, 8)]))
      : {},
    catCare: { ...base.catCare, ...(parsed.catCare || {}) },
    catChats,
    catDiaries,
    recentActivities,
    orderCombo: safeNum(parsed.orderCombo, 0),
    unlockedFloors,
    ownedFurniture: mergedOwnedFurn,
    mergeBoard: rawBoard,
    discoveredRecipes: Array.isArray(parsed.discoveredRecipes)
      ? Array.from(new Set([...base.discoveredRecipes, ...parsed.discoveredRecipes.filter(r => !!getMergeItemMeta(r))]))
      : base.discoveredRecipes,
    orders,
    equipped: byFloor.kitchen,
    equippedByFloor: byFloor,
    furniturePlacements: sanitizeFurniturePlacements(parsed.furniturePlacements),
    // v74 오늘의 한정 상점 구매 기록 (날짜별 1회)
    limitedShop: {
      dateKey: (parsed.limitedShop && typeof parsed.limitedShop.dateKey === 'string') ? parsed.limitedShop.dateKey : '',
      bought: (parsed.limitedShop && Array.isArray(parsed.limitedShop.bought))
        ? parsed.limitedShop.bought.filter(x => typeof x === 'string')
        : []
    },
    settings: {
      ...base.settings,
      ...(parsed.settings || {}),
      sound: parsed.settings?.sound !== undefined ? !!parsed.settings.sound : true,
      soundTheme: ['cozy', 'dynamic', 'lively'].includes(parsed.settings?.soundTheme) ? parsed.settings.soundTheme : 'cozy',
      nickname: sanitizeDisplayName(parsed.settings?.nickname, 12) || '주인님',
      villageTheme: normalizeVillageTheme(parsed.settings?.villageTheme)
    },
    // v131: 마을 하단 원목 요리 선반 · 필드 소품 쿨타임
    dishShelf: sanitizeDishShelf(parsed.dishShelf, base.lastSavedAt),
    villagePropCooldowns: sanitizeVillagePropCooldowns(parsed.villagePropCooldowns),
    stats: { ...base.stats, ...(parsed.stats || {}) },
    catExp: { ...base.catExp, ...(parsed.catExp || {}) },
    // v110: 마법 시설 레벨업 (구세이브는 모든 시설 Lv.1 기본값으로 안전 병합)
    facilityLevels: sanitizeFacilityLevels(parsed.facilityLevels),
    // v111: 포토카드 앨범 메타 (구세이브는 빈 앨범 기본값으로 안전 병합)
    photoAlbumMeta: sanitizePhotoAlbumMeta(parsed.photoAlbumMeta),
    // v112: 시즌 패스 (구세이브는 현재 시즌 기본값으로 안전 병합 · 시즌 전환은 아래 ensure에서 처리)
    seasonPass: sanitizeSeasonPass(parsed.seasonPass),
    // v109: 고양이별 하트 호감도 XP · 오늘의 부탁 · 날씨 손님 (구세이브는 안전한 기본값으로 병합)
    catAffection: { ...base.catAffection, ...sanitizeCatAffection(parsed.catAffection, VALID_CAT_IDS) },
    dailyFavRequest: sanitizeDailyFavRequest(parsed.dailyFavRequest),
    weatherGuest: sanitizeWeatherGuest(parsed.weatherGuest),
    arcadeHighScores: (parsed.arcadeHighScores && typeof parsed.arcadeHighScores === 'object')
      ? { ...parsed.arcadeHighScores }
      : {},
    arcadeSelectedCat: ownedCatsFinal.includes(parsed.arcadeSelectedCat) ? parsed.arcadeSelectedCat : ownedCatsFinal[0],
    unlockedHiddenItems: Array.isArray(parsed.unlockedHiddenItems) ? parsed.unlockedHiddenItems : [],
    unlockedCoupons: Array.isArray(parsed.unlockedCoupons) ? parsed.unlockedCoupons : [],
    claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
    daily: parsed.daily || createDailyState(),
    // v76: 일일 퀘스트 & 7일 출석 보드 — 새 필드만 추가하고 기존 필드는 건드리지 않는다
    dailyBoard: sanitizeDailyBoard(parsed.dailyBoard),
    // v99: 존 DLC 1단계 전용 활동 상태 — 구세이브(필드 없음)는 기본값으로 병합, 만료 버프는 정리
    zoneDlc: sanitizeZoneDlcState(parsed.zoneDlc),
    lastSavedAt: safeNum(parsed.lastSavedAt, Date.now())
  };

  grantUnlockedZoneCats(state);
  normalizeCostumeInventory(state);
  ensureDailyState(state);
  ensureDailyBoardState(state);
  // v101: 해금 존 목록을 기준으로 활성 돌발 이벤트를 한 번 더 깊게 검증한다
  state.zoneDlc.events = sanitizeZoneEventsState(state.zoneDlc.events, Date.now(), { unlockedZones: state.unlockedZones });
  // v102: 마스코트 스토리 퀘스트 상태 — 구세이브(v1~v3)에는 기본값으로 안전 병합
  state.zoneDlc.quests = sanitizeZoneQuestsState(state.zoneDlc.quests, Date.now());
  // v109: 오늘의 부탁·날씨 손님은 KST 날짜 기준으로 하루 1회 (날짜가 바뀌면 새로 생성)
  const v109DateKey = getKstDateKey();
  ensureDailyFavRequest(state, v109DateKey, CATS, SNACKS);
  ensureWeatherGuestState(state, v109DateKey);
  // v112: 시즌 패스 — KST 날짜 기준 시즌이 바뀌었으면 진행도만 새로 시작(칭호·프레임은 보존)
  ensureSeasonPassState(state, Date.now());
  // v113: 기존 세이브 재화 1회성 밸런스 조정(economyVersion) · 출석 연속 표기 동기화
  applyEconomyV113Migration(state, parsed);
  if (state.stats) state.stats.dailyStreak = state.dailyBoard?.stampCount || 0;
  return state;
}

export function createInitialState() {
  const now = Date.now();
  const base = {
    version: 6,
    economyVersion: ECONOMY_VERSION,
    economyRebalanced: null,
    jelly: 40,
    hearts: 0,
    stars: 8,
    energy: 50,
    ownedCats: ['mochi'],
    catExp: { mochi: 0 },
    facilityLevels: createDefaultFacilityLevels(),
    photoAlbumMeta: createDefaultPhotoAlbumMeta(),
    seasonPass: createDefaultSeasonPass(),
    catAffection: { mochi: 0 },
    dailyFavRequest: createDefaultDailyFavRequest(''),
    weatherGuest: createDefaultWeatherGuestState(''),
    catNames: {},
    catCare: { mochi: { lastFedAt: now, lastPetAt: now } },
    catChats: {},
    catDiaries: {},
    recentActivities: [],
    catCostumes: { mochi: 'chef' },
    ownedCostumes: ['none', 'chef'],
    costumeCounts: { chef: 1 },
    orderCombo: 0,
    unlockedFloors: ['kitchen'],
    ...createDefaultZoneState(),
    ...createDefaultChristmasState(),
    ownedFurniture: [
      'wall_cream',
      'wall_vanilla',
      'wall_mint',
      'win_basic',
      'tower_box',
      'rug_none',
      'plant_none',
      'prop_yarn'
    ],
    equipped: createDefaultFloorEquipped('kitchen'),
    equippedByFloor: {
      kitchen: createDefaultFloorEquipped('kitchen'),
      study: createDefaultFloorEquipped('study'),
      terrace: createDefaultFloorEquipped('terrace'),
      lounge: createDefaultFloorEquipped('lounge')
    },
    furniturePlacements: { kitchen: {}, study: {}, terrace: {}, lounge: {} },
    limitedShop: { dateKey: '', bought: [] },
    zoneDlc: createDefaultZoneDlcState(),
    mergeBoard: createInitialBoard(),
    discoveredRecipes: ['soup_1', 'bakery_1', 'tea_1'],
    orders: [],
    arcadeHighScores: {},
    arcadeSelectedCat: 'mochi',
    daily: createDailyState(),
    dailyBoard: createDailyBoardState(),
    unlockedHiddenItems: [],
    unlockedCoupons: [],
    claimedAchievements: [],
    settings: {
      sound: true,
      soundTheme: 'cozy',
      timeOverride: 'auto',
      nickname: '주인님',
      villageTheme: 'forest'
    },
    // v131: 하단 원목 요리 선반(기본 완성 요리 4접시) · 필드 소품 쿨타임
    dishShelf: createDefaultDishShelf(now),
    villagePropCooldowns: {},
    stats: {
      totalPets: 0,
      snacksGiven: 0,
      totalJellyEarned: 40,
      arcadePlays: 0,
      arcadeSGrades: 0,
      hiddenClearedCount: 0,
      diffClearedCount: 0,
      perfectPuzzleCount: 0,
      dailyAllClearCount: 0,
      dailyStreak: 0,
      totalMerges: 0,
      ordersCompleted: 0,
      firstPlayedAt: now
    },
    lastSavedAt: now
  };

  base.orders = [
    { id: 'ord_init_1', catId: 'mochi', reqs: ['soup_2'], rewardStars: 5, rewardJelly: 28 },
    { id: 'ord_init_2', catId: 'oreo', reqs: ['bakery_2'], rewardStars: 5, rewardJelly: 28 },
    { id: 'ord_init_3', catId: 'kong', reqs: ['tea_2'], rewardStars: 6, rewardJelly: 32 }
  ];
  return base;
}

export function getEnergyRecoverIntervalSec(state) {
  // v110: 셰어하우스 강화(Lv.3·6·9마다 -1초)로 회복 주기를 소폭 단축 (안전 하한선 3초)
  const base = state.ownedCats.includes('peach') ? 6 : 8;
  const reduction = getFacilityEnergyRecoveryReduction(state);
  return Math.max(3, base - reduction);
}

// 초기 로딩과 백그라운드 복귀(visibilitychange)에서 동일한 기준으로 오프라인 보상을 계산
export function computeOfflineProgress(state, now = Date.now()) {
  const elapsedSec = Math.max(0, Math.floor((now - (state.lastSavedAt || now)) / 1000));
  const maxE = getMaxEnergy(state);
  const recInterval = getEnergyRecoverIntervalSec(state);
  const rawRecovered = Math.floor(elapsedSec / recInterval);
  const prevE = state.energy || 0;
  const nextE = Math.min(maxE, prevE + rawRecovered);
  const actualRecoveredE = Math.max(0, nextE - prevE);
  state.energy = nextE;

  let offlineReward = null;
  if (elapsedSec >= 90) {
    const cappedSec = Math.min(elapsedSec, MAX_OFFLINE_SEC);
    const rate = getIncomePerSec(state);
    // v113: CPS × 25% × 최대 2시간 · 하트 재화 대신 보유 고양이 호감도로 흡수
    const earnedJelly = Math.max(10, Math.floor(rate * cappedSec * OFFLINE_REWARD_RATIO));
    const earnedAffection = Math.max(1, Math.floor(cappedSec / 1200));
    offlineReward = {
      elapsedSec: cappedSec,
      jelly: earnedJelly,
      hearts: 0,
      affection: earnedAffection,
      recoveredEnergy: actualRecoveredE
    };
  }
  state.lastSavedAt = now;
  return offlineReward;
}

// 오프라인 보상을 실제로 반영한다 (v113: 모달 대신 자동 지급 + 토스트)
export function applyOfflineReward(state, offlineReward) {
  if (!state || !offlineReward) return { jelly: 0, affection: 0 };
  const jelly = Math.max(0, Math.floor(Number(offlineReward.jelly) || 0));
  if (jelly > 0) {
    state.jelly = (Number(state.jelly) || 0) + jelly;
    if (!state.stats) state.stats = {};
    state.stats.totalJellyEarned = (Number(state.stats.totalJellyEarned) || 0) + jelly;
  }
  const affection = Math.max(0, Math.floor(Number(offlineReward.affection ?? offlineReward.hearts) || 0));
  const abs = affection > 0 ? absorbHearts(state, affection) : null;
  return { jelly, affection: abs ? abs.affection : 0 };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return { state: createInitialState(), offlineReward: null };
    }
    const parsed = JSON.parse(raw);
    const state = sanitizeLoadedState(parsed);
    const offlineReward = computeOfflineProgress(state, Date.now());
    return { state, offlineReward };
  } catch (e) {
    console.warn('세이브 불러오기 실패, 새 게임 시작:', e);
    return { state: createInitialState(), offlineReward: null };
  }
}

export function saveState(state) {
  try {
    state.lastSavedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('저장 실패:', e);
  }
}

export function exportSaveCode(state) {
  try {
    const json = JSON.stringify(state);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return 'NYANG1:' + btoa(bin);
  } catch (e) {
    return '';
  }
}

export function importSaveCode(code) {
  try {
    const trimmed = String(code || '').trim();
    if (!trimmed.startsWith('NYANG1:')) return null;
    const bin = atob(trimmed.slice(7));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!parsed || !Array.isArray(parsed.ownedCats)) return null;
    const merged = sanitizeLoadedState(parsed);
    merged.lastSavedAt = Date.now();
    saveState(merged);
    return merged;
  } catch (e) {
    return null;
  }
}

export function formatDuration(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0 && m > 0) return `${h}시간 ${m}분`;
  if (h > 0) return `${h}시간`;
  return `${Math.max(1, m)}분`;
}
