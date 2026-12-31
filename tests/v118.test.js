// 냥이네 마법의 레시피 v118 — ✨ PixiJS WebGL 1단계 도입 (배경·환경 파티클·패럴랙스 레이어)
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행)
//
// - js/pixiWorld.js 신규: PixiJS v8(로컬 번들 js/vendor/pixi.min.js) 투명 WebGL 레이어
// - 실패·WebGL 미지원·컨텍스트 로스트·prefers-reduced-motion: reduce → 기존 DOM/CSS 연출 폴백
// - window.__nyangPixi 읽기 전용 상태: { active, backend, weather, particleCount, fps, paused }
// - 날씨별 파티클 전환(clear/cloudy/rain/snow/sunset/night/off) · 카메라 패럴랙스 · 기존 상호작용 보존
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  PIXI_VENDOR_SRC, PIXI_MOUNT_ID, PIXI_ACTIVE_CLASS, PIXI_PARALLAX, PIXI_EMITTERS,
  computePixiDpr, computePixiResolution, resolvePixiWeather, canStartPixi, computeLayerTransform, worldToScreen,
  getPixiStatus, getPixiLayerSnapshot, attachPixiWorld, refreshPixiScene, getPixiPerfSnapshot
} from '../js/pixiWorld.js';
import { getWeatherFxState, cycleWeatherPreview } from '../js/weatherSky.js';

const STATUS_KEYS = ['active', 'backend', 'fps', 'particleCount', 'paused', 'weather'];
// v129: 읽기 전용 확장 필드(layers · particlePool · fxStats)가 추가돼도 기존 6키는 그대로 유지된다
// v137: 모달/시트 열림 정지(uiPaused · tickerStarted) · 그래픽 품질(quality) 확장 필드 추가
const STATUS_EXTRA_KEYS = ['layers', 'particlePool', 'fxStats', 'uiPaused', 'tickerStarted', 'quality'];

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

async function resetPreviewToAuto() {
  for (let i = 0; i < 10 && getWeatherFxState().mode !== 'auto'; i++) cycleWeatherPreview();
}

// 하네스 페이지는 첫 실행 상태(로컬 저장소 비어 있음)라 패치 안내 → 닉네임 온보딩 → 위치 안내 모달이 차례로 뜬다 → 닫고 진행
async function closeAnyModal() {
  for (let i = 0; i < 6; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]');
    if (!closer) break;
    closer.click();
    await new Promise((r) => setTimeout(r, 280));
  }
}

// ===== 1) 버전 · 서비스워커 · 로컬 벤더 번들 (v119부터 최신 버전 표기는 정규식으로 검증) =====
test('v118 버전: APP_VERSION 최신 · CACHE_NAME 최신 · 패치노트 · 프리캐시에 pixiWorld·pixi.min 포함 · 누락 0', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v118ver')).text();
  assert.match(appSrc, /const APP_VERSION = 'v\d+';/, 'APP_VERSION 최신 버전 표기');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '/, '패치노트 정의');
  assert.ok(appSrc.includes("from './pixiWorld.js'"), 'app.js 가 pixiWorld 모듈을 연결');
  assert.ok(appSrc.includes('initPixiWorld({'), '앱 부팅 시 initPixiWorld 호출');
  assert.ok(appSrc.includes('attachPixiWorld(worldRoot)'), 'renderWorld 때마다 캔버스 재부착');
  assert.equal(appSrc.includes('pixi-debug') || appSrc.includes('__nyangPixiDebug'), false, '디버그 훅 없음');

  const sw = await (await fetch('./sw.js?cb=v118ver')).text();
  assert.match(sw, /const CACHE_NAME = 'nyang-magic-recipe-v\d+';/, 'CACHE_NAME 최신 버전 표기');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.ok(assets.includes('js/pixiWorld.js'), '프리캐시에 js/pixiWorld.js');
  assert.ok(assets.includes('js/vendor/pixi.min.js'), '프리캐시에 js/vendor/pixi.min.js');
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.equal(assets.some((a) => a.startsWith('admin')), false, 'admin/ 프리캐시 제외');
  assert.equal(assets.some((a) => a.startsWith('apps-script')), false, 'apps-script/ 프리캐시 제외');

  // 로컬 번들(CDN 의존 없음) — minified 단일 파일
  assert.equal(PIXI_VENDOR_SRC, './js/vendor/pixi.min.js', '로컬 vendor 경로');
  const head = await fetch('./js/vendor/pixi.min.js', { method: 'HEAD' });
  assert.equal(head.status, 200, 'pixi.min.js 200');
  const size = Number(head.headers.get('content-length') || 0);
  assert.ok(size > 500000 && size < 2000000, 'pixi.min.js 한 개 minified 번들 크기');
  assert.ok(fs.existsSync('./js/pixiWorld.js'), 'js/pixiWorld.js 존재');

  const src = await (await fetch('./js/pixiWorld.js?cb=v118ver')).text();
  assert.equal(/jsdelivr|unpkg|cdnjs|cdn\./i.test(src), false, '외부 CDN 의존 없음');
  assert.ok(src.includes('PIXI_VENDOR_SRC'), 'vendor 상수 사용');
});

// ===== 2) PixiJS 로드 · 읽기 전용 상태 노출 =====
test('v118 PixiJS 로드: window.PIXI 8.x · vendor 스크립트 1개 · window.__nyangPixi 읽기 전용 6키', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  // v137: 모달·기능 시트가 열려 있으면 배경(Pixi 티커)이 일시정지하므로 닫고 진행
  await closeAnyModal();
  assert.ok(window.PIXI && typeof window.PIXI.Application === 'function', 'window.PIXI.Application');
  assert.ok(/^8\./.test(String(window.PIXI.VERSION)), 'PixiJS v8');

  const scripts = document.querySelectorAll('script[data-pixi-vendor="1"]');
  assert.equal(scripts.length, 1, 'vendor 스크립트는 1개만 로드');
  assert.ok((scripts[0].getAttribute('src') || '').includes('js/vendor/pixi.min.js'), '로컬 vendor 스크립트 src');

  const st = window.__nyangPixi;
  // v129: 기존 6키를 모두 유지하면서 읽기 전용 확장 필드만 추가로 허용한다
  for (const k of STATUS_KEYS) assert.ok(Object.prototype.hasOwnProperty.call(st, k), '__nyangPixi 기존 키 ' + k);
  const allowedKeys = [...STATUS_KEYS, ...STATUS_EXTRA_KEYS].sort();
  assert.deepEqual(Object.keys(st).sort(), allowedKeys, '__nyangPixi 상태 키(기존 6 + v129 확장 3)');
  assert.equal(Object.isFrozen(st), true, '읽기 전용(동결된 사본)');
  const desc = Object.getOwnPropertyDescriptor(window, '__nyangPixi');
  assert.ok(desc && typeof desc.get === 'function', 'getter 로 노출');
  assert.equal(desc.set, undefined, 'setter 없음');
  assert.equal(st.backend, 'webgl', '백엔드 WebGL');
  assert.equal(st.paused, false, '실행 중');
  assert.equal(st.weather !== 'off', true, '날씨 효과 활성');

  await waitFor(() => window.__nyangPixi.fps > 0, 5000);
  assert.ok(window.__nyangPixi.fps > 0, 'FPS 측정값 > 0');
  await waitFor(() => window.__nyangPixi.particleCount > 0, 5000);
  assert.ok(window.__nyangPixi.particleCount > 0, '파티클 수 > 0');

  const exported = getPixiStatus();
  assert.equal(exported.active, true, 'getPixiStatus().active');
  assert.equal(exported.backend, 'webgl', 'getPixiStatus().backend');
  assert.equal(exported.weather, window.__nyangPixi.weather, '상태 일치');
});

// ===== 3) 캔버스 배치 · pointer-events none · DPR 클램프 · CSS 중복 입자 숨김 =====
test('v118 캔버스: #worldViewport #pixiWorldMount canvas · pointer-events none · DPR ≤ 2 · z-index 3 · CSS 입자 숨김', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  assert.equal(PIXI_MOUNT_ID, 'pixiWorldMount');
  assert.equal(PIXI_ACTIVE_CLASS, 'pixi-world-active');

  const mount = document.querySelector('#worldViewport #pixiWorldMount');
  assert.ok(mount, '월드 뷰포트 안에 Pixi 마운트');
  const canvas = mount.querySelector('canvas');
  assert.ok(canvas, 'Pixi 캔버스 생성');
  assert.equal(mount.getAttribute('aria-hidden'), 'true', '마운트 aria-hidden');

  const vw = mount.clientWidth, vh = mount.clientHeight;
  const dpr = computePixiDpr(window.devicePixelRatio || 1);
  assert.ok(dpr <= 2, 'DPR 2 이하로 클램프');
  // v133: 실행 해상도는 모바일 1.5 캡 + 적응형(1.0~1.5) — 캔버스 백버퍼는 실행 resolution 과 일치
  const perf = getPixiPerfSnapshot();
  assert.ok(perf.resolution <= 1.5 + 1e-6 && perf.resolution >= 1, 'v133: 실행 resolution 1.0~1.5 (' + perf.resolution + ')');
  assert.ok(Math.abs(canvas.width - Math.round(vw * perf.resolution)) <= 2, '캔버스 백버퍼 폭 = 뷰포트 × 실행 resolution');
  assert.ok(Math.abs(canvas.height - Math.round(vh * perf.resolution)) <= 2, '캔버스 백버퍼 높이 = 뷰포트 × 실행 resolution');

  assert.equal(getComputedStyle(canvas).pointerEvents, 'none', '캔버스 pointer-events none');
  assert.equal(getComputedStyle(mount).pointerEvents, 'none', '마운트 pointer-events none');
  assert.equal(getComputedStyle(mount).position, 'absolute', '마운트 absolute');
  assert.equal(getComputedStyle(mount).zIndex, '3', 'UI(42~46) 아래 z-index 3');
  assert.equal(getComputedStyle(mount).display, 'block', '활성 시 표시');
  assert.ok(document.documentElement.classList.contains('pixi-world-active'), 'html.pixi-world-active');

  const mr = mount.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
  assert.ok(Math.abs(mr.width - cr.width) <= 1 && Math.abs(mr.height - cr.height) <= 1, '캔버스가 뷰포트를 꽉 채움');
  assert.ok(Math.abs(mr.left - cr.left) <= 1 && Math.abs(mr.top - cr.top) <= 1, '캔버스 원점 = 뷰포트 원점');

  // Pixi 활성 중 CSS 중복 입자 레이어는 숨김 (v93 이후 CSS 에서도 입자만 보이던 rain/snow/stars 대상)
  const snow = document.querySelector('.world-weather-fx .wfx-snow');
  assert.ok(snow, 'CSS 폴백 눈송이 레이어 존재');
  assert.equal(getComputedStyle(snow).display, 'none', 'Pixi 활성 중 CSS 중복 눈송이 숨김');
  const rain = document.querySelector('.world-weather-fx .wfx-rain');
  assert.equal(getComputedStyle(rain).display, 'none', 'Pixi 활성 중 CSS 중복 빗줄기 숨김');
  const stars = document.querySelector('.world-weather-fx .wfx-stars');
  assert.equal(getComputedStyle(stars).display, 'none', 'Pixi 활성 중 CSS 중복 별 숨김');
  // worldWeatherFx 컨테이너는 폴백용으로 DOM 에 그대로 남아 있다 (숨김 규칙은 world-weather-fx 한정 — 방 창문 연출은 유지)
  assert.ok(document.querySelector('.world-weather-fx.weather-fx'), 'world-weather-fx 컨테이너 유지');
  const roomFx = document.getElementById('roomWeatherFx');
  if (roomFx) assert.ok(roomFx.querySelector('.wfx-snow'), '방 창문 연출 레이어 유지');

  const css = await (await fetch('./css/styles.css?cb=v118css')).text();
  assert.ok(css.includes('html.pixi-world-active .world-weather-fx .wfx-snow'), 'CSS 숨김 규칙은 pixi-world-active 한정');
  assert.ok(css.includes('html.pixi-world-active .world-weather-fx .wfx-motes'), '부유 입자 숨김 규칙');
  assert.equal(css.includes('html.pixi-world-active .weather-fx-layer'), false, '방 창문(weather-fx-layer) 연출은 숨기지 않음');
  assert.ok(css.includes('.pixi-world-layer canvas'), '캔버스 전용 CSS');
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
});

// ===== 4) 순수 헬퍼: DPR · 날씨 해석 · 폴백 가드 · 패럴랙스/좌표 =====
test('v118 순수 헬퍼: DPR 클램프 · 날씨 해석 · 폴백 가드 · 패럴랙스 계수(0.12/0.25/0.45) · 좌표 변환', () => {
  assert.equal(computePixiDpr(1), 1);
  assert.equal(computePixiDpr(2), 2);
  assert.equal(computePixiDpr(2.75), 2, '2 초과 클램프');
  assert.equal(computePixiDpr(3), 2, '3 클램프');
  assert.equal(computePixiDpr(0.5), 1, '1 미만 보정');
  assert.equal(computePixiDpr(NaN), 1, 'NaN 보정');
  assert.equal(computePixiResolution(390, 844, 2.75), 2, '모바일 DPR 2 클램프');
  assert.equal(computePixiResolution(1280, 720, 2), 2, 'PC DPR 2');
  assert.equal(computePixiResolution(1280, 720, 1), 1, 'PC DPR 1');
  assert.ok(Math.abs(computePixiResolution(2560, 1440, 2) - 4096 / 2560) < 1e-9, '광폭 화면은 백버퍼 4096px 이하로 한 번 더 제한');
  assert.ok(2560 * computePixiResolution(2560, 1440, 2) <= 4096.001, '캔버스 한 변 ≤ 4096');

  assert.equal(resolvePixiWeather({ active: false, cond: 'rain', mood: 'day' }), 'off', '꺼짐 → off');
  assert.equal(resolvePixiWeather({ active: true, cond: 'rain', mood: 'day' }), 'rain');
  assert.equal(resolvePixiWeather({ active: true, cond: 'snow', mood: 'day' }), 'snow');
  assert.equal(resolvePixiWeather({ active: true, cond: 'clear', mood: 'night' }), 'night');
  assert.equal(resolvePixiWeather({ active: true, cond: 'clear', mood: 'sunset' }), 'sunset');
  assert.equal(resolvePixiWeather({ active: true, cond: 'cloudy', mood: 'day' }), 'cloudy');
  assert.equal(resolvePixiWeather({ active: true, cond: 'clear', mood: 'day' }), 'clear');
  assert.equal(resolvePixiWeather({ active: true, cond: 'cloudy', mood: 'night' }), 'night', '밤엔 흐림보다 밤 효과');

  assert.equal(canStartPixi({ reducedMotion: true, hasPixi: true, hasWebGL: true }), false, '모션 최소화 → 폴백');
  assert.equal(canStartPixi({ reducedMotion: false, hasPixi: false, hasWebGL: true }), false, 'PIXI 미로드 → 폴백');
  assert.equal(canStartPixi({ reducedMotion: false, hasPixi: true, hasWebGL: false }), false, 'WebGL 미지원 → 폴백');
  assert.equal(canStartPixi({ reducedMotion: false, hasPixi: true, hasWebGL: true }), true, '정상 → 시작');

  assert.equal(PIXI_PARALLAX.far, 0.12, '구름 그림자 계수 0.12');
  assert.equal(PIXI_PARALLAX.mid, 0.25, '빛줄기·먼지 계수 0.25');
  assert.equal(PIXI_PARALLAX.near, 0.45, '보케·반딧불·별 계수 0.45');
  assert.equal(PIXI_PARALLAX.world, 1, '월드 고정 레이어 1');
  assert.ok(PIXI_EMITTERS.cauldron && PIXI_EMITTERS.campfire, '가마솥·모닥불 이미터 월드 좌표');

  const cam = { x: 2400, y: 1600, scale: 0.8 };
  const vw = 1280, vh = 720;
  const world = computeLayerTransform(cam, vw, vh, 1, 1);
  assert.equal(world.x, 640 - 2400 * 0.8, '월드 레이어 x = vw/2 - cam.x·scale');
  assert.equal(world.y, 360 - 1600 * 0.8, '월드 레이어 y = vh/2 - cam.y·scale');
  assert.equal(world.scale, 0.8, '월드 레이어 scale = cam.scale');

  const far = computeLayerTransform(cam, vw, vh, PIXI_PARALLAX.far, 0.8);
  const mid = computeLayerTransform(cam, vw, vh, PIXI_PARALLAX.mid, 0.88);
  const near = computeLayerTransform(cam, vw, vh, PIXI_PARALLAX.near, 0.96);
  assert.ok(far.x > mid.x && mid.x > near.x && near.x > world.x, '패럴랙스 계수 순서대로 카메라를 덜 따라감');
  assert.ok(far.scale < mid.scale && mid.scale < near.scale, '먼 레이어일수록 줌 변화 작음');

  const cam2 = { x: 2500, y: 1600, scale: 0.8 };
  const far2 = computeLayerTransform(cam2, vw, vh, PIXI_PARALLAX.far, 0.8);
  assert.ok(Math.abs((far.x - far2.x) - 100 * 0.8 * 0.12) < 1e-6, 'far 이동량 = Δ·scale·0.12');

  const sc = worldToScreen(2400, 1600, cam, vw, vh);
  assert.equal(sc.x, 640, '카메라 중심 = 화면 중앙');
  assert.equal(sc.y, 360);
  const sc2 = worldToScreen(2420, 1925, cam, vw, vh);
  assert.equal(sc2.x, 640 + 20 * 0.8, '월드 → 화면 변환식');
  assert.equal(sc2.y, 360 + 325 * 0.8);
});

// ===== 5) 폴백 가드 소스 점검 =====
test('v118 폴백 가드: reduced-motion · WebGL 미지원 · 로드 실패 · 컨텍스트 로스트 · 탭 숨김 처리 소스', async () => {
  const src = await (await fetch('./js/pixiWorld.js?cb=v118guard')).text();
  assert.ok(src.includes('prefers-reduced-motion: reduce'), '모션 최소화 감지');
  assert.ok(src.includes('webglcontextlost'), '컨텍스트 로스트 리스너');
  assert.ok(src.includes('webglcontextrestored'), '컨텍스트 복구 리스너');
  assert.ok(src.includes('visibilitychange'), '탭 비활성 감지');
  assert.ok(src.includes('applyFallback('), '폴백 처리');
  assert.ok(src.includes("backend: 'fallback'") || src.includes("status.backend = 'fallback'"), '백엔드 fallback 표기');
  assert.ok(src.includes('isWebGLAvailable'), 'WebGL 지원 점검');
  assert.ok(src.includes('getContext(\'webgl2\')'), 'WebGL2 우선 점검');
  assert.ok(src.includes('ticker.stop()'), '탭 비활성 시 ticker 정지');
  assert.ok(src.includes('ticker.start()'), '복귀 시 ticker 재개');
  assert.ok(src.includes('WebGL context lost'), '컨텍스트 로스트 폴백 로그(치명 아님)');
  assert.equal(/console\.error\s*\(/.test(src), false, '폴백 경로에서 console.error 사용 안 함');

  // CSS: Pixi 클래스가 없으면(폴백) 기존 CSS 입자 규칙이 그대로 동작해야 한다
  const css = await (await fetch('./css/styles.css?cb=v118guard')).text();
  assert.ok(css.includes('.weather-fx:not(.fx-off).cond-rain .wfx-rain { display: block; }'), 'CSS 폴백 빗줄기 규칙 유지');
  assert.ok(css.includes('.weather-fx:not(.fx-off).cond-snow .wfx-snow { display: block; }'), 'CSS 폴백 눈송이 규칙 유지');
  assert.ok(css.includes('.weather-fx:not(.fx-off).mood-night.cond-clear .wfx-stars { display: block; }'), 'CSS 폴백 별 규칙 유지');
});

// ===== 6) 날씨별 파티클 전환 =====
test('v118 날씨별 파티클 전환: clear/cloudy/rain/snow/sunset/night/off — __nyangPixi.weather · particleCount', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  // v137: 모달·기능 시트가 열려 있으면 배경(Pixi 티커)이 일시정지하므로 닫고 진행
  await closeAnyModal();
  const RealDate = window.Date;
  // 실행 시각과 무관하게 '맑음(낮)'을 검증하기 위해 new Date() 만 14시 KST 로 고정
  // (Date.now() 는 하네스가 고정한 값을 그대로 둔다 — 앱의 일일 키/모달이 날짜 넘김을 일으키지 않게)
  const dayMs = Date.UTC(2026, 11, 26, 5, 0, 0);
  window.Date = class extends RealDate {
    constructor(...a) { if (a.length === 0) super(dayMs); else super(...a); }
    static now() { return RealDate.now(); }
  };
  try {
    await resetPreviewToAuto();
    const go = async (mode) => {
      cycleWeatherPreview();
      await waitFor(() => window.__nyangPixi.weather === mode, 3000);
      await new Promise((r) => setTimeout(r, 320)); // particleCount 갱신 주기(180ms) 대기
      return { ...window.__nyangPixi };
    };
    const clear = await go('clear');
    assert.equal(clear.weather, 'clear', '맑음 → clear');
    assert.ok(clear.particleCount > 5, '맑음: 부유 먼지·꽃잎 파티클');
    assert.equal(clear.active, true, 'clear 활성');

    const cloudy = await go('cloudy');
    assert.equal(cloudy.weather, 'cloudy', '흐림 → cloudy');
    assert.ok(cloudy.particleCount > 0, '흐림: 파티클 > 0');

    const rain = await go('rain');
    assert.equal(rain.weather, 'rain', '비 → rain');
    assert.ok(rain.particleCount >= 45, '비: 빗줄기 다수 파티클');
    assert.ok(rain.particleCount > clear.particleCount, '비 파티클이 맑음보다 많음');

    const snow = await go('snow');
    assert.equal(snow.weather, 'snow', '눈 → snow');
    assert.ok(snow.particleCount > 20, '눈: 다층 눈송이 파티클');
    assert.ok(rain.particleCount > snow.particleCount, '비 빗줄기가 눈송이보다 많음');

    const sunset = await go('sunset');
    assert.equal(sunset.weather, 'sunset', '노을 → sunset');
    assert.ok(sunset.particleCount > 0, '노을: 꽃잎 보케·반딧불');

    const night = await go('night');
    assert.equal(night.weather, 'night', '밤 → night');
    assert.ok(night.particleCount > 15, '밤: 반딧불 + 별 반짝임');

    const off = await go('off');
    assert.equal(off.weather, 'off', '끔 → off');
    assert.equal(off.particleCount, 0, '끔: 파티클 0');
    assert.equal(off.active, true, '끔이어도 엔진은 살아 복귀 가능');

    await resetPreviewToAuto();
    const expected = resolvePixiWeather(getWeatherFxState());
    await waitFor(() => window.__nyangPixi.weather === expected, 3000);
    assert.equal(window.__nyangPixi.active, true, '날씨 순환 후에도 활성');
    assert.ok(window.__nyangPixi.particleCount > 0, '자동 날씨 파티클 복귀');
  } finally {
    window.Date = RealDate;
  }
});

// ===== 7) 카메라 동기화 · 패럴랙스 =====
test('v118 카메라 동기화: #worldCanvas 변환과 픽셀 단위 일치 · 팬/줌 시 패럴랙스 계수대로 이동', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await closeAnyModal();
  const snap1 = getPixiLayerSnapshot();
  assert.ok(snap1 && snap1.world && snap1.far && snap1.mid && snap1.near, '레이어 스냅샷');

  const readDomCamera = () => {
    const t = document.getElementById('worldCanvas').style.transform || '';
    const m = t.match(/translate3d\(([-\d.]+)px,\s*([-\d.]+)px,\s*0(?:px)?\)\s*scale\(([-\d.]+)\)/) || t.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([-\d.]+)\)/);
    if (!m) return null;
    const R = 0.84; // WORLD_RENDER_SCALE
    return { x: Number(m[1]) * R, y: Number(m[2]) * R, scale: Number(m[3]) * R };
  };
  const dom1 = readDomCamera();
  assert.ok(dom1, '#worldCanvas transform 파싱');
  assert.ok(Math.abs(dom1.x - snap1.world.x) < 0.6, '월드 레이어 x = #worldCanvas 카메라 x');
  assert.ok(Math.abs(dom1.y - snap1.world.y) < 0.6, '월드 레이어 y = #worldCanvas 카메라 y');
  assert.ok(Math.abs(dom1.scale - snap1.world.scale) < 0.002, '월드 레이어 scale = #worldCanvas 카메라 scale');
  assert.ok(snap1.far.x > snap1.mid.x && snap1.mid.x > snap1.near.x && snap1.near.x > snap1.world.x, '패럴랙스 순서(먼 레이어일수록 덜 이동)');

  // 휠 줌 → 카메라 변화가 Pixi 레이어에 즉시 반영
  const root = document.getElementById('worldRoot');
  const vp = document.getElementById('worldViewport').getBoundingClientRect();
  root.dispatchEvent(new WheelEvent('wheel', { deltaY: -160, clientX: vp.left + vp.width * 0.5, clientY: vp.top + vp.height * 0.5, bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 350));
  const snap2 = getPixiLayerSnapshot();
  const dom2 = readDomCamera();
  assert.ok(Math.abs(dom2.scale - snap2.world.scale) < 0.002, '휠 줌 후에도 월드 레이어 scale 동기화');
  assert.ok(Math.abs(dom2.x - snap2.world.x) < 0.6 && Math.abs(dom2.y - snap2.world.y) < 0.6, '휠 줌 후에도 위치 동기화');
  assert.ok(Math.abs(snap2.world.scale - snap1.world.scale) > 0.01, 'worldCam 줌 변화 발생');
  assert.ok(Math.abs(snap2.far.x - snap1.far.x) < Math.abs(snap2.near.x - snap1.near.x), '카메라 이동량: far < near');
  assert.equal(window.__nyangPixi.active, true, '카메라 조작 후에도 활성');
});

// ===== 8) 기존 상호작용 보존 =====
test('v118 상호작용 보존: 캔버스가 클릭·드래그·랜드마크를 가리지 않음 (elementFromPoint · pointer-events none)', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await closeAnyModal();
  const vpRect = document.getElementById('worldViewport').getBoundingClientRect();
  const pts = [[0.5, 0.2], [0.5, 0.5], [0.5, 0.82], [0.2, 0.6], [0.8, 0.5], [0.5, 0.95]];
  for (const [fx, fy] of pts) {
    const x = vpRect.left + vpRect.width * fx, y = vpRect.top + vpRect.height * fy;
    const hit = document.elementFromPoint(x, y);
    assert.ok(hit, '히트 요소 존재');
    assert.equal(!!(hit.closest && hit.closest('#pixiWorldMount')), false, '캔버스가 히트 대상이 아님');
    assert.equal(hit.tagName === 'CANVAS', false, '캔버스 캔버스 아님');
  }
  // 랜드마크 버튼은 그대로 DOM 에 살아 있고, 가리지 않는 지점에서는 그 버튼이 히트 대상
  const cauldron = document.querySelector('.wm-cauldron-spot');
  assert.ok(cauldron && cauldron.tagName === 'BUTTON' && cauldron.dataset.action === 'open-world-panel', '가마솥 랜드마크 버튼 유지');
  const label = cauldron.querySelector('.wm-spot-label');
  const lr = label.getBoundingClientRect();
  if (lr.width > 0 && lr.height > 0) {
    const hit = document.elementFromPoint(lr.left + lr.width / 2, lr.top + lr.height / 2);
    const actionEl = hit && hit.closest('[data-action]');
    assert.equal(!!(hit && hit.closest('#pixiWorldMount')), false, '가마솥 라벨을 캔버스가 가리지 않음');
    if (actionEl && actionEl.closest('.wm-landmark')) {
      assert.equal(actionEl.closest('.wm-landmark').dataset.action, 'open-world-panel', '랜드마크 클릭 대상 유지');
    }
  }
  const catsLayer = document.getElementById('worldCatsLayer');
  assert.ok(catsLayer && catsLayer.children.length > 0, '산책 고양이 레이어 유지');

  // #worldCanvas·#worldScale·#worldWeatherFx 구조 유지 (기존 월드 좌표계 불변)
  assert.ok(document.getElementById('worldCanvas'), 'worldCanvas 유지');
  assert.ok(document.getElementById('worldScale'), 'worldScale 유지');
  assert.ok(document.querySelector('.world-weather-fx'), 'worldWeatherFx 유지(폴백·조명)');
});

// ===== 9) 탭 비활성 일시정지/재개 =====
test('v118 탭 비활성: visibilitychange 시 ticker 일시정지(paused·fps 0) → 복귀 시 재개', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await waitFor(() => window.__nyangPixi.fps > 0, 4000);
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  document.dispatchEvent(new Event('visibilitychange'));
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(window.__nyangPixi.paused, true, '숨김 → paused true');
  assert.equal(window.__nyangPixi.fps, 0, '숨김 → fps 0');
  assert.equal(window.__nyangPixi.active, true, '숨김 중에도 active 상태 유지');

  delete document.hidden;
  document.dispatchEvent(new Event('visibilitychange'));
  await waitFor(() => window.__nyangPixi.paused === false, 2000);
  assert.equal(window.__nyangPixi.paused, false, '복귀 → paused false');
  await waitFor(() => window.__nyangPixi.fps > 0, 4000);
  assert.ok(window.__nyangPixi.fps > 0, '복귀 → fps 재측정');
});

// ===== 10) renderWorld 재렌더 후 캔버스 유지 =====
test('v118 재렌더: 오버레이를 열고 닫아 월드가 다시 그려져도 같은 캔버스가 새 마운트에 재부착 · 활성 유지', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await closeAnyModal();
  const oldMount = document.getElementById('pixiWorldMount');
  const oldCanvas = oldMount.querySelector('canvas');
  document.querySelector('[data-action="open-daily-quests"]').click();
  await new Promise((r) => setTimeout(r, 500));
  const overlayOpen = !!document.querySelector('.overlay-sheet-layer.open');
  const closer = document.querySelector('.overlay-sheet-layer.open [data-action="close-overlay"]');
  assert.ok(overlayOpen && closer, '오늘의 할 일 오버레이 열림');
  closer.click();
  await new Promise((r) => setTimeout(r, 700));

  const newMount = document.getElementById('pixiWorldMount');
  assert.ok(newMount, '다시 그려진 뷰포트 안 마운트');
  assert.notEqual(oldMount, newMount, 'renderWorld 로 뷰포트가 새로 그려짐');
  assert.equal(oldCanvas.parentNode, newMount, '기존 캔버스가 새 마운트로 재부착(WebGL 컨텍스트 유지)');
  assert.equal(window.__nyangPixi.active, true, '재렌더 후에도 Pixi 활성');
  assert.equal(window.__nyangPixi.backend, 'webgl', '재렌더 후에도 WebGL 백엔드');
  assert.equal(getComputedStyle(newMount).pointerEvents, 'none', '새 마운트도 pointer-events none');
  // attachPixiWorld 는 마운트가 없으면 false
  assert.equal(attachPixiWorld({ querySelector: () => null }), true, '문서 전역 fallback 마운트 탐색');
  assert.ok(Array.isArray(refreshPixiScene()) && refreshPixiScene().includes('village'), '열린 존 목록 최소 마을 포함');
});

// ===== 11) 컨텍스트 로스트 → DOM/CSS 폴백 (마지막 테스트) =====
test('v118 컨텍스트 로스트: active false · backend fallback · html 클래스 제거로 CSS 날씨 연출 즉시 복원', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await resetPreviewToAuto();
  cycleWeatherPreview(); // clear
  cycleWeatherPreview(); // cloudy
  cycleWeatherPreview(); // rain
  await waitFor(() => window.__nyangPixi.weather === 'rain', 3000);
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(getComputedStyle(document.querySelector('.world-weather-fx .wfx-rain')).display, 'none', 'Pixi 활성 중 CSS 빗줄기 숨김');

  const canvas = document.querySelector('#pixiWorldMount canvas');
  assert.ok(canvas, '컨텍스트 로스트 전 캔버스');
  canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  await new Promise((r) => setTimeout(r, 300));

  const st = window.__nyangPixi;
  assert.equal(st.active, false, '컨텍스트 로스트 → active false');
  assert.equal(st.backend, 'fallback', '백엔드 fallback');
  assert.equal(st.paused, true, '정지 상태');
  assert.equal(st.fps, 0, 'fps 0');
  assert.equal(st.particleCount, 0, '파티클 0');
  assert.equal(document.documentElement.classList.contains('pixi-world-active'), false, 'html.pixi-world-active 제거');
  const mount = document.getElementById('pixiWorldMount');
  assert.equal(getComputedStyle(mount).display, 'none', 'Pixi 마운트 숨김');
  assert.equal(getComputedStyle(document.querySelector('.world-weather-fx .wfx-rain')).display, 'block', 'CSS 빗줄기 연출 복원(무중단 폴백)');
  // 기존 DOM 월드는 그대로 살아 있다
  assert.ok(document.querySelector('.wm-cauldron-spot'), '마을 랜드마크 유지');
  assert.ok(document.getElementById('worldCanvas'), '월드 캔버스 유지');
});
