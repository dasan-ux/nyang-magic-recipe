// 냥이네 마법의 레시피 - Pou 스타일 액션 · 점프 12종 미니게임 구현

import {
  roundRect, drawCatSprite, drawStarShape, drawFishTreat,
  drawLivesHUD, drawTimeBar, getSprite
} from './arcadeEngine.js';

export function createActionGame(id, env) {
  const { CW, CH, catImg, audio } = env;

  // 1. 스카이 점프 (Pou Sky Jump)
  if (id === 'sky_jump') {
    let px = CW / 2, py = CH - 80, vx = 0, vy = -440;
    let targetX = px;
    let camY = 0, maxH = 0;
    const plats = [{ x: CW / 2 - 36, y: CH - 34, w: 72, type: 'normal', vx: 0 }];
    for (let i = 1; i < 10; i++) {
      plats.push(makePlat(CH - 34 - i * 48, 0));
    }
    function makePlat(y, diff) {
      const w = Math.max(46, 66 - diff * 3);
      const moving = Math.random() < Math.min(0.45, 0.12 + diff * 0.04);
      const spring = !moving && Math.random() < 0.16;
      return {
        x: 16 + Math.random() * (CW - 32 - w),
        y, w,
        type: spring ? 'spring' : (moving ? 'move' : 'normal'),
        vx: moving ? (Math.random() < 0.5 ? 65 : -65) : 0
      };
    }
    return {
      onDown(x) { targetX = x; },
      onMove(x, _y, _dx, _dy, isDown) { if (isDown) targetX = x; },
      onKey(k) { if (k === 'ArrowLeft') targetX -= 36; if (k === 'ArrowRight') targetX += 36; },
      update(dt) {
        if (env.pointer.down) targetX = env.pointer.x;
        const diff = targetX - px;
        vx = diff * 9;
        px = Math.max(20, Math.min(CW - 20, px + vx * dt));
        vy += 920 * dt;
        py += vy * dt;

        for (const p of plats) {
          if (p.vx) {
            p.x += p.vx * dt;
            if (p.x < 10 || p.x + p.w > CW - 10) p.vx *= -1;
          }
          if (vy > 0 && py + 18 >= p.y && py + 18 <= p.y + 18 && px >= p.x - 10 && px <= p.x + p.w + 10) {
            py = p.y - 18;
            if (p.type === 'spring') {
              vy = -680;
              audio.found();
              env.burst(px, p.y - camY, '#F4B740', 10);
            } else {
              vy = -470;
              audio.pop();
            }
          }
        }

        if (py - camY < CH * 0.42) {
          camY = py - CH * 0.42;
        }
        const curH = Math.max(0, Math.floor(-camY / 10));
        if (curH > maxH) {
          maxH = curH;
          env.setScore(maxH);
        }

        // 새 발판 스폰
        let topY = Infinity;
        for (const p of plats) if (p.y < topY) topY = p.y;
        while (topY > camY - 60) {
          const lv = Math.min(6, maxH / 60);
          topY -= 46 + Math.random() * (14 + lv * 3);
          plats.push(makePlat(topY, lv));
        }
        for (let i = plats.length - 1; i >= 0; i--) {
          if (plats[i].y - camY > CH + 40) plats.splice(i, 1);
        }

        if (py - camY > CH + 35) {
          audio.miss();
          env.gameOver('구름 아래로 떨어졌어요!');
        }
      },
      draw(ctx) {
        const skyRatio = Math.min(1, maxH / 350);
        const grad = ctx.createLinearGradient(0, 0, 0, CH);
        grad.addColorStop(0, skyRatio > 0.6 ? '#2C3E6B' : '#BDE0FE');
        grad.addColorStop(1, skyRatio > 0.6 ? '#5C73A8' : '#F4FAFF');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CW, CH);

        for (const p of plats) {
          const sy = p.y - camY;
          const col = p.type === 'move' ? '#8ECAE6' : '#FFFFFF';
          roundRect(ctx, p.x, sy, p.w, 13, 6.5, col, 'rgba(60,80,110,0.22)', 1.5);
          if (p.type === 'spring') {
            roundRect(ctx, p.x + p.w / 2 - 8, sy - 6, 16, 6, 3, '#F07B4F');
          }
        }
        drawCatSprite(ctx, catImg, px, py - camY, 48, vx < -15);
      }
    };
  }

  // 2. 워터 홉 (Pou Water Hop - 좌:1칸, 우:2칸)
  if (id === 'water_hop') {
    const pads = [true]; // index 0 = 시작 연잎
    for (let i = 1; i < 30; i++) {
      // 연속 두 칸 빈칸 방지!
      if (!pads[i - 1]) pads.push(true);
      else pads.push(Math.random() < 0.62);
    }
    let idx = 0;
    let timer = 1.0;
    let hopAnim = 0;
    let faceRight = true;

    function extendPads() {
      while (pads.length < idx + 25) {
        const last = pads[pads.length - 1];
        if (!last) pads.push(true);
        else pads.push(Math.random() < 0.56);
      }
    }

    function jump(step) {
      idx += step;
      hopAnim = 1;
      extendPads();
      if (!pads[idx]) {
        audio.miss();
        env.burst(CW * 0.35, CH * 0.6, '#72C3DC', 14);
        env.gameOver('풍덩! 연잎이 없는 곳으로 뛰었어요');
        return;
      }
      audio.pop();
      env.addScore(1, CW * 0.34, CH * 0.48, '#2FA884');
      timer = Math.min(1.0, timer + 0.24);
    }

    return {
      onDown(x) {
        faceRight = true;
        jump(x < CW / 2 ? 1 : 2);
      },
      onKey(k) {
        if (k === 'ArrowLeft') jump(1);
        if (k === 'ArrowRight' || k === ' ') jump(2);
      },
      update(dt) {
        const speed = 0.22 + Math.min(0.32, env.getScore() * 0.004);
        timer -= speed * dt;
        if (hopAnim > 0) hopAnim = Math.max(0, hopAnim - dt * 5);
        if (timer <= 0) {
          audio.miss();
          env.gameOver('제한 시간이 다 되었어요!');
        }
      },
      draw(ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, CH);
        g.addColorStop(0, '#BCEBF7');
        g.addColorStop(1, '#79C9E0');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CW, CH);

        // 연잎 그리기 (현재 위치 idx가 왼쪽 x=72에 위치)
        const baseX = 72;
        const stepX = 56;
        const padY = 258;
        for (let i = idx - 1; i <= idx + 5; i++) {
          if (i < 0 || !pads[i]) continue;
          const x = baseX + (i - idx) * stepX;
          ctx.fillStyle = 'rgba(20,80,95,0.16)';
          ctx.beginPath();
          ctx.ellipse(x, padY + 6, 23, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = i === idx ? '#48B88A' : '#63CC9E';
          ctx.beginPath();
          ctx.ellipse(x, padY, 23, 11, 0, 0.2, Math.PI * 1.92);
          ctx.lineTo(x, padY);
          ctx.closePath();
          ctx.fill();
        }

        const bounceY = Math.sin(hopAnim * Math.PI) * 34;
        drawCatSprite(ctx, catImg, baseX, padY - 20 - bounceY, 52, !faceRight);

        // 하단 조작 가이드 버튼
        roundRect(ctx, 16, CH - 64, CW / 2 - 22, 48, 14, 'rgba(255,255,255,0.86)', 'rgba(47,168,132,0.35)', 1.5);
        roundRect(ctx, CW / 2 + 6, CH - 64, CW / 2 - 22, 48, 14, 'rgba(255,255,255,0.86)', 'rgba(47,168,132,0.35)', 1.5);
        ctx.fillStyle = '#266B54';
        ctx.font = '700 14px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('1칸 점프', 16 + (CW / 2 - 22) / 2, CH - 35);
        ctx.fillText('2칸 점프', CW / 2 + 6 + (CW / 2 - 22) / 2, CH - 35);

        drawTimeBar(ctx, timer, '#2FA884');
      }
    };
  }

  // 3. 절벽 질주 (Pou Cliff Dash)
  if (id === 'cliff_dash') {
    const groundY = 290;
    let py = groundY, vy = 0, jumps = 0;
    let speed = 185, dist = 0;
    const obs = [];
    let nextSpawn = 1.0;

    function doJump() {
      if (jumps < 2) {
        vy = jumps === 0 ? -430 : -370;
        jumps++;
        audio.pop();
      }
    }

    return {
      onDown: doJump,
      onKey(k) { if (k === ' ' || k === 'ArrowUp') doJump(); },
      update(dt) {
        speed = Math.min(340, 185 + env.getScore() * 1.1);
        dist += speed * dt;
        env.setScore(Math.floor(dist / 22));

        vy += 1050 * dt;
        py += vy * dt;

        // 구덩이 위에 있는지 체크
        let overGap = false;
        for (const o of obs) {
          if (o.type === 'gap' && 76 > o.x + 8 && 76 < o.x + o.w - 8) {
            overGap = true;
          }
        }

        if (!overGap && py >= groundY && py - vy * dt <= groundY + 12) {
          py = groundY;
          vy = 0;
          jumps = 0;
        }

        nextSpawn -= dt;
        if (nextSpawn <= 0) {
          const isGap = Math.random() < 0.36;
          if (isGap) {
            obs.push({ type: 'gap', x: CW + 20, w: 58 + Math.random() * 26 });
          } else {
            obs.push({ type: 'rock', x: CW + 20, w: 26, h: 28 + Math.random() * 14, star: Math.random() < 0.5 });
          }
          nextSpawn = 0.95 + Math.random() * 0.65;
        }

        for (let i = obs.length - 1; i >= 0; i--) {
          const o = obs[i];
          o.x -= speed * dt;
          if (o.type === 'rock') {
            if (o.star && Math.hypot(76 - (o.x + 13), (py - 20) - (groundY - o.h - 36)) < 26) {
              o.star = false;
              audio.found();
              env.addScore(5, 76, py - 44, '#F4B740');
              env.burst(76, py - 40, '#F4B740', 8);
            }
            if (Math.abs(76 - (o.x + o.w / 2)) < 20 && py - 8 > groundY - o.h) {
              audio.miss();
              env.gameOver('바위에 부딪혔어요!');
              return;
            }
          }
          if (o.x + (o.w || 40) < -30) obs.splice(i, 1);
        }

        if (py > CH + 30) {
          audio.miss();
          env.gameOver('절벽 아래로 떨어졌어요!');
        }
      },
      draw(ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, CH);
        g.addColorStop(0, '#FFE8D6');
        g.addColorStop(1, '#FFF8EE');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CW, CH);

        // 지면
        ctx.fillStyle = '#8CCB82';
        ctx.fillRect(0, groundY, CW, 16);
        ctx.fillStyle = '#C9966B';
        ctx.fillRect(0, groundY + 16, CW, CH - groundY);

        for (const o of obs) {
          if (o.type === 'gap') {
            ctx.fillStyle = '#FFF8EE';
            ctx.fillRect(o.x, groundY - 2, o.w, CH - groundY + 4);
          } else {
            roundRect(ctx, o.x, groundY - o.h, o.w, o.h, 8, '#8E7D70', '#5E4F44', 1.5);
            if (o.star) drawStarShape(ctx, o.x + 13, groundY - o.h - 36, 10, '#F4B740');
          }
        }

        drawCatSprite(ctx, catImg, 76, py - 22, 48, false, vy * 0.0005);
      }
    };
  }

  // 4. 구름 날기 (Pou Cloud Pass)
  if (id === 'cloud_flap') {
    let py = CH / 2, vy = -120;
    const gates = [];
    let spawnT = 0.4;

    function flap() {
      vy = -285;
      audio.pop();
    }

    return {
      onDown: flap,
      onKey(k) { if (k === ' ' || k === 'ArrowUp') flap(); },
      update(dt) {
        vy += 760 * dt;
        py += vy * dt;

        spawnT -= dt;
        if (spawnT <= 0) {
          const gapH = Math.max(106, 130 - env.getScore() * 1.2);
          const gapY = 64 + Math.random() * (CH - 128 - gapH);
          gates.push({ x: CW + 20, gapY, gapH, passed: false });
          spawnT = 1.45;
        }

        for (let i = gates.length - 1; i >= 0; i--) {
          const g = gates[i];
          g.x -= 145 * dt;
          if (!g.passed && g.x + 22 < 86) {
            g.passed = true;
            audio.found();
            env.addScore(1, 86, py - 26, '#6B7FD7');
          }
          if (86 + 15 > g.x && 86 - 15 < g.x + 42) {
            if (py - 15 < g.gapY || py + 15 > g.gapY + g.gapH) {
              audio.miss();
              env.gameOver('기둥에 쿵 부딪혔어요!');
              return;
            }
          }
          if (g.x < -50) gates.splice(i, 1);
        }

        if (py < 14 || py > CH - 14) {
          audio.miss();
          env.gameOver('하늘 경계를 벗어났어요!');
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#EAF0FF';
        ctx.fillRect(0, 0, CW, CH);

        for (const g of gates) {
          roundRect(ctx, g.x, -6, 42, g.gapY + 6, 10, '#93A5E8', '#6B7FD7', 1.5);
          roundRect(ctx, g.x, g.gapY + g.gapH, 42, CH - (g.gapY + g.gapH) + 6, 10, '#93A5E8', '#6B7FD7', 1.5);
        }
        drawCatSprite(ctx, catImg, 86, py, 44, false, Math.max(-0.4, Math.min(0.45, vy * 0.0012)));
      }
    };
  }

  // 5. 스카이 낙하 (Pou Free Fall)
  if (id === 'free_fall') {
    let px = CW / 2, targetX = CW / 2;
    let fallDist = 0, lives = 3;
    const objs = [];
    let spawnT = 0.3;

    return {
      onDown(x) { targetX = x; },
      onMove(x, _y, _dx, _dy, down) { if (down) targetX = x; },
      update(dt) {
        if (env.pointer.down) targetX = env.pointer.x;
        px += (targetX - px) * Math.min(1, dt * 11);
        px = Math.max(22, Math.min(CW - 22, px));

        const spd = 165 + Math.min(140, env.getScore() * 0.9);
        fallDist += spd * dt;
        spawnT -= dt;
        if (spawnT <= 0) {
          const isStorm = Math.random() < 0.42;
          objs.push({
            type: isStorm ? 'storm' : 'star',
            x: 26 + Math.random() * (CW - 52),
            y: CH + 24,
            w: isStorm ? 56 : 24
          });
          spawnT = 0.42;
        }

        for (let i = objs.length - 1; i >= 0; i--) {
          const o = objs[i];
          o.y -= spd * dt;
          if (o.type === 'star' && Math.hypot(px - o.x, 96 - o.y) < 28) {
            audio.found();
            env.addScore(10, o.x, o.y, '#8765C9');
            env.burst(o.x, o.y, '#F4B740', 8);
            objs.splice(i, 1);
            continue;
          }
          if (o.type === 'storm' && Math.abs(px - o.x) < 34 && Math.abs(96 - o.y) < 22) {
            audio.miss();
            lives--;
            env.burst(px, 96, '#6E6A7C', 10);
            objs.splice(i, 1);
            if (lives <= 0) {
              env.gameOver('먹구름에 휩쓸렸어요!');
              return;
            }
            continue;
          }
          if (o.y < -30) objs.splice(i, 1);
        }
      },
      draw(ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, CH);
        g.addColorStop(0, '#EDE4FF');
        g.addColorStop(1, '#D5E8FF');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CW, CH);

        for (const o of objs) {
          if (o.type === 'star') {
            drawStarShape(ctx, o.x, o.y, 12, '#F4B740');
          } else {
            roundRect(ctx, o.x - 28, o.y - 12, 56, 24, 12, '#69657D');
            ctx.fillStyle = '#FFE066';
            ctx.font = '700 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚡', o.x, o.y + 5);
          }
        }

        // 낙하산 + 고양이
        ctx.fillStyle = '#FF9EB5';
        ctx.beginPath();
        ctx.arc(px, 64, 22, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#8C7A6B';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px - 18, 64); ctx.lineTo(px - 6, 86);
        ctx.moveTo(px + 18, 64); ctx.lineTo(px + 6, 86);
        ctx.stroke();
        drawCatSprite(ctx, catImg, px, 98, 44);
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // 6. 언덕 카트 (Pou Hill Drive)
  if (id === 'hill_drive') {
    let worldX = 0, speed = 80, angle = 0, angVel = 0;
    let fuel = 1.0, nextCoinX = 200, nextFuelX = 650;
    const coins = [];

    function hillY(wx) {
      return 275 + Math.sin(wx * 0.011) * 32 + Math.sin(wx * 0.023 + 1.2) * 16;
    }

    return {
      update(dt) {
        const gas = env.pointer.down && env.pointer.x >= CW / 2;
        const brake = env.pointer.down && env.pointer.x < CW / 2;

        if (gas) { speed += 170 * dt; angVel -= 1.8 * dt; }
        else if (brake) { speed -= 210 * dt; angVel += 2.0 * dt; }
        else { speed -= 45 * dt; }

        speed = Math.max(0, Math.min(285, speed));
        worldX += speed * dt;

        const y1 = hillY(worldX - 14);
        const y2 = hillY(worldX + 14);
        const targetAngle = Math.atan2(y2 - y1, 28);
        angVel += (targetAngle - angle) * 9 * dt;
        angVel *= 0.90;
        angle += angVel * dt;

        if (Math.abs(angle) > 1.28) {
          audio.miss();
          env.gameOver('카트가 뒤집어졌어요!');
          return;
        }

        fuel -= dt * 0.055;
        if (fuel <= 0) {
          audio.miss();
          env.gameOver('연료가 바닥났어요!');
          return;
        }

        while (nextCoinX < worldX + CW) {
          const isFuel = nextCoinX >= nextFuelX;
          if (isFuel) nextFuelX += 650;
          coins.push({ wx: nextCoinX, isFuel });
          nextCoinX += 110 + Math.random() * 60;
        }

        for (let i = coins.length - 1; i >= 0; i--) {
          const c = coins[i];
          if (Math.abs(c.wx - worldX) < 28) {
            if (c.isFuel) {
              fuel = Math.min(1, fuel + 0.45);
              audio.chime();
              env.popup('⚡충전!', 95, hillY(worldX) - 46, '#4CB07A');
            } else {
              audio.found();
              env.addScore(10, 95, hillY(worldX) - 44, '#5CA64B');
            }
            coins.splice(i, 1);
            continue;
          }
          if (c.wx < worldX - 120) coins.splice(i, 1);
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#EAF7EA';
        ctx.fillRect(0, 0, CW, CH);

        ctx.fillStyle = '#90CF7E';
        ctx.beginPath();
        ctx.moveTo(0, CH);
        for (let sx = 0; sx <= CW; sx += 8) {
          const wx = worldX + (sx - 95);
          ctx.lineTo(sx, hillY(wx));
        }
        ctx.lineTo(CW, CH);
        ctx.closePath();
        ctx.fill();

        for (const c of coins) {
          const sx = 95 + (c.wx - worldX);
          const sy = hillY(c.wx) - 24;
          if (c.isFuel) {
            roundRect(ctx, sx - 10, sy - 10, 20, 20, 5, '#4CB07A', '#fff', 1.5);
          } else {
            drawStarShape(ctx, sx, sy, 10, '#F4B740');
          }
        }

        const cy = hillY(worldX) - 16;
        ctx.save();
        ctx.translate(95, cy);
        ctx.rotate(angle);
        drawCatSprite(ctx, catImg, 0, -18, 42);
        roundRect(ctx, -22, -6, 44, 14, 6, '#F07B4F', '#3B2F26', 1.5);
        ctx.fillStyle = '#3B2F26';
        ctx.beginPath(); ctx.arc(-13, 10, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(13, 10, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        roundRect(ctx, 16, CH - 54, 110, 40, 12, 'rgba(255,255,255,0.82)');
        roundRect(ctx, CW - 126, CH - 54, 110, 40, 12, 'rgba(255,255,255,0.82)');
        ctx.fillStyle = '#3B2F26';
        ctx.font = '700 13px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('브레이크', 71, CH - 29);
        ctx.fillText('가속 ▶', CW - 71, CH - 29);

        drawTimeBar(ctx, fuel, '#5CA64B');
      }
    };
  }

  // 7. 먹보 냥이 (Pou Food Drop)
  if (id === 'food_drop') {
    const foodSprites = ['soup_2', 'bakery_2', 'bakery_3', 'tea_3', 'bakery_4'].map(k => getSprite(`./assets/items/${k}.png`));
    let px = CW / 2, targetX = CW / 2, lives = 3;
    const drops = [];
    let spawnT = 0.3;

    return {
      onDown(x) { targetX = x; },
      onMove(x, _y, _dx, _dy, down) { if (down) targetX = x; },
      update(dt) {
        if (env.pointer.down) targetX = env.pointer.x;
        px += (targetX - px) * Math.min(1, dt * 14);
        px = Math.max(28, Math.min(CW - 28, px));

        spawnT -= dt;
        if (spawnT <= 0) {
          const bad = Math.random() < 0.25;
          drops.push({
            x: 26 + Math.random() * (CW - 52),
            y: -20,
            vy: 145 + Math.min(150, env.getScore() * 2.2) + Math.random() * 45,
            bad,
            img: foodSprites[Math.floor(Math.random() * foodSprites.length)]
          });
          spawnT = Math.max(0.34, 0.72 - env.getScore() * 0.004);
        }

        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.y += d.vy * dt;
          if (Math.hypot(d.x - px, d.y - (CH - 54)) < 32) {
            if (d.bad) {
              audio.miss();
              lives--;
              env.burst(px, CH - 60, '#555', 10);
              if (lives <= 0) {
                env.gameOver('탄 음식을 삼켰어요!');
                return;
              }
            } else {
              audio.found();
              env.addScore(3, d.x, d.y - 10, '#E88B38');
              env.burst(d.x, d.y, '#FFD166', 6);
            }
            drops.splice(i, 1);
            continue;
          }
          if (d.y > CH + 24) {
            if (!d.bad) {
              lives--;
              audio.miss();
              if (lives <= 0) {
                env.gameOver('간식을 너무 많이 놓쳤어요!');
                return;
              }
            }
            drops.splice(i, 1);
          }
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#FFF8EE';
        ctx.fillRect(0, 0, CW, CH);
        ctx.fillStyle = '#F0E2D0';
        ctx.fillRect(0, CH - 24, CW, 24);

        for (const d of drops) {
          if (d.bad) {
            roundRect(ctx, d.x - 14, d.y - 14, 28, 28, 14, '#463F3A');
            ctx.fillStyle = '#FF6B6B';
            ctx.font = '700 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('✕', d.x, d.y + 5);
          } else if (d.img && d.img.complete) {
            ctx.drawImage(d.img, d.x - 18, d.y - 18, 36, 36);
          } else {
            drawFishTreat(ctx, d.x, d.y, 13);
          }
        }

        drawCatSprite(ctx, catImg, px, CH - 52, 58);
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // 8. 3레인 산책 (Pou Pet Walk / Garden Dash)
  if (id === 'garden_dash') {
    const lanes = [CW * 0.2, CW * 0.5, CW * 0.8];
    let lane = 1, curX = lanes[1], lives = 3;
    const items = [];
    let spawnT = 0.3;

    return {
      onDown(x) {
        if (x < CW * 0.35) lane = 0;
        else if (x > CW * 0.65) lane = 2;
        else lane = 1;
        audio.pop();
      },
      onSwipe(dir) {
        if (dir === 'left') lane = Math.max(0, lane - 1);
        if (dir === 'right') lane = Math.min(2, lane + 1);
      },
      onKey(k) {
        if (k === 'ArrowLeft') lane = Math.max(0, lane - 1);
        if (k === 'ArrowRight') lane = Math.min(2, lane + 1);
      },
      update(dt) {
        curX += (lanes[lane] - curX) * Math.min(1, dt * 15);
        const spd = 190 + Math.min(160, env.getScore() * 2.2);

        spawnT -= dt;
        if (spawnT <= 0) {
          const l = Math.floor(Math.random() * 3);
          const isObstacle = Math.random() < 0.45;
          items.push({ lane: l, x: lanes[l], y: -24, bad: isObstacle });
          spawnT = Math.max(0.36, 0.72 - env.getScore() * 0.004);
        }

        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.y += spd * dt;
          if (Math.hypot(it.x - curX, it.y - (CH - 62)) < 28) {
            if (it.bad) {
              audio.miss();
              lives--;
              env.burst(curX, CH - 62, '#6BA368', 10);
              if (lives <= 0) {
                env.gameOver('수풀 장애물에 걸렸어요!');
                return;
              }
            } else {
              audio.found();
              env.addScore(4, it.x, it.y, '#469E65');
            }
            items.splice(i, 1);
            continue;
          }
          if (it.y > CH + 30) items.splice(i, 1);
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#E8F5E9';
        ctx.fillRect(0, 0, CW, CH);
        roundRect(ctx, 24, 0, CW - 48, CH, 0, '#FAF3E8');

        ctx.strokeStyle = '#E2D5C3';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(CW * 0.35, 0); ctx.lineTo(CW * 0.35, CH);
        ctx.moveTo(CW * 0.65, 0); ctx.lineTo(CW * 0.65, CH);
        ctx.stroke();
        ctx.setLineDash([]);

        for (const it of items) {
          if (it.bad) {
            roundRect(ctx, it.x - 22, it.y - 14, 44, 28, 12, '#63A375', '#3D734D', 1.5);
          } else {
            drawFishTreat(ctx, it.x, it.y, 13, '#F07B4F');
          }
        }
        drawCatSprite(ctx, catImg, curX, CH - 62, 54);
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // 9. 슈팅 스타 골 (Pou Goal)
  if (id === 'penalty_flick') {
    let bx = CW / 2, by = CH - 64, bvx = 0, bvy = 0, shooting = false;
    let kx = CW / 2, kDir = 1, lives = 3;

    function resetBall() {
      bx = 70 + Math.random() * (CW - 140);
      by = CH - 64;
      bvx = 0; bvy = 0;
      shooting = false;
    }

    return {
      onSwipe(_dir, dx, dy) {
        if (shooting || dy >= -15) return;
        shooting = true;
        bvx = Math.max(-240, Math.min(240, dx * 2.2));
        bvy = Math.min(-340, Math.max(-520, dy * 2.8));
        audio.pop();
      },
      onDown(x, y) {
        if (!shooting && y < CH - 120) {
          shooting = true;
          bvx = (x - bx) * 1.9;
          bvy = -420;
          audio.pop();
        }
      },
      update(dt) {
        const kSpd = 95 + Math.min(150, env.getScore() * 12);
        kx += kDir * kSpd * dt;
        if (kx < 88) { kx = 88; kDir = 1; }
        if (kx > CW - 88) { kx = CW - 88; kDir = -1; }

        if (shooting) {
          bx += bvx * dt;
          by += bvy * dt;

          // 키퍼 수비 체크
          if (Math.abs(by - 108) < 22 && Math.abs(bx - kx) < 30) {
            audio.miss();
            lives--;
            env.popup('막혔다!', kx, 90, '#EF5D6C');
            if (lives <= 0) { env.gameOver('3번 막혔어요!'); return; }
            resetBall();
            return;
          }

          // 골라인 통과 체크
          if (by <= 74) {
            if (bx >= 64 && bx <= CW - 64) {
              audio.fanfare();
              env.addScore(1, bx, 72, '#3988C4');
              env.burst(bx, 74, '#F4B740', 12);
            } else {
              audio.miss();
              lives--;
              env.popup('빗나감!', Math.max(40, Math.min(CW - 40, bx)), 76, '#EF5D6C');
              if (lives <= 0) { env.gameOver('슛 기회를 모두 썼어요!'); return; }
            }
            resetBall();
          }
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#8FD19E';
        ctx.fillRect(0, 0, CW, CH);
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(48, 68, CW - 96, 110);

        // 골대
        roundRect(ctx, 58, 42, CW - 116, 36, 6, 'rgba(255,255,255,0.28)', '#FFFFFF', 4);

        // 골키퍼 고양이
        drawCatSprite(ctx, catImg, kx, 106, 48);

        // 축구공
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#3B2F26';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawStarShape(ctx, bx, by, 7, '#3988C4');

        if (!shooting) {
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.font = '700 12px Jua, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('공을 골대 쪽으로 밀어 슛!', CW / 2, CH - 22);
        }
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // 10. 간식 슬라이스 (Snack Slice)
  if (id === 'snack_slice') {
    const items = [];
    const trail = [];
    let spawnT = 0.4, lives = 3;

    return {
      onMove(x, y, _dx, _dy, down) {
        if (!down) return;
        trail.push({ x, y, life: 0.22 });
        for (const it of items) {
          if (it.sliced) continue;
          if (Math.hypot(it.x - x, it.y - y) < 26) {
            it.sliced = true;
            if (it.bomb) {
              audio.miss();
              env.burst(it.x, it.y, '#3B2F26', 16);
              env.gameOver('폭탄을 베어버렸어요!');
              return;
            }
            audio.found();
            env.addScore(3, it.x, it.y, '#DF5A78');
            env.burst(it.x, it.y, it.color, 10);
          }
        }
      },
      update(dt) {
        spawnT -= dt;
        if (spawnT <= 0) {
          const count = 1 + (Math.random() < 0.35 ? 1 : 0);
          const colors = ['#FF8DA5', '#F4B740', '#6AC496', '#8AB6F9'];
          for (let k = 0; k < count; k++) {
            const x = 50 + Math.random() * (CW - 100);
            items.push({
              x, y: CH + 20,
              vx: (CW / 2 - x) * (0.4 + Math.random() * 0.4),
              vy: -(440 + Math.random() * 100),
              bomb: Math.random() < 0.2,
              color: colors[Math.floor(Math.random() * colors.length)],
              sliced: false
            });
          }
          spawnT = 0.95;
        }

        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.x += it.vx * dt;
          it.y += it.vy * dt;
          it.vy += 560 * dt;
          if (it.y > CH + 36) {
            if (!it.sliced && !it.bomb && it.vy > 0) {
              lives--;
              audio.miss();
              if (lives <= 0) { env.gameOver('간식을 3번 놓쳤어요!'); return; }
            }
            items.splice(i, 1);
          }
        }

        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= dt;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#FFF6F8';
        ctx.fillRect(0, 0, CW, CH);

        for (const it of items) {
          if (it.sliced) continue;
          if (it.bomb) {
            ctx.fillStyle = '#3B2F26';
            ctx.beginPath(); ctx.arc(it.x, it.y, 17, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#FF5C5C';
            ctx.font = '700 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('💣', it.x, it.y + 5);
          } else {
            drawFishTreat(ctx, it.x, it.y, 17, it.color);
          }
        }

        if (trail.length > 1) {
          ctx.strokeStyle = '#DF5A78';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          trail.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();
        }
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // 11. 별빛 벽돌깨기 (Star Breaker)
  if (id === 'star_breaker') {
    let padX = CW / 2, bx = CW / 2, by = CH - 75, bvx = 145, bvy = -225;
    let bricks = [], lives = 3;
    const cols = 6, bw = (CW - 36) / cols;

    function buildWave() {
      const palette = ['#FF9EB5', '#F4B740', '#7FD1AE', '#90B8F8', '#B89EEB'];
      bricks = [];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < cols; c++) {
          bricks.push({
            x: 18 + c * bw + 2,
            y: 48 + r * 22,
            w: bw - 4,
            h: 17,
            color: palette[r % palette.length]
          });
        }
      }
    }
    buildWave();

    return {
      onDown(x) { padX = x; },
      onMove(x, _y, _dx, _dy, down) { if (down) padX = x; },
      update(dt) {
        if (env.pointer.down) padX = env.pointer.x;
        padX = Math.max(38, Math.min(CW - 38, padX));

        bx += bvx * dt;
        by += bvy * dt;
        if (bx < 10) { bx = 10; bvx *= -1; }
        if (bx > CW - 10) { bx = CW - 10; bvx *= -1; }
        if (by < 10) { by = 10; bvy *= -1; }

        // 패들 충돌
        if (bvy > 0 && by >= CH - 52 && by <= CH - 38 && Math.abs(bx - padX) < 42) {
          by = CH - 52;
          bvy = -Math.abs(bvy);
          bvx = (bx - padX) * 5.2;
          audio.pop();
        }

        // 벽돌 충돌
        for (let i = bricks.length - 1; i >= 0; i--) {
          const b = bricks[i];
          if (bx + 7 > b.x && bx - 7 < b.x + b.w && by + 7 > b.y && by - 7 < b.y + b.h) {
            bvy *= -1;
            audio.found();
            env.addScore(2, b.x + b.w / 2, b.y, '#7E5CC4');
            env.burst(b.x + b.w / 2, b.y + 8, b.color, 6);
            bricks.splice(i, 1);
            if (bricks.length === 0) {
              audio.fanfare();
              env.addScore(20, CW / 2, CH / 2, '#F4B740');
              buildWave();
            }
            break;
          }
        }

        if (by > CH + 20) {
          lives--;
          audio.miss();
          if (lives <= 0) { env.gameOver('공을 모두 놓쳤어요!'); return; }
          bx = padX; by = CH - 70; bvx = 135; bvy = -230;
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#F7F3FF';
        ctx.fillRect(0, 0, CW, CH);

        for (const b of bricks) {
          roundRect(ctx, b.x, b.y, b.w, b.h, 5, b.color);
        }

        roundRect(ctx, padX - 38, CH - 44, 76, 12, 6, '#7E5CC4');
        drawStarShape(ctx, bx, by, 9, '#F4B740');
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // 12. 털실 꼬리잡기 (Yarn Snake)
  if (id === 'yarn_snake') {
    const cols = 15, rows = 15, cell = 20;
    const ox = (CW - cols * cell) / 2, oy = 26;
    let snake = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
    let dir = { x: 1, y: 0 }, nextDir = { x: 1, y: 0 };
    let food = spawnFood();
    let stepT = 0;

    function spawnFood() {
      while (true) {
        const fx = Math.floor(Math.random() * cols);
        const fy = Math.floor(Math.random() * rows);
        if (!snake.some(s => s.x === fx && s.y === fy)) return { x: fx, y: fy };
      }
    }

    function setDir(nx, ny) {
      if (nx === -dir.x && ny === -dir.y) return;
      nextDir = { x: nx, y: ny };
    }

    return {
      onSwipe(d) {
        if (d === 'up') setDir(0, -1);
        if (d === 'down') setDir(0, 1);
        if (d === 'left') setDir(-1, 0);
        if (d === 'right') setDir(1, 0);
      },
      onDown(x, y) {
        // 하단 미니 방향패드 터치 지원
        if (y > oy + rows * cell + 4) {
          const dx = x - CW / 2;
          const dy = y - (CH - 36);
          if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
          else setDir(0, dy > 0 ? 1 : -1);
        }
      },
      onKey(k) {
        if (k === 'ArrowUp') setDir(0, -1);
        if (k === 'ArrowDown') setDir(0, 1);
        if (k === 'ArrowLeft') setDir(-1, 0);
        if (k === 'ArrowRight') setDir(1, 0);
      },
      update(dt) {
        stepT += dt;
        const interval = Math.max(0.095, 0.165 - env.getScore() * 0.002);
        if (stepT < interval) return;
        stepT = 0;
        dir = nextDir;

        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || snake.some(s => s.x === head.x && s.y === head.y)) {
          audio.miss();
          env.gameOver('벽이나 털실 꼬리에 부딪혔어요!');
          return;
        }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
          audio.found();
          env.addScore(1, ox + head.x * cell + 10, oy + head.y * cell, '#D96B43');
          food = spawnFood();
        } else {
          snake.pop();
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#FFF6F0';
        ctx.fillRect(0, 0, CW, CH);
        roundRect(ctx, ox - 4, oy - 4, cols * cell + 8, rows * cell + 8, 10, '#FFFFFF', '#E6D6C6', 2);

        // 먹이 털실
        ctx.fillStyle = '#F4B740';
        ctx.beginPath();
        ctx.arc(ox + food.x * cell + cell / 2, oy + food.y * cell + cell / 2, 7.5, 0, Math.PI * 2);
        ctx.fill();

        snake.forEach((s, i) => {
          const sx = ox + s.x * cell + cell / 2;
          const sy = oy + s.y * cell + cell / 2;
          if (i === 0) {
            drawCatSprite(ctx, catImg, sx, sy, 26);
          } else {
            ctx.fillStyle = i % 2 === 0 ? '#F07B4F' : '#F6A583';
            ctx.beginPath();
            ctx.arc(sx, sy, 8, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        // 하단 십자 터치 버튼
        const cy = CH - 35;
        roundRect(ctx, CW / 2 - 78, cy - 18, 44, 36, 10, '#F0E4D8');
        roundRect(ctx, CW / 2 + 34, cy - 18, 44, 36, 10, '#F0E4D8');
        roundRect(ctx, CW / 2 - 22, cy - 26, 44, 24, 8, '#F0E4D8');
        roundRect(ctx, CW / 2 - 22, cy + 2, 44, 24, 8, '#F0E4D8');
        ctx.fillStyle = '#5E4B3C';
        ctx.font = '700 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('◀', CW / 2 - 56, cy + 4);
        ctx.fillText('▶', CW / 2 + 56, cy + 4);
        ctx.fillText('▲', CW / 2, cy - 10);
        ctx.fillText('▼', CW / 2, cy + 18);
      }
    };
  }

  return null;
}
