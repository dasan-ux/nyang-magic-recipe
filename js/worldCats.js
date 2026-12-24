// 냥이네 마법의 레시피 - v79: 마을 전체 배경 자유 산책 고양이들
// 입양(수집)한 고양이 전원이 셰어하우스 밖 마을 전체(잔디·연못가·오솔길·가마솥 광장·우체통·정원)를
// 걷고 달리고 낮잠 자며 살아 움직이는 레이어. 기존 room-cat-actor 포즈/의상 CSS를 그대로 재사용한다.
import { CATS, getCatDisplayName } from './data.js';
import { render3DCatActorInner } from './art/cats.js';
import { getZoneById, getCatZoneId, VILLAGE_X, VILLAGE_Y } from './zones.js';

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

// v84: 존별 산책 범위. 마을은 기존 장애물 규칙, 확장 존은 존 경계 안쪽 열린 공간.
export function getZoneWalkBounds(zoneId) {
  const zone = getZoneById(zoneId);
  if (!zone || zoneId === 'village') return WALK_BOUNDS;
  return { x1: zone.x + 80, x2: zone.x + zone.width - 80, y1: zone.y + 430, y2: zone.y + 1105 };
}

export function isWorldCatWalkable(x, y, zoneId = 'village') {
  if (zoneId && zoneId !== 'village') {
    const b = getZoneWalkBounds(zoneId);
    if (x < b.x1 || x > b.x2 || y < b.y1 || y > b.y2) return false;
    const zone = getZoneById(zoneId);
    // 존 안내판(상단 중앙)과 시설 슬롯 자리를 피해 다닌다
    if (x >= zone.x + zone.width * 0.32 && x <= zone.x + zone.width * 0.68 && y <= zone.y + 560) return false;
    return true;
  }
  if (x < WALK_BOUNDS.x1 || x > WALK_BOUNDS.x2 || y < WALK_BOUNDS.y1 || y > WALK_BOUNDS.y2) return false;
  for (let i = 0; i < OBSTACLE_RECTS.length; i++) {
    const r = OBSTACLE_RECTS[i];
    if (x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2) return false;
  }
  for (let i = 0; i < OBSTACLE_CIRCLES.length; i++) {
    const c = OBSTACLE_CIRCLES[i];
    const dx = x - c.x;
    const dy = y - c.y;
    if (dx * dx + dy * dy < c.r * c.r) return false;
  }
  return true;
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
  const t = pickTarget(st.x, st.y, minD, maxD, a.zoneId || 'village', a.isWalkable || null);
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
  const weights = isNight
    ? { walk: 0.34, run: 0.08, idle: 0.06, wink: 0.06, groom: 0.05, stretch: 0.05, sleep: 0.36 }
    : { walk: 0.44, run: 0.12, idle: 0.08, wink: 0.10, groom: 0.07, stretch: 0.05, sleep: isSunset ? 0.14 : 0.10 };

  let acc = 0;
  const pick = (key) => { acc += weights[key]; return r < acc; };

  if (pick('walk')) {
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
    const dx = st.tx - st.x;
    const dy = st.ty - st.y;
    const dist = Math.hypot(dx, dy);
    const speed = st.state === 'run' ? RUN_SPEED : WALK_SPEED;
    const stepLen = speed * dt;

    if (dist <= 1.5 || now >= st.until) {
      if (dist <= stepLen + 1) { st.x = st.tx; st.y = st.ty; }
      setPose(a, 'idle', '', now + 220 + Math.random() * 420);
      return;
    }
    if (dist <= stepLen) {
      st.x = st.tx;
      st.y = st.ty;
      setPose(a, 'idle', '', now + 220 + Math.random() * 420);
      return;
    }
    const nx = st.x + (dx / dist) * stepLen;
    const ny = st.y + (dy / dist) * stepLen;
    const canWalk = a.isWalkable ? a.isWalkable(nx, ny) : isWorldCatWalkable(nx, ny, a.zoneId || 'village');
    if (!canWalk) {
      // 장애물에 막히면 현재 자리에서 새 목표로 방향을 튼다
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
function buildActorInner(catId, dispName, costume) {
  return `
    <div class="room-cat-shadow"></div>
    <div class="room-cat-body">
      <div class="room-cat-flip">
        ${render3DCatActorInner(catId, dispName, costume || 'none')}
      </div>
    </div>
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

function zoneSpawnPoint(zoneId, idx) {
  const zone = getZoneById(zoneId);
  const offsets = [[-320, 900], [0, 980], [320, 900], [-180, 1040], [180, 1040], [-420, 1020], [420, 1020], [0, 860]];
  const [ox, oy] = offsets[idx % offsets.length];
  return [zone.x + zone.width / 2 + ox, zone.y + oy];
}

function createActor(catId, cat, costume, dispName, idx, now, zoneId = 'village') {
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

  const bounds = getZoneWalkBounds(zoneId);
  const spawn = zoneId === 'village' ? SPAWN_POINTS[idx % SPAWN_POINTS.length] : zoneSpawnPoint(zoneId, idx);
  let sx = clamp(spawn[0] + (Math.random() - 0.5) * 28, bounds.x1 + 10, bounds.x2 - 10);
  let sy = clamp(spawn[1] + (Math.random() - 0.5) * 22, bounds.y1 + 10, bounds.y2 - 10);
  if (!isWorldCatWalkable(sx, sy, zoneId)) { sx = spawn[0]; sy = spawn[1]; }

  const a = {
    el,
    st: {
      x: sx, y: sy, tx: sx, ty: sy,
      facing: idx % 2 === 0 ? 1 : -1,
      state: 'idle', emote: '', until: now, petUntil: 0
    },
    costume: costume || 'none',
    zoneId,
    bounds,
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
    const zoneId = getCatZoneId(app.state, catId);
    let a = actors.get(catId);
    if (!a) {
      a = createActor(catId, cat, costume, dispName, idx, now, zoneId);
      actors.set(catId, a);
      layerEl.appendChild(a.el);
    } else if (a.zoneId !== zoneId) {
      // v84: 배치 존이 바뀌면 새 존 스폰 지점으로 이동해 그 범위에서 산책
      a.zoneId = zoneId;
      const spawn = zoneId === 'village' ? SPAWN_POINTS[idx % SPAWN_POINTS.length] : zoneSpawnPoint(zoneId, idx);
      a.st.x = spawn[0]; a.st.y = spawn[1]; a.st.tx = spawn[0]; a.st.ty = spawn[1];
      a.st.petUntil = 0;
      setPose(a, 'idle', '', now + 150);
      startWalk(a, now, 110, 320, false);
      if (a.costume !== costume || a.name !== dispName) rebuildActor(a, cat, costume, dispName);
      else if (!a.el.isConnected) layerEl.appendChild(a.el);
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
    bounds: b,
    zBase: 0,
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
      facing: a.st.facing
    };
  }
  return out;
}

export const WORLD_CATS_META = { WORLD_W, WORLD_H, BASE_CAT_W };
