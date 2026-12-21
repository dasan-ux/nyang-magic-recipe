// 냥이네 마법의 레시피 - v74 「오늘의 한정 상점」 (한국 시간 자정 일일 로테이션 · -15% · 오늘 1회 구매)

import { COSTUMES, FURNITURE } from './catalog.js';

export const LIMITED_SHOP_DISCOUNT_PCT = 15;
export const LIMITED_SHOP_PICK_COUNT = 2; // 방 가구 2종 + 고양이 의상 2종 = 총 4슬롯

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function pad2(n) {
  return String(n).padStart(2, '0');
}

// 한국 시간(Asia/Seoul, UTC+9) 기준 날짜 키 YYYY-MM-DD — 기기 시간대와 무관하게 KST 자정에 바뀐다
export function getKstDateKey(now = Date.now()) {
  const k = new Date(now + KST_OFFSET_MS);
  return `${k.getUTCFullYear()}-${pad2(k.getUTCMonth() + 1)}-${pad2(k.getUTCDate())}`;
}

// 다음 KST 자정(00:00)까지 남은 밀리초
export function getMsUntilKstMidnight(now = Date.now()) {
  const shifted = now + KST_OFFSET_MS;
  const nextMidnight = (Math.floor(shifted / DAY_MS) + 1) * DAY_MS;
  return Math.max(0, nextMidnight - shifted);
}

// 남은 시간 HH:MM:SS
export function formatHms(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

// 문자열 → 32bit 해시(FNV-1a) → mulberry32 시드 PRNG (같은 날짜면 언제나 같은 4종)
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 레어·에픽·전설 중심 — 전설에 조금 더 무게를 둔 가중치
const RARITY_WEIGHT = { rare: 3, epic: 4, legendary: 4 };

function buildPool(list, kind) {
  const pool = [];
  for (const item of list) {
    if (!item || item.isHidden || item.rarity === 'hidden' || item.id === 'none') continue;
    if (!RARITY_WEIGHT[item.rarity]) continue; // 일반 등급은 한정 상점에 나오지 않는다
    pool.push({ kind, item, weight: RARITY_WEIGHT[item.rarity] });
  }
  return pool;
}

const FURNITURE_POOL = buildPool(FURNITURE, 'furniture');
const COSTUME_POOL = buildPool(COSTUMES, 'costume');

function pickWeighted(pool, rand) {
  const total = pool.reduce((sum, e) => sum + e.weight, 0);
  let r = rand() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= pool[i].weight;
    if (r < 0) return pool[i];
  }
  return pool[pool.length - 1];
}

// -15% 할인가 (가독성 단위로 반올림)
export function getLimitedDiscountValue(v) {
  if (!v) return 0;
  if (v >= 100000) return Math.round((v * 0.85) / 1000) * 1000;
  if (v >= 10000) return Math.round((v * 0.85) / 100) * 100;
  if (v >= 1000) return Math.round((v * 0.85) / 10) * 10;
  return Math.max(1, Math.round(v * 0.85));
}

function toOffer(entry) {
  const { kind, item } = entry;
  const originalJelly = item.jellyCost || 0;
  const originalStar = item.starCost || 0;
  return {
    kind,
    item,
    name: item.name,
    rarity: item.rarity,
    originalJelly,
    originalStar,
    jellyCost: getLimitedDiscountValue(originalJelly),
    starCost: getLimitedDiscountValue(originalStar),
    discountPct: LIMITED_SHOP_DISCOUNT_PCT
  };
}

// 오늘의 한정 4슬롯(가구 2 + 의상 2) — 날짜 시드 기반, 중복 없음, 같은 날엔 항상 같은 구성
export function getDailyLimitedOffers(dateKey = getKstDateKey()) {
  const rand = mulberry32(hashSeed(`nyang-limited-shop|${dateKey}`));
  const pickedFurn = [];
  while (pickedFurn.length < LIMITED_SHOP_PICK_COUNT) {
    const remaining = FURNITURE_POOL.filter(e => !pickedFurn.includes(e));
    if (!remaining.length) break;
    pickedFurn.push(pickWeighted(remaining, rand));
  }
  const pickedCos = [];
  while (pickedCos.length < LIMITED_SHOP_PICK_COUNT) {
    const remaining = COSTUME_POOL.filter(e => !pickedCos.includes(e));
    if (!remaining.length) break;
    pickedCos.push(pickWeighted(remaining, rand));
  }
  return [...pickedFurn, ...pickedCos].map(toOffer);
}

// 오늘 이미 구매한 한정 상점 아이템 ID 목록 (날짜가 바뀌면 빈 목록)
export function getLimitedBoughtIds(state, dateKey = getKstDateKey()) {
  if (!state?.limitedShop || state.limitedShop.dateKey !== dateKey) return [];
  return Array.isArray(state.limitedShop.bought) ? state.limitedShop.bought : [];
}

export function isLimitedBoughtToday(state, itemId, dateKey = getKstDateKey()) {
  return getLimitedBoughtIds(state, dateKey).includes(itemId);
}

// 구매 기록을 오늘 날짜로 맞추고 itemId를 기록 (오늘 1회 제한)
export function markLimitedBought(state, itemId, dateKey = getKstDateKey()) {
  if (!state.limitedShop || state.limitedShop.dateKey !== dateKey) {
    state.limitedShop = { dateKey, bought: [] };
  }
  if (!state.limitedShop.bought.includes(itemId)) state.limitedShop.bought.push(itemId);
  return state.limitedShop;
}
