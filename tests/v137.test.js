// 냥이네 마법의 레시피 v137 — ⚡ 완전 쾌적 최적화 (1+2+3+4안 패키지)
//  1안) 모달(#modalRoot)·기능 시트(#overlayRoot)가 열려 있는 동안 배경 정지(Pixi 티커 stop · DOM 날씨/테마 입자 animation paused)
//       + 모달/시트 배경 흐림(blur) 제거 → 가벼운 반투명 딤만. 닫으면 즉시 재개.
//  2안) 평상시 파티클 절반 다이어트 — Pixi V137_PARTICLES · DOM 날씨 V137_DOM_FX_COUNTS · 테마 입자 6개
//  3안) 설정 [그래픽 품질: 고화질 / 쾌적 모드] — localStorage 저장 · 즉시 전환(body.perf-eco · Pixi 해상도 1 고정·보조 이펙트 OFF)
//  4안) 종이 결 레이어 고정(contain·합성 레이어) · v136 레이어 계약 유지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  GFX_QUALITY_STORAGE_KEY, GFX_QUALITY_CHANGE_EVENT,
  normalizeGfxQuality, isEcoGfxQuality, nextGfxQuality, readStoredGfxQuality,
  applyGfxQualityDom, getGfxQuality, setGfxQuality, initGfxQuality
} from '../js/perfQuality.js';
import {
  V137_PARTICLES, V137_ECO, getPixiPerfSnapshot, getPixiStatus, setPixiQuality, setPixiUiPaused, getPixiQuality, isPixiUiPaused
} from '../js/pixiWorld.js';
import { V137_DOM_FX_COUNTS } from '../js/weatherSky.js';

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

async function setWeatherPreview(mode) {
  const ws = await import('/js/weatherSky.js');
  let s = ws.getWeatherFxState(); let n = 0;
  while (s.mode !== mode && n++ < 14) { ws.cycleWeatherPreview(); s = ws.getWeatherFxState(); }
  return s;
}

function ruleBlock(css, selector) {
  const i = css.indexOf(selector + ' {');
  if (i < 0) return '';
  return css.slice(i, css.indexOf('}', i) + 1);
}

async function openCauldron() {
  const btn = document.querySelector('[data-action="open-world-panel"][data-panel="merge"]');
  assert.ok(btn, '마법의 가마솥 버튼');
  btn.click();
  await waitFor(() => document.querySelector('.overlay-sheet.panel-merge') && document.getElementById('overlayRoot').classList.contains('open'), 5000);
}

async function closeOverlay() {
  const c = document.querySelector('#overlayRoot [data-action="close-overlay"]');
  if (c) c.click();
  await waitFor(() => !document.getElementById('overlayRoot').classList.contains('open'), 4000);
}

async function openWeatherModal() {
  const w = document.getElementById('worldDateTimeWidget');
  assert.ok(w, '날짜·날씨 위젯');
  w.click();
  await waitFor(() => document.querySelector('#modalRoot .modal-card'), 5000);
}

async function closeModal() {
  const c = document.querySelector('#modalRoot [data-action="close-modal"]');
  if (c) c.click();
  await waitFor(() => !document.getElementById('modalRoot').classList.contains('open'), 4000);
}

// ===== 1) 버전 · SW · 프리캐시 · CSS 계약 (정적) =====
test('v137 버전·SW·프리캐시·CSS: APP_VERSION/CACHE_NAME v137 · perfQuality 프리캐시 · 모달/시트 blur 0 · 쾌적 규칙 · v136 레이어 계약 유지', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v137ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v137';"), 'APP_VERSION = v137');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('화면 전환이 느려지던 무거운 연출을 전부 가볍게 다듬었어요'), 'v137 패치노트 문구');
  assert.ok(appSrc.includes('setPixiUiPaused'), 'app.js → setPixiUiPaused 연결');
  assert.ok(appSrc.includes('syncWorldPerfPause'), 'app.js 모달/시트 열림 감지');
  assert.ok(appSrc.includes("case 'set-gfx-quality'"), '그래픽 품질 토글 액션');

  // 2안(절반 다이어트) · 1안(티커 정지) 소스 계약
  const pxSrc = await (await fetch('./js/pixiWorld.js?cb=v137px')).text();
  for (const needle of ['V137_PARTICLES', 'V137_ECO', 'spawnMul', 'setPixiUiPaused', 'applyTickerRunState', 'setPixiQuality', 'GFX_QUALITY_CHANGE_EVENT']) {
    assert.ok(pxSrc.includes(needle), 'pixiWorld.js ' + needle);
  }
  assert.ok(pxSrc.includes('const n = cnt(V137_PARTICLES.rain);'), '비 파티클 V137_PARTICLES.rain 사용');
  assert.ok(pxSrc.includes('const n = cnt(V137_PARTICLES.motes);'), '부유 먼지 V137_PARTICLES.motes 사용');
  const wsSrc = await (await fetch('./js/weatherSky.js?cb=v137ws')).text();
  assert.ok(wsSrc.includes('V137_DOM_FX_COUNTS'), 'weatherSky.js V137_DOM_FX_COUNTS');
  const wmSrc = await (await fetch('./js/views/worldMapView.js?cb=v137wm')).text();
  assert.ok(wmSrc.includes('getVillageThemeParticles(themeDef.id, 6)'), '테마 입자 12 → 6개');

  const sw = await (await fetch('./sw.js?cb=v137sw')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v137';"), 'CACHE_NAME = v137');
  const assets = [...sw.matchAll(/\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  assert.ok(assets.includes('js/perfQuality.js'), 'perfQuality.js 프리캐시 포함');
  assert.deepEqual(assets.filter((a) => !fs.existsSync('./' + a)), [], '프리캐시 누락 파일 0');

  const css = await (await fetch('./css/styles.css?cb=v137css')).text();
  // 1안: 모달·기능 시트 배경에서 blur 제거 — 딤(rgba)만 남긴다
  const modalBackdrop = ruleBlock(css, '.modal-backdrop');
  const overlayBackdrop = ruleBlock(css, '.overlay-backdrop');
  const sheetHead = ruleBlock(css, '.overlay-sheet .overlay-sheet-head,\n#overlayRoot.panel-is-merge .overlay-sheet-head');
  assert.equal(modalBackdrop.includes('backdrop-filter'), false, '.modal-backdrop blur 제거');
  assert.equal(overlayBackdrop.includes('backdrop-filter'), false, '.overlay-backdrop blur 제거');
  assert.equal(overlayBackdrop.includes('-webkit-backdrop-filter'), false, '.overlay-backdrop -webkit blur 제거');
  assert.ok(/background:\s*rgba\(/.test(modalBackdrop), '.modal-backdrop 가벼운 반투명 딤 유지');
  assert.ok(/background:\s*rgba\(/.test(overlayBackdrop), '.overlay-backdrop 가벼운 반투명 딤 유지');
  assert.equal(sheetHead.includes('backdrop-filter'), false, '.overlay-sheet-head 스크롤 blur 제거');
  assert.ok(sheetHead.includes('rgba('), '시트 헤더 크림 바탕 유지');

  // v137 CSS 블록: 열림 중 배경 정지 · 종이 결 고정 · 쾌적 모드
  const V137_HEAD = '   v137: ⚡ 완전 쾌적 최적화 (1+2+3+4안)';
  assert.ok(css.includes(V137_HEAD), 'v137 CSS 블록');
  const v137Css = css.slice(css.indexOf(V137_HEAD));
  for (const needle of [
    'body.ui-perf-paused #worldViewport',
    'animation-play-state: paused !important',
    'body::after {', 'contain: layout paint style;',
    'body.perf-eco::after', 'display: none !important;',
    'body.perf-eco .weather-fx .wfx-rays',
    'body.perf-eco #worldViewport * { will-change: auto !important; }',
    'body.perf-eco .weather-fx .wfx-drop:nth-child(n+9)'
  ]) assert.ok(v137Css.includes(needle), 'v137 CSS ' + needle.slice(0, 48));
  assert.equal(/backdrop-filter\s*:/.test(v137Css), false, 'v137 블록 안 blur 선언 0건');
  assert.equal(/blur\((?:[89]|1\d|\d\d)(?:\.\d+)?px\)/.test(v137Css), false, 'v137 블록 안 무거운 blur 0건');

  // v136 레이어 계약 유지: 토큰 순서 + 기능 시트 불투명 바탕색 + 열림 중에도 날씨 레이어 z 는 그대로
  const token = (name) => Number(css.match(new RegExp('--' + name + ':\\s*(\\d+)\\s*;'))[1]);
  assert.equal(token('z-weather-world'), 3, '--z-weather-world 3');
  assert.equal(token('z-weather-theme'), 4, '--z-weather-theme 4');
  assert.equal(token('z-weather-room'), 5, '--z-weather-room 5');
  assert.equal(token('z-hud-bottom-scrim'), 43, '--z-hud-bottom-scrim 43');
  assert.equal(token('z-drawer'), 44, '--z-drawer 44');
  assert.equal(token('z-overlay-sheet'), 46, '--z-overlay-sheet 46');
  assert.equal(token('z-modal'), 120, '--z-modal 120');
  assert.equal(token('z-header'), 130, '--z-header 130');
  assert.equal(token('z-toast'), 140, '--z-toast 140');
  assert.ok(css.includes('background-color: #FFF7E9;'), '기능 시트 불투명 바탕색 유지');
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.equal(css.includes('mix-blend-mode: soft-light'), false, 'soft-light 0건 유지');
});

// ===== 2) 순수 헬퍼: 파티클 예산 절반 · 품질 설정 모듈 =====
test('v137 순수 헬퍼: V137_PARTICLES/V137_DOM_FX_COUNTS 절반 다이어트 · perfQuality 정규화/저장/적용', () => {
  // v136 대비 절반 수준(허용 오차 ±1)
  assert.ok(V137_PARTICLES.rain >= 48 && V137_PARTICLES.rain <= 56, '비 파티클 104 → ~52');
  const snowTotal = V137_PARTICLES.snowBands.reduce((a, b) => a + b, 0);
  assert.ok(snowTotal >= 30 && snowTotal <= 34, '눈 3층 합 64 → ~32 (' + snowTotal + ')');
  assert.ok(V137_PARTICLES.motes >= 18 && V137_PARTICLES.motes <= 22, '부유 먼지 40 → ~20');
  assert.ok(V137_PARTICLES.fireflies >= 8 && V137_PARTICLES.fireflies <= 10, '반딧불 18 → ~9');
  assert.ok(V137_PARTICLES.stars >= 12 && V137_PARTICLES.stars <= 14, '별 26 → ~13');
  assert.ok(V137_PARTICLES.pondGlints >= 7 && V137_PARTICLES.pondGlints <= 9, '연못 윤슬 16 → ~8');
  assert.ok(V137_PARTICLES.magicSteam <= 8 && V137_PARTICLES.onsenSteam <= 7 && V137_PARTICLES.magicBubbles <= 6, '보조 파티클 풀 절반');
  // DOM 날씨 입자 절반(방 창문 30 → 14~16)
  assert.ok(V137_DOM_FX_COUNTS.roomFlakes >= 14 && V137_DOM_FX_COUNTS.roomFlakes <= 16, '방 눈 30 → 14~16');
  assert.ok(V137_DOM_FX_COUNTS.roomDrops >= 14 && V137_DOM_FX_COUNTS.roomDrops <= 16, '방 비 30 → 14~16');
  assert.ok(V137_DOM_FX_COUNTS.worldFlakes >= 14 && V137_DOM_FX_COUNTS.worldFlakes <= 16, '마을 눈 30 → ~15');
  assert.ok(V137_DOM_FX_COUNTS.worldDrops >= 18 && V137_DOM_FX_COUNTS.worldDrops <= 22, '마을 비 40 → ~20');
  // 쾌적 모드 상수
  assert.equal(V137_ECO.resolution, 1, 'eco 해상도 1 고정');
  assert.equal(V137_ECO.groupScale, 0.5, 'eco 날씨 그룹 절반');

  // perfQuality — 정규화
  assert.equal(normalizeGfxQuality('eco'), 'eco', 'eco 유지');
  assert.equal(normalizeGfxQuality('high'), 'high', 'high 유지');
  assert.equal(normalizeGfxQuality(null), 'high', '기본값 high');
  assert.equal(normalizeGfxQuality('unknown'), 'high', '알 수 없는 값 → high');
  assert.equal(isEcoGfxQuality('eco'), true);
  assert.equal(nextGfxQuality('high'), 'eco', '토글 high → eco');
  assert.equal(nextGfxQuality('eco'), 'high', '토글 eco → high');

  // 저장값 읽기(가짜 저장소)
  const store = new Map();
  const fakeStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  assert.equal(readStoredGfxQuality(fakeStorage), 'high', '저장값 없음 → 기본 high');
  fakeStorage.setItem(GFX_QUALITY_STORAGE_KEY, 'eco');
  assert.equal(readStoredGfxQuality(fakeStorage), 'eco', '저장값 eco 읽기');
  fakeStorage.setItem(GFX_QUALITY_STORAGE_KEY, 'garbage');
  assert.equal(readStoredGfxQuality(fakeStorage), 'high', '깨진 저장값 → high');

  // DOM 적용(가짜 doc) — html[data-gfx-quality] + body.perf-eco
  const classes = new Set();
  const fakeDoc = {
    documentElement: { dataset: {} },
    body: { classList: { toggle: (c, on) => { if (on) classes.add(c); else classes.delete(c); } } }
  };
  applyGfxQualityDom('eco', fakeDoc);
  assert.equal(fakeDoc.documentElement.dataset.gfxQuality, 'eco', 'html data-gfx-quality = eco');
  assert.equal(classes.has('perf-eco'), true, 'body.perf-eco 켜짐');
  applyGfxQualityDom('high', fakeDoc);
  assert.equal(fakeDoc.documentElement.dataset.gfxQuality, 'high', 'html data-gfx-quality = high');
  assert.equal(classes.has('perf-eco'), false, 'body.perf-eco 꺼짐');
});

// ===== 3) 라이브 모바일(390×844): 절반 다이어트 수치 + 1안(열림 정지·blur 0·닫힘 재개) =====
test('v137 라이브: 마을 파티클 절반 · 기능 시트/모달 열림 중 배경 정지(Pixi 티커 stop + DOM 애니메이션 paused) · blur 0 · 닫힘 재개', async () => {
  await closeAnyModal();
  try {
    await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
    const st0 = await setWeatherPreview('snow');
    assert.equal(st0.cond, 'snow', '눈 미리보기');
    await waitFor(() => window.__nyangPixi.weather === 'snow', 6000);
    await new Promise((r) => setTimeout(r, 900));

    // --- 2안: 평상시 파티클 절반 ---
    const dom = {
      worldFlake: document.querySelectorAll('#worldWeatherFx .wfx-flake').length,
      worldDrop: document.querySelectorAll('#worldWeatherFx .wfx-drop').length,
      roomFlake: document.querySelectorAll('#roomWeatherFx .wfx-flake').length,
      roomDrop: document.querySelectorAll('#roomWeatherFx .wfx-drop').length,
      roomMote: document.querySelectorAll('#roomWeatherFx .wfx-mote').length,
      theme: document.querySelectorAll('.village-theme-particles .vth-particle').length
    };
    assert.equal(dom.worldFlake, 15, '마을 눈송이 DOM 15개(기존 30)');
    assert.equal(dom.roomFlake, 15, '방 창문 눈송이 15개(기존 30)');
    assert.equal(dom.worldDrop, 20, '마을 빗줄기 DOM 20개(기존 40)');
    assert.equal(dom.roomDrop, 15, '방 창문 빗줄기 15개(기존 30)');
    assert.equal(dom.roomMote, 5, '방 먼지 5개(기존 10)');
    assert.equal(dom.theme, 6, '테마 입자 6개(기존 12)');

    const highPixi = window.__nyangPixi;
    assert.equal(highPixi.quality, 'high', '기본 품질 high');
    assert.ok(highPixi.particleCount > 0 && highPixi.particleCount <= 170, '눈 마을 Pixi 파티클 절반 수준 (1~170, 실측 ' + highPixi.particleCount + ')');
    const highCount = highPixi.particleCount;
    const highPerf = getPixiPerfSnapshot();
    assert.ok(highPerf.resolution > 1 && highPerf.resolution <= 1.5 + 1e-6, '고화질 모바일 resolution 1.0~1.5 (' + highPerf.resolution + ')');

    // --- 1안: 기능 시트(마법의 가마솥) 열기 → 배경 정지 ---
    await openCauldron();
    await new Promise((r) => setTimeout(r, 250));
    assert.equal(document.body.classList.contains('ui-perf-paused'), true, '열림 → body.ui-perf-paused');
    assert.equal(window.__nyangPixi.uiPaused, true, '열림 → uiPaused true');
    assert.equal(window.__nyangPixi.tickerStarted, false, '열림 → Pixi 티커 정지');
    assert.equal(window.__nyangPixi.fps, 0, '열림 → fps 0(정지)');
    assert.equal(window.__nyangPixi.weather, 'snow', '열림 중에도 날씨 상태는 snow 유지');
    const flake = document.querySelector('#roomWeatherFx .wfx-flake');
    assert.equal(getComputedStyle(flake).animationPlayState, 'paused', '열림 → 방 창문 눈 애니메이션 paused');
    const themeP = document.querySelector('.village-theme-particles .vth-particle');
    assert.equal(getComputedStyle(themeP).animationPlayState, 'paused', '열림 → 테마 입자 paused');
    const bd = document.querySelector('.overlay-backdrop');
    assert.ok(bd, '기능 시트 백드롭 존재');
    const bdCs = getComputedStyle(bd);
    assert.equal((bdCs.backdropFilter || bdCs.webkitBackdropFilter || 'none'), 'none', 'overlay-backdrop blur 0건');
    assert.ok(/^rgba\(/.test(bdCs.backgroundColor), 'overlay-backdrop 반투명 딤 (' + bdCs.backgroundColor + ')');
    // 잠시 기다려도 fps 0 유지(티커가 멈춰 있으므로)
    await new Promise((r) => setTimeout(r, 700));
    assert.equal(window.__nyangPixi.fps, 0, '열림 유지 중 fps 0 유지');
    assert.equal(window.__nyangPixi.tickerStarted, false, '열림 유지 중 티커 정지 유지');
    // 시트 표면은 여전히 불투명 바탕색
    assert.equal(getComputedStyle(document.querySelector('.overlay-sheet.panel-merge')).backgroundColor, 'rgb(255, 247, 233)', '기능 시트 #FFF7E9 유지');

    // 닫기 → 즉시 재개
    await closeOverlay();
    await waitFor(() => window.__nyangPixi.tickerStarted === true && window.__nyangPixi.uiPaused === false, 3000);
    assert.equal(document.body.classList.contains('ui-perf-paused'), false, '닫힘 → body.ui-perf-paused 해제');
    assert.equal(getComputedStyle(document.querySelector('#roomWeatherFx .wfx-flake')).animationPlayState, 'running', '닫힘 → 배경 애니메이션 재개');
    await waitFor(() => window.__nyangPixi.fps > 0, 4000);
    assert.ok(window.__nyangPixi.fps > 0, '닫힘 → Pixi fps 회복 (' + window.__nyangPixi.fps + ')');

    // --- 1안: 모달(#modalRoot) 열기/닫기 ---
    await openWeatherModal();
    await new Promise((r) => setTimeout(r, 250));
    assert.equal(window.__nyangPixi.uiPaused, true, '모달 열림 → uiPaused true');
    assert.equal(window.__nyangPixi.tickerStarted, false, '모달 열림 → 티커 정지');
    const mb = document.querySelector('.modal-backdrop');
    assert.ok(mb, '모달 백드롭 존재');
    assert.equal((getComputedStyle(mb).backdropFilter || getComputedStyle(mb).webkitBackdropFilter || 'none'), 'none', 'modal-backdrop blur 0건');
    await closeModal();
    await waitFor(() => window.__nyangPixi.tickerStarted === true && window.__nyangPixi.uiPaused === false, 3000);
    assert.equal(window.__nyangPixi.uiPaused, false, '모달 닫힘 → 재개');
    assert.ok(highCount > 0, '기준 파티클 수 기록');
  } finally {
    await closeAnyModal();
    await setWeatherPreview('auto');
    try { setPixiUiPaused(false); } catch { /* ignore */ }
  }
});

// ===== 4) 라이브 모바일: 3안 그래픽 품질 토글 (고화질 ↔ 쾌적 모드) · 즉시 반영 · localStorage 영속 =====
test('v137 라이브: 설정 [그래픽 품질] 토글 — 쾌적 모드 즉시 반영(종이 결 OFF·해상도 1·글로우/반사 OFF·파티클 감소) · localStorage 저장 · 고화질 복귀', async () => {
  await closeAnyModal();
  try {
    await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
    try { localStorage.removeItem(GFX_QUALITY_STORAGE_KEY); } catch { /* ignore */ }
    setGfxQuality('high');
    await waitFor(() => getPixiQuality() === 'high', 3000);
    await setWeatherPreview('snow');
    await waitFor(() => window.__nyangPixi.weather === 'snow', 6000);
    await new Promise((r) => setTimeout(r, 900));
    const highCount = window.__nyangPixi.particleCount;
    const grainHigh = getComputedStyle(document.body, '::after').display;
    assert.notEqual(grainHigh, 'none', '고화질: 종이 결 표시');

    // 설정 탭 열기
    document.querySelector('[data-action="open-world-panel"][data-panel="album"]').click();
    await waitFor(() => document.querySelector('#overlayRoot.open .panel-album, #overlayRoot.open .panel-merge, #overlayRoot.open .panel-album, #overlayRoot.open .overlay-sheet'), 5000);
    const tab = document.querySelector('[data-action="set-album-tab"][data-tab="settings"]');
    assert.ok(tab, '설정 탭 버튼');
    tab.click();
    await new Promise((r) => setTimeout(r, 350));
    const ecoBtn = document.querySelector('[data-action="set-gfx-quality"][data-quality="eco"]');
    const highBtn = document.querySelector('[data-action="set-gfx-quality"][data-quality="high"]');
    assert.ok(ecoBtn && highBtn, '고화질/쾌적 모드 토글 버튼');
    assert.ok(ecoBtn.textContent.includes('쾌적'), '쾌적 모드 라벨');
    assert.ok(highBtn.textContent.includes('고화질'), '고화질 라벨');
    assert.equal(highBtn.classList.contains('active'), true, '현재 고화질 활성 표시');

    // 쾌적 모드 클릭 → 즉시 반영
    ecoBtn.click();
    await new Promise((r) => setTimeout(r, 500));
    assert.equal(document.documentElement.dataset.gfxQuality, 'eco', 'html data-gfx-quality = eco');
    assert.equal(document.body.classList.contains('perf-eco'), true, 'body.perf-eco 켜짐');
    assert.equal(localStorage.getItem(GFX_QUALITY_STORAGE_KEY), 'eco', 'localStorage 에 eco 저장');
    assert.equal(getPixiQuality(), 'eco', 'Pixi 품질 eco');
    assert.equal(getComputedStyle(document.body, '::after').display, 'none', '쾌적 모드: 종이 결 비표시');
    const ecoBtnAfter = document.querySelector('[data-action="set-gfx-quality"][data-quality="eco"]');
    assert.equal(ecoBtnAfter.classList.contains('active'), true, '쾌적 모드 활성 표시');

    // 시트 닫고 마을로
    await closeOverlay();
    await waitFor(() => window.__nyangPixi.tickerStarted === true, 3000);
    await waitFor(() => getPixiPerfSnapshot().resolution === 1, 4000);
    assert.equal(getPixiPerfSnapshot().resolution, 1, '쾌적 모드: 해상도 1 고정');
    await new Promise((r) => setTimeout(r, 900));
    const ecoFx = window.__nyangPixi.fxStats;
    assert.equal(ecoFx.glows, 0, '쾌적 모드: 글로우 OFF');
    assert.equal(ecoFx.pondShimmer, 0, '쾌적 모드: 연못 수면 반사 OFF');
    assert.equal(ecoFx.footbathShimmer, 0, '쾌적 모드: 족욕탕 반사 OFF');
    assert.equal(ecoFx.mistPillars, 0, '쾌적 모드: 빛줄기 OFF');
    assert.equal(ecoFx.pondGlints, 0, '쾌적 모드: 연못 윤슬 OFF');
    assert.equal(window.__nyangPixi.weather, 'snow', '쾌적 모드에서도 날씨 snow 유지');
    const ecoCount = window.__nyangPixi.particleCount;
    assert.ok(ecoCount < highCount, '쾌적 모드 파티클 < 고화질 (' + ecoCount + ' < ' + highCount + ')');
    assert.ok(ecoCount > 0, '쾌적 모드에도 눈은 내린다 (' + ecoCount + ')');

    // 고화질 복귀 → 즉시 원래대로
    document.querySelector('[data-action="open-world-panel"][data-panel="album"]').click();
    await waitFor(() => document.getElementById('overlayRoot').classList.contains('open'), 5000);
    document.querySelector('[data-action="set-album-tab"][data-tab="settings"]').click();
    await new Promise((r) => setTimeout(r, 350));
    document.querySelector('[data-action="set-gfx-quality"][data-quality="high"]').click();
    await new Promise((r) => setTimeout(r, 400));
    assert.equal(document.documentElement.dataset.gfxQuality, 'high', '고화질 복귀 data-gfx-quality');
    assert.equal(localStorage.getItem(GFX_QUALITY_STORAGE_KEY), 'high', 'localStorage high 저장');
    await closeOverlay();
    await waitFor(() => window.__nyangPixi.tickerStarted === true, 3000);
    await waitFor(() => getPixiPerfSnapshot().resolution > 1, 4000);
    assert.ok(getPixiPerfSnapshot().resolution > 1, '고화질 복귀: 해상도 복원 (' + getPixiPerfSnapshot().resolution + ')');
    assert.notEqual(getComputedStyle(document.body, '::after').display, 'none', '고화질 복귀: 종이 결 다시 표시');
    await new Promise((r) => setTimeout(r, 900));
    assert.ok(window.__nyangPixi.fxStats.pondShimmer > 0, '고화질 복귀: 수면 반사 복원');
    assert.ok(window.__nyangPixi.fxStats.glows > 0, '고화질 복귀: 글로우 복원');

    // 이벤트·함수 계약
    assert.equal(typeof setPixiQuality, 'function');
    assert.equal(typeof isPixiUiPaused, 'function');
    assert.equal(typeof getGfxQuality, 'function');
    assert.equal(typeof initGfxQuality, 'function');
    assert.equal(GFX_QUALITY_CHANGE_EVENT, 'nyang:gfx-quality-change');
    assert.equal(getPixiStatus().quality, 'high', 'getPixiStatus.quality');
    assert.equal(getPixiStatus().uiPaused, false, 'getPixiStatus.uiPaused false');
  } finally {
    await closeAnyModal();
    await setWeatherPreview('auto');
    try { setGfxQuality('high'); } catch { /* ignore */ }
    try { setPixiUiPaused(false); } catch { /* ignore */ }
  }
});
