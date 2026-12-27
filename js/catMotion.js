// ===== v119: 고양이 액터 60fps 절차적 모션 시스템 =====
// - 대상: #worldCatsLayer 산책 고양이(.world-cat-actor) · 존 마스코트(.zone-mascot) · 셰어하우스 실내 .room-cat-actor 전체
// - 기존 DOM 의상·이벤트·접근성은 100% 그대로 두고, .room-cat-body / .room-cat-shadow 의 transform 만
//   GPU 가속으로 직접 구동한다(레이아웃 리플로우 0).
// - Pixi app.ticker(onPixiTick)의 dt 로 60fps 구동하고, Pixi 폴백/정지 시에는 가벼운 rAF 폴백이 이어 받는다.
// - prefers-reduced-motion: reduce 이면 활성화하지 않고 기존 CSS(모션 최소화)에 그대로 맡긴다.
// - 상태는 window.__nyangCatMotion 읽기 전용 노출: { active, actorCount, fps, dustEmitted, bounces, reducedMotion }

import { onPixiTick, emitDust, emitSparkleBurst, emitDashSkid } from './pixiWorld.js';
import { VILLAGE_Y, getZoneById } from './zones.js';

export const CAT_MOTION_CLASS = 'cat-motion-active';
export const CAT_MOTION_STATUS_KEYS = Object.freeze(['active', 'actorCount', 'fps', 'dustEmitted', 'bounces', 'reducedMotion', 'zoomiesCount', 'chaseCount', 'emotesEmitted']);

export const CAT_MOTION_TUNING = Object.freeze({
  idleOmega: 1.9, sleepOmega: 1.1,
  idleAmpX: 0.010, idleAmpY: 0.014, sleepAmpX: 0.020, sleepAmpY: 0.030,
  walkStrideHz: 1.7, runStrideHz: 2.6,
  walkHop: 3.6, runHop: 9.5,
  // v129: 줌미즈·추격 고양이 호핑 · 경사 · 스키드 스쿼시 · 식빵/기지개 숭쉬기
  zoomieHop: 15.0, chaseHop: 12.5, zoomieSquash: 0.085, chaseSquash: 0.078,
  walkSquash: 0.055, runSquash: 0.085,
  walkTilt: 3.2, runTilt: 5.5, zoomieTilt: 8.6, chaseTilt: 7.2,
  skidSquash: 0.12, skidDecay: 6.5,
  loafOmega: 1.25, loafAmpX: 0.016, loafAmpY: 0.022,
  stretchAmpX: 0.055, stretchAmpY: 0.075,
  roomHop: 9.5, roomHopEvery: [3.6, 8.5], roomSwayDeg: 1.9,
  popScale: 0.16, popSpringK: 240, popSpringC: 13
});

// 마을 산책 범위(세계 좌표) — 원근 스케일 기준선 (worldCats.js WALK_BOUNDS 와 동일)
const WORLD_TOP = VILLAGE_Y + 402;
const WORLD_BOTTOM = VILLAGE_Y + 1105;

// ===== 순수 헬퍼 (테스트에서 바로 검증) =====

export function shouldEnableCatMotion({ reducedMotion = false, hasDom = true } = {}) {
  return !reducedMotion && !!hasDom;
}

// ===== v120: 4프레임 걷기 사이클(모찌 시범) 순수 헬퍼 =====
// stride 위상 2π = 두 발걸음 = 4프레임 한 바퀴 (walk_a → walk_mid_a → walk_b → walk_mid_b)
export const WALK4_FRAMES = 4;
export function computeWalk4Frame(stridePhase) {
  const cycles = (Number(stridePhase) || 0) / (Math.PI * 2);
  const frac = ((cycles % 1) + 1) % 1;
  return Math.min(WALK4_FRAMES - 1, Math.floor(frac * WALK4_FRAMES));
}
// 현재 stride 위상에서 4프레임 사이클이 어디쯤인지(0..1) — 검증·디버그용
export function computeWalk4Phase(stridePhase) {
  const cycles = (Number(stridePhase) || 0) / (Math.PI * 2);
  return ((cycles % 1) + 1) % 1;
}

// 개체별 위상차(0 ~ 2π) — 같은 박자로 군무처럼 보이지 않게 문자열 키를 해시한다
export function hashPhase(key) {
  const s = String(key == null ? '' : key);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return ((h % 6283) / 1000);
}

// 부드러운 숨쉬기 — idle·앉음·낮잠·식빵 상태의 미세 사인파 scaleX/scaleY
export function computeBreathing(t, phase = 0, mode = 'idle') {
  const sleep = mode === 'sleep';
  const loaf = mode === 'loaf';
  const omega = sleep ? CAT_MOTION_TUNING.sleepOmega : (loaf ? CAT_MOTION_TUNING.loafOmega : CAT_MOTION_TUNING.idleOmega);
  const ampX = sleep ? CAT_MOTION_TUNING.sleepAmpX : (loaf ? CAT_MOTION_TUNING.loafAmpX : CAT_MOTION_TUNING.idleAmpX);
  const ampY = sleep ? CAT_MOTION_TUNING.sleepAmpY : (loaf ? CAT_MOTION_TUNING.loafAmpY : CAT_MOTION_TUNING.idleAmpY);
  const b = Math.sin((Number(t) || 0) * omega + (Number(phase) || 0));
  return { scaleX: 1 - ampX * b, scaleY: 1 + ampY * b };
}

// 걷기·달리기·줌미즈·추격 스쿼시 & 스트레치 + 발구름 홉(bounce y)
export function computeSquashStretch(stridePhase, move = 1, mode = 'walk') {
  const run = mode === 'run';
  const zoomie = mode === 'zoomie' || mode === 'chase' || mode === 'greet';
  const m = Math.max(0, Math.min(1, Number(move) || 0));
  const lift = Math.abs(Math.sin(Number(stridePhase) || 0)); // 0 = 발 닿음 · 1 = 도약 정점
  const hopAmp = zoomie ? (mode === 'chase' ? CAT_MOTION_TUNING.chaseHop : CAT_MOTION_TUNING.zoomieHop)
    : (run ? CAT_MOTION_TUNING.runHop : CAT_MOTION_TUNING.walkHop);
  const squashAmp = zoomie ? (mode === 'chase' ? CAT_MOTION_TUNING.chaseSquash : CAT_MOTION_TUNING.zoomieSquash)
    : (run ? CAT_MOTION_TUNING.runSquash : CAT_MOTION_TUNING.walkSquash);
  const hopY = -hopAmp * lift * m;
  const d = (lift - 0.35) * m; // 정점(+) 은 늘어나고 · 착지(−) 는 눌린다
  return {
    hopY,
    scaleX: 1 - squashAmp * 0.85 * d,
    scaleY: 1 + squashAmp * d,
    lift
  };
}

// 진행 방향 미세 전경사(tilt) — 가속/감속 이징은 호출부에서 move 를 부드럽게 따라가게 한다
export function computeTilt(move = 0, facing = 1, mode = 'walk') {
  const zoomie = mode === 'zoomie' || mode === 'chase' || mode === 'greet';
  const max = zoomie ? (mode === 'chase' ? CAT_MOTION_TUNING.chaseTilt : CAT_MOTION_TUNING.zoomieTilt)
    : (mode === 'run' ? CAT_MOTION_TUNING.runTilt : CAT_MOTION_TUNING.walkTilt);
  const m = Math.max(0, Math.min(1, Number(move) || 0));
  return (facing < 0 ? -1 : 1) * max * m;
}

// v129: 속도·가속도 기반 뱅킹(lean) — 질주할수록 뒤로 젖혀지는 기울기(이동 속도² 비율)
export function computeBanking(move = 0, facing = 1, mood = 'run') {
  const m = Math.max(0, Math.min(1, Number(move) || 0));
  const zoom = mood === 'zoomie' || mood === 'chase';
  const max = zoom ? CAT_MOTION_TUNING.zoomieTilt * 0.45 : (mood === 'run' ? CAT_MOTION_TUNING.runTilt * 0.4 : 0);
  return (facing < 0 ? -1 : 1) * max * m * m;
}

// v129: 급회전 스키드 스쿼시 (k = 0..1) — 옆으로 미끄러지며 낮게 눌리고 가로로 퍼진다
export function computeSkidSquash(k = 0) {
  const v = Math.max(0, Math.min(1, Number(k) || 0));
  const a = CAT_MOTION_TUNING.skidSquash * v;
  return { scaleX: 1 + a * 0.9, scaleY: 1 - a * 0.35 };
}

// v129: 무드별 포즈 곡선 — 'loaf'(식빵: 납작하게 누워 숭쉬기) · 'stretch'(기지개: 길게 늘인 뒤 다시 오그리기)
export function computeMoodPose(mood, t = 0, phase = 0) {
  const tt = Number(t) || 0, ph = Number(phase) || 0;
  if (mood === 'loaf') {
    const b = Math.sin(tt * CAT_MOTION_TUNING.loafOmega + ph);
    return { scaleX: 1.06 - 0.01 * b, scaleY: 0.95 + 0.015 * b, hopY: 0 };
  }
  if (mood === 'stretch') {
    const k = 0.5 + 0.5 * Math.sin(tt * 2.1 + ph); // 0..1
    const p = k * k * (3 - 2 * k); // smoothstep
    return {
      scaleX: 1 - CAT_MOTION_TUNING.stretchAmpX * 0.55 * p,
      scaleY: 1 + CAT_MOTION_TUNING.stretchAmpY * p,
      hopY: -2.5 * p
    };
  }
  return { scaleX: 1, scaleY: 1, hopY: 0 };
}

// v129: 실내 고양이 일상 스웨이(도) — 좌우로 살짝 기우뚱거리게 만드는 사인파
export function computeSway(t = 0, phase = 0, intensity = 1) {
  const i = Math.max(0, Math.min(1.5, Number.isFinite(intensity) ? intensity : 1));
  return Math.sin((Number(t) || 0) * 1.35 + (Number(phase) || 0)) * CAT_MOTION_TUNING.roomSwayDeg * i;
}

// y좌표 원근 스케일(depth scale) — 먼 쪽(위 y1) min · 가까운 쪽(아래 y2) max
export function computeDepthScale(y, y1, y2, min = 0.90, max = 1.08) {
  const lo = Number(y1) || 0, hi = Number(y2) || 0;
  const span = hi - lo;
  const t = span > 0 ? Math.max(0, Math.min(1, ((Number(y) || 0) - lo) / span)) : 0.5;
  return min + (max - min) * t;
}

// 감쇠 스프링(젤리 바운스) — { x, v } 를 제자리에서 갱신
export function createSpring(x = 0, v = 0) { return { x, v }; }

export function stepSpring(spring, dt, k = CAT_MOTION_TUNING.popSpringK, c = CAT_MOTION_TUNING.popSpringC) {
  if (!spring) return spring;
  const d = Math.max(0, Math.min(0.05, Number(dt) || 0));
  if (d <= 0) return spring;
  const steps = Math.max(1, Math.ceil(d / 0.008));
  const h = d / steps;
  for (let i = 0; i < steps; i++) {
    const a = -k * spring.x - c * spring.v;
    spring.v += a * h;
    spring.x += spring.v * h;
  }
  if (Math.abs(spring.x) < 0.0006 && Math.abs(spring.v) < 0.02) { spring.x = 0; spring.v = 0; }
  return spring;
}

// 스프링 변위 → 젤리 스쿼시 (탭 순간 scale 1.16, 0.84 → 스프링으로 튕겨 복귀)
export function computePopScale(springX) {
  const x = Math.max(-1.5, Math.min(1.5, Number(springX) || 0));
  const a = CAT_MOTION_TUNING.popScale;
  return { scaleX: 1 + a * x, scaleY: 1 - a * x };
}

// 실시간 접지 그림자 — 315° 광원(왼쪽 위) 기준: 홉으로 떠오를수록 작아지고 흐려지며 오른쪽 아래로 밀린다
export function computeContactShadow(hopY, maxHop = 10, bodyScaleX = 1) {
  const lift = Math.max(0, Math.min(1, (-(Number(hopY) || 0)) / Math.max(1, Number(maxHop) || 1)));
  const sx = Number(bodyScaleX) || 1;
  return {
    lift,
    scaleX: (1 - 0.24 * lift) * (1 + (sx - 1) * 0.6),
    scaleY: 1 - 0.16 * lift,
    offsetX: 5 * lift,
    offsetY: 2.5 * lift,
    opacity: 0.92 - 0.42 * lift
  };
}

// ===== 상태 (읽기 전용 노출) =====
const status = {
  active: false,
  actorCount: 0,
  fps: 0,
  dustEmitted: 0,
  bounces: 0,
  reducedMotion: false,
  // v129: 줌미즈·추격·감정 반짝이 지표 (worldCats AI 가 noteCatEvent 로 누적)
  zoomiesCount: 0,
  chaseCount: 0,
  emotesEmitted: 0
};

// v129: worldCats AI 이벤트 계수기 — 읽기 전용 지표에만 쌓인다
export function noteCatEvent(kind) {
  if (kind === 'zoomies') status.zoomiesCount += 1;
  else if (kind === 'chase') status.chaseCount += 1;
  else if (kind === 'emote') status.emotesEmitted += 1;
  return getCatMotionStatus();
}

const state = {
  started: false,
  rafId: 0,
  lastRaf: 0,
  frames: 0,
  time: 0,
  unregisterTick: null
};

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
          reducedMotion: status.reducedMotion,
          zoomiesCount: status.zoomiesCount,
          chaseCount: status.chaseCount,
          emotesEmitted: status.emotesEmitted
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
    reducedMotion: status.reducedMotion,
    zoomiesCount: status.zoomiesCount,
    chaseCount: status.chaseCount,
    emotesEmitted: status.emotesEmitted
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

function ensureActor(el, kind) {
  let a = actors.get(el);
  if (a) return a;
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
    zoneEl: null,
    // v129: 무드·급회전 스키드·실내 놀이 홉
    lastFacing: null, skid: 0, skidCd: 0, spawnGuard: 0.6,
    playTimer: 1.5 + Math.random() * 3.5, playHopT: -1
  };
  actors.set(el, a);
  return a;
}

function scanActors() {
  if (typeof document === 'undefined') return;
  const els = document.querySelectorAll('.room-cat-actor');
  const live = new Set();
  for (const el of els) {
    const kind = detectKind(el);
    if (kind === 'other') continue;
    live.add(el);
    ensureActor(el, kind);
  }
  for (const el of actors.keys()) {
    if (!live.has(el)) actors.delete(el);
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
  const el = a.el;
  const cl = el.classList;
  const isRun = cl.contains('state-run');
  const isWalk = cl.contains('state-walk');
  const isJump = cl.contains('state-jump') || cl.contains('is-happy');
  const isSleep = cl.contains('state-sleep') || cl.contains('is-sleep');
  const isLoaf = cl.contains('state-loaf');
  const isStretch = cl.contains('state-stretch');
  const moving = isWalk || isRun;
  const facing = readFacing(a);
  // v129: 고양이 무드(data-cat-mood — worldCats AI 가 셋팅)로 줌미즈·추적·식빵·기지개 곡선을 고른다
  const mood = (el.dataset && el.dataset.catMood) || '';
  const lively = isRun && (mood === 'zoomie' || mood === 'chase');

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
  const target = isRun ? (lively ? 1.9 : 1.7) : (isWalk ? 1.0 : 0);
  a.move += (target - a.move) * (1 - Math.exp(-dt * 5.5));
  if (Math.abs(target - a.move) < 0.0015) a.move = target;
  const mNorm = Math.min(1, Math.max(0, a.move));

  // 걷기/달리기 스트라이드 위상 누적
  if (a.move > 0.02) {
    const hz = a.move > 1.25 ? CAT_MOTION_TUNING.runStrideHz : CAT_MOTION_TUNING.walkStrideHz;
    a.stride += dt * hz * Math.PI * 2 * (0.3 + 0.7 * mNorm);
  }

  // v120: 모찌 등 4프레임 걷기 액터(.cat-3d-torso.has-walk4)는 stride 위상으로 현재 프레임을 직접 고른다
  // (data-walk-frame="0..3" → CSS 가 walk_a / walk_mid_a / walk_b / walk_mid_b 레이어 opacity 전환).
  if (a.hasWalk4 !== false) {
    if (!a.torso4 || !a.torso4.isConnected) {
      a.torso4 = el.querySelector('.cat-3d-torso.has-walk4');
      a.hasWalk4 = !!a.torso4;
      a.walk4Frame = -1;
    }
    if (a.torso4) {
      const frame = isWalk ? computeWalk4Frame(a.stride) : -1;
      if (frame !== a.walk4Frame) {
        a.walk4Frame = frame;
        if (frame >= 0) a.torso4.dataset.walkFrame = String(frame);
        else delete a.torso4.dataset.walkFrame;
      }
    }
  }

  // v129: 급회전 스키드 스쿼시 — 달리는 중 좌우 반전 순간 스키드가 1 로 올라가 감쇠한다
  if (a.lastFacing === null) a.lastFacing = facing;
  if (a.skidCd > 0) a.skidCd = Math.max(0, a.skidCd - dt);
  if (a.spawnGuard > 0) a.spawnGuard = Math.max(0, a.spawnGuard - dt);
  if (isRun && a.lastFacing !== facing && a.spawnGuard <= 0) {
    a.skid = 1;
    if (a.skidCd <= 0) {
      a.skidCd = 0.45;
      if (a.kind === 'world' || a.kind === 'mascot') { try { emitDashSkid(a.wx, a.wy, facing); } catch { /* ignore */ } }
    }
  }
  a.lastFacing = facing;
  if (a.skid > 0) a.skid = Math.max(0, a.skid - dt * CAT_MOTION_TUNING.skidDecay * 0.5);
  // 스키드 스쿼시는 실제로 달리는 중에만 보이도록 이동량(mNorm)으로 가중한다
  const skidS = computeSkidSquash(a.skid * Math.min(1, mNorm * 1.2));

  // v129: 식빵(loaf)·기지개(stretch) 무드 곡선 — 멈춰 있을 때만 적용
  const still = !moving && !isJump;
  const moodLoaf = still && (isLoaf || mood === 'loaf');
  const moodStretch = still && (isStretch || mood === 'stretch');
  const breathMode = isSleep ? 'sleep' : (moodLoaf ? 'loaf' : ((a.kind === 'room' && still) ? 'loaf' : 'idle'));
  const breath = computeBreathing(t, a.phase, breathMode);
  const moodPose = moodStretch ? computeMoodPose('stretch', t, a.phase) : (moodLoaf ? computeMoodPose('loaf', t, a.phase) : { scaleX: 1, scaleY: 1, hopY: 0 });
  const st = computeSquashStretch(a.stride, mNorm, isRun ? (lively ? mood : 'run') : 'walk');

  // 기울기(tilt) — 부드럽게 따라가며 방향 전환 시 0 을 지나 자연스럽게 반전 + 속도 기반 뱅킹
  const tiltTarget = computeTilt(mNorm, facing, isRun ? (lively ? mood : 'run') : 'walk') + computeBanking(mNorm, facing, isRun ? (lively ? mood : 'run') : 'walk');
  a.tilt += (tiltTarget - a.tilt) * (1 - Math.exp(-dt * (lively ? 6.2 : 4.2)));
  const wobble = Math.sin(a.stride + a.phase) * (lively ? 1.9 : 1.15) * mNorm * facing;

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

  // v129: 실내 고양이 자율 놀이 홉(가끔 젤리처럼 통통) + 좌우 고개 스웨이
  let playHop = 0, playSy = 1, playSx = 1, swayDeg = 0;
  if (a.kind === 'room') {
    if (a.playHopT >= 0) {
      a.playHopT += dt;
      const pk = a.playHopT / 0.38;
      if (pk >= 1) a.playHopT = -1;
      else {
        const arc = Math.sin(pk * Math.PI);
        playHop = -arc * CAT_MOTION_TUNING.roomHop;
        playSy = 1 + (arc - 0.4) * 0.06;
        playSx = 1 - (arc - 0.4) * 0.05;
      }
    } else if (!isSleep && !isJump && !moving) {
      a.playTimer -= dt;
      if (a.playTimer <= 0) {
        a.playTimer = CAT_MOTION_TUNING.roomHopEvery[0] + Math.random() * (CAT_MOTION_TUNING.roomHopEvery[1] - CAT_MOTION_TUNING.roomHopEvery[0]);
        a.playHopT = 0;
      }
    }
    swayDeg = computeSway(t, a.phase, isSleep ? 0.18 : (moodLoaf || still ? 1 : 0.35));
  }

  // 신난 점프(쓰다듬은 직후) — 통통 튀는 홉
  let jumpHop = 0, jumpSx = 1, jumpSy = 1;
  if (isJump && !moving) {
    const jl = Math.abs(Math.sin(t * (lively ? 7.6 : 6.4) + a.phase));
    jumpHop = -jl * (lively ? 13 : 11);
    jumpSy = 1 + (jl - 0.4) * 0.075;
    jumpSx = 1 - (jl - 0.4) * 0.06;
  }

  const sx = breath.scaleX * st.scaleX * jumpSx * depth * popSx * skidS.scaleX * playSx * moodPose.scaleX;
  const sy = breath.scaleY * st.scaleY * jumpSy * depth * popSy * skidS.scaleY * playSy * moodPose.scaleY;
  const hopY = st.hopY + popHop + jumpHop + playHop + moodPose.hopY;

  a.body.style.transform = `translate3d(0,${hopY.toFixed(2)}px,0) rotate(${(a.tilt + wobble + swayDeg).toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;

  // 실시간 접지 그림자
  if (a.shadow) {
    const hopMax = lively ? CAT_MOTION_TUNING.zoomieHop : (isRun ? CAT_MOTION_TUNING.runHop : (isWalk ? CAT_MOTION_TUNING.walkHop : 0));
    const maxHop = hopMax + (isJump ? 13 : 0) + 15;
    const sh = computeContactShadow(hopY, maxHop, sx / depth);
    a.shadow.style.transform = `translate(${sh.offsetX.toFixed(2)}px, ${sh.offsetY.toFixed(2)}px) scale(${sh.scaleX.toFixed(3)},${sh.scaleY.toFixed(3)})`;
    a.shadow.style.opacity = sh.opacity.toFixed(3);
  }

  // PixiJS 발밑 먼지 퍼프 — 월드 좌표계 산책 고양이·마스코트만
  if (a.kind === 'world' || a.kind === 'mascot') {
    if (moving && mNorm > 0.4) {
      a.dust -= dt;
      if (a.dust <= 0) {
        a.dust = isRun ? (lively ? 0.1 : 0.15) : 0.32;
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
  actors.clear();
  status.actorCount = 0;
  status.fps = 0;
}
