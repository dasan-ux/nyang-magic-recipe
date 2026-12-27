// ===== v138: 냥이 마을 자유 산책 고양이 & 수채화 소품 GPU 레이어 =====
// - 기존 DOM 고양이/마스코트(.world-cat-actor)는 절대 숨기거나 건드리지 않고,
//   수채화 신규 스프라이트(assets/roam/*.svg)로 마을 전역(1800x1260 @ VILLAGE_X, VILLAGE_Y)을
//   자유롭게 오가는 8마리 GPU 산책 고양이와 고밀도 bg/mid/fg 마을 소품 레이어를 제공한다.
// - v138: 카메라 전경 접근(approach → sitFace → turnAway → 복귀), 앉아 두리번 틸트·기지개,
//   거대 나무 센터피스(layered prop-tree), 나선형 랜턴·빛 아크, 전경 연못 쉬머 스트립,
//   밤 가로등 글로우·반딧불(헤이즈 베일 금지)을 추가한다.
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
export const ROAM_APPROACH_SCALE_MAX = 1.36;       // 전경 카메라 접근 최대 스케일 배율 (depth 1.10 × 1.36 ≈ 1.50)
export const ROAM_TURN_AWAY_S = 0.56;              // 카메라에서 돌아서기(scaleX 턴) 지속 시간(초)
export const ROAM_SPIRAL_LIGHT_CAP = 10;           // 나선형 빛 아크 성능 상한
export const ROAM_POND_SHIMMER_CAP = 14;           // 전경 연못 쉬머 스트립 성능 상한
export const ROAM_FIREFLY_CAP = 14;                // 밤숲·연못 반딧불 성능 상한

export const ROAM_COATS = Object.freeze(['orange', 'grey', 'cream', 'tux']);
export const ROAM_POSES = Object.freeze(['walk', 'run', 'sit', 'sleep']);
export const ROAM_STATES = Object.freeze(['walk', 'run', 'sit', 'sleep', 'approach', 'sitFace', 'turnAway']);
export const ROAM_SUB_ACTIONS = Object.freeze(['none', 'groom', 'look', 'stretch', 'play', 'chase', 'flee']);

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

// 전경 카메라 접근 스팟 (남쪽 연못가 산책로 — 40px 장애물 확장 밖, y+ 전경 확대 위치)
export const ROAM_APPROACH_SPOTS = Object.freeze([
  Object.freeze({ id: 'approach_fg_1', lx: 695,  ly: 1126, facing: 1 }),
  Object.freeze({ id: 'approach_fg_2', lx: 835,  ly: 1130, facing: 1 }),
  Object.freeze({ id: 'approach_fg_3', lx: 965,  ly: 1130, facing: -1 }),
  Object.freeze({ id: 'approach_fg_4', lx: 1105, ly: 1126, facing: -1 })
]);

// 마을 고밀도 소품 (bg 거대 나무 센터피스·숲 / mid 광장·벤치·가로등·덤불·화분 / fg 전경 연못·랜턴·울타리)
// 자산은 assets/roam/prop-*.svg 래퍼만 사용한다.
export const ROAM_PROPS = Object.freeze([
  // ---- bg: 거대 나무 센터피스(layered prop-tree) + 배경 숲·북서 연못 ----
  Object.freeze({ id: 'tree_giant_crown', kind: 'tree',     layer: 'bg',  lx: 900,  ly: 345,  size: 372, anchorY: ROAM_PROP_ANCHOR_Y, sway: true, zOffset: -180, scaleXMult: 1.16 }),
  Object.freeze({ id: 'tree_giant_left',  kind: 'tree',     layer: 'bg',  lx: 645,  ly: 412,  size: 286, anchorY: ROAM_PROP_ANCHOR_Y, sway: true, zOffset: -140, flipX: true }),
  Object.freeze({ id: 'tree_giant_right', kind: 'tree',     layer: 'bg',  lx: 1155, ly: 412,  size: 286, anchorY: ROAM_PROP_ANCHOR_Y, sway: true, zOffset: -140 }),
  Object.freeze({ id: 'tree_bg_w',        kind: 'tree',     layer: 'bg',  lx: 378,  ly: 388,  size: 196, anchorY: ROAM_PROP_ANCHOR_Y, sway: true, zOffset: -80,  flipX: true }),
  Object.freeze({ id: 'tree_bg_e',        kind: 'tree',     layer: 'bg',  lx: 1422, ly: 388,  size: 196, anchorY: ROAM_PROP_ANCHOR_Y, sway: true, zOffset: -80 }),
  Object.freeze({ id: 'tree_nw',          kind: 'tree',     layer: 'bg',  lx: 145,  ly: 495,  size: 184, anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'tree_ne',          kind: 'tree',     layer: 'bg',  lx: 1645, ly: 490,  size: 186, anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'pond_nw',          kind: 'pond',     layer: 'bg',  lx: 295,  ly: 425,  size: 168, anchorY: 0.85 }),
  Object.freeze({ id: 'bush_bg_nw',       kind: 'bush',     layer: 'bg',  lx: 512,  ly: 396,  size: 98,  anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'bush_bg_ne',       kind: 'bush',     layer: 'bg',  lx: 1288, ly: 396,  size: 98,  anchorY: ROAM_PROP_ANCHOR_Y, sway: true, flipX: true }),

  // ---- mid: 셰어하우스 나선 옆 랜턴·광장 벤치·화분·버섯·바구니·표지판 ----
  Object.freeze({ id: 'bench_pond',       kind: 'bench',    layer: 'mid', lx: 465,  ly: 448,  size: 112, anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'bench_east',       kind: 'bench',    layer: 'mid', lx: 1345, ly: 452,  size: 112, anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'bench_plaza_e',    kind: 'bench',    layer: 'mid', lx: 1145, ly: 950,  size: 108, anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'lantern_nw',       kind: 'lantern',  layer: 'mid', lx: 540,  ly: 420,  size: 104, anchorY: ROAM_PROP_ANCHOR_Y, glow: true }),
  Object.freeze({ id: 'lantern_ne',       kind: 'lantern',  layer: 'mid', lx: 1260, ly: 422,  size: 102, anchorY: ROAM_PROP_ANCHOR_Y, glow: true }),
  Object.freeze({ id: 'lantern_spiral_w', kind: 'lantern',  layer: 'mid', lx: 608,  ly: 598,  size: 96,  anchorY: ROAM_PROP_ANCHOR_Y, glow: true }),
  Object.freeze({ id: 'lantern_spiral_e', kind: 'lantern',  layer: 'mid', lx: 1192, ly: 598,  size: 96,  anchorY: ROAM_PROP_ANCHOR_Y, glow: true }),
  Object.freeze({ id: 'lantern_w',        kind: 'lantern',  layer: 'mid', lx: 635,  ly: 838,  size: 102, anchorY: ROAM_PROP_ANCHOR_Y, glow: true }),
  Object.freeze({ id: 'lantern_e',        kind: 'lantern',  layer: 'mid', lx: 1165, ly: 838,  size: 102, anchorY: ROAM_PROP_ANCHOR_Y, glow: true }),
  Object.freeze({ id: 'bush_w',           kind: 'bush',     layer: 'mid', lx: 120,  ly: 745,  size: 110, anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'bush_e',           kind: 'bush',     layer: 'mid', lx: 1675, ly: 755,  size: 110, anchorY: ROAM_PROP_ANCHOR_Y, sway: true, flipX: true }),
  Object.freeze({ id: 'bush_plaza_w',     kind: 'bush',     layer: 'mid', lx: 604,  ly: 1072, size: 92,  anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'bush_plaza_e',     kind: 'bush',     layer: 'mid', lx: 1185, ly: 1088, size: 94,  anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'mushroom_w',       kind: 'mushroom', layer: 'mid', lx: 218,  ly: 545,  size: 68,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'mushroom_e',       kind: 'mushroom', layer: 'mid', lx: 1562, ly: 552,  size: 66,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'mushroom_tree_l',  kind: 'mushroom', layer: 'mid', lx: 586,  ly: 780,  size: 58,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'basket_sw',        kind: 'basket',   layer: 'mid', lx: 594,  ly: 988,  size: 70,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'basket_se',        kind: 'basket',   layer: 'mid', lx: 1270, ly: 1035, size: 76,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'pot_step_w',       kind: 'pot',      layer: 'mid', lx: 682,  ly: 804,  size: 60,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'pot_step_e',       kind: 'pot',      layer: 'mid', lx: 1118, ly: 804,  size: 60,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'pot_plaza_w',      kind: 'pot',      layer: 'mid', lx: 735,  ly: 846,  size: 66,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'pot_plaza_e',      kind: 'pot',      layer: 'mid', lx: 1065, ly: 846,  size: 66,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'sign_plaza',       kind: 'sign',     layer: 'mid', lx: 642,  ly: 1080, size: 78,  anchorY: ROAM_PROP_ANCHOR_Y }),

  // ---- fg: 전경 연못·가로등·나무·울타리·덤불·버섯·화분 ----
  Object.freeze({ id: 'tree_sw',          kind: 'tree',     layer: 'fg',  lx: 205,  ly: 1055, size: 176, anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'tree_se',          kind: 'tree',     layer: 'fg',  lx: 1585, ly: 1055, size: 182, anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'fence_sw',         kind: 'fence',    layer: 'fg',  lx: 705,  ly: 1126, size: 84,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'fence_se',         kind: 'fence',    layer: 'fg',  lx: 1095, ly: 1126, size: 84,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'lantern_fg_w',     kind: 'lantern',  layer: 'fg',  lx: 562,  ly: 1168, size: 108, anchorY: ROAM_PROP_ANCHOR_Y, glow: true }),
  Object.freeze({ id: 'lantern_fg_e',     kind: 'lantern',  layer: 'fg',  lx: 1238, ly: 1168, size: 108, anchorY: ROAM_PROP_ANCHOR_Y, glow: true }),
  Object.freeze({ id: 'pond_fg_l',        kind: 'pond',     layer: 'fg',  lx: 735,  ly: 1218, size: 226, anchorY: 0.85, zOffset: -120 }),
  Object.freeze({ id: 'pond_fg_r',        kind: 'pond',     layer: 'fg',  lx: 1065, ly: 1218, size: 226, anchorY: 0.85, zOffset: -120, flipX: true }),
  Object.freeze({ id: 'bush_fg_w',        kind: 'bush',     layer: 'fg',  lx: 468,  ly: 1208, size: 116, anchorY: ROAM_PROP_ANCHOR_Y, sway: true }),
  Object.freeze({ id: 'bush_fg_e',        kind: 'bush',     layer: 'fg',  lx: 1332, ly: 1208, size: 116, anchorY: ROAM_PROP_ANCHOR_Y, sway: true, flipX: true }),
  Object.freeze({ id: 'mushroom_fg_w',    kind: 'mushroom', layer: 'fg',  lx: 626,  ly: 1192, size: 64,  anchorY: ROAM_PROP_ANCHOR_Y }),
  Object.freeze({ id: 'pot_fg_e',         kind: 'pot',      layer: 'fg',  lx: 1174, ly: 1188, size: 66,  anchorY: ROAM_PROP_ANCHOR_Y })
]);

// 나선 계단 실루엣을 암시하는 거대 나무·셰어하우스 외벽 랜턴/빛 아크 (10개, 국소 작은 광점 · 베일 금지)
export const ROAM_SPIRAL_LIGHTS = Object.freeze([
  Object.freeze({ id: 'spiral_0', lx: 672,  ly: 760, size: 42, phase: 0.0,  warmth: 1.0 }),
  Object.freeze({ id: 'spiral_1', lx: 758,  ly: 706, size: 40, phase: 0.65, warmth: 0.96 }),
  Object.freeze({ id: 'spiral_2', lx: 874,  ly: 656, size: 44, phase: 1.30, warmth: 1.0 }),
  Object.freeze({ id: 'spiral_3', lx: 1004, ly: 604, size: 42, phase: 1.95, warmth: 0.95 }),
  Object.freeze({ id: 'spiral_4', lx: 1112, ly: 540, size: 44, phase: 2.60, warmth: 1.0 }),
  Object.freeze({ id: 'spiral_5', lx: 1126, ly: 468, size: 40, phase: 3.25, warmth: 0.92 }),
  Object.freeze({ id: 'spiral_6', lx: 1038, ly: 408, size: 42, phase: 3.90, warmth: 0.98 }),
  Object.freeze({ id: 'spiral_7', lx: 904,  ly: 364, size: 46, phase: 4.55, warmth: 1.0 }),
  Object.freeze({ id: 'spiral_8', lx: 774,  ly: 326, size: 40, phase: 5.20, warmth: 0.94 }),
  Object.freeze({ id: 'spiral_9', lx: 702,  ly: 278, size: 38, phase: 5.85, warmth: 0.90 })
]);

// 전경 연못 수면 가로 쉬머 스트립(12개) + 북서 연못 반짝임(2개) — 총 14개 성능 캡 이내
export const ROAM_POND_SHIMMER_STRIP = Object.freeze([
  Object.freeze({ id: 'shimmer_fg_0',  lx: 642,  ly: 1188, w: 46, h: 6, phase: 0.2,  spd: 1.35 }),
  Object.freeze({ id: 'shimmer_fg_1',  lx: 705,  ly: 1204, w: 58, h: 7, phase: 0.9,  spd: 1.20 }),
  Object.freeze({ id: 'shimmer_fg_2',  lx: 762,  ly: 1186, w: 44, h: 6, phase: 1.6,  spd: 1.48 }),
  Object.freeze({ id: 'shimmer_fg_3',  lx: 816,  ly: 1216, w: 62, h: 7, phase: 2.3,  spd: 1.15 }),
  Object.freeze({ id: 'shimmer_fg_4',  lx: 868,  ly: 1196, w: 50, h: 6, phase: 3.0,  spd: 1.40 }),
  Object.freeze({ id: 'shimmer_fg_5',  lx: 918,  ly: 1220, w: 64, h: 7, phase: 3.7,  spd: 1.18 }),
  Object.freeze({ id: 'shimmer_fg_6',  lx: 966,  ly: 1194, w: 48, h: 6, phase: 4.4,  spd: 1.42 }),
  Object.freeze({ id: 'shimmer_fg_7',  lx: 1018, ly: 1214, w: 60, h: 7, phase: 5.1,  spd: 1.22 }),
  Object.freeze({ id: 'shimmer_fg_8',  lx: 1072, ly: 1188, w: 46, h: 6, phase: 5.7,  spd: 1.38 }),
  Object.freeze({ id: 'shimmer_fg_9',  lx: 1128, ly: 1208, w: 56, h: 7, phase: 0.55, spd: 1.28 }),
  Object.freeze({ id: 'shimmer_fg_10', lx: 790,  ly: 1224, w: 40, h: 5, phase: 2.05, spd: 1.52 }),
  Object.freeze({ id: 'shimmer_fg_11', lx: 1044, ly: 1224, w: 42, h: 5, phase: 4.85, spd: 1.46 }),
  Object.freeze({ id: 'shimmer_nw_0',  lx: 274,  ly: 422,  w: 38, h: 5, phase: 1.1,  spd: 1.32 }),
  Object.freeze({ id: 'shimmer_nw_1',  lx: 318,  ly: 432,  w: 34, h: 5, phase: 3.4,  spd: 1.44 })
]);

// 밤숲·거대 나무·전경 호숫가 반딧불 (14개 성능 캡 이내, 황혼·밤 전용)
export const ROAM_FIREFLIES = Object.freeze([
  Object.freeze({ id: 'ff_tree_1',  lx: 680,  ly: 380,  rx: 28, ry: 18, size: 7.5, phase: 0.2,  spd: 1.45 }),
  Object.freeze({ id: 'ff_tree_2',  lx: 895,  ly: 315,  rx: 36, ry: 20, size: 8.2, phase: 1.1,  spd: 1.30 }),
  Object.freeze({ id: 'ff_tree_3',  lx: 1118, ly: 392,  rx: 30, ry: 18, size: 7.4, phase: 2.0,  spd: 1.55 }),
  Object.freeze({ id: 'ff_mid_w',   lx: 618,  ly: 690,  rx: 26, ry: 22, size: 7.0, phase: 2.8,  spd: 1.60 }),
  Object.freeze({ id: 'ff_mid_e',   lx: 1182, ly: 695,  rx: 26, ry: 22, size: 7.2, phase: 3.6,  spd: 1.48 }),
  Object.freeze({ id: 'ff_pond_l',  lx: 715,  ly: 1166, rx: 32, ry: 16, size: 8.0, phase: 4.4,  spd: 1.38 }),
  Object.freeze({ id: 'ff_pond_c',  lx: 902,  ly: 1180, rx: 38, ry: 18, size: 8.4, phase: 5.2,  spd: 1.25 }),
  Object.freeze({ id: 'ff_pond_r',  lx: 1086, ly: 1168, rx: 32, ry: 16, size: 7.8, phase: 0.75, spd: 1.50 }),
  Object.freeze({ id: 'ff_nw_1',    lx: 268,  ly: 468,  rx: 28, ry: 18, size: 7.2, phase: 1.65, spd: 1.42 }),
  Object.freeze({ id: 'ff_nw_2',    lx: 488,  ly: 452,  rx: 24, ry: 16, size: 6.8, phase: 2.45, spd: 1.62 }),
  Object.freeze({ id: 'ff_ne_1',    lx: 1324, ly: 455,  rx: 26, ry: 18, size: 7.0, phase: 3.30, spd: 1.52 }),
  Object.freeze({ id: 'ff_ne_2',    lx: 1575, ly: 528,  rx: 30, ry: 20, size: 7.4, phase: 4.10, spd: 1.36 }),
  Object.freeze({ id: 'ff_sw_1',    lx: 255,  ly: 1045, rx: 28, ry: 18, size: 7.2, phase: 4.95, spd: 1.46 }),
  Object.freeze({ id: 'ff_se_1',    lx: 1525, ly: 1052, rx: 28, ry: 18, size: 7.4, phase: 5.75, spd: 1.40 })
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
// 일부 고양이(canApproach)는 시차(approachDelay)를 두고 주기적으로 카메라 전경으로 걸어온다.
export const ROAM_CAT_SPECS = Object.freeze([
  Object.freeze({ id: 'roam_orange_1', coat: 'orange', spawnX: 675,  spawnY: 865,  initState: 'walk',  facing: 1,  baseW: 90, speedMult: 1.02, canApproach: true,  approachDelay: 8.5 }),
  Object.freeze({ id: 'roam_grey_1',   coat: 'grey',   spawnX: 648,  spawnY: 965,  initState: 'sit',   facing: 1,  baseW: 86, speedMult: 0.90, canApproach: false }),
  Object.freeze({ id: 'roam_cream_1',  coat: 'cream',  spawnX: 1135, spawnY: 865,  initState: 'walk',  facing: -1, baseW: 88, speedMult: 1.10, canApproach: true,  approachDelay: 19.0 }),
  Object.freeze({ id: 'roam_tux_1',    coat: 'tux',    spawnX: 1168, spawnY: 995,  initState: 'sleep', facing: -1, baseW: 88, speedMult: 0.95, canApproach: false }),
  Object.freeze({ id: 'roam_grey_2',   coat: 'grey',   spawnX: 860,  spawnY: 1114, initState: 'run',   facing: 1,  baseW: 90, speedMult: 1.14, canApproach: true,  approachDelay: 30.5 }),
  Object.freeze({ id: 'roam_orange_2', coat: 'orange', spawnX: 472,  spawnY: 468,  initState: 'sit',   facing: 1,  baseW: 84, speedMult: 1.06, canApproach: false }),
  Object.freeze({ id: 'roam_cream_2',  coat: 'cream',  spawnX: 225,  spawnY: 1082, initState: 'sleep', facing: 1,  baseW: 85, speedMult: 0.88, canApproach: false }),
  Object.freeze({ id: 'roam_tux_2',    coat: 'tux',    spawnX: 1510, spawnY: 845,  initState: 'walk',  facing: -1, baseW: 89, speedMult: 1.04, canApproach: true,  approachDelay: 42.0 })
]);

// ===== 순수 헬퍼 (단위 테스트 대상) =====

/** 마을 로컬 좌표(1800x1260)를 전체 월드 좌표(4840x3220)로 변환한다. */
export function villageLocalToWorld(lx, ly) {
  return {
    x: VILLAGE_X + (Number(lx) || 0),
    y: VILLAGE_Y + (Number(ly) || 0)
  };
}

/** 상태명(approach/sitFace/turnAway 포함)을 4종 SVG 포즈 키(walk/run/sit/sleep)로 변환한다. */
export function resolveRoamPoseForState(state = 'sit') {
  if (state === 'run') return 'run';
  if (state === 'sleep') return 'sleep';
  if (state === 'sit' || state === 'sitFace') return 'sit';
  if (state === 'walk' || state === 'approach' || state === 'turnAway') return 'walk';
  return 'sit';
}

/** 모색·포즈(또는 상태)에 해당하는 신규 수채화 SVG 경로를 반환한다. */
export function resolveRoamCatSrc(coat = 'orange', pose = 'sit') {
  const c = ROAM_COATS.includes(coat) ? coat : 'orange';
  const p = ROAM_POSES.includes(pose) ? pose : resolveRoamPoseForState(pose);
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

/** 카메라 전경 접근(approach/sitFace/turnAway 및 복귀 감쇠) 시 눈에 띄는 확대 배율(1.0 ~ 1.36)을 계산한다. */
export function computeApproachScale(ly, state = 'walk', approachBoost = 0) {
  const b = Math.max(0, Math.min(1, Number(approachBoost) || 0));
  const yStart = 720;
  const ySpan = Math.max(1, ROAM_LOCAL_BOUNDS.y2 - yStart);
  const yProx = Math.max(0, Math.min(1, ((Number(ly) || 0) - yStart) / ySpan));
  let effective = b;
  if (state === 'approach') {
    effective = Math.max(b, yProx * 0.94);
  } else if (state === 'sitFace') {
    effective = Math.max(0.92, b);
  } else if (state === 'turnAway') {
    effective = Math.max(0.84, b);
  }
  const clamped = Math.max(0, Math.min(1, effective));
  const eased = clamped * clamped * (3 - 2 * clamped);
  return 1 + (ROAM_APPROACH_SCALE_MAX - 1) * eased;
}

/** 카메라를 향해 앉아 있다가 돌아서기(turnAway)의 scaleX 반전 곡선과 피벗 리프트를 계산한다. */
export function computeTurnAwayScaleX(elapsed, duration = ROAM_TURN_AWAY_S, fromDir = 1, toDir = -1) {
  const dur = Math.max(0.08, Number(duration) || ROAM_TURN_AWAY_S);
  const u = Math.max(0, Math.min(1, (Number(elapsed) || 0) / dur));
  const from = fromDir < 0 ? -1 : 1;
  const to = toDir < 0 ? -1 : 1;
  const ease = 0.5 - 0.5 * Math.cos(Math.PI * u);
  const scaleX = from !== to
    ? (from + (to - from) * ease)
    : (from * Math.cos(Math.PI * 2 * u));
  const arc = Math.sin(Math.PI * u);
  return {
    u,
    done: u >= 1,
    scaleX,
    pivotLift: -3.4 * arc,
    tiltDeg: (to - from) * 3.6 * arc,
    scaleY: 1 + 0.045 * arc
  };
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

function pickMidOrBackReturnTarget(lx, ly, rand = Math.random) {
  const r = typeof rand === 'function' ? rand : Math.random;
  const backWps = ROAM_WAYPOINTS.filter((w) => w.ly <= 865);
  if (backWps.length > 0) {
    const wp = backWps[Math.floor(r() * backWps.length) % backWps.length];
    return { lx: wp.lx, ly: wp.ly };
  }
  if (Number.isFinite(ly) && ly <= 870 && isVillageLocalWalkable(lx, ly)) {
    return { lx, ly };
  }
  return { lx: 665, ly: 842 };
}

/** 고양이를 전경 카메라 접근(approach) 상태로 진입시킨다. */
export function startRoamCameraApproach(catState, rand = Math.random) {
  const st = catState;
  if (!st) return st;
  const r = typeof rand === 'function' ? rand : Math.random;
  const spot = ROAM_APPROACH_SPOTS[Math.floor(r() * ROAM_APPROACH_SPOTS.length) % ROAM_APPROACH_SPOTS.length];
  st.approachReturnTarget = (Number.isFinite(st.ly) && st.ly <= 870 && isVillageLocalWalkable(st.lx, st.ly))
    ? { lx: st.lx, ly: st.ly }
    : pickMidOrBackReturnTarget(st.lx, st.ly, r);
  const route = findVillageRoute(st.lx, st.ly, spot.lx, spot.ly);
  const pathLen = computeRouteLength(st.lx, st.ly, route);
  const paceMult = 0.88 + r() * 0.16;
  const speed = ROAM_WALK_SPEED * (st.speedMult || 1) * paceMult;
  st.state = 'approach';
  st.subAction = 'none';
  st.route = route;
  st.arrivalAction = 'sitFace';
  st.arrivalFacing = 1;
  st.paceMult = paceMult;
  st.dashRemaining = 0;
  st.timer = computeRoamTravelTimer(pathLen, speed);
  return st;
}

/** 다음 행동(산책·달리기 도약·연못/벤치 앉기·나무 아래 낮잠·재개)을 선택한다.
 *  - 이동 타이머 = 경로 길이 / 속도 * 1.15 로 도착 보장
 *  - sit + sleep 비중이 전체 시간의 30-40% 가 되도록 휴식 빈도와 지속 시간을 조율한다. */
export function pickNextRoamBehavior(catState, rand = Math.random) {
  const r = typeof rand === 'function' ? rand : Math.random;
  const wasResting = catState.state === 'sit' || catState.state === 'sleep' || catState.state === 'sitFace';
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
  if (roll < 0.38) return 'groom';
  if (roll < 0.64) return 'look';
  if (roll < 0.84) return 'stretch';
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
  const canApproach = !!spec.canApproach;
  const approachDelay = canApproach
    ? (Number.isFinite(spec.approachDelay) ? spec.approachDelay : (12.0 + r() * 18.0))
    : Infinity;
  const st = {
    id: spec.id,
    coat: spec.coat || 'orange',
    lx: spec.spawnX,
    ly: spec.spawnY,
    facing,
    flipScale: (initState === 'sit' || initState === 'sitFace') ? 1 : facing,
    vx: 0,
    vy: 0,
    state: initState,
    subAction: initState === 'sit' ? pickSitSubAction(r) : 'none',
    baseW: spec.baseW || ROAM_CAT_BASE_W,
    speedMult: spec.speedMult || 1,
    paceMult: 1,
    phase,
    timer: initState === 'sleep' ? (10.0 + r() * 7.5) : (initState === 'sit' ? (6.5 + r() * 5.0) : (initState === 'sitFace' ? 3.8 : 4.0)),
    route: [],
    arrivalAction: 'roam',
    arrivalFacing: null,
    canApproach,
    approachCooldown: approachDelay,
    approachBoost: initState === 'sitFace' ? 1 : 0,
    approachReturnTarget: null,
    turnElapsed: 0,
    turnDuration: ROAM_TURN_AWAY_S,
    turnFrom: 1,
    turnTo: -1,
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
  } else if (initState === 'approach') {
    startRoamCameraApproach(st, r);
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
  if (st.state === 'walk' || st.state === 'run' || st.state === 'approach') {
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
    st.flipScale = (st.state === 'sit' || st.state === 'sitFace') ? 1 : (st.facing < 0 ? -1 : 1);
  }
  if (!Number.isFinite(st.paceMult) || st.paceMult <= 0) st.paceMult = 1;
  if (typeof st.subAction !== 'string') st.subAction = 'none';
  if (!Number.isFinite(st.dashCooldown)) st.dashCooldown = 6.0;
  if (!Number.isFinite(st.dashRemaining)) st.dashRemaining = 0;
  if (!Number.isFinite(st.detourCooldown)) st.detourCooldown = 7.0;
  if (!Number.isFinite(st.lookTimer)) st.lookTimer = 2.2;
  if (!Number.isFinite(st.approachBoost)) st.approachBoost = 0;
  if (!Number.isFinite(st.turnElapsed)) st.turnElapsed = 0;
  if (!Number.isFinite(st.turnDuration) || st.turnDuration <= 0) st.turnDuration = ROAM_TURN_AWAY_S;
  if (st.canApproach && Number.isFinite(st.approachCooldown) && st.approachCooldown > 0
      && st.state !== 'approach' && st.state !== 'sitFace' && st.state !== 'turnAway' && !st.pairId) {
    st.approachCooldown = Math.max(0, st.approachCooldown - stepDt);
  }

  if (st.dashCooldown > 0) st.dashCooldown = Math.max(0, st.dashCooldown - stepDt);
  if (st.detourCooldown > 0) st.detourCooldown = Math.max(0, st.detourCooldown - stepDt);

  // ---- 1) 카메라 정면 앉기(sitFace): 전경 최대 스케일 유지 + 꼬리 살랑임 → 만료 시 turnAway ----
  if (st.state === 'sitFace') {
    st.vx = 0;
    st.vy = 0;
    st.approachBoost += (1 - st.approachBoost) * (1 - Math.exp(-stepDt * 8));
    if (1 - st.approachBoost < 0.005) st.approachBoost = 1;
    st.flipScale += (1 - st.flipScale) * (1 - Math.exp(-stepDt * 14));
    if (Math.abs(1 - st.flipScale) < 0.01) st.flipScale = 1;
    st.timer -= stepDt;
    if (st.timer <= 0) {
      const fromDir = st.flipScale < 0 ? -1 : 1;
      const ret = st.approachReturnTarget || pickMidOrBackReturnTarget(st.lx, st.ly, r);
      st.approachReturnTarget = ret;
      const toDir = -fromDir; // 확실한 scaleX 턴어웨이 연출
      st.state = 'turnAway';
      st.subAction = 'none';
      st.turnElapsed = 0;
      st.turnDuration = ROAM_TURN_AWAY_S;
      st.turnFrom = fromDir;
      st.turnTo = toDir;
      st.timer = ROAM_TURN_AWAY_S;
    }
    return st;
  }

  // ---- 2) 카메라에서 돌아서기(turnAway): scaleX 턴 → 안쪽으로 작아지며 걸어 돌아감 ----
  if (st.state === 'turnAway') {
    st.vx = 0;
    st.vy = 0;
    st.turnElapsed += stepDt;
    const turn = computeTurnAwayScaleX(st.turnElapsed, st.turnDuration, st.turnFrom, st.turnTo);
    st.flipScale = turn.scaleX;
    st.approachBoost = Math.max(0.86, 1 - 0.14 * turn.u);
    st.timer = Math.max(0, st.turnDuration - st.turnElapsed);
    if (turn.done) {
      const ret = st.approachReturnTarget || pickMidOrBackReturnTarget(st.lx, st.ly, r);
      st.approachReturnTarget = null;
      const route = findVillageRoute(st.lx, st.ly, ret.lx, ret.ly);
      const pathLen = computeRouteLength(st.lx, st.ly, route);
      const paceMult = 0.88 + r() * 0.20;
      const speed = ROAM_WALK_SPEED * (st.speedMult || 1) * paceMult;
      st.state = 'walk';
      st.subAction = 'none';
      st.facing = st.turnTo < 0 ? -1 : 1;
      st.flipScale = st.facing;
      st.route = route;
      st.arrivalAction = r() < 0.45 ? 'sit' : 'roam';
      st.arrivalFacing = null;
      st.paceMult = paceMult;
      st.timer = computeRoamTravelTimer(pathLen, speed);
      st.approachCooldown = 26.0 + r() * 18.0;
    }
    return st;
  }

  // 일반 상태 복귀 시 approachBoost 자연 감쇠 (안쪽으로 걸어갈수록 작아짐)
  if (st.state !== 'approach' && st.approachBoost > 0) {
    const ySpan = Math.max(1, ROAM_LOCAL_BOUNDS.y2 - 720);
    const yProx = Math.max(0, Math.min(1, (st.ly - 720) / ySpan));
    st.approachBoost = Math.max(0, Math.min(st.approachBoost - stepDt * 0.34, yProx + 0.08));
    if (st.approachBoost < 0.005) st.approachBoost = 0;
  }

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
          const nextRoll = r();
          if (nextRoll < 0.38) st.subAction = 'groom';
          else if (nextRoll < 0.62) st.subAction = 'stretch';
        } else if (st.subAction === 'stretch') {
          st.subAction = r() < 0.55 ? 'look' : 'none';
        } else if (st.subAction === 'none') {
          const nextRoll = r();
          if (nextRoll < 0.32) st.subAction = 'groom';
          else if (nextRoll < 0.60) st.subAction = 'look';
          else if (nextRoll < 0.82) st.subAction = 'stretch';
        } else if (st.subAction === 'groom') {
          const nextRoll = r();
          if (nextRoll < 0.28) st.subAction = 'look';
          else if (nextRoll < 0.48) st.subAction = 'stretch';
        }
      }
    }
    st.timer -= stepDt;
    if (st.timer <= 0 && !st.pairId) {
      st.subAction = 'none';
      if (st.state === 'sit' && st.canApproach && st.approachCooldown <= 0 && r() < 0.65) {
        startRoamCameraApproach(st, r);
      } else {
        applyBehaviorToState(st, pickNextRoamBehavior(st, r));
      }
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

  // walk · run · approach 이동
  if (!Array.isArray(st.route) || st.route.length === 0) {
    const wasRun = st.state === 'run';
    st.vx = 0;
    st.vy = 0;
    if (st.state === 'approach' || st.arrivalAction === 'sitFace') {
      st.state = 'sitFace';
      st.subAction = 'none';
      st.facing = 1;
      st.approachBoost = 1;
      st.arrivalAction = 'roam';
      st.arrivalFacing = null;
      st.dashRemaining = 0;
      st.landingTrigger = (st.landingTrigger || 0) + 1;
      st.landingStrength = 0.65;
      st.timer = 3.2 + r() * 2.2;
    } else if (st.arrivalAction === 'sit' || st.arrivalAction === 'sleep') {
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
      if (st.canApproach && st.approachCooldown <= 0 && r() < 0.65) {
        startRoamCameraApproach(st, r);
      } else {
        applyBehaviorToState(st, pickNextRoamBehavior(st, r));
      }
    }
    return st;
  }

  const wp = st.route[0];
  const dx = wp.lx - st.lx;
  const dy = wp.ly - st.ly;
  const dist = Math.hypot(dx, dy);

  // 걷는 중 가끔 돌발 대시 버스트 또는 호기심 방향 전환 (approach 중에는 유지)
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
    if (st.state === 'approach') {
      const ySpan = Math.max(1, ROAM_LOCAL_BOUNDS.y2 - 720);
      const yProx = Math.max(0, Math.min(1, (st.ly - 720) / ySpan));
      st.approachBoost = Math.max(st.approachBoost, yProx);
    }
    if (st.route.length === 0) {
      const wasRun = st.state === 'run';
      st.vx = 0;
      st.vy = 0;
      if (st.state === 'approach' || st.arrivalAction === 'sitFace') {
        st.state = 'sitFace';
        st.subAction = 'none';
        st.facing = 1;
        st.approachBoost = 1;
        st.arrivalAction = 'roam';
        st.arrivalFacing = null;
        st.dashRemaining = 0;
        st.landingTrigger = (st.landingTrigger || 0) + 1;
        st.landingStrength = 0.65;
        st.timer = 3.2 + r() * 2.2;
      } else if (st.arrivalAction === 'sit' || st.arrivalAction === 'sleep') {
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
        if (st.canApproach && st.approachCooldown <= 0 && r() < 0.65) {
          startRoamCameraApproach(st, r);
        } else {
          applyBehaviorToState(st, pickNextRoamBehavior(st, r));
        }
      }
    }
  } else {
    st.lx += (dx / dist) * stepDist;
    st.ly += (dy / dist) * stepDist;
    if (st.state === 'approach') {
      const ySpan = Math.max(1, ROAM_LOCAL_BOUNDS.y2 - 720);
      const yProx = Math.max(0, Math.min(1, (st.ly - 720) / ySpan));
      const targetBoost = Math.max(0.08, yProx);
      st.approachBoost += (targetBoost - st.approachBoost) * (1 - Math.exp(-stepDt * 5.5));
    }
    if (st.timer <= 0 && !st.pairId) {
      if (st.state === 'approach') {
        st.state = 'sitFace';
        st.route = [];
        st.vx = 0;
        st.vy = 0;
        st.facing = 1;
        st.approachBoost = 1;
        st.timer = 3.2 + r() * 2.0;
      } else {
        applyBehaviorToState(st, pickNextRoamBehavior(st, r));
      }
    }
  }

  return st;
}

function isApproachBusy(cat) {
  return !!(cat && (cat.state === 'approach' || cat.state === 'sitFace' || cat.state === 'turnAway'));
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
    if (!b || b.pairId !== a.id || a.state === 'sleep' || b.state === 'sleep' || isApproachBusy(a) || isApproachBusy(b)) {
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
      const eligible = catStates.filter((c) => c && !c.pairId && c.state !== 'sleep' && !isApproachBusy(c) && (c.pairCooldown || 0) <= 0);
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
  const bout = Math.max(0, Math.sin(time * 0.85 + ph));
  const lick = Math.sin(time * 5.2 + ph * 1.7) * bout;
  return {
    scaleX: 1 + 0.016 * lick,
    scaleY: 1 - 0.022 * Math.abs(lick),
    tiltDeg: 3.1 * lick,
    bobY: -0.9 * Math.abs(lick)
  };
}

/** 앉아서 두리번거리기(좌우 갸웃 헤드 틸트) 모션을 계산한다. */
export function computeLookAroundMotion(t, phase = 0) {
  const time = Number(t) || 0;
  const ph = Number(phase) || 0;
  const glance = Math.tanh(Math.sin(time * 1.15 + ph) * 2.1);
  const perk = Math.pow(Math.abs(glance), 1.4);
  return {
    tiltDeg: 7.4 * glance,
    scaleX: 1 - 0.016 * perk,
    scaleY: 1 + 0.022 * perk,
    bobY: -1.2 * perk
  };
}

/** 앉아서 기지개 켜기(앞발 쭉 뻗기 → 등 아치) 모션을 계산한다. */
export function computeStretchMotion(t, phase = 0, elapsed = null, duration = 2.4) {
  let u;
  if (elapsed != null && Number.isFinite(Number(elapsed))) {
    const dur = Math.max(0.4, Number(duration) || 2.4);
    const el = Number(elapsed);
    if (el < 0 || el >= dur) {
      return { active: false, scaleX: 1, scaleY: 1, tiltDeg: 0, bobY: 0 };
    }
    u = el / dur;
  } else {
    const time = Number(t) || 0;
    const ph = Number(phase) || 0;
    u = (((time * 0.42 + ph * 0.16) % 1) + 1) % 1;
  }
  const env = Math.sin(u * Math.PI);
  const peak = Math.pow(Math.max(0, env), 0.85);
  const arch = Math.sin(u * Math.PI * 2);
  return {
    active: true,
    scaleX: 1 + 0.13 * peak,
    scaleY: 1 - 0.085 * peak + 0.03 * Math.max(0, -arch) * peak,
    tiltDeg: -5.2 * peak + 2.4 * arch * env,
    bobY: -1.6 * Math.max(0, -arch) * peak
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

/** 고양이 절차적 모션(숨쉬기·스쿼시·걷기 홉/바디롤·강화된 달리기 갤럽·착지 스쿼시·그루밍·두리번 틸트·기지개·장난·카메라 정면 꼬리 살랑임·돌아서기·접지 그림자)을 계산한다. */
export function computeRoamCatMotion(catState, motionRt, dt, t) {
  const stepDt = Math.max(0.0005, Math.min(0.05, Number(dt) || 0.0167));
  const time = Number(t) || 0;
  const phase = Number(catState.phase) || 0;
  const state = catState.state || 'sit';
  const subAction = catState.subAction || 'none';
  const isRun = state === 'run';
  const isApproach = state === 'approach';
  const isWalk = state === 'walk' || isApproach;
  const isSleep = state === 'sleep';
  const isSitFace = state === 'sitFace';
  const isTurnAway = state === 'turnAway';
  const isPlay = state === 'sit' && subAction === 'play';
  const isGroom = state === 'sit' && subAction === 'groom';
  const isLook = state === 'sit' && subAction === 'look';
  const isStretch = state === 'sit' && subAction === 'stretch';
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

  const turnInfo = isTurnAway
    ? computeTurnAwayScaleX(catState.turnElapsed || 0, catState.turnDuration || ROAM_TURN_AWAY_S, catState.turnFrom || 1, catState.turnTo || -1)
    : null;

  // sit / sitFace 은 정면 포즈(장난치기 제외)라 플립을 중립(1) 쪽으로 두고, turnAway 는 turnInfo.scaleX 사용
  const targetFlip = ((state === 'sit' && !isPlay) || isSitFace) ? 1 : facing;
  if (turnInfo) {
    motionRt.flipScale = turnInfo.scaleX;
  } else if (Number.isFinite(catState.flipScale)) {
    motionRt.flipScale = catState.flipScale;
  } else {
    motionRt.flipScale += (targetFlip - motionRt.flipScale) * (1 - Math.exp(-stepDt * 15));
    if (Math.abs(targetFlip - motionRt.flipScale) < 0.01) motionRt.flipScale = targetFlip;
  }

  // 착지 스쿼시·스트레치 타이머 갱신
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
  if (!isSleep && !isRun && !isTurnAway) {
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
  const tailBoost = isSitFace ? 2.25 : (isWalk ? 1.0 : 1.55);

  const groom = isGroom ? computeGroomMotion(time, phase) : { scaleX: 1, scaleY: 1, tiltDeg: 0, bobY: 0 };
  const look = isLook
    ? computeLookAroundMotion(time, phase)
    : (isSitFace ? { scaleX: 1, scaleY: 1, tiltDeg: computeLookAroundMotion(time * 0.72, phase).tiltDeg * 0.38, bobY: 0 } : { scaleX: 1, scaleY: 1, tiltDeg: 0, bobY: 0 });
  const stretch = isStretch ? computeStretchMotion(time, phase) : { active: false, scaleX: 1, scaleY: 1, tiltDeg: 0, bobY: 0 };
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

  // 달리기 갤럽 강화
  const gallopArcY = gallop ? gallop.arcY * 1.45 : 0;
  const gallopSx = gallop ? (1 + (gallop.scaleX - 1) * 1.6) : 1;
  const gallopSy = gallop ? (1 + (gallop.scaleY - 1) * 1.6) : 1;
  const gallopTilt = gallop ? (gallop.tiltOsc * 1.55 * facing) : 0;

  const turnSy = turnInfo ? turnInfo.scaleY : 1;
  const turnLift = turnInfo ? turnInfo.pivotLift : 0;
  const turnTilt = turnInfo ? turnInfo.tiltDeg : 0;

  const sx = breathSx * sq.scaleX * walkSync.scaleX * gallopSx * landSq.scaleX * ear.scaleX * groom.scaleX * look.scaleX * stretch.scaleX * playHop.scaleX;
  const sy = breathSy * sq.scaleY * walkSync.scaleY * gallopSy * landSq.scaleY * ear.scaleY * groom.scaleY * look.scaleY * stretch.scaleY * playHop.scaleY * turnSy;
  const hopY = sq.hopY + walkSync.bounceY + walkExtraHop + tailSway.bobY + gallopArcY + groom.bobY + look.bobY + stretch.bobY + playHop.hopY + turnLift;
  const tiltDeg = motionRt.tilt + motionRt.dirTilt + walkBodyRoll + tailSway.tiltDeg * tailBoost + gallopTilt + ear.tiltDeg + groom.tiltDeg + look.tiltDeg + stretch.tiltDeg + playHop.tiltDeg + turnTilt;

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
    lookActive: isLook,
    stretchActive: isStretch,
    sitFaceActive: isSitFace,
    turnAwayActive: isTurnAway,
    shadowOffsetX: sh.offsetX,
    shadowOffsetY: sh.offsetY,
    shadowScaleX: sh.scaleX * shLand,
    shadowScaleY: sh.scaleY * (1 + (shLand - 1) * 0.6),
    shadowOpacity: Math.min(1, sh.opacity * (1 + (shLand - 1) * 0.25))
  };
}

/** 고양이의 월드 좌표·y-깊이 스케일·카메라 접근 스케일·y-정렬 zIndex·접지 그림자 배치를 계산한다. */
export function computeRoamCatLayout(catState, motion) {
  const world = villageLocalToWorld(catState.lx, catState.ly);
  const baseW = (catState && Number.isFinite(catState.baseW) && catState.baseW > 0) ? catState.baseW : ROAM_CAT_BASE_W;
  const depth = computeDepthScale(catState.ly, ROAM_LOCAL_BOUNDS.y1, ROAM_LOCAL_BOUNDS.y2, 0.82, 1.10);
  const approachScale = computeApproachScale(catState.ly, catState.state, catState.approachBoost);
  const totalScale = depth * approachScale;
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
    zIndex: Math.round(world.y + (approachScale - 1) * 140),
    baseW,
    depth,
    approachScale,
    totalScale,
    bodyX: 0,
    bodyY: hopY * totalScale,
    bodyScaleX: sx * totalScale * flipScale,
    bodyScaleY: sy * totalScale,
    bodyRotation: tiltDeg * (Math.PI / 180),
    shadow: {
      x: shOffX * totalScale,
      y: shOffY * totalScale,
      w: 0.74 * baseW * totalScale * shSx,
      h: 0.17 * baseW * totalScale * shSy,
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

/** 나선형 랜턴·빛 아크의 개별 광점(황혼·밤 전용 · 국소 소형 광원 · 베일 금지)을 계산한다. */
export function computeSpiralLightPoint(t, node, mood = 'day', moodBlend = null, fxActive = true) {
  const world = villageLocalToWorld(node.lx, node.ly);
  const g = computeRoamLanternGlow(t, node.phase || 0, mood, moodBlend, fxActive);
  const warmth = Number.isFinite(node.warmth) ? node.warmth : 1;
  const alpha = Math.min(0.50, g.alpha * 0.84 * warmth);
  const size = Math.min(56, (Number(node.size) || 40) * g.scale);
  return {
    visible: g.visible && alpha > 0.005,
    x: world.x,
    y: world.y,
    zIndex: Math.round(world.y + 20),
    size,
    alpha,
    tint: g.tint
  };
}

function pondShimmerTintForMood(mood) {
  if (mood === 'night') return 0xffe6b0; // 밤 가로등·달빛이 호수에 반사된 은은한 금은빛
  if (mood === 'sunset') return 0xffd7a8;
  return 0xeefbff;
}

/** 전경 연못 수면 가로 쉬머 스트립(미세 수평 드리프트·반짝임, 베일 없음)을 계산한다. */
export function computeForegroundPondShimmer(t, item, mood = 'day', moodBlend = null, fxActive = true) {
  const world = villageLocalToWorld(item.lx, item.ly);
  if (!fxActive) {
    return { visible: false, x: world.x, y: world.y, zIndex: Math.round(world.y - 105), width: 0, height: 0, alpha: 0, tint: 0xeefbff };
  }
  const time = Number(t) || 0;
  const ph = Number(item.phase) || 0;
  const spd = Number(item.spd) || 1.3;
  const wave = 0.5 + 0.5 * Math.sin(time * spd + ph);
  const glint = Math.pow(wave, 2.2);
  const driftX = Math.sin(time * 0.65 + ph) * 6.5;
  const moodMul = mood === 'night' ? 0.92 : (mood === 'sunset' ? 1.0 : 0.78);
  const alpha = Math.min(0.42, (0.08 + 0.30 * glint) * moodMul);
  let tint = pondShimmerTintForMood(mood);
  if (moodBlend && moodBlend.t < 1 && moodBlend.from && moodBlend.to && moodBlend.from !== moodBlend.to) {
    tint = lerpHex(pondShimmerTintForMood(moodBlend.from), pondShimmerTintForMood(moodBlend.to), moodBlend.t);
  }
  return {
    visible: alpha > 0.01,
    x: world.x + driftX,
    y: world.y,
    zIndex: Math.round(world.y - 105),
    width: (Number(item.w) || 48) * (0.82 + 0.34 * glint),
    height: (Number(item.h) || 6) * (0.88 + 0.22 * wave),
    alpha,
    tint
  };
}

function fireflyWeightForMood(mood) {
  if (mood === 'night') return 1.0;
  if (mood === 'sunset') return 0.52;
  return 0;
}

/** 밤숲·거대 나무·연못가 월드 공간 반딧불(황혼·밤 전용, 궤적+깜빡임, 베일 금지)을 계산한다. */
export function computeRoamFirefly(t, spec, mood = 'day', moodBlend = null, fxActive = true) {
  const base = villageLocalToWorld(spec.lx, spec.ly);
  if (!fxActive) {
    return { visible: false, x: base.x, y: base.y, zIndex: Math.round(base.y + 120), size: 0, haloSize: 0, alpha: 0, haloAlpha: 0, tint: 0xffe97d };
  }
  let weight = fireflyWeightForMood(mood);
  if (moodBlend && moodBlend.t < 1 && moodBlend.from && moodBlend.to && moodBlend.from !== moodBlend.to) {
    const wA = fireflyWeightForMood(moodBlend.from);
    const wB = fireflyWeightForMood(moodBlend.to);
    const k = Math.max(0, Math.min(1, Number(moodBlend.t) || 0));
    weight = wA + (wB - wA) * k;
  }
  if (weight <= 0.005) {
    return { visible: false, x: base.x, y: base.y, zIndex: Math.round(base.y + 120), size: 0, haloSize: 0, alpha: 0, haloAlpha: 0, tint: 0xffe97d };
  }
  const time = Number(t) || 0;
  const ph = Number(spec.phase) || 0;
  const spd = Number(spec.spd) || 1.4;
  const rx = Number(spec.rx) || 28;
  const ry = Number(spec.ry) || 18;
  const dx = Math.sin(time * 0.62 + ph) * rx + Math.cos(time * 0.31 + ph * 1.4) * (rx * 0.28);
  const dy = Math.cos(time * 0.48 + ph * 1.15) * ry + Math.sin(time * 0.27 + ph * 0.8) * (ry * 0.24);
  const blink = Math.pow(0.5 + 0.5 * Math.sin(time * spd + ph * 1.7), 2.4);
  const alpha = Math.min(0.56, (0.08 + 0.46 * blink) * weight);
  const size = (Number(spec.size) || 7.5) * (0.85 + 0.30 * blink);
  return {
    visible: alpha > 0.01,
    x: base.x + dx,
    y: base.y + dy,
    zIndex: Math.round(base.y + dy + 120),
    size,
    haloSize: Math.min(26, size * 2.5),
    alpha,
    haloAlpha: Math.min(0.20, alpha * 0.34),
    tint: blink > 0.55 ? 0xf6ff9e : 0xffdf78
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

/** 소품의 월드 좌표·y-정렬 zIndex(layer/zOffset 반영)·흔들림·가로등 글로우를 계산한다. */
export function computePropLayout(prop, t, mood = 'day', moodBlend = null, fxActive = true) {
  const world = villageLocalToWorld(prop.lx, prop.ly);
  const depth = computeDepthScale(prop.ly, ROAM_LOCAL_BOUNDS.y1, ROAM_LOCAL_BOUNDS.y2, 0.90, 1.06);
  const size = (prop.size || 100) * depth;
  const phase = hashPhase(prop.id);
  const sway = prop.sway ? computePropSway(t, phase, prop.kind) : { rotation: 0, scaleX: 1, scaleY: 1 };
  const flipSign = prop.flipX ? -1 : 1;
  const scaleXMult = Number.isFinite(prop.scaleXMult) && prop.scaleXMult > 0 ? prop.scaleXMult : 1;
  const zOffset = Number.isFinite(prop.zOffset) ? prop.zOffset : 0;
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
    zIndex: Math.round(world.y + zOffset),
    layer: prop.layer || 'mid',
    depth,
    size,
    anchorY: prop.anchorY || ROAM_PROP_ANCHOR_Y,
    rotation: sway.rotation,
    scaleX: sway.scaleX * flipSign * scaleXMult,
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
  shimmerTex: null,
  cats: [],         // { spec, st, motionRt, container, shadowSp, body, catSp, catPrevSp, ... }
  props: [],        // { prop, phase, container, sp, glowSp, groundGlowSp, lastTex }
  spiralLights: [], // { node, sp }
  pondShimmers: [], // { item, sp }
  fireflies: [],    // { spec, sp, haloSp }
  status: {
    active: false,
    catCount: 0,
    visibleCats: 0,
    culledCats: 0,
    propCount: 0,
    visibleProps: 0,
    activeLanternGlows: 0,
    activeSpiralLights: 0,
    activePondShimmers: 0,
    activeFireflies: 0,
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

function buildShimmerTexture(PIXI) {
  const c = makeCanvas(96, 16, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const gr = g.createRadialGradient(cx, cy, 1, cx, cy, w * 0.48);
    gr.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    gr.addColorStop(0.45, 'rgba(255, 255, 255, 0.48)');
    gr.addColorStop(1, 'rgba(255, 255, 255, 0)');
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
      move: (st.state === 'run') ? 1.7 : ((st.state === 'walk' || st.state === 'approach') ? 1.0 : 0),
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

function createSpiralLightNode(node) {
  const PIXI = runtime.PIXI;
  const fxParent = runtime.glowLayer || runtime.roamLayer;
  const sp = new PIXI.Sprite(runtime.glowTex);
  sp.anchor.set(0.5);
  sp.blendMode = 'add';
  sp.tint = 0xffcf73;
  sp.visible = false;
  sp.alpha = 0;
  sp.eventMode = 'none';
  fxParent.addChild(sp);
  return { node, sp };
}

function createPondShimmerNode(item) {
  const PIXI = runtime.PIXI;
  const fxParent = runtime.glowLayer || runtime.roamLayer;
  const sp = new PIXI.Sprite(runtime.shimmerTex);
  sp.anchor.set(0.5);
  sp.blendMode = 'add';
  sp.tint = 0xeefbff;
  sp.visible = false;
  sp.alpha = 0;
  sp.eventMode = 'none';
  fxParent.addChild(sp);
  return { item, sp };
}

function createFireflyNode(spec) {
  const PIXI = runtime.PIXI;
  const fxParent = runtime.glowLayer || runtime.roamLayer;
  const haloSp = new PIXI.Sprite(runtime.glowTex);
  haloSp.anchor.set(0.5);
  haloSp.blendMode = 'add';
  haloSp.tint = 0xffdf78;
  haloSp.visible = false;
  haloSp.alpha = 0;
  haloSp.eventMode = 'none';
  fxParent.addChild(haloSp);

  const sp = new PIXI.Sprite(runtime.glowTex);
  sp.anchor.set(0.5);
  sp.blendMode = 'add';
  sp.tint = 0xf6ff9e;
  sp.visible = false;
  sp.alpha = 0;
  sp.eventMode = 'none';
  fxParent.addChild(sp);
  return { spec, sp, haloSp };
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
  runtime.shimmerTex = buildShimmerTexture(PIXI);

  runtime.props = ROAM_PROPS.map(createPropNode);
  runtime.cats = ROAM_CAT_SPECS.map(createCatNode);
  runtime.spiralLights = ROAM_SPIRAL_LIGHTS.slice(0, ROAM_SPIRAL_LIGHT_CAP).map(createSpiralLightNode);
  runtime.pondShimmers = ROAM_POND_SHIMMER_STRIP.slice(0, ROAM_POND_SHIMMER_CAP).map(createPondShimmerNode);
  runtime.fireflies = ROAM_FIREFLIES.slice(0, ROAM_FIREFLY_CAP).map(createFireflyNode);
  prewarmRoamAssets();

  runtime.status.active = true;
  runtime.status.catCount = runtime.cats.length;
  runtime.status.visibleCats = 0;
  runtime.status.culledCats = 0;
  runtime.status.propCount = runtime.props.length;
  runtime.status.visibleProps = 0;
  runtime.status.activeLanternGlows = 0;
  runtime.status.activeSpiralLights = 0;
  runtime.status.activePondShimmers = 0;
  runtime.status.activeFireflies = 0;
  runtime.status.textures = countReadyTextures();

  return true;
}

function hideRoamFxSprites() {
  for (let i = 0; i < runtime.props.length; i++) {
    const pr = runtime.props[i];
    if (pr.glowSp) pr.glowSp.visible = false;
    if (pr.groundGlowSp) pr.groundGlowSp.visible = false;
  }
  for (let i = 0; i < runtime.spiralLights.length; i++) {
    if (runtime.spiralLights[i].sp) runtime.spiralLights[i].sp.visible = false;
  }
  for (let i = 0; i < runtime.pondShimmers.length; i++) {
    if (runtime.pondShimmers[i].sp) runtime.pondShimmers[i].sp.visible = false;
  }
  for (let i = 0; i < runtime.fireflies.length; i++) {
    if (runtime.fireflies[i].sp) runtime.fireflies[i].sp.visible = false;
    if (runtime.fireflies[i].haloSp) runtime.fireflies[i].haloSp.visible = false;
  }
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
    hideRoamFxSprites();
    runtime.status.visibleCats = 0;
    runtime.status.culledCats = runtime.cats.length;
    runtime.status.visibleProps = 0;
    runtime.status.activeLanternGlows = 0;
    runtime.status.activeSpiralLights = 0;
    runtime.status.activePondShimmers = 0;
    runtime.status.activeFireflies = 0;
    return;
  }

  runtime.roamLayer.visible = true;
  const viewBounds = (vw > 0 && vh > 0) ? computeRoamViewBounds(cam, vw, vh, 200) : null;
  const EMPTY = runtime.PIXI.Texture.EMPTY;
  const isReadyTex = (tx) => !!(tx && tx !== EMPTY && !tx.destroyed && tx.width > 1 && tx.height > 1);
  const moodTint = computeRoamMoodTint(mood, moodBlend);
  const onDust = typeof opts.onDust === 'function' ? opts.onDust : null;

  // 1) 마을 소품 업데이트 (bg 거대 나무 센터피스 · mid 광장 · fg 전경 연못/가로등 · 시간대 틴트 · 흔들림 · 가로등 글로우)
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
      pRt.baseScaleX = Math.abs(pRt.sp.scale.x || 1);
      pRt.baseScaleY = Math.abs(pRt.sp.scale.y || 1);
    }
    pRt.sp.tint = moodTint;
    pRt.sp.visible = true;
    pRt.sp.rotation = layout.rotation;
    if (pRt.baseScaleX && pRt.baseScaleY) {
      if (prop.kind === 'pond') {
        const shimmer = computePondShimmer(time, pRt.phase, fxActive);
        pRt.sp.scale.set(pRt.baseScaleX * layout.scaleX * shimmer.scaleX, pRt.baseScaleY * layout.scaleY * shimmer.scaleY);
      } else {
        pRt.sp.scale.set(pRt.baseScaleX * layout.scaleX, pRt.baseScaleY * layout.scaleY);
      }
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

  // 1-b) 나선형 랜턴·빛 아크 (황혼·밤 전용 · 뷰포트 컬링 · 베일 없음)
  let activeSpiralLights = 0;
  for (let i = 0; i < runtime.spiralLights.length; i++) {
    const sRt = runtime.spiralLights[i];
    const pt = computeSpiralLightPoint(time, sRt.node, mood, moodBlend, fxActive);
    if (!pt.visible || (viewBounds && !isRoamInViewBounds(pt.x, pt.y, viewBounds, pt.size))) {
      sRt.sp.visible = false;
      continue;
    }
    sRt.sp.visible = true;
    sRt.sp.x = pt.x;
    sRt.sp.y = pt.y;
    sRt.sp.zIndex = pt.zIndex;
    sRt.sp.width = pt.size;
    sRt.sp.height = pt.size * 0.92;
    sRt.sp.tint = pt.tint;
    sRt.sp.alpha = pt.alpha;
    activeSpiralLights += 1;
  }

  // 1-c) 전경 연못 수면 가로 쉬머 스트립 (뷰포트 컬링 · 베일 없음)
  let activePondShimmers = 0;
  for (let i = 0; i < runtime.pondShimmers.length; i++) {
    const shRt = runtime.pondShimmers[i];
    const sh = computeForegroundPondShimmer(time, shRt.item, mood, moodBlend, fxActive);
    if (!sh.visible || (viewBounds && !isRoamInViewBounds(sh.x, sh.y, viewBounds, sh.width))) {
      shRt.sp.visible = false;
      continue;
    }
    shRt.sp.visible = true;
    shRt.sp.x = sh.x;
    shRt.sp.y = sh.y;
    shRt.sp.zIndex = sh.zIndex;
    shRt.sp.width = sh.width;
    shRt.sp.height = sh.height;
    shRt.sp.tint = sh.tint;
    shRt.sp.alpha = sh.alpha;
    activePondShimmers += 1;
  }

  // 1-d) 밤숲·거대 나무·연못가 반딧불 (황혼·밤 전용 · 뷰포트 컬링 · 베일 없음)
  let activeFireflies = 0;
  for (let i = 0; i < runtime.fireflies.length; i++) {
    const fRt = runtime.fireflies[i];
    const ff = computeRoamFirefly(time, fRt.spec, mood, moodBlend, fxActive);
    if (!ff.visible || (viewBounds && !isRoamInViewBounds(ff.x, ff.y, viewBounds, ff.haloSize))) {
      fRt.sp.visible = false;
      fRt.haloSp.visible = false;
      continue;
    }
    fRt.sp.visible = true;
    fRt.sp.x = ff.x;
    fRt.sp.y = ff.y;
    fRt.sp.zIndex = ff.zIndex + 1;
    fRt.sp.width = ff.size;
    fRt.sp.height = ff.size;
    fRt.sp.tint = ff.tint;
    fRt.sp.alpha = ff.alpha;

    fRt.haloSp.visible = ff.haloAlpha > 0.005;
    fRt.haloSp.x = ff.x;
    fRt.haloSp.y = ff.y;
    fRt.haloSp.zIndex = ff.zIndex;
    fRt.haloSp.width = ff.haloSize;
    fRt.haloSp.height = ff.haloSize;
    fRt.haloSp.tint = ff.tint;
    fRt.haloSp.alpha = ff.haloAlpha;
    activeFireflies += 1;
  }

  // 2) 8마리 산책 고양이 업데이트 (상태 머신 · 카메라 접근 · 술래잡기/장난 페어 · 원근/접근 스케일 · y-정렬 · 150ms 크로스페이드)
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
    const pad = layout.baseW * layout.totalScale * 1.1;

    if (viewBounds && !isRoamInViewBounds(layout.x, layout.y, viewBounds, pad)) {
      cRt.container.visible = false;
      cRt.catSp.visible = false;
      cRt.catPrevSp.visible = false;
      culledCats += 1;
      continue;
    }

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
  runtime.status.activeSpiralLights = activeSpiralLights;
  runtime.status.activePondShimmers = activePondShimmers;
  runtime.status.activeFireflies = activeFireflies;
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
  runtime.status.activeSpiralLights = 0;
  runtime.status.activePondShimmers = 0;
  runtime.status.activeFireflies = 0;
  if (runtime.roamLayer) runtime.roamLayer.visible = false;
  hideRoamFxSprites();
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
    if (runtime.shimmerTex && runtime.shimmerTex.source) runtime.shimmerTex.source.update();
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

  for (let i = 0; i < runtime.spiralLights.length; i++) {
    const sRt = runtime.spiralLights[i];
    try {
      if (sRt.sp && sRt.sp.parent) sRt.sp.parent.removeChild(sRt.sp);
      if (sRt.sp) sRt.sp.destroy();
    } catch { /* ignore */ }
  }
  runtime.spiralLights = [];

  for (let i = 0; i < runtime.pondShimmers.length; i++) {
    const shRt = runtime.pondShimmers[i];
    try {
      if (shRt.sp && shRt.sp.parent) shRt.sp.parent.removeChild(shRt.sp);
      if (shRt.sp) shRt.sp.destroy();
    } catch { /* ignore */ }
  }
  runtime.pondShimmers = [];

  for (let i = 0; i < runtime.fireflies.length; i++) {
    const fRt = runtime.fireflies[i];
    try {
      if (fRt.sp && fRt.sp.parent) fRt.sp.parent.removeChild(fRt.sp);
      if (fRt.sp) fRt.sp.destroy();
      if (fRt.haloSp && fRt.haloSp.parent) fRt.haloSp.parent.removeChild(fRt.haloSp);
      if (fRt.haloSp) fRt.haloSp.destroy();
    } catch { /* ignore */ }
  }
  runtime.fireflies = [];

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
  if (runtime.shimmerTex) {
    try { runtime.shimmerTex.destroy(true); } catch { /* ignore */ }
    runtime.shimmerTex = null;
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
  runtime.status.activeSpiralLights = 0;
  runtime.status.activePondShimmers = 0;
  runtime.status.activeFireflies = 0;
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
    const approachScale = computeApproachScale(st.ly, st.state, st.approachBoost);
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
      approachScale,
      totalScale: depth * approachScale,
      zIndex: Math.round(world.y + (approachScale - 1) * 140)
    });
  });
}
