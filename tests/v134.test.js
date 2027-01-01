// 냥이네 마법의 레시피 v134 — 깔끔 HUD · 유휴 제니 모드 · 얇은 테두리 정리
//  1) 굵은 갈색 테두리(2~6px) → 1px 따뜻한 얇은 선 + 은은한 그림자 (헤더 칩·배너·배지·퀵·층 탭·방 프레임·간판)
//  2) 크기·간격·정렬 통일: 좌측 44px 배지 · 우측 44px 퀵 3종 한 줄 정렬(독 바로 위) · 수다·빈백과 겹침 0
//  3) 중복 '방으로' 퀵 버튼 삭제 · 테마 라벨은 3자 이내 짧은 이름(넘침 0, 전체 이름은 title·토스트)
//  4) 유휴 제니 모드: 4초 무입력 → 헤더·배너·배지·퀵·독·방 메뉴 크롬이 스르륵 사라짐(opacity 0.45s) · 입력 시 복귀 · 모달 중 유지
//  5) 하단 요리 선반 → 마법의 가마솥 모달 안 「요리 선반」 탭으로 이동 · 가마솥 작은 점 배지
//  6) 하늘에 떠 보이던 3×3 파스텔 LED 타일: 북쪽(노래방) 존 바닥 장식이 마을과의 280px 겹침 안에 배치돼
//     마을 상단 페더(하늘)로 비치던 좌표 오류 → 무대 데크 위(y 795)로 옮겨 겹침 밖으로
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { listVillageThemes, VILLAGE_THEMES } from '../js/villageTheme.js';
import { ZONES, VILLAGE_X, VILLAGE_Y, ZONE_OVERLAP } from '../js/zones.js';
import { DISH_SHELF_MAX, DISH_PRICES } from '../js/dishShelf.js';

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
  if (!a || !b) return 0;
  const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
  const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
  return (w > 0 && h > 0) ? w * h : 0;
}

function wake() {
  window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
}

// 버튼 안의 모든 글자가 버튼 사각형 밖으로 삐져나오지 않는지 (말줄임 ellipsis 로 잘린 경우는 통과)
function textSpillsOut(btn) {
  const br = btn.getBoundingClientRect();
  const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    if (!n.textContent.trim()) continue;
    // 모서리에 떠 있는 알림 배지(숫자)는 버튼 테두리 밖에 걸쳐 보이는 게 정상
    if (n.parentElement && n.parentElement.closest('.vhud-badge, .vhud-dot, .hud-quest-badge')) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 0.5) continue;
    if (r.left < br.left - 1 || r.right > br.right + 1 || r.top < br.top - 1 || r.bottom > br.bottom + 1) return true;
  }
  return false;
}

async function loadImage(url) {
  const img = new Image();
  img.src = url;
  await new Promise((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('image load failed: ' + url));
  });
  return img;
}

// ===== 1) 버전 · SW · 정적 불변식 =====
test('v134 버전·SW: APP_VERSION/CACHE_NAME v134 · 패치노트 1줄 · 프리캐시 무결 · v134 CSS 블록', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v134ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v140';"), 'APP_VERSION = v134');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('미니게임을 하다가 화면을 끄거나 뒤로가기를 눌러도'), 'v138 패치노트 문구');

  const sw = await (await fetch('./sw.js?cb=v134sw')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v140';"), 'CACHE_NAME = v134');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  assert.deepEqual(assets.filter((a) => !fs.existsSync('./' + a)), [], '프리캐시 누락 파일 0');

  const css = await (await fetch('./css/styles.css?cb=v134css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.equal(css.includes('feTurbulence'), false, 'feTurbulence 0건 유지 (v133)');
  assert.equal(css.includes('mix-blend-mode: soft-light'), false, 'soft-light 0건 유지 (v133)');
  assert.ok(css.includes('   v134: 깔끔 HUD · 유휴 제니 모드 · 얇은 테두리 정리'), 'v134 CSS 블록');
  const v134Css = css.slice(css.indexOf('   v134: 깔끔 HUD · 유휴 제니 모드 · 얇은 테두리 정리'));
  for (const needle of [
    '.app-header.world-header .curr-pill,', 'border: 1px solid rgba(255, 236, 205, 0.34) !important;',
    '.wm-event-banner {', 'border: 1px solid rgba(110, 82, 58, 0.30) !important;',
    '.vhud-btn {', '.vhq-btn {', '.wm-house-frame {', 'border: 1px solid rgba(110, 82, 58, 0.36) !important;',
    'outline: none !important;', '.wm-floor-tabs .floor-tab {',
    '.village-hud-quick {', 'flex-direction: row !important;',
    '.vhq-lbl {', 'text-overflow: ellipsis;',
    'body.hud-idle .app-header.world-header,', 'body.hud-idle .village-hud-left,', 'body.hud-idle .village-hud-quick,',
    'body.hud-idle .wm-top-chips,', 'body.hud-idle .hud-bottom-scrim {',
    'transition: opacity 0.45s ease !important;', 'body.hud-idle .wm-house-landmark .wm-floor-tabs,',
    '.merge-shelf-view .dish-shelf {', '.merge-subtabs {', '.wm-dish-dot {',
    '.bottom-nav.world-dock.auto-hide-nav.is-visible {'
  ]) {
    assert.ok(v134Css.includes(needle), 'v134 CSS ' + needle.slice(0, 48));
  }
  assert.equal(/backdrop-filter\s*:/.test(v134Css), false, 'v134 블록 안 backdrop-filter 0건');
  assert.equal(/blur\((?:[89]|1\d|\d\d)(?:\.\d+)?px\)/.test(v134Css), false, 'v134 블록 안 무거운 blur 0건');
});

test('v134 index.html: 중복 방으로 삭제 · 상시 요리 선반 레이어 제거 · 퀵 3종 · 테마 라벨 3자 이내 기본값', async () => {
  const html = await (await fetch('./index.html?cb=v134html')).text();
  assert.equal(html.includes('vhq-door'), false, '중복 방으로 퀵 버튼 없음');
  assert.equal(html.includes('dishShelfLayer'), false, '마을 하단 상시 요리 선반 레이어 없음');
  assert.ok(html.includes('id="villageHudQuick"'), '우측 퀵 그룹 유지');
  const quickBlock = html.slice(html.indexOf('id="villageHudQuick"'), html.indexOf('<!-- 풀스크린 2D 자유 탐색 맵 영역 -->'));
  const btns = [...quickBlock.matchAll(/class="vhq-btn ([^"]+)"/g)].map((m) => m[1]);
  // v139: 우측 그룹(#villageHudQuick)은 일괄강화·포토카드 2종 — 테마(기본)는 왼쪽 그룹(#villageHudLeft)으로 이동
  assert.deepEqual(btns, ['vhq-upgrade', 'vhq-photo'], '우측 퀵 2종(일괄강화·포토카드)');
  for (const act of ['bulk-upgrade-facilities', 'open-photo-card']) {
    assert.ok(quickBlock.includes(`data-action="${act}"`), '퀵 data-action ' + act);
  }
  const leftBlock = html.slice(html.indexOf('id="villageHudLeft"'), html.indexOf('id="villageHudQuick"'));
  for (const act of ['open-weather-guide', 'cycle-village-theme']) {
    assert.ok(leftBlock.includes(`data-action="${act}"`), '좌측 그룹 data-action ' + act);
  }
  assert.ok(leftBlock.includes('<span class="vhq-lbl" id="vhqThemeLbl">기본</span>'), '테마 라벨 짧은 이름');
  assert.ok(html.includes('class="brand-title"') && html.includes('data-action="go-home"'), '좌측 상단 집 아이콘 → 방으로 가기는 유지');
});

// ===== 2) 순수 데이터: 테마 짧은 이름 · 노래방 LED 타일 겹침 밖 배치 =====
test('v134 테마 짧은 이름: 5종 모두 1~3자 · 전체 이름은 그대로', () => {
  assert.deepEqual(listVillageThemes().map((t) => t.name), ['기본 숲', '벚꽃 분홍', '가을 황금숲', '비 오는 진녹', '할로윈 보라·호박'], '전체 이름 유지');
  assert.deepEqual(listVillageThemes().map((t) => t.short), ['기본', '벚꽃', '가을', '비', '할로윈'], '짧은 이름');
  for (const t of VILLAGE_THEMES) {
    assert.ok(typeof t.short === 'string' && t.short.length >= 1 && t.short.length <= 3, t.id + ' short 1~3자 (' + t.short + ')');
  }
});

test('v134 하늘 3×3 LED 타일 원인 수정: 노래방 존의 모든 배치 아이템이 마을 겹침(980~1260) 밖 — 바닥 장식은 무대 데크 위(y 795)', async () => {
  const karaoke = ZONES.find((z) => z.id === 'karaoke');
  assert.ok(karaoke && karaoke.dir === 'north', '북쪽 노래방 존');
  // 겹침 경계: 노래방 존 로컬 y = ZONE_HEIGHT - ZONE_OVERLAP = 980 (이 아래는 마을 상단 페더로 비친다)
  const overlapTop = karaoke.height - ZONE_OVERLAP; // 1260 - 280 = 980
  assert.equal(overlapTop, 980, '겹침 경계 980');
  const floorSlot = karaoke.decor.find((d) => d.kind === 'floor');
  const floorPro = floorSlot.options.find((o) => o.id === 'karaoke_floor_pro');
  assert.equal(floorSlot.place.y, 795, 'LED 타일 y 795 (무대 데크 위)');
  assert.ok(floorSlot.place.y < overlapTop - 100, 'LED 타일은 겹침 밖 위쪽');

  const items = [];
  for (const slot of [...karaoke.facilities, ...karaoke.decor]) {
    for (const opt of slot.options) {
      const place = opt.place ? { ...slot.place, ...opt.place } : slot.place;
      const art = opt.art || opt.img;
      const img = await loadImage('./' + art);
      const w = Math.round((place.w || 180) * (opt.artScale || 1));
      const h = w * (img.naturalHeight / img.naturalWidth);
      const bottom = place.anchor === 'center' ? place.y + h / 2 : place.y;
      items.push({ slot: slot.id, opt: opt.id, bottom: Math.round(bottom) });
    }
  }
  assert.ok(items.length >= 10, '노래방 배치 옵션 전수 (' + items.length + ')');
  for (const it of items) {
    assert.ok(it.bottom <= overlapTop - 1, `${it.slot}/${it.opt} 아래 끝 ${it.bottom} ≤ ${overlapTop - 1} (마을 겹침 밖)`);
  }
  // 마을 겹침 안(980~1260)에 놓인 노래방 아이템은 하나도 없다
  assert.deepEqual(items.filter((it) => it.bottom > overlapTop), [], '겹침 안 아이템 0');
});

// ===== 3) 라이브: 얇은 1px 테두리 · 정렬 · 라벨 넘침 0 · 겹침 0 =====
test('v134 라이브 깔끔 HUD: 1px 얇은 테두리 · 퀵 3종 44px 한 줄 정렬 · 테마 라벨 3자 이내 넘침 0 · 수다/빈백/독 겹침 0', async () => {
  await closeAnyModal();
  wake();
  await new Promise((r) => setTimeout(r, 700));
  assert.equal(document.body.classList.contains('hud-idle'), false, '입력 직후 메뉴 표시');

  // ---- 얇은 테두리 (실제 DOM) ----
  const thin = [
    ['.app-header.world-header .curr-pill', 1],
    ['.app-header.world-header .hud-icon-btn', 1],
    ['.app-header.world-header .world-dt-widget', 1],
    ['.wm-house-frame', 1],
    ['.wm-floor-tabs .floor-tab', 1],
    ['.wm-qbtn', 1],
    ['.wm-spot-label', 1],
    ['.wm-house-landmark .wm-roof-sign', 1]
  ];
  for (const [sel, px] of thin) {
    const el = document.querySelector(sel);
    assert.ok(el, sel + ' 존재');
    const cs = getComputedStyle(el);
    assert.equal(parseFloat(cs.borderTopWidth), px, `${sel} 테두리 ${px}px (${cs.borderTopWidth})`);
    assert.equal(cs.borderTopStyle, 'solid', sel + ' solid');
    assert.ok(!/rgb\(74, 46, 32\)|rgb\(51, 35, 26\)|rgb\(110, 71, 40\)/.test(cs.borderTopColor), sel + ' 진한 갈색 굵은 선 아님 (' + cs.borderTopColor + ')');
  }
  assert.equal(getComputedStyle(document.querySelector('.wm-house-frame')).outlineStyle, 'none', '방 프레임 outline 제거');
  // 이벤트 배너는 상태에 따라 없을 수 있어 같은 클래스의 임시 노드로 확인
  const bannerProbe = document.createElement('div');
  bannerProbe.className = 'wm-event-banner';
  bannerProbe.style.cssText = 'position:fixed;left:-9999px;top:0;width:220px;height:34px;';
  document.body.appendChild(bannerProbe);
  assert.equal(parseFloat(getComputedStyle(bannerProbe).borderTopWidth), 1, '이벤트 배너 1px');
  bannerProbe.remove();

  // ---- v135: 5버튼은 헤더 바로 아래 한 줄 · 배경/테두리/그림자 없는 투명 아이콘 ----
  assert.equal(document.querySelector('.vhq-door'), null, '중복 방으로 버튼 없음');
  const quick = document.getElementById('villageHudQuick');
  const leftGroup = document.getElementById('villageHudLeft');
  const row = document.getElementById('hudQuickRow');
  assert.ok(row && row.contains(leftGroup) && row.contains(quick), 'v135: 5버튼이 한 줄(#hudQuickRow)로 모임');
  const qbtns = [...quick.querySelectorAll('.vhq-btn')];
  assert.equal(qbtns.length, 2, 'v139: 우측 그룹 퀵 2종(일괄강화·포토카드)');
  const lbtns = [...leftGroup.querySelectorAll('.vhud-btn')];
  assert.equal(lbtns.length, 1, 'v138: 선물 1종 (할 일 버튼 삭제)');
  const lqbtns = [...leftGroup.querySelectorAll('.vhq-btn')];
  assert.equal(lqbtns.length, 1, 'v139: 왼쪽 그룹 테마(기본) 1종');
  const rowBtns = [...row.querySelectorAll('.vhud-btn, .vhq-btn')];
  assert.equal(rowBtns.length, 4, 'v138: 상단 4버튼');
  const rRects = rowBtns.map(rectOf);
  const headerR = rectOf(document.querySelector('.app-header.world-header'));
  const chipsEl = document.querySelector('.wm-top-chips');
  const chipsRect = chipsEl ? rectOf(chipsEl) : null;
  const bannerUp = !!(chipsRect && chipsRect.h > 0.5);
  for (const r of rRects) {
    assert.ok(r.w >= 44 && r.h >= 44, `터치 44px+ (${Math.round(r.w)}×${Math.round(r.h)})`);
    assert.ok(Math.abs(r.t - rRects[0].t) < 0.6, 'v135: 5버튼 한 줄 정렬 (top 동일)');
    assert.ok(r.t >= headerR.b - 0.5, 'v135: 헤더 아래에 위치 (header bottom ' + headerR.b.toFixed(1) + ', row top ' + r.t.toFixed(1) + ')');
    if (bannerUp) assert.ok(r.t >= chipsRect.b + 1, 'v139: 배너 바로 아래 (' + r.t.toFixed(1) + ' ≥ ' + chipsRect.b.toFixed(1) + ')');
    else assert.ok(r.t - headerR.b <= 12, 'v135: 헤더 바로 아래 (' + (r.t - headerR.b).toFixed(1) + 'px)');
    assert.ok(r.l >= 0 && r.r <= window.innerWidth + 0.5 && r.b <= window.innerHeight + 0.5, '뷰포트 안');
  }
  for (let i = 1; i < rRects.length; i++) {
    const gap = rRects[i].l - rRects[i - 1].r;
    if (i === 2) assert.ok(gap >= 40, 'v139: 좌측 2버튼 ↔ 우측 2버튼 가운데 공간 (' + gap.toFixed(1) + 'px)');
    else assert.ok(gap >= -0.2 && gap <= 4.5, 'v135: 같은 그룹 버튼 간격 0~4px (' + gap.toFixed(1) + ')');
  }
  // 중심 정렬 (모바일) — 한 덩어리로 모여 있다
  const rowR = rectOf(row);
  if (window.innerWidth < 990) {
    assert.ok(Math.abs((rowR.l + rowR.r) / 2 - window.innerWidth / 2) < 2, 'v135: 5버튼 줄 가운데 정렬');
  }
  // 모든 5버튼: 배경 투명 · 테두리 없음 · 그림자 없음
  for (const b of rowBtns) {
    const cs = getComputedStyle(b);
    assert.equal(cs.backgroundColor, 'rgba(0, 0, 0, 0)', 'v135: 배경 투명 (' + b.className + ')');
    assert.equal(cs.backgroundImage, 'none', 'v135: 배경 이미지 없음 (' + b.className + ')');
    assert.equal(parseFloat(cs.borderTopWidth), 0, 'v135: 테두리 없음 (' + b.className + ')');
    assert.equal(cs.boxShadow, 'none', 'v135: 그림자 없음 (' + b.className + ')');
    assert.ok(b.querySelector('.nyang-ico'), 'v135: 커스텀 아이콘 (' + b.className + ')');
    const lbl = b.querySelector('.vhq-lbl, .vhud-lbl');
    assert.ok(lbl && lbl.textContent.trim().length >= 1, 'v135: 짧은 라벨 (' + b.className + ')');
  }
  const qr = rowR;
  const dockR = rectOf(document.getElementById('bottomNavDock'));
  const quickbarR = rectOf(document.querySelector('.wm-house-quickbar'));
  const houseR = rectOf(document.querySelector('.wm-house-landmark'));
  const beanbag = document.querySelector('.wm-village-prop[data-prop="beanbag"]');
  const beanbagR = beanbag ? rectOf(beanbag) : null;
  assert.equal(intersect(qr, quickbarR), 0, '5버튼 줄 ↔ 쓰담·간식·꾸미기·수다 겹침 0');
  assert.equal(intersect(qr, dockR), 0, '5버튼 줄 ↔ 하단 독 겹침 0');
  for (const b of rowBtns) assert.equal(intersect(rectOf(b), houseR), 0, 'v139: 4버튼 각각 ↔ 하우스 카드 겹침 0');
  if (beanbagR) assert.equal(intersect(qr, beanbagR), 0, '5버튼 줄 ↔ 빈백 소품 겹침 0');
  assert.equal(intersect(qr, headerR), 0, '5버튼 줄 ↔ 헤더 겹침 0');
  const bannerSlot = document.querySelector('.wm-event-banner-slot');
  if (bannerSlot && bannerSlot.getBoundingClientRect().height > 0) {
    assert.equal(intersect(qr, rectOf(bannerSlot)), 0, '5버튼 줄 ↔ 이벤트 배너 겹침 0');
  }

  // ---- 테마 라벨: 짧은 이름(1~3자) + 버튼 안 넘침 0 + 전체 이름은 title/aria ----
  const themeBtn = document.querySelector('.vhq-theme');
  const lbl = document.getElementById('vhqThemeLbl');
  const expectShorts = ['기본', '벚꽃', '가을', '비', '할로윈'];
  const expectFulls = ['기본 숲', '벚꽃 분홍', '가을 황금숲', '비 오는 진녹', '할로윈 보라·호박'];
  assert.equal(lbl.textContent, '기본', '초기 테마 라벨 기본');
  for (let i = 1; i <= 5; i++) {
    const k = i % 5; // 1:벚꽃 2:가을 3:비 4:할로윈 5:기본
    themeBtn.click();
    await new Promise((r) => setTimeout(r, 140));
    assert.equal(lbl.textContent, expectShorts[k], '테마 라벨 ' + expectShorts[k]);
    assert.ok(lbl.textContent.length <= 3, '라벨 3자 이내');
    assert.ok(lbl.scrollWidth <= lbl.clientWidth + 1, '라벨 말줄임 없이 온전히 (' + lbl.textContent + ')');
    assert.ok(textSpillsOut(themeBtn) === false, '테마 버튼 글자 넘침 0 (' + lbl.textContent + ')');
    assert.ok(themeBtn.title.includes(expectFulls[k]), 'title 에 전체 이름 (' + themeBtn.title + ')');
    assert.ok(themeBtn.getAttribute('aria-label').includes(expectFulls[k]), 'aria-label 전체 이름');
    assert.ok(!themeBtn.textContent.includes('보라'), '긴 이름은 버튼에 표시되지 않음');
  }
  assert.equal(lbl.textContent, '기본', '한 바퀴 후 기본');

  // ---- HUD 버튼 전수: 글자가 버튼 밖으로 잘려 넘치지 않는다 ----
  const allBtns = [...document.querySelectorAll('.vhq-btn, .vhud-btn, .wm-qbtn, .wm-floor-tabs .floor-tab, #bottomNavDock .nav-btn, .merge-subtab')];
  assert.ok(allBtns.length >= 10, 'HUD 버튼 전수 (' + allBtns.length + ')');
  for (const b of allBtns) {
    assert.equal(textSpillsOut(b), false, '글자 넘침 0: ' + (b.textContent || '').trim().slice(0, 12));
  }
});

// ===== 4) 라이브: 유휴 제니 모드 =====
test('v134 라이브 유휴 제니 모드: 4초 무입력 → 헤더·배너·배지·퀵·독·방 메뉴가 opacity 0.45s 로 사라지고, 입력(마우스·터치·키·휠) 시 즉시 복귀', async () => {
  await closeAnyModal();
  wake();
  await new Promise((r) => setTimeout(r, 700));
  assert.equal(document.body.classList.contains('hud-idle'), false, '입력 직후 유휴 아님');
  const fadeSels = ['.app-header.world-header', '.village-hud-left', '.village-hud-quick', '.wm-top-chips', '.hud-bottom-scrim', '.wm-floor-tabs', '.wm-house-quickbar'];
  for (const sel of fadeSels) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const cs = getComputedStyle(el);
    assert.ok(parseFloat(cs.opacity) > 0.95, sel + ' 활동 중 opacity 1 (' + cs.opacity + ')');
  }
  assert.ok(parseFloat(getComputedStyle(document.getElementById('bottomNavDock')).opacity) > 0.95, '독 활동 중 opacity 1');
  // CSS 전환 규칙(opacity 0.45s ease)은 실제 클래스에도 적용된다
  assert.ok(getComputedStyle(document.querySelector('.app-header.world-header')).transition.includes('0.45s'), '헤더 opacity 0.45s 전환');
  assert.ok(getComputedStyle(document.querySelector('.village-hud-quick')).transition.includes('0.45s'), '퀵 opacity 0.45s 전환');

  // 4.6초 무입력 → 유휴
  await new Promise((r) => setTimeout(r, 4700));
  assert.equal(document.body.classList.contains('hud-idle'), true, '4초 무입력 → body.hud-idle');
  await new Promise((r) => setTimeout(r, 650)); // 0.45s 페이드 완료 후
  for (const sel of fadeSels) {
    const el = document.querySelector(sel);
    if (!el) continue;
    assert.ok(parseFloat(getComputedStyle(el).opacity) < 0.05, sel + ' 유휴 시 opacity 0 (' + getComputedStyle(el).opacity + ')');
  }
  const dock = document.getElementById('bottomNavDock');
  assert.ok(parseFloat(getComputedStyle(dock).opacity) < 0.05, '유휴 시 하단 독 opacity 0 (' + getComputedStyle(dock).opacity + ')');
  assert.equal(dock.classList.contains('is-visible'), false, '유휴 시 독 is-visible 해제');
  // 유휴 중에는 HUD 가 클릭을 가로채지 않는다 (화면 가운데의 우측 퀵 지점은 월드가 받음)
  const qb = rectOf(document.querySelector('.vhq-btn'));
  const hit = document.elementFromPoint(qb.l + qb.w / 2, qb.t + qb.h / 2);
  assert.ok(!hit || !hit.closest('#villageHudQuick'), '유휴 중 퀵 버튼은 클릭 통과 (' + (hit ? hit.className : 'null') + ')');
  const hb = rectOf(document.querySelector('.vhud-btn'));
  const hit2 = document.elementFromPoint(hb.l + hb.w / 2, hb.t + hb.h / 2);
  assert.ok(!hit2 || !hit2.closest('#villageHudLeft'), '유휴 중 좌측 배지 클릭 통과');

  // 마우스 이동만으로도 즉시 복귀
  window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }));
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(document.body.classList.contains('hud-idle'), false, 'pointermove → 즉시 복귀');
  await new Promise((r) => setTimeout(r, 600));
  assert.ok(parseFloat(getComputedStyle(document.querySelector('.app-header.world-header')).opacity) > 0.95, '복귀 후 헤더 opacity 1');
  assert.ok(parseFloat(getComputedStyle(dock).opacity) > 0.95, '복귀 후 독 opacity 1');
  assert.equal(dock.classList.contains('is-visible'), true, '복귀 후 독 is-visible');

  // 다시 유휴 → 터치(touchstart)로 복귀
  await new Promise((r) => setTimeout(r, 4700));
  assert.equal(document.body.classList.contains('hud-idle'), true, '두 번째 유휴');
  window.dispatchEvent(new Event('touchstart', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(document.body.classList.contains('hud-idle'), false, 'touchstart → 즉시 복귀');

  // 다시 유휴 → 키보드(keydown)로 복귀
  await new Promise((r) => setTimeout(r, 4700));
  assert.equal(document.body.classList.contains('hud-idle'), true, '세 번째 유휴');
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(document.body.classList.contains('hud-idle'), false, 'keydown → 즉시 복귀');

  // 다시 유휴 → 휠(wheel)로 복귀
  await new Promise((r) => setTimeout(r, 4700));
  assert.equal(document.body.classList.contains('hud-idle'), true, '네 번째 유휴');
  window.dispatchEvent(new WheelEvent('wheel', { deltaY: 10, bubbles: true }));
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(document.body.classList.contains('hud-idle'), false, 'wheel → 즉시 복귀');
  await new Promise((r) => setTimeout(r, 300));
});

test('v134 라이브 유휴 제외: 모달/오버레이가 열려 있으면 4.5초가 지나도 메뉴가 숨지 않는다 · 닫으면 다시 유휴', async () => {
  await closeAnyModal();
  wake();
  await new Promise((r) => setTimeout(r, 400));
  // 오늘의 할 일 패널(오버레이) 열기 — 헤더 클립보드 버튼
  document.querySelector('.app-header.world-header .hud-icon-btn').click();
  await waitFor(() => document.getElementById('overlayRoot').classList.contains('open') && document.querySelector('.overlay-sheet.panel-album'), 4000);
  await new Promise((r) => setTimeout(r, 4700));
  assert.ok(document.querySelector('.overlay-sheet.panel-album'), '오버레이 패널 열림 유지');
  assert.equal(document.body.classList.contains('hud-idle'), false, '오버레이가 열려 있으면 유휴 숨김 없음');
  assert.ok(parseFloat(getComputedStyle(document.querySelector('.village-hud-quick')).opacity) > 0.95, '오버레이 중 퀵 버튼 그대로');
  await closeAnyModal();
  await waitFor(() => !document.getElementById('overlayRoot').classList.contains('open'), 3000);
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(document.getElementById('overlayRoot').classList.contains('open'), false, '오버레이 닫힘');
  // 모달(.modal-backdrop)이 열려 있는 동안에도 숨지 않는다 — 포토카드 모달로 확인
  document.querySelector('.vhq-photo').click();
  await waitFor(() => document.querySelector('.modal-backdrop'), 4000);
  await new Promise((r) => setTimeout(r, 4700));
  assert.ok(document.querySelector('.modal-backdrop'), '수다/포토카드 모달 열림 유지');
  assert.equal(document.body.classList.contains('hud-idle'), false, '모달이 열려 있으면 유휴 숨김 없음');
  await closeAnyModal();
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(document.querySelector('.modal-backdrop'), null, '모달 닫힘');
  // 모달 닫힘 뒤 4.6초 지나면 다시 유휴로
  await new Promise((r) => setTimeout(r, 4800));
  assert.equal(document.body.classList.contains('hud-idle'), true, '모달 닫힌 뒤 무입력 → 유휴');
  wake();
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(document.body.classList.contains('hud-idle'), false, '입력으로 복귀');
});

// ===== 5) 라이브: 요리 선반은 가마솥 모달 안 · 가마솥 점 배지 =====
test('v134 라이브 가마솥 요리 선반: 마을 화면엔 선반 없음 · 가마솥 모달 「요리 선반」 탭에 8칸+모두 판매 · 가마솥 점 배지 · 합치기 탭 한 화면 수납 유지', async () => {
  await closeAnyModal();
  wake();
  // 마을: 선반 없음
  assert.equal(document.getElementById('dishShelfLayer'), null, '마을 하단 상시 선반 레이어 없음');
  assert.equal(document.getElementById('dishShelf'), null, '마을 화면 선반 없음');
  const badge = document.getElementById('wmDishBadge');
  assert.ok(badge, '가마솥 랜드마크 위 요리 점 배지');
  const dishCount = await (async () => {
    // 기본 세이브: 선반에 요리 4접시
    return badge.querySelector('.wm-dish-dot-n').textContent;
  })();
  const n0 = Number(dishCount);
  assert.ok(n0 >= 0, '배지 숫자 표시 (' + dishCount + ')');
  assert.equal(badge.hidden, n0 <= 0, '요리가 있으면 점 배지 표시 · 없으면 숨김');

  document.querySelector('.wm-cauldron-spot').click();
  await waitFor(() => document.querySelector('.overlay-sheet.panel-merge .view-merge'), 4000);
  await new Promise((r) => setTimeout(r, 200));
  // 한 화면 수납(스크롤 없음) 유지 + 하위 탭 2개
  const body = document.getElementById('overlayScrollBody');
  assert.ok(body.scrollHeight <= body.clientHeight + 1, '요리 합치기 탭 한 화면 수납 (' + body.scrollHeight + ' ≤ ' + body.clientHeight + ')');
  assert.equal(document.querySelectorAll('.merge-subtab').length, 2, '하위 탭 2개');
  assert.ok(document.querySelector('.view-merge .merge-grid'), '기본은 요리 합치기 보드');

  // 요리 선반 탭
  document.querySelector('[data-action="set-merge-tab"][data-tab="shelf"]').click();
  await waitFor(() => document.querySelector('#mergeDishShelfSlot #dishShelf'), 4000);
  const shelf = document.getElementById('dishShelf');
  assert.equal(shelf.querySelectorAll('.dish-slot').length, DISH_SHELF_MAX, '8칸 선반');
  assert.ok(shelf.querySelector('.dish-sell-all'), '모두 판매 버튼');
  assert.ok(shelf.textContent.includes('모두 판매'), '모두 판매 라벨');
  const sheetR = rectOf(document.querySelector('.overlay-sheet.panel-merge'));
  const sr = rectOf(shelf);
  assert.ok(sr.l >= sheetR.l - 1 && sr.r <= sheetR.r + 1 && sr.b <= window.innerHeight, '선반이 모달 안·뷰포트 안');
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');
  // 판매 → 숫자 감소 · 토스트 · 배지 갱신
  const filled = shelf.querySelector('.dish-slot.is-filled');
  if (filled) {
    const before = Number(shelf.dataset.dishCount);
    filled.click();
    await new Promise((r) => setTimeout(r, 250));
    const after = Number(document.getElementById('dishShelf').dataset.dishCount);
    assert.equal(after, before - 1, '접시 하나 판매 후 -1');
    assert.ok(document.getElementById('toastBox').textContent.includes('판매'), '판매 토스트');
    assert.equal(document.getElementById('wmDishBadge').querySelector('.wm-dish-dot-n').textContent, String(after), '가마솥 점 배지 숫자 동기');
    // 모두 판매
    document.querySelector('#dishShelf .dish-sell-all').click();
    await new Promise((r) => setTimeout(r, 250));
    assert.equal(Number(document.getElementById('dishShelf').dataset.dishCount), 0, '모두 판매 후 빈 선반');
    assert.equal(document.getElementById('wmDishBadge').hidden, true, '선반 비면 점 배지 숨김');
  }
  // 합치기 탭 복귀 후 닫기
  document.querySelector('[data-action="set-merge-tab"][data-tab="merge"]').click();
  await waitFor(() => document.querySelector('.view-merge .merge-grid'), 4000);
  document.querySelector('#overlayRoot [data-action="close-overlay"]').click();
  await waitFor(() => !document.getElementById('overlayRoot').classList.contains('open'), 3000);
  await new Promise((r) => setTimeout(r, 250));
  assert.equal(document.body.classList.contains('panel-merge-open'), false, '가마솥 닫힘');
});
