// ===== v133: 냥이 마을 자유 산책 고양이 & 수채화 소품 GPU 레이어 =====
// - 기존 DOM 고양이/마스코트(.world-cat-actor)는 절대 숨기거나 건드리지 않고,
//   수채화 신규 스프라이트(assets/roam/)로 마을 전역(1800x1260 @ VILLAGE_X, VILLAGE_Y)을
//   자유롭게 오가는 8마리 GPU 산책 고양이와 ~14개 마을 소품 레이어를 제공한다.
// - pixiWorld.js 의 월드 1:1 스테이지 레이어에 올라가며 pointer-events: none(eventMode='none') 을 유지한다.
// - WebGL 미지원 · prefers-reduced-motion · 컨텍스트 로스트 시 조용히 무동작(no-op) 폴백한다.

import { VILLAGE_X, VILLAGE_Y, VILLAGE_WIDTH, ZONE_WORLD_HEIGHT } from './zones.js';
import {
  CAT_MOTION_TUNING,
  hashPhase,
  computeBreathing,
  computeSquashStretch,
  computeTilt,
  computeDepthScale,
  computeContactShadow,
  computeGallop,
  computeWalkBounceSync,
  computeEarTwitch,
  nextEarTwitchDelay,
  computeTailSway
} from './catMotionMath.js';

export const ROAM_VILLAGE_W = VILLAGE_WIDTH;       // 1800
export const ROAM_VILLAGE_H = ZONE_WORLD_HEIGHT;   // 1260
export const ROAM_CAT_BASE_W = 88;
export const ROAM_CAT_ANCHOR_Y = 0.9625;           // 320x320 재슬라이스: 바닥 정렬 y=308 (308/320)
export const ROAM_PROP_ANCHOR_Y = 268 / 280;       // 280x280 재슬라이스: 바닥 정렬 y=268 (~0.9571)
export const ROAM_LANTERN_GLOW_Y_FRAC = 0.60;      // prop-lantern 램프 헤드 중심(y≈100/280) → 0.957-0.357=0.60
export const ROAM_WALK_SPEED = 44;
export const ROAM_RUN_SPEED = 118;
export const ROAM_DASH_SPEED_MULT = 1.16;          // 돌발 우다다/대시 가속 배율
export const ROAM_LANDING_SQUASH_S = 0.24;         // 착지 스쿼시·스트레치 지속 시간(초)
export const ROAM_OBSTACLE_INFLATE = 40;           // 고양이 몸체 폭·높이가 건물/연못과 겹치지 않게 40px 확장
export const ROAM_POSE_CROSSFADE_S = 0.15;         // 포즈 전환 150ms 크로스페이드

export const ROAM_COATS = Object.freeze(['orange', 'grey', 'cream', 'tux']);
export const ROAM_POSES = Object.freeze(['walk', 'run', 'sit', 'sleep']);
export const ROAM_STATES = Object.freeze(['walk', 'run', 'sit', 'sleep']);
export const ROAM_SUB_ACTIONS = Object.freeze(['none', 'groom', 'look', 'play', 'chase', 'flee']);

// 마을 로컬(1800x1260) 산책 경계
export const ROAM_LOCAL_BOUNDS = Object.freeze({
  x1: 110,
  x2: 1690,
  y1: 390,
  y2: 1135
});

// 마을 주요 건물/랜드마크 로컬 회피 사각형 (세계 좌표 변환 전 1800x1260 기준)
export const ROAM_OBSTACLE_RECTS = Object.freeze([
  Object.freeze({ id: 'sharehouse', x1: 605,  y1: 240, x2: 1195, y2: 792 }),
  Object.freeze({ id: 'boutique',   x1: 232,  y1: 518, x2: 498,  y2: 772 }),
  Object.freeze({ id: 'arcade',     x1: 1302, y1: 518, x2: 1568, y2: 772 }),
  Object.freeze({ id: 'cauldron',   x1: 768,  y1: 818, x2: 1032, y2: 1058 }),
  Object.freeze({ id: 'board',      x1: 358,  y1: 886, x2: 582,  y2: 1054 })
]);

// 연못 수면 회피 원형
export const ROAM_OBSTACLE_CIRCLES = Object.freeze([
  Object.freeze({ id: 'pond', x: 295, y: 425, r: 90 })
]);

// 마을 가장자리·산책로·중앙 광장 소품 (로컬 1800x1260, fence/sign/pot 포함)
export const ROAM_PROPS = Object.freeze([
  Object.freeze({ id: 'tree_nw',       kind: 'tree',     lx: 145,  ly: 495,  size: 176, anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'tree_ne',       kind: 'tree',     lx: 1645, ly: 490,  size: 180, anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'tree_sw',       kind: 'tree',     lx: 205,  ly: 1055, size: 170, anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'tree_se',       kind: 'tree',     lx: 1585, ly: 1055, size: 176, anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'pond_nw',       kind: 'pond',     lx: 295,  ly: 425,  size: 168, anchorY: 0.85 }),
  Object.freeze({ id: 'bench_pond',    kind: 'bench',    lx: 465,  ly: 448,  size: 112, anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'bench_east',    kind: 'bench',    lx: 1345, ly: 452,  size: 112, anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'bench_plaza_e', kind: 'bench',    lx: 1145, ly: 950,  size: 108, anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'lantern_nw',    kind: 'lantern',  lx: 540,  ly: 420,  size: 104, anchorY: ROAM_PROP_ANCHOR_Y, glow: true }),
  Object.freeze({ id: 'lantern_w',     kind: 'lantern',  lx: 635,  ly: 838,  size: 102, anchorY: ROAM_PROP_ANCHOR_Y, glow: true }),
  Object.freeze({ id: 'lantern_e',     kind: 'lantern',  lx: 1165, ly: 838,  size: 102, anchorY: ROAM_PROP_ANCHOR_Y, glow: true }),
  Object.freeze({ id: 'bush_w',        kind: 'bush',     lx: 120,  ly: 745,  size: 108, anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'bush_e',        kind: 'bush',     lx: 1675, ly: 755,  size: 108, anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'bush_plaza_e',  kind: 'bush',     lx: 1185, ly: 1088, size: 92,  anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'mushroom_w',    kind: 'mushroom', lx: 218,  ly: 545,  size: 68,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'basket_se',     kind: 'basket',   lx: 1270, ly: 1035, size: 76,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'pot_plaza_w',   kind: 'pot',      lx: 735,  ly: 846,  size: 66,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'pot_plaza_e',   kind: 'pot',      lx: 1065, ly: 846,  size: 66,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'sign_plaza',    kind: 'sign',     lx: 642,  ly: 1080, size: 78,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'fence_sw',      kind: 'fence',    lx: 705,  ly: 1126, size: 84,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'fence_se',      kind: 'fence',    lx: 1095, ly: 1126, size: 84,  anchorY: ROAM_PROP_ANCHOR_Y })
]);

// 연못·벤치·광장 앉기 스팟 (로컬 좌표 — 40px 장애물 확장 밖)
export const ROAM_SIT_SPOTS = Object.freeze([
  Object.freeze({ id: 'sit_pond_east',     lx: 435,  ly: 455,  facing: -1 }),
  Object.freeze({ id: 'sit_bench_pond',    lx: 472,  ly: 468,  facing: 1 }),
  Object.freeze({ id: 'sit_bench_east',    lx: 1345, ly: 470,  facing: -1 }),
  Object.freeze({ id: 'sit_plaza_w',       lx: 648,  ly: 965,  facing: 1 }),
  Object.freeze({ id: 'sit_bench_plaza_e', lx: 1142, ly: 968,  facing: -1 }),
  Object.freeze({ id: 'sit_basket_se',     lx: 1225, ly: 1052, facing: 1 })
]);

// 나무 그늘·광장 낮잠 스팟 (로컬 좌표 — 40px 장애물 확장 밖)
export const ROAM_SLEEP_SPOTS = Object.freeze([
  Object.freeze({ id: 'sleep_tree_nw', lx: 160,  ly: 525,  facing: 1 }),
  Object.freeze({ id: 'sleep_tree_ne', lx: 1630, ly: 520,  facing: -1 }),
  Object.freeze({ id: 'sleep_tree_sw', lx: 225,  ly: 1082, facing: 1 }),
  Object.freeze({ id: 'sleep_tree_se', lx: 1565, ly: 1080, facing: -1 }),
  Object.freeze({ id: 'sleep_plaza_e', lx: 1168, ly: 995,  facing: -1 }),
  Object.freeze({ id: 'sleep_plaza_w', lx: 678,  ly: 1035, facing: 1 })
]);

// 마을 전역 개방형 산책 목적지 + 길목 허브 (40px 확장 회피 후 전 노드 연결 보장)
export const ROAM_WAYPOINTS = Object.freeze([
  Object.freeze({ id: 'wp_nw_path',     lx: 550,  ly: 455 }),
  Object.freeze({ id: 'wp_ne_path',     lx: 1250, ly: 455 }),
  Object.freeze({ id: 'wp_n_eave',      lx: 552,  ly: 635 }),
  Object.freeze({ id: 'wp_e_eave',      lx: 1248, ly: 635 }),
  Object.freeze({ id: 'wp_w_gap',       lx: 552,  ly: 838 }),
  Object.freeze({ id: 'wp_w_garden',    lx: 155,  ly: 830 }),
  Object.freeze({ id: 'wp_w_courtyard', lx: 665,  ly: 842 }),
  Object.freeze({ id: 'wp_w_plaza_s',   lx: 675,  ly: 1095 }),
  Object.freeze({ id: 'wp_e_courtyard', lx: 1130, ly: 860 }),
  Object.freeze({ id: 'wp_e_plaza_s',   lx: 1130, ly: 1105 }),
  Object.freeze({ id: 'wp_c_south',     lx: 900,  ly: 1114 }),
  Object.freeze({ id: 'wp_sw_path',     lx: 520,  ly: 1114 }),
  Object.freeze({ id: 'wp_sw_corner',   lx: 155,  ly: 1114 }),
  Object.freeze({ id: 'wp_e_garden',    lx: 1630, ly: 830 }),
  Object.freeze({ id: 'wp_se_path',     lx: 1320, ly: 1114 }),
  Object.freeze({ id: 'wp_se_corner',   lx: 1630, ly: 1114 })
]);

// 8마리 자유 산책 고양이 정의 — 5마리 이상 모바일 첫 화면(x 605~1195) 중앙 배치, 개체별 개성 속도·혼합 상태
export const ROAM_CAT_SPECS = Object.freeze([
  Object.freeze({ id: 'roam_orange_1', coat: 'orange', spawnX: 675,  spawnY: 865,  initState: 'walk',  facing: 1,  baseW: 90, speedMult: 1.02 }),
  Object.freeze({ id: 'roam_grey_1',   coat: 'grey',   spawnX: 648,  spawnY: 965,  initState: 'sit',   facing: 1,  baseW: 86, speedMult: 0.90 }),
  Object.freeze({ id: 'roam_cream_1',  coat: 'cream',  spawnX: 1135, spawnY: 865,  initState: 'walk',  facing: -1, baseW: 88, speedMult: 1.10 }),
  Object.freeze({ id: 'roam_tux_1',    coat: 'tux',    spawnX: 1168, spawnY: 995,  initState: 'sleep', facing: -1, baseW: 88, speedMult: 0.95 }),
  Object.freeze({ id: 'roam_grey_2',   coat: 'grey',   spawnX: 860,  spawnY: 1114, initState: 'run',   facing: 1,  baseW: 90, speedMult: 1.14 }),
  Object.freeze({ id: 'roam_orange_2', coat: 'orange', spawnX: 472,  spawnY: 468,  initState: 'sit',   facing: 1,  baseW: 84, speedMult: 1.06 }),
  Object.freeze({ id: 'roam_cream_2',  coat: 'cream',  spawnX: 225,  spawnY: 1082, initState: 'sleep', facing: 1,  baseW: 85, speedMult: 0.88 }),
  Object.freeze({ id: 'roam_tux_2',    coat: 'tux',    spawnX: 1510, spawnY: 845,  initState: 'walk',  facing: -1, baseW: 89, speedMult: 1.04 })
]);

// ===== 순수 헬퍼 (단위 테스트 대상) =====

/** 마을 로컬 좌표(1800x1260)를 전체 월드 좌표(4840x3220)로 변환한다. */
export function villageLocalToWorld(lx, ly) {
  return {
    x: VILLAGE_X + (Number(lx) || 0),
    y: VILLAGE_Y + (Number(ly) || 0)
  };
}

/** 모색·포즈에 해당하는 신규 수채화 SVG 경로를 반환한다. */
export function resolveRoamCatSrc(coat = 'orange', pose = 'sit') {
  const c = ROAM_COATS.includes(coat) ? coat : 'orange';
  const p = ROAM_POSES.includes(pose) ? pose : 'sit';
  return `./assets/roam/cat-${c}-${p}.svg`;
}

/** 소품 종류에 해당하는 신규 수채화 SVG 경로를 반환한다. */
export function resolveRoamPropSrc(kind = 'tree') {
  const safe = String(kind || 'tree').replace(/[^a-z0-9-]/gi, '');
  return `./assets/roam/prop-${safe}.svg`;
}

/** 마을 로컬 좌표가 산책 가능 영역(경계 내부 · 40px 확장 건물/연못 외부)인지 판정한다. */
export function isVillageLocalWalkable(lx, ly, inflate = ROAM_OBSTACLE_INFLATE) {
  if (!Number.isFinite(lx) || !Number.isFinite(ly)) return false;
  if (lx < ROAM_LOCAL_BOUNDS.x1 || lx > ROAM_LOCAL_BOUNDS.x2) return false;
  if (ly < ROAM_LOCAL_BOUNDS.y1 || ly > ROAM_LOCAL_BOUNDS.y2) return false;
  const inf = Math.max(0, Number(inflate) || 0);
  for (let i = 0; i < ROAM_OBSTACLE_RECTS.length; i++) {
    const r = ROAM_OBSTACLE_RECTS[i];
    if (lx >= r.x1 - inf && lx <= r.x2 + inf && ly >= r.y1 - inf && ly <= r.y2 + inf) return false;
  }
  for (let i = 0; i < ROAM_OBSTACLE_CIRCLES.length; i++) {
    const c = ROAM_OBSTACLE_CIRCLES[i];
    const dx = lx - c.x;
    const dy = ly - c.y;
    const rr = c.r + inf;
    if (dx * dx + dy * dy < rr * rr) return false;
  }
  return true;
}

/** 로컬 좌표를 마을 산책 경계 안으로 클램프한다. */
export function clampToVillageLocal(lx, ly) {
  const x = Math.max(ROAM_LOCAL_BOUNDS.x1, Math.min(ROAM_LOCAL_BOUNDS.x2, Number(lx) || 0));
  const y = Math.max(ROAM_LOCAL_BOUNDS.y1, Math.min(ROAM_LOCAL_BOUNDS.y2, Number(ly) || 0));
  return { x, y };
}

function isLineWalkableLocal(x1, y1, x2, y2) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(1, Math.ceil(d / 20));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (!isVillageLocalWalkable(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return false;
  }
  return true;
}

/** 건물·연못을 피해 마을 전역을 가로지르는 경유지 경로를 계산한다. */
export function findVillageRoute(fromX, fromY, toX, toY) {
  const dest = clampToVillageLocal(toX, toY);
  if (isLineWalkableLocal(fromX, fromY, dest.x, dest.y)) {
    return [{ lx: dest.x, ly: dest.y }];
  }
  const nodes = [
    { lx: fromX, ly: fromY },
    ...ROAM_WAYPOINTS.map((w) => ({ lx: w.lx, ly: w.ly })),
    { lx: dest.x, ly: dest.y }
  ];
  const n = nodes.length;
  const startIdx = 0;
  const goalIdx = n - 1;
  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const used = new Uint8Array(n);
  dist[startIdx] = 0;

  for (let iter = 0; iter < n; iter++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!used[i] && dist[i] < best) {
        best = dist[i];
        u = i;
      }
    }
    if (u < 0 || u === goalIdx) break;
    used[u] = 1;
    for (let v = 0; v < n; v++) {
      if (used[v] || u === v) continue;
      const d = Math.hypot(nodes[v].lx - nodes[u].lx, nodes[v].ly - nodes[u].ly);
      if (d > 780) continue;
      if (!isLineWalkableLocal(nodes[u].lx, nodes[u].ly, nodes[v].lx, nodes[v].ly)) continue;
      const nd = dist[u] + d;
      if (nd < dist[v]) {
        dist[v] = nd;
        prev[v] = u;
      }
    }
  }

  let actualGoal = goalIdx;
  if (prev[actualGoal] === -1) {
    let bestD = Infinity;
    let bestIdx = -1;
    for (let i = 1; i < n - 1; i++) {
      if (prev[i] === -1) continue;
      const d = Math.hypot(nodes[i].lx - dest.x, nodes[i].ly - dest.y);
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) {
      return [{ lx: dest.x, ly: dest.y }];
    }
    actualGoal = bestIdx;
  }
  const out = [];
  for (let cur = actualGoal; cur !== startIdx && cur !== -1; cur = prev[cur]) {
    out.push({ lx: nodes[cur].lx, ly: nodes[cur].ly });
  }
  out.reverse();
  return out.length ? out : [{ lx: dest.x, ly: dest.y }];
}

/** 경로의 총 길이(px)를 계산한다. */
export function computeRouteLength(fromX, fromY, route) {
  if (!Array.isArray(route) || route.length === 0) return 0;
  let len = 0;
  let px = Number(fromX) || 0;
  let py = Number(fromY) || 0;
  for (let i = 0; i < route.length; i++) {
    const wp = route[i];
    if (!wp) continue;
    len += Math.hypot((Number(wp.lx) || 0) - px, (Number(wp.ly) || 0) - py);
    px = Number(wp.lx) || 0;
    py = Number(wp.ly) || 0;
  }
  return len;
}

/** 도착 보장을 위한 이동 타이머 = (경로 길이 / 속도) * 1.15 */
export function computeRoamTravelTimer(pathLength, speed) {
  const spd = Math.max(1, Number(speed) || ROAM_WALK_SPEED);
  const len = Math.max(0, Number(pathLength) || 0);
  return Math.max(0.8, (len / spd) * 1.15);
}

/** 카메라와 뷰포트로 월드 공간 가시 경계(컬링 박스)를 계산한다. */
export function computeRoamViewBounds(cam, vw, vh, margin = 200) {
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

/** 월드 좌표 (wx, wy) 가 가시 경계 안에 있는지 판정한다. */
export function isRoamInViewBounds(wx, wy, bounds, pad = 0) {
  if (!bounds) return true;
  if (!Number.isFinite(wx) || !Number.isFinite(wy)) return false;
  const p = Math.max(0, Number(pad) || 0);
  return wx >= bounds.minX - p && wx <= bounds.maxX + p && wy >= bounds.minY - p && wy <= bounds.maxY + p;
}

function pickRandomWalkableTarget(rand = Math.random) {
  for (let i = 0; i < 20; i++) {
    const lx = ROAM_LOCAL_BOUNDS.x1 + 24 + rand() * (ROAM_LOCAL_BOUNDS.x2 - ROAM_LOCAL_BOUNDS.x1 - 48);
    const ly = ROAM_LOCAL_BOUNDS.y1 + 24 + rand() * (ROAM_LOCAL_BOUNDS.y2 - ROAM_LOCAL_BOUNDS.y1 - 48);
    if (isVillageLocalWalkable(lx, ly)) return { lx: Math.round(lx), ly: Math.round(ly) };
  }
  const wp = ROAM_WAYPOINTS[Math.floor(rand() * ROAM_WAYPOINTS.length) % ROAM_WAYPOINTS.length];
  return { lx: wp.lx, ly: wp.ly };
}

/** 다음 행동(산책·달리기 도약·연못/벤치 앉기·나무 아래 낮잠·재개)을 선택한다.
 *  - 이동 타이머 = 경로 길이 / 속도 * 1.15 로 도착 보장
 *  - sit + sleep 비중이 전체 시간의 30-40% 가 되도록 휴식 빈도와 지속 시간을 조율한다. */
export function pickNextRoamBehavior(catState, rand = Math.random) {
  const r = typeof rand === 'function' ? rand : Math.random;
  const wasResting = catState.state === 'sit' || catState.state === 'sleep';
  const speedMult = (catState && Number.isFinite(catState.speedMult) && catState.speedMult > 0) ? catState.speedMult : 1;
  const roll = r();

  let mode = 'walk';
  let target;
  let arrivalAction = 'roam';
  let arrivalFacing = null;

  if (wasResting) {
    // 휴식에서 깨어났으면 walk 또는 run 이동 재개
    mode = roll < 0.28 ? 'run' : 'walk';
    const targetRoll = r();
    if (targetRoll < 0.30) {
      const spot = ROAM_SIT_SPOTS[Math.floor(r() * ROAM_SIT_SPOTS.length) % ROAM_SIT_SPOTS.length];
      target = { lx: spot.lx, ly: spot.ly };
      arrivalAction = 'sit';
      arrivalFacing = spot.facing;
    } else if (targetRoll < 0.54) {
      const spot = ROAM_SLEEP_SPOTS[Math.floor(r() * ROAM_SLEEP_SPOTS.length) % ROAM_SLEEP_SPOTS.length];
      target = { lx: spot.lx, ly: spot.ly };
      arrivalAction = 'sleep';
      arrivalFacing = spot.facing;
    } else {
      target = pickRandomWalkableTarget(r);
      arrivalAction = r() < 0.45 ? 'sit' : 'roam';
    }
  } else if (roll < 0.30) {
    target = pickRandomWalkableTarget(r);
    arrivalAction = r() < 0.60 ? 'sit' : 'roam';
  } else if (roll < 0.50) {
    mode = 'run';
    const wp = ROAM_WAYPOINTS[Math.floor(r() * ROAM_WAYPOINTS.length) % ROAM_WAYPOINTS.length];
    target = { lx: wp.lx, ly: wp.ly };
    arrivalAction = r() < 0.35 ? 'sit' : 'roam';
  } else if (roll < 0.78) {
    const spot = ROAM_SIT_SPOTS[Math.floor(r() * ROAM_SIT_SPOTS.length) % ROAM_SIT_SPOTS.length];
    target = { lx: spot.lx, ly: spot.ly };
    arrivalAction = 'sit';
    arrivalFacing = spot.facing;
  } else {
    const sleepSpot = ROAM_SLEEP_SPOTS[Math.floor(r() * ROAM_SLEEP_SPOTS.length) % ROAM_SLEEP_SPOTS.length];
    target = { lx: sleepSpot.lx, ly: sleepSpot.ly };
    arrivalAction = 'sleep';
    arrivalFacing = sleepSpot.facing;
  }

  const route = findVillageRoute(catState.lx, catState.ly, target.lx, target.ly);
  const pathLen = computeRouteLength(catState.lx, catState.ly, route);
  const paceMult = 0.85 + r() * 0.33; // 0.85 ~ 1.18 걸음마다 달라지는 생동감 속도
  const speed = (mode === 'run' ? ROAM_RUN_SPEED : ROAM_WALK_SPEED) * speedMult * paceMult;

  return {
    state: mode,
    route,
    arrivalAction,
    arrivalFacing,
    paceMult,
    timer: computeRoamTravelTimer(pathLen, speed)
  };
}

function nextRestDuration(state, r) {
  return state === 'sleep' ? (10.0 + r() * 7.5) : (6.5 + r() * 5.0);
}

function pickSitSubAction(r) {
  const roll = r();
  if (roll < 0.48) return 'groom';
  if (roll < 0.72) return 'look';
  return 'none';
}

function pickNearbyDetourTarget(lx, ly, rand = Math.random) {
  const r = typeof rand === 'function' ? rand : Math.random;
  for (let i = 0; i < 12; i++) {
    const ang = r() * Math.PI * 2;
    const dist = 120 + r() * 210;
    const nx = Math.round(lx + Math.cos(ang) * dist);
    const ny = Math.round(ly + Math.sin(ang) * dist);
    if (isVillageLocalWalkable(nx, ny)) return { lx: nx, ly: ny };
  }
  return pickRandomWalkableTarget(r);
}

/** 고양이 개체별 상태 머신 초기 상태를 생성한다. */
export function createRoamCatState(spec, rand = Math.random) {
  const r = typeof rand === 'function' ? rand : Math.random;
  const phase = hashPhase(spec.id);
  const initState = ROAM_STATES.includes(spec.initState) ? spec.initState : 'walk';
  const facing = spec.facing < 0 ? -1 : 1;
  const st = {
    id: spec.id,
    coat: spec.coat || 'orange',
    lx: spec.spawnX,
    ly: spec.spawnY,
    facing,
    flipScale: initState === 'sit' ? 1 : facing,
    vx: 0,
    vy: 0,
    state: initState,
    subAction: initState === 'sit' ? pickSitSubAction(r) : 'none',
    baseW: spec.baseW || ROAM_CAT_BASE_W,
    speedMult: spec.speedMult || 1,
    paceMult: 1,
    phase,
    timer: initState === 'sleep' ? (10.0 + r() * 7.5) : (initState === 'sit' ? (6.5 + r() * 5.0) : 4.0),
    route: [],
    arrivalAction: 'roam',
    arrivalFacing: null,
    dashCooldown: 4.5 + r() * 7.5,
    dashRemaining: 0,
    detourCooldown: 5.5 + r() * 8.5,
    lookTimer: 1.8 + r() * 2.4,
    pairId: null,
    pairTimer: 0,
    pairCooldown: 6.0 + r() * 10.0,
    pairRerouteTimer: 0,
    landingTrigger: 0,
    landingStrength: 0.7
  };
  if (initState === 'walk' || initState === 'run') {
    const target = pickRandomWalkableTarget(r);
    st.route = findVillageRoute(st.lx, st.ly, target.lx, target.ly);
    const speed = (initState === 'run' ? ROAM_RUN_SPEED : ROAM_WALK_SPEED) * st.speedMult;
    st.timer = computeRoamTravelTimer(computeRouteLength(st.lx, st.ly, st.route), speed);
  }
  return st;
}

function applyBehaviorToState(st, next) {
  const prev = st.state;
  st.state = next.state;
  st.route = Array.isArray(next.route) ? next.route : [];
  st.arrivalAction = next.arrivalAction || 'roam';
  st.arrivalFacing = next.arrivalFacing != null ? next.arrivalFacing : null;
  st.paceMult = Number.isFinite(next.paceMult) && next.paceMult > 0 ? next.paceMult : 1;
  st.timer = next.timer;
  st.dashRemaining = 0;
  if (st.state === 'walk' || st.state === 'run') {
    if (!st.pairId) st.subAction = 'none';
  }
  if (prev === 'run' && st.state !== 'run') {
    st.landingTrigger = (st.landingTrigger || 0) + 1;
    st.landingStrength = 1.0;
  }
}

/** 고양이 상태 머신을 dt(초) 만큼 전진시킨다. */
export function stepRoamCatState(catState, dt, rand = Math.random) {
  const stepDt = Math.max(0, Math.min(0.25, Number(dt) || 0));
  const r = typeof rand === 'function' ? rand : Math.random;
  const st = catState;
  if (!st) return st;

  if (!Number.isFinite(st.flipScale)) {
    st.flipScale = st.state === 'sit' ? 1 : (st.facing < 0 ? -1 : 1);
  }
  if (!Number.isFinite(st.paceMult) || st.paceMult <= 0) st.paceMult = 1;
  if (typeof st.subAction !== 'string') st.subAction = 'none';
  if (!Number.isFinite(st.dashCooldown)) st.dashCooldown = 6.0;
  if (!Number.isFinite(st.dashRemaining)) st.dashRemaining = 0;
  if (!Number.isFinite(st.detourCooldown)) st.detourCooldown = 7.0;
  if (!Number.isFinite(st.lookTimer)) st.lookTimer = 2.2;

  if (st.dashCooldown > 0) st.dashCooldown = Math.max(0, st.dashCooldown - stepDt);
  if (st.detourCooldown > 0) st.detourCooldown = Math.max(0, st.detourCooldown - stepDt);

  if (st.state === 'sit' || st.state === 'sleep') {
    st.vx = 0;
    st.vy = 0;
    const targetFlip = (st.state === 'sit' && st.subAction !== 'play') ? 1 : (st.facing < 0 ? -1 : 1);
    st.flipScale += (targetFlip - st.flipScale) * (1 - Math.exp(-stepDt * 15));
    if (Math.abs(targetFlip - st.flipScale) < 0.01) st.flipScale = targetFlip;
    if (st.state === 'sit' && !st.pairId) {
      st.lookTimer -= stepDt;
      if (st.lookTimer <= 0) {
        st.lookTimer = 2.0 + r() * 2.8;
        if (st.subAction === 'look') {
          st.facing = st.facing < 0 ? 1 : -1;
          if (r() < 0.45) st.subAction = 'groom';
        } else if (st.subAction === 'none' && r() < 0.35) {
          st.subAction = 'groom';
        } else if (st.subAction === 'groom' && r() < 0.28) {
          st.subAction = 'look';
        }
      }
    }
    st.timer -= stepDt;
    if (st.timer <= 0 && !st.pairId) {
      st.subAction = 'none';
      applyBehaviorToState(st, pickNextRoamBehavior(st, r));
    }
    return st;
  }

  // 돌발 우다다/대시 버스트 종료 처리 → 자연스럽게 걷기로 감속 + 착지 스쿼시
  if (st.state === 'run' && st.dashRemaining > 0 && !st.pairId) {
    st.dashRemaining = Math.max(0, st.dashRemaining - stepDt);
    if (st.dashRemaining <= 0) {
      st.state = 'walk';
      st.paceMult = 0.9 + r() * 0.22;
      st.landingTrigger = (st.landingTrigger || 0) + 1;
      st.landingStrength = 0.95;
      const remLen = computeRouteLength(st.lx, st.ly, st.route);
      if (remLen > 12) {
        st.timer = computeRoamTravelTimer(remLen, ROAM_WALK_SPEED * (st.speedMult || 1) * st.paceMult);
      }
    }
  }

  // walk 또는 run 이동
  if (!Array.isArray(st.route) || st.route.length === 0) {
    const wasRun = st.state === 'run';
    st.vx = 0;
    st.vy = 0;
    if (st.arrivalAction === 'sit' || st.arrivalAction === 'sleep') {
      st.state = st.arrivalAction;
      st.subAction = st.state === 'sit' ? pickSitSubAction(r) : 'none';
      if (st.arrivalFacing != null) st.facing = st.arrivalFacing < 0 ? -1 : 1;
      st.arrivalAction = 'roam';
      st.arrivalFacing = null;
      st.dashRemaining = 0;
      st.landingTrigger = (st.landingTrigger || 0) + 1;
      st.landingStrength = wasRun ? 1.0 : 0.6;
      st.timer = nextRestDuration(st.state, r);
    } else if (!st.pairId) {
      applyBehaviorToState(st, pickNextRoamBehavior(st, r));
    }
    return st;
  }

  const wp = st.route[0];
  const dx = wp.lx - st.lx;
  const dy = wp.ly - st.ly;
  const dist = Math.hypot(dx, dy);

  // 걷는 중 가끔 돌발 대시 버스트 또는 호기심 방향 전환
  if (st.state === 'walk' && !st.pairId) {
    if (st.dashCooldown <= 0 && dist > 115) {
      st.dashCooldown = 9.0 + r() * 11.0;
      if (r() < 0.22) {
        st.state = 'run';
        st.dashRemaining = 1.2 + r() * 1.4;
        st.paceMult = ROAM_DASH_SPEED_MULT;
      }
    } else if (st.detourCooldown <= 0 && st.arrivalAction === 'roam') {
      st.detourCooldown = 9.5 + r() * 11.5;
      if (r() < 0.16) {
        const detour = pickNearbyDetourTarget(st.lx, st.ly, r);
        st.route = findVillageRoute(st.lx, st.ly, detour.lx, detour.ly);
        const speed = ROAM_WALK_SPEED * (st.speedMult || 1) * st.paceMult;
        st.timer = computeRoamTravelTimer(computeRouteLength(st.lx, st.ly, st.route), speed);
      }
    }
  }

  if (Math.abs(dx) > 1.5) {
    st.facing = dx >= 0 ? 1 : -1;
  }

  // flipScale 이 0 근처를 통과하는 회전 구간에서는 속도를 |flipScale| 로 감속해 제자리 회전처럼 자연스럽게 처리
  const targetFlip = st.facing < 0 ? -1 : 1;
  st.flipScale += (targetFlip - st.flipScale) * (1 - Math.exp(-stepDt * 15));
  if (Math.abs(targetFlip - st.flipScale) < 0.01) st.flipScale = targetFlip;
  const flipSpeedEase = Math.max(0.05, Math.min(1, Math.abs(st.flipScale)));

  const baseSpeed = st.state === 'run' ? ROAM_RUN_SPEED : ROAM_WALK_SPEED;
  const stepDist = baseSpeed * (st.speedMult || 1) * st.paceMult * flipSpeedEase * stepDt;
  st.timer -= stepDt * flipSpeedEase;

  if (dist > 0.001) {
    st.vx = dx / dist;
    st.vy = dy / dist;
  } else {
    st.vx = 0;
    st.vy = 0;
  }

  if (dist <= Math.max(4, stepDist)) {
    st.lx = wp.lx;
    st.ly = wp.ly;
    st.route.shift();
    if (st.route.length === 0) {
      const wasRun = st.state === 'run';
      st.vx = 0;
      st.vy = 0;
      if (st.arrivalAction === 'sit' || st.arrivalAction === 'sleep') {
        st.state = st.arrivalAction;
        st.subAction = st.state === 'sit' ? pickSitSubAction(r) : 'none';
        if (st.arrivalFacing != null) st.facing = st.arrivalFacing < 0 ? -1 : 1;
        st.arrivalAction = 'roam';
        st.arrivalFacing = null;
        st.dashRemaining = 0;
        st.landingTrigger = (st.landingTrigger || 0) + 1;
        st.landingStrength = wasRun ? 1.0 : 0.6;
        st.timer = nextRestDuration(st.state, r);
      } else if (!st.pairId) {
        applyBehaviorToState(st, pickNextRoamBehavior(st, r));
      }
    }
  } else {
    st.lx += (dx / dist) * stepDist;
    st.ly += (dy / dist) * stepDist;
    if (st.timer <= 0 && !st.pairId) {
      applyBehaviorToState(st, pickNextRoamBehavior(st, r));
    }
  }

  return st;
}

/** 2마리 짝짓기 술래잡기(chase/flee) · 장난치기(play) 코디네이터 (순수 상태 갱신) */
export function stepRoamCatPairs(catStates, dt, rand = Math.random) {
  if (!Array.isArray(catStates) || catStates.length < 2) return 0;
  const stepDt = Math.max(0, Math.min(0.25, Number(dt) || 0));
  const r = typeof rand === 'function' ? rand : Math.random;
  const byId = new Map();
  for (let i = 0; i < catStates.length; i++) {
    const c = catStates[i];
    if (!c) continue;
    byId.set(c.id, c);
    if (!Number.isFinite(c.pairCooldown)) c.pairCooldown = 6;
    if (c.pairCooldown > 0 && !c.pairId) c.pairCooldown = Math.max(0, c.pairCooldown - stepDt);
  }

  let activePairLinks = 0;
  const processed = new Set();

  // 1) 진행 중인 페어 갱신 및 종료
  for (let i = 0; i < catStates.length; i++) {
    const a = catStates[i];
    if (!a || !a.pairId || processed.has(a.id)) continue;
    const b = byId.get(a.pairId);
    if (!b || b.pairId !== a.id || a.state === 'sleep' || b.state === 'sleep') {
      a.pairId = null;
      a.subAction = 'none';
      a.pairTimer = 0;
      continue;
    }
    processed.add(a.id);
    processed.add(b.id);
    a.pairTimer = (Number(a.pairTimer) || 0) - stepDt;
    b.pairTimer = a.pairTimer;

    if (a.pairTimer <= 0) {
      const wasChase = a.subAction === 'chase' || a.subAction === 'flee';
      for (const c of [a, b]) {
        c.pairId = null;
        c.pairTimer = 0;
        c.pairCooldown = 13.0 + r() * 10.0;
        c.landingTrigger = (c.landingTrigger || 0) + 1;
        c.landingStrength = wasChase ? 1.0 : 0.8;
        if (r() < 0.48) {
          c.state = 'sit';
          c.subAction = pickSitSubAction(r);
          c.route = [];
          c.vx = 0;
          c.vy = 0;
          c.timer = 4.5 + r() * 4.0;
        } else {
          c.subAction = 'none';
          applyBehaviorToState(c, pickNextRoamBehavior(c, r));
        }
      }
      continue;
    }

    activePairLinks += 1;

    if (a.subAction === 'play' && b.subAction === 'play') {
      // 서로 마주 보며 장난치기 점프
      const dx = b.lx - a.lx;
      if (Math.abs(dx) > 2) {
        a.facing = dx >= 0 ? 1 : -1;
        b.facing = -a.facing;
      }
      a.state = 'sit';
      b.state = 'sit';
      a.timer = Math.max(a.timer, 0.5);
      b.timer = Math.max(b.timer, 0.5);
    } else if (a.subAction === 'chase' || b.subAction === 'chase') {
      const chaser = a.subAction === 'chase' ? a : b;
      const runner = chaser === a ? b : a;
      // 도망가는 고양이가 경로 끝에 다다르면 새 원거리 웨이포인트 선택
      if (!runner.route || runner.route.length === 0) {
        const nextWp = ROAM_WAYPOINTS[Math.floor(r() * ROAM_WAYPOINTS.length) % ROAM_WAYPOINTS.length];
        runner.route = findVillageRoute(runner.lx, runner.ly, nextWp.lx, nextWp.ly);
        runner.timer = computeRoamTravelTimer(computeRouteLength(runner.lx, runner.ly, runner.route), ROAM_RUN_SPEED * (runner.speedMult || 1));
      }
      runner.state = 'run';
      chaser.state = 'run';
      chaser.pairRerouteTimer = (Number(chaser.pairRerouteTimer) || 0) - stepDt;
      const dist = Math.hypot(runner.lx - chaser.lx, runner.ly - chaser.ly);
      if (chaser.pairRerouteTimer <= 0 || !chaser.route || chaser.route.length === 0) {
        chaser.pairRerouteTimer = 0.42;
        if (dist > 54) {
          const backX = runner.lx - (runner.vx || 0) * 44;
          const backY = runner.ly - (runner.vy || 0) * 44;
          const dest = isVillageLocalWalkable(backX, backY) ? { lx: backX, ly: backY } : { lx: runner.lx, ly: runner.ly };
          chaser.route = findVillageRoute(chaser.lx, chaser.ly, dest.lx, dest.ly);
          chaser.timer = Math.max(1.5, chaser.pairTimer + 0.5);
        }
      }
    }
  }

  // 2) 새로운 술래잡기/장난 페어 가끔 생성 (동시 최대 2쌍으로 차분하게 유지)
  if (activePairLinks < 2 && stepDt > 0) {
    const chance = Math.min(0.45, stepDt * 0.42);
    if (r() < chance) {
      const eligible = catStates.filter((c) => c && !c.pairId && c.state !== 'sleep' && (c.pairCooldown || 0) <= 0);
      for (let i = 0; i < eligible.length && activePairLinks < 2; i++) {
        const a = eligible[i];
        if (a.pairId) continue;
        for (let j = i + 1; j < eligible.length; j++) {
          const b = eligible[j];
          if (b.pairId) continue;
          const dist = Math.hypot(b.lx - a.lx, b.ly - a.ly);
          if (dist < 52 || dist > 360) continue;
          const doPlay = dist <= 185 && r() < 0.52;
          const dur = doPlay ? (2.4 + r() * 1.6) : (2.8 + r() * 2.0);
          a.pairId = b.id;
          b.pairId = a.id;
          a.pairTimer = dur;
          b.pairTimer = dur;
          if (doPlay) {
            a.state = 'sit';
            b.state = 'sit';
            a.subAction = 'play';
            b.subAction = 'play';
            a.route = [];
            b.route = [];
            a.vx = 0; a.vy = 0;
            b.vx = 0; b.vy = 0;
            a.facing = (b.lx - a.lx) >= 0 ? 1 : -1;
            b.facing = -a.facing;
            a.timer = dur + 0.5;
            b.timer = dur + 0.5;
          } else {
            const runner = r() < 0.5 ? a : b;
            const chaser = runner === a ? b : a;
            runner.subAction = 'flee';
            chaser.subAction = 'chase';
            runner.state = 'run';
            chaser.state = 'run';
            runner.paceMult = 1.08 + r() * 0.12;
            chaser.paceMult = 1.12 + r() * 0.12;
            runner.arrivalAction = 'roam';
            chaser.arrivalAction = 'roam';
            const wp = ROAM_WAYPOINTS[Math.floor(r() * ROAM_WAYPOINTS.length) % ROAM_WAYPOINTS.length];
            runner.route = findVillageRoute(runner.lx, runner.ly, wp.lx, wp.ly);
            chaser.route = findVillageRoute(chaser.lx, chaser.ly, runner.lx, runner.ly);
            runner.timer = dur + 1.0;
            chaser.timer = dur + 1.0;
            chaser.pairRerouteTimer = 0.35;
          }
          activePairLinks += 1;
          break;
        }
      }
    }
  }

  return activePairLinks;
}

/** 150ms 포즈 크로스페이드 알파(현재 포즈, 이전 포즈, 활성 여부)를 계산한다. */
export function computePoseCrossfadeAlphas(elapsed, duration = ROAM_POSE_CROSSFADE_S) {
  const dur = Math.max(0.01, Number(duration) || ROAM_POSE_CROSSFADE_S);
  const el = Math.max(0, Number(elapsed) || 0);
  const k = Math.min(1, el / dur);
  return {
    currentAlpha: k,
    prevAlpha: 1 - k,
    active: k < 1
  };
}

/** 착지 순간 스쿼시·스트레치(압착 후 탄성 복귀)를 계산한다. */
export function computeLandingSquash(elapsed, duration = ROAM_LANDING_SQUASH_S, strength = 1) {
  const dur = Math.max(0.05, Number(duration) || ROAM_LANDING_SQUASH_S);
  const el = Number(elapsed);
  const str = Math.max(0, Math.min(1.4, Number(strength) || 0));
  if (!Number.isFinite(el) || el < 0 || el >= dur || str <= 0) {
    return { active: false, scaleX: 1, scaleY: 1, shadowBoost: 1 };
  }
  const u = el / dur;
  // 초반 빠른 압착(+) 후 부드러운 1회 리바운드(−)
  const damp = Math.exp(-u * 4.2);
  const wave = Math.sin(u * Math.PI * 1.65) * damp;
  const amp = 0.11 * str;
  return {
    active: true,
    scaleX: 1 + amp * wave,
    scaleY: 1 - amp * 0.92 * wave,
    shadowBoost: 1 + Math.max(0, wave) * 0.16 * str
  };
}

/** 앉아서 그루밍(세수·털 고르기) 리듬 모션을 계산한다. */
export function computeGroomMotion(t, phase = 0) {
  const time = Number(t) || 0;
  const ph = Number(phase) || 0;
  // 2~3회 핥고 잠깐 멈추는 리듬
  const bout = Math.max(0, Math.sin(time * 0.85 + ph));
  const lick = Math.sin(time * 5.2 + ph * 1.7) * bout;
  return {
    scaleX: 1 + 0.016 * lick,
    scaleY: 1 - 0.022 * Math.abs(lick),
    tiltDeg: 3.1 * lick,
    bobY: -0.9 * Math.abs(lick)
  };
}

/** 두 고양이가 마주 보며 장난치는 통통 뜀 모션을 계산한다. */
export function computePlayHopMotion(t, phase = 0, facing = 1) {
  const time = Number(t) || 0;
  const ph = Number(phase) || 0;
  const dir = facing < 0 ? -1 : 1;
  const cyc = Math.sin(time * 4.4 + ph);
  const arc = Math.max(0, cyc);
  const squash = Math.max(0, -cyc);
  return {
    hopY: -7.2 * arc * arc,
    scaleX: 1 - 0.055 * arc + 0.065 * squash,
    scaleY: 1 + 0.065 * arc - 0.058 * squash,
    tiltDeg: dir * (5.2 * arc - 2.4 * squash)
  };
}

/** 고양이 절차적 모션(숨쉬기·스쿼시·걷기 홉/바디롤·강화된 달리기 갤럽·착지 스쿼시·그루밍·장난·꼬리/귀 살랑임·진행방향 틸트·방향 플립·접지 그림자)을 계산한다. */
export function computeRoamCatMotion(catState, motionRt, dt, t) {
  const stepDt = Math.max(0.0005, Math.min(0.05, Number(dt) || 0.0167));
  const time = Number(t) || 0;
  const phase = Number(catState.phase) || 0;
  const state = catState.state || 'sit';
  const subAction = catState.subAction || 'none';
  const isRun = state === 'run';
  const isWalk = state === 'walk';
  const isSleep = state === 'sleep';
  const isPlay = state === 'sit' && subAction === 'play';
  const isGroom = state === 'sit' && subAction === 'groom';
  const facing = catState.facing < 0 ? -1 : 1;

  const targetMove = isRun ? 1.7 : (isWalk ? 1.0 : 0);
  motionRt.move += (targetMove - motionRt.move) * (1 - Math.exp(-stepDt * 5.5));
  if (Math.abs(targetMove - motionRt.move) < 0.0015) motionRt.move = targetMove;
  const mNorm = Math.min(1, Math.max(0, motionRt.move));

  if (motionRt.move > 0.02) {
    const pace = Number.isFinite(catState.paceMult) && catState.paceMult > 0 ? catState.paceMult : 1;
    const hz = (motionRt.move > 1.25 ? CAT_MOTION_TUNING.runStrideHz : CAT_MOTION_TUNING.walkStrideHz) * (0.85 + 0.15 * pace);
    motionRt.stride += stepDt * hz * Math.PI * 2 * (0.3 + 0.7 * mNorm);
  }

  // sit 은 정면 포즈(장난치기 제외)라 플립을 중립(1) 쪽으로 두고, walk/run/play 는 catState.flipScale 과 동기화
  const targetFlip = (state === 'sit' && !isPlay) ? 1 : facing;
  if (Number.isFinite(catState.flipScale)) {
    motionRt.flipScale = catState.flipScale;
  } else {
    motionRt.flipScale += (targetFlip - motionRt.flipScale) * (1 - Math.exp(-stepDt * 15));
    if (Math.abs(targetFlip - motionRt.flipScale) < 0.01) motionRt.flipScale = targetFlip;
  }

  // 착지 스쿼시·스트레치 타이머 갱신 (상태 전환 착지 + 달리기 갤럽 착지 순간 감지)
  const triggerSeq = Number(catState.landingTrigger) || 0;
  if (!Number.isFinite(motionRt.lastLandingTrigger)) motionRt.lastLandingTrigger = triggerSeq;
  if (!Number.isFinite(motionRt.landingElapsed)) motionRt.landingElapsed = ROAM_LANDING_SQUASH_S;
  if (!Number.isFinite(motionRt.landingStrength)) motionRt.landingStrength = 0;
  if (triggerSeq !== motionRt.lastLandingTrigger) {
    motionRt.lastLandingTrigger = triggerSeq;
    motionRt.landingElapsed = 0;
    motionRt.landingStrength = Math.max(0.55, Number(catState.landingStrength) || 0.85);
  }
  const gallop = isRun ? computeGallop(motionRt.stride, motionRt.move) : null;
  const curArc = isRun ? Math.max(0, Math.sin(motionRt.stride)) : 0;
  if (Number.isFinite(motionRt.prevGallopArc) && motionRt.prevGallopArc > 0.25 && curArc <= 0.08 && isRun) {
    motionRt.landingElapsed = 0;
    motionRt.landingStrength = 0.78;
  }
  motionRt.prevGallopArc = curArc;
  if (motionRt.landingElapsed < ROAM_LANDING_SQUASH_S) {
    motionRt.landingElapsed = Math.min(ROAM_LANDING_SQUASH_S, motionRt.landingElapsed + stepDt);
  }
  const landSq = computeLandingSquash(motionRt.landingElapsed, ROAM_LANDING_SQUASH_S, motionRt.landingStrength);

  // 정지·산책 중 주기적 귀 쫑긋(ear twitch) 절차 모션
  if (!Number.isFinite(motionRt.earCount)) motionRt.earCount = 0;
  if (!Number.isFinite(motionRt.earTimer)) motionRt.earTimer = nextEarTwitchDelay(phase, 0) * 0.5;
  if (!Number.isFinite(motionRt.earElapsed)) motionRt.earElapsed = 1;
  if (!isSleep && !isRun) {
    if (motionRt.earElapsed < 0.34) {
      motionRt.earElapsed += stepDt;
    } else {
      motionRt.earTimer -= stepDt;
      if (motionRt.earTimer <= 0) {
        motionRt.earElapsed = 0;
        motionRt.earCount += 1;
        motionRt.earTimer = nextEarTwitchDelay(phase, motionRt.earCount);
      }
    }
  } else {
    motionRt.earElapsed = 1;
  }
  const ear = computeEarTwitch(motionRt.earElapsed, 0.34);

  const breath = computeBreathing(time, phase, isSleep ? 'sleep' : 'idle');
  const breathDamp = 1 - mNorm;
  const breathSx = 1 + (breath.scaleX - 1) * breathDamp;
  const breathSy = 1 + (breath.scaleY - 1) * breathDamp;
  const sq = computeSquashStretch(motionRt.stride, mNorm, isRun ? 'run' : 'walk');
  const walkSync = isWalk ? computeWalkBounceSync(motionRt.stride, mNorm) : { bounceY: 0, scaleX: 1, scaleY: 1 };
  const tailSway = computeTailSway(time, phase, isSleep ? 'sleep' : (isRun ? 'run' : (isWalk ? 'walk' : 'idle')));
  const tailBoost = isWalk ? 1.0 : 1.55; // 앉기·대기 시 꼬리 살랑임 강조, 걷기 홉/바디롤 범위는 유지

  const groom = isGroom ? computeGroomMotion(time, phase) : { scaleX: 1, scaleY: 1, tiltDeg: 0, bobY: 0 };
  const playHop = isPlay ? computePlayHopMotion(time, phase, facing) : { hopY: 0, scaleX: 1, scaleY: 1, tiltDeg: 0 };

  // 걷기 5~6px 홉 + 좌우 발구름 바디 롤
  const walkStep = Math.abs(Math.sin(motionRt.stride));
  const walkExtraHop = isWalk ? (-2.6 * walkStep * mNorm) : 0;
  const walkBodyRoll = isWalk ? (Math.sin(motionRt.stride) * 2.4 * mNorm * facing) : 0;

  // 세로 이동 시 게걸음(crab-walk) 느낌을 줄이기 위해 이동 수직 성분(vy) 쪽으로 코끝 틸트
  const vy = Number.isFinite(catState.vy) ? Math.max(-1, Math.min(1, catState.vy)) : 0;
  const dirTiltTarget = (isWalk || isRun) ? (vy * facing * 11.0 * mNorm) : 0;
  if (!Number.isFinite(motionRt.dirTilt)) motionRt.dirTilt = 0;
  motionRt.dirTilt += (dirTiltTarget - motionRt.dirTilt) * (1 - Math.exp(-stepDt * 7.0));

  const tiltTarget = computeTilt(mNorm, facing, isRun ? 'run' : 'walk');
  motionRt.tilt += (tiltTarget - motionRt.tilt) * (1 - Math.exp(-stepDt * 4.5));

  // 달리기 갤럽 강화 (아크 도약 + 척추 신축 + 피칭 진동)
  const gallopArcY = gallop ? gallop.arcY * 1.45 : 0;
  const gallopSx = gallop ? (1 + (gallop.scaleX - 1) * 1.6) : 1;
  const gallopSy = gallop ? (1 + (gallop.scaleY - 1) * 1.6) : 1;
  const gallopTilt = gallop ? (gallop.tiltOsc * 1.55 * facing) : 0;

  const sx = breathSx * sq.scaleX * walkSync.scaleX * gallopSx * landSq.scaleX * ear.scaleX * groom.scaleX * playHop.scaleX;
  const sy = breathSy * sq.scaleY * walkSync.scaleY * gallopSy * landSq.scaleY * ear.scaleY * groom.scaleY * playHop.scaleY;
  const hopY = sq.hopY + walkSync.bounceY + walkExtraHop + tailSway.bobY + gallopArcY + groom.bobY + playHop.hopY;
  const tiltDeg = motionRt.tilt + motionRt.dirTilt + walkBodyRoll + tailSway.tiltDeg * tailBoost + gallopTilt + ear.tiltDeg + groom.tiltDeg + playHop.tiltDeg;

  const maxHop = isRun ? (CAT_MOTION_TUNING.runHop + 8.5) : (isPlay ? 8.0 : (isWalk ? (CAT_MOTION_TUNING.walkHop + 3.2) : 1));
  const sh = computeContactShadow(hopY, Math.max(1, maxHop), sx);
  const shLand = landSq.shadowBoost || 1;

  return {
    stride: motionRt.stride,
    flipScale: motionRt.flipScale,
    scaleX: sx,
    scaleY: sy,
    hopY,
    tiltDeg,
    landingActive: landSq.active,
    earActive: ear.active,
    shadowOffsetX: sh.offsetX,
    shadowOffsetY: sh.offsetY,
    shadowScaleX: sh.scaleX * shLand,
    shadowScaleY: sh.scaleY * (1 + (shLand - 1) * 0.6),
    shadowOpacity: Math.min(1, sh.opacity * (1 + (shLand - 1) * 0.25))
  };
}

/** 고양이의 월드 좌표·y-깊이 스케일·y-정렬 zIndex·접지 그림자 배치를 계산한다. */
export function computeRoamCatLayout(catState, motion) {
  const world = villageLocalToWorld(catState.lx, catState.ly);
  const baseW = (catState && Number.isFinite(catState.baseW) && catState.baseW > 0) ? catState.baseW : ROAM_CAT_BASE_W;
  const depth = computeDepthScale(catState.ly, ROAM_LOCAL_BOUNDS.y1, ROAM_LOCAL_BOUNDS.y2, 0.82, 1.10);
  const flipScale = (motion && Number.isFinite(motion.flipScale)) ? motion.flipScale : (catState.facing < 0 ? -1 : 1);
  const sx = (motion && Number.isFinite(motion.scaleX)) ? motion.scaleX : 1;
  const sy = (motion && Number.isFinite(motion.scaleY)) ? motion.scaleY : 1;
  const hopY = (motion && Number.isFinite(motion.hopY)) ? motion.hopY : 0;
  const tiltDeg = (motion && Number.isFinite(motion.tiltDeg)) ? motion.tiltDeg : 0;
  const shOffX = (motion && Number.isFinite(motion.shadowOffsetX)) ? motion.shadowOffsetX : 0;
  const shOffY = (motion && Number.isFinite(motion.shadowOffsetY)) ? motion.shadowOffsetY : 0;
  const shSx = (motion && Number.isFinite(motion.shadowScaleX)) ? motion.shadowScaleX : 1;
  const shSy = (motion && Number.isFinite(motion.shadowScaleY)) ? motion.shadowScaleY : 1;
  const shAlpha = (motion && Number.isFinite(motion.shadowOpacity)) ? motion.shadowOpacity : 0.9;

  return {
    x: world.x,
    y: world.y,
    zIndex: Math.round(world.y),
    baseW,
    depth,
    bodyX: 0,
    bodyY: hopY * depth,
    bodyScaleX: sx * depth * flipScale,
    bodyScaleY: sy * depth,
    bodyRotation: tiltDeg * (Math.PI / 180),
    shadow: {
      x: shOffX * depth,
      y: shOffY * depth,
      w: 0.74 * baseW * depth * shSx,
      h: 0.17 * baseW * depth * shSy,
      alpha: Math.max(0, Math.min(1, shAlpha))
    }
  };
}

/** 나무·덤불 소품의 부드러운 바람 흔들림(sway · 돌풍 엔벨로프 포함)을 계산한다. */
export function computePropSway(t, phase = 0, kind = 'tree') {
  if (kind !== 'tree' && kind !== 'bush') {
    return { rotation: 0, scaleX: 1, scaleY: 1 };
  }
  const time = Number(t) || 0;
  const ph = Number(phase) || 0;
  const gust = 0.78 + 0.32 * Math.sin(time * 0.42 + ph * 0.7);
  const amp = (kind === 'tree' ? 0.028 : 0.036) * gust;
  const wave = Math.sin(time * 1.18 + ph) * amp + Math.sin(time * 2.25 + ph * 1.35) * (amp * 0.34);
  const breeze = Math.sin(time * 1.48 + ph) * 0.015 * gust;
  return {
    rotation: wave,
    scaleX: 1 + breeze,
    scaleY: 1 - breeze * 0.45
  };
}

/** 연못 수면 소품의 미세 물결 호흡(shimmer)을 계산한다. */
export function computePondShimmer(t, phase = 0, fxActive = true) {
  if (!fxActive) return { scaleX: 1, scaleY: 1 };
  const time = Number(t) || 0;
  const ph = Number(phase) || 0;
  const ripple = Math.sin(time * 1.35 + ph) * 0.008;
  return {
    scaleX: 1 + ripple,
    scaleY: 1 - ripple * 0.7
  };
}

function lanternStyleForMood(t, phase, mood) {
  if (mood !== 'sunset' && mood !== 'night') {
    return { alpha: 0, scale: 1, tint: 0xffcf73 };
  }
  const time = Number(t) || 0;
  const ph = Number(phase) || 0;
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + ph);
  const flicker = 0.5 + 0.5 * Math.sin(time * 5.7 + ph * 1.7);
  if (mood === 'night') {
    return {
      alpha: 0.42 + 0.12 * pulse + 0.03 * flicker,
      scale: 1.0 + 0.08 * pulse,
      tint: 0xffc864
    };
  }
  // sunset (황혼)
  return {
    alpha: 0.24 + 0.08 * pulse + 0.02 * flicker,
    scale: 0.94 + 0.06 * pulse,
    tint: 0xffd384
  };
}

/** 가로등 국소 빛(황혼·밤 전용, 낮에는 0, 베일 없음)을 계산한다. */
export function computeRoamLanternGlow(t, phase = 0, mood = 'day', moodBlend = null, fxActive = true) {
  if (!fxActive) {
    return { visible: false, alpha: 0, scale: 1, tint: 0xffcf73 };
  }
  let alpha = 0;
  let scale = 1;
  let tint = 0xffcf73;
  if (moodBlend && moodBlend.t < 1 && moodBlend.from && moodBlend.to && moodBlend.from !== moodBlend.to) {
    const a = lanternStyleForMood(t, phase, moodBlend.from);
    const b = lanternStyleForMood(t, phase, moodBlend.to);
    const k = Math.max(0, Math.min(1, Number(moodBlend.t) || 0));
    alpha = a.alpha + (b.alpha - a.alpha) * k;
    scale = a.scale + (b.scale - a.scale) * k;
    tint = b.alpha >= a.alpha ? b.tint : a.tint;
  } else {
    const st = lanternStyleForMood(t, phase, mood);
    alpha = st.alpha;
    scale = st.scale;
    tint = st.tint;
  }
  alpha = Math.max(0, Math.min(0.60, alpha));
  return {
    visible: alpha > 0.005,
    alpha,
    scale,
    tint
  };
}

function lerpHex(c1, c2, k) {
  const t = Math.max(0, Math.min(1, Number(k) || 0));
  const r1 = (c1 >> 16) & 0xff, g1 = (c1 >> 8) & 0xff, b1 = c1 & 0xff;
  const r2 = (c2 >> 16) & 0xff, g2 = (c2 >> 8) & 0xff, b2 = c2 & 0xff;
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return (r << 16) | (g << 8) | b;
}

function moodTintForName(mood) {
  if (mood === 'night') return 0x8ea4c8;
  if (mood === 'sunset') return 0xffcca8;
  if (mood === 'morning') return 0xfff6e8;
  return 0xffffff;
}

/** 시간대(낮/황혼/밤)에 따른 roam 고양이·소품 스프라이트 틴트(선형 보간 지원)를 계산한다. */
export function computeRoamMoodTint(mood = 'day', moodBlend = null) {
  if (moodBlend && moodBlend.t < 1 && moodBlend.from && moodBlend.to && moodBlend.from !== moodBlend.to) {
    const k = Math.max(0, Math.min(1, Number(moodBlend.t) || 0));
    return lerpHex(moodTintForName(moodBlend.from), moodTintForName(moodBlend.to), k);
  }
  return moodTintForName(mood);
}

/** 소품의 월드 좌표·y-정렬 zIndex·흔들림·가로등 글로우를 계산한다. */
export function computePropLayout(prop, t, mood = 'day', moodBlend = null, fxActive = true) {
  const world = villageLocalToWorld(prop.lx, prop.ly);
  const depth = computeDepthScale(prop.ly, ROAM_LOCAL_BOUNDS.y1, ROAM_LOCAL_BOUNDS.y2, 0.90, 1.06);
  const size = (prop.size || 100) * depth;
  const phase = hashPhase(prop.id);
  const sway = prop.sway ? computePropSway(t, phase, prop.kind) : { rotation: 0, scaleX: 1, scaleY: 1 };
  let glow = prop.glow ? computeRoamLanternGlow(t, phase, mood, moodBlend, fxActive) : null;
  if (glow) {
    glow = {
      ...glow,
      x: world.x - 0.013 * size,
      y: world.y - ROAM_LANTERN_GLOW_Y_FRAC * size
    };
  }
  return {
    x: world.x,
    y: world.y,
    zIndex: Math.round(world.y),
    depth,
    size,
    anchorY: prop.anchorY || ROAM_PROP_ANCHOR_Y,
    rotation: sway.rotation,
    scaleX: sway.scaleX,
    scaleY: sway.scaleY,
    glow
  };
}

// ===== 런타임 상태 =====
const runtime = {
  PIXI: null,
  roamLayer: null,
  glowLayer: null,
  active: false,
  contextLost: false,
  textures: new Map(), // url -> { status, texture, img, promise }
  prewarmed: false,
  shadowTex: null,
  glowTex: null,
  cats: [],  // { spec, st, motionRt, container, shadowSp, body, catSp, lastPose }
  props: [], // { prop, phase, container, sp, glowSp }
  status: {
    active: false,
    catCount: 0,
    visibleCats: 0,
    culledCats: 0,
    propCount: 0,
    visibleProps: 0,
    activeLanternGlows: 0,
    textures: 0
  }
};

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

function buildShadowTexture(PIXI) {
  const c = makeCanvas(96, 36, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const gr = g.createRadialGradient(cx, cy, 1, cx, cy, w * 0.48);
    gr.addColorStop(0, 'rgba(42, 26, 14, 0.32)');
    gr.addColorStop(0.42, 'rgba(42, 26, 14, 0.20)');
    gr.addColorStop(0.74, 'rgba(42, 26, 14, 0.07)');
    gr.addColorStop(1, 'rgba(42, 26, 14, 0)');
    g.save();
    g.translate(cx, cy);
    g.scale(1, h / w);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, w * 0.48, 0, Math.PI * 2);
    g.fill();
    g.restore();
  });
  return c ? PIXI.Texture.from(c) : PIXI.Texture.EMPTY;
}

function buildGlowTexture(PIXI) {
  const c = makeCanvas(128, 128, (g, w, h) => {
    const cx = w / 2, cy = h / 2, r = w / 2;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    gr.addColorStop(0.35, 'rgba(255, 255, 255, 0.45)');
    gr.addColorStop(0.75, 'rgba(255, 255, 255, 0.10)');
    gr.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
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

function prewarmRoamAssets() {
  if (runtime.prewarmed) return;
  runtime.prewarmed = true;
  for (const coat of ROAM_COATS) {
    for (const pose of ROAM_POSES) {
      getOrLoadTexture(resolveRoamCatSrc(coat, pose));
    }
  }
  const propKinds = new Set(ROAM_PROPS.map((p) => p.kind));
  for (const kind of propKinds) {
    getOrLoadTexture(resolveRoamPropSrc(kind));
  }
}

function fitContainSprite(sp, tex, boxW, boxH, anchorX = 0.5, anchorY = ROAM_CAT_ANCHOR_Y) {
  const tw = tex && tex.width ? tex.width : 1;
  const th = tex && tex.height ? tex.height : 1;
  const sc = Math.min(boxW / tw, boxH / th);
  sp.texture = tex;
  sp.anchor.set(anchorX, anchorY);
  sp.width = tw * sc;
  sp.height = th * sc;
}

function createPropNode(prop) {
  const PIXI = runtime.PIXI;
  const container = new PIXI.Container();
  container.eventMode = 'none';
  if (container.interactiveChildren !== undefined) container.interactiveChildren = false;
  container.visible = false;

  const sp = new PIXI.Sprite(PIXI.Texture.EMPTY);
  sp.anchor.set(0.5, prop.anchorY || ROAM_PROP_ANCHOR_Y);
  sp.visible = false;
  sp.eventMode = 'none';
  container.addChild(sp);

  runtime.roamLayer.addChild(container);

  let glowSp = null;
  let groundGlowSp = null;
  if (prop.glow && runtime.glowLayer) {
    glowSp = new PIXI.Sprite(runtime.glowTex);
    glowSp.anchor.set(0.5);
    glowSp.blendMode = 'add';
    glowSp.tint = 0xffcf73;
    glowSp.visible = false;
    glowSp.alpha = 0;
    glowSp.eventMode = 'none';
    runtime.glowLayer.addChild(glowSp);

    groundGlowSp = new PIXI.Sprite(runtime.glowTex);
    groundGlowSp.anchor.set(0.5);
    groundGlowSp.blendMode = 'add';
    groundGlowSp.tint = 0xffcb6d;
    groundGlowSp.visible = false;
    groundGlowSp.alpha = 0;
    groundGlowSp.eventMode = 'none';
    runtime.glowLayer.addChild(groundGlowSp);
  }

  return { prop, phase: hashPhase(prop.id), container, sp, glowSp, groundGlowSp, lastTex: null };
}

function createCatNode(spec) {
  const PIXI = runtime.PIXI;
  const st = createRoamCatState(spec);
  const container = new PIXI.Container();
  container.eventMode = 'none';
  if (container.interactiveChildren !== undefined) container.interactiveChildren = false;
  container.visible = false;

  const shadowSp = new PIXI.Sprite(runtime.shadowTex);
  shadowSp.anchor.set(0.5);
  shadowSp.eventMode = 'none';
  container.addChild(shadowSp);

  const body = new PIXI.Container();
  body.eventMode = 'none';
  if (body.interactiveChildren !== undefined) body.interactiveChildren = false;
  container.addChild(body);

  const catPrevSp = new PIXI.Sprite(PIXI.Texture.EMPTY);
  catPrevSp.anchor.set(0.5, ROAM_CAT_ANCHOR_Y);
  catPrevSp.visible = false;
  catPrevSp.alpha = 0;
  catPrevSp.eventMode = 'none';
  body.addChild(catPrevSp);

  const catSp = new PIXI.Sprite(PIXI.Texture.EMPTY);
  catSp.anchor.set(0.5, ROAM_CAT_ANCHOR_Y);
  catSp.visible = false;
  catSp.alpha = 1;
  catSp.eventMode = 'none';
  body.addChild(catSp);

  runtime.roamLayer.addChild(container);

  return {
    spec,
    st,
    motionRt: {
      move: (st.state === 'run') ? 1.7 : (st.state === 'walk' ? 1.0 : 0),
      stride: st.phase,
      tilt: 0,
      dirTilt: 0,
      flipScale: st.flipScale,
      lastLandingTrigger: st.landingTrigger || 0,
      landingElapsed: ROAM_LANDING_SQUASH_S,
      landingStrength: 0,
      prevGallopArc: 0,
      earCount: 0,
      earTimer: nextEarTwitchDelay(st.phase, 0) * 0.5,
      earElapsed: 1
    },
    container,
    shadowSp,
    body,
    catSp,
    catPrevSp,
    fadeElapsed: ROAM_POSE_CROSSFADE_S,
    hasReadyTexture: false,
    lastPoseSrc: '',
    lastSize: 0,
    dustCooldown: 0,
    lastDustLandingTrigger: 0
  };
}

// ===== 공개 라이프사이클 API =====

export function initRoamCats({ PIXI, roamLayer, glowLayer = null } = {}) {
  if (!PIXI || !roamLayer) return false;
  destroyRoamCats();

  runtime.PIXI = PIXI;
  runtime.roamLayer = roamLayer;
  runtime.glowLayer = glowLayer || roamLayer;
  runtime.contextLost = false;
  runtime.active = true;
  runtime.prewarmed = false;

  roamLayer.sortableChildren = true;
  roamLayer.eventMode = 'none';
  if (roamLayer.interactiveChildren !== undefined) roamLayer.interactiveChildren = false;

  runtime.shadowTex = buildShadowTexture(PIXI);
  runtime.glowTex = buildGlowTexture(PIXI);

  runtime.props = ROAM_PROPS.map(createPropNode);
  runtime.cats = ROAM_CAT_SPECS.map(createCatNode);
  prewarmRoamAssets();

  runtime.status.active = true;
  runtime.status.catCount = runtime.cats.length;
  runtime.status.visibleCats = 0;
  runtime.status.culledCats = 0;
  runtime.status.propCount = runtime.props.length;
  runtime.status.visibleProps = 0;
  runtime.status.activeLanternGlows = 0;
  runtime.status.textures = countReadyTextures();

  return true;
}

export function updateRoamCats(dtMs, t, opts = {}) {
  if (!runtime.active || runtime.contextLost || !runtime.roamLayer || !runtime.PIXI) return;

  const dt = Math.min(0.05, Math.max(0.0005, (Number(dtMs) || 16.7) / 1000));
  const time = Number(t) || 0;
  const cam = opts.cam || { x: 0, y: 0, scale: 1 };
  const vw = Number(opts.vw) || 0;
  const vh = Number(opts.vh) || 0;
  const mood = opts.mood || 'day';
  const moodBlend = opts.moodBlend || null;
  const fxActive = opts.fxActive !== false && opts.weather !== 'off';
  const paused = !!opts.paused;

  if (paused) {
    runtime.roamLayer.visible = false;
    for (let i = 0; i < runtime.props.length; i++) {
      const pr = runtime.props[i];
      if (pr.glowSp) pr.glowSp.visible = false;
      if (pr.groundGlowSp) pr.groundGlowSp.visible = false;
    }
    runtime.status.visibleCats = 0;
    runtime.status.culledCats = runtime.cats.length;
    runtime.status.visibleProps = 0;
    runtime.status.activeLanternGlows = 0;
    return;
  }

  runtime.roamLayer.visible = true;
  const viewBounds = (vw > 0 && vh > 0) ? computeRoamViewBounds(cam, vw, vh, 200) : null;
  const EMPTY = runtime.PIXI.Texture.EMPTY;
  const isReadyTex = (tx) => !!(tx && tx !== EMPTY && !tx.destroyed && tx.width > 1 && tx.height > 1);
  const moodTint = computeRoamMoodTint(mood, moodBlend);
  const onDust = typeof opts.onDust === 'function' ? opts.onDust : null;

  // 1) 마을 소품 업데이트 (y-정렬 · 시간대 틴트 · 나무/덤불 흔들림 · 연못 물결 · 가로등 헤드/지면 국소 글로우)
  let visibleProps = 0;
  let activeLanternGlows = 0;
  for (let i = 0; i < runtime.props.length; i++) {
    const pRt = runtime.props[i];
    const prop = pRt.prop;
    const layout = computePropLayout(prop, time, mood, moodBlend, fxActive);
    const inView = !viewBounds || isRoamInViewBounds(layout.x, layout.y, viewBounds, layout.size * 0.85);
    if (!inView) {
      pRt.container.visible = false;
      if (pRt.glowSp) pRt.glowSp.visible = false;
      if (pRt.groundGlowSp) pRt.groundGlowSp.visible = false;
      continue;
    }

    const tex = getOrLoadTexture(resolveRoamPropSrc(prop.kind));
    if (!isReadyTex(tex)) {
      pRt.container.visible = false;
      if (pRt.glowSp) pRt.glowSp.visible = false;
      if (pRt.groundGlowSp) pRt.groundGlowSp.visible = false;
      continue;
    }

    pRt.container.visible = true;
    pRt.container.x = layout.x;
    pRt.container.y = layout.y;
    pRt.container.zIndex = layout.zIndex;

    if (pRt.lastTex !== tex) {
      fitContainSprite(pRt.sp, tex, layout.size, layout.size, 0.5, layout.anchorY);
      pRt.lastTex = tex;
      pRt.baseScaleX = pRt.sp.scale.x || 1;
      pRt.baseScaleY = pRt.sp.scale.y || 1;
    }
    pRt.sp.tint = moodTint;
    pRt.sp.visible = true;
    pRt.sp.rotation = layout.rotation;
    if (prop.sway && pRt.baseScaleX && pRt.baseScaleY) {
      pRt.sp.scale.set(pRt.baseScaleX * layout.scaleX, pRt.baseScaleY * layout.scaleY);
    } else if (prop.kind === 'pond' && pRt.baseScaleX && pRt.baseScaleY) {
      const shimmer = computePondShimmer(time, pRt.phase, fxActive);
      pRt.sp.scale.set(pRt.baseScaleX * shimmer.scaleX, pRt.baseScaleY * shimmer.scaleY);
    }
    visibleProps += 1;

    if (pRt.glowSp && layout.glow) {
      const g = layout.glow;
      pRt.glowSp.visible = g.visible;
      if (g.visible) {
        const gSize = 116 * layout.depth * g.scale;
        pRt.glowSp.x = g.x;
        pRt.glowSp.y = g.y;
        pRt.glowSp.width = gSize;
        pRt.glowSp.height = gSize * 0.88;
        pRt.glowSp.tint = g.tint;
        pRt.glowSp.alpha = g.alpha;
        activeLanternGlows += 1;
      }
      if (pRt.groundGlowSp) {
        pRt.groundGlowSp.visible = g.visible;
        if (g.visible) {
          const poolW = 136 * layout.depth * g.scale;
          pRt.groundGlowSp.x = layout.x;
          pRt.groundGlowSp.y = layout.y + 4 * layout.depth;
          pRt.groundGlowSp.width = poolW;
          pRt.groundGlowSp.height = poolW * 0.52;
          pRt.groundGlowSp.tint = g.tint;
          pRt.groundGlowSp.alpha = Math.min(0.22, g.alpha * 0.38);
        }
      }
    }
  }

  // 2) 8마리 산책 고양이 업데이트 (상태 머신 · 술래잡기/장난 페어 · 좌우 반전 · 원근 스케일 · y-정렬 · 150ms 크로스페이드 · 시간대 틴트)
  const catStates = runtime.cats.map((cRt) => cRt.st);
  for (let i = 0; i < runtime.cats.length; i++) {
    stepRoamCatState(catStates[i], dt);
  }
  stepRoamCatPairs(catStates, dt);

  let visibleCats = 0;
  let culledCats = 0;
  for (let i = 0; i < runtime.cats.length; i++) {
    const cRt = runtime.cats[i];
    if (cRt.dustCooldown > 0) cRt.dustCooldown = Math.max(0, cRt.dustCooldown - dt);

    const motion = computeRoamCatMotion(cRt.st, cRt.motionRt, dt, time);
    const layout = computeRoamCatLayout(cRt.st, motion);
    const pad = layout.baseW * layout.depth * 1.1;

    if (viewBounds && !isRoamInViewBounds(layout.x, layout.y, viewBounds, pad)) {
      cRt.container.visible = false;
      cRt.catSp.visible = false;
      cRt.catPrevSp.visible = false;
      culledCats += 1;
      continue;
    }

    // 달리기/착지 순간 발밑 미세 먼지 퍼프 (과도하지 않게 개체별 쿨다운 적용)
    if (onDust && fxActive && cRt.dustCooldown <= 0) {
      const landedNow = cRt.st.landingTrigger !== cRt.lastDustLandingTrigger;
      if (landedNow) {
        cRt.lastDustLandingTrigger = cRt.st.landingTrigger;
        cRt.dustCooldown = 0.55;
        onDust(layout.x, layout.y - 2, cRt.st.facing);
      } else if (cRt.st.state === 'run' && motion.landingActive) {
        cRt.dustCooldown = 0.48;
        onDust(layout.x - cRt.st.facing * 12, layout.y - 2, cRt.st.facing);
      }
    }

    const poseSrc = resolveRoamCatSrc(cRt.st.coat, cRt.st.state);
    let tex = getOrLoadTexture(poseSrc);
    if (!isReadyTex(tex)) {
      const sitTex = getOrLoadTexture(resolveRoamCatSrc(cRt.st.coat, 'sit'));
      if (cRt.hasReadyTexture && isReadyTex(cRt.catSp.texture)) {
        tex = cRt.catSp.texture;
      } else if (isReadyTex(sitTex)) {
        tex = sitTex;
      } else {
        tex = null;
      }
    }

    if (!isReadyTex(tex)) {
      cRt.container.visible = false;
      cRt.catSp.visible = false;
      cRt.catPrevSp.visible = false;
      continue;
    }

    const prevReadyTex = (cRt.hasReadyTexture && isReadyTex(cRt.catSp.texture)) ? cRt.catSp.texture : null;
    const poseChanged = cRt.lastPoseSrc && cRt.lastPoseSrc !== poseSrc && prevReadyTex && prevReadyTex !== tex;
    cRt.hasReadyTexture = true;
    cRt.container.visible = true;
    cRt.container.x = layout.x;
    cRt.container.y = layout.y;
    cRt.container.zIndex = layout.zIndex;

    cRt.shadowSp.x = layout.shadow.x;
    cRt.shadowSp.y = layout.shadow.y;
    cRt.shadowSp.width = layout.shadow.w;
    cRt.shadowSp.height = layout.shadow.h;
    cRt.shadowSp.alpha = layout.shadow.alpha;

    cRt.body.x = layout.bodyX;
    cRt.body.y = layout.bodyY;
    cRt.body.scale.set(layout.bodyScaleX, layout.bodyScaleY);
    cRt.body.rotation = layout.bodyRotation;

    if (poseChanged) {
      fitContainSprite(cRt.catPrevSp, prevReadyTex, layout.baseW, layout.baseW, 0.5, ROAM_CAT_ANCHOR_Y);
      cRt.fadeElapsed = 0;
    }
    if (cRt.lastPoseSrc !== poseSrc || cRt.catSp.texture !== tex || cRt.lastSize !== layout.baseW) {
      fitContainSprite(cRt.catSp, tex, layout.baseW, layout.baseW, 0.5, ROAM_CAT_ANCHOR_Y);
      cRt.lastPoseSrc = poseSrc;
      cRt.lastSize = layout.baseW;
    }

    if (cRt.fadeElapsed < ROAM_POSE_CROSSFADE_S) {
      cRt.fadeElapsed = Math.min(ROAM_POSE_CROSSFADE_S, cRt.fadeElapsed + dt);
      const fade = computePoseCrossfadeAlphas(cRt.fadeElapsed, ROAM_POSE_CROSSFADE_S);
      cRt.catSp.alpha = fade.currentAlpha;
      cRt.catPrevSp.alpha = fade.prevAlpha;
      cRt.catPrevSp.visible = fade.active;
      cRt.catPrevSp.tint = moodTint;
    } else {
      cRt.catSp.alpha = 1;
      cRt.catPrevSp.alpha = 0;
      cRt.catPrevSp.visible = false;
    }

    cRt.catSp.tint = moodTint;
    cRt.catSp.visible = true;
    visibleCats += 1;
  }

  runtime.status.visibleProps = visibleProps;
  runtime.status.activeLanternGlows = activeLanternGlows;
  runtime.status.visibleCats = visibleCats;
  runtime.status.culledCats = culledCats;
  runtime.status.textures = countReadyTextures();
}

export function onRoamCatsContextLost() {
  runtime.contextLost = true;
  runtime.active = false;
  runtime.status.active = false;
  runtime.status.visibleCats = 0;
  runtime.status.visibleProps = 0;
  runtime.status.activeLanternGlows = 0;
  if (runtime.roamLayer) runtime.roamLayer.visible = false;
  for (let i = 0; i < runtime.props.length; i++) {
    if (runtime.props[i].glowSp) runtime.props[i].glowSp.visible = false;
    if (runtime.props[i].groundGlowSp) runtime.props[i].groundGlowSp.visible = false;
  }
}

export function onRoamCatsContextRestored() {
  if (!runtime.PIXI || !runtime.roamLayer) return;
  runtime.contextLost = false;
  runtime.active = true;
  runtime.status.active = true;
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
  } catch { /* ignore */ }
  runtime.roamLayer.visible = true;
}

export function destroyRoamCats() {
  for (let i = 0; i < runtime.cats.length; i++) {
    const cRt = runtime.cats[i];
    try {
      if (cRt.container && cRt.container.parent) cRt.container.parent.removeChild(cRt.container);
      if (cRt.container) cRt.container.destroy({ children: true, texture: false });
    } catch { /* ignore */ }
  }
  runtime.cats = [];

  for (let i = 0; i < runtime.props.length; i++) {
    const pRt = runtime.props[i];
    try {
      if (pRt.container && pRt.container.parent) pRt.container.parent.removeChild(pRt.container);
      if (pRt.container) pRt.container.destroy({ children: true, texture: false });
      if (pRt.glowSp) {
        if (pRt.glowSp.parent) pRt.glowSp.parent.removeChild(pRt.glowSp);
        pRt.glowSp.destroy();
      }
      if (pRt.groundGlowSp) {
        if (pRt.groundGlowSp.parent) pRt.groundGlowSp.parent.removeChild(pRt.groundGlowSp);
        pRt.groundGlowSp.destroy();
      }
    } catch { /* ignore */ }
  }
  runtime.props = [];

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

  runtime.active = false;
  runtime.contextLost = false;
  runtime.prewarmed = false;
  runtime.PIXI = null;
  runtime.roamLayer = null;
  runtime.glowLayer = null;

  runtime.status.active = false;
  runtime.status.catCount = 0;
  runtime.status.visibleCats = 0;
  runtime.status.culledCats = 0;
  runtime.status.propCount = 0;
  runtime.status.visibleProps = 0;
  runtime.status.activeLanternGlows = 0;
  runtime.status.textures = 0;
}

export function getRoamCatsStatus() {
  return Object.freeze({ ...runtime.status });
}

export function getRoamCatsSnapshot() {
  return runtime.cats.map((cRt) => {
    const st = cRt.st;
    const world = villageLocalToWorld(st.lx, st.ly);
    const depth = computeDepthScale(st.ly, ROAM_LOCAL_BOUNDS.y1, ROAM_LOCAL_BOUNDS.y2, 0.82, 1.10);
    return Object.freeze({
      id: st.id,
      coat: st.coat,
      state: st.state,
      subAction: st.subAction || 'none',
      pairId: st.pairId || null,
      lx: st.lx,
      ly: st.ly,
      x: world.x,
      y: world.y,
      facing: st.facing,
      depth,
      zIndex: Math.round(world.y)
    });
  });
}
