// 냥이네 마법의 레시피 - v77 📸 방 스냅샷 & 포토카드 저장
// 순수 HTML5 Canvas 2D 합성 (외부 라이브러리·CDN 없음 · CORS 없음 · 오프라인/SW 호환)
// 현재 층의 벽지·가구 배치(위치/크기/회전)·고양이·의상·날짜·층 이름·메모를
// 고해상도 수채화 엽서 PNG(1080×1350)로 그려 미리보기·다운로드·공유한다.

import {
  CATS, COSTUMES, FURNITURE, HOUSE_FLOORS,
  getCatDisplayName, getEquippedForFloor
} from './data.js';
import {
  FURNITURE_PNG_MAP, FURN_BOXES, FLOOR_SPOTS,
  clampFurnitureScale, clampFurnitureRotate, clampFurniturePos, getTimePeriod
} from './art/room.js';
import {
  COSTUME_PNG_MAP, CAT_ANCHORS, COSTUME_PNG_GEOM, COSTUME_PNG_OVERRIDES, getCatImgPath
} from './art/cats.js';
import { icon } from './art/icons.js';

export const PHOTO_CARD_WIDTH = 1080;
export const PHOTO_CARD_HEIGHT = 1350;
export const PHOTO_CARD_MEMO_MAX = 30;

// 방 무대의 레이아웃 기준 (CSS .wm-room-wrap aspect-ratio 16/11 과 동일)
export const ROOM_STAGE_W = 1600;
export const ROOM_STAGE_H = 1100;

const PHOTO_RECT = { x: 84, y: 92, w: 912, h: 627 };   // 16:11 — 912 / 627 = 1.4545
const MAT_RECT = { x: 72, y: 80, w: 936, h: 651 };
const STORY_INK = '#5A3E30';
const FONT_DISPLAY = '"Jua", "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
const FONT_BODY = '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
const PARCHMENT_BG_SRC = './assets/world/bg-parchment.webp';

export const PHOTO_CARD_FRAMES = [
  { id: 'parchment', label: '양피지 클래식', swatch: '#F6E9D0' },
  { id: 'sakura', label: '벚꽃 편지지', swatch: '#FFD9E4' },
  { id: 'night', label: '밤하늘 별빛', swatch: '#2F3668' },
  // v112: 시즌 패스 Lv.10 시즌 한정 프레임 (해금 전에는 잠금 안내만 표시)
  { id: 'starlight', label: '별빛 여정 액자', swatch: '#2A2F63', season: true }
];

const THEMES = {
  parchment: {
    id: 'parchment',
    paper: 'parchment',
    ink: '#5A3E30',
    inkSub: '#8B6A52',
    accent: '#C2673F',
    soft: 'rgba(194,103,63,0.16)',
    frame: '#8A5D38',
    frameEdge: '#5B391E',
    mat: 'rgba(255,252,245,0.94)',
    divider: 'rgba(140,100,68,0.42)',
    memoBg: 'rgba(255,251,241,0.86)',
    memoLine: 'rgba(150,112,80,0.55)',
    stamp: '#B85B40',
    stampBg: 'rgba(255,250,240,0.42)',
    pillBg: 'rgba(255,250,240,0.86)',
    pillEdge: 'rgba(140,100,68,0.34)'
  },
  sakura: {
    id: 'sakura',
    paper: 'sakura',
    ink: '#7A3B50',
    inkSub: '#A86C7F',
    accent: '#D4608A',
    soft: 'rgba(212,96,138,0.16)',
    frame: '#D3849F',
    frameEdge: '#A9566F',
    mat: 'rgba(255,249,251,0.95)',
    divider: 'rgba(196,120,144,0.45)',
    memoBg: 'rgba(255,251,252,0.9)',
    memoLine: 'rgba(200,128,152,0.55)',
    stamp: '#C9567E',
    stampBg: 'rgba(255,246,249,0.5)',
    pillBg: 'rgba(255,247,250,0.9)',
    pillEdge: 'rgba(196,120,144,0.36)'
  },
  night: {
    id: 'night',
    paper: 'night',
    ink: '#FFF1CF',
    inkSub: '#C3C8E8',
    accent: '#F2CE7E',
    soft: 'rgba(242,206,126,0.16)',
    frame: '#E2BC6B',
    frameEdge: '#8F6C2F',
    mat: 'rgba(255,248,232,0.95)',
    divider: 'rgba(242,206,126,0.42)',
    memoBg: 'rgba(255,255,255,0.08)',
    memoLine: 'rgba(242,206,126,0.5)',
    stamp: '#F2CE7E',
    stampBg: 'rgba(30,36,74,0.35)',
    pillBg: 'rgba(255,248,230,0.92)',
    pillEdge: 'rgba(226,188,107,0.5)'
  },
  // v112: 별빛 여정 액자 — 밤하늘 종이 질감 + 한층 밝은 금빛 액자 (시즌 패스 Lv.10 보상)
  starlight: {
    id: 'starlight',
    paper: 'night',
    bgStops: ['#241F4A', '#3B2F66', '#5A4784'],
    starSeed: 20261225,
    ink: '#FFF4D6',
    inkSub: '#D6D0F0',
    accent: '#F8D77F',
    soft: 'rgba(248,215,127,0.2)',
    frame: '#F8DC86',
    frameEdge: '#8A6424',
    mat: 'rgba(255,248,232,0.96)',
    divider: 'rgba(248,215,127,0.48)',
    memoBg: 'rgba(255,255,255,0.08)',
    memoLine: 'rgba(248,215,127,0.55)',
    stamp: '#F8D77F',
    stampBg: 'rgba(30,36,74,0.35)',
    pillBg: 'rgba(255,248,230,0.94)',
    pillEdge: 'rgba(248,220,134,0.55)'
  }
};

// ===== 이미지 로더 (같은 출처 에셋 — 캐시 재사용) =====
const photoImageCache = new Map();

function loadPhotoImage(src) {
  if (!src) return Promise.resolve(null);
  if (photoImageCache.has(src)) return photoImageCache.get(src);
  const promise = new Promise((resolve) => {
    if (typeof Image === 'undefined') { resolve(null); return; }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  photoImageCache.set(src, promise);
  return promise;
}

async function loadPhotoImages(list) {
  const unique = [...new Set(list.filter(Boolean))];
  const loaded = await Promise.all(unique.map(loadPhotoImage));
  const map = new Map();
  unique.forEach((src, i) => map.set(src, loaded[i]));
  return map;
}

// ===== 날짜 · 파일명 =====
function toDateObj(date) {
  if (date instanceof Date) return date;
  const d = date ? new Date(date) : new Date();
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export function getPhotoCardDateLabel(date = new Date()) {
  const d = toDateObj(date);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

export function getPhotoCardFileStamp(date = new Date()) {
  const d = toDateObj(date);
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

export function getPhotoCardFileName(floorId, date = new Date()) {
  const safeFloor = String(floorId || 'room').replace(/[^a-z0-9_-]/gi, '') || 'room';
  return `nyang-room-${safeFloor}-${getPhotoCardFileStamp(date)}.png`;
}

export function isPhotoShareSupported() {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
    if (typeof File !== 'function' || typeof navigator.canShare !== 'function') return false;
    const probe = new File([new Uint8Array([137, 80, 78, 71])], 'probe.png', { type: 'image/png' });
    return navigator.canShare({ files: [probe] });
  } catch (err) {
    return false;
  }
}

// ===== Canvas 2D 공통 헬퍼 =====
function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawImageCover(ctx, img, x, y, w, h, posX = 0.5, posY = 0.5) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const sc = Math.max(w / iw, h / ih);
  const dw = iw * sc;
  const dh = ih * sc;
  ctx.drawImage(img, x + (w - dw) * posX, y + (h - dh) * posY, dw, dh);
}

function drawImageContain(ctx, img, x, y, w, h, posY = 'center') {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const sc = Math.min(w / iw, h / ih);
  const dw = iw * sc;
  const dh = ih * sc;
  const dx = x + (w - dw) / 2;
  const dy = posY === 'bottom' ? y + (h - dh) : y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function fitFontSize(ctx, weight, family, text, maxPx, maxWidth, minPx = 16) {
  let px = maxPx;
  while (px > minPx) {
    ctx.font = `${weight} ${px}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    px -= 2;
  }
  return px;
}

function drawPaw(ctx, x, y, r, color, alpha = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.34, r * 0.62, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes = [[-0.66, -0.12, 0.24], [-0.26, -0.56, 0.25], [0.26, -0.56, 0.25], [0.66, -0.12, 0.24]];
  toes.forEach(([tx, ty, tr]) => {
    ctx.beginPath();
    ctx.ellipse(tx * r, ty * r, tr * r, tr * r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawSparkle(ctx, x, y, r, color, alpha = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0);
  ctx.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
  ctx.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0);
  ctx.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSakuraFlower(ctx, x, y, r, color, alpha = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.55, -r * 0.45, -r * 0.42, -r * 1.05, 0, -r);
    ctx.bezierCurveTo(r * 0.42, -r * 1.05, r * 0.55, -r * 0.45, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,242,190,0.95)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSakuraPetal(ctx, x, y, len, rot, color, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.55, -len * 0.42, len * 1.0, -len * 0.16, len, len * 0.08);
  ctx.bezierCurveTo(len * 0.72, len * 0.32, len * 0.26, len * 0.24, 0, 0);
  ctx.fill();
  ctx.restore();
}

// ===== 테마 배경 (양피지 클래식 / 벚꽃 편지지 / 밤하늘 별빛) =====
function drawCardBackground(ctx, theme, parchmentImg) {
  const W = PHOTO_CARD_WIDTH;
  const H = PHOTO_CARD_HEIGHT;

  if (theme.paper === 'night') {
    const stops = theme.bgStops || ['#1F264C', '#2E3664', '#3D4782'];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, stops[0]);
    g.addColorStop(0.55, stops[1]);
    g.addColorStop(1, stops[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 양피지 수채화 결을 아주 옅게 겹쳐 종이 질감만 살린다
    if (parchmentImg) {
      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.drawImage(parchmentImg, 0, 0, W, H);
      ctx.restore();
    }

    // 별밭 (결정적 난수로 매번 같은 하늘)
    let seed = theme.starSeed || 20261222;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 110; i++) {
      const sx = rand() * W;
      const sy = rand() * H;
      const sr = 1.4 + rand() * 3.2;
      ctx.globalAlpha = 0.35 + rand() * 0.55;
      ctx.fillStyle = i % 7 === 0 ? '#FFE7A8' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const sparkles = [[118, 132, 16], [962, 704, 12], [70, 960, 14], [1010, 1010, 10], [172, 1262, 12], [905, 1296, 14], [540, 734, 10]];
    sparkles.forEach(([sx, sy, sr], i) => drawSparkle(ctx, sx, sy, sr, '#FFF0B8', 0.85, i * 0.2));

    // v112: 별빛 여정 액자 전용 장식 — 금빛 별자리 연결선과 큰 반짝임 별
    if (theme.id === 'starlight') {
      const constellation = [[140, 216], [232, 268], [322, 240], [410, 316]];
      ctx.save();
      ctx.strokeStyle = 'rgba(248,215,127,0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      constellation.forEach(([x, y], i) => { if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.stroke();
      constellation.forEach(([x, y], i) => drawSparkle(ctx, x, y, 10 + (i % 2) * 5, '#FFE9A8', 0.95, i * 0.4));
      [[980, 126, 18], [1038, 430, 12], [566, 186, 14], [900, 1230, 16]].forEach(([x, y, r], i) => drawSparkle(ctx, x, y, r, '#FFF3C4', 0.9, i * 0.3));
      ctx.restore();
    }

    // 초승달 (왼쪽 아래 여백) — evenodd 로 초승달 모양만 칠한다 (캔버스를 지우지 않음)
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#FFF0B0';
    ctx.beginPath();
    ctx.arc(104, 1264, 24, 0, Math.PI * 2);
    ctx.arc(115, 1256, 21, 0, Math.PI * 2);
    ctx.fill('evenodd');
    ctx.restore();

    // 별빛 번짐
    const halo = ctx.createRadialGradient(W * 0.5, H * 0.26, 0, W * 0.5, H * 0.26, W * 0.8);
    halo.addColorStop(0, 'rgba(255,236,170,0.08)');
    halo.addColorStop(1, 'rgba(15,18,44,0.28)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    // 금빛 잔별 테두리
    ctx.save();
    ctx.strokeStyle = 'rgba(242,206,126,0.4)';
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, 26, 26, W - 52, H - 52, 34);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(242,206,126,0.18)';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, 36, 36, W - 72, H - 72, 28);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 양피지 공통 바탕 (640×640 → 엽서 전체 크기로 늘려 수채화 결·테두리 장식 유지)
  if (parchmentImg) {
    ctx.drawImage(parchmentImg, 0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#FBF3E4');
    g.addColorStop(1, '#F4E6CF');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  if (theme.paper === 'sakura') {
    // 분홍 물결 워시
    const wash = ctx.createLinearGradient(0, 0, W, H);
    wash.addColorStop(0, 'rgba(255,196,214,0.55)');
    wash.addColorStop(0.5, 'rgba(255,224,234,0.4)');
    wash.addColorStop(1, 'rgba(255,190,210,0.55)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.18, H * 0.12, 0, W * 0.18, H * 0.12, W * 0.5);
    glow.addColorStop(0, 'rgba(255,255,255,0.5)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 벚꽃과 흩날리는 꽃잎 (여백·모서리 위주)
    drawSakuraFlower(ctx, 96, 96, 34, '#FFAFC8', 0.85, 0.2);
    drawSakuraFlower(ctx, 990, 86, 28, '#FFC2D6', 0.85, 0.5);
    drawSakuraFlower(ctx, 1004, 1288, 38, '#FFAFC8', 0.8, 0.1);
    drawSakuraFlower(ctx, 80, 1292, 30, '#FFB9D0', 0.82, 0.4);
    const petals = [
      [64, 330, 30, 0.7], [1018, 390, 26, 2.4], [58, 712, 24, 1.2], [1024, 760, 30, 3.1],
      [148, 1008, 24, 2.0], [958, 1040, 26, 0.4], [300, 1272, 24, 1.5], [760, 1286, 28, 2.8],
      [540, 744, 20, 1.0], [50, 1010, 20, 2.2], [1030, 1130, 22, 1.4]
    ];
    petals.forEach(([px, py, len, rot], i) => {
      drawSakuraPetal(ctx, px, py, len, rot, i % 2 ? '#FFC6D9' : '#FFB2CC', 0.85);
    });

    ctx.save();
    ctx.strokeStyle = 'rgba(214,132,159,0.42)';
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, 26, 26, W - 52, H - 52, 34);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 양피지 클래식 — 은은한 햇살 + 가장자리 번짐
  const sun = ctx.createRadialGradient(W * 0.5, H * 0.2, 0, W * 0.5, H * 0.2, W * 0.7);
  sun.addColorStop(0, 'rgba(255,253,244,0.35)');
  sun.addColorStop(1, 'rgba(255,244,224,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, H);
  const vignette = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.35, W * 0.5, H * 0.5, W * 0.82);
  vignette.addColorStop(0, 'rgba(120,82,58,0)');
  vignette.addColorStop(1, 'rgba(120,82,58,0.12)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

// ===== 방 무대 그리기 (벽지·몰딩·바닥·배치 가구·고양이·의상) =====
function getFloorPalette(floorId) {
  if (floorId === 'terrace') return { top: '#EAD0AE', bot: '#D4AC7E', rail: '#B8895C', wainscot: [255, 252, 246, 0.55] };
  if (floorId === 'study') return { top: '#DFBA92', bot: '#C5986B', rail: '#A1744B', wainscot: [248, 236, 220, 0.58] };
  return { top: '#E8C79F', bot: '#D2A677', rail: '#B38356', wainscot: [255, 249, 240, 0.55] };
}

function drawWallpaperPatternFallback(ctx, wallId, w, h) {
  ctx.save();
  if (/peach|sakura|rose|coral/.test(wallId)) {
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    for (let y = 40; y < h; y += 44) {
      for (let x = 18; x < w; x += 44) {
        ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (/mint|vanilla|milktea|lemon/.test(wallId)) {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    for (let x = 0; x < w; x += 46) ctx.fillRect(x, 0, 22, h);
    ctx.fillStyle = 'rgba(95,67,52,0.06)';
    for (let x = 21; x < w; x += 46) ctx.fillRect(x, 0, 3, h);
  } else if (/lavender|midnight|champagne|aurora/.test(wallId)) {
    for (let y = 40; y < h; y += 80) {
      for (let x = 24; x < w; x += 80) drawSparkle(ctx, x, y, 7, '#FFE680', 0.85, 0);
    }
  } else {
    ctx.fillStyle = 'rgba(165,125,90,0.2)';
    for (let y = 24; y < h; y += 42) {
      for (let x = 24; x < w; x += 42) {
        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
}

// 층별 아치 장식 (renderWallpaperLayer 의 floorArchDecor SVG 를 같은 좌표로 포팅)
function drawFloorArchDecor(ctx, floorId, wallH) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = STORY_INK;

  if (floorId === 'terrace') {
    ctx.scale(ROOM_STAGE_W / 360, wallH / 220);
    // 차양 줄무늬
    for (let i = 0; i < 12; i++) {
      roundRectPath(ctx, i * 30, 0, 30, 18, 6);
      ctx.fillStyle = i % 2 === 0 ? '#FFA8BA' : '#FFFDF9';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    // 난간
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(0, 114, 360, 6); ctx.lineWidth = 1.4; ctx.strokeRect(0, 114, 360, 6);
    ctx.fillStyle = '#ECE0D1';
    ctx.fillRect(0, 140, 360, 6); ctx.lineWidth = 1.2; ctx.strokeRect(0, 140, 360, 6);
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(10 + i * 20, 120, 5, 20);
      ctx.lineWidth = 1.1;
      ctx.strokeRect(10 + i * 20, 120, 5, 20);
    }
    ctx.restore();
    return;
  }

  ctx.scale(ROOM_STAGE_W / 360, wallH / 160);

  if (floorId === 'study') {
    // 다락방 서까래
    ctx.fillStyle = '#B8885C';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(74, 0); ctx.lineTo(0, 62); ctx.closePath(); ctx.fill(); ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(360, 0); ctx.lineTo(286, 0); ctx.lineTo(360, 62); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9E7149';
    ctx.fillRect(0, 0, 360, 9); ctx.lineWidth = 1.5; ctx.strokeRect(0, 0, 360, 9);
    // 책 선반
    roundRectPath(ctx, 16, 66, 64, 6, 2.5);
    ctx.fillStyle = '#C7966B'; ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke();
    const books = [[21, 47, 9, 19, '#F69BB0'], [31, 50, 9, 16, '#95C0F5'], [41, 46, 9, 20, '#FFE082'], [51, 51, 9, 15, '#8FD6B2']];
    books.forEach(([bx, by, bw, bh, col]) => {
      roundRectPath(ctx, bx, by, bw, bh, 2.5);
      ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.4; ctx.stroke();
    });
    // 벽시계
    ctx.beginPath(); ctx.arc(316, 52, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF8'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(316, 52); ctx.lineTo(316, 43); ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#E07A5F';
    ctx.beginPath(); ctx.moveTo(316, 52); ctx.lineTo(324, 52); ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
    return;
  }

  // kitchen 기본
  roundRectPath(ctx, 14, 42, 66, 7, 3);
  ctx.fillStyle = '#D49E6E'; ctx.fill(); ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#F7D9B9'; ctx.fillRect(16, 43.5, 62, 2);
  const jars = [[21, 26, 12, 16, 4, '#F9A8B8'], [37, 28, 11, 14, 4, '#FFE082'], [52, 24, 13, 18, 4, '#9EDBB6']];
  jars.forEach(([jx, jy, jw, jh, jr, col]) => {
    roundRectPath(ctx, jx, jy, jw, jh, jr);
    ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke();
  });
  roundRectPath(ctx, 23, 29, 3, 6, 1.5);
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill();
  // 오른쪽 걸이 선반 & 프라이팬
  roundRectPath(ctx, 284, 22, 60, 5, 2.5);
  ctx.fillStyle = '#B5855A'; ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(300, 27); ctx.lineTo(300, 38); ctx.lineWidth = 1.8; ctx.stroke();
  roundRectPath(ctx, 292, 37, 16, 14, 6);
  ctx.fillStyle = '#F4A07B'; ctx.fill(); ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(326, 27); ctx.lineTo(326, 41); ctx.lineWidth = 1.8; ctx.stroke();
  roundRectPath(ctx, 320, 41, 12, 7, 3.5);
  ctx.fillStyle = '#FFE082'; ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

function isTallTowerId(id) {
  return /wood|cloud|sakura|macaron|observatory|hammock|castle|palace|crystal/.test(id || '');
}

function isLampId(id) {
  return /lamp|fairy|mushroom|projector|neoncat|candle|stained|lantern|chandelier|firefly|sungarland/.test(id || '');
}

// renderEquippedDecorProps 와 같은 순서(window → rug → cattower → plant → prop)로 그릴 목록 구성
function getFurnitureDrawList(equipped = {}, placements = {}) {
  const list = [];
  const push = (category, boxKey, itemId) => {
    if (!itemId) return;
    const item = FURNITURE.find(f => f.id === itemId);
    if (!item) return;
    if (category === 'rug' && item.id === 'rug_none') return;
    if (category === 'plant' && item.id === 'plant_none') return;
    const box = FURN_BOXES[boxKey];
    const png = FURNITURE_PNG_MAP[item.id];
    if (!box || !png) return;
    const pl = placements ? placements[category] : null;
    const scale = clampFurnitureScale(pl && pl.scale);
    const rotate = clampFurnitureRotate(pl && pl.rotate);
    let left = box.left;
    let top = box.top;
    if (pl && typeof pl.left === 'number' && typeof pl.top === 'number'
        && Number.isFinite(pl.left) && Number.isFinite(pl.top)) {
      const clamped = clampFurniturePos(boxKey, pl.left, pl.top, scale);
      left = clamped.left;
      top = clamped.top;
    }
    list.push({ category, id: item.id, name: item.name, png, boxKey, left, top, scale, rotate });
  };

  push('window', 'window', equipped.window || 'win_basic');
  push('rug', 'rug', equipped.rug);
  if (equipped.cattower) {
    push('cattower', isTallTowerId(equipped.cattower) ? 'cattower_tall' : 'cattower_box', equipped.cattower);
  }
  if (equipped.plant) {
    const plantBox = isLampId(equipped.plant)
      ? (equipped.plant === 'plant_sungarland' ? 'plant_garland' : 'plant_lamp')
      : 'plant';
    push('plant', plantBox, equipped.plant);
  }
  push('prop', 'prop', equipped.prop);
  return list;
}

function getFloorCatsForPhoto(state, floorId) {
  const unlocked = state.unlockedFloors || ['kitchen'];
  return (state.ownedCats || [])
    .map(id => CATS.find(c => c.id === id))
    .filter(Boolean)
    .filter(cat => {
      if (floorId === 'kitchen') return cat.floor === 'kitchen' || !unlocked.includes(cat.floor);
      return cat.floor === floorId;
    });
}

function getShareStateSnapshot(state, floorId) {
  const floor = HOUSE_FLOORS.find(f => f.id === floorId) || HOUSE_FLOORS[0];
  const equipped = getEquippedForFloor(state, floorId);
  const placements = (state.furniturePlacements && state.furniturePlacements[floorId]) || {};
  const cats = getFloorCatsForPhoto(state, floorId);
  const furniture = getFurnitureDrawList(equipped, placements);
  const ownedFurnitureCount = Array.isArray(state.ownedFurniture) ? state.ownedFurniture.length : 0;
  const ownedCostumeCount = Array.isArray(state.ownedCostumes)
    ? state.ownedCostumes.filter(id => id && id !== 'none').length
    : 0;
  return {
    floor,
    equipped,
    placements,
    cats,
    furniture,
    ownedFurnitureCount,
    ownedCostumeCount,
    totalFurnitureCount: FURNITURE.length,
    totalCostumeCount: Math.max(0, COSTUMES.filter(c => c.id !== 'none').length)
  };
}

function collectPhotoAssetSources(snap) {
  const srcs = [PARCHMENT_BG_SRC];
  const wallId = snap.equipped.wallpaper || 'wall_cream';
  if (FURNITURE_PNG_MAP[wallId]) srcs.push(FURNITURE_PNG_MAP[wallId]);
  snap.furniture.forEach(f => srcs.push(f.png));
  snap.cats.forEach(cat => {
    srcs.push(getCatImgPath(cat.id));
    const coId = (snap.state?.catCostumes && snap.state.catCostumes[cat.id]) || 'none';
    const co = COSTUMES.find(c => c.id === coId);
    if (co && co.shape !== 'none') {
      const png = COSTUME_PNG_MAP[co.id];
      if (png) srcs.push(png);
    }
  });
  return srcs;
}

async function drawRoomScene(ctx, state, floorId, snap) {
  const W = ROOM_STAGE_W;
  const H = ROOM_STAGE_H;
  const period = getTimePeriod(state.settings?.timeOverride);
  const palette = getFloorPalette(floorId);
  const wallH = H * 0.65;

  // 1) 벽지 PNG + 종이 햇살
  const wallId = snap.equipped.wallpaper || 'wall_cream';
  const wallItem = FURNITURE.find(f => f.id === wallId);
  const wallSrc = FURNITURE_PNG_MAP[wallId];
  const wallImg = wallSrc ? await loadPhotoImage(wallSrc) : null;
  ctx.fillStyle = wallItem?.previewColor || '#FFF3E4';
  ctx.fillRect(0, 0, W, wallH);
  if (wallImg) {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, wallH); ctx.clip();
    drawImageCover(ctx, wallImg, 0, 0, W, wallH, 0.5, 0.42);
    ctx.restore();
  } else {
    drawWallpaperPatternFallback(ctx, wallId, W, wallH);
  }
  const glow = ctx.createRadialGradient(W * 0.5, wallH * 0.24, 0, W * 0.5, wallH * 0.24, W * 0.64);
  glow.addColorStop(0, wallImg ? 'rgba(255,253,245,0.22)' : 'rgba(255,253,245,0.45)');
  glow.addColorStop(0.58, 'rgba(255,244,228,0.03)');
  glow.addColorStop(1, 'rgba(120,82,58,0.12)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, wallH);

  // 하부 화이트 월패널 (wainscot)
  const wainH = wallH * 0.21;
  const wainY = wallH - wainH;
  const [wr, wg, wb, wa] = palette.wainscot;
  ctx.fillStyle = `rgba(${wr},${wg},${wb},${(wa * (wallImg ? 0.5 : 1)).toFixed(2)})`;
  ctx.fillRect(0, wainY, W, wainH);
  ctx.strokeStyle = 'rgba(90,62,48,0.42)';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(0, wainY + 4.5); ctx.lineTo(W, wainY + 4.5); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, wainY + 13); ctx.lineTo(W, wainY + 13); ctx.stroke();

  // 층별 아치 장식
  drawFloorArchDecor(ctx, floorId, wallH);

  // 2) 벽-바닥 몰딩 (rail)
  const railY = H * 0.645;
  const railH = H * 0.024;
  ctx.fillStyle = palette.rail;
  ctx.fillRect(0, railY, W, railH);
  ctx.strokeStyle = STORY_INK;
  ctx.globalAlpha = 0.82;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(0, railY + 3.5); ctx.lineTo(W, railY + 3.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, railY + railH - 3.5); ctx.lineTo(W, railY + railH - 3.5); ctx.stroke();
  ctx.globalAlpha = 1;

  // 3) 따뜻한 나무 바닥
  const floorY = H * 0.668;
  const floorH = H - floorY;
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, H);
  floorGrad.addColorStop(0, palette.top);
  floorGrad.addColorStop(1, palette.bot);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, W, floorH);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, floorY, W, floorH); ctx.clip();
  ctx.strokeStyle = 'rgba(90,62,48,0.34)';
  ctx.lineWidth = 6.5;
  const sy = v => floorY + (v / 120) * floorH;
  const sx = v => (v / 360) * W;
  [26, 56, 88].forEach(v => {
    ctx.beginPath(); ctx.moveTo(0, sy(v)); ctx.lineTo(W, sy(v)); ctx.stroke();
  });
  [[90, 64], [180, 180], [270, 296]].forEach(([xt, xb]) => {
    ctx.beginPath(); ctx.moveTo(sx(xt), floorY); ctx.lineTo(sx(xb), H); ctx.stroke();
  });
  const floorShade = ctx.createRadialGradient(W * 0.5, floorY + floorH * 0.35, 0, W * 0.5, floorY + floorH * 0.35, W * 0.64);
  floorShade.addColorStop(0, 'rgba(255,250,240,0.22)');
  floorShade.addColorStop(1, 'rgba(90,62,48,0.16)');
  ctx.fillStyle = floorShade;
  ctx.fillRect(0, floorY, W, floorH);
  ctx.restore();

  // 4) 배치된 가구 PNG (저장된 left/top/scale/rotate 반영)
  for (const furn of snap.furniture) {
    const img = await loadPhotoImage(furn.png);
    if (!img) continue;
    const box = FURN_BOXES[furn.boxKey];
    const bw = (box.w / 100) * W;
    const bh = (box.h / 100) * H;
    const cx = (furn.left / 100) * W;
    const cy = (furn.top / 100) * H;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((furn.rotate * Math.PI) / 180);
    ctx.scale(furn.scale, furn.scale);
    ctx.shadowColor = 'rgba(90,62,48,0.28)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 10;
    drawImageContain(ctx, img, -bw / 2, -bh / 2, bw, bh);
    ctx.restore();
  }

  // 5) 방 분위기 (시간대 톤) — 고양이 위? 원작에서는 분위기 레이어가 고양이 아래에 깔린다
  if (period === 'night') {
    const og = ctx.createLinearGradient(0, 0, 0, H);
    og.addColorStop(0, 'rgba(26,36,74,0.24)');
    og.addColorStop(1, 'rgba(20,26,52,0.14)');
    ctx.fillStyle = og; ctx.fillRect(0, 0, W, H);
  } else if (period === 'sunset') {
    const og = ctx.createLinearGradient(0, 0, 0, H);
    og.addColorStop(0, 'rgba(255,164,116,0.18)');
    og.addColorStop(1, 'rgba(190,95,115,0.08)');
    ctx.fillStyle = og; ctx.fillRect(0, 0, W, H);
  } else if (period === 'morning') {
    const og = ctx.createLinearGradient(0, 0, 0, H);
    og.addColorStop(0, 'rgba(255,248,225,0.12)');
    og.addColorStop(1, 'rgba(255,236,200,0.04)');
    ctx.fillStyle = og; ctx.fillRect(0, 0, W, H);
  }

  // 6) 해당 층 고양이 + 착용 의상 (v82: 이름표 제거)
  const spots = FLOOR_SPOTS[floorId] || FLOOR_SPOTS.kitchen;
  const catsWithAnimations = snap.cats.map((cat, idx) => ({
    cat,
    idx,
    spot: spots[idx % spots.length]
  })).sort((a, b) => a.spot.top - b.spot.top);

  for (const { cat, idx, spot } of catsWithAnimations) {
    const scaleBaby = cat.id === 'peach' ? 0.86 : 1;
    const S = ((spot.size * scaleBaby) / 100) * W;
    const ax = (spot.left / 100) * W;
    const ay = (spot.top / 100) * H;
    // v82: 이름표 알약 제거 — 방 안 고양이(.room-cat-actor: translate(-50%, -74%), 높이 = S)와 동일한 앵커
    const totalH = S;
    const left = ax - S / 2;
    const top = ay - totalH * 0.74;
    const costumeId = (state.catCostumes && state.catCostumes[cat.id]) || 'none';
    const co = COSTUMES.find(c => c.id === costumeId);
    const hasCostume = Boolean(co && co.shape !== 'none' && COSTUME_PNG_MAP[co.id]);
    const costumeImg = hasCostume ? await loadPhotoImage(COSTUME_PNG_MAP[co.id]) : null;

    // 발밑 그림자
    ctx.save();
    ctx.translate(ax, top + totalH * 0.845);
    ctx.scale(1, (totalH * 0.065) / (S * 0.34));
    const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, S * 0.34);
    sh.addColorStop(0, 'rgba(72,48,30,0.28)');
    sh.addColorStop(0.74, 'rgba(72,48,30,0)');
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.arc(0, 0, S * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    const drawCostumeLayer = () => {
      if (!costumeImg || !co) return;
      const anchors = CAT_ANCHORS[cat.id] || CAT_ANCHORS.mochi;
      const a = anchors[co.slot] || anchors.hat;
      const g = { ...(COSTUME_PNG_GEOM[co.slot] || COSTUME_PNG_GEOM.hat), ...(COSTUME_PNG_OVERRIDES[co.id] || {}) };
      const bw = ((g.w * a.s) / 100) * S;
      const bh = ((g.h * a.s) / 100) * S;
      const px = (a.x / 100) * S;
      const py = ((a.y + (g.dy || 0) * a.s) / 100) * S;
      ctx.save();
      ctx.translate(left + px, top + py);
      ctx.rotate((a.rot * Math.PI) / 180);
      ctx.shadowColor = 'rgba(90,62,48,0.22)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2.5;
      drawImageContain(ctx, costumeImg, -(g.px / 100) * bw, -(g.py / 100) * bh, bw, bh,
        String(g.op || '').includes('bottom') ? 'bottom' : 'center');
      ctx.restore();
    };

    // 오라(aurora) 의상은 고양이 뒤에 깔린다
    const isBehind = Boolean(co && co.slot === 'aura');
    if (isBehind) drawCostumeLayer();

    const catImg = await loadPhotoImage(getCatImgPath(cat.id));
    if (catImg) {
      ctx.save();
      ctx.shadowColor = 'rgba(68,44,24,0.24)';
      ctx.shadowBlur = Math.max(8, S * 0.04);
      ctx.shadowOffsetY = Math.max(4, S * 0.02);
      drawImageContain(ctx, catImg, left, top, S, S);
      ctx.restore();
    }
    if (!isBehind) drawCostumeLayer();
  }

  // 7) 아기자기한 가장자리 비네트
  const edge = ctx.createLinearGradient(0, 0, 0, H);
  edge.addColorStop(0, 'rgba(90,62,48,0.05)');
  edge.addColorStop(0.12, 'rgba(90,62,48,0)');
  edge.addColorStop(0.9, 'rgba(60,40,24,0)');
  edge.addColorStop(1, 'rgba(60,40,24,0.12)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, W, H);
}

// ===== 캡션 (층 이름 · 함께 있는 냥이 마릿수 · 날짜 · 메모 · 수집 도장) =====
function drawCaption(ctx, theme, info) {
  const W = PHOTO_CARD_WIDTH;
  const leftX = 96;
  const rightX = W - 96;

  // 구분선 + 가운데 발바닥
  const divY = 766;
  ctx.strokeStyle = theme.divider;
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(leftX, divY); ctx.lineTo(500, divY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(580, divY); ctx.lineTo(rightX, divY); ctx.stroke();
  drawPaw(ctx, 540, divY + 1, 15, theme.accent, 0.85, 0);

  // 작은 윗줄 (브랜드)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = theme.inkSub;
  ctx.font = `400 27px ${FONT_DISPLAY}`;
  ctx.fillText('냥이네 쉐어하우스', leftX, 806);

  // 큰 층 이름 + 날짜
  const titleText = info.floor.name || info.floor.shortName || '오늘의 방';
  fitFontSize(ctx, 400, FONT_DISPLAY, titleText, 58, 620, 34);
  ctx.fillStyle = theme.ink;
  ctx.fillText(titleText, leftX - 2, 868);

  ctx.font = `400 34px ${FONT_DISPLAY}`;
  ctx.fillStyle = theme.inkSub;
  ctx.textAlign = 'right';
  ctx.fillText(info.dateLabel, rightX, 864);
  ctx.textAlign = 'left';

  // 함께 있는 고양이 이름 목록
  const catLabel = '함께 있는 냥이';
  ctx.font = `700 23px ${FONT_BODY}`;
  ctx.fillStyle = theme.inkSub;
  ctx.fillText(catLabel, leftX, 916);
  const labelW = ctx.measureText(catLabel).width;
  // v82: 포토카드에도 고양이 이름이 나오지 않게 — 이름 목록 대신 마릿수만 표시
  const catLine = info.catNames.length ? `${info.catNames.length}마리` : '오늘은 조용히 쉬는 방';
  fitFontSize(ctx, 800, FONT_BODY, catLine, 29, rightX - (leftX + labelW + 18), 18);
  ctx.fillStyle = theme.ink;
  ctx.fillText(catLine, leftX + labelW + 18, 917);

  // 한 줄 메모
  const memoY = 944;
  const memoH = 82;
  if (info.memo) {
    roundRectPath(ctx, leftX - 6, memoY, (rightX - leftX) + 12, memoH, 20);
    ctx.fillStyle = theme.memoBg;
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = theme.memoLine;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([9, 7]);
    roundRectPath(ctx, leftX - 6, memoY, (rightX - leftX) + 12, memoH, 20);
    ctx.stroke();
    ctx.restore();

    const memoText = info.memo;
    fitFontSize(ctx, 400, FONT_DISPLAY, memoText, 40, (rightX - leftX) - 76, 22);
    ctx.fillStyle = theme.ink;
    ctx.textAlign = 'center';
    ctx.fillText(memoText, W / 2, memoY + memoH / 2 + 14);
    ctx.textAlign = 'left';
  } else {
    ctx.save();
    ctx.strokeStyle = theme.memoLine;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([9, 9]);
    ctx.beginPath();
    ctx.moveTo(leftX, memoY + memoH / 2);
    ctx.lineTo(rightX, memoY + memoH / 2);
    ctx.stroke();
    ctx.restore();
    drawPaw(ctx, leftX - 4, memoY + memoH / 2 - 2, 11, theme.accent, 0.5, -0.35);
  }

  // 왼쪽 아래 작은 문구
  ctx.font = `400 30px ${FONT_DISPLAY}`;
  ctx.fillStyle = theme.ink;
  ctx.fillText('오늘의 아늑한 한 컷', leftX, 1112);
  ctx.font = `600 22px ${FONT_BODY}`;
  ctx.fillStyle = theme.inkSub;
  ctx.fillText('냥이네 마법의 레시피 · 방 스냅샷 포토카드', leftX, 1148);
  // 발바닥 산책 흔적
  drawPaw(ctx, leftX + 10, 1192, 13, theme.accent, 0.42, -0.25);
  drawPaw(ctx, leftX + 52, 1212, 11, theme.accent, 0.34, 0.2);
  drawPaw(ctx, leftX + 92, 1232, 9, theme.accent, 0.26, -0.15);

  // 수집 도장 (인테리어 보유 수 / 의상 수집 수)
  const stCx = 880;
  const stCy = 1168;
  const stR = 86;
  ctx.save();
  ctx.translate(stCx, stCy);
  ctx.rotate((-8 * Math.PI) / 180);
  ctx.globalAlpha = 0.94;

  ctx.beginPath(); ctx.arc(0, 0, stR, 0, Math.PI * 2);
  ctx.fillStyle = theme.stampBg; ctx.fill();
  ctx.strokeStyle = theme.stamp; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, stR - 11, 0, Math.PI * 2);
  ctx.lineWidth = 1.8; ctx.setLineDash([6, 5]); ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = theme.stamp;
  ctx.textAlign = 'center';
  ctx.font = `400 21px ${FONT_DISPLAY}`;
  ctx.fillText('오늘의 수집', 0, -42);
  const stampL1 = `인테리어 ${info.ownedFurnitureCount}/${info.totalFurnitureCount}`;
  const stampL2 = `의상 ${info.ownedCostumeCount}/${info.totalCostumeCount}`;
  let stampPx = 21;
  while (stampPx > 13) {
    ctx.font = `800 ${stampPx}px ${FONT_BODY}`;
    if (Math.max(ctx.measureText(stampL1).width, ctx.measureText(stampL2).width) <= 124) break;
    stampPx -= 1;
  }
  ctx.font = `800 ${stampPx}px ${FONT_BODY}`;
  ctx.fillText(stampL1, 0, -6);
  ctx.fillText(stampL2, 0, 24);
  drawPaw(ctx, 0, 51, 9, theme.stamp, 0.9, 0);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = 1;
}

// ===== 메인: 방 스냅샷 → 포토카드 캔버스/DataURL =====
async function ensurePhotoCardFonts() {
  if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return;
  try {
    const jobs = [
      document.fonts.load('400 48px "Jua"', '냥이네 쉐어하우스 0123'),
      document.fonts.load('700 28px "Noto Sans KR"', '함께 있는 냥이'),
      document.fonts.load('800 28px "Noto Sans KR"', '모찌 오레오 콩')
    ];
    await Promise.race([
      Promise.all(jobs.map(p => p.catch(() => null))),
      new Promise(resolve => setTimeout(resolve, 1200))
    ]);
  } catch (err) { /* 폰트 로드 실패 시 시스템 폰트로 그린다 */ }
}

export function getPhotoCardInfo(state, floorId, options = {}) {
  const snap = getShareStateSnapshot(state, floorId);
  snap.state = state;
  const date = toDateObj(options.date);
  return {
    floorId: snap.floor.id,
    floorName: snap.floor.name,
    floorShortName: snap.floor.shortName,
    catIds: snap.cats.map(cat => cat.id),
    catNames: snap.cats.map(cat => getCatDisplayName(cat, state)),
    furnitureIds: snap.furniture.map(f => f.id),
    furniturePlacements: snap.furniture.map(f => ({
      category: f.category, id: f.id, boxKey: f.boxKey,
      left: f.left, top: f.top, scale: f.scale, rotate: f.rotate
    })),
    ownedFurnitureCount: snap.ownedFurnitureCount,
    ownedCostumeCount: snap.ownedCostumeCount,
    totalFurnitureCount: snap.totalFurnitureCount,
    totalCostumeCount: snap.totalCostumeCount,
    dateLabel: getPhotoCardDateLabel(date),
    fileName: getPhotoCardFileName(snap.floor.id, date),
    memo: String(options.memo || '').trim().slice(0, PHOTO_CARD_MEMO_MAX)
  };
}

export async function renderRoomPhotoCard(state, floorId, options = {}) {
  const frameId = PHOTO_CARD_FRAMES.some(f => f.id === options.frame) ? options.frame : 'parchment';
  const theme = THEMES[frameId] || THEMES.parchment;
  const memo = String(options.memo || '').replace(/\s+/g, ' ').trim().slice(0, PHOTO_CARD_MEMO_MAX);
  const date = toDateObj(options.date);

  const snap = getShareStateSnapshot(state, floorId);
  snap.state = state;

  const srcs = collectPhotoAssetSources(snap);
  await Promise.all([loadPhotoImages(srcs), ensurePhotoCardFonts()]);

  const canvas = document.createElement('canvas');
  canvas.width = PHOTO_CARD_WIDTH;
  canvas.height = PHOTO_CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d context unavailable');

  const parchmentImg = await loadPhotoImage(PARCHMENT_BG_SRC);
  drawCardBackground(ctx, theme, parchmentImg);

  // 사진 매트 + 그림자
  ctx.save();
  ctx.shadowColor = 'rgba(60,40,24,0.3)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  roundRectPath(ctx, MAT_RECT.x, MAT_RECT.y, MAT_RECT.w, MAT_RECT.h, 24);
  ctx.fillStyle = theme.mat;
  ctx.fill();
  ctx.restore();

  // 방 무대 (16:11) → 둥근 사진 프레임으로 클립
  ctx.save();
  roundRectPath(ctx, PHOTO_RECT.x, PHOTO_RECT.y, PHOTO_RECT.w, PHOTO_RECT.h, 14);
  ctx.clip();
  ctx.translate(PHOTO_RECT.x, PHOTO_RECT.y);
  ctx.scale(PHOTO_RECT.w / ROOM_STAGE_W, PHOTO_RECT.h / ROOM_STAGE_H);
  await drawRoomScene(ctx, state, snap.floor.id, snap);
  ctx.restore();

  // 사진 테두리 (수채화 원목 액자)
  ctx.save();
  roundRectPath(ctx, PHOTO_RECT.x - 3, PHOTO_RECT.y - 3, PHOTO_RECT.w + 6, PHOTO_RECT.h + 6, 16);
  ctx.strokeStyle = theme.frame;
  ctx.lineWidth = 8;
  ctx.stroke();
  roundRectPath(ctx, PHOTO_RECT.x - 9, PHOTO_RECT.y - 9, PHOTO_RECT.w + 18, PHOTO_RECT.h + 18, 20);
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = theme.frameEdge;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();

  // 캡션
  drawCaption(ctx, theme, {
    floor: snap.floor,
    dateLabel: getPhotoCardDateLabel(date),
    catNames: snap.cats.map(cat => getCatDisplayName(cat, state)),
    memo,
    ownedFurnitureCount: snap.ownedFurnitureCount,
    ownedCostumeCount: snap.ownedCostumeCount,
    totalFurnitureCount: snap.totalFurnitureCount,
    totalCostumeCount: snap.totalCostumeCount
  });

  const dataUrl = canvas.toDataURL('image/png');
  return {
    canvas,
    dataUrl,
    width: canvas.width,
    height: canvas.height,
    frame: frameId,
    memo,
    meta: {
      floorId: snap.floor.id,
      floorName: snap.floor.name,
      floorShortName: snap.floor.shortName,
      catIds: snap.cats.map(cat => cat.id),
      catNames: snap.cats.map(cat => getCatDisplayName(cat, state)),
      furnitureIds: snap.furniture.map(f => f.id),
      furniturePlacements: snap.furniture.map(f => ({
        category: f.category, id: f.id, boxKey: f.boxKey,
        left: f.left, top: f.top, scale: f.scale, rotate: f.rotate
      })),
      dateLabel: getPhotoCardDateLabel(date),
      memo,
      fileName: getPhotoCardFileName(snap.floor.id, date),
      ownedFurnitureCount: snap.ownedFurnitureCount,
      ownedCostumeCount: snap.ownedCostumeCount,
      totalFurnitureCount: snap.totalFurnitureCount,
      totalCostumeCount: snap.totalCostumeCount
    }
  };
}

// ===== 모달 마크업 =====
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function renderPhotoCardModal(m = {}) {
  const unlockedFrames = Array.isArray(m.unlockedFrames) ? m.unlockedFrames : [];
  const visibleFrames = PHOTO_CARD_FRAMES.filter(f => !f.season || unlockedFrames.includes(f.id));
  const lockedSeasonFrames = PHOTO_CARD_FRAMES.filter(f => f.season && !unlockedFrames.includes(f.id));
  const frame = visibleFrames.some(f => f.id === m.frame) ? m.frame : 'parchment';
  const memo = String(m.memo || '').slice(0, PHOTO_CARD_MEMO_MAX);
  const hasPreview = Boolean(m.dataUrl);
  const canShare = Boolean(m.canShare);
  const floorName = m.floorName || '';
  const albumCount = m.albumCount != null ? Math.max(0, Number(m.albumCount) || 0) : null;
  const saved = Boolean(m.saved);

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card photo-card-modal" data-photo-frame="${esc(frame)}">
        <div class="photo-modal-head">
          <div class="photo-modal-title">
            <div class="modal-top-badge">방 스냅샷</div>
            <h3>📸 오늘의 방 포토카드</h3>
            <div class="photo-modal-sub">${esc(floorName)}${floorName ? ' · ' : ''}수채화 엽서로 저장해 보세요</div>
          </div>
          <div class="photo-head-actions">
            <button type="button" class="photo-album-btn" data-action="open-photo-album" title="포토카드 사진첩 열기">
              <span>📖</span><span>사진첩</span>${albumCount != null ? `<em>${albumCount}</em>` : ''}
            </button>
            <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${icon('close')}</button>
          </div>
        </div>

        <div class="photo-preview-wrap" id="photoPreviewWrap">
          <img id="photoCardPreview" class="photo-card-preview" alt="방 포토카드 미리보기"
               src="${hasPreview ? esc(m.dataUrl) : ''}" ${hasPreview ? '' : 'hidden'} />
          <div class="photo-preview-loading" id="photoPreviewLoading" ${hasPreview ? 'hidden' : ''}>
            <span class="ppl-ico">🎨</span>
            <span>방을 수채화 엽서로 그리는 중…</span>
          </div>
        </div>

        <div class="photo-frame-row ${visibleFrames.length > 3 ? 'is-four' : ''}" role="tablist" aria-label="엽서 프레임 스타일">
          ${visibleFrames.map(f => `
            <button type="button" class="photo-frame-pill ${f.id === frame ? 'active' : ''}"
                    data-action="select-photo-frame" data-frame="${f.id}" role="tab"
                    aria-selected="${f.id === frame ? 'true' : 'false'}">
              <span class="pfp-swatch" style="background:${f.swatch}"></span>
              <span class="pfp-label">${esc(f.label)}</span>
            </button>
          `).join('')}
        </div>
        ${lockedSeasonFrames.length ? `<div class="photo-frame-lock-note">🔒 ${lockedSeasonFrames.map(f => `${esc(f.label)} — 시즌 패스 Lv.10 보상`).join(' · ')}</div>` : ''}

        <div class="photo-memo-row">
          <span class="photo-memo-ico" aria-hidden="true">✎</span>
          <input type="text" id="photoMemoInput" class="photo-memo-input" maxlength="${PHOTO_CARD_MEMO_MAX}"
                 placeholder="한 줄 메모 (예: 오늘의 아늑한 부엌)" value="${esc(memo)}"
                 autocomplete="off" enterkeyhint="done" />
          <span class="photo-memo-count" id="photoMemoCount">${memo.length}/${PHOTO_CARD_MEMO_MAX}</span>
        </div>

        <div class="photo-action-row ${canShare ? 'is-three' : 'is-two'}">
          <button type="button" class="mini-btn adopt photo-album-save-btn ${saved ? 'is-saved' : ''}" data-action="photo-save-album" ${saved ? 'disabled' : ''}>
            <span>${saved ? '✓' : '📖'}</span><span>${saved ? '앨범 저장됨' : '앨범에 저장'}</span>
          </button>
          <button type="button" class="mini-btn outline photo-save-btn" data-action="photo-download">
            <span>💾</span><span>PNG 저장</span>
          </button>
          ${canShare ? `
          <button type="button" class="mini-btn outline photo-share-btn" data-action="photo-share">
            <span>📤</span><span>공유</span>
          </button>` : ''}
        </div>

        <div class="photo-hint">1080×1350 고해상도 엽서 PNG · <b>앨범에 저장</b>하면 사진첩에 모이고, 오늘 첫 저장은 ★20 · 🐾1,000 · 호감도 +3 추억 보상!</div>
      </div>
    </div>
  `;
}
