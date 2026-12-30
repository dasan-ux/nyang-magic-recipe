// 냥이네 마법의 레시피 v131 — 마을 하단 원목 요리 선반(Dish Shelf)
//  · 완성된 요리/음료(수프·밀크티·크루아상·머핀·레몬에이드 등)가 마을 하단 원목 선반에 접시·병으로 나란히 쌓이고
//    각 요리에 가격표(🐾 젤리)가 붙는다.
//  · 자동 생산(45초마다 한 접시) + 가마솥 머지로 완성 요리가 나올 때 선반에 올라간다.
//  · 접시를 탭하면 그 요리 하나를, 황금 표지판 「모두 판매」를 누르면 선반의 모든 요리를 젤리로 판다.
import { getMergeItemMeta, formatNum } from './data.js';
import { nicon } from './icons.js';

export const DISH_SHELF_MAX = 8;
export const DISH_AUTO_INTERVAL_MS = 45 * 1000;

// 선반에 오르는 완성 요리(머지 레벨 2 이상의 요리·음료)와 가격표
export const DISH_PRICES = Object.freeze({
  soup_5: 108, soup_6: 190,
  bakery_2: 34, bakery_3: 58, bakery_4: 96, bakery_5: 170,
  tea_2: 30, tea_3: 52, tea_4: 88, tea_5: 160
});
export const DISH_IDS = Object.freeze(Object.keys(DISH_PRICES));
export const DISH_DEFAULT_ITEMS = Object.freeze(['soup_5', 'bakery_2', 'tea_3', 'bakery_3']);

const DISH_SET = new Set(DISH_IDS);

export function isDish(itemId) {
  return DISH_SET.has(itemId);
}

export function getDishPrice(itemId) {
  return DISH_PRICES[itemId] || 0;
}

export function getDishName(itemId) {
  const meta = getMergeItemMeta(itemId);
  return meta ? meta.name : '요리';
}

export function createDefaultDishShelf(now = 0) {
  const items = DISH_DEFAULT_ITEMS.map((id, i) => ({ id, at: now }));
  return { items, lastAutoAt: now, totalSold: 0, totalEarned: 0 };
}

export function sanitizeDishShelf(raw, now = 0) {
  const out = { items: [], lastAutoAt: now, totalSold: 0, totalEarned: 0 };
  if (!raw || typeof raw !== 'object') return createDefaultDishShelf(now);
  const src = Array.isArray(raw.items) ? raw.items : [];
  for (const it of src) {
    const id = it && typeof it === 'object' ? it.id : it;
    if (!isDish(id)) continue;
    out.items.push({ id, at: Number(it && it.at) || now });
    if (out.items.length >= DISH_SHELF_MAX) break;
  }
  const lastAuto = Number(raw.lastAutoAt);
  out.lastAutoAt = Number.isFinite(lastAuto) && lastAuto > 0 ? lastAuto : now;
  out.totalSold = Math.max(0, Math.round(Number(raw.totalSold) || 0));
  out.totalEarned = Math.max(0, Math.round(Number(raw.totalEarned) || 0));
  return out;
}

export function ensureDishShelf(state, now = Date.now()) {
  if (!state || typeof state !== 'object') return null;
  state.dishShelf = sanitizeDishShelf(state.dishShelf, now);
  return state.dishShelf;
}

// 자동 생산: 45초마다 선반 빈자리에 완성 요리 한 접시가 올라온다 (가득 차 있으면 쉰다)
export function autoProduceDish(state, now = Date.now(), rand = Math.random) {
  const shelf = ensureDishShelf(state, now);
  if (shelf.items.length >= DISH_SHELF_MAX) return null;
  if (now - shelf.lastAutoAt < DISH_AUTO_INTERVAL_MS) return null;
  // 한 번에 여러 접시가 쌓이지 않도록 마지막 생산 시각을 지금으로 맞춘다
  shelf.lastAutoAt = now;
  // 가마솥을 많이 굴린 집일수록 더 진한 요리가 나올 확률이 올라간다
  const merges = Number(state.stats && state.stats.totalMerges) || 0;
  const highChance = Math.min(0.55, 0.12 + merges * 0.01);
  const high = ['soup_6', 'bakery_4', 'bakery_5', 'tea_4', 'tea_5'];
  const low = ['soup_5', 'bakery_2', 'bakery_3', 'tea_2', 'tea_3'];
  const pool = rand() < highChance ? high : low;
  const id = pool[Math.floor(rand() * pool.length) % pool.length];
  shelf.items.push({ id, at: now });
  return id;
}

// 가마솥 머지로 완성 요리가 나오면 선반에 올린다 (가득 차면 false)
export function addDishToShelf(state, itemId, now = Date.now()) {
  if (!isDish(itemId)) return false;
  const shelf = ensureDishShelf(state, now);
  if (shelf.items.length >= DISH_SHELF_MAX) return false;
  shelf.items.push({ id: itemId, at: now });
  return true;
}

export function sellDishAt(state, idx, now = Date.now()) {
  const shelf = ensureDishShelf(state, now);
  const i = Number(idx);
  if (!Number.isInteger(i) || i < 0 || i >= shelf.items.length) return { ok: false, reason: 'empty' };
  const [it] = shelf.items.splice(i, 1);
  const price = getDishPrice(it.id);
  state.jelly = (Number(state.jelly) || 0) + price;
  if (state.stats) state.stats.totalJellyEarned = (Number(state.stats.totalJellyEarned) || 0) + price;
  shelf.totalSold += 1;
  shelf.totalEarned += price;
  return { ok: true, id: it.id, name: getDishName(it.id), price };
}

export function sellAllDishes(state, now = Date.now()) {
  const shelf = ensureDishShelf(state, now);
  if (!shelf.items.length) return { ok: false, reason: 'empty', count: 0, total: 0, sold: [] };
  const sold = shelf.items.map(it => ({ id: it.id, price: getDishPrice(it.id) }));
  const total = sold.reduce((a, b) => a + b.price, 0);
  state.jelly = (Number(state.jelly) || 0) + total;
  if (state.stats) state.stats.totalJellyEarned = (Number(state.stats.totalJellyEarned) || 0) + total;
  shelf.totalSold += sold.length;
  shelf.totalEarned += total;
  shelf.items = [];
  return { ok: true, count: sold.length, total, sold };
}

export function getDishShelfTotal(state) {
  const shelf = ensureDishShelf(state);
  return shelf.items.reduce((sum, it) => sum + getDishPrice(it.id), 0);
}

// 하단 원목 요리 선반 DOM — #dishShelfLayer 안에 통째로 갈아끼운다
export function renderDishShelf(state) {
  const shelf = ensureDishShelf(state);
  const total = shelf.items.reduce((sum, it) => sum + getDishPrice(it.id), 0);
  const slots = [];
  for (let i = 0; i < DISH_SHELF_MAX; i++) {
    const it = shelf.items[i];
    if (it) {
      const name = getDishName(it.id);
      const price = getDishPrice(it.id);
      slots.push(`
        <button type="button" class="dish-slot is-filled" data-action="sell-dish" data-dish-idx="${i}"
                aria-label="${name} 판매 — 젤리 ${price}" title="${name} · 탭하면 판매 (젤리 ${price})">
          <span class="dish-plate"><img class="dish-img" src="./assets/items/${it.id}.png" alt="${name}" draggable="false" decoding="async" /></span>
          <span class="dish-price">${nicon('paw')}${formatNum(price)}</span>
        </button>`);
    } else {
      slots.push(`
        <span class="dish-slot is-empty" aria-hidden="true">
          <span class="dish-plate dish-plate--empty"></span>
          <span class="dish-price dish-price--empty">&nbsp;</span>
        </span>`);
    }
  }
  return `
    <div class="dish-shelf${shelf.items.length ? '' : ' is-empty'}" id="dishShelf" data-dish-count="${shelf.items.length}" aria-label="원목 요리 선반 — 요리를 탭하거나 모두 판매하세요">
      <span class="dish-shelf-wood" aria-hidden="true"></span>
      <div class="dish-shelf-slots">${slots.join('')}</div>
      <button type="button" class="dish-sell-all${shelf.items.length ? '' : ' is-disabled'}" data-action="sell-all-dishes"
              ${shelf.items.length ? '' : 'disabled'} aria-label="요리 모두 판매 — 젤리 ${total}">
        <span class="dish-sell-all-ico">${nicon('star')}</span>
        <span class="dish-sell-all-txt"><strong>모두 판매</strong><small>${nicon('paw')} ${formatNum(total)}</small></span>
      </button>
    </div>
  `;
}
