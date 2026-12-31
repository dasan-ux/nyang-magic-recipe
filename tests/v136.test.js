// 냥이네 마법의 레시피 v136 — 기능 창 위 날씨·분위기 효과 가림 (레이어 순서 계약)
//  사용자: "각 기능에 들어가면 날씨 효과가 안보였으면 좋겠어" / "배경에는 그대로 보이고!"
//  1) 실제 원인: .hud-bottom-scrim(z49)이 기능 시트(.overlay-sheet-layer z46)·드로어(z44)보다 위에 있어
//     마법의 가마솥·의상실·오락실·기록 게시판 창 아래쪽 버튼 줄을 어두운 안개 그라데이션으로 덮었다.
//     → 배경 전용 토큰 --z-hud-bottom-scrim(43)으로 내려 기능 창 아래로 보낸다(마을 배경에서는 그대로).
//  2) 날씨·분위기 레이어 전체(마을 DOM .world-weather-fx · Pixi .pixi-world-layer z3, 테마 입자 z4,
//     방 창문 .weather-fx-layer z5)를 CSS 토큰으로 묶어 '날씨 < 스크림 43 < 드로어 44 < 기능 시트 46
//     < 모달 120 < 헤더 130 < 토스트 140' 순서를 고정한다.
//  3) 기능 창이 열려도 날씨 입자는 계속 돈다(배경에 그대로 보임) — 창 안쪽에는 날씨가 없다(불투명 표면).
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

// 날씨·분위기 레이어(기능 창 뒤에 있어야 하는 것들)
const WEATHER_SELECTORS = [
  '.world-weather-fx', '#worldWeatherFx', '.pixi-world-layer', '#pixiWorldMount',
  '.weather-fx-layer', '#roomWeatherFx', '.village-theme-particles', '.vth-particle',
  '.wfx-snow', '.wfx-rain', '.wfx-drop', '.wfx-flake', '.world-period-veil',
  '.village-night-glow', '.room-sunshafts', '.hud-bottom-scrim'
];

function isWeatherNode(el) {
  if (!el || el.nodeType !== 1) return false;
  try { return !!el.closest(WEATHER_SELECTORS.join(',')); } catch { return false; }
}

async function setWeatherPreview(mode) {
  const ws = await import('/js/weatherSky.js');
  let s = ws.getWeatherFxState(); let n = 0;
  while (s.mode !== mode && n++ < 14) { ws.cycleWeatherPreview(); s = ws.getWeatherFxState(); }
  return s;
}

function zNum(sel, root = document) {
  const el = root.querySelector(sel);
  if (!el) return null;
  const z = getComputedStyle(el).zIndex;
  return z === 'auto' ? null : Number(z);
}

// 지금 배경(마을) 쪽 날씨 입자가 돌고 있는지 — Pixi 가 활성일 땐 Pixi 날씨, 폴백일 땐 DOM 입자
function backgroundWeatherState(cond) {
  const out = { dom: null, pixi: null, roomSnow: null, active: false };
  const viewport = document.getElementById('worldViewport');
  const worldFx = document.getElementById('worldWeatherFx');
  out.wxCond = viewport ? viewport.dataset.wxCond : null;
  out.wxActive = viewport ? viewport.dataset.wxActive : null;
  if (worldFx) {
    out.fxClass = worldFx.className;
    out.worldFxDisplay = getComputedStyle(worldFx).display;
    const snowLayer = worldFx.querySelector('.wfx-snow');
    const rainLayer = worldFx.querySelector('.wfx-rain');
    out.dom = {
      snowDisplay: snowLayer ? getComputedStyle(snowLayer).display : null,
      rainDisplay: rainLayer ? getComputedStyle(rainLayer).display : null,
      flakes: worldFx.querySelectorAll('.wfx-flake').length,
      drops: worldFx.querySelectorAll('.wfx-drop').length
    };
  }
  const pixi = window.__nyangPixi;
  out.pixi = pixi ? { active: !!pixi.active, weather: pixi.weather, particles: pixi.particleCount } : null;
  const roomFx = document.getElementById('roomWeatherFx');
  if (roomFx) {
    const snowLayer = roomFx.querySelector('.wfx-snow');
    const flake = roomFx.querySelector('.wfx-flake');
    out.roomSnow = {
      display: snowLayer ? getComputedStyle(snowLayer).display : null,
      flakes: roomFx.querySelectorAll('.wfx-flake').length,
      running: flake ? getComputedStyle(flake).animationName.includes('wfxSnowFall') : false
    };
  }
  return out;
}

// ===== 1) 버전 · SW · CSS 레이어 계약 =====
test('v136 버전·SW·CSS: APP_VERSION/CACHE_NAME v136 · 프리캐시 무결 · 날씨 < 스크림43 < 드로어44 < 기능시트46 < 모달120 < 헤더130 < 토스트140 토큰', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v136ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v137';"), 'APP_VERSION = v137');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('화면 전환이 느려지던 무거운 연출을 전부 가볍게 다듬었어요'), 'v137 패치노트 문구');

  const sw = await (await fetch('./sw.js?cb=v137sw')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v137';"), 'CACHE_NAME = v137');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  assert.deepEqual(assets.filter((a) => !fs.existsSync('./' + a)), [], '프리캐시 누락 파일 0');

  const css = await (await fetch('./css/styles.css?cb=v136css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.equal(css.includes('feTurbulence'), false, 'feTurbulence 0건 유지 (v133)');
  assert.equal(css.includes('mix-blend-mode: soft-light'), false, 'soft-light 0건 유지 (v133)');

  const V136_HEAD = '   v136: 기능 창 위로 날씨·분위기 효과가 절대 올라오지 않게 레이어 순서 고정';
  assert.ok(css.includes(V136_HEAD), 'v136 CSS 블록');
  const v136Css = css.slice(css.indexOf(V136_HEAD));

  // 토큰 값
  const token = (name) => {
    const m = v136Css.match(new RegExp('--' + name + ':\\s*(\\d+)\\s*;'));
    assert.ok(m, '토큰 --' + name);
    return Number(m[1]);
  };
  const z = {
    weatherWorld: token('z-weather-world'), weatherTheme: token('z-weather-theme'), weatherRoom: token('z-weather-room'),
    scrim: token('z-hud-bottom-scrim'), drawer: token('z-drawer'), overlay: token('z-overlay-sheet'),
    modal: token('z-modal'), header: token('z-header'), toast: token('z-toast')
  };
  assert.ok(z.weatherWorld < z.weatherTheme && z.weatherTheme < z.weatherRoom, '날씨 레이어 순서 (마을 < 테마 < 방)');
  assert.ok(z.weatherRoom < z.scrim, '날씨 < 하단 스크림');
  assert.ok(z.scrim < z.drawer && z.drawer < z.overlay, '하단 스크림 < 드로어 < 기능 시트 (스크림이 기능 창 위로 올라오지 않음)');
  assert.ok(z.overlay < z.modal && z.modal < z.header && z.header < z.toast, '기능 시트 < 모달 < 헤더 < 토스트');
  assert.equal(z.weatherWorld, 3, '마을 날씨 z3 유지');
  assert.equal(z.weatherTheme, 4, '테마 입자 z4 유지');
  assert.equal(z.weatherRoom, 5, '방 창문 날씨 z5 유지');
  assert.equal(z.scrim, 43, '하단 스크림 z43 (v135 z49 → 기능 시트 46 아래로)');
  assert.equal(z.drawer, 44, '드로어 z44 유지');
  assert.equal(z.overlay, 46, '기능 시트 z46 유지');
  assert.equal(z.modal, 120, '모달 z120 유지');
  assert.equal(z.header, 130, '헤더 z130 유지');
  assert.equal(z.toast, 140, '토스트 z140 유지');

  // 레이어 → 토큰 매핑
  for (const needle of [
    '.world-weather-fx { z-index: var(--z-weather-world); }',
    '.pixi-world-layer { z-index: var(--z-weather-world); }',
    '.village-theme-particles { z-index: var(--z-weather-theme); }',
    '.weather-fx-layer { z-index: var(--z-weather-room); }',
    '.hud-bottom-scrim { z-index: var(--z-hud-bottom-scrim); }',
    '.world-drawer-layer { z-index: var(--z-drawer); }',
    '.overlay-sheet-layer { z-index: var(--z-overlay-sheet); }',
    '.modal-root { z-index: var(--z-modal); }',
    '.app-header.world-header { z-index: var(--z-header); }',
    '.toast-box { z-index: var(--z-toast); }',
    '.overlay-sheet.panel-merge,', '.overlay-sheet.panel-cats,', '.overlay-sheet.panel-minigame,', '.overlay-sheet.panel-album {',
    'background-color: #FFF7E9;'
  ]) {
    assert.ok(v136Css.includes(needle), 'v136 CSS ' + needle.slice(0, 52));
  }
  assert.equal(/backdrop-filter\s*:/.test(v136Css), false, 'v136 블록 안 backdrop-filter 0건');
  // 하단 스크림 규칙 자체도 토큰을 쓴다 (v135까지의 z-index: 49 제거)
  assert.ok(css.includes('z-index: var(--z-hud-bottom-scrim, 43);'), '하단 스크림 규칙이 토큰 사용');
  assert.equal(/\.hud-bottom-scrim\s*\{[^}]*z-index:\s*49\s*;/.test(css), false, '하단 스크림 z49 규칙 없음');
});

// ===== 2) 라이브 모바일(390×844): 눈 미리보기 + 마법의 가마솥 =====
test('v136 라이브 모바일: 눈 미리보기 + 마법의 가마솥 — 배경 날씨는 계속 돌고, 창 안쪽·아래쪽에 날씨·스크림 0', async () => {
  await closeAnyModal();
  try {
    const st = await setWeatherPreview('snow');
    assert.equal(st.cond, 'snow', '눈 미리보기 활성');
    await waitFor(() => document.getElementById('worldViewport')?.dataset.wxCond === 'snow', 5000);
    await waitFor(() => !!document.getElementById('worldWeatherFx') && !!document.getElementById('roomWeatherFx'), 5000);
    await new Promise((r) => setTimeout(r, 350));

    // --- 창을 열기 전: 마을 배경 날씨가 돌고 있다 ---
    const before = backgroundWeatherState('snow');
    assert.ok(before.fxClass.includes('cond-snow'), '마을 날씨 레이어 cond-snow (' + before.fxClass + ')');
    assert.equal(before.fxClass.includes('fx-off'), false, '날씨 꺼짐 아님');
    assert.ok(before.dom.flakes === 15, 'v137: 마을 눈송이 DOM 절반 15개 (' + before.dom.flakes + ')');
    if (before.pixi && before.pixi.active) {
      assert.equal(before.pixi.weather, 'snow', 'Pixi 날씨 snow');
      assert.ok(before.pixi.particles > 0, 'Pixi 파티클 > 0 (' + before.pixi.particles + ')');
    } else {
      assert.equal(before.dom.snowDisplay, 'block', 'Pixi 폴백: 마을 DOM 눈 레이어 표시');
    }
    assert.equal(before.roomSnow.display, 'block', '방 창문 눈 레이어 표시');
    assert.equal(before.roomSnow.flakes, 15, 'v137: 방 창문 눈송이 절반 15개');
    assert.equal(before.roomSnow.running, true, '방 창문 눈 애니메이션 동작');

    const zWeatherWorld = zNum('#worldWeatherFx');
    const zPixi = zNum('#pixiWorldMount');
    const zRoomFx = zNum('#roomWeatherFx');
    const zTheme = zNum('.village-theme-particles');
    const zScrim = zNum('.hud-bottom-scrim');
    assert.equal(zWeatherWorld, 3, '마을 날씨 z3');
    assert.equal(zPixi, 3, 'Pixi 캔버스 z3');
    assert.equal(zRoomFx, 5, '방 창문 날씨 z5');
    if (zTheme !== null) assert.equal(zTheme, 4, '테마 입자 z4');
    assert.equal(zScrim, 43, '하단 스크림 z43');

    // --- 마법의 가마솥 열기 ---
    const cauldronBtn = document.querySelector('[data-action="open-world-panel"][data-panel="merge"]');
    assert.ok(cauldronBtn, '가마솥 랜드마크 버튼');
    cauldronBtn.click();
    await waitFor(() => document.querySelector('.overlay-sheet.panel-merge') && document.getElementById('overlayRoot').classList.contains('open'), 5000);
    await new Promise((r) => setTimeout(r, 350));

    const sheet = document.querySelector('.overlay-sheet.panel-merge');
    const overlayRoot = document.getElementById('overlayRoot');
    const zOverlay = zNum('#overlayRoot');
    assert.equal(zOverlay, 46, '기능 시트 레이어 z46');
    assert.ok(zWeatherWorld < zOverlay, '마을 날씨 z3 < 기능 시트 z46');
    assert.ok(zPixi < zOverlay, 'Pixi z3 < 기능 시트 z46');
    assert.ok(zRoomFx < zOverlay, '방 날씨 z5 < 기능 시트 z46');
    assert.ok(zScrim < zOverlay, '하단 스크림 z43 < 기능 시트 z46 (창 아래쪽을 덮지 않음)');

    // --- 창이 열려도 날씨 입자는 계속 돈다 (배경에 그대로 보임) ---
    const after = backgroundWeatherState('snow');
    assert.equal(after.wxCond, 'snow', '창 열림 중에도 마을 날씨 상태 snow');
    assert.equal(after.wxActive, '1', '창 열림 중에도 날씨 활성');
    assert.equal(after.worldFxDisplay, 'block', '마을 날씨 레이어 표시 유지');
    if (after.pixi && after.pixi.active) {
      assert.equal(after.pixi.weather, 'snow', '창 열림 중에도 Pixi 날씨 snow');
      assert.ok(after.pixi.particles > 0, '창 열림 중에도 Pixi 파티클 > 0');
    } else {
      assert.equal(after.dom.snowDisplay, 'block', '창 열림 중에도 마을 DOM 눈 레이어 표시');
    }
    assert.equal(after.roomSnow.display, 'block', '창 열림 중에도 방 창문 눈 표시');
    // v137: 기능 창이 열려 있는 동안 배경 월드 애니메이션은 일시정지(닫으면 즉시 재개) — 눈송이 요소·키프레임은 그대로
    const flake = document.querySelector('#roomWeatherFx .wfx-flake');
    assert.ok(flake && getComputedStyle(flake).animationName.includes('wfxSnowFall'), '눈송이 키프레임 유지');
    assert.equal(getComputedStyle(flake).animationPlayState, 'paused', 'v137: 창 열림 동안 배경 눈송이 일시정지');
    // 배경 날씨 레이어는 화면 전체(모달 뒤·위 여백 포함)를 덮는다
    const fxR = rectOf(document.getElementById('worldWeatherFx'));
    assert.ok(fxR.w >= 390 - 1 && fxR.h >= 844 - 1, '마을 날씨 레이어가 화면 전체를 덮음 (' + Math.round(fxR.w) + '×' + Math.round(fxR.h) + ')');
    const sheetR = rectOf(sheet);
    assert.ok(sheetR.t >= 60, '기능 창 위 여백(' + Math.round(sheetR.t) + 'px)에 배경 날씨가 보임');

    // --- 기능 시트 표면은 불투명 ---
    const sheetCs = getComputedStyle(sheet);
    assert.ok(!/rgba\([^)]*,\s*0?\.\d+\s*\)\s*$/.test(sheetCs.backgroundColor), '시트 배경색 불투명 (' + sheetCs.backgroundColor + ')');
    assert.ok(sheetCs.backgroundColor === 'rgb(255, 247, 233)', '시트 바탕색 #FFF7E9 (' + sheetCs.backgroundColor + ')');

    // --- 창 안쪽 히트 스택: 어느 지점도 날씨·스크림이 아니다 ---
    const pts = [
      [0.5, 0.5], [0.5, 0.12], [0.5, 0.88], [0.12, 0.5], [0.88, 0.5],
      [0.5, 0.94], [0.5, 0.985], [0.25, 0.25], [0.75, 0.8]
    ];
    for (const [fx, fy] of pts) {
      const x = sheetR.l + sheetR.w * fx, y = sheetR.t + sheetR.h * fy;
      const top = document.elementFromPoint(x, y);
      assert.ok(top && sheet.contains(top), `창 안쪽 지점(${Math.round(x)},${Math.round(y)}) 히트 = 창 내부 (${top ? top.className || top.tagName : 'null'})`);
      const stack = document.elementsFromPoint(x, y);
      assert.ok(stack.some((el) => el === sheet || sheet.contains(el)), '스택에 시트 포함');
      for (const el of stack) {
        assert.equal(isWeatherNode(el), false, '창 안쪽 히트 스택에 날씨·스크림 없음 (' + (el.id || el.className || el.tagName) + ')');
      }
    }
    // 창 바깥(상단 여백)은 헤더·배경이 먼저 — 날씨 레이어가 클릭을 가로채지 않음
    const topHit = document.elementFromPoint(195, 30);
    assert.ok(topHit && !topHit.closest('.overlay-sheet'), '창 바깥 위쪽은 헤더/배경');
    // 하단 스크림 기하: 창 아래쪽과 겹치는 영역이지만 z 가 창보다 낮아 덮지 않는다
    const scrim = document.querySelector('.hud-bottom-scrim');
    const scrimR = rectOf(scrim);
    const overlap = Math.max(0, Math.min(scrimR.r, sheetR.r) - Math.max(scrimR.l, sheetR.l)) * Math.max(0, Math.min(scrimR.b, sheetR.b) - Math.max(scrimR.t, sheetR.t));
    assert.ok(overlap > 1000, '스크림이 창 아래쪽과 같은 영역에 있음 (' + Math.round(overlap) + 'px²)');
    assert.ok(Number(getComputedStyle(scrim).zIndex) < Number(getComputedStyle(overlayRoot).zIndex), '그래도 스크림 z < 기능 시트 z — 창 위로 그려지지 않음');
  } finally {
    await closeAnyModal();
    await setWeatherPreview('auto');
  }
});

// ===== 3) 라이브 모바일(390×844): 비 미리보기 + 모달(#modalRoot) =====
test('v136 라이브 모달: 비 미리보기 + 날씨 안내 모달 — 모달(z120) 위로 날씨·스크림 0, 배경 비는 계속', async () => {
  await closeAnyModal();
  try {
    const st = await setWeatherPreview('rain');
    assert.equal(st.cond, 'rain', '비 미리보기 활성');
    await waitFor(() => document.getElementById('worldViewport')?.dataset.wxCond === 'rain', 5000);
    await new Promise((r) => setTimeout(r, 300));

    const before = backgroundWeatherState('rain');
    assert.ok(before.fxClass.includes('cond-rain'), '마을 날씨 cond-rain');
    assert.equal(before.dom.drops, 20, 'v137: 마을 빗줄기 DOM 절반 20개 (' + before.dom.drops + ')');
    if (before.pixi && before.pixi.active) assert.equal(before.pixi.weather, 'rain', 'Pixi 날씨 rain');
    else assert.equal(before.dom.rainDisplay, 'block', 'Pixi 폴백: 마을 DOM 비 레이어 표시');

    // 날짜·날씨 위젯 → 오늘의 날씨 보너스 모달 (modalRoot)
    const widget = document.getElementById('worldDateTimeWidget');
    assert.ok(widget, '날짜·날씨 위젯');
    widget.click();
    await waitFor(() => document.querySelector('#modalRoot .modal-card'), 5000);
    await new Promise((r) => setTimeout(r, 300));

    const card = document.querySelector('#modalRoot .modal-card');
    const zModal = zNum('#modalRoot');
    assert.equal(zModal, 120, '모달 레이어 z120');
    assert.ok(zNum('#worldWeatherFx') < zModal, '마을 날씨 z3 < 모달 z120');
    assert.ok(zNum('#pixiWorldMount') < zModal, 'Pixi z3 < 모달 z120');
    assert.ok(zNum('.hud-bottom-scrim') < zModal, '스크림 z43 < 모달 z120');

    // 배경 비는 그대로 돈다
    const after = backgroundWeatherState('rain');
    assert.equal(after.wxCond, 'rain', '모달 열림 중 마을 날씨 rain');
    if (after.pixi && after.pixi.active) {
      assert.equal(after.pixi.weather, 'rain', '모달 열림 중에도 Pixi 비 계속');
      assert.ok(after.pixi.particles > 0, '모달 열림 중에도 Pixi 파티클 > 0');
    } else {
      assert.equal(after.dom.rainDisplay, 'block', '모달 열림 중에도 마을 DOM 비 레이어 표시');
    }
    assert.equal(after.worldFxDisplay, 'block', '마을 날씨 레이어 표시 유지');

    // 모달 안쪽 히트 스택에 날씨·스크림 없음
    const r = rectOf(card);
    for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.1], [0.5, 0.9], [0.15, 0.5], [0.85, 0.5]]) {
      const x = Math.max(2, Math.min(388, r.l + r.w * fx)), y = Math.max(2, Math.min(842, r.t + r.h * fy));
      const top = document.elementFromPoint(x, y);
      assert.ok(top && card.contains(top), `모달 안쪽(${Math.round(x)},${Math.round(y)}) 히트 = 모달 내부`);
      for (const el of document.elementsFromPoint(x, y)) {
        assert.equal(isWeatherNode(el), false, '모달 히트 스택에 날씨·스크림 없음 (' + (el.id || el.className || el.tagName) + ')');
      }
    }
    // 모달 표면 불투명
    const cs = getComputedStyle(card);
    assert.ok(!/rgba\([^)]*,\s*0?\.\d+\s*\)\s*$/.test(cs.backgroundColor) || cs.backgroundImage.includes('data:') || cs.backgroundImage !== 'none', '모달 카드 표면 불투명/이미지');
  } finally {
    await closeAnyModal();
    await setWeatherPreview('auto');
  }
});

// ===== 4) 라이브 PC(1440×900) — iframe 뷰포트로 실제 미디어쿼리 재현: 비 + 마법의 가마솥 =====
test('v136 라이브 PC(1440×900): 비 미리보기 + 마법의 가마솥 — 창 안쪽 깨끗 · z 순서 유지 · 배경 비 계속', async () => {
  await closeAnyModal();
  const frame = document.createElement('iframe');
  frame.src = './index.html?pc136=1';
  frame.style.cssText = 'position:fixed;left:0;top:0;width:1440px;height:900px;border:0;z-index:99999;background:#fff;';
  document.body.appendChild(frame);
  try {
    await new Promise((res) => frame.addEventListener('load', res, { once: true }));
    const w = frame.contentWindow, d = frame.contentDocument;
    assert.equal(w.innerWidth, 1440, 'iframe 뷰포트 1440');
    await waitFor(() => d.querySelector('#worldDateTimeWidget') && d.getElementById('worldWeatherFx'), 8000);
    for (let i = 0; i < 10; i++) {
      const c = d.querySelector('.modal-backdrop [data-action="close-modal"]')
        || d.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
        || d.querySelector('.modal-backdrop [data-action="geo-notice-skip"]')
        || d.querySelector('#overlayRoot [data-action="close-overlay"]');
      if (!c) break;
      c.click();
      await new Promise((r) => setTimeout(r, 220));
    }
    await new Promise((r) => setTimeout(r, 600));
    // iframe 안에서 비 미리보기로 순환
    const script = d.createElement('script');
    script.type = 'module';
    script.textContent = "import('/js/weatherSky.js').then((ws) => { let s = ws.getWeatherFxState(); let n = 0; while (s.mode !== 'rain' && n++ < 14) { ws.cycleWeatherPreview(); s = ws.getWeatherFxState(); } });";
    d.body.appendChild(script);
    await waitFor(() => d.getElementById('worldViewport').dataset.wxCond === 'rain', 6000);
    await new Promise((r) => setTimeout(r, 400));

    const zOf = (sel) => { const el = d.querySelector(sel); if (!el) return null; const z = w.getComputedStyle(el).zIndex; return z === 'auto' ? null : Number(z); };
    assert.equal(zOf('#worldWeatherFx'), 3, 'PC: 마을 날씨 z3');
    assert.equal(zOf('#pixiWorldMount'), 3, 'PC: Pixi z3');
    assert.equal(zOf('.hud-bottom-scrim'), 43, 'PC: 하단 스크림 z43');
    assert.equal(zOf('#overlayRoot'), 46, 'PC: 기능 시트 z46');
    assert.equal(zOf('#modalRoot'), 120, 'PC: 모달 z120');

    const btn = d.querySelector('[data-action="open-world-panel"][data-panel="merge"]');
    assert.ok(btn, 'PC: 가마솥 버튼');
    btn.click();
    await waitFor(() => d.querySelector('.overlay-sheet.panel-merge') && d.getElementById('overlayRoot').classList.contains('open'), 6000);
    await new Promise((r) => setTimeout(r, 350));

    const sheet = d.querySelector('.overlay-sheet.panel-merge');
    const sr = sheet.getBoundingClientRect();
    assert.ok(zOf('.hud-bottom-scrim') < zOf('#overlayRoot'), 'PC: 스크림 z43 < 기능 시트 z46');
    const cs = w.getComputedStyle(sheet);
    assert.equal(cs.backgroundColor, 'rgb(255, 247, 233)', 'PC: 시트 불투명 바탕색');
    assert.equal(d.getElementById('worldViewport').dataset.wxCond, 'rain', 'PC: 창 열림 중에도 날씨 rain');
    assert.equal(w.getComputedStyle(d.getElementById('worldWeatherFx')).display, 'block', 'PC: 마을 날씨 레이어 표시');
    assert.ok(d.querySelectorAll('#roomWeatherFx .wfx-flake, #roomWeatherFx .wfx-drop').length > 0, 'PC: 방 창문 날씨 입자 존재');

    for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.12], [0.5, 0.9], [0.5, 0.98], [0.15, 0.5], [0.85, 0.85]]) {
      const x = sr.left + sr.width * fx, y = sr.top + sr.height * fy;
      const top = d.elementFromPoint(x, y);
      assert.ok(top && sheet.contains(top), `PC: 창 안쪽(${Math.round(x)},${Math.round(y)}) 히트 = 창 내부`);
      for (const el of d.elementsFromPoint(x, y)) {
        assert.equal(isWeatherNode(el), false, 'PC: 창 히트 스택에 날씨·스크림 없음 (' + (el.id || el.className || el.tagName) + ')');
      }
    }
    const scrimR = d.querySelector('.hud-bottom-scrim').getBoundingClientRect();
    assert.ok(scrimR.top < sr.bottom && scrimR.bottom > sr.top, 'PC: 스크림이 창 아래쪽과 같은 영역');
    assert.ok(Number(w.getComputedStyle(d.querySelector('.hud-bottom-scrim')).zIndex) < Number(w.getComputedStyle(d.getElementById('overlayRoot')).zIndex), 'PC: 그래도 스크림이 창 아래');
  } finally {
    frame.remove();
    await new Promise((r) => setTimeout(r, 200));
  }
});
