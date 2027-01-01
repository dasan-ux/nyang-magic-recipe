// 냥이네 마법의 레시피 - Pou · 미니게임천국 스타일 퍼즐 · 순발력 · 두뇌 10종 미니게임 (dt 물리 · Game Juice · 300/600/900 난이도)

import {
  roundRect, drawCatSprite, drawStarShape,
  drawLivesHUD, drawTimeBar, drawDifficultyBadge, getSprite
} from './arcadeEngine.js';
import {
  drawBevelBox, drawFluffyCloud, drawGummyJelly, drawFacetedGem
} from './arcadeArt.js';

function getDifficultyTier(score) {
  if (score < 300) return 1;
  if (score < 600) return 2;
  if (score < 900) return 3;
  return 4;
}

export function createPuzzleGame(id, env) {
  const { CW, CH, catImg, audio } = env;
  const PIXEL_INK = '#3A2838';

  // v140: 저장된 스냅샷 값을 안전하게 되돌리기 위한 가드
  const numOr = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  const arrCopy = (v) => (Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? { ...x } : x)) : []);
  const gridCopy = (v) => (Array.isArray(v) ? v.map((row) => (Array.isArray(row) ? row.map((n) => numOr(n, 0)) : row)) : null);

  function triggerShake(power = 7) {
    if (typeof env.shake === 'function') env.shake(power);
  }

  function triggerFlash(color = '#FF5964', alpha = 0.24) {
    if (typeof env.flash === 'function') env.flash(color, alpha);
  }

  function triggerRing(x, y, color = '#FFCA45', maxR = 32) {
    if (typeof env.ring === 'function') env.ring(x, y, color, maxR);
  }

  // =========================================================================
  // 10. 케이크 타워 (점수 상향 · 스쿼시&파티클 · 300/600/900 난이도)
  // =========================================================================
  if (id === 'cake_stack') {
    const PALETTE = [
      { sponge: '#F69EB2', dark: '#C96D83', cream: '#FFF5F8', berry: true },
      { sponge: '#F7C47E', dark: '#C78F46', cream: '#FFFDF5', berry: false },
      { sponge: '#9ED6B8', dark: '#65A382', cream: '#F5FFFA', berry: true },
      { sponge: '#B9A7F2', dark: '#806EC2', cream: '#F9F6FF', berry: false },
      { sponge: '#D99B78', dark: '#9E6647', cream: '#FFF7F0', berry: true },
      { sponge: '#92C8EB', dark: '#5B94BA', cream: '#F4FBFF', berry: false }
    ];
    const BH = 26;
    const baseY = CH - 56;
    const stack = [{ x: CW / 2 - 80, w: 160, colorIdx: 0 }];
    let level = 1;
    let combo = 0;
    let camY = 0;
    let targetCamY = 0;
    let placeAnim = 0;
    let mover = spawnMover(1, 160);
    const debris = [];

    function getStage() {
      return getDifficultyTier(env.getScore());
    }

    function spawnMover(lv, w) {
      const st = getStage();
      const fromLeft = lv % 2 === 1;
      const baseSpd = st === 1 ? (122 + lv * 5) : (st === 2 ? (165 + lv * 4) : (st === 3 ? 215 : 265));
      const spd = Math.min(320, baseSpd);
      return {
        x: fromLeft ? 10 : CW - 10 - w,
        w,
        vx: fromLeft ? spd : -spd,
        colorIdx: lv % PALETTE.length
      };
    }

    function placeLayer() {
      const prev = stack[stack.length - 1];
      const st = getStage();
      const tol = st === 1 ? 6 : (st === 2 ? 5 : (st === 3 ? 4 : 3.5));
      const diff = mover.x - prev.x;

      if (Math.abs(diff) <= tol) {
        combo++;
        placeAnim = 0.16;
        const bonusW = combo >= 3 ? Math.min(160, prev.w + 6) : prev.w;
        const nx = Math.max(16, Math.min(CW - 16 - bonusW, prev.x - (bonusW - prev.w) / 2));
        stack.push({ x: nx, w: bonusW, colorIdx: mover.colorIdx, perfect: true });
        const drawY = baseY - (stack.length - 1) * BH + camY;
        env.burst(nx + bonusW / 2, drawY, '#FFCA45', 14);
        triggerRing(nx + bonusW / 2, drawY, '#FF9EB5', 36);
        const perfPts = 20 + Math.min(30, combo * 6) + (st - 1) * 5;
        env.addScore(perfPts, nx + bonusW / 2, drawY - 10, '#D95D85');
        env.popup(combo > 1 ? `PERFECT ×${combo}! +${perfPts}` : `PERFECT! +${perfPts}`, CW / 2, Math.max(76, drawY - 28), '#D95D85');
        audio.playTone(523.25 * Math.pow(1.06, Math.min(12, combo)), 0.14, 'triangle', 0.08, 0);
      } else {
        const left = Math.max(prev.x, mover.x);
        const right = Math.min(prev.x + prev.w, mover.x + mover.w);
        const overlap = right - left;
        if (overlap <= 6) {
          audio.miss();
          triggerShake(8);
          triggerFlash('#FF5964', 0.24);
          debris.push({
            x: mover.x,
            y: baseY - stack.length * BH,
            w: mover.w,
            vy: 30,
            vx: diff > 0 ? 45 : -45,
            colorIdx: mover.colorIdx
          });
          env.gameOver('케이크 시트가 빗나갔어요!');
          return;
        }
        combo = 0;
        placeAnim = 0.12;
        stack.push({ x: left, w: overlap, colorIdx: mover.colorIdx, perfect: false });
        const cutX = diff > 0 ? right : mover.x;
        const cutW = mover.w - overlap;
        debris.push({
          x: cutX,
          y: baseY - (stack.length - 1) * BH,
          w: cutW,
          vy: 10,
          vx: diff > 0 ? 55 : -55,
          colorIdx: mover.colorIdx
        });
        const drawY = baseY - (stack.length - 1) * BH + camY;
        env.burst(left + overlap / 2, drawY, '#FFF5F8', 6);
        const normPts = 12 + (st - 1) * 3;
        env.addScore(normPts, left + overlap / 2, drawY - 8, '#D95D85');
        audio.pop();
      }

      level++;
      const top = stack[stack.length - 1];
      if (stack.length > 7) {
        targetCamY = (stack.length - 7) * BH;
      }
      mover = spawnMover(level, top.w);
    }

    function drawStrawberry(ctx, cx, cy) {
      ctx.fillStyle = '#E83F5B';
      ctx.strokeStyle = PIXEL_INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 4);
      ctx.quadraticCurveTo(cx - 5.5, cy - 1, cx - 3.5, cy - 5);
      ctx.quadraticCurveTo(cx, cy - 6.5, cx + 3.5, cy - 5);
      ctx.quadraticCurveTo(cx + 5.5, cy - 1, cx, cy + 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#52B765';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 5.5, 3.8, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawCakeTier(ctx, x, y, w, colorIdx, isTop = false, scaleX = 1, scaleY = 1) {
      const p = PALETTE[colorIdx % PALETTE.length];
      ctx.save();
      if (scaleX !== 1 || scaleY !== 1) {
        const cx = x + w / 2;
        const cy = y + BH / 2;
        ctx.translate(cx, cy);
        ctx.scale(scaleX, scaleY);
        ctx.translate(-cx, -cy);
      }

      roundRect(ctx, x, y + 2, w, BH - 2, 6, p.dark, PIXEL_INK, 1.5);
      roundRect(ctx, x, y, w, BH - 3, 6, p.sponge, PIXEL_INK, 1.5);

      if (w > 24) {
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        for (let sx = x + 10; sx < x + w - 8; sx += 18) {
          ctx.beginPath(); ctx.arc(sx, y + 16, 1.4, 0, Math.PI * 2); ctx.fill();
        }
      }

      ctx.fillStyle = p.cream;
      roundRect(ctx, x + 1, y + 1, Math.max(4, w - 2), 7.5, 3.5, p.cream);
      const drips = Math.max(1, Math.floor((w - 6) / 13));
      const step = (w - 6) / drips;
      for (let i = 0; i < drips; i++) {
        const dx = x + 3 + i * step + step / 2;
        const r = i % 2 === 0 ? 4.2 : 3.0;
        ctx.beginPath();
        ctx.arc(dx, y + 8, r, 0, Math.PI);
        ctx.fill();
      }

      if (p.berry && w >= 30 && isTop) {
        drawStrawberry(ctx, x + w / 2, y - 1);
        if (w >= 95) {
          drawStrawberry(ctx, x + 24, y - 1);
          drawStrawberry(ctx, x + w - 24, y - 1);
        }
      }
      ctx.restore();
    }

    return {
      // v140: 쌓은 층·콤보·카메라·움직이는 시트 복원
      snapshot() {
        return { level, combo, camY, targetCamY, placeAnim, stack: stack.map((t) => ({ ...t })), mover: { ...mover } };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        level = Math.max(1, Math.floor(numOr(s.level, 1))); combo = numOr(s.combo, 0);
        camY = numOr(s.camY, 0); targetCamY = numOr(s.targetCamY, 0); placeAnim = numOr(s.placeAnim, 0);
        const savedStack = arrCopy(s.stack).filter((t) => t && Number.isFinite(Number(t.w)) && Number(t.w) > 0);
        if (savedStack.length) {
          stack.length = 0;
          for (const t of savedStack) {
            const layer = { x: numOr(t.x, 0), w: numOr(t.w, 40), colorIdx: Math.floor(numOr(t.colorIdx, 0)) };
            if ('perfect' in t) layer.perfect = !!t.perfect;
            stack.push(layer);
          }
        }
        if (s.mover && Number.isFinite(Number(s.mover.x))) {
          mover = { x: numOr(s.mover.x, mover.x), w: numOr(s.mover.w, mover.w), vx: numOr(s.mover.vx, mover.vx), colorIdx: Math.floor(numOr(s.mover.colorIdx, 0)) };
        }
        debris.length = 0;
      },
      controls: {
        mode: 'single',
        icon: '🍰',
        label: '케이크 시트 올리기!',
        sub: '타이밍에 맞춰 아래 버튼을 터치하세요',
        color: '#E86C92',
        dark: '#B53D63',
        onPress: placeLayer
      },
      onDown() { placeLayer(); },
      onKey(k) { if (k === ' ' || k === 'ArrowDown') placeLayer(); },
      update(dt) {
        camY += (targetCamY - camY) * Math.min(1, dt * 10);
        if (placeAnim > 0) placeAnim = Math.max(0, placeAnim - dt);

        mover.x += mover.vx * dt;
        if (mover.x <= 8) { mover.x = 8; mover.vx = Math.abs(mover.vx); }
        if (mover.x + mover.w >= CW - 8) { mover.x = CW - 8 - mover.w; mover.vx = -Math.abs(mover.vx); }

        for (let i = debris.length - 1; i >= 0; i--) {
          const d = debris[i];
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.vy += 680 * dt;
          if (d.y + camY > CH + 50) debris.splice(i, 1);
        }
      },
      draw(ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, CH);
        g.addColorStop(0, '#FFF1F6');
        g.addColorStop(1, '#FFF9F2');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CW, CH);

        ctx.fillStyle = 'rgba(244, 186, 206, 0.16)';
        for (let sx = 0; sx < CW; sx += 32) ctx.fillRect(sx, 0, 16, CH);

        ctx.globalAlpha = 0.55;
        drawFluffyCloud(ctx, 275, 76, 68, 20, { stroke: null });
        ctx.globalAlpha = 1;

        const flagCols = ['#FF9BB3', '#FFD275', '#98DFC2', '#B8A9F5'];
        for (let i = 0; i < 10; i++) {
          const fx = i * 36;
          ctx.fillStyle = flagCols[i % flagCols.length];
          ctx.strokeStyle = PIXEL_INK;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(fx, 0);
          ctx.lineTo(fx + 36, 0);
          ctx.lineTo(fx + 18, 15);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        const plateY = baseY + BH + camY;
        if (plateY < CH + 45) {
          ctx.fillStyle = '#E8D7DE';
          ctx.fillRect(CW / 2 - 16, plateY + 6, 32, 18);
          roundRect(ctx, CW / 2 - 44, plateY + 20, 88, 10, 5, '#FFFFFF', PIXEL_INK, 1.5);
          drawBevelBox(ctx, CW / 2 - 108, plateY - 4, 216, 13, 6.5, '#FFFFFF', '#D9C3CC', '#FFFFFF', PIXEL_INK);
        }

        const squash = placeAnim > 0 ? Math.sin((placeAnim / 0.16) * Math.PI) * 0.12 : 0;
        for (let i = 0; i < stack.length; i++) {
          const s = stack[i];
          const y = baseY - i * BH + camY;
          if (y > CH + 35 || y < -35) continue;
          const isNewest = i === stack.length - 1;
          drawCakeTier(
            ctx, s.x, y, s.w, s.colorIdx, isNewest,
            isNewest ? 1 + squash : 1,
            isNewest ? 1 - squash * 0.7 : 1
          );
        }

        for (const d of debris) {
          drawCakeTier(ctx, d.x, d.y + camY, d.w, d.colorIdx, false);
        }

        const curY = baseY - stack.length * BH + camY;
        drawCakeTier(ctx, mover.x, curY, mover.w, mover.colorIdx, true);

        roundRect(ctx, 12, 22, 168, 42, 14, 'rgba(255,255,255,0.92)', PIXEL_INK, 1.6);
        drawCatSprite(ctx, catImg, 34, 43, 38);
        ctx.fillStyle = '#7D4256';
        ctx.font = '700 13px Jua, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${stack.length}단 · LV.${getStage()}`, 58, 40);
        ctx.font = '600 10.5px sans-serif';
        ctx.fillStyle = '#A86E80';
        ctx.fillText('타이밍 맞춰 터치!', 58, 55);
        drawDifficultyBadge(ctx, env.getScore(), CW - 54, 22);
      }
    };
  }

  // =========================================================================
  // 젤리 팝 (300/600/900 난이도)
  // =========================================================================
  if (id === 'jelly_popper') {
    const N = 7;
    const CELL = 42;
    const GX = Math.floor((CW - N * CELL) / 2);
    const GY = 76;
    const COLORS = [
      { bg: '#FF7369', dark: '#C44137', hi: '#FFC4BF', face: 0 },
      { bg: '#F7B733', dark: '#C28310', hi: '#FFE9A8', face: 1 },
      { bg: '#45BF86', dark: '#248758', hi: '#B4F5D5', face: 2 },
      { bg: '#5B9CF0', dark: '#2E65B3', hi: '#C2DCFF', face: 3 }
    ];
    let timeLeft = 45;
    let grid = Array.from({ length: N }, () =>
      Array.from({ length: N }, () => Math.floor(Math.random() * COLORS.length))
    );
    ensurePlayable();

    function getStage() {
      return getDifficultyTier(env.getScore());
    }

    function getGroup(r, c) {
      const target = grid[r][c];
      if (target < 0) return [];
      const seen = new Set([`${r},${c}`]);
      const q = [[r, c]];
      while (q.length) {
        const [cr, cc] = q.shift();
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nr = cr + dr, nc = cc + dc;
          const k = `${nr},${nc}`;
          if (nr >= 0 && nr < N && nc >= 0 && nc < N && !seen.has(k) && grid[nr][nc] === target) {
            seen.add(k);
            q.push([nr, nc]);
          }
        }
      }
      return [...seen].map(s => s.split(',').map(Number));
    }

    function hasAnyMove() {
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (r + 1 < N && grid[r][c] === grid[r + 1][c]) return true;
          if (c + 1 < N && grid[r][c] === grid[r][c + 1]) return true;
        }
      }
      return false;
    }

    function ensurePlayable() {
      let guard = 0;
      while (!hasAnyMove() && guard < 12) {
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            grid[r][c] = Math.floor(Math.random() * COLORS.length);
          }
        }
        guard++;
      }
    }

    function tapCell(px, py) {
      const c = Math.floor((px - GX) / CELL);
      const r = Math.floor((py - GY) / CELL);
      if (r < 0 || r >= N || c < 0 || c >= N) return;
      const grp = getGroup(r, c);
      if (grp.length < 2) {
        audio.miss();
        triggerShake(4);
        return;
      }
      const st = getStage();
      const colInfo = COLORS[grid[r][c]];
      for (const [gr, gc] of grp) {
        const cx = GX + gc * CELL + CELL / 2;
        const cy = GY + gr * CELL + CELL / 2;
        grid[gr][gc] = -1;
        env.burst(cx, cy, colInfo.bg, 6);
      }
      triggerRing(px, py, colInfo.bg, 30 + grp.length * 3);
      const mult = st === 1 ? 3 : (st === 2 ? 3.5 : (st === 3 ? 4 : 4.5));
      const pts = Math.round(grp.length * grp.length * mult);
      env.addScore(pts, px, py - 8, colInfo.dark);
      const comboNeed = st === 1 ? 5 : (st === 2 ? 6 : 7);
      if (grp.length >= comboNeed) {
        timeLeft = Math.min(45, timeLeft + 1.5);
        env.popup(`${grp.length}콤보! +1.5초`, CW / 2, GY - 10, '#D97A29');
        audio.found();
      } else {
        audio.pop();
      }
      for (let col = 0; col < N; col++) {
        const colStack = [];
        for (let row = N - 1; row >= 0; row--) {
          if (grid[row][col] >= 0) colStack.push(grid[row][col]);
        }
        for (let row = N - 1; row >= 0; row--) {
          const idx = N - 1 - row;
          grid[row][col] = idx < colStack.length ? colStack[idx] : Math.floor(Math.random() * COLORS.length);
        }
      }
      ensurePlayable();
    }

    let hoverCell = null;
    function updateHover(px, py) {
      const c = Math.max(0, Math.min(N - 1, Math.floor((px - GX) / CELL)));
      const r = Math.max(0, Math.min(N - 1, Math.floor((py - GY) / CELL)));
      hoverCell = { r, c };
    }

    return {
      // v140: 7×7 젤리 판·남은 시간 복원
      snapshot() {
        return { timeLeft, grid: grid.map((row) => row.slice()) };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        timeLeft = Math.max(0.1, numOr(s.timeLeft, 45));
        const g = gridCopy(s.grid);
        if (g && g.length === N && g.every((row) => Array.isArray(row) && row.length === N)) {
          grid = g.map((row) => row.map((v) => (v >= 0 && v < COLORS.length ? v : Math.floor(Math.random() * COLORS.length))));
          ensurePlayable();
        }
        hoverCell = null;
      },
      controls: {
        mode: 'trackpad',
        label: '드래그해 젤리 뭉치 조준 → 손 떼면 팡!',
        area: { x: GX + 4, y: GY + 4, w: N * CELL - 8, h: N * CELL - 8 },
        onPadDown(x, y) { updateHover(x, y); },
        onPadMove(x, y) { updateHover(x, y); },
        onPadUp(x, y) {
          const target = hoverCell;
          hoverCell = null;
          if (target) tapCell(GX + target.c * CELL + CELL / 2, GY + target.r * CELL + CELL / 2);
          else tapCell(x, y);
        }
      },
      onDown(x, y) { tapCell(x, y); },
      update(dt) {
        const st = getStage();
        const drainRate = st === 1 ? 1.0 : (st === 2 ? 1.15 : (st === 3 ? 1.3 : 1.45));
        timeLeft -= drainRate * dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          env.gameOver('제한 시간이 끝났어요!');
        }
      },
      draw(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#FFF6E8');
        bg.addColorStop(1, '#F9EBD4');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);
        drawTimeBar(ctx, timeLeft / 45, '#E89B2D');

        drawCatSprite(ctx, catImg, 32, 48, 38);
        ctx.fillStyle = '#6B4F35';
        ctx.font = '700 12.5px Jua, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`LV.${getStage()} · 같은 색 젤리 터치!`, 56, 52);
        drawDifficultyBadge(ctx, env.getScore(), CW - 114, 37);
        roundRect(ctx, CW - 66, 36, 52, 22, 11, '#FFFFFF', PIXEL_INK, 1.4);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#C97B1E';
        ctx.fillText(`${Math.ceil(timeLeft)}초`, CW - 40, 51);

        drawBevelBox(ctx, GX - 7, GY - 7, N * CELL + 14, N * CELL + 14, 16, '#E8D4B7', '#C2A682', 'rgba(255,255,255,0.35)', PIXEL_INK);

        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const cellX = GX + c * CELL + 2.5;
            const cellY = GY + r * CELL + 2.5;
            const sz = CELL - 5;
            roundRect(ctx, cellX, cellY, sz, sz, 10, 'rgba(130, 98, 65, 0.12)');
            const v = grid[r][c];
            if (v < 0) continue;
            const info = COLORS[v];
            drawGummyJelly(ctx, cellX, cellY, sz, info.bg, info.dark, info.hi, info.face);
          }
        }

        if (hoverCell) {
          const grp = getGroup(hoverCell.r, hoverCell.c);
          const valid = grp.length >= 2;
          const targets = valid ? grp : [[hoverCell.r, hoverCell.c]];
          for (const [hr, hc] of targets) {
            const hx = GX + hc * CELL + 1.5;
            const hy = GY + hr * CELL + 1.5;
            roundRect(ctx, hx, hy, CELL - 3, CELL - 3, 10, null, valid ? '#FFE066' : 'rgba(255,255,255,0.85)', valid ? 3.2 : 2);
          }
        }
      }
    };
  }

  // =========================================================================
  // 11. 컬러 3매치 (인접 보석 스와이프 전환 애니메이션 · 300/600/900 난이도)
  // =========================================================================
  if (id === 'match_tap') {
    const N = 6;
    const CELL = 48;
    const GX = Math.floor((CW - N * CELL) / 2);
    const GY = 78;
    const GEM_COLS = ['#F25C78', '#FFB838', '#3FB888', '#4F95E6', '#916CE0'];
    let timeLeft = 36;
    let sel = null;
    let swapAnim = null; // { r1, c1, r2, c2, v1, v2, progress, revert, pendingResolve }
    let grid = Array.from({ length: N }, () => Array(N).fill(0));
    initBoard();

    function getStage() {
      return getDifficultyTier(env.getScore());
    }

    function initBoard() {
      for (let attempt = 0; attempt < 24; attempt++) {
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            let pick = 0;
            do {
              pick = Math.floor(Math.random() * 5);
            } while (
              (c >= 2 && grid[r][c - 1] === pick && grid[r][c - 2] === pick) ||
              (r >= 2 && grid[r - 1][c] === pick && grid[r - 2][c] === pick)
            );
            grid[r][c] = pick;
          }
        }
        if (hasPossibleSwap()) return;
      }
    }

    function findMatches() {
      const matched = new Set();
      for (let r = 0; r < N; r++) {
        let run = 1;
        for (let c = 1; c <= N; c++) {
          if (c < N && grid[r][c] === grid[r][c - 1] && grid[r][c] >= 0) run++;
          else {
            if (run >= 3) for (let k = 1; k <= run; k++) matched.add(`${r},${c - k}`);
            run = 1;
          }
        }
      }
      for (let c = 0; c < N; c++) {
        let run = 1;
        for (let r = 1; r <= N; r++) {
          if (r < N && grid[r][c] === grid[r - 1][c] && grid[r][c] >= 0) run++;
          else {
            if (run >= 3) for (let k = 1; k <= run; k++) matched.add(`${r - k},${c}`);
            run = 1;
          }
        }
      }
      return [...matched].map(s => s.split(',').map(Number));
    }

    function hasPossibleSwap() {
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          for (const [dr, dc] of [[0, 1], [1, 0]]) {
            const nr = r + dr, nc = c + dc;
            if (nr < N && nc < N) {
              const tmp = grid[r][c]; grid[r][c] = grid[nr][nc]; grid[nr][nc] = tmp;
              const ok = findMatches().length > 0;
              grid[nr][nc] = grid[r][c]; grid[r][c] = tmp;
              if (ok) return true;
            }
          }
        }
      }
      return false;
    }

    function resolveMatches() {
      const st = getStage();
      let chain = 0;
      while (true) {
        const m = findMatches();
        if (!m.length) break;
        chain++;
        for (const [mr, mc] of m) {
          const cx = GX + mc * CELL + CELL / 2;
          const cy = GY + mr * CELL + CELL / 2;
          const col = GEM_COLS[grid[mr][mc]] || GEM_COLS[0];
          env.burst(cx, cy, col, 7);
          grid[mr][mc] = -1;
        }
        const pts = m.length * 10 * chain;
        env.addScore(pts, CW / 2, GY + (N * CELL) / 2, '#2B8A6B');
        const heal = st === 1 ? 1.5 : (st === 2 ? 1.15 : (st === 3 ? 0.95 : 0.8));
        timeLeft = Math.min(36, timeLeft + heal + chain * 0.35);

        for (let c = 0; c < N; c++) {
          const col = [];
          for (let r = N - 1; r >= 0; r--) if (grid[r][c] >= 0) col.push(grid[r][c]);
          for (let r = N - 1; r >= 0; r--) {
            const idx = N - 1 - r;
            grid[r][c] = idx < col.length ? col[idx] : Math.floor(Math.random() * 5);
          }
        }
      }
      if (chain > 0) {
        triggerRing(CW / 2, GY + (N * CELL) / 2, '#3FB888', 42);
        if (chain >= 2) {
          env.popup(`${chain}연쇄 콤보!`, CW / 2, GY - 10, '#2B8A6B');
          audio.found();
        } else {
          audio.pop();
        }
        if (!hasPossibleSwap()) {
          initBoard();
          env.popup('보석 셔플!', CW / 2, GY + 120, '#4F8EDB');
        }
      }
      return chain > 0;
    }

    function beginSwipeSwap(r1, c1, r2, c2) {
      if (swapAnim) return;
      if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N) return;
      const v1 = grid[r1][c1];
      const v2 = grid[r2][c2];
      // 테스트 스왑으로 유효성 판정 후 애니메이션으로 시각 전환
      grid[r1][c1] = v2;
      grid[r2][c2] = v1;
      const hasMatch = findMatches().length > 0;
      if (!hasMatch) {
        // 원복
        grid[r1][c1] = v1;
        grid[r2][c2] = v2;
        swapAnim = { r1, c1, r2, c2, v1, v2, progress: 0, revert: true };
        audio.miss();
        triggerShake(5);
      } else {
        swapAnim = { r1, c1, r2, c2, v1, v2, progress: 0, revert: false };
        audio.pop();
      }
      sel = null;
    }

    let padDrag = null;
    function handleCellTap(x, y) {
      if (swapAnim) return;
      const c = Math.floor((x - GX) / CELL);
      const r = Math.floor((y - GY) / CELL);
      if (r < 0 || r >= N || c < 0 || c >= N) { sel = null; return; }
      if (!sel) {
        sel = { r, c };
        audio.pop();
      } else if (sel.r === r && sel.c === c) {
        sel = null;
      } else if (Math.abs(sel.r - r) + Math.abs(sel.c - c) === 1) {
        beginSwipeSwap(sel.r, sel.c, r, c);
      } else {
        sel = { r, c };
        audio.pop();
      }
    }

    return {
      // v140: 6×6 보석 판·남은 시간·선택/교환 애니메이션 상태까지 복원
      snapshot() {
        return {
          timeLeft, grid: grid.map((row) => row.slice()),
          sel: sel ? { r: sel.r, c: sel.c } : null,
          swapAnim: swapAnim ? { ...swapAnim } : null
        };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        timeLeft = Math.max(0.1, numOr(s.timeLeft, 36));
        const g = gridCopy(s.grid);
        if (g && g.length === N && g.every((row) => Array.isArray(row) && row.length === N)) {
          grid = g.map((row) => row.map((v) => (v >= 0 && v < 5 ? v : 0)));
        }
        sel = (s.sel && Number.isFinite(Number(s.sel.r)) && Number.isFinite(Number(s.sel.c))) ? { r: Math.floor(s.sel.r), c: Math.floor(s.sel.c) } : null;
        swapAnim = (s.swapAnim && Number.isFinite(Number(s.swapAnim.r1))) ? { ...s.swapAnim, progress: Math.max(0, Math.min(0.99, numOr(s.swapAnim.progress, 0))), revert: !!s.swapAnim.revert } : null;
        padDrag = null;
      },
      controls: {
        mode: 'trackpad',
        label: '패드에서 보석 위치를 짚고 상·하·좌·우로 밀어 교환!',
        area: { x: GX + 4, y: GY + 4, w: N * CELL - 8, h: N * CELL - 8 },
        onPadDown(x, y) {
          if (swapAnim) return;
          const c = Math.max(0, Math.min(N - 1, Math.floor((x - GX) / CELL)));
          const r = Math.max(0, Math.min(N - 1, Math.floor((y - GY) / CELL)));
          if (sel && Math.abs(sel.r - r) + Math.abs(sel.c - c) === 1) {
            beginSwipeSwap(sel.r, sel.c, r, c);
            padDrag = { swapped: true };
            return;
          }
          sel = { r, c };
          audio.pop();
          padDrag = { r, c, startX: x, startY: y, swapped: false };
        },
        onPadMove(x, y) {
          if (!padDrag || padDrag.swapped || swapAnim) return;
          const dx = x - padDrag.startX;
          const dy = y - padDrag.startY;
          if (Math.hypot(dx, dy) >= 20) {
            padDrag.swapped = true;
            const dr = Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 1 : -1) : 0;
            const dc = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : -1) : 0;
            beginSwipeSwap(padDrag.r, padDrag.c, padDrag.r + dr, padDrag.c + dc);
          }
        },
        onPadUp() { padDrag = null; }
      },
      onDown(x, y) {
        handleCellTap(x, y);
      },
      onSwipe(dir) {
        if (swapAnim || !sel) return;
        const dMap = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
        const [dr, dc] = dMap[dir];
        beginSwipeSwap(sel.r, sel.c, sel.r + dr, sel.c + dc);
      },
      update(dt) {
        if (swapAnim) {
          swapAnim.progress += dt / 0.16;
          if (swapAnim.progress >= 1) {
            const done = swapAnim;
            swapAnim = null;
            if (!done.revert) {
              resolveMatches();
            }
          }
          return;
        }
        const st = getStage();
        const drain = st === 1 ? 1.0 : (st === 2 ? 1.18 : (st === 3 ? 1.35 : 1.5));
        timeLeft -= drain * dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          env.gameOver('제한 시간 종료!');
        }
      },
      draw(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#EAF8F3');
        bg.addColorStop(1, '#D7EFE6');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);
        drawTimeBar(ctx, timeLeft / 36, '#349E7E');

        drawCatSprite(ctx, catImg, 32, 48, 38);
        ctx.fillStyle = '#2B5446';
        ctx.font = '700 12.5px Jua, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`LV.${getStage()} · 보석 3개 맞추기!`, 56, 52);
        drawDifficultyBadge(ctx, env.getScore(), CW - 114, 37);
        roundRect(ctx, CW - 66, 36, 52, 22, 11, '#FFFFFF', PIXEL_INK, 1.4);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#2A876A';
        ctx.fillText(`${Math.ceil(timeLeft)}초`, CW - 40, 51);

        drawBevelBox(ctx, GX - 7, GY - 7, N * CELL + 14, N * CELL + 14, 16, '#487A6B', '#2F574B', 'rgba(255,255,255,0.2)', PIXEL_INK);

        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const x = GX + c * CELL;
            const y = GY + r * CELL;
            const isSel = sel && sel.r === r && sel.c === c;
            const tileCol = isSel ? '#FFF8DB' : ((r + c) % 2 === 0 ? '#F5FBF8' : '#E6F3EE');
            roundRect(
              ctx, x + 2, y + 2, CELL - 4, CELL - 4, 10,
              tileCol,
              isSel ? '#FFCA45' : 'rgba(58, 40, 56, 0.16)',
              isSel ? 2.8 : 1.2
            );
            const isSwappingCell = swapAnim && (
              (r === swapAnim.r1 && c === swapAnim.c1) ||
              (r === swapAnim.r2 && c === swapAnim.c2)
            );
            const v = grid[r][c];
            if (!isSwappingCell && v >= 0) {
              drawFacetedGem(ctx, x + CELL / 2, y + CELL / 2, v);
            }
          }
        }

        if (swapAnim) {
          const rawT = Math.min(1, swapAnim.progress);
          // revert일 때는 갔다가 되돌아오는 왕복 곡선 사용
          const t = swapAnim.revert ? Math.sin(rawT * Math.PI) : (rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2);
          const x1 = GX + swapAnim.c1 * CELL + CELL / 2;
          const y1 = GY + swapAnim.r1 * CELL + CELL / 2;
          const x2 = GX + swapAnim.c2 * CELL + CELL / 2;
          const y2 = GY + swapAnim.r2 * CELL + CELL / 2;
          const arc = Math.sin(t * Math.PI) * 8;
          const scale = 1 + Math.sin(t * Math.PI) * 0.15;

          const cur1X = x1 + (x2 - x1) * t;
          const cur1Y = y1 + (y2 - y1) * t - arc;
          const cur2X = x2 + (x1 - x2) * t;
          const cur2Y = y2 + (y1 - y2) * t + arc;

          for (const [gx, gy, gv] of [[cur1X, cur1Y, swapAnim.v1], [cur2X, cur2Y, swapAnim.v2]]) {
            if (gv < 0) continue;
            ctx.save();
            ctx.translate(gx, gy);
            ctx.scale(scale, scale);
            drawFacetedGem(ctx, 0, 0, gv);
            ctx.restore();
          }
        }
      }
    };
  }

  // =========================================================================
  // 12. 2048 디저트 (상하좌우 부드러운 스와이프 이동 애니메이션 · 300/600/900 난이도)
  // =========================================================================
  if (id === 'pastry_2048') {
    const N = 4;
    const CELL = 70;
    const GX = Math.floor((CW - N * CELL) / 2);
    const GY = 84;
    const TIER_META = {
      2:    { name: '밀가루',     img: 'bakery_1', bg: '#FFF9F0', dark: '#DFCBB4', fg: '#6E533B' },
      4:    { name: '캐모마일',   img: 'tea_2',    bg: '#F4FBF2', dark: '#BFE0B8', fg: '#41693B' },
      8:    { name: '크루아상',   img: 'bakery_2', bg: '#FDEBD2', dark: '#E0BA8B', fg: '#6E451F' },
      16:   { name: '허니레몬',   img: 'tea_3',    bg: '#FFF6CC', dark: '#E3C86B', fg: '#785A0E' },
      32:   { name: '딸기머핀',   img: 'bakery_3', bg: '#FFE6EC', dark: '#E5A8B8', fg: '#853249' },
      64:   { name: '송이스프',   img: 'soup_3',   bg: '#F9DEC9', dark: '#D6A37E', fg: '#6B3B1C' },
      128:  { name: '밀크티',     img: 'tea_4',    bg: '#F3E5FA', dark: '#C6A8D9', fg: '#573670' },
      256:  { name: '케이크',     img: 'bakery_4', bg: '#FFD6DF', dark: '#DF95A7', fg: '#7D243B' },
      512:  { name: '별빛티',     img: 'tea_5',    bg: '#E0EEFF', dark: '#9BBCE8', fg: '#274B7D' },
      1024: { name: '로열타르트', img: 'bakery_5', bg: '#FFE8A3', dark: '#DFAF48', fg: '#754B08' },
      2048: { name: '황금만찬',   img: 'soup_6',   bg: '#FFD166', dark: '#D98A26', fg: '#5E2B08' }
    };
    const spriteMap = {};
    Object.entries(TIER_META).forEach(([k, m]) => {
      spriteMap[k] = getSprite(`./assets/items/${m.img}.png`);
    });

    const board = Array.from({ length: N }, () => Array(N).fill(0));
    // 시각 타일 목록: { id, val, r, c, visX, visY, scale, merged }
    let nextTileId = 1;
    let visualTiles = [];
    let slideProgress = 1; // 0 -> 1 부드러운 이동
    let popPulse = 0;

    function spawnTile() {
      const empty = [];
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) if (board[r][c] === 0) empty.push([r, c]);
      }
      if (!empty.length) return null;
      const [r, c] = empty[Math.floor(Math.random() * empty.length)];
      const st = getStage();
      const fourChance = st === 1 ? 0.12 : (st === 2 ? 0.22 : (st === 3 ? 0.3 : 0.38));
      const val = Math.random() < fourChance ? 4 : 2;
      board[r][c] = val;
      const t = {
        id: nextTileId++,
        val,
        r,
        c,
        fromR: r,
        fromC: c,
        visX: GX + c * CELL + 4,
        visY: GY + r * CELL + 4,
        scale: 0.4,
        merged: false
      };
      visualTiles.push(t);
      return t;
    }

    function getStage() {
      return getDifficultyTier(env.getScore());
    }

    spawnTile();
    spawnTile();

    function canMove() {
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (board[r][c] === 0) return true;
          if (r + 1 < N && board[r][c] === board[r + 1][c]) return true;
          if (c + 1 < N && board[r][c] === board[r][c + 1]) return true;
        }
      }
      return false;
    }

    function slideLineWithSources(items) {
      // items: [{ val, r, c }]
      const out = Array(N).fill(0);
      const placements = []; // { val, fromR, fromC, toR, toC, merged }
      let gained = 0;
      let writeIdx = 0;
      let i = 0;
      while (i < items.length) {
        if (i + 1 < items.length && items[i].val === items[i + 1].val) {
          const mergedVal = items[i].val * 2;
          out[writeIdx] = mergedVal;
          gained += mergedVal;
          placements.push({ val: items[i].val, fromR: items[i].r, fromC: items[i].c, slot: writeIdx, merged: false });
          placements.push({ val: items[i + 1].val, fromR: items[i + 1].r, fromC: items[i + 1].c, slot: writeIdx, merged: true });
          writeIdx++;
          i += 2;
        } else {
          out[writeIdx] = items[i].val;
          placements.push({ val: items[i].val, fromR: items[i].r, fromC: items[i].c, slot: writeIdx, merged: false });
          writeIdx++;
          i++;
        }
      }
      return { out, gained, placements };
    }

    function move(dir) {
      let moved = false;
      let totalGain = 0;
      const nextVisual = [];

      for (let i = 0; i < N; i++) {
        const lineItems = [];
        for (let j = 0; j < N; j++) {
          const r = (dir === 'left' || dir === 'right') ? i : (dir === 'up' ? j : N - 1 - j);
          const c = (dir === 'up' || dir === 'down') ? i : (dir === 'left' ? j : N - 1 - j);
          if (board[r][c] > 0) lineItems.push({ val: board[r][c], r, c });
        }

        const { out, gained, placements } = slideLineWithSources(lineItems);
        totalGain += gained;

        for (let j = 0; j < N; j++) {
          const tr = (dir === 'left' || dir === 'right') ? i : (dir === 'up' ? j : N - 1 - j);
          const tc = (dir === 'up' || dir === 'down') ? i : (dir === 'left' ? j : N - 1 - j);
          if (board[tr][tc] !== out[j]) moved = true;
          board[tr][tc] = out[j];
        }

        for (const p of placements) {
          const tr = (dir === 'left' || dir === 'right') ? i : (dir === 'up' ? p.slot : N - 1 - p.slot);
          const tc = (dir === 'up' || dir === 'down') ? i : (dir === 'left' ? p.slot : N - 1 - p.slot);
          if (p.fromR !== tr || p.fromC !== tc) moved = true;
          nextVisual.push({
            id: nextTileId++,
            val: p.val,
            r: tr,
            c: tc,
            fromR: p.fromR,
            fromC: p.fromC,
            visX: GX + p.fromC * CELL + 4,
            visY: GY + p.fromR * CELL + 4,
            scale: 1,
            merged: p.merged
          });
        }
      }

      if (moved) {
        visualTiles = nextVisual;
        slideProgress = 0;
        spawnTile();
        popPulse = 0.14;
        if (totalGain > 0) {
          const st = getStage();
          const pts = Math.round(totalGain * (st === 1 ? 1 : (st === 2 ? 1.15 : (st === 3 ? 1.3 : 1.5))));
          env.addScore(pts, CW / 2, GY - 8, '#C97236');
          env.burst(CW / 2, GY + 130, '#FFD166', 9);
          audio.soupBubble();
        } else {
          audio.pop();
        }
        if (!canMove()) {
          triggerShake(7);
          env.gameOver('더 이상 합칠 수 있는 타일이 없어요!');
        }
      }
    }

    return {
      // v140: 4×4 디저트 판·타일 표현·슬라이드 진행도 복원
      snapshot() {
        return {
          nextTileId, slideProgress, popPulse,
          board: board.map((row) => row.slice()),
          visualTiles: visualTiles.map((t) => ({ ...t }))
        };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        const b = gridCopy(s.board);
        if (b && b.length === N && b.every((row) => Array.isArray(row) && row.length === N)) {
          for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) board[r][c] = Math.max(0, numOr(b[r][c], 0));
        }
        nextTileId = Math.max(1, Math.floor(numOr(s.nextTileId, 1)));
        slideProgress = Math.max(0, Math.min(1, numOr(s.slideProgress, 1)));
        popPulse = numOr(s.popPulse, 0);
        visualTiles = arrCopy(s.visualTiles).filter((t) => t && Number.isFinite(Number(t.val)));
      },
      controls: {
        mode: 'dpad',
        onDir(dir) { move(dir); }
      },
      onSwipe(dir) { move(dir); },
      onKey(k) {
        const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
        if (map[k]) move(map[k]);
      },
      update(dt) {
        if (popPulse > 0) popPulse = Math.max(0, popPulse - dt);
        if (slideProgress < 1) {
          slideProgress = Math.min(1, slideProgress + dt / 0.13);
        }
        const ease = 1 - Math.pow(1 - slideProgress, 3);
        for (const t of visualTiles) {
          const sx = GX + t.fromC * CELL + 4;
          const sy = GY + t.fromR * CELL + 4;
          const ex = GX + t.c * CELL + 4;
          const ey = GY + t.r * CELL + 4;
          t.visX = sx + (ex - sx) * ease;
          t.visY = sy + (ey - sy) * ease;
          if (t.fromR === t.r && t.fromC === t.c && t.scale < 1) {
            t.scale = 0.55 + 0.45 * ease;
          } else if (t.merged && slideProgress >= 0.7) {
            const mp = (slideProgress - 0.7) / 0.3;
            t.scale = 1 + Math.sin(mp * Math.PI) * 0.16;
          } else {
            t.scale = 1;
          }
        }
      },
      draw(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#FFF8F0');
        bg.addColorStop(1, '#F5E7D6');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);

        const pulseScale = popPulse > 0 ? 1 + Math.sin((popPulse / 0.14) * Math.PI) * 0.05 : 1;
        drawCatSprite(ctx, catImg, 34, 40, 42, false, 0, pulseScale, 2 - pulseScale);
        ctx.fillStyle = '#5E432C';
        ctx.font = '700 13px Jua, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`LV.${getStage()} · 디저트 합치기`, 60, 38);
        ctx.font = '600 11px sans-serif';
        ctx.fillStyle = '#9C7B5E';
        ctx.fillText('십자키 또는 스와이프 패드로 이동', 60, 54);

        drawDifficultyBadge(ctx, env.getScore(), CW - 54, 16);

        drawBevelBox(ctx, GX - 8, GY - 8, N * CELL + 16, N * CELL + 16, 16, '#D9C0A6', '#AD9072', 'rgba(255,255,255,0.28)', PIXEL_INK);

        const sz = CELL - 8;
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            roundRect(ctx, GX + c * CELL + 4, GY + r * CELL + 4, sz, sz, 11, 'rgba(110, 82, 54, 0.14)');
          }
        }

        // 이동 완료 시 병합 타일 값 승격 표시
        for (const t of visualTiles) {
          const dispVal = (t.merged && slideProgress >= 0.7) ? t.val * 2 : t.val;
          const meta = TIER_META[dispVal] || TIER_META[2048];
          ctx.save();
          const cx = t.visX + sz / 2;
          const cy = t.visY + sz / 2;
          ctx.translate(cx, cy);
          ctx.scale(t.scale, t.scale);
          ctx.translate(-cx, -cy);

          drawBevelBox(ctx, t.visX, t.visY, sz, sz - 2, 11, meta.bg, meta.dark, 'rgba(255,255,255,0.55)', PIXEL_INK);

          const sp = spriteMap[dispVal] || spriteMap[2048];
          if (sp && sp.complete && sp.naturalWidth > 0) {
            ctx.drawImage(sp, t.visX + sz / 2 - 16, t.visY + 11, 32, 32);
          }

          ctx.fillStyle = meta.fg;
          ctx.textAlign = 'left';
          ctx.font = '800 11px Jua, sans-serif';
          ctx.fillText(String(dispVal), t.visX + 5, t.visY + 13);

          ctx.textAlign = 'center';
          ctx.font = '700 10px sans-serif';
          ctx.fillText(meta.name, t.visX + sz / 2, t.visY + sz - 5);
          ctx.restore();
        }
      }
    };
  }

  // =========================================================================
  // 냥이 사목 대결 (300/600/900 난이도)
  // =========================================================================
  if (id === 'connect_four') {
    const rivalImg = getSprite('./assets/cats/bori.webp');
    const COLS = 7, ROWS = 6;
    const CELL = 42;
    const GX = Math.floor((CW - COLS * CELL) / 2);
    const GY = 100;
    let board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    let turn = 1;
    let round = 1;
    let lives = 2;
    let waitTimer = 0;
    let statusMsg = '원하는 세로줄을 터치하세요!';
    let winCells = [];
    let dropAnim = null;

    function resetBoard() {
      board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
      turn = 1;
      winCells = [];
      dropAnim = null;
      statusMsg = `ROUND ${round} · 내 차례예요!`;
    }

    function getDropRow(b, col) {
      for (let r = ROWS - 1; r >= 0; r--) {
        if (b[r][col] === 0) return r;
      }
      return -1;
    }

    function checkWin(b, who) {
      const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (b[r][c] !== who) continue;
          for (const [dr, dc] of dirs) {
            const cells = [[r, c]];
            for (let k = 1; k < 4; k++) {
              const nr = r + dr * k, nc = c + dc * k;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && b[nr][nc] === who) cells.push([nr, nc]);
              else break;
            }
            if (cells.length === 4) return cells;
          }
        }
      }
      return null;
    }

    function isFull(b) {
      return b[0].every(v => v !== 0);
    }

    function countLineScore(b, r, c, who) {
      const tier = getDifficultyTier(env.getScore());
      const tierWeight = tier === 1 ? 0.65 : (tier === 2 ? 1.0 : (tier === 3 ? 1.25 : 1.45));
      let score = (3 - Math.abs(3 - c)) * 3 * tierWeight;
      const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
      for (const [dr, dc] of dirs) {
        let cnt = 1;
        for (const sgn of [-1, 1]) {
          for (let k = 1; k <= 3; k++) {
            const nr = r + dr * k * sgn, nc = c + dc * k * sgn;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && b[nr][nc] === who) cnt++;
            else break;
          }
        }
        if (cnt >= 3) score += 22 * tierWeight;
        else if (cnt === 2) score += 7 * tierWeight;
      }
      return score;
    }

    function chooseAiCol() {
      const valid = [];
      for (let c = 0; c < COLS; c++) if (getDropRow(board, c) >= 0) valid.push(c);
      if (!valid.length) return -1;

      const tier = getDifficultyTier(env.getScore());
      if (tier >= 2) {
        for (const c of valid) {
          const r = getDropRow(board, c);
          board[r][c] = 2;
          const w = checkWin(board, 2);
          board[r][c] = 0;
          if (w) return c;
        }
      }
      if (tier >= 2 || Math.random() < 0.65) {
        for (const c of valid) {
          const r = getDropRow(board, c);
          board[r][c] = 1;
          const w = checkWin(board, 1);
          board[r][c] = 0;
          if (w) return c;
        }
      }
      let bestCol = valid[0], bestVal = -9999;
      const noiseRange = tier === 1 ? 14 : (tier === 2 ? 6 : 2);
      for (const c of valid) {
        const r = getDropRow(board, c);
        board[r][c] = 2;
        let val = countLineScore(board, r, c, 2) + Math.random() * noiseRange;
        if (tier >= 3 && r - 1 >= 0) {
          board[r - 1][c] = 1;
          if (checkWin(board, 1)) val -= 85;
          board[r - 1][c] = 0;
        }
        board[r][c] = 0;
        if (val > bestVal) { bestVal = val; bestCol = c; }
      }
      return bestCol;
    }

    function startDrop(col, who) {
      const r = getDropRow(board, col);
      if (r < 0) return false;
      dropAnim = {
        col,
        targetRow: r,
        y: GY - 18,
        targetY: GY + r * CELL + CELL / 2,
        vy: 140,
        who
      };
      audio.pop();
      return true;
    }

    function finalizeDrop(d) {
      const { col, targetRow: r, who } = d;
      board[r][col] = who;
      const cx = GX + col * CELL + CELL / 2;
      const cy = GY + r * CELL + CELL / 2;
      env.burst(cx, cy, who === 1 ? '#FFC43D' : '#F26659', 5);

      const w = checkWin(board, who);
      if (w) {
        winCells = w;
        if (who === 1) {
          const pts = 25 + round * 8;
          env.addScore(pts, cx, cy - 10, '#E89B2D');
          env.burst(CW / 2, GY + 80, '#FFCA45', 16);
          triggerRing(cx, cy, '#FFCA45', 42);
          audio.fanfare();
          statusMsg = `ROUND ${round} 승리! (+${pts}점)`;
          round++;
          turn = 0;
          waitTimer = 1.25;
        } else {
          lives--;
          audio.miss();
          triggerShake(8);
          triggerFlash('#FF5964', 0.24);
          if (lives <= 0) {
            statusMsg = '냥이 AI가 4줄을 완성했어요!';
            turn = 0;
            env.gameOver('냥이 AI와의 사목 대결 종료!');
          } else {
            statusMsg = '한 판 내줬어요! 다음 라운드 도전!';
            turn = 0;
            waitTimer = 1.3;
          }
        }
        return;
      }

      if (isFull(board)) {
        env.addScore(15, CW / 2, GY + 80, '#4A78B8');
        statusMsg = '무승부! +15점 보너스!';
        round++;
        turn = 0;
        waitTimer = 1.1;
        return;
      }

      if (who === 1) {
        env.addScore(4);
        turn = 2;
        statusMsg = '라이벌 보리가 수를 읽는 중...';
        waitTimer = Math.max(0.24, 0.42 - round * 0.03);
      } else {
        turn = 1;
        statusMsg = '내 차례! 원하는 줄을 터치하세요';
      }
    }

    function drawGameToken(ctx, cx, cy, who, highlight = false) {
      ctx.save();
      ctx.translate(cx, cy);
      const main = who === 1 ? '#FFC43D' : '#F26659';
      const dark = who === 1 ? '#C78512' : '#B5382D';
      const inner = who === 1 ? '#FFE499' : '#FFB5AD';

      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(0, 1.5, 16, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = main;
      ctx.strokeStyle = highlight ? '#FFFFFF' : PIXEL_INK;
      ctx.lineWidth = highlight ? 2.8 : 1.7;
      ctx.beginPath(); ctx.arc(0, 0, 15.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.strokeStyle = inner;
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(0, 0, 11.5, 0, Math.PI * 2); ctx.stroke();

      if (who === 1) {
        ctx.fillStyle = '#D98A14';
        ctx.beginPath(); ctx.ellipse(0, 3, 4.5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
        for (const [px, py] of [[-4.5, -2.5], [-1.5, -5], [1.5, -5], [4.5, -2.5]]) {
          ctx.beginPath(); ctx.arc(px, py, 1.7, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        drawStarShape(ctx, 0, 0.5, 7, '#FFF0EE');
      }
      ctx.restore();
    }

    return {
      // v140: 사목 판·턴·라운드·목숨·낙하 애니메이션·상태 문구 복원
      snapshot() {
        return { turn, round, lives, waitTimer, statusMsg, winCells: winCells.map((c) => c.slice()), board: board.map((row) => row.slice()), dropAnim: dropAnim ? { ...dropAnim } : null };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        const b = gridCopy(s.board);
        if (b && b.length === ROWS && b.every((row) => Array.isArray(row) && row.length === COLS)) board = b;
        turn = Math.floor(numOr(s.turn, 1)); round = Math.max(1, Math.floor(numOr(s.round, 1)));
        lives = Math.max(1, Math.floor(numOr(s.lives, 2))); waitTimer = numOr(s.waitTimer, 0);
        statusMsg = typeof s.statusMsg === 'string' ? s.statusMsg : statusMsg;
        winCells = Array.isArray(s.winCells) ? s.winCells.filter((c) => Array.isArray(c) && c.length === 2).map((c) => [Math.floor(numOr(c[0], 0)), Math.floor(numOr(c[1], 0))]) : [];
        dropAnim = (s.dropAnim && Number.isFinite(Number(s.dropAnim.col))) ? { ...s.dropAnim } : null;
      },
      controls: {
        mode: 'buttons',
        getState: () => ({
          cols: COLS,
          buttons: Array.from({ length: COLS }, (_, c) => ({
            id: c,
            sub: 'DROP',
            label: `${c + 1}열`,
            bg: '#FFE499',
            dark: '#C78512',
            fg: '#3A2838',
            disabled: turn !== 1 || !!dropAnim || board[0][c] !== 0
          }))
        }),
        onButton(col) {
          if (turn !== 1 || dropAnim) return;
          startDrop(Number(col), 1);
        }
      },
      onDown(x, y) {
        if (turn !== 1 || dropAnim) return;
        if (y < GY - 34 || x < GX - 8 || x > GX + COLS * CELL + 8) return;
        const col = Math.max(0, Math.min(COLS - 1, Math.floor((x - GX) / CELL)));
        startDrop(col, 1);
      },
      update(dt) {
        if (dropAnim) {
          dropAnim.vy += 1550 * dt;
          dropAnim.y += dropAnim.vy * dt;
          if (dropAnim.y >= dropAnim.targetY) {
            const done = dropAnim;
            dropAnim = null;
            finalizeDrop(done);
          }
          return;
        }
        if (waitTimer > 0) {
          waitTimer -= dt;
          if (waitTimer <= 0) {
            if (turn === 2) {
              const aiCol = chooseAiCol();
              if (aiCol >= 0) startDrop(aiCol, 2);
            } else if (turn === 0 && lives > 0) {
              resetBoard();
            }
          }
        }
      },
      draw(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#EEF4FC');
        bg.addColorStop(1, '#DCE7F7');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);

        drawLivesHUD(ctx, lives, 2, 14, 20);
        drawDifficultyBadge(ctx, env.getScore(), CW - 56, 8);

        roundRect(ctx, 14, 34, CW - 28, 46, 13, '#FFFFFF', PIXEL_INK, 1.6);
        drawCatSprite(ctx, catImg, 38, 57, 38);
        drawCatSprite(ctx, rivalImg, CW - 38, 57, 38, true);
        ctx.fillStyle = '#2E476B';
        ctx.font = '700 12.5px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(statusMsg, CW / 2, 54);
        ctx.font = '700 10.5px sans-serif';
        ctx.fillStyle = '#738BAD';
        ctx.fillText(`나(골드)  VS  보리 AI(코랄) · R${round}`, CW / 2, 70);

        if (dropAnim) {
          drawGameToken(ctx, GX + dropAnim.col * CELL + CELL / 2, dropAnim.y, dropAnim.who, false);
        }

        if (turn === 1 && !dropAnim) {
          for (let c = 0; c < COLS; c++) {
            if (board[0][c] !== 0) continue;
            const cx = GX + c * CELL + CELL / 2;
            ctx.fillStyle = '#2E476B';
            ctx.font = '800 10px Jua, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`${c + 1}`, cx, GY - 14);
          }
        }

        roundRect(ctx, GX - 14, GY + ROWS * CELL - 4, 18, 22, 5, '#2F558A', PIXEL_INK, 1.6);
        roundRect(ctx, GX + COLS * CELL - 4, GY + ROWS * CELL - 4, 18, 22, 5, '#2F558A', PIXEL_INK, 1.6);
        drawBevelBox(ctx, GX - 8, GY - 8, COLS * CELL + 16, ROWS * CELL + 16, 14, '#4676B8', '#2D5287', 'rgba(255,255,255,0.25)', PIXEL_INK);

        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const cx = GX + c * CELL + CELL / 2;
            const cy = GY + r * CELL + CELL / 2;
            const v = board[r][c];
            if (v === 0) {
              ctx.fillStyle = '#2B4D7E';
              ctx.beginPath(); ctx.arc(cx, cy, 16.5, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#DCE8F8';
              ctx.beginPath(); ctx.arc(cx, cy + 1.5, 15.2, 0, Math.PI * 2); ctx.fill();
            } else {
              const isWin = winCells.some(([wr, wc]) => wr === r && wc === c);
              drawGameToken(ctx, cx, cy, v, isWin);
            }
          }
        }
      }
    };
  }

  // =========================================================================
  // 13. 기억력 카드 (카드 공개 미리보기 약 3초 · 300/600/900 난이도)
  // =========================================================================
  if (id === 'memory_flip') {
    const CARD_ITEMS = [
      { col: '#E85D75', img: getSprite('./assets/items/bakery_3.png') },
      { col: '#F09436', img: getSprite('./assets/items/soup_5.png') },
      { col: '#45A87A', img: getSprite('./assets/items/tea_3.png') },
      { col: '#4E8CD9', img: getSprite('./assets/items/tea_5.png') },
      { col: '#8962C9', img: getSprite('./assets/items/tea_4.png') },
      { col: '#D96B98', img: getSprite('./assets/items/bakery_4.png') },
      { col: '#D49E2A', img: getSprite('./assets/items/bakery_5.png') },
      { col: '#3B9EA8', img: getSprite('./assets/items/gen_tea.png') }
    ];

    let stage = 1;
    let timeLeft = 50;
    let cols = 3, rows = 2;
    let cards = [];
    let picked = [];
    let lockTimer = 0;
    let previewTimer = 3.0;

    function getTier() {
      return getDifficultyTier(env.getScore());
    }

    setupStage();

    function setupStage() {
      const tier = getTier();
      if (tier === 1 && stage === 1) { cols = 3; rows = 2; }
      else if (tier <= 2 && stage <= 2) { cols = 4; rows = 3; }
      else { cols = 4; rows = 4; }

      const pairs = (cols * rows) / 2;
      const deck = [];
      for (let i = 0; i < pairs; i++) deck.push(i % CARD_ITEMS.length, i % CARD_ITEMS.length);
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      cards = deck.map(sym => ({ sym, open: true, done: false }));
      picked = [];
      previewTimer = 3.0;
    }

    function getCardRect(idx) {
      const c = idx % cols;
      const r = Math.floor(idx / cols);
      const gap = 8;
      const cw = Math.min(72, Math.floor((CW - 36 - (cols - 1) * gap) / cols));
      const ch = Math.min(84, Math.floor((286 - (rows - 1) * gap) / rows));
      const startX = Math.floor((CW - (cols * cw + (cols - 1) * gap)) / 2);
      const startY = 82 + Math.floor((292 - (rows * ch + (rows - 1) * gap)) / 2);
      return { x: startX + c * (cw + gap), y: startY + r * (ch + gap), w: cw, h: ch };
    }

    function flipCardAt(i) {
      if (previewTimer > 0 || lockTimer > 0) return;
      const cd = cards[i];
      if (!cd || cd.open || cd.done) return;
      cd.open = true;
      picked.push(i);
      audio.pop();
      if (picked.length === 2) {
        const [a, b] = picked;
        if (cards[a].sym === cards[b].sym) {
          cards[a].done = true;
          cards[b].done = true;
          picked = [];
          const rb = getCardRect(b);
          const col = CARD_ITEMS[cards[b].sym].col;
          env.burst(rb.x + rb.w / 2, rb.y + rb.h / 2, col, 10);
          triggerRing(rb.x + rb.w / 2, rb.y + rb.h / 2, col, 32);
          env.addScore(15, rb.x + rb.w / 2, rb.y, '#7D60BA');
          audio.found();

          if (cards.every(k => k.done)) {
            const bonus = 35 + stage * 10;
            env.addScore(bonus, CW / 2, CH / 2, '#7D60BA');
            timeLeft = Math.min(55, timeLeft + 8);
            env.popup(`STAGE ${stage} 클리어! +8초`, CW / 2, 74, '#7D60BA');
            audio.fanfare();
            stage++;
            setupStage();
          }
        } else {
          lockTimer = 0.52;
          triggerShake(4);
          audio.miss();
        }
      }
    }

    return {
      // v140: 뒤집힌 카드 판·스테이지·남은 시간·미리보기/잠금 타이머 복원
      snapshot() {
        return { stage, timeLeft, cols, rows, lockTimer, previewTimer, picked: picked.slice(), cards: cards.map((c) => ({ sym: c.sym, open: !!c.open, done: !!c.done })) };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        stage = Math.max(1, Math.floor(numOr(s.stage, 1)));
        timeLeft = Math.max(0.1, numOr(s.timeLeft, 50));
        const c = Math.floor(numOr(s.cols, 3)), r = Math.floor(numOr(s.rows, 2));
        if (c >= 2 && c <= 6 && r >= 1 && r <= 6) { cols = c; rows = r; }
        lockTimer = numOr(s.lockTimer, 0); previewTimer = numOr(s.previewTimer, 0);
        const savedCards = arrCopy(s.cards).filter((cd) => cd && Number.isFinite(Number(cd.sym)))
          .map((cd) => ({ sym: Math.max(0, Math.floor(cd.sym)) % CARD_ITEMS.length, open: !!cd.open, done: !!cd.done }));
        if (savedCards.length) cards = savedCards;
        picked = Array.isArray(s.picked) ? s.picked.filter((i) => Number.isFinite(Number(i)) && Number(i) >= 0 && Number(i) < cards.length).map((i) => Math.floor(i)) : [];
      },
      controls: {
        mode: 'buttons',
        getState: () => ({
          cols,
          buttons: cards.map((cd, i) => ({
            id: i,
            label: cd.done ? '✓' : (cd.open ? '★' : `${i + 1}`),
            done: cd.done,
            lit: cd.open && !cd.done,
            bg: cd.done ? '#EAE4F7' : (cd.open ? '#FFE394' : '#8468C4'),
            dark: cd.done ? '#C7B8E6' : (cd.open ? '#C78F18' : '#5A4194'),
            fg: cd.done ? '#7D60BA' : (cd.open ? '#3A2838' : '#FFFFFF'),
            disabled: previewTimer > 0 || lockTimer > 0 || cd.open || cd.done
          }))
        }),
        onButton(idx) { flipCardAt(Number(idx)); }
      },
      onDown(x, y) {
        if (previewTimer > 0 || lockTimer > 0) return;
        for (let i = 0; i < cards.length; i++) {
          const cd = cards[i];
          if (cd.open || cd.done) continue;
          const rc = getCardRect(i);
          if (x >= rc.x && x <= rc.x + rc.w && y >= rc.y && y <= rc.y + rc.h) {
            flipCardAt(i);
            break;
          }
        }
      },
      update(dt) {
        if (previewTimer > 0) {
          previewTimer -= dt;
          if (previewTimer <= 0) cards.forEach(c => { if (!c.done) c.open = false; });
          return;
        }
        if (lockTimer > 0) {
          lockTimer -= dt;
          if (lockTimer <= 0) {
            picked.forEach(idx => { cards[idx].open = false; });
            picked = [];
          }
        }
        const tier = getTier();
        const drain = tier === 1 ? 1.0 : (tier === 2 ? 1.12 : (tier === 3 ? 1.25 : 1.4));
        timeLeft -= drain * dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          env.gameOver('시간이 다 되었어요!');
        }
      },
      draw(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#F5F0FC');
        bg.addColorStop(1, '#E8DFF7');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);
        drawTimeBar(ctx, timeLeft / 50, '#7D60BA');

        drawCatSprite(ctx, catImg, 32, 48, 38);
        ctx.fillStyle = '#4B3A70';
        ctx.font = '700 12.5px Jua, sans-serif';
        ctx.textAlign = 'left';
        const subText = previewTimer > 0
          ? `기억하세요! (${previewTimer.toFixed(1)}초)`
          : `STAGE ${stage} · 카드 짝맞추기`;
        ctx.fillText(subText, 56, 52);
        drawDifficultyBadge(ctx, env.getScore(), CW - 114, 37);
        roundRect(ctx, CW - 66, 36, 52, 22, 11, '#FFFFFF', PIXEL_INK, 1.4);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#6D4FB0';
        ctx.fillText(`${Math.ceil(timeLeft)}초`, CW - 40, 51);

        for (let i = 0; i < cards.length; i++) {
          const cd = cards[i];
          const rc = getCardRect(i);
          const cx = rc.x + rc.w / 2;
          const cy = rc.y + rc.h / 2;

          if (cd.open || cd.done) {
            const item = CARD_ITEMS[cd.sym];
            drawBevelBox(
              ctx, rc.x, rc.y, rc.w, rc.h - 2, 11,
              cd.done ? '#FAF7FF' : '#FFFFFF',
              cd.done ? '#C7B8E6' : '#B59EE0',
              '#FFFFFF',
              PIXEL_INK
            );
            roundRect(ctx, rc.x + 4, rc.y + 4, rc.w - 8, rc.h - 10, 8, null, 'rgba(125,96,186,0.2)', 1);
            const sz = Math.min(rc.w, rc.h) * 0.62;
            if (item.img && item.img.complete && item.img.naturalWidth > 0) {
              ctx.drawImage(item.img, cx - sz / 2, cy - sz / 2 - 1, sz, sz);
            } else {
              drawFacetedGem(ctx, cx, cy, cd.sym % 5);
            }
          } else {
            drawBevelBox(ctx, rc.x, rc.y, rc.w, rc.h - 2, 11, '#8468C4', '#5A4194', 'rgba(255,255,255,0.28)', PIXEL_INK);
            roundRect(ctx, rc.x + 5, rc.y + 5, rc.w - 10, rc.h - 12, 7, null, 'rgba(255,235,180,0.6)', 1.2);
            drawStarShape(ctx, cx, cy - 8, 7.5, '#FFE394');
            ctx.fillStyle = '#FFF6D6';
            ctx.font = '800 12px Jua, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`${i + 1}`, cx, cy + 12);
          }
        }
      }
    };
  }

  // =========================================================================
  // 14. 야바위 컵 찾기 (점수 상향 · 300/600/900 난이도)
  // =========================================================================
  if (id === 'find_cup') {
    let round = 1;
    let streak = 0;
    let lives = 3;
    let cupCount = 3;
    let cups = [];
    let phase = 'reveal';
    let timer = 1.05;
    let swapsLeft = 0;
    let swapPair = null;
    let swapProgress = 0;
    let swapSpeed = 2.6;

    setupRound();

    function getSlotX(idx, total) {
      const margin = total === 3 ? 62 : (total === 4 ? 46 : 36);
      const span = CW - margin * 2;
      return margin + (span * idx) / (total - 1);
    }

    function setupRound() {
      const tier = getDifficultyTier(env.getScore());
      cupCount = tier === 1 ? 3 : (tier === 2 ? 4 : 5);
      const catSlot = Math.floor(Math.random() * cupCount);
      cups = Array.from({ length: cupCount }, (_, i) => ({
        slot: i,
        x: getSlotX(i, cupCount),
        y: 256,
        hasCat: i === catSlot,
        lift: i === catSlot ? 1 : 0
      }));
      phase = 'reveal';
      timer = Math.max(0.65, 1.05 - (round - 1) * 0.04);
      swapsLeft = Math.min(13, 4 + round + (tier - 1));
      swapSpeed = Math.min(5.8, 2.5 + round * 0.3 + (tier - 1) * 0.35);
      swapPair = null;
    }

    function startNextSwap() {
      if (swapsLeft <= 0) {
        phase = 'guess';
        return;
      }
      swapsLeft--;
      const a = Math.floor(Math.random() * cups.length);
      let b = Math.floor(Math.random() * (cups.length - 1));
      if (b >= a) b++;
      swapPair = { a, b, ax: cups[a].x, bx: cups[b].x };
      swapProgress = 0;
      audio.playTone(380 + (swapsLeft % 4) * 40, 0.05, 'sine', 0.035, 0);
    }

    function drawPorcelainCup(ctx, cx, baseY, lift) {
      const cy = baseY - lift * 48;

      ctx.fillStyle = 'rgba(75, 40, 25, 0.18)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 9, 25 - lift * 4, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);

      ctx.strokeStyle = PIXEL_INK;
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.arc(19, -15, 8.5, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.stroke();

      ctx.strokeStyle = '#DF7454';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(19, -15, 8.5, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.stroke();

      const cg = ctx.createLinearGradient(-24, 0, 24, 0);
      cg.addColorStop(0, '#C95A3C');
      cg.addColorStop(0.35, '#F59373');
      cg.addColorStop(0.75, '#DF7050');
      cg.addColorStop(1, '#AD462B');
      ctx.fillStyle = cg;
      ctx.strokeStyle = PIXEL_INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-24, 8);
      ctx.quadraticCurveTo(-22, -26, -15, -38);
      ctx.lineTo(15, -38);
      ctx.quadraticCurveTo(22, -26, 24, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF4E8';
      ctx.fillRect(-20.5, -13, 41, 6);
      ctx.fillStyle = '#F2B84B';
      ctx.fillRect(-21, -8, 42, 2.2);

      roundRect(ctx, -26, 5, 52, 5.5, 2.7, '#FFF4E8', PIXEL_INK, 1.5);

      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = PIXEL_INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -42, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, -32);
      ctx.lineTo(-16, -2);
      ctx.stroke();

      ctx.restore();
    }

    function selectCupIndex(hit) {
      if (phase !== 'guess' || hit < 0 || hit >= cups.length) return;
      phase = 'result';
      timer = 1.05;
      cups[hit].lift = 1;
      if (cups[hit].hasCat) {
        streak++;
        const tier = getDifficultyTier(env.getScore());
        const pts = 25 + round * 5 + Math.min(30, streak * 5) + (tier - 1) * 5;
        env.addScore(pts, cups[hit].x, cups[hit].y - 56, '#FFCA45');
        env.burst(cups[hit].x, cups[hit].y - 26, '#FFCA45', 14);
        triggerRing(cups[hit].x, cups[hit].y - 26, '#FFCA45', 36);
        audio.found();
        round++;
      } else {
        streak = 0;
        const ans = cups.find(c => c.hasCat);
        if (ans) ans.lift = 1;
        lives--;
        audio.miss();
        triggerShake(8);
        triggerFlash('#FF5964', 0.24);
        env.popup('여기 숨어있었냥!', ans ? ans.x : CW / 2, 172, '#FF5964');
        if (lives <= 0) env.gameOver('냥이가 숨은 찻잔을 놓쳤어요!');
      }
    }

    return {
      // v140: 컵 위치·페이즈·교체 진행 상태·목숨·라운드 복원
      snapshot() {
        return {
          round, streak, lives, cupCount, phase, timer, swapsLeft, swapProgress, swapSpeed,
          cups: cups.map((c) => ({ ...c })),
          swapPair: swapPair ? { ...swapPair } : null
        };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        round = Math.max(1, Math.floor(numOr(s.round, 1))); streak = Math.max(0, Math.floor(numOr(s.streak, 0)));
        lives = Math.max(1, Math.floor(numOr(s.lives, 3)));
        const savedCups = arrCopy(s.cups).filter((c) => c && Number.isFinite(Number(c.x)) && Number.isFinite(Number(c.y)));
        if (savedCups.length === 3 || savedCups.length === 4 || savedCups.length === 5) {
          cupCount = savedCups.length;
          cups = savedCups.map((c, i) => ({ slot: Math.floor(numOr(c.slot, i)), x: numOr(c.x, CW / 2), y: numOr(c.y, 256), hasCat: !!c.hasCat, lift: numOr(c.lift, 0) }));
        }
        phase = ['reveal', 'shuffle', 'guess', 'result'].includes(s.phase) ? s.phase : 'reveal';
        timer = numOr(s.timer, 1); swapsLeft = Math.max(0, Math.floor(numOr(s.swapsLeft, 0)));
        swapProgress = numOr(s.swapProgress, 0); swapSpeed = numOr(s.swapSpeed, 2.6);
        swapPair = (s.swapPair && Number.isFinite(Number(s.swapPair.a)) && Number.isFinite(Number(s.swapPair.b))) ? { a: Math.floor(s.swapPair.a), b: Math.floor(s.swapPair.b), ax: numOr(s.swapPair.ax, 0), bx: numOr(s.swapPair.bx, 0) } : null;
        if (phase === 'shuffle' && !swapPair) { phase = 'guess'; }
      },
      controls: {
        mode: 'buttons',
        getState: () => {
          const ordered = cups.map((c, idx) => ({ x: Math.round(c.x), idx })).sort((a, b) => a.x - b.x);
          return {
            cols: cupCount,
            buttons: ordered.map((entry, pos) => ({
              id: entry.idx,
              sub: '찻잔',
              label: `${pos + 1}번`,
              bg: '#F59373',
              dark: '#AD462B',
              fg: '#FFFFFF',
              disabled: phase !== 'guess'
            }))
          };
        },
        onButton(cupIdx) { selectCupIndex(Number(cupIdx)); }
      },
      onDown(x, y) {
        if (phase !== 'guess') return;
        let hit = -1, bestD = 46;
        for (let i = 0; i < cups.length; i++) {
          const d = Math.hypot(x - cups[i].x, y - (cups[i].y - 20));
          if (d < bestD) { bestD = d; hit = i; }
        }
        selectCupIndex(hit);
      },
      update(dt) {
        if (phase === 'reveal') {
          timer -= dt;
          if (timer < 0.3) cups.forEach(c => { c.lift = Math.max(0, timer / 0.3 * (c.hasCat ? 1 : 0)); });
          if (timer <= 0) {
            cups.forEach(c => { c.lift = 0; });
            phase = 'shuffle';
            startNextSwap();
          }
        } else if (phase === 'shuffle' && swapPair) {
          swapProgress += dt * swapSpeed;
          const t = Math.min(1, swapProgress);
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const arc = Math.sin(t * Math.PI) * 32;
          const ca = cups[swapPair.a];
          const cb = cups[swapPair.b];
          ca.x = swapPair.ax + (swapPair.bx - swapPair.ax) * ease;
          cb.x = swapPair.bx + (swapPair.ax - swapPair.bx) * ease;
          ca.y = 256 - arc;
          cb.y = 256 + arc * 0.85;
          if (t >= 1) {
            ca.y = 256;
            cb.y = 256;
            swapPair = null;
            startNextSwap();
          }
        } else if (phase === 'result' && lives > 0) {
          timer -= dt;
          if (timer <= 0) setupRound();
        }
      },
      draw(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#4A3548');
        bg.addColorStop(0.58, '#6B4E62');
        bg.addColorStop(1, '#3D2B38');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);

        ctx.fillStyle = 'rgba(255, 238, 198, 0.1)';
        ctx.beginPath();
        ctx.moveTo(CW / 2 - 45, 0);
        ctx.lineTo(CW / 2 + 45, 0);
        ctx.lineTo(CW - 10, 310);
        ctx.lineTo(10, 310);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#B84357';
        for (let cx = 0; cx <= CW; cx += 56) {
          ctx.beginPath();
          ctx.arc(cx + 28, 0, 30, 0, Math.PI);
          ctx.fill();
        }

        drawLivesHUD(ctx, lives, 3, 16, 36);
        drawDifficultyBadge(ctx, env.getScore(), CW - 54, 26);

        ctx.fillStyle = '#FFF6E8';
        ctx.font = '700 15px Jua, sans-serif';
        ctx.textAlign = 'center';
        const msg = phase === 'reveal' ? '냥이가 들어가는 찻잔을 기억하세요!'
          : (phase === 'shuffle' ? '집중해서 눈으로 따라가세요...'
          : (phase === 'guess' ? '어느 찻잔에 숨었을까요? 터치!' : '짜잔!'));
        ctx.fillText(msg, CW / 2, 86);
        ctx.font = '600 11.5px sans-serif';
        ctx.fillStyle = '#E6C6B8';
        const lv = getDifficultyTier(env.getScore());
        ctx.fillText(`LV.${lv} · ROUND ${round} · 찻잔 ${cupCount}개`, CW / 2, 107);

        drawBevelBox(ctx, 14, 206, CW - 28, 134, 24, '#D9A779', '#94663E', 'rgba(255,255,255,0.3)', PIXEL_INK);
        roundRect(ctx, 24, 214, CW - 48, 114, 18, '#FAF0E4', '#DFC9B2', 1.5);

        const sorted = [...cups].sort((a, b) => a.y - b.y);
        for (const c of sorted) {
          if (c.lift > 0.05 && c.hasCat) {
            drawCatSprite(ctx, catImg, c.x, c.y - 16, 48);
          }
          drawPorcelainCup(ctx, c.x, c.y, c.lift);
        }
        if (phase === 'guess') {
          const byX = [...cups].sort((a, b) => a.x - b.x);
          byX.forEach((c, idx) => {
            roundRect(ctx, c.x - 14, c.y + 18, 28, 20, 7, '#3A2838', '#FFF5C2', 1.4);
            ctx.fillStyle = '#FFF5C2';
            ctx.font = '800 11px Jua, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`${idx + 1}`, c.x, c.y + 32);
          });
        }
      }
    };
  }

  // =========================================================================
  // 오르골 멜로디 (300/600/900 난이도)
  // =========================================================================
  if (id === 'melody_simon') {
    const PADS = [
      { x: 44, y: 112, col: '#EB6379', dark: '#AD394C', hi: '#FFC4CE', freq: 523.25, label: '도', note: '♪' },
      { x: 180, y: 112, col: '#4C8FE0', dark: '#2A5FA3', hi: '#BDE0FF', freq: 659.25, label: '미', note: '♫' },
      { x: 44, y: 246, col: '#44B57E', dark: '#237D51', hi: '#B8F7D6', freq: 783.99, label: '솔', note: '♬' },
      { x: 180, y: 246, col: '#F2AD33', dark: '#B57610', hi: '#FFE8A8', freq: 1046.5, label: '높은도', note: '★' }
    ];
    const SZ = 116;
    const seq = [];
    let stepIdx = 0;
    let phase = 'watch';
    let playCursor = 0;
    let timer = 0.6;
    let activePad = -1;
    let flashTimer = 0;
    let lives = 2;
    let inputLimit = 7;

    addNextNote();

    function getStage() {
      return getDifficultyTier(env.getScore());
    }

    function addNextNote() {
      seq.push(Math.floor(Math.random() * 4));
      phase = 'watch';
      playCursor = 0;
      timer = 0.55;
      activePad = -1;
    }

    function triggerPad(idx, dur = 0.28) {
      activePad = idx;
      flashTimer = dur;
      const p = PADS[idx];
      triggerRing(p.x + SZ / 2, p.y + SZ / 2, p.col, 30);
      audio.playTone(p.freq, dur, 'triangle', 0.09, 0);
    }

    function handlePadPress(hit) {
      if (phase !== 'input' || hit < 0 || hit >= 4) return;
      if (hit === seq[stepIdx]) {
        triggerPad(hit, 0.22);
        const st = getStage();
        inputLimit = st === 1 ? 7.5 : (st === 2 ? 6.2 : (st === 3 ? 5.2 : 4.5));
        stepIdx++;
        env.addScore(8);
        if (stepIdx >= seq.length) {
          const p = PADS[hit];
          env.burst(p.x + SZ / 2, p.y + SZ / 2, p.col, 12);
          const clearPts = 20 + seq.length * 4;
          env.addScore(clearPts, CW / 2, 88, '#4589C4');
          env.popup(`${seq.length}단계 연주 성공! +${clearPts}`, CW / 2, 92, '#356FA3');
          addNextNote();
          timer = 0.85;
        }
      } else {
        lives--;
        audio.miss();
        triggerShake(7);
        triggerFlash('#FF5964', 0.22);
        if (lives <= 0) {
          env.gameOver('멜로디 순서가 틀렸어요!');
        } else {
          env.popup('다시 한 번 들어보세요!', CW / 2, 92, '#FF5964');
          phase = 'watch';
          playCursor = 0;
          timer = 0.8;
        }
      }
    }

    return {
      // v140: 음계 시퀀스·진행 위치·페이즈·목숨·입력 제한시간 복원
      snapshot() {
        return { seq: seq.slice(), stepIdx, phase, playCursor, timer, activePad, flashTimer, lives, inputLimit };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        const savedSeq = Array.isArray(s.seq) ? s.seq.filter((n) => Number.isFinite(Number(n))).map((n) => Math.max(0, Math.min(3, Math.floor(n)))) : [];
        if (savedSeq.length) { seq.length = 0; for (const n of savedSeq) seq.push(n); }
        stepIdx = Math.max(0, Math.floor(numOr(s.stepIdx, 0)));
        phase = (s.phase === 'input' || s.phase === 'watch') ? s.phase : 'watch';
        playCursor = Math.max(0, Math.floor(numOr(s.playCursor, 0)));
        timer = Math.max(0, numOr(s.timer, 0.6));
        activePad = Number.isFinite(Number(s.activePad)) ? Math.floor(Number(s.activePad)) : -1;
        flashTimer = Math.max(0, numOr(s.flashTimer, 0));
        lives = Math.max(1, Math.floor(numOr(s.lives, 2))); inputLimit = Math.max(0.5, numOr(s.inputLimit, 7));
      },
      controls: {
        mode: 'buttons',
        getState: () => ({
          cols: 2,
          buttons: PADS.map((p, i) => ({
            id: i,
            sub: p.note,
            label: p.label,
            lit: activePad === i,
            bg: activePad === i ? p.hi : p.col,
            dark: p.dark,
            fg: activePad === i ? '#3A2838' : '#FFFFFF',
            disabled: phase !== 'input'
          }))
        }),
        onButton(padIdx) { handlePadPress(Number(padIdx)); }
      },
      onDown(x, y) {
        if (phase !== 'input') return;
        let hit = -1;
        for (let i = 0; i < 4; i++) {
          const p = PADS[i];
          if (x >= p.x && x <= p.x + SZ && y >= p.y && y <= p.y + SZ) { hit = i; break; }
        }
        handlePadPress(hit);
      },
      update(dt) {
        if (flashTimer > 0) {
          flashTimer -= dt;
          if (flashTimer <= 0) activePad = -1;
        }
        if (phase === 'watch') {
          timer -= dt;
          if (timer <= 0) {
            if (playCursor < seq.length) {
              const note = seq[playCursor];
              const st = getStage();
              const baseGap = st === 1 ? 0.56 : (st === 2 ? 0.44 : (st === 3 ? 0.34 : 0.28));
              const gap = Math.max(0.24, baseGap - seq.length * 0.012);
              triggerPad(note, gap * 0.68);
              playCursor++;
              timer = gap;
            } else {
              phase = 'input';
              stepIdx = 0;
              const st = getStage();
              inputLimit = st === 1 ? 7.5 : (st === 2 ? 6.2 : (st === 3 ? 5.2 : 4.5));
            }
          }
        } else if (phase === 'input') {
          inputLimit -= dt;
          if (inputLimit <= 0) {
            audio.miss();
            triggerShake(7);
            env.gameOver('입력 시간이 초과되었어요!');
          }
        }
      },
      draw(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#F5EFE6');
        bg.addColorStop(1, '#E6D9C6');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);

        drawLivesHUD(ctx, lives, 2, 16, 22);
        drawDifficultyBadge(ctx, env.getScore(), CW - 54, 12);
        ctx.fillStyle = '#4A382B';
        ctx.font = '700 14.5px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          phase === 'watch' ? `LV.${getStage()} · 멜로디 감상 (${seq.length}음)` : `순서대로 연주하세요! (${stepIdx}/${seq.length})`,
          CW / 2, 58
        );

        drawBevelBox(ctx, 26, 94, CW - 52, 286, 28, '#C99B6D', '#8C623B', 'rgba(255,255,255,0.24)', PIXEL_INK);
        for (const [rx, ry] of [[40, 108], [CW - 40, 108], [40, 364], [CW - 40, 364]]) {
          ctx.fillStyle = '#E8C067';
          ctx.beginPath(); ctx.arc(rx, ry, 4, 0, Math.PI * 2); ctx.fill();
        }

        for (let i = 0; i < 4; i++) {
          const p = PADS[i];
          const lit = activePad === i;
          const py = lit ? p.y + 2 : p.y;
          drawBevelBox(
            ctx, p.x, py, SZ, SZ - 3, 20,
            lit ? p.hi : p.col,
            p.dark,
            lit ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.42)',
            lit ? '#FFFFFF' : PIXEL_INK
          );

          if (lit) {
            roundRect(ctx, p.x - 3, py - 3, SZ + 6, SZ + 3, 22, null, 'rgba(255, 255, 255, 0.85)', 3);
          }

          ctx.fillStyle = lit ? '#2E241E' : '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.font = '700 24px sans-serif';
          ctx.fillText(p.note, p.x + SZ / 2, py + 52);
          ctx.font = '700 14px Jua, sans-serif';
          ctx.fillText(p.label, p.x + SZ / 2, py + 78);
        }

        ctx.fillStyle = PIXEL_INK;
        ctx.beginPath(); ctx.arc(CW / 2, 237, 36, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFDF7';
        ctx.strokeStyle = '#E6B85C';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(CW / 2, 236, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawCatSprite(ctx, catImg, CW / 2, 236, 46);
      }
    };
  }

  // =========================================================================
  // 색깔 순발력 (300/600/900 난이도)
  // =========================================================================
  if (id === 'color_reflex') {
    const ITEMS = [
      { name: '빨강', hex: '#EB5769', dark: '#AD3242' },
      { name: '파랑', hex: '#4A89DC', dark: '#2A5EA6' },
      { name: '초록', hex: '#43A872', dark: '#24754A' },
      { name: '노랑', hex: '#EBAA28', dark: '#B3790E' }
    ];
    let lives = 3;
    let round = 0;
    let qMaxTime = 4.0;
    let qTime = 4.0;
    let wordIdx = 0;
    let inkIdx = 1;
    let askInk = true;
    let btnOrder = [0, 1, 2, 3];

    nextQuestion();

    function getStage() {
      return getDifficultyTier(env.getScore());
    }

    function nextQuestion() {
      round++;
      const st = getStage();
      const floorTime = st === 1 ? 2.5 : (st === 2 ? 2.0 : (st === 3 ? 1.65 : 1.4));
      qMaxTime = Math.max(floorTime, 4.1 - round * 0.08);
      qTime = qMaxTime;
      wordIdx = Math.floor(Math.random() * 4);
      inkIdx = Math.floor(Math.random() * 4);
      if (Math.random() < 0.78 && inkIdx === wordIdx) {
        inkIdx = (wordIdx + 1 + Math.floor(Math.random() * 3)) % 4;
      }
      askInk = st === 1 ? true : (st === 2 ? Math.random() < 0.58 : Math.random() < 0.5);
      btnOrder = [0, 1, 2, 3];
      if (st >= 3) {
        for (let i = 3; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [btnOrder[i], btnOrder[j]] = [btnOrder[j], btnOrder[i]];
        }
      }
    }

    function getBtnRect(slot) {
      const col = slot % 2;
      const row = Math.floor(slot / 2);
      const w = 136, h = 56, gap = 14;
      const sx = (CW - (w * 2 + gap)) / 2;
      const sy = 250;
      return { x: sx + col * (w + gap), y: sy + row * (h + gap), w, h };
    }

    function chooseSlot(s) {
      if (s < 0 || s >= 4) return;
      const chosen = btnOrder[s];
      const answer = askInk ? inkIdx : wordIdx;
      if (chosen === answer) {
        const fast = qTime / qMaxTime > 0.55 ? 20 : 12;
        env.addScore(fast, CW / 2, 236, ITEMS[chosen].hex);
        env.burst(CW / 2, 185, ITEMS[chosen].hex, 12);
        triggerRing(CW / 2, 185, ITEMS[chosen].hex, 36);
        audio.pop();
        nextQuestion();
      } else {
        lives--;
        audio.miss();
        triggerShake(8);
        triggerFlash('#FF5964', 0.24);
        env.popup('색깔 함정 주의!', CW / 2, 260, '#FF5964');
        if (lives <= 0) env.gameOver('헷갈리는 색깔 함정에 걸렸어요!');
        else nextQuestion();
      }
    }

    return {
      // v140: 현재 문제(글자·잉크·질문 종류·버튼 순서)·남은 시간·목숨 복원
      snapshot() {
        return { lives, round, qMaxTime, qTime, wordIdx, inkIdx, askInk, btnOrder: btnOrder.slice() };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        lives = Math.max(1, Math.floor(numOr(s.lives, 3))); round = Math.max(0, Math.floor(numOr(s.round, 0)));
        qMaxTime = Math.max(0.5, numOr(s.qMaxTime, 4)); qTime = Math.max(0.05, numOr(s.qTime, qMaxTime));
        wordIdx = Math.max(0, Math.min(3, Math.floor(numOr(s.wordIdx, 0))));
        inkIdx = Math.max(0, Math.min(3, Math.floor(numOr(s.inkIdx, 1))));
        askInk = s.askInk !== false;
        const order = Array.isArray(s.btnOrder) ? s.btnOrder.map((n) => Math.floor(numOr(n, 0))) : null;
        if (order && order.length === 4 && new Set(order).size === 4 && order.every((n) => n >= 0 && n <= 3)) btnOrder = order;
        else btnOrder = [0, 1, 2, 3];
      },
      controls: {
        mode: 'buttons',
        getState: () => ({
          cols: 2,
          buttons: btnOrder.map((itemIdx, slot) => ({
            id: slot,
            label: ITEMS[itemIdx].name,
            bg: ITEMS[itemIdx].hex,
            dark: ITEMS[itemIdx].dark,
            fg: '#FFFFFF'
          }))
        }),
        onButton(slot) { chooseSlot(Number(slot)); }
      },
      onDown(x, y) {
        for (let s = 0; s < 4; s++) {
          const rc = getBtnRect(s);
          if (x >= rc.x && x <= rc.x + rc.w && y >= rc.y && y <= rc.y + rc.h) {
            chooseSlot(s);
            break;
          }
        }
      },
      update(dt) {
        qTime -= dt;
        if (qTime <= 0) {
          lives--;
          audio.miss();
          triggerShake(7);
          if (lives <= 0) env.gameOver('제한 시간이 지났어요!');
          else nextQuestion();
        }
      },
      draw(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#FFFBF2');
        bg.addColorStop(1, '#F3E9D8');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);
        drawTimeBar(ctx, qTime / qMaxTime, '#D48A28');
        drawLivesHUD(ctx, lives, 3, 16, 36);
        drawDifficultyBadge(ctx, env.getScore(), CW - 92, 28);

        drawCatSprite(ctx, catImg, CW - 34, 42, 38);

        roundRect(ctx, CW / 2 - 18, 72, 36, 18, 4, '#C28E5C', PIXEL_INK, 1.6);
        roundRect(ctx, 48, 304, CW - 96, 12, 5, '#C28E5C', PIXEL_INK, 1.6);
        drawBevelBox(ctx, 22, 84, CW - 44, 224, 20, '#FFFFFF', '#D9CEBE', '#FFFFFF', PIXEL_INK);

        ctx.fillStyle = '#9C8E7E';
        for (let rx = 44; rx <= CW - 44; rx += 24) {
          ctx.beginPath(); ctx.arc(rx, 92, 2.5, 0, Math.PI * 2); ctx.fill();
        }

        roundRect(
          ctx, 48, 108, CW - 96, 36, 18,
          askInk ? '#FFEAE6' : '#E6F1FF',
          askInk ? '#F2B6AC' : '#ADCFF7',
          1.4
        );
        ctx.fillStyle = askInk ? '#C9412E' : '#2D64AB';
        ctx.font = '700 14.5px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(askInk ? '칠해진 [색깔]을 누르세요!' : '적혀있는 [글자 뜻]을 누르세요!', CW / 2, 131);

        ctx.fillStyle = 'rgba(44, 34, 28, 0.12)';
        ctx.font = '800 66px Jua, sans-serif';
        ctx.fillText(ITEMS[wordIdx].name, CW / 2 + 2, 228);
        ctx.fillStyle = ITEMS[inkIdx].hex;
        ctx.fillText(ITEMS[wordIdx].name, CW / 2, 225);

        ctx.fillStyle = '#9C8E7E';
        ctx.font = '700 12px Jua, sans-serif';
        ctx.fillText('▼ 아래 4색 버튼에서 정답을 터치하세요 ▼', CW / 2, 282);
      }
    };
  }

  // =========================================================================
  // 장난감 쥐돌이 (300/600/900 난이도)
  // =========================================================================
  if (id === 'mouse_tap') {
    let timeLeft = 35;
    let lives = 3;
    let spawnTimer = 0.35;
    let elapsed = 0;
    const holes = Array.from({ length: 9 }, (_, i) => {
      const c = i % 3;
      const r = Math.floor(i / 3);
      return {
        x: 68 + c * 102,
        y: 144 + r * 90,
        type: null,
        stay: 0,
        maxStay: 1,
        hit: false
      };
    });

    function getStage() {
      return getDifficultyTier(env.getScore());
    }

    function spawnOne() {
      const free = holes.filter(h => !h.type);
      if (!free.length) return;
      const h = free[Math.floor(Math.random() * free.length)];
      const st = getStage();
      const roll = Math.random();
      const catChance = st === 1 ? 0.16 : (st === 2 ? 0.22 : 0.27);
      const goldChance = 0.16;
      h.type = roll < goldChance ? 'gold' : (roll < goldChance + catChance ? 'cat' : 'mouse');
      const baseStay = st === 1 ? 1.25 : (st === 2 ? 0.98 : (st === 3 ? 0.82 : 0.7));
      h.maxStay = h.type === 'gold' ? Math.max(0.62, baseStay * 0.72) : baseStay;
      h.stay = h.maxStay;
      h.hit = false;
    }

    function drawWindupMouse(ctx, cx, cy, isGold, t) {
      const col = isGold ? '#FFBE3B' : '#8C9BA8';
      const dark = PIXEL_INK;
      const earCol = isGold ? '#FFF0B8' : '#F7BAC5';

      ctx.save();
      ctx.translate(cx, cy);

      ctx.save();
      ctx.translate(19, -2);
      ctx.strokeStyle = '#D99B26';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(4, 0); ctx.stroke();
      const keyScale = Math.abs(Math.cos(t * 10));
      ctx.beginPath();
      ctx.ellipse(6, -3, 3.2, 4.5 * keyScale + 1, 0, 0, Math.PI * 2);
      ctx.ellipse(6, 3, 3.2, 4.5 * keyScale + 1, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (const dir of [-1, 1]) {
        ctx.fillStyle = col;
        ctx.strokeStyle = dark;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(dir * 14, -16, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = earCol;
        ctx.beginPath(); ctx.arc(dir * 14, -16, 5, 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = col;
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 20, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-6, -10, 5, 2.5, -0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#261E1B';
      ctx.beginPath(); ctx.arc(-6.5, -4, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(6.5, -4, 2.3, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = 'rgba(60, 50, 45, 0.55)';
      ctx.lineWidth = 1.1;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 7, 1); ctx.lineTo(dir * 17, -1);
        ctx.moveTo(dir * 7, 3.5); ctx.lineTo(dir * 17, 4.5);
        ctx.stroke();
      }

      ctx.fillStyle = '#F0657A';
      ctx.beginPath(); ctx.arc(0, 1.5, 3.4, 0, Math.PI * 2); ctx.fill();

      ctx.restore();
    }

    function whackHole(idx) {
      const h = holes[idx];
      if (!h || !h.type || h.hit) return;
      h.hit = true;
      if (h.type === 'cat') {
        lives--;
        audio.miss();
        triggerShake(8);
        triggerFlash('#FF5964', 0.25);
        env.popup('앗! 아기냥!', h.x, h.y - 34, '#FF5964');
        h.type = null;
        if (lives <= 0) env.gameOver('아기 고양이를 건드렸어요!');
      } else if (h.type === 'gold') {
        env.burst(h.x, h.y - 16, '#FFCA45', 14);
        triggerRing(h.x, h.y - 12, '#FFCA45', 34);
        env.addScore(35, h.x, h.y - 28, '#D99429');
        timeLeft = Math.min(35, timeLeft + 1.5);
        audio.found();
        h.type = null;
      } else {
        env.burst(h.x, h.y - 16, '#8C9BA8', 9);
        triggerRing(h.x, h.y - 12, '#A4C8F0', 26);
        env.addScore(12, h.x, h.y - 24, '#3E8E53');
        audio.pop();
        h.type = null;
      }
    }

    return {
      // v140: 9개 굴의 쥐·황금쥐·아기냥 상태·남은 시간·목숨·스폰 타이머 복원
      snapshot() {
        return { timeLeft, lives, spawnTimer, elapsed, holes: holes.map((h) => ({ ...h })) };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        timeLeft = Math.max(0.1, numOr(s.timeLeft, 35)); lives = Math.max(1, Math.floor(numOr(s.lives, 3)));
        spawnTimer = numOr(s.spawnTimer, 0.35); elapsed = numOr(s.elapsed, 0);
        const saved = arrCopy(s.holes);
        if (saved.length === holes.length) {
          for (let i = 0; i < holes.length; i++) {
            const h = saved[i];
            holes[i].type = (h.type === 'mouse' || h.type === 'gold' || h.type === 'cat') ? h.type : null;
            holes[i].stay = numOr(h.stay, 0); holes[i].maxStay = Math.max(0.2, numOr(h.maxStay, 1)); holes[i].hit = !!h.hit;
          }
        }
      },
      controls: {
        mode: 'buttons',
        getState: () => ({
          cols: 3,
          buttons: holes.map((h, idx) => ({
            id: idx,
            label: `${idx + 1}번 굴`,
            lit: (h.type === 'mouse' || h.type === 'gold') && !h.hit,
            bg: h.type === 'gold' ? '#FFE082' : (h.type === 'mouse' ? '#D6F5DC' : (h.type === 'cat' ? '#FFE8EE' : '#FFFDF9')),
            dark: '#5C9E63',
            fg: '#2F5938'
          }))
        }),
        onButton(holeIdx) { whackHole(Number(holeIdx)); }
      },
      onDown(x, y) {
        for (let i = 0; i < holes.length; i++) {
          const h = holes[i];
          if (!h.type || h.hit) continue;
          if (Math.hypot(x - h.x, y - (h.y - 12)) <= 40) {
            whackHole(i);
            break;
          }
        }
      },
      update(dt) {
        elapsed += dt;
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          env.gameOver('제한 시간이 끝났어요!');
          return;
        }
        const st = getStage();
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnOne();
          const multiChance = st === 1 ? 0.15 : (st === 2 ? 0.35 : (st === 3 ? 0.52 : 0.65));
          if (Math.random() < multiChance) spawnOne();
          const minCd = st === 1 ? 0.45 : (st === 2 ? 0.34 : (st === 3 ? 0.26 : 0.21));
          spawnTimer = Math.max(minCd, 0.68 - (35 - timeLeft) * 0.01);
        }
        for (const h of holes) {
          if (!h.type) continue;
          h.stay -= dt;
          if (h.stay <= 0) h.type = null;
        }
      },
      draw(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#B9E6B5');
        bg.addColorStop(1, '#8BCB88');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        for (const [fx, fy] of [[26, 92], [312, 102], [22, 290], [318, 345], [170, 82]]) {
          ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFD15C';
          ctx.beginPath(); ctx.arc(fx, fy, 1.8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        }

        drawTimeBar(ctx, timeLeft / 35, '#3E9655');
        drawLivesHUD(ctx, lives, 3, 16, 38);
        drawDifficultyBadge(ctx, env.getScore(), CW - 54, 54);

        roundRect(ctx, 104, 28, CW - 118, 22, 11, 'rgba(255,255,255,0.9)', PIXEL_INK, 1.4);
        ctx.fillStyle = '#2F5938';
        ctx.font = '700 11px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`LV.${getStage()} · 쥐돌이만! · ${Math.ceil(timeLeft)}초`, 104 + (CW - 118) / 2, 43);

        for (let hi = 0; hi < holes.length; hi++) {
          const h = holes[hi];
          ctx.fillStyle = '#8C6443';
          ctx.beginPath();
          ctx.ellipse(h.x, h.y + 8, 39, 16, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#3B271A';
          ctx.beginPath();
          ctx.ellipse(h.x, h.y + 8, 33, 12.5, 0, 0, Math.PI * 2);
          ctx.fill();

          if (h.type) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(h.x - 42, h.y - 68, 84, 77);
            ctx.clip();

            const p = Math.min(1, Math.sin((1 - h.stay / h.maxStay) * Math.PI) * 1.75);
            const py = h.y + 22 - p * 32;
            if (h.type === 'cat') {
              drawCatSprite(ctx, catImg, h.x, py, 50);
            } else {
              drawWindupMouse(ctx, h.x, py, h.type === 'gold', elapsed);
            }
            ctx.restore();
          }

          ctx.strokeStyle = PIXEL_INK;
          ctx.lineWidth = 5.2;
          ctx.beginPath();
          ctx.ellipse(h.x, h.y + 8, 36, 13.5, 0, 0.05, Math.PI - 0.05);
          ctx.stroke();

          ctx.strokeStyle = '#A87C56';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.ellipse(h.x, h.y + 8, 36, 13.5, 0, 0.05, Math.PI - 0.05);
          ctx.stroke();

          ctx.strokeStyle = '#6DB86A';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(h.x, h.y + 11, 38, 14, 0, 0.12, Math.PI - 0.12);
          ctx.stroke();

          roundRect(ctx, h.x - 11, h.y + 16, 22, 16, 6, 'rgba(58,40,56,0.82)', '#FFF5C2', 1.1);
          ctx.fillStyle = '#FFF5C2';
          ctx.font = '800 10px Jua, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${hi + 1}`, h.x, h.y + 28);
        }
      }
    };
  }

// =========================================================================
  // 냥도쿠 (컬러 영역 고양이 스도쿠 · 4x4 ~ 7x7 자동 생성 · 힌트/초기화 지원)
  // =========================================================================
  if (id === 'nyang_doku') {
    const REGION_COLORS = [
      '#FFD1DC', // 코랄 핑크
      '#FFE7A0', // 버터 옐로우
      '#C4F0C5', // 민트 그린
      '#BDE0FE', // 스카이 블루
      '#DEC9FF', // 라벤더
      '#FFD2A6', // 피치 오렌지
      '#C7EDE6'  // 세이지 민트
    ];

    let stage = 1;
    let N = 4;
    let regions = [];   // N x N (0 ~ N-1)
    let solution = [];  // 길이 N 배열: solution[r] = c
    let board = [];     // N x N: 0=빈칸, 1=X, 2=고양이
    let conflicts = []; // 충돌 좌표 Set ("r,c")
    let hintsLeft = 3;
    let timeLeft = 90;
    const maxTime = 120;
    let clearDelay = 0;

    // 1. N-Queens + 8방향 비인접 정답 생성
    function generateSolution(size) {
      const cols = new Array(size).fill(-1);
      const usedCol = new Array(size).fill(false);

      function backtrack(r) {
        if (r === size) return true;
        const order = Array.from({ length: size }, (_, i) => i);
        for (let i = order.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [order[i], order[j]] = [order[j], order[i]];
        }
        for (const c of order) {
          if (usedCol[c]) continue;
          if (r > 0 && Math.abs(cols[r - 1] - c) <= 1) continue;
          cols[r] = c;
          usedCol[c] = true;
          if (backtrack(r + 1)) return true;
          usedCol[c] = false;
          cols[r] = -1;
        }
        return false;
      }

      backtrack(0);
      return cols;
    }

    // 2. 정답 고양이 위치에서 시작해 N개의 연속 색상 구역 확장
    function generateRegions(size, sol) {
      const grid = Array.from({ length: size }, () => new Array(size).fill(-1));
      const frontiers = Array.from({ length: size }, () => []);
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

      for (let r = 0; r < size; r++) {
        const c = sol[r];
        grid[r][c] = r;
        frontiers[r].push([r, c]);
      }

      let filled = size;
      const total = size * size;
      while (filled < total) {
        const candidates = [];
        for (let idIdx = 0; idIdx < size; idIdx++) {
          const cells = frontiers[idIdx];
          for (const [r, c] of cells) {
            for (const [dr, dc] of dirs) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc] === -1) {
                candidates.push({ idIdx, nr, nc });
              }
            }
          }
        }
        if (candidates.length === 0) break;
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        grid[pick.nr][pick.nc] = pick.idIdx;
        frontiers[pick.idIdx].push([pick.nr, pick.nc]);
        filled++;
      }
      return grid;
    }

    function getBoardMetrics() {
      const topY = 58;
      const availW = CW - 32;
      const availH = CH - topY - 62;
      const boardSize = Math.min(availW, availH, 276);
      const cell = boardSize / N;
      const ox = (CW - boardSize) / 2;
      const oy = topY + (availH - boardSize) / 2;
      return { ox, oy, cell, boardSize };
    }

    function setupStage(stg) {
      stage = stg;
      N = stg <= 2 ? 4 : (stg <= 4 ? 5 : (stg <= 6 ? 6 : 7));
      solution = generateSolution(N);
      regions = generateRegions(N, solution);
      board = Array.from({ length: N }, () => new Array(N).fill(0));
      conflicts = new Set();
      clearDelay = 0;
    }

    function evaluateBoard() {
      conflicts = new Set();
      const cats = [];
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (board[r][c] === 2) cats.push({ r, c, reg: regions[r][c] });
        }
      }

      for (let i = 0; i < cats.length; i++) {
        for (let j = i + 1; j < cats.length; j++) {
          const a = cats[i];
          const b = cats[j];
          const sameRow = a.r === b.r;
          const sameCol = a.c === b.c;
          const sameReg = a.reg === b.reg;
          const adjacent = Math.abs(a.r - b.r) <= 1 && Math.abs(a.c - b.c) <= 1;
          if (sameRow || sameCol || sameReg || adjacent) {
            conflicts.add(`${a.r},${a.c}`);
            conflicts.add(`${b.r},${b.c}`);
          }
        }
      }

      if (cats.length === N && conflicts.size === 0 && clearDelay <= 0) {
        clearDelay = 0.85;
        audio.fanfare();
        const pts = 50 + N * 15 + stage * 10;
        timeLeft = Math.min(maxTime, timeLeft + 25);
        env.addScore(pts, CW / 2, CH / 2 - 10, '#FF9E2C');
        env.popup(`STAGE ${stage} 클리어! (+25초)`, CW / 2, CH / 2 - 34, '#4CAF50');
        env.burst(CW / 2, CH / 2, '#FFCA45', 16);
        if (env.ring) env.ring(CW / 2, CH / 2, '#FFCA45', 52);
      }
    }

    function useHint() {
      if (hintsLeft <= 0 || clearDelay > 0) {
        audio.miss();
        return;
      }
      // 아직 정답 위치에 고양이가 없는 행 찾기
      const missingRows = [];
      for (let r = 0; r < N; r++) {
        if (board[r][solution[r]] !== 2) missingRows.push(r);
      }
      if (missingRows.length === 0) return;

      const r = missingRows[Math.floor(Math.random() * missingRows.length)];
      const c = solution[r];
      // 해당 행/열/구역에 잘못 놓인 고양이 제거 후 정답 배치
      for (let i = 0; i < N; i++) {
        if (board[r][i] === 2) board[r][i] = 0;
        if (board[i][c] === 2) board[i][c] = 0;
      }
      board[r][c] = 2;
      hintsLeft--;
      audio.found();
      const { ox, oy, cell } = getBoardMetrics();
      env.burst(ox + c * cell + cell / 2, oy + r * cell + cell / 2, '#FFE066', 10);
      evaluateBoard();
    }

    function clearBoard() {
      if (clearDelay > 0) return;
      board = Array.from({ length: N }, () => new Array(N).fill(0));
      conflicts = new Set();
      audio.pop();
    }

    setupStage(1);

    return {
      // v140: 냥도쿠 판·구역·정답·충돌 표시·힌트·남은 시간·스테이지 복원
      snapshot() {
        return {
          stage, N, hintsLeft, timeLeft, clearDelay,
          solution: solution.slice(),
          regions: regions.map((row) => row.slice()),
          board: board.map((row) => row.slice()),
          conflicts: [...conflicts]
        };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        const size = Math.floor(numOr(s.N, 4));
        const savedBoard = gridCopy(s.board), savedRegions = gridCopy(s.regions);
        const savedSol = Array.isArray(s.solution) ? s.solution.map((n) => Math.floor(numOr(n, 0))) : null;
        if (size >= 4 && size <= 7 && savedBoard && savedBoard.length === size && savedBoard.every((r) => r.length === size)
          && savedRegions && savedRegions.length === size && savedRegions.every((r) => r.length === size)
          && savedSol && savedSol.length === size) {
          N = size; board = savedBoard; regions = savedRegions; solution = savedSol;
          stage = Math.max(1, Math.floor(numOr(s.stage, 1)));
          hintsLeft = Math.max(0, Math.floor(numOr(s.hintsLeft, 3)));
          timeLeft = Math.max(0.5, numOr(s.timeLeft, 90));
          clearDelay = Math.max(0, numOr(s.clearDelay, 0));
          conflicts = new Set(Array.isArray(s.conflicts) ? s.conflicts.filter((k) => typeof k === 'string') : []);
        }
      },
      onDown(x, y) {
        if (clearDelay > 0) return;

        // 하단 버튼 클릭 판정 (힌트 / 비우기)
        const btnY = CH - 44;
        if (y >= btnY && y <= btnY + 32) {
          if (x >= 24 && x <= CW / 2 - 8) {
            useHint();
            return;
          }
          if (x >= CW / 2 + 8 && x <= CW - 24) {
            clearBoard();
            return;
          }
        }

        // 보드 셀 클릭 판정
        const { ox, oy, cell, boardSize } = getBoardMetrics();
        if (x >= ox && x < ox + boardSize && y >= oy && y < oy + boardSize) {
          const c = Math.floor((x - ox) / cell);
          const r = Math.floor((y - oy) / cell);
          board[r][c] = (board[r][c] + 1) % 3; // 0(빈칸) -> 1(X) -> 2(냥이)
          audio.pop();
          evaluateBoard();
          if (conflicts.has(`${r},${c}`)) {
            audio.miss();
            if (env.shake) env.shake(4);
          }
        }
      },

      update(dt) {
        if (clearDelay > 0) {
          clearDelay -= dt;
          if (clearDelay <= 0) {
            setupStage(stage + 1);
          }
          return;
        }
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          audio.miss();
          env.gameOver(`시간 종료! Stage ${stage}까지 도달했어요!`);
        }
      },

      draw(ctx) {
        // 배경
        ctx.fillStyle = '#FFF8EE';
        ctx.fillRect(0, 0, CW, CH);

        // 상단 HUD (스테이지 · 남은 시간 바 · 배치된 냥이 수)
        const placedCats = board.flat().filter(v => v === 2).length;
        roundRect(ctx, 14, 10, 74, 24, 8, '#FFE4C4', '#472E22', 1.6);
        ctx.fillStyle = '#472E22';
        ctx.font = '800 12px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`LV.${stage} (${N}×${N})`, 51, 26);

        // 시간 바
        const barX = 96, barY = 14, barW = 144, barH = 16;
        roundRect(ctx, barX, barY, barW, barH, 8, '#EAD9C5', '#472E22', 1.5);
        const ratio = Math.max(0, Math.min(1, timeLeft / maxTime));
        const fillCol = timeLeft < 15 ? '#FF6B6B' : '#65C18C';
        if (ratio > 0) {
          roundRect(ctx, barX + 2, barY + 2, Math.max(8, (barW - 4) * ratio), barH - 4, 6, fillCol);
        }
        ctx.fillStyle = '#472E22';
        ctx.font = '800 10.5px Jua, sans-serif';
        ctx.fillText(`${Math.ceil(timeLeft)}초`, barX + barW / 2, barY + 12);

        // 냥이 카운터
        roundRect(ctx, CW - 90, 10, 76, 24, 8, '#FFF0D9', '#472E22', 1.6);
        ctx.fillStyle = placedCats === N && conflicts.size === 0 ? '#2E8B57' : '#472E22';
        ctx.font = '800 12px Jua, sans-serif';
        ctx.fillText(`🐱 ${placedCats} / ${N}`, CW - 52, 26);

        // 보드 외곽 그림자 & 프레임
        const { ox, oy, cell, boardSize } = getBoardMetrics();
        roundRect(ctx, ox - 6, oy - 6, boardSize + 12, boardSize + 12, 12, '#E6CDB3', '#472E22', 2.2);

        // 각 셀 채우기
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const x = ox + c * cell;
            const y = oy + r * cell;
            const reg = regions[r][c];
            ctx.fillStyle = REGION_COLORS[reg % REGION_COLORS.length];
            ctx.fillRect(x, y, cell, cell);

            // 충돌 셀 붉은 배경 강조
            if (conflicts.has(`${r},${c}`)) {
              ctx.fillStyle = 'rgba(255, 82, 82, 0.34)';
              ctx.fillRect(x, y, cell, cell);
            }

            // 얇은 내부 격자선
            ctx.strokeStyle = 'rgba(71, 46, 34, 0.22)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, cell, cell);
          }
        }

        // 색상 구역 경계선(굵은 코코아 브라운)
        ctx.strokeStyle = '#472E22';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const x = ox + c * cell;
            const y = oy + r * cell;
            if (c < N - 1 && regions[r][c] !== regions[r][c + 1]) {
              ctx.moveTo(x + cell, y);
              ctx.lineTo(x + cell, y + cell);
            }
            if (r < N - 1 && regions[r][c] !== regions[r + 1][c]) {
              ctx.moveTo(x, y + cell);
              ctx.lineTo(x + cell, y + cell);
            }
          }
        }
        ctx.stroke();
        ctx.strokeRect(ox, oy, boardSize, boardSize);

        // X 표시 및 고양이 스프라이트 렌더링
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const cx = ox + c * cell + cell / 2;
            const cy = oy + r * cell + cell / 2;
            const val = board[r][c];

            if (val === 1) {
              const pad = cell * 0.24;
              ctx.strokeStyle = 'rgba(71, 46, 34, 0.55)';
              ctx.lineWidth = Math.max(2.2, cell * 0.075);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(cx - pad, cy - pad);
              ctx.lineTo(cx + pad, cy + pad);
              ctx.moveTo(cx + pad, cy - pad);
              ctx.lineTo(cx - pad, cy + pad);
              ctx.stroke();
            } else if (val === 2) {
              drawCatSprite(ctx, catImg, cx, cy, cell * 0.78);
              if (conflicts.has(`${r},${c}`)) {
                ctx.strokeStyle = '#E53935';
                ctx.lineWidth = 2.6;
                ctx.strokeRect(ox + c * cell + 2, oy + r * cell + 2, cell - 4, cell - 4);
              }
            }
          }
        }

        // 하단 버튼 (힌트 / 비우기)
        const btnY = CH - 44;
        const btnW = CW / 2 - 32;
        roundRect(ctx, 24, btnY, btnW, 32, 10, hintsLeft > 0 ? '#FFE082' : '#E0D6CC', '#472E22', 1.8);
        ctx.fillStyle = '#472E22';
        ctx.font = '800 13px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`💡 힌트 (${hintsLeft})`, 24 + btnW / 2, btnY + 21);

        roundRect(ctx, CW / 2 + 8, btnY, btnW, 32, 10, '#FFF5E8', '#472E22', 1.8);
        ctx.fillStyle = '#472E22'; // ← 이 1줄 추가!
        ctx.fillText('↺ 보드 비우기', CW / 2 + 8 + btnW / 2, btnY + 21);
      }
    };
  }
  
  return null;
}
