// 냥이네 마법의 레시피 v133 — 실제 단말 버그 4종 수정 + 팬/줌 깜빡임·버벅임 최적화 + iOS 홈 화면 앱(PWA) 최적화
//  1) 눈 날씨 목도리: 배(55~87%) → 목(밴드 39~47%) 자세별 앵커 + 좌우 반전(face-left) 미러
//  2) 화관·반지형 코스튬 PNG 흰 원 → 투명 컷아웃 (flower · flw_* · hidden_sakura_halo · aura_* · mag_* · nck_*)
//  3) 상단 이벤트 배너 ↔ 좌측 할 일·선물 배지 겹침 0 (모바일 ≤520px, safe-area-left 포함)
//  4) 하단 HUD 스크림(z49): 선반·독(z50) 뒤로 월드 간판('무료 1회…')이 잘려 보이지 않게
//  5) 팬/줌 최적화: 종이 결 feTurbulence+soft-light 제거(정적 PNG normal) · 이동 레이어 CSS filter 제거 ·
//     방 빛줄기 blur/blend 제거 · translate3d · 모바일 Pixi resolution 1.5 캡 + 적응형 + 대형 가산 글로우 trim
//  6) iOS Safari·홈 화면 앱(PWA): black-translucent · manifest · apple-touch-icon · Safe Area · 터치 위생
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  PIXI_RESOLUTION_CAP_DEFAULT, PIXI_RESOLUTION_CAP_IOS, PIXI_RESOLUTION_CAP_MOBILE,
  PIXI_GLOW_SIZE_CAP, PIXI_GLOW_TRIM_SMALL, PIXI_ADAPTIVE_MIN_RES,
  computeGlowRenderSize, computeAdaptiveResolution, detectPixiDevice, readPixiDevice, getPixiPerfSnapshot
} from '../js/pixiWorld.js';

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

// PNG/WebP 이미지를 캔버스에 그려 픽셀 알파를 읽는다 (테스트 하네스는 브라우저)
async function loadPixels(url) {
  const img = new Image();
  img.src = url + (url.includes('?') ? '&' : '?') + 'cb=' + Math.random().toString(36).slice(2);
  await new Promise((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('image load failed: ' + url));
  });
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  return { w: c.width, h: c.height, data };
}
function pxAt(px, x, y) {
  const i = (y * px.w + x) * 4;
  return { r: px.data[i], g: px.data[i + 1], b: px.data[i + 2], a: px.data[i + 3] };
}

// ===== 1) 버전 · SW · CSS · 에셋 · PWA 메타 불변식 =====
test('v133 버전·SW·CSS·PWA: APP_VERSION/CACHE_NAME v133 · 종이 결 정적 PNG(normal) · feTurbulence/soft-light 0 · iOS PWA 메타·manifest·아이콘', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v133ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v133';"), 'APP_VERSION = v133');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('목도리를 목에 두르고'), 'v133 패치노트 문구');

  const sw = await (await fetch('./sw.js?cb=v133sw')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v133';"), 'CACHE_NAME = v133');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  assert.deepEqual(assets.filter((a) => !fs.existsSync('./' + a)), [], '프리캐시 누락 파일 0');
  for (const p of ['assets/ui/paper-grain.png', 'icons/icon-192.png', 'icons/apple-touch-icon.png']) {
    assert.ok(assets.includes(p), p + ' 프리캐시');
  }

  const css = await (await fetch('./css/styles.css?cb=v133css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.equal(css.includes('feTurbulence'), false, 'v133: feTurbulence 0건');
  assert.equal(css.includes('mix-blend-mode: soft-light'), false, 'v133: soft-light 0건');
  // v133 CSS 블록
  assert.ok(css.includes('   v133: 실제 단말 버그 4종 수정 + 팬/줌 깜빡임·버벅임 최적화 + iOS 홈 화면 앱(PWA) 최적화'), 'v133 CSS 블록');
  const v133Css = css.slice(css.indexOf('   v133: 실제 단말 버그 4종 수정'));
  for (const needle of [
    '.world-cat-actor.state-idle .cat-wx-scarf', '.room-cat-actor:has(.room-cat-flip.face-left) .cat-wx-scarf',
    '@media (max-width: 520px)', 'left: calc(60px + env(safe-area-inset-left, 0px))',
    '.hud-bottom-scrim', 'z-index: 49', 'filter: none !important',
    '.room-sunshafts .rs-beam',
    '-webkit-touch-callout: none', '-webkit-tap-highlight-color: transparent', 'overscroll-behavior: none',
    'env(safe-area-inset-top', 'env(safe-area-inset-left', 'env(safe-area-inset-right', 'env(safe-area-inset-bottom',
    '@media (display-mode: standalone)'
  ]) {
    assert.ok(v133Css.includes(needle), 'v133 CSS ' + needle.slice(0, 48));
  }
  assert.equal(/backdrop-filter\s*:/.test(v133Css), false, 'v133 블록 안 backdrop-filter 0건');
  assert.equal(/blur\((?:[89]|1\d|\d\d)(?:\.\d+)?px\)/.test(v133Css), false, 'v133 블록 안 무거운 blur 0건');
  // 종이 결: 정적 PNG 타일 + normal 알파 혼합 (v132 soft-light 오버레이 대체)
  const grainBlock = css.slice(css.indexOf('body::after {'), css.indexOf('body::after {') + 520);
  assert.ok(grainBlock.includes('url("../assets/ui/paper-grain.png")'), '종이 결 정적 PNG 타일');
  assert.ok(grainBlock.includes('mix-blend-mode: normal;'), '종이 결 normal 혼합');
  assert.ok(grainBlock.includes('pointer-events: none;') && grainBlock.includes('position: fixed;'), '종이 결 fixed·클릭 통과');
  assert.ok(/z-index:\s*6500;/.test(grainBlock), '종이 결 최상층 z 6500');
  // 이동 레이어 배경 filter 제거 · 방 빛줄기 filter/blend 제거
  assert.ok(css.includes('.world-viewport.period-night .village-bg-img'), '밤 배경 규칙 유지');
  assert.ok(v133Css.includes('.zone-fog'), '존 안개 filter 제거 대상');
  assert.ok(v133Css.includes('.world-viewport.period-night .house-window-glow'), '밤 창문 글로우 규칙');

  // index.html — iOS 홈 화면 앱(PWA) 메타
  const html = await (await fetch('./index.html?cb=v133html')).text();
  for (const needle of [
    'name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"',
    'name="apple-mobile-web-app-capable" content="yes"',
    'name="mobile-web-app-capable" content="yes"',
    'name="apple-mobile-web-app-status-bar-style" content="black-translucent"',
    'name="apple-mobile-web-app-title" content="마법의 레시피"',
    'name="theme-color" content="#FAF6F0"',
    'rel="manifest" href="./manifest.webmanifest"',
    'rel="apple-touch-icon" href="./icons/apple-touch-icon.png"',
    '<div class="hud-bottom-scrim" aria-hidden="true"></div>'
  ]) {
    assert.ok(html.includes(needle), 'index.html ' + needle.slice(0, 52));
  }
  assert.ok(html.indexOf('hud-bottom-scrim') < html.indexOf('dish-shelf-layer'), '하단 스크림은 선반보다 앞(아래 z)');

  // manifest — standalone · 따뜻한 색 · 192/512 아이콘 실재
  const manifest = JSON.parse(await (await fetch('./manifest.webmanifest?cb=v133mf')).text());
  assert.equal(manifest.display, 'standalone', 'manifest display standalone');
  assert.equal(manifest.start_url, './index.html', 'start_url');
  assert.equal(manifest.scope, './', 'scope');
  assert.ok(/^#(F|E|D|C)[0-9A-F]{5}$/i.test(manifest.background_color) && /^#(F|E|D|C)[0-9A-F]{5}$/i.test(manifest.theme_color), '따뜻한 배경/테마 색');
  const icon192 = manifest.icons.find((i) => i.sizes === '192x192');
  const icon512 = manifest.icons.find((i) => i.sizes === '512x512');
  assert.ok(icon192 && icon512, '192·512 아이콘 등재');
  for (const p of ['./icons/icon-192.png', './icons/apple-touch-icon.png', './icons/icon.svg']) assert.ok(fs.existsSync(p), p + ' 존재');
  const i192 = await loadPixels('./icons/icon-192.png');
  const i512 = await loadPixels('./icons/apple-touch-icon.png');
  assert.equal(i192.w, 192); assert.equal(i192.h, 192);
  assert.equal(i512.w, 512); assert.equal(i512.h, 512);
  // 종이 결 PNG 크기(가벼운 정적 타일)
  const grainHead = await fetch('./assets/ui/paper-grain.png', { method: 'HEAD' });
  assert.ok(Number(grainHead.headers.get('content-length')) < 60000, 'paper-grain.png 경량(<60KB)');
});

// ===== 2) 순수 헬퍼: 모바일 1.5x 캡 · 적응형 해상도 · 대형 글로우 상한/trim =====
test('v133 순수 헬퍼: 모바일 resolution 1.5 캡 · 적응형 해상도(하한 1.0) · 대형 가산 글로우 560 상한·모바일 0.72 trim', () => {
  assert.equal(PIXI_RESOLUTION_CAP_DEFAULT, 2, '데스크톱 기본 캡 유지');
  assert.equal(PIXI_RESOLUTION_CAP_IOS, 1.5);
  assert.equal(PIXI_RESOLUTION_CAP_MOBILE, 1.5, '모바일 캡 1.5');
  assert.equal(PIXI_GLOW_SIZE_CAP, 560, '대형 글로우 상한 560px');
  assert.equal(PIXI_GLOW_TRIM_SMALL, 0.72, '모바일 trim 0.72');
  assert.equal(PIXI_ADAPTIVE_MIN_RES, 1, '적응형 해상도 하한 1.0');

  // 글로우 렌더 크기: 640 → 560 상한, 모바일 0.72 ~403; 240 미만은 trim 없음
  assert.equal(computeGlowRenderSize(640, 1), 560, '640 → 560 상한');
  assert.equal(computeGlowRenderSize(640, 0.72), 403, '640 → 560×0.72');
  assert.equal(computeGlowRenderSize(540, 0.72), 389, '540 → 389');
  assert.equal(computeGlowRenderSize(240, 0.72), 173, '임계 240 도 trim');
  assert.equal(computeGlowRenderSize(170, 0.72), 170, '170 소형 글로우는 그대로');
  assert.equal(computeGlowRenderSize(92, 0.72), 92);
  assert.equal(computeGlowRenderSize(0, 0.72), 0);
  assert.equal(computeGlowRenderSize(NaN, 0.72), 0);
  assert.equal(computeGlowRenderSize(640, 0.5), 280, 'trim 0.5 → 560×0.5');

  // 적응형 해상도: base 1.5 × scale, 하한 1.0
  assert.equal(computeAdaptiveResolution(1.5, 1), 1.5);
  assert.equal(computeAdaptiveResolution(1.5, 0.83), 1.245);
  assert.equal(computeAdaptiveResolution(1.5, 0.66), 1, '1.5×0.66 → 하한 1.0');
  assert.equal(computeAdaptiveResolution(1, 0.66), 1, 'PC DPR1 은 그대로');
  assert.equal(computeAdaptiveResolution(2, 0.5), 1, '2×0.5=1');
  assert.equal(computeAdaptiveResolution(0, 1), 1);

  // 기기 감지: Android Mobile · small · iOS/Safari 모두 1.5, 데스크톱 2
  const android = detectPixiDevice({ ua: 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', platform: 'Linux armv8l', maxTouchPoints: 5 });
  assert.equal(android.resolutionCap, 1.5, 'Android Mobile 1.5');
  assert.equal(android.isMobile, true);
  const desktop = detectPixiDevice({ ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36', platform: 'Win32', maxTouchPoints: 0, small: false });
  assert.equal(desktop.resolutionCap, 2, '데스크톱 2 유지');
  assert.equal(desktop.isMobile, false);
  const smallDesktop = detectPixiDevice({ ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36', platform: 'Win32', maxTouchPoints: 0, small: true });
  assert.equal(smallDesktop.resolutionCap, 1.5, '작은 창은 1.5');
  const dev = readPixiDevice();
  assert.equal(dev.small, true, '하네스 390×844 = small');
  assert.equal(dev.resolutionCap, 1.5, '하네스 resolutionCap 1.5');
});

// ===== 3) 화관·반지형 코스튬 PNG: 가운데 흰 원 → 투명 컷아웃 =====
test('v133 화관 투명 컷아웃: flower·flw_*·hidden_sakura_halo·aura_*·mag_*·nck_* 가운데 알파 0 · 꽃잎/테두리는 불투명 유지 · 썸네일 동기', async () => {
  const wreaths = ['flower', 'flw_sakura', 'flw_camellia', 'flw_rose', 'flw_sunflower', 'flw_berry', 'flw_whitecamellia', 'hidden_sakura_halo'];
  const others = ['aura_moonlight', 'aura_snow', 'mag_cloud', 'mag_sun', 'nck_pearl', 'nck_bell_heart'];
  for (const id of [...wreaths, ...others]) {
    const px = await loadPixels(`./assets/costumes/${id}.png`);
    const c = pxAt(px, Math.floor(px.w / 2), Math.floor(px.h / 2));
    assert.ok(c.a <= 8, `${id}.png 가운데 투명 (alpha ${c.a})`);
    // 테두리(화관 꽃잎)는 남아 있다 — 불투명 픽셀 비율 4%~92%
    let opaque = 0;
    for (let i = 3; i < px.data.length; i += 4) if (px.data[i] > 200) opaque += 1;
    const ratio = opaque / (px.w * px.h);
    assert.ok(ratio > 0.04 && ratio < 0.92, `${id}.png 테두리 유지 (불투명 ${(ratio * 100).toFixed(1)}%)`);
  }
  // 썸네일(옷장 스와치)도 가운데가 투명
  for (const id of ['flower', 'flw_camellia', 'flw_sakura', 'hidden_sakura_halo']) {
    const th = await loadPixels(`./assets/thumbs/costumes/${id}.webp`);
    const c = pxAt(th, Math.floor(th.w / 2), Math.floor(th.h / 2));
    assert.ok(c.a <= 10, `${id} 썸네일 가운데 투명 (alpha ${c.a})`);
  }
  // 꽃잎 자체는 흰색이어도 불투명하게 남아 있어야 한다 (과도한 삭제 방지) — flower.png 위쪽 꽃잎 영역에 불투명 픽셀 존재
  const fl = await loadPixels('./assets/costumes/flower.png');
  let topOpaque = 0;
  for (let y = 0; y < Math.floor(fl.h * 0.2); y++) {
    for (let x = 0; x < fl.w; x++) if (pxAt(fl, x, y).a > 200) topOpaque += 1;
  }
  assert.ok(topOpaque > 500, 'flower.png 위쪽 꽃잎 불투명 유지 (' + topOpaque + ')');
});

// ===== 4) 라이브: 날씨 목도리 — 자세별 목 앵커·좌우 반전 미러 (배 55~87% 제거) =====
test('v133 라이브 목도리: state-run 목(좌우 반전 포함)·state-idle·state-wink·state-sleep 목 앵커 · 배 아님 · snow 조건에서 표시', async () => {
  await closeAnyModal();
  const css = await (await fetch('./css/styles.css?cb=v133scarf')).text();
  const scarfRule = css.slice(css.indexOf('.cat-wx-scarf {'), css.indexOf('.cat-wx-scarf {') + 320);
  assert.equal(/bottom:\s*13%/.test(scarfRule), false, 'v131 배 위치(bottom 13%) 제거');
  assert.ok(scarfRule.includes('top: 28%') && scarfRule.includes('left: 45%') && scarfRule.includes('width: 36%'), '기본(걷기·달리기) 목 앵커');
  assert.ok(scarfRule.includes('bottom: auto'), 'bottom auto');

  // 결정적 프로브: 화면 밖 고정 래퍼에 .world-viewport[data-wx-cond=snow] + 자세별 가짜 actor 를 만들어 계산 스타일 측정
  const probe = document.createElement('div');
  probe.className = 'world-viewport period-afternoon';
  probe.dataset.wxCond = 'snow'; probe.dataset.wxActive = '1'; probe.dataset.wxMood = 'day';
  probe.style.cssText = 'position:fixed;left:-2000px;top:0;width:390px;height:844px;pointer-events:none;';
  const mk = (stateCls, flip, happy) => {
    const a = document.createElement('div');
    a.className = `room-cat-actor world-cat-actor ${stateCls}${happy ? ' is-happy' : ''}`;
    a.style.cssText = 'width:100px;height:100px;left:0;top:0;transform:none;';
    a.innerHTML = `<div class="room-cat-body"><div class="room-cat-flip${flip ? ' face-left' : ''}"></div></div><span class="cat-wx-acc cat-wx-scarf" aria-hidden="true"></span>`;
    probe.appendChild(a);
    return a;
  };
  const cases = [
    ['run', 'state-run', false, 0.63],
    ['run-flip', 'state-run', true, 0.37],
    ['idle', 'state-idle', false, 0.48],
    ['idle-flip', 'state-idle', true, 0.52],
    ['wink', 'state-wink', false, 0.54],
    ['wink-flip', 'state-wink', true, 0.44],
    ['sleep', 'state-sleep', false, 0.58]
  ];
  document.body.appendChild(probe);
  try {
    for (const [label, stateClass, flip, expectCx] of cases) {
      const a = mk(stateClass, flip, false);
      const sc = a.querySelector('.cat-wx-scarf');
      const cs = getComputedStyle(sc);
      assert.equal(cs.display, 'block', label + ' snow → 목도리 표시');
      const leftPct = parseFloat(cs.left) / 100; // actor 100px 기준 %
      const topPct = parseFloat(cs.top) / 100;
      const widthPct = parseFloat(cs.width) / 100;
      const cx = leftPct + widthPct / 2;
      assert.ok(Math.abs(cx - expectCx) < 0.045, `${label} 목 중심 x ≈ ${expectCx} (실측 ${cx.toFixed(3)})`);
      // 밴드(아이콘 위 32%~52%)가 목 높이(33%~55%)에 온다
      const bandTop = topPct + widthPct * 0.32, bandBottom = topPct + widthPct * 0.52;
      assert.ok(bandTop >= 0.32 && bandTop <= 0.48, `${label} 밴드 위 ${bandTop.toFixed(3)}`);
      assert.ok(bandBottom >= 0.42 && bandBottom <= 0.56, `${label} 밴드 아래 ${bandBottom.toFixed(3)}`);
      const mirrored = cs.transform.includes('-1') || /matrix\(-1/.test(cs.transform);
      assert.equal(mirrored, flip, `${label} 좌우 반전 미러 ${flip}`);
    }
    // 기쁨(is-happy) 포즈는 wink 자세 앵커
    const happy = mk('state-wink', false, true);
    assert.equal(Math.round(parseFloat(getComputedStyle(happy.querySelector('.cat-wx-scarf')).left)), 36, 'is-happy = wink 앵커(36%)');
  } finally {
    probe.remove();
  }

  // 실제 마을 고양이: snow 미리보기 → 모든 world-cat-actor의 목도리가 block, actor 몸통 위쪽(목 높이)에 자리
  const ws = await import('/js/weatherSky.js');
  const setMode = async (mode) => {
    let s = ws.getWeatherFxState(); let n = 0;
    while (s.mode !== mode && n++ < 14) { ws.cycleWeatherPreview(); s = ws.getWeatherFxState(); }
    return s;
  };
  try {
    await setMode('snow');
    await waitFor(() => document.getElementById('worldViewport')?.dataset.wxCond === 'snow', 5000);
    await waitFor(() => document.querySelectorAll('.world-cat-actor').length > 0, 5000);
    await new Promise((r) => setTimeout(r, 350));
    const cats = [...document.querySelectorAll('.world-cat-actor')].filter((c) => c.querySelector('.cat-wx-scarf'));
    assert.ok(cats.length >= 1, '마을 고양이 존재 (' + cats.length + ')');
    for (const c of cats) {
      const sc = c.querySelector('.cat-wx-scarf');
      const cs = getComputedStyle(sc);
      assert.equal(cs.display, 'block', (c.dataset.worldCat || 'cat') + ' snow → 목도리 표시');
      const ab = c.getBoundingClientRect();
      const sb = sc.getBoundingClientRect();
      if (ab.width < 20) continue;
      const relTop = (sb.top - ab.top) / ab.height;
      assert.ok(relTop > 0.05 && relTop < 0.55, `${c.dataset.worldCat} 목도리 top 이 몸통 위쪽 (${relTop.toFixed(2)})`);
      // 가로 중심은 몸통 안쪽(0.25~0.75)
      const relCx = (sb.left + sb.width / 2 - ab.left) / ab.width;
      assert.ok(relCx > 0.2 && relCx < 0.8, `${c.dataset.worldCat} 목도리 중심 x 몸통 안 (${relCx.toFixed(2)})`);
    }
  } finally {
    let s = ws.getWeatherFxState(); let n = 0;
    while (s.mode !== 'auto' && n++ < 14) { ws.cycleWeatherPreview(); s = ws.getWeatherFxState(); }
  }
});

// ===== 5) 라이브: 상단 이벤트 배너 ↔ 좌측 할 일·선물 배지 겹침 0 =====
test('v133 라이브 상단 HUD: 모바일(390)에서 이벤트 배너가 좌측 할 일·선물 배지 기둥(60px) 오른쪽에서 시작 · 겹침 0 · safe-top', async () => {
  await closeAnyModal();
  const probe = document.createElement('div');
  probe.className = 'world-viewport period-afternoon';
  probe.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:844px;z-index:9999;pointer-events:none;';
  probe.innerHTML = `
    <div class="wm-top-chips" id="v133ProbeChips">
      <div class="wm-event-banner-slot">
        <button type="button" class="wm-event-banner">
          <span class="wm-eb-ico">🎤</span><span class="wm-eb-main">노래방 깜짝 이벤트</span><span class="wm-eb-sub">달빛 앙코르 타임</span><span class="wm-eb-time">10:00</span><span class="wm-eb-go">›</span>
        </button>
      </div>
    </div>`;
  document.body.appendChild(probe);
  try {
    const chips = probe.querySelector('.wm-top-chips');
    const banner = probe.querySelector('.wm-event-banner');
    const cs = getComputedStyle(chips);
    assert.equal(Math.round(parseFloat(cs.left)), 60, '배너 트랙 왼쪽 60px (배지 기둥 8~52 + 배지 5 + 여유)');
    assert.equal(Math.round(parseFloat(cs.right)), 6, '오른쪽 여백 6px');
    assert.ok(Math.abs(parseFloat(cs.width) - 324) <= 2, '남은 폭 324px (' + cs.width + ')');
    assert.equal(Math.round(parseFloat(cs.top)), 74, 'top 74px (+safe-area-top 0)');
    assert.ok(Math.abs(parseFloat(cs.marginLeft)) < 0.01, 'margin 0 (중앙 정렬 해제)');
    const cr = rectOf(chips), br = rectOf(banner);
    assert.ok(br.l >= 59 && br.r <= 385, `배너가 화면 안 (${Math.round(br.l)}~${Math.round(br.r)})`);
    assert.ok(br.w >= 300, '배너 폭 ≥300 (' + Math.round(br.w) + ')');
    // 실제 좌측 HUD 배지 기둥과 겹침 0
    const hudLeft = document.getElementById('villageHudLeft');
    assert.ok(hudLeft, '#villageHudLeft 존재');
    const hr = rectOf(hudLeft);
    assert.equal(intersect(hr, br), 0, '할 일·선물 배지 ↔ 이벤트 배너 겹침 0');
    assert.equal(intersect(hr, cr), 0, '배지 ↔ 배너 트랙 겹침 0');
    assert.ok(br.l >= hr.r + 4, `배너 왼쪽 ≥ 배지 오른쪽+4 (${Math.round(br.l)} ≥ ${Math.round(hr.r)}+4)`);
    // 두 번째(선물) 버튼도 배너와 분리
    const btns = [...hudLeft.querySelectorAll('.vhud-btn')];
    assert.ok(btns.length >= 2, '배지 버튼 2개');
    for (const b of btns) assert.equal(intersect(rectOf(b), br), 0, '배지 버튼 ↔ 배너 겹침 0');
    // 배너 내부 텍스트(주제목)가 잘리지 않고 보인다
    const main = banner.querySelector('.wm-eb-main');
    assert.ok(main.getBoundingClientRect().width > 60 && main.getBoundingClientRect().right <= br.r, '배너 주제목 온전히 표시');
    // Safe Area: CSS 규칙에 env(safe-area-inset-top) 포함
    const css = await (await fetch('./css/styles.css?cb=v133hud')).text();
    assert.ok(css.includes('.wm-top-chips { top: calc(74px + env(safe-area-inset-top, 0px)); }'), '배너 top safe-area');
    assert.ok(css.includes('.village-hud-left { left: calc(8px + env(safe-area-inset-left, 0px)); }'), '좌측 배지 safe-left');
    assert.ok(css.includes('.village-hud-quick { right: calc(8px + env(safe-area-inset-right, 0px)); }'), '우측 퀵 safe-right');
  } finally {
    probe.remove();
  }
});

// ===== 6) 라이브: 하단 HUD 스크림 — 선반·독보다 낮은 z49에서 월드 간판을 가려 줌 =====
test('v133 라이브 하단 스크림: z49(선반·독 z50 아래) · shelf~dock 전 구간 덮음 · 클릭 통과 · 상단 스크림과 짝', async () => {
  await closeAnyModal();
  await waitFor(() => document.querySelector('.wm-village-prop'), 5000);
  const scrim = document.querySelector('.hud-bottom-scrim');
  assert.ok(scrim, '.hud-bottom-scrim 존재');
  assert.equal(scrim.getAttribute('aria-hidden'), 'true', '장식 aria-hidden');
  const cs = getComputedStyle(scrim);
  assert.equal(cs.position, 'fixed', 'fixed');
  assert.equal(cs.pointerEvents, 'none', '클릭 통과');
  assert.equal(Number(cs.zIndex), 49, 'z49 (선반·독 50 아래, 월드·상단 칩 40 위)');
  const sr = rectOf(scrim);
  assert.ok(sr.b >= 844 - 1 && sr.w >= 390 - 1, '화면 하단 전폭 (' + Math.round(sr.w) + '×' + Math.round(sr.h) + ')');
  assert.ok(sr.t <= 844 - 140, '높이 140px+ (' + Math.round(sr.h) + ')');
  assert.ok(cs.backgroundImage.includes('linear-gradient') && cs.backgroundImage.includes('rgba(40, 28, 20'), '어두운 워밍 그라데이션');
  // 아래로 갈수록 알파가 커진다 (0% → 100% stops)
  const stops = [...cs.backgroundImage.matchAll(/rgba\(40, 28, 20, ([\d.]+)\)/g)].map((m) => Number(m[1]));
  assert.ok(stops.length >= 3, '그라데이션 스톱 3개+');
  assert.equal(stops[0], 0, '맨 위 완전 투명');
  assert.ok(stops[stops.length - 1] >= 0.85, '바닥은 0.85+ 어둡게 (' + stops[stops.length - 1] + ')');
  for (let i = 1; i < stops.length; i++) assert.ok(stops[i] >= stops[i - 1], '알파 단조 증가');
  // 선반·독 위·아래를 모두 덮는다 (그 사이 틈으로 월드 간판 '무료 1회…'가 새어 보이지 않게)
  const shelf = document.getElementById('dishShelf');
  const dock = document.getElementById('bottomNavDock');
  const shelfR = rectOf(shelf), dockR = rectOf(dock);
  assert.ok(sr.t <= shelfR.t, `스크림 위 ≤ 선반 위 (${Math.round(sr.t)} ≤ ${Math.round(shelfR.t)})`);
  assert.ok(sr.b >= dockR.b - 1, '스크림 아래 ≥ 독 아래');
  assert.equal(Number(getComputedStyle(document.getElementById('dishShelfLayer')).zIndex), 50, '선반 z50');
  assert.ok(Number(getComputedStyle(dock).zIndex) >= 50, '독 z50 이상 (' + getComputedStyle(dock).zIndex + ')');
  // 독 아이콘·선반 판매 버튼은 스크림을 통과해 정상 클릭 가능
  const sellBtn = shelf.querySelector('.dish-sell-all');
  assert.ok(sellBtn, '모두 판매 버튼 존재');
  const sb = sellBtn.getBoundingClientRect();
  const hit = document.elementFromPoint(sb.left + sb.width / 2, sb.top + sb.height / 2);
  assert.ok(hit && (hit === sellBtn || sellBtn.contains(hit)), '스크림이 선반 클릭을 가로채지 않음');
  const activeDock = dock.querySelector('.zone-dock-btn.active');
  const db = activeDock.getBoundingClientRect();
  const dhit = document.elementFromPoint(db.left + db.width / 2, db.top + db.height / 2);
  assert.ok(dhit && (dhit === activeDock || activeDock.contains(dhit)), '스크림이 독 클릭을 가로채지 않음');
});

// ===== 7) 라이브: 팬/줌 GPU 합성 위생 · translate3d · 필터/블렌드 제거 =====
test('v133 라이브 팬/줌 위생: worldCanvas translate3d · 이동 배경 CSS filter none · 방 빛줄기 filter/blend 제거 · 종이 결 normal', async () => {
  await closeAnyModal();
  const cv = document.getElementById('worldCanvas');
  const t0 = cv.style.transform || '';
  assert.match(t0, /^translate3d\([-.\d]+px, [-.\d]+px, 0(?:px)?\) scale\([-.\d]+\)$/, 'worldCanvas = translate3d(...) scale(...)');
  const csCv = getComputedStyle(cv);
  assert.ok(csCv.willChange === 'auto' || csCv.willChange === 'transform', 'worldCanvas will-change 승격 규칙 유지(auto)');
  // 이동하는 거대 배경의 CSS filter 제거
  const bg = document.querySelector('.village-bg-img');
  const wb = document.querySelector('.world-backdrop-img');
  assert.ok(bg && wb, '마을 배경·월드 배경 존재');
  assert.equal(getComputedStyle(bg).filter, 'none', 'village-bg-img filter none (팬/줌 재필터링 제거)');
  assert.equal(getComputedStyle(wb).filter, 'none', 'world-backdrop-img filter none');
  // 방 창문 빛줄기: blur filter·screen blend·filter 애니메이션 제거 (정적 그라데이션 + opacity)
  const beam = document.querySelector('.room-sunshafts .rs-beam');
  assert.ok(beam, '방 빛줄기 존재');
  const bcs = getComputedStyle(beam);
  assert.equal(bcs.filter, 'none', '빛줄기 filter none');
  assert.equal(bcs.mixBlendMode, 'normal', '빛줄기 blend normal');
  assert.ok(bcs.backgroundImage.includes('linear-gradient'), '빛줄기 그라데이션 유지');
  assert.ok(bcs.animationName.includes('rsBeamSway'), '빛줄기 애니메이션 = opacity 전용 (' + bcs.animationName + ')');
  // 종이 결 오버레이: normal 혼합 + 정적 PNG
  const after = getComputedStyle(document.body, '::after');
  assert.equal(after.mixBlendMode, 'normal', '종이 결 normal');
  assert.ok(after.backgroundImage.includes('paper-grain.png'), '종이 결 정적 PNG');
  // 휠 줌 시 transform 이 갱신되고 translate3d 형식 유지
  const root = document.getElementById('worldRoot');
  root.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, clientX: 195, clientY: 430, bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 120));
  const t1 = cv.style.transform;
  assert.notEqual(t1, t0, '휠 줌 → worldCanvas transform 갱신');
  assert.match(t1, /^translate3d\(/, '줌 후에도 translate3d 유지');
  root.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, clientX: 195, clientY: 430, bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 120));
  // 월드 캔버스 안 활성 이동 레이어에 mix-blend-mode 남용 없음 (배경·안개)
  const css = await (await fetch('./css/styles.css?cb=v133gpu')).text();
  const blendDecl = [...css.matchAll(/mix-blend-mode\s*:\s*([a-z-]+)/g)].map((m) => m[1]);
  assert.equal(blendDecl.includes('soft-light'), false, 'soft-light 0건');
  assert.equal(blendDecl.filter((m) => m === 'screen').length <= 1, true, 'screen 블렌딩 최소화');
});

// ===== 8) 라이브: Pixi 최적화 실측 — 모바일 resolution 1.5 · fxTrim · 적응형 · 캔버스 크기 =====
test('v133 라이브 Pixi 최적화: 390×844 해상도 ≤1.5(캔버스 585×1266) · fxTrim 0.72 · adaptiveScale 0.66~1 · v132 연출 통계 유지', async () => {
  await closeAnyModal();
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 12000);
  await new Promise((r) => setTimeout(r, 900));
  const perf = getPixiPerfSnapshot();
  assert.equal(perf.small, true, '하네스 small');
  assert.equal(perf.resolutionCap, 1.5, '모바일 캡 1.5');
  assert.ok(perf.resolution <= 1.5001 && perf.resolution >= 1, '해상도 1.0~1.5 (' + perf.resolution + ')');
  assert.equal(perf.fxTrim, 0.72, '모바일 대형 글로우 trim 0.72');
  assert.ok(perf.adaptiveScale >= 0.66 && perf.adaptiveScale <= 1, '적응형 배율 0.66~1 (' + perf.adaptiveScale + ')');
  const canvas = document.querySelector('canvas[data-pixi-engine]');
  assert.ok(canvas, 'Pixi 캔버스');
  const cssW = 390;
  assert.ok(canvas.width <= Math.ceil(cssW * 1.5) + 1, `캔버스 폭 ≤ 585 (${canvas.width})`);
  assert.ok(canvas.height <= Math.ceil(844 * 1.5) + 1, `캔버스 높이 ≤ 1266 (${canvas.height})`);
  assert.equal(canvas.style.width, '390px', '표시 크기는 CSS 390px 유지');
  // v132 연출(발광 그룹)은 그대로 살아 있다 (런타임 통계)
  const fx = window.__nyangPixi.fxStats;
  assert.ok(fx, 'fxStats');
  const glows = fx.cauldronGlows + fx.bloomGlows + fx.windowsGlows + fx.carouselGlows + fx.lanternGlows + fx.lampHaloGlows;
  assert.ok(glows >= 2, '발광 그룹 통계 유지 (' + glows + ')');
  // Pixi 소스 불변식
  const px = await (await fetch('./js/pixiWorld.js?cb=v133px')).text();
  for (const needle of [
    'PIXI_RESOLUTION_CAP_MOBILE', 'PIXI_GLOW_SIZE_CAP', 'PIXI_GLOW_TRIM_SMALL', 'computeGlowRenderSize',
    'computeAdaptiveResolution', 'adaptPixiResolution', 'runtime.fxTrim', 'adaptiveScale'
  ]) assert.ok(px.includes(needle), 'pixiWorld.js ' + needle);
});
