// 냥이네 마법의 레시피 - 60fps HiDPI 아케이드 엔진 (Pou · 미니게임천국 스타일 통합 그래픽/이펙트 v2)

import { audio } from '../audio.js';
import { createActionGame } from './gamesAction.js';
import { createPuzzleGame } from './gamesPuzzle.js';

export const CW = 340;
export const CH = 400;

const OUTLINE_INK = '#472E22';
const imgCache = {};

export function getSprite(src) {
  if (!imgCache[src]) {
    const im = new Image();
    im.src = src;
    imgCache[src] = im;
  }
  return imgCache[src];
}

export function drawDifficultyBadge(ctx, score, x = CW - 54, y = 10) {
  const lv = score < 300 ? 1 : (score < 600 ? 2 : (score < 900 ? 3 : 4));
  roundRect(ctx, x, y, 42, 20, 6, 'rgba(58, 40, 56, 0.78)', '#FFF5C2', 1.4);
  ctx.fillStyle = '#FFF5C2';
  ctx.font = '800 11px Jua, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`LV.${lv}`, x + 21, y + 14);
}

// 공통 드로잉 헬퍼 (음수 너비/높이/반지름 및 구형 브라우저 roundRect 방어)
export function roundRect(ctx, x, y, w, h, r, fill, stroke = null, lw = 1.5) {
  if (!(w > 0) || !(h > 0)) return;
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
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

// 고양이 스프라이트 (스쿼시·스트레치 탄성 & 입체 드롭 섀도우 지원)
export function drawCatSprite(ctx, catImg, x, y, size, flipX = false, tilt = 0, scaleX = 1, scaleY = 1) {
  ctx.save();
  ctx.translate(x, y);
  if (tilt) ctx.rotate(tilt);
  ctx.scale((flipX ? -1 : 1) * scaleX, scaleY);

  if (catImg && catImg.complete && catImg.naturalWidth > 0) {
    ctx.shadowColor = 'rgba(58, 36, 20, 0.28)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
    ctx.drawImage(catImg, -size / 2, -size / 2, size, size);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  } else {
    ctx.fillStyle = '#FFCB9A';
    ctx.strokeStyle = OUTLINE_INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

// 광택 카툰 별
export function drawStarShape(ctx, x, y, r, color = '#FFCA45', stroke = null) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a1 = (i * 72 - 90) * (Math.PI / 180);
    const a2 = ((i * 72 + 36) - 90) * (Math.PI / 180);
    if (i === 0) ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
    else ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
    ctx.lineTo(Math.cos(a2) * r * 0.48, Math.sin(a2) * r * 0.48);
  }
  ctx.closePath();
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(1.2, r * 0.16);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFishTreat(ctx, x, y, r = 11, color = '#FF8C61') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = OUTLINE_INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-2, 0, r * 0.85, r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(r * 0.45, 0);
  ctx.lineTo(r * 1.15, -r * 0.52);
  ctx.lineTo(r * 1.15, r * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(-3, -r * 0.22, r * 0.42, r * 0.16, -0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.42, -r * 0.1, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = OUTLINE_INK;
  ctx.beginPath();
  ctx.arc(-r * 0.44, -r * 0.1, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Pou · 미니게임천국 스타일 입체 광택 하트 HUD (반투명 캡슐 + 카툰 외곽선)
export function drawLivesHUD(ctx, lives, maxLives = 3, x = 16, y = 21) {
  const pillW = maxLives * 23 + 12;
  roundRect(ctx, x - 11, y - 13, pillW, 24, 12, 'rgba(255, 252, 245, 0.82)', 'rgba(71, 46, 34, 0.22)', 1.5);

  for (let i = 0; i < maxLives; i++) {
    const active = i < lives;
    ctx.save();
    ctx.translate(x + 2 + i * 23, y + 1);

    // 바닥 그림자
    ctx.fillStyle = active ? 'rgba(155, 35, 55, 0.32)' : 'rgba(60, 45, 35, 0.08)';
    ctx.beginPath();
    ctx.moveTo(0, 7.2);
    ctx.bezierCurveTo(-9, 0.8, -8, -6.5, -3.5, -6.5);
    ctx.bezierCurveTo(-1.1, -6.5, 0, -4, 0, -4);
    ctx.bezierCurveTo(0, -4, 1.1, -6.5, 3.5, -6.5);
    ctx.bezierCurveTo(8, -6.5, 9, 0.8, 0, 7.2);
    ctx.fill();

    // 메인 입체 하트
    if (active) {
      const hg = ctx.createLinearGradient(0, -8, 0, 6);
      hg.addColorStop(0, '#FF7B8E');
      hg.addColorStop(0.55, '#F24962');
      hg.addColorStop(1, '#C42B44');
      ctx.fillStyle = hg;
      ctx.strokeStyle = '#6B1C2B';
    } else {
      ctx.fillStyle = 'rgba(110, 92, 82, 0.2)';
      ctx.strokeStyle = 'rgba(110, 92, 82, 0.32)';
    }
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 5.6);
    ctx.bezierCurveTo(-9, -0.8, -8, -8.2, -3.5, -8.2);
    ctx.bezierCurveTo(-1.1, -8.2, 0, -5.4, 0, -5.4);
    ctx.bezierCurveTo(0, -5.4, 1.1, -8.2, 3.5, -8.2);
    ctx.bezierCurveTo(8, -8.2, 9, -0.8, 0, 5.6);
    ctx.fill();
    ctx.stroke();

    // 젤리 광택 하이라이트
    if (active) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.ellipse(-3.6, -5.0, 2.2, 1.2, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// 캔디 스트라이프 & 유리 광택 아케이드 타임바
export function drawTimeBar(ctx, ratio, color = '#4CB07A') {
  const clamped = Math.max(0, Math.min(1, ratio));
  const barX = 14, barY = 10, barW = CW - 28, barH = 14;
  const t = performance.now() * 0.04;
  const danger = clamped < 0.25;

  // 외곽 하단 입체 림
  roundRect(ctx, barX, barY + 2, barW, barH, 7, 'rgba(71, 46, 34, 0.22)');
  // 트랙 배경
  roundRect(ctx, barX, barY, barW, barH, 7, 'rgba(48, 34, 26, 0.26)', OUTLINE_INK, 2);

  if (clamped > 0.01) {
    const fillCol = danger
      ? (Math.sin(performance.now() * 0.018) > 0 ? '#FF596A' : '#E03448')
      : color;
    const w = Math.max(12, (barW - 4) * clamped);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(barX + 2, barY + 2, w, barH - 4, 5);
    ctx.clip();

    ctx.fillStyle = fillCol;
    ctx.fillRect(barX + 2, barY + 2, w, barH - 4);

    // 움직이는 대각선 캔디 빗살
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    const offset = t % 16;
    for (let sx = barX - 16 + offset; sx < barX + w + 16; sx += 16) {
      ctx.beginPath();
      ctx.moveTo(sx, barY + barH);
      ctx.lineTo(sx + 7, barY + barH);
      ctx.lineTo(sx + 13, barY);
      ctx.lineTo(sx + 6, barY);
      ctx.closePath();
      ctx.fill();
    }

    // 상단 글래스 하이라이트
    roundRect(ctx, barX + 4, barY + 3, Math.max(4, w - 4), 3.6, 1.8, 'rgba(255, 255, 255, 0.55)');
    ctx.restore();
  }
}

// 런타임 싱글톤 관리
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
  const rings = [];
  const popups = [];
  let score = 0;
  let ended = false;
  let destroyed = false;
  let rafId = null;
  let gameOverTimer = null;
  let lastTime = performance.now();
  let shakeMag = 0;
  let flashAlpha = 0;
  let flashColor = '#FFFFFF';

  const env = {
    CW, CH, catImg, audio,
    pointer: { down: false, x: CW / 2, y: CH / 2 },
    getScore: () => score,
    setScore(val) {
      score = Math.max(0, Math.floor(val));
      if (onScore) onScore(score);
    },
    addScore(delta, px = null, py = null, col = '#FF8A3D') {
      score = Math.max(0, Math.floor(score + delta));
      if (onScore) onScore(score);
      if (px !== null && py !== null && delta > 0) {
        this.popup(`+${delta}`, px, py, col);
      }
    },
    shake(power = 6) {
      shakeMag = Math.max(shakeMag, power);
    },
    flash(color = '#FFFFFF', alpha = 0.28) {
      flashColor = color;
      flashAlpha = Math.max(flashAlpha, alpha);
    },
    ring(x, y, color = '#FFCA45', maxR = 34) {
      rings.push({ x, y, r: 6, maxR, color, life: 0.28, maxLife: 0.28 });
    },
    burst(x, y, color = '#FFCA45', count = 10) {
      this.ring(x, y, color, 28 + Math.min(18, count));
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const spd = 55 + Math.random() * 125;
        fx.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          r: 2.8 + Math.random() * 3.4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 10,
          isStar: i % 3 === 0,
          color: i % 4 === 0 ? '#FFFFFF' : color,
          life: 0.42 + Math.random() * 0.24,
          maxLife: 0.66
        });
      }
    },
    popup(text, x, y, color = '#FF8A3D') {
      popups.push({ text, x, y, color, life: 0.72, maxLife: 0.72 });
    },
    gameOver(reason = '') {
      if (ended) return;
      ended = true;
      shakeMag = 9;
      if (rafId) cancelAnimationFrame(rafId);
      gameOverTimer = setTimeout(() => {
        gameOverTimer = null;
        if (!destroyed && onGameOver) onGameOver({ score, reason });
      }, 240);
    }
  };

  const game = createActionGame(gameId, env) || createPuzzleGame(gameId, env);
  if (!game) return;
  if (onScore) onScore(0);

  // 포인터 & 스와이프 이벤트 바인딩
  let startPt = null;
  const toCanvasPt = (e) => {
    const rect = canvas.getBoundingClientRect();
    const rw = rect.width || CW;
    const rh = rect.height || CH;
    return {
      x: ((e.clientX - rect.left) / rw) * CW,
      y: ((e.clientY - rect.top) / rh) * CH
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
    if (destroyed) return;

    // 화면 흔들림(Screen Shake) 적용
    ctx.save();
    if (shakeMag > 0.2) {
      const sx = (Math.random() - 0.5) * shakeMag * 2;
      const sy = (Math.random() - 0.5) * shakeMag * 2;
      ctx.translate(sx, sy);
      shakeMag = Math.max(0, shakeMag - dt * 28);
    }

    game.draw(ctx);

    // 충격파 링 이펙트
    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      rg.life -= dt;
      if (rg.life <= 0) { rings.splice(i, 1); continue; }
      const prog = 1 - rg.life / rg.maxLife;
      const curR = rg.r + (rg.maxR - rg.r) * prog;
      ctx.globalAlpha = (1 - prog) * 0.72;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(1.2, 4 * (1 - prog));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 별 + 광택 원형 파티클
    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i];
      p.life -= dt;
      if (p.life <= 0) { fx.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 240 * dt;
      p.rot += p.vrot * dt;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      if (p.isStar) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        drawStarShape(ctx, 0, 0, p.r * 1.45, p.color, OUTLINE_INK);
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = 'rgba(71, 46, 34, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // 미니게임천국 스타일 스프링 팝업 텍스트 (2중 외곽선 + 탄성 스케일)
    for (let i = popups.length - 1; i >= 0; i--) {
      const pp = popups[i];
      pp.life -= dt;
      if (pp.life <= 0) { popups.splice(i, 1); continue; }
      const age = pp.maxLife - pp.life;
      const popScale = age < 0.12 ? 0.65 + (age / 0.12) * 0.55 : Math.max(1, 1.2 - (age - 0.12) * 0.8);
      pp.y -= 38 * dt;

      ctx.save();
      ctx.translate(pp.x, pp.y);
      ctx.scale(popScale, popScale);
      ctx.globalAlpha = Math.min(1, pp.life * 2.4);
      ctx.font = '800 16px Jua, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      // 바깥쪽 흰 림
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5.5;
      ctx.strokeText(pp.text, 0, 0);
      // 안쪽 코코아 아웃라인
      ctx.strokeStyle = OUTLINE_INK;
      ctx.lineWidth = 2.6;
      ctx.strokeText(pp.text, 0, 0);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();

    // 타격/보너스 플래시 오버레이
    if (flashAlpha > 0.01) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, CW, CH);
      ctx.globalAlpha = 1;
      flashAlpha = Math.max(0, flashAlpha - dt * 1.4);
    }

    // 모든 게임에 통일감을 주는 은은한 소프트 아케이드 테두리 음영
    const vig = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.42, CW / 2, CH / 2, CH * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(62, 38, 22, 0.10)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, CW, CH);

    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);

  activeSession = {
    destroy() {
      destroyed = true;
      ended = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (gameOverTimer) {
        clearTimeout(gameOverTimer);
        gameOverTimer = null;
      }
      canvas.removeEventListener('pointerdown', handleDown);
      canvas.removeEventListener('pointermove', handleMove);
      canvas.removeEventListener('pointerup', handleUp);
      canvas.removeEventListener('pointercancel', handleUp);
      window.removeEventListener('keydown', handleKey);
    }
  };
}
