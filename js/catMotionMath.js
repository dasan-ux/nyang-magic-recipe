// ===== 고양이 절차적 모션 순수 수학·물리 헬퍼 =====
// - DOM · PixiJS 런타임과 무관한 순수 계산 전용 모듈 (의존성 0 → 순환 참조 방지).
// - catMotion.js 가 동일 API 를 재수출하므로 기존 호출부·테스트 호환성을 100% 유지한다.

export const CAT_MOTION_TUNING = Object.freeze({
  idleOmega: 1.9, sleepOmega: 1.1,
  idleAmpX: 0.010, idleAmpY: 0.014, sleepAmpX: 0.020, sleepAmpY: 0.030,
  walkStrideHz: 1.7, runStrideHz: 2.6,
  walkHop: 2.5, runHop: 6.5,
  walkSquash: 0.022, runSquash: 0.045,
  walkTilt: 3.2, runTilt: 5.5,
  popScale: 0.16, popSpringK: 240, popSpringC: 13
});

// ===== v120: 4프레임 걷기 사이클(모찌 시범) 순수 헬퍼 =====
// stride 위상 2π = 두 발걸음 = 4프레임 한 바퀴 (walk_a → walk_mid_a → walk_b → walk_mid_b)
export const WALK4_FRAMES = 4;

// v129: 2프레임(존 고양이·마스코트·산타냥)도 CSS 타이머가 아닌 stride 위상으로 프레임을 고른다.
export function computeWalkFrame(stridePhase, frames = 2) {
  const n = Math.max(2, Math.min(4, Math.floor(Number(frames) || 2)));
  const cycles = (Number(stridePhase) || 0) / (Math.PI * 2);
  const frac = ((cycles % 1) + 1) % 1;
  return Math.min(n - 1, Math.floor(frac * n));
}

export function computeWalk4Frame(stridePhase) {
  return computeWalkFrame(stridePhase, WALK4_FRAMES);
}

// v129: 달리기 갤럽 — 단일 run 포즈가 얼어붙어 미끄러지지 않게, stride에 맞춰
// 몸이 늘었다 줄고(척추 신축) 포물선으로 뜨며 앞뒤로 기우는 절차적 사이클을 얹는다.
// v132: 도약 포물선·척추 신축·앞뒤 피칭을 강화해 달리기 특유의 탄력을 살린다.
export function computeGallop(stridePhase, move = 1) {
  const m = Math.max(0, Math.min(1, (Number(move) || 0) / 1.7));
  const ph = Number(stridePhase) || 0;
  const arc = Math.max(0, Math.sin(ph)); // 도약 구간에서만 떠오른다
  const stretch = Math.sin(ph - 0.55); // 착지 직전 최대 신장
  const push = Math.max(0, -Math.sin(ph)); // 발구름 구간 살짝 눌림
  return {
    arcY: (-5.5 * arc * arc - 0.4 * Math.sin(ph * 2) * arc) * m || 0,
    scaleX: 1 + (0.038 * stretch + 0.012 * push) * m,
    scaleY: 1 - (0.030 * stretch + 0.010 * push) * m,
    tiltOsc: 2.4 * Math.sin(ph + 0.4) * m
  };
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

// 부드러운 숨쉬기 — idle·앉음·낮잠 상태의 미세 사인파 scaleX/scaleY
export function computeBreathing(t, phase = 0, mode = 'idle') {
  const sleep = mode === 'sleep';
  const omega = sleep ? CAT_MOTION_TUNING.sleepOmega : CAT_MOTION_TUNING.idleOmega;
  const ampX = sleep ? CAT_MOTION_TUNING.sleepAmpX : CAT_MOTION_TUNING.idleAmpX;
  const ampY = sleep ? CAT_MOTION_TUNING.sleepAmpY : CAT_MOTION_TUNING.idleAmpY;
  const b = Math.sin((Number(t) || 0) * omega + (Number(phase) || 0));
  return { scaleX: 1 - ampX * b, scaleY: 1 + ampY * b };
}

// 걷기·달리기 스쿼시 & 스트레치 + 발구름 홉(bounce y)
export function computeSquashStretch(stridePhase, move = 1, mode = 'walk') {
  const run = mode === 'run';
  const m = Math.max(0, Math.min(1, Number(move) || 0));
  const lift = Math.abs(Math.sin(Number(stridePhase) || 0)); // 0 = 발 닿음 · 1 = 도약 정점
  const hopAmp = run ? CAT_MOTION_TUNING.runHop : CAT_MOTION_TUNING.walkHop;
  const squashAmp = run ? CAT_MOTION_TUNING.runSquash : CAT_MOTION_TUNING.walkSquash;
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
  const max = mode === 'run' ? CAT_MOTION_TUNING.runTilt : CAT_MOTION_TUNING.walkTilt;
  const m = Math.max(0, Math.min(1, Number(move) || 0));
  return (facing < 0 ? -1 : 1) * max * m;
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

// v132: 걷기 바운스-스쿼시 동기화 — 발 디딤(cos 2φ)과 도약(sin φ)을 한 박자로 맞춰 경쾌한 리듬을 만든다
export function computeWalkBounceSync(stridePhase, move = 1) {
  const m = Math.max(0, Math.min(1, Number(move) || 0));
  if (m <= 0) return { bounceY: 0, scaleX: 1, scaleY: 1 };
  const ph = Number(stridePhase) || 0;
  const step = Math.abs(Math.sin(ph));
  const impact = Math.max(0, Math.cos(ph * 2)); // 발 닿는 순간 미세 압착
  const bounceY = -0.5 * step * m;
  const squeeze = (0.008 * step - 0.008 * impact) * m;
  return {
    bounceY,
    scaleX: 1 - squeeze * 0.85,
    scaleY: 1 + squeeze
  };
}

// v132: 정지 시 귀 쫑긋 — 짧은 스케일·기울기 펄스(더블 플릭 감성), 비활성 시 항등값 반환
export function computeEarTwitch(elapsed, duration = 0.32) {
  const dur = Math.max(0.08, Number(duration) || 0.32);
  const el = Number(elapsed);
  if (!Number.isFinite(el) || el < 0 || el >= dur) {
    return { active: false, scaleX: 1, scaleY: 1, tiltDeg: 0 };
  }
  const k = el / dur;
  const env = Math.sin(k * Math.PI);
  const doubleFlick = Math.sin(k * Math.PI * 2);
  const pulse = env * (0.72 + 0.38 * Math.abs(doubleFlick));
  return {
    active: true,
    scaleX: 1 - 0.010 * pulse,
    scaleY: 1 + 0.016 * pulse,
    tiltDeg: 0.6 * env * Math.cos(k * Math.PI * 1.5)
  };
}

// v132: 고양이별 랜덤 간격 귀 쫑긋 타이머 (6 ~ 14초 결정론적 분포)
export function nextEarTwitchDelay(phase = 0, count = 0) {
  const x = Math.sin((Number(phase) || 0) * 12.9898 + (Number(count) || 0) * 78.233) * 43758.5453;
  const frac = x - Math.floor(x);
  return 6 + frac * 8;
}

// v132: 꼬리 느낌의 미세 회전 sway — 정지/그루밍/기지개 중 살랑이는 리듬, 이동 시 감쇠, 낮잠 시 0
export function computeTailSway(t, phase = 0, state = 'idle') {
  const time = Number(t) || 0;
  const ph = Number(phase) || 0;
  if (state === 'run' || state === 'sleep') return { tiltDeg: 0, bobY: 0 };
  const weight = state === 'walk' ? 0.25 : 1.0;
  const freq = 1.48;
  const wave = Math.sin(time * freq + ph) * 0.72 + Math.sin(time * freq * 2.05 + ph * 1.6) * 0.28;
  return {
    tiltDeg: 0.55 * wave * weight,
    bobY: -0.12 * Math.abs(wave) * weight
  };
}

// v132: y좌표 기반 원근 스케일 + 그림자 크기 연동 배율
export function resolveCatDepthScale(cat, y1 = 1382, y2 = 2085) {
  const raw = cat && Number.isFinite(cat.depthScale) && cat.depthScale > 0
    ? cat.depthScale
    : computeDepthScale(cat && cat.y, y1, y2, 0.84, 1.08);
  const depth = Math.max(0.70, Math.min(1.18, raw));
  return {
    depth,
    shadowScale: Math.max(0.72, Math.min(1.18, 0.92 + (depth - 0.90) * 0.95))
  };
}
