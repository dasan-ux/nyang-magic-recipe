// 냥이네 마법의 레시피 v122 — 📱 iOS Safari·터치 최적화 + 4변·4모서리 개별 자연 안개
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행)
//
// - js/pixiWorld.js: 클립 rect 캐시(가만히 있을 때 getBoundingClientRect 0회/프레임) ·
//   iOS/Safari resolution 상한 1.5 · 파티클 예산 68% 캡 · preserveDrawingBuffer:false / powerPreference:'default'
// - css/styles.css: 4변(.mist-n/s/w/e)·4모서리(.mist-nw/ne/sw/se) 미러 없는 개별 안개 배경 ·
//   HUD/시트 blur(8~12px) → 0~4px (+ iOS @supports 경량 스타일) · will-change: left, top 제거 ·
//   버튼·탭·독·퀵바·랜드마크·고양이 액터 touch-action: manipulation (월드 드래그 none 유지)
// - js/app.js: WORLD_TOUCH_DRAG_SLOP = 11 (모바일 손가락 탭/드래그 판정)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  PIXI_RESOLUTION_CAP_DEFAULT, PIXI_RESOLUTION_CAP_IOS, PIXI_PARTICLE_CAP_SMALL, PIXI_PARTICLE_CAP_IOS,
  detectPixiDevice, readPixiDevice, computePixiDpr, computePixiResolution,
  computePixiParticleScale, computePixiParticleCount, computeClipCacheKey,
  getPixiClipCacheStats, getPixiPerfSnapshot, refreshPixiScene
} from '../js/pixiWorld.js';
import { getWeatherFxState, cycleWeatherPreview } from '../js/weatherSky.js';

const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const DESKTOP_CHROME_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MAC_SAFARI_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';

const MIST_EDGES = ['n', 's', 'w', 'e'];
const MIST_CORNERS = ['nw', 'ne', 'sw', 'se'];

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
  for (let i = 0; i < 8; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]');
    if (!closer) break;
    closer.click();
    await new Promise((r) => setTimeout(r, 280));
  }
}

async function resetPreviewToAuto() {
  for (let i = 0; i < 12 && getWeatherFxState().mode !== 'auto'; i++) cycleWeatherPreview();
}

// CSS 에서 선택자가 정확히 selector 인 규칙 블록 본문들을 모은다 (선택자 앞 주석 제거)
function ruleBlocks(css, selector) {
  const out = [];
  const re = /(?:^|\n)([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const sel = m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' ');
    if (sel === selector) out.push(m[2]);
  }
  return out;
}
function mistBackground(css, selector) {
  const bg = [];
  for (const body of ruleBlocks(css, selector)) {
    const idx = body.search(/\bbackground\s*:/);
    if (idx >= 0) bg.push(body.slice(idx).replace(/\s+/g, ' ').trim());
  }
  return bg.join(' ');
}
function mistBlockText(css, selector) {
  return ruleBlocks(css, selector).join('\n');
}
// background 문자열에서 radial-gradient 의 'at X% Y%' 중심 좌표 목록
function puffCenters(bg) {
  return [...String(bg).matchAll(/at\s+([\d.]+)%\s+([\d.]+)%/g)].map((m) => [Number(m[1]), Number(m[2])]);
}
// 좌우·상하 대칭 반전 비교: 같거나 미러면 '닮음' → true
function sameOrMirrored(listA, listB) {
  const near = (a, b) => Math.abs(a - b) <= 1.5;
  const flips = [(x, y) => [x, y], (x, y) => [100 - x, y], (x, y) => [x, 100 - y], (x, y) => [100 - x, 100 - y]];
  for (const f of flips) {
    const flipped = listA.map(([x, y]) => f(x, y));
    const allMatch = flipped.every(([fx, fy]) => listB.some(([bx, by]) => near(fx, bx) && near(fy, by)));
    if (allMatch && flipped.length === listB.length) return true;
  }
  return false;
}

// ===== 1) 버전 · 프리캐시 · WebGL 옵션 =====
test('v122 버전·프리캐시: APP_VERSION·CACHE_NAME 최신 · 패치노트 · 누락/중복 0 · mask-image 0 · WebGL iOS 친화 옵션', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v122ver')).text();
  // v123부터 버전 문자열은 최신 버전으로 바뀌므로 정규식으로 완화 — v122 기능(Pixi 옵션·안개·터치)은 아래 테스트로 확인한다
  assert.match(appSrc, /const APP_VERSION = 'v\d+';/, 'APP_VERSION 최신 버전 표기');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');

  const sw = await (await fetch('./sw.js?cb=v122ver')).text();
  assert.match(sw, /const CACHE_NAME = 'nyang-magic-recipe-v\d+';/, 'CACHE_NAME 최신 버전 표기');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');

  const css = await (await fetch('./css/styles.css?cb=v122ver')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');

  const pixiSrc = await (await fetch('./js/pixiWorld.js?cb=v122ver')).text();
  assert.ok(pixiSrc.includes('preserveDrawingBuffer: false'), 'preserveDrawingBuffer: false 명시');
  assert.ok(pixiSrc.includes("powerPreference: 'default'"), "powerPreference: 'default'");
  assert.ok(pixiSrc.includes('antialias: false'), 'antialias: false 유지');
  assert.ok(pixiSrc.includes('backgroundAlpha: 0'), 'backgroundAlpha: 0 유지');
});

// ===== 2) 4변 · 4모서리 개별 자연 안개 — 미러 0건 =====
test('v122 안개 CSS: mist-n/s/w/e · mist-nw/ne/sw/se 각각 다른 배경·미러 반전 0건 · radial-gradient 만 · filter blur 없음', async () => {
  const css = await (await fetch('./css/styles.css?cb=v122fog')).text();

  // 미러 반전 제거: .mist-s / .mist-e / 4모서리 블록 어디에도 transform: scaleX/scaleY 가 없어야 한다
  for (const sel of ['.mist-s', '.mist-e', '.mist-corner.mist-nw', '.mist-corner.mist-ne', '.mist-corner.mist-sw', '.mist-corner.mist-se']) {
    const text = mistBlockText(css, sel);
    assert.ok(text.length > 0, sel + ' 규칙 존재');
    assert.equal(/transform\s*:/.test(text), false, sel + ' 에 미러 transform 없음');
  }
  // 4변 공통 배경 규칙(예전 .mist-n, .mist-s { background: ... })은 없애고 변별 배경으로 분리
  assert.equal(/\.mist-n,\s*\.mist-s\s*\{\s*background/.test(css), false, '공통 .mist-n,.mist-s 배경 제거');
  assert.equal(/\.mist-w,\s*\.mist-e\s*\{\s*background/.test(css), false, '공통 .mist-w,.mist-e 배경 제거');

  const bgs = {};
  for (const n of MIST_EDGES) bgs['e-' + n] = mistBackground(css, '.mist-' + n);
  for (const c of MIST_CORNERS) bgs['c-' + c] = mistBackground(css, '.mist-corner.mist-' + c);

  const keys = Object.keys(bgs);
  for (const k of keys) {
    const bg = bgs[k];
    assert.ok(bg.length > 200, k + ' background 정의');
    assert.ok((bg.match(/radial-gradient\(/g) || []).length >= 5, k + ' 구름 퍼프 5개 이상');
    assert.equal(bg.includes('filter'), false, k + ' filter 없음');
    assert.equal(bg.includes('linear-gradient'), false, k + ' 난수 그라디언트만(직선 띠 없음)');
  }
  // 8개 배경 문자열이 모두 서로 다르다
  assert.equal(new Set(keys.map((k) => bgs[k])).size, keys.length, '4변+4모서리 8개 background 모두 서로 다름');
  // 변끼리 / 모서리끼리 좌표가 같거나 대칭 반전이 아니다
  for (const n of MIST_EDGES) assert.ok(puffCenters(bgs['e-' + n]).length >= 6, `mist-${n} 퍼프 6개 이상`);
  for (const c of MIST_CORNERS) assert.ok(puffCenters(bgs['c-' + c]).length >= 5, `mist-${c} 퍼프 5개 이상`);
  for (let i = 0; i < MIST_EDGES.length; i++) {
    for (let j = i + 1; j < MIST_EDGES.length; j++) {
      const a = puffCenters(bgs['e-' + MIST_EDGES[i]]), b = puffCenters(bgs['e-' + MIST_EDGES[j]]);
      assert.equal(sameOrMirrored(a, b), false, `mist-${MIST_EDGES[i]} ↔ mist-${MIST_EDGES[j]} 같은/미러 배치 아님`);
    }
  }
  for (let i = 0; i < MIST_CORNERS.length; i++) {
    for (let j = i + 1; j < MIST_CORNERS.length; j++) {
      const a = puffCenters(bgs['c-' + MIST_CORNERS[i]]), b = puffCenters(bgs['c-' + MIST_CORNERS[j]]);
      assert.equal(sameOrMirrored(a, b), false, `mist-${MIST_CORNERS[i]} ↔ mist-${MIST_CORNERS[j]} 같은/미러 배치 아님`);
    }
  }
  // 안개 블록에는 filter: blur / mask 가 없다
  const secStart = css.indexOf('.mist-edge {');
  const secEnd = css.indexOf('.mist-corner.mist-se {');
  assert.ok(secStart > 0 && secEnd > secStart, '안개 CSS 구역 위치');
  const section = css.slice(secStart, secEnd + 400);
  assert.equal(/filter\s*:\s*blur/.test(section), false, '안개에 filter blur 없음');
  assert.equal(section.includes('mask'), false, '안개 구역에 mask 없음');

  // 라이브 DOM: 잠긴 존 안개(.zone-fog)의 4변·4모서리 실측 — 미러 transform 없음 · 8개 computed backgroundImage 모두 다름
  await closeAnyModal();
  const fog = document.querySelector('.zone-fog');
  assert.ok(fog, '미오픈 존 안개(.zone-fog) 존재');
  const els = [];
  for (const n of MIST_EDGES) {
    const el = fog.querySelector('.mist-edge.mist-' + n);
    assert.ok(el, `.zone-fog 안에 .mist-${n}`);
    els.push(el);
  }
  for (const c of MIST_CORNERS) {
    const el = fog.querySelector('.mist-corner.mist-' + c);
    assert.ok(el, `.zone-fog 안에 .mist-corner.mist-${c}`);
    els.push(el);
  }
  const computedBgs = els.map((el) => getComputedStyle(el).backgroundImage);
  const computedTf = els.map((el) => getComputedStyle(el).transform);
  for (let i = 0; i < els.length; i++) {
    assert.equal(computedTf[i], 'none', '미러 transform 없음 (' + els[i].className + ')');
    assert.ok(computedBgs[i].includes('radial-gradient'), 'radial-gradient 배경 (' + els[i].className + ')');
  }
  assert.equal(new Set(computedBgs).size, 8, '라이브 computed backgroundImage 8개 모두 서로 다름');
});

// ===== 3) 클립 rect 캐시 — 가만히 있을 때 getBoundingClientRect 0회/프레임 =====
test('v122 클립 rect 캐시: 카메라·뷰포트·DOM 리비전이 그대로면 DOM rect 를 다시 읽지 않는다 (idle 0회/프레임)', async () => {
  // 순수 키 함수: 카메라 x/y/scale · 뷰포트 · 리비전 중 하나라도 바뀔 때만 키가 달라진다
  const cam = { x: 2420, y: 1610, scale: 0.66 };
  const k0 = computeClipCacheKey(cam, 390, 844, 0);
  assert.equal(computeClipCacheKey({ ...cam }, 390, 844, 0), k0, '같은 값 → 같은 키');
  assert.notEqual(computeClipCacheKey({ ...cam, x: 2421 }, 390, 844, 0), k0, '카메라 x 변경 → 새 키');
  assert.notEqual(computeClipCacheKey({ ...cam, y: 1611 }, 390, 844, 0), k0, '카메라 y 변경 → 새 키');
  assert.notEqual(computeClipCacheKey({ ...cam, scale: 0.67 }, 390, 844, 0), k0, '카메라 scale 변경 → 새 키');
  assert.notEqual(computeClipCacheKey(cam, 391, 844, 0), k0, '뷰포트 폭 변경 → 새 키');
  assert.notEqual(computeClipCacheKey(cam, 390, 845, 0), k0, '뷰포트 높이 변경 → 새 키');
  assert.notEqual(computeClipCacheKey(cam, 390, 844, 1), k0, 'DOM 리비전 변경 → 새 키');

  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await closeAnyModal();
  await resetPreviewToAuto();
  await new Promise((r) => setTimeout(r, 1400)); // 초기 마운트·정착 타이머(140/460ms)가 끝날 때까지

  const room = document.querySelector('.wm-room-wrap');
  assert.ok(room, '.wm-room-wrap 방 엘리먼트 존재');
  const orig = room.getBoundingClientRect.bind(room);
  let roomCalls = 0;
  room.getBoundingClientRect = function () { roomCalls += 1; return orig(); };
  try {
    const s1 = getPixiClipCacheStats();
    await new Promise((r) => setTimeout(r, 1000));
    const s2 = getPixiClipCacheStats();
    assert.equal(s2.reads - s1.reads, 0, 'idle 1초 동안 rect 재읽기 0회');
    assert.equal(s2.domReads - s1.domReads, 0, 'idle 1초 동안 DOM rect 읽기 0회');
    assert.equal(roomCalls, 0, 'idle 중 방 getBoundingClientRect 호출 0회');
    assert.ok(s2.skippedFrames - s1.skippedFrames >= 10, `idle 중 캐시 히트로 건너뛴 프레임 (${s2.skippedFrames - s1.skippedFrames})`);
    assert.ok(s2.cachedRectCount >= 1, '캐시된 제외 사각형 유지');

    // DOM 변경(강제 무효화) 뒤에는 한 번만 다시 읽고, 그 다음부터 다시 0회/프레임
    refreshPixiScene();
    const s3 = getPixiClipCacheStats();
    assert.equal(s3.reads - s2.reads, 1, '무효화 후 정확히 1회 재읽기');
    assert.ok(s3.domReads - s2.domReads >= 1, '무효화 후 DOM rect 재읽기 발생');
    assert.ok(roomCalls >= 1, '무효화 후 방 rect 재읽기');
    const callsAfterForce = roomCalls;
    await new Promise((r) => setTimeout(r, 900));
    const s4 = getPixiClipCacheStats();
    assert.equal(s4.reads - s3.reads, 0, '재읽기 후 다시 idle 0회');
    assert.equal(roomCalls, callsAfterForce, '재읽기 후 idle 동안 방 rect 추가 호출 0회');
    await new Promise((r) => setTimeout(r, 700));
    assert.ok(getPixiClipCacheStats().skippedFrames > s4.skippedFrames, '다시 캐시 히트 중');
  } finally {
    room.getBoundingClientRect = orig;
  }
});

// ===== 4) iOS Safari GPU 메모리 보호 — resolution 1.5 클램프 · 파티클 예산 =====
test('v122 iOS 기기 프로필: iPhone·Safari resolution 상한 1.5·파티클 68% · 데스크톱/안드로이드 2·100% 유지', async () => {
  assert.equal(PIXI_RESOLUTION_CAP_DEFAULT, 2);
  assert.equal(PIXI_RESOLUTION_CAP_IOS, 1.5);
  assert.ok(PIXI_PARTICLE_CAP_IOS >= 0.65 && PIXI_PARTICLE_CAP_IOS <= 0.70, 'iOS 파티클 캡 65~70%');
  assert.equal(PIXI_PARTICLE_CAP_SMALL, 0.62);

  const iphone = detectPixiDevice({ ua: IPHONE_UA, platform: 'iPhone', maxTouchPoints: 5 });
  assert.equal(iphone.isIOS, true, 'iPhone = iOS');
  assert.equal(iphone.isSafari, true, 'iPhone Safari');
  assert.equal(iphone.resolutionCap, 1.5, 'iPhone resolution 상한 1.5');
  assert.equal(iphone.particleScale, PIXI_PARTICLE_CAP_IOS, 'iPhone 파티클 68%');
  // iPadOS(데스크톱 UA + MacIntel + 멀티터치)
  const ipad = detectPixiDevice({ ua: MAC_SAFARI_UA, platform: 'MacIntel', maxTouchPoints: 5 });
  assert.equal(ipad.isIOS, true, 'iPadOS = iOS');
  assert.equal(ipad.resolutionCap, 1.5, 'iPadOS resolution 상한 1.5');
  // macOS Safari
  const macSafari = detectPixiDevice({ ua: MAC_SAFARI_UA, platform: 'MacIntel', maxTouchPoints: 0 });
  assert.equal(macSafari.isIOS, false);
  assert.equal(macSafari.isSafari, true, 'macOS Safari');
  assert.equal(macSafari.resolutionCap, 1.5, 'Safari resolution 상한 1.5');
  // v133: Android Mobile · 작은 화면도 1.5x 캡 — 데스크톱 크롬만 2 · 100% 유지
  const android = detectPixiDevice({ ua: ANDROID_UA, platform: 'Linux armv8l', maxTouchPoints: 5 });
  assert.equal(android.isIOS, false);
  assert.equal(android.isSafari, false);
  assert.equal(android.resolutionCap, 1.5, 'v133: 안드로이드 모바일 상한 1.5');
  assert.equal(android.isMobile, true, 'v133: 안드로이드 모바일 = isMobile');
  assert.equal(android.particleScale, 1);
  const smallViewport = detectPixiDevice({ ua: DESKTOP_CHROME_UA, platform: 'Win32', maxTouchPoints: 0, small: true });
  assert.equal(smallViewport.resolutionCap, 1.5, 'v133: 작은 화면은 UA 무관 1.5');
  const desktop = detectPixiDevice({ ua: DESKTOP_CHROME_UA, platform: 'Win32', maxTouchPoints: 0 });
  assert.equal(desktop.resolutionCap, 2, '데스크톱 상한 2 유지');
  assert.equal(desktop.isSafari, false);

  // resolution 클램프: 3× 고해상도 폭주 방지
  assert.equal(computePixiDpr(3, 1.5), 1.5, 'DPR 3 → iOS 1.5');
  assert.equal(computePixiDpr(2, 1.5), 1.5, 'DPR 2 → iOS 1.5');
  assert.equal(computePixiDpr(1, 1.5), 1, 'DPR 1 유지');
  assert.equal(computePixiDpr(2.75), 2, '기본 cap 2 유지');
  assert.equal(computePixiResolution(390, 844, 3, 1.5), 1.5, 'iPhone 390×844 DPR3 → 1.5');
  assert.equal(computePixiResolution(390, 844, 3), 2, '비-iOS 390×844 DPR3 → 2 (기존 유지)');
  assert.equal(computePixiResolution(1280, 720, 2, 1.5), 1.5, 'Safari PC DPR2 → 1.5');
  assert.ok(computePixiResolution(2560, 1440, 2, 1.5) <= 4096 / 2560 + 1e-9, '백버퍼 4096px 상한 유지');
  assert.equal(computePixiResolution(390, 844, 2, 1.5), 1.5, 'iPhone 390×844 DPR2 → 1.5');

  // 파티클 예산
  assert.equal(computePixiParticleCount(104, { small: false, isIOS: true }), Math.round(104 * 0.68), 'iOS 104 → 71 (68%)');
  assert.equal(computePixiParticleCount(104, { small: true, isIOS: false }), Math.round(104 * 0.62), '작은 화면 104 → 64 (62%)');
  assert.equal(computePixiParticleCount(104, { small: true, isIOS: true }), Math.round(104 * 0.62), '작은 iOS 화면은 더 낮은 62%');
  assert.equal(computePixiParticleCount(104, {}), 104, '데스크톱 100% 유지');
  assert.equal(computePixiParticleScale({ small: true, isSafari: true }), 0.62, '작은 Safari 화면 62%');
  assert.equal(computePixiParticleScale({ isSafari: true }), 0.68, 'Safari 68%');

  // 라이브(안드로이드 UA 하네스 390×844 DPR 2.75): v133 모바일 상한 1.5 · 실제 resolution 1.5 · 작은 화면 파티클 62%
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  const perf = getPixiPerfSnapshot();
  assert.equal(perf.isIOS, false, '하네스는 iOS 아님');
  assert.equal(perf.isSafari, false, '하네스는 Safari 아님');
  assert.equal(perf.resolutionCap, 1.5, 'v133: 하네스(모바일) resolution 상한 1.5');
  assert.ok(perf.resolution <= 1.5 + 1e-6 && perf.resolution >= 1, 'v133: 실행 resolution 1.0~1.5 (' + perf.resolution + ')');
  assert.ok(perf.adaptiveScale >= 0.66 && perf.adaptiveScale <= 1, 'v133: 적응형 배율 0.66~1 (' + perf.adaptiveScale + ')');
  assert.ok(Math.abs(perf.resolution - Math.max(1, +(1.5 * perf.adaptiveScale).toFixed(3))) < 0.02, 'v133: 실행 resolution = 1.5 × adaptiveScale');
  assert.equal(perf.fxTrim, 0.72, 'v133: 모바일 대형 글로우 trim 0.72');
  assert.equal(perf.small, true, '390×844 = small');
  assert.equal(perf.particleScale, 0.62, '하네스 파티클 62%');
  assert.ok(perf.clip && typeof perf.clip.reads === 'number', 'perf 스냅샷에 클립 캐시 통계');
  const dev = readPixiDevice();
  assert.equal(dev.isIOS, false, 'readPixiDevice() 하네스');
});

// ===== 5) 터치 최적화 — touch-action · 탭 임계값 · blur/will-change 정리 =====
test('v122 터치·GPU: 버튼/탭/독/퀵바/랜드마크/고양이 액터 touch-action manipulation · 드래그 영역 none 유지 · 탭 임계값 11px · blur 정리', async () => {
  const css = await (await fetch('./css/styles.css?cb=v122touch')).text();
  const appSrc = await (await fetch('./js/app.js?cb=v122touch')).text();

  // touch-action: manipulation 규칙에 핵심 요소가 모두 들어 있다
  const manipBlocks = [...css.matchAll(/([^{}]+)\{([^{}]*touch-action\s*:\s*manipulation[^{}]*)\}/g)];
  assert.ok(manipBlocks.length >= 1, 'touch-action: manipulation 규칙 존재');
  const manipSel = manipBlocks.map((m) => m[1]).join(',');
  for (const sel of ['button', '.nav-btn', '.wm-qbtn', '.wm-landmark', '.wm-spot-label', '.zone-sign', '.zone-slot', '.world-cat-actor', '.room-cat-actor', '.zone-mascot', '.overlay-close-btn']) {
    assert.ok(manipSel.includes(sel), 'manipulation 대상에 ' + sel);
  }
  assert.ok(manipBlocks.some((m) => m[2].includes('-webkit-tap-highlight-color: transparent')), 'tap-highlight transparent 함께 지정');

  // 월드 드래그 영역은 touch-action: none 유지
  const stageBlocks = ruleBlocks(css, '.world-stage-layer');
  assert.ok(stageBlocks.some((b) => /touch-action\s*:\s*none/.test(b)), '.world-stage-layer touch-action: none 유지');

  // 과도한 backdrop-filter(8~12px) 정리 — 남은 무거운 blur 0건, iOS @supports 경량 스타일 존재
  assert.equal(/backdrop-filter\s*:\s*blur\((?:[89]|1\d)px/.test(css), false, 'blur 8~12px 제거');
  assert.equal(/-webkit-backdrop-filter\s*:\s*blur\((?:[89]|1\d)px/.test(css), false, '-webkit blur 8~12px 제거');
  assert.ok(/@supports\s*\(-webkit-touch-callout:\s*none\)/.test(css), 'iOS @supports 경량 스타일');
  const iosIdx = css.indexOf('@supports (-webkit-touch-callout: none)');
  const iosBlock = css.slice(iosIdx, iosIdx + 900);
  assert.ok(iosBlock.includes('backdrop-filter: none'), 'iOS 에서 backdrop-filter 해제');
  assert.ok(iosBlock.includes('.world-drawer-sheet') && iosBlock.includes('.cam-ctrl-btn'), 'iOS 대상: 드로어 시트·카메라 버튼');
  assert.ok(iosBlock.includes('room-split-open .world-viewport::before'), 'iOS 대상: 분할 모드 배경 blur');
  // iOS 경량 블록이 월드 상단 HUD·하단 독의 투명 스킨을 불투명 크림으로 덮지 않는다
  assert.equal(iosBlock.includes('.app-header.world-header'), false, 'iOS 블록이 헤더 배경을 덮지 않음');
  assert.equal(iosBlock.includes('.bottom-nav.world-dock'), false, 'iOS 블록이 독 배경을 덮지 않음');
  // 헤더·독의 blur 크기가 4px 이하로 낮아졌다
  for (const sel of ['.app-header.world-header', '.bottom-nav.world-dock', '.world-drawer-sheet', '.cam-ctrl-btn']) {
    const text = mistBlockText(css, sel);
    const m = text.match(/(?:^|[^-])backdrop-filter\s*:\s*blur\((\d+(?:\.\d+)?)px\)/);
    assert.ok(m, sel + ' backdrop-filter 존재');
    assert.ok(Number(m[1]) <= 4, `${sel} blur ≤ 4px (${m[1]}px)`);
  }

  // 레이아웃 속성 will-change 제거
  assert.equal(/will-change\s*:\s*[^;]*(?:left|top|width|height)\b/.test(css), false, '레이아웃 속성 will-change 0건');
  const actorBlock = mistBlockText(css, '.room-cat-actor');
  assert.equal(actorBlock.includes('will-change'), false, '.room-cat-actor will-change 제거');

  // 드래그 임계값: 10~12px · 기존 8px 제거
  assert.match(appSrc, /const WORLD_TOUCH_DRAG_SLOP = (\d+);/);
  const slop = Number(appSrc.match(/const WORLD_TOUCH_DRAG_SLOP = (\d+);/)[1]);
  assert.ok(slop >= 10 && slop <= 12, `WORLD_TOUCH_DRAG_SLOP ${slop}px (10~12)`);
  assert.ok(appSrc.includes('if (totalDist > WORLD_TOUCH_DRAG_SLOP) touchState.moved = true;'), '터치 팬 판정에 새 임계값 사용');
  assert.equal(appSrc.includes('totalDist > 8)'), false, '기존 8px 판정 제거');
  assert.match(appSrc, /const WORLD_MOUSE_DRAG_SLOP = 6;/);
  assert.ok(appSrc.includes('> WORLD_MOUSE_DRAG_SLOP)'), '마우스 판정 상수 사용');

  // 라이브 실측: 버튼 manipulation · 월드 드래그 영역 none · 고양이 액터 manipulation
  await closeAnyModal();
  const navBtn = document.querySelector('.wm-qbtn') || document.querySelector('.nav-btn');
  assert.ok(navBtn, '월드 퀵바/독 버튼 존재');
  assert.equal(getComputedStyle(navBtn).touchAction, 'manipulation', '버튼 touch-action: manipulation');
  assert.equal(getComputedStyle(document.getElementById('worldRoot')).touchAction, 'none', '월드 드래그 영역 none');
  const actor = document.querySelector('.world-cat-actor') || document.querySelector('.room-cat-actor');
  assert.ok(actor, '고양이 액터 존재');
  assert.equal(getComputedStyle(actor).touchAction, 'manipulation', '고양이 액터 touch-action: manipulation');

  // 합성 터치로 탭/드래그 경계 실측: 8.5px·9.9px 이동은 팬 아님(작은 탭 안 씹힘), 15.6px 이동은 팬
  const el = document.elementFromPoint(200, 500) || document.getElementById('worldRoot');
  const cv = document.getElementById('worldCanvas');
  assert.ok(cv, '#worldCanvas 존재');
  const seq = (dx, dy) => {
    const t0 = cv.style.transform;
    let t = new Touch({ identifier: 7, target: el, clientX: 200, clientY: 500 });
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] }));
    t = new Touch({ identifier: 7, target: el, clientX: 200 + dx, clientY: 500 + dy });
    el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] }));
    const tf = cv.style.transform;
    el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [t] }));
    return tf !== t0;
  };
  await new Promise((r) => setTimeout(r, 900)); // 관성 카메라 정착
  assert.equal(seq(6, 6), false, '8.5px 이동은 팬 아님 (구 8px 임계값이면 팬이었음)');
  await new Promise((r) => setTimeout(r, 600));
  assert.equal(seq(7, 7), false, '9.9px 이동은 팬 아님');
  await new Promise((r) => setTimeout(r, 600));
  assert.equal(seq(11, 11), true, '15.6px 이동은 팬');
  await new Promise((r) => setTimeout(r, 500));
});
