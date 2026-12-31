// 냥이네 마법의 레시피 - v79: 마을 전체 배경 자유 산책 고양이들
// v106: 통합 자유 산책 — 존별 고양이 따로 배치를 없애고, 수집한 모든 고양이가
// 중앙 마을 + 지금 열린 모든 존(실험실·캠핑장·노래방·게임존)을 하나의 산책 구역으로 자유롭게 오간다.
// v129: '마법의 레시피' 감성의 활기찬 일상 AI — 줌미즈(우다다 질주) · 둘이 추격전 · 식빵 굽기(loaf) ·
//   만남 인사(greet) · 존 횡단 활발화. 속도 상향(걷기 58 · 달리기 174 · 줌미즈 250 · 추격 240 px/s)과
//   질주 발자국·스키드 먼지·하트 반짝이(pixiWorld v129 풀 API)를 동기화한다.
import { CATS, getCatDisplayName } from './data.js';
import { render3DCatActorInner } from './art/cats.js';
import { getZoneById, getRoamZoneIds, VILLAGE_X, VILLAGE_Y, TOTAL_WORLD_WIDTH, TOTAL_WORLD_HEIGHT } from './zones.js';
import { isChristmasEventActive, XMAS_SPOT_OBSTACLE } from './christmas.js';
import { emitDashSkid, emitDashPuff, emitPawTrail, emitCatEmoteSpark } from './pixiWorld.js';
import { noteCatEvent } from './catMotion.js';
import { nicon } from './icons.js';

const WORLD_W = 1800;
const WORLD_H = 1260;
const BASE_CAT_W = 104;      // 마을 캔버스 기준 고양이 프레임 폭(px)
// v129: 경쾌한 템포 — 걷기 58 · 달리기 174 · 줌미즈 250 · 추격 240 px/s (장애물 회피 100% 유지)
export const CAT_SPEEDS = Object.freeze({ walk: 58, run: 174, zoomie: 250, chase: 240 });

// v138: 고양이 날씨 반응 소품(우산·목도리·손랜턴) 자동 오버레이 — 사용자 확정 "🙈 아예 끄기 (깔끔한 고양이 본연 모습)"
//  · false 이면 buildActorInner 가 .cat-wx-acc 요소 자체를 만들지 않는다(비·눈·밤에도 소품 0).
//  · 다시 켜고 싶으면 이 상수만 true 로 바꾸면 된다 (CSS 규칙은 v131/v133 그대로 남아 있음).
export const WEATHER_CAT_PROPS_ENABLED = false;
export const WEATHER_CAT_PROPS = Object.freeze(['umbrella', 'scarf', 'lantern']);
const WALK_SPEED = CAT_SPEEDS.walk;
const RUN_SPEED = CAT_SPEEDS.run;
const ZOOMIE_SPEED = CAT_SPEEDS.zoomie;
const CHASE_SPEED = CAT_SPEEDS.chase;
const PET_HOLD_MS = 1700;

// 산책 가능 영역: 하늘·나무숲 가장자리·건물/랜드마크/연못을 피한 열린 잔디·길
const WALK_BOUNDS = { x1: VILLAGE_X + 95, x2: VILLAGE_X + 1715, y1: VILLAGE_Y + 402, y2: VILLAGE_Y + 1105 };

// 랜드마크·쉐어하우스·연못 등 고양이가 걸어 들어가면 안 되는 영역(세계 좌표)
const OBSTACLE_RECTS = [
  { x1: 600,  y1: 235, x2: 1200, y2: 800 },   // 냥이네 셰어하우스 카드 + 지붕
  { x1: 228,  y1: 514, x2: 502,  y2: 776 },   // 냥이 의상실
  { x1: 1300, y1: 515, x2: 1570, y2: 775 },   // 냥이 오락실
  { x1: 760,  y1: 810, x2: 1040, y2: 1062 },  // 마법의 가마솥
  { x1: 345,  y1: 840, x2: 595,  y2: 1068 },  // 미션 게시판 · 우체통
  { x1: 1290, y1: 250, x2: 1535, y2: 510 },   // 오늘의 손님 벤치 (v80: 오락실 위로 이동)
  { x1: 1220, y1: 870, x2: 1440, y2: 1068 },  // 마을 방명록 (v80: 구 손님 벤치 자리로 이동)
  { x1: 1530, y1: 310, x2: 1594, y2: 372 }    // 숲속 비밀 반짝이
];

const OBSTACLE_CIRCLES = [
  { x: 300,  y: 405, r: 118 }, // 힐링 연못 (타원 대신 여유 있게 원형 회피)
  { x: 115,  y: 630, r: 48 },
  { x: 165,  y: 890, r: 48 },
  { x: 235,  y: 1100, r: 48 },
  { x: 1680, y: 620, r: 48 },
  { x: 1645, y: 900, r: 48 },
  { x: 1565, y: 1110, r: 48 }
];

// 여러 마리 수집 시 마을 곳곳에 흩어져 시작하도록 정해 둔 자리 (왼쪽 정원·연못가·중앙 길·오른쪽 잔디·앞마당)
const SPAWN_POINTS = [
  [700, 825],   // 0: 중앙 산책로 왼쪽 (가마솥 왼편) — 모바일 첫 화면 안
  [1150, 822],  // 1: 중앙 산책로 오른쪽 (방명록 위) — 모바일 첫 화면 안
  [445, 468],   // 2: 연못가 잔디
  [1495, 470],  // 3: 오른쪽 숲가 잔디
  [640, 1085],  // 4: 아래쪽 앞마당 왼편 — 모바일 첫 화면 안
  [1535, 845],  // 5: 오른쪽 꽃길
  [1120, 1085], // 6: 아래쪽 앞마당 오른편 — 모바일 첫 화면 안
  [262, 830]    // 7: 왼쪽 꽃정원
];

// v87: 마을이 월드 중앙(VILLAGE_X/Y 오프셋)으로 이동해 마을 로컬 좌표를 전역 좌표로 변환
for (const r of OBSTACLE_RECTS) { r.x1 += VILLAGE_X; r.x2 += VILLAGE_X; r.y1 += VILLAGE_Y; r.y2 += VILLAGE_Y; }
for (const c of OBSTACLE_CIRCLES) { c.x += VILLAGE_X; c.y += VILLAGE_Y; }
for (const p of SPAWN_POINTS) { p[0] += VILLAGE_X; p[1] += VILLAGE_Y; }

const STATE_CLASSES = [
  'state-idle', 'state-walk', 'state-run', 'state-wink',
  'state-sleep', 'state-groom', 'state-stretch', 'state-loaf', 'state-jump',
  // v130: 새 고양이 액션 5종 — 꾹꾹이 · 빙글 · 폴짝 · 뒹굴 · 하품
  'state-knead', 'state-spin', 'state-pounce', 'state-roll', 'state-yawn'
];
// v129: 내부 상태 → 기존 CSS 포즈 클래스 매핑 (줌미즈·추격은 달리기 포즈/모션, 인사는 폴짝 점프 포즈)
const STATE_CLASS_MAP = Object.freeze({ zoomie: 'state-run', chase: 'state-run', greet: 'state-jump', loaf: 'state-loaf' });
const MOVING_STATES = new Set(['walk', 'run', 'zoomie', 'chase']);
// v130: 제자리에서 하는 새 액션 5종 (비이동 상태 — st.until 이 지나면 decideNext 로 복귀)
export const NEW_CAT_ACTIONS = Object.freeze(['knead', 'spin', 'pounce', 'roll', 'yawn']);
export function stateClassOf(state) {
  return STATE_CLASS_MAP[state] || `state-${state}`;
}
export function speedOfState(state) {
  return state === 'zoomie' ? ZOOMIE_SPEED : state === 'chase' ? CHASE_SPEED : state === 'run' ? RUN_SPEED : WALK_SPEED;
}

let layerEl = null;
let fxEl = null;           // 반응(말풍선·하트) 전용 레이어 — 건물·랜드마크(z12~15) 위에 떠야 가려지지 않는다
const actors = new Map(); // catId -> { el, st, costume, name }
let layerPaused = false;
let roamState = null;      // v106: 지금 산책 가능한 구역(열린 존) 판정에 쓰는 최신 게임 상태

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
// v97: 새로 만든 고양이 요소의 포즈 이미지를 즉시 디코드해 첫 프레임 깜빡임을 막는다
function decodePoseImages(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  root.querySelectorAll('img.pose-img, img.room-cat-img').forEach((img) => {
    const run = () => { if (typeof img.decode === 'function') img.decode().catch(() => {}); };
    if (img.complete) run(); else img.addEventListener('load', run, { once: true });
  });
}
function escapeHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// v106: 존별 산책 범위. 마을은 기존 장애물 규칙, 확장 존은 존 경계 안쪽 열린 공간.
export function getZoneWalkBounds(zoneId) {
  const zone = getZoneById(zoneId);
  if (!zone || zoneId === 'village') return WALK_BOUNDS;
  return { x1: zone.x + 80, x2: zone.x + zone.width - 80, y1: zone.y + 430, y2: zone.y + 1105 };
}

// v106: 북(노래방)·남(게임존) 존의 산책 범위는 마을 산책 범위와 살짝 떨어져 있어서,
// 그 사이를 이어 주는 '숲길' 커넥터를 둔다. (동·서 존은 범위가 이미 겹쳐 있어 커넥터 불필요)
// 커넥터 안이라도 마을 쪽에 걸친 부분은 마을 장애물(연못·가마솥 등)을 그대로 피한다.
const KARAOKE_ZONE = getZoneById('karaoke');
const ARCADE_ZONE = getZoneById('arcade');
export const ROAM_CONNECTORS = {
  karaoke: {
    x1: VILLAGE_X + 120, x2: VILLAGE_X + 580,
    y1: (KARAOKE_ZONE?.y || 0) + 1105, y2: WALK_BOUNDS.y1 + 48
  },
  arcade: {
    x1: VILLAGE_X + 1440, x2: VILLAGE_X + 1715,
    y1: WALK_BOUNDS.y2 - 45, y2: (ARCADE_ZONE?.y ?? (VILLAGE_Y + 1260)) + 460
  }
};

function isVillageWalkable(x, y) {
  if (x < WALK_BOUNDS.x1 || x > WALK_BOUNDS.x2 || y < WALK_BOUNDS.y1 || y > WALK_BOUNDS.y2) return false;
  for (let i = 0; i < OBSTACLE_RECTS.length; i++) {
    const r = OBSTACLE_RECTS[i];
    if (x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2) return false;
  }
  // v107: 크리스마스 기간 한정 — 마을 크리스마스 트리 스팟도 산책 장애물(트리 뒤로 파고들지 않게)
  if (isChristmasEventActive()) {
    const o = XMAS_SPOT_OBSTACLE;
    if (x >= VILLAGE_X + o.x1 && x <= VILLAGE_X + o.x2 && y >= VILLAGE_Y + o.y1 && y <= VILLAGE_Y + o.y2) return false;
  }
  for (let i = 0; i < OBSTACLE_CIRCLES.length; i++) {
    const c = OBSTACLE_CIRCLES[i];
    const dx = x - c.x;
    const dy = y - c.y;
    if (dx * dx + dy * dy < c.r * c.r) return false;
  }
  return true;
}

// v107: 존에 비치된 큰 시설(모닥불 등)의 발밑 점유 영역(월드 좌표).
// 산책 고양이가 모닥불 불꽃·돌링 속에 파묻히지 않고 앞/옆으로 지나가도록 장애물로 막는다.
// 캠핑장 모닥불 자리: place { x: 930, 바닥 y: 1030, w: 195 } — 기본/고급 두 그림 모두 이 자리를 쓴다.
const ZONE_OBSTACLE_LOCAL = {
  tent: [
    { x1: 824, y1: 808, x2: 1036, y2: 1034, id: 'fire' }
  ]
};
export function getZoneObstacleRects(zoneId) {
  const zone = getZoneById(zoneId);
  if (!zone || !ZONE_OBSTACLE_LOCAL[zoneId]) return [];
  return ZONE_OBSTACLE_LOCAL[zoneId].map(r => ({
    id: r.id,
    x1: zone.x + r.x1, y1: zone.y + r.y1, x2: zone.x + r.x2, y2: zone.y + r.y2
  }));
}
function isZoneObstacleHit(zoneId, x, y) {
  const rects = getZoneObstacleRects(zoneId);
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2) return true;
  }
  return false;
}

function isZoneWalkable(zone, x, y) {
  if (!zone) return false;
  if (isZoneObstacleHit(zone.id, x, y)) return false;
  const b = getZoneWalkBounds(zone.id);
  const inSign = x >= zone.x + zone.width * 0.32 && x <= zone.x + zone.width * 0.68 && y <= zone.y + 560;
  if (x >= b.x1 && x <= b.x2 && y >= b.y1 && y <= b.y2) return !inSign;
  const c = ROAM_CONNECTORS[zone.id];
  if (c && x >= c.x1 && x <= c.x2 && y >= c.y1 && y <= c.y2) {
    if (inSign) return false;
    // 마을과 겹치는 구간은 마을 장애물 규칙을 따른다
    if (x >= WALK_BOUNDS.x1 && x <= WALK_BOUNDS.x2 && y >= WALK_BOUNDS.y1 && y <= WALK_BOUNDS.y2) return isVillageWalkable(x, y);
    return true;
  }
  return false;
}

// (구 API 호환) 단일 zoneId 기준 산책 가능 판정
export function isWorldCatWalkable(x, y, zoneId = 'village') {
  if (zoneId && zoneId !== 'village') return isZoneWalkable(getZoneById(zoneId), x, y);
  return isVillageWalkable(x, y);
}

// v106: 통합 산책 — 중앙 마을 + 지금 열린 모든 존을 하나의 연결된 산책 영역으로 판정한다.
export function isRoamWalkable(x, y, state) {
  if (isVillageWalkable(x, y)) return true;
  const ids = getRoamZoneIds(state);
  for (const id of ids) {
    if (id === 'village') continue;
    const zone = getZoneById(id);
    if (zone && isZoneWalkable(zone, x, y)) return true;
  }
  return false;
}

// v107: 장애물(예: 크리스마스 트리 스팟) 안에 떨어진 좌표를 가까운 산책 가능 지점으로 옮긴다.
// 스폰 지점이나 이전 위치가 새 장애물과 겹치면 고양이가 안에 갇히지 않도록.
export function snapToWalkable(x, y, state) {
  if (isRoamWalkable(x, y, state)) return { x, y };
  for (let r = 18; r <= 360; r += 18) {
    for (let a = 0; a < 12; a++) {
      const ang = (a * Math.PI) / 6;
      const nx = x + Math.cos(ang) * r, ny = y + Math.sin(ang) * r * 0.78;
      if (isRoamWalkable(nx, ny, state)) return { x: nx, y: ny };
    }
  }
  return { x, y };
}

// 이 좌표가 어느 산책 구역(마을/존)에 속하는지
export function getRoamAreaAt(x, y, state) {
  const ids = getRoamZoneIds(state);
  for (const id of ids) {
    if (id === 'village') continue;
    if (isZoneWalkable(getZoneById(id), x, y)) return id;
  }
  return 'village';
}

function depthScale(y, bounds = WALK_BOUNDS) {
  const t = clamp((y - bounds.y1) / (bounds.y2 - bounds.y1), 0, 1);
  return 0.74 + t * 0.30; // 위(먼 쪽)는 작게, 아래(가까운 쪽)는 크게
}

function ensureLayer() {
  if (layerEl) return layerEl;
  layerEl = document.createElement('div');
  layerEl.id = 'worldCatsLayer';
  layerEl.className = 'world-cats-layer';
  layerEl.setAttribute('aria-label', '마을을 산책하는 수집 고양이들');
  return layerEl;
}

function ensureFxLayer() {
  if (fxEl) return fxEl;
  fxEl = document.createElement('div');
  fxEl.id = 'worldCatsFx';
  fxEl.className = 'world-cats-fx';
  fxEl.setAttribute('aria-hidden', 'true');
  return fxEl;
}

function attachFxLayerToCanvas() {
  ensureFxLayer();
  const canvas = document.querySelector('#worldCanvas');
  if (canvas && fxEl.parentNode !== canvas) canvas.appendChild(fxEl);
  fxEl.classList.toggle('is-paused', layerPaused);
}

function isLive(app) {
  return !!(app && app.activeTab === 'room' && !app.showDecorPanel && !app.showSnacks);
}

// ─────────────────────────────────────────────────────────────
// v106: 통합 산책 경로 계획 — 마을+열린 존 전체를 작은 격자로 BFS 탐색
//   · 존이 열리지 않은 곳은 walkable=false 라서 자연스럽게 피해 간다
//   · 북/남 존은 ROAM_CONNECTORS(숲길)로 마을과 이어진다
// ─────────────────────────────────────────────────────────────
const PATH_CELL = 70;
const gridCache = new Map(); // key(열린 존 목록) -> { cols, rows, walk }

function getWalkGrid(state) {
  const key = getRoamZoneIds(state).join(',');
  let g = gridCache.get(key);
  if (g) return g;
  const cols = Math.ceil(TOTAL_WORLD_WIDTH / PATH_CELL);
  const rows = Math.ceil(TOTAL_WORLD_HEIGHT / PATH_CELL);
  const walk = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c + 0.5) * PATH_CELL, y = (r + 0.5) * PATH_CELL;
      if (isRoamWalkable(x, y, state)) walk[r * cols + c] = 1;
    }
  }
  g = { cols, rows, walk };
  gridCache.set(key, g);
  if (gridCache.size > 6) gridCache.delete(gridCache.keys().next().value);
  return g;
}

function lineWalkable(x1, y1, x2, y2, state) {
  // v129: 좌표가 비유한값이면 경로 불가(잘못된 목적지로 빈 경로가 통과하는 것 방지)
  if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) return false;
  const d = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(1, Math.ceil(d / 14));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (!isRoamWalkable(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, state)) return false;
  }
  return true;
}

function nearestWalkCell(g, x, y) {
  const c0 = clamp(Math.floor(x / PATH_CELL), 0, g.cols - 1);
  const r0 = clamp(Math.floor(y / PATH_CELL), 0, g.rows - 1);
  for (let rad = 0; rad <= 4; rad++) {
    let best = -1, bestD = Infinity;
    for (let r = r0 - rad; r <= r0 + rad; r++) {
      for (let c = c0 - rad; c <= c0 + rad; c++) {
        if (r < 0 || c < 0 || r >= g.rows || c >= g.cols) continue;
        if (!g.walk[r * g.cols + c]) continue;
        const dx = (c + 0.5) * PATH_CELL - x, dy = (r + 0.5) * PATH_CELL - y;
        const dd = dx * dx + dy * dy;
        if (dd < bestD) { bestD = dd; best = r * g.cols + c; }
      }
    }
    if (best >= 0) return best;
  }
  return -1;
}

// 시작→목표 격자 BFS 경로를 찾아 '보이는 직선 구간'만 남긴 웨이포인트 배열로 돌려준다
export function planRoamPath(fromX, fromY, toX, toY, state) {
  if (!state) return null;
  if (lineWalkable(fromX, fromY, toX, toY, state)) return [{ x: toX, y: toY }];
  const g = getWalkGrid(state);
  const s = nearestWalkCell(g, fromX, fromY);
  const e = nearestWalkCell(g, toX, toY);
  if (s < 0 || e < 0) return null;
  if (s === e) return lineWalkable(fromX, fromY, toX, toY, state) ? [{ x: toX, y: toY }] : null;
  const { cols, rows, walk } = g;
  const prev = new Int32Array(cols * rows).fill(-1);
  const seen = new Uint8Array(cols * rows);
  const queue = new Int32Array(cols * rows);
  let qh = 0, qt = 0;
  queue[qt++] = s; seen[s] = 1; prev[s] = s;
  let found = false;
  while (qh < qt) {
    const cur = queue[qh++];
    if (cur === e) { found = true; break; }
    const cr = Math.floor(cur / cols), cc = cur % cols;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = cr + dr, nc = cc + dc;
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
        const ni = nr * cols + nc;
        if (seen[ni] || !walk[ni]) continue;
        // 대각선은 양옆 직교 칸도 열려 있어야 지나간다(모서리 끼임 방지)
        if (dr && dc && (!walk[cr * cols + nc] || !walk[nr * cols + cc])) continue;
        seen[ni] = 1; prev[ni] = cur; queue[qt++] = ni;
      }
    }
  }
  if (!found) return null;
  const cells = [];
  for (let cur = e; ; cur = prev[cur]) {
    cells.push(cur);
    if (cur === s) break;
  }
  cells.reverse();
  const pts = [{ x: fromX, y: fromY }];
  for (const ci of cells) pts.push({ x: (ci % cols + 0.5) * PATH_CELL, y: (Math.floor(ci / cols) + 0.5) * PATH_CELL });
  pts.push({ x: toX, y: toY });
  // 직선 가시성으로 웨이포인트 단순화
  const out = [];
  let i = 0;
  while (i < pts.length - 1) {
    let j = pts.length - 1;
    while (j > i + 1 && !lineWalkable(pts[i].x, pts[i].y, pts[j].x, pts[j].y, state)) j--;
    out.push({ x: pts[j].x, y: pts[j].y });
    i = j;
  }
  return out.length ? out : null;
}

function randomPointInArea(areaId, state) {
  const b = getZoneWalkBounds(areaId);
  for (let i = 0; i < 60; i++) {
    const x = b.x1 + 16 + Math.random() * (b.x2 - b.x1 - 32);
    const y = b.y1 + 16 + Math.random() * (b.y2 - b.y1 - 32);
    if (!isRoamWalkable(x, y, state)) continue;
    if (getRoamAreaAt(x, y, state) !== areaId) continue;
    return { x, y };
  }
  return null;
}

// v129: 줌미즈(우다다 질주) 경로 계획 — 열린 구역(마을↔오픈 존) 2~3개 경유지를 BFS 경로로 이어 붙인다.
// 돌려주는 배열의 모든 점은 isRoamWalkable 을 만족하고, 잠긴 존은 절대 포함하지 않는다.
export function planZoomiePath(fromX, fromY, waypointCount, state, rand = Math.random) {
  if (!state) return [];
  const ids = getRoamZoneIds(state);
  const curArea = getRoamAreaAt(fromX, fromY, state);
  const otherAreas = ids.filter((id) => id !== curArea);
  const path = [];
  let cx = fromX, cy = fromY, total = 0;
  const n = Math.max(2, Math.min(3, Math.round(Number(waypointCount) || 2)));
  for (let i = 0; i < n; i++) {
    const roll = rand();
    let area;
    if (i === 0) area = (roll < 0.45 || !otherAreas.length) ? curArea : otherAreas[Math.floor(rand() * otherAreas.length)];
    else area = (otherAreas.length && roll < 0.55) ? otherAreas[Math.floor(rand() * otherAreas.length)] : curArea;
    let target = null;
    for (let attempt = 0; attempt < 8 && !target; attempt++) {
      const b = getZoneWalkBounds(area);
      const x = b.x1 + 16 + rand() * (b.x2 - b.x1 - 32);
      const y = b.y1 + 16 + rand() * (b.y2 - b.y1 - 32);
      if (!isRoamWalkable(x, y, state)) continue;
      if (getRoamAreaAt(x, y, state) !== area) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d < 160) continue;
      if (total + d > 3400) continue;
      target = { x, y };
    }
    if (!target) continue;
    if (!Number.isFinite(target.x) || !Number.isFinite(target.y)) continue;
    const seg = planRoamPath(cx, cy, target.x, target.y, state);
    if (!seg || !seg.length) continue;
    if (!seg.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))) continue;
    for (const w of seg) {
      total += Math.hypot(w.x - cx, w.y - cy);
      cx = w.x; cy = w.y;
      path.push(w);
    }
  }
  return path;
}

// 열린 구역 중 다른 곳으로 산책 여행을 떠난다 (마을 ⇄ 열린 존, 열린 존 ⇄ 다른 열린 존)
function startRoamTravel(a, now, isNight) {
  const state = roamState;
  if (!state) return false;
  const ids = getRoamZoneIds(state);
  const st = a.st;
  const curArea = getRoamAreaAt(st.x, st.y, state);
  const dests = ids.filter(id => id !== curArea);
  if (!dests.length) return false;
  // 밤에는 조금 더 가까이/늦게 움직이도록 목적지는 그대로, 확률만 조절
  const dest = dests[Math.floor(Math.random() * dests.length)];
  const target = randomPointInArea(dest, state);
  if (!target) return false;
  const path = planRoamPath(st.x, st.y, target.x, target.y, state);
  if (!path || !path.length) return false;
  let total = 0, px = st.x, py = st.y;
  for (const p of path) { total += Math.hypot(p.x - px, p.y - py); px = p.x; py = p.y; }
  st.path = path;
  st.travelTo = dest;
  st.tx = path[0].x;
  st.ty = path[0].y;
  if (Math.abs(path[0].x - st.x) > 0.5) st.facing = path[0].x >= st.x ? 1 : -1;
  const isRun = total > 700 && Math.random() < (isNight ? 0.25 : 0.6);
  if (isRun) setPose(a, 'run', '💨', now + Math.max(6000, (total / RUN_SPEED) * 1000 + 3000));
  else setPose(a, 'walk', '', now + Math.max(8000, (total / WALK_SPEED) * 1000 + 3000));
  return true;
}

// ─────────────────────────────────────────────────────────────
// 상태 머신
// ─────────────────────────────────────────────────────────────
function pickTarget(fromX, fromY, minD, maxD, zoneId = 'village', isWalkable = null) {
  const ok = isWalkable || ((x, y) => isWorldCatWalkable(x, y, zoneId));
  for (let tries = 0; tries < 16; tries++) {
    const ang = Math.random() * Math.PI * 2;
    const dist = minD + Math.random() * (maxD - minD);
    const tx = fromX + Math.cos(ang) * dist;
    const ty = fromY + Math.sin(ang) * dist * 0.72; // 세로 이동은 살짝 덜 크게(마을 가로 폭이 넓어서)
    if (!ok(tx, ty)) continue;
    // 중간 지점도 대략 확인해 건물을 가로지르는 목표를 줄인다
    const mx = (fromX + tx) / 2;
    const my = (fromY + ty) / 2;
    if (!ok(mx, my)) continue;
    return { tx, ty };
  }
  return null;
}

function setPose(a, state, emote, until) {
  const st = a.st;
  st.state = state;
  st.emote = emote || '';
  st.until = until;
  const cls = stateClassOf(state);
  if (a.poseClass !== cls) {
    a.el.classList.remove(...STATE_CLASSES);
    a.el.classList.add(cls);
    a.poseClass = cls;
  }
  // v129: 고양이 무드 속성(data-cat-mood) — catMotion 이 식빵·기지개·질주 곡선을 고를 때 읽는다
  if (a.lastMood !== state) {
    a.el.dataset.catMood = state;
    a.lastMood = state;
  }
  const emoteEl = a.emoteEl;
  if (emoteEl && emoteEl.textContent !== st.emote) {
    emoteEl.textContent = st.emote;
  }
}

// v129: 줌미즈(우다다 질주) — 열린 구역 2~3개 경유지로 신나게 달린다
export function startZoomies(a, now) {
  const state = roamState;
  if (!state) return false;
  const st = a.st;
  if (a.fixedLane) return startWalk(a, now, 120, 300, true);
  const waypointCount = 2 + Math.floor(Math.random() * 2);
  const path = planZoomiePath(st.x, st.y, waypointCount, state);
  if (!path || !path.length) return false;
  if (!path.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))) return false;
  let total = 0, px = st.x, py = st.y;
  for (const p of path) { total += Math.hypot(p.x - px, p.y - py); px = p.x; py = p.y; }
  st.path = path;
  st.travelTo = null;
  st.chaseRunner = false;
  st.chaseTargetId = null;
  st.chaseUntil = 0;
  st.tx = path[0].x;
  st.ty = path[0].y;
  if (Math.abs(path[0].x - st.x) > 0.5) st.facing = path[0].x >= st.x ? 1 : -1;
  const dur = Math.max(2600, (total / ZOOMIE_SPEED) * 1000 + 1800);
  setPose(a, 'zoomie', '⚡💨', now + dur);
  emitDashSkid(st.x, st.y, st.facing);
  noteCatEvent('zoomies');
  return true;
}

// v130: 새 고양이 액션 시작 — 꾹꾹이·빙글·폴짝·뒹굴·하품.
// 상태 클래스(state-knead 등) + data-cat-mood 를 셋팅해 catMotion 이 절차적 모션과 이펙트를 그린다.
function startAction(a, action, now) {
  if (!a || !NEW_CAT_ACTIONS.includes(action)) return false;
  const st = a.st;
  st.path = null;
  st.travelTo = null;
  st.chaseRunner = false;
  st.chaseTargetId = null;
  st.chaseUntil = 0;
  if (action === 'knead') {
    setPose(a, 'knead', '💕', now + 2000 + Math.random() * 900);
    emitCatEmoteSpark(st.x, st.y, 'heart');
  } else if (action === 'spin') {
    setPose(a, 'spin', '🌀', now + 1500 + Math.random() * 600);
    emitDashSkid(st.x, st.y, st.facing);
    if (emitDashPuff(st.x, st.y, st.facing, { count: 2 })) noteCatEvent('emote');
  } else if (action === 'pounce') {
    setPose(a, 'pounce', '🐾', now + 1500 + Math.random() * 400);
    emitDashPuff(st.x - st.facing * 12, st.y, st.facing, { count: 2 });
  } else if (action === 'roll') {
    setPose(a, 'roll', '✨', now + 2000 + Math.random() * 800);
    emitCatEmoteSpark(st.x, st.y, 'sparkle');
  } else if (action === 'yawn') {
    setPose(a, 'yawn', 'zZ', now + 2400 + Math.random() * 900);
  }
  applyActorTransform(a);
  return true;
}

// 테스트·디버깅용: 특정 고양이에게 새 액션을 즉시 시작시킨다.
export function triggerCatAction(catId, action, now = performance.now()) {
  const a = actors.get(catId);
  if (!a) return false;
  return startAction(a, action, now);
}

// v131: 마을 필드 소품(해먹·버스킹 무대·낚시 데크…)으로 고양이들을 불러들인다.
// 가까운 고양이부터 count 마리까지 소품 주변의 산책 가능한 자리로 걸어오거나 달려온다.
export function lureCatsToPoint(x, y, opts = {}) {
  const state = roamState;
  if (!state || !Number.isFinite(x) || !Number.isFinite(y)) return 0;
  const count = Math.max(1, Math.min(4, Number(opts.count) || 2));
  const now = Number.isFinite(opts.now) ? opts.now : performance.now();
  const maxDist = Number.isFinite(opts.maxDist) ? opts.maxDist : 1600;
  const list = [];
  for (const a of actors.values()) {
    if (a.fixedLane || a.st.chaseRunner || a.st.state === 'chase') continue;
    const d = Math.hypot(a.st.x - x, a.st.y - y);
    if (d <= maxDist) list.push({ a, d });
  }
  list.sort((p, q) => p.d - q.d);
  let lured = 0;
  for (const { a, d } of list) {
    if (lured >= count) break;
    const ang = (lured * 2.1) + 0.7;
    const offR = 34 + lured * 26;
    const want = snapToWalkable(x + Math.cos(ang) * offR, y + Math.sin(ang) * offR * 0.7, state);
    const path = planRoamPath(a.st.x, a.st.y, want.x, want.y, state);
    if (!path || !path.length) continue;
    if (!path.every(p => Number.isFinite(p.x) && Number.isFinite(p.y))) continue;
    const st = a.st;
    st.path = path;
    st.travelTo = null;
    st.tx = path[0].x;
    st.ty = path[0].y;
    if (Math.abs(path[0].x - st.x) > 0.5) st.facing = path[0].x >= st.x ? 1 : -1;
    st.chaseRunner = false;
    st.chaseTargetId = null;
    st.chaseUntil = 0;
    const run = d > 380;
    setPose(a, run ? 'run' : 'walk', opts.emote || '✨', now + Math.max(4500, (d / (run ? RUN_SPEED : WALK_SPEED)) * 1000 + 2600));
    lured += 1;
  }
  return lured;
}

// v131: 테스트·검증용 — 소품으로 불러들인 고양이 수를 포함한 현재 액터 상태 요약
export function getLuredCatIds() {
  const out = [];
  for (const [id, a] of actors) {
    if (a.st.path && a.st.path.length && (a.st.state === 'walk' || a.st.state === 'run') && a.st.emote === '✨') out.push(id);
  }
  return out;
}

// v129: 둘 추격전 — 한 마리(runner)가 도망치고 다른 한 마리(chaser)가 뒤쫓는다
function startChasePair(chaser, runner, now) {
  const state = roamState;
  if (!state || chaser.fixedLane || runner.fixedLane) return false;
  const stC = chaser.st, stR = runner.st;
  const picked = pickTarget(stR.x, stR.y, 320, 680, 'village', runner.isWalkable || null);
  // pickTarget 은 { tx, ty } 를 돌려준다 (v129 초기 버그: target.x 사용 → NaN 경로가 만들어졌음)
  const path = picked ? planRoamPath(stR.x, stR.y, picked.tx, picked.ty, state) : null;
  if (!path || !path.length) return false;
  if (!path.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))) return false;
  const chaseUntil = now + 4200 + Math.random() * 1800;
  stR.path = path;
  stR.travelTo = null;
  stR.tx = path[0].x;
  stR.ty = path[0].y;
  if (Math.abs(path[0].x - stR.x) > 0.5) stR.facing = path[0].x >= stR.x ? 1 : -1;
  stR.chaseRunner = true;
  stR.chaseTargetId = null;
  stR.chaseStartedAt = now;
  stR.chaseUntil = chaseUntil;
  setPose(runner, 'chase', '😹', chaseUntil);
  stC.path = null;
  stC.travelTo = null;
  stC.chaseRunner = false;
  stC.chaseTargetId = runner.catId;
  stC.chaseStartedAt = now;
  stC.chaseReplanAt = 0;
  stC.chaseUntil = chaseUntil;
  stC.tx = stR.x;
  stC.ty = stR.y;
  if (Math.abs(stR.x - stC.x) > 0.5) stC.facing = stR.x >= stC.x ? 1 : -1;
  setPose(chaser, 'chase', '💨', chaseUntil);
  emitDashSkid(stC.x, stC.y, stC.facing);
  emitDashSkid(stR.x, stR.y, stR.facing);
  noteCatEvent('chase');
  return true;
}

function finishChase(a, now, caught) {
  const st = a.st;
  st.chaseRunner = false;
  st.chaseTargetId = null;
  st.chaseUntil = 0;
  st.path = null;
  st.chaseCooldownUntil = now + 16000 + Math.random() * 10000;
  setPose(a, 'greet', caught ? '💕' : '😹', now + 900 + Math.random() * 400);
  emitCatEmoteSpark(st.x, st.y, caught ? 'heart' : 'sparkle');
  noteCatEvent('emote');
  applyActorTransform(a);
}

// 추격 쌍 모두 마무리 — chaser/runner 어느 쪽이 끝내도 둘 다 greet 로 전환
function endChasePair(a, now, caught) {
  const partners = [];
  if (a.st.chaseRunner) {
    for (const o of actors.values()) {
      if (o !== a && o.st.chaseTargetId && o.st.chaseTargetId === a.catId) partners.push(o);
    }
  } else if (a.st.chaseTargetId) {
    const runner = actors.get(a.st.chaseTargetId);
    if (runner && runner.st.chaseRunner) partners.push(runner);
  }
  finishChase(a, now, caught);
  for (const o of partners) if (o.st.state === 'chase') finishChase(o, now, caught);
}

// v129: 만남 인사 — 가까이 스치면 잠깐 눈맞춤·폴짝 바운스 + 하트 반짝이
function startGreet(a, b, now) {
  const stA = a.st, stB = b.st;
  const dur = 950 + Math.random() * 350;
  stA.path = null; stB.path = null;
  stA.travelTo = null; stB.travelTo = null;
  stA.facing = stB.x >= stA.x ? 1 : -1;
  stB.facing = stA.x >= stB.x ? 1 : -1;
  stA.greetCooldownUntil = now + 12000;
  stB.greetCooldownUntil = now + 12000;
  setPose(a, 'greet', Math.random() < 0.5 ? '💕' : '👋', now + dur);
  setPose(b, 'greet', Math.random() < 0.5 ? '💕' : '🐾', now + dur + 80);
  const mx = (stA.x + stB.x) / 2, my = (stA.y + stB.y) / 2;
  emitCatEmoteSpark(mx, my, 'heart');
  noteCatEvent('emote');
  applyActorTransform(a);
  applyActorTransform(b);
}

function startWalk(a, now, minD, maxD, isRun) {
  const st = a.st;
  st.path = null;
  st.travelTo = null;
  const t = pickTarget(st.x, st.y, minD, maxD, 'village', a.isWalkable || null);
  if (!t) {
    setPose(a, 'idle', '', now + 700 + Math.random() * 700);
    return;
  }
  const dist = Math.hypot(t.tx - st.x, t.ty - st.y);
  st.tx = t.tx;
  st.ty = t.ty;
  if (Math.abs(t.tx - st.x) > 0.5) st.facing = t.tx >= st.x ? 1 : -1;
  if (isRun) {
    setPose(a, 'run', '💨', now + Math.max(1400, (dist / RUN_SPEED) * 1000 + 600));
  } else {
    setPose(a, 'walk', '', now + Math.max(2200, (dist / WALK_SPEED) * 1000 + 1200));
  }
}

function decideNext(a, now, period) {
  const r = Math.random();
  const isNight = period === 'night';
  const isSunset = period === 'sunset';
  // v130: 새 액션 5종(꾹꾹이·빙글·폴짝·뒹굴·하품)을 일상에 섞는다 — 낮엔 활발하게, 밤엔 꾹꾹이·하품 위주로
  const weights = isNight
    ? { roam: 0.06, zoomie: 0.015, walk: 0.22, run: 0.05, idle: 0.04, wink: 0.05, groom: 0.04, stretch: 0.035, loaf: 0.08, knead: 0.05, spin: 0.02, pounce: 0.02, roll: 0.03, yawn: 0.07 }
    : { roam: 0.11, zoomie: 0.06, walk: 0.22, run: 0.07, idle: 0.04, wink: 0.06, groom: 0.045, stretch: 0.04, loaf: 0.055, knead: 0.05, spin: 0.045, pounce: 0.05, roll: 0.035, yawn: 0.035 };

  let acc = 0;
  const pick = (key) => { acc += weights[key]; return r < acc; };

  if (pick('roam')) {
    if (a.fixedLane || !startRoamTravel(a, now, isNight)) startWalk(a, now, 110, 330, false);
  } else if (pick('zoomie')) {
    if (a.fixedLane || !startZoomies(a, now)) startWalk(a, now, 180, 430, true);
  } else if (pick('walk')) {
    startWalk(a, now, 110, 330, false);
  } else if (pick('run')) {
    startWalk(a, now, 180, 430, true);
  } else if (pick('idle')) {
    setPose(a, 'idle', '', now + 900 + Math.random() * 1300);
  } else if (pick('wink')) {
    setPose(a, 'wink', Math.random() < 0.5 ? '😉' : '💕', now + 1500 + Math.random() * 1000);
  } else if (pick('groom')) {
    setPose(a, 'groom', '🐾', now + 2300 + Math.random() * 1100);
  } else if (pick('stretch')) {
    setPose(a, 'stretch', '🥱', now + 2500 + Math.random() * 1000);
  } else if (pick('loaf')) {
    // v129: 식빵 포즈 — 앞발을 모으고 납작하게 누워 꾸벅꾸벅 (state-loaf + data-cat-mood="loaf")
    setPose(a, 'loaf', '🍞', now + 3200 + Math.random() * 2800);
  } else if (pick('knead')) {
    startAction(a, 'knead', now);
  } else if (pick('spin')) {
    startAction(a, 'spin', now);
  } else if (pick('pounce')) {
    startAction(a, 'pounce', now);
  } else if (pick('roll')) {
    startAction(a, 'roll', now);
  } else if (pick('yawn')) {
    startAction(a, 'yawn', now);
  } else {
    setPose(a, 'sleep', 'zZ', now + 5200 + Math.random() * 3600);
  }
}

function stepActor(a, dt, now, period) {
  const st = a.st;
  // v129: 방어적 복구 — 혹시 위치가 비유한값이 되면 가장 가까운 산책 가능 지점으로 되돌리고 idle
  if (!Number.isFinite(st.x) || !Number.isFinite(st.y)) {
    const sp = snapToWalkable(a.spawnX || (VILLAGE_X + 900), a.spawnY || (VILLAGE_Y + 1030), roamState);
    st.x = sp.x; st.y = sp.y; st.tx = sp.x; st.ty = sp.y;
    st.path = null; st.chaseRunner = false; st.chaseTargetId = null; st.chaseUntil = 0;
    setPose(a, 'idle', '', now + 400);
    return;
  }

  // 쓰다듬기 반응 중에는 제자리에서 윙크
  if (st.petUntil) {
    if (now < st.petUntil) {
      if (st.state !== 'wink') setPose(a, 'wink', '😉💕', st.petUntil);
      return;
    }
    st.petUntil = 0;
    st.until = now;
  }

  if (MOVING_STATES.has(st.state)) {
    // v129: 추격전 — 뒤쫓는 쪽은 도망치는 친구를 실시간으로 쫓고, 도망치는 쪽은 경로를 달린다
    if (st.state === 'chase') {
      if (now >= (st.chaseUntil || 0)) { endChasePair(a, now, false); return; }
      if (st.chaseTargetId) {
        const runner = actors.get(st.chaseTargetId);
        if (!runner || runner.st.state !== 'chase' || !runner.st.chaseRunner) { endChasePair(a, now, false); return; }
        const rdx = runner.st.x - st.x, rdy = runner.st.y - st.y;
        const rd = Math.hypot(rdx, rdy);
        if (rd < 70) { endChasePair(a, now, true); return; }
        if (now >= (st.chaseReplanAt || 0)) {
          st.chaseReplanAt = now + 340;
          if (lineWalkable(st.x, st.y, runner.st.x, runner.st.y, roamState)) {
            st.path = null;
            st.tx = runner.st.x; st.ty = runner.st.y;
          } else {
            const p = planRoamPath(st.x, st.y, runner.st.x, runner.st.y, roamState);
            if (p && p.length) { st.path = p; st.tx = p[0].x; st.ty = p[0].y; }
          }
        }
      }
    }
    if (st.path && st.path.length) { st.tx = st.path[0].x; st.ty = st.path[0].y; }
    const dx = st.tx - st.x;
    const dy = st.ty - st.y;
    const dist = Math.hypot(dx, dy);
    const speed = speedOfState(st.state);
    const stepLen = speed * dt;

    if (dist <= stepLen + 0.4 || (!st.path && (dist <= 1.5 || now >= st.until))) {
      if (dist <= stepLen + 1) { st.x = st.tx; st.y = st.ty; }
      if (st.path && st.path.length) {
        st.path.shift();
        if (st.path.length) {
          // 여행 계속 — 다음 웨이포인트로
          const nx = st.path[0].x, ny = st.path[0].y;
          const prevFacing = st.facing;
          if (Math.abs(nx - st.x) > 0.5) st.facing = nx >= st.x ? 1 : -1;
          // v129: 질주 중 급회전·방향 반전에 스키드 먼지
          if (st.state === 'zoomie' || st.state === 'chase') {
            const ndx = nx - st.x, ndy = ny - st.y;
            const denom = Math.max(1, Math.hypot(dx, dy) * Math.hypot(ndx, ndy));
            const cross = Math.abs(dx * ndy - dy * ndx) / denom;
            if (cross > 0.55 || st.facing !== prevFacing) emitDashSkid(st.x, st.y, st.facing);
          }
          if (st.until < now + 1500) st.until = now + 1500;
          return;
        }
        st.path = null;
        if (st.state === 'zoomie') {
          // 줌미즈 완주 — 반짝이 마무리 후 숨 고르기
          emitCatEmoteSpark(st.x, st.y, 'sparkle');
          noteCatEvent('emote');
          setPose(a, 'idle', '', now + 260 + Math.random() * 420);
          return;
        }
        if (st.state === 'chase' && st.chaseRunner) { endChasePair(a, now, false); return; }
        if (st.travelTo) { st.areaId = st.travelTo; st.travelTo = null; }
      }
      setPose(a, 'idle', '', now + 220 + Math.random() * 420);
      return;
    }
    const nx = st.x + (dx / dist) * stepLen;
    const ny = st.y + (dy / dist) * stepLen;
    const canWalk = a.isWalkable ? a.isWalkable(nx, ny) : isRoamWalkable(nx, ny, roamState);
    if (!canWalk) {
      // 장애물에 막히면: 여행 중이면 다음 웨이포인트로 넘기고, 아니면 새 목표로 방향을 튼다
      if (st.path && st.path.length > 1) {
        if (st.state === 'zoomie' || st.state === 'chase') emitDashSkid(st.x, st.y, st.facing);
        st.path.shift();
        return;
      }
      if (st.state === 'chase' || st.state === 'zoomie') { endChasePair(a, now, false); return; }
      const wasRun = st.state === 'run';
      startWalk(a, now, 90, wasRun ? 300 : 230, wasRun);
      return;
    }
    const prevFacing = st.facing;
    if (Math.abs(dx) > 0.4) st.facing = dx >= 0 ? 1 : -1;
    if (st.state !== 'walk' && st.facing !== prevFacing) emitDashSkid(st.x, st.y, st.facing);
    st.x = nx;
    st.y = ny;
    // v129: 줌미즈·추격 중 발자국 잔상 + 가벼운 먼지 퍼프 (0.13초 간격)
    if (st.state === 'zoomie' || st.state === 'chase') {
      st.trailAt = st.trailAt || 0;
      if (now >= st.trailAt) {
        st.trailAt = now + 130;
        emitPawTrail(st.x, st.y, st.facing);
        if (Math.random() < 0.5) emitDashPuff(st.x - st.facing * 12, st.y, st.facing, { count: 1 });
      }
    }
    return;
  }

  if (now >= st.until) {
    if (st.state === 'sleep' && Math.random() < 0.55) {
      const wake = Math.random() < 0.4 ? 'yawn' : 'stretch';
      setPose(a, wake, '🥱', now + 2200 + Math.random() * 900);
    } else {
      decideNext(a, now, period);
    }
  }
}

// ─────────────────────────────────────────────────────────────
// DOM
// ─────────────────────────────────────────────────────────────
function buildActorInner(catId, dispName, costume) {
  // v131: 날씨 반응 소품·의상 오버레이 — 비 오면 우산 · 눈 오면 목도리 · 밤이면 은은한 손랜턴 글로우
  // (표시 여부는 .world-viewport[data-wx-cond/data-wx-mood] CSS가 제어한다)
  // v138: WEATHER_CAT_PROPS_ENABLED=false 이면 소품 3종을 아예 렌더링하지 않는다 — 고양이 본연 모습만
  const wxProps = WEATHER_CAT_PROPS_ENABLED
    ? `
    <span class="cat-wx-acc cat-wx-umbrella" aria-hidden="true">${nicon('umbrella')}</span>
    <span class="cat-wx-acc cat-wx-scarf" aria-hidden="true">${nicon('scarf')}</span>
    <span class="cat-wx-acc cat-wx-lantern" aria-hidden="true">${nicon('lantern')}</span>`
    : '';
  return `
    <div class="room-cat-shadow"></div>
    <div class="room-cat-body">
      <div class="room-cat-flip">
        ${render3DCatActorInner(catId, dispName, costume || 'none')}
      </div>
    </div>${wxProps}
    <div class="cat-emote-pop"></div>
  `;
}

function applyActorTransform(a) {
  const st = a.st;
  const sc = depthScale(st.y, a.bounds || WALK_BOUNDS);
  a.el.style.transform = `translate3d(${st.x.toFixed(1)}px, ${st.y.toFixed(1)}px, 0) translate(-50%, -74%) scale(${sc.toFixed(3)})`;
  const zi = Math.round(st.y - (a.zBase || 0));
  if (a.zi !== zi) {
    a.el.style.zIndex = String(zi);
    a.zi = zi;
  }
  const flipEl = a.flipEl;
  if (flipEl) {
    const left = st.facing < 0;
    if (a.faceLeft !== left) {
      flipEl.classList.toggle('face-left', left);
      a.faceLeft = left;
    }
  }
}

function createActor(catId, cat, costume, dispName, idx, now) {
  const el = document.createElement('div');
  el.className = 'room-cat-actor world-cat-actor state-idle';
  el.dataset.worldCatId = catId;
  el.dataset.worldCat = catId;
  el.dataset.costume = costume || 'none';
  el.dataset.action = 'pet-world-cat';
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', `${dispName} 쓰다듬기`);
  el.title = `${dispName} 쓰다듬기`;
  el.style.width = `${BASE_CAT_W}px`;
  el.innerHTML = buildActorInner(catId, dispName, costume);
  decodePoseImages(el);

  // v106: 모든 고양이는 마을에서 출발해 열린 모든 존을 자유롭게 오간다
  // (8마리 넘으면 같은 스폰 자리를 나눠 쓰므로 겹치지 않게 더 흩어 놓는다)
  const bounds = WALK_BOUNDS;
  const spawn = SPAWN_POINTS[idx % SPAWN_POINTS.length];
  const spread = 1 + Math.floor(idx / SPAWN_POINTS.length) * 1.6;
  let sx = clamp(spawn[0] + (Math.random() - 0.5) * 28 * spread, bounds.x1 + 10, bounds.x2 - 10);
  let sy = clamp(spawn[1] + (Math.random() - 0.5) * 22 * spread, bounds.y1 + 10, bounds.y2 - 10);
  // v107: 스폰 지점이 계절 장애물(크리스마스 트리)과 겹치면 가까운 빈 잔디로 옮겨 갇히지 않게
  { const sp = snapToWalkable(sx, sy, roamState); sx = sp.x; sy = sp.y; }

  const a = {
    el,
    catId,
    st: {
      x: sx, y: sy, tx: sx, ty: sy,
      facing: idx % 2 === 0 ? 1 : -1,
      state: 'idle', emote: '', until: now, petUntil: 0,
      path: null, travelTo: null, areaId: getRoamAreaAt(sx, sy, roamState),
      chaseRunner: false, chaseTargetId: null, chaseUntil: 0, chaseReplanAt: 0,
      chaseCooldownUntil: 0, greetCooldownUntil: 0, trailAt: 0
    },
    costume: costume || 'none',
    bounds,
    spawnX: sx,
    spawnY: sy,
    isWalkable: (x, y) => isRoamWalkable(x, y, roamState),
    name: dispName,
    poseClass: '',
    lastMood: '',
    zi: -1,
    faceLeft: null,
    flipEl: el.querySelector('.room-cat-flip'),
    emoteEl: el.querySelector('.cat-emote-pop')
  };
  setPose(a, 'idle', '', now + 200 + idx * 180);
  applyActorTransform(a);

  // v129: 첫 화면부터 활기가 느껴지게 — 첫 두 마리는 바로 줌미즈(우다다) 질주로 출발!
  if (idx === 0 || idx === 1) {
    if (!startZoomies(a, now)) startWalk(a, now, 180, 430, true);
  } else if (Math.random() < 0.42) {
    startWalk(a, now, 160, 420, true);
  } else {
    startWalk(a, now, 120, 360, false);
  }
  applyActorTransform(a);
  return a;
}

function rebuildActor(a, cat, costume, dispName) {
  a.el.dataset.costume = costume || 'none';
  a.el.setAttribute('aria-label', `${dispName} 쓰다듬기`);
  a.el.title = `${dispName} 쓰다듬기`;
  a.el.innerHTML = buildActorInner(a.el.dataset.worldCatId, dispName, costume);
  a.costume = costume || 'none';
  a.name = dispName;
  a.flipEl = a.el.querySelector('.room-cat-flip');
  a.emoteEl = a.el.querySelector('.cat-emote-pop');
  a.poseClass = '';
  a.lastMood = '';
  a.faceLeft = null;
  a.zi = -1;
  // 현재 포즈 상태를 새 DOM에 다시 적용
  const prevState = a.st.state;
  const prevEmote = a.st.emote;
  a.st.state = '';
  setPose(a, prevState, prevEmote, a.st.until);
  applyActorTransform(a);
  decodePoseImages(a.el);
}

function syncActors(app) {
  const now = performance.now();
  roamState = app.state;
  const owned = (app.state?.ownedCats || []).filter(id => CATS.some(c => c.id === id));
  const costumes = app.state?.catCostumes || {};

  // 더 이상 보유하지 않은 고양이 제거
  for (const [catId, a] of actors) {
    if (!owned.includes(catId)) {
      a.el.remove();
      actors.delete(catId);
    }
  }

  owned.forEach((catId, idx) => {
    const cat = CATS.find(c => c.id === catId);
    if (!cat) return;
    const costume = costumes[catId] || 'none';
    const dispName = getCatDisplayName(cat, app.state);
    let a = actors.get(catId);
    if (!a) {
      a = createActor(catId, cat, costume, dispName, idx, now);
      actors.set(catId, a);
      layerEl.appendChild(a.el);
    } else if (a.costume !== costume || a.name !== dispName) {
      rebuildActor(a, cat, costume, dispName);
    } else if (!a.el.isConnected) {
      layerEl.appendChild(a.el);
    }
    applyActorTransform(a);
  });
}

// ─────────────────────────────────────────────────────────────
// 공개 API
// ─────────────────────────────────────────────────────────────

// renderWorld()가 worldRoot.innerHTML을 갈아끼운 뒤 호출: 영속 레이어를 새 마운트 자리에 다시 붙인다
export function mountWorldCats(rootEl, app) {
  if (!rootEl) return;
  roamState = app?.state || roamState;
  ensureLayer();
  const mount = rootEl.querySelector('#worldCatsMount');
  if (mount) {
    if (layerEl.parentNode !== mount) mount.replaceWith(layerEl);
  } else if (!layerEl.isConnected) {
    const canvas = rootEl.querySelector('.world-canvas') || rootEl;
    canvas.appendChild(layerEl);
  }
  layerPaused = !isLive(app);
  layerEl.classList.toggle('is-paused', layerPaused);
  attachFxLayerToCanvas();
  syncActors(app);
}

// render()에서 activeTab·분할 패널 변화에 맞춰 레이어 표시 상태 동기화
export function syncWorldCatsPaused(app) {
  if (!layerEl) return;
  layerPaused = !isLive(app);
  layerEl.classList.toggle('is-paused', layerPaused);
  if (fxEl) fxEl.classList.toggle('is-paused', layerPaused);
}

// v129: 추격/만남 인사 판정 순수 헬퍼 (테스트·튜닝용)
const CHASE_ELIGIBLE = (s) => s && (s.state === 'walk' || s.state === 'run' || s.state === 'idle');
export function shouldStartChase(sa, sb, now, isNight, rand = Math.random) {
  if (!CHASE_ELIGIBLE(sa) || !CHASE_ELIGIBLE(sb)) return null;
  if ((sa.chaseCooldownUntil || 0) > now || (sb.chaseCooldownUntil || 0) > now) return null;
  const d = Math.hypot(sa.x - sb.x, sa.y - sb.y);
  if (d < 100 || d > 720) return null;
  if (rand() > (isNight ? 0.24 : 0.42)) return null;
  return rand() < 0.5 ? 'a' : 'b';
}
export function shouldStartGreet(sa, sb, now, isNight, rand = Math.random) {
  if (!CHASE_ELIGIBLE(sa) || !CHASE_ELIGIBLE(sb)) return false;
  if ((sa.greetCooldownUntil || 0) > now || (sb.greetCooldownUntil || 0) > now) return false;
  const d = Math.hypot(sa.x - sb.x, sa.y - sb.y);
  if (d < 30 || d > 150) return false;
  if (rand() > (isNight ? 0.25 : 0.6)) return false;
  return true;
}
// 장애물 회피 불변식 검증용 — 두 점을 잇는 직선 전체가 산책 가능한지
export function isRoamLineClear(x1, y1, x2, y2, state) {
  return lineWalkable(x1, y1, x2, y2, state);
}

// v129: 추격·만남 인사 같은 둘 사이 상호작용 — 0.24초 간격으로만 검사한다
let socialTimer = 0;
let chaseNextAt = 0;
function stepSocial(dt, now, period) {
  socialTimer -= dt;
  if (socialTimer > 0) return;
  socialTimer = 0.24;
  const isNight = period === 'night';
  const list = [];
  for (const a of actors.values()) {
    if (a.fixedLane || !a.el.isConnected) continue;
    const st = a.st;
    if (st.petUntil && now < st.petUntil) continue;
    if (st.state === 'sleep' || st.state === 'loaf' || st.state === 'wink' || st.state === 'groom' || st.state === 'greet' || st.state === 'stretch') continue;
    list.push(a);
  }
  if (list.length < 2) return;
  // 1) 추격전 시작 — 가까운(100~720px) 두 마리, 쿨다운 경과 (인사 직후면 바로 추격전으로 이어진다)
  if (now >= chaseNextAt) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        const who = shouldStartChase(a.st, b.st, now, isNight);
        if (!who) continue;
        const chaser = who === 'a' ? a : b, runner = who === 'a' ? b : a;
        if (startChasePair(chaser, runner, now)) {
          chaseNextAt = now + 12000 + Math.random() * 9000;
          return;
        }
      }
    }
  }
  // 2) 만남 인사 — 가까이 스치는 두 마리(30~150px)
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (!shouldStartGreet(a.st, b.st, now, isNight)) continue;
      startGreet(a, b, now);
      return;
    }
  }
}

// runCatMotionLoop에서 매 프레임 호출
export function stepWorldCats(dt, now, app, period) {
  if (!layerEl) return;
  if (app?.state) roamState = app.state;
  if (!isLive(app)) {
    if (!layerPaused) {
      layerPaused = true;
      layerEl.classList.add('is-paused');
      if (fxEl) fxEl.classList.add('is-paused');
    }
    return;
  }
  if (layerPaused) {
    layerPaused = false;
    layerEl.classList.remove('is-paused');
    if (fxEl) fxEl.classList.remove('is-paused');
  }
  for (const a of actors.values()) {
    stepActor(a, dt, now, period);
    applyActorTransform(a);
  }
  stepSocial(dt, now, period);
}

// ─────────────────────────────────────────────────────────────
// v104: 존 마스코트 — 마을 산책 고양이(8종)와 완전히 같은 모션 파이프라인
//   · 렌더: renderZoneMascotSvg가 room-cat-actor + 5포즈 opacity 레이어로 그린다
//   · 구동: 같은 stepActor/decideNext 상태 머신 (걷기·달리기·윙크·그루밍·기지개·낮잠·idle,
//           같은 속도·지속시간·바운스·플립 전환 → CSS 좌우 미끄러짐/찌그러지는 반전 제거)
//   · 범위: zone.mascotLane(존 로컬 좌표) 안을 산책, 크기는 같은 depthScale(존 경계 기준)
// ─────────────────────────────────────────────────────────────
const MASCOT_BASE_W = 122;   // 마을 고양이(104)보다 살짝 큰 마스코트 프레임
const mascotActors = new Map(); // zoneId -> actor

function getMascotLane(zoneId) {
  const zone = getZoneById(zoneId);
  if (!zone) return null;
  const lane = zone.mascotLane || { x1: 560, x2: 1240, y1: 890, y2: 1020 };
  // 마스코트는 zone-strip(존 로컬 좌표계) 안에 있으므로 영역·위치 모두 존 로컬 좌표를 쓴다
  return { zone, bounds: { x1: lane.x1, x2: lane.x2, y1: lane.y1, y2: lane.y2 } };
}

function getMascotEls() {
  return Array.from(document.querySelectorAll('.zone-mascot[data-mascot-zone]'));
}

function createMascotActor(zoneId, el, now) {
  const lane = getMascotLane(zoneId);
  if (!lane) return null;
  const b = lane.bounds;
  const sx = (b.x1 + b.x2) / 2 + (Math.random() - 0.5) * 180;
  const sy = b.y1 + (b.y2 - b.y1) * (0.3 + Math.random() * 0.4);
  el.style.width = `${MASCOT_BASE_W}px`;
  const a = {
    el,
    zoneId,
    catId: `mascot:${zoneId}`,
    fixedLane: true,
    bounds: b,
    // v126: 노래방 에코는 무대 데크 위(y 840~890)를 걸으므로 placed 무대 소품(z 890)보다 앞에 서도록 보정
    zBase: zoneId === 'karaoke' ? -90 : 0,
    isWalkable: (x, y) => x >= b.x1 && x <= b.x2 && y >= b.y1 && y <= b.y2,
    st: {
      x: sx, y: sy, tx: sx, ty: sy,
      facing: Math.random() < 0.5 ? 1 : -1,
      state: 'idle', emote: '', until: now, petUntil: 0,
      path: null, travelTo: null, chaseRunner: false, chaseTargetId: null, chaseUntil: 0,
      chaseReplanAt: 0, chaseCooldownUntil: 0, greetCooldownUntil: 0, trailAt: 0
    },
    poseClass: '',
    lastMood: '',
    zi: -1,
    faceLeft: null,
    flipEl: el.querySelector('.room-cat-flip'),
    emoteEl: el.querySelector('.cat-emote-pop')
  };
  setPose(a, 'idle', '', now + 200);
  applyActorTransform(a);
  // 화면에 들어오자마자 살아 움직이도록 바로 산책/달리기 목표를 잡는다 (마을 고양이와 같음)
  if (Math.random() < 0.28) startWalk(a, now, 120, 300, true);
  else startWalk(a, now, 100, 280, false);
  applyActorTransform(a);
  return a;
}

function rebindMascotActor(a, el) {
  a.el = el;
  a.flipEl = el.querySelector('.room-cat-flip');
  a.emoteEl = el.querySelector('.cat-emote-pop');
  a.poseClass = '';
  a.lastMood = '';
  a.faceLeft = null;
  a.zi = -1;
  el.style.width = `${MASCOT_BASE_W}px`;
  setPose(a, a.st.state || 'idle', a.st.emote || '', a.st.until);
  applyActorTransform(a);
}

export function stepZoneMascots(dt, now, app, period) {
  if (!isLive(app)) return;
  const els = getMascotEls();
  if (!els.length) return;
  const live = new Set();
  for (const el of els) {
    const zoneId = el.dataset.mascotZone;
    live.add(zoneId);
    let a = mascotActors.get(zoneId);
    if (!a) {
      a = createMascotActor(zoneId, el, now);
      if (a) mascotActors.set(zoneId, a);
    } else if (a.el !== el) {
      // renderWorld()가 존을 다시 그리면 새 요소에 기존 위치·상태를 이어 붙인다
      rebindMascotActor(a, el);
    }
    if (!a) continue;
    stepActor(a, dt, now, period);
    applyActorTransform(a);
  }
  for (const [zoneId, a] of mascotActors) {
    if (!live.has(zoneId) || !a.el.isConnected) mascotActors.delete(zoneId);
  }
}

export function getZoneMascotDebug() {
  const out = {};
  for (const [zoneId, a] of mascotActors) {
    out[zoneId] = {
      state: a.st.state, until: Math.round(a.st.until),
      x: +a.st.x.toFixed(1), y: +a.st.y.toFixed(1), facing: a.st.facing
    };
  }
  return out;
}

// 쓰다듬기 반응: 하트 버스트 + 짧은 한마디 말풍선 + 윙크(이미 petCat이 하트/퀘스트 담당)
export function reactWorldCat(catId, quote = '', opts = {}) {
  ensureLayer();
  attachFxLayerToCanvas();
  const a = actors.get(catId);
  if (!a) return;
  const fxHost = fxEl && fxEl.isConnected ? fxEl : layerEl;
  const now = performance.now();
  a.st.petUntil = now + PET_HOLD_MS;
  setPose(a, 'wink', '😉💕', a.st.petUntil);
  applyActorTransform(a);

  const st = a.st;
  // 이전 말풍선이 남아 있으면 정리
  fxHost.querySelectorAll(`.world-cat-bubble[data-cat-id="${catId}"]`).forEach(el => el.remove());

  const bubble = document.createElement('div');
  bubble.className = 'world-cat-bubble';
  bubble.dataset.catId = catId;
  bubble.style.left = `${st.x.toFixed(0)}px`;
  bubble.style.top = `${(st.y - 96).toFixed(0)}px`;
  const name = opts.name || a.name || '';
  const bonus = opts.jellyBonus ? `<span class="wcb-bonus">🐾 +${escapeHtml(opts.jellyBonus)}</span>` : '';
  bubble.innerHTML = `<span class="wcb-name">${escapeHtml(name)}</span><span class="wcb-text">${escapeHtml(quote)}</span>${bonus}`;
  fxHost.appendChild(bubble);
  setTimeout(() => bubble.remove(), 2800);

  // 하트 버스트
  for (let i = 0; i < 4; i++) {
    const h = document.createElement('span');
    h.className = 'world-cat-heart';
    h.textContent = i === 0 ? '💖' : (i === 1 ? '💕' : '♥');
    h.style.left = `${(st.x + (Math.random() - 0.5) * 54).toFixed(0)}px`;
    h.style.top = `${(st.y - 54 - Math.random() * 18).toFixed(0)}px`;
    h.style.setProperty('--hx', `${((Math.random() - 0.5) * 46).toFixed(0)}px`);
    h.style.animationDelay = `${(i * 90).toFixed(0)}ms`;
    fxHost.appendChild(h);
    setTimeout(() => h.remove(), 1300 + i * 90);
  }
}

export function getWorldCatDebug() {
  const out = {};
  for (const [id, a] of actors) {
    out[id] = {
      x: +a.st.x.toFixed(1), y: +a.st.y.toFixed(1),
      state: a.st.state, emote: a.st.emote,
      mood: a.el.dataset.catMood || a.st.state,
      facing: a.st.facing,
      chaseRunner: !!a.st.chaseRunner,
      chaseTarget: a.st.chaseTargetId || null,
      speed: speedOfState(a.st.state),
      area: getRoamAreaAt(a.st.x, a.st.y, roamState),
      areaStored: a.st.areaId || 'village',
      travelTo: a.st.travelTo || null,
      pathLeft: a.st.path ? a.st.path.length : 0
    };
  }
  return out;
}

export const WORLD_CATS_META = { WORLD_W, WORLD_H, BASE_CAT_W };
