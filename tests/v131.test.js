// 냥이네 마법의 레시피 v131 — 버그 5건 마감 + '고양이와 스프' 감성 기능 5종
//  1) SW 구버전 캐시 고착 해결  2) 하단 독 항상 표시  3) 밤 달 아이콘  4) 실내 눈 차단  5) 마감 디테일
//  + 필드 미니 소품 8종 · 원목 요리 선반 · 5종 계절 숲 테마 · 날씨 반응 오버레이 · HUD 퀵 버튼
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  VILLAGE_THEMES, VILLAGE_THEME_STORAGE_KEY, DEFAULT_VILLAGE_THEME,
  listVillageThemes, getVillageTheme, normalizeVillageTheme, nextVillageThemeId, isValidVillageTheme,
  getVillageThemeVars, getVillageThemeParticles
} from '../js/villageTheme.js';
import {
  VILLAGE_PROPS, PROP_COOLDOWN_MS, getVillageProp, listVillageProps,
  createDefaultVillagePropCooldowns, sanitizeVillagePropCooldowns,
  getPropCooldownRemainingMs, formatPropCooldown, claimVillageProp
} from '../js/villageProps.js';
import {
  DISH_SHELF_MAX, DISH_AUTO_INTERVAL_MS, DISH_PRICES, DISH_IDS, DISH_DEFAULT_ITEMS,
  isDish, getDishPrice, getDishName, createDefaultDishShelf, sanitizeDishShelf,
  ensureDishShelf, autoProduceDish, addDishToShelf, sellDishAt, sellAllDishes, getDishShelfTotal, renderDishShelf
} from '../js/dishShelf.js';
import { sanitizeLoadedState, createInitialState } from '../js/storage.js';
import {
  resolveWeatherWidgetIcon, isKstNightHour, computeRoomGlassBox, confineRoomWeatherFx, ROOM_GLASS_INSET
} from '../js/weatherSky.js';
import { renderCatSVG, getCatAltName } from '../js/art/cats.js';
import { niconForEmoji } from '../js/icons.js';

async function waitFor(fn, timeout = 6000) {
  const start = performance.now();
  let lastErr = null;
  for (;;) {
    let v = false;
    try { v = fn(); } catch (e) { lastErr = e; v = false; }
    if (v) return v;
    if (performance.now() - start > timeout) throw new Error('waitFor timeout' + (lastErr ? ': ' + lastErr.message : ''));
    await new Promise((r) => setTimeout(r, 60));
  }
}

async function closeAnyModal() {
  for (let i = 0; i < 10; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]')
      || document.querySelector('#overlayRoot [data-action="close-overlay"]');
    if (!closer) break;
    closer.click();
    await new Promise((r) => setTimeout(r, 240));
  }
}

function rectOf(el) {
  const b = el.getBoundingClientRect();
  return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height };
}

function intersect(a, b) {
  const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
  const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
  return (w > 0 && h > 0) ? w * h : 0;
}

// ===== 1) 버전 · 서비스워커 · 프리캐시 · 자산 · CSS 불변식 =====
test('v131 버전·SW·프리캐시: APP_VERSION/CACHE_NAME v131 · network-first·skipWaiting·clients.claim · 새 모듈/소품 8종 프리캐시 · mask-image 0', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v131ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v136';"), 'APP_VERSION = v131');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('기능 창(마법의 가마솥·의상실·오락실·기록 게시판)을 열면'), 'v136 패치노트 문구');
  for (const needle of ['cleanupOldSwCaches', 'reloadOnceForUpdate', 'controllerchange', 'updateViaCache', 'reloadForUpdate', 'SW_RELOAD_GUARD_KEY']) {
    assert.ok(appSrc.includes(needle), 'app.js SW 자동복구 ' + needle);
  }

  const sw = await (await fetch('./sw.js?cb=v131sw')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v136';"), 'CACHE_NAME = v131');
  for (const needle of ['self.skipWaiting()', 'self.clients.claim()', "event.data.type === 'SKIP_WAITING'", 'isMedia', 'network-first']) {
    assert.ok(sw.includes(needle), 'sw.js ' + needle);
  }
  // 구버전 cache-first 고착 방지: JS/CSS는 cache-first 분기(isMedia)에 들어가면 안 된다
  assert.ok(sw.includes('const isMedia = /') && sw.includes('(png|jpg|jpeg|svg|webp|ico|woff2?)$/i.test(url.pathname)'), '미디어만 cache-first');
  assert.equal(sw.includes('.css|js|woff'), false, 'JS/CSS는 cache-first 목록에서 제외');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  assert.deepEqual(assets.filter((a) => !fs.existsSync('./' + a)), [], '프리캐시 누락 파일 0');
  for (const p of ['js/villageTheme.js', 'js/villageProps.js', 'js/dishShelf.js']) assert.ok(assets.includes(p), p + ' 프리캐시');
  for (const p of VILLAGE_PROPS.map((x) => x.img)) {
    assert.ok(assets.includes(p), p + ' 프리캐시');
    assert.equal(fs.existsSync('./' + p), true, p + ' 실파일');
    const res = await fetch('./' + p + '?cb=v131prop');
    assert.equal(res.status, 200, p + ' HTTP 200');
    const buf = new Uint8Array(await res.arrayBuffer());
    assert.ok(buf.length > 6000, p + ' 파일 크기');
    assert.equal(String.fromCharCode(buf[0], buf[1], buf[2], buf[3]), 'RIFF', p + ' RIFF');
    assert.equal(String.fromCharCode(buf[8], buf[9], buf[10], buf[11]), 'WEBP', p + ' WEBP');
  }

  const html = await (await fetch('./index.html?cb=v131idx')).text();
  // v134: dishShelfLayer 는 마법의 가마솥 모달 안으로 이동 · 중복 '방으로'(vhq-door) 삭제
  for (const needle of ['village-hud-left', 'village-hud-quick', 'data-action="bulk-upgrade-facilities"', 'data-action="cycle-village-theme"', 'data-action="open-photo-card"', 'data-action="world-reset-cam"']) {
    assert.ok(html.includes(needle), 'index.html ' + needle);
  }
  for (const n of ['clipboard', 'gift', 'leaf', 'hammer', 'camera']) {
    assert.ok(html.includes(`data-nicon="${n}"`), 'HUD data-nicon ' + n);
  }
  assert.equal(html.includes('vhq-door'), false, 'v134: 중복 방으로 퀵 버튼 삭제');
  assert.equal(html.includes('dishShelfLayer'), false, 'v134: 마을 상시 요리 선반 레이어 삭제');

  const css = await (await fetch('./css/styles.css?cb=v131css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.ok(css.includes('/* ==========================================================================\n   v131:'), 'v131 CSS 블록');
  for (const needle of [
    '.bottom-nav.world-dock.auto-hide-nav {\n  opacity: 1 !important;',
    'body.overlay-panel-open #bottomNavDock',
    '.patch-migrate-note { word-break: keep-all; overflow-wrap: break-word; }',
    '.weather-fx-layer:not([data-win-clip-ok="1"]) .wfx-snow { display: none !important; }',
    '.wm-village-prop', '.dish-shelf-layer', '.village-theme-tint', '.vth-petal', '.cat-wx-umbrella', '.cat-wx-scarf', '.cat-wx-lantern',
    '.village-hud-left', '.village-hud-quick', '.vhq-btn'
  ]) {
    assert.ok(css.includes(needle), 'CSS ' + needle.slice(0, 40));
  }
  // 신규 CSS에서도 무거운 backdrop-filter/blur 금지 불변식
  assert.equal(/backdrop-filter\s*:\s*blur\((?:[89]|1\d)px/.test(css), false, '무거운 backdrop-filter blur 0건');
});

// ===== 2) 순수 헬퍼 =====
test('v131 순수 헬퍼: 계절 테마 5종 · 필드 소품 8종/쿨타임 · 요리 선반 · 밤 달 아이콘 · 실내 창문 박스 · 창문 회전 0 마이그레이션', () => {
  // --- 테마 ---
  assert.equal(VILLAGE_THEMES.length, 5, '테마 5종');
  assert.deepEqual(listVillageThemes().map((t) => t.name), ['기본 숲', '벚꽃 분홍', '가을 황금숲', '비 오는 진녹', '할로윈 보라·호박'], '테마 이름');
  assert.deepEqual(VILLAGE_THEMES.map((t) => t.id), ['forest', 'cherry', 'autumn', 'rainy', 'halloween'], '테마 id');
  assert.deepEqual(VILLAGE_THEMES.map((t) => t.particle), ['firefly', 'petal', 'leaf', 'rain', 'ghost'], '파티클 종류');
  assert.equal(DEFAULT_VILLAGE_THEME, 'forest');
  assert.equal(nextVillageThemeId('forest'), 'cherry');
  assert.equal(nextVillageThemeId('cherry'), 'autumn');
  assert.equal(nextVillageThemeId('autumn'), 'rainy');
  assert.equal(nextVillageThemeId('rainy'), 'halloween');
  assert.equal(nextVillageThemeId('halloween'), 'forest', '순환');
  assert.equal(nextVillageThemeId('없는테마'), 'cherry', '잘못된 값은 기본 숲으로 정규화');
  assert.equal(isValidVillageTheme('cherry'), true);
  assert.equal(isValidVillageTheme('snow'), false);
  assert.equal(normalizeVillageTheme('nope'), 'forest');
  assert.equal(VILLAGE_THEME_STORAGE_KEY, 'nyang_village_theme_v1');
  for (const t of VILLAGE_THEMES) {
    const v = getVillageThemeVars(t.id);
    for (const key of ['--th-tint-top', '--th-tint-bottom', '--th-bg-filter', '--th-accent', '--th-particle']) {
      assert.ok(typeof v[key] === 'string' && v[key].length > 0, t.id + ' ' + key);
    }
    const parts = getVillageThemeParticles(t.id, 12);
    assert.equal(parts.length, 12, t.id + ' 파티클 12개');
    assert.ok(parts.every((p) => p.kind === t.particle && p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100), t.id + ' 파티클 스펙');
  }

  // --- 필드 소품 8종 ---
  assert.equal(VILLAGE_PROPS.length, 8, '소품 8종');
  assert.equal(new Set(VILLAGE_PROPS.map((p) => p.id)).size, 8, '소품 id 중복 0');
  assert.equal(listVillageProps().length, 8);
  for (const p of VILLAGE_PROPS) {
    assert.ok(p.x > 40 && p.x < 1760 && p.y > 120 && p.y < 1220, p.id + ' 마을 좌표 범위');
    assert.ok(p.w >= 120 && p.w <= 220, p.id + ' 폭 적정');
    assert.ok(p.reward >= 3 && p.reward <= 10, p.id + ' 소소한 젤리 보상');
    assert.ok(p.lure && p.lure.x > 95 && p.lure.x < 1715 && p.lure.y > 402 && p.lure.y < 1105, p.id + ' 고양이 놀이 지점이 산책 범위 안');
    assert.ok(typeof p.line === 'string' && p.line.length > 4, p.id + ' 말풍선 문구');
  }
  // 소품끼리 겹치지 않는다
  for (let i = 0; i < VILLAGE_PROPS.length; i++) {
    for (let j = i + 1; j < VILLAGE_PROPS.length; j++) {
      const a = VILLAGE_PROPS[i], b = VILLAGE_PROPS[j];
      const overlap = Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 12 && Math.abs(a.y - b.y) < 70;
      assert.equal(overlap, false, `${a.id} ↔ ${b.id} 겹침 없음`);
    }
  }
  // 기존 랜드마크 자리(중앙 하우스·가마솥·의상실·오락실·게시판·방명록)와 겹치지 않는다
  const LANDMARKS = [
    { id: 'house', x: 600, y: 235, w: 600, h: 565 },
    { id: 'cauldron', x: 760, y: 810, w: 280, h: 252 },
    { id: 'boutique', x: 228, y: 514, w: 274, h: 262 },
    { id: 'arcade', x: 1300, y: 515, w: 270, h: 260 },
    { id: 'board', x: 345, y: 840, w: 250, h: 228 },
    { id: 'guestbook', x: 1220, y: 870, w: 220, h: 198 }
  ];
  for (const p of VILLAGE_PROPS) {
    assert.ok(p.h > 40 && p.h <= 200, p.id + ' 높이 적정');
    const halfH = p.h / 2 + 14; // 이미지 높이 + 이름표 여유
    for (const L of LANDMARKS) {
      const ox = Math.min(p.x + p.w / 2, L.x + L.w) - Math.max(p.x - p.w / 2, L.x);
      const oy = Math.min(p.y + halfH, L.y + L.h) - Math.max(p.y - halfH, L.y);
      assert.equal(ox > 0 && oy > 0, false, `${p.id} 소품이 ${L.id} 랜드마크와 겹치지 않음`);
    }
  }
  // 쿨타임 보상 로직
  assert.equal(PROP_COOLDOWN_MS, 5 * 60 * 1000);
  const st = createInitialState();
  st.jelly = 100;
  const t0 = 1_800_000_000_000;
  const r1 = claimVillageProp(st, 'hammock', t0);
  assert.equal(r1.ok, true, '첫 탭 보상');
  assert.equal(st.jelly, 100 + r1.reward, '젤리 지급');
  assert.equal(getPropCooldownRemainingMs(st, 'hammock', t0 + 1000), PROP_COOLDOWN_MS - 1000, '쿨타임 감소');
  const r2 = claimVillageProp(st, 'hammock', t0 + 1000);
  assert.equal(r2.ok, false, '쿨타임 중 재탭 차단');
  assert.equal(r2.reason, 'cooldown');
  assert.equal(st.jelly, 100 + r1.reward, '쿨타임 중엔 젤리 변화 없음');
  assert.equal(formatPropCooldown(61_000), '1:01');
  assert.equal(formatPropCooldown(0), '0:00');
  const r3 = claimVillageProp(st, 'hammock', t0 + PROP_COOLDOWN_MS + 1);
  assert.equal(r3.ok, true, '쿨타임 끝나면 다시 보상');
  assert.equal(claimVillageProp(st, 'unknown-prop', t0).ok, false, '모르는 소품 무시');
  assert.deepEqual(sanitizeVillagePropCooldowns({ hammock: '123', bogus: 5, picnic: -1 }), { hammock: 123 }, '소품 쿨타임 정제');
  assert.deepEqual(createDefaultVillagePropCooldowns(), {});
  assert.ok(getVillageProp('beanbag').name.includes('빈백'));

  // --- 요리 선반 ---
  assert.equal(DISH_SHELF_MAX, 8, '선반 8칸');
  assert.equal(DISH_AUTO_INTERVAL_MS, 45000);
  assert.equal(DISH_IDS.length, 10, '완성 요리 10종');
  assert.equal(DISH_DEFAULT_ITEMS.length, 4, '기본 선반 4접시');
  for (const id of DISH_IDS) {
    assert.ok(getDishPrice(id) > 0, id + ' 가격표');
    assert.ok(getDishName(id).length >= 2 && !/^[a-z_0-9]+$/.test(getDishName(id)), id + ' 한글 요리 이름');
    assert.equal(isDish(id), true);
  }
  assert.equal(isDish('soup_1'), false, '재료(허브)는 완성 요리 아님');
  assert.equal(getDishPrice('none'), 0);
  const fresh = createInitialState();
  assert.equal(fresh.dishShelf.items.length, 4, '새 세이브 기본 4접시');
  assert.equal(getDishShelfTotal(fresh), 108 + 34 + 52 + 58, '기본 선반 합계 가격');
  const shelfState = { jelly: 0, stats: { totalJellyEarned: 0, totalMerges: 0 }, dishShelf: createDefaultDishShelf(1000) };
  // 자동 생산: 45초 전엔 없음, 45초 뒤 한 접시
  assert.equal(autoProduceDish(shelfState, 1000 + 44_999), null, '45초 전 자동 생산 없음');
  const autoId = autoProduceDish(shelfState, 1000 + 45_000, () => 0.1);
  assert.ok(isDish(autoId), '45초마다 자동 생산 ' + autoId);
  assert.equal(shelfState.dishShelf.items.length, 5);
  assert.equal(autoProduceDish(shelfState, 1000 + 45_001, () => 0.1), null, '한 틱에 중복 생산 없음');
  // 가득 차면(8칸) 더 이상 생산/추가 안 함
  while (shelfState.dishShelf.items.length < DISH_SHELF_MAX) assert.equal(addDishToShelf(shelfState, 'soup_6', 2000), true);
  assert.equal(addDishToShelf(shelfState, 'soup_6', 2000), false, '8칸 가득 차면 추가 불가');
  assert.equal(autoProduceDish(shelfState, 1000 + 45_000 * 3, () => 0.1), null, '가득 차면 자동 생산 쉼');
  // 하나 판매
  const beforeJelly = shelfState.jelly;
  const sold = sellDishAt(shelfState, 0);
  assert.equal(sold.ok, true, '접시 하나 판매');
  assert.equal(shelfState.jelly, beforeJelly + sold.price, '판매 젤리 반영');
  assert.equal(shelfState.dishShelf.items.length, DISH_SHELF_MAX - 1);
  assert.equal(sellDishAt(shelfState, 99).ok, false, '없는 칸 판매 무시');
  // 모두 판매
  const remainTotal = shelfState.dishShelf.items.reduce((s, it) => s + getDishPrice(it.id), 0);
  const all = sellAllDishes(shelfState);
  assert.equal(all.ok, true);
  assert.equal(all.count, DISH_SHELF_MAX - 1, '남은 접시 전부 판매');
  assert.equal(all.total, remainTotal, '모두 판매 합계 = 남은 가격 합');
  assert.equal(shelfState.dishShelf.items.length, 0, '빈 선반');
  assert.equal(shelfState.jelly, beforeJelly + sold.price + remainTotal);
  assert.equal(sellAllDishes(shelfState).ok, false, '빈 선반 판매 불가');
  assert.equal(shelfState.dishShelf.totalSold, DISH_SHELF_MAX, '판매 누적');
  // sanitize: 오염된 항목 제거 + cap
  const dirty = sanitizeDishShelf({ items: [{ id: 'soup_6' }, { id: 'hack' }, 'bakery_2', ...Array(10).fill('tea_3')], totalSold: 'x' }, 555);
  assert.equal(dirty.items.length, DISH_SHELF_MAX, '최대 8칸 유지');
  assert.equal(dirty.items[0].id, 'soup_6');
  assert.equal(dirty.items[1].id, 'bakery_2');
  assert.equal(dirty.items.some((i) => i.id === 'hack'), false, '모르는 요리 제거');
  assert.equal(dirty.totalSold, 0);
  assert.equal(sanitizeDishShelf(null, 777).items.length, 4, 'null 이면 기본 선반');
  const htmlShelf = renderDishShelf(fresh);
  assert.ok(htmlShelf.includes('data-action="sell-dish"') && htmlShelf.includes('data-action="sell-all-dishes"'), '선반 판매 버튼');
  assert.ok(htmlShelf.includes('모두 판매') && htmlShelf.includes('alt="따끈 호박죽"'), '황금 표지판 + 한글 alt');
  assert.equal(/title="[^"]*<svg/.test(htmlShelf), false, 'title 속성에 SVG 따옴표 깨짐 없음');

  // --- 밤 달 아이콘 ---
  const night = new Date('2026-12-31T01:00:00+09:00');
  const day = new Date('2026-12-31T13:00:00+09:00');
  assert.equal(isKstNightHour(18), true, '18시 = 밤');
  assert.equal(isKstNightHour(5), true, '05시 = 밤');
  assert.equal(isKstNightHour(6), false, '06시 = 낮');
  assert.equal(isKstNightHour(17), false, '17시 = 낮');
  assert.equal(resolveWeatherWidgetIcon('☀️', night), '🌙', '밤 맑음 → 달');
  assert.equal(resolveWeatherWidgetIcon('☀', night), '🌙');
  assert.equal(resolveWeatherWidgetIcon('sun', night), '🌙');
  assert.equal(resolveWeatherWidgetIcon('☀️', day), '☀️', '낮 맑음 → 해');
  assert.equal(resolveWeatherWidgetIcon('🌧️', night), '🌧️', '밤 비 → 비 유지');
  assert.equal(resolveWeatherWidgetIcon('⛅', night), '⛅');
  assert.equal(resolveWeatherWidgetIcon('', night), '⛅', '빈 값 폴백');
  assert.ok(niconForEmoji(resolveWeatherWidgetIcon('☀️', night)).includes('nyang-ico--moon'), '달 SVG');
  assert.ok(niconForEmoji(resolveWeatherWidgetIcon('☀️', day)).includes('nyang-ico--sun'), '해 SVG');

  // --- 실내 창문 유리 박스 ---
  const room = { left: 0, top: 0, width: 400, height: 300 };
  const win = { left: 100, top: 30, width: 200, height: 200 };
  const glass = computeRoomGlassBox(room, win, ROOM_GLASS_INSET);
  assert.ok(glass, '창문 박스 계산');
  assert.ok(Math.abs(glass.x1 - (100 + 200 * 0.36)) < 1e-6, '좌 커튼 안쪽');
  assert.ok(Math.abs(glass.x2 - (100 + 200 * 0.64)) < 1e-6, '우 커튼 안쪽');
  assert.ok(glass.width <= room.width * 0.5 && glass.height <= room.height * 0.75, '방 전체를 덮지 않음');
  assert.equal(computeRoomGlassBox(room, null), null, '창문 없으면 null');
  assert.equal(computeRoomGlassBox(null, win), null);

  // --- 창문 회전 0 마이그레이션 + 요리 선반/소품 상태 정제 ---
  const dirtySave = {
    furniturePlacements: {
      kitchen: {
        window: { left: 54, top: 27, scale: 1.1, rotate: -27 },
        rug: { left: 40, top: 80, scale: 1, rotate: 12 }
      }
    },
    settings: { villageTheme: 'halloween' },
    dishShelf: { items: [{ id: 'soup_6' }] },
    villagePropCooldowns: { hammock: 12345, bogus: 99 }
  };
  const clean = sanitizeLoadedState(dirtySave);
  assert.equal(clean.furniturePlacements.kitchen.window.rotate, 0, '레이스 리본 커튼(창문) 사선 회전 → 수평 0으로 바로잡기');
  assert.equal(clean.furniturePlacements.kitchen.window.left, 54, '창문 위치 유지');
  assert.equal(clean.furniturePlacements.kitchen.window.scale, 1.1, '창문 크기 유지');
  assert.equal(clean.furniturePlacements.kitchen.rug.rotate, 12, '다른 가구 회전은 유지');
  assert.equal(clean.settings.villageTheme, 'halloween', '테마 저장값 유지');
  assert.equal(sanitizeLoadedState({ settings: { villageTheme: 'nope' } }).settings.villageTheme, 'forest', '모르는 테마 → 기본 숲');
  assert.deepEqual(clean.villagePropCooldowns, { hammock: 12345 }, '소품 쿨타임 정제');
  assert.equal(clean.dishShelf.items[0].id, 'soup_6', '선반 요리 유지');

  // --- alt 한글 고양이 이름 ---
  assert.equal(getCatAltName('mochi'), '모찌');
  assert.equal(getCatAltName('kong'), '콩이');
  assert.equal(getCatAltName('cloud'), '구름이');
  assert.equal(getCatAltName('???'), '고양이');
  const avatarHtml = renderCatSVG('mochi', { mood: 'happy' });
  assert.ok(avatarHtml.includes('alt="모찌"'), 'renderCatSVG alt = 한글 이름');
  assert.equal(avatarHtml.includes('alt="mochi"'), false, '영문 id alt 제거');
});

// ===== 3) 라이브: 하단 독 — 입력 직후엔 보이고, 오버레이 열면 숨김 (v134: 유휴 시 자동 숨김) =====
test('v131 라이브 하단 독: 입력 직후 opacity 1 · 버튼 클릭 가능 · 뷰포트 안 · 오버레이 열면 숨김', async () => {
  await closeAnyModal();
  const dock = document.getElementById('bottomNavDock');
  assert.ok(dock, '하단 독 존재');
  // v134: 어떤 입력이든 메뉴를 깨운다
  window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 160));
  const cs = getComputedStyle(dock);
  assert.equal(parseFloat(cs.opacity) > 0.99, true, '입력 직후 opacity 1 (' + cs.opacity + ')');
  assert.ok(cs.transform === 'none' || cs.transform.includes('matrix'), 'transform 적용');
  const dr = rectOf(dock);
  assert.ok(dr.t >= 0 && dr.b <= window.innerHeight + 0.5 && dr.l >= 0 && dr.r <= window.innerWidth + 0.5, '독이 뷰포트 안');
  const btn = dock.querySelector('.zone-dock-btn.active');
  assert.equal(getComputedStyle(btn).pointerEvents, 'auto', '탭 버튼 클릭 가능');
  // 가마솥(merge) 열림 시 숨김 규칙 유지 + 오버레이 열면 숨김
  document.querySelector('.wm-cauldron-spot').click();
  await waitFor(() => document.querySelector('.overlay-sheet.panel-merge'), 4000);
  assert.equal(getComputedStyle(dock).display, 'none', '가마솥 열림 시 하단 독 숨김 유지');
  document.querySelector('#overlayRoot [data-action="close-overlay"]').click();
  await waitFor(() => !document.getElementById('overlayRoot').classList.contains('open'), 3000);
  await new Promise((r) => setTimeout(r, 200));
  assert.notEqual(getComputedStyle(dock).display, 'none', '마을로 돌아오면 하단 독 다시 표시');
  assert.equal(document.body.classList.contains('overlay-panel-open'), false, '오버레이 닫힘 상태');
});

// ===== 4) 라이브: 실내 눈 차단 =====
test('v131 라이브 실내 눈 차단: #roomWeatherFx 비·눈 레이어가 창문 유리 안쪽에만 · Pixi 없이도 confineRoomWeatherFx 재적용 · 방 안 눈송이 0', async () => {
  await closeAnyModal();
  const fx = document.getElementById('roomWeatherFx');
  const room = document.querySelector('.wm-room-wrap');
  assert.ok(fx && room, '방 연출 레이어/방 존재');
  assert.equal(fx.dataset.winClipOk, '1', '창문 유리 박스 확인됨');
  assert.ok(fx.dataset.winClip && fx.dataset.winClip !== 'none', 'winClip 서명');
  const rr = rectOf(room);
  for (const sel of ['.wfx-snow', '.wfx-rain']) {
    const layer = fx.querySelector(sel);
    const cs = getComputedStyle(layer);
    assert.equal(cs.overflow, 'hidden', sel + ' overflow hidden');
    assert.ok(parseFloat(layer.style.left) <= 75 && parseFloat(layer.style.width) <= 75 && parseFloat(layer.style.height) <= 75, sel + ' % 제한');
    if (cs.display !== 'none') {
      const lr = rectOf(layer);
      assert.ok(lr.w > 0 && lr.h > 0, sel + ' 실크기');
      assert.ok(lr.w <= rr.w * 0.75 && lr.h <= rr.h * 0.75, sel + ' 방 전체를 덮지 않음');
    }
  }
  // 폴백(픽시 없음) 상황 시뮬레이션: 인라인 스타일을 지워도 confineRoomWeatherFx()가 다시 창문 안으로 가둔다
  const snow = fx.querySelector('.wfx-snow');
  snow.style.left = ''; snow.style.top = ''; snow.style.width = ''; snow.style.height = ''; snow.style.overflow = '';
  delete fx.dataset.winClipOk;
  let computedDisplay = null;
  const res = confineRoomWeatherFx(document);
  assert.ok(res && res.box, 'confineRoomWeatherFx 재계산');
  assert.equal(fx.dataset.winClipOk, '1', '다시 클립 적용');
  assert.equal(snow.style.overflow, 'hidden', 'overflow hidden 재적용');
  assert.ok(parseFloat(snow.style.width) > 0 && parseFloat(snow.style.width) <= 75, '폭 % 제한 재적용');
  computedDisplay = getComputedStyle(snow).display;
  assert.ok(computedDisplay === 'block' || computedDisplay === 'none', 'display 유효값');
  // 현재 KST 12/31 → 크리스마스 기간 눈 자동 연출 → roomHomeBox 에 눈이 보이더라도 창문 안쪽에만 머문다
  const lr = rectOf(snow);
  const winImg = room.querySelector('.room-furn-item[data-furn-cat="window"] img.room-furn-png');
  const wr = rectOf(winImg);
  assert.ok(lr.l >= wr.l - 2 && lr.r <= wr.r + 2 && lr.t >= wr.t - 2 && lr.b <= wr.b + 2, '낙하 레이어가 창문 그림 안');
});

// ===== 5) 라이브: 밤 달 아이콘(위젯) · alt 한글 · 패치노트 keep-all =====
test('v131 라이브 마감: 날씨 위젯 밤 달 아이콘 · 가마솥/의상실/방명록 alt 한글 · 패치노트 word-break keep-all', async () => {
  await closeAnyModal();
  const iconEl = document.getElementById('dtwIcon');
  assert.ok(iconEl, '날씨 위젯 아이콘');
  const html = iconEl.innerHTML;
  const kstHour = (new Date().getUTCHours() + 9) % 24;
  if (isKstNightHour(kstHour)) {
    assert.equal(html.includes('nyang-ico--sun'), false, '밤에 맑음 태양 아이콘 0');
    assert.ok(html.includes('nyang-ico--moon') || html.includes('nyang-ico--partly-cloudy') || html.includes('nyang-ico--cloud'), '밤 아이콘은 달/구름 계열');
  }
  const appSrc = await (await fetch('./js/app.js?cb=v131icon')).text();
  assert.ok(appSrc.includes('resolveWeatherWidgetIcon(iconStr)') && appSrc.includes('app.weatherWidgetRawIcon'), '위젯 아이콘이 밤/낮 전환 시 갱신');
  // 의상실/가마솥/방명록 고양이 아바타 alt 한글
  const heroImgs = [...document.querySelectorAll('.wm-room-wrap .room-cat-img, .wm-room-wrap .pose-img')];
  for (const im of heroImgs.slice(0, 4)) {
    const alt = im.getAttribute('alt') || '';
    assert.ok(alt.length > 0 && !/^[a-z0-9_-]+$/i.test(alt), '방 고양이 alt 한글 (' + alt + ')');
  }
  // 가마솥 패널 열어 주문 카드 아바타 alt 확인
  document.querySelector('.wm-cauldron-spot').click();
  await waitFor(() => document.querySelector('.overlay-sheet.panel-merge'), 4000);
  const mergeAlts = [...document.querySelectorAll('.overlay-sheet.panel-merge img.anime-cat-img')].map((i) => i.getAttribute('alt'));
  assert.ok(mergeAlts.length >= 3, '가마솥 주문/손님 고양이 아바타 존재');
  for (const a of mergeAlts) assert.ok(a && !/^(mochi|oreo|kong|cloud|latte|snow|bori|peach|podo|soli|melo|soda)$/.test(a), '가마솥 아바타 alt 한글 (' + a + ')');
  document.querySelector('#overlayRoot [data-action="close-overlay"]').click();
  await waitFor(() => !document.getElementById('overlayRoot').classList.contains('open'), 3000);
  await new Promise((r) => setTimeout(r, 200));
  // 의상실 패널
  document.querySelector('.wm-boutique-spot').click();
  await waitFor(() => document.querySelector('.overlay-sheet.panel-cats'), 4000);
  const catAlts = [...document.querySelectorAll('.overlay-sheet.panel-cats img.anime-cat-img')].map((i) => i.getAttribute('alt'));
  assert.ok(catAlts.length >= 1, '의상실 고양이 아바타 존재');
  for (const a of catAlts) assert.ok(a && !/^(mochi|oreo|kong|cloud|latte|snow|bori|peach|podo|soli|melo|soda)$/.test(a), '의상실 아바타 alt 한글 (' + a + ')');
  document.querySelector('#overlayRoot [data-action="close-overlay"]').click();
  await waitFor(() => !document.getElementById('overlayRoot').classList.contains('open'), 3000);
  await new Promise((r) => setTimeout(r, 200));
  // 방명록 모달 아바타 alt (공유 방명록 api 스텁)
  document.querySelector('.wm-guestbook-spot').click();
  await waitFor(() => document.querySelector('.modal-backdrop'), 4000);
  const gbAlts = [...document.querySelectorAll('.modal-backdrop img.anime-cat-img')].map((i) => i.getAttribute('alt'));
  for (const a of gbAlts) assert.ok(a && !/^(mochi|oreo|kong|cloud|latte|snow|bori|peach)$/.test(a), '방명록 아바타 alt 한글 (' + a + ')');
  await closeAnyModal();
  // 패치노트 word-break keep-all
  const css = await (await fetch('./css/styles.css?cb=v131keep')).text();
  assert.ok(css.includes('.patch-migrate-note { word-break: keep-all; overflow-wrap: break-word; }'), '호감도 줄바꿈 방지 keep-all');
});

// ===== 6) 라이브: 원목 요리 선반 — v134: 마법의 가마솥 모달 안 「요리 선반」 탭 =====
test('v131 라이브 요리 선반(가마솥 모달): 마을엔 상시 선반 없음 · 가마솥 요리 선반 탭 8칸 · 접시/가격표 · 탭 판매 → 젤리 증가 · 모두 판매 → 빈 선반 · 가마솥 점 배지', async () => {
  await closeAnyModal();
  // v134: 마을 화면 하단 상시 선반 제거 — 가마솥 모달 안으로 옮겼다
  assert.equal(document.getElementById('dishShelfLayer'), null, '마을 하단 상시 선반 없음');
  assert.equal(document.getElementById('dishShelf'), null, '마을 화면에 선반 DOM 없음');
  // 가마솥 랜드마크에 작은 판매 대기 점 배지 (선반에 요리가 있으면)
  const badge = document.getElementById('wmDishBadge');
  assert.ok(badge, '가마솥 요리 점 배지 존재');

  document.querySelector('.wm-cauldron-spot').click();
  await waitFor(() => document.querySelector('.overlay-sheet.panel-merge .view-merge'), 4000);
  const tabs = [...document.querySelectorAll('.merge-subtab')];
  assert.equal(tabs.length, 2, '가마솥 하위 탭 2개(요리 합치기 · 요리 선반)');
  const shelfTab = document.querySelector('[data-action="set-merge-tab"][data-tab="shelf"]');
  assert.ok(shelfTab && shelfTab.textContent.includes('요리 선반'), '요리 선반 탭 버튼');
  assert.ok(document.querySelector('.view-merge .merge-grid'), '기본 탭은 요리 합치기 보드');
  shelfTab.click();
  await waitFor(() => document.querySelector('#mergeDishShelfSlot #dishShelf'), 4000);

  const shelfEl = document.getElementById('dishShelf');
  assert.ok(shelfEl, '모달 안 요리 선반 DOM');
  const slots = [...shelfEl.querySelectorAll('.dish-slot')];
  assert.equal(slots.length, 8, '8칸 선반');
  const filled = shelfEl.querySelectorAll('.dish-slot.is-filled');
  assert.ok(filled.length >= 1, '완성 요리가 올라가 있음 (' + filled.length + ')');
  const first = filled[0];
  await waitFor(() => [...shelfEl.querySelectorAll('.dish-img')].every((im) => im.complete && im.naturalWidth > 0), 6000);
  assert.ok(first.querySelector('.dish-price').textContent.trim().length > 0, '가격표 표시');
  assert.ok(shelfEl.querySelector('.dish-sell-all').textContent.includes('모두 판매'), '황금 표지판 모두 판매');
  // 모달(오버레이 시트) 안에 자리 잡고 뷰포트/가로 넘침 없음
  const sheet = document.querySelector('.overlay-sheet.panel-merge');
  const sheetR = rectOf(sheet), sr = rectOf(shelfEl);
  assert.ok(sr.l >= sheetR.l - 1 && sr.r <= sheetR.r + 1, '선반이 가마솥 시트 안');
  assert.ok(sr.b <= window.innerHeight + 0.5, '선반이 뷰포트 안');
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');
  // 접시 하나 판매
  const jellyBefore = parseInt(document.getElementById('headerJelly').textContent.replace(/[^0-9]/g, ''), 10) || 0;
  const countBefore = Number(shelfEl.dataset.dishCount);
  const priceText = first.querySelector('.dish-price').textContent.replace(/[^0-9]/g, '');
  first.click();
  await new Promise((r) => setTimeout(r, 250));
  const shelfAfter = document.getElementById('dishShelf');
  assert.equal(Number(shelfAfter.dataset.dishCount), countBefore - 1, '접시 하나 판매 후 -1');
  const jellyAfter = parseInt(document.getElementById('headerJelly').textContent.replace(/[^0-9]/g, ''), 10) || 0;
  assert.ok(jellyAfter >= jellyBefore + Number(priceText), `판매 젤리 반영 (${jellyBefore} → ${jellyAfter}, +${priceText})`);
  assert.ok(document.getElementById('toastBox').textContent.includes('판매'), '판매 토스트');
  // 모두 판매
  const sellAllBtn = shelfAfter.querySelector('.dish-sell-all');
  sellAllBtn.click();
  await new Promise((r) => setTimeout(r, 250));
  const shelfEmpty = document.getElementById('dishShelf');
  assert.equal(Number(shelfEmpty.dataset.dishCount), 0, '모두 판매 후 빈 선반');
  assert.ok(shelfEmpty.querySelector('.dish-sell-all').disabled, '빈 선반이면 모두 판매 비활성');
  assert.ok(document.getElementById('toastBox').textContent.includes('모두 판매'), '모두 판매 토스트');
  assert.ok(parseInt(document.getElementById('headerJelly').textContent.replace(/[^0-9]/g, ''), 10) >= jellyAfter, '모두 판매 젤리 증가');
  // 선반이 비면 가마솥 점 배지 숨김
  assert.equal(document.getElementById('wmDishBadge').hidden, true, '선반 비면 가마솥 점 배지 숨김');
  // 요리 합치기 탭으로 복귀
  document.querySelector('[data-action="set-merge-tab"][data-tab="merge"]').click();
  await waitFor(() => document.querySelector('.view-merge .merge-grid'), 4000);
  document.querySelector('#overlayRoot [data-action="close-overlay"]').click();
  await waitFor(() => !document.getElementById('overlayRoot').classList.contains('open'), 3000);
  await new Promise((r) => setTimeout(r, 200));
});

// ===== 7) 라이브: 필드 미니 소품 8종 =====
test('v131 라이브 필드 소품: 8종 표시/로드 · 랜드마크 겹침 0 · 탭 → 말풍선·보상·쿨타임·고양이 놀러 오기', async () => {
  await closeAnyModal();
  const props = [...document.querySelectorAll('.wm-village-prop')];
  assert.equal(props.length, 8, '필드 소품 8종');
  await waitFor(() => props.every((p) => { const im = p.querySelector('img.wm-village-prop-img'); return im && im.complete && im.naturalWidth > 0; }), 9000);
  const landmarkSelectors = ['.wm-house-landmark', '.wm-cauldron-spot', '.wm-boutique-spot', '.wm-arcade-spot', '.wm-board-spot', '.wm-guestbook-spot'];
  for (const p of props) {
    const pr = rectOf(p);
    assert.ok(pr.w > 40 && pr.h > 30, p.dataset.prop + ' 소품 실크기');
    for (const sel of landmarkSelectors) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const inter = intersect(pr, rectOf(el));
      const area = Math.min(pr.w * pr.h, rectOf(el).w * rectOf(el).h);
      assert.ok(inter < area * 0.18, `${p.dataset.prop} ↔ ${sel} 겹침 미미 (${Math.round(inter)}px²)`);
    }
  }
  const wc = await import('/js/worldCats.js');
  const propBtn = document.querySelector('.wm-village-prop[data-prop="hammock"]');
  const jellyBefore = parseInt(document.getElementById('headerJelly').textContent.replace(/[^0-9]/g, ''), 10) || 0;
  propBtn.click();
  await new Promise((r) => setTimeout(r, 300));
  const toast = document.getElementById('toastBox').textContent;
  assert.ok(toast.includes('해먹') && toast.includes('+'), '말풍선/토스트 문구 + 보상 (' + toast + ')');
  const jellyAfter = parseInt(document.getElementById('headerJelly').textContent.replace(/[^0-9]/g, ''), 10) || 0;
  assert.ok(jellyAfter > jellyBefore, '소품 보상 젤리 증가 (' + jellyBefore + ' → ' + jellyAfter + ')');
  const btnNow = document.querySelector('.wm-village-prop[data-prop="hammock"]');
  assert.equal(btnNow.classList.contains('is-cooling'), true, '탭 후 쿨타임 표시');
  const cd = btnNow.querySelector('.wm-village-prop-cd');
  assert.equal(cd.hidden, false, '쿨타임 시간 표시');
  assert.match(cd.textContent.trim(), /^\d+:\d\d$/, '쿨타임 M:SS');
  assert.ok(wc.getLuredCatIds().length >= 1, '마을 고양이가 소품으로 놀러 옴 (' + wc.getLuredCatIds().join(',') + ')');
  // 쿨타임 중 재탭 → 보상 없음
  btnNow.click();
  await new Promise((r) => setTimeout(r, 200));
  assert.ok(document.getElementById('toastBox').textContent.includes('뒤에 다시'), '쿨타임 안내');
  const jellyAfter2 = parseInt(document.getElementById('headerJelly').textContent.replace(/[^0-9]/g, ''), 10) || 0;
  assert.ok(jellyAfter2 <= jellyAfter + 2, `쿨타임 중 보상 없음 (${jellyAfter} → ${jellyAfter2}, 1초 수익만 증가)`);
});

// ===== 8) 라이브: 계절·테마 숲 스킨 전환 =====
test('v131 라이브 테마: 퀵 버튼 순환(벚꽃→가을→비→할로윈→기본) · 색조 변수/파티클 연동 · localStorage 저장 · 설정 탭 전환', async () => {
  await closeAnyModal();
  const nextTheme = () => document.querySelector('.vhq-theme').click();
  const vw = () => document.getElementById('worldViewport');
  const waitTheme = (id) => waitFor(() => document.documentElement.dataset.villageTheme === id && vw() && vw().dataset.villageTheme === id, 4000);

  assert.equal(document.documentElement.dataset.villageTheme, 'forest', '기본 숲');
  nextTheme(); await waitTheme('cherry');
  assert.equal(localStorage.getItem(VILLAGE_THEME_STORAGE_KEY), 'cherry', 'localStorage 저장');
  assert.ok(vw().querySelector('.vth-particle.vth-petal'), '벚꽃 꽃잎 파티클');
  assert.ok(vw().style.getPropertyValue('--th-tint-top').includes('255, 184, 212'), '벚꽃 색조 변수');
  assert.ok(vw().querySelector('.village-theme-tint'), '색조 베일');
  assert.ok(vw().style.getPropertyValue('--th-bg-filter').includes('hue-rotate'), '배경 색조 필터');
  nextTheme(); await waitTheme('autumn');
  assert.ok(vw().querySelector('.vth-particle.vth-leaf'), '가을 단풍 파티클');
  nextTheme(); await waitTheme('rainy');
  assert.ok(vw().querySelector('.vth-particle.vth-rain'), '비 빗줄기 파티클');
  nextTheme(); await waitTheme('halloween');
  assert.ok(vw().querySelector('.vth-particle.vth-ghost'), '할로윈 유령빛 파티클');
  assert.ok(document.getElementById('vhqThemeLbl').textContent.includes('할로윈'), '퀵 버튼 라벨 갱신');
  nextTheme(); await waitTheme('forest');
  assert.equal(document.getElementById('vhqThemeLbl').textContent, '기본', '한 바퀴 후 기본(짧은 라벨) 복귀');

  // 설정 탭에서 즉시 전환
  document.querySelector('.wm-board-spot').click();
  await waitFor(() => document.querySelector('.overlay-sheet.panel-album'), 4000);
  document.querySelector('.overlay-sheet.panel-album [data-action="set-album-tab"][data-tab="settings"]').click();
  await waitFor(() => document.querySelector('[data-action="set-village-theme"]'), 4000);
  const chips = [...document.querySelectorAll('[data-action="set-village-theme"]')];
  assert.equal(chips.length, 5, '설정 테마 5종 칩');
  chips.find((c) => c.dataset.villageTheme === 'autumn').click();
  await waitTheme('autumn');
  assert.equal(localStorage.getItem(VILLAGE_THEME_STORAGE_KEY), 'autumn', '설정 전환도 저장');
  // 기본 숲으로 되돌리기
  const chipsNow = [...document.querySelectorAll('[data-action="set-village-theme"]')];
  chipsNow.find((c) => c.dataset.villageTheme === 'forest').click();
  await waitTheme('forest');
  document.querySelector('#overlayRoot [data-action="close-overlay"]').click();
  await waitFor(() => !document.getElementById('overlayRoot').classList.contains('open'), 3000);
  await new Promise((r) => setTimeout(r, 250));
});

// ===== 9) 라이브: HUD 정리 · 일괄 강화 · 날씨 반응 오버레이 =====
test('v131 라이브 HUD·오버레이: 할 일·선물·테마·일괄강화·포토카드 5버튼 투명 한 줄(v135) · 겹침 0 · 일괄 강화 동작 · 날씨 반응 소품', async () => {
  await closeAnyModal();
  const left = document.getElementById('villageHudLeft');
  const quick = document.getElementById('villageHudQuick');
  assert.ok(left && quick, 'HUD 두 그룹 존재');
  const row = document.getElementById('hudQuickRow');
  assert.ok(row && row.contains(left) && row.contains(quick), 'v135: 5버튼이 헤더 아래 한 줄(#hudQuickRow)로 모임');
  // 할 일·선물 버튼 2개: 아이콘 렌더 + 배지/점 + 터치 44px+
  const lbtns = [...left.querySelectorAll('.vhud-btn')];
  assert.equal(lbtns.length, 2, '할 일·선물 버튼 2개');
  for (const b of lbtns) {
    assert.ok(b.querySelector('.nyang-ico'), '커스텀 아이콘');
    const r = rectOf(b);
    assert.ok(r.w >= 44 && r.h >= 44, '터치 44px+');
    assert.ok(r.l >= 0 && r.t >= 0, '뷰포트 안');
    assert.equal(parseFloat(getComputedStyle(b).borderTopWidth), 0, 'v135: 테두리 없는 투명 버튼');
    assert.equal(getComputedStyle(b).backgroundColor, 'rgba(0, 0, 0, 0)', 'v135: 배경 투명');
  }
  const dailyBadge = document.getElementById('hudDailyBadge');
  assert.ok(dailyBadge, '오늘의 할 일 보상 배지');
  // 테마·일괄강화·포토카드 3종 (v135: 5버튼 줄 오른쪽 3칸 · 투명 · 44px+)
  const qbtns = [...quick.querySelectorAll('.vhq-btn')];
  assert.equal(qbtns.length, 3, '퀵 버튼 3종(테마·일괄강화·포토카드)');
  for (const b of qbtns) {
    assert.ok(b.querySelector('.nyang-ico'), '퀵 버튼 커스텀 아이콘');
    const r = rectOf(b);
    assert.ok(r.w >= 44 && r.h >= 44, '퀵 버튼 터치 44px+');
    assert.ok(r.r <= window.innerWidth + 0.5 && r.b <= window.innerHeight + 0.5, '뷰포트 안');
    assert.equal(parseFloat(getComputedStyle(b).borderTopWidth), 0, 'v135: 테두리 없는 투명 버튼');
    assert.equal(getComputedStyle(b).backgroundColor, 'rgba(0, 0, 0, 0)', 'v135: 배경 투명');
  }
  // 한 줄 정렬: 다섯 버튼의 top 이 같다
  const rowBtns = [...row.querySelectorAll('.vhud-btn, .vhq-btn')];
  assert.equal(rowBtns.length, 5, '상단 5버튼');
  const t0 = rectOf(rowBtns[0]).t;
  for (const b of rowBtns) assert.ok(Math.abs(rectOf(b).t - t0) < 0.6, 'v135: 5버튼 한 줄 정렬');
  // 서로 겹침 0: 5버튼 줄 / 하단 독 / 퀵바 (v134: 요리 선반은 마을에서 사라짐)
  const rects = {
    row: rectOf(row),
    dock: rectOf(document.getElementById('bottomNavDock')),
    quickbar: rectOf(document.querySelector('.wm-house-quickbar'))
  };
  assert.equal(intersect(rects.row, rects.dock), 0, '5버튼 줄 ↔ 하단 독 겹침 0');
  if (rects.quickbar.w > 0) assert.equal(intersect(rects.row, rects.quickbar), 0, '5버튼 줄 ↔ 하우스 퀵바(쓰담·수다) 겹침 0');
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');

  // 일괄 강화 버튼: 클릭 시 토스트(성공 또는 여유 없음 안내) + 오류 없음
  document.querySelector('.vhq-upgrade').click();
  await new Promise((r) => setTimeout(r, 250));
  const upToast = document.getElementById('toastBox').textContent;
  assert.ok(upToast.includes('일괄 강화') || upToast.includes('강화할 수 있는 시설이 없어요'), '일괄 강화 결과 안내 (' + upToast + ')');

  // 포토카드 카메라 버튼 → 포토카드 모달
  document.querySelector('.vhq-photo').click();
  await waitFor(() => document.querySelector('.modal-backdrop'), 4000);
  assert.ok(document.querySelector('.modal-backdrop').textContent.length > 10, '포토카드 모달 열림');
  await closeAnyModal();

  // v134: 중복 '방으로' 퀵 버튼 제거 — 왼쪽 위 집(브랜드) 아이콘이 이미 방으로 이동
  assert.equal(document.querySelector('.vhq-door'), null, '중복 방으로 버튼 없음');

  // 날씨 반응 오버레이 — 각 산책 고양이에 우산·목도리·손랜턴 요소 존재 & 현재 날씨(밤 눈)에 맞게 표시
  const vw = document.getElementById('worldViewport');
  const cats = [...document.querySelectorAll('.world-cat-actor')];
  assert.ok(cats.length >= 1, '산책 고양이 존재');
  for (const c of cats) {
    assert.ok(c.querySelector('.cat-wx-umbrella') && c.querySelector('.cat-wx-scarf') && c.querySelector('.cat-wx-lantern'), '날씨 반응 소품 3종');
  }
  assert.equal(vw.dataset.wxActive, '1', '날씨 연출 활성');
  const cond = vw.dataset.wxCond, mood = vw.dataset.wxMood;
  const firstCat = cats[0];
  if (cond === 'rain') assert.equal(getComputedStyle(firstCat.querySelector('.cat-wx-umbrella')).display, 'block', '비 → 우산');
  if (cond === 'snow') assert.equal(getComputedStyle(firstCat.querySelector('.cat-wx-scarf')).display, 'block', '눈 → 목도리');
  if (mood === 'night') assert.equal(getComputedStyle(firstCat.querySelector('.cat-wx-lantern')).display, 'block', '밤 → 손랜턴');
  if (cond !== 'rain') assert.equal(getComputedStyle(firstCat.querySelector('.cat-wx-umbrella')).display, 'none', '비 아닐 때 우산 숨김');
  if (cond !== 'snow') assert.equal(getComputedStyle(firstCat.querySelector('.cat-wx-scarf')).display, 'none', '눈 아닐 때 목도리 숨김');
  if (mood !== 'night') assert.equal(getComputedStyle(firstCat.querySelector('.cat-wx-lantern')).display, 'none', '낮엔 랜턴 숨김');
});
