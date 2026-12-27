// ===== v130-gpu: PixiJS WebGL 월드 고양이 스프라이트 & 국소 글로우 렌더러 (2단계) =====
// - worldCats.js 의 월드 고양이(.world-cat-actor)와 존 마스코트(.zone-mascot)를
//   PixiJS v8 WebGL 스프라이트로 배치 렌더링한다(동일 포즈 텍스처 공유, 드로우콜 통합).
// - 매 프레임 getBoundingClientRect() 같은 레이아웃 강제 호출 없이,
//   worldCats.getWorldCatsSnapshot()(또는 DOM transform 문자열 파싱)로 좌표를 동기화한다.
// - GPU 모드(html.pixi-cats-active) 동안 DOM 쪽 몸통(.room-cat-body)·그림자(.room-cat-shadow)만
//   visibility: hidden 으로 숨기고, 이름표·말풍선·감정 이모지·클릭 영역은 DOM 그대로 유지한다.
// - 가마솥·캠핑장 모닥불·대표 고양이 주변의 국소 광원은 가산 블렌딩(add) 스프라이트로 표현해
//   모바일 WebGL 에서 전체화면 블룸/FBO 전환 없이 60fps 성능을 지킨다.
// - WebGL 미지원 · prefers-reduced-motion · 컨텍스트 로스트 시 즉시 DOM 폴백으로 복원한다.

import {
  getCatImgPath, getCatPoseSet,
  COSTUME_PNG_MAP, COSTUME_PNG_GEOM, COSTUME_PNG_OVERRIDES,
  CAT_ANCHORS, WALK4_CAT_IDS
} from './art/cats.js';
import { COSTUMES } from './catalog.js';
import {
  CAT_MOTION_TUNING, computeWalkFrame, computeGallop,
  hashPhase, computeBreathing, computeSquashStretch,
  computeTilt, createSpring, stepSpring, computePopScale,
  computeContactShadow,
  computeWalkBounceSync, computeEarTwitch, nextEarTwitchDelay,
  computeTailSway, resolveCatDepthScale
} from './catMotionMath.js';

export const PIXI_CATS_ACTIVE_CLASS = 'pixi-cats-active';
export const PIXI_CATS_READY_ATTR = 'pixiReady';

// 존 id → 마스코트 파일명 키 (worldMapView.js 와 동일)
export const ZONE_MASCOT_FILE_KEY = Object.freeze({
  lab: 'lab',
  tent: 'camp',
  karaoke: 'karaoke',
  arcade: 'arcade'
});

const VALID_CAT_STATES = new Set(['idle', 'walk', 'run', 'wink', 'sleep', 'groom', 'stretch']);
const WALK4_SET = new Set(WALK4_CAT_IDS);
const COSTUME_BY_ID = new Map(COSTUMES.map((c) => [c.id, c]));

const TF_RE = /translate3d\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/;
const SCALE_RE = /scale\(\s*(-?[\d.]+)(?:\s*,\s*(-?[\d.]+))?\s*\)/;

// ===== 순수 헬퍼 (단위 테스트 대상) =====

/** DOM transform 문자열("translate3d(xpx, ypx, 0) ... scale(s)")을 파싱한다. */
export function parseActorTransform(transformStr) {
  if (typeof transformStr !== 'string' || !transformStr) return null;
  const tm = TF_RE.exec(transformStr);
  if (!tm) return null;
  const x = parseFloat(tm[1]);
  const y = parseFloat(tm[2]);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const sm = SCALE_RE.exec(transformStr);
  const scale = sm && Number.isFinite(parseFloat(sm[1])) ? parseFloat(sm[1]) : 1;
  return { x, y, scale };
}

/** DOM 클래스 문자열에서 고양이 상태 키를 추출한다. */
export function readActorStateFromClass(className) {
  if (typeof className !== 'string' || !className) return 'idle';
  const tokens = className.split(/\s+/);
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.startsWith('state-')) {
      const key = tok.slice(6);
      if (VALID_CAT_STATES.has(key)) return key;
    }
  }
  return 'idle';
}

/** 상태·걷기 프레임·포즈 지원 여부로 최종 포즈 키를 고른다. */
export function resolveCatPoseKey(state, walkFrame = 0, hasPoses = true, hasWalk4 = false) {
  if (!hasPoses) return 'sit';
  if (state === 'wink') return 'wink';
  if (state === 'sleep') return 'sleep';
  if (state === 'run') return 'run';
  if (state === 'walk') {
    const idx = Math.floor(Number(walkFrame) || 0);
    if (hasWalk4) {
      const i4 = ((idx % 4) + 4) % 4;
      return ['walkA', 'walkMidA', 'walkB', 'walkMidB'][i4];
    }
    return (((idx % 2) + 2) % 2) === 1 ? 'walkB' : 'walkA';
  }
  return 'sit';
}

/** 고양이/마스코트 ID와 포즈 키로 이미지 경로를 결정한다. */
export function resolveCatPoseSrc(catId, poseKey = 'sit', kind = 'world', zoneId = null) {
  if (kind === 'mascot') {
    const key = ZONE_MASCOT_FILE_KEY[zoneId || catId] || zoneId || catId;
    if (poseKey === 'sit') return `./assets/zones/cats/cat-${key}.webp`;
    const poseMap = {
      wink: 'wink',
      run: 'run',
      sleep: 'sleep',
      walkA: 'walk_a',
      walkMidA: 'walk_a',
      walkB: 'walk_b',
      walkMidB: 'walk_b'
    };
    const p = poseMap[poseKey] || 'walk_a';
    return `./assets/zones/cats/poses/mascot-${key}_${p}.webp`;
  }
  if (!poseKey || poseKey === 'sit') return getCatImgPath(catId);
  const set = getCatPoseSet(catId);
  if (set && set[poseKey] && set[poseKey].src) return set[poseKey].src;
  return getCatImgPath(catId);
}

/** 카메라와 뷰포트 크기로 월드 공간 가시 경계(컬링 박스)를 계산한다. */
export function computeWorldViewBounds(cam, vw, vh, margin = 160) {
  const s = (cam && Number.isFinite(cam.scale) && cam.scale > 0) ? cam.scale : 1;
  const cx = (cam && Number.isFinite(cam.x)) ? cam.x : 0;
  const cy = (cam && Number.isFinite(cam.y)) ? cam.y : 0;
  const halfW = Math.max(0, Number(vw) || 0) / (2 * s);
  const halfH = Math.max(0, Number(vh) || 0) / (2 * s);
  const m = Math.max(0, Number(margin) || 0);
  return {
    minX: cx - halfW - m,
    maxX: cx + halfW + m,
    minY: cy - halfH - m,
    maxY: cy + halfH + m
  };
}

/** 월드 좌표 (x, y) 의 고양이/광원이 가시 경계 안에 있는지 판정한다. */
export function isCatInViewBounds(x, y, bounds, pad = 0) {
  if (!bounds) return true;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const p = Math.max(0, Number(pad) || 0);
  return x >= bounds.minX - p && x <= bounds.maxX + p && y >= bounds.minY - p && y <= bounds.maxY + p;
}

/** 고양이 스프라이트/그림자의 월드 컨테이너 내 상대 배치를 계산한다. */
export function computeCatContainerLayout(cat, motion) {
  const baseW = (cat && Number.isFinite(cat.baseW) && cat.baseW > 0) ? cat.baseW : 104;
  const depthInfo = resolveCatDepthScale(cat);
  const depth = (cat && Number.isFinite(cat.depthScale) && cat.depthScale > 0) ? cat.depthScale : depthInfo.depth;
  const shadowScale = (cat && Number.isFinite(cat.depthScale) && cat.depthScale > 0) ? depth : depthInfo.shadowScale;
  const facing = (cat && cat.facing < 0) ? -1 : 1;
  const flipScale = (motion && Number.isFinite(motion.flipScale)) ? motion.flipScale : facing;
  const sx = (motion && Number.isFinite(motion.scaleX)) ? motion.scaleX : 1;
  const sy = (motion && Number.isFinite(motion.scaleY)) ? motion.scaleY : 1;
  const hopY = (motion && Number.isFinite(motion.hopY)) ? motion.hopY : 0;
  const tiltDeg = (motion && Number.isFinite(motion.tiltDeg)) ? motion.tiltDeg : 0;
  const shOffX = (motion && Number.isFinite(motion.shadowOffsetX)) ? motion.shadowOffsetX : 0;
  const shOffY = (motion && Number.isFinite(motion.shadowOffsetY)) ? motion.shadowOffsetY : 0;
  const shSx = (motion && Number.isFinite(motion.shadowScaleX)) ? motion.shadowScaleX : 1;
  const shSy = (motion && Number.isFinite(motion.shadowScaleY)) ? motion.shadowScaleY : 1;
  const shAlpha = (motion && Number.isFinite(motion.shadowOpacity)) ? motion.shadowOpacity : 0.9;
  const walkBoost = (cat && cat.state === 'walk') ? 1.08 : 1;

  return {
    baseW,
    depth,
    walkBoost,
    bodyX: 0,
    bodyY: (0.16 * baseW + hopY) * depth,
    bodyScaleX: sx * depth * flipScale,
    bodyScaleY: sy * depth,
    bodyRotation: tiltDeg * (Math.PI / 180),
    shadow: {
      x: shOffX * depth,
      y: (0.20 * baseW + shOffY) * depth,
      w: 0.80 * baseW * shadowScale * shSx,
      h: 0.16 * baseW * shadowScale * shSy,
      alpha: Math.max(0, Math.min(1, shAlpha))
    }
  };
}

/** 의상 PNG 스프라이트의 고양이 피벗(50%, 90%) 기준 상대 배치를 계산한다. */
export function computeCostumeSpriteBox(costumeId, catId, poseKey = 'sit', baseW = 104) {
  if (!costumeId || costumeId === 'none') return null;
  const co = COSTUME_BY_ID.get(costumeId);
  if (!co || co.shape === 'none') return null;
  const src = COSTUME_PNG_MAP[co.id];
  if (!src) return null;

  const set = getCatPoseSet(catId);
  const pose = (poseKey && poseKey !== 'sit' && set && set[poseKey]) ? set[poseKey] : null;
  const anchors = (pose && pose.anchors) || CAT_ANCHORS[catId] || CAT_ANCHORS.mochi;
  const a = anchors[co.slot] || anchors.hat;
  const g = { ...(COSTUME_PNG_GEOM[co.slot] || COSTUME_PNG_GEOM.hat), ...(COSTUME_PNG_OVERRIDES[co.id] || {}) };
  const wPct = g.w * a.s;
  const hPct = g.h * a.s;
  const axPct = a.x;
  const ayPct = a.y + (g.dy || 0) * a.s;
  return {
    src,
    slot: co.slot,
    behindCat: co.slot === 'aura',
    x: ((axPct - 50) / 100) * baseW,
    y: ((ayPct - 90) / 100) * baseW,
    boxW: (wPct / 100) * baseW,
    boxH: (hPct / 100) * baseW,
    anchorX: g.px / 100,
    anchorY: g.py / 100,
    rotationRad: (a.rot || 0) * (Math.PI / 180)
  };
}

// v132: 마을 가로등·창문·공방 국소 빛 웅덩이 좌표 (월드 4840×3220, 화면 전체를 덮지 않고 국소적으로만 배치)
// (하늘 좌표 lantern_n1/n2 제거, 크기 ×0.8 적용)
export const VILLAGE_LIGHT_POOLS = Object.freeze([
  // 마을 가로등 6곳 (VILLAGE_X=1520, VILLAGE_Y=980 기준)
  Object.freeze({ id: 'lantern_nw',  x: 1780, y: 1224, width: 152, height: 114, kind: 'lantern', phase: 0.0 }),
  Object.freeze({ id: 'lantern_ne',  x: 3090, y: 1224, width: 152, height: 114, kind: 'lantern', phase: 0.4 }),
  Object.freeze({ id: 'lantern_mid', x: 2057, y: 1461, width: 128, height: 96,  kind: 'lantern', phase: 1.0 }),
  Object.freeze({ id: 'lantern_w',   x: 1834, y: 1610, width: 132, height: 99,  kind: 'lantern', phase: 0.2 }),
  Object.freeze({ id: 'lantern_e',   x: 3012, y: 1600, width: 132, height: 99,  kind: 'lantern', phase: 0.9 }),
  Object.freeze({ id: 'lantern_sw',  x: 2183, y: 1798, width: 132, height: 99,  kind: 'lantern', phase: 1.5 }),
  // 셰어하우스 다락 창문 3곳 (지붕 상단 창문)
  Object.freeze({ id: 'win_left',    x: 2249, y: 1320, width: 102, height: 82,  kind: 'window', phase: 0.5 }),
  Object.freeze({ id: 'win_center',  x: 2411, y: 1345, width: 122, height: 94,  kind: 'window', phase: 1.4 }),
  Object.freeze({ id: 'win_right',   x: 2588, y: 1320, width: 102, height: 82,  kind: 'window', phase: 2.2 }),
  // 의상실·오락실 입구 따뜻한 창빛
  Object.freeze({ id: 'win_boutique', x: 1885, y: 1635, width: 112, height: 85, kind: 'window', phase: 1.8 }),
  Object.freeze({ id: 'win_arcade',   x: 2955, y: 1635, width: 112, height: 85, kind: 'window', phase: 2.7 })
]);

/** 두 24비트 RGB 색상을 k(0..1) 비율로 보간한다. */
export function lerpColorHex(c1, c2, k) {
  const t = Math.max(0, Math.min(1, Number(k) || 0));
  const r1 = (c1 >> 16) & 0xff, g1 = (c1 >> 8) & 0xff, b1 = c1 & 0xff;
  const r2 = (c2 >> 16) & 0xff, g2 = (c2 >> 8) & 0xff, b2 = c2 & 0xff;
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return (r << 16) | (g << 8) | b;
}

/** 시간대(낮/황혼/밤)에 따른 국소 빛 웅덩이의 강도·색온도·맥동 배율을 계산한다. */
export function computeLightPoolStyle(t, phase = 0, mood = 'day', kind = 'lantern') {
  const time = Number(t) || 0;
  const ph = Number(phase) || 0;
  const isNight = mood === 'night';
  const isSunset = mood === 'sunset';
  const isMorning = mood === 'morning';

  if (kind === 'campfire') {
    const wave = 0.5 + 0.5 * Math.sin(time * 5.2 + ph) * Math.cos(time * 3.1 + ph * 0.7);
    const mult = isNight ? 1.38 : (isSunset ? 1.18 : 1.0);
    const tint = isNight ? 0xff7b2e : (isSunset ? 0xff8a3d : 0xff9d52);
    return {
      alpha: Math.min(0.65, (0.20 + 0.16 * wave) * mult),
      scale: 0.94 + 0.12 * wave,
      tint
    };
  }
  if (kind === 'rep') {
    const wave = 0.5 + 0.5 * Math.sin(time * 2.1 + ph);
    const mult = isNight ? 1.38 : (isSunset ? 1.0 : 0.35);
    const tint = isNight ? 0xffdf78 : (isSunset ? 0xffd069 : 0xffe694);
    return {
      alpha: Math.min(0.55, (0.18 + 0.12 * wave) * mult),
      scale: 0.95 + 0.08 * wave,
      tint
    };
  }
  if (kind === 'lantern') {
    const wave = 0.5 + 0.5 * Math.sin(time * 1.25 + ph);
    const base = isNight ? 0.18 : (isSunset ? 0.10 : (isMorning ? 0.02 : 0));
    const amp = isNight ? 0.06 : (isSunset ? 0.04 : 0);
    const tint = isNight ? 0xffcc6e : (isSunset ? 0xffb866 : 0xffe8a8);
    return {
      alpha: Math.min(0.52, base + amp * wave),
      scale: 0.95 + 0.09 * wave,
      tint
    };
  }
  if (kind === 'window') {
    const wave = 0.5 + 0.5 * Math.sin(time * 1.1 + ph);
    const base = isNight ? 0.20 : (isSunset ? 0.10 : (isMorning ? 0.02 : 0));
    const amp = isNight ? 0.05 : (isSunset ? 0.04 : 0);
    const tint = isNight ? 0xffd982 : (isSunset ? 0xffc16a : 0xfff1c4);
    return {
      alpha: Math.min(0.52, base + amp * wave),
      scale: 0.96 + 0.07 * wave,
      tint
    };
  }
  // cauldron
  const wave = 0.5 + 0.5 * Math.sin(time * 1.65 + ph);
  const mult = isNight ? 1.38 : (isSunset ? 1.18 : 1.0);
  const tint = isNight ? 0xffad42 : (isSunset ? 0xffb654 : 0xffcb78);
  return {
    alpha: Math.min(0.58, (0.18 + 0.11 * wave) * mult),
    scale: 0.96 + 0.08 * wave,
    tint
  };
}

/** 시간대 전환 중 두 mood 의 빛 웅덩이 스타일을 알파·크기·색상 선형 보간한다. */
export function computeLightPoolStyleBlended(t, phase = 0, mood = 'day', moodBlend = null, kind = 'lantern') {
  if (!moodBlend || !moodBlend.from || !moodBlend.to || moodBlend.from === moodBlend.to || moodBlend.t >= 1) {
    return computeLightPoolStyle(t, phase, mood, kind);
  }
  const k = Math.max(0, Math.min(1, Number(moodBlend.t) || 0));
  const a = computeLightPoolStyle(t, phase, moodBlend.from, kind);
  const b = computeLightPoolStyle(t, phase, moodBlend.to, kind);
  return {
    alpha: a.alpha + (b.alpha - a.alpha) * k,
    scale: a.scale + (b.scale - a.scale) * k,
    tint: lerpColorHex(a.tint, b.tint, k)
  };
}

/** 가마솥·모닥불·대표 고양이 국소 광원의 맥동 알파·배율을 계산한다. */
export function computeLocalGlowPulse(t, phase = 0, mood = 'day', kind = 'cauldron') {
  return computeLightPoolStyle(t, phase, mood, kind);
}

/** v132: 대표 고양이 발밑 금빛 링 펄스를 계산한다. (낮 0.12-0.20 / 밤 상한 0.38) */
export function computeRepRingPulse(t, phase = 0, mood = 'day') {
  const time = Number(t) || 0;
  const ph = Number(phase) || 0;
  const wave = 0.5 + 0.5 * Math.sin(time * 2.2 + ph);
  const base = 0.12 + 0.08 * wave;
  const alpha = mood === 'night'
    ? Math.min(0.38, base * 1.9)
    : (mood === 'sunset' ? Math.min(0.29, base * 1.45) : base);
  const sc = 0.93 + 0.13 * wave;
  return {
    alpha,
    scale: sc,
    scaleX: sc,
    scaleY: sc * 0.40,
    rotation: Math.sin(time * 0.75 + ph) * 0.07
  };
}

function computeRepRingPulseBlended(t, phase = 0, mood = 'day', moodBlend = null) {
  if (!moodBlend || !moodBlend.from || !moodBlend.to || moodBlend.from === moodBlend.to || moodBlend.t >= 1) {
    return computeRepRingPulse(t, phase, mood);
  }
  const k = Math.max(0, Math.min(1, Number(moodBlend.t) || 0));
  const a = computeRepRingPulse(t, phase, moodBlend.from);
  const b = computeRepRingPulse(t, phase, moodBlend.to);
  return {
    alpha: a.alpha + (b.alpha - a.alpha) * k,
    scale: b.scale,
    scaleX: b.scaleX,
    scaleY: b.scaleY,
    rotation: b.rotation
  };
}

/** v132: 대표 고양이 주변을 감도는 작은 반짝임 궤적을 계산한다. (2개 · 크기 7-10 · 알파 상한 0.45) */
export function computeRepSparkleOrbit(t, phase = 0, index = 0, total = 2, baseW = 104, depth = 1) {
  const time = Number(t) || 0;
  const ph = Number(phase) || 0;
  const n = Math.max(1, Math.floor(Number(total) || 2));
  const idx = Math.max(0, Math.floor(Number(index) || 0)) % n;
  const bw = (Number.isFinite(baseW) && baseW > 0) ? baseW : 104;
  const d = (Number.isFinite(depth) && depth > 0) ? depth : 1;

  const ang = time * 1.35 + ph + (idx / n) * Math.PI * 2;
  const rx = bw * d * (0.40 + 0.06 * Math.sin(time * 2.1 + idx));
  const ry = bw * d * 0.13;
  const rise = (((time * 0.42 + idx / n) % 1) + 1) % 1;
  const twinkle = 0.5 + 0.5 * Math.sin(time * 5.4 + idx * 1.7 + ph);

  return {
    x: Math.cos(ang) * rx,
    y: (0.18 - 0.42 * rise) * bw * d + Math.sin(ang) * ry,
    size: (7 + 3 * twinkle) * d,
    alpha: Math.min(0.45, Math.max(0, Math.sin(rise * Math.PI) * (0.22 + 0.23 * twinkle))),
    rotation: time * 1.1 + idx * 0.8
  };
}

// ===== 런타임 상태 =====
const REP_SPARKLE_COUNT = 2;
const runtime = {
  active: false,
  contextLost: false,
  PIXI: null,
  catsLayer: null,
  glowLayer: null,
  emitters: null,
  getCatsSnapshot: null,
  shadowTex: null,
  glowTex: null,
  repRingTex: null,
  catSparkleTex: null,
  landmarkGlows: null,
  cats: new Map(),      // id -> { container, repGlowSp, repRingSp, repSparkles, shadowSp, body, costumeBehindSp, catSp, costumeFrontSp, motion, domEl, hasReadyTexture, lastPoseSrc }
  textures: new Map(),  // url -> { status: 'loading'|'ready'|'error', texture, img, promise }
  prewarmed: new Set(), // catId -> prewarmed flag
  status: {
    active: false,
    count: 0,
    visible: 0,
    culled: 0,
    textures: 0,
    glows: 0
  }
};

export function getPixiCatsStatus() {
  return Object.freeze({
    active: runtime.status.active,
    count: runtime.status.count,
    visible: runtime.status.visible,
    culled: runtime.status.culled,
    textures: runtime.status.textures,
    glows: runtime.status.glows
  });
}

// ===== 텍스처 생성 · 공유 캐시 =====
function makeCanvas(w, h, draw) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext ? c.getContext('2d') : null;
  if (g) draw(g, w, h);
  return c;
}

function buildShadowTexture(PIXI) {
  const c = makeCanvas(96, 48, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.save();
    g.translate(cx, cy);
    g.scale(1, 0.5);
    const r = w * 0.48;
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, 'rgba(45, 28, 16, 0.42)');
    gr.addColorStop(0.55, 'rgba(45, 28, 16, 0.20)');
    gr.addColorStop(1, 'rgba(45, 28, 16, 0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.restore();
  });
  return c ? PIXI.Texture.from(c) : PIXI.Texture.EMPTY;
}

function buildGlowTexture(PIXI) {
  const c = makeCanvas(128, 128, (g, w, h) => {
    const cx = w / 2, cy = h / 2, r = w / 2;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gr.addColorStop(0.28, 'rgba(255, 255, 255, 0.62)');
    gr.addColorStop(0.62, 'rgba(255, 255, 255, 0.16)');
    gr.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  return c ? PIXI.Texture.from(c) : PIXI.Texture.EMPTY;
}

function buildRepRingTexture(PIXI) {
  const c = makeCanvas(128, 128, (g, w, h) => {
    const cx = w / 2, cy = h / 2, r = w * 0.48;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, 'rgba(255, 255, 255, 0)');
    gr.addColorStop(0.50, 'rgba(255, 255, 255, 0.04)');
    gr.addColorStop(0.66, 'rgba(255, 255, 255, 0.36)');
    gr.addColorStop(0.76, 'rgba(255, 255, 255, 0.96)');
    gr.addColorStop(0.84, 'rgba(255, 255, 255, 0.42)');
    gr.addColorStop(0.95, 'rgba(255, 255, 255, 0.08)');
    gr.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    // 링 테두리 4방향 작은 빛방울 포인트
    const ringR = r * 0.76;
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const px = cx + Math.cos(ang) * ringR;
      const py = cy + Math.sin(ang) * ringR;
      const pr = 9;
      const pg = g.createRadialGradient(px, py, 0, px, py, pr);
      pg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      pg.addColorStop(0.45, 'rgba(255, 255, 255, 0.42)');
      pg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = pg;
      g.beginPath();
      g.arc(px, py, pr, 0, Math.PI * 2);
      g.fill();
    }
  });
  return c ? PIXI.Texture.from(c) : PIXI.Texture.EMPTY;
}

function buildCatSparkleTexture(PIXI) {
  const c = makeCanvas(64, 64, (g, w, h) => {
    const cx = w / 2, cy = h / 2, r = w * 0.46;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gr.addColorStop(0.28, 'rgba(255, 255, 255, 0.52)');
    gr.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // 세로·가로 십자 광선 (scale + arc 만 사용해 모든 캔버스 스텁과 호환)
    for (const [sx, sy] of [[0.14, 1], [1, 0.14]]) {
      g.save();
      g.translate(cx, cy);
      g.scale(sx, sy);
      g.fillStyle = 'rgba(255, 255, 255, 0.92)';
      g.beginPath();
      g.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  });
  return c ? PIXI.Texture.from(c) : PIXI.Texture.EMPTY;
}

function countReadyTextures() {
  let n = 0;
  for (const entry of runtime.textures.values()) {
    if (entry.status === 'ready') n += 1;
  }
  return n;
}

function getOrLoadTexture(url) {
  if (!url || !runtime.PIXI || typeof Image === 'undefined') return null;
  let entry = runtime.textures.get(url);
  if (entry) {
    if (entry.status === 'ready' && entry.texture && !entry.texture.destroyed && entry.texture.width > 1 && entry.texture.height > 1) {
      return entry.texture;
    }
    return null;
  }
  const PIXI = runtime.PIXI;
  entry = { status: 'loading', texture: null, img: null, promise: null };
  runtime.textures.set(url, entry);

  const img = new Image();
  img.decoding = 'async';
  entry.img = img;
  entry.promise = new Promise((resolve) => {
    let settled = false;
    let decodeTimer = null;
    const clearTimer = () => {
      if (decodeTimer != null) {
        clearTimeout(decodeTimer);
        decodeTimer = null;
      }
    };
    const finishOk = () => {
      if (settled) return;
      settled = true;
      clearTimer();
      if (!runtime.PIXI || img.naturalWidth <= 0) {
        entry.status = 'error';
        resolve(null);
        return;
      }
      try {
        const tex = PIXI.Texture.from(img);
        if (!tex || tex === PIXI.Texture.EMPTY || tex.destroyed || tex.width <= 1 || tex.height <= 1) {
          entry.status = 'error';
          resolve(null);
          return;
        }
        entry.texture = tex;
        entry.status = 'ready';
        runtime.status.textures = countReadyTextures();
        resolve(entry.texture);
      } catch {
        entry.status = 'error';
        resolve(null);
      }
    };
    const finishErr = () => {
      if (settled) return;
      settled = true;
      clearTimer();
      entry.status = 'error';
      resolve(null);
    };
    const tryDecode = () => {
      if (typeof img.decode === 'function') {
        try {
          decodeTimer = setTimeout(finishOk, 350);
          if (decodeTimer && typeof decodeTimer.unref === 'function') decodeTimer.unref();
          img.decode().then(finishOk, finishOk);
          return;
        } catch {
          finishOk();
          return;
        }
      }
      finishOk();
    };
    img.onload = tryDecode;
    img.onerror = finishErr;
    img.src = url;
    if (img.complete && img.naturalWidth > 0) {
      tryDecode();
    }
  });
  return null;
}

function prewarmCatPoses(cat) {
  const key = cat.kind === 'mascot' ? `mascot:${cat.zoneId}` : cat.catId;
  if (runtime.prewarmed.has(key)) return;
  runtime.prewarmed.add(key);
  const poses = WALK4_SET.has(cat.catId) && cat.kind !== 'mascot'
    ? ['wink', 'walkA', 'walkMidA', 'walkB', 'walkMidB', 'run', 'sleep']
    : ['wink', 'walkA', 'walkB', 'run', 'sleep'];
  for (const p of poses) {
    getOrLoadTexture(resolveCatPoseSrc(cat.catId, p, cat.kind, cat.zoneId));
  }
}

// ===== DOM 액터 가시성 동기화 =====
function findDomActor(cat) {
  if (typeof document === 'undefined') return null;
  if (cat.kind === 'mascot') {
    return document.querySelector(`.zone-mascot[data-mascot-zone="${cat.zoneId}"]`);
  }
  return document.querySelector(`#worldCatsLayer .world-cat-actor[data-world-cat-id="${cat.catId}"]`);
}

function setDomActorReady(catRt, cat, ready) {
  if (!catRt.domEl || !catRt.domEl.isConnected) {
    catRt.domEl = findDomActor(cat);
  }
  const el = catRt.domEl;
  if (!el) return;
  if (ready) {
    if (el.dataset[PIXI_CATS_READY_ATTR] !== '1') {
      el.dataset[PIXI_CATS_READY_ATTR] = '1';
    }
  } else if (el.dataset[PIXI_CATS_READY_ATTR]) {
    delete el.dataset[PIXI_CATS_READY_ATTR];
  }
}

function clearAllDomReadyAttrs() {
  if (typeof document === 'undefined') return;
  try {
    document.querySelectorAll('[data-pixi-ready]').forEach((el) => {
      delete el.dataset[PIXI_CATS_READY_ATTR];
    });
  } catch { /* ignore */ }
}

function setHtmlCatsActive(active) {
  if (typeof document === 'undefined') return;
  try {
    document.documentElement.classList.toggle(PIXI_CATS_ACTIVE_CLASS, !!active);
  } catch { /* ignore */ }
}

// ===== 국소 글로우 스프라이트 =====
function mkGlowSprite(PIXI, parent, tint, size) {
  const sp = new PIXI.Sprite(runtime.glowTex);
  sp.anchor.set(0.5);
  sp.blendMode = 'add';
  sp.tint = tint;
  sp.width = size;
  sp.height = size;
  sp.alpha = 0;
  sp.visible = false;
  sp.eventMode = 'none';
  parent.addChild(sp);
  return sp;
}

function buildLandmarkGlows(PIXI, glowLayer, emitters) {
  if (!glowLayer || !emitters) return null;
  const c = emitters.cauldron || { x: 2420, y: 1866 };
  const f = emitters.campfire || { x: 930, y: 1976 };
  const cauldronOuter = mkGlowSprite(PIXI, glowLayer, 0xffb34d, 260);
  cauldronOuter.x = c.x;
  cauldronOuter.y = c.y + 18;
  const cauldronInner = mkGlowSprite(PIXI, glowLayer, 0xffe49e, 140);
  cauldronInner.x = c.x;
  cauldronInner.y = c.y + 12;
  const campfireOuter = mkGlowSprite(PIXI, glowLayer, 0xff8542, 230);
  campfireOuter.x = f.x;
  campfireOuter.y = f.y + 10;

  const pools = VILLAGE_LIGHT_POOLS.map((desc) => {
    const sp = mkGlowSprite(PIXI, glowLayer, 0xffd17a, desc.width);
    sp.x = desc.x;
    sp.y = desc.y;
    sp.width = desc.width;
    sp.height = desc.height;
    return { desc, sp };
  });

  return { cauldronOuter, cauldronInner, campfireOuter, pools, c, f };
}

function updateLandmarkGlows(t, mood, campfireOn, viewBounds, moodBlend = null, fxActive = true) {
  const lg = runtime.landmarkGlows;
  if (!lg) return 0;
  if (!fxActive) {
    lg.cauldronOuter.visible = false;
    lg.cauldronInner.visible = false;
    lg.campfireOuter.visible = false;
    if (Array.isArray(lg.pools)) {
      for (let i = 0; i < lg.pools.length; i++) lg.pools[i].sp.visible = false;
    }
    return 0;
  }
  let activeGlows = 0;

  if (isCatInViewBounds(lg.c.x, lg.c.y, viewBounds, 180)) {
    const p1 = computeLightPoolStyleBlended(t, 0.4, mood, moodBlend, 'cauldron');
    const p2 = computeLightPoolStyleBlended(t * 1.4, 1.9, mood, moodBlend, 'cauldron');
    lg.cauldronOuter.visible = true;
    lg.cauldronOuter.tint = p1.tint;
    lg.cauldronOuter.alpha = Math.max(0, Math.min(0.65, p1.alpha));
    lg.cauldronOuter.width = Math.min(300, 250 * p1.scale);
    lg.cauldronOuter.height = Math.min(240, 195 * p1.scale);
    lg.cauldronInner.visible = true;
    lg.cauldronInner.tint = p2.tint;
    lg.cauldronInner.alpha = Math.max(0, Math.min(0.65, p2.alpha * 0.85));
    lg.cauldronInner.width = Math.min(180, 136 * p2.scale);
    lg.cauldronInner.height = Math.min(160, 112 * p2.scale);
    activeGlows += 2;
  } else {
    lg.cauldronOuter.visible = false;
    lg.cauldronInner.visible = false;
  }

  if (campfireOn && isCatInViewBounds(lg.f.x, lg.f.y, viewBounds, 160)) {
    const pf = computeLightPoolStyleBlended(t, 2.3, mood, moodBlend, 'campfire');
    lg.campfireOuter.visible = true;
    lg.campfireOuter.tint = pf.tint;
    lg.campfireOuter.alpha = Math.max(0, Math.min(0.65, pf.alpha));
    lg.campfireOuter.width = Math.min(280, 225 * pf.scale);
    lg.campfireOuter.height = Math.min(240, 185 * pf.scale);
    activeGlows += 1;
  } else {
    lg.campfireOuter.visible = false;
  }

  if (Array.isArray(lg.pools)) {
    for (let i = 0; i < lg.pools.length; i++) {
      const item = lg.pools[i];
      const d = item.desc;
      if (!isCatInViewBounds(d.x, d.y, viewBounds, d.width * 0.65)) {
        item.sp.visible = false;
        continue;
      }
      const st = computeLightPoolStyleBlended(t, d.phase, mood, moodBlend, d.kind);
      item.sp.visible = st.alpha > 0.005;
      if (!item.sp.visible) continue;
      item.sp.tint = st.tint;
      item.sp.alpha = Math.max(0, Math.min(0.55, st.alpha));
      item.sp.width = Math.min(260, d.width * st.scale);
      item.sp.height = Math.min(210, d.height * st.scale);
      activeGlows += 1;
    }
  }
  return activeGlows;
}

// ===== 고양이 스프라이트 컨테이너 생성 · 제거 =====
function hideCatRepFx(catRt) {
  if (!catRt) return;
  if (catRt.repGlowSp) catRt.repGlowSp.visible = false;
  if (catRt.repRingSp) catRt.repRingSp.visible = false;
  if (Array.isArray(catRt.repSparkles)) {
    for (let i = 0; i < catRt.repSparkles.length; i++) {
      catRt.repSparkles[i].visible = false;
    }
  }
}

function createCatRuntime(cat) {
  const PIXI = runtime.PIXI;
  const fxParent = runtime.glowLayer || runtime.catsLayer;
  const container = new PIXI.Container();
  container.eventMode = 'none';
  if (container.interactiveChildren !== undefined) container.interactiveChildren = false;
  container.visible = false;

  // 글로우·가산 블렌드(add) 스프라이트는 fx 레이어(glowLayer)에 격리해 world(catsLayer) 배칭을 유지한다
  const repGlowSp = new PIXI.Sprite(runtime.glowTex);
  repGlowSp.anchor.set(0.5);
  repGlowSp.blendMode = 'add';
  repGlowSp.tint = 0xffdc78;
  repGlowSp.visible = false;
  repGlowSp.eventMode = 'none';
  fxParent.addChild(repGlowSp);

  const repRingSp = new PIXI.Sprite(runtime.repRingTex || runtime.glowTex);
  repRingSp.anchor.set(0.5);
  repRingSp.blendMode = 'add';
  repRingSp.tint = 0xffe178;
  repRingSp.visible = false;
  repRingSp.eventMode = 'none';
  fxParent.addChild(repRingSp);

  const shadowSp = new PIXI.Sprite(runtime.shadowTex);
  shadowSp.anchor.set(0.5);
  shadowSp.eventMode = 'none';
  container.addChild(shadowSp);

  const body = new PIXI.Container();
  body.eventMode = 'none';
  if (body.interactiveChildren !== undefined) body.interactiveChildren = false;
  container.addChild(body);

  const costumeBehindSp = new PIXI.Sprite(PIXI.Texture.EMPTY);
  costumeBehindSp.visible = false;
  costumeBehindSp.eventMode = 'none';
  body.addChild(costumeBehindSp);

  const catSp = new PIXI.Sprite(PIXI.Texture.EMPTY);
  catSp.anchor.set(0.5, 0.90);
  catSp.visible = false;
  catSp.eventMode = 'none';
  body.addChild(catSp);

  const costumeFrontSp = new PIXI.Sprite(PIXI.Texture.EMPTY);
  costumeFrontSp.visible = false;
  costumeFrontSp.eventMode = 'none';
  body.addChild(costumeFrontSp);

  const repSparkles = [];
  for (let i = 0; i < REP_SPARKLE_COUNT; i++) {
    const sp = new PIXI.Sprite(runtime.catSparkleTex || runtime.glowTex);
    sp.anchor.set(0.5);
    sp.blendMode = 'add';
    sp.tint = 0xfff3b2;
    sp.visible = false;
    sp.eventMode = 'none';
    fxParent.addChild(sp);
    repSparkles.push(sp);
  }

  runtime.catsLayer.addChild(container);
  const phase = hashPhase(cat.id);

  return {
    id: cat.id,
    catId: cat.catId,
    kind: cat.kind,
    zoneId: cat.zoneId,
    container,
    repGlowSp,
    repRingSp,
    repSparkles,
    shadowSp,
    body,
    costumeBehindSp,
    catSp,
    costumeFrontSp,
    domEl: null,
    hasReadyTexture: false,
    lastPoseSrc: '',
    motion: {
      phase,
      move: 0,
      stride: 0,
      tilt: 0,
      flipScale: cat.facing < 0 ? -1 : 1,
      pop: createSpring(0, 0),
      hopT: -1,
      lastPetUntil: cat.petUntil || 0,
      earTimer: nextEarTwitchDelay(phase, 0),
      earElapsed: -1,
      earCount: 0,
      earWasIdle: true
    }
  };
}

function disposeCatRuntime(catRt, catMeta) {
  if (!catRt) return;
  setDomActorReady(catRt, catMeta || { kind: catRt.kind || 'world', catId: catRt.catId || catRt.id, zoneId: catRt.zoneId || null }, false);
  for (const sp of [catRt.repGlowSp, catRt.repRingSp, ...(catRt.repSparkles || [])]) {
    if (!sp) continue;
    try {
      if (sp.parent) sp.parent.removeChild(sp);
      sp.destroy();
    } catch { /* ignore */ }
  }
  try {
    if (catRt.container.parent) catRt.container.parent.removeChild(catRt.container);
    catRt.container.destroy({ children: true, texture: false });
  } catch { /* ignore */ }
}

function fitContainSprite(sp, tex, boxW, boxH, anchorX = 0.5, anchorY = 0.90) {
  const tw = tex && tex.width ? tex.width : 1;
  const th = tex && tex.height ? tex.height : 1;
  const sc = Math.min(boxW / tw, boxH / th);
  sp.texture = tex;
  sp.anchor.set(anchorX, anchorY);
  sp.width = tw * sc;
  sp.height = th * sc;
}

function updateCostumeSprites(catRt, cat, poseKey) {
  const box = computeCostumeSpriteBox(cat.costume, cat.catId, poseKey, cat.baseW);
  if (!box) {
    catRt.costumeBehindSp.visible = false;
    catRt.costumeFrontSp.visible = false;
    return;
  }
  const tex = getOrLoadTexture(box.src);
  if (!tex) {
    catRt.costumeBehindSp.visible = false;
    catRt.costumeFrontSp.visible = false;
    return;
  }
  const target = box.behindCat ? catRt.costumeBehindSp : catRt.costumeFrontSp;
  const other = box.behindCat ? catRt.costumeFrontSp : catRt.costumeBehindSp;
  other.visible = false;
  fitContainSprite(target, tex, box.boxW, box.boxH, box.anchorX, box.anchorY);
  target.x = box.x;
  target.y = box.y;
  target.rotation = box.rotationRad;
  target.visible = true;
}

function stepCatProceduralMotion(catRt, cat, dt, t) {
  const m = catRt.motion;
  const isRun = cat.state === 'run';
  const isWalk = cat.state === 'walk';
  const isSleep = cat.state === 'sleep';
  const isIdle = !cat.state || cat.state === 'idle';
  const facing = cat.facing < 0 ? -1 : 1;

  // 쓰다듬기 시작 시 젤리 바운스 트리거
  if (cat.petUntil && cat.petUntil > m.lastPetUntil) {
    m.pop.x = 1;
    m.pop.v = 0;
    m.hopT = 0;
  }
  m.lastPetUntil = cat.petUntil || 0;

  // 이동 속도·방향 보간
  const targetMove = isRun ? 1.7 : (isWalk ? 1.0 : 0);
  m.move += (targetMove - m.move) * (1 - Math.exp(-dt * 5.5));
  if (Math.abs(targetMove - m.move) < 0.0015) m.move = targetMove;
  const mNorm = Math.min(1, Math.max(0, m.move));

  if (m.move > 0.02) {
    const hz = m.move > 1.25 ? CAT_MOTION_TUNING.runStrideHz : CAT_MOTION_TUNING.walkStrideHz;
    m.stride += dt * hz * Math.PI * 2 * (0.3 + 0.7 * mNorm);
  }

  // 좌우 반전 부드러운 전환
  m.flipScale += (facing - m.flipScale) * (1 - Math.exp(-dt * 16));
  if (Math.abs(facing - m.flipScale) < 0.01) m.flipScale = facing;

  const breath = computeBreathing(t, m.phase, isSleep ? 'sleep' : 'idle');
  const breathDamp = 1 - mNorm;
  const breathSx = 1 + (breath.scaleX - 1) * breathDamp;
  const breathSy = 1 + (breath.scaleY - 1) * breathDamp;
  const sq = computeSquashStretch(m.stride, mNorm, isRun ? 'run' : 'walk');
  const walkSync = isWalk ? computeWalkBounceSync(m.stride, mNorm) : { bounceY: 0, scaleX: 1, scaleY: 1 };
  const tailSway = computeTailSway(t, m.phase, cat.state || 'idle');

  // idle 전용 랜덤 간격 귀 쫑긋 펄스 (중단 시 earTimer 리셋)
  if (isIdle && m.move < 0.05) {
    m.earWasIdle = true;
    if (m.earElapsed >= 0) {
      m.earElapsed += dt;
      if (m.earElapsed >= 0.32) {
        m.earElapsed = -1;
        m.earCount += 1;
        m.earTimer = nextEarTwitchDelay(m.phase, m.earCount);
      }
    } else {
      m.earTimer -= dt;
      if (m.earTimer <= 0) m.earElapsed = 0;
    }
  } else {
    if (m.earWasIdle || m.earElapsed >= 0) {
      m.earCount += 1;
      m.earTimer = nextEarTwitchDelay(m.phase, m.earCount);
      m.earWasIdle = false;
    }
    m.earElapsed = -1;
  }
  const ear = computeEarTwitch(m.earElapsed, 0.32);

  const tiltTarget = computeTilt(mNorm, facing, isRun ? 'run' : 'walk');
  m.tilt += (tiltTarget - m.tilt) * (1 - Math.exp(-dt * 4.2));
  const wobble = isRun ? 0 : Math.sin(m.stride + m.phase) * 0.6 * mNorm * facing;

  let popSx = 1, popSy = 1;
  if (m.pop.x !== 0 || m.pop.v !== 0) {
    stepSpring(m.pop, dt);
    const ps = computePopScale(m.pop.x);
    popSx = ps.scaleX;
    popSy = ps.scaleY;
  }
  let popHop = 0;
  if (m.hopT >= 0) {
    m.hopT += dt;
    const k = m.hopT / 0.44;
    if (k >= 1) m.hopT = -1;
    else popHop = -Math.sin(k * Math.PI) * 15;
  }

  const gallop = isRun ? computeGallop(m.stride, m.move) : null;
  const sx = breathSx * sq.scaleX * walkSync.scaleX * ear.scaleX * popSx * (gallop ? gallop.scaleX : 1);
  const sy = breathSy * sq.scaleY * walkSync.scaleY * ear.scaleY * popSy * (gallop ? gallop.scaleY : 1);
  const hopY = sq.hopY + walkSync.bounceY + tailSway.bobY + popHop + (gallop ? gallop.arcY : 0);
  const tiltDeg = m.tilt + wobble + tailSway.tiltDeg + ear.tiltDeg * facing + (gallop ? gallop.tiltOsc * facing : 0);

  const baseMaxHop = isRun ? (CAT_MOTION_TUNING.runHop + 5.6) : (isWalk ? (CAT_MOTION_TUNING.walkHop + 0.5 + 0.03) : 0);
  const maxHop = Math.max(1, baseMaxHop + (m.hopT >= 0 ? 15 : 0));
  const sh = computeContactShadow(hopY, maxHop, sx);

  return {
    stride: m.stride,
    flipScale: m.flipScale,
    scaleX: sx,
    scaleY: sy,
    hopY,
    tiltDeg,
    shadowOffsetX: sh.offsetX,
    shadowOffsetY: sh.offsetY,
    shadowScaleX: sh.scaleX,
    shadowScaleY: sh.scaleY,
    shadowOpacity: sh.opacity
  };
}

// ===== 공개 라이프사이클 API =====

export function initPixiCats({ PIXI, catsLayer, glowLayer = null, emitters = null, getCatsSnapshot = null } = {}) {
  if (!PIXI || !catsLayer) return false;
  destroyPixiCats();

  runtime.PIXI = PIXI;
  runtime.catsLayer = catsLayer;
  runtime.glowLayer = glowLayer || catsLayer;
  runtime.emitters = emitters;
  runtime.getCatsSnapshot = typeof getCatsSnapshot === 'function' ? getCatsSnapshot : (() => []);
  runtime.contextLost = false;
  runtime.active = true;

  catsLayer.sortableChildren = true;
  runtime.shadowTex = buildShadowTexture(PIXI);
  runtime.glowTex = buildGlowTexture(PIXI);
  runtime.repRingTex = buildRepRingTexture(PIXI);
  runtime.catSparkleTex = buildCatSparkleTexture(PIXI);
  runtime.landmarkGlows = buildLandmarkGlows(PIXI, runtime.glowLayer, emitters);

  runtime.status.active = true;
  runtime.status.count = 0;
  runtime.status.visible = 0;
  runtime.status.culled = 0;
  runtime.status.textures = 0;
  runtime.status.glows = 0;

  setHtmlCatsActive(true);
  return true;
}

export function updatePixiCats(dtMs, t, opts = {}) {
  if (!runtime.active || runtime.contextLost || !runtime.catsLayer || !runtime.getCatsSnapshot) {
    clearAllDomReadyAttrs();
    return;
  }

  const dt = Math.min(0.05, Math.max(0.0005, (Number(dtMs) || 16.7) / 1000));
  const list = runtime.getCatsSnapshot() || [];
  const cam = opts.cam || { x: 0, y: 0, scale: 1 };
  const vw = Number(opts.vw) || 0;
  const vh = Number(opts.vh) || 0;
  const mood = opts.mood || 'day';
  const moodBlend = opts.moodBlend || null;
  const fxActive = opts.fxActive !== false && opts.weather !== 'off';
  const campfireOn = !!opts.campfire;
  const viewBounds = (vw > 0 && vh > 0) ? computeWorldViewBounds(cam, vw, vh, 180) : null;

  // 오버레이/분할 패널로 월드 고양이가 일시정지되면 GPU 스프라이트도 숨기고 DOM ready 상태도 해제한다
  const allPaused = list.length > 0 && list.every((c) => c.paused);
  if (allPaused) {
    runtime.catsLayer.visible = false;
    if (runtime.glowLayer) runtime.glowLayer.visible = false;
    for (const catRt of runtime.cats.values()) {
      catRt.container.visible = false;
      catRt.catSp.visible = false;
      hideCatRepFx(catRt);
      setDomActorReady(catRt, null, false);
    }
    clearAllDomReadyAttrs();
    runtime.status.count = list.length;
    runtime.status.visible = 0;
    runtime.status.culled = list.length;
    runtime.status.glows = 0;
    return;
  }
  runtime.catsLayer.visible = true;
  if (runtime.glowLayer) runtime.glowLayer.visible = true;

  let activeGlows = updateLandmarkGlows(t, mood, campfireOn, viewBounds, moodBlend, fxActive);

  // 제거된 고양이 정리
  const liveIds = new Set();
  for (let i = 0; i < list.length; i++) liveIds.add(list[i].id);
  for (const [id, catRt] of runtime.cats) {
    if (!liveIds.has(id)) {
      disposeCatRuntime(catRt);
      runtime.cats.delete(id);
    }
  }

  let visibleCount = 0;
  let culledCount = 0;
  const EMPTY = runtime.PIXI.Texture.EMPTY;
  const isRenderableTex = (tx) => !!(tx && tx !== EMPTY && !tx.destroyed && tx.width > 1 && tx.height > 1);

  for (let i = 0; i < list.length; i++) {
    const cat = list[i];
    let catRt = runtime.cats.get(cat.id);
    if (!catRt) {
      catRt = createCatRuntime(cat);
      runtime.cats.set(cat.id, catRt);
    }

    const pad = (cat.baseW || 104) * (cat.depthScale || 1) * 1.15;
    if (viewBounds && !isCatInViewBounds(cat.x, cat.y, viewBounds, pad)) {
      catRt.container.visible = false;
      catRt.catSp.visible = false;
      hideCatRepFx(catRt);
      catRt.motion.lastPetUntil = cat.petUntil || 0;
      setDomActorReady(catRt, cat, false);
      culledCount += 1;
      continue;
    }

    try {
      const motion = stepCatProceduralMotion(catRt, cat, dt, t);
      const hasWalk4 = cat.kind !== 'mascot' && WALK4_SET.has(cat.catId);
      const walkFrames = hasWalk4 ? 4 : 2;
      const walkFrame = cat.state === 'walk' ? computeWalkFrame(motion.stride, walkFrames) : 0;
      const poseKey = resolveCatPoseKey(cat.state, walkFrame, true, hasWalk4);
      const poseSrc = resolveCatPoseSrc(cat.catId, poseKey, cat.kind, cat.zoneId);

      let tex = getOrLoadTexture(poseSrc);
      if (!isRenderableTex(tex)) {
        // 새 포즈가 디코드되는 동안 이전/기본 앉기 텍스처를 유지해 깜빡임 방지
        const sitSrc = resolveCatPoseSrc(cat.catId, 'sit', cat.kind, cat.zoneId);
        const sitTex = getOrLoadTexture(sitSrc);
        if (catRt.hasReadyTexture && isRenderableTex(catRt.catSp.texture)) {
          tex = catRt.catSp.texture;
        } else if (isRenderableTex(sitTex)) {
          tex = sitTex;
        } else {
          tex = null;
        }
      }

      if (!isRenderableTex(tex)) {
        catRt.container.visible = false;
        catRt.catSp.visible = false;
        hideCatRepFx(catRt);
        setDomActorReady(catRt, cat, false);
        continue;
      }

      catRt.hasReadyTexture = true;
      prewarmCatPoses(cat);

      const layout = computeCatContainerLayout(cat, motion);
      catRt.container.visible = true;
      catRt.container.x = cat.x;
      catRt.container.y = cat.y;
      catRt.container.zIndex = cat.zi;

      // 그림자 배치
      catRt.shadowSp.x = layout.shadow.x;
      catRt.shadowSp.y = layout.shadow.y;
      catRt.shadowSp.width = layout.shadow.w;
      catRt.shadowSp.height = layout.shadow.h;
      catRt.shadowSp.alpha = layout.shadow.alpha;

      // 몸통 피벗(50%, 90%) 배치
      catRt.body.x = layout.bodyX;
      catRt.body.y = layout.bodyY;
      catRt.body.scale.set(layout.bodyScaleX, layout.bodyScaleY);
      catRt.body.rotation = layout.bodyRotation;

      const frameSize = layout.baseW * layout.walkBoost;
      if (catRt.lastPoseSrc !== poseSrc || catRt.catSp.texture !== tex || catRt.lastFrameSize !== frameSize) {
        fitContainSprite(catRt.catSp, tex, frameSize, frameSize, 0.5, 0.90);
        catRt.lastPoseSrc = poseSrc;
        catRt.lastFrameSize = frameSize;
      }
      catRt.catSp.visible = true;

      updateCostumeSprites(catRt, cat, poseKey);

      // 대표 고양이 주변 국소 글로우 + 발밑 금빛 링 펄스 + 작은 반짝임 궤적 (fx 레이어 glowLayer · 가산 블렌딩)
      // - 날씨 off 시 전부 게이트 · sleep/run 중 링·반짝임 끄기
      if (cat.isRepresentative && fxActive) {
        const glowPulse = computeLightPoolStyleBlended(t, catRt.motion.phase, mood, moodBlend, 'rep');
        const gSize = Math.min(260, layout.baseW * layout.depth * 1.55 * glowPulse.scale);
        catRt.repGlowSp.visible = glowPulse.alpha > 0.005;
        catRt.repGlowSp.tint = glowPulse.tint;
        catRt.repGlowSp.x = cat.x;
        catRt.repGlowSp.y = cat.y - 0.20 * layout.baseW * layout.depth;
        catRt.repGlowSp.width = gSize;
        catRt.repGlowSp.height = gSize;
        catRt.repGlowSp.alpha = Math.max(0, Math.min(0.55, glowPulse.alpha));

        const hideRingAndSparkles = cat.state === 'sleep' || cat.state === 'run';
        if (hideRingAndSparkles) {
          catRt.repRingSp.visible = false;
          for (let sIdx = 0; sIdx < catRt.repSparkles.length; sIdx++) {
            catRt.repSparkles[sIdx].visible = false;
          }
          activeGlows += catRt.repGlowSp.visible ? 1 : 0;
        } else {
          const ringPulse = computeRepRingPulseBlended(t, catRt.motion.phase, mood, moodBlend);
          const ringBase = layout.baseW * layout.depth * 1.05;
          catRt.repRingSp.visible = ringPulse.alpha > 0.005;
          catRt.repRingSp.x = cat.x;
          catRt.repRingSp.y = cat.y + 0.20 * layout.baseW * layout.depth;
          catRt.repRingSp.width = ringBase * ringPulse.scaleX;
          catRt.repRingSp.height = ringBase * ringPulse.scaleY;
          catRt.repRingSp.rotation = ringPulse.rotation;
          catRt.repRingSp.alpha = ringPulse.alpha;

          for (let sIdx = 0; sIdx < catRt.repSparkles.length; sIdx++) {
            const sp = catRt.repSparkles[sIdx];
            const orb = computeRepSparkleOrbit(t, catRt.motion.phase, sIdx, catRt.repSparkles.length, layout.baseW, layout.depth);
            sp.visible = orb.alpha > 0.02;
            sp.x = cat.x + orb.x;
            sp.y = cat.y + orb.y;
            sp.width = orb.size;
            sp.height = orb.size;
            sp.rotation = orb.rotation;
            sp.alpha = orb.alpha;
          }
          activeGlows += (catRt.repGlowSp.visible ? 1 : 0) + (catRt.repRingSp.visible ? 1 : 0);
        }
      } else {
        hideCatRepFx(catRt);
      }

      // 이 프레임에 실제 GPU 스프라이트가 렌더링 가능한 상태일 때만 DOM 고양이 몸통을 숨긴다
      const renderedOk = !!(catRt.container.visible && catRt.catSp.visible && catRt.catSp.width > 0 && catRt.catSp.height > 0);
      setDomActorReady(catRt, cat, renderedOk);
      if (renderedOk) visibleCount += 1;
      else {
        catRt.container.visible = false;
        catRt.catSp.visible = false;
        hideCatRepFx(catRt);
      }
    } catch {
      catRt.container.visible = false;
      catRt.catSp.visible = false;
      hideCatRepFx(catRt);
      setDomActorReady(catRt, cat, false);
    }
  }

  if (visibleCount === 0) clearAllDomReadyAttrs();

  runtime.status.active = true;
  runtime.status.count = list.length;
  runtime.status.visible = visibleCount;
  runtime.status.culled = culledCount;
  runtime.status.textures = countReadyTextures();
  runtime.status.glows = activeGlows;
}

export function onPixiCatsContextLost() {
  runtime.contextLost = true;
  runtime.active = false;
  runtime.status.active = false;
  runtime.status.visible = 0;
  runtime.status.glows = 0;
  setHtmlCatsActive(false);
  clearAllDomReadyAttrs();
  for (const catRt of runtime.cats.values()) hideCatRepFx(catRt);
  if (runtime.catsLayer) runtime.catsLayer.visible = false;
  if (runtime.glowLayer) runtime.glowLayer.visible = false;
}

export function onPixiCatsContextRestored() {
  if (!runtime.PIXI || !runtime.catsLayer) return;
  runtime.contextLost = false;
  runtime.active = true;
  runtime.status.active = true;
  // 컨텍스트 복구 시 캐시된 Image 로 텍스처 소스를 재업로드
  for (const entry of runtime.textures.values()) {
    if (entry.status === 'ready' && entry.texture) {
      try {
        if (entry.texture.source && typeof entry.texture.source.update === 'function') {
          entry.texture.source.update();
        }
      } catch { /* ignore */ }
    }
  }
  try {
    if (runtime.shadowTex && runtime.shadowTex.source) runtime.shadowTex.source.update();
    if (runtime.glowTex && runtime.glowTex.source) runtime.glowTex.source.update();
    if (runtime.repRingTex && runtime.repRingTex.source) runtime.repRingTex.source.update();
    if (runtime.catSparkleTex && runtime.catSparkleTex.source) runtime.catSparkleTex.source.update();
  } catch { /* ignore */ }
  runtime.catsLayer.visible = true;
  if (runtime.glowLayer) runtime.glowLayer.visible = true;
  setHtmlCatsActive(true);
}

export function destroyPixiCats() {
  setHtmlCatsActive(false);
  clearAllDomReadyAttrs();

  for (const catRt of runtime.cats.values()) {
    disposeCatRuntime(catRt);
  }
  runtime.cats.clear();
  runtime.prewarmed.clear();

  if (runtime.landmarkGlows) {
    for (const key of ['cauldronOuter', 'cauldronInner', 'campfireOuter']) {
      const sp = runtime.landmarkGlows[key];
      if (sp) {
        try {
          if (sp.parent) sp.parent.removeChild(sp);
          sp.destroy();
        } catch { /* ignore */ }
      }
    }
    if (Array.isArray(runtime.landmarkGlows.pools)) {
      for (const item of runtime.landmarkGlows.pools) {
        if (item && item.sp) {
          try {
            if (item.sp.parent) item.sp.parent.removeChild(item.sp);
            item.sp.destroy();
          } catch { /* ignore */ }
        }
      }
    }
    runtime.landmarkGlows = null;
  }

  for (const entry of runtime.textures.values()) {
    if (entry.texture) {
      try { entry.texture.destroy(true); } catch { /* ignore */ }
    }
  }
  runtime.textures.clear();

  if (runtime.shadowTex) {
    try { runtime.shadowTex.destroy(true); } catch { /* ignore */ }
    runtime.shadowTex = null;
  }
  if (runtime.glowTex) {
    try { runtime.glowTex.destroy(true); } catch { /* ignore */ }
    runtime.glowTex = null;
  }
  if (runtime.repRingTex) {
    try { runtime.repRingTex.destroy(true); } catch { /* ignore */ }
    runtime.repRingTex = null;
  }
  if (runtime.catSparkleTex) {
    try { runtime.catSparkleTex.destroy(true); } catch { /* ignore */ }
    runtime.catSparkleTex = null;
  }

  runtime.active = false;
  runtime.contextLost = false;
  runtime.PIXI = null;
  runtime.catsLayer = null;
  runtime.glowLayer = null;
  runtime.emitters = null;
  runtime.getCatsSnapshot = null;

  runtime.status.active = false;
  runtime.status.count = 0;
  runtime.status.visible = 0;
  runtime.status.culled = 0;
  runtime.status.textures = 0;
  runtime.status.glows = 0;
}
