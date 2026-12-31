// 냥이네 마법의 레시피 v138 — 🧹 중복 '할 일' 버튼 삭제 · 모달/기능 창 위 겹침 제거 · 고양이 날씨 소품 OFF
//  1) #hudQuickRow 의 중복 '할 일' 버튼 삭제 → 선물·테마·일괄강화·포토카드 4버튼 (최상단 헤더 클립보드 버튼·배지는 유지)
//  2) 모달(#modalRoot z120)·기능 시트(#overlayRoot z46)가 열려 있는 동안(body.ui-perf-paused) #hudQuickRow 를 숨기고
//     z-index 를 50 → 42 (하단 스크림 43 아래)로 내려 창 제목 줄 위로 겹치지 않는다 — 닫으면 4버튼 정상 복귀
//  3) 고양이 날씨 반응 소품(우산·목도리·손랜턴) 자동 오버레이 기본 OFF — WEATHER_CAT_PROPS_ENABLED = false
//     (밤·추운 날 -4°C 눈 조건에서도 스카프·연등 DOM 이 렌더링되지 않는다)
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

// 지금 이 순간 화면에 "실제로 보이는" #hudQuickRow 의 사각형 (숨김·투명·클릭불가는 0)
function visibleRowRect() {
  const row = document.getElementById('hudQuickRow');
  if (!row) return null;
  const cs = getComputedStyle(row);
  if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return null;
  const r = rectOf(row);
  return (r.w > 0 && r.h > 0) ? r : null;
}

function modalTitleEls() {
  const els = [];
  const badge = document.querySelector('#modalRoot .modal-top-badge');
  const card = document.querySelector('#modalRoot .modal-card');
  if (badge) els.push(['modal-top-badge', badge]);
  if (card) els.push(['modal-card', card]);
  return els;
}

async function setWeatherPreview(mode) {
  const ws = await import('/js/weatherSky.js');
  let s = ws.getWeatherFxState(); let n = 0;
  while (s.mode !== mode && n++ < 14) { ws.cycleWeatherPreview(); s = ws.getWeatherFxState(); }
  return s;
}

// ===== 1) 버전 · SW · CSS · 프리캐시 계약 (정적) =====
test('v138 버전·SW·CSS: APP_VERSION/CACHE_NAME v138 · 패치노트 1줄 · 프리캐시 무결 · v138 CSS 블록(z42·ui-perf-paused 숨김) · v136 레이어 계약 유지', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v138ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v139';"), 'APP_VERSION = v138');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('상단 레이아웃을 정리했어요'), '최신(v139) 패치노트 문구');
  assert.ok(appSrc.includes('스르륵 사라졌다가'), 'v139 패치노트에 유휴 시 숨김 안내');
  assert.ok(appSrc.includes('syncWorldPerfPause'), 'v137 모달/시트 열림 감지 유지');

  const sw = await (await fetch('./sw.js?cb=v138sw')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v139';"), 'CACHE_NAME = v138');
  const assets = [...sw.matchAll(/\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  assert.deepEqual(assets.filter((a) => !fs.existsSync('./' + a)), [], '프리캐시 누락 파일 0');

  const css = await (await fetch('./css/styles.css?cb=v138css')).text();
  const V138_HEAD = '   v138: 상단 빠른 메뉴 정리 — 중복 \'할 일\' 삭제(4버튼) · 모달/기능 창 위 겹침 제거';
  assert.ok(css.includes(V138_HEAD), 'v138 CSS 블록');
  const v138Css = css.slice(css.indexOf(V138_HEAD));
  for (const needle of [
    '.hud-quick-row {', 'z-index: 42;',
    'body.ui-perf-paused .hud-quick-row {', 'display: none !important;'
  ]) assert.ok(v138Css.includes(needle), 'v138 CSS ' + needle);
  assert.equal(/backdrop-filter\s*:/.test(v138Css), false, 'v138 블록 안 blur 선언 0건');

  // v136 레이어 계약 토큰 불변 (날씨 3~5 < 스크림 43 < 드로어 44 < 시트 46 < 모달 120 < 헤더 130 < 토스트 140)
  for (const tok of ['--z-weather-world: 3', '--z-weather-theme: 4', '--z-weather-room: 5', '--z-hud-bottom-scrim: 43', '--z-drawer: 44', '--z-overlay-sheet: 46', '--z-modal: 120', '--z-header: 130', '--z-toast: 140']) {
    assert.ok(css.includes(tok), 'v136 토큰 ' + tok);
  }
  assert.ok(css.includes('.overlay-sheet-layer { z-index: var(--z-overlay-sheet); }'), 'v136 기능 시트 z46 규칙 유지');
  assert.ok(css.includes('.modal-root { z-index: var(--z-modal); }'), 'v136 모달 z120 규칙 유지');
  assert.ok(css.includes('.app-header.world-header { z-index: var(--z-header); }'), 'v136 헤더 z130 규칙 유지');
});

// ===== 2) index.html · worldCats 소스 계약 =====
test('v138 index.html: #hudQuickRow 에서 중복 할 일 버튼·배지 삭제(4버튼) · 최상단 헤더 할 일 버튼 유지 · worldCats 날씨 소품 상수 OFF', async () => {
  const html = await (await fetch('./index.html?cb=v138html')).text();
  const headerStart = html.indexOf('<header class="app-header world-header">');
  const headerEnd = html.indexOf('</header>', headerStart);
  assert.ok(headerStart > 0 && headerEnd > headerStart, '헤더 블록');
  const headerHtml = html.slice(headerStart, headerEnd + '</header>'.length);

  // 최상단 헤더 클립보드 = 오늘의 할 일 버튼(배지 포함) 그대로 유지
  assert.ok(headerHtml.includes('class="hud-icon-btn" data-action="open-daily-quests"'), '최상단 헤더 할 일 버튼 유지');
  assert.ok(headerHtml.includes('id="headerQuestBadge"'), '최상단 헤더 할 일 배지 유지');

  // v139: #hudQuickRow 는 헤더 바로 뒤 고정 레이어로 이동 (헤더 블록 바깥)
  const rowStart = html.indexOf('id="hudQuickRow"', headerEnd);
  assert.ok(rowStart > 0, '#hudQuickRow 존재');
  const rowBlock = html.slice(rowStart, html.indexOf('<!-- 풀스크린 2D 자유 탐색 맵 영역 -->'));
  const btns = [...rowBlock.matchAll(/class="(vh(?:u)?d?-btn[^"]*|vhq-btn[^"]*)"/g)].map((m) => m[1]);
  assert.equal(btns.length, 4, 'v138: 4버튼 (선물·테마·일괄강화·포토카드)');
  assert.deepEqual(btns, ['vhud-btn', 'vhq-btn vhq-theme', 'vhq-btn vhq-upgrade', 'vhq-btn vhq-photo'], '4버튼 순서');
  assert.equal(rowBlock.includes('data-action="open-daily-quests"'), false, 'v138: 퀵 줄에 중복 할 일 버튼 없음');
  assert.equal(rowBlock.includes('hudDailyBadge'), false, 'v138: 퀵 줄 할 일 배지 없음');
  assert.equal(rowBlock.includes('>할 일<'), false, 'v138: 할 일 라벨 없음');
  assert.ok(rowBlock.includes('<span class="vhud-lbl">선물</span>'), '선물 라벨');
  assert.ok(rowBlock.includes('<span class="vhq-lbl" id="vhqThemeLbl">기본</span>'), '테마 라벨');
  for (const act of ['open-weather-guide', 'cycle-village-theme', 'bulk-upgrade-facilities', 'open-photo-card']) {
    assert.ok(rowBlock.includes(`data-action="${act}"`), 'data-action ' + act);
  }

  const wcSrc = await (await fetch('./js/worldCats.js?cb=v138wc')).text();
  assert.ok(wcSrc.includes('export const WEATHER_CAT_PROPS_ENABLED = false;'), 'WEATHER_CAT_PROPS_ENABLED = false 상수');
  assert.ok(wcSrc.includes('WEATHER_CAT_PROPS_ENABLED\n    ?'), 'buildActorInner 이 상수로 소품 렌더를 분기');
  assert.ok(wcSrc.includes('cat-wx-umbrella') && wcSrc.includes('cat-wx-scarf') && wcSrc.includes('cat-wx-lantern'), '다시 켤 때를 위한 소품 마크업 유지');
  // v131 허용 유지 — CSS 규칙 자체는 그대로 남는다(상수만 켜면 다시 동작)
  const css = await (await fetch('./css/styles.css?cb=v138css2')).text();
  assert.ok(css.includes('.cat-wx-scarf {') && css.includes('.cat-wx-lantern {') && css.includes('.cat-wx-umbrella {'), '소품 CSS 규칙 유지');
});

// ===== 3) 라이브: 4버튼 · 모달/시트 위 겹침 0 · 마을 복귀 정상 =====
test('v138 라이브: #hudQuickRow 4버튼(할 일 없음) · 시설 강화 모달·마법의 가마솥 시트·방 탭 모달 열림 시 가려져 제목과 겹침 0px² · 닫으면 4버튼 클릭 가능', async () => {
  await closeAnyModal();
  wake();
  await new Promise((r) => setTimeout(r, 600));

  const row = document.getElementById('hudQuickRow');
  assert.ok(row, '#hudQuickRow 존재');
  const rowCs = getComputedStyle(row);
  assert.equal(rowCs.zIndex, '42', 'v138: #hudQuickRow z-index 42 (스크림 43·시트 46·모달 120 아래)');
  assert.ok(Number(rowCs.zIndex) < Number(getComputedStyle(document.querySelector('.hud-bottom-scrim')).zIndex), 'z42 < 하단 스크림 43');

  // ---- 1) 마을: 4버튼 · 할 일 없음 · 최상단 헤더 할 일 버튼 유지 ----
  assert.equal(rowCs.display, 'flex', '마을: 4버튼 줄 표시');
  const btns = [...row.querySelectorAll('.vhud-btn, .vhq-btn')];
  assert.equal(btns.length, 4, 'v138: 4버튼');
  assert.equal(row.querySelector('[data-action="open-daily-quests"]'), null, 'v138: 퀵 줄에 할 일 버튼 없음');
  assert.equal(document.getElementById('hudDailyBadge'), null, 'v138: 퀵 줄 할 일 배지 없음');
  const headerBtn = document.querySelector('.app-header .hud-icon-btn[data-action="open-daily-quests"]');
  assert.ok(headerBtn, '최상단 헤더 할 일 버튼 유지');
  assert.ok(document.getElementById('headerQuestBadge'), '최상단 헤더 할 일 배지 유지');
  assert.ok(rectOf(headerBtn).w >= 20, '헤더 할 일 버튼 보임');
  const labels = btns.map((b) => (b.querySelector('.vhud-lbl, .vhq-lbl') || {}).textContent);
  assert.deepEqual(labels, ['선물', '기본', '일괄강화', '포토카드'], '4버튼 라벨');

  const r0 = rectOf(row);
  assert.ok(Math.abs((r0.l + r0.r) / 2 - window.innerWidth / 2) < 2, '모바일: 4버튼 줄 가운데 정렬 (' + ((r0.l + r0.r) / 2).toFixed(1) + ' vs ' + window.innerWidth / 2 + ')');
  const rects = btns.map(rectOf);
  for (let i = 0; i < btns.length; i++) {
    assert.ok(rects[i].w >= 44 && rects[i].h >= 44, '터치 44px+');
    assert.ok(Math.abs(rects[i].t - rects[0].t) < 0.6, '한 줄 정렬');
  }
  for (let i = 1; i < rects.length; i++) {
    const gap = rects[i].l - rects[i - 1].r;
    if (i === 2) {
      // v139: 왼쪽 2버튼(선물·기본)과 오른쪽 2버튼(일괄강화·포토카드) 사이는 가운데를 비운다
      assert.ok(gap >= 40, 'v139: 좌우 그룹 사이 가운데 공간 (' + gap.toFixed(1) + 'px)');
    } else {
      assert.ok(gap >= -0.2 && gap <= 4.5, '같은 그룹 버튼 간격 0~4px (' + gap.toFixed(1) + ')');
    }
  }
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');

  // ---- 2) 시설 강화 모달: 열림 → 본문·제목이 #hudQuickRow 와 겹침 0px² ----
  headerBtn.click();
  await waitFor(() => document.getElementById('overlayRoot').classList.contains('open'), 5000);
  const entry = document.querySelector('#overlayRoot [data-action="open-facility-upgrade"]');
  assert.ok(entry, '오늘의 할 일 안 시설 강화 입구');
  entry.click();
  await waitFor(() => document.querySelector('[data-facility-modal]'), 5000);
  await waitFor(() => document.body.classList.contains('ui-perf-paused'), 3000);
  const facTitle = document.querySelector('#modalRoot .modal-top-badge');
  assert.ok(facTitle && facTitle.textContent.includes('시설 강화'), '시설 강화 모달 제목');
  const facCard = document.querySelector('#modalRoot .modal-card');
  const facTitleR = rectOf(facTitle), facCardR = rectOf(facCard);
  assert.ok(facTitleR.w > 0 && facCardR.w > 0, '모달 실제로 보임');
  assert.equal(visibleRowRect(), null, 'v138: 시설 강화 모달 열림 → #hudQuickRow 가려짐 (display:none)');
  assert.equal(getComputedStyle(row).display, 'none', 'v138: 시설 강화 모달 열림 → #hudQuickRow display none');
  assert.equal(intersect(visibleRowRect(), facTitleR), 0, 'v138: 시설 강화 제목 ↔ #hudQuickRow 겹침 0px²');
  assert.equal(intersect(visibleRowRect(), facCardR), 0, 'v138: 시설 강화 카드 ↔ #hudQuickRow 겹침 0px²');
  // 모달이 열려 있는 동안 #hudQuickRow 자리는 클릭도 받지 않는다 (숨김이면 자연히 통과)
  const probeHit = document.elementFromPoint(r0.l + r0.w / 2, r0.t + r0.h / 2);
  assert.ok(!probeHit || !probeHit.closest('#hudQuickRow'), 'v138: 모달 열림 중 #hudQuickRow 클릭 불가');

  // 닫기 → 마을 복귀: 4버튼 다시 보임
  await closeAnyModal();
  await waitFor(() => !document.body.classList.contains('ui-perf-paused'), 4000);
  await waitFor(() => getComputedStyle(row).display === 'flex', 4000);
  wake();
  await new Promise((r) => setTimeout(r, 300));
  assert.ok(visibleRowRect(), 'v138: 모달 닫힘 → 4버튼 줄 복귀');

  // ---- 3) 방(마을) 탭에서 모달을 열었을 때도 겹침 0 — 날짜·날씨 위젯(날씨 안내 모달) ----
  const dtWidget = document.getElementById('worldDateTimeWidget');
  dtWidget.click();
  await waitFor(() => document.querySelector('#modalRoot .modal-card'), 5000);
  await waitFor(() => document.body.classList.contains('ui-perf-paused'), 3000);
  const wTitle = document.querySelector('#modalRoot .modal-top-badge, #modalRoot .modal-card h3') || document.querySelector('#modalRoot .modal-card');
  assert.ok(wTitle, '방 탭 모달 제목');
  assert.equal(getComputedStyle(row).display, 'none', 'v138: 방 탭 모달 열림 → #hudQuickRow display none');
  assert.equal(intersect(visibleRowRect(), rectOf(wTitle)), 0, 'v138: 방 탭 모달 제목 ↔ #hudQuickRow 겹침 0px²');
  await closeAnyModal();
  await waitFor(() => !document.body.classList.contains('ui-perf-paused'), 4000);
  await waitFor(() => getComputedStyle(row).display === 'flex', 4000);

  // ---- 4) 마법의 가마솥 기능 시트: 열림 → 시트 제목과 겹침 0px² ----
  wake();
  const cauldronBtn = document.querySelector('[data-action="open-world-panel"][data-panel="merge"]');
  assert.ok(cauldronBtn, '마법의 가마솥 버튼');
  cauldronBtn.click();
  await waitFor(() => document.querySelector('.overlay-sheet.panel-merge') && document.getElementById('overlayRoot').classList.contains('open'), 5000);
  await waitFor(() => document.body.classList.contains('ui-perf-paused'), 3000);
  const sheetTitle = document.querySelector('.overlay-sheet.panel-merge .osh-title');
  const sheetR = rectOf(document.querySelector('.overlay-sheet.panel-merge'));
  const sheetTitleR = rectOf(sheetTitle);
  assert.ok(sheetTitleR.w > 0 && sheetR.w > 0, '가마솥 시트 실제로 보임');
  assert.equal(getComputedStyle(row).display, 'none', 'v138: 가마솥 시트 열림 → #hudQuickRow display none');
  assert.equal(visibleRowRect(), null, 'v138: 가마솥 시트 열림 → #hudQuickRow 가려짐');
  assert.equal(intersect(visibleRowRect(), sheetTitleR), 0, 'v138: 가마솥 시트 제목 ↔ #hudQuickRow 겹침 0px²');
  assert.equal(intersect(visibleRowRect(), sheetR), 0, 'v138: 가마솥 시트 ↔ #hudQuickRow 겹침 0px²');

  // ---- 5) 가마솥 닫기 → 마을 복귀: 4버튼 표시 · 하나하나 클릭 가능 ----
  const closeBtn = document.querySelector('#overlayRoot [data-action="close-overlay"]');
  assert.ok(closeBtn, '가마솥 닫기 버튼');
  closeBtn.click();
  await waitFor(() => !document.getElementById('overlayRoot').classList.contains('open'), 4000);
  await waitFor(() => !document.body.classList.contains('ui-perf-paused'), 4000);
  await waitFor(() => getComputedStyle(row).display === 'flex', 4000);
  wake();
  await new Promise((r) => setTimeout(r, 500));
  assert.equal(document.body.classList.contains('hud-idle'), false, '복귀 직후 유휴 아님');
  const backBtns = [...row.querySelectorAll('.vhud-btn, .vhq-btn')];
  assert.equal(backBtns.length, 4, '복귀 후 4버튼');
  for (const b of backBtns) {
    const r = rectOf(b);
    assert.ok(r.w >= 44 && r.h >= 44, '복귀 후 터치 44px+');
    const hit = document.elementFromPoint(r.l + r.w / 2, r.t + r.h / 2);
    assert.ok(hit && (hit === b || b.contains(hit)), '복귀 후 클릭 가능: ' + (b.textContent || '').trim());
  }
  // 선물 버튼 클릭 → 날씨 안내 모달 열림
  backBtns[0].click();
  await waitFor(() => document.querySelector('#modalRoot .modal-card'), 5000);
  assert.ok(document.getElementById('modalRoot').classList.contains('open'), 'v138: 선물 버튼 클릭 → 모달 열림');
  await closeAnyModal();
  await waitFor(() => !document.body.classList.contains('ui-perf-paused'), 4000);
  await waitFor(() => getComputedStyle(row).display === 'flex', 4000);
  // 테마 버튼 클릭 → 테마 라벨 변경
  wake();
  await new Promise((r) => setTimeout(r, 250));
  const themeBtn = row.querySelector('.vhq-theme');
  const themeLbl = document.getElementById('vhqThemeLbl');
  const t0 = themeLbl.textContent;
  themeBtn.click();
  await new Promise((r) => setTimeout(r, 250));
  assert.notEqual(themeLbl.textContent, t0, 'v138: 테마 버튼 클릭 → 라벨 변경 (' + t0 + ' → ' + themeLbl.textContent + ')');
  // 테마 원래대로(기본 숲까지)
  for (let i = 0; i < 6 && themeLbl.textContent !== t0; i++) { themeBtn.click(); await new Promise((r) => setTimeout(r, 220)); }
});

// ===== 4) 라이브: 밤·추운 날 날씨에도 고양이 소품(목도리·연등·우산) DOM 0 =====
test('v138 라이브: 밤(22시)·추운 날(-4°C 눈) 조건에서도 고양이 위에 스카프(목도리)·연등(손랜턴)·우산 DOM 이 렌더링되지 않는다 (날씨 소품 OFF)', async () => {
  await closeAnyModal();
  wake();
  await new Promise((r) => setTimeout(r, 400));

  const wc = await import('/js/worldCats.js');
  assert.equal(wc.WEATHER_CAT_PROPS_ENABLED, false, 'WEATHER_CAT_PROPS_ENABLED = false');
  assert.deepEqual([...wc.WEATHER_CAT_PROPS], ['umbrella', 'scarf', 'lantern'], '소품 목록 상수');

  // 22:00 KST (2026-12-31 22:00 = 13:00 UTC) 고정 — 밤
  const realNow = Date.now;
  const vw = document.getElementById('worldViewport');
  const prevAttrs = { active: vw.dataset.wxActive, cond: vw.dataset.wxCond, mood: vw.dataset.wxMood };
  try {
    Date.now = () => Date.UTC(2026, 11, 31, 13, 0, 0);
    assert.ok(new Date(Date.now() + 9 * 3600 * 1000).getUTCHours() === 22, '22시 KST 고정');
    // 눈 미리보기 → 추운 날(-4°C) 조건
    await setWeatherPreview('snow');
    await waitFor(() => vw.dataset.wxCond === 'snow', 5000);
    // 밤 상태까지 확실히 켠다 (밤+눈 = 목도리·손랜턴이 켜지던 조건)
    vw.dataset.wxActive = '1';
    vw.dataset.wxCond = 'snow';
    vw.dataset.wxMood = 'night';
    await waitFor(() => document.querySelectorAll('.world-cat-actor').length >= 1, 6000);
    // 날씨가 다시 계산돼도 조건을 유지하도록 잠시 확인
    await new Promise((r) => setTimeout(r, 350));

    const cats = [...document.querySelectorAll('.world-cat-actor')];
    assert.ok(cats.length >= 1, '마을 고양이 존재 (' + cats.length + ')');
    for (const c of cats) {
      assert.equal(c.querySelector('.cat-wx-scarf'), null, (c.dataset.worldCat || 'cat') + ': 스카프(목도리) DOM 없음');
      assert.equal(c.querySelector('.cat-wx-lantern'), null, (c.dataset.worldCat || 'cat') + ': 연등(손랜턴) DOM 없음');
      assert.equal(c.querySelector('.cat-wx-umbrella'), null, (c.dataset.worldCat || 'cat') + ': 우산 DOM 없음');
      assert.equal(c.querySelector('.cat-wx-acc'), null, (c.dataset.worldCat || 'cat') + ': 날씨 소품 요소 0');
    }
    assert.equal(document.querySelectorAll('.world-cat-actor .cat-wx-scarf').length, 0, '고양이 위 스카프 요소 0개 (밤·눈)');
    assert.equal(document.querySelectorAll('.world-cat-actor .cat-wx-lantern').length, 0, '고양이 위 연등 요소 0개 (밤)');
    assert.equal(document.querySelectorAll('.world-cat-actor .cat-wx-umbrella').length, 0, '고양이 위 우산 요소 0개');
    assert.equal(document.querySelectorAll('.cat-wx-acc').length, 0, '.cat-wx-acc 전체 0개');

    // 방(실내) 고양이에게도 소품 없음
    const roomScarf = document.querySelectorAll('.room-cat-actor .cat-wx-scarf, .room-cat-actor .cat-wx-lantern, .room-cat-actor .cat-wx-umbrella').length;
    assert.equal(roomScarf, 0, '방 고양이 날씨 소품 0개');

    // 고양이 몸통(그림) 자체는 정상 렌더
    assert.ok(cats[0].querySelector('.room-cat-body .nyang-ico, .room-cat-body svg, .room-cat-body img, .room-cat-body canvas, .room-cat-body .cat3d, .room-cat-body > div'), '고양이 본체는 정상 표시');
  } finally {
    Date.now = realNow;
    vw.dataset.wxActive = prevAttrs.active ?? '';
    vw.dataset.wxCond = prevAttrs.cond ?? '';
    vw.dataset.wxMood = prevAttrs.mood ?? '';
    let s = (await import('/js/weatherSky.js')).getWeatherFxState(); let n = 0;
    while (s.mode !== 'auto' && n++ < 14) { (await import('/js/weatherSky.js')).cycleWeatherPreview(); s = (await import('/js/weatherSky.js')).getWeatherFxState(); }
  }
});
