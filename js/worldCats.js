// 냥이네 마법의 레시피 - v79: 마을 전체 배경 자유 산책 고양이들
// v106: 통합 자유 산책 — 존별 고양이 따로 배치를 없애고, 수집한 모든 고양이가
// 중앙 마을 + 지금 열린 모든 존(실험실·캠핑장·노래방·게임존)을 하나의 산책 구역으로 자유롭게 오간다.
// 입양(수집)한 고양이 전원이 걷고 달리고 낮잠 자며 살아 움직이는 레이어. 기존 room-cat-actor 포즈/의상 CSS를 그대로 재사용한다.
import { CATS, getCatDisplayName } from './data.js';
import { render3DCatActorInner } from './art/cats.js';
import { getZoneById, getRoamZoneIds, VILLAGE_X, VILLAGE_Y, TOTAL_WORLD_WIDTH, TOTAL_WORLD_HEIGHT } from './zones.js';
import { isChristmasEventActive, XMAS_SPOT_OBSTACLE } from './christmas.js';

const WORLD_W = 1800;
const WORLD_H = 1260;
const BASE_CAT_W = 104;      // 마을 캔버스 기준 고양이 프레임 폭(px)
const WALK_SPEED = 42;       // px/s (세계 좌표)
const RUN_SPEED = 126;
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
  'state-sleep', 'state-groom', 'state-stretch'
];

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

// v129: 빠른 배치로 지정한 '선호 존' — 강제 배치가 아니라 산책 목적지 편향으로만 쓴다.
// (v106 통합 자유 산책 유지: 70%는 선호 존으로, 나머지는 지금처럼 자유롭게)
export const PREFERRED_ZONE_BIAS = 0.7;
export function getPreferredZoneId(state, catId) {
  const zoneId = state?.catZones?.[catId];
  if (!zoneId || zoneId === 'village') return null;
  return getRoamZoneIds(state).includes(zoneId) ? zoneId : null;
}
export function pickRoamDest(dests, preferredZoneId, rand = Math.random) {
  if (!dests.length) return null;
  if (preferredZoneId && dests.includes(preferredZoneId) && rand() < PREFERRED_ZONE_BIAS) return preferredZoneId;
  return dests[Math.floor(rand() * dests.length)];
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
  const dest = pickRoamDest(dests, getPreferredZoneId(state, a.catId));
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
  const cls = `state-${state}`;
  if (a.poseClass !== cls) {
    a.el.classList.remove(...STATE_CLASSES);
    a.el.classList.add(cls);
    a.poseClass = cls;
  }
  const emoteEl = a.emoteEl;
  if (emoteEl && emoteEl.textContent !== st.emote) {
    emoteEl.textContent = st.emote;
  }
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
  // v106: roam = 열린 다른 구역으로 떠나는 긴 산책 여행
  const weights = isNight
    ? { roam: 0.05, walk: 0.30, run: 0.07, idle: 0.05, wink: 0.06, groom: 0.05, stretch: 0.04, sleep: 0.36 }
    : { roam: 0.12, walk: 0.36, run: 0.10, idle: 0.07, wink: 0.09, groom: 0.07, stretch: 0.05, sleep: isSunset ? 0.13 : 0.09 };

  let acc = 0;
  const pick = (key) => { acc += weights[key]; return r < acc; };

  if (pick('roam')) {
    if (a.fixedLane || !startRoamTravel(a, now, isNight)) startWalk(a, now, 110, 330, false);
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
  } else {
    setPose(a, 'sleep', 'zZ', now + 5200 + Math.random() * 3600);
  }
}

function stepActor(a, dt, now, period) {
  const st = a.st;

  // 쓰다듬기 반응 중에는 제자리에서 윙크
  if (st.petUntil) {
    if (now < st.petUntil) {
      if (st.state !== 'wink') setPose(a, 'wink', '😉💕', st.petUntil);
      return;
    }
    st.petUntil = 0;
    st.until = now;
  }

  if (st.state === 'walk' || st.state === 'run') {
    if (st.path && st.path.length) { st.tx = st.path[0].x; st.ty = st.path[0].y; }
    const dx = st.tx - st.x;
    const dy = st.ty - st.y;
    const dist = Math.hypot(dx, dy);
    const speed = st.state === 'run' ? RUN_SPEED : WALK_SPEED;
    const stepLen = speed * dt;

    if (dist <= stepLen + 0.4 || (!st.path && (dist <= 1.5 || now >= st.until))) {
      if (dist <= stepLen + 1) { st.x = st.tx; st.y = st.ty; }
      if (st.path && st.path.length) {
        st.path.shift();
        if (st.path.length) {
          // 여행 계속 — 다음 웨이포인트로
          if (Math.abs(st.path[0].x - st.x) > 0.5) st.facing = st.path[0].x >= st.x ? 1 : -1;
          if (st.until < now + 1500) st.until = now + 1500;
          return;
        }
        st.path = null;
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
      if (st.path && st.path.length > 1) { st.path.shift(); return; }
      const wasRun = st.state === 'run';
      startWalk(a, now, 90, wasRun ? 300 : 230, wasRun);
      return;
    }
    st.x = nx;
    st.y = ny;
    if (Math.abs(dx) > 0.4) st.facing = dx >= 0 ? 1 : -1;
    return;
  }

  if (now >= st.until) {
    if (st.state === 'sleep' && Math.random() < 0.55) {
      setPose(a, 'stretch', '🥱', now + 2200 + Math.random() * 900);
    } else {
      decideNext(a, now, period);
    }
  }
}

// ─────────────────────────────────────────────────────────────
// DOM
// ─────────────────────────────────────────────────────────────
function buildActorInner(catId, dispName, costume, isRepresentative = false) {
  return `
    <div class="room-cat-shadow"></div>
    <div class="room-cat-body">
      <div class="room-cat-flip">
        ${render3DCatActorInner(catId, dispName, costume || 'none')}
      </div>
    </div>
    ${isRepresentative ? `<div class="rep-cat-ribbon" aria-hidden="true"><span class="rep-cat-name">${escapeHtml(dispName)}</span></div>` : ''}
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

function createActor(catId, cat, costume, dispName, idx, now, isRepresentative = false) {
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
  el.innerHTML = buildActorInner(catId, dispName, costume, isRepresentative);
  el.classList.toggle('is-representative', !!isRepresentative);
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
    isRepresentative: !!isRepresentative,
    st: {
      x: sx, y: sy, tx: sx, ty: sy,
      facing: idx % 2 === 0 ? 1 : -1,
      state: 'idle', emote: '', until: now, petUntil: 0,
      path: null, travelTo: null, areaId: getRoamAreaAt(sx, sy, roamState)
    },
    costume: costume || 'none',
    bounds,
    isWalkable: (x, y) => isRoamWalkable(x, y, roamState),
    name: dispName,
    poseClass: '',
    zi: -1,
    faceLeft: null,
    flipEl: el.querySelector('.room-cat-flip'),
    emoteEl: el.querySelector('.cat-emote-pop')
  };
  setPose(a, 'idle', '', now + 200 + idx * 180);
  applyActorTransform(a);

  // 처음부터 살아 움직이도록 바로 산책/달리기 목표를 하나 잡아 준다
  if (Math.random() < 0.3) startWalk(a, now, 120, 320, true);
  else startWalk(a, now, 110, 320, false);
  applyActorTransform(a);
  return a;
}

function rebuildActor(a, cat, costume, dispName, isRepresentative = false) {
  a.el.dataset.costume = costume || 'none';
  a.el.setAttribute('aria-label', `${dispName} 쓰다듬기`);
  a.el.title = `${dispName} 쓰다듬기`;
  a.el.innerHTML = buildActorInner(a.el.dataset.worldCatId, dispName, costume, isRepresentative);
  a.el.classList.toggle('is-representative', !!isRepresentative);
  a.isRepresentative = !!isRepresentative;
  a.costume = costume || 'none';
  a.name = dispName;
  a.flipEl = a.el.querySelector('.room-cat-flip');
  a.emoteEl = a.el.querySelector('.cat-emote-pop');
  a.poseClass = '';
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
    const isRep = app.state?.representativeCatId === catId;
    let a = actors.get(catId);
    if (!a) {
      a = createActor(catId, cat, costume, dispName, idx, now, isRep);
      actors.set(catId, a);
      layerEl.appendChild(a.el);
    } else if (a.costume !== costume || a.name !== dispName || a.isRepresentative !== isRep) {
      rebuildActor(a, cat, costume, dispName, isRep);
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
    fixedLane: true,
    bounds: b,
    // v126: 노래방 에코는 무대 데크 위(y 840~890)를 걸으므로 placed 무대 소품(z 890)보다 앞에 서도록 보정
    zBase: zoneId === 'karaoke' ? -90 : 0,
    isWalkable: (x, y) => x >= b.x1 && x <= b.x2 && y >= b.y1 && y <= b.y2,
    st: {
      x: sx, y: sy, tx: sx, ty: sy,
      facing: Math.random() < 0.5 ? 1 : -1,
      state: 'idle', emote: '', until: now, petUntil: 0
    },
    poseClass: '',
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
      facing: a.st.facing,
      area: getRoamAreaAt(a.st.x, a.st.y, roamState),
      areaStored: a.st.areaId || 'village',
      travelTo: a.st.travelTo || null,
      pathLeft: a.st.path ? a.st.path.length : 0
    };
  }
  return out;
}

// v130-gpu: pixiCats.js 가 레이아웃 강제(getBoundingClientRect) 없이 고양이 위치·상태를 동기화할 수 있는 읽기 전용 스냅샷
// v132: representativeCatId 변경 직후에도 대표 여부를 읽기 전용 필드로 일관되게 제공
export function getWorldCatsSnapshot() {
  const out = [];
  const repId = roamState && typeof roamState.representativeCatId === 'string'
    ? roamState.representativeCatId
    : null;
  for (const [catId, a] of actors) {
    if (!a || !a.el || !a.el.isConnected) continue;
    const st = a.st;
    const isRep = repId ? (repId === catId) : !!a.isRepresentative;
    out.push(Object.freeze({
      id: catId,
      catId,
      kind: 'world',
      zoneId: null,
      x: st.x,
      y: st.y,
      facing: st.facing,
      state: st.state,
      costume: a.costume || 'none',
      isRepresentative: isRep,
      baseW: BASE_CAT_W,
      depthScale: depthScale(st.y, a.bounds || WALK_BOUNDS),
      zi: Math.round(st.y - (a.zBase || 0)),
      petUntil: st.petUntil || 0,
      paused: layerPaused
    }));
  }
  for (const [zoneId, a] of mascotActors) {
    if (!a || !a.el || !a.el.isConnected) continue;
    const zone = getZoneById(zoneId);
    if (!zone) continue;
    const st = a.st;
    out.push(Object.freeze({
      id: `mascot:${zoneId}`,
      catId: zoneId,
      kind: 'mascot',
      zoneId,
      x: zone.x + st.x,
      y: zone.y + st.y,
      facing: st.facing,
      state: st.state,
      costume: 'none',
      isRepresentative: false,
      baseW: MASCOT_BASE_W,
      depthScale: depthScale(st.y, a.bounds || WALK_BOUNDS),
      zi: Math.round(st.y - (a.zBase || 0)),
      petUntil: st.petUntil || 0,
      paused: layerPaused
    }));
  }
  return out;
}

export const WORLD_CATS_META = { WORLD_W, WORLD_H, BASE_CAT_W };
