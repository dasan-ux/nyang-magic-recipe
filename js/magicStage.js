// ===== 마법의 가마솥 GPU 스테이지 (PixiJS WebGL + 무중단 CSS/DOM 폴백) =====
// - 머지 보드 상단(#magicStageMount)에 밤하늘·달·호수·큰 가마솥·젓는 고양이 2마리·
//   김/거품/반짝임 파티클·국소 글로우를 PixiJS WebGL 로 렌더링한다.
// - js/pixiWorld.js 의 로컬 벤더 로딩 패턴(js/vendor/pixi.min.js)과 해상도·폴백 가드를 재사용한다.
// - WebGL 미지원 · prefers-reduced-motion: reduce · 스크립트 로드 실패 · 컨텍스트 로스트 시
//   에러 없이 조용히 기존 DOM/CSS 폴백 스테이지를 유지한다.
// - 뿌연 전체 베일은 사용하지 않고 달·가로등·가마솥 주변 국소 글로우만 사용한다.

import {
  PIXI_VENDOR_SRC,
  canStartPixi,
  computePixiResolution,
  readPixiDevice
} from './pixiWorld.js';

export const MAGIC_STAGE_DEFAULT_W = 360;
export const MAGIC_STAGE_DEFAULT_H = 196;
export const MAGIC_STAGE_GPU_CLASS = 'is-gpu-active';
export const MAGIC_STAGE_MAX_FPS = 30;
export const MAGIC_STAGE_FRAME_INTERVAL_MS = 1000 / MAGIC_STAGE_MAX_FPS;
export const MAGIC_STAGE_CENTER_GLOW_ALPHA_CAP = 0.4;

export const MAGIC_STAGE_COATS = Object.freeze(['orange', 'cream', 'grey', 'tux']);
export const MAGIC_STAGE_POSES = Object.freeze(['sit', 'walk', 'run', 'sleep']);

export const MAGIC_STAGE_ASSETS = Object.freeze({
  pot: './assets/roam/prop-pot.svg',
  lantern: './assets/roam/prop-lantern.svg',
  tree: './assets/roam/prop-tree.svg',
  catLeft: './assets/roam/cat-orange-sit.svg',
  catRight: './assets/roam/cat-cream-sit.svg'
});

// 2마리 가마솥 젓기 고양이 정의 — 위상·속도를 달리해 기계적 동기화를 피한다
export const MAGIC_STAGE_CAT_SPECS = Object.freeze([
  Object.freeze({
    id: 'stir_left',
    coat: 'orange',
    pose: 'sit',
    side: -1,
    facing: 1,
    phase: 0.45,
    speedMult: 1.0
  }),
  Object.freeze({
    id: 'stir_right',
    coat: 'cream',
    pose: 'sit',
    side: 1,
    facing: -1,
    phase: 2.72,
    speedMult: 0.88
  })
]);

// ===== 순수 헬퍼 (단위 테스트 대상) =====

/** assets/roam 고양이 SVG 경로를 해석한다. */
export function resolveMagicStageCatSrc(coat = 'orange', pose = 'sit') {
  const c = MAGIC_STAGE_COATS.includes(coat) ? coat : 'orange';
  const p = MAGIC_STAGE_POSES.includes(pose) ? pose : 'sit';
  return `./assets/roam/cat-${c}-${p}.svg`;
}

/** assets/roam 소품 SVG 경로를 해석한다. */
export function resolveMagicStagePropSrc(kind = 'pot') {
  const safe = String(kind || 'pot').replace(/[^a-z0-9-]/gi, '') || 'pot';
  return `./assets/roam/prop-${safe}.svg`;
}

/** 시작 가능 여부 판정 — reduced-motion · PIXI 미로드 · WebGL 미지원 시 false */
export function canMountMagicStage({ reducedMotion = false, hasPixi = false, hasWebGL = false } = {}) {
  return canStartPixi({ reducedMotion, hasPixi, hasWebGL });
}

/** 스테이지 크기(w × h) 기준 밤하늘·달·나무·가로등·큰 가마솥·2마리 고양이 배치 좌표를 계산한다. */
export function computeStageLayout(width, height) {
  const w = Math.max(180, Number(width) || MAGIC_STAGE_DEFAULT_W);
  const h = Math.max(48, Number(height) || MAGIC_STAGE_DEFAULT_H);
  const unit = Math.min(w / 360, h / 196);
  const groundY = h * 0.91;
  const horizonY = h * 0.56;
  const potSize = Math.max(44, Math.min(148, h * 0.62));
  const catSize = Math.max(34, Math.min(116, h * 0.48));
  const treeSize = Math.max(52, Math.min(184, h * 0.76));
  const lanternSize = Math.max(30, Math.min(100, h * 0.44));
  const cauldronX = w * 0.5;
  const cauldronY = groundY + potSize * 0.04;
  const cauldronRimY = cauldronY - potSize * 0.56;
  const catOffsetX = Math.max(potSize * 0.54, Math.min(w * 0.22, potSize * 0.64));

  return {
    w,
    h,
    unit,
    horizonY,
    groundY,
    moon: {
      x: w * 0.84,
      y: h * 0.22,
      radius: Math.max(8, Math.min(26, h * 0.10))
    },
    trees: [
      { id: 'tree_l', x: w * 0.08, y: groundY - h * 0.03, size: treeSize, flip: 1, phase: 0.3 },
      { id: 'tree_r', x: w * 0.92, y: groundY - h * 0.02, size: treeSize * 0.96, flip: -1, phase: 2.1 }
    ],
    lanterns: [
      { id: 'lantern_l', x: w * 0.21, y: groundY - h * 0.01, size: lanternSize, phase: 0.8 },
      { id: 'lantern_r', x: w * 0.79, y: groundY - h * 0.01, size: lanternSize * 0.96, phase: 3.1 }
    ],
    cauldron: {
      x: cauldronX,
      y: cauldronY,
      rimY: cauldronRimY,
      rimRx: potSize * 0.28,
      size: potSize
    },
    cats: [
      {
        ...MAGIC_STAGE_CAT_SPECS[0],
        x: cauldronX - catOffsetX,
        y: groundY + catSize * 0.02,
        size: catSize
      },
      {
        ...MAGIC_STAGE_CAT_SPECS[1],
        x: cauldronX + catOffsetX,
        y: groundY + catSize * 0.02,
        size: catSize
      }
    ]
  };
}

/** 가마솥을 젓는 고양이의 몸통 기울임·바운스·신축·국자 위상을 계산한다. */
export function computeStirringPose(t, catSpec = {}, opts = {}) {
  const time = Number(t) || 0;
  const side = (catSpec && catSpec.side) < 0 ? -1 : 1;
  const inward = -side; // 왼쪽(-1) 고양이는 오른쪽(+1) 가마솥 쪽으로, 오른쪽(+1)은 왼쪽(-1)으로 기울임
  const phase = Number(catSpec && catSpec.phase) || 0;
  const speedMult = Number(catSpec && catSpec.speedMult) || 1;
  const pace = opts && opts.autoCooking ? 1.38 : 1.0;
  const cycle = time * 2.55 * speedMult * pace + phase;

  const swing = Math.sin(cycle);
  const push = Math.cos(cycle);
  const bob = Math.abs(Math.sin(cycle * 0.5));

  // 가마솥 방향으로 살짝 숙인 기본 각도 + 젓기 리듬 몸통 기울임
  const baseLean = inward * 0.075;
  const rotation = baseLean + inward * swing * 0.085;
  const offsetX = inward * (2.2 + swing * 3.8);
  const offsetY = -bob * 3.4 + push * 1.1;
  const scaleX = 1 + swing * 0.028;
  const scaleY = 1 - swing * 0.024 + (bob - 0.5) * 0.022;

  // 국자/주걱의 가마솥 림 안쪽 타원형 젓기 위상
  const ladleAngle = inward * (0.28 + swing * 0.24);
  const ladleOffsetX = inward * (10 + push * 6.5);
  const ladleOffsetY = -8 + swing * 3.2;

  return {
    rotation,
    offsetX,
    offsetY,
    scaleX,
    scaleY,
    swing,
    push,
    ladleAngle,
    ladleOffsetX,
    ladleOffsetY
  };
}

/** 국자 끝이 항상 가마솥 입구(rimRx 안쪽)에서 타원으로 저어지도록 월드 좌표·각도·길이를 계산한다. */
export function computeLadleTransform(t, catDef = {}, cauldron = {}, opts = {}) {
  const pose = computeStirringPose(t, catDef, opts);
  const side = (catDef && catDef.side) < 0 ? -1 : 1;
  const inward = -side;
  const cx = Number(cauldron && cauldron.x) || MAGIC_STAGE_DEFAULT_W * 0.5;
  const rimY = Number(cauldron && cauldron.rimY) || MAGIC_STAGE_DEFAULT_H * 0.5;
  const rimRx = Math.max(12, Number(cauldron && cauldron.rimRx) || 28);
  const catSize = Math.max(48, Number(catDef && catDef.size) || 74);
  const catX = Number(catDef && catDef.x) || (cx + side * rimRx * 2);
  const catY = Number(catDef && catDef.y) || (rimY + catSize * 0.7);

  // 국자 끝(tip)을 항상 가마솥 림 안쪽(|tipX - cx| <= 0.72 * rimRx)에 구속
  const tipX = cx + side * rimRx * 0.30 + pose.push * rimRx * 0.38;
  const tipY = rimY + 2 + pose.swing * (rimRx * 0.16);

  // 고양이 앞발 쪽 손잡이 목표점
  const pawX = catX + pose.offsetX + inward * catSize * 0.20;
  const pawY = catY + pose.offsetY - catSize * 0.48;

  const dx = pawX - tipX;
  const dy = pawY - tipY;
  const dist = Math.hypot(dx, dy);
  // 스프라이트 앵커 (0.5, 0.88) 기준 위(-Y) 방향이 손잡이 → atan2(dx, -dy) 로 손잡이가 앞발 쪽을 향함
  const rotation = Math.atan2(dx, Math.max(6, -dy));
  const length = Math.max(catSize * 0.44, Math.min(catSize * 0.88, dist * 1.12));

  return {
    tipX,
    tipY,
    pawX,
    pawY,
    rotation,
    length
  };
}

/** 김(스팀) 파티클 1스텝 갱신 (순수 함수) */
export function stepSteamParticle(p, dt, cauldronRim, rand = Math.random) {
  const d = Math.max(0, Math.min(0.1, Number(dt) || 0));
  const rim = cauldronRim || { x: 180, rimY: 110, rimRx: 30 };
  const next = { ...p };
  next.age = (Number(next.age) || 0) + d;
  if (!Number.isFinite(next.life) || next.life <= 0 || next.age >= next.life) {
    const r1 = rand();
    const r2 = rand();
    const r3 = rand();
    next.age = 0;
    next.life = 1.9 + r1 * 1.4;
    next.baseX = rim.x + (r2 - 0.5) * rim.rimRx * 1.5;
    next.x = next.baseX;
    next.y = rim.rimY + (r3 - 0.5) * 6;
    next.vy = -(16 + r1 * 14);
    next.swayAmp = 5 + r2 * 8;
    next.swayFreq = 1.6 + r3 * 1.2;
    next.phase = r1 * Math.PI * 2;
    next.baseScale = 0.26 + r2 * 0.24;
    next.alpha = 0;
    next.scale = next.baseScale;
    return next;
  }
  const u = next.age / next.life;
  next.y += next.vy * d;
  next.x = next.baseX + Math.sin(next.age * next.swayFreq + next.phase) * next.swayAmp * (0.4 + u);
  const fadeIn = Math.min(1, u / 0.22);
  const fadeOut = Math.max(0, 1 - Math.max(0, u - 0.42) / 0.58);
  next.alpha = 0.46 * fadeIn * fadeOut;
  next.scale = next.baseScale * (0.78 + u * 0.95);
  return next;
}

/** 가마솥 거품(버블) 파티클 1스텝 갱신 (순수 함수) */
export function stepBubbleParticle(p, dt, cauldronRim, rand = Math.random) {
  const d = Math.max(0, Math.min(0.1, Number(dt) || 0));
  const rim = cauldronRim || { x: 180, rimY: 110, rimRx: 30 };
  const next = { ...p };
  next.age = (Number(next.age) || 0) + d;
  if (!Number.isFinite(next.life) || next.life <= 0 || next.age >= next.life) {
    const r1 = rand();
    const r2 = rand();
    const r3 = rand();
    next.age = 0;
    next.life = 0.85 + r1 * 0.85;
    next.x = rim.x + (r2 - 0.5) * rim.rimRx * 1.45;
    next.y = rim.rimY + 2 + (r3 - 0.5) * 5;
    next.vx = (r2 - 0.5) * 10;
    next.vy = -(12 + r3 * 14);
    next.baseScale = 0.16 + r1 * 0.16;
    next.alpha = 0;
    next.scale = next.baseScale;
    return next;
  }
  const u = next.age / next.life;
  next.x += next.vx * d;
  next.y += next.vy * d;
  const swell = u < 0.78 ? (0.65 + u * 0.72) : (1.2 + (u - 0.78) * 1.4);
  const fadeIn = Math.min(1, u / 0.18);
  const popOut = u > 0.82 ? Math.max(0, 1 - (u - 0.82) / 0.18) : 1;
  next.alpha = 0.82 * fadeIn * popOut;
  next.scale = next.baseScale * swell;
  return next;
}

/** 달 · 가로등 · 가마솥 국소 글로우 맥동 값 계산 (전체 화면 베일 금지, 중앙 합산 알파 <= 0.4 캡) */
export function computeLocalGlowPulse(t, kind = 'cauldron', phase = 0) {
  const time = Number(t) || 0;
  const ph = Number(phase) || 0;
  if (kind === 'moon') {
    const p = 0.5 + 0.5 * Math.sin(time * 0.7 + ph);
    return { alpha: 0.14 + p * 0.06, scale: 0.96 + p * 0.06, tint: 0xfff3c8 };
  }
  if (kind === 'lantern') {
    const p = 0.5 + 0.5 * Math.sin(time * 2.1 + ph);
    return { alpha: 0.18 + p * 0.08, scale: 0.94 + p * 0.09, tint: 0xffc96b };
  }
  // cauldron: 따뜻한 마법 국물 + 아궁이 불빛 (하단+입구 합산 알파가 <= 0.4 를 넘지 않도록 제어)
  const p = 0.5 + 0.5 * Math.sin(time * 2.7 + ph);
  return { alpha: 0.20 + p * 0.10, scale: 0.95 + p * 0.09, tint: 0xffb654 };
}

/** 중앙 가마솥 하단/입구 국소 글로우 알파를 총합 <= MAGIC_STAGE_CENTER_GLOW_ALPHA_CAP(0.4) 으로 클램프 */
export function computeCauldronGlowAlphas(baseAlpha) {
  const a = Math.max(0, Number(baseAlpha) || 0);
  let under = a * 0.56;
  let rim = a * 0.52;
  const total = under + rim;
  if (total > MAGIC_STAGE_CENTER_GLOW_ALPHA_CAP && total > 0) {
    const k = MAGIC_STAGE_CENTER_GLOW_ALPHA_CAP / total;
    under *= k;
    rim *= k;
  }
  return { under, rim, total: under + rim };
}

// ===== 런타임 상태 =====
const runtime = {
  mountSeq: 0,
  mountPromise: null,
  pendingEl: null,
  pendingOpts: null,
  el: null,
  app: null,
  PIXI: null,
  canvas: null,
  textures: new Map(),
  procTextures: [],
  scene: null,
  layout: null,
  opts: {},
  width: MAGIC_STAGE_DEFAULT_W,
  height: MAGIC_STAGE_DEFAULT_H,
  dpr: 1,
  elapsed: 0,
  frameAccumMs: 0,
  tickCount: 0,
  paused: false,
  hiddenPaused: false,
  offscreenPaused: false,
  contextLost: false,
  texturesReady: false,
  scriptPromise: null,
  resizeObserver: null,
  intersectionObserver: null,
  handlers: {},
  status: {
    active: false,
    backend: 'fallback',
    reason: 'idle',
    paused: false,
    catCount: 0,
    particleCount: 0,
    reducedMotion: false,
    texturesReady: false,
    width: MAGIC_STAGE_DEFAULT_W,
    height: MAGIC_STAGE_DEFAULT_H
  }
};

export function getMagicStageStatus() {
  return Object.freeze({ ...runtime.status });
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
  if (typeof document === 'undefined') return null;
  try {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext && c.getContext('2d');
    if (!g) return null;
    draw(g, w, h);
    return c;
  } catch {
    return null;
  }
}

function isWebGLAvailable() {
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return false;
    try {
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    } catch { /* ignore */ }
    return true;
  } catch {
    return false;
  }
}

function readReducedMotion(opts) {
  if (opts && typeof opts.reducedMotion === 'boolean') return opts.reducedMotion;
  try {
    return !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return false;
  }
}

function loadPixiVendor() {
  if (typeof window !== 'undefined' && window.PIXI && typeof window.PIXI.Application === 'function') {
    return Promise.resolve(window.PIXI);
  }
  if (typeof document === 'undefined') return Promise.reject(new Error('no-dom'));
  if (runtime.scriptPromise) return runtime.scriptPromise;
  runtime.scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-pixi-vendor="1"]');
    if (existing) {
      if (typeof window !== 'undefined' && window.PIXI && typeof window.PIXI.Application === 'function') {
        resolve(window.PIXI);
        return;
      }
      existing.addEventListener('load', () => resolve(window.PIXI), { once: true });
      existing.addEventListener('error', () => reject(new Error('pixi-script-error')), { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = PIXI_VENDOR_SRC;
    s.async = true;
    s.dataset.pixiVendor = '1';
    s.onload = () => resolve(window.PIXI);
    s.onerror = () => reject(new Error('pixi-script-failed'));
    document.head.appendChild(s);
  }).catch((err) => {
    runtime.scriptPromise = null;
    throw err;
  });
  return runtime.scriptPromise;
}

function buildProceduralTextures(PIXI) {
  const created = [];
  const register = (c) => {
    if (!c) return PIXI.Texture.EMPTY;
    const t = PIXI.Texture.from(c);
    if (t && t !== PIXI.Texture.EMPTY) created.push(t);
    return t || PIXI.Texture.EMPTY;
  };

  // 밤하늘 + 호수 + 어두운 언덕/초원 배경 (뿌연 베일 없이 선명한 밤 색감)
  const sky = register(makeCanvas(512, 280, (g, w, h) => {
    const sg = g.createLinearGradient(0, 0, 0, h * 0.64);
    sg.addColorStop(0, '#101830');
    sg.addColorStop(0.55, '#1b294f');
    sg.addColorStop(1, '#273a69');
    g.fillStyle = sg;
    g.fillRect(0, 0, w, h * 0.64);

    // 먼 산 실루엣
    g.fillStyle = '#182444';
    g.beginPath();
    g.moveTo(0, h * 0.63);
    g.quadraticCurveTo(w * 0.18, h * 0.48, w * 0.38, h * 0.58);
    g.quadraticCurveTo(w * 0.62, h * 0.46, w * 0.84, h * 0.57);
    g.quadraticCurveTo(w * 0.94, h * 0.53, w, h * 0.60);
    g.lineTo(w, h * 0.66);
    g.lineTo(0, h * 0.66);
    g.closePath();
    g.fill();

    // 달빛 호수 수면
    const lg = g.createLinearGradient(0, h * 0.60, 0, h * 0.78);
    lg.addColorStop(0, '#1d325c');
    lg.addColorStop(1, '#162545');
    g.fillStyle = lg;
    g.fillRect(0, h * 0.60, w, h * 0.18);

    // 호수 위 은은한 달빛 물결
    g.fillStyle = 'rgba(255, 240, 196, 0.22)';
    for (let i = 0; i < 4; i++) {
      const rw = 36 - i * 6;
      g.fillRect(w * 0.82 - rw / 2, h * (0.635 + i * 0.03), rw, 2.2);
    }

    // 앞쪽 가마솥 마당 잔디 언덕 (깊이감 있는 어두운 청록/초원톤)
    const gg = g.createLinearGradient(0, h * 0.74, 0, h);
    gg.addColorStop(0, '#233846');
    gg.addColorStop(0.5, '#1d2f3b');
    gg.addColorStop(1, '#16242f');
    g.fillStyle = gg;
    g.beginPath();
    g.moveTo(0, h * 0.77);
    g.quadraticCurveTo(w * 0.5, h * 0.70, w, h * 0.77);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.closePath();
    g.fill();
  }));

  // 수채화 보름달
  const moon = register(makeCanvas(96, 96, (g, w, h) => {
    const cx = w / 2, cy = h / 2, r = w * 0.42;
    const gr = g.createRadialGradient(cx - 5, cy - 5, 4, cx, cy, r);
    gr.addColorStop(0, '#fffdf0');
    gr.addColorStop(0.7, '#ffeeb6');
    gr.addColorStop(1, '#f4d382');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(222, 182, 112, 0.22)';
    g.beginPath();
    g.arc(cx + 8, cy - 4, 7, 0, Math.PI * 2);
    g.arc(cx - 9, cy + 7, 5, 0, Math.PI * 2);
    g.fill();
  }));

  // 부드러운 원형 국소 광원 (달·가로등·가마솥 불빛 공용 — 베일 방지를 위해 중앙 강도 절제·빠른 감쇠)
  const glow = register(makeCanvas(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.78)');
    gr.addColorStop(0.28, 'rgba(255,255,255,0.34)');
    gr.addColorStop(0.62, 'rgba(255,255,255,0.08)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  }));

  // 부드러운 김(스팀) 구름
  const steam = register(makeCanvas(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.48);
    gr.addColorStop(0, 'rgba(255, 250, 238, 0.92)');
    gr.addColorStop(0.48, 'rgba(255, 246, 226, 0.48)');
    gr.addColorStop(1, 'rgba(255, 246, 226, 0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  }));

  // 반짝이는 거품(버블)
  const bubble = register(makeCanvas(48, 48, (g, w, h) => {
    const cx = w / 2, cy = h / 2, r = w * 0.4;
    const gr = g.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, r);
    gr.addColorStop(0, 'rgba(255, 255, 245, 0.95)');
    gr.addColorStop(0.55, 'rgba(255, 234, 178, 0.55)');
    gr.addColorStop(0.85, 'rgba(255, 214, 134, 0.85)');
    gr.addColorStop(1, 'rgba(255, 214, 134, 0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255, 255, 255, 0.95)';
    g.beginPath();
    g.arc(cx - r * 0.34, cy - r * 0.34, r * 0.22, 0, Math.PI * 2);
    g.fill();
  }));

  // 십자 별빛 스파클
  const sparkle = register(makeCanvas(48, 48, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, w * 0.44);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.3, 'rgba(255,244,200,0.45)');
    gr.addColorStop(1, 'rgba(255,244,200,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.92)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx, 4); g.lineTo(cx, h - 4);
    g.moveTo(4, cy); g.lineTo(w - 4, cy);
    g.stroke();
  }));

  // 접지 그림자
  const shadow = register(makeCanvas(96, 36, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const gr = g.createRadialGradient(cx, cy, 2, cx, cy, w * 0.48);
    gr.addColorStop(0, 'rgba(8, 12, 24, 0.52)');
    gr.addColorStop(0.65, 'rgba(8, 12, 24, 0.22)');
    gr.addColorStop(1, 'rgba(8, 12, 24, 0)');
    g.save();
    g.translate(cx, cy);
    g.scale(1, h / w);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, w * 0.48, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }));

  // 나무 국자(젓기 주걱) — 아래쪽(y≈0.88)이 가마솥 국물에 잠기는 국자 머리, 위쪽이 손잡이
  const ladle = register(makeCanvas(32, 72, (g, w, h) => {
    const cx = w / 2;
    g.strokeStyle = '#6f4225';
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx, 6);
    g.lineTo(cx, h - 14);
    g.stroke();
    g.strokeStyle = '#c5874c';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx, 7);
    g.lineTo(cx, h - 16);
    g.stroke();
    // 국자 머리(가마솥 림 안쪽)
    g.fillStyle = '#7a4929';
    g.beginPath();
    g.ellipse(cx, h - 11, 8.5, 5.5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#b97b45';
    g.beginPath();
    g.ellipse(cx, h - 12, 6.2, 3.6, 0, 0, Math.PI * 2);
    g.fill();
  }));

  // 소품 개별 폴백 텍스처 (tree / lantern 로드 실패 시 빈 자리 방지)
  const fallbackTree = register(makeCanvas(96, 128, (g, w, h) => {
    g.fillStyle = '#4e3524';
    g.fillRect(w * 0.44, h * 0.72, w * 0.12, h * 0.26);
    g.fillStyle = '#2d4d46';
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.10);
    g.lineTo(w * 0.86, h * 0.54);
    g.lineTo(w * 0.14, h * 0.54);
    g.closePath();
    g.fill();
    g.fillStyle = '#26443e';
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.30);
    g.lineTo(w * 0.92, h * 0.78);
    g.lineTo(w * 0.08, h * 0.78);
    g.closePath();
    g.fill();
  }));

  const fallbackLantern = register(makeCanvas(64, 96, (g, w, h) => {
    g.fillStyle = '#5a4130';
    g.fillRect(w * 0.46, h * 0.38, w * 0.08, h * 0.58);
    g.fillStyle = '#ffe099';
    g.beginPath();
    g.arc(w * 0.5, h * 0.30, w * 0.18, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#483426';
    g.fillRect(w * 0.30, h * 0.14, w * 0.40, h * 0.06);
  }));

  // 전경 어두운 풀잎 실루엣 (깊이감 프레임)
  const fgTuft = register(makeCanvas(96, 56, (g, w, h) => {
    g.fillStyle = '#0f1a26';
    g.beginPath();
    g.moveTo(0, h);
    g.quadraticCurveTo(w * 0.16, h * 0.25, w * 0.34, h * 0.82);
    g.quadraticCurveTo(w * 0.52, h * 0.12, w * 0.68, h * 0.80);
    g.quadraticCurveTo(w * 0.84, h * 0.32, w, h);
    g.closePath();
    g.fill();
  }));

  return {
    created,
    sky,
    moon,
    glow,
    steam,
    bubble,
    sparkle,
    shadow,
    ladle,
    fallbackTree,
    fallbackLantern,
    fgTuft
  };
}

function loadImageTexture(PIXI, url, onReady, onError) {
  const fail = () => {
    if (typeof onError === 'function') {
      try { onError(); } catch { /* ignore */ }
    }
  };
  if (!PIXI || !url) {
    fail();
    return;
  }
  const cached = runtime.textures.get(url);
  if (cached) {
    if (cached.ready && cached.texture && !cached.texture.destroyed) {
      if (typeof onReady === 'function') onReady(cached.texture);
    } else if (cached.failed) {
      fail();
    } else {
      if (typeof onReady === 'function' && cached.callbacks) cached.callbacks.push(onReady);
      if (typeof onError === 'function' && cached.errorCallbacks) cached.errorCallbacks.push(onError);
    }
    return;
  }
  const entry = {
    ready: false,
    failed: false,
    texture: null,
    callbacks: typeof onReady === 'function' ? [onReady] : [],
    errorCallbacks: typeof onError === 'function' ? [onError] : []
  };
  runtime.textures.set(url, entry);

  const flushError = () => {
    if (entry.ready || entry.failed) return;
    entry.failed = true;
    entry.callbacks = [];
    const ecbs = entry.errorCallbacks;
    entry.errorCallbacks = [];
    for (let i = 0; i < ecbs.length; i++) {
      try { ecbs[i](); } catch { /* ignore */ }
    }
  };

  if (typeof Image === 'undefined') {
    flushError();
    return;
  }
  const img = new Image();
  img.decoding = 'async';
  const finish = () => {
    if (entry.ready || entry.failed) return;
    if (!runtime.PIXI || runtime.PIXI !== PIXI) return;
    if (img.naturalWidth <= 0) {
      flushError();
      return;
    }
    try {
      const tex = PIXI.Texture.from(img);
      if (!tex || tex === PIXI.Texture.EMPTY || tex.destroyed) {
        flushError();
        return;
      }
      entry.ready = true;
      entry.texture = tex;
      const cbs = entry.callbacks;
      entry.callbacks = [];
      entry.errorCallbacks = [];
      for (let i = 0; i < cbs.length; i++) {
        try { cbs[i](tex); } catch { /* ignore */ }
      }
    } catch {
      flushError();
    }
  };
  img.onload = () => {
    if (typeof img.decode === 'function') {
      img.decode().then(finish, finish);
    } else {
      finish();
    }
  };
  img.onerror = () => flushError();
  img.src = url;
  if (img.complete && img.naturalWidth > 0) finish();
}

function applySpriteSize(sp, tex, targetSize) {
  if (!sp || !tex) return;
  sp.texture = tex;
  const tw = Number(tex.width) || 256;
  const th = Number(tex.height) || 256;
  const maxSide = Math.max(1, tw, th);
  const s = targetSize / maxSide;
  sp.scale.set(s, s);
}

function setStageFixedAreas(PIXI, container, w, h) {
  if (!container) return;
  const rw = Math.max(1, Number(w) || MAGIC_STAGE_DEFAULT_W);
  const rh = Math.max(1, Number(h) || MAGIC_STAGE_DEFAULT_H);
  try {
    const Rect = PIXI && typeof PIXI.Rectangle === 'function' ? PIXI.Rectangle : null;
    if (container.boundsArea && typeof container.boundsArea === 'object') {
      container.boundsArea.x = 0;
      container.boundsArea.y = 0;
      container.boundsArea.width = rw;
      container.boundsArea.height = rh;
    } else {
      container.boundsArea = Rect ? new Rect(0, 0, rw, rh) : { x: 0, y: 0, width: rw, height: rh };
    }
  } catch { /* Pixi v8 boundsArea 미지원/모의 환경 무시 */ }
  try {
    const Rect = PIXI && typeof PIXI.Rectangle === 'function' ? PIXI.Rectangle : null;
    if (container.filterArea && typeof container.filterArea === 'object') {
      container.filterArea.x = 0;
      container.filterArea.y = 0;
      container.filterArea.width = rw;
      container.filterArea.height = rh;
    } else {
      container.filterArea = Rect ? new Rect(0, 0, rw, rh) : { x: 0, y: 0, width: rw, height: rh };
    }
  } catch { /* Pixi v8 filterArea 미지원/모의 환경 무시 */ }
}

function buildStageScene(PIXI, app, w, h, opts) {
  const rand = makeRand(20261227);
  const tex = buildProceduralTextures(PIXI);
  runtime.procTextures = tex.created;

  const root = new PIXI.Container();
  root.eventMode = 'none';
  root.interactiveChildren = false;
  app.stage.addChild(root);

  const layout = computeStageLayout(w, h);
  runtime.layout = layout;

  // 1) 밤하늘·달빛 호수·초원 배경
  const bgLayer = new PIXI.Container();
  const skySp = new PIXI.Sprite(tex.sky);
  skySp.x = 0;
  skySp.y = 0;
  skySp.width = w;
  skySp.height = h;
  bgLayer.addChild(skySp);

  // 밤하늘 별 반짝임 (상단 밤하늘 영역)
  const stars = [];
  for (let i = 0; i < 18; i++) {
    const sp = new PIXI.Sprite(tex.sparkle);
    sp.anchor.set(0.5, 0.5);
    const fx = 0.05 + rand() * 0.90;
    const fy = 0.06 + rand() * 0.34;
    const baseSize = 5 + rand() * 7;
    sp.x = fx * w;
    sp.y = fy * h;
    sp.width = baseSize;
    sp.height = baseSize;
    sp.tint = i % 3 === 0 ? 0xfff0c2 : 0xdbe9ff;
    sp.alpha = 0.45;
    bgLayer.addChild(sp);
    stars.push({ sp, fx, fy, baseSize, phase: rand() * Math.PI * 2, spd: 1.1 + rand() * 1.4 });
  }

  // 달 + 달 주변 국소 글로우
  const moonGlow = new PIXI.Sprite(tex.glow);
  moonGlow.anchor.set(0.5, 0.5);
  moonGlow.tint = 0xfff3c8;
  bgLayer.addChild(moonGlow);

  const moonSp = new PIXI.Sprite(tex.moon);
  moonSp.anchor.set(0.5, 0.5);
  bgLayer.addChild(moonSp);

  root.addChild(bgLayer);

  // 핵심 자산(가마솥·고양이 2마리) 로드 상태 추적 — 모두 로드되기 전까지 DOM 폴백 유지
  const coreAssets = {
    pot: 'pending',
    cat_0: 'pending',
    cat_1: 'pending'
  };
  const sceneMeta = {
    coreAssets,
    coreReady: false,
    coreFailed: false
  };
  const notifyCoreAsset = (key, state) => {
    coreAssets[key] = state;
    const vals = Object.values(coreAssets);
    sceneMeta.coreFailed = vals.includes('failed');
    sceneMeta.coreReady = !sceneMeta.coreFailed && vals.every((v) => v === 'loaded');
    if (runtime.scene && runtime.scene.assetMeta === sceneMeta) {
      syncGpuReadiness();
    }
  };

  // 2) 배경 소품 레이어 (나무 + 가로등 — 어둡게 누르는 틴트 제거, 실패 시 개별 절차적 폴백)
  const propLayer = new PIXI.Container();
  const trees = layout.trees.map((tDef) => {
    const sp = new PIXI.Sprite(tex.fallbackTree);
    sp.anchor.set(0.5, 0.96);
    sp.tint = 0xffffff;
    propLayer.addChild(sp);
    const item = { def: tDef, sp, tex: tex.fallbackTree, fallbackTex: tex.fallbackTree };
    applySpriteSize(sp, tex.fallbackTree, item.def.size);
    if (item.def.flip < 0) sp.scale.set(-Math.abs(sp.scale.x), Math.abs(sp.scale.y));
    loadImageTexture(
      PIXI,
      resolveMagicStagePropSrc('tree'),
      (loaded) => {
        item.tex = loaded;
        applySpriteSize(sp, loaded, item.def.size);
        if (item.def.flip < 0) sp.scale.set(-Math.abs(sp.scale.x), Math.abs(sp.scale.y));
      },
      () => {
        item.tex = item.fallbackTex;
        applySpriteSize(sp, item.fallbackTex, item.def.size);
        if (item.def.flip < 0) sp.scale.set(-Math.abs(sp.scale.x), Math.abs(sp.scale.y));
      }
    );
    return item;
  });

  const lanterns = layout.lanterns.map((lDef) => {
    const glowSp = new PIXI.Sprite(tex.glow);
    glowSp.anchor.set(0.5, 0.5);
    glowSp.tint = 0xffc96b;
    propLayer.addChild(glowSp);

    const sp = new PIXI.Sprite(tex.fallbackLantern);
    sp.anchor.set(0.5, 0.96);
    sp.tint = 0xffffff;
    propLayer.addChild(sp);
    const item = { def: lDef, sp, glowSp, tex: tex.fallbackLantern, fallbackTex: tex.fallbackLantern };
    applySpriteSize(sp, tex.fallbackLantern, item.def.size);
    loadImageTexture(
      PIXI,
      resolveMagicStagePropSrc('lantern'),
      (loaded) => {
        item.tex = loaded;
        applySpriteSize(sp, loaded, item.def.size);
      },
      () => {
        item.tex = item.fallbackTex;
        applySpriteSize(sp, item.fallbackTex, item.def.size);
      }
    );
    return item;
  });

  root.addChild(propLayer);

  // 3) 중앙 무대 레이어 (접지 그림자 · 국소 글로우 · 젓는 고양이 2마리 · 큰 가마솥 · 가마솥 앞 국자)
  const stageLayer = new PIXI.Container();

  const cauldronShadow = new PIXI.Sprite(tex.shadow);
  cauldronShadow.anchor.set(0.5, 0.5);
  stageLayer.addChild(cauldronShadow);

  const cauldronUnderGlow = new PIXI.Sprite(tex.glow);
  cauldronUnderGlow.anchor.set(0.5, 0.5);
  cauldronUnderGlow.tint = 0xff9e44;
  stageLayer.addChild(cauldronUnderGlow);

  // 젓는 고양이 2마리 (가마솥 양옆에서 몸통을 기울이며 젓기 — 디밍 틴트 제거)
  const customCoats = Array.isArray(opts && opts.cats) ? opts.cats : null;
  const cats = layout.cats.map((cDef, idx) => {
    const coat = (customCoats && customCoats[idx]) || cDef.coat;
    const shadowSp = new PIXI.Sprite(tex.shadow);
    shadowSp.anchor.set(0.5, 0.5);
    stageLayer.addChild(shadowSp);

    const container = new PIXI.Container();
    const catSp = new PIXI.Sprite(PIXI.Texture.EMPTY);
    catSp.anchor.set(0.5, 0.95);
    catSp.tint = 0xffffff;
    container.addChild(catSp);

    stageLayer.addChild(container);
    const ladleSp = new PIXI.Sprite(tex.ladle);
    ladleSp.anchor.set(0.5, 0.88);
    ladleSp.tint = 0xffffff;

    const item = { def: { ...cDef, coat }, shadowSp, container, catSp, ladleSp, tex: null, baseScale: 0.3 };
    const assetKey = `cat_${idx}`;
    loadImageTexture(
      PIXI,
      resolveMagicStageCatSrc(coat, cDef.pose),
      (loaded) => {
        item.tex = loaded;
        const maxSide = Math.max(1, Number(loaded.width) || 256, Number(loaded.height) || 256);
        item.baseScale = item.def.size / maxSide;
        catSp.texture = loaded;
        catSp.scale.set(item.def.facing * item.baseScale, item.baseScale);
        notifyCoreAsset(assetKey, 'loaded');
      },
      () => notifyCoreAsset(assetKey, 'failed')
    );
    return item;
  });

  // 큰 가마솥 (고양이보다 앞에 배치, 디밍 틴트 제거)
  const cauldronSp = new PIXI.Sprite(PIXI.Texture.EMPTY);
  cauldronSp.anchor.set(0.5, 0.95);
  cauldronSp.tint = 0xffffff;
  stageLayer.addChild(cauldronSp);
  const cauldronItem = { sp: cauldronSp, tex: null, baseScale: 0.4 };
  loadImageTexture(
    PIXI,
    resolveMagicStagePropSrc('pot'),
    (loaded) => {
      cauldronItem.tex = loaded;
      const maxSide = Math.max(1, Number(loaded.width) || 256, Number(loaded.height) || 256);
      const curSize = (runtime.layout && runtime.layout.cauldron && runtime.layout.cauldron.size) || layout.cauldron.size;
      cauldronItem.baseScale = curSize / maxSide;
      cauldronSp.texture = loaded;
      cauldronSp.scale.set(cauldronItem.baseScale, cauldronItem.baseScale);
      notifyCoreAsset('pot', 'loaded');
    },
    () => notifyCoreAsset('pot', 'failed')
  );

  // 국자는 반드시 가마솥(cauldronSp) 앞에 배치해 림 안쪽에서 젓는 입체감 유지
  for (let i = 0; i < cats.length; i++) {
    stageLayer.addChild(cats[i].ladleSp);
  }

  // 가마솥 입구 따뜻한 국소 글로우
  const cauldronRimGlow = new PIXI.Sprite(tex.glow);
  cauldronRimGlow.anchor.set(0.5, 0.5);
  cauldronRimGlow.tint = 0xffcf72;
  stageLayer.addChild(cauldronRimGlow);

  root.addChild(stageLayer);

  // 4) 파티클/FX 레이어 (김 · 거품 · 마법 반짝임 · 주문 완료 빛 폭발 — 고정 boundsArea/filterArea)
  const fxLayer = new PIXI.Container();
  setStageFixedAreas(PIXI, fxLayer, w, h);
  const steamParticles = [];
  for (let i = 0; i < 12; i++) {
    const sp = new PIXI.Sprite(tex.steam);
    sp.anchor.set(0.5, 0.5);
    sp.tint = 0xfff6e5;
    fxLayer.addChild(sp);
    let st = stepSteamParticle({ age: 99, life: 1 }, 0.016, layout.cauldron, rand);
    st.age = (i / 12) * st.life;
    st = stepSteamParticle(st, 0.016, layout.cauldron, rand);
    steamParticles.push({ sp, st });
  }

  const bubbleParticles = [];
  for (let i = 0; i < 9; i++) {
    const sp = new PIXI.Sprite(tex.bubble);
    sp.anchor.set(0.5, 0.5);
    sp.tint = i % 2 === 0 ? 0xffe49e : 0xc4f2d8;
    fxLayer.addChild(sp);
    let st = stepBubbleParticle({ age: 99, life: 1 }, 0.016, layout.cauldron, rand);
    st.age = (i / 9) * st.life;
    st = stepBubbleParticle(st, 0.016, layout.cauldron, rand);
    bubbleParticles.push({ sp, st });
  }

  const sparkles = [];
  for (let i = 0; i < 8; i++) {
    const sp = new PIXI.Sprite(tex.sparkle);
    sp.anchor.set(0.5, 0.5);
    sp.tint = i % 2 === 0 ? 0xffe69b : 0xbcf4e2;
    fxLayer.addChild(sp);
    sparkles.push({
      sp,
      angle: (i / 8) * Math.PI * 2,
      radiusX: 22 + rand() * 44,
      radiusY: 14 + rand() * 24,
      phase: rand() * Math.PI * 2,
      spd: 1.2 + rand() * 1.1,
      size: 7 + rand() * 6
    });
  }

  // 주문 완료 빛 폭발 파티클 풀
  const burstParticles = [];
  for (let i = 0; i < 14; i++) {
    const sp = new PIXI.Sprite(tex.sparkle);
    sp.anchor.set(0.5, 0.5);
    sp.tint = i % 2 === 0 ? 0xffeb9c : 0xffcfa0;
    sp.visible = false;
    fxLayer.addChild(sp);
    burstParticles.push({ sp, active: false, x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 0.85, size: 14 });
  }

  root.addChild(fxLayer);

  // 5) 전경 가장자리 어두운 풀잎 실루엣 (깊이감 3레이어 · fx 고정 boundsArea/filterArea)
  const fgLayer = new PIXI.Container();
  setStageFixedAreas(PIXI, fgLayer, w, h);
  const fgLeft = new PIXI.Sprite(tex.fgTuft);
  fgLeft.anchor.set(0, 1);
  fgLeft.alpha = 0.82;
  fgLayer.addChild(fgLeft);

  const fgRight = new PIXI.Sprite(tex.fgTuft);
  fgRight.anchor.set(1, 1);
  fgRight.alpha = 0.82;
  fgLayer.addChild(fgRight);
  root.addChild(fgLayer);

  const scene = {
    rand,
    root,
    stageLayer,
    fxLayer,
    fgLayer,
    assetMeta: sceneMeta,
    skySp,
    stars,
    moonGlow,
    moonSp,
    trees,
    lanterns,
    cauldronShadow,
    cauldronUnderGlow,
    cauldronRimGlow,
    cauldronItem,
    cats,
    steamParticles,
    bubbleParticles,
    sparkles,
    burstParticles,
    fgLeft,
    fgRight
  };
  applySceneLayout(scene, layout);
  return scene;
}

function applySceneLayout(scene, layout) {
  if (!scene || !layout) return;
  const { w, h, moon, cauldron } = layout;

  scene.skySp.width = w;
  scene.skySp.height = h;

  for (let i = 0; i < scene.stars.length; i++) {
    const s = scene.stars[i];
    s.sp.x = s.fx * w;
    s.sp.y = s.fy * h;
  }

  scene.moonSp.x = moon.x;
  scene.moonSp.y = moon.y;
  scene.moonSp.width = moon.radius * 2;
  scene.moonSp.height = moon.radius * 2;

  scene.moonGlow.x = moon.x;
  scene.moonGlow.y = moon.y;
  scene.moonGlow.width = moon.radius * 3.4;
  scene.moonGlow.height = moon.radius * 3.4;

  for (let i = 0; i < scene.trees.length; i++) {
    const t = scene.trees[i];
    t.def = layout.trees[i];
    t.sp.x = t.def.x;
    t.sp.y = t.def.y;
    if (t.tex) {
      applySpriteSize(t.sp, t.tex, t.def.size);
      if (t.def.flip < 0) t.sp.scale.set(-Math.abs(t.sp.scale.x), Math.abs(t.sp.scale.y));
    }
  }

  for (let i = 0; i < scene.lanterns.length; i++) {
    const l = scene.lanterns[i];
    l.def = layout.lanterns[i];
    l.sp.x = l.def.x;
    l.sp.y = l.def.y;
    if (l.tex) applySpriteSize(l.sp, l.tex, l.def.size);
    l.glowSp.x = l.def.x;
    l.glowSp.y = l.def.y - l.def.size * 0.58;
    l.glowSp.width = l.def.size * 1.15;
    l.glowSp.height = l.def.size * 1.15;
  }

  scene.cauldronShadow.x = cauldron.x;
  scene.cauldronShadow.y = cauldron.y - 2;
  scene.cauldronShadow.width = cauldron.size * 0.96;
  scene.cauldronShadow.height = cauldron.size * 0.28;

  scene.cauldronUnderGlow.x = cauldron.x;
  scene.cauldronUnderGlow.y = cauldron.y - cauldron.size * 0.14;
  scene.cauldronUnderGlow.width = cauldron.size * 1.08;
  scene.cauldronUnderGlow.height = cauldron.size * 0.48;

  scene.cauldronItem.sp.x = cauldron.x;
  scene.cauldronItem.sp.y = cauldron.y;
  if (scene.cauldronItem.tex) {
    const maxSide = Math.max(1, Number(scene.cauldronItem.tex.width) || 256, Number(scene.cauldronItem.tex.height) || 256);
    scene.cauldronItem.baseScale = cauldron.size / maxSide;
    scene.cauldronItem.sp.scale.set(scene.cauldronItem.baseScale, scene.cauldronItem.baseScale);
  }

  scene.cauldronRimGlow.x = cauldron.x;
  scene.cauldronRimGlow.y = cauldron.rimY;
  scene.cauldronRimGlow.width = cauldron.size * 0.92;
  scene.cauldronRimGlow.height = cauldron.size * 0.50;

  for (let i = 0; i < scene.cats.length; i++) {
    const c = scene.cats[i];
    const nextDef = layout.cats[i];
    c.def = { ...nextDef, coat: c.def.coat };
    c.shadowSp.x = c.def.x;
    c.shadowSp.y = c.def.y - 1;
    c.shadowSp.width = c.def.size * 0.72;
    c.shadowSp.height = c.def.size * 0.22;
    c.container.x = c.def.x;
    c.container.y = c.def.y;
    if (c.tex) {
      const maxSide = Math.max(1, Number(c.tex.width) || 256, Number(c.tex.height) || 256);
      c.baseScale = c.def.size / maxSide;
    }
    const ladle = computeLadleTransform(runtime.elapsed, c.def, cauldron, runtime.opts);
    c.ladleSp.x = ladle.tipX;
    c.ladleSp.y = ladle.tipY;
    c.ladleSp.rotation = ladle.rotation;
    c.ladleSp.width = Math.max(10, c.def.size * 0.22);
    c.ladleSp.height = ladle.length;
  }

  scene.fgLeft.x = -4;
  scene.fgLeft.y = h + 2;
  scene.fgLeft.width = Math.max(54, w * 0.19);
  scene.fgLeft.height = Math.max(26, h * 0.17);

  scene.fgRight.x = w + 4;
  scene.fgRight.y = h + 2;
  scene.fgRight.width = Math.max(54, w * 0.19);
  scene.fgRight.height = Math.max(26, h * 0.17);
}

function tickStage(ticker) {
  const scene = runtime.scene;
  const layout = runtime.layout;
  if (!scene || !layout || runtime.paused || runtime.contextLost) return;

  const dtMs = ticker && Number.isFinite(ticker.deltaMS) ? ticker.deltaMS : 16.7;
  // 30fps 상한 게이팅 (첫 프레임은 즉시 그려 초기 상태 보장)
  let stepMs = dtMs;
  if (runtime.tickCount > 0) {
    runtime.frameAccumMs += dtMs;
    if (runtime.frameAccumMs < MAGIC_STAGE_FRAME_INTERVAL_MS - 1) {
      return;
    }
    stepMs = runtime.frameAccumMs;
    runtime.frameAccumMs = 0;
  }
  runtime.tickCount += 1;

  const dt = Math.max(0.001, Math.min(0.066, stepMs / 1000));
  runtime.elapsed += dt;
  const t = runtime.elapsed;

  // 별 반짝임
  for (let i = 0; i < scene.stars.length; i++) {
    const s = scene.stars[i];
    const tw = 0.5 + 0.5 * Math.sin(t * s.spd + s.phase);
    s.sp.alpha = 0.25 + tw * 0.7;
    const sz = s.baseSize * (0.8 + tw * 0.35);
    s.sp.width = sz;
    s.sp.height = sz;
  }

  // 달 국소 글로우
  const mg = computeLocalGlowPulse(t, 'moon', 0.2);
  scene.moonGlow.alpha = mg.alpha;
  scene.moonGlow.width = layout.moon.radius * 3.4 * mg.scale;
  scene.moonGlow.height = layout.moon.radius * 3.4 * mg.scale;

  // 나무 미세 흔들림
  for (let i = 0; i < scene.trees.length; i++) {
    const tr = scene.trees[i];
    tr.sp.rotation = Math.sin(t * 0.65 + tr.def.phase) * 0.024;
  }

  // 가로등 국소 글로우
  for (let i = 0; i < scene.lanterns.length; i++) {
    const ln = scene.lanterns[i];
    const lg = computeLocalGlowPulse(t, 'lantern', ln.def.phase);
    ln.glowSp.alpha = lg.alpha;
    ln.glowSp.width = ln.def.size * 1.15 * lg.scale;
    ln.glowSp.height = ln.def.size * 1.15 * lg.scale;
  }

  // 가마솥 미세 보글거림 + 국소 글로우 (중앙 합산 알파 <= 0.4 엄격 제한)
  const cg = computeLocalGlowPulse(t, 'cauldron', 0.5);
  const cGlow = computeCauldronGlowAlphas(cg.alpha);
  scene.cauldronUnderGlow.alpha = cGlow.under;
  scene.cauldronRimGlow.alpha = cGlow.rim;
  scene.cauldronRimGlow.width = layout.cauldron.size * 0.92 * cg.scale;
  scene.cauldronRimGlow.height = layout.cauldron.size * 0.50 * cg.scale;
  if (scene.cauldronItem.tex) {
    const sim = 1 + Math.sin(t * 4.2) * 0.012;
    scene.cauldronItem.sp.scale.set(
      scene.cauldronItem.baseScale * sim,
      scene.cauldronItem.baseScale * (2 - sim)
    );
  }

  // 2마리 고양이 가마솥 젓기 모션 (몸통 기울임 + 가마솥 림 안쪽·앞쪽 국자 궤적)
  for (let i = 0; i < scene.cats.length; i++) {
    const c = scene.cats[i];
    const pose = computeStirringPose(t, c.def, runtime.opts);
    c.container.x = c.def.x + pose.offsetX;
    c.container.y = c.def.y + pose.offsetY;
    c.container.rotation = pose.rotation;
    if (c.tex) {
      c.catSp.scale.set(
        c.def.facing * c.baseScale * pose.scaleX,
        c.baseScale * pose.scaleY
      );
    }
    const ladle = computeLadleTransform(t, c.def, layout.cauldron, runtime.opts);
    c.ladleSp.x = ladle.tipX;
    c.ladleSp.y = ladle.tipY;
    c.ladleSp.rotation = ladle.rotation;
    c.ladleSp.height = ladle.length;
    c.shadowSp.x = c.def.x + pose.offsetX * 0.5;
  }

  // 김 파티클
  let activeParticles = 0;
  for (let i = 0; i < scene.steamParticles.length; i++) {
    const item = scene.steamParticles[i];
    item.st = stepSteamParticle(item.st, dt, layout.cauldron, scene.rand);
    item.sp.x = item.st.x;
    item.sp.y = item.st.y;
    item.sp.alpha = item.st.alpha;
    item.sp.scale.set(item.st.scale, item.st.scale);
    if (item.st.alpha > 0.01) activeParticles++;
  }

  // 거품 파티클
  for (let i = 0; i < scene.bubbleParticles.length; i++) {
    const item = scene.bubbleParticles[i];
    item.st = stepBubbleParticle(item.st, dt, layout.cauldron, scene.rand);
    item.sp.x = item.st.x;
    item.sp.y = item.st.y;
    item.sp.alpha = item.st.alpha;
    item.sp.scale.set(item.st.scale, item.st.scale);
    if (item.st.alpha > 0.01) activeParticles++;
  }

  // 마법 반짝임 파티클
  for (let i = 0; i < scene.sparkles.length; i++) {
    const sk = scene.sparkles[i];
    const p = 0.5 + 0.5 * Math.sin(t * sk.spd + sk.phase);
    sk.sp.x = layout.cauldron.x + Math.cos(t * 0.45 + sk.angle) * sk.radiusX;
    sk.sp.y = layout.cauldron.rimY - 12 + Math.sin(t * 0.72 + sk.angle) * sk.radiusY;
    sk.sp.alpha = 0.15 + Math.pow(p, 2.0) * 0.75;
    const sz = sk.size * (0.65 + p * 0.55);
    sk.sp.width = sz;
    sk.sp.height = sz;
    activeParticles++;
  }

  // 주문 완료 빛 폭발 파티클
  for (let i = 0; i < scene.burstParticles.length; i++) {
    const bp = scene.burstParticles[i];
    if (!bp.active) continue;
    bp.age += dt;
    if (bp.age >= bp.life) {
      bp.active = false;
      bp.sp.visible = false;
      continue;
    }
    bp.x += bp.vx * dt;
    bp.y += bp.vy * dt;
    bp.vy += 42 * dt;
    const u = bp.age / bp.life;
    bp.sp.x = bp.x;
    bp.sp.y = bp.y;
    bp.sp.alpha = Math.max(0, 1 - u);
    const sz = bp.size * (1 - u * 0.45);
    bp.sp.width = sz;
    bp.sp.height = sz;
    activeParticles++;
  }

  runtime.status.particleCount = activeParticles;
}

/** 주문 완료 시 가마솥에서 황금 마법 별빛이 터지는 피드백을 발동한다. */
export function triggerMagicStageBurst() {
  const scene = runtime.scene;
  const layout = runtime.layout;
  if (!runtime.status.active || !scene || !layout) return false;
  const cx = layout.cauldron.x;
  const cy = layout.cauldron.rimY;
  const n = scene.burstParticles.length;
  for (let i = 0; i < n; i++) {
    const bp = scene.burstParticles[i];
    const ang = -Math.PI * 0.95 + (i / Math.max(1, n - 1)) * Math.PI * 0.90;
    const spd = 48 + (i % 3) * 26;
    bp.active = true;
    bp.age = 0;
    bp.life = 0.72 + (i % 4) * 0.12;
    bp.x = cx;
    bp.y = cy;
    bp.vx = Math.cos(ang) * spd;
    bp.vy = Math.sin(ang) * spd - 22;
    bp.size = 11 + (i % 3) * 4;
    bp.sp.visible = true;
    bp.sp.alpha = 1;
    bp.sp.x = cx;
    bp.sp.y = cy;
  }
  return true;
}

function readMountSize(el, opts) {
  const w = Math.max(180, Math.round((opts && Number(opts.width)) || (el && el.clientWidth) || MAGIC_STAGE_DEFAULT_W));
  const h = Math.max(48, Math.round((opts && Number(opts.height)) || (el && el.clientHeight) || MAGIC_STAGE_DEFAULT_H));
  return { w, h };
}

function resizeMagicStage(el) {
  if (!runtime.app || !runtime.scene || !el) return;
  const { w, h } = readMountSize(el, runtime.opts);
  if (w === runtime.width && h === runtime.height) return;
  runtime.width = w;
  runtime.height = h;
  runtime.status.width = w;
  runtime.status.height = h;
  try {
    if (runtime.app.renderer && typeof runtime.app.renderer.resize === 'function') {
      runtime.app.renderer.resize(w, h);
    }
    if (runtime.canvas && runtime.canvas.style) {
      runtime.canvas.style.width = '100%';
      runtime.canvas.style.height = '100%';
    }
  } catch { /* ignore */ }
  runtime.layout = computeStageLayout(w, h);
  setStageFixedAreas(runtime.PIXI, runtime.scene.fxLayer, w, h);
  setStageFixedAreas(runtime.PIXI, runtime.scene.fgLayer, w, h);
  applySceneLayout(runtime.scene, runtime.layout);
}

function detachResizeObserver() {
  if (runtime.resizeObserver) {
    try { runtime.resizeObserver.disconnect(); } catch { /* ignore */ }
    runtime.resizeObserver = null;
  }
}

function detachIntersectionObserver() {
  if (runtime.intersectionObserver) {
    try { runtime.intersectionObserver.disconnect(); } catch { /* ignore */ }
    runtime.intersectionObserver = null;
  }
}

function syncMagicStagePause() {
  const next = !!(runtime.hiddenPaused || runtime.offscreenPaused);
  runtime.paused = next;
  runtime.status.paused = next;
  if (!runtime.app || runtime.contextLost || !runtime.status.active) return;
  try {
    if (next) {
      if (runtime.app.ticker && typeof runtime.app.ticker.stop === 'function') runtime.app.ticker.stop();
    } else if (runtime.app.ticker && typeof runtime.app.ticker.start === 'function') {
      runtime.app.ticker.start();
    }
  } catch { /* ignore */ }
}

function syncGpuReadiness() {
  const scene = runtime.scene;
  const meta = scene && scene.assetMeta;
  if (!runtime.app || !scene || !meta || runtime.contextLost) return;

  if (meta.coreFailed) {
    cleanupPixiResources({ keepEl: true });
    runtime.texturesReady = false;
    runtime.status.texturesReady = false;
    runtime.status.active = false;
    runtime.status.backend = 'fallback';
    runtime.status.reason = 'texture-load-failed';
    runtime.status.paused = true;
    runtime.status.catCount = 0;
    runtime.status.particleCount = 0;
    return;
  }

  runtime.texturesReady = !!meta.coreReady;
  runtime.status.texturesReady = runtime.texturesReady;
  if (runtime.texturesReady) {
    if (runtime.canvas && runtime.canvas.style) {
      runtime.canvas.style.display = 'block';
      runtime.canvas.style.visibility = 'visible';
    }
    if (runtime.el && runtime.el.classList) {
      runtime.el.classList.add(MAGIC_STAGE_GPU_CLASS);
    }
  } else {
    // 핵심 텍스처 로드 전에는 DOM 폴백을 유지해 빈 무대 노출을 차단
    if (runtime.el && runtime.el.classList) {
      runtime.el.classList.remove(MAGIC_STAGE_GPU_CLASS);
    }
    if (runtime.canvas && runtime.canvas.style) {
      runtime.canvas.style.visibility = 'hidden';
    }
  }
}

function attachCanvasToElement(el) {
  if (!el || !runtime.canvas) return;
  if (runtime.el && runtime.el !== el && runtime.el.classList) {
    runtime.el.classList.remove(MAGIC_STAGE_GPU_CLASS);
  }
  runtime.el = el;
  if (runtime.canvas.parentNode !== el) {
    el.appendChild(runtime.canvas);
  }
  syncGpuReadiness();

  detachResizeObserver();
  if (typeof ResizeObserver === 'function') {
    try {
      runtime.resizeObserver = new ResizeObserver(() => resizeMagicStage(runtime.el));
      runtime.resizeObserver.observe(el);
    } catch { /* ignore */ }
  }

  detachIntersectionObserver();
  runtime.offscreenPaused = false;
  if (typeof IntersectionObserver === 'function') {
    try {
      runtime.intersectionObserver = new IntersectionObserver((entries) => {
        if (!entries || !entries.length) return;
        const entry = entries[entries.length - 1];
        const visible = !!(entry && entry.isIntersecting && (entry.intersectionRatio == null || entry.intersectionRatio > 0));
        runtime.offscreenPaused = !visible;
        syncMagicStagePause();
      }, { threshold: 0.01 });
      runtime.intersectionObserver.observe(el);
    } catch { /* ignore */ }
  }
  syncMagicStagePause();
  resizeMagicStage(el);
}

function setFallbackStatus(reason, reducedMotion = false) {
  if (runtime.el && runtime.el.classList) {
    runtime.el.classList.remove(MAGIC_STAGE_GPU_CLASS);
  }
  runtime.texturesReady = false;
  runtime.status.active = false;
  runtime.status.backend = 'fallback';
  runtime.status.reason = reason;
  runtime.status.paused = false;
  runtime.status.catCount = 0;
  runtime.status.particleCount = 0;
  runtime.status.reducedMotion = !!reducedMotion;
  runtime.status.texturesReady = false;
}

/** 현재 보유 중인 Pixi 앱·캔버스·텍스처·리스너·옵저버를 모두 해제한다(컨텍스트 로스트 누수 방지 공용). */
function cleanupPixiResources({ keepEl = false } = {}) {
  detachResizeObserver();
  detachIntersectionObserver();

  const app = runtime.app;
  const canvas = runtime.canvas;

  try {
    if (app && app.ticker) {
      if (typeof app.ticker.remove === 'function') app.ticker.remove(tickStage);
      if (typeof app.ticker.stop === 'function') app.ticker.stop();
    }
  } catch { /* ignore */ }

  if (canvas && typeof canvas.removeEventListener === 'function') {
    if (runtime.handlers.contextLost) canvas.removeEventListener('webglcontextlost', runtime.handlers.contextLost);
    if (runtime.handlers.contextRestored) canvas.removeEventListener('webglcontextrestored', runtime.handlers.contextRestored);
  }
  if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function' && runtime.handlers.visibility) {
    document.removeEventListener('visibilitychange', runtime.handlers.visibility);
  }
  if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function' && runtime.handlers.resize) {
    window.removeEventListener('resize', runtime.handlers.resize);
  }
  runtime.handlers = {};

  if (canvas && canvas.parentNode && typeof canvas.parentNode.removeChild === 'function') {
    try { canvas.parentNode.removeChild(canvas); } catch { /* ignore */ }
  }
  if (runtime.el && runtime.el.classList) {
    runtime.el.classList.remove(MAGIC_STAGE_GPU_CLASS);
  }

  for (let i = 0; i < runtime.procTextures.length; i++) {
    try {
      const t = runtime.procTextures[i];
      if (t && typeof t.destroy === 'function') t.destroy(true);
    } catch { /* ignore */ }
  }
  runtime.procTextures = [];

  for (const entry of runtime.textures.values()) {
    try {
      if (entry.texture && typeof entry.texture.destroy === 'function') entry.texture.destroy(false);
    } catch { /* ignore */ }
  }
  runtime.textures.clear();

  try {
    if (app && typeof app.destroy === 'function') {
      app.destroy(true, { children: true, texture: false });
    }
  } catch { /* ignore */ }

  runtime.app = null;
  runtime.PIXI = null;
  runtime.canvas = null;
  runtime.scene = null;
  runtime.layout = null;
  if (!keepEl) runtime.el = null;
  runtime.paused = false;
  runtime.hiddenPaused = false;
  runtime.offscreenPaused = false;
  runtime.texturesReady = false;
  runtime.elapsed = 0;
  runtime.frameAccumMs = 0;
  runtime.tickCount = 0;
}

/**
 * 마법의 가마솥 GPU 스테이지를 지정 엘리먼트(#magicStageMount)에 마운트한다.
 * - 이미 활성 상태이면 WebGL 컨텍스트를 재생성하지 않고 새 엘리먼트로 캔버스만 재부착한다.
 * - 시작 중 중복 호출은 단일 mountPromise 가드로 병합해 다중 WebGL 컨텍스트 생성을 차단한다.
 * - reduced-motion / WebGL 불가 / 로드 실패 시 예외 없이 조용히 false 를 반환한다.
 */
export function mountMagicStage(el, opts = {}) {
  if (!el) {
    setFallbackStatus('no-mount');
    return Promise.resolve(false);
  }

  const nextOpts = { ...(opts || {}) };
  const reduced = readReducedMotion(nextOpts);
  if (reduced) {
    destroyMagicStage();
    runtime.el = el;
    runtime.opts = nextOpts;
    setFallbackStatus('reduced-motion', true);
    return Promise.resolve(false);
  }

  // 이미 살아있는 인스턴스가 있으면 새 DOM 마운트에 재부착만 수행 (머지 탭 내 DOM 갱신 시 깜빡임 0)
  if (runtime.app && runtime.canvas && runtime.status.active && !runtime.contextLost) {
    runtime.opts = nextOpts;
    attachCanvasToElement(el);
    return Promise.resolve(true);
  }

  // 시작 중 중복 마운트 호출이 들어오면 새 컨텍스트를 만들지 않고 진행 중인 프로미스를 공유
  if (runtime.mountPromise) {
    runtime.pendingEl = el;
    runtime.pendingOpts = nextOpts;
    runtime.opts = nextOpts;
    return runtime.mountPromise;
  }

  // 이전 실패/컨텍스트 로스트 잔여 앱이 남아 있다면 확실히 정리 후 새로 시작
  if (runtime.app || runtime.canvas) {
    cleanupPixiResources({ keepEl: true });
  }

  runtime.opts = nextOpts;
  runtime.pendingEl = el;
  runtime.pendingOpts = nextOpts;
  runtime.el = el;
  const seq = ++runtime.mountSeq;

  const task = (async () => {
    const hasWebGL = typeof nextOpts.hasWebGL === 'boolean' ? nextOpts.hasWebGL : isWebGLAvailable();
    if (!canMountMagicStage({ reducedMotion: reduced, hasPixi: true, hasWebGL })) {
      setFallbackStatus('no-webgl', false);
      return false;
    }

    let PIXI = nextOpts.PIXI || null;
    if (!PIXI) {
      if (nextOpts.skipVendorLoad) {
        setFallbackStatus('pixi-missing', false);
        return false;
      }
      try {
        PIXI = await loadPixiVendor();
      } catch {
        if (seq === runtime.mountSeq) setFallbackStatus('script-load-failed', false);
        return false;
      }
    }

    // 비동기 대기 중 destroyMagicStage() 호출 시 즉시 중단
    if (seq !== runtime.mountSeq) return false;
    const latestOpts = runtime.pendingOpts || nextOpts;
    const targetEl = runtime.pendingEl || el;
    if (readReducedMotion(latestOpts)) {
      runtime.el = targetEl;
      setFallbackStatus('reduced-motion', true);
      return false;
    }
    if (!PIXI || typeof PIXI.Application !== 'function') {
      setFallbackStatus('pixi-missing', false);
      return false;
    }

    const { w, h } = readMountSize(targetEl, latestOpts);
    const dev = readPixiDevice();
    const dpr = computePixiResolution(w, h, (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1, dev.resolutionCap);

    let app = null;
    try {
      app = new PIXI.Application();
      // PixiJS v8 백엔드 선택 메모 (webgl 고정 근거 vs webgpu):
      // - 2D <canvas> 절차적 텍스처(밤하늘·달·김·거품·국자)와 SVG Image 래퍼(assets/roam/*.svg)를 사용하며,
      //   DOM webglcontextlost 기반 즉시 파기/복구 경로와 모바일 Safari·WebView 안정성을 보장하기 위해 preference:'webgl' 을 고정한다.
      await app.init({
        width: w,
        height: h,
        backgroundColor: 0x101830,
        backgroundAlpha: 1,
        antialias: true,
        autoDensity: false,
        resolution: dpr,
        preference: 'webgl',
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
        hello: false
      });
    } catch {
      try { if (app) app.destroy(true, { children: true, texture: false }); } catch { /* ignore */ }
      if (seq === runtime.mountSeq) setFallbackStatus('init-failed', false);
      return false;
    }

    if (seq !== runtime.mountSeq) {
      try { app.destroy(true, { children: true, texture: false }); } catch { /* ignore */ }
      return false;
    }

    // WebGL 이 아닌 비지원 렌더러(예: Canvas 폴백 type===4)는 조용히 DOM 폴백
    if (app.renderer && typeof app.renderer.type === 'number' && app.renderer.type === 4) {
      try { app.destroy(true, { children: true, texture: false }); } catch { /* ignore */ }
      setFallbackStatus('non-webgl-renderer', false);
      return false;
    }

    const canvas = app.canvas;
    if (!canvas) {
      try { app.destroy(true, { children: true, texture: false }); } catch { /* ignore */ }
      setFallbackStatus('missing-canvas', false);
      return false;
    }

    const finalEl = runtime.pendingEl || targetEl;
    const finalOpts = runtime.pendingOpts || latestOpts;
    runtime.opts = finalOpts;
    runtime.PIXI = PIXI;
    runtime.app = app;
    runtime.canvas = canvas;
    runtime.width = w;
    runtime.height = h;
    runtime.dpr = dpr;
    runtime.elapsed = 0;
    runtime.frameAccumMs = 0;
    runtime.tickCount = 0;
    runtime.contextLost = false;
    runtime.hiddenPaused = !!(typeof document !== 'undefined' && document.hidden);
    runtime.offscreenPaused = false;
    runtime.paused = runtime.hiddenPaused;

    if (typeof canvas.setAttribute === 'function') canvas.setAttribute('aria-hidden', 'true');
    if (canvas.classList) canvas.classList.add('magic-stage-canvas');
    if (canvas.dataset) canvas.dataset.magicStageEngine = 'webgl';
    if (canvas.style) {
      canvas.style.display = 'block';
      canvas.style.visibility = 'hidden';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.pointerEvents = 'none';
    }

    if (app.stage) app.stage.eventMode = 'none';

    try {
      runtime.scene = buildStageScene(PIXI, app, w, h, finalOpts);
    } catch {
      destroyMagicStage();
      setFallbackStatus('scene-build-failed', false);
      return false;
    }

    // 컨텍스트 로스트 시 기존 Pixi 앱을 즉시 파기해 메모리·WebGL 컨텍스트 누수 방지
    runtime.handlers.contextLost = (ev) => {
      try { if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); } catch { /* ignore */ }
      runtime.contextLost = true;
      cleanupPixiResources({ keepEl: true });
      runtime.status.active = false;
      runtime.status.backend = 'fallback';
      runtime.status.reason = 'context-lost';
      runtime.status.paused = true;
      runtime.status.catCount = 0;
      runtime.status.particleCount = 0;
      runtime.status.texturesReady = false;
    };
    if (typeof canvas.addEventListener === 'function') {
      canvas.addEventListener('webglcontextlost', runtime.handlers.contextLost, false);
    }

    runtime.handlers.visibility = () => {
      if (!runtime.app || runtime.contextLost) return;
      runtime.hiddenPaused = !!(typeof document !== 'undefined' && document.hidden);
      syncMagicStagePause();
    };
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', runtime.handlers.visibility);
    }

    runtime.handlers.resize = () => resizeMagicStage(runtime.el);
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('resize', runtime.handlers.resize);
    }

    runtime.status.active = true;
    runtime.status.backend = 'webgl';
    runtime.status.reason = '';
    runtime.status.paused = runtime.paused;
    runtime.status.catCount = runtime.scene.cats.length;
    runtime.status.reducedMotion = false;
    runtime.status.width = w;
    runtime.status.height = h;

    attachCanvasToElement(finalEl);

    if (runtime.scene && runtime.scene.assetMeta && runtime.scene.assetMeta.coreFailed) {
      return false;
    }

    if (app.ticker) {
      app.ticker.maxFPS = MAGIC_STAGE_MAX_FPS;
      if (typeof app.ticker.add === 'function') {
        app.ticker.add(tickStage);
        if (!runtime.paused && typeof app.ticker.start === 'function') {
          try { app.ticker.start(); } catch { /* ignore */ }
        }
      }
    }
    tickStage({ deltaMS: 16.7 });
    return runtime.status.active;
  })().finally(() => {
    if (runtime.mountPromise === task) {
      runtime.mountPromise = null;
      runtime.pendingEl = null;
      runtime.pendingOpts = null;
    }
  });

  runtime.mountPromise = task;
  return task;
}

/**
 * 마법의 가마솥 GPU 스테이지를 안전하게 해제한다. (중복 호출 가능)
 */
export function destroyMagicStage() {
  runtime.mountSeq++;
  runtime.mountPromise = null;
  runtime.pendingEl = null;
  runtime.pendingOpts = null;
  cleanupPixiResources({ keepEl: false });
  runtime.contextLost = false;
  runtime.status.active = false;
  runtime.status.backend = 'fallback';
  runtime.status.reason = 'destroyed';
  runtime.status.paused = false;
  runtime.status.catCount = 0;
  runtime.status.particleCount = 0;
  runtime.status.texturesReady = false;
}
