// ===== v78: 실시간 날씨 · KST 시간대 감성 연출 (방 창문 & 마을 배경) =====
// - api/weather.js 로 받아 캐시해 둔 현재 하늘 상태(currentSky/currentIcon)와 KST 시각만 사용한다.
// - 모든 연출 레이어는 pointer-events: none — 가구·고양이 클릭/드래그/핸들 조작을 방해하지 않는다.
// - 기본값은 항상 'auto'(실시간 소사동 날씨 + 지금 KST 시각). 미리보기 상태는 저장하지 않는다.

import { isChristmasEventActive } from './christmas.js';

export const WEATHER_FX_WEATHER_CACHE_KEY = 'nyang_weather_widget_v4';
export const WEATHER_FX_MODES = ['auto', 'clear', 'cloudy', 'rain', 'snow', 'sunset', 'night', 'off'];

const MODE_META = {
  auto:   { glyph: '🌦️', name: '자동', toast: '날씨 효과: 자동 — 실시간 소사동 날씨와 지금 시각을 따라가요.' },
  clear:  { glyph: '☀️', name: '맑음', toast: '날씨 효과 미리보기 · ☀️ 맑음 (한 번 더 누르면 다음)' },
  cloudy: { glyph: '☁️', name: '흐림', toast: '날씨 효과 미리보기 · ☁️ 흐림 (한 번 더 누르면 다음)' },
  rain:   { glyph: '🌧️', name: '비',   toast: '날씨 효과 미리보기 · 🌧️ 비 (한 번 더 누르면 다음)' },
  snow:   { glyph: '❄️', name: '눈',   toast: '날씨 효과 미리보기 · ❄️ 눈 (한 번 더 누르면 다음)' },
  sunset: { glyph: '🌇', name: '노을', toast: '날씨 효과 미리보기 · 🌇 노을 (한 번 더 누르면 다음)' },
  night:  { glyph: '🌙', name: '밤',   toast: '날씨 효과 미리보기 · 🌙 밤하늘 (한 번 더 누르면 다음)' },
  off:    { glyph: '🚫', name: '끔',   toast: '날씨 효과를 껐어요. 한 번 더 누르면 자동으로 돌아와요.' }
};

const COND_GLYPH = { clear: '☀️', cloudy: '☁️', rain: '🌧️', snow: '❄️' };

let previewMode = 'auto'; // 'auto' | 'clear' | 'cloudy' | 'rain' | 'snow' | 'sunset' | 'night' | 'off'
let snapshot = null;     // { sky, icon, temp } — 실시간 날씨 캐시의 현재 하늘 상태

function safeGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

// KST(UTC+9) 기준 현재 시각 — 기기 시간대와 무관하게 소사동 시각으로 연출
export function getKstHour(now = new Date()) {
  return (now.getUTCHours() + 9) % 24;
}

// v131: KST 밤(18:00~06:00)의 '맑음(☀)'은 태양이 아니라 달(🌙) 아이콘으로 보여 준다
export function isKstNightHour(hour) {
  return hour >= 18 || hour < 6;
}
export function resolveWeatherWidgetIcon(iconStr, now = new Date()) {
  const raw = String(iconStr || '').trim();
  const isClearSun = raw === 'sun' || raw === '☀' || raw === '☀️' || raw.startsWith('☀');
  if (isClearSun && isKstNightHour(getKstHour(now))) return '🌙';
  return raw || '⛅';
}

// 시간대 무드: 아침 06~10 / 낮 10~17 / 노을 17~19 / 밤 19~06
export function getKstMood(now = new Date()) {
  const h = getKstHour(now);
  if (h >= 6 && h < 10) return 'morning';
  if (h >= 10 && h < 17) return 'day';
  if (h >= 17 && h < 19) return 'sunset';
  return 'night';
}

// 하늘 상태 문자열(예: 맑음·구름많음·흐림·비·소나기·눈·진눈깨비) → clear | cloudy | rain | snow
export function classifyWeather(skyText, iconText) {
  const t = `${skyText || ''} ${iconText || ''}`;
  if (/진눈깨비|눈|❄|🌨/.test(t)) return 'snow';
  if (/비|소나기|뇌우|이슬비|우박|🌧|⛈|🌦/.test(t)) return 'rain';
  if (/흐림|구름|안개|먼지|연무|박무|☁|⛅|🌫/.test(t)) return 'cloudy';
  return 'clear';
}

// 실시간 날씨 페이로드(app.js applyWeatherWidgetData)에서 현재 하늘 상태만 기억한다
export function setWeatherSnapshot(data) {
  if (!data || typeof data !== 'object') return;
  const sky = typeof data.currentSky === 'string' ? data.currentSky : '';
  const icon = typeof data.currentIcon === 'string' ? data.currentIcon : '';
  if (!sky && !icon) return;
  snapshot = { sky, icon, temp: (typeof data.currentTemp === 'number' && Number.isFinite(data.currentTemp)) ? data.currentTemp : null };
  syncWeatherFxDom();
}

// v109: 실시간 날씨 스냅샷 비우기 (날씨 정보가 없을 때의 중립 상태로 되돌림 — 테스트·디버그용)
export function clearWeatherSnapshot() {
  snapshot = null;
  syncWeatherFxDom();
}

// 첫 렌더 전에 캐시된 날씨가 있으면 바로 반영 (없으면 날씨 응답이 올 때 sync)
export function initWeatherSkyFx() {
  previewMode = 'auto';
  snapshot = null;
  try {
    const raw = safeGet(WEATHER_FX_WEATHER_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const d = parsed && parsed.data;
    if (!d) return;
    snapshot = {
      sky: typeof d.currentSky === 'string' ? d.currentSky : '',
      icon: typeof d.currentIcon === 'string' ? d.currentIcon : '',
      temp: (typeof d.currentTemp === 'number' && Number.isFinite(d.currentTemp)) ? d.currentTemp : null
    };
  } catch { /* 캐시가 깨졌으면 날씨 응답을 기다린다 */ }
}

// 지금 적용할 연출 상태 (미리보기 > 자동)
export function getWeatherFxState(now = new Date()) {
  const liveMood = getKstMood(now);
  const liveCond = snapshot ? classifyWeather(snapshot.sky, snapshot.icon) : 'clear';
  let mood = liveMood;
  let cond = liveCond;
  let active = true;
  if (previewMode === 'off') {
    active = false;
  } else if (previewMode === 'sunset') {
    mood = 'sunset';
    cond = 'clear';
  } else if (previewMode === 'night') {
    mood = 'night';
    cond = 'clear';
  } else if (previewMode !== 'auto') {
    cond = previewMode;
  } else if (isChristmasEventActive(now)) {
    cond = 'snow';
  }
  return { mode: previewMode, mood, cond, active, liveMood, liveCond, hasSnapshot: !!snapshot };
}

function fxClassNames(st) {
  return `weather-fx mood-${st.mood} cond-${st.cond}${st.active ? '' : ' fx-off'}`;
}

// 방 상단 시간 배지 글자 — 자동이면 (날씨 아이콘 + 시간대 문구), 미리보기면 (아이콘 + 모드 이름)
export function getWeatherBadgeLabel(timeLabel = '') {
  const st = getWeatherFxState();
  if (st.mode === 'auto') {
    const glyph = snapshot ? (COND_GLYPH[st.cond] || '🌦️') : '🌦️';
    return `${glyph} ${timeLabel || ''}`.trim();
  }
  const meta = MODE_META[st.mode] || MODE_META.auto;
  return `${meta.glyph} ${meta.name}`;
}

export function getWeatherBadgeTitle() {
  const st = getWeatherFxState();
  const cur = st.mode === 'auto'
    ? `자동 (실시간 소사동 날씨 · 지금 시각)`
    : `${MODE_META[st.mode].name} 미리보기`;
  return `날씨 효과: ${cur} — 눌러서 순환 (자동·맑음·흐림·비·눈·노을·밤·끔)`;
}

function escapeAttr(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// 방 위쪽 시간 배지 버튼 HTML — 렌더 직후에도 상태 속성이 바로 맞도록 여기서 통째로 만든다
export function renderWeatherBadge(timeLabel = '') {
  const st = getWeatherFxState();
  const title = getWeatherBadgeTitle();
  return `<button type="button" class="pill-badge time-badge weather-cycle-btn" id="houseWeatherBadge" data-action="cycle-weather-fx" data-time-label="${escapeAttr(timeLabel)}" data-fx-mode="${st.mode}" data-fx-mood="${st.mood}" data-fx-cond="${st.cond}" title="${escapeAttr(title)}" aria-label="${escapeAttr(title)}">${escapeAttr(getWeatherBadgeLabel(timeLabel))}</button>`;
}

// 배지 클릭: 자동 → 맑음 → 흐림 → 비 → 눈 → 노을 → 밤 → 끔 → 자동 ...
export function cycleWeatherPreview() {
  const i = WEATHER_FX_MODES.indexOf(previewMode);
  previewMode = WEATHER_FX_MODES[(i + 1) % WEATHER_FX_MODES.length];
  syncWeatherFxDom();
  const meta = MODE_META[previewMode] || MODE_META.auto;
  return { mode: previewMode, glyph: meta.glyph, name: meta.name, toast: meta.toast, state: getWeatherFxState() };
}

// 전체 재렌더 없이 이미 그려진 연출 레이어·배지의 클래스/글자만 맞춘다 (날씨 응답·30초 시계·미리보기 클릭 공용)
export function syncWeatherFxDom() {
  const st = getWeatherFxState();
  const cls = fxClassNames(st);
  document.querySelectorAll('.weather-fx').forEach((el) => {
    const base = el.dataset.fxBase || (el.classList.contains('world-weather-fx') ? 'world-weather-fx' : 'weather-fx-layer');
    el.className = `${base} ${cls}`;
    el.dataset.fxMode = st.mode;
    el.dataset.fxMood = st.mood;
    el.dataset.fxCond = st.cond;
    el.dataset.fxActive = st.active ? '1' : '0';
  });
  const badge = document.getElementById('houseWeatherBadge');
  if (badge) {
    const timeLabel = badge.dataset.timeLabel || '';
    const title = getWeatherBadgeTitle();
    badge.textContent = getWeatherBadgeLabel(timeLabel);
    badge.title = title;
    badge.setAttribute('aria-label', title);
    badge.dataset.fxMode = st.mode;
    badge.dataset.fxMood = st.mood;
    badge.dataset.fxCond = st.cond;
  }
  // v131: 마을 산책 고양이의 날씨 반응 소품·의상 오버레이(우산·목도리·손랜턴)를 여닫는 속성
  document.querySelectorAll('.world-viewport').forEach((el) => {
    el.dataset.wxCond = st.active ? st.cond : 'off';
    el.dataset.wxMood = st.mood;
    el.dataset.wxActive = st.active ? '1' : '0';
    el.dataset.wxMode = st.mode;
  });
  // v131: 실내 비·눈 낙하 레이어를 항상 창문 유리 안쪽으로 제한한다 (Pixi 비활성·폴백에서도 동작)
  confineRoomWeatherFx();
}

// ===== 경량 파티클 (순수 CSS transform 애니메이션 · 고정 시드라 매 렌더 같은 모양) =====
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
function rnd(r, min, max) {
  return Math.round((min + r() * (max - min)) * 100) / 100;
}

function renderStars({ count, seed, xMin, xMax, yMin, yMax, sMin, sMax }) {
  const r = makeRand(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = rnd(r, xMin, xMax);
    const y = rnd(r, yMin, yMax);
    const s = rnd(r, sMin, sMax);
    const dur = rnd(r, 2.6, 4.8);
    const delay = rnd(r, -4, 0);
    const op = rnd(r, 0.55, 0.95);
    out += `<span class="wfx-star" style="left:${x}%;top:${y}%;--s:${s}px;--t:${dur}s;--d:${delay}s;--op:${op}"></span>`;
  }
  return out;
}

// 밤하늘 창문 주변의 작은 반짝이 별(✦) — 점 별들 사이에 몇 개만 은은하게
function renderStarGlyphs(spots) {
  const glyph = ['✦', '✧'];
  return spots.map(([x, y], i) => `<span class="wfx-star-glyph" style="left:${x}%;top:${y}%;--t:${(3.2 + i * 0.7).toFixed(1)}s;--d:${(-i * 1.3).toFixed(1)}s">${glyph[i % glyph.length]}</span>`).join('');
}

function renderMotes({ count, seed, xMin, xMax, yMin, yMax }) {
  const r = makeRand(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = rnd(r, xMin, xMax);
    const y = rnd(r, yMin, yMax);
    const s = rnd(r, 3.6, 5.8);
    const dur = rnd(r, 8, 14);
    const delay = rnd(r, -14, 0);
    const op = rnd(r, 0.45, 0.78);
    const dx = rnd(r, -14, 22);
    const dy = rnd(r, -34, -14);
    out += `<span class="wfx-mote" style="left:${x}%;top:${y}%;--s:${s}px;--t:${dur}s;--d:${delay}s;--op:${op};--dx:${dx}px;--dy:${dy}px"></span>`;
  }
  return out;
}

function renderDrops({ count, seed, lenMin, lenMax, durMin, durMax, driftMin, driftMax }) {
  const r = makeRand(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = rnd(r, 2, 98);
    const len = rnd(r, lenMin, lenMax);
    const dur = rnd(r, durMin, durMax);
    const delay = rnd(r, -durMax, 0);
    const op = rnd(r, 0.62, 0.95);
    const drift = rnd(r, driftMin, driftMax);
    out += `<span class="wfx-drop" style="left:${x}%;--len:${len}px;--dur:${dur}s;--delay:${delay}s;--op:${op};--drift:${drift}px"></span>`;
  }
  return out;
}

function renderFlakes({ count, seed, sizeMin, sizeMax, durMin, durMax }) {
  const r = makeRand(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = rnd(r, 2, 98);
    const size = rnd(r, sizeMin, sizeMax);
    const dur = rnd(r, durMin, durMax);
    const delay = rnd(r, -durMax, 0);
    const drift = rnd(r, -22, 22);
    const op = rnd(r, 0.62, 0.92);
    out += `<span class="wfx-flake" style="left:${x}%;--size:${size}px;--dur:${dur}s;--delay:${delay}s;--drift:${drift}px;--op:${op}"></span>`;
  }
  return out;
}

// v137: ⚡ DOM 날씨 입자 절반 다이어트 — 방 창문 눈·비 30 → 15개, 마을 40/30 → 20/15개, 먼지·별도 절반.
//  빈 느낌이 들지 않게 크기(입자 지름·빗줄기 길이)를 살짝 키워 포근한 밀도를 지킨다.
export const V137_DOM_FX_COUNTS = Object.freeze({
  roomStars: 8, worldStars: 9, roomMotes: 5, worldMotes: 5,
  roomDrops: 15, worldDrops: 20, roomFlakes: 15, worldFlakes: 15
});
function weatherFxInnerHtml(scope) {
  const isRoom = scope === 'room';
  const stars = isRoom
    ? renderStars({ count: V137_DOM_FX_COUNTS.roomStars, seed: 7801, xMin: 23, xMax: 79, yMin: 6, yMax: 46, sMin: 3.0, sMax: 5.0 }) + renderStarGlyphs([[29, 14], [61, 41]])
    : renderStars({ count: V137_DOM_FX_COUNTS.worldStars, seed: 7802, xMin: 3, xMax: 97, yMin: 2, yMax: 20, sMin: 2.8, sMax: 4.8 });
  const motes = isRoom
    ? renderMotes({ count: V137_DOM_FX_COUNTS.roomMotes, seed: 7803, xMin: 24, xMax: 78, yMin: 14, yMax: 56 })
    : renderMotes({ count: V137_DOM_FX_COUNTS.worldMotes, seed: 7804, xMin: 4, xMax: 96, yMin: 4, yMax: 40 });
  const drops = isRoom
    ? renderDrops({ count: V137_DOM_FX_COUNTS.roomDrops, seed: 7805, lenMin: 20, lenMax: 38, durMin: 0.75, durMax: 1.25, driftMin: 26, driftMax: 46 })
    : renderDrops({ count: V137_DOM_FX_COUNTS.worldDrops, seed: 7806, lenMin: 25, lenMax: 48, durMin: 0.85, durMax: 1.4, driftMin: 34, driftMax: 58 });
  const flakes = isRoom
    ? renderFlakes({ count: V137_DOM_FX_COUNTS.roomFlakes, seed: 7807, sizeMin: 5.5, sizeMax: 11.5, durMin: 7, durMax: 12 })
    : renderFlakes({ count: V137_DOM_FX_COUNTS.worldFlakes, seed: 7808, sizeMin: 5.5, sizeMax: 12, durMin: 8.5, durMax: 14 });
  // v132: 1층 부엌 창문(유리)에서 실내로 사선으로 스며드는 햇살(낮)·달빛(밤) 빛줄기 + 창문 발광
  const sunshafts = isRoom
    ? '<div class="room-sunshafts" aria-hidden="true"><span class="rs-glow"></span><span class="rs-beam b1"></span><span class="rs-beam b2"></span><span class="rs-beam b3"></span><span class="rs-beam b4"></span></div>'
    : '';
  return `
    <div class="wfx-light"></div>
    <div class="wfx-veil"></div>
    <div class="wfx-rays"><span class="wfx-ray r1"></span><span class="wfx-ray r2"></span><span class="wfx-ray r3"></span></div>
    <div class="wfx-motes">${motes}</div>
    <div class="wfx-stars">${stars}</div>
    <div class="wfx-clouds"><span></span><span></span><span></span></div>
    <div class="wfx-rain">${drops}</div>
    <div class="wfx-snow">${flakes}</div>
    ${sunshafts}
  `;
}

// 방(쉐어하우스) 창문 주변 연출 레이어 — renderRoomSVG 안에 들어간다
export function renderRoomWeatherFx() {
  const st = getWeatherFxState();
  return `<div class="weather-fx-layer ${fxClassNames(st)}" id="roomWeatherFx" data-fx-base="weather-fx-layer" data-fx-mode="${st.mode}" data-fx-mood="${st.mood}" data-fx-cond="${st.cond}" data-fx-active="${st.active ? '1' : '0'}" aria-hidden="true">${weatherFxInnerHtml('room')}</div>`;
}

// 마을 배경 상단 연출 레이어 — world-viewport 안(지형 캔버스 위 · 건물/방 카드 아래)에 들어간다
export function renderWorldWeatherFx() {
  const st = getWeatherFxState();
  return `<div class="world-weather-fx ${fxClassNames(st)}" id="worldWeatherFx" data-fx-base="world-weather-fx" data-fx-mode="${st.mode}" data-fx-mood="${st.mood}" data-fx-cond="${st.cond}" data-fx-active="${st.active ? '1' : '0'}" aria-hidden="true">${weatherFxInnerHtml('world')}</div>`;
}

// ===== v131: 실내 비·눈 침투 차단 — 창문 유리 박스 계산 + 방 안쪽 낙하 레이어 제한 =====
// v120의 픽셀 실측 비율(창문 아트 유리 안쪽)을 그대로 쓰되, Pixi 클립 루프와 분리해
// 방이 그려질 때마다·날씨가 바뀔 때마다·창 크기가 바뀔 때마다 항상 실행된다.
// → WebGL 미지원·context lost·저전력 폴백에서도 방 안에는 눈·비가 0건.
export const ROOM_GLASS_INSET = Object.freeze({ left: 0.36, right: 0.36, top: 0.17, bottom: 0.20 });

export function computeRoomGlassBox(roomRect, windowRect, inset = ROOM_GLASS_INSET) {
  if (!roomRect || !windowRect) return null;
  const rw = Number(roomRect.width) || 0, rh = Number(roomRect.height) || 0;
  const ww = Number(windowRect.width) || 0, wh = Number(windowRect.height) || 0;
  if (rw < 8 || rh < 8 || ww < 8 || wh < 8) return null;
  const ins = inset || ROOM_GLASS_INSET;
  const x1 = Math.max(roomRect.left, windowRect.left + ww * ins.left);
  const y1 = Math.max(roomRect.top, windowRect.top + wh * ins.top);
  const x2 = Math.min(roomRect.left + rw, windowRect.left + ww * (1 - ins.right));
  const y2 = Math.min(roomRect.top + rh, windowRect.top + wh * (1 - ins.bottom));
  if (x2 - x1 < 6 || y2 - y1 < 6) return null;
  return { x1, y1, x2, y2, width: x2 - x1, height: y2 - y1 };
}

export function confineRoomWeatherFx(root) {
  if (typeof document === 'undefined') return null;
  const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
  const layers = scope.querySelectorAll('#roomWeatherFx, .weather-fx-layer');
  let result = null;
  layers.forEach((fx) => {
    try {
      const room = fx.closest('.wm-room-wrap') || fx.closest('.anime-room-stage') || fx.parentElement;
      if (!room || !room.getBoundingClientRect) return;
      const rr = room.getBoundingClientRect();
      if (!rr || rr.width < 8 || rr.height < 8) return;
      let winRect = null;
      const win = room.querySelector('.room-furn-item[data-furn-cat="window"]');
      if (win) {
        const img = win.querySelector('img.room-furn-png');
        if (img && img.getBoundingClientRect) {
          const ir = img.getBoundingClientRect();
          if (ir && ir.width > 8 && ir.height > 8) winRect = ir;
        }
        if (!winRect && win.getBoundingClientRect) {
          const wr = win.getBoundingClientRect();
          if (wr && wr.width > 8 && wr.height > 8) winRect = wr;
        }
      }
      const glass = computeRoomGlassBox(rr, winRect, ROOM_GLASS_INSET);
      let box = null;
      if (glass) {
        box = {
          left: ((glass.x1 - rr.left) / rr.width) * 100,
          top: ((glass.y1 - rr.top) / rr.height) * 100,
          width: (glass.width / rr.width) * 100,
          height: (glass.height / rr.height) * 100,
          px: glass.height
        };
      }
      const sig = box
        ? `${box.left.toFixed(1)},${box.top.toFixed(1)},${box.width.toFixed(1)},${box.height.toFixed(1)}`
        : 'none';
      fx.dataset.winClip = sig;
      fx.dataset.winClipOk = box ? '1' : '0';
      for (const sel of ['.wfx-rain', '.wfx-snow']) {
        const layer = fx.querySelector(sel);
        if (!layer) continue;
        if (box) {
          layer.style.left = box.left.toFixed(2) + '%';
          layer.style.top = box.top.toFixed(2) + '%';
          layer.style.width = box.width.toFixed(2) + '%';
          layer.style.height = box.height.toFixed(2) + '%';
          layer.style.right = 'auto';
          layer.style.bottom = 'auto';
          layer.style.overflow = 'hidden';
          layer.style.setProperty('--fall', Math.round(box.px * 1.25) + 'px');
        } else {
          layer.style.left = ''; layer.style.top = ''; layer.style.width = ''; layer.style.height = '';
          layer.style.right = ''; layer.style.bottom = ''; layer.style.overflow = '';
          layer.style.removeProperty('--fall');
        }
      }
      result = { sig, box };
    } catch { /* 개별 레이어 오류는 무시 */ }
  });
  return result;
}
