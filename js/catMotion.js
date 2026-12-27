// ===== v119: 고양이 액터 60fps 절차적 모션 시스템 =====
// - 대상: #worldCatsLayer 산책 고양이(.world-cat-actor) · 존 마스코트(.zone-mascot) · 셰어하우스 실내 .room-cat-actor 전체
// - 기존 DOM 의상·이벤트·접근성은 100% 그대로 두고, .room-cat-body / .room-cat-shadow 의 transform 만
//   GPU 가속으로 직접 구동한다(레이아웃 리플로우 0).
// - Pixi app.ticker(onPixiTick)의 dt 로 60fps 구동하고, Pixi 폴백/정지 시에는 가벼운 rAF 폴백이 이어 받는다.
// - prefers-reduced-motion: reduce 이면 활성화하지 않고 기존 CSS(모션 최소화)에 그대로 맡긴다.
// - 상태는 window.__nyangCatMotion 읽기 전용 노출: { active, actorCount, fps, dustEmitted, bounces, reducedMotion }

import { onPixiTick, emitDust, emitSparkleBurst } from './pixiWorld.js';
import { VILLAGE_Y, getZoneById } from './zones.js';
import {
  CAT_MOTION_TUNING, WALK4_FRAMES,
  computeWalkFrame, computeWalk4Frame, computeGallop, computeWalk4Phase,
  hashPhase, computeBreathing, computeSquashStretch, computeTilt,
  computeDepthScale, createSpring, stepSpring, computePopScale, computeContactShadow,
  computeWalkBounceSync, computeEarTwitch, nextEarTwitchDelay, computeTailSway, resolveCatDepthScale
} from './catMotionMath.js';

export {
  CAT_MOTION_TUNING, WALK4_FRAMES,
  computeWalkFrame, computeWalk4Frame, computeGallop, computeWalk4Phase,
  hashPhase, computeBreathing, computeSquashStretch, computeTilt,
  computeDepthScale, createSpring, stepSpring, computePopScale, computeContactShadow,
  computeWalkBounceSync, computeEarTwitch, nextEarTwitchDelay, computeTailSway, resolveCatDepthScale
};

export const CAT_MOTION_CLASS = 'cat-motion-active';
export const CAT_MOTION_STATUS_KEYS = Object.freeze(['active', 'actorCount', 'fps', 'dustEmitted', 'bounces', 'reducedMotion']);

// 마을 산책 범위(세계 좌표) — 원근 스케일 기준선 (worldCats.js WALK_BOUNDS 와 동일)
const WORLD_TOP = VILLAGE_Y + 402;
const WORLD_BOTTOM = VILLAGE_Y + 1105;

// ===== 순수 헬퍼 (테스트에서 바로 검증) =====

export function shouldEnableCatMotion({ reducedMotion = false, hasDom = true } = {}) {
  return !reducedMotion && !!hasDom;
}

// ===== 상태 (읽기 전용 노출) =====
const status = {
  active: false,
  actorCount: 0,
  fps: 0,
  dustEmitted: 0,
  bounces: 0,
  reducedMotion: false
};

const state = {
  started: false,
  rafId: 0,
  lastRaf: 0,
  frames: 0,
  time: 0,
  unregisterTick: null,
  lastScanAt: 0,
  observer: null
};
// v129: 액터 스캔(querySelectorAll)을 매 프레임(60fps) 돌리던 것을 400ms 간격으로 줄이고,
// 화면 밖 액터는 IntersectionObserver로 표시해 transform 쓰기를 건너뛴다(월드 5400px라 대부분 화면 밖).
export const ACTOR_SCAN_INTERVAL_MS = 400;

const actors = new Map(); // el -> actor runtime

function publishCatMotionGetter() {
  if (typeof window === 'undefined') return;
  try {
    const desc = Object.getOwnPropertyDescriptor(window, '__nyangCatMotion');
    if (desc && typeof desc.get === 'function') return;
    Object.defineProperty(window, '__nyangCatMotion', {
      configurable: true,
      enumerable: true,
      get() {
        return Object.freeze({
          active: status.active,
          actorCount: status.actorCount,
          fps: status.fps,
          dustEmitted: status.dustEmitted,
          bounces: status.bounces,
          reducedMotion: status.reducedMotion
        });
      }
    });
  } catch { /* defineProperty 불가 환경은 무시 */ }
}
publishCatMotionGetter();

export function getCatMotionStatus() {
  return Object.freeze({
    active: status.active,
    actorCount: status.actorCount,
    fps: status.fps,
    dustEmitted: status.dustEmitted,
    bounces: status.bounces,
    reducedMotion: status.reducedMotion
  });
}

// ===== 액터 추적 =====
function detectKind(el) {
  if (el.closest && el.closest('#roomSvg')) return 'room';
  if (el.classList && el.classList.contains('zone-mascot')) return 'mascot';
  if (el.closest && el.closest('#worldCatsLayer')) return 'world';
  return 'other';
}

function actorKey(el, kind) {
  if (kind === 'room') return `room:${el.dataset.catId || 'cat'}`;
  if (kind === 'mascot') return `mascot:${el.dataset.mascotZone || 'zone'}`;
  return `world:${el.dataset.worldCatId || el.dataset.worldCat || 'cat'}`;
}

// P0-1: worldCats rebuildActor(의상 변경·대표 지정)가 el.innerHTML을 갈아끼우면
// 캐시한 body/shadow/flip/torso 노드는 문서에서 떨어져 나간다(isConnected=false).
// 그대로 쓰면 transform이 떨어진 노드에만 기록돼 고양이 모션이 동결되므로,
// 떨어진 캐시는 현재 el 안에서 다시 조회해 교체한다. stride/move 등 런타임 상태는 유지한다.
export function refreshActorNodes(a) {
  if (!a || !a.el) return a;
  const bodyStale = !a.body || !a.body.isConnected;
  const shadowStale = !!(a.shadow && !a.shadow.isConnected);
  if (!bodyStale && !shadowStale) return a;
  if (bodyStale) {
    a.body = a.el.querySelector(':scope > .room-cat-body');
    a.flip = a.el.querySelector('.room-cat-flip');
    // torso도 새 노드다 — hasPoses/walk4Frame 캐시를 버려야 data-walk-frame이 다시 붙는다
    a.torso4 = null;
    a.hasPoses = undefined;
    a.walk4Frame = -1;
  }
  if (bodyStale || shadowStale) {
    a.shadow = a.el.querySelector(':scope > .room-cat-shadow');
  }
  return a;
}

// P0-3: 걷기 프레임을 stride 위상으로 즉시 골라 data-walk-frame을 붙인다.
// 스캔(400ms 스로틀)을 기다리는 동안 속성 없는 액터가 구 CSS 타이머 애니메이션
// (catPoseWalkCrossA/B)으로 깜빡이거나(has-walk4는 전 프레임 opacity 0) 사라지지 않게,
// 액터 등록·스캔 시점에 바로 속성을 부여한다.
export function primeActorWalkFrame(a) {
  if (!a || !a.el) return a;
  if (!a.torso4 || !a.torso4.isConnected) {
    a.torso4 = a.el.querySelector('.cat-3d-torso.has-poses');
    a.hasPoses = !!a.torso4;
    a.walkFrames = a.torso4 && a.torso4.classList.contains('has-walk4') ? 4 : 2;
    a.walk4Frame = -1; // 새 torso 노드에는 속성이 없으므로 같은 프레임이어도 다시 붙인다
  }
  if (!a.torso4) return a;
  const isWalk = !!(a.el.classList && a.el.classList.contains('state-walk'));
  const frame = isWalk ? computeWalkFrame(a.stride, a.walkFrames) : -1;
  if (frame !== a.walk4Frame || (frame >= 0 && a.torso4.dataset.walkFrame !== String(frame))) {
    a.walk4Frame = frame;
    if (frame >= 0) a.torso4.dataset.walkFrame = String(frame);
    else delete a.torso4.dataset.walkFrame;
  }
  return a;
}

function ensureActor(el, kind) {
  let a = actors.get(el);
  if (a) {
    refreshActorNodes(a);
    if (!a.body) return null;
    primeActorWalkFrame(a);
    return a;
  }
  const body = el.querySelector(':scope > .room-cat-body');
  if (!body) return null;
  const key = actorKey(el, kind);
  const zone = kind === 'mascot' ? getZoneById(el.dataset.mascotZone) : null;
  const lane = zone && zone.mascotLane ? zone.mascotLane : null;
  a = {
    el, kind, key, body,
    shadow: el.querySelector(':scope > .room-cat-shadow'),
    flip: el.querySelector('.room-cat-flip'),
    phase: hashPhase(key),
    move: 0, stride: 0, tilt: 0, pop: createSpring(0, 0), hopT: -1,
    dust: 0, x: 0, y: 0, wx: 0, wy: 0,
    laneTop: lane ? lane.y1 : 890, laneBottom: lane ? lane.y2 : 1020,
    zoneEl: null, visible: true, observed: false
  };
  actors.set(el, a);
  primeActorWalkFrame(a);
  return a;
}

function ensureObserver() {
  if (state.observer || typeof IntersectionObserver === 'undefined') return state.observer;
  try {
    state.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const a = actors.get(entry.target);
        if (a) a.visible = entry.isIntersecting;
      }
    }, { rootMargin: '240px' });
  } catch { state.observer = null; }
  return state.observer;
}

function scanActors(force = false) {
  if (typeof document === 'undefined') return;
  const nowMs = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  if (!force && nowMs - state.lastScanAt < ACTOR_SCAN_INTERVAL_MS) return;
  state.lastScanAt = nowMs;
  const els = document.querySelectorAll('.room-cat-actor');
  const live = new Set();
  const observer = ensureObserver();
  for (const el of els) {
    const kind = detectKind(el);
    if (kind === 'other') continue;
    live.add(el);
    // ensureActor가 등록 즉시 data-walk-frame을 부여한다(P0-3: 구 CSS 타이머 깜빡임 차단)
    const a = ensureActor(el, kind);
    if (a && observer && !a.observed) { a.observed = true; observer.observe(el); }
  }
  for (const el of actors.keys()) {
    if (!live.has(el)) {
      if (observer) observer.unobserve(el);
      actors.delete(el);
    }
  }
  status.actorCount = actors.size;
}

const TF_RE = /translate3d\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/;

function readFacing(a) {
  if (!a.flip || !a.flip.isConnected) a.flip = a.el.querySelector('.room-cat-flip');
  return a.flip && a.flip.classList.contains('face-left') ? -1 : 1;
}

// ===== 프레임 갱신 =====
function updateActor(a, dt, t) {
  // P0-1: 스캔(400ms) 사이 innerHTML이 교체돼도 다음 프레임에 바로 새 노드로 이어 간다
  refreshActorNodes(a);
  if (!a.body) return;
  const el = a.el;
  const cl = el.classList;
  const isRun = cl.contains('state-run');
  const isWalk = cl.contains('state-walk');
  const isJump = cl.contains('state-jump') || cl.contains('is-happy');
  const isSleep = cl.contains('state-sleep') || cl.contains('is-sleep');
  const moving = isWalk || isRun;
  const facing = readFacing(a);

  // 위치·원근 스케일
  let depth = 1;
  if (a.kind === 'room') {
    const lp = parseFloat(el.style.left);
    const tp = parseFloat(el.style.top);
    a.x = Number.isFinite(lp) ? lp : 50;
    a.y = Number.isFinite(tp) ? tp : 76;
    depth = computeDepthScale(a.y, 66, 92, 0.95, 1.05);
  } else {
    const m = TF_RE.exec(el.style.transform || '');
    if (m) { a.x = parseFloat(m[1]); a.y = parseFloat(m[2]); }
    if (a.kind === 'mascot') {
      if (!a.zoneEl || !a.zoneEl.isConnected) a.zoneEl = el.closest('.zone-strip');
      const zx = a.zoneEl ? (parseFloat(a.zoneEl.style.left) || 0) : 0;
      const zy = a.zoneEl ? (parseFloat(a.zoneEl.style.top) || 0) : 0;
      a.wx = zx + a.x; a.wy = zy + a.y;
      depth = computeDepthScale(a.y, a.laneTop, a.laneBottom, 0.92, 1.06);
    } else {
      a.wx = a.x; a.wy = a.y;
      depth = computeDepthScale(a.y, WORLD_TOP, WORLD_BOTTOM, 0.90, 1.08);
    }
  }

  // 이동 가속/감속 이징 — 시작·정지·방향 전환 시 뚝 끊기지 않게
  const target = isRun ? 1.7 : (isWalk ? 1.0 : 0);
  a.move += (target - a.move) * (1 - Math.exp(-dt * 5.5));
  if (Math.abs(target - a.move) < 0.0015) a.move = target;
  const mNorm = Math.min(1, Math.max(0, a.move));

  // 걷기/달리기 스트라이드 위상 누적
  if (a.move > 0.02) {
    const hz = a.move > 1.25 ? CAT_MOTION_TUNING.runStrideHz : CAT_MOTION_TUNING.walkStrideHz;
    a.stride += dt * hz * Math.PI * 2 * (0.3 + 0.7 * mNorm);
  }

  // v120/v129: 포즈 액터 전체가 stride 위상으로 현재 프레임을 직접 고른다
  // (4프레임: data-walk-frame="0..3", 2프레임: "0..1" → CSS가 해당 레이어만 opacity 1).
  // 이동 속도와 프레임이 항상 동기화되고, 상태 진입 시 위상이 리셋되지 않는다.
  if (a.hasPoses !== false) primeActorWalkFrame(a);

  const breath = computeBreathing(t, a.phase, isSleep ? 'sleep' : 'idle');
  const breathDamp = 1 - mNorm;
  const breathSx = 1 + (breath.scaleX - 1) * breathDamp;
  const breathSy = 1 + (breath.scaleY - 1) * breathDamp;
  const st = computeSquashStretch(a.stride, mNorm, isRun ? 'run' : 'walk');

  // 기울기(tilt) — 부드럽게 따라가며 방향 전환 시 0 을 지나 자연스럽게 반전
  const tiltTarget = computeTilt(mNorm, facing, isRun ? 'run' : 'walk');
  a.tilt += (tiltTarget - a.tilt) * (1 - Math.exp(-dt * 4.2));
  const wobble = isRun ? 0 : Math.sin(a.stride + a.phase) * 0.6 * mNorm * facing;

  // 젤리 스프링(쓰다듬기·탭 바운스)
  let popSx = 1, popSy = 1;
  if (a.pop.x !== 0 || a.pop.v !== 0) {
    stepSpring(a.pop, dt);
    const ps = computePopScale(a.pop.x);
    popSx = ps.scaleX; popSy = ps.scaleY;
  }
  let popHop = 0;
  if (a.hopT >= 0) {
    a.hopT += dt;
    const k = a.hopT / 0.44;
    if (k >= 1) a.hopT = -1;
    else popHop = -Math.sin(k * Math.PI) * 15;
  }

  // 신난 점프(쓰다듬은 직후) — 통통 튀는 홉
  let jumpHop = 0, jumpSx = 1, jumpSy = 1;
  if (isJump && !moving) {
    const jl = Math.abs(Math.sin(t * 6.4 + a.phase));
    jumpHop = -jl * 11;
    jumpSy = 1 + (jl - 0.4) * 0.075;
    jumpSx = 1 - (jl - 0.4) * 0.06;
  }

  // v129: 달리기 갤럽(신축·도약·기울기 진동)을 걷기 스쿼시 위에 얹어 run/walk를 확실히 가른다
  const gallop = isRun ? computeGallop(a.stride, a.move) : null;
  const sx = breathSx * st.scaleX * jumpSx * depth * popSx * (gallop ? gallop.scaleX : 1);
  const sy = breathSy * st.scaleY * jumpSy * depth * popSy * (gallop ? gallop.scaleY : 1);
  const hopY = st.hopY + popHop + jumpHop + (gallop ? gallop.arcY : 0);
  const tiltTotal = a.tilt + wobble + (gallop ? gallop.tiltOsc * facing : 0);

  a.body.style.transform = `translate3d(0,${hopY.toFixed(2)}px,0) rotate(${tiltTotal.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;

  // 실시간 접지 그림자 (실제 홉에 맞춘 maxHop)
  if (a.shadow) {
    const baseMaxHop = isRun ? (CAT_MOTION_TUNING.runHop + 5.6) : (isWalk ? CAT_MOTION_TUNING.walkHop : 0);
    const maxHop = Math.max(1, baseMaxHop + (isJump && !moving ? 11 : 0) + (a.hopT >= 0 ? 15 : 0));
    const sh = computeContactShadow(hopY, maxHop, sx / depth);
    a.shadow.style.transform = `translate(${sh.offsetX.toFixed(2)}px, ${sh.offsetY.toFixed(2)}px) scale(${sh.scaleX.toFixed(3)},${sh.scaleY.toFixed(3)})`;
    a.shadow.style.opacity = sh.opacity.toFixed(3);
  }

  // PixiJS 발밑 먼지 퍼프 — 월드 좌표계 산책 고양이·마스코트만
  if (a.kind === 'world' || a.kind === 'mascot') {
    if (moving && mNorm > 0.4) {
      a.dust -= dt;
      if (a.dust <= 0) {
        a.dust = isRun ? 0.15 : 0.32;
        if (emitDust(a.wx - facing * 13, a.wy - 2, facing)) status.dustEmitted += 1;
      }
    } else if (a.dust > 0.08) {
      a.dust = 0.08;
    }
  }
}

export function stepCatMotion(dtMs) {
  if (!status.active) return;
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const ms = Math.min(100, Math.max(0.5, Number(dtMs) || 16.7));
  const dt = Math.min(0.05, ms / 1000);
  const t = now / 1000;

  state.frames += 1;
  state.time += ms;
  if (state.time >= 500) {
    status.fps = Math.round((state.frames * 1000) / state.time);
    state.frames = 0;
    state.time = 0;
  }

  scanActors();
  for (const a of actors.values()) {
    if (a.visible === false) continue; // 화면 밖 액터는 쓰기 생략 (다시 보이면 move가 부드럽게 따라잡는다)
    try { updateActor(a, dt, t); } catch { /* 개별 고양이 오류는 격리 */ }
  }
}

// ===== 탭/쓰다듬기 젤리 바운스 =====
function triggerBounce(a, opts = {}) {
  if (!a) return false;
  a.pop.x = 1; a.pop.v = 0;
  a.hopT = 0;
  status.bounces += 1;
  if (opts.burst !== false && (a.kind === 'world' || a.kind === 'mascot')) {
    try { emitSparkleBurst(a.wx, a.wy - 44); } catch { /* ignore */ }
  }
  return true;
}

export function bounceCat(catId) {
  if (!status.active || !catId || typeof document === 'undefined') return 0;
  let els = [];
  try {
    const sel = `#roomSvg .room-cat-actor[data-cat-id="${catId}"], #worldCatsLayer .world-cat-actor[data-world-cat-id="${catId}"]`;
    els = Array.from(document.querySelectorAll(sel));
  } catch { els = []; }
  let n = 0;
  for (const el of els) {
    const kind = detectKind(el);
    if (kind === 'other') continue;
    const a = ensureActor(el, kind);
    if (a && triggerBounce(a)) n += 1;
  }
  return n;
}

export function bounceAllCats() {
  if (!status.active || typeof document === 'undefined') return 0;
  let n = 0;
  const els = document.querySelectorAll('#roomSvg .room-cat-actor');
  for (const el of els) {
    const a = ensureActor(el, 'room');
    if (!a) continue;
    a.pop.x = 1; a.pop.v = 0; a.hopT = 0;
    n += 1;
  }
  if (n) status.bounces += n;
  return n;
}

// ===== 초기화 =====
function fallbackLoop(now) {
  if (!status.active || typeof requestAnimationFrame === 'undefined') return;
  state.rafId = requestAnimationFrame(fallbackLoop);
  const ms = Math.min(50, Math.max(0, now - state.lastRaf));
  state.lastRaf = now;
  if (typeof document !== 'undefined' && document.hidden) return;
  const p = (typeof window !== 'undefined' && window.__nyangPixi) || null;
  if (p && p.active && !p.paused) return; // Pixi ticker 가 onPixiTick 으로 구동 중
  if (ms > 0) stepCatMotion(ms);
}

export function initCatMotion(options = {}) {
  publishCatMotionGetter();
  if (state.started) return status.active;
  state.started = true;
  let reduced = false;
  try {
    reduced = !!(options.reducedMotion || (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches));
  } catch { /* ignore */ }
  const hasDom = typeof window !== 'undefined' && typeof document !== 'undefined';
  status.reducedMotion = reduced;
  if (!shouldEnableCatMotion({ reducedMotion: reduced, hasDom })) {
    status.active = false;
    return false;
  }
  status.active = true;
  try { document.documentElement.classList.add(CAT_MOTION_CLASS); } catch { /* ignore */ }
  try { state.unregisterTick = onPixiTick((dtMs) => stepCatMotion(dtMs)); } catch { /* ignore */ }
  if (typeof requestAnimationFrame === 'function') {
    state.lastRaf = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    state.rafId = requestAnimationFrame(fallbackLoop);
  }
  return true;
}

export function destroyCatMotion() {
  status.active = false;
  try { document.documentElement.classList.remove(CAT_MOTION_CLASS); } catch { /* ignore */ }
  if (state.unregisterTick) { try { state.unregisterTick(); } catch { /* ignore */ } state.unregisterTick = null; }
  if (state.rafId && typeof cancelAnimationFrame === 'function') { try { cancelAnimationFrame(state.rafId); } catch { /* ignore */ } }
  state.rafId = 0;
  state.started = false;
  if (state.observer) { try { state.observer.disconnect(); } catch { /* ignore */ } state.observer = null; }
  state.lastScanAt = 0;
  actors.clear();
  status.actorCount = 0;
  status.fps = 0;
}
