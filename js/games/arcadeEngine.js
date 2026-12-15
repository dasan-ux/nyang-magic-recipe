// 냥이네 마법의 레시피 - 60fps HiDPI 아케이드 엔진 & 공통 그래픽/파티클 유틸

import { audio } from '../audio.js';
import { createActionGame } from './gamesAction.js';
import { createPuzzleGame } from './gamesPuzzle.js';

export const CW = 340;
export const CH = 400;

const imgCache = {};
export function getSprite(src) {
  if (!imgCache[src]) {
    const im = new Image();
    im.src = src;
    imgCache[src] = im;
  }
  return imgCache[src];
}

// 공통 드로잉 헬퍼
export function roundRect(ctx, x, y, w, h, r, fill, stroke = null, lw = 1.5) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function drawCatSprite(ctx, catImg, x, y, size, flipX = false, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (tilt) ctx.rotate(tilt);
  if (flipX) ctx.scale(-1, 1);
  if (catImg && catImg.complete && catImg.naturalWidth > 0) {
    ctx.drawImage(catImg, -size / 2, -size / 2, size, size);
  } else {
    ctx.fillStyle = '#FFCB9A';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawStarShape(ctx, x, y, r, color = '#F4B740') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a1 = (i * 72 - 90) * (Math.PI / 180);
    const a2 = ((i * 72 + 36) - 90) * (Math.PI / 180);
    if (i === 0) ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
    else ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
    ctx.lineTo(Math.cos(a2) * r * 0.46, Math.sin(a2) * r * 0.46);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawFishTreat(ctx, x, y, r = 11, color = '#FF8C61') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(-2, 0, r * 0.85, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(r * 0.5, 0);
  ctx.lineTo(r * 1.15, -r * 0.5);
  ctx.lineTo(r * 1.15, r * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-r * 0.42, -r * 0.12, r * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawLivesHUD(ctx, lives, maxLives = 3, x = 16, y = 21) {
  for (let i = 0; i < maxLives; i++) {
    const active = i < lives;
    ctx.save();
    ctx.translate(x + i * 22, y);
    // 하단 그림자
    ctx.fillStyle = active ? 'rgba(155, 35, 55, 0.35)' : 'rgba(60, 45, 35, 0.08)';
    ctx.beginPath();
    ctx.moveTo(0, 6.5);
    ctx.bezierCurveTo(-8.5, 0, -7.5, -7, -3.2, -7);
    ctx.bezierCurveTo(-1, -7, 0, -4.5, 0, -4.5);
    ctx.bezierCurveTo(0, -4.5, 1, -7, 3.2, -7);
    ctx.bezierCurveTo(7.5, -7, 8.5, 0, 0, 6.5);
    ctx.fill();

    // 메인 하트
    ctx.fillStyle = active ? '#F2576B' : 'rgba(60, 45, 35, 0.15)';
    ctx.strokeStyle = active ? '#FFFFFF' : 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 5.2);
    ctx.bezierCurveTo(-8.5, -1, -7.5, -8.2, -3.2, -8.2);
    ctx.bezierCurveTo(-1, -8.2, 0, -5.5, 0, -5.5);
    ctx.bezierCurveTo(0, -5.5, 1, -8.2, 3.2, -8.2);
    ctx.bezierCurveTo(7.5, -8.2, 8.5, -1, 0, 5.2);
    ctx.fill();
    ctx.stroke();

    if (active) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.arc(-3.2, -5.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawTimeBar(ctx, ratio, color = '#4CB07A') {
  const clamped = Math.max(0, Math.min(1, ratio));
  const barW = CW - 28;
  roundRect(ctx, 14, 11, barW, 11, 5.5, 'rgba(45, 35, 28, 0.14)', 'rgba(255, 255, 255, 0.7)', 1.2);
  if (clamped > 0.01) {
    const fillCol = clamped < 0.25 ? '#EF5D6C' : color;
    const w = Math.max(10, barW * clamped);
    roundRect(ctx, 14, 11, w, 11, 5.5, fillCol);
    roundRect(ctx, 17, 12.5, Math.max(4, w - 6), 3.2, 1.6, 'rgba(255, 255, 255, 0.45)');
  }
}

// 런타임 싱글톤 관리 (화면 전환 시 이전 루프/이벤트 100% 해제!)
let activeSession = null;

export function stopArcadeGame() {
  if (activeSession) {
    activeSession.destroy();
    activeSession = null;
  }
}

export function startArcadeGame({ canvas, gameId, catId, onScore, onGameOver }) {
  stopArcadeGame();
  if (!canvas) return;

  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  canvas.width = CW * dpr;
  canvas.height = CH * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const catImg = getSprite(`./assets/cats/${catId || 'mochi'}.png`);
  const fx = [];
  const popups = [];
  let score = 0;
  let ended = false;
  let rafId = null;
  let lastTime = performance.now();

  const env = {
    CW,
    CH,
    catImg,
    audio,
    pointer: { down: false, x: CW / 2, y: CH / 2 },
    getScore: () => score,
    setScore(val) {
      score = Math.max(0, Math.floor(val));
      if (onScore) onScore(score);
    },
    addScore(delta, px = null, py = null, col = '#F07B4F') {
      score = Math.max(0, Math.floor(score + delta));
      if (onScore) onScore(score);
      if (px !== null && py !== null && delta > 0) {
        this.popup(`+${delta}`, px, py, col);
      }
    },
    burst(x, y, color = '#F4B740', count = 9) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const spd = 45 + Math.random() * 110;
        fx.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 25,
          r: 2.5 + Math.random() * 3,
          color,
          life: 0.45 + Math.random() * 0.2,
          maxLife: 0.65
        });
      }
    },
    popup(text, x, y, color = '#3B2F26') {
      popups.push({ text, x, y, color, life: 0.65 });
    },
    gameOver(reason = '') {
      if (ended) return;
      ended = true;
      if (rafId) cancelAnimationFrame(rafId);
      setTimeout(() => {
        if (onGameOver) onGameOver({ score, reason });
      }, 220);
    }
  };

  const game = createActionGame(gameId, env) || createPuzzleGame(gameId, env);
  if (!game) return;
  if (onScore) onScore(0);

  // 포인터 & 스와이프 이벤트 바인딩
  let startPt = null;
  const toCanvasPt = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CW,
      y: ((e.clientY - rect.top) / rect.height) * CH
    };
  };

  const handleDown = (e) => {
    if (ended) return;
    e.preventDefault();
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    }
    const p = toCanvasPt(e);
    env.pointer.down = true;
    env.pointer.x = p.x;
    env.pointer.y = p.y;
    startPt = { x: p.x, y: p.y, t: performance.now() };
    if (game.onDown) game.onDown(p.x, p.y);
  };

  const handleMove = (e) => {
    if (ended) return;
    const p = toCanvasPt(e);
    const dx = p.x - env.pointer.x;
    const dy = p.y - env.pointer.y;
    env.pointer.x = p.x;
    env.pointer.y = p.y;
    if (game.onMove) game.onMove(p.x, p.y, dx, dy, env.pointer.down);
  };

  const handleUp = (e) => {
    if (ended) return;
    const p = toCanvasPt(e);
    env.pointer.down = false;
    if (startPt) {
      const dx = p.x - startPt.x;
      const dy = p.y - startPt.y;
      const dist = Math.hypot(dx, dy);
      const dtMs = Math.max(16, performance.now() - startPt.t);
      if (dist >= 22 && game.onSwipe) {
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        game.onSwipe(dir, dx, dy, dist / dtMs);
      }
      startPt = null;
    }
    if (game.onUp) game.onUp(p.x, p.y);
  };

  const handleKey = (e) => {
    if (ended || !game.onKey) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
      e.preventDefault();
      game.onKey(e.key);
    }
  };

  canvas.addEventListener('pointerdown', handleDown, { passive: false });
  canvas.addEventListener('pointermove', handleMove, { passive: false });
  canvas.addEventListener('pointerup', handleUp);
  canvas.addEventListener('pointercancel', handleUp);
  window.addEventListener('keydown', handleKey);

  const loop = (now) => {
    if (ended) return;
    const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    ctx.clearRect(0, 0, CW, CH);
    game.update(dt);
    game.draw(ctx);

    // 파티클 & 팝업 렌더링
    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i];
      p.life -= dt;
      if (p.life <= 0) { fx.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (let i = popups.length - 1; i >= 0; i--) {
      const pp = popups[i];
      pp.life -= dt;
      if (pp.life <= 0) { popups.splice(i, 1); continue; }
      pp.y -= 34 * dt;
      ctx.globalAlpha = Math.min(1, pp.life * 2.2);
      ctx.font = '700 15px Jua, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.strokeText(pp.text, pp.x, pp.y);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
    }
    ctx.globalAlpha = 1;

    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);

  activeSession = {
    destroy() {
      ended = true;
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', handleDown);
      canvas.removeEventListener('pointermove', handleMove);
      canvas.removeEventListener('pointerup', handleUp);
      canvas.removeEventListener('pointercancel', handleUp);
      window.removeEventListener('keydown', handleKey);
    }
  };
}
