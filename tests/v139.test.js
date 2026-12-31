// 냥이네 마법의 레시피 v139 — ✨ 상단 레이아웃: 깜짝 이벤트 배너를 위로 · 4버튼은 좌우 2+2 · 배경화면에서만/유휴 시 숨김
//  1) 깜짝 이벤트 배너(.wm-top-chips)를 최상단 헤더 바로 아래(기존 4버튼 줄 자리)로 올린다
//  2) #hudQuickRow 의 4버튼을 왼쪽 상단 2개(선물·기본) / 오른쪽 상단 2개(일괄강화·포토카드)로 나눠 가운데를 비운다
//     · 배너가 있으면 배너 바로 아래, 없으면 헤더 바로 아래
//  3) 마을 배경화면에서만 표시(모달·기능 시트·드로어 열림 → display:none) · 4초 가만히 있으면 opacity 0 → 입력 시 복귀
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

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
  for (let i = 0; i < 12; i++) {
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

// 지금 이 순간 화면에 "실제로 보이는" #hudQuickRow 의 사각형 (숨김·투명·클릭불가는 null)
function visibleRowRect() {
  const row = document.getElementById('hudQuickRow');
  if (!row) return null;
  const cs = getComputedStyle(row);
  if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return null;
  const r = rectOf(row);
  return (r.w > 0 && r.h > 0) ? r : null;
}

const BANNER_HTML = '<button type="button" class="wm-event-banner"><span class="wm-eb-ico"><span class="nyang-ico">✨</span></span><span class="wm-eb-main">실험실 깜짝 이벤트</span><span class="wm-eb-sub">반짝 요정 연구원의 방문</span><span class="wm-eb-time">06:56</span><span class="wm-eb-go">›</span></button>';

// 실제 배너 슬롯에 배너를 끼워 넣고 resize 로 syncHudTopLayout 을 깨운다 (이미 배너가 있으면 그대로)
async function ensureRealBanner() {
  const slot = document.getElementById('wmEventBannerSlot');
  assert.ok(slot, '#wmEventBannerSlot 존재');
  let injected = false;
  if (slot.getBoundingClientRect().height < 0.5) {
    slot.innerHTML = BANNER_HTML;
    window.dispatchEvent(new Event('resize'));
    injected = true;
    await new Promise((r) => setTimeout(r, 260));
  }
  return injected;
}
async function clearRealBanner(injected) {
  if (!injected) return;
  const slot = document.getElementById('wmEventBannerSlot');
  if (slot) slot.innerHTML = '';
  window.dispatchEvent(new Event('resize'));
  await new Promise((r) => setTimeout(r, 220));
}

// ===== 1) 버전 · SW · CSS · 프리캐시 · 레이어 계약 (정적) =====
test('v139 버전·SW·CSS: APP_VERSION/CACHE_NAME v139 · 패치노트 1줄 · 프리캐시 무결 · v139 CSS 블록 · v136 레이어 계약 유지', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v139ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v139';"), 'APP_VERSION = v139');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('상단 레이아웃을 정리했어요'), 'v139 패치노트 문구');
  assert.ok(appSrc.includes('스르륵 사라졌다가'), 'v139 패치노트에 유휴 숨김 안내');
  assert.ok(appSrc.includes('function syncHudTopLayout'), 'v139 syncHudTopLayout 존재');
  assert.ok((appSrc.match(/syncHudTopLayout\(\)/g) || []).length >= 4, 'syncHudTopLayout 호출처(정의·renderWorld·이벤트 배너 변경·로드/리사이즈) 존재');
  const rwIdx = appSrc.indexOf('function renderWorld()');
  assert.ok(rwIdx > 0 && appSrc.slice(rwIdx, rwIdx + 4000).includes('syncHudTopLayout()'), 'renderWorld 끝에서 syncHudTopLayout 호출');
  const seIdx = appSrc.indexOf('function syncZoneEventUI(');
  assert.ok(seIdx > 0 && appSrc.slice(seIdx, seIdx + 2500).includes('syncHudTopLayout()'), '이벤트 배너가 바뀔 때 syncHudTopLayout 호출');

  const sw = await (await fetch('./sw.js?cb=v139sw')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v139';"), 'CACHE_NAME = v139');
  const assets = [...sw.matchAll(/\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  assert.deepEqual(assets.filter((a) => !fs.existsSync('./' + a)), [], '프리캐시 누락 파일 0');

  const css = await (await fetch('./css/styles.css?cb=v139css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.equal(css.includes('feTurbulence'), false, 'feTurbulence 0건 유지 (v133)');
  const V139_HEAD = '   v139: 상단 레이아웃 — 깜짝 이벤트 배너를 위로 · 4버튼은 좌우 2+2 · 배경화면에서만/유휴 시 숨김';
  assert.ok(css.includes(V139_HEAD), 'v139 CSS 블록');
  const v139Css = css.slice(css.indexOf(V139_HEAD));
  for (const needle of [
    '--v139-hud-bottom: 60px;', '--v139-banner-space: 0px;',
    '.wm-top-chips {', 'top: calc(var(--v139-hud-bottom, 60px) + 6px) !important;',
    '.hud-quick-row {', 'position: fixed !important;',
    'top: calc(var(--v139-hud-bottom, 60px) + 6px + var(--v139-banner-space, 0px)) !important;',
    'left: 0 !important;', 'right: 0 !important;', 'justify-content: space-between !important;',
    '.hud-quick-row .village-hud-left,', '.hud-quick-row .village-hud-quick {',
    'body.ui-perf-paused .hud-quick-row,', 'body.overlay-panel-open .hud-quick-row,',
    'body.room-split-open .hud-quick-row,', 'body.is-playing-arcade .hud-quick-row {', 'display: none !important;',
    'body.hud-idle .hud-quick-row {', 'opacity: 0 !important;', 'pointer-events: none !important;',
    'body.hud-idle .hud-quick-row * {'
  ]) assert.ok(v139Css.includes(needle), 'v139 CSS ' + needle);
  assert.equal(/backdrop-filter\s*:/.test(v139Css), false, 'v139 블록 안 blur 선언 0건');
  assert.ok(v139Css.includes('env(safe-area-inset-left, 0px)') && v139Css.includes('env(safe-area-inset-right, 0px)'), 'v139 좌우 safe-area 여백');

  // v138 불변식: z-index 42 · ui-perf-paused 숨김 유지
  assert.ok(css.includes('body.ui-perf-paused .hud-quick-row {'), 'v138 ui-perf-paused 숨김 규칙 유지');
  // v136 레이어 계약 토큰 불변 (날씨 3~5 < 스크림 43 < 드로어 44 < 시트 46 < 모달 120 < 헤더 130 < 토스트 140)
  for (const tok of ['--z-weather-world: 3', '--z-weather-theme: 4', '--z-weather-room: 5', '--z-hud-bottom-scrim: 43', '--z-drawer: 44', '--z-overlay-sheet: 46', '--z-modal: 120', '--z-header: 130', '--z-toast: 140']) {
    assert.ok(css.includes(tok), 'v136 토큰 ' + tok);
  }
  assert.ok(css.includes('.overlay-sheet-layer { z-index: var(--z-overlay-sheet); }'), 'v136 기능 시트 z46 규칙 유지');
  assert.ok(css.includes('.modal-root { z-index: var(--z-modal); }'), 'v136 모달 z120 규칙 유지');
  assert.ok(css.includes('.app-header.world-header { z-index: var(--z-header); }'), 'v136 헤더 z130 규칙 유지');
});

// ===== 2) index.html 구조 계약 =====
test('v139 index.html: #hudQuickRow 안 2+2 좌우 그룹 — 왼쪽 #villageHudLeft(선물·기본) / 오른쪽 #villageHudQuick(일괄강화·포토카드) · 최상단 헤더 할 일 유지', async () => {
  const html = await (await fetch('./index.html?cb=v139html')).text();
  const headerStart = html.indexOf('<header class="app-header world-header">');
  const headerEnd = html.indexOf('</header>', headerStart);
  assert.ok(headerStart > 0 && headerEnd > headerStart, '헤더 블록');
  const headerHtml = html.slice(headerStart, headerEnd + '</header>'.length);
  assert.ok(headerHtml.includes('class="hud-icon-btn" data-action="open-daily-quests"'), '최상단 헤더 할 일 버튼 유지');
  assert.ok(headerHtml.includes('id="headerQuestBadge"'), '최상단 헤더 할 일 배지 유지');

  const rowStart = html.indexOf('id="hudQuickRow"', headerEnd);
  assert.ok(rowStart > 0, '#hudQuickRow 존재');
  const rowBlock = html.slice(rowStart, html.indexOf('<!-- 풀스크린 2D 자유 탐색 맵 영역 -->'));
  const leftIdx = rowBlock.indexOf('id="villageHudLeft"');
  const rightIdx = rowBlock.indexOf('id="villageHudQuick"');
  assert.ok(leftIdx > 0 && rightIdx > leftIdx, '왼쪽 그룹 다음 오른쪽 그룹');
  const leftBlock = rowBlock.slice(leftIdx, rightIdx);
  const rightBlock = rowBlock.slice(rightIdx);

  const leftActs = [...leftBlock.matchAll(/data-action="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(leftActs, ['open-weather-guide', 'cycle-village-theme'], 'v139: 왼쪽 그룹 = 선물·기본(테마)');
  const rightActs = [...rightBlock.matchAll(/data-action="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(rightActs, ['bulk-upgrade-facilities', 'open-photo-card'], 'v139: 오른쪽 그룹 = 일괄강화·포토카드');
  assert.ok(leftBlock.includes('<span class="vhud-lbl">선물</span>'), '선물 라벨');
  assert.ok(leftBlock.includes('<span class="vhq-lbl" id="vhqThemeLbl">기본</span>'), '기본(테마) 라벨');
  assert.ok(rightBlock.includes('<span class="vhq-lbl">일괄강화</span>'), '일괄강화 라벨');
  assert.ok(rightBlock.includes('<span class="vhq-lbl">포토카드</span>'), '포토카드 라벨');
  assert.equal(rowBlock.includes('data-action="open-daily-quests"'), false, 'v138: 퀵 줄에 중복 할 일 버튼 없음');
  assert.equal(rowBlock.includes('hudDailyBadge'), false, 'v138: 퀵 줄 할 일 배지 없음');
  // v139: 4버튼 줄은 헤더 바로 뒤의 고정 레이어(헤더의 넘침을 건드리지 않는다)
  assert.ok(!headerHtml.includes('id="hudQuickRow"'), 'v139: 4버튼 줄은 헤더 밖 고정 레이어');
  assert.ok(/<\/header>\s*(<!--[^>]*-->\s*)*<div class="hud-quick-row" id="hudQuickRow"/.test(html), 'v139: #hudQuickRow 가 헤더 바로 뒤');
});

// ===== 3) 라이브: 배너가 위 · 좌2/우2 분리 · 가운데 공간 · 겹침 0 =====
test('v139 라이브: 깜짝 이벤트 배너가 헤더 바로 아래(4버튼 줄 위) · 좌측 2개(선물·기본)/우측 2개(일괄강화·포토카드) 분리 · 가운데 공간 · 겹침 0px²', async () => {
  await closeAnyModal();
  wake();
  await new Promise((r) => setTimeout(r, 600));
  assert.equal(document.body.classList.contains('hud-idle'), false, '입력 직후 메뉴 표시');

  const header = document.querySelector('.app-header.world-header');
  const row = document.getElementById('hudQuickRow');
  const left = document.getElementById('villageHudLeft');
  const right = document.getElementById('villageHudQuick');
  assert.ok(header && row && left && right, '헤더·줄·좌/우 그룹 존재');
  assert.ok(row.parentElement && row.parentElement.classList.contains('app-shell'), 'v139: #hudQuickRow 는 app-shell 의 고정 레이어 (헤더 바로 뒤)');
  assert.ok(row.contains(left) && row.contains(right), 'v139: 두 그룹 모두 #hudQuickRow 안');
  assert.equal(getComputedStyle(row).zIndex, '42', 'v139: #hudQuickRow z-index 42 유지 (스크림 43·시트 46·모달 120 아래)');
  assert.ok(Number(getComputedStyle(row).zIndex) < Number(getComputedStyle(document.querySelector('.hud-bottom-scrim')).zIndex), 'z42 < 하단 스크림 43');

  const injected = await ensureRealBanner();
  try {
    const banner = document.querySelector('#wmEventBannerSlot .wm-event-banner');
    assert.ok(banner, '깜짝 이벤트 배너 표시');
    const headerR = rectOf(header);
    const bannerR = rectOf(banner);
    assert.ok(bannerR.w > 200 && bannerR.h > 20, '배너 실제로 보임 (' + Math.round(bannerR.w) + '×' + Math.round(bannerR.h) + ')');

    const btns = [...row.querySelectorAll('.vhud-btn, .vhq-btn')];
    assert.equal(btns.length, 4, '4버튼');
    const labels = btns.map((b) => (b.querySelector('.vhud-lbl, .vhq-lbl') || {}).textContent);
    assert.deepEqual(labels, ['선물', '기본', '일괄강화', '포토카드'], '4버튼 라벨 순서');
    const leftBtns = [...left.querySelectorAll('.vhud-btn, .vhq-btn')];
    const rightBtns = [...right.querySelectorAll('.vhud-btn, .vhq-btn')];
    assert.deepEqual(leftBtns.map((b) => (b.querySelector('.vhud-lbl, .vhq-lbl') || {}).textContent), ['선물', '기본'], '왼쪽 2개 = 선물·기본');
    assert.deepEqual(rightBtns.map((b) => (b.querySelector('.vhud-lbl, .vhq-lbl') || {}).textContent), ['일괄강화', '포토카드'], '오른쪽 2개 = 일괄강화·포토카드');

    const rects = btns.map(rectOf);
    const leftR = rectOf(left), rightR = rectOf(right);
    // (1) 배너가 4버튼 줄 위 — 헤더 바로 아래, 4버튼 줄은 배너 바로 아래
    assert.ok(bannerR.t >= headerR.b - 0.5 && bannerR.t - headerR.b <= 12, '배너는 헤더 바로 아래 (' + bannerR.t.toFixed(1) + ' vs header ' + headerR.b.toFixed(1) + ')');
    assert.ok(bannerR.b <= Math.min(...rects.map((r) => r.t)) + 0.5, 'v139: 배너 bottom < 4버튼 top (banner ' + bannerR.b.toFixed(1) + ' < row ' + rects[0].t.toFixed(1) + ')');
    assert.ok(rects[0].t - bannerR.b <= 10, '4버튼 줄은 배너 바로 아래 (' + (rects[0].t - bannerR.b).toFixed(1) + 'px)');
    assert.equal(intersect(rectOf(row), bannerR), 0, '4버튼 줄 ↔ 배너 겹침 0px²');
    assert.equal(intersect(rectOf(row), headerR), 0, '4버튼 줄 ↔ 헤더 겹침 0px²');

    // (2) 좌측 2개 / 우측 2개 분리 + 가운데 공간
    assert.ok(Math.abs(leftR.t - rightR.t) < 0.6, '좌우 그룹 같은 줄');
    assert.ok(leftR.r < window.innerWidth / 2, '왼쪽 그룹은 화면 왼쪽 절반 (' + Math.round(leftR.r) + ' < ' + window.innerWidth / 2 + ')');
    assert.ok(rightR.l > window.innerWidth / 2, '오른쪽 그룹은 화면 오른쪽 절반 (' + Math.round(rightR.l) + ' > ' + window.innerWidth / 2 + ')');
    const centerGap = rightR.l - leftR.r;
    assert.ok(centerGap >= 100, 'v139: 가운데 공간 확보 (' + centerGap.toFixed(1) + 'px ≥ 100)');
    assert.ok(centerGap > 2 * 46, '가운데 공간 > 버튼 2개 폭 (' + centerGap.toFixed(1) + ')');
    // 좌측은 왼쪽 상단 쪽(첫 버튼이 화면 왼쪽 가장자리 6~12px), 우측은 오른쪽 상단 쪽(마지막 버튼이 오른쪽 가장자리 6~12px)
    assert.ok(rects[0].l >= 0 && rects[0].l <= 14, '왼쪽 첫 버튼이 왼쪽 가장자리 (' + rects[0].l.toFixed(1) + 'px)');
    assert.ok(window.innerWidth - rects[3].r >= 0 && window.innerWidth - rects[3].r <= 14, '오른쪽 끝 버튼이 오른쪽 가장자리 (' + (window.innerWidth - rects[3].r).toFixed(1) + 'px)');
    for (let i = 0; i < 4; i++) {
      const r = rects[i];
      assert.ok(r.w >= 44 && r.h >= 44, '터치 44px+ (' + Math.round(r.w) + '×' + Math.round(r.h) + ')');
      assert.ok(Math.abs(r.t - rects[0].t) < 0.6, '한 줄 정렬 (top 동일)');
      assert.ok(r.l >= 0 && r.r <= window.innerWidth + 0.5 && r.b <= window.innerHeight + 0.5, '뷰포트 안');
      assert.ok(r.r <= leftR.r + 0.5 || r.l >= rightR.l - 0.5, '버튼이 좌/우 그룹 안');
    }
    // 같은 그룹 간격 2px 내외 · 서로 겹침 0
    for (const grp of [leftBtns.map(rectOf), rightBtns.map(rectOf)]) {
      const gap = grp[1].l - grp[0].r;
      assert.ok(gap >= -0.2 && gap <= 4.5, '같은 그룹 버튼 간격 0~4px (' + gap.toFixed(1) + ')');
      assert.equal(intersect(grp[0], grp[1]), 0, '같은 그룹 버튼끼리 겹침 0px²');
    }
    assert.equal(intersect(leftR, rightR), 0, '좌측 그룹 ↔ 우측 그룹 겹침 0px²');

    // 투명 아이콘 스타일 유지 — 배경 박스 없음 · 44px+ · 커스텀 아이콘
    for (const b of btns) {
      const cs = getComputedStyle(b);
      assert.equal(cs.backgroundColor, 'rgba(0, 0, 0, 0)', '배경 투명 (' + b.className + ')');
      assert.equal(cs.backgroundImage, 'none', '배경 이미지 없음 (' + b.className + ')');
      assert.equal(parseFloat(cs.borderTopWidth), 0, '테두리 없음 (' + b.className + ')');
      assert.equal(cs.boxShadow, 'none', '그림자 없음 (' + b.className + ')');
      assert.ok(b.querySelector('.nyang-ico'), '커스텀 아이콘 (' + b.className + ')');
    }

    // (3) 다른 요소와 겹침 0px² — 배너 · 방 카드 · 방 퀵바 · 하단 독
    const houseR = rectOf(document.querySelector('.wm-house-landmark'));
    const quickbarEl = document.querySelector('.wm-house-quickbar');
    const quickbarR = quickbarEl ? rectOf(quickbarEl) : null;
    const dockR = rectOf(document.getElementById('bottomNavDock'));
    for (const b of btns) {
      const r = rectOf(b);
      assert.equal(intersect(r, bannerR), 0, '버튼 ↔ 배너 겹침 0px² (' + b.textContent.trim() + ')');
      assert.equal(intersect(r, headerR), 0, '버튼 ↔ 헤더 겹침 0px² (' + b.textContent.trim() + ')');
      assert.equal(intersect(r, houseR), 0, '버튼 ↔ 방 카드 겹침 0px² (' + b.textContent.trim() + ')');
      if (quickbarR) assert.equal(intersect(r, quickbarR), 0, '버튼 ↔ 방 퀵바 겹침 0px² (' + b.textContent.trim() + ')');
      assert.equal(intersect(r, dockR), 0, '버튼 ↔ 하단 독 겹침 0px² (' + b.textContent.trim() + ')');
    }
    assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');
    // 가운데 공간은 클릭을 막지 않는다 (줄 자체는 pointer-events:none)
    const midX = (leftR.r + rightR.l) / 2, midY = rects[0].t + rects[0].h / 2;
    const midHit = document.elementFromPoint(midX, midY);
    assert.ok(!midHit || !midHit.closest('#hudQuickRow'), 'v139: 가운데 빈 공간은 클릭 통과');
    // 버튼은 클릭 가능
    for (const b of btns) {
      const r = rectOf(b);
      const hit = document.elementFromPoint(r.l + r.w / 2, r.t + r.h / 2);
      assert.ok(hit && (hit === b || b.contains(hit)), '버튼 클릭 가능: ' + b.textContent.trim());
    }
    // 테마 버튼 클릭 → 라벨 변경
    const themeBtn = left.querySelector('.vhq-theme');
    const themeLbl = document.getElementById('vhqThemeLbl');
    const t0 = themeLbl.textContent;
    themeBtn.click();
    await new Promise((r) => setTimeout(r, 250));
    assert.notEqual(themeLbl.textContent, t0, '테마 버튼 클릭 → 라벨 변경 (' + t0 + ' → ' + themeLbl.textContent + ')');
    for (let i = 0; i < 6 && themeLbl.textContent !== t0; i++) { themeBtn.click(); await new Promise((r) => setTimeout(r, 220)); }
  } finally {
    await clearRealBanner(injected);
  }

  // 배너가 없을 때도 4버튼 줄은 헤더 바로 아래에 깔끔하게 (아래로 어색하게 내려오지 않음)
  const headerR2 = rectOf(header);
  const rowR2 = rectOf(row);
  const btns2 = [...row.querySelectorAll('.vhud-btn, .vhq-btn')].map(rectOf);
  assert.ok(btns2[0].t >= headerR2.b - 0.5 && btns2[0].t - headerR2.b <= 12, 'v139: 배너 없을 때 4버튼 줄은 헤더 바로 아래 (' + (btns2[0].t - headerR2.b).toFixed(1) + 'px)');
  assert.equal(intersect(rowR2, rectOf(document.querySelector('.wm-top-chips'))), 0, '배너 없을 때 줄 ↔ 배너 트랙 겹침 0');
});

// ===== 4) 라이브: 배경화면에서만 · 모달/시트 열림 → 완전 숨김 · 유휴(4초+) → 스르륵 숨김 → 입력 시 복귀 =====
test('v139 라이브: 모달·기능 시트 열림 시 4버튼 완전 숨김(겹침 0) · 마을에서 4초 가만히 있으면 opacity 0 + 클릭 통과 → 터치/이동 후 즉시 재표시', async () => {
  await closeAnyModal();
  wake();
  await new Promise((r) => setTimeout(r, 600));
  const row = document.getElementById('hudQuickRow');
  const left = document.getElementById('villageHudLeft');
  const right = document.getElementById('villageHudQuick');
  const btns = [...row.querySelectorAll('.vhud-btn, .vhq-btn')];
  assert.equal(getComputedStyle(row).display, 'flex', '마을 배경화면: 4버튼 줄 표시');
  assert.ok(parseFloat(getComputedStyle(row).opacity) > 0.95, '마을: opacity 1');
  assert.equal(getComputedStyle(left).pointerEvents, 'none', '그룹 자체는 클릭 통과(버튼만 클릭)');
  for (const b of btns) assert.equal(getComputedStyle(b).pointerEvents, 'auto', '버튼은 클릭 가능: ' + b.textContent.trim());

  // ---- 1) 시설 강화 모달 (오늘의 할 일 → 시설 강화) ----
  const headerBtn = document.querySelector('.app-header .hud-icon-btn[data-action="open-daily-quests"]');
  headerBtn.click();
  await waitFor(() => document.getElementById('overlayRoot').classList.contains('open'), 5000);
  // 기능 시트(오늘의 할 일) 열림 → 4버튼 숨김
  await waitFor(() => document.body.classList.contains('ui-perf-paused'), 3000);
  assert.equal(getComputedStyle(row).display, 'none', 'v139: 기능 시트 열림 → #hudQuickRow display none');
  assert.equal(visibleRowRect(), null, 'v139: 기능 시트 열림 → 4버튼 안 보임');
  const entry = document.querySelector('#overlayRoot [data-action="open-facility-upgrade"]');
  assert.ok(entry, '시설 강화 입구');
  entry.click();
  await waitFor(() => document.querySelector('[data-facility-modal]'), 5000);
  await new Promise((r) => setTimeout(r, 300));
  const facTitle = document.querySelector('#modalRoot .modal-top-badge');
  const facCard = document.querySelector('#modalRoot .modal-card');
  assert.ok(facTitle && facTitle.textContent.includes('시설 강화'), '시설 강화 모달 제목');
  assert.equal(getComputedStyle(row).display, 'none', 'v139: 시설 강화 모달 열림 → 4버튼 display none');
  assert.equal(visibleRowRect(), null, 'v139: 시설 강화 모달 열림 → 4버튼 안 보임');
  assert.equal(intersect(visibleRowRect(), rectOf(facTitle)), 0, '시설 강화 제목 ↔ 4버튼 겹침 0px²');
  assert.equal(intersect(visibleRowRect(), rectOf(facCard)), 0, '시설 강화 카드 ↔ 4버튼 겹침 0px²');
  await closeAnyModal();
  await waitFor(() => !document.body.classList.contains('ui-perf-paused'), 4000);
  await waitFor(() => getComputedStyle(row).display === 'flex', 4000);
  wake();
  await new Promise((r) => setTimeout(r, 350));
  assert.ok(visibleRowRect(), '모달 닫힘 → 4버튼 줄 복귀');

  // ---- 2) 마법의 가마솥 기능 시트 ----
  const cauldronBtn = document.querySelector('[data-action="open-world-panel"][data-panel="merge"]');
  assert.ok(cauldronBtn, '마법의 가마솥 버튼');
  cauldronBtn.click();
  await waitFor(() => document.querySelector('.overlay-sheet.panel-merge') && document.getElementById('overlayRoot').classList.contains('open'), 5000);
  await waitFor(() => document.body.classList.contains('ui-perf-paused'), 3000);
  const sheetTitle = document.querySelector('.overlay-sheet.panel-merge .osh-title');
  const sheetR = rectOf(document.querySelector('.overlay-sheet.panel-merge'));
  assert.equal(getComputedStyle(row).display, 'none', 'v139: 가마솥 시트 열림 → 4버튼 display none');
  assert.equal(visibleRowRect(), null, 'v139: 가마솥 시트 열림 → 4버튼 안 보임');
  assert.equal(intersect(visibleRowRect(), rectOf(sheetTitle)), 0, '가마솥 시트 제목 ↔ 4버튼 겹침 0px²');
  assert.equal(intersect(visibleRowRect(), sheetR), 0, '가마솥 시트 ↔ 4버튼 겹침 0px²');
  document.querySelector('#overlayRoot [data-action="close-overlay"]').click();
  await waitFor(() => !document.getElementById('overlayRoot').classList.contains('open'), 4000);
  await waitFor(() => !document.body.classList.contains('ui-perf-paused'), 4000);
  await waitFor(() => getComputedStyle(row).display === 'flex', 4000);

  // ---- 3) 유휴 제니 모드: 4초 가만히 → 4버튼 opacity 0 + 클릭 통과 → 터치/이동 시 즉시 복귀 ----
  wake();
  await new Promise((r) => setTimeout(r, 500));
  assert.equal(document.body.classList.contains('hud-idle'), false, '입력 직후 유휴 아님');
  assert.ok(parseFloat(getComputedStyle(row).opacity) > 0.95, '활동 중 4버튼 opacity 1');
  await new Promise((r) => setTimeout(r, 4700));
  assert.equal(document.body.classList.contains('hud-idle'), true, '4초 무입력 → body.hud-idle');
  await new Promise((r) => setTimeout(r, 650));
  assert.ok(parseFloat(getComputedStyle(row).opacity) < 0.05, 'v139: 유휴 시 4버튼 opacity 0 (' + getComputedStyle(row).opacity + ')');
  for (const b of btns) assert.equal(getComputedStyle(b).pointerEvents, 'none', 'v139: 유휴 시 버튼 클릭 통과');
  assert.ok(parseFloat(getComputedStyle(document.querySelector('.wm-top-chips')).opacity) < 0.05, '유휴 시 배너도 opacity 0');
  // 유휴 중 버튼 자리 클릭 통과
  for (const b of btns) {
    const r = rectOf(b);
    const hit = document.elementFromPoint(r.l + r.w / 2, r.t + r.h / 2);
    assert.ok(!hit || !hit.closest('.vhud-btn, .vhq-btn, #hudQuickRow, #villageHudLeft, #villageHudQuick'), 'v139: 유휴 중 버튼 클릭 통과 (' + b.textContent.trim() + ')');
  }
  // 터치(pointerdown) → 즉시 다시 나타난다
  wake();
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(document.body.classList.contains('hud-idle'), false, '터치/입력 → 즉시 복귀');
  await new Promise((r) => setTimeout(r, 650));
  assert.ok(parseFloat(getComputedStyle(row).opacity) > 0.95, '복귀 후 4버튼 opacity 1');
  for (const b of btns) {
    const r = rectOf(b);
    const hit = document.elementFromPoint(r.l + r.w / 2, r.t + r.h / 2);
    assert.ok(hit && (hit === b || b.contains(hit)), '복귀 후 버튼 클릭 가능: ' + b.textContent.trim());
  }
  // 다시 유휴 → 마우스 이동(pointermove)으로도 즉시 복귀
  await new Promise((r) => setTimeout(r, 4700));
  assert.equal(document.body.classList.contains('hud-idle'), true, '두 번째 유휴');
  window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }));
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(document.body.classList.contains('hud-idle'), false, 'pointermove → 즉시 복귀');
  await new Promise((r) => setTimeout(r, 600));
  assert.ok(parseFloat(getComputedStyle(row).opacity) > 0.95, 'pointermove 복귀 후 4버튼 opacity 1');
});
