// 냥이네 마법의 레시피 - 냥이 틀린그림찾기 (spot_diff)
// 6종 일러스트 씬(마법의 부엌 · 별빛 테라스 · 숲속 광장 · 디저트 카페 · 독서실 서재 · 벚꽃 소풍)
// 매 판 씬의 차이 후보 풀에서 유형별로 랜덤 조합 · 하/중/상 난이도 · 힌트/콤보/하트 페널티

import { roundRect, drawTimeBar } from './arcadeEngine.js';

const INK = '#472E22';
const PW = 320;
const PH = 150;
const PX = 10;
const PA_Y = 46;
const PB_Y = 206;

export const SPOT_DIFF_LEVELS = {
  easy: { key: 'easy', label: '하', name: '쉬움', count: 3, time: 70, hitR: 28, hitPad: 9, pts: 40 },
  mid: { key: 'mid', label: '중', name: '보통', count: 5, time: 56, hitR: 22, hitPad: 6, pts: 65 },
  hard: { key: 'hard', label: '상', name: '어려움', count: 7, time: 44, hitR: 17, hitPad: 2, pts: 95 }
};

// =========================================================================
// 캔버스 드로잉 헬퍼
// =========================================================================
function rr(ctx, x, y, w, h, r, fill, stroke, lw = 1.4) {
  const rad = Math.max(0, Math.min(r || 0, w / 2, h / 2));
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, rad);
  } else {
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}

function cir(ctx, x, y, r, fill, stroke, lw = 1.4) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function ell(ctx, x, y, rx, ry, fill, stroke, lw = 1.4, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function seg(ctx, x1, y1, x2, y2, stroke, lw = 1.4, cap = 'round') {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineCap = cap;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function poly(ctx, pts, fill, stroke, lw = 1.4) {
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}

function heartPath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.95);
  ctx.bezierCurveTo(x - s * 1.5, y - s * 0.15, x - s * 0.85, y - s * 1.35, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.85, y - s * 1.35, x + s * 1.5, y - s * 0.15, x, y + s * 0.95);
  ctx.closePath();
}

function heart(ctx, x, y, s, fill, stroke, lw = 1.1) {
  heartPath(ctx, x, y, s);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}

function starPath(ctx, x, y, r, inner = 0.46) {
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 === 0 ? r : r * inner;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function star(ctx, x, y, r, fill, stroke, lw = 1.1) {
  ctx.beginPath();
  starPath(ctx, x, y, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}

function paw(ctx, x, y, s = 1, fill = '#C99B6B') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(0, 2, 4.2, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  [[-4.6, -2.4], [-1.7, -4.6], [1.7, -4.6], [4.6, -2.4]].forEach(([px, py]) => {
    ctx.beginPath();
    ctx.ellipse(px, py, 1.8, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawCloud(ctx, x, y, s = 1, fill = '#FFFFFF', stroke = '#C9DEEF') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(-10, 2, 7, 0, Math.PI * 2);
  ctx.arc(-2, -3, 9, 0, Math.PI * 2);
  ctx.arc(8, 0, 7.5, 0, Math.PI * 2);
  ctx.arc(15, 3, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMoon(ctx, x, y, r, full = false, cutCol = '#2E3568') {
  cir(ctx, x, y, r + 3, 'rgba(255, 243, 176, 0.2)');
  cir(ctx, x, y, r, '#FFF2AE', '#E4C566', 1.1);
  if (!full) {
    cir(ctx, x + r * 0.46, y - r * 0.24, r * 0.88, cutCol);
  } else {
    cir(ctx, x - r * 0.32, y - r * 0.22, r * 0.2, '#F0DA86');
    cir(ctx, x + r * 0.28, y + r * 0.3, r * 0.15, '#F0DA86');
    cir(ctx, x + r * 0.1, y - r * 0.42, r * 0.1, '#F0DA86');
  }
}

function drawFlower(ctx, x, y, s = 1, petal = '#FF9EB5', center = '#FFD45C') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
    cir(ctx, Math.cos(a) * 3.3, Math.sin(a) * 3.3, 2.5, petal, 'rgba(120,70,60,0.4)', 0.7);
  }
  cir(ctx, 0, 0, 2, center, 'rgba(120,70,60,0.4)', 0.7);
  ctx.restore();
}

function drawMushroom(ctx, x, y, s = 1, capCol = '#E85D5D', dots = 3) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  rr(ctx, -3.5, -7, 7, 10, 3, '#FFF1DC', INK, 1.2);
  ctx.beginPath();
  ctx.ellipse(0, -6, 10.5, 7.5, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = capCol;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  const dotPts = [[-5, -8.5], [1, -11], [5.5, -7.5]];
  dotPts.slice(0, dots).forEach(([dx, dy]) => cir(ctx, dx, dy, 1.4, '#FFFDF8'));
  ctx.restore();
}

function drawButterfly(ctx, x, y, s = 1, c1 = '#FFB3C6', c2 = '#FFE28A') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ell(ctx, -5, -2, 5.2, 4, c1, INK, 1, -0.4);
  ell(ctx, 5, -2, 5.2, 4, c1, INK, 1, 0.4);
  ell(ctx, -4, 3.5, 3.6, 3, c2, INK, 1, 0.3);
  ell(ctx, 4, 3.5, 3.6, 3, c2, INK, 1, -0.3);
  seg(ctx, 0, -6, 0, 7, INK, 1.6);
  seg(ctx, 0, -6, -2.5, -10, INK, 1);
  seg(ctx, 0, -6, 2.5, -10, INK, 1);
  ctx.restore();
}

function drawJar(ctx, bx, by, w, h, lid, fill) {
  rr(ctx, bx - w / 2, by - h, w, h, 3, fill, INK, 1.3);
  rr(ctx, bx - w / 2 - 1, by - h - 4, w + 2, 4.5, 2, lid, INK, 1.2);
  seg(ctx, bx - w / 2 + 3, by - h + 3, bx - w / 2 + 3, by - 4, 'rgba(255,255,255,0.7)', 1.5);
}

function drawBowl(ctx, bx, by, w, col) {
  ctx.beginPath();
  ctx.ellipse(bx, by - 8, w / 2, 8, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ell(ctx, bx, by - 8, w / 2, 2.6, col, INK, 1.3);
}

function drawFlame(ctx, x, y, c1 = '#FFB347', c2 = '#FFE28A') {
  ctx.beginPath();
  ctx.moveTo(x, y - 19);
  ctx.bezierCurveTo(x + 9, y - 9, x + 8, y, x, y);
  ctx.bezierCurveTo(x - 8, y, x - 9, y - 9, x, y - 19);
  ctx.closePath();
  ctx.fillStyle = c1;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - 11);
  ctx.bezierCurveTo(x + 4.5, y - 5, x + 4, y - 1, x, y - 1);
  ctx.bezierCurveTo(x - 4, y - 1, x - 4.5, y - 5, x, y - 11);
  ctx.closePath();
  ctx.fillStyle = c2;
  ctx.fill();
}

function drawFrame(ctx, x, y, w, h, kind = 'heart') {
  rr(ctx, x, y, w, h, 3, '#FFF6E6', INK, 2);
  rr(ctx, x + 3, y + 3, w - 6, h - 6, 2, '#FFE4EC');
  if (kind === 'star') star(ctx, x + w / 2, y + h / 2 + 1, 5, '#FFC947', INK, 1);
  else heart(ctx, x + w / 2, y + h / 2 + 1, 4.4, '#F26B7E', INK, 1);
}

function drawClock(ctx, x, y, r, hAng, mAng, frameCol = '#B9855A') {
  cir(ctx, x, y, r, frameCol, INK, 1.6);
  cir(ctx, x, y, r - 3, '#FFFDF5', INK, 1);
  for (let i = 0; i < 12; i += 3) {
    const a = (i / 12) * Math.PI * 2;
    cir(ctx, x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5), 1, '#8A6A4F');
  }
  const ha = (hAng - 90) * Math.PI / 180;
  const ma = (mAng - 90) * Math.PI / 180;
  seg(ctx, x, y, x + Math.cos(ha) * (r * 0.45), y + Math.sin(ha) * (r * 0.45), INK, 1.8);
  seg(ctx, x, y, x + Math.cos(ma) * (r * 0.7), y + Math.sin(ma) * (r * 0.7), '#D96D4B', 1.4);
  cir(ctx, x, y, 1.5, INK);
}

function drawCup(ctx, x, y, s = 1, o = {}) {
  const col = o.color || '#FFFDF8';
  const handle = o.handle || 'right';
  const topping = o.topping || null;
  const steam = o.steam !== false;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ell(ctx, 0, 0, 12, 3.2, '#FFF6E8', INK, 1.3);
  const hd = handle === 'left' ? -1 : 1;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.ellipse(hd * 9, -7.5, 3.4, 4.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(hd * 9, -7.5, 3.4, 4.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-7.5, -12);
  ctx.lineTo(7.5, -12);
  ctx.quadraticCurveTo(7, -3, 5, -2.5);
  ctx.lineTo(-5, -2.5);
  ctx.quadraticCurveTo(-7, -3, -7.5, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  seg(ctx, -6.3, -8, 6.3, -8, o.stripe || '#FF9EB5', 1.6);
  ell(ctx, 0, -12, 7, 2, o.tea || '#C98B5A', INK, 1.1);
  if (topping === 'mint') {
    ell(ctx, -1.5, -14, 3, 1.6, '#6BC78A', INK, 0.9, -0.5);
    ell(ctx, 2, -14.5, 2.8, 1.5, '#86DBA0', INK, 0.9, 0.4);
  } else if (topping === 'lemon') {
    cir(ctx, 0, -14.5, 3.2, '#FFE066', INK, 1);
    seg(ctx, 0, -17.5, 0, -11.5, '#FFF8C8', 0.8);
    seg(ctx, -3, -14.5, 3, -14.5, '#FFF8C8', 0.8);
  } else if (topping === 'marshmallow') {
    rr(ctx, -4, -17, 4, 3.4, 1.4, '#FFFDF8', INK, 0.9);
    rr(ctx, 0.5, -17.6, 4, 3.4, 1.4, '#FFD0DC', INK, 0.9);
  } else if (topping === 'cherry') {
    cir(ctx, 0, -15, 2.6, '#E8455C', INK, 0.9);
    seg(ctx, 0, -17.5, 1.8, -20, '#6B4332', 1);
  }
  if (steam) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2.5, -19);
    ctx.quadraticCurveTo(-4.5, -22, -2, -24.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2.5, -19);
    ctx.quadraticCurveTo(0.5, -22.5, 3, -25.5);
    ctx.stroke();
  }
  ctx.restore();
}

// 크림 고양이 캐릭터 (표정 · 꼬리 방향 · 리본 · 모자 옵션)
function drawCat(ctx, x, y, s = 1, o = {}) {
  const fur = o.fur || '#F3B36B';
  const fur2 = o.fur2 || '#FFF3E2';
  const face = o.face || 'smile';
  const tail = o.tail || 'right';
  const ribbon = o.ribbon || null;
  const earCol = o.ear || fur;
  const hat = o.hat || null;
  const hatBand = o.hatBand || '#FF8FA3';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const dir = tail === 'left' ? -1 : 1;
  const drawTail = (col, lw) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(dir * 8, -7);
    ctx.quadraticCurveTo(dir * 24, -8, dir * 21, -24);
    ctx.stroke();
  };
  drawTail(INK, 6.6);
  drawTail(fur, 4.2);
  cir(ctx, dir * 21, -24, 2.6, fur2, INK, 1.1);

  ell(ctx, 0, -12, 11.5, 13, fur, INK, 1.6);
  ell(ctx, 0, -10, 6.5, 8.5, fur2);
  ell(ctx, -5.5, -1.5, 4, 2.4, fur2, INK, 1.1);
  ell(ctx, 5.5, -1.5, 4, 2.4, fur2, INK, 1.1);

  poly(ctx, [[-9.5, -30], [-11, -40], [-1.5, -33.5]], earCol, INK, 1.5);
  poly(ctx, [[9.5, -30], [11, -40], [1.5, -33.5]], earCol, INK, 1.5);
  poly(ctx, [[-8, -32], [-9, -37], [-3.5, -33.5]], '#FFB3C1');
  poly(ctx, [[8, -32], [9, -37], [3.5, -33.5]], '#FFB3C1');

  cir(ctx, 0, -25, 11.5, fur, INK, 1.6);
  seg(ctx, -3, -35.5, -3, -32, '#D88F45', 1.4);
  seg(ctx, 0, -36.5, 0, -32.5, '#D88F45', 1.4);
  seg(ctx, 3, -35.5, 3, -32, '#D88F45', 1.4);
  cir(ctx, -6.8, -21.5, 2.2, 'rgba(255,150,170,0.55)');
  cir(ctx, 6.8, -21.5, 2.2, 'rgba(255,150,170,0.55)');

  ctx.strokeStyle = '#3A2A22';
  ctx.fillStyle = '#3A2A22';
  ctx.lineWidth = 1.5;
  const eyeL = -4.4;
  const eyeR = 4.4;
  const eyeY = -25;
  if (face === 'sleep') {
    ctx.beginPath(); ctx.arc(eyeL, eyeY - 1, 2.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(eyeR, eyeY - 1, 2.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else if (face === 'wink') {
    cir(ctx, eyeL, eyeY, 1.6, '#3A2A22');
    ctx.beginPath(); ctx.arc(eyeR, eyeY + 1, 2.3, 1.1 * Math.PI, 1.9 * Math.PI); ctx.stroke();
  } else if (face === 'happy') {
    ctx.beginPath(); ctx.arc(eyeL, eyeY + 1, 2.2, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(eyeR, eyeY + 1, 2.2, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
  } else if (face === 'wow') {
    cir(ctx, eyeL, eyeY, 2.3, '#3A2A22');
    cir(ctx, eyeR, eyeY, 2.3, '#3A2A22');
    cir(ctx, eyeL - 0.7, eyeY - 0.7, 0.8, '#FFFFFF');
    cir(ctx, eyeR - 0.7, eyeY - 0.7, 0.8, '#FFFFFF');
  } else {
    cir(ctx, eyeL, eyeY, 1.7, '#3A2A22');
    cir(ctx, eyeR, eyeY, 1.7, '#3A2A22');
    cir(ctx, eyeL - 0.5, eyeY - 0.6, 0.6, '#FFFFFF');
    cir(ctx, eyeR - 0.5, eyeY - 0.6, 0.6, '#FFFFFF');
  }

  poly(ctx, [[-1.4, -22], [1.4, -22], [0, -20.6]], '#F28696');
  ctx.strokeStyle = '#6B4332';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  if (face === 'wow') {
    ctx.arc(0, -19.2, 1.5, 0, Math.PI * 2);
  } else {
    ctx.moveTo(0, -20.6);
    ctx.quadraticCurveTo(-1.6, -18.6, -2.8, -19.8);
    ctx.moveTo(0, -20.6);
    ctx.quadraticCurveTo(1.6, -18.6, 2.8, -19.8);
  }
  ctx.stroke();

  seg(ctx, -10, -22.5, -15.5, -23.5, 'rgba(90,60,45,0.6)', 0.9);
  seg(ctx, -10, -20.5, -15.5, -19.5, 'rgba(90,60,45,0.6)', 0.9);
  seg(ctx, 10, -22.5, 15.5, -23.5, 'rgba(90,60,45,0.6)', 0.9);
  seg(ctx, 10, -20.5, 15.5, -19.5, 'rgba(90,60,45,0.6)', 0.9);

  if (ribbon) {
    poly(ctx, [[0, -13.5], [-7.5, -16.5], [-7.5, -10.5]], ribbon, INK, 1.2);
    poly(ctx, [[0, -13.5], [7.5, -16.5], [7.5, -10.5]], ribbon, INK, 1.2);
    cir(ctx, 0, -13.5, 2.2, ribbon, INK, 1.2);
  }
  if (hat) {
    ell(ctx, 0, -35, 15.5, 4.3, hat, INK, 1.4);
    ell(ctx, 0, -39, 8.2, 6.2, hat, INK, 1.4);
    ell(ctx, 0, -36.2, 8.2, 2.1, hatBand, INK, 1);
  }
  ctx.restore();
}

// =========================================================================
// 씬 1 · 마법의 부엌
// =========================================================================
const KITCHEN_DIFFS = [
  { id: 'moon', type: 'shape', label: '창밖 달 모양', x: 88, y: 34, r: 11 },
  { id: 'star_count', type: 'count', label: '창밖 별 개수', x: 60, y: 38, r: 13 },
  { id: 'sky_cloud', type: 'remove', label: '창밖 구름', x: 60, y: 59, r: 10 },
  { id: 'frame', type: 'pattern', label: '벽 액자 그림', x: 138, y: 33, r: 11 },
  { id: 'jar_lid', type: 'color', label: '선반 병 뚜껑 색', x: 226, y: 10, r: 10 },
  { id: 'jar_extra', type: 'remove', label: '선반 유리병 하나', x: 246, y: 11, r: 10 },
  { id: 'bowl', type: 'color', label: '선반 그릇 색', x: 284, y: 13, r: 11 },
  { id: 'utensil', type: 'remove', label: '천장에 걸린 주방 도구', x: 149, y: 26, r: 16 },
  { id: 'cup', type: 'topping', label: '찻잔 토핑', x: 36, y: 93, r: 11 },
  { id: 'bread', type: 'topping', label: '빵 토핑', x: 68, y: 96, r: 11 },
  { id: 'table_jar', type: 'move', label: '꿀병 위치', x: 105, y: 100, r: 13, alt: [[94, 100], [116, 100]] },
  { id: 'fire', type: 'color', label: '아궁이 불꽃 색', x: 256, y: 137, r: 12 },
  { id: 'soup', type: 'color', label: '가마솥 수프 색', x: 256, y: 106, r: 14 },
  { id: 'steam', type: 'remove', label: '가마솥 김', x: 257, y: 88, r: 11 },
  { id: 'cat_face', type: 'face', label: '고양이 표정', x: 168, y: 104, r: 12 },
  { id: 'cat_tail', type: 'face', label: '고양이 꼬리 방향', x: 188, y: 108, r: 13, alt: [[148, 108]] },
  { id: 'cat_ribbon', type: 'add', label: '고양이 목 리본', x: 168, y: 114, r: 11 }
];

function drawKitchen(ctx, ch) {
  const wg = ctx.createLinearGradient(0, 0, 0, 104);
  wg.addColorStop(0, '#FFF3E0');
  wg.addColorStop(1, '#F7E2C8');
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, PW, 104);
  for (let yy = 14; yy < 100; yy += 18) {
    for (let xx = 12; xx < PW; xx += 24) {
      cir(ctx, xx + ((yy / 18) % 2) * 12, yy, 1.2, 'rgba(255,255,255,0.55)');
    }
  }
  rr(ctx, 0, 0, PW, 7, 0, '#A9794F', INK, 1.2);
  rr(ctx, 0, 88, PW, 6, 0, '#E8CBA8', 'rgba(140,95,60,0.4)', 1);

  const fg = ctx.createLinearGradient(0, 104, 0, 150);
  fg.addColorStop(0, '#EBCBA2');
  fg.addColorStop(1, '#D9B183');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 104, PW, 46);
  seg(ctx, 0, 104, PW, 104, '#B78A5E', 2);
  seg(ctx, 0, 122, PW, 122, 'rgba(160,115,75,0.4)', 1);
  seg(ctx, 0, 138, PW, 138, 'rgba(160,115,75,0.35)', 1);
  for (let i = 0; i < 10; i++) {
    seg(ctx, 18 + i * 34 + (i % 2) * 14, 122, 14 + i * 34 + (i % 2) * 14, 138, 'rgba(160,115,75,0.3)', 1);
  }

  // 창문
  rr(ctx, 34, 14, 74, 64, 9, '#8B5E3C', INK, 1.8);
  const skyCol = ch.has('sky_col') ? '#3A2E68' : '#2B3166';
  const sg = ctx.createLinearGradient(0, 20, 0, 72);
  sg.addColorStop(0, skyCol);
  sg.addColorStop(1, '#5E5E9C');
  rr(ctx, 40, 20, 62, 52, 6, sg);
  drawMoon(ctx, 88, 34, 8.5, ch.has('moon'), skyCol);
  const starPts = [[50, 28, 1.5], [58, 40, 1.2], [68, 26, 1.4], [52, 52, 1.1], [72, 46, 1.3]];
  (ch.has('star_count') ? starPts.slice(0, 3) : starPts).forEach(([sx, sy, sr]) => star(ctx, sx, sy, sr, '#FFF2AE'));
  if (!ch.has('sky_cloud')) drawCloud(ctx, 60, 60, 0.42, '#C9C9EE', '#9C9CD2');
  seg(ctx, 71, 20, 71, 72, '#8B5E3C', 2.2);
  seg(ctx, 40, 46, 102, 46, '#8B5E3C', 2.2);
  rr(ctx, 30, 12, 13, 66, 5, '#F7B7C8', INK, 1.3);
  rr(ctx, 99, 12, 13, 66, 5, '#F7B7C8', INK, 1.3);
  seg(ctx, 32, 46, 41, 48, '#E28FA7', 1.6);
  seg(ctx, 104, 46, 95, 48, '#E28FA7', 1.6);
  rr(ctx, 26, 10, 90, 4.5, 2.2, '#B9855A', INK, 1.2);
  rr(ctx, 30, 78, 82, 6, 3, '#C99562', INK, 1.4);

  drawFrame(ctx, 128, 22, 20, 22, ch.has('frame') ? 'star' : 'heart');

  // 선반
  rr(ctx, 202, 18, 100, 6, 2, '#B9855A', INK, 1.4);
  seg(ctx, 210, 24, 210, 32, '#A07048', 2);
  seg(ctx, 294, 24, 294, 32, '#A07048', 2);
  drawJar(ctx, 220, 18, 13, 16, ch.has('jar_lid') ? '#76C48A' : '#FF8FA3', '#FFE2A8');
  if (!ch.has('jar_extra')) drawJar(ctx, 240, 18, 13, 14, '#8FB8F0', '#FFC7D6');
  drawBowl(ctx, 276, 18, 22, ch.has('bowl') ? '#9CD8F0' : '#FFD08A');

  if (!ch.has('utensil')) {
    seg(ctx, 140, 7, 140, 24, '#7A6A5C', 1.8);
    cir(ctx, 140, 29, 5.5, '#C9C2B8', INK, 1.3);
    cir(ctx, 140, 29, 2.6, '#F2EEE8');
    seg(ctx, 158, 7, 158, 22, '#7A6A5C', 1.8);
    ell(ctx, 158, 29, 4.5, 7, '#D8D2C8', INK, 1.3);
    seg(ctx, 158, 25, 158, 33, '#9C9488', 1);
  }

  // 테이블
  rr(ctx, 14, 106, 130, 9, 4, '#C9915C', INK, 1.6);
  rr(ctx, 18, 115, 122, 26, 3, '#AD7544', INK, 1.5);
  seg(ctx, 30, 119, 30, 141, 'rgba(90,55,30,0.35)', 1.4);
  seg(ctx, 128, 119, 128, 141, 'rgba(90,55,30,0.35)', 1.4);

  drawCup(ctx, 36, 105, 1.05, { topping: ch.has('cup') ? 'lemon' : 'mint', steam: true });

  // 빵 접시
  ell(ctx, 68, 104, 15, 3.6, '#FFF7EA', INK, 1.3);
  rr(ctx, 59, 91, 18, 12, 4, '#F5D9A8', INK, 1.4);
  rr(ctx, 61.5, 93, 13, 8, 3, '#FFF1D2');
  if (ch.has('bread')) {
    cir(ctx, 68, 90, 3, '#E86A4A', INK, 1);
    seg(ctx, 66.5, 90, 69.5, 90, '#FFE0B8', 1);
  } else {
    cir(ctx, 68, 90, 3, '#E8455C', INK, 1);
    cir(ctx, 67, 89, 0.8, '#FFB3C1');
  }

  drawJar(ctx, ch.has('table_jar') ? 94 : 116, 106, 12, 16, '#F2B84B', '#FFD966');

  // 벽난로 · 가마솥
  rr(ctx, 208, 84, 96, 66, 12, '#CBB8A4', INK, 1.8);
  for (let i = 0; i < 4; i++) seg(ctx, 212, 92 + i * 14, 300, 92 + i * 14, 'rgba(120,95,75,0.35)', 1.2);
  seg(ctx, 244, 84, 244, 96, 'rgba(120,95,75,0.35)', 1.2);
  seg(ctx, 272, 100, 272, 116, 'rgba(120,95,75,0.35)', 1.2);
  rr(ctx, 220, 98, 72, 46, 8, '#4A3936', INK, 1.6);
  drawFlame(ctx, 256, 140, ch.has('fire') ? '#7FC8FF' : '#FFB347', ch.has('fire') ? '#BEE6FF' : '#FFE28A');
  seg(ctx, 232, 132, 232, 140, INK, 3);
  seg(ctx, 280, 132, 280, 140, INK, 3);
  ell(ctx, 256, 120, 29, 17, '#4B4658', INK, 2);
  rr(ctx, 226, 102, 60, 8, 4, '#6A6478', INK, 1.6);
  ell(ctx, 256, 106, 23, 4.5, ch.has('soup') ? '#8CE0A8' : '#B688E8', INK, 1.2);
  cir(ctx, 248, 105, 2, 'rgba(255,255,255,0.55)');
  cir(ctx, 262, 107, 1.6, 'rgba(255,255,255,0.5)');
  if (!ch.has('steam')) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(250, 98);
    ctx.quadraticCurveTo(244, 90, 251, 82);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(264, 98);
    ctx.quadraticCurveTo(270, 90, 263, 81);
    ctx.stroke();
  }

  ell(ctx, 166, 131, 44, 10, '#F6C9D6', '#D99AB0', 1.6);
  ell(ctx, 166, 131, 34, 6.5, 'none', 'rgba(255,255,255,0.75)', 1.4);

  drawCat(ctx, 168, 127, 0.92, {
    fur: '#F3B36B',
    face: ch.has('cat_face') ? 'wow' : 'smile',
    tail: ch.has('cat_tail') ? 'left' : 'right',
    ribbon: ch.has('cat_ribbon') ? '#FF8FA3' : null
  });
}

// =========================================================================
// 씬 2 · 3층 별빛 테라스
// =========================================================================
const TERRACE_DIFFS = [
  { id: 'moon', type: 'shape', label: '밤하늘 달 모양', x: 262, y: 28, r: 14 },
  { id: 'star_count', type: 'count', label: '별 개수', x: 54, y: 34, r: 15 },
  { id: 'shooting', type: 'remove', label: '별똥별', x: 98, y: 18, r: 13 },
  { id: 'cloud', type: 'remove', label: '밤구름', x: 168, y: 48, r: 14 },
  { id: 'bulb_color', type: 'color', label: '전구 색깔', x: 150, y: 29, r: 10 },
  { id: 'bulb_missing', type: 'remove', label: '꺼진 전구 하나', x: 84, y: 28, r: 11 },
  { id: 'chime', type: 'count', label: '풍경 개수', x: 210, y: 34, r: 12 },
  { id: 'scope', type: 'color', label: '망원경 색', x: 252, y: 101, r: 14 },
  { id: 'plant_flower', type: 'color', label: '화분 꽃 색', x: 38, y: 112, r: 12 },
  { id: 'plant_count', type: 'count', label: '화분 꽃송이 수', x: 45, y: 119, r: 12 },
  { id: 'lantern', type: 'color', label: '호롱불 불빛', x: 22, y: 58, r: 12 },
  { id: 'cup_steam', type: 'remove', label: '찻잔 김', x: 148, y: 92, r: 11 },
  { id: 'cushion', type: 'pattern', label: '방석 무늬', x: 106, y: 134, r: 16 },
  { id: 'bird', type: 'add', label: '난간 위 작은 새', x: 238, y: 82, r: 11 },
  { id: 'cat_face', type: 'face', label: '고양이 표정', x: 134, y: 108, r: 12 },
  { id: 'cat_tail', type: 'face', label: '고양이 꼬리 방향', x: 149, y: 113, r: 12, alt: [[106, 113]] }
];

function drawTerrace(ctx, ch) {
  const sky = ctx.createLinearGradient(0, 0, 0, 102);
  sky.addColorStop(0, '#1C244C');
  sky.addColorStop(1, '#3D467E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PW, 104);

  // 기본 별들
  [[12, 14, 1.1], [28, 46, 1], [74, 10, 1.2], [118, 20, 1], [132, 52, 1.1], [196, 12, 1.1], [224, 50, 1], [300, 52, 1.2], [312, 22, 1], [180, 24, 0.9]].forEach(([sx, sy, sr]) => star(ctx, sx, sy, sr, '#FFF2AE'));
  // 별 개수 차이 클러스터
  const clusterPts = [[42, 26, 1.4], [56, 36, 1.2], [66, 22, 1.3], [48, 44, 1.1], [70, 40, 1.2]];
  (ch.has('star_count') ? clusterPts.slice(0, 3) : clusterPts).forEach(([sx, sy, sr]) => star(ctx, sx, sy, sr, '#FFF6C8'));
  // 별똥별
  if (!ch.has('shooting')) {
    seg(ctx, 84, 24, 112, 12, 'rgba(255,246,200,0.85)', 2);
    seg(ctx, 96, 19, 112, 12, 'rgba(255,246,200,0.45)', 3);
    star(ctx, 84, 24, 3.4, '#FFF6C8');
  }
  drawMoon(ctx, 262, 28, 13, ch.has('moon'), '#232B55');
  if (!ch.has('cloud')) drawCloud(ctx, 170, 48, 0.8, '#4B5691', '#7A86C0');

  // 멀리 보이는 언덕
  ctx.fillStyle = '#2C3A5C';
  ctx.beginPath();
  ctx.moveTo(0, 100);
  ctx.quadraticCurveTo(70, 76, 150, 94);
  ctx.quadraticCurveTo(240, 108, 320, 84);
  ctx.lineTo(320, 108);
  ctx.lineTo(0, 108);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#243252';
  ctx.beginPath();
  ctx.moveTo(0, 104);
  ctx.quadraticCurveTo(110, 92, 210, 102);
  ctx.quadraticCurveTo(270, 108, 320, 98);
  ctx.lineTo(320, 112);
  ctx.lineTo(0, 112);
  ctx.closePath();
  ctx.fill();

  // 나무 데크
  const deck = ctx.createLinearGradient(0, 104, 0, 150);
  deck.addColorStop(0, '#8C6A4E');
  deck.addColorStop(1, '#6E5138');
  ctx.fillStyle = deck;
  ctx.fillRect(0, 104, PW, 46);
  seg(ctx, 0, 104, PW, 104, '#B08A62', 2.4);
  for (let i = 0; i < 11; i++) seg(ctx, 14 + i * 30, 106, 10 + i * 30, 150, 'rgba(60,40,25,0.28)', 1.2);

  // 난간
  rr(ctx, 0, 86, PW, 5, 2, '#A67C55', INK, 1.3);
  [20, 80, 140, 200, 260, 312].forEach(px => rr(ctx, px - 2.5, 91, 5, 22, 2, '#8F6744', INK, 1.2));
  // 난간 위 작은 새
  if (ch.has('bird')) {
    ell(ctx, 238, 80, 5.5, 4.2, '#FFE8A3', INK, 1.1);
    cir(ctx, 243, 77.5, 2.8, '#FFE8A3', INK, 1);
    poly(ctx, [[245, 77], [249, 78], [245, 79]], '#F2A03D', INK, 0.8);
    seg(ctx, 235, 82, 232, 85, INK, 1.1);
  }

  // 줄 전구
  ctx.strokeStyle = 'rgba(40,34,50,0.85)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.quadraticCurveTo(80, 34, 160, 26);
  ctx.quadraticCurveTo(240, 18, 320, 10);
  ctx.stroke();
  const bulbs = [[28, 21], [62, 27], [84, 29], [116, 29], [150, 27], [190, 24], [226, 21], [262, 17], [296, 14]];
  bulbs.forEach(([bx, by]) => {
    if (ch.has('bulb_missing') && bx === 84) return;
    const isColor = ch.has('bulb_color') && bx === 150;
    const col = isColor ? '#FF9EC4' : '#FFE68A';
    cir(ctx, bx, by + 2, 5.5, 'rgba(255, 230, 150, 0.16)');
    cir(ctx, bx, by + 2, 2.8, col, INK, 0.9);
  });

  // 풍경 (바람에 흔들리는 종)
  seg(ctx, 210, 6, 210, 26, '#D8D2E8', 1.4);
  rr(ctx, 200, 26, 20, 3.2, 1.6, '#B79A6A', INK, 1);
  const chimeCount = ch.has('chime') ? 2 : 3;
  const chimeLen = [16, 20, 14];
  for (let i = 0; i < chimeCount; i++) {
    const cx = 205 + i * 5;
    seg(ctx, cx, 29, cx, 29 + chimeLen[i], '#D8D2E8', 1);
    rr(ctx, cx - 1.8, 29 + chimeLen[i], 3.6, 10 - i, 1.6, '#E8D28A', INK, 0.8);
  }

  // 호롱불 기둥
  seg(ctx, 22, 68, 22, 108, '#6E5540', 3.4);
  seg(ctx, 12, 68, 32, 68, '#6E5540', 2.6);
  const lampCol = ch.has('lantern') ? '#A8D8FF' : '#FFE28A';
  rr(ctx, 15, 48, 14, 18, 4, lampCol, INK, 1.3);
  rr(ctx, 13, 45, 18, 4, 2, '#6E5540', INK, 1);
  cir(ctx, 22, 57, 10, ch.has('lantern') ? 'rgba(168,216,255,0.22)' : 'rgba(255,226,138,0.25)');

  // 망원경
  const scopeCol = ch.has('scope') ? '#E87A7A' : '#6FA6D9';
  seg(ctx, 262, 112, 246, 147, '#C9A46A', 3.2);
  seg(ctx, 262, 112, 280, 147, '#C9A46A', 3.2);
  seg(ctx, 262, 112, 262, 147, '#B08E58', 3);
  ctx.save();
  ctx.translate(262, 108);
  ctx.rotate(-0.52);
  rr(ctx, -34, -7, 46, 14, 6, scopeCol, INK, 1.6);
  rr(ctx, -40, -9, 9, 18, 4, '#F2D48A', INK, 1.4);
  rr(ctx, 8, -5, 8, 10, 3, '#5A6C9C', INK, 1.2);
  ctx.restore();
  star(ctx, 240, 82, 2.6, '#FFF2AE');

  // 화분 (왼쪽)
  poly(ctx, [[28, 132], [48, 132], [45, 146], [31, 146]], '#D98A6A', INK, 1.4);
  rr(ctx, 26, 129, 24, 5, 2.5, '#E89C7E', INK, 1.3);
  seg(ctx, 38, 129, 38, 112, '#4F9457', 2);
  ell(ctx, 31, 119, 6, 3.4, '#6FB86F', INK, 0.9, -0.5);
  ell(ctx, 45, 122, 6, 3.4, '#7BC87C', INK, 0.9, 0.5);
  const flowerCol = ch.has('plant_flower') ? '#FFE066' : '#FF9EB5';
  const flowerXs = ch.has('plant_count') ? [38, 46] : [33, 38, 45];
  flowerXs.forEach((fx, i) => drawFlower(ctx, fx, 106 + (i % 2) * 7, 0.9, flowerCol, '#FFF2B0'));

  // 작은 티 테이블
  seg(ctx, 142, 124, 142, 146, '#8F6744', 3);
  ell(ctx, 142, 144, 14, 3.4, '#7A5838', INK, 1.2);
  ell(ctx, 142, 122, 26, 7, '#FFF1DC', INK, 1.4);
  ell(ctx, 142, 122, 26, 7, 'none', '#E8B4C0', 1.2);
  drawCup(ctx, 152, 118, 0.78, { topping: 'marshmallow', steam: !ch.has('cup_steam') });

  // 방석 & 고양이
  const cusCol = '#8E7BC8';
  ell(ctx, 104, 136, 30, 12, cusCol, INK, 1.5);
  ell(ctx, 104, 136, 22, 7.5, 'none', 'rgba(255,255,255,0.35)', 1.2);
  if (ch.has('cushion')) star(ctx, 94, 135, 5.5, '#FFE28A', INK, 1);
  else heart(ctx, 94, 136, 5, '#FFE28A', INK, 1);

  drawCat(ctx, 128, 136, 0.95, {
    fur: '#E8E2D8',
    fur2: '#FFFFFF',
    face: ch.has('cat_face') ? 'wow' : 'smile',
    tail: ch.has('cat_tail') ? 'left' : 'right',
    ribbon: '#8E7BC8'
  });
}

// =========================================================================
// 씬 3 · 숲속 마을 광장
// =========================================================================
const SQUARE_DIFFS = [
  { id: 'cloud_count', type: 'count', label: '하늘 구름 개수', x: 160, y: 16, r: 14 },
  { id: 'tree_fruit', type: 'count', label: '나무 열매 개수', x: 24, y: 40, r: 15 },
  { id: 'tree_blossom', type: 'add', label: '나무 꽃송이', x: 292, y: 42, r: 12 },
  { id: 'roof', type: 'color', label: '지붕 색깔', x: 242, y: 67, r: 19, alt: [[212, 68], [274, 68]] },
  { id: 'smoke', type: 'remove', label: '굴뚝 연기', x: 276, y: 38, r: 12 },
  { id: 'window_flower', type: 'color', label: '창가 꽃 색', x: 225, y: 102, r: 11 },
  { id: 'sign', type: 'pattern', label: '이정표 그림', x: 78, y: 80, r: 12 },
  { id: 'lamp', type: 'color', label: '가로등 불빛 색', x: 150, y: 62, r: 12 },
  { id: 'bunting', type: 'color', label: '만국기 색', x: 92, y: 66, r: 11 },
  { id: 'flower_count', type: 'count', label: '꽃밭 꽃송이 수', x: 46, y: 139, r: 13 },
  { id: 'flower_color', type: 'color', label: '꽃밭 꽃 색', x: 28, y: 135, r: 10 },
  { id: 'mushroom_dots', type: 'pattern', label: '버섯 점 개수', x: 188, y: 130, r: 11 },
  { id: 'bench', type: 'move', label: '벤치 위치', x: 258, y: 134, r: 18, alt: [[240, 134], [276, 134]] },
  { id: 'butterfly', type: 'add', label: '날아다니는 나비', x: 110, y: 56, r: 12 },
  { id: 'cat_face', type: 'face', label: '고양이 표정', x: 140, y: 105, r: 12 },
  { id: 'cat_tail', type: 'face', label: '고양이 꼬리 방향', x: 162, y: 108, r: 12, alt: [[118, 108]] },
  { id: 'cat_ribbon', type: 'add', label: '고양이 목 리본', x: 140, y: 114, r: 11 }
];

function drawSquare(ctx, ch) {
  const sky = ctx.createLinearGradient(0, 0, 0, 74);
  sky.addColorStop(0, '#BFE6FF');
  sky.addColorStop(1, '#F4FBFF');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PW, 150);
  // 해
  cir(ctx, 286, 22, 14, 'rgba(255,236,160,0.45)');
  cir(ctx, 286, 22, 9.5, '#FFE98A', '#F2CF62', 1.1);

  const clouds = ch.has('cloud_count')
    ? [[58, 22, 1], [242, 20, 0.9]]
    : [[58, 22, 1], [160, 16, 0.72], [242, 20, 0.9]];
  clouds.forEach(([cx, cy, cs]) => drawCloud(ctx, cx, cy, cs, '#FFFFFF', '#C9DEEF'));

  // 먼 언덕 & 잔디
  ctx.fillStyle = '#B4DD97';
  ctx.beginPath();
  ctx.moveTo(0, 76);
  ctx.quadraticCurveTo(90, 56, 180, 72);
  ctx.quadraticCurveTo(260, 84, 320, 66);
  ctx.lineTo(320, 150);
  ctx.lineTo(0, 150);
  ctx.closePath();
  ctx.fill();
  const grass = ctx.createLinearGradient(0, 74, 0, 150);
  grass.addColorStop(0, '#94CE78');
  grass.addColorStop(1, '#6FAF58');
  ctx.fillStyle = grass;
  ctx.beginPath();
  ctx.moveTo(0, 92);
  ctx.quadraticCurveTo(90, 80, 170, 90);
  ctx.quadraticCurveTo(250, 98, 320, 84);
  ctx.lineTo(320, 150);
  ctx.lineTo(0, 150);
  ctx.closePath();
  ctx.fill();

  // 산책로
  ctx.fillStyle = '#EFE0C6';
  ctx.strokeStyle = '#D5BF9D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(132, 150);
  ctx.quadraticCurveTo(150, 118, 158, 92);
  ctx.lineTo(182, 92);
  ctx.quadraticCurveTo(184, 120, 196, 150);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 왼쪽 큰 나무
  rr(ctx, 18, 54, 15, 62, 5, '#8C6245', INK, 1.6);
  cir(ctx, 25, 42, 28, '#5EA457', INK, 1.5);
  cir(ctx, 3, 56, 21, '#6EB763', INK, 1.4);
  cir(ctx, 52, 52, 21, '#53944C', INK, 1.4);
  cir(ctx, 22, 24, 18, '#7BC46B', INK, 1.3);
  // 나무 열매 (개수 차이)
  const fruits = [[14, 38], [34, 34], [24, 52]];
  (ch.has('tree_fruit') ? fruits.slice(0, 2) : fruits).forEach(([fx, fy]) => cir(ctx, fx, fy, 3, '#F2685C', INK, 1));

  // 오른쪽 큰 나무
  rr(ctx, 286, 58, 15, 60, 5, '#8C6245', INK, 1.6);
  cir(ctx, 294, 44, 26, '#5EA457', INK, 1.5);
  cir(ctx, 318, 58, 18, '#6EB763', INK, 1.4);
  cir(ctx, 272, 54, 17, '#53944C', INK, 1.4);
  if (ch.has('tree_blossom')) {
    drawFlower(ctx, 288, 40, 1.15, '#FFB3D0', '#FFF2B0');
    drawFlower(ctx, 300, 48, 1, '#FFC2DA', '#FFF2B0');
  }

  // 오솔길 위 작은 집
  rr(ctx, 214, 60, 12, 20, 2, '#B9855A', INK, 1.3);
  if (!ch.has('smoke')) {
    cir(ctx, 276, 44, 4.5, 'rgba(255,255,255,0.85)', 'rgba(190,205,220,0.8)', 0.8);
    cir(ctx, 284, 36, 5.5, 'rgba(255,255,255,0.8)', 'rgba(190,205,220,0.8)', 0.8);
  }
  rr(ctx, 204, 78, 78, 38, 5, '#FFF1DC', INK, 1.6);
  poly(ctx, [[194, 80], [292, 80], [270, 56], [216, 56]], ch.has('roof') ? '#7FA8E0' : '#E8735E', INK, 1.7);
  rr(ctx, 236, 92, 18, 24, 3, '#B97A4A', INK, 1.4);
  cir(ctx, 249, 104, 1.4, '#FFE28A');
  rr(ctx, 214, 88, 18, 16, 3, '#BFE6FF', INK, 1.2);
  seg(ctx, 223, 88, 223, 104, '#8B5E3C', 1.2);
  seg(ctx, 214, 96, 232, 96, '#8B5E3C', 1.2);
  // 창가 꽃 상자
  rr(ctx, 212, 104, 22, 5, 2, '#A9794F', INK, 1);
  const winFl = ch.has('window_flower') ? '#FFE066' : '#FF9EB5';
  [217, 223, 229].forEach(fx => drawFlower(ctx, fx, 102, 0.62, winFl, '#FFF2B0'));

  // 이정표
  rr(ctx, 75, 76, 6, 50, 2, '#A9794F', INK, 1.4);
  rr(ctx, 52, 70, 52, 18, 4, '#D9A86C', INK, 1.5);
  if (ch.has('sign')) {
    paw(ctx, 78, 79, 1.1, '#8B5E3C');
  } else {
    ell(ctx, 78, 79, 6, 3.4, '#8FB8E8', INK, 1);
    poly(ctx, [[84, 79], [90, 75], [90, 83]], '#8FB8E8', INK, 1);
  }

  // 가로등
  seg(ctx, 150, 70, 150, 110, '#6E5E52', 3);
  seg(ctx, 150, 90, 160, 86, '#6E5E52', 2);
  rr(ctx, 141, 52, 18, 18, 5, ch.has('lamp') ? '#9CC8F0' : '#FFE28A', INK, 1.4);
  rr(ctx, 139, 49, 22, 4, 2, '#6E5E52', INK, 1);
  cir(ctx, 150, 61, 12, 'rgba(255,226,138,0.22)');

  // 만국기
  ctx.strokeStyle = '#8B6A4A';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(38, 58);
  ctx.quadraticCurveTo(94, 72, 146, 58);
  ctx.stroke();
  const flagCols = ['#FFB3C6', '#FFD98A', '#A8D8FF', '#B8E8B0', '#D8B8F0', '#FFC08A'];
  for (let i = 0; i < 6; i++) {
    const fx = 50 + i * 15;
    const fy = 60 + Math.sin((i + 0.5) / 6 * Math.PI) * 7;
    const isDiff = i === 3;
    const col = isDiff ? (ch.has('bunting') ? '#7FC8FF' : '#FFB3C6') : flagCols[i];
    poly(ctx, [[fx - 5, fy], [fx + 5, fy], [fx, fy + 11]], col, INK, 1);
  }

  // 꽃밭
  const flCount = ch.has('flower_count') ? 2 : 3;
  const bed = [[28, 135], [46, 141], [62, 133]];
  bed.slice(0, flCount).forEach(([fx, fy], i) => {
    const col = (i === 0) ? (ch.has('flower_color') ? '#8FB8F0' : '#FF9EB5') : (i === 1 ? '#FFD166' : '#FF9EB5');
    drawFlower(ctx, fx, fy, 1, col, '#FFF2B0');
  });

  // 버섯
  drawMushroom(ctx, 188, 142, 1.15, '#E85D5D', ch.has('mushroom_dots') ? 2 : 3);

  // 벤치 (위치 차이)
  const bx = ch.has('bench') ? 242 : 266;
  rr(ctx, bx - 18, 128, 36, 5, 2, '#C9915C', INK, 1.3);
  rr(ctx, bx - 18, 120, 36, 4.5, 2, '#D9A86C', INK, 1.3);
  seg(ctx, bx - 14, 125, bx - 14, 140, '#8B5E3C', 2.4);
  seg(ctx, bx + 14, 125, bx + 14, 140, '#8B5E3C', 2.4);

  // 나비
  if (ch.has('butterfly')) drawButterfly(ctx, 112, 54, 0.95, '#FFB3C6', '#FFE28A');

  // 고양이
  drawCat(ctx, 140, 130, 1, {
    fur: '#F6C88A',
    fur2: '#FFF7EA',
    face: ch.has('cat_face') ? 'wink' : 'smile',
    tail: ch.has('cat_tail') ? 'left' : 'right',
    ribbon: ch.has('cat_ribbon') ? '#7FA8E0' : null
  });
}

// =========================================================================
// 씬 4 · 디저트 카페
// =========================================================================
const CAFE_DIFFS = [
  { id: 'awning', type: 'pattern', label: '어닝 줄무늬 색', x: 160, y: 13, r: 22, alt: [[60, 14], [260, 14]] },
  { id: 'menu_icon', type: 'pattern', label: '메뉴판 그림', x: 67, y: 42, r: 11 },
  { id: 'clock', type: 'shape', label: '벽시계 바늘', x: 156, y: 40, r: 12 },
  { id: 'pendant', type: 'color', label: '펜던트 조명 색', x: 182, y: 20, r: 10 },
  { id: 'bell', type: 'add', label: '문 위 방울', x: 202, y: 36, r: 10 },
  { id: 'macaron', type: 'color', label: '창가 마카롱 색', x: 268, y: 84, r: 11 },
  { id: 'cookies', type: 'count', label: '쿠키 개수', x: 28, y: 86, r: 11 },
  { id: 'cake_topping', type: 'topping', label: '케이크 토핑', x: 52, y: 76, r: 13 },
  { id: 'cupcake_color', type: 'color', label: '컵케이크 크림 색', x: 88, y: 84, r: 11 },
  { id: 'donut', type: 'color', label: '도넛 글레이즈 색', x: 120, y: 88, r: 12 },
  { id: 'cup_handle', type: 'shape', label: '찻잔 손잡이 방향', x: 164, y: 90, r: 10 },
  { id: 'cup_top', type: 'topping', label: '찻잔 토핑', x: 153, y: 82, r: 9 },
  { id: 'cat_face', type: 'face', label: '고양이 표정', x: 244, y: 106, r: 12 },
  { id: 'cat_ribbon', type: 'color', label: '고양이 리본 색', x: 244, y: 116, r: 11 },
  { id: 'cat_tail', type: 'face', label: '고양이 꼬리 방향', x: 266, y: 112, r: 12, alt: [[222, 112]] },
  { id: 'vase_flower', type: 'color', label: '꽃병 꽃 색', x: 292, y: 118, r: 11 }
];

function drawCafe(ctx, ch) {
  const wall = ctx.createLinearGradient(0, 0, 0, 112);
  wall.addColorStop(0, '#FFF1F4');
  wall.addColorStop(1, '#FCE0E8');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, PW, 112);
  // 벽 stripes
  for (let x = 8; x < PW; x += 22) seg(ctx, x, 24, x, 112, 'rgba(255,255,255,0.45)', 2);

  // 체크무늬 바닥
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 20; c++) {
      const col = (r + c) % 2 === 0 ? '#F6E3D2' : '#E8CDB8';
      ctx.fillStyle = col;
      ctx.fillRect(c * 16, 112 + r * 13, 16, 13);
    }
  }
  seg(ctx, 0, 112, PW, 112, '#B98F6C', 1.8);

  // 어닝 (줄무늬 차양)
  const awningCol = ch.has('awning') ? '#A8E0C8' : '#FFB3C6';
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? awningCol : '#FFF8F0';
    ctx.fillRect(i * 20, 0, 20, 21);
    ctx.beginPath();
    ctx.arc(i * 20 + 10, 21, 10, 0, Math.PI);
    ctx.fill();
  }
  seg(ctx, 0, 21, PW, 21, 'rgba(150,100,90,0.25)', 1);

  // 메뉴판
  rr(ctx, 30, 26, 74, 54, 6, '#7A5A3E', INK, 1.7);
  rr(ctx, 35, 31, 64, 44, 4, '#4C5A56', INK, 1.2);
  seg(ctx, 42, 36, 82, 36, 'rgba(255,255,255,0.75)', 1.5);
  seg(ctx, 42, 54, 70, 54, 'rgba(255,255,255,0.55)', 1.4);
  seg(ctx, 42, 61, 78, 61, 'rgba(255,255,255,0.55)', 1.4);
  seg(ctx, 42, 68, 64, 68, 'rgba(255,255,255,0.55)', 1.4);
  if (ch.has('menu_icon')) star(ctx, 82, 45, 5, '#FFD166', INK, 1);
  else heart(ctx, 82, 45, 4.4, '#FF8FA3', INK, 1);

  // 벽시계
  drawClock(ctx, 156, 40, 13, ch.has('clock') ? 210 : 90, ch.has('clock') ? 150 : 30, '#E8A98A');

  // 펜던트 조명
  [130, 182].forEach((lx) => {
    seg(ctx, lx, 21, lx, 30, '#8B6A4A', 1.6);
    const col = (lx === 182 && ch.has('pendant')) ? '#8FDCC0' : '#FFB7A0';
    poly(ctx, [[lx - 11, 40], [lx + 11, 40], [lx + 6, 29], [lx - 6, 29]], col, INK, 1.3);
    cir(ctx, lx, 42, 4, '#FFF2AE', INK, 1);
    cir(ctx, lx, 42, 9, 'rgba(255,240,170,0.18)');
  });

  // 문 위 방울
  if (ch.has('bell')) {
    seg(ctx, 202, 22, 202, 31, '#8B6A4A', 1.2);
    cir(ctx, 202, 36, 5, '#FFE28A', INK, 1.1);
    cir(ctx, 202, 40, 1.4, '#B9855A');
  }

  // 큰 창문
  rr(ctx, 206, 36, 96, 64, 8, '#C98F5E', INK, 1.8);
  const glass = ctx.createLinearGradient(0, 42, 0, 94);
  glass.addColorStop(0, '#DCF4FF');
  glass.addColorStop(1, '#F8FDFF');
  rr(ctx, 212, 42, 84, 52, 5, glass);
  seg(ctx, 254, 42, 254, 94, '#C98F5E', 2);
  seg(ctx, 212, 68, 296, 68, '#C98F5E', 1.8);
  // 창가 선반 과자
  rr(ctx, 218, 88, 74, 4, 2, '#E8C29C', INK, 1);
  rr(ctx, 224, 80, 12, 8, 2, '#F5D9A8', INK, 1);
  rr(ctx, 242, 78, 14, 10, 2, '#FFD0DC', INK, 1);
  cir(ctx, 270, 83, 5.5, ch.has('macaron', ) ? '#B8A0E8' : '#A8E0B8', INK, 1);
  seg(ctx, 265, 83, 275, 83, '#FFFDF8', 1.5);

  // 카운터
  rr(ctx, 14, 102, 180, 9, 4, '#C98F5E', INK, 1.6);
  rr(ctx, 18, 111, 172, 34, 4, '#E8C29C', INK, 1.5);
  seg(ctx, 40, 116, 40, 142, 'rgba(140,95,65,0.3)', 1.4);
  seg(ctx, 168, 116, 168, 142, 'rgba(140,95,65,0.3)', 1.4);

  // 쿠키 병 (개수 차이)
  rr(ctx, 20, 84, 16, 18, 4, 'rgba(220,240,255,0.75)', INK, 1.3);
  rr(ctx, 18, 80, 20, 4.5, 2, '#E8A98A', INK, 1.1);
  const cookiePts = [[24, 86], [32, 88], [24, 95], [32, 97]];
  const cookieN = ch.has('cookies') ? 3 : 4;
  for (let i = 0; i < cookieN; i++) cir(ctx, cookiePts[i][0], cookiePts[i][1], 2.6, '#D9A05C', INK, 0.8);

  // 케이크 스탠드
  seg(ctx, 52, 102, 52, 96, '#D9B48A', 3);
  ell(ctx, 52, 102, 15, 3, '#FFF6E8', INK, 1.2);
  ell(ctx, 52, 95, 16, 3.6, '#FFF6E8', INK, 1.2);
  rr(ctx, 41, 78, 22, 15, 3, '#FFE0EA', INK, 1.4);
  rr(ctx, 41, 78, 22, 5, 2, '#FFFDF8', INK, 1);
  // 유리 돔
  ctx.beginPath();
  ctx.arc(52, 83, 17, Math.PI, 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  if (ch.has('cake_topping')) {
    cir(ctx, 52, 74, 3.4, '#E85D8A', INK, 1);
    seg(ctx, 52, 71, 54, 68, '#4F9457', 1.2);
  } else {
    cir(ctx, 52, 74, 3.4, '#E8455C', INK, 1);
    seg(ctx, 52, 71, 50, 68, '#4F9457', 1.2);
  }

  // 컵케이크
  poly(ctx, [[78, 102], [98, 102], [95, 88], [81, 88]], '#F2C48A', INK, 1.3);
  ell(ctx, 88, 86, 11, 7, ch.has('cupcake_color') ? '#9CC8F0' : '#FFB3C6', INK, 1.3);
  cir(ctx, 88, 79, 5.5, ch.has('cupcake_color') ? '#B8D8F8' : '#FFD0DC', INK, 1.2);
  cir(ctx, 88, 73, 2.6, '#E8455C', INK, 0.9);
  seg(ctx, 84, 88, 86, 90, '#FFFDF8', 1.2);
  seg(ctx, 92, 86, 90, 89, '#FFFDF8', 1.2);

  // 도넛
  ell(ctx, 120, 94, 12, 8, '#E8C08C', INK, 1.4);
  ell(ctx, 120, 92, 12, 7, ch.has('donut') ? '#8B5A3C' : '#FF9EBC', INK, 1.3);
  ell(ctx, 120, 92, 3.6, 2.4, '#FFF6E8', INK, 1.1);
  seg(ctx, 114, 90, 117, 89, '#FFF2AE', 1.3);
  seg(ctx, 124, 89, 126, 91, '#8FDCC0', 1.3);

  // 찻잔
  drawCup(ctx, 154, 100, 1.05, {
    handle: ch.has('cup_handle') ? 'left' : 'right',
    topping: ch.has('cup_top') ? 'lemon' : 'marshmallow',
    steam: true,
    color: '#FFFDF8'
  });

  // 카페 의자 & 고양이
  seg(ctx, 244, 128, 244, 146, '#A9794F', 3);
  ell(ctx, 244, 146, 15, 3.2, '#8B5E3C', INK, 1.2);
  ell(ctx, 244, 128, 17, 6, '#F2C48A', INK, 1.3);
  drawCat(ctx, 244, 132, 0.98, {
    fur: '#E8E2D8',
    fur2: '#FFFFFF',
    face: ch.has('cat_face') ? 'wink' : 'smile',
    tail: ch.has('cat_tail') ? 'left' : 'right',
    ribbon: ch.has('cat_ribbon') ? '#8FDCC0' : '#FF8FA3'
  });

  // 꽃병 테이블
  seg(ctx, 290, 132, 290, 147, '#A9794F', 2.6);
  ell(ctx, 290, 132, 18, 5.5, '#FFF6E8', INK, 1.3);
  rr(ctx, 286, 122, 8, 10, 2, '#A8D8FF', INK, 1.1);
  drawFlower(ctx, 290, 116, 0.95, ch.has('vase_flower') ? '#FFD166' : '#FF9EB5', '#FFF2B0');
}

// =========================================================================
// 씬 5 · 독서실 서재
// =========================================================================
const STUDY_DIFFS = [
  { id: 'win_moon', type: 'shape', label: '창밖 달 모양', x: 282, y: 38, r: 11 },
  { id: 'win_stars', type: 'count', label: '창밖 별 개수', x: 252, y: 42, r: 13 },
  { id: 'book_spine', type: 'color', label: '책장 책등 색', x: 58, y: 59, r: 10 },
  { id: 'book_remove', type: 'remove', label: '책장 책 한 권', x: 30, y: 88, r: 10 },
  { id: 'shelf_ornament', type: 'add', label: '책장 위 고양이 인형', x: 92, y: 34, r: 11 },
  { id: 'clock', type: 'shape', label: '벽시계 바늘', x: 168, y: 42, r: 13 },
  { id: 'candle', type: 'add', label: '촛불', x: 242, y: 82, r: 10 },
  { id: 'cushion', type: 'pattern', label: '쿠션 무늬', x: 128, y: 128, r: 11 },
  { id: 'cat_face', type: 'face', label: '고양이 표정', x: 166, y: 112, r: 12 },
  { id: 'cat_tail', type: 'face', label: '고양이 꼬리 방향', x: 189, y: 118, r: 12, alt: [[145, 118]] },
  { id: 'cup_steam', type: 'remove', label: '찻잔 김', x: 212, y: 86, r: 10 },
  { id: 'lamp_color', type: 'color', label: '스탠드 갓 색', x: 238, y: 78, r: 12 },
  { id: 'lamp_glow', type: 'remove', label: '스탠드 불빛', x: 252, y: 92, r: 11 },
  { id: 'bookmark', type: 'color', label: '책갈피 색', x: 270, y: 100, r: 9 },
  { id: 'globe', type: 'color', label: '지구본 색', x: 298, y: 88, r: 12 }
];

function drawStudy(ctx, ch) {
  const wall = ctx.createLinearGradient(0, 0, 0, 112);
  wall.addColorStop(0, '#F6E7CF');
  wall.addColorStop(1, '#EAD6B8');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, PW, 112);
  for (let x = 0; x < PW; x += 32) seg(ctx, x, 0, x, 112, 'rgba(185,150,105,0.18)', 1.6);

  // 원목 마루
  const floor = ctx.createLinearGradient(0, 112, 0, 150);
  floor.addColorStop(0, '#A67852');
  floor.addColorStop(1, '#8B6140');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 112, PW, 38);
  seg(ctx, 0, 112, PW, 112, '#6B4A30', 2);
  seg(ctx, 0, 130, PW, 130, 'rgba(60,38,20,0.28)', 1.2);
  for (let i = 0; i < 7; i++) seg(ctx, 26 + i * 46, 114, 20 + i * 46, 130, 'rgba(60,38,20,0.22)', 1.2);

  // 대형 책장 (왼쪽)
  rr(ctx, 8, 12, 102, 132, 6, '#8B5E3C', INK, 2);
  rr(ctx, 14, 18, 90, 120, 4, '#6E4A30', INK, 1.3);
  [42, 72, 102, 132].forEach(sy => rr(ctx, 14, sy, 90, 5, 1.5, '#A9794F', INK, 1.1));
  const bookCols = ['#E8735E', '#6FA6D9', '#F2C15C', '#7FC49A', '#B89AE0', '#F29AB0', '#E8D07A', '#8FD0C8'];
  const drawBookRow = (y, rowIdx, skipIdx = -1, altIdx = -1) => {
    let bx = 18;
    for (let i = 0; i < 9; i++) {
      const w = 6.5 + ((i * 3 + rowIdx) % 3) * 1.4;
      const h = 15 + ((i + rowIdx) % 3) * 2;
      if (i === skipIdx) { bx += w + 1.4; continue; }
      let col = bookCols[(i + rowIdx * 3) % bookCols.length];
      if (i === altIdx) col = col === '#E8735E' ? '#6FA6D9' : '#E8735E';
      rr(ctx, bx, y - h, w, h, 1.6, col, INK, 0.9);
      seg(ctx, bx + 1.6, y - h + 3, bx + w - 1.6, y - h + 3, 'rgba(255,255,255,0.65)', 0.9);
      bx += w + 1.4;
    }
  };
  // 1층 책 (책등 색 차이: 5번째 책)
  drawBookRow(42, 0, -1, ch.has('book_spine') ? 4 : -1);
  // 2층 책 (한 권 누락)
  drawBookRow(72, 1, ch.has('book_remove') ? 2 : -1, -1);
  drawBookRow(102, 2, -1, -1);
  drawBookRow(132, 3, -1, -1);
  // 책장 위 인형
  if (ch.has('shelf_ornament')) {
    rr(ctx, 84, 20, 14, 12, 4, '#FFF6E8', INK, 1.1);
    cir(ctx, 91, 17, 6, '#F2B36B', INK, 1.1);
    poly(ctx, [[86, 13], [86, 8], [90, 12]], '#F2B36B', INK, 1);
    poly(ctx, [[96, 13], [96, 8], [92, 12]], '#F2B36B', INK, 1);
  }

  // 창문 (오른쪽)
  rr(ctx, 228, 16, 76, 78, 12, '#8B5E3C', INK, 1.8);
  const skyCol = '#232B58';
  const sg = ctx.createLinearGradient(0, 22, 0, 90);
  sg.addColorStop(0, skyCol);
  sg.addColorStop(1, '#4C4E86');
  rr(ctx, 234, 22, 64, 66, 9, sg);
  drawMoon(ctx, 282, 38, 8.5, ch.has('win_moon'), skyCol);
  const wStars = [[244, 34, 1.4], [252, 46, 1.2], [264, 30, 1.3], [246, 58, 1.1], [260, 54, 1.2]];
  (ch.has('win_stars') ? wStars.slice(0, 3) : wStars).forEach(([sx, sy, sr]) => star(ctx, sx, sy, sr, '#FFF2AE'));
  seg(ctx, 266, 22, 266, 88, '#8B5E3C', 2);
  seg(ctx, 234, 56, 298, 56, '#8B5E3C', 2);
  rr(ctx, 222, 94, 88, 6, 3, '#B9855A', INK, 1.4);
  // 창가 촛불
  if (ch.has('candle')) {
    rr(ctx, 238, 82, 8, 12, 2, '#FFF5E6', INK, 1.1);
    drawFlame(ctx, 242, 82, '#FFBE55', '#FFF4A8');
  }

  // 벽시계
  drawClock(ctx, 168, 42, 14, ch.has('clock') ? 280 : 150, ch.has('clock') ? 190 : 60, '#B9855A');

  // 안락의자
  rr(ctx, 118, 110, 84, 34, 14, '#D98A6A', INK, 1.7);
  rr(ctx, 124, 116, 20, 26, 9, '#C77558', INK, 1.4);
  rr(ctx, 176, 116, 20, 26, 9, '#C77558', INK, 1.4);
  rr(ctx, 140, 122, 40, 20, 8, '#F2B39A', INK, 1.4);
  // 쿠션
  rr(ctx, 120, 124, 18, 16, 6, '#FFE8C8', INK, 1.2);
  if (ch.has('cushion')) star(ctx, 129, 132, 5, '#E8735E', INK, 0.9);
  else heart(ctx, 129, 133, 4.4, '#E8735E', INK, 0.9);
  // 의자 위 고양이
  drawCat(ctx, 166, 138, 0.95, {
    fur: '#F3B36B',
    fur2: '#FFF3E2',
    face: ch.has('cat_face') ? 'wow' : 'sleep',
    tail: ch.has('cat_tail') ? 'left' : 'right',
    ribbon: null
  });

  // 책상 (오른쪽 아래)
  rr(ctx, 206, 104, 108, 8, 4, '#A9794F', INK, 1.6);
  rr(ctx, 212, 112, 96, 30, 4, '#8B5E3C', INK, 1.5);
  seg(ctx, 240, 116, 240, 142, 'rgba(50,30,15,0.35)', 1.3);
  seg(ctx, 280, 116, 280, 142, 'rgba(50,30,15,0.35)', 1.3);
  cir(ctx, 232, 126, 2.4, '#FFE28A', INK, 0.9);
  cir(ctx, 286, 126, 2.4, '#FFE28A', INK, 0.9);

  // 찻잔
  drawCup(ctx, 214, 102, 0.8, { topping: 'mint', steam: !ch.has('cup_steam'), color: '#FFFDF8' });
  // 스탠드
  seg(ctx, 234, 102, 234, 90, '#8B6A4A', 2.6);
  ell(ctx, 234, 102, 11, 3, '#8B6A4A', INK, 1.2);
  seg(ctx, 234, 90, 240, 82, '#8B6A4A', 2.4);
  if (!ch.has('lamp_glow')) {
    cir(ctx, 250, 90, 17, 'rgba(255, 236, 150, 0.30)');
    cir(ctx, 248, 86, 9, 'rgba(255, 246, 190, 0.35)');
  }
  poly(ctx, [[234, 82], [252, 82], [258, 70], [240, 70]], ch.has('lamp_color') ? '#D96D5A' : '#4F9E72', INK, 1.4);
  seg(ctx, 246, 82, 244, 86, '#FFE28A', 1.6);

  // 펼친 책
  ctx.fillStyle = '#FFFDF8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(258, 102);
  ctx.quadraticCurveTo(268, 96, 276, 102);
  ctx.quadraticCurveTo(284, 96, 292, 102);
  ctx.lineTo(292, 94);
  ctx.quadraticCurveTo(284, 88, 276, 94);
  ctx.quadraticCurveTo(268, 88, 258, 94);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  seg(ctx, 275, 94, 275, 101, '#C5AA8B', 1.1);
  const bmCol = ch.has('bookmark') ? '#FFD166' : '#FF8FA3';
  poly(ctx, [[270, 92], [274, 92], [274, 102], [272, 99.5], [270, 102]], bmCol, INK, 0.9);

  // 지구본
  seg(ctx, 300, 102, 300, 92, '#B9855A', 3);
  ell(ctx, 300, 102, 9, 2.6, '#8B5E3C', INK, 1.1);
  cir(ctx, 300, 84, 10, ch.has('globe') ? '#8FD0A8' : '#8FB8E8', INK, 1.4);
  ctx.save();
  ctx.beginPath();
  ctx.arc(300, 84, 10, 0, Math.PI * 2);
  ctx.clip();
  ell(ctx, 296, 82, 4, 3, 'rgba(255,255,255,0.45)', null, 0, -0.4);
  ell(ctx, 305, 88, 3.4, 2.6, 'rgba(255,255,255,0.45)', null, 0, 0.4);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(300, 84, 12, -0.7, 0.9);
  ctx.stroke();
}

// =========================================================================
// 씬 6 · 벚꽃 소풍
// =========================================================================
const PICNIC_DIFFS = [
  { id: 'cloud_count', type: 'count', label: '구름 개수', x: 150, y: 18, r: 14 },
  { id: 'bird', type: 'add', label: '하늘을 나는 새', x: 104, y: 30, r: 11 },
  { id: 'kite_color', type: 'color', label: '연 색깔', x: 252, y: 34, r: 13 },
  { id: 'kite_tail', type: 'count', label: '연 꼬리 리본 수', x: 270, y: 60, r: 12 },
  { id: 'blossom_cluster', type: 'remove', label: '벚꽃 송이 하나', x: 12, y: 30, r: 12 },
  { id: 'petal_count', type: 'count', label: '날리는 꽃잎 수', x: 112, y: 66, r: 15 },
  { id: 'flower_count', type: 'count', label: '풀밭 꽃송이 수', x: 58, y: 140, r: 12 },
  { id: 'blanket', type: 'pattern', label: '돗자리 무늬 색', x: 150, y: 138, r: 22, alt: [[104, 132], [236, 136]] },
  { id: 'berries', type: 'count', label: '바구니 딸기 개수', x: 114, y: 118, r: 12 },
  { id: 'sandwich', type: 'topping', label: '샌드위치 속 재료', x: 156, y: 128, r: 12 },
  { id: 'bottle_label', type: 'pattern', label: '주스병 라벨 그림', x: 192, y: 116, r: 10 },
  { id: 'cat_hat_band', type: 'color', label: '고양이 밀짚모자 리본 색', x: 222, y: 96, r: 11 },
  { id: 'cat_face', type: 'face', label: '고양이 표정', x: 222, y: 111, r: 12 },
  { id: 'cat_tail', type: 'face', label: '고양이 꼬리 방향', x: 244, y: 118, r: 12, alt: [[200, 118]] },
  { id: 'butterfly', type: 'add', label: '벚꽃 나비', x: 286, y: 82, r: 12 }
];

function drawPicnic(ctx, ch) {
  const sky = ctx.createLinearGradient(0, 0, 0, 80);
  sky.addColorStop(0, '#BFE6FF');
  sky.addColorStop(1, '#FFE6F0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PW, 150);

  const clouds = ch.has('cloud_count')
    ? [[72, 20, 1], [218, 16, 0.82]]
    : [[72, 20, 1], [150, 12, 0.68], [218, 16, 0.82]];
  clouds.forEach(([cx, cy, cs]) => drawCloud(ctx, cx, cy, cs, '#FFFFFF', '#E6D4E8'));

  // 새
  if (ch.has('bird')) {
    seg(ctx, 98, 28, 104, 33, '#6B5A6E', 1.8);
    seg(ctx, 104, 33, 110, 28, '#6B5A6E', 1.8);
  }

  // 연
  const kiteCol = ch.has('kite_color') ? '#6FA6D9' : '#E8735E';
  seg(ctx, 252, 34, 284, 78, 'rgba(120,90,110,0.6)', 1);
  poly(ctx, [[252, 22], [264, 36], [252, 50], [240, 36]], kiteCol, INK, 1.5);
  seg(ctx, 252, 22, 252, 50, 'rgba(255,255,255,0.6)', 1.1);
  seg(ctx, 240, 36, 264, 36, 'rgba(255,255,255,0.6)', 1.1);
  const bows = [[258, 48], [265, 58], [272, 68]];
  (ch.has('kite_tail') ? bows.slice(0, 2) : bows).forEach(([bx, by]) => {
    poly(ctx, [[bx - 3, by], [bx, by - 2.5], [bx + 3, by], [bx, by + 2.5]], '#FFD166', INK, 0.8);
  });

  // 완만한 풀언덕
  const hill = ctx.createLinearGradient(0, 72, 0, 150);
  hill.addColorStop(0, '#A6DE8E');
  hill.addColorStop(1, '#78BE64');
  ctx.fillStyle = hill;
  ctx.beginPath();
  ctx.moveTo(0, 86);
  ctx.quadraticCurveTo(90, 70, 180, 82);
  ctx.quadraticCurveTo(260, 92, 320, 76);
  ctx.lineTo(320, 150);
  ctx.lineTo(0, 150);
  ctx.closePath();
  ctx.fill();

  // 왼쪽 벚나무
  rr(ctx, 22, 58, 15, 74, 5, '#7A5540', INK, 1.6);
  seg(ctx, 28, 76, 6, 60, '#7A5540', 4);
  const blossomCols = ['#FFB8D0', '#FFC8DC', '#FFA6C4'];
  cir(ctx, 30, 42, 28, blossomCols[0], INK, 1.5);
  cir(ctx, 4, 58, 20, blossomCols[1], INK, 1.4);
  cir(ctx, 56, 54, 20, blossomCols[2], INK, 1.4);
  cir(ctx, 22, 24, 18, blossomCols[1], INK, 1.3);
  if (!ch.has('blossom_cluster')) {
    drawFlower(ctx, 10, 30, 1.25, '#FFE0EC', '#FFD166');
    drawFlower(ctx, 20, 40, 1.1, '#FFF0F6', '#FFD166');
  }

  // 오른쪽 벚나무
  rr(ctx, 288, 60, 15, 70, 5, '#7A5540', INK, 1.6);
  cir(ctx, 294, 46, 26, blossomCols[0], INK, 1.5);
  cir(ctx, 316, 60, 18, blossomCols[1], INK, 1.4);
  cir(ctx, 272, 56, 16, blossomCols[2], INK, 1.4);

  // 날리는 꽃잎 (개수 차이)
  const petals = [[96, 54], [108, 62], [120, 50], [132, 64], [116, 74], [144, 56]];
  (ch.has('petal_count') ? petals.slice(0, 4) : petals).forEach(([px, py], i) => {
    ell(ctx, px, py, 3.4, 2, '#FFC2DA', 'rgba(200,120,150,0.55)', 0.7, -0.5 + i * 0.7);
  });

  // 풀밭 꽃
  const gFlowers = [[46, 136], [60, 143], [74, 132]];
  gFlowers.slice(0, ch.has('flower_count') ? 2 : 3).forEach(([fx, fy], i) => drawFlower(ctx, fx, fy, 0.85, i === 1 ? '#FFF2B0' : '#FFFFFF', '#FFD166'));

  // 돗자리
  const blanketBase = ch.has('blanket') ? '#CDEEDD' : '#FFD9E4';
  const blanketStripe = 'rgba(255,255,255,0.65)';
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(94, 118);
  ctx.lineTo(252, 118);
  ctx.lineTo(270, 150);
  ctx.lineTo(82, 150);
  ctx.closePath();
  ctx.fillStyle = blanketBase;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.clip();
  for (let i = 0; i < 14; i++) {
    const gx = 90 + i * 14;
    seg(ctx, gx, 118, gx - 8, 150, blanketStripe, 3);
    seg(ctx, gx - 20, 118, gx - 20, 150, blanketStripe, 3);
  }
  for (let i = 0; i < 3; i++) seg(ctx, 82, 124 + i * 9, 270, 124 + i * 9, blanketStripe, 3);
  ctx.restore();

  // 바구니 & 딸기
  rr(ctx, 100, 116, 28, 20, 6, '#D9A86C', INK, 1.5);
  seg(ctx, 100, 124, 128, 124, '#B9855A', 1.2);
  seg(ctx, 100, 130, 128, 130, '#B9855A', 1.2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(114, 117, 13, Math.PI, 0);
  ctx.stroke();
  const berryPts = [[107, 114], [114, 112], [121, 114], [110, 109], [118, 109]];
  const berryN = ch.has('berries') ? 3 : 4;
  for (let i = 0; i < berryN; i++) {
    cir(ctx, berryPts[i][0], berryPts[i][1], 3.4, '#E8455C', INK, 1);
    cir(ctx, berryPts[i][0] - 1, berryPts[i][1] - 1, 0.8, '#FFB3C1');
  }

  // 샌드위치 접시
  ell(ctx, 156, 140, 20, 4.5, '#FFF8EC', INK, 1.3);
  poly(ctx, [[144, 138], [156, 124], [168, 138]], '#F5D9A8', INK, 1.4);
  poly(ctx, [[145, 134], [156, 129], [167, 134]], '#FFF1D2');
  if (ch.has('sandwich')) {
    rr(ctx, 148, 131, 16, 4, 2, '#E86A4A', INK, 0.9);
    cir(ctx, 156, 132, 1.6, '#FFE0B8');
  } else {
    rr(ctx, 147, 131, 18, 4, 2, '#6BC78A', INK, 0.9);
  }
  poly(ctx, [[144, 138], [156, 124], [168, 138]], null, 'rgba(120,80,55,0.35)', 1);

  // 주스병
  rr(ctx, 186, 110, 12, 26, 4, 'rgba(255, 214, 120, 0.85)', INK, 1.4);
  rr(ctx, 189, 103, 6, 8, 2, 'rgba(255, 214, 120, 0.85)', INK, 1.2);
  rr(ctx, 188, 100, 8, 4, 2, '#E8735E', INK, 1);
  rr(ctx, 187, 118, 10, 10, 2, '#FFFDF8', INK, 0.9);
  if (ch.has('bottle_label')) star(ctx, 192, 123, 3.6, '#FFC947', INK, 0.7);
  else heart(ctx, 192, 123.5, 3.2, '#FF8FA3', INK, 0.7);

  // 고양이 (밀짚모자 · 표정 · 꼬리)
  drawCat(ctx, 222, 140, 0.98, {
    fur: '#F3B36B',
    fur2: '#FFF3E2',
    face: ch.has('cat_face') ? 'wink' : 'smile',
    tail: ch.has('cat_tail') ? 'left' : 'right',
    ribbon: '#FFB3C6',
    hat: '#F2D48A',
    hatBand: ch.has('cat_hat_band') ? '#7FA8E0' : '#FF8FA3'
  });

  // 나비
  if (ch.has('butterfly')) drawButterfly(ctx, 286, 80, 1, '#FFC2DA', '#FFF2B0');
}

// =========================================================================
// 씬 목록 & 랜덤 차이 조합
// =========================================================================
const SCENES = [
  { id: 'kitchen', title: '마법의 부엌', draw: drawKitchen, diffs: KITCHEN_DIFFS },
  { id: 'terrace', title: '3층 별빛 테라스', draw: drawTerrace, diffs: TERRACE_DIFFS },
  { id: 'square', title: '숲속 마을 광장', draw: drawSquare, diffs: SQUARE_DIFFS },
  { id: 'cafe', title: '디저트 카페', draw: drawCafe, diffs: CAFE_DIFFS },
  { id: 'study', title: '독서실 서재', draw: drawStudy, diffs: STUDY_DIFFS },
  { id: 'picnic', title: '벚꽃 소풍', draw: drawPicnic, diffs: PICNIC_DIFFS }
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// 유형별로 고르게 섞어 뽑아 단순 색 변경만 반복되지 않게 한다
function pickDifferences(scene, count, lv) {
  let pool = scene.diffs.filter(d => lv.key !== 'easy' || d.r >= 12);
  if (pool.length < count) pool = [...scene.diffs];
  if (lv.key === 'hard') {
    // 어려움은 미세한 차이(작은 r)도 우선 섞이도록
    pool = pool.filter(d => d.r <= 14).concat(pool.filter(d => d.r > 14));
  } else {
    pool = shuffle(pool);
  }
  const groups = {};
  pool.forEach(d => {
    if (!groups[d.type]) groups[d.type] = [];
    groups[d.type].push(d);
  });
  const typeOrder = shuffle(Object.keys(groups));
  const picked = [];
  let guard = 0;
  while (picked.length < count && guard < 60) {
    guard++;
    let added = false;
    for (const t of typeOrder) {
      const g = groups[t];
      if (!g || !g.length) continue;
      picked.push(g.shift());
      added = true;
      if (picked.length >= count) break;
    }
    if (!added) break;
  }
  return shuffle(picked);
}

function renderSceneCanvas(scene, changedSet) {
  const cv = document.createElement('canvas');
  cv.width = PW * 2;
  cv.height = PH * 2;
  const c = cv.getContext('2d');
  c.scale(2, 2);
  c.save();
  c.beginPath();
  const rad = 9;
  c.moveTo(rad, 0);
  c.arcTo(PW, 0, PW, PH, rad);
  c.arcTo(PW, PH, 0, PH, rad);
  c.arcTo(0, PH, 0, 0, rad);
  c.arcTo(0, 0, PW, 0, rad);
  c.closePath();
  c.clip();
  scene.draw(c, changedSet);
  c.restore();
  return cv;
}

// =========================================================================
// 게임 본체
// =========================================================================
export function createSpotDiffGame(env) {
  const { CW, CH, audio } = env;
  const EMPTY_SET = new Set();

  let difficultyKey = 'mid';
  let stage = 1;
  let scene = null;
  let diffs = [];
  let found = new Set();
  let hearts = 3;
  const maxHearts = 3;
  let combo = 0;
  let timeLeft = 0;
  let timeMax = 0;
  let hintsLeft = 3;
  const maxHints = 3;
  let hint = null;
  let stageClearTimer = 0;
  let wrongMarks = [];
  let flashRings = [];
  let lastFoundLabel = '';
  let panelA = null;
  let panelB = null;
  let sceneDeck = [];
  let lastSceneId = null;
  let gameEnded = false;
  let clock = 0;

  const lv = () => SPOT_DIFF_LEVELS[difficultyKey] || SPOT_DIFF_LEVELS.mid;

  function nextScene() {
    if (!sceneDeck.length) {
      let deck = shuffle(SCENES);
      if (deck.length > 1 && deck[0].id === lastSceneId) {
        deck.push(deck.shift());
      }
      sceneDeck = deck;
    }
    const picked = sceneDeck.shift();
    lastSceneId = picked.id;
    return picked;
  }

  function setupStage() {
    const level = lv();
    scene = nextScene();
    diffs = pickDifferences(scene, level.count, level);
    found = new Set();
    hearts = maxHearts;
    combo = 0;
    timeMax = level.time;
    timeLeft = level.time;
    hintsLeft = maxHints;
    hint = null;
    stageClearTimer = 0;
    wrongMarks = [];
    flashRings = [];
    lastFoundLabel = '';
    panelA = renderSceneCanvas(scene, EMPTY_SET);
    panelB = renderSceneCanvas(scene, new Set(diffs.map(d => d.id)));
  }

  setupStage();
  if (typeof env.popup === 'function') {
    env.popup(`STAGE ${stage} · ${scene.title}`, CW / 2, 220, '#3E9E7E');
  }

  function setDifficulty(key) {
    if (gameEnded || !SPOT_DIFF_LEVELS[key]) return;
    difficultyKey = key;
    stage = 1;
    if (typeof env.setScore === 'function') env.setScore(0);
    setupStage();
    audio.chime();
    env.popup(`난이도 ${lv().name} · 다른 곳 ${lv().count}곳!`, CW / 2, 220, '#3E9E7E');
  }

  function useHint() {
    if (gameEnded || stageClearTimer > 0) return;
    if (hintsLeft <= 0) {
      env.popup('힌트를 다 썼어요!', CW / 2, 110, '#D9774F');
      audio.miss();
      return;
    }
    const unfound = diffs.filter(d => !found.has(d.id));
    if (!unfound.length) return;
    const target = unfound[Math.floor(Math.random() * unfound.length)];
    hint = { id: target.id, t: 4.2 };
    hintsLeft--;
    audio.chime();
    env.popup('힌트! 반짝이는 곳을 보세요', CW / 2, 110, '#E0A32E');
  }

  function markFound(d) {
    found.add(d.id);
    combo++;
    const bonus = combo >= 2 ? Math.min(30, (combo - 1) * 8) : 0;
    const pts = lv().pts + bonus;
    const px = PX + d.x;
    const py = PB_Y + d.y;
    env.addScore(pts, px, py - 8, '#E07A3E');
    if (typeof env.burst === 'function') env.burst(px, py, '#FFCA45', 12);
    if (typeof env.ring === 'function') env.ring(px, py, '#FFCA45', 30);
    audio.found();
    flashRings.push({ id: d.id, x: d.x, y: d.y, t: 0.5 });
    lastFoundLabel = `발견: ${d.label}`;

    if (found.size >= diffs.length) {
      const bonusPts = 30 + stage * 10 + Math.round(timeLeft * 0.4);
      env.addScore(bonusPts, CW / 2, PB_Y + 60, '#2E9E6B');
      env.popup(`STAGE ${stage} CLEAR! +${bonusPts}`, CW / 2, 190, '#2E9E6B');
      audio.fanfare();
      stageClearTimer = 1.6;
      hint = null;
    }
  }

  function handleTap(x, y) {
    if (gameEnded || stageClearTimer > 0) return;
    let panel = null;
    let py = 0;
    if (y >= PA_Y && y <= PA_Y + PH) { panel = 'A'; py = PA_Y; }
    else if (y >= PB_Y && y <= PB_Y + PH) { panel = 'B'; py = PB_Y; }
    if (!panel) return;
    const sx = x - PX;
    const sy = y - py;
    if (sx < 0 || sx > PW || sy < 0 || sy > PH) return;

    const level = lv();
    let best = null;
    let bestDist = Infinity;
    for (const d of diffs) {
      const radius = Math.max(d.r + level.hitPad, level.hitR);
      const pts = [[d.x, d.y], ...(d.alt || [])];
      for (const [hx, hy] of pts) {
        const dist = Math.hypot(sx - hx, sy - hy);
        if (dist <= radius && dist < bestDist) {
          best = d;
          bestDist = dist;
        }
      }
    }
    if (best) {
      if (found.has(best.id)) return; // 이미 찾은 곳을 다시 눌러도 페널티 없음
      markFound(best);
      return;
    }
    // 오답: 콤보 초기화 + 하트 1개 & 시간 3초 감소
    combo = 0;
    hearts--;
    timeLeft = Math.max(0, timeLeft - 3);
    wrongMarks.push({ panel, x: sx, y: sy, t: 0.55 });
    if (typeof env.shake === 'function') env.shake(5);
    if (typeof env.flash === 'function') env.flash('#FF5964', 0.16);
    audio.miss();
    if (hearts <= 0) {
      gameEnded = true;
      env.gameOver('하트를 모두 잃었어요! 다른 곳을 조금 더 신중하게 찾아봐요.');
    } else if (timeLeft <= 0) {
      gameEnded = true;
      env.gameOver('시간이 다 되었어요!');
    } else {
      env.popup('앗! 오답이에요 (-3초)', Math.max(60, Math.min(CW - 60, x)), Math.max(76, py + sy - 12), '#E5434F');
    }
  }

  function drawHud(ctx) {
    const level = lv();
    // 왼쪽: 찾은 곳
    roundRect(ctx, 10, 26, 96, 16, 8, 'rgba(255,253,248,0.95)', 'rgba(125,94,71,0.35)', 1.2);
    cir(ctx, 21, 34, 4.1, '#3E9E7E');
    seg(ctx, 19, 34, 20.6, 35.7, '#FFFFFF', 1.5);
    seg(ctx, 20.6, 35.7, 23.4, 32.3, '#FFFFFF', 1.5);
    ctx.fillStyle = '#5A4335';
    ctx.font = '800 10.5px Jua, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`찾은 곳 ${found.size}/${diffs.length}`, 29, 37.5);

    // 가운데: 난이도
    roundRect(ctx, 110, 26, 100, 16, 8, 'rgba(255,253,248,0.95)', 'rgba(125,94,71,0.35)', 1.2);
    ctx.fillStyle = '#7A5E48';
    ctx.textAlign = 'center';
    ctx.fillText(`난이도 ${level.name} · STAGE ${stage}`, 160, 37.5);

    // 오른쪽: 하트 + 콤보
    for (let i = 0; i < maxHearts; i++) {
      const hx = 224 + i * 15;
      const active = i < hearts;
      heart(ctx, hx, 34, 5, active ? '#F24962' : 'rgba(110,92,82,0.18)', active ? '#8A2536' : 'rgba(110,92,82,0.3)', 1.1);
    }
    if (combo >= 2) {
      roundRect(ctx, 274, 26, 56, 16, 8, '#FFE08A', '#C99A2E', 1.2);
      ctx.fillStyle = '#8A4F1D';
      ctx.textAlign = 'center';
      ctx.fillText(`콤보 ×${combo}`, 302, 37.5);
    }
  }

  function drawPanel(ctx, canvasEl, py, tag) {
    // 프레임
    roundRect(ctx, PX - 3, py - 3 + 2, PW + 6, PH + 6, 13, 'rgba(80,55,35,0.16)');
    roundRect(ctx, PX - 3, py - 3, PW + 6, PH + 6, 13, '#FFFDF8', INK, 2.4);
    if (canvasEl) ctx.drawImage(canvasEl, PX, py, PW, PH);
    // 그림 번호 태그
    roundRect(ctx, PX + 4, py + 4, 38, 14, 7, 'rgba(59,40,30,0.62)');
    ctx.fillStyle = '#FFFDF8';
    ctx.font = '800 8.5px Jua, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tag, PX + 23, py + 14);
  }

  function drawFoundOverlay(ctx, py, d, tNow) {
    const cx = PX + d.x;
    const cy = py + d.y;
    const r = Math.max(10, d.r * 0.78);
    ctx.save();
    // 펄스 링
    cir(ctx, cx, cy, r, 'rgba(255, 224, 102, 0.14)', '#FFB238', 2.4);
    const pulse = flashRings.find(fr => fr.id === d.id);
    if (pulse) {
      const pr = r + (1 - pulse.t / 0.5) * 16;
      ctx.globalAlpha = Math.max(0, pulse.t / 0.5) * 0.8;
      cir(ctx, cx, cy, pr, null, '#FFD166', 2.4);
      ctx.globalAlpha = 1;
    }
    // 체크 뱃지
    cir(ctx, cx + r * 0.72, cy - r * 0.72, 6, '#3E9E7E', '#FFFFFF', 1.4);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.72 - 2.4, cy - r * 0.72);
    ctx.lineTo(cx + r * 0.72 - 0.6, cy - r * 0.72 + 1.9);
    ctx.lineTo(cx + r * 0.72 + 2.6, cy - r * 0.72 - 1.9);
    ctx.stroke();
    ctx.restore();
  }

  return {
    // v140: 현재 그림·찾은 곳·하트·콤보·남은 시간·힌트·힌트 마커까지 그대로 복원
    snapshot() {
      return {
        difficultyKey, stage, sceneId: scene ? scene.id : null,
        diffIds: diffs.map((d) => d.id), found: [...found],
        hearts, combo, timeLeft, timeMax, hintsLeft,
        hint: hint ? { id: hint.id, t: hint.t } : null,
        stageClearTimer, lastFoundLabel, lastSceneId, clock,
        wrongMarks: wrongMarks.map((m) => ({ ...m })),
        flashRings: flashRings.map((f) => ({ ...f })),
        sceneDeck: sceneDeck.map((sc) => sc.id)
      };
    },
    restore(s) {
      if (!s || typeof s !== 'object') return;
      const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
      if (SPOT_DIFF_LEVELS[s.difficultyKey]) difficultyKey = s.difficultyKey;
      const sc = SCENES.find((x) => x.id === s.sceneId);
      if (!sc) return;
      scene = sc;
      stage = Math.max(1, Math.floor(num(s.stage, 1)));
      const wantIds = Array.isArray(s.diffIds) ? s.diffIds : [];
      const rebuilt = wantIds.map((id) => sc.diffs.find((d) => d.id === id)).filter(Boolean);
      if (rebuilt.length) diffs = rebuilt;
      const okIds = new Set(diffs.map((d) => d.id));
      found = new Set(Array.isArray(s.found) ? s.found.filter((id) => okIds.has(id)) : []);
      hearts = Math.max(1, Math.floor(num(s.hearts, maxHearts)));
      combo = Math.max(0, Math.floor(num(s.combo, 0)));
      timeMax = Math.max(1, num(s.timeMax, lv().time));
      timeLeft = Math.max(0.5, num(s.timeLeft, timeMax));
      hintsLeft = Math.max(0, Math.floor(num(s.hintsLeft, maxHints)));
      hint = (s.hint && Number.isFinite(Number(s.hint.id))) ? { id: s.hint.id, t: Math.max(0, num(s.hint.t, 0)) } : null;
      stageClearTimer = Math.max(0, num(s.stageClearTimer, 0));
      wrongMarks = Array.isArray(s.wrongMarks) ? s.wrongMarks.filter((m) => m && typeof m === 'object').map((m) => ({ ...m })) : [];
      flashRings = Array.isArray(s.flashRings) ? s.flashRings.filter((f) => f && typeof f === 'object').map((f) => ({ ...f })) : [];
      lastFoundLabel = typeof s.lastFoundLabel === 'string' ? s.lastFoundLabel : '';
      lastSceneId = typeof s.lastSceneId === 'string' ? s.lastSceneId : sc.id;
      sceneDeck = Array.isArray(s.sceneDeck) ? s.sceneDeck.map((id) => SCENES.find((x) => x.id === id)).filter(Boolean) : [];
      clock = num(s.clock, 0);
      gameEnded = false;
      panelA = renderSceneCanvas(scene, EMPTY_SET);
      panelB = renderSceneCanvas(scene, new Set(diffs.map((d) => d.id)));
    },
    controls: {
      mode: 'buttons',
      cols: 4,
      getState: () => {
        const mkDiff = (key, label, sub, bg, dark) => {
          const active = difficultyKey === key;
          return {
            id: `diff_${key}`,
            label,
            sub,
            lit: active,
            bg: active ? bg : '#FFFDF9',
            dark: active ? dark : '#C9B8A4',
            fg: '#3B281E'
          };
        };
        return {
          cols: 4,
          buttons: [
            mkDiff('easy', '하', '3곳', '#BFE8D4', '#5FA587'),
            mkDiff('mid', '중', '5곳', '#FFE08A', '#C99A2E'),
            mkDiff('hard', '상', '7곳', '#FFC1CB', '#C96D80'),
            {
              id: 'hint',
              label: '💡 힌트',
              sub: `남은 ${hintsLeft}회`,
              disabled: hintsLeft <= 0 || stageClearTimer > 0,
              bg: '#EAF7F1',
              dark: '#7FBFAA',
              fg: '#2E7A62'
            }
          ]
        };
      },
      onButton(id) {
        if (id === 'hint') useHint();
        else if (id === 'diff_easy') setDifficulty('easy');
        else if (id === 'diff_mid') setDifficulty('mid');
        else if (id === 'diff_hard') setDifficulty('hard');
      }
    },

    onDown(x, y) {
      handleTap(x, y);
    },

    update(dt) {
      if (gameEnded) return;
      clock += dt;
      if (hint) {
        hint.t -= dt;
        if (hint.t <= 0) hint = null;
      }
      wrongMarks = wrongMarks.filter(m => (m.t -= dt) > 0);
      flashRings = flashRings.filter(f => (f.t -= dt) > 0);
      if (stageClearTimer > 0) {
        stageClearTimer -= dt;
        if (stageClearTimer <= 0) {
          stage++;
          setupStage();
          env.popup(`STAGE ${stage} · ${scene.title}`, CW / 2, 220, '#3E9E7E');
        }
        return;
      }
      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0;
        gameEnded = true;
        env.gameOver('시간이 다 되었어요!');
      }
    },

    draw(ctx) {
      const level = lv();
      const bg = ctx.createLinearGradient(0, 0, 0, CH);
      bg.addColorStop(0, '#FFF7EA');
      bg.addColorStop(1, '#F1E3CE');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CW, CH);

      drawTimeBar(ctx, timeMax > 0 ? timeLeft / timeMax : 0, difficultyKey === 'hard' ? '#D96D80' : '#3E9E7E');
      drawHud(ctx);

      // 두 그림 패널
      drawPanel(ctx, panelA, PA_Y, '그림 1');
      drawPanel(ctx, panelB, PB_Y, '그림 2');
      // 가운데 비교 표시
      roundRect(ctx, CW / 2 - 22, (PA_Y + PH + PB_Y) / 2 - 6, 44, 12, 6, 'rgba(255,253,248,0.95)', 'rgba(125,94,71,0.4)', 1);
      ctx.fillStyle = '#8A6A4F';
      ctx.font = '800 8px Jua, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('다른 곳?', CW / 2, (PA_Y + PH + PB_Y) / 2 + 2.5);

      // 찾은 곳 표시 (양쪽 패널)
      for (const d of diffs) {
        if (!found.has(d.id)) continue;
        drawFoundOverlay(ctx, PA_Y, d, clock);
        drawFoundOverlay(ctx, PB_Y, d, clock);
      }

      // 힌트 반짝임
      if (hint) {
        const d = diffs.find(x => x.id === hint.id);
        if (d && !found.has(d.id)) {
          const pulse = 3 + Math.sin(clock * 7) * 2.5;
          const r = Math.max(15, d.r + 3) + pulse;
          [PA_Y, PB_Y].forEach(py => {
            const cx = PX + d.x;
            const cy = py + d.y;
            cir(ctx, cx, cy, r + 4, 'rgba(255, 224, 102, 0.20)', 'rgba(224, 163, 46, 0.85)', 4);
            cir(ctx, cx, cy, r, null, '#FFE066', 2.4);
          });
        }
      }

      // 오답 X 표시
      for (const m of wrongMarks) {
        const py = m.panel === 'A' ? PA_Y : PB_Y;
        const cx = PX + m.x;
        const cy = py + m.y;
        const a = Math.max(0, m.t / 0.55);
        const size = 8 + (1 - a) * 4;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - size, cy - size); ctx.lineTo(cx + size, cy + size);
        ctx.moveTo(cx + size, cy - size); ctx.lineTo(cx - size, cy + size);
        ctx.stroke();
        ctx.strokeStyle = '#E5434F';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - size, cy - size); ctx.lineTo(cx + size, cy + size);
        ctx.moveTo(cx + size, cy - size); ctx.lineTo(cx - size, cy + size);
        ctx.stroke();
        ctx.restore();
      }

      // 하단 정보 바
      roundRect(ctx, 10, 362, 320, 32, 12, 'rgba(255, 252, 245, 0.96)', '#D9C4AA', 1.5);
      ctx.fillStyle = '#5A4335';
      ctx.font = '800 10px Jua, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`🖼 ${scene.title}`, 20, 376);
      ctx.textAlign = 'right';
      ctx.fillStyle = found.size >= diffs.length ? '#2E9E6B' : '#C25B3A';
      ctx.fillText(`남은 곳 ${Math.max(0, diffs.length - found.size)}곳`, 320, 376);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8A6A4F';
      ctx.font = '700 9px Jua, sans-serif';
      ctx.fillText(lastFoundLabel || (hint ? '반짝이는 곳을 찾아 톡톡!' : '두 그림의 다른 곳을 톡톡 눌러요!'), CW / 2, 388);

      // 스테이지 클리어 배너
      if (stageClearTimer > 0) {
        const age = 1.6 - stageClearTimer;
        const sc = age < 0.16 ? 0.7 + (age / 0.16) * 0.36 : 1;
        ctx.save();
        ctx.translate(CW / 2, PB_Y + 72);
        ctx.scale(sc, sc);
        roundRect(ctx, -112, -30, 224, 60, 18, 'rgba(255, 251, 240, 0.97)', '#3E9E7E', 2.6);
        ctx.fillStyle = '#2E7A62';
        ctx.font = '800 17px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`STAGE ${stage} CLEAR!`, 0, -4);
        ctx.fillStyle = '#7A5E48';
        ctx.font = '700 10.5px Jua, sans-serif';
        ctx.fillText(`다음 그림으로 이어서! (${difficultyKey === 'hard' ? '어려움' : level.name})`, 0, 15);
        ctx.restore();
      }
    }
  };
}
