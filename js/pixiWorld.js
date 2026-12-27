// ===== v118: PixiJS WebGL 월드 환경·파티클 레이어 (1단계) =====
// - 기존 DOM 월드/카메라(#worldViewport · #worldCanvas · worldCam)와 같은 좌표계로 동기화되는
//   투명 WebGL 캔버스를 #worldViewport 위(z-index 3, pointer-events: none)에 얹는다.
// - 클릭·드래그·고양이 쓰담·랜드마크 상호작용은 전부 기존 DOM 이 그대로 담당한다(캔버스는 이벤트를 받지 않음).
// - PixiJS 는 js/vendor/pixi.min.js(로컬 번들, sw.js 프리캐시)에서 한 번만 로드한다.
// - 로드 실패 · WebGL 미지원 · 컨텍스트 로스트 · prefers-reduced-motion: reduce 에서는
//   기존 DOM/CSS 연출로 무중단 폴백한다(빈 화면·콘솔 에러 없음).
// - 활성화된 동안에는 html.pixi-world-active 클래스로 CSS 중복 파티클(.world-weather-fx 의 입자)을 숨긴다.
// - 상태는 window.__nyangPixi 로 읽기 전용 노출: { active, backend, weather, particleCount, fps, paused }
//
// 좌표계 메모(2단계 고양이 액터 작업 참고):
//   월드 캔버스 4840x3220 · .world-scale 이 WORLD_RENDER_SCALE(0.84) 로 합성
//   화면 = (vw/2, vh/2) + (world - cam.x/y) * cam.scale  (applyWorldCamera 와 동일)
//   world 레이어 컨테이너: scale = cam.scale, position = (vw/2 - cam.x*cam.scale, vh/2 - cam.y*cam.scale) → 1:1 일치
//   패럴랙스 레이어: position = vw/2 - cam.x*cam.scale*k, scale = cam.scale*zoomK (k = 0.12 / 0.25 / 0.45)

import { getWeatherFxState } from './weatherSky.js';
import { ZONES } from './zones.js';
import {
  PIXI_CATS_ACTIVE_CLASS,
  initPixiCats, updatePixiCats, destroyPixiCats,
  onPixiCatsContextLost, onPixiCatsContextRestored, getPixiCatsStatus
} from './pixiCats.js';
import { getWorldCatsSnapshot } from './worldCats.js';

export const PIXI_VENDOR_SRC = './js/vendor/pixi.min.js';
export const PIXI_MOUNT_ID = 'pixiWorldMount';
export const PIXI_ACTIVE_CLASS = 'pixi-world-active';
export const PIXI_WATCHDOG_TIMEOUT_MS = 3500;
export const PIXI_WATCHDOG_CHECK_MS = 500;
// v119: 비·눈·부유 입자를 가리는 셰어하우스 실내 영역 선택자 (일반 모드·꾸미기 분할 모드 모두 포함)
export const PIXI_CLIP_ROOM_SELECTOR = '.wm-room-wrap';
export const PIXI_CLIP_LAYERS = Object.freeze(['weather', 'mid', 'near', 'ripples']);
// v120: 창문 유리 안쪽 실측 비율 — 기본 창문 아트(assets/furniture/win_basic.webp 488x512)의 픽셀을 직접 측정했다.
// 좌·우 커튼 안쪽(가로 36%~64%)과 위 창틀·아래 창턱 안쪽(세로 17%~80%)만 비·눈이 내리는 유리 영역이다.
// #roomWeatherFx 의 비·눈 낙하 레이어는 창문 아이템 슬롯 박스가 아니라 실제 창문 그림(contain-fit) 안의 이 유리 영역으로 제한한다.
export const WINDOW_GLASS_INSET = Object.freeze({ left: 0.36, right: 0.36, top: 0.17, bottom: 0.20 });
// v120: 방 사각형 안에서 창문 그림 사각형의 유리 영역(뷰포트 px)을 계산한다. 값이 없거나 너무 작으면 null
export function computeWindowGlassBox(roomRect, windowRect, inset = WINDOW_GLASS_INSET) {
  if (!roomRect || !windowRect) return null;
  const rw = Number(roomRect.width) || 0, rh = Number(roomRect.height) || 0;
  const ww = Number(windowRect.width) || 0, wh = Number(windowRect.height) || 0;
  if (rw < 8 || rh < 8 || ww < 8 || wh < 8) return null;
  const ins = inset || WINDOW_GLASS_INSET;
  const x1 = Math.max(roomRect.left, windowRect.left + ww * ins.left);
  const y1 = Math.max(roomRect.top, windowRect.top + wh * ins.top);
  const x2 = Math.min(roomRect.left + rw, windowRect.left + ww * (1 - ins.right));
  const y2 = Math.min(roomRect.top + rh, windowRect.top + wh * (1 - ins.bottom));
  if (x2 - x1 < 6 || y2 - y1 < 6) return null;
  return { x1, y1, x2, y2, width: x2 - x1, height: y2 - y1 };
}
// 패럴랙스 계수: far(구름 그림자 0.12) · mid(빛줄기·부유 먼지 0.25) · near(가까운 보케·반딧불·별 0.45)
export const PIXI_PARALLAX = Object.freeze({ far: 0.12, mid: 0.25, near: 0.45, world: 1 });

// 월드 좌표(4840x3220) 기준 이미터 위치 — 마을 가마솥(village 900,945 → 2420,1925) / 캠핑장 모닥불(tent 930,1030 → 930,2010)
export const PIXI_EMITTERS = Object.freeze({
  cauldron: Object.freeze({ x: 2420, y: 1866 }),
  campfire: Object.freeze({ x: 930, y: 1976 })
});

// ===== 순수 헬퍼 (테스트에서 바로 검증) =====

// ===== v122: iOS Safari GPU 메모리 보호 · 클립 rect 캐시 =====
// iOS(또는 Safari)는 WebGL 백버퍼 메모리 압박으로 탭이 튕길 수 있어 resolution 상한을 1.5 로 낮추고,
// 파티클 예산도 약 68% 로 캡한다. 일반 데스크톱·안드로이드 크롬은 기존 상한 2 를 그대로 유지한다.
export const PIXI_RESOLUTION_CAP_DEFAULT = 2;
export const PIXI_RESOLUTION_CAP_IOS = 1.5;
export const PIXI_PARTICLE_CAP_SMALL = 0.62;
export const PIXI_PARTICLE_CAP_IOS = 0.68;
// 클립 rect 캐시가 새로 읽은 횟수를 셀 때 쓰는 실제 DOM rect 읽기 횟수(프레임당 0회가 목표)

// UA · 플랫폼 · 터치 포인트로 기기 성능 프로필을 판별 (테스트에서 값을 주입할 수 있게 순수 함수)
export function detectPixiDevice({ ua = '', platform = '', maxTouchPoints = 0 } = {}) {
  const u = String(ua || '');
  const p = String(platform || '');
  const touch = Number(maxTouchPoints) || 0;
  const isIOS = /iPad|iPhone|iPod/i.test(u) || (p === 'MacIntel' && touch > 1);
  const isSafari = /Safari/i.test(u) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/i.test(u);
  const iosLike = isIOS || isSafari;
  return Object.freeze({
    isIOS,
    isSafari,
    resolutionCap: iosLike ? PIXI_RESOLUTION_CAP_IOS : PIXI_RESOLUTION_CAP_DEFAULT,
    particleScale: iosLike ? PIXI_PARTICLE_CAP_IOS : 1
  });
}

// 브라우저 환경(navigator)에서 기기 성능 프로필 읽기
export function readPixiDevice(env = {}) {
  const nav = env.navigator || (typeof navigator !== 'undefined' ? navigator : null);
  const ua = env.userAgent != null ? env.userAgent : (nav ? nav.userAgent : '');
  const platform = env.platform != null ? env.platform : (nav ? nav.platform : '');
  const maxTouchPoints = env.maxTouchPoints != null ? env.maxTouchPoints : (nav ? nav.maxTouchPoints : 0);
  return detectPixiDevice({ ua, platform, maxTouchPoints });
}

// DPR 은 성능 보호를 위해 cap(기본 2, iOS/Safari 1.5) 으로 클램프 (최소 1)
export function computePixiDpr(value, cap = PIXI_RESOLUTION_CAP_DEFAULT) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1) return 1;
  const c = (Number.isFinite(cap) && cap > 0) ? cap : PIXI_RESOLUTION_CAP_DEFAULT;
  return Math.min(n, c);
}

// 실제 렌더 resolution: DPR 클램프(≤cap) + 백버퍼 한 변이 4096px 를 넘지 않도록 한 번 더 제한
export function computePixiResolution(vw, vh, dpr, cap = PIXI_RESOLUTION_CAP_DEFAULT) {
  const base = computePixiDpr(dpr, cap);
  const maxSide = Math.max(1, Number(vw) || 1, Number(vh) || 1);
  const sideCap = 4096 / maxSide;
  return Math.max(0.5, Math.min(base, sideCap));
}

// 파티클 예산 배율 — 작은 화면(≤62%) · iOS/Safari(≤68%) 중 더 낮은 쪽을 쓴다
export function computePixiParticleScale({ small = false, isIOS = false, isSafari = false } = {}) {
  let s = 1;
  if (small) s = Math.min(s, PIXI_PARTICLE_CAP_SMALL);
  if (isIOS || isSafari) s = Math.min(s, PIXI_PARTICLE_CAP_IOS);
  return s;
}

export function computePixiParticleCount(base, profile = {}) {
  const n = Number(base);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.max(2, Math.round(n * computePixiParticleScale(profile)));
}

// v122: 클립 rect 캐시 키 — 카메라(x·y·scale) · 뷰포트(vw·vh) · DOM 변경 리비전이 바뀔 때만 달라진다.
// 값이 그대로면 프레임마다 getBoundingClientRect() 를 읽지 않는다(가만히 있을 때 0회/프레임).
export function computeClipCacheKey(cam, vw, vh, rev = 0) {
  const s = (cam && Number.isFinite(cam.scale) && cam.scale > 0) ? cam.scale : 1;
  const x = (cam && Number.isFinite(cam.x)) ? cam.x : 0;
  const y = (cam && Number.isFinite(cam.y)) ? cam.y : 0;
  return `${x.toFixed(2)},${y.toFixed(2)},${s.toFixed(4)}|${Math.round(Number(vw) || 0)}x${Math.round(Number(vh) || 0)}|${Number(rev) || 0}`;
}

// weatherSky.getWeatherFxState() → Pixi 레이어가 해석하는 단일 날씨 키
// clear | cloudy | rain | snow | sunset | night | off
export function resolvePixiWeather(fx) {
  if (!fx || fx.active === false) return 'off';
  const cond = fx.cond || 'clear';
  const mood = fx.mood || 'day';
  if (cond === 'rain') return 'rain';
  if (cond === 'snow') return 'snow';
  if (mood === 'night') return 'night';
  if (mood === 'sunset') return 'sunset';
  if (cond === 'cloudy') return 'cloudy';
  return 'clear';
}

// 시작 가능 여부 — 모션 최소화 선호 · PIXI 미로드 · WebGL 미지원이면 폴백
export function canStartPixi({ reducedMotion = false, hasPixi = false, hasWebGL = false } = {}) {
  return !reducedMotion && !!hasPixi && !!hasWebGL;
}

// 카메라 → 레이어 컨테이너 변환 (parallax=1, zoom=1 이면 월드 캔버스와 1:1)
export function computeLayerTransform(cam, vw, vh, parallax = 1, zoom = 1) {
  const s = (cam && Number.isFinite(cam.scale) && cam.scale > 0) ? cam.scale : 1;
  const cx = (cam && Number.isFinite(cam.x)) ? cam.x : 0;
  const cy = (cam && Number.isFinite(cam.y)) ? cam.y : 0;
  return {
    x: vw / 2 - cx * s * parallax,
    y: vh / 2 - cy * s * parallax,
    scale: s * zoom
  };
}

// 월드 좌표 → 화면 좌표 (applyWorldCamera 의 translate/scale 과 같은 식)
export function worldToScreen(wx, wy, cam, vw, vh) {
  const s = (cam && Number.isFinite(cam.scale) && cam.scale > 0) ? cam.scale : 1;
  const cx = (cam && Number.isFinite(cam.x)) ? cam.x : 0;
  const cy = (cam && Number.isFinite(cam.y)) ? cam.y : 0;
  return { x: vw / 2 + (wx - cx) * s, y: vh / 2 + (wy - cy) * s };
}

// ===== v119: 역마스크(실내 제외) 순수 헬퍼 =====
// 캔버스(뷰포트) 좌표계의 제외 사각형 목록을 뷰포트 안으로 잘라 정규화한다. 빈 사각형은 버린다.
export function clipRectsToViewport(rects, vw, vh) {
  const out = [];
  const W = Number(vw) || 0, H = Number(vh) || 0;
  if (!W || !H || !Array.isArray(rects)) return out;
  for (const r of rects) {
    if (!r) continue;
    const x = Number(r.x) || 0, y = Number(r.y) || 0;
    const w = Number(r.w) || 0, h = Number(r.h) || 0;
    if (w <= 0 || h <= 0) continue;
    const x1 = Math.max(0, x), y1 = Math.max(0, y);
    const x2 = Math.min(W, x + w), y2 = Math.min(H, y + h);
    if (x2 - x1 < 1 || y2 - y1 < 1) continue;
    out.push({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
  }
  return out;
}

// 점이 제외 사각형(실내) 안에 있는지 — mx·my 여백으로 입자 크기만큼 경계를 넓혀 판정
export function isPointInClipRects(x, y, rects, mx = 0, my = mx) {
  if (!Array.isArray(rects) || !rects.length) return false;
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (x >= r.x - mx && x <= r.x + r.w + mx && y >= r.y - my && y <= r.y + r.h + my) return true;
  }
  return false;
}

// 패럴랙스 레이어 로컬 좌표 → 캔버스(화면) 좌표
export function layerPointToScreen(layer, x, y) {
  if (!layer || !layer.c) return { x, y };
  const s = layer.c.scale ? (layer.c.scale.x || 1) : 1;
  return { x: layer.c.x + x * s, y: layer.c.y + y * s };
}

// v131-gpu: 폴백 워치독 순수 판정 — DOM 고양이가 존재·활성 상태인데 GPU 고양이가 일정 시간 0마리이거나 틱이 멈추면 DOM 폴백으로 전환
export function evaluatePixiWatchdog({
  active = false,
  paused = false,
  contextLost = false,
  nowMs = 0,
  startedAt = 0,
  lastTickAt = 0,
  noCatsSince = null,
  domCatsCount = 0,
  snapshotCount = 0,
  allPaused = false,
  gpuVisibleCats = 0,
  gpuCulledCats = 0,
  timeoutMs = PIXI_WATCHDOG_TIMEOUT_MS
} = {}) {
  if (!active || paused || contextLost) {
    return { fallbackReason: null, nextNoCatsSince: null };
  }
  const t = Number(timeoutMs) > 0 ? Number(timeoutMs) : PIXI_WATCHDOG_TIMEOUT_MS;
  const refTick = lastTickAt > 0 ? lastTickAt : startedAt;
  if (refTick > 0 && (nowMs - refTick) >= t) {
    return { fallbackReason: 'tick-stalled', nextNoCatsSince: noCatsSince };
  }
  const hasDomCats = domCatsCount > 0 || (snapshotCount > 0 && !allPaused);
  if (allPaused || !hasDomCats) {
    return { fallbackReason: null, nextNoCatsSince: null };
  }
  if (gpuVisibleCats > 0) {
    return { fallbackReason: null, nextNoCatsSince: null };
  }
  if (snapshotCount > 0 && gpuCulledCats >= snapshotCount) {
    return { fallbackReason: null, nextNoCatsSince: null };
  }
  const since = noCatsSince != null ? noCatsSince : nowMs;
  if ((nowMs - since) >= t) {
    return { fallbackReason: 'no-gpu-cats', nextNoCatsSince: since };
  }
  return { fallbackReason: null, nextNoCatsSince: since };
}

// ===== 상태 (읽기 전용 노출) =====
const status = {
  active: false,
  backend: 'fallback',
  weather: 'off',
  particleCount: 0,
  fps: 0,
  paused: false
};

// v119: 실내 역마스크 상태 — window.__nyangClipMask 로 읽기 전용 노출
const clipStatus = {
  active: false,
  rectCount: 0,
  rects: [],
  clippedWeather: 0,
  clippedSoft: 0
};

const runtime = {
  started: null,
  opts: null,
  reason: '',
  app: null,
  canvas: null,
  PIXI: null,
  tex: null,
  layers: null,
  bounds: null,
  groups: null,
  scene: null,
  vis: null,
  mood: 'day',
  emittersOn: false,
  campfire: false,
  openZones: [],
  contextLost: false,
  small: false,
  vw: 0,
  vh: 0,
  dpr: 1,
  fpsFrames: 0,
  fpsTime: 0,
  countTimer: 0,
  scriptPromise: null,
  spawn: { steam: 0, spark: 0, smoke: 0, ember: 0, ripple: 0 },
  // v122: rev(레이아웃 변경 리비전) · signature(마지막 캐시 키) · reads/skippedFrames(캐시 통계)
  clip: { active: false, rects: [], hits: 0, softHits: 0, rev: 0, signature: '', reads: 0, skippedFrames: 0, domReads: 0, observers: null },
  device: null,
  particleScale: 1,
  watchdog: {
    startedAt: 0,
    lastTickAt: 0,
    noCatsSince: null,
    tickCount: 0,
    timerId: null,
    timeoutMs: PIXI_WATCHDOG_TIMEOUT_MS
  },
  handlers: {}
};

// v119: 외부 모듈(고양이 모션 등)을 같은 Pixi ticker 의 dt 로 구동하기 위한 콜백 목록
const tickListeners = new Set();
export function onPixiTick(fn) {
  if (typeof fn !== 'function') return () => {};
  tickListeners.add(fn);
  return () => tickListeners.delete(fn);
}

function publishStatusGetter() {
  if (typeof window === 'undefined') return;
  try {
    const desc = Object.getOwnPropertyDescriptor(window, '__nyangPixi');
    if (desc && typeof desc.get === 'function') return;
    Object.defineProperty(window, '__nyangPixi', {
      configurable: true,
      enumerable: true,
      get() {
        return Object.freeze({
          active: status.active,
          backend: status.backend,
          weather: status.weather,
          particleCount: status.particleCount,
          fps: status.fps,
          paused: status.paused,
          cats: getPixiCatsStatus()
        });
      }
    });
  } catch { /* defineProperty 불가 환경은 무시 */ }
}
publishStatusGetter();

function publishClipGetter() {
  if (typeof window === 'undefined') return;
  try {
    const desc = Object.getOwnPropertyDescriptor(window, '__nyangClipMask');
    if (desc && typeof desc.get === 'function') return;
    Object.defineProperty(window, '__nyangClipMask', {
      configurable: true,
      enumerable: true,
      get() {
        return Object.freeze({
          active: clipStatus.active,
          rectCount: clipStatus.rectCount,
          rects: Object.freeze(clipStatus.rects.map((r) => Object.freeze({ ...r }))),
          clippedWeather: clipStatus.clippedWeather,
          clippedSoft: clipStatus.clippedSoft
        });
      }
    });
  } catch { /* ignore */ }
}
publishClipGetter();

// v119: 실내 역마스크 상태 읽기 전용 사본
export function getClipMaskStatus() {
  return Object.freeze({
    active: clipStatus.active,
    rectCount: clipStatus.rectCount,
    rects: clipStatus.rects.map((r) => ({ ...r })),
    clippedWeather: clipStatus.clippedWeather,
    clippedSoft: clipStatus.clippedSoft
  });
}

export function getPixiStatus() {
  return Object.freeze({
    active: status.active,
    backend: status.backend,
    weather: status.weather,
    particleCount: status.particleCount,
    fps: status.fps,
    paused: status.paused,
    cats: getPixiCatsStatus()
  });
}

export function getPixiWatchdogStatus() {
  const w = runtime.watchdog;
  return Object.freeze({
    running: w.timerId != null,
    startedAt: w.startedAt,
    lastTickAt: w.lastTickAt,
    noCatsSince: w.noCatsSince,
    tickCount: w.tickCount,
    timeoutMs: w.timeoutMs,
    reason: runtime.reason || ''
  });
}

// v122: 클립 rect 캐시 통계 (읽기 전용) — 가만히 있을 때 reads 가 늘지 않으면 프레임마다 DOM rect 를 안 읽는 것
export function getPixiClipCacheStats() {
  const c = runtime.clip;
  return Object.freeze({
    reads: c.reads,
    skippedFrames: c.skippedFrames,
    domReads: c.domReads,
    rev: c.rev,
    signature: c.signature,
    cachedRectCount: c.rects.length
  });
}

// v122: 기기 성능 프로필 스냅샷 — 라이브 검증에서 iOS UA 의 resolution 1.5 클램프 · 파티클 캡 실측
export function getPixiPerfSnapshot() {
  const dev = runtime.device || readPixiDevice();
  let resolution = runtime.dpr;
  try {
    if (runtime.app && runtime.app.renderer && Number.isFinite(runtime.app.renderer.resolution)) resolution = runtime.app.renderer.resolution;
  } catch { /* ignore */ }
  return Object.freeze({
    resolution,
    resolutionCap: dev.resolutionCap,
    isIOS: dev.isIOS,
    isSafari: dev.isSafari,
    particleScale: runtime.particleScale,
    small: runtime.small,
    clip: getPixiClipCacheStats()
  });
}

// 테스트·점검용: 레이어 컨테이너의 현재 변환과 뷰포트 크기 스냅샷 (읽기 전용 사본)
export function getPixiLayerSnapshot() {
  const L = runtime.layers;
  if (!L) return null;
  const pick = (l) => (l && l.c ? { x: l.c.x, y: l.c.y, scale: l.c.scale.x } : null);
  return {
    far: pick(L.far),
    mid: pick(L.mid),
    near: pick(L.near),
    catsGlow: pick(L.catsGlow),
    cats: pick(L.cats),
    world: pick(L.world),
    weather: pick(L.weather),
    vw: runtime.vw,
    vh: runtime.vh,
    bounds: runtime.bounds ? {
      far: runtime.bounds.far ? { ...runtime.bounds.far } : null,
      mid: runtime.bounds.mid ? { ...runtime.bounds.mid } : null,
      near: runtime.bounds.near ? { ...runtime.bounds.near } : null
    } : null
  };
}

// ===== 유틸 =====
function defaultViewport() {
  return { vw: (typeof window !== 'undefined' ? window.innerWidth : 1), vh: (typeof window !== 'undefined' ? window.innerHeight : 1) };
}

function normalizeViewport(vp) {
  const vw = Math.max(1, Math.round((vp && vp.vw) || (typeof window !== 'undefined' ? window.innerWidth : 1)));
  const vh = Math.max(1, Math.round((vp && vp.vh) || (typeof window !== 'undefined' ? window.innerHeight : 1)));
  return { vw, vh };
}

function makeRand(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  return c;
}

function buildTextures(PIXI) {
  // 부드러운 원형 광원(보케·먼지·구름 그림자·눈·연기·반딧불 공용)
  const soft = PIXI.Texture.from(makeCanvas(128, 128, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.32, 'rgba(255,255,255,0.74)');
    grd.addColorStop(0.68, 'rgba(255,255,255,0.22)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  }));
  // 햇살 빛줄기: 위가 밝고 아래로 사라지는 부드러운 빛기둥
  const ray = PIXI.Texture.from(makeCanvas(128, 512, (g, w, h) => {
    const gx = g.createLinearGradient(0, 0, w, 0);
    gx.addColorStop(0, 'rgba(255,255,255,0)');
    gx.addColorStop(0.3, 'rgba(255,255,255,0.22)');
    gx.addColorStop(0.5, 'rgba(255,255,255,0.92)');
    gx.addColorStop(0.7, 'rgba(255,255,255,0.22)');
    gx.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gx;
    g.fillRect(0, 0, w, h);
    const gy = g.createLinearGradient(0, 0, 0, h);
    gy.addColorStop(0, 'rgba(0,0,0,1)');
    gy.addColorStop(0.22, 'rgba(0,0,0,0.82)');
    gy.addColorStop(0.72, 'rgba(0,0,0,0.3)');
    gy.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = gy;
    g.fillRect(0, 0, w, h);
  }));
  // 빗줄기 (세로 가는 선, 위아래 투명 페이드)
  const streak = PIXI.Texture.from(makeCanvas(8, 64, (g, w, h) => {
    const gy = g.createLinearGradient(0, 0, 0, h);
    gy.addColorStop(0, 'rgba(255,255,255,0)');
    gy.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    gy.addColorStop(0.7, 'rgba(255,255,255,0.95)');
    gy.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gy;
    g.fillRect(0, 0, w, h);
  }));
  // 지면 물결 파문(링)
  const ring = PIXI.Texture.from(makeCanvas(96, 96, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,0)');
    grd.addColorStop(0.64, 'rgba(255,255,255,0)');
    grd.addColorStop(0.76, 'rgba(255,255,255,0.85)');
    grd.addColorStop(0.89, 'rgba(255,255,255,0.26)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(cx, cy, w / 2, 0, Math.PI * 2);
    g.fill();
  }));
  // 반짝이(스파클) — 십자 광선
  const sparkle = PIXI.Texture.from(makeCanvas(64, 64, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,0.95)');
    grd.addColorStop(0.22, 'rgba(255,255,255,0.42)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    const cross = (x0, y0, x1, y1) => {
      const lg = g.createLinearGradient(x0, y0, x1, y1);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.5, 'rgba(255,255,255,0.92)');
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.strokeStyle = lg;
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    };
    cross(cx, 2, cx, h - 2);
    cross(2, cy, w - 2, cy);
  }));
  // 꽃잎(노을용 부드러운 타원)
  const petal = PIXI.Texture.from(makeCanvas(64, 64, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.55, 'rgba(255,255,255,0.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-0.55);
    g.scale(1, 0.6);
    g.translate(-w / 2, -h / 2);
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    g.restore();
  }));
  return { soft, ray, streak, ring, sparkle, petal };
}

function mkSprite(PIXI, tex, parent, opts = {}) {
  const sp = new PIXI.Sprite(tex);
  sp.anchor.set(0.5);
  sp.visible = false;
  sp.alpha = 0;
  if (opts.blend) sp.blendMode = opts.blend;
  if (opts.tint != null) sp.tint = opts.tint;
  sp.eventMode = 'none';
  parent.addChild(sp);
  return sp;
}

function layerBounds(tr, vw, vh) {
  const sc = tr.scale || 1;
  const x0 = (0 - tr.x) / sc;
  const x1 = (vw - tr.x) / sc;
  const y0 = (0 - tr.y) / sc;
  const y1 = (vh - tr.y) / sc;
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
}

// ===== 레이어·파티클 구축 =====
function buildScene(PIXI, app, vw, vh) {
  const T = buildTextures(PIXI);
  runtime.tex = T;
  const stage = app.stage;
  stage.eventMode = 'none';
  if (stage.interactiveChildren !== undefined) stage.interactiveChildren = false;

  const layers = {};
  const mkLayer = (name, panK, zoomK, fixed = false) => {
    const c = new PIXI.Container();
    c.eventMode = 'none';
    if (c.interactiveChildren !== undefined) c.interactiveChildren = false;
    stage.addChild(c);
    layers[name] = { c, panK, zoomK, fixed };
    return c;
  };
  const farC = mkLayer('far', PIXI_PARALLAX.far, 0.8);
  const midC = mkLayer('mid', PIXI_PARALLAX.mid, 0.88);
  const nearC = mkLayer('near', PIXI_PARALLAX.near, 0.96);
  const catsGlowC = mkLayer('catsGlow', 1, 1);
  const catsC = mkLayer('cats', 1, 1);
  const worldC = mkLayer('world', 1, 1);
  const weatherC = mkLayer('weather', 1, 1, true);
  runtime.layers = layers;
  const catsOk = initPixiCats({
    PIXI,
    catsLayer: catsC,
    glowLayer: catsGlowC,
    emitters: PIXI_EMITTERS,
    getCatsSnapshot: getWorldCatsSnapshot
  });
  if (!catsOk) throw new Error('cats-init-failed');

  const small = Math.min(vw, vh) <= 480 || (typeof window !== 'undefined' && window.innerWidth <= 640);
  runtime.small = small;
  // v122: 작은 화면(≤62%) · iOS/Safari(≤68%) 파티클 예산 캡 — 저사양·iOS GPU 메모리 보호
  const dev = runtime.device || readPixiDevice();
  const budget = { small, isIOS: dev.isIOS, isSafari: dev.isSafari };
  runtime.particleScale = computePixiParticleScale(budget);
  const cnt = (n) => computePixiParticleCount(n, budget);

  const rand = makeRand(11826);
  const rr = (a, b) => a + rand() * (b - a);

  const cam0 = runtime.opts.camera || { x: 2420, y: 1580, scale: 0.7 };
  const bFar = layerBounds(computeLayerTransform(cam0, vw, vh, PIXI_PARALLAX.far, 0.8), vw, vh);
  const bMid = layerBounds(computeLayerTransform(cam0, vw, vh, PIXI_PARALLAX.mid, 0.88), vw, vh);
  const bNear = layerBounds(computeLayerTransform(cam0, vw, vh, PIXI_PARALLAX.near, 0.96), vw, vh);
  runtime.bounds = { far: bFar, mid: bMid, near: bNear, world: null };

  const scene = {
    clouds: [], rays: [], motes: [], fireflies: [], stars: [], rain: [], snow: [],
    puffs: [], smoke: [], embers: [], sparkles: [], ripples: [], dust: [], bursts: []
  };
  runtime.scene = scene;

  // ---- far: 구름 그림자 (k=0.12) ----
  {
    const n = cnt(6);
    const sprites = [];
    for (let i = 0; i < n; i++) {
      const sp = mkSprite(PIXI, T.soft, farC, { tint: 0x3f5170 });
      const w = rr(520, 960), h = rr(260, 430);
      sp.width = w; sp.height = h;
      sprites.push(sp);
      scene.clouds.push({
        x: bFar.x0 + rand() * bFar.w, y: bFar.y0 + rand() * bFar.h,
        w, h, vx: rr(7, 18), vy: rr(-2.5, 2.5),
        alpha: rr(0.08, 0.14), phase: rand() * Math.PI * 2
      });
    }
    runtime.groups = runtime.groups || {};
    runtime.groups.clouds = { sprites, active: 0, boost: 1 };
  }

  // ---- mid: 햇살 빛줄기 (k=0.25) ----
  {
    const n = cnt(4);
    const sprites = [];
    for (let i = 0; i < n; i++) {
      const sp = mkSprite(PIXI, T.ray, midC, { tint: 0xfff7dc, blend: 'add' });
      sprites.push(sp);
      scene.rays.push({
        fx: [0.16, 0.38, 0.58, 0.76][i % 4] + rr(-0.03, 0.03),
        fw: rr(0.075, 0.115), fh: rr(1.0, 1.28),
        rot: rr(-0.22, 0.22), alpha: rr(0.55, 0.8), phase: rand() * Math.PI * 2
      });
    }
    runtime.groups.rays = { sprites, active: 0, boost: 1 };
  }

  // ---- mid: 부유하는 먼지·꽃잎 보케 (k=0.25) ----
  {
    const n = cnt(40);
    const sprites = [];
    const tints = [0xfff1c4, 0xffe4ae, 0xfff7de, 0xffd6c4];
    for (let i = 0; i < n; i++) {
      const tint = tints[i % tints.length];
      const sp = mkSprite(PIXI, i % 5 === 0 ? T.petal : T.soft, midC, { tint, blend: 'add' });
      const size = rr(7, 19);
      sp.width = size; sp.height = size;
      sprites.push(sp);
      scene.motes.push({
        x: bMid.x0 + rand() * bMid.w, y: bMid.y0 + rand() * bMid.h,
        size, tint, vx: rr(4, 13), vy: rr(-8, -2),
        sw: rr(5, 16), swf: rr(0.35, 1.1), phase: rand() * Math.PI * 2,
        alpha: rr(0.2, 0.5)
      });
    }
    runtime.groups.motes = { sprites, active: 0, boost: 1 };
  }

  // ---- near: 반딧불 (k=0.45) + 국소 외곽 글로우 헤일로 ----
  {
    const n = cnt(18);
    const sprites = [];
    const halos = [];
    for (let i = 0; i < n; i++) {
      const size = rr(12, 22);
      const halo = mkSprite(PIXI, T.soft, nearC, { tint: 0xffdf78, blend: 'add' });
      halo.width = size * 3.1;
      halo.height = size * 3.1;
      halos.push(halo);
      const sp = mkSprite(PIXI, T.soft, nearC, { tint: 0xfff59c, blend: 'add' });
      sp.width = size; sp.height = size;
      sprites.push(sp);
      scene.fireflies.push({
        x: bNear.x0 + rand() * bNear.w, y: bNear.y0 + rand() * bNear.h,
        vx: rr(-9, 9), vy: rr(-6, 6),
        ph: rand() * Math.PI * 2, spd: rr(1.1, 2.6),
        alpha: rr(0.55, 0.95), size
      });
    }
    runtime.groups.fireflies = { sprites, halos, active: 0, boost: 1 };
  }

  // ---- near: 밤하늘 별 반짝임 (k=0.45) ----
  {
    const n = cnt(26);
    const sprites = [];
    for (let i = 0; i < n; i++) {
      const big = i % 7 === 0;
      const sp = mkSprite(PIXI, big ? T.sparkle : T.soft, nearC, { tint: 0xfffbe6, blend: 'add' });
      const size = big ? rr(14, 20) : rr(4, 9);
      sp.width = size; sp.height = size;
      sprites.push(sp);
      scene.stars.push({
        x: bNear.x0 + rand() * bNear.w, y: bNear.y0 + rand() * bNear.h * 0.55,
        ph: rand() * Math.PI * 2, spd: rr(0.7, 2.2), alpha: rr(0.4, 0.9), size
      });
    }
    runtime.groups.stars = { sprites, active: 0, boost: 1 };
  }

  // ---- weather(화면 고정): 비 ----
  {
    const n = cnt(104);
    const sprites = [];
    for (let i = 0; i < n; i++) {
      const near = i % 4 === 0;
      const w = near ? rr(2.4, 3.4) : rr(1.4, 2.2);
      const len = near ? rr(36, 58) : rr(20, 36);
      const sp = mkSprite(PIXI, T.streak, weatherC, { tint: 0xdcecff });
      sp.width = w; sp.height = len;
      sprites.push(sp);
      const vy = near ? rr(1050, 1350) : rr(680, 1000);
      const vx = -vy * rr(0.12, 0.2);
      scene.rain.push({
        x: rr(-80, vw + 80), y: rr(-vh * 0.4, vh), vx, vy, len, w,
        rot: Math.atan2(vy, vx) - Math.PI / 2,
        alpha: near ? rr(0.42, 0.68) : rr(0.24, 0.44)
      });
    }
    runtime.groups.rain = { sprites, active: 0, boost: 1 };
  }

  // ---- weather(화면 고정): 다층 눈송이 ----
  {
    const bands = [
      { count: cnt(30), size: [3, 4.6], vy: [26, 46], sway: [6, 12], alpha: [0.42, 0.62], sparkle: 0 },
      { count: cnt(22), size: [5, 8], vy: [55, 88], sway: [14, 26], alpha: [0.6, 0.8], sparkle: 0.14 },
      { count: cnt(12), size: [9, 14], vy: [95, 140], sway: [28, 46], alpha: [0.72, 0.9], sparkle: 0.1 }
    ];
    const sprites = [];
    for (const band of bands) {
      for (let i = 0; i < band.count; i++) {
        const useSparkle = rand() < band.sparkle;
        const sp = mkSprite(PIXI, useSparkle ? T.sparkle : T.soft, weatherC, { tint: 0xf6fbff, blend: useSparkle ? 'add' : undefined });
        const size = rr(band.size[0], band.size[1]);
        sp.width = size; sp.height = size;
        sprites.push(sp);
        scene.snow.push({
          x: rr(0, vw), y: rr(-40, vh), size,
          vx: rr(-22, -8), vy: rr(band.vy[0], band.vy[1]),
          sway: rr(band.sway[0], band.sway[1]), swf: rr(0.5, 1.5), phase: rand() * Math.PI * 2,
          alpha: rr(band.alpha[0], band.alpha[1]), rot: rand() * Math.PI, vrot: rr(-0.6, 0.6), sparkle: useSparkle
        });
      }
    }
    runtime.groups.snow = { sprites, active: 0, boost: 1 };
  }

  // ---- world layer(k=1): 가마솥 김·반짝이 / 모닥불 연기·불똥 / 빗방울 물결 ----
  const mkPool = (tex, tint, n, opts = {}) => {
    const pool = [];
    for (let i = 0; i < n; i++) {
      pool.push({ sp: mkSprite(PIXI, T[tex], worldC, { tint, blend: opts.blend }), alive: false });
    }
    return pool;
  };
  scene.puffs = mkPool('soft', 0xfff6ea, cnt(16));
  scene.sparkles = mkPool('sparkle', 0xffe9a8, cnt(8), { blend: 'add' });
  scene.smoke = mkPool('soft', 0xffe2c4, cnt(12));
  scene.embers = mkPool('soft', 0xffb050, cnt(12), { blend: 'add' });
  scene.ripples = mkPool('ring', 0xcfe6ff, cnt(28));
  // v119: 고양이 발밑 먼지 퍼프(수채화 크림톤) · 쓰다듬기 하트/반짝이 버스트
  scene.dust = mkPool('soft', 0xfff1de, cnt(32));
  scene.bursts = mkPool('sparkle', 0xffdfe9, cnt(28), { blend: 'add' });

  readScene();
}

function readScene() {
  let raw = null;
  try { raw = runtime.opts && runtime.opts.getScene ? runtime.opts.getScene() : null; } catch { /* ignore */ }
  const unlocked = Array.isArray(raw && raw.unlockedZones) ? raw.unlockedZones : ['village'];
  runtime.campfire = unlocked.includes('tent');
  runtime.openZones = ZONES
    .filter((z) => z.id === 'village' || unlocked.includes(z.id))
    .map((z) => ({ id: z.id, x: z.x, y: z.y, w: z.width, h: z.height }));
}

// ===== 날씨별 가시성 전환 =====
function setGroup(name, factor) {
  const g = runtime.groups && runtime.groups[name];
  if (!g) return;
  const f = Math.max(0, factor || 0);
  g.boost = f > 1 ? f : (f >= 1 ? 1 : 0.45 + 0.55 * f);
  g.active = Math.min(g.sprites.length, Math.round(g.sprites.length * Math.min(1, f)));
  if (g.active === 0) {
    for (const sp of g.sprites) { sp.visible = false; sp.alpha = 0; }
    if (g.halos) for (const h of g.halos) { h.visible = false; h.alpha = 0; }
  }
}

const WEATHER_VIS = {
  clear:  { clouds: 1.0,  rays: 1.0,  motes: 1.0,  fireflies: 0,    stars: 0,    rain: 0, snow: 0 },
  cloudy: { clouds: 1.5,  rays: 0.25, motes: 0.4,  fireflies: 0,    stars: 0,    rain: 0, snow: 0 },
  rain:   { clouds: 0.55, rays: 0,    motes: 0.25, fireflies: 0,    stars: 0,    rain: 1, snow: 0 },
  snow:   { clouds: 0.55, rays: 0.12, motes: 0.2,  fireflies: 0,    stars: 0,    rain: 0, snow: 1 },
  sunset: { clouds: 0.85, rays: 0.9,  motes: 0.85, fireflies: 0.35, stars: 0.12, rain: 0, snow: 0 },
  night:  { clouds: 0.4,  rays: 0,    motes: 0.18, fireflies: 1.0,  stars: 1.0,  rain: 0, snow: 0 },
  off:    { clouds: 0,    rays: 0,    motes: 0,    fireflies: 0,    stars: 0,    rain: 0, snow: 0 }
};

function resetDynamic() {
  const S = runtime.scene;
  if (!S) return;
  for (const key of ['puffs', 'smoke', 'embers', 'sparkles', 'ripples', 'dust', 'bursts']) {
    for (const p of S[key]) { p.alive = false; p.sp.visible = false; p.sp.alpha = 0; }
  }
}

function applyWeather(w, fx) {
  status.weather = w;
  runtime.mood = (fx && fx.mood) || 'day';
  const G = runtime.groups;
  if (!G) return;
  const vis = WEATHER_VIS[w] || WEATHER_VIS.off;
  runtime.vis = vis;
  setGroup('clouds', vis.clouds);
  setGroup('rays', vis.rays);
  setGroup('motes', vis.motes);
  setGroup('fireflies', vis.fireflies);
  setGroup('stars', vis.stars);
  setGroup('rain', vis.rain);
  setGroup('snow', vis.snow);
  runtime.emittersOn = w !== 'off';

  // 시간대·날씨 색조
  const rayTint = w === 'sunset' ? 0xffbe82 : (runtime.mood === 'morning' ? 0xfff0c2 : 0xfff7dc);
  for (const sp of G.rays.sprites) sp.tint = rayTint;
  const S = runtime.scene;
  if (S) {
    for (let i = 0; i < S.motes.length; i++) {
      G.motes.sprites[i].tint = (w === 'sunset' && i % 2 === 0) ? 0xffc3d1 : S.motes[i].tint;
      G.motes.sprites[i].texture = (w === 'sunset' && i % 2 === 0) ? runtime.tex.petal : runtime.tex.soft;
    }
  }
  if (w === 'off') resetDynamic();
  status.particleCount = computeParticleCount();
}

function computeParticleCount() {
  const G = runtime.groups;
  const S = runtime.scene;
  if (!G || !S) return 0;
  let n = 0;
  n += G.motes.active + G.fireflies.active + G.stars.active + G.rain.active + G.snow.active;
  for (const key of ['puffs', 'smoke', 'embers', 'sparkles', 'ripples', 'dust', 'bursts']) {
    for (const p of S[key]) if (p.alive) n += 1;
  }
  return n;
}

// ===== v119: 실내 역마스크 (셰어하우스 방 박스 DOM rect 를 스크린 공간에서 제외) =====
// 방 안쪽의 DOM 연출(#roomWeatherFx) 중 비·눈 낙하 레이어(.wfx-rain/.wfx-snow)는
// 방 전체가 아니라 실제 창문 아이템 박스 안으로만 떨어지도록 잘라 준다(창문 너머 날씨만 보이게).
function confineRoomWeatherToWindow(roomEl) {
  try {
    const fx = roomEl.querySelector('#roomWeatherFx');
    if (!fx) return;
    runtime.clip.domReads += 1;
    const rr = roomEl.getBoundingClientRect ? roomEl.getBoundingClientRect() : null;
    if (!rr || rr.width < 8 || rr.height < 8) return;
    let box = null;
    const win = roomEl.querySelector('.room-furn-item[data-furn-cat="window"]');
    let winRect = null;
    if (win && win.getBoundingClientRect) {
      // v120: 창문 아이템 슬롯 박스(w46%×h40%)는 그림보다 훨씬 넓어 contain-fit 좌우 여백이 생긴다.
      // (모바일 390 실측: 슬롯 145.9px vs 그림 83.1px → 좌우 여백만 31px(21%)씩) 실제 창문 그림(room-furn-png)의 사각형을
      // 기준으로 유리 안쪽(좌·우 커튼, 위 창틀·아래 창턱 안쪽)을 계산해야 눈·비가 커튼 밖으로 새지 않는다.
      const img = win.querySelector('img.room-furn-png');
      runtime.clip.domReads += 1;
      const ir = img && img.getBoundingClientRect ? img.getBoundingClientRect() : null;
      if (ir && ir.width > 8 && ir.height > 8) winRect = ir;
      else {
        runtime.clip.domReads += 1;
        const wr = win.getBoundingClientRect();
        if (wr && wr.width > 8 && wr.height > 8) winRect = wr;
      }
    }
    const glass = computeWindowGlassBox(rr, winRect, WINDOW_GLASS_INSET);
    if (glass) {
      box = {
        left: ((glass.x1 - rr.left) / rr.width) * 100,
        top: ((glass.y1 - rr.top) / rr.height) * 100,
        width: (glass.width / rr.width) * 100,
        height: (glass.height / rr.height) * 100,
        px: glass.height
      };
    }
    const sig = box
      ? `${box.left.toFixed(1)},${box.top.toFixed(1)},${box.width.toFixed(1)},${box.height.toFixed(1)}`
      : 'none';
    if (fx.dataset.winClip === sig) return;
    fx.dataset.winClip = sig;
    for (const sel of ['.wfx-rain', '.wfx-snow']) {
      const layer = fx.querySelector(sel);
      if (!layer) continue;
      if (box) {
        layer.style.left = box.left.toFixed(2) + '%';
        layer.style.top = box.top.toFixed(2) + '%';
        layer.style.width = box.width.toFixed(2) + '%';
        layer.style.height = box.height.toFixed(2) + '%';
        layer.style.right = 'auto';
        layer.style.bottom = 'auto';
        layer.style.overflow = 'hidden';
        layer.style.setProperty('--fall', Math.round(box.px * 1.25) + 'px');
      } else {
        layer.style.left = ''; layer.style.top = ''; layer.style.width = ''; layer.style.height = '';
        layer.style.right = ''; layer.style.bottom = ''; layer.style.overflow = '';
        layer.style.removeProperty('--fall');
      }
    }
  } catch { /* ignore */ }
}

function readClipRects(vw, vh) {
  const raw = [];
  if (typeof document === 'undefined') return [];
  let cvLeft = 0, cvTop = 0;
  try {
    if (runtime.canvas && runtime.canvas.getBoundingClientRect) {
      runtime.clip.domReads += 1;
      const cr = runtime.canvas.getBoundingClientRect();
      cvLeft = cr.left; cvTop = cr.top;
    }
    const nodes = document.querySelectorAll(PIXI_CLIP_ROOM_SELECTOR);
    for (const el of nodes) {
      if (!el.getBoundingClientRect) continue;
      runtime.clip.domReads += 1;
      const r = el.getBoundingClientRect();
      if (!r || r.width < 8 || r.height < 8) continue;
      raw.push({ x: r.left - cvLeft, y: r.top - cvTop, w: r.width, h: r.height });
      confineRoomWeatherToWindow(el);
    }
  } catch { /* ignore */ }
  return clipRectsToViewport(raw, vw, vh);
}

// v122: rect 캐시 — 마지막으로 읽은 키(카메라·뷰포트·DOM 리비전)가 그대로면 DOM 을 다시 읽지 않는다.
// force=true 이거나 키가 바뀔 때만 readClipRects() 로 실제 getBoundingClientRect 를 수행한다.
function refreshClipRects(vw, vh, cam, force = false) {
  const W = vw || runtime.vw, H = vh || runtime.vh;
  if (!W || !H) return [];
  const c = runtime.clip;
  const camNow = cam || (runtime.opts && runtime.opts.camera) || null;
  const key = computeClipCacheKey(camNow, W, H, c.rev);
  if (!force && key === c.signature) {
    c.skippedFrames += 1;
    return c.rects;
  }
  c.signature = key;
  c.reads += 1;
  const rects = readClipRects(W, H);
  c.rects = rects;
  c.active = !!(status.active && !runtime.contextLost);
  clipStatus.active = !!(c.active && rects.length > 0);
  clipStatus.rectCount = rects.length;
  clipStatus.rects = rects.map((r) => ({ x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.w.toFixed(1), h: +r.h.toFixed(1) }));
  return rects;
}

// v122: 레이아웃 변경(방 DOM 교체·크기/위치 변화·창 회전)을 dirty 리비전으로 받아 다음 프레임에만 다시 읽게 한다.
// 방 안쪽 고양이의 매 프레임 style 갱신까지 관찰하지 않도록, attributes 관찰은 방 엘리먼트 자신에게만 건다.
function invalidateClipRects() {
  runtime.clip.rev = (runtime.clip.rev || 0) + 1;
}

function syncClipObservers() {
  const obs = runtime.clip.observers;
  if (!obs || typeof document === 'undefined') return;
  const rooms = Array.from(document.querySelectorAll(PIXI_CLIP_ROOM_SELECTOR));
  const same = rooms.length === obs.rooms.length && rooms.every((el, i) => obs.rooms[i] === el);
  if (same) return;
  try { if (obs.resize) obs.resize.disconnect(); } catch { /* ignore */ }
  try { if (obs.mutation) obs.mutation.disconnect(); } catch { /* ignore */ }
  for (const el of rooms) {
    try { if (obs.resize) obs.resize.observe(el); } catch { /* ignore */ }
    try {
      if (obs.mutation) {
        obs.mutation.observe(el, { childList: true, subtree: true });
        obs.mutation.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
      }
    } catch { /* ignore */ }
  }
  obs.rooms = rooms;
  invalidateClipRects();
}

function setupClipObservers() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const c = runtime.clip;
  if (c.observers) return;
  const bump = () => {
    invalidateClipRects();
    // 방 입장·분할 모드 전환 애니메이션처럼 잠깐 움직였다가 멈추는 전환을 위해 한두 번만 더 확인한다
    try {
      setTimeout(() => { if (c.observers) invalidateClipRects(); }, 140);
      setTimeout(() => { if (c.observers) invalidateClipRects(); }, 460);
    } catch { /* ignore */ }
  };
  const obs = { rooms: [], resize: null, mutation: null, onResize: null };
  try { if (typeof ResizeObserver === 'function') obs.resize = new ResizeObserver(bump); } catch { /* ignore */ }
  try { if (typeof MutationObserver === 'function') obs.mutation = new MutationObserver(bump); } catch { /* ignore */ }
  obs.onResize = () => bump();
  try {
    window.addEventListener('resize', obs.onResize);
    window.addEventListener('orientationchange', obs.onResize);
  } catch { /* ignore */ }
  c.observers = obs;
  syncClipObservers();
}

function teardownClipObservers() {
  const obs = runtime.clip.observers;
  if (!obs) return;
  try { if (obs.resize) obs.resize.disconnect(); } catch { /* ignore */ }
  try { if (obs.mutation) obs.mutation.disconnect(); } catch { /* ignore */ }
  try {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', obs.onResize);
      window.removeEventListener('orientationchange', obs.onResize);
    }
  } catch { /* ignore */ }
  runtime.clip.observers = null;
}

function clearClipStatus() {
  runtime.clip.active = false;
  runtime.clip.rects = [];
  runtime.clip.hits = 0;
  runtime.clip.softHits = 0;
  clipStatus.active = false;
  clipStatus.rectCount = 0;
  clipStatus.rects = [];
  clipStatus.clippedWeather = 0;
  clipStatus.clippedSoft = 0;
  runtime.clip.signature = '';
  runtime.clip.rev = (runtime.clip.rev || 0) + 1;
}

// 테스트·검증용: 현재 보이는 비·눈/부유 입자 중 실내 제외 사각형 안에 남은 개수를 실측한다 (정상이면 inside 0)
export function probeClipExclusion() {
  const out = {
    active: status.active,
    rects: clipStatus.rects.map((r) => ({ ...r })),
    weather: { visible: 0, inside: 0, clipped: clipStatus.clippedWeather },
    soft: { visible: 0, inside: 0, clipped: clipStatus.clippedSoft }
  };
  const S = runtime.scene, G = runtime.groups, L = runtime.layers;
  if (!S || !G || !L || !runtime.clip.rects.length) return out;
  const C = runtime.clip.rects;
  for (const key of ['rain', 'snow']) {
    const g = G[key];
    if (!g) continue;
    for (const sp of g.sprites) {
      if (!sp.visible) continue;
      out.weather.visible += 1;
      if (isPointInClipRects(sp.x, sp.y, C)) out.weather.inside += 1;
    }
  }
  for (const [key, ln] of [['motes', 'mid'], ['fireflies', 'near'], ['stars', 'near']]) {
    const g = G[key];
    const Lc = L[ln] && L[ln].c;
    if (!g || !Lc) continue;
    const sc = Lc.scale ? (Lc.scale.x || 1) : 1;
    for (const sp of g.sprites) {
      if (!sp.visible) continue;
      out.soft.visible += 1;
      if (isPointInClipRects(Lc.x + sp.x * sc, Lc.y + sp.y * sc, C)) out.soft.inside += 1;
    }
  }
  return out;
}

// ===== v119: 고양이 액션 파티클 API (월드 좌표) =====
// 산책 고양이 발밑에서 피어오르는 크림톤 먼지 퍼프. 성공 시 true
export function emitDust(worldX, worldY, dir = 1) {
  if (!status.active || runtime.contextLost || !runtime.scene || !runtime.scene.dust) return false;
  const d = (Number.isFinite(dir) && dir !== 0) ? Math.sign(dir) : 1;
  const p = spawnFrom(runtime.scene.dust, {
    x: worldX, y: worldY,
    vx: -d * rr2(7, 24), vy: rr2(-22, -5),
    life: rr2(0.5, 0.85), size: rr2(10, 19),
    alpha: rr2(0.32, 0.54), sway: rr2(2, 6), swf: rr2(1.2, 2.4), ph: rand2() * 6.283, rot: rr2(-0.3, 0.3)
  });
  return !!p;
}

// 쓰다듬기/탭 반응: 하트·반짝이 소형 버스트. 생성된 개수 반환
export function emitSparkleBurst(worldX, worldY, opts = {}) {
  if (!status.active || runtime.contextLost || !runtime.scene || !runtime.scene.bursts) return 0;
  const count = Math.max(1, Math.min(16, Math.round(opts.count || 9)));
  const base = rand2() * 6.283;
  let n = 0;
  for (let i = 0; i < count; i++) {
    const ang = base + (i / count) * 6.283 + rr2(-0.28, 0.28);
    const spd = rr2(30, 78);
    const p = spawnFrom(runtime.scene.bursts, {
      x: worldX + Math.cos(ang) * 6, y: worldY + Math.sin(ang) * 4,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 28,
      life: rr2(0.5, 0.95), size: rr2(9, 20),
      alpha: rr2(0.7, 1), sway: 0, swf: 1, ph: rand2() * 6.283, rot: rr2(-0.6, 0.6)
    });
    if (p) n += 1;
  }
  return n;
}

// ===== 프레임 갱신 =====
function wrap(p, b, mx, my) {
  for (let k = 0; k < 3; k++) {
    let moved = false;
    const minX = b.x0 - mx, maxX = b.x1 + mx;
    const minY = b.y0 - my, maxY = b.y1 + my;
    if (p.x < minX) { p.x += (maxX - minX); moved = true; }
    else if (p.x > maxX) { p.x -= (maxX - minX); moved = true; }
    if (p.y < minY) { p.y += (maxY - minY); moved = true; }
    else if (p.y > maxY) { p.y -= (maxY - minY); moved = true; }
    if (!moved) break;
  }
}

function spawnFrom(pool, fields) {
  for (const p of pool) {
    if (p.alive) continue;
    Object.assign(p, fields);
    p.alive = true;
    p.age = 0;
    p.sp.visible = true;
    return p;
  }
  return null;
}

function updateEffects(dt, t, cam, vw, vh) {
  const S = runtime.scene, G = runtime.groups, B = runtime.bounds;
  const vis = runtime.vis || WEATHER_VIS.off;
  if (!S || !G || !B) return;
  const s = cam.scale || 1;
  // v119: 실내 역마스크 — 스크린 공간 제외 사각형 (셰어하우스 방 박스)
  const C = runtime.clip.rects;
  const hasClip = !!(runtime.clip.active && C.length);
  let clipWeather = 0, clipSoft = 0;

  // ---- far: 구름 그림자 ----
  for (let i = 0; i < S.clouds.length; i++) {
    const p = S.clouds[i], sp = G.clouds.sprites[i];
    if (i >= G.clouds.active) { sp.visible = false; continue; }
    sp.visible = true;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    wrap(p, B.far, 420, 240);
    sp.x = p.x; sp.y = p.y;
    sp.alpha = Math.min(0.9, p.alpha * G.clouds.boost);
  }

  // ---- mid: 빛줄기 (화면 위쪽에서 시작해 아래로 사라짐) ----
  {
    const b = B.mid;
    for (let i = 0; i < S.rays.length; i++) {
      const p = S.rays[i], sp = G.rays.sprites[i];
      if (i >= G.rays.active) { sp.visible = false; continue; }
      sp.visible = true;
      sp.x = b.x0 + p.fx * b.w + Math.sin(t * 0.22 + p.phase) * b.w * 0.02;
      sp.y = b.y0 - b.h * 0.06;
      sp.rotation = p.rot + Math.sin(t * 0.3 + p.phase) * 0.035;
      sp.width = b.w * p.fw;
      sp.height = b.h * p.fh;
      sp.alpha = Math.min(0.9, p.alpha * G.rays.boost * (0.7 + 0.3 * Math.sin(t * 0.42 + p.phase)));
    }
  }

  // ---- mid: 먼지·꽃잎 보케 ----
  {
    const b = B.mid;
    const Lm = runtime.layers.mid;
    for (let i = 0; i < S.motes.length; i++) {
      const p = S.motes[i], sp = G.motes.sprites[i];
      if (i >= G.motes.active) { sp.visible = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      wrap(p, b, 60, 60);
      const mx = p.x + Math.sin(t * p.swf + p.phase) * p.sw;
      const my = p.y + Math.cos(t * p.swf * 0.7 + p.phase) * p.sw * 0.5;
      if (hasClip) {
        const sc = layerPointToScreen(Lm, mx, my);
        if (isPointInClipRects(sc.x, sc.y, C, p.size * 0.5)) { sp.visible = false; clipSoft += 1; continue; }
      }
      sp.visible = true;
      sp.x = mx;
      sp.y = my;
      sp.rotation = Math.sin(t * p.swf * 0.5 + p.phase) * 0.5;
      sp.alpha = Math.min(0.85, p.alpha * G.motes.boost * (0.78 + 0.22 * Math.sin(t * p.swf * 1.3 + p.phase)));
    }
  }

  // ---- near: 반딧불 ----
  {
    const b = B.near;
    const Ln = runtime.layers.near;
    const halos = G.fireflies.halos;
    for (let i = 0; i < S.fireflies.length; i++) {
      const p = S.fireflies[i], sp = G.fireflies.sprites[i], halo = halos ? halos[i] : null;
      if (i >= G.fireflies.active) {
        sp.visible = false;
        if (halo) halo.visible = false;
        continue;
      }
      // 살랑살랑 제자리 주변을 떠도는 유영
      p.x += (p.vx + Math.sin(t * 0.7 + p.ph) * 8) * dt;
      p.y += (p.vy + Math.cos(t * 0.6 + p.ph) * 6) * dt;
      wrap(p, b, 40, 40);
      if (hasClip) {
        const sc = layerPointToScreen(Ln, p.x, p.y);
        if (isPointInClipRects(sc.x, sc.y, C, p.size * 0.5)) {
          sp.visible = false;
          if (halo) halo.visible = false;
          clipSoft += 1;
          continue;
        }
      }
      const pulse = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * p.spd + p.ph));
      const a = Math.min(1, p.alpha * G.fireflies.boost * pulse);
      sp.visible = true;
      sp.x = p.x;
      sp.y = p.y;
      sp.alpha = a;
      if (halo) {
        halo.visible = true;
        halo.x = p.x;
        halo.y = p.y;
        halo.alpha = a * 0.32;
      }
    }
  }

  // ---- near: 별 반짝임 ----
  {
    const b = B.near;
    const Ln = runtime.layers.near;
    for (let i = 0; i < S.stars.length; i++) {
      const p = S.stars[i], sp = G.stars.sprites[i];
      if (i >= G.stars.active) { sp.visible = false; continue; }
      wrap(p, b, 30, 30);
      if (hasClip) {
        const sc = layerPointToScreen(Ln, p.x, p.y);
        if (isPointInClipRects(sc.x, sc.y, C, p.size * 0.5)) { sp.visible = false; clipSoft += 1; continue; }
      }
      sp.visible = true;
      sp.x = p.x;
      sp.y = p.y;
      sp.rotation = Math.sin(t * 0.4 + p.ph) * 0.5;
      const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * p.spd + p.ph), 1.6);
      sp.alpha = Math.min(1, p.alpha * G.stars.boost * tw);
    }
  }

  // ---- weather: 비 (실내 제외 사각형 안으로 들어오는 빗줄기는 숨김) ----
  if (G.rain.active > 0) {
    for (let i = 0; i < S.rain.length; i++) {
      const p = S.rain[i], sp = G.rain.sprites[i];
      if (i >= G.rain.active) { sp.visible = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y - p.len > vh + 20) {
        p.y = -rr2(40, 140);
        p.x = rr2(-60, vw + 160);
      }
      if (p.x < -90) p.x += vw + 180;
      sp.x = p.x; sp.y = p.y;
      sp.rotation = p.rot;
      if (hasClip && isPointInClipRects(p.x, p.y, C, p.w / 2 + 2, p.len * 0.42)) {
        sp.visible = false; clipWeather += 1; continue;
      }
      sp.visible = true;
      sp.alpha = p.alpha * G.rain.boost;
    }
  } else {
    for (const sp of G.rain.sprites) sp.visible = false;
  }

  // ---- weather: 눈 (다층 · 실내 제외) ----
  if (G.snow.active > 0) {
    for (let i = 0; i < S.snow.length; i++) {
      const p = S.snow[i], sp = G.snow.sprites[i];
      if (i >= G.snow.active) { sp.visible = false; continue; }
      p.y += p.vy * dt;
      p.x += p.vx * dt;
      if (p.y > vh + 26) { p.y = -26 - rr2(0, 60); p.x = rr2(0, vw); }
      if (p.x < -50) p.x += vw + 100;
      else if (p.x > vw + 50) p.x -= vw + 100;
      const sx = p.x + Math.sin(t * p.swf + p.phase) * p.sway;
      const sy = p.y;
      if (hasClip && isPointInClipRects(sx, sy, C, p.size * 0.5 + 1, p.size * 0.5 + 1)) {
        sp.visible = false; clipWeather += 1; continue;
      }
      sp.visible = true;
      sp.x = sx;
      sp.y = sy;
      if (p.sparkle) {
        sp.rotation += p.vrot * dt;
        sp.alpha = p.alpha * G.snow.boost * (0.55 + 0.45 * Math.sin(t * 2.2 + p.phase));
      } else {
        sp.alpha = p.alpha * G.snow.boost;
      }
    }
  } else {
    for (const sp of G.snow.sprites) sp.visible = false;
  }

  // ---- world: 동적 이미터 (가마솥 김·반짝이 / 모닥불 연기·불똥 / 빗물 파문) ----
  const emitters = runtime.emittersOn;
  const Sp = runtime.spawn;

  // 가마솥 김
  if (emitters && B.world !== undefined) {
    Sp.steam -= dt;
    if (Sp.steam <= 0) {
      Sp.steam = rr2(0.24, 0.4);
      const e = PIXI_EMITTERS.cauldron;
      const size = rr2(42, 68);
      spawnFrom(S.puffs, {
        x: e.x + rr2(-22, 22), y: e.y + rr2(-8, 8),
        vx: rr2(-9, 9), vy: rr2(-42, -26), life: rr2(3.2, 5.4),
        size, alpha: rr2(0.22, 0.38), sway: rr2(8, 20), swf: rr2(0.6, 1.4), ph: rand2() * 6.283, rot: rr2(-0.4, 0.4)
      });
    }
    Sp.spark -= dt;
    if (Sp.spark <= 0) {
      Sp.spark = rr2(0.42, 0.95);
      const e = PIXI_EMITTERS.cauldron;
      spawnFrom(S.sparkles, {
        x: e.x + rr2(-70, 70), y: e.y + rr2(-90, 10),
        vx: rr2(-5, 5), vy: rr2(-22, -8), life: rr2(0.9, 1.8),
        size: rr2(12, 22), alpha: rr2(0.6, 0.95), sway: 0, swf: 1, ph: rand2() * 6.283, rot: rr2(-0.3, 0.3)
      });
    }
    // 모닥불 연기·불똥 (캠핑장 해금 시에만)
    if (runtime.campfire) {
      Sp.smoke -= dt;
      if (Sp.smoke <= 0) {
        Sp.smoke = rr2(0.26, 0.44);
        const e = PIXI_EMITTERS.campfire;
        spawnFrom(S.smoke, {
          x: e.x + rr2(-16, 16), y: e.y + rr2(-6, 6),
          vx: rr2(-10, 10), vy: rr2(-52, -34), life: rr2(2.6, 4.4),
          size: rr2(36, 60), alpha: rr2(0.18, 0.3), sway: rr2(8, 18), swf: rr2(0.7, 1.5), ph: rand2() * 6.283, rot: rr2(-0.4, 0.4)
        });
      }
      Sp.ember -= dt;
      if (Sp.ember <= 0) {
        Sp.ember = rr2(0.12, 0.3);
        const e = PIXI_EMITTERS.campfire;
        spawnFrom(S.embers, {
          x: e.x + rr2(-16, 16), y: e.y + rr2(-6, 10),
          vx: rr2(-16, 16), vy: rr2(-110, -60), life: rr2(0.9, 2.0),
          size: rr2(5, 10), alpha: rr2(0.65, 0.95), sway: rr2(4, 12), swf: rr2(1, 2.2), ph: rand2() * 6.283, rot: 0
        });
      }
    }
  }

  // 빗물 파문 (열린 존·마을 지면에만)
  if (vis.rain > 0 && runtime.openZones.length) {
    Sp.ripple -= dt;
    const rate = runtime.small ? 9 : 15;
    let guard = 0;
    while (Sp.ripple <= 0 && guard++ < 4) {
      Sp.ripple += 1 / rate;
      let placed = null;
      for (let attempt = 0; attempt < 5 && !placed; attempt++) {
        const sx = rr2(0.03, 0.97) * vw;
        const sy = rr2(0.3, 0.97) * vh;
        if (hasClip && isPointInClipRects(sx, sy, C)) continue; // v119: 실내 바닥엔 빗물 파문 금지
        const wx = cam.x + (sx - vw / 2) / s;
        const wy = cam.y + (sy - vh / 2) / s;
        if (runtime.openZones.some((z) => wx >= z.x && wx <= z.x + z.w && wy >= z.y && wy <= z.y + z.h)) {
          placed = { wx, wy };
        }
      }
      if (placed) {
        spawnFrom(S.ripples, {
          x: placed.wx, y: placed.wy, vx: 0, vy: 0, life: rr2(0.8, 1.35),
          size: rr2(34, 74), alpha: rr2(0.32, 0.5), sway: 0, swf: 1, ph: rand2() * 6.283, rot: rr2(0, 3.14)
        });
      }
    }
  }

  // 동적 풀 공통 갱신
  updatePool(S.puffs, dt, { rise: true, grow: 1.5 });
  updatePool(S.sparkles, dt, { grow: 0.35, twinkle: true });
  updatePool(S.smoke, dt, { rise: true, grow: 1.7 });
  updatePool(S.embers, dt, { grow: 0.5, twinkle: true });
  updatePool(S.ripples, dt, { grow: 0.92, fadeIn: false });
  updatePool(S.dust, dt, { grow: 1.35 });
  updatePool(S.bursts, dt, { grow: 0.2, twinkle: true });

  runtime.clip.hits = clipWeather;
  runtime.clip.softHits = clipSoft;
}

let _rand2 = makeRand(77118);
function rand2() { return _rand2(); }
function rr2(a, b) { return a + _rand2() * (b - a); }

function updatePool(pool, dt, opt) {
  for (const p of pool) {
    if (!p.alive) continue;
    p.age += dt;
    const k = p.age / p.life;
    if (k >= 1) {
      p.alive = false;
      p.sp.visible = false;
      p.sp.alpha = 0;
      continue;
    }
    p.x += (p.vx || 0) * dt;
    p.y += (p.vy || 0) * dt;
    const sp = p.sp;
    sp.visible = true;
    const amp = p.sway || 0;
    sp.x = p.x + (amp ? Math.sin(p.age * p.swf + p.ph) * amp : 0);
    sp.y = p.y;
    const size = p.size * (0.42 + (opt.grow || 1) * k);
    sp.width = size;
    sp.height = size;
    sp.rotation = (p.rot || 0) + (opt.rise ? k * 0.5 : 0);
    let fade;
    if (opt.fadeIn === false) {
      fade = Math.pow(1 - k, 1.35);
    } else {
      fade = k < 0.16 ? k / 0.16 : Math.pow((1 - k) / 0.84, 1.05);
    }
    let tw = 1;
    if (opt.twinkle) tw = 0.55 + 0.45 * Math.sin(p.age * 9 + p.ph);
    sp.alpha = Math.max(0, Math.min(1, p.alpha * fade * tw));
  }
}

// ===== 레이어 배치 =====
function layoutLayer(L, cam, vw, vh) {
  if (!L) return;
  if (L.fixed) {
    L.c.scale.set(1);
    L.c.x = 0;
    L.c.y = 0;
    return;
  }
  const s = (cam && Number.isFinite(cam.scale) && cam.scale > 0) ? cam.scale : 1;
  const cx = (cam && Number.isFinite(cam.x)) ? cam.x : 0;
  const cy = (cam && Number.isFinite(cam.y)) ? cam.y : 0;
  L.c.scale.set(s * L.zoomK);
  L.c.x = vw / 2 - cx * s * L.panK;
  L.c.y = vh / 2 - cy * s * L.panK;
}

function boundsOf(L, vw, vh) {
  return layerBounds({ x: L.c.x, y: L.c.y, scale: L.c.scale.x || 1 }, vw, vh);
}

function countDomCatsPresent() {
  if (typeof document === 'undefined') return 0;
  try {
    return document.querySelectorAll('#worldCatsLayer .world-cat-actor, .zone-mascot').length;
  } catch { return 0; }
}

function clearDomFallbackState() {
  if (typeof document === 'undefined') return;
  try {
    document.documentElement.classList.remove(PIXI_ACTIVE_CLASS, PIXI_CATS_ACTIVE_CLASS);
  } catch { /* ignore */ }
  try {
    document.querySelectorAll('[data-pixi-ready]').forEach((el) => {
      delete el.dataset.pixiReady;
    });
  } catch { /* ignore */ }
}

function stopWatchdog() {
  const w = runtime.watchdog;
  if (w.timerId != null) {
    try { clearInterval(w.timerId); } catch { /* ignore */ }
    w.timerId = null;
  }
  w.noCatsSince = null;
}

function startWatchdog() {
  stopWatchdog();
  if (typeof setInterval !== 'function') return;
  const id = setInterval(() => {
    try { checkPixiWatchdog(); } catch { /* ignore */ }
  }, PIXI_WATCHDOG_CHECK_MS);
  if (id && typeof id.unref === 'function') id.unref();
  runtime.watchdog.timerId = id;
}

export function checkPixiWatchdog(nowMs = (typeof performance !== 'undefined' ? performance.now() : Date.now())) {
  if (!status.active || runtime.contextLost || status.paused) {
    runtime.watchdog.noCatsSince = null;
    return null;
  }
  let snap = [];
  try { snap = getWorldCatsSnapshot() || []; } catch { snap = []; }
  const allPaused = snap.length > 0 && snap.every((c) => c.paused);
  const catsSt = getPixiCatsStatus();
  const res = evaluatePixiWatchdog({
    active: status.active,
    paused: status.paused,
    contextLost: runtime.contextLost,
    nowMs,
    startedAt: runtime.watchdog.startedAt,
    lastTickAt: runtime.watchdog.lastTickAt,
    noCatsSince: runtime.watchdog.noCatsSince,
    domCatsCount: countDomCatsPresent(),
    snapshotCount: snap.length,
    allPaused,
    gpuVisibleCats: catsSt.visible,
    gpuCulledCats: catsSt.culled,
    timeoutMs: runtime.watchdog.timeoutMs
  });
  runtime.watchdog.noCatsSince = res.nextNoCatsSince;
  if (res.fallbackReason) {
    applyFallback(res.fallbackReason);
    return res.fallbackReason;
  }
  return null;
}

// ===== 메인 틱 =====
function tick(ticker) {
  if (!runtime.app || runtime.contextLost || !status.active) return;
  try {
    const dtMs = Math.min(100, Math.max(0, Number(ticker && ticker.deltaMS) || 16.7));
    const dt = dtMs / 1000;
    const nowMs = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const t = nowMs / 1000;

    runtime.fpsFrames += 1;
    runtime.fpsTime += dtMs;
    if (runtime.fpsTime >= 500) {
      status.fps = Math.round((runtime.fpsFrames * 1000) / runtime.fpsTime);
      runtime.fpsFrames = 0;
      runtime.fpsTime = 0;
    }

    const vp = normalizeViewport(runtime.opts.getViewport());
    const resCap = (runtime.device && runtime.device.resolutionCap) || PIXI_RESOLUTION_CAP_DEFAULT;
    const dpr = computePixiResolution(vp.vw, vp.vh, window.devicePixelRatio || 1, resCap);
    if (vp.vw !== runtime.vw || vp.vh !== runtime.vh || dpr !== runtime.dpr) {
      runtime.vw = vp.vw;
      runtime.vh = vp.vh;
      runtime.dpr = dpr;
      try {
        runtime.app.renderer.resolution = dpr;
        runtime.app.renderer.resize(vp.vw, vp.vh);
      } catch { /* resize 실패는 다음 틱에 재시도 */ }
      if (runtime.canvas) {
        runtime.canvas.style.width = vp.vw + 'px';
        runtime.canvas.style.height = vp.vh + 'px';
      }
    }
    const vw = runtime.vw, vh = runtime.vh;

    const cam = runtime.opts.camera || { x: 0, y: 0, scale: 1 };
    const L = runtime.layers;
    layoutLayer(L.far, cam, vw, vh);
    layoutLayer(L.mid, cam, vw, vh);
    layoutLayer(L.near, cam, vw, vh);
    layoutLayer(L.catsGlow, cam, vw, vh);
    layoutLayer(L.cats, cam, vw, vh);
    layoutLayer(L.world, cam, vw, vh);
    layoutLayer(L.weather, cam, vw, vh);
    runtime.bounds.far = boundsOf(L.far, vw, vh);
    runtime.bounds.mid = boundsOf(L.mid, vw, vh);
    runtime.bounds.near = boundsOf(L.near, vw, vh);

    let fx = null;
    try { fx = getWeatherFxState(new Date()); } catch { /* ignore */ }
    const w = resolvePixiWeather(fx);
    const mood = (fx && fx.mood) || 'day';
    if (w !== status.weather) {
      readScene();
      applyWeather(w, fx);
    } else if (mood !== runtime.mood) {
      applyWeather(w, fx);
    }

    refreshClipRects(vw, vh, cam);
    updateEffects(dt, t, cam, vw, vh);
    updatePixiCats(dtMs, t, {
      cam,
      vw,
      vh,
      mood: runtime.mood,
      campfire: runtime.campfire,
      openZones: runtime.openZones
    });
    clipStatus.clippedWeather = runtime.clip.hits;
    clipStatus.clippedSoft = runtime.clip.softHits;

    runtime.countTimer -= dtMs;
    if (runtime.countTimer <= 0) {
      runtime.countTimer = 180;
      status.particleCount = computeParticleCount();
    }

    runtime.watchdog.lastTickAt = nowMs;
    runtime.watchdog.tickCount += 1;
    checkPixiWatchdog(nowMs);

    // v119: 같은 ticker 의 dt 로 외부 모듈(고양이 절차적 모션 등)을 60fps 구동
    if (tickListeners.size && status.active) {
      for (const fn of tickListeners) {
        try { fn(dtMs, t); } catch { /* 개별 콜백 오류는 격리 */ }
      }
    }
  } catch {
    applyFallback('tick-error');
  }
}

// ===== 초기화 · 폴백 =====
function applyFallback(reason) {
  stopWatchdog();
  status.active = false;
  status.backend = 'fallback';
  status.weather = 'off';
  status.particleCount = 0;
  status.fps = 0;
  runtime.reason = reason;
  try { onPixiCatsContextLost(); } catch { /* ignore */ }
  clearClipStatus();
  clearDomFallbackState();
  if (runtime.canvas) runtime.canvas.style.display = 'none';
  try { if (runtime.app && runtime.app.ticker) runtime.app.ticker.stop(); } catch { /* ignore */ }
  try { if (typeof console !== 'undefined') console.info('[nyangPixi] DOM fallback:', reason); } catch { /* ignore */ }
}

export function triggerPixiFallback(reason = 'manual-fallback') {
  applyFallback(reason);
}

function isWebGLAvailable() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return false;
    try {
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    } catch { /* ignore */ }
    return true;
  } catch { return false; }
}

function loadPixiScript() {
  if (typeof window !== 'undefined' && window.PIXI && typeof window.PIXI.Application === 'function') return Promise.resolve();
  if (runtime.scriptPromise) return runtime.scriptPromise;
  runtime.scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-pixi-vendor="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('pixi script error')), { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = PIXI_VENDOR_SRC;
    s.async = true;
    s.dataset.pixiVendor = '1';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('pixi script load failed'));
    document.head.appendChild(s);
  });
  return runtime.scriptPromise;
}

function enterContextLost() {
  if (runtime.contextLost) return;
  runtime.contextLost = true;
  stopWatchdog();
  status.active = false;
  status.backend = 'fallback';
  status.paused = true;
  status.fps = 0;
  status.particleCount = 0;
  runtime.reason = 'context-lost';
  try { onPixiCatsContextLost(); } catch { /* ignore */ }
  clearClipStatus();
  clearDomFallbackState();
  try { if (runtime.app && runtime.app.ticker) runtime.app.ticker.stop(); } catch { /* ignore */ }
  if (runtime.canvas) runtime.canvas.style.display = 'none';
  try { if (typeof console !== 'undefined') console.info('[nyangPixi] WebGL context lost — DOM weather fallback'); } catch { /* ignore */ }
}

function onContextRestored() {
  if (!runtime.contextLost || !runtime.app) return;
  runtime.contextLost = false;
  runtime.reason = '';
  if (runtime.canvas) runtime.canvas.style.display = 'block';
  try { document.documentElement.classList.add(PIXI_ACTIVE_CLASS); } catch { /* ignore */ }
  status.active = true;
  status.backend = 'webgl';
  status.paused = !!(typeof document !== 'undefined' && document.hidden);
  onPixiCatsContextRestored();
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  runtime.lastTs = now;
  runtime.watchdog.lastTickAt = now;
  runtime.watchdog.noCatsSince = null;
  startWatchdog();
  refreshClipRects(runtime.vw, runtime.vh, runtime.opts && runtime.opts.camera, true);
  try { if (!status.paused) runtime.app.ticker.start(); } catch { /* ignore */ }
}

function setPaused(paused) {
  const next = !!paused;
  if (status.backend !== 'webgl' || !runtime.app || runtime.contextLost) {
    status.paused = next;
    return;
  }
  if (next === status.paused) return;
  status.paused = next;
  try {
    if (next) runtime.app.ticker.stop();
    else runtime.app.ticker.start();
  } catch { /* ignore */ }
  if (next) {
    status.fps = 0;
    runtime.fpsFrames = 0;
    runtime.fpsTime = 0;
    runtime.watchdog.noCatsSince = null;
  } else {
    runtime.watchdog.lastTickAt = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    runtime.watchdog.noCatsSince = null;
  }
}

async function startPixiApp(PIXI) {
  const opts = runtime.opts;
  const { vw, vh } = normalizeViewport(opts.getViewport());
  // v122: iOS/Safari 는 resolution 상한 1.5 (데스크톱·안드로이드 2 유지)
  runtime.device = readPixiDevice();
  const dpr = computePixiResolution(vw, vh, window.devicePixelRatio || 1, runtime.device.resolutionCap);

  const app = new PIXI.Application();
  await app.init({
    width: vw,
    height: vh,
    backgroundAlpha: 0,
    backgroundColor: 0x000000,
    clearBeforeRender: true,
    antialias: false,
    autoDensity: false,
    resolution: dpr,
    preference: 'webgl',
    powerPreference: 'default',
    preserveDrawingBuffer: false,
    hello: false
  });

  if (app.renderer && typeof app.renderer.type === 'number' && app.renderer.type === 4) {
    try { app.destroy(true, { children: true, texture: false }); } catch { /* ignore */ }
    throw new Error('non-webgl-renderer');
  }
  if (app.renderer && app.renderer.gl && typeof app.renderer.gl.getContextAttributes === 'function') {
    const attrs = app.renderer.gl.getContextAttributes();
    if (attrs && attrs.alpha === false) {
      try { app.destroy(true, { children: true, texture: false }); } catch { /* ignore */ }
      throw new Error('opaque-webgl');
    }
  }
  if (app.renderer && app.renderer.background) {
    app.renderer.background.alpha = 0;
    app.renderer.background.clearBeforeRender = true;
  }
  if (app.renderer && typeof app.renderer.render === 'function') {
    const origRender = app.renderer.render.bind(app.renderer);
    app.renderer.render = (...args) => {
      try {
        return origRender(...args);
      } catch {
        applyFallback('render-error');
        return undefined;
      }
    };
  }

  runtime.PIXI = PIXI;
  runtime.app = app;
  runtime.vw = vw;
  runtime.vh = vh;
  runtime.dpr = dpr;

  const canvas = app.canvas;
  if (!canvas) throw new Error('missing-canvas');
  runtime.canvas = canvas;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.pixiEngine = 'webgl';
  canvas.style.display = 'block';
  canvas.style.background = 'transparent';
  canvas.style.backgroundColor = 'transparent';
  canvas.style.pointerEvents = 'none';
  canvas.style.touchAction = 'none';
  canvas.style.width = vw + 'px';
  canvas.style.height = vh + 'px';

  app.stage.eventMode = 'none';
  buildScene(PIXI, app, vw, vh);
  readScene();

  // 컨텍스트 로스트 → DOM/CSS 폴백, 복구되면 재개
  runtime.handlers.contextLost = (ev) => {
    try { if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); } catch { /* ignore */ }
    enterContextLost();
  };
  runtime.handlers.contextRestored = () => onContextRestored();
  canvas.addEventListener('webglcontextlost', runtime.handlers.contextLost, false);
  canvas.addEventListener('webglcontextrestored', runtime.handlers.contextRestored, false);

  // 탭 비활성 시 티커 일시정지 (배터리·발열 절약)
  runtime.handlers.visibility = () => setPaused(!!document.hidden);
  document.addEventListener('visibilitychange', runtime.handlers.visibility);
  status.paused = !!document.hidden;

  status.active = true;
  status.backend = 'webgl';
  runtime.reason = '';
  try { document.documentElement.classList.add(PIXI_ACTIVE_CLASS); } catch { /* ignore */ }
  // v122: 방 DOM·크기/위치 변경을 감지하는 클립 rect 캐시 옵저버
  setupClipObservers();

  // 첫 날씨 상태 즉시 반영
  let fx = null;
  try { fx = getWeatherFxState(new Date()); } catch { /* ignore */ }
  runtime.countTimer = 0;
  const startNow = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  runtime.watchdog.startedAt = startNow;
  runtime.watchdog.lastTickAt = startNow;
  runtime.watchdog.noCatsSince = null;
  runtime.watchdog.tickCount = 0;
  app.ticker.add(tick);
  if (!status.paused) {
    try { app.ticker.start(); } catch { /* ignore */ }
  }
  attachPixiWorld();
  // 첫 프레임 전에 레이어 배치·날씨 반영
  const cam = opts.camera || { x: 0, y: 0, scale: 1 };
  layoutLayer(runtime.layers.far, cam, vw, vh);
  layoutLayer(runtime.layers.mid, cam, vw, vh);
  layoutLayer(runtime.layers.near, cam, vw, vh);
  layoutLayer(runtime.layers.catsGlow, cam, vw, vh);
  layoutLayer(runtime.layers.cats, cam, vw, vh);
  layoutLayer(runtime.layers.world, cam, vw, vh);
  layoutLayer(runtime.layers.weather, cam, vw, vh);
  runtime.bounds.far = boundsOf(runtime.layers.far, vw, vh);
  runtime.bounds.mid = boundsOf(runtime.layers.mid, vw, vh);
  runtime.bounds.near = boundsOf(runtime.layers.near, vw, vh);
  runtime.bounds.world = {};
  applyWeather(resolvePixiWeather(fx), fx);
  syncClipObservers();
  refreshClipRects(vw, vh, cam, true);
  updatePixiCats(16.7, startNow / 1000, {
    cam,
    vw,
    vh,
    mood: runtime.mood,
    campfire: runtime.campfire,
    openZones: runtime.openZones
  });
  startWatchdog();
  checkPixiWatchdog(startNow);
}

export function initPixiWorld(options = {}) {
  publishStatusGetter();
  if (runtime.started) return runtime.started;
  runtime.opts = {
    camera: options.camera || null,
    getViewport: typeof options.getViewport === 'function' ? options.getViewport : defaultViewport,
    getScene: typeof options.getScene === 'function' ? options.getScene : (() => null)
  };
  runtime.watchdog.timeoutMs = (options && Number(options.watchdogTimeoutMs) > 0)
    ? Number(options.watchdogTimeoutMs)
    : PIXI_WATCHDOG_TIMEOUT_MS;
  runtime.started = (async () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      applyFallback('no-dom');
      return false;
    }
    let reduced = false;
    try { reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { /* ignore */ }
    if (!canStartPixi({ reducedMotion: reduced, hasPixi: true, hasWebGL: true })) {
      applyFallback('reduced-motion');
      return false;
    }
    try {
      await loadPixiScript();
    } catch {
      applyFallback('script-load-failed');
      return false;
    }
    const PIXI = window.PIXI;
    if (!PIXI || typeof PIXI.Application !== 'function') {
      applyFallback('pixi-missing');
      return false;
    }
    if (!isWebGLAvailable()) {
      applyFallback('no-webgl');
      return false;
    }
    try {
      await startPixiApp(PIXI);
      return !!status.active;
    } catch {
      applyFallback('init-failed');
      return false;
    }
  })();
  return runtime.started;
}

// renderWorld() 로 #worldViewport 가 다시 그려질 때마다 캔버스를 새 마운트로 옮긴다 (WebGL 컨텍스트 유지)
export function attachPixiWorld(root) {
  if (!runtime.canvas || (!status.active && !runtime.contextLost)) return false;
  const scope = root && typeof root.querySelector === 'function' ? root : (typeof document !== 'undefined' ? document : null);
  const mount = (scope && scope.querySelector('#' + PIXI_MOUNT_ID)) || (typeof document !== 'undefined' ? document.getElementById(PIXI_MOUNT_ID) : null);
  if (!mount) return false;
  if (runtime.canvas.parentNode !== mount) mount.appendChild(runtime.canvas);
  // v119: renderWorld 로 방 DOM 이 새로 그려졌으므로 실내 제외 사각형을 즉시 갱신
  // v122: 새 DOM 에 맞춰 옵저버 대상을 다시 연결하고 리비전을 올린 뒤 한 번만 다시 읽는다
  invalidateClipRects();
  syncClipObservers();
  try { refreshClipRects(runtime.vw, runtime.vh, runtime.opts && runtime.opts.camera, true); } catch { /* ignore */ }
  return true;
}

// 존 해금 등으로 열린 존이 바뀌면 이미터(모닥불 등) 대상을 갱신
export function refreshPixiScene() {
  readScene();
  invalidateClipRects();
  try { refreshClipRects(runtime.vw, runtime.vh, runtime.opts && runtime.opts.camera, true); } catch { /* ignore */ }
  return runtime.openZones.map((z) => z.id);
}

export function destroyPixiWorld() {
  const app = runtime.app;
  stopWatchdog();
  teardownClipObservers();
  destroyPixiCats();
  try { if (app && app.ticker) app.ticker.stop(); } catch { /* ignore */ }
  const canvas = runtime.canvas;
  if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
  if (canvas && runtime.handlers.contextLost) canvas.removeEventListener('webglcontextlost', runtime.handlers.contextLost);
  if (canvas && runtime.handlers.contextRestored) canvas.removeEventListener('webglcontextrestored', runtime.handlers.contextRestored);
  try { if (typeof document !== 'undefined' && runtime.handlers.visibility) document.removeEventListener('visibilitychange', runtime.handlers.visibility); } catch { /* ignore */ }
  try { if (app) app.destroy(true, { children: true, texture: false }); } catch { /* ignore */ }
  runtime.app = null;
  runtime.canvas = null;
  runtime.layers = null;
  runtime.groups = null;
  runtime.scene = null;
  runtime.started = null;
  runtime.contextLost = false;
  runtime.reason = '';
  runtime.watchdog.startedAt = 0;
  runtime.watchdog.lastTickAt = 0;
  runtime.watchdog.noCatsSince = null;
  runtime.watchdog.tickCount = 0;
  status.active = false;
  status.backend = 'fallback';
  status.weather = 'off';
  status.particleCount = 0;
  status.fps = 0;
  status.paused = false;
  clearClipStatus();
  clearDomFallbackState();
}
