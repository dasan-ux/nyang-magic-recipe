// 냥이네 마법의 레시피 - Pou 스타일 퍼즐 · 순발력 · 두뇌 10종 미니게임 구현

import {
  roundRect, drawCatSprite, drawStarShape, drawFishTreat,
  drawLivesHUD, drawTimeBar
} from './arcadeEngine.js';

export function createPuzzleGame(id, env) {
  const { CW, CH, catImg, audio } = env;

  // 13. 케이크 타워 (Pou Cake Stack)
  if (id === 'cake_stack') {
    const PALETTE = [
      ['#F7A8B8', '#FFE4EC'],
      ['#F9C784', '#FFF3DF'],
      ['#B5DFCA', '#ECFAF2'],
      ['#C3B5F5', '#F1EDFF'],
      ['#F6B393', '#FFF0E6'],
      ['#9AD0EC', '#EBF7FD']
    ];
    const BH = 24;
    const baseY = CH - 48;
    const stack = [{ x: CW / 2 - 80, w: 160, colorIdx: 0 }];
    let level = 1;
    let combo = 0;
    let camY = 0;
    let targetCamY = 0;
    let mover = spawnMover(1, 160);
    const debris = [];

    function spawnMover(lv, w) {
      const fromLeft = lv % 2 === 1;
      const spd = Math.min(280, 125 + lv * 6.5);
      return {
        x: fromLeft ? 10 : CW - 10 - w,
        w,
        vx: fromLeft ? spd : -spd,
        colorIdx: lv % PALETTE.length
      };
    }

    function placeLayer() {
      const prev = stack[stack.length - 1];
      const diff = mover.x - prev.x;
      if (Math.abs(diff) <= 5) {
        // 퍼펙트 착지!
        combo++;
        const bonusW = combo >= 3 ? Math.min(160, prev.w + 6) : prev.w;
        const nx = Math.max(16, Math.min(CW - 16 - bonusW, prev.x - (bonusW - prev.w) / 2));
        stack.push({ x: nx, w: bonusW, colorIdx: mover.colorIdx, perfect: true });
        const drawY = baseY - (stack.length - 1) * BH + camY;
        env.burst(nx + bonusW / 2, drawY, '#F4B740', 12);
        env.addScore(2 + Math.min(4, combo), nx + bonusW / 2, drawY - 10, '#D95D85');
        env.popup(combo > 1 ? `PERFECT ×${combo}!` : 'PERFECT!', CW / 2, Math.max(70, drawY - 28), '#D95D85');
        audio.playTone(523.25 * Math.pow(1.06, Math.min(12, combo)), 0.14, 'triangle', 0.08, 0);
      } else {
        const left = Math.max(prev.x, mover.x);
        const right = Math.min(prev.x + prev.w, mover.x + mover.w);
        const overlap = right - left;
        if (overlap <= 6) {
          audio.miss();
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
        stack.push({ x: left, w: overlap, colorIdx: mover.colorIdx, perfect: false });
        // 잘려나간 조각 낙하 연출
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
        env.addScore(1, left + overlap / 2, drawY - 8, '#D95D85');
        audio.pop();
      }

      level++;
      const top = stack[stack.length - 1];
      if (stack.length > 7) {
        targetCamY = (stack.length - 7) * BH;
      }
      mover = spawnMover(level, top.w);
    }

    function drawCakeBlock(ctx, x, y, w, colorIdx) {
      const [bodyCol, creamCol] = PALETTE[colorIdx % PALETTE.length];
      roundRect(ctx, x, y, w, BH - 1, 5, bodyCol, 'rgba(90,45,55,0.16)', 1);
      roundRect(ctx, x + 1, y + 1, Math.max(4, w - 2), 7, 3.5, creamCol);
      if (w >= 26) {
        ctx.fillStyle = '#E85372';
        ctx.beginPath();
        ctx.arc(x + w / 2, y + 3, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    return {
      onDown() { placeLayer(); },
      onKey(k) { if (k === ' ' || k === 'ArrowDown') placeLayer(); },
      update(dt) {
        camY += (targetCamY - camY) * Math.min(1, dt * 8);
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
        g.addColorStop(0, '#FFF3F7');
        g.addColorStop(1, '#FCE7EE');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CW, CH);

        // 접시 받침대
        const plateY = baseY + BH + camY;
        if (plateY < CH + 40) {
          roundRect(ctx, CW / 2 - 105, plateY - 3, 210, 12, 6, '#FFFFFF', '#E6C9D2', 1.5);
        }

        // 쌓인 케이크
        for (let i = 0; i < stack.length; i++) {
          const s = stack[i];
          const y = baseY - i * BH + camY;
          if (y > CH + 30 || y < -30) continue;
          drawCakeBlock(ctx, s.x, y, s.w, s.colorIdx);
        }

        // 떨어지는 조각
        for (const d of debris) {
          drawCakeBlock(ctx, d.x, d.y + camY, d.w, d.colorIdx);
        }

        // 현재 이동 중인 시트
        const curY = baseY - stack.length * BH + camY;
        drawCakeBlock(ctx, mover.x, curY, mover.w, mover.colorIdx);

        // 상단 안내 및 응원 고양이
        drawCatSprite(ctx, catImg, 36, 36, 44);
        ctx.fillStyle = '#8C5365';
        ctx.font = '700 13px Jua, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${stack.length}층 케이크`, 64, 34);
        ctx.font = '600 11px Pretendard, sans-serif';
        ctx.fillStyle = '#A87484';
        ctx.fillText('타이밍 맞춰 터치!', 64, 50);
      }
    };
  }

  // 14. 젤리 팝 (Pou Pop - 7x7 같은 색 연결 블록 터뜨리기)
  if (id === 'jelly_popper') {
    const N = 7;
    const CELL = 42;
    const GX = Math.floor((CW - N * CELL) / 2);
    const GY = 72;
    const COLORS = [
      { bg: '#FF7F6B', hi: '#FFB6AA', sym: 'circle' },
      { bg: '#F4B740', hi: '#FFE29E', sym: 'rect' },
      { bg: '#48B884', hi: '#A3E8C7', sym: 'diamond' },
      { bg: '#5C9CE6', hi: '#B4D5FC', sym: 'star' }
    ];
    let timeLeft = 45;
    let grid = Array.from({ length: N }, () =>
      Array.from({ length: N }, () => Math.floor(Math.random() * COLORS.length))
    );
    ensurePlayable();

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
        return;
      }
      const colInfo = COLORS[grid[r][c]];
      for (const [gr, gc] of grp) {
        grid[gr][gc] = -1;
        env.burst(GX + gc * CELL + CELL / 2, GY + gr * CELL + CELL / 2, colInfo.bg, 4);
      }
      const pts = grp.length * grp.length * 3;
      env.addScore(pts, px, py - 8, colInfo.bg);
      if (grp.length >= 6) {
        timeLeft = Math.min(45, timeLeft + 1.5);
        env.popup(`${grp.length}콤보! +1.5초`, CW / 2, GY - 10, '#D97A29');
        audio.found();
      } else {
        audio.pop();
      }
      // 중력 낙하 및 새 블록 채우기
      for (let col = 0; col < N; col++) {
        const stack = [];
        for (let row = N - 1; row >= 0; row--) {
          if (grid[row][col] >= 0) stack.push(grid[row][col]);
        }
        for (let row = N - 1; row >= 0; row--) {
          const idx = N - 1 - row;
          grid[row][col] = idx < stack.length ? stack[idx] : Math.floor(Math.random() * COLORS.length);
        }
      }
      ensurePlayable();
    }

    return {
      onDown(x, y) { tapCell(x, y); },
      update(dt) {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          env.gameOver('제한 시간이 끝났어요!');
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#FFF9EE';
        ctx.fillRect(0, 0, CW, CH);
        drawTimeBar(ctx, timeLeft / 45, '#E89B2D');

        drawCatSprite(ctx, catImg, 32, 46, 36);
        ctx.fillStyle = '#6B5238';
        ctx.font = '700 13px Jua, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('2개 이상 붙은 젤리를 터치!', 56, 50);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#C97B1E';
        ctx.fillText(`${Math.ceil(timeLeft)}초`, CW - 16, 50);

        roundRect(ctx, GX - 6, GY - 6, N * CELL + 12, N * CELL + 12, 14, '#F2E5CF');

        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const v = grid[r][c];
            if (v < 0) continue;
            const info = COLORS[v];
            const x = GX + c * CELL + 2.5;
            const y = GY + r * CELL + 2.5;
            const sz = CELL - 5;
            roundRect(ctx, x, y, sz, sz, 9, info.bg);
            // 상단 하이라이트 & 심볼
            ctx.fillStyle = info.hi;
            const cx = x + sz / 2, cy = y + sz / 2;
            if (info.sym === 'circle') {
              ctx.beginPath(); ctx.arc(cx, cy, 7.5, 0, Math.PI * 2); ctx.fill();
            } else if (info.sym === 'rect') {
              roundRect(ctx, cx - 7, cy - 7, 14, 14, 3.5, info.hi);
            } else if (info.sym === 'diamond') {
              ctx.beginPath();
              ctx.moveTo(cx, cy - 8.5); ctx.lineTo(cx + 8.5, cy);
              ctx.lineTo(cx, cy + 8.5); ctx.lineTo(cx - 8.5, cy);
              ctx.closePath(); ctx.fill();
            } else {
              drawStarShape(ctx, cx, cy, 8.5, info.hi);
            }
          }
        }
      }
    };
  }

  // 15. 컬러 3매치 (Pou Match Tap - 6x6 보석 스왑 매치)
  if (id === 'match_tap') {
    const N = 6;
    const CELL = 48;
    const GX = Math.floor((CW - N * CELL) / 2);
    const GY = 76;
    const GEMS = [
      { col: '#E85D75', sub: '#FFC2CD' },
      { col: '#F0A830', sub: '#FFE5A8' },
      { col: '#3EA87C', sub: '#B2EDD4' },
      { col: '#4F8EDB', sub: '#BDD9FC' },
      { col: '#8E67CC', sub: '#D8C7F7' }
    ];
    let timeLeft = 36;
    let sel = null;
    let grid = Array.from({ length: N }, () => Array(N).fill(0));
    initBoard();

    function initBoard() {
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          let pick = 0;
          do {
            pick = Math.floor(Math.random() * GEMS.length);
          } while (
            (c >= 2 && grid[r][c - 1] === pick && grid[r][c - 2] === pick) ||
            (r >= 2 && grid[r - 1][c] === pick && grid[r - 2][c] === pick)
          );
          grid[r][c] = pick;
        }
      }
      if (!hasPossibleSwap()) initBoard();
    }

    function findMatches() {
      const matched = new Set();
      for (let r = 0; r < N; r++) {
        let run = 1;
        for (let c = 1; c <= N; c++) {
          if (c < N && grid[r][c] === grid[r][c - 1] && grid[r][c] >= 0) {
            run++;
          } else {
            if (run >= 3) {
              for (let k = 1; k <= run; k++) matched.add(`${r},${c - k}`);
            }
            run = 1;
          }
        }
      }
      for (let c = 0; c < N; c++) {
        let run = 1;
        for (let r = 1; r <= N; r++) {
          if (r < N && grid[r][c] === grid[r - 1][c] && grid[r][c] >= 0) {
            run++;
          } else {
            if (run >= 3) {
              for (let k = 1; k <= run; k++) matched.add(`${r - k},${c}`);
            }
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
      let chain = 0;
      while (true) {
        const m = findMatches();
        if (!m.length) break;
        chain++;
        for (const [mr, mc] of m) {
          const g = GEMS[grid[mr][mc]] || GEMS[0];
          env.burst(GX + mc * CELL + CELL / 2, GY + mr * CELL + CELL / 2, g.col, 5);
          grid[mr][mc] = -1;
        }
        const pts = m.length * 10 * chain;
        env.addScore(pts, CW / 2, GY + (N * CELL) / 2, '#349E7E');
        timeLeft = Math.min(36, timeLeft + 1.4 + chain * 0.4);

        for (let c = 0; c < N; c++) {
          const col = [];
          for (let r = N - 1; r >= 0; r--) {
            if (grid[r][c] >= 0) col.push(grid[r][c]);
          }
          for (let r = N - 1; r >= 0; r--) {
            const idx = N - 1 - r;
            grid[r][c] = idx < col.length ? col[idx] : Math.floor(Math.random() * GEMS.length);
          }
        }
      }
      if (chain > 0) {
        if (chain >= 2) {
          env.popup(`${chain}연쇄 콤보!`, CW / 2, GY - 10, '#349E7E');
          audio.found();
        } else {
          audio.pop();
        }
        if (!hasPossibleSwap()) {
          initBoard();
          env.popup('보드 셔플!', CW / 2, GY + 120, '#4F8EDB');
        }
      }
      return chain > 0;
    }

    function trySwap(r1, c1, r2, c2) {
      if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N) return;
      const tmp = grid[r1][c1];
      grid[r1][c1] = grid[r2][c2];
      grid[r2][c2] = tmp;
      if (!resolveMatches()) {
        // 매치 실패 시 원상복구
        grid[r2][c2] = grid[r1][c1];
        grid[r1][c1] = tmp;
        audio.miss();
      }
      sel = null;
    }

    return {
      onDown(x, y) {
        const c = Math.floor((x - GX) / CELL);
        const r = Math.floor((y - GY) / CELL);
        if (r < 0 || r >= N || c < 0 || c >= N) { sel = null; return; }
        if (!sel) {
          sel = { r, c };
          audio.pop();
        } else if (sel.r === r && sel.c === c) {
          sel = null;
        } else if (Math.abs(sel.r - r) + Math.abs(sel.c - c) === 1) {
          trySwap(sel.r, sel.c, r, c);
        } else {
          sel = { r, c };
          audio.pop();
        }
      },
      onSwipe(dir) {
        if (!sel) return;
        const dMap = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
        const [dr, dc] = dMap[dir];
        trySwap(sel.r, sel.c, sel.r + dr, sel.c + dc);
      },
      update(dt) {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          env.gameOver('제한 시간 종료!');
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#F2FAF7';
        ctx.fillRect(0, 0, CW, CH);
        drawTimeBar(ctx, timeLeft / 36, '#349E7E');

        drawCatSprite(ctx, catImg, 32, 46, 36);
        ctx.fillStyle = '#355E50';
        ctx.font = '700 13px Jua, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('이웃 보석을 교환해 3매치!', 56, 50);
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.ceil(timeLeft)}초`, CW - 16, 50);

        roundRect(ctx, GX - 6, GY - 6, N * CELL + 12, N * CELL + 12, 14, '#D6ECE3');

        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const v = grid[r][c];
            const x = GX + c * CELL;
            const y = GY + r * CELL;
            const isSel = sel && sel.r === r && sel.c === c;
            roundRect(
              ctx, x + 2, y + 2, CELL - 4, CELL - 4, 10,
              isSel ? '#FFFFFF' : 'rgba(255,255,255,0.65)',
              isSel ? '#349E7E' : null, 2.5
            );
            if (v < 0) continue;
            const g = GEMS[v];
            const cx = x + CELL / 2, cy = y + CELL / 2;
            ctx.fillStyle = g.col;
            if (v === 0) {
              ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill();
            } else if (v === 1) {
              drawStarShape(ctx, cx, cy, 16, g.col);
            } else if (v === 2) {
              roundRect(ctx, cx - 13, cy - 13, 26, 26, 7, g.col);
            } else if (v === 3) {
              ctx.beginPath();
              ctx.moveTo(cx, cy - 15); ctx.lineTo(cx + 14, cy);
              ctx.lineTo(cx, cy + 15); ctx.lineTo(cx - 14, cy);
              ctx.closePath(); ctx.fill();
            } else {
              ctx.beginPath();
              ctx.moveTo(cx, cy - 14);
              ctx.lineTo(cx + 14, cy + 11);
              ctx.lineTo(cx - 14, cy + 11);
              ctx.closePath();
              ctx.fill();
            }
            ctx.fillStyle = g.sub;
            ctx.beginPath();
            ctx.arc(cx - 4, cy - 4, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };
  }

  // 16. 2048 디저트 (Pou 2048)
  if (id === 'pastry_2048') {
    const N = 4;
    const CELL = 70;
    const GX = Math.floor((CW - N * CELL) / 2);
    const GY = 84;
    const NAMES = {
      2: '밀가루', 4: '우유', 8: '쿠키', 16: '머핀',
      32: '푸딩', 64: '와플', 128: '타르트', 256: '케이크',
      512: '파르페', 1024: '왕관파이', 2048: '황금만찬'
    };
    const TILES = {
      2: ['#FFF6EB', '#6E533B'],
      4: ['#FCEAD2', '#6E533B'],
      8: ['#F9CFA0', '#5E3E22'],
      16: ['#F5B378', '#FFFFFF'],
      32: ['#F0935B', '#FFFFFF'],
      64: ['#E67348', '#FFFFFF'],
      128: ['#EAB84B', '#FFFFFF'],
      256: ['#DF9B32', '#FFFFFF'],
      512: ['#9268C9', '#FFFFFF'],
      1024: ['#6A8BD9', '#FFFFFF'],
      2048: ['#D95B7A', '#FFFFFF']
    };
    const board = Array.from({ length: N }, () => Array(N).fill(0));
    spawnTile();
    spawnTile();

    function spawnTile() {
      const empty = [];
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (board[r][c] === 0) empty.push([r, c]);
        }
      }
      if (!empty.length) return;
      const [r, c] = empty[Math.floor(Math.random() * empty.length)];
      board[r][c] = Math.random() < 0.85 ? 2 : 4;
    }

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

    function slideLine(arr) {
      const vals = arr.filter(v => v > 0);
      const out = [];
      let gained = 0;
      for (let i = 0; i < vals.length; i++) {
        if (i + 1 < vals.length && vals[i] === vals[i + 1]) {
          const merged = vals[i] * 2;
          out.push(merged);
          gained += merged;
          i++;
        } else {
          out.push(vals[i]);
        }
      }
      while (out.length < N) out.push(0);
      return { out, gained };
    }

    function move(dir) {
      let moved = false;
      let totalGain = 0;

      for (let i = 0; i < N; i++) {
        let line = [];
        for (let j = 0; j < N; j++) {
          if (dir === 'left') line.push(board[i][j]);
          else if (dir === 'right') line.push(board[i][N - 1 - j]);
          else if (dir === 'up') line.push(board[j][i]);
          else line.push(board[N - 1 - j][i]);
        }
        const { out, gained } = slideLine(line);
        totalGain += gained;
        for (let j = 0; j < N; j++) {
          let r = i, c = j;
          if (dir === 'right') c = N - 1 - j;
          else if (dir === 'up') { r = j; c = i; }
          else if (dir === 'down') { r = N - 1 - j; c = i; }
          if (board[r][c] !== out[j]) moved = true;
          board[r][c] = out[j];
        }
      }

      if (moved) {
        spawnTile();
        if (totalGain > 0) {
          env.addScore(totalGain, CW / 2, GY - 8, '#C97236');
          audio.soupBubble();
        } else {
          audio.pop();
        }
        if (!canMove()) {
          env.gameOver('더 이상 합칠 수 있는 타일이 없어요!');
        }
      }
    }

    return {
      onDown(x, y) {
        // 우상단 [보상받기] 즉시 종료 버튼 지원
        if (x >= CW - 98 && x <= CW - 14 && y >= 22 && y <= 52) {
          env.gameOver('디저트 완성!');
        }
      },
      onSwipe(dir) { move(dir); },
      onKey(k) {
        const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
        if (map[k]) move(map[k]);
      },
      update() {},
      draw(ctx) {
        ctx.fillStyle = '#FFF7EE';
        ctx.fillRect(0, 0, CW, CH);

        drawCatSprite(ctx, catImg, 34, 40, 42);
        ctx.fillStyle = '#5E432C';
        ctx.font = '700 13px Jua, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('밀어서 같은 디저트 합치기', 60, 38);
        ctx.font = '600 11px Pretendard, sans-serif';
        ctx.fillStyle = '#9C7B5E';
        ctx.fillText('스와이프 / 방향키 조작', 60, 54);

        // 즉시 정산 버튼
        roundRect(ctx, CW - 94, 24, 80, 28, 8, '#EBD8C3', '#C9A887', 1);
        ctx.fillStyle = '#5E432C';
        ctx.font = '700 11.5px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('정산하기', CW - 54, 42);

        roundRect(ctx, GX - 8, GY - 8, N * CELL + 16, N * CELL + 16, 14, '#DEC7B0');

        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const v = board[r][c];
            const x = GX + c * CELL + 4;
            const y = GY + r * CELL + 4;
            const sz = CELL - 8;
            if (v === 0) {
              roundRect(ctx, x, y, sz, sz, 10, 'rgba(255,255,255,0.45)');
              continue;
            }
            const [bg, fg] = TILES[v] || ['#D95B7A', '#FFFFFF'];
            roundRect(ctx, x, y, sz, sz, 10, bg);
            ctx.fillStyle = fg;
            ctx.textAlign = 'center';
            ctx.font = v >= 1024 ? '800 15px Jua, sans-serif' : '800 18px Jua, sans-serif';
            ctx.fillText(String(v), x + sz / 2, y + 29);
            ctx.font = '600 10.5px Pretendard, sans-serif';
            ctx.fillText(NAMES[v] || '전설요리', x + sz / 2, y + 48);
          }
        }
      }
    };
  }

  // 17. 냥이 사목 대결 (Pou Four - 7x6 고양이 AI 사목)
  if (id === 'connect_four') {
    const COLS = 7, ROWS = 6;
    const CELL = 42;
    const GX = Math.floor((CW - COLS * CELL) / 2);
    const GY = 96;
    let board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    let turn = 1; // 1: 플레이어(황금 발바닥), 2: 라이벌 AI(코랄 별)
    let round = 1;
    let lives = 2;
    let waitTimer = 0;
    let statusMsg = '원하는 세로줄을 터치하세요!';
    let winCells = [];

    function resetBoard() {
      board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
      turn = 1;
      winCells = [];
      statusMsg = `라운드 ${round} · 내 차례예요!`;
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
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && b[nr][nc] === who) {
                cells.push([nr, nc]);
              } else break;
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
      let score = (3 - Math.abs(3 - c)) * 3;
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
        if (cnt >= 3) score += 22;
        else if (cnt === 2) score += 7;
      }
      return score;
    }

    function chooseAiCol() {
      const valid = [];
      for (let c = 0; c < COLS; c++) if (getDropRow(board, c) >= 0) valid.push(c);
      if (!valid.length) return -1;

      // 1) 즉시 승리 수 확인
      for (const c of valid) {
        const r = getDropRow(board, c);
        board[r][c] = 2;
        const w = checkWin(board, 2);
        board[r][c] = 0;
        if (w) return c;
      }
      // 2) 플레이어 즉시 승리 방어
      for (const c of valid) {
        const r = getDropRow(board, c);
        board[r][c] = 1;
        const w = checkWin(board, 1);
        board[r][c] = 0;
        if (w) return c;
      }
      // 3) 휴리스틱 평가
      let bestCol = valid[0], bestVal = -9999;
      for (const c of valid) {
        const r = getDropRow(board, c);
        board[r][c] = 2;
        let val = countLineScore(board, r, c, 2) + Math.random() * 4;
        // 바로 윗칸이 플레이어 승리 자리가 되는 실수 방지
        if (r - 1 >= 0) {
          board[r - 1][c] = 1;
          if (checkWin(board, 1)) val -= 80;
          board[r - 1][c] = 0;
        }
        board[r][c] = 0;
        if (val > bestVal) { bestVal = val; bestCol = c; }
      }
      return bestCol;
    }

    function placeToken(col, who) {
      const r = getDropRow(board, col);
      if (r < 0) return false;
      board[r][col] = who;
      const cx = GX + col * CELL + CELL / 2;
      const cy = GY + r * CELL + CELL / 2;
      audio.pop();

      const w = checkWin(board, who);
      if (w) {
        winCells = w;
        if (who === 1) {
          const pts = 8 + round * 4;
          env.addScore(pts, cx, cy - 10, '#E89B2D');
          env.burst(CW / 2, GY + 80, '#F4B740', 16);
          audio.fanfare();
          statusMsg = `라운드 ${round} 승리! (+${pts}점)`;
          round++;
          turn = 0;
          waitTimer = 1.25;
        } else {
          lives--;
          audio.miss();
          if (lives <= 0) {
            statusMsg = '냥이 AI가 4줄을 완성했어요!';
            turn = 0;
            env.gameOver('냥이 AI와의 사목 대결 종료!');
          } else {
            statusMsg = '앗, 한 판 내줬어요! 다음 판 도전!';
            turn = 0;
            waitTimer = 1.3;
          }
        }
        return true;
      }

      if (isFull(board)) {
        env.addScore(4, CW / 2, GY + 80, '#4A78B8');
        statusMsg = '무승부! +4점 보너스!';
        round++;
        turn = 0;
        waitTimer = 1.1;
        return true;
      }

      if (who === 1) {
        env.addScore(1);
        turn = 2;
        statusMsg = '라이벌 냥이가 고민 중...';
        waitTimer = 0.42;
      } else {
        turn = 1;
        statusMsg = '내 차례예요! 줄을 선택하세요';
      }
      return true;
    }

    return {
      onDown(x, y) {
        if (turn !== 1) return;
        if (y < GY - 30 || x < GX - 8 || x > GX + COLS * CELL + 8) return;
        const col = Math.max(0, Math.min(COLS - 1, Math.floor((x - GX) / CELL)));
        placeToken(col, 1);
      },
      update(dt) {
        if (waitTimer > 0) {
          waitTimer -= dt;
          if (waitTimer <= 0) {
            if (turn === 2) {
              const aiCol = chooseAiCol();
              if (aiCol >= 0) placeToken(aiCol, 2);
            } else if (turn === 0 && lives > 0) {
              resetBoard();
            }
          }
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#F2F6FC';
        ctx.fillRect(0, 0, CW, CH);

        drawLivesHUD(ctx, lives, 2, 16, 22);
        drawCatSprite(ctx, catImg, 36, 58, 40);

        ctx.fillStyle = '#334E73';
        ctx.font = '700 13.5px Jua, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(statusMsg, 64, 56);
        ctx.font = '600 11px Pretendard, sans-serif';
        ctx.fillStyle = '#6E85A3';
        ctx.fillText(`ROUND ${round} · 노랑(나) vs 코랄(냥이 AI)`, 64, 73);

        roundRect(ctx, GX - 8, GY - 8, COLS * CELL + 16, ROWS * CELL + 16, 14, '#4A78B8');

        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const cx = GX + c * CELL + CELL / 2;
            const cy = GY + r * CELL + CELL / 2;
            const v = board[r][c];
            const isWin = winCells.some(([wr, wc]) => wr === r && wc === c);

            ctx.fillStyle = v === 0 ? '#E4ECF7' : (v === 1 ? '#F4B740' : '#EE6C5C');
            ctx.beginPath();
            ctx.arc(cx, cy, 16, 0, Math.PI * 2);
            ctx.fill();

            if (v > 0) {
              ctx.strokeStyle = isWin ? '#FFFFFF' : 'rgba(255,255,255,0.45)';
              ctx.lineWidth = isWin ? 3 : 1.5;
              ctx.stroke();
              if (v === 1) drawStarShape(ctx, cx, cy, 7.5, '#FFF6D6');
              else {
                ctx.fillStyle = '#FFE3DF';
                ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
              }
            }
          }
        }
      }
    };
  }

  // 18. 기억력 카드 (Pou Memory - 단계별 카드 짝맞추기)
  if (id === 'memory_flip') {
    const SYMBOLS = [
      { col: '#E85D75', draw: (ctx, x, y) => drawStarShape(ctx, x, y, 13, '#E85D75') },
      { col: '#F09436', draw: (ctx, x, y) => drawFishTreat(ctx, x, y, 11, '#F09436') },
      { col: '#45A87A', draw: (ctx, x, y) => { ctx.fillStyle = '#45A87A'; ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill(); } },
      { col: '#4E8CD9', draw: (ctx, x, y) => { ctx.fillStyle = '#4E8CD9'; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + 12, y); ctx.lineTo(x, y + 12); ctx.lineTo(x - 12, y); ctx.closePath(); ctx.fill(); } },
      { col: '#8962C9', draw: (ctx, x, y) => roundRect(ctx, x - 10, y - 10, 20, 20, 5, '#8962C9') },
      { col: '#D96B98', draw: (ctx, x, y) => { ctx.fillStyle = '#D96B98'; ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.arc(x - 5, y - 2, 6, Math.PI, 0); ctx.arc(x + 5, y - 2, 6, Math.PI, 0); ctx.closePath(); ctx.fill(); } },
      { col: '#D49E2A', draw: (ctx, x, y) => { ctx.fillStyle = '#D49E2A'; ctx.beginPath(); ctx.moveTo(x - 11, y + 9); ctx.lineTo(x - 9, y - 7); ctx.lineTo(x - 3, y + 1); ctx.lineTo(x, y - 9); ctx.lineTo(x + 3, y + 1); ctx.lineTo(x + 9, y - 7); ctx.lineTo(x + 11, y + 9); ctx.closePath(); ctx.fill(); } },
      { col: '#3B9EA8', draw: (ctx, x, y) => { ctx.strokeStyle = '#3B9EA8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke(); } }
    ];

    let stage = 1;
    let timeLeft = 45;
    let cols = 3, rows = 2;
    let cards = [];
    let picked = [];
    let lockTimer = 0;
    let previewTimer = 0.9;

    setupStage();

    function setupStage() {
      if (stage === 1) { cols = 3; rows = 2; }
      else if (stage === 2) { cols = 4; rows = 3; }
      else { cols = 4; rows = 4; }

      const pairs = (cols * rows) / 2;
      const deck = [];
      for (let i = 0; i < pairs; i++) {
        deck.push(i % SYMBOLS.length, i % SYMBOLS.length);
      }
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      cards = deck.map(sym => ({ sym, open: true, done: false }));
      picked = [];
      previewTimer = Math.max(0.65, 1.15 - stage * 0.1);
    }

    function getCardRect(idx) {
      const c = idx % cols;
      const r = Math.floor(idx / cols);
      const gap = 8;
      const cw = Math.min(72, Math.floor((CW - 36 - (cols - 1) * gap) / cols));
      const ch = Math.min(82, Math.floor((285 - (rows - 1) * gap) / rows));
      const startX = Math.floor((CW - (cols * cw + (cols - 1) * gap)) / 2);
      const startY = 82 + Math.floor((290 - (rows * ch + (rows - 1) * gap)) / 2);
      return { x: startX + c * (cw + gap), y: startY + r * (ch + gap), w: cw, h: ch };
    }

    return {
      onDown(x, y) {
        if (previewTimer > 0 || lockTimer > 0) return;
        for (let i = 0; i < cards.length; i++) {
          const cd = cards[i];
          if (cd.open || cd.done) continue;
          const rc = getCardRect(i);
          if (x >= rc.x && x <= rc.x + rc.w && y >= rc.y && y <= rc.y + rc.h) {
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
                env.burst(rb.x + rb.w / 2, rb.y + rb.h / 2, SYMBOLS[cards[b].sym].col, 8);
                env.addScore(3, rb.x + rb.w / 2, rb.y, '#7D60BA');
                audio.found();

                if (cards.every(k => k.done)) {
                  const bonus = 5 + stage * 2;
                  env.addScore(bonus, CW / 2, CH / 2, '#7D60BA');
                  timeLeft = Math.min(45, timeLeft + 8);
                  env.popup(`스테이지 ${stage} 클리어! +8초`, CW / 2, 74, '#7D60BA');
                  audio.fanfare();
                  stage++;
                  setupStage();
                }
              } else {
                lockTimer = 0.52;
                audio.miss();
              }
            }
            break;
          }
        }
      },
      update(dt) {
        if (previewTimer > 0) {
          previewTimer -= dt;
          if (previewTimer <= 0) {
            cards.forEach(c => { if (!c.done) c.open = false; });
          }
          return;
        }
        if (lockTimer > 0) {
          lockTimer -= dt;
          if (lockTimer <= 0) {
            picked.forEach(idx => { cards[idx].open = false; });
            picked = [];
          }
        }
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          env.gameOver('시간이 다 되었어요!');
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#F7F4FC';
        ctx.fillRect(0, 0, CW, CH);
        drawTimeBar(ctx, timeLeft / 45, '#7D60BA');

        drawCatSprite(ctx, catImg, 32, 46, 36);
        ctx.fillStyle = '#4B3A70';
        ctx.font = '700 13.5px Jua, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`STAGE ${stage} · 같은 그림 카드 찾기`, 56, 50);
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.ceil(timeLeft)}초`, CW - 16, 50);

        for (let i = 0; i < cards.length; i++) {
          const cd = cards[i];
          const rc = getCardRect(i);
          if (cd.open || cd.done) {
            roundRect(ctx, rc.x, rc.y, rc.w, rc.h, 11, '#FFFFFF', cd.done ? '#B9A6E3' : '#7D60BA', 2);
            SYMBOLS[cd.sym].draw(ctx, rc.x + rc.w / 2, rc.y + rc.h / 2);
          } else {
            roundRect(ctx, rc.x, rc.y, rc.w, rc.h, 11, '#8C72C7', '#FFFFFF', 2);
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.beginPath();
            ctx.arc(rc.x + rc.w / 2, rc.y + rc.h / 2, 9, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };
  }

  // 19. 야바위 컵 찾기 (Pou Find Pou)
  if (id === 'find_cup') {
    let round = 1;
    let lives = 3;
    let cupCount = 3;
    let cups = []; // 각 슬롯의 현재 x, y, hasCat, lift(0..1)
    let phase = 'reveal'; // reveal -> shuffle -> guess -> result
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
      cupCount = round <= 3 ? 3 : (round <= 7 ? 4 : 5);
      const catSlot = Math.floor(Math.random() * cupCount);
      cups = Array.from({ length: cupCount }, (_, i) => ({
        slot: i,
        x: getSlotX(i, cupCount),
        y: 248,
        hasCat: i === catSlot,
        lift: i === catSlot ? 1 : 0
      }));
      phase = 'reveal';
      timer = 1.0;
      swapsLeft = Math.min(12, 4 + round);
      swapSpeed = Math.min(5.6, 2.5 + round * 0.32);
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
      swapPair = {
        a, b,
        ax: cups[a].x,
        bx: cups[b].x
      };
      swapProgress = 0;
      audio.playTone(380 + (swapsLeft % 4) * 40, 0.05, 'sine', 0.035, 0);
    }

    return {
      onDown(x, y) {
        if (phase !== 'guess') return;
        let hit = -1, bestD = 44;
        for (let i = 0; i < cups.length; i++) {
          const d = Math.hypot(x - cups[i].x, y - (cups[i].y - 22));
          if (d < bestD) { bestD = d; hit = i; }
        }
        if (hit < 0) return;

        phase = 'result';
        timer = 1.05;
        cups[hit].lift = 1;
        if (cups[hit].hasCat) {
          const pts = 2 + Math.floor(round / 2);
          env.addScore(pts, cups[hit].x, cups[hit].y - 55, '#D66D4B');
          env.burst(cups[hit].x, cups[hit].y - 25, '#F4B740', 12);
          audio.found();
          round++;
        } else {
          const ans = cups.find(c => c.hasCat);
          if (ans) ans.lift = 1;
          lives--;
          audio.miss();
          env.popup('여기 숨어있었냥!', ans ? ans.x : CW / 2, 175, '#EF5D6C');
          if (lives <= 0) {
            env.gameOver('냥이가 숨은 컵을 놓쳤어요!');
          }
        }
      },
      update(dt) {
        if (phase === 'reveal') {
          timer -= dt;
          if (timer < 0.3) {
            cups.forEach(c => { c.lift = Math.max(0, timer / 0.3 * (c.hasCat ? 1 : 0)); });
          }
          if (timer <= 0) {
            cups.forEach(c => { c.lift = 0; });
            phase = 'shuffle';
            startNextSwap();
          }
        } else if (phase === 'shuffle') {
          if (swapPair) {
            swapProgress += dt * swapSpeed;
            const t = Math.min(1, swapProgress);
            const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            const arc = Math.sin(t * Math.PI) * 32;
            const ca = cups[swapPair.a];
            const cb = cups[swapPair.b];
            ca.x = swapPair.ax + (swapPair.bx - swapPair.ax) * ease;
            cb.x = swapPair.bx + (swapPair.ax - swapPair.bx) * ease;
            ca.y = 248 - arc;
            cb.y = 248 + arc * 0.85;
            if (t >= 1) {
              ca.y = 248;
              cb.y = 248;
              swapPair = null;
              startNextSwap();
            }
          }
        } else if (phase === 'result' && lives > 0) {
          timer -= dt;
          if (timer <= 0) setupRound();
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#FFF5EE';
        ctx.fillRect(0, 0, CW, CH);

        drawLivesHUD(ctx, lives, 3, 16, 22);
        ctx.fillStyle = '#6E4333';
        ctx.font = '700 15px Jua, sans-serif';
        ctx.textAlign = 'center';
        const msg = phase === 'reveal' ? '냥이가 들어가는 컵을 기억하세요!'
          : (phase === 'shuffle' ? '집중해서 눈으로 따라가세요...'
          : (phase === 'guess' ? '어느 찻잔에 숨었을까요? 터치!' : '짜잔!'));
        ctx.fillText(msg, CW / 2, 76);
        ctx.font = '600 12px Pretendard, sans-serif';
        ctx.fillStyle = '#A67867';
        ctx.fillText(`ROUND ${round} · 찻잔 ${cupCount}개`, CW / 2, 98);

        // 테이블 매트
        roundRect(ctx, 18, 210, CW - 36, 115, 22, '#F2DFD0', '#DEC3AE', 1.5);

        // y좌표 순으로 정렬해서 겹침 자연스럽게 렌더링
        const sorted = [...cups].sort((a, b) => a.y - b.y);
        for (const c of sorted) {
          if (c.lift > 0.05 && c.hasCat) {
            drawCatSprite(ctx, catImg, c.x, c.y - 16, 48);
          }
          const cy = c.y - c.lift * 46;
          // 컵 그림자
          ctx.fillStyle = 'rgba(90,50,35,0.13)';
          ctx.beginPath();
          ctx.ellipse(c.x, c.y + 8, 25, 8, 0, 0, Math.PI * 2);
          ctx.fill();

          // 도자기 컵 본체
          ctx.fillStyle = '#E07453';
          ctx.beginPath();
          ctx.moveTo(c.x - 24, cy + 8);
          ctx.lineTo(c.x - 17, cy - 38);
          ctx.lineTo(c.x + 17, cy - 38);
          ctx.lineTo(c.x + 24, cy + 8);
          ctx.closePath();
          ctx.fill();

          // 컵 크림색 띠 & 손잡이 꼭지
          ctx.fillStyle = '#FFF1E8';
          ctx.fillRect(c.x - 20, cy - 12, 40, 6);
          ctx.fillStyle = '#C4593B';
          ctx.beginPath();
          ctx.arc(c.x, cy - 41, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
  }

  // 20. 오르골 멜로디 (Pou Simon - 소리·불빛 순서 기억하기)
  if (id === 'melody_simon') {
    const PADS = [
      { x: 46, y: 112, col: '#EB6A7D', hi: '#FFB5C0', freq: 523.25, label: '도' },
      { x: 178, y: 112, col: '#4A90D9', hi: '#A8D0FF', freq: 659.25, label: '미' },
      { x: 46, y: 244, col: '#48B37E', hi: '#A6F0CB', freq: 783.99, label: '솔' },
      { x: 178, y: 244, col: '#F0AE38', hi: '#FFE29E', freq: 1046.5, label: '높은도' }
    ];
    const SZ = 116;
    const seq = [];
    let stepIdx = 0;
    let phase = 'watch'; // watch | input
    let playCursor = 0;
    let timer = 0.6;
    let activePad = -1;
    let flashTimer = 0;
    let lives = 2;
    let inputLimit = 7;

    addNextNote();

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
      audio.playTone(PADS[idx].freq, dur, 'triangle', 0.09, 0);
    }

    return {
      onDown(x, y) {
        if (phase !== 'input') return;
        let hit = -1;
        for (let i = 0; i < 4; i++) {
          const p = PADS[i];
          if (x >= p.x && x <= p.x + SZ && y >= p.y && y <= p.y + SZ) {
            hit = i;
            break;
          }
        }
        if (hit < 0) return;

        if (hit === seq[stepIdx]) {
          triggerPad(hit, 0.22);
          inputLimit = 7;
          stepIdx++;
          env.addScore(1);
          if (stepIdx >= seq.length) {
            const p = PADS[hit];
            env.burst(p.x + SZ / 2, p.y + SZ / 2, p.col, 10);
            env.addScore(2, CW / 2, 92, '#4589C4');
            env.popup(`${seq.length}단계 성공!`, CW / 2, 96, '#4589C4');
            addNextNote();
            timer = 0.85;
          }
        } else {
          lives--;
          audio.miss();
          if (lives <= 0) {
            env.gameOver('멜로디 순서가 틀렸어요!');
          } else {
            env.popup('한 번 더 들어보세요!', CW / 2, 96, '#EF5D6C');
            phase = 'watch';
            playCursor = 0;
            timer = 0.8;
          }
        }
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
              const gap = Math.max(0.32, 0.56 - seq.length * 0.02);
              triggerPad(note, gap * 0.68);
              playCursor++;
              timer = gap;
            } else {
              phase = 'input';
              stepIdx = 0;
              inputLimit = 7;
            }
          }
        } else if (phase === 'input') {
          inputLimit -= dt;
          if (inputLimit <= 0) {
            audio.miss();
            env.gameOver('입력 시간이 초과되었어요!');
          }
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#F2F7FC';
        ctx.fillRect(0, 0, CW, CH);

        drawLivesHUD(ctx, lives, 2, 16, 22);
        ctx.fillStyle = '#335270';
        ctx.font = '700 15px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          phase === 'watch' ? `멜로디 감상 중... (${seq.length}음)` : `순서대로 터치! (${stepIdx}/${seq.length})`,
          CW / 2, 58
        );

        for (let i = 0; i < 4; i++) {
          const p = PADS[i];
          const lit = activePad === i;
          roundRect(
            ctx,
            p.x - (lit ? 3 : 0),
            p.y - (lit ? 3 : 0),
            SZ + (lit ? 6 : 0),
            SZ + (lit ? 6 : 0),
            22,
            lit ? p.hi : p.col,
            lit ? '#FFFFFF' : 'rgba(255,255,255,0.4)',
            lit ? 3.5 : 1.5
          );
          ctx.fillStyle = lit ? '#3B2F26' : 'rgba(255,255,255,0.92)';
          ctx.font = '700 15px Jua, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(p.label, p.x + SZ / 2, p.y + SZ / 2 + 5);
        }

        // 중앙 고양이 배지
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(CW / 2, 236, 32, 0, Math.PI * 2);
        ctx.fill();
        drawCatSprite(ctx, catImg, CW / 2, 236, 46);
      }
    };
  }

  // 21. 색깔 순발력 (Pou Color Tap - 스트룹 순발력 퀴즈)
  if (id === 'color_reflex') {
    const ITEMS = [
      { name: '빨강', hex: '#EB5769' },
      { name: '파랑', hex: '#4A89DC' },
      { name: '초록', hex: '#43A872' },
      { name: '노랑', hex: '#E6A82E' }
    ];
    let lives = 3;
    let round = 0;
    let qMaxTime = 4.0;
    let qTime = 4.0;
    let wordIdx = 0;
    let inkIdx = 1;
    let askInk = true; // true: 글자의 '색깔' 맞추기, false: 적힌 '글자 뜻' 맞추기
    let btnOrder = [0, 1, 2, 3];

    nextQuestion();

    function nextQuestion() {
      round++;
      qMaxTime = Math.max(1.75, 4.1 - round * 0.09);
      qTime = qMaxTime;
      wordIdx = Math.floor(Math.random() * 4);
      inkIdx = Math.floor(Math.random() * 4);
      if (Math.random() < 0.78 && inkIdx === wordIdx) {
        inkIdx = (wordIdx + 1 + Math.floor(Math.random() * 3)) % 4;
      }
      askInk = round < 5 ? true : Math.random() < 0.58;
      btnOrder = [0, 1, 2, 3];
      if (round >= 8) {
        for (let i = 3; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [btnOrder[i], btnOrder[j]] = [btnOrder[j], btnOrder[i]];
        }
      }
    }

    function getBtnRect(slot) {
      const col = slot % 2;
      const row = Math.floor(slot / 2);
      const w = 136, h = 58, gap = 14;
      const sx = (CW - (w * 2 + gap)) / 2;
      const sy = 246;
      return { x: sx + col * (w + gap), y: sy + row * (h + gap), w, h };
    }

    return {
      onDown(x, y) {
        for (let s = 0; s < 4; s++) {
          const rc = getBtnRect(s);
          if (x >= rc.x && x <= rc.x + rc.w && y >= rc.y && y <= rc.y + rc.h) {
            const chosen = btnOrder[s];
            const answer = askInk ? inkIdx : wordIdx;
            if (chosen === answer) {
              const fast = qTime / qMaxTime > 0.55 ? 2 : 1;
              env.addScore(fast, rc.x + rc.w / 2, rc.y, ITEMS[chosen].hex);
              env.burst(rc.x + rc.w / 2, rc.y + rc.h / 2, ITEMS[chosen].hex, 8);
              audio.pop();
              nextQuestion();
            } else {
              lives--;
              audio.miss();
              env.popup('색깔에 속았어요!', CW / 2, 224, '#EB5769');
              if (lives <= 0) env.gameOver('헷갈리는 색깔 함정에 걸렸어요!');
              else nextQuestion();
            }
            break;
          }
        }
      },
      update(dt) {
        qTime -= dt;
        if (qTime <= 0) {
          lives--;
          audio.miss();
          if (lives <= 0) env.gameOver('제한 시간이 지났어요!');
          else nextQuestion();
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#FFFDF7';
        ctx.fillRect(0, 0, CW, CH);
        drawTimeBar(ctx, qTime / qMaxTime, '#D48A28');
        drawLivesHUD(ctx, lives, 3, 16, 36);

        // 문제 카드
        roundRect(ctx, 26, 62, CW - 52, 152, 20, '#FFFFFF', '#EAE0D0', 2);

        roundRect(
          ctx, 64, 76, CW - 128, 30, 15,
          askInk ? '#FFF0EB' : '#EAF3FF'
        );
        ctx.fillStyle = askInk ? '#D6513E' : '#356FB8';
        ctx.font = '700 13.5px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(askInk ? '칠해진 [색깔]을 누르세요!' : '적혀있는 [글자 뜻]을 누르세요!', CW / 2, 96);

        ctx.fillStyle = ITEMS[inkIdx].hex;
        ctx.font = '800 48px Jua, sans-serif';
        ctx.fillText(ITEMS[wordIdx].name, CW / 2, 168);

        // 4개 선택 버튼
        for (let s = 0; s < 4; s++) {
          const item = ITEMS[btnOrder[s]];
          const rc = getBtnRect(s);
          roundRect(ctx, rc.x, rc.y, rc.w, rc.h, 14, item.hex);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 18px Jua, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(item.name, rc.x + rc.w / 2, rc.y + 35);
        }
      }
    };
  }

  // 22. 장난감 쥐돌이 (Pou Whack-a-Mole - 3x3 두더지 잡기)
  if (id === 'mouse_tap') {
    let timeLeft = 35;
    let lives = 3;
    let spawnTimer = 0.35;
    const holes = Array.from({ length: 9 }, (_, i) => {
      const c = i % 3;
      const r = Math.floor(i / 3);
      return {
        x: 68 + c * 102,
        y: 138 + r * 92,
        type: null, // 'mouse' | 'gold' | 'cat'
        stay: 0,
        maxStay: 1,
        hit: false
      };
    });

    function spawnOne() {
      const free = holes.filter(h => !h.type);
      if (!free.length) return;
      const h = free[Math.floor(Math.random() * free.length)];
      const roll = Math.random();
      h.type = roll < 0.16 ? 'gold' : (roll < 0.38 ? 'cat' : 'mouse');
      h.maxStay = h.type === 'gold' ? 0.85 : Math.max(0.75, 1.35 - (35 - timeLeft) * 0.015);
      h.stay = h.maxStay;
      h.hit = false;
    }

    return {
      onDown(x, y) {
        for (const h of holes) {
          if (!h.type || h.hit) continue;
          if (Math.hypot(x - h.x, y - (h.y - 12)) <= 40) {
            h.hit = true;
            if (h.type === 'cat') {
              lives--;
              audio.miss();
              env.popup('앗! 아기냥!', h.x, h.y - 30, '#EF5D6C');
              h.type = null;
              if (lives <= 0) env.gameOver('아기 고양이를 건드렸어요!');
            } else if (h.type === 'gold') {
              env.burst(h.x, h.y - 14, '#F4B740', 12);
              env.addScore(4, h.x, h.y - 26, '#D99429');
              timeLeft = Math.min(35, timeLeft + 1.5);
              audio.found();
              h.type = null;
            } else {
              env.burst(h.x, h.y - 14, '#7C8B99', 7);
              env.addScore(1, h.x, h.y - 24, '#4B9960');
              audio.pop();
              h.type = null;
            }
            break;
          }
        }
      },
      update(dt) {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          env.gameOver('제한 시간이 끝났어요!');
          return;
        }
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnOne();
          if (timeLeft < 20 && Math.random() < 0.45) spawnOne();
          spawnTimer = Math.max(0.32, 0.65 - (35 - timeLeft) * 0.01);
        }
        for (const h of holes) {
          if (!h.type) continue;
          h.stay -= dt;
          if (h.stay <= 0) h.type = null;
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#EFF7F1';
        ctx.fillRect(0, 0, CW, CH);
        drawTimeBar(ctx, timeLeft / 35, '#4B9960');
        drawLivesHUD(ctx, lives, 3, 16, 38);

        ctx.fillStyle = '#385E42';
        ctx.font = '700 13px Jua, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`쥐돌이만 탭! (아기냥 주의) · ${Math.ceil(timeLeft)}초`, CW - 14, 42);

        for (const h of holes) {
          // 구멍 그림자
          ctx.fillStyle = '#523D2E';
          ctx.beginPath();
          ctx.ellipse(h.x, h.y + 10, 34, 13, 0, 0, Math.PI * 2);
          ctx.fill();

          if (h.type) {
            const p = Math.min(1, Math.sin((1 - h.stay / h.maxStay) * Math.PI) * 1.7);
            const py = h.y + 4 - p * 22;
            if (h.type === 'cat') {
              drawCatSprite(ctx, catImg, h.x, py, 48);
            } else {
              const col = h.type === 'gold' ? '#F4B740' : '#8A99A8';
              const earCol = h.type === 'gold' ? '#FFE299' : '#F2B6C1';
              // 귀
              ctx.fillStyle = col;
              ctx.beginPath(); ctx.arc(h.x - 13, py - 14, 8, 0, Math.PI * 2); ctx.fill();
              ctx.beginPath(); ctx.arc(h.x + 13, py - 14, 8, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = earCol;
              ctx.beginPath(); ctx.arc(h.x - 13, py - 14, 4.5, 0, Math.PI * 2); ctx.fill();
              ctx.beginPath(); ctx.arc(h.x + 13, py - 14, 4.5, 0, Math.PI * 2); ctx.fill();
              // 몸통
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.ellipse(h.x, py, 19, 17, 0, 0, Math.PI * 2);
              ctx.fill();
              // 눈 & 코
              ctx.fillStyle = '#2C221E';
              ctx.beginPath(); ctx.arc(h.x - 6, py - 3, 2.2, 0, Math.PI * 2); ctx.fill();
              ctx.beginPath(); ctx.arc(h.x + 6, py - 3, 2.2, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#E86A7A';
              ctx.beginPath(); ctx.arc(h.x, py + 3, 3.2, 0, Math.PI * 2); ctx.fill();
            }
          }

          // 구멍 앞쪽 잔디 테두리
          ctx.strokeStyle = '#9BC9A6';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(h.x, h.y + 10, 35, 13.5, 0, 0, Math.PI);
          ctx.stroke();
        }
      }
    };
  }

  return null;
}
