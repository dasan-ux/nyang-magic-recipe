// 냥이네 마법의 레시피 - Pou · 미니게임천국 스타일 액션 · 점프 10종 미니게임 (dt 물리 · Game Juice · 3단계 난이도)

import {
  roundRect, drawCatSprite, drawStarShape,
  drawLivesHUD, getSprite
} from './arcadeEngine.js';
import {
  drawBevelBox, drawFluffyCloud, drawSpringPad, drawStormCloud,
  drawShinyCoin, drawPlumpFish, drawCartoonBomb,
  drawYarnBall, drawMeadowBackdrop
} from './arcadeArt.js';

export function createActionGame(id, env) {
  const { CW, CH, catImg, audio } = env;

  // =========================================================================
  // 1. 스카이 점프 (Pixepal 스타일 · dt 물리 보정 · 스쿼시&스트레치 · 3단계 난이도)
  // =========================================================================
  if (id === 'sky_jump') {
    const PIXEL_INK = '#3A2838';
    const PIXEL_STEP = 4;

    let px = CW / 2;
    let py = CH - 80;
    let vx = 0;
    let vy = -460;
    let targetX = px;
    let camY = 0;
    let maxH = 0;

    const STRETCH_DURATION = 0.15;
    let stretchTimer = 0;

    const bgStars = Array.from({ length: 24 }, (_, i) => ({
      x: Math.floor(((i * 53 + 19) % CW) / PIXEL_STEP) * PIXEL_STEP,
      y: Math.floor(((i * 79 + 31) % CH) / PIXEL_STEP) * PIXEL_STEP,
      size: (i % 2 === 0 ? 2 : 3) * PIXEL_STEP * 0.5,
      phase: i * 0.7
    }));
    const farClouds = [
      { x: 56, y: 110, w: 68, h: 18, speed: 12, dir: 1 },
      { x: 235, y: 235, w: 56, h: 16, speed: 9, dir: -1 },
      { x: 145, y: 340, w: 74, h: 20, speed: 14, dir: 1 }
    ];

    const dustParticles = [];

    function spawnWhiteDust5(worldX, worldY) {
      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI + (i / 4) * Math.PI + (Math.random() - 0.5) * 0.25;
        const spd = 34 + Math.random() * 48;
        dustParticles.push({
          x: worldX + (i - 2) * 5,
          y: worldY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          r: 4 + (i % 2) * 1.5,
          life: 0.36 + Math.random() * 0.1,
          maxLife: 0.46
        });
      }
    }

    function makePlat(y, scoreNow) {
      const stage = scoreNow < 500 ? 1 : (scoreNow < 1500 ? 2 : 3);
      const progress = Math.min(1, scoreNow / 2500);
      const w = Math.max(44, Math.round(70 - progress * 22));

      let type = 'normal';
      let moveVx = 0;
      let spring = false;

      if (stage === 1) {
        type = 'normal';
      } else if (stage === 2) {
        const moveChance = Math.min(0.45, 0.18 + ((scoreNow - 500) / 1000) * 0.25);
        if (Math.random() < moveChance) {
          type = 'move';
          const spd = 58 + ((scoreNow - 500) / 1000) * 48;
          moveVx = (Math.random() < 0.5 ? 1 : -1) * spd;
        } else if (Math.random() < 0.22) {
          spring = true;
        }
      } else {
        const r = Math.random();
        if (r < 0.24) {
          type = 'crumble';
        } else if (r < 0.62) {
          type = 'move';
          const spd = 92 + Math.min(68, ((scoreNow - 1500) / 1500) * 68);
          moveVx = (Math.random() < 0.5 ? 1 : -1) * spd;
        } else if (Math.random() < 0.24) {
          spring = true;
        }
      }

      const star = !spring && type !== 'crumble' && Math.random() < (stage === 1 ? 0.28 : 0.22);

      return {
        x: 16 + Math.random() * Math.max(8, CW - 32 - w),
        y,
        w,
        type,
        vx: moveVx,
        spring,
        star,
        crumbling: false,
        crumbleTimer: 0,
        crumbleVy: 0,
        alpha: 1
      };
    }

    const crows = [];
    let crowSpawnCooldown = 2.4;

    function spawnCrow(yPos, scoreNow) {
      const goRight = Math.random() < 0.5;
      const spd = 82 + Math.min(65, ((scoreNow - 1500) / 1500) * 65);
      crows.push({
        x: goRight ? -24 : CW + 24,
        y: yPos,
        vx: goRight ? spd : -spd,
        baseY: yPos,
        wingPhase: Math.random() * Math.PI * 2,
        stomped: false
      });
    }

    const plats = [
      {
        x: CW / 2 - 40,
        y: CH - 34,
        w: 80,
        type: 'normal',
        vx: 0,
        spring: false,
        star: false,
        crumbling: false,
        crumbleTimer: 0,
        crumbleVy: 0,
        alpha: 1
      }
    ];
    for (let i = 1; i < 10; i++) {
      plats.push(makePlat(CH - 34 - i * 48, 0));
    }

    function triggerJump(jumpVel, platX, platY, isSpring = false) {
      vy = jumpVel;
      stretchTimer = STRETCH_DURATION;
      spawnWhiteDust5(platX, platY);
      if (isSpring) {
        audio.found();
        if (env.ring) env.ring(platX, platY - camY, '#FFCA45', 32);
      } else {
        audio.pop();
      }
    }

    return {
      onDown(x) { targetX = x; },
      onMove(x, _y, _dx, _dy, isDown) { if (isDown) targetX = x; },
      onKey(k) {
        if (k === 'ArrowLeft') targetX -= 38;
        if (k === 'ArrowRight') targetX += 38;
      },
      update(dt) {
        if (env.pointer.down) targetX = env.pointer.x;

        const steer = Math.max(-14, Math.min(14, (targetX - px) * 0.11));
        vx = steer * 110;
        px = Math.max(20, Math.min(CW - 20, px + vx * dt));

        vy += 940 * dt;
        py += vy * dt;

        if (stretchTimer > 0) {
          stretchTimer = Math.max(0, stretchTimer - dt);
        }

        for (const fc of farClouds) {
          fc.x += fc.speed * fc.dir * dt;
          if (fc.x < -55) fc.x = CW + 55;
          if (fc.x > CW + 55) fc.x = -55;
        }

        for (let i = dustParticles.length - 1; i >= 0; i--) {
          const dp = dustParticles[i];
          dp.life -= dt;
          if (dp.life <= 0) {
            dustParticles.splice(i, 1);
            continue;
          }
          dp.x += dp.vx * dt;
          dp.y += dp.vy * dt;
          dp.vx *= Math.pow(0.25, dt);
          dp.vy += 90 * dt;
        }

        for (let i = plats.length - 1; i >= 0; i--) {
          const p = plats[i];

          if (p.vx) {
            p.x += p.vx * dt;
            if (p.x < 12) {
              p.x = 12;
              p.vx = Math.abs(p.vx);
            } else if (p.x + p.w > CW - 12) {
              p.x = CW - 12 - p.w;
              p.vx = -Math.abs(p.vx);
            }
          }

          if (p.crumbling) {
            p.crumbleTimer += dt;
            p.crumbleVy += 680 * dt;
            p.y += p.crumbleVy * dt;
            p.alpha = Math.max(0, 1 - p.crumbleTimer / 0.45);
            if (p.crumbleTimer >= 0.45) {
              plats.splice(i, 1);
            }
            continue;
          }

          if (p.star && Math.hypot(px - (p.x + p.w / 2), py - (p.y - 24)) < 26) {
            p.star = false;
            audio.found();
            maxH += 15;
            env.setScore(maxH);
            env.popup('+15', p.x + p.w / 2, p.y - camY - 26, '#FFCA45');
            env.burst(p.x + p.w / 2, p.y - camY - 22, '#FFCA45', 8);
          }

          if (vy > 0 && py + 18 >= p.y && py + 18 <= p.y + 18 && px >= p.x - 10 && px <= p.x + p.w + 10) {
            py = p.y - 18;
            if (p.type === 'crumble') {
              p.crumbling = true;
              triggerJump(-485, px, p.y, false);
              env.popup('부서지는 구름!', px, p.y - camY - 22, '#FFD08A');
            } else if (p.spring) {
              triggerJump(-715, p.x + p.w / 2, p.y - 8, true);
              env.popup('스프링 점프!', p.x + p.w / 2, p.y - camY - 28, '#FF7B6B');
            } else {
              triggerJump(-485, px, p.y, false);
            }
          }
        }

        if (maxH >= 1500) {
          crowSpawnCooldown -= dt;
          if (crowSpawnCooldown <= 0 && crows.length < 2) {
            const spawnY = camY - 24 - Math.random() * 90;
            spawnCrow(spawnY, maxH);
            crowSpawnCooldown = Math.max(1.8, 3.3 - ((maxH - 1500) / 1500) * 1.1);
          }
        }

        for (let i = crows.length - 1; i >= 0; i--) {
          const cr = crows[i];
          cr.x += cr.vx * dt;
          cr.wingPhase += 16 * dt;
          cr.y = cr.baseY + Math.sin(cr.wingPhase * 0.35) * 8;

          const dx = Math.abs(px - cr.x);
          const dy = py - cr.y;

          if (!cr.stomped && dx < 22 && Math.abs(dy) < 20) {
            if (vy > 0 && dy < 2) {
              cr.stomped = true;
              maxH += 35;
              env.setScore(maxH);
              triggerJump(-560, cr.x, cr.y + 10, true);
              env.popup('+35 까마귀 밟기!', cr.x, cr.y - camY - 24, '#FFE066');
            } else {
              audio.miss();
              if (env.shake) env.shake(9);
              if (env.flash) env.flash('#FF6B6B', 0.25);
              env.burst(px, py - camY, '#4A3B52', 12);
              env.gameOver('날아다니는 까마귀와 부딪혔어요!');
              return;
            }
          }

          if (cr.stomped) {
            cr.y += 260 * dt;
          }

          if (cr.x < -50 || cr.x > CW + 50 || cr.y - camY > CH + 60) {
            crows.splice(i, 1);
          }
        }

        if (py - camY < CH * 0.42) {
          camY = py - CH * 0.42;
        }
        const heightScore = Math.max(0, Math.floor(-camY / 10));
        if (heightScore > maxH) {
          maxH = heightScore;
          env.setScore(maxH);
        }

        let topY = Infinity;
        for (const p of plats) {
          if (!p.crumbling && p.y < topY) topY = p.y;
        }
        const stage = maxH < 500 ? 1 : (maxH < 1500 ? 2 : 3);
        while (topY > camY - 60) {
          const gapBase = stage === 1 ? 45 : (stage === 2 ? 48 : 52);
          const gapRand = stage === 1 ? 12 : (stage === 2 ? 18 : 24);
          topY -= gapBase + Math.random() * gapRand;
          plats.push(makePlat(topY, maxH));
        }
        for (let i = plats.length - 1; i >= 0; i--) {
          if (plats[i].y - camY > CH + 50) {
            plats.splice(i, 1);
          }
        }

        if (py - camY > CH + 35) {
          audio.miss();
          if (env.shake) env.shake(7);
          env.gameOver('구름 아래로 떨어졌어요!');
        }
      },
      draw(ctx) {
        const hRatio = Math.min(1, maxH / 1800);
        const grad = ctx.createLinearGradient(0, 0, 0, CH);
        if (hRatio < 0.45) {
          grad.addColorStop(0, '#6EC1F5');
          grad.addColorStop(0.55, '#B7E4FF');
          grad.addColorStop(1, '#EAF7FF');
        } else if (hRatio < 0.8) {
          grad.addColorStop(0, '#6B5CA5');
          grad.addColorStop(0.55, '#E8998D');
          grad.addColorStop(1, '#FFE1B5');
        } else {
          grad.addColorStop(0, '#1B2444');
          grad.addColorStop(0.6, '#2E3D6B');
          grad.addColorStop(1, '#556B9E');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CW, CH);

        const tSec = performance.now() * 0.004;
        if (hRatio >= 0.35) {
          const starAlpha = Math.min(0.9, (hRatio - 0.35) * 1.6);
          for (const st of bgStars) {
            const sy = Math.floor((((st.y - camY * 0.14) % CH + CH) % CH) / PIXEL_STEP) * PIXEL_STEP;
            const blink = 0.55 + 0.45 * Math.sin(tSec + st.phase);
            ctx.fillStyle = `rgba(255, 246, 194, ${(starAlpha * blink).toFixed(2)})`;
            ctx.fillRect(st.x, sy, st.size, st.size);
          }
          ctx.fillStyle = '#FFE98A';
          ctx.fillRect(CW - 64, 44, 24, 24);
          ctx.fillStyle = hRatio < 0.8 ? '#7B69B0' : '#1E284B';
          ctx.fillRect(CW - 56, 40, 20, 20);
        } else {
          ctx.fillStyle = 'rgba(255, 238, 155, 0.35)';
          ctx.fillRect(CW - 72, 38, 36, 36);
          ctx.fillStyle = '#FFE066';
          ctx.strokeStyle = PIXEL_INK;
          ctx.lineWidth = 2;
          ctx.fillRect(CW - 66, 44, 24, 24);
          ctx.strokeRect(CW - 66, 44, 24, 24);
        }

        ctx.save();
        ctx.globalAlpha = 0.55;
        for (const fc of farClouds) {
          const fy = ((fc.y - camY * 0.25) % (CH + 70) + (CH + 70)) % (CH + 70) - 35;
          drawFluffyCloud(ctx, fc.x, fy, fc.w, fc.h, {
            fill: '#FFFFFF',
            shade: '#CFE6F7',
            stroke: null,
            face: false,
            wings: false
          });
        }
        ctx.restore();

        for (const dp of dustParticles) {
          const sy = dp.y - camY;
          const a = Math.max(0, dp.life / dp.maxLife);
          ctx.save();
          ctx.globalAlpha = a * 0.92;
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = 'rgba(110, 130, 160, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(dp.x, sy, dp.r * (0.65 + (1 - a) * 0.55), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        for (const p of plats) {
          const sy = p.y - camY;
          const cx = p.x + p.w / 2;

          ctx.save();
          ctx.globalAlpha = p.alpha;

          if (p.type === 'crumble') {
            drawFluffyCloud(ctx, cx, sy + 6, p.w, 18, {
              fill: '#FFE8D6',
              shade: '#E8B896',
              stroke: '#8C583A',
              face: false,
              wings: false
            });
            ctx.strokeStyle = '#8C583A';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cx - 8, sy - 2);
            ctx.lineTo(cx - 2, sy + 5);
            ctx.lineTo(cx + 5, sy + 1);
            ctx.lineTo(cx + 10, sy + 8);
            ctx.stroke();
          } else if (p.type === 'move') {
            drawFluffyCloud(ctx, cx, sy + 6, p.w, 19, {
              fill: '#D8F3FF',
              shade: '#94D0F2',
              stroke: PIXEL_INK,
              face: true,
              wings: true
            });
          } else {
            drawFluffyCloud(ctx, cx, sy + 6, p.w, 19, {
              fill: '#FFFFFF',
              shade: '#CFE4F7',
              stroke: PIXEL_INK,
              face: true,
              wings: false
            });
          }

          if (p.spring) {
            drawSpringPad(ctx, cx, sy + 1);
          }

          if (p.star) {
            drawShinyCoin(ctx, cx, sy - 20, 9.5);
          }

          ctx.restore();
        }

        for (const cr of crows) {
          const sy = cr.y - camY;
          const flapY = Math.sin(cr.wingPhase) * 9;
          ctx.save();
          ctx.translate(cr.x, sy);
          if (cr.vx < 0) ctx.scale(-1, 1);

          ctx.fillStyle = 'rgba(255, 95, 95, 0.16)';
          ctx.beginPath();
          ctx.arc(0, 0, 19, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#382B47';
          ctx.strokeStyle = PIXEL_INK;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-2, -2);
          ctx.quadraticCurveTo(-8, -14 + flapY, 6, -12 + flapY);
          ctx.quadraticCurveTo(10, -5, 4, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#4A395C';
          ctx.beginPath();
          ctx.ellipse(0, 1, 13, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FFB830';
          ctx.beginPath();
          ctx.moveTo(11, -1);
          ctx.lineTo(19, 2);
          ctx.lineTo(11, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FF5964';
          ctx.beginPath();
          ctx.arc(5, -2, 2.3, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }

        let scaleX = 1;
        let scaleY = 1;
        if (stretchTimer > 0) {
          const ratio = stretchTimer / STRETCH_DURATION;
          const easeOut = Math.sin(ratio * Math.PI * 0.5);
          scaleY = 1 + 0.2 * easeOut;
          scaleX = 1 - 0.12 * easeOut;
        }

        drawCatSprite(
          ctx,
          catImg,
          px,
          py - camY,
          50,
          vx < -15,
          Math.max(-0.24, Math.min(0.24, vx * 0.0005)),
          scaleX,
          scaleY
        );

        const stageLabel = maxH < 500 ? 'LV.1' : (maxH < 1500 ? 'LV.2' : 'LV.3');
        roundRect(ctx, CW - 54, 10, 42, 20, 6, 'rgba(58, 40, 56, 0.65)', PIXEL_INK, 1.5);
        ctx.fillStyle = '#FFF5C2';
        ctx.font = '800 11px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(stageLabel, CW - 33, 24);
      }
    };
  }

  // =========================================================================
  // 2. 절벽 질주 (dt 물리 보정 · 2단 점프 먼지/탄성 · 3단계 난이도)
  // =========================================================================
  if (id === 'cliff_dash') {
    const groundY = 290;
    let py = groundY, vy = 0, jumps = 0;
    let speed = 185, dist = 0;
    let stretchTimer = 0;
    const obs = [];
    const dust = [];
    let nextSpawn = 1.0;

    function spawnDashDust(x, y, count = 5) {
      for (let i = 0; i < count; i++) {
        dust.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 4,
          vx: -speed * 0.35 - Math.random() * 45,
          vy: -25 - Math.random() * 45,
          r: 3.5 + Math.random() * 2,
          life: 0.35
        });
      }
    }

    function doJump() {
      if (jumps < 2) {
        vy = jumps === 0 ? -435 : -385;
        jumps++;
        stretchTimer = 0.14;
        spawnDashDust(76, py, jumps === 2 ? 7 : 5);
        if (jumps === 2 && env.ring) env.ring(76, py - 10, '#FFE082', 26);
        audio.pop();
      }
    }

    function drawCliffSegment(ctx, x1, x2) {
      const w = x2 - x1;
      if (w <= 2) return;
      roundRect(ctx, x1, groundY + 6, w, CH - groundY, 8, '#B8845A', '#472E22', 1.8);
      ctx.fillStyle = 'rgba(120, 74, 42, 0.25)';
      ctx.fillRect(x1 + 3, groundY + 32, Math.max(0, w - 6), 10);
      ctx.fillRect(x1 + 3, groundY + 62, Math.max(0, w - 6), 14);
      roundRect(ctx, x1 - 2, groundY - 2, w + 4, 16, 7, '#7CC46E', '#472E22', 1.8);
      roundRect(ctx, x1 + 2, groundY, Math.max(0, w - 4), 5, 2.5, '#A5E096');
    }

    function drawRockOrCrate(ctx, o) {
      const topY = groundY - o.h;
      if (o.kind === 'crate') {
        drawBevelBox(ctx, o.x, topY, o.w, o.h, 5, '#D99B5E', '#9C6634', 'rgba(255,255,255,0.35)', '#472E22');
        ctx.strokeStyle = '#784B22';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(o.x + 4, topY + 4); ctx.lineTo(o.x + o.w - 4, topY + o.h - 4);
        ctx.moveTo(o.x + o.w - 4, topY + 4); ctx.lineTo(o.x + 4, topY + o.h - 4);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#7E8791';
        ctx.strokeStyle = '#472E22';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(o.x, groundY);
        ctx.lineTo(o.x + 3, topY + 9);
        ctx.lineTo(o.x + o.w * 0.45, topY);
        ctx.lineTo(o.x + o.w - 3, topY + 7);
        ctx.lineTo(o.x + o.w, groundY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#A4AEB8';
        ctx.beginPath();
        ctx.moveTo(o.x + 4, topY + 10);
        ctx.lineTo(o.x + o.w * 0.45, topY + 2);
        ctx.lineTo(o.x + o.w * 0.55, topY + 14);
        ctx.lineTo(o.x + 6, topY + 18);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#76C268';
        ctx.beginPath();
        ctx.arc(o.x + o.w * 0.45, topY + 2, 5, Math.PI, 0);
        ctx.fill();
      }
    }

    return {
      onDown: doJump,
      onKey(k) { if (k === ' ' || k === 'ArrowUp') doJump(); },
      update(dt) {
        const curScore = env.getScore();
        const stage = curScore < 120 ? 1 : (curScore < 320 ? 2 : 3);
        const maxSpd = stage === 1 ? 235 : (stage === 2 ? 295 : 355);
        speed = Math.min(maxSpd, 185 + curScore * (stage === 1 ? 0.65 : (stage === 2 ? 0.95 : 1.2)));
        dist += speed * dt;
        env.setScore(Math.floor(dist / 22));

        if (stretchTimer > 0) stretchTimer = Math.max(0, stretchTimer - dt);

        vy += 1050 * dt;
        py += vy * dt;

        for (let i = dust.length - 1; i >= 0; i--) {
          const d = dust[i];
          d.life -= dt;
          if (d.life <= 0) { dust.splice(i, 1); continue; }
          d.x += d.vx * dt;
          d.y += d.vy * dt;
        }

        let overGap = false;
        for (const o of obs) {
          if (o.type === 'gap' && 76 > o.x + 8 && 76 < o.x + o.w - 8) {
            overGap = true;
          }
        }

        if (!overGap && py >= groundY && py - vy * dt <= groundY + 14) {
          if (vy > 180) spawnDashDust(76, groundY, 4);
          py = groundY;
          vy = 0;
          jumps = 0;
        }

        nextSpawn -= dt;
        if (nextSpawn <= 0) {
          const gapChance = stage === 1 ? 0.24 : (stage === 2 ? 0.36 : 0.45);
          const isGap = Math.random() < gapChance;
          if (isGap) {
            const gw = stage === 1 ? (54 + Math.random() * 18) : (stage === 2 ? (62 + Math.random() * 24) : (72 + Math.random() * 28));
            obs.push({ type: 'gap', x: CW + 20, w: gw });
          } else {
            const oh = stage === 1 ? (24 + Math.random() * 8) : (stage === 2 ? (28 + Math.random() * 12) : (32 + Math.random() * 14));
            obs.push({
              type: 'rock',
              kind: Math.random() < 0.45 ? 'crate' : 'boulder',
              x: CW + 20,
              w: 28,
              h: oh,
              star: Math.random() < 0.55
            });
          }
          const minGapSec = stage === 1 ? 1.05 : (stage === 2 ? 0.85 : 0.72);
          nextSpawn = minGapSec + Math.random() * 0.55;
        }

        for (let i = obs.length - 1; i >= 0; i--) {
          const o = obs[i];
          o.x -= speed * dt;
          if (o.type === 'rock') {
            if (o.star && Math.hypot(76 - (o.x + 14), (py - 22) - (groundY - o.h - 36)) < 27) {
              o.star = false;
              audio.found();
              dist += 110;
              env.popup('+5', 76, py - 46, '#FFCA45');
              env.burst(76, py - 40, '#FFCA45', 8);
            }
            if (Math.abs(76 - (o.x + o.w / 2)) < 19 && py - 8 > groundY - o.h) {
              audio.miss();
              if (env.shake) env.shake(9);
              if (env.flash) env.flash('#FF6B6B', 0.25);
              env.gameOver('장애물에 부딪혔어요!');
              return;
            }
          }
          if (o.x + (o.w || 40) < -40) obs.splice(i, 1);
        }

        if (py > CH + 30) {
          audio.miss();
          if (env.shake) env.shake(7);
          env.gameOver('절벽 아래로 떨어졌어요!');
        }
      },
      draw(ctx) {
        drawMeadowBackdrop(ctx, CW, CH, groundY + 12, dist, '#FFE3C8', '#FFF8EC');

        for (let i = 0; i < 4; i++) {
          const tx = ((CW + 80) - ((dist * 0.55 + i * 110) % (CW + 80))) - 40;
          ctx.fillStyle = '#9C724E';
          ctx.fillRect(tx - 3, groundY - 22, 6, 24);
          ctx.fillStyle = '#7EC479';
          ctx.beginPath(); ctx.arc(tx, groundY - 30, 15, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#98D694';
          ctx.beginPath(); ctx.arc(tx - 4, groundY - 34, 8, 0, Math.PI * 2); ctx.fill();
        }

        const gaps = obs.filter(o => o.type === 'gap').sort((a, b) => a.x - b.x);
        let curX = -10;
        for (const g of gaps) {
          drawCliffSegment(ctx, curX, g.x);
          curX = g.x + g.w;
        }
        drawCliffSegment(ctx, curX, CW + 12);

        for (const o of obs) {
          if (o.type === 'rock') {
            drawRockOrCrate(ctx, o);
            if (o.star) drawShinyCoin(ctx, o.x + 14, groundY - o.h - 36, 10);
          }
        }

        for (const d of dust) {
          ctx.globalAlpha = Math.max(0, d.life / 0.35) * 0.85;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        const sRatio = stretchTimer / 0.14;
        const sy = stretchTimer > 0 ? 1 + 0.18 * Math.sin(sRatio * Math.PI * 0.5) : 1;
        const sx = stretchTimer > 0 ? 1 - 0.1 * Math.sin(sRatio * Math.PI * 0.5) : 1;
        drawCatSprite(ctx, catImg, 76, py - 22, 50, false, vy * 0.0005, sx, sy);

        const curScore = env.getScore();
        const lvTxt = curScore < 120 ? 'LV.1' : (curScore < 320 ? 'LV.2' : 'LV.3');
        roundRect(ctx, CW - 54, 10, 42, 20, 6, 'rgba(71, 46, 34, 0.72)', '#472E22', 1.5);
        ctx.fillStyle = '#FFF5C2';
        ctx.font = '800 11px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(lvTxt, CW - 33, 24);
      }
    };
  }

  // =========================================================================
  // 3. 구름 날기 (dt 물리 보정 · 날개짓 탄성/파티클 · 3단계 난이도)
  // =========================================================================
  if (id === 'cloud_flap') {
    let py = CH / 2, vy = -120, scroll = 0;
    let flapAnim = 0;
    const gates = [];
    let spawnT = 0.4;

    function flap() {
      vy = -290;
      flapAnim = 0.18;
      env.burst(74, py + 4, '#FFFFFF', 5);
      audio.pop();
    }

    function drawGardenPillar(ctx, x, y, w, h, capAtBottom) {
      if (h <= 0) return;
      const pg = ctx.createLinearGradient(x, 0, x + w, 0);
      pg.addColorStop(0, '#72B87D');
      pg.addColorStop(0.32, '#9CE0A6');
      pg.addColorStop(0.85, '#5FA66B');
      pg.addColorStop(1, '#478552');
      roundRect(ctx, x, y, w, h, 6, pg, '#472E22', 1.8);

      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 4);
      ctx.lineTo(x + 9, y + h - 4);
      ctx.stroke();

      const capY = capAtBottom ? y + h - 18 : y;
      drawBevelBox(ctx, x - 4, capY, w + 8, 18, 6, '#87CF92', '#478552', 'rgba(255,255,255,0.55)', '#472E22');
    }

    return {
      onDown: flap,
      onKey(k) { if (k === ' ' || k === 'ArrowUp') flap(); },
      update(dt) {
        const sc = env.getScore();
        const stage = sc < 25 ? 1 : (sc < 65 ? 2 : 3);
        const moveSpd = stage === 1 ? 145 : (stage === 2 ? 172 : 200);

        scroll += moveSpd * dt;
        vy += 760 * dt;
        py += vy * dt;
        if (flapAnim > 0) flapAnim = Math.max(0, flapAnim - dt);

        spawnT -= dt;
        if (spawnT <= 0) {
          const baseGap = stage === 1 ? 132 : (stage === 2 ? 116 : 102);
          const gapH = Math.max(96, baseGap - sc * 0.45);
          const gapY = 64 + Math.random() * (CH - 144 - gapH);
          const bobAmp = stage >= 2 ? (stage === 3 ? 18 : 10) : 0;
          gates.push({
            x: CW + 20,
            baseGapY: gapY,
            gapY,
            gapH,
            bobPhase: Math.random() * Math.PI * 2,
            bobAmp,
            passed: false
          });
          spawnT = stage === 1 ? 1.48 : (stage === 2 ? 1.32 : 1.18);
        }

        for (let i = gates.length - 1; i >= 0; i--) {
          const g = gates[i];
          g.x -= moveSpd * dt;
          if (g.bobAmp > 0) {
            g.bobPhase += 2.6 * dt;
            g.gapY = Math.max(54, Math.min(CH - 130 - g.gapH, g.baseGapY + Math.sin(g.bobPhase) * g.bobAmp));
          }
          if (!g.passed && g.x + 22 < 86) {
            g.passed = true;
            audio.found();
            env.addScore(1, 86, py - 26, '#FFCA45');
          }
          if (86 + 15 > g.x && 86 - 15 < g.x + 44) {
            if (py - 15 < g.gapY || py + 15 > g.gapY + g.gapH) {
              audio.miss();
              if (env.shake) env.shake(9);
              if (env.flash) env.flash('#FF6B6B', 0.25);
              env.gameOver('정원 기둥에 부딪혔어요!');
              return;
            }
          }
          if (g.x < -56) gates.splice(i, 1);
        }

        if (py < 14 || py > CH - 22) {
          audio.miss();
          if (env.shake) env.shake(7);
          env.gameOver('하늘 경계를 벗어났어요!');
        }
      },
      draw(ctx) {
        drawMeadowBackdrop(ctx, CW, CH, CH - 18, scroll, '#BFE2FF', '#F2F8FF');

        ctx.fillStyle = '#7AC470';
        ctx.fillRect(0, CH - 18, CW, 18);
        ctx.fillStyle = '#5B9E52';
        ctx.fillRect(0, CH - 18, CW, 3);

        for (const g of gates) {
          drawGardenPillar(ctx, g.x, -4, 44, g.gapY + 4, true);
          drawGardenPillar(ctx, g.x, g.gapY + g.gapH, 44, CH - 18 - (g.gapY + g.gapH), false);
        }

        const flapBoost = flapAnim > 0 ? Math.sin((flapAnim / 0.18) * Math.PI) * 0.55 : 0;
        const wingAng = Math.max(-0.75, Math.min(0.55, vy * 0.0018 - flapBoost));
        ctx.save();
        ctx.translate(74, py - 2);
        ctx.rotate(-wingAng);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#472E22';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-20, -16, -22, -3);
        ctx.quadraticCurveTo(-17, 7, -2, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const sy = flapAnim > 0 ? 1 + 0.14 * Math.sin((flapAnim / 0.18) * Math.PI) : 1;
        drawCatSprite(ctx, catImg, 86, py, 46, false, Math.max(-0.38, Math.min(0.42, vy * 0.0011)), 1, sy);

        const sc = env.getScore();
        const lvTxt = sc < 25 ? 'LV.1' : (sc < 65 ? 'LV.2' : 'LV.3');
        roundRect(ctx, CW - 54, 10, 42, 20, 6, 'rgba(71, 46, 34, 0.72)', '#472E22', 1.5);
        ctx.fillStyle = '#FFF5C2';
        ctx.font = '800 11px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(lvTxt, CW - 33, 24);
      }
    };
  }

  // =========================================================================
  // 4. 스카이 낙하 (dt 물리 보정 · 낙하산 흔들림/피격 피드백 · 3단계 난이도)
  // =========================================================================
  if (id === 'free_fall') {
    let px = CW / 2, targetX = CW / 2;
    let fallDist = 0, lives = 3, hitFlash = 0;
    const objs = [];
    let spawnT = 0.3;

    function drawStarBalloon(ctx, x, y, col) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = 'rgba(71, 46, 34, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.quadraticCurveTo(4, 21, -2, 27);
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-3, 14); ctx.lineTo(3, 14); ctx.lineTo(0, 11);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = col;
      ctx.strokeStyle = '#472E22';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.ellipse(0, 0, 13.5, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawStarShape(ctx, 0, 1, 6.8, '#FFF6CC', '#472E22');
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.ellipse(-5, -6, 3.5, 2, -0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawStripedParachute(ctx, x, y, tilt) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);

      ctx.strokeStyle = '#472E22';
      ctx.lineWidth = 1.5;
      for (const sx of [-24, -10, 10, 24]) {
        ctx.beginPath();
        ctx.moveTo(sx, -16);
        ctx.lineTo(sx * 0.25, 12);
        ctx.stroke();
      }

      ctx.fillStyle = '#FF7E6B';
      ctx.strokeStyle = '#472E22';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -16, 26, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF5E4';
      ctx.beginPath();
      ctx.ellipse(0, -16, 11, 25.5, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#FF7E6B' : '#FFF5E4';
        ctx.beginPath();
        ctx.arc(i * 10, -16, 5.5, 0, Math.PI);
        ctx.fill();
      }

      ctx.restore();
    }

    const BALLOON_COLS = ['#FF85A1', '#FFA852', '#5CC89C', '#70A8F8'];

    return {
      onDown(x) { targetX = x; },
      onMove(x, _y, _dx, _dy, down) { if (down) targetX = x; },
      update(dt) {
        if (env.pointer.down) targetX = env.pointer.x;
        px += (targetX - px) * Math.min(1, dt * 11);
        px = Math.max(24, Math.min(CW - 24, px));
        if (hitFlash > 0) hitFlash = Math.max(0, hitFlash - dt);

        const sc = env.getScore();
        const stage = sc < 250 ? 1 : (sc < 650 ? 2 : 3);
        const spd = (stage === 1 ? 165 : (stage === 2 ? 205 : 245)) + Math.min(95, sc * 0.45);
        fallDist += spd * dt;
        spawnT -= dt;
        if (spawnT <= 0) {
          const stormChance = stage === 1 ? 0.34 : (stage === 2 ? 0.46 : 0.56);
          const isStorm = Math.random() < stormChance;
          objs.push({
            type: isStorm ? 'storm' : 'star',
            x: 30 + Math.random() * (CW - 60),
            y: CH + 28,
            vx: isStorm && stage >= 2 ? (Math.random() < 0.5 ? 1 : -1) * (stage === 3 ? 52 : 28) : 0,
            col: BALLOON_COLS[Math.floor(Math.random() * BALLOON_COLS.length)]
          });
          spawnT = stage === 1 ? 0.48 : (stage === 2 ? 0.4 : 0.34);
        }

        for (let i = objs.length - 1; i >= 0; i--) {
          const o = objs[i];
          o.y -= spd * dt;
          if (o.vx) {
            o.x += o.vx * dt;
            if (o.x < 28 || o.x > CW - 28) o.vx *= -1;
          }
          if (o.type === 'star' && Math.hypot(px - o.x, 96 - o.y) < 29) {
            audio.found();
            env.addScore(10, o.x, o.y, '#FFCA45');
            env.burst(o.x, o.y, o.col, 10);
            objs.splice(i, 1);
            continue;
          }
          if (o.type === 'storm' && Math.abs(px - o.x) < 34 && Math.abs(96 - o.y) < 22) {
            audio.miss();
            lives--;
            hitFlash = 0.25;
            if (env.shake) env.shake(8);
            if (env.flash) env.flash('#FF5964', 0.24);
            env.burst(px, 96, '#656080', 11);
            objs.splice(i, 1);
            if (lives <= 0) {
              env.gameOver('번개 먹구름에 부딪혔어요!');
              return;
            }
            continue;
          }
          if (o.y < -36) objs.splice(i, 1);
        }
      },
      draw(ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, CH);
        g.addColorStop(0, '#E4D9FF');
        g.addColorStop(0.55, '#DDF0FF');
        g.addColorStop(1, '#F2FAFF');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CW, CH);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 6; i++) {
          const wx = 30 + i * 56;
          const wy = CH - ((fallDist * 0.7 + i * 95) % (CH + 60));
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx, wy + 26);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.45;
        drawFluffyCloud(ctx, 64, CH - ((fallDist * 0.3) % (CH + 80)), 72, 20, { stroke: null });
        drawFluffyCloud(ctx, 275, CH - ((fallDist * 0.3 + 210) % (CH + 80)), 64, 18, { stroke: null });
        ctx.globalAlpha = 1;

        for (const o of objs) {
          if (o.type === 'star') drawStarBalloon(ctx, o.x, o.y, o.col);
          else drawStormCloud(ctx, o.x, o.y, 60);
        }

        const tilt = Math.max(-0.25, Math.min(0.25, (targetX - px) * 0.006));
        drawStripedParachute(ctx, px, 76, tilt);
        const catScale = hitFlash > 0 ? 0.88 : 1.04;
        drawCatSprite(ctx, catImg, px, 100, 46, false, tilt * 0.6, catScale, 2 - catScale);
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // =========================================================================
  // 5. 먹보 냥이 (dt 물리 보정 · 바구니 포획 탄성/파티클 · 3단계 난이도)
  // =========================================================================
  if (id === 'food_drop') {
    const foodSprites = ['soup_2', 'soup_5', 'bakery_2', 'bakery_3', 'bakery_4', 'tea_3', 'tea_4']
      .map(k => getSprite(`./assets/items/${k}.png`));
    let px = CW / 2, targetX = CW / 2, lives = 3, elapsed = 0, catchAnim = 0;
    const drops = [];
    let spawnT = 0.3;

    function drawWickerBasket(ctx, x, y, sx = 1, sy = 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx, sy);
      ctx.fillStyle = '#D99B58';
      ctx.strokeStyle = '#472E22';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-22, -6);
      ctx.lineTo(22, -6);
      ctx.lineTo(17, 11);
      ctx.lineTo(-17, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(71, 46, 34, 0.35)';
      ctx.lineWidth = 1.2;
      for (let gx = -12; gx <= 12; gx += 8) {
        ctx.beginPath(); ctx.moveTo(gx, -5); ctx.lineTo(gx * 0.8, 10); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-19, 2); ctx.lineTo(19, 2); ctx.stroke();

      drawBevelBox(ctx, -24, -9.5, 48, 6, 3, '#F0B875', '#B57B40', 'rgba(255,255,255,0.5)', '#472E22');
      ctx.restore();
    }

    return {
      onDown(x) { targetX = x; },
      onMove(x, _y, _dx, _dy, down) { if (down) targetX = x; },
      update(dt) {
        elapsed += dt;
        if (catchAnim > 0) catchAnim = Math.max(0, catchAnim - dt);
        if (env.pointer.down) targetX = env.pointer.x;
        px += (targetX - px) * Math.min(1, dt * 14);
        px = Math.max(30, Math.min(CW - 30, px));

        const sc = env.getScore();
        const stage = sc < 90 ? 1 : (sc < 240 ? 2 : 3);

        spawnT -= dt;
        if (spawnT <= 0) {
          const bombChance = stage === 1 ? 0.18 : (stage === 2 ? 0.27 : 0.35);
          const bad = Math.random() < bombChance;
          const baseVy = stage === 1 ? 140 : (stage === 2 ? 175 : 210);
          drops.push({
            x: 28 + Math.random() * (CW - 56),
            y: -20,
            vy: baseVy + Math.min(130, sc * 1.4) + Math.random() * 42,
            rot: (Math.random() - 0.5) * 0.3,
            bad,
            img: foodSprites[Math.floor(Math.random() * foodSprites.length)]
          });
          const minInterval = stage === 1 ? 0.48 : (stage === 2 ? 0.38 : 0.3);
          spawnT = Math.max(minInterval, 0.72 - sc * 0.003);
        }

        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.y += d.vy * dt;
          if (Math.hypot(d.x - px, d.y - (CH - 60)) < 33) {
            if (d.bad) {
              audio.miss();
              lives--;
              if (env.shake) env.shake(8);
              if (env.flash) env.flash('#FF5964', 0.24);
              env.burst(px, CH - 64, '#FF6E75', 12);
              env.popup('앗 뜨거!', px, CH - 88, '#FF5964');
              if (lives <= 0) {
                env.gameOver('폭탄을 바구니에 받았어요!');
                return;
              }
            } else {
              audio.found();
              catchAnim = 0.14;
              env.addScore(3, d.x, d.y - 12, '#FF8A3D');
              env.burst(d.x, d.y, '#FFD166', 8);
            }
            drops.splice(i, 1);
            continue;
          }
          if (d.y > CH + 24) {
            if (!d.bad) {
              lives--;
              audio.miss();
              if (env.shake) env.shake(5);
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
        ctx.fillStyle = '#FFF9F0';
        ctx.fillRect(0, 0, CW, CH);
        ctx.fillStyle = 'rgba(244, 218, 190, 0.32)';
        for (let sx = 0; sx < CW; sx += 28) {
          ctx.fillRect(sx, 0, 14, CH - 46);
        }

        for (let i = 0; i < 9; i++) {
          const aw = CW / 9;
          ctx.fillStyle = i % 2 === 0 ? '#F2846E' : '#FFF7EE';
          ctx.beginPath();
          ctx.rect(i * aw, 0, aw + 1, 14);
          ctx.arc(i * aw + aw / 2, 14, aw / 2, 0, Math.PI);
          ctx.fill();
        }

        ctx.fillStyle = '#E0C3A2';
        ctx.fillRect(0, CH - 46, CW, 6);
        ctx.fillStyle = '#C99E74';
        ctx.fillRect(0, CH - 40, CW, 40);
        ctx.strokeStyle = 'rgba(110, 74, 42, 0.25)';
        ctx.lineWidth = 1.2;
        for (let fx = 25; fx < CW; fx += 55) {
          ctx.beginPath(); ctx.moveTo(fx, CH - 40); ctx.lineTo(fx - 14, CH); ctx.stroke();
        }

        for (const d of drops) {
          if (d.bad) {
            drawCartoonBomb(ctx, d.x, d.y, 14, elapsed);
          } else {
            ctx.save();
            ctx.translate(d.x, d.y);
            ctx.rotate(d.rot);
            ctx.fillStyle = 'rgba(255, 224, 140, 0.35)';
            ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
            if (d.img && d.img.complete && d.img.naturalWidth > 0) {
              ctx.drawImage(d.img, -19, -19, 38, 38);
            } else {
              drawPlumpFish(ctx, 0, 0, 14);
            }
            ctx.restore();
          }
        }

        const cWave = catchAnim > 0 ? Math.sin((catchAnim / 0.14) * Math.PI) : 0;
        const catSx = 1 + cWave * 0.12;
        const catSy = 1 - cWave * 0.08;
        drawCatSprite(ctx, catImg, px, CH - 64, 58, false, 0, catSx, catSy);
        drawWickerBasket(ctx, px, CH - 42, 1 + cWave * 0.16, 1 - cWave * 0.12);
        drawLivesHUD(ctx, lives, 3, 16, 36);
      }
    };
  }

  // =========================================================================
  // 6. 3레인 산책 (dt 물리 보정 · 차선 전환 기믹/파티클 · 3단계 난이도)
  // =========================================================================
  if (id === 'garden_dash') {
    const lanes = [CW * 0.24, CW * 0.5, CW * 0.76];
    let lane = 1, curX = lanes[1], prevX = lanes[1], lives = 3, scrollY = 0;
    const items = [];
    let spawnT = 0.3;

    function drawGardenFence(ctx, cx, cy) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(60, 45, 30, 0.16)';
      ctx.beginPath(); ctx.ellipse(0, 13, 25, 6, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#539E5A';
      ctx.beginPath();
      ctx.arc(-13, 6, 10, 0, Math.PI * 2);
      ctx.arc(0, 4, 12, 0, Math.PI * 2);
      ctx.arc(13, 6, 10, 0, Math.PI * 2);
      ctx.fill();

      roundRect(ctx, -20, -14, 7, 26, 2.5, '#C98A55', '#472E22', 1.6);
      roundRect(ctx, 13, -14, 7, 26, 2.5, '#C98A55', '#472E22', 1.6);
      drawBevelBox(ctx, -24, -8, 48, 10, 3.5, '#F27D63', '#B54832', 'rgba(255,255,255,0.45)', '#472E22');
      ctx.restore();
    }

    return {
      onDown(x) {
        const nextLane = x < CW * 0.36 ? 0 : (x > CW * 0.64 ? 2 : 1);
        if (nextLane !== lane) {
          lane = nextLane;
          env.burst(curX, CH - 44, '#A6E39B', 5);
        }
        audio.pop();
      },
      onSwipe(dir) {
        if (dir === 'left' && lane > 0) { lane--; env.burst(curX, CH - 44, '#A6E39B', 5); }
        if (dir === 'right' && lane < 2) { lane++; env.burst(curX, CH - 44, '#A6E39B', 5); }
      },
      onKey(k) {
        if (k === 'ArrowLeft' && lane > 0) lane--;
        if (k === 'ArrowRight' && lane < 2) lane++;
      },
      update(dt) {
        prevX = curX;
        curX += (lanes[lane] - curX) * Math.min(1, dt * 15);

        const sc = env.getScore();
        const stage = sc < 120 ? 1 : (sc < 300 ? 2 : 3);
        const spd = (stage === 1 ? 185 : (stage === 2 ? 235 : 285)) + Math.min(95, sc * 0.55);
        scrollY += spd * dt;

        spawnT -= dt;
        if (spawnT <= 0) {
          const l = Math.floor(Math.random() * 3);
          const obsChance = stage === 1 ? 0.36 : (stage === 2 ? 0.48 : 0.58);
          const isObstacle = Math.random() < obsChance;
          items.push({
            lane: l,
            x: lanes[l],
            y: -26,
            bad: isObstacle,
            gold: !isObstacle && Math.random() < 0.28
          });
          const minSpawn = stage === 1 ? 0.48 : (stage === 2 ? 0.36 : 0.28);
          spawnT = Math.max(minSpawn, 0.72 - sc * 0.0025);
        }

        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.y += spd * dt;
          if (Math.hypot(it.x - curX, it.y - (CH - 62)) < 28) {
            if (it.bad) {
              audio.miss();
              lives--;
              if (env.shake) env.shake(8);
              if (env.flash) env.flash('#FF5964', 0.24);
              env.burst(curX, CH - 62, '#FF7D63', 10);
              if (lives <= 0) {
                env.gameOver('정원 울타리에 걸렸어요!');
                return;
              }
            } else {
              audio.found();
              const pts = it.gold ? 8 : 4;
              env.addScore(pts, it.x, it.y, '#FFCA45');
              env.burst(it.x, it.y, '#FFCA45', 8);
            }
            items.splice(i, 1);
            continue;
          }
          if (it.y > CH + 32) items.splice(i, 1);
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#7EC476';
        ctx.fillRect(0, 0, CW, CH);

        ctx.fillStyle = '#D4C0A7';
        ctx.fillRect(34, 0, CW - 68, CH);
        ctx.fillStyle = '#F7EFE2';
        ctx.fillRect(40, 0, CW - 80, CH);

        const stepOff = scrollY % 56;
        for (let y = -56 + stepOff; y < CH + 56; y += 56) {
          ctx.fillStyle = 'rgba(180, 155, 125, 0.22)';
          roundRect(ctx, 54, y, 42, 18, 5, 'rgba(185, 160, 130, 0.18)');
          roundRect(ctx, CW - 98, y + 28, 42, 18, 5, 'rgba(185, 160, 130, 0.18)');

          ctx.fillStyle = '#5CA656';
          ctx.beginPath(); ctx.arc(17, y + 14, 10, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(CW - 17, y + 40, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FF94AC';
          ctx.beginPath(); ctx.arc(19, y + 38, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFE066';
          ctx.beginPath(); ctx.arc(CW - 19, y + 16, 4.5, 0, Math.PI * 2); ctx.fill();
        }

        ctx.strokeStyle = '#DFD0BC';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.lineDashOffset = -scrollY;
        ctx.beginPath();
        ctx.moveTo(CW * 0.37, 0); ctx.lineTo(CW * 0.37, CH);
        ctx.moveTo(CW * 0.63, 0); ctx.lineTo(CW * 0.63, CH);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;

        for (const it of items) {
          if (it.bad) {
            drawGardenFence(ctx, it.x, it.y);
          } else if (it.gold) {
            drawShinyCoin(ctx, it.x, it.y, 12);
          } else {
            ctx.fillStyle = 'rgba(60,45,30,0.14)';
            ctx.beginPath(); ctx.ellipse(it.x, it.y + 10, 13, 4.5, 0, 0, Math.PI * 2); ctx.fill();
            drawPlumpFish(ctx, it.x, it.y, 13.5);
          }
        }

        const dx = curX - prevX;
        const tilt = Math.max(-0.25, Math.min(0.25, dx * 0.04));
        const stretch = Math.min(0.14, Math.abs(dx) * 0.025);
        ctx.fillStyle = 'rgba(60, 45, 30, 0.2)';
        ctx.beginPath(); ctx.ellipse(curX, CH - 40, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
        drawCatSprite(ctx, catImg, curX, CH - 62, 54, dx < -0.5, tilt, 1 + stretch, 1 - stretch * 0.6);
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // =========================================================================
  // 7. 슈팅 스타 골 (dt 물리 보정 · 골인 팡파레/파티클 · 3단계 난이도)
  // =========================================================================
  if (id === 'penalty_flick') {
    const goalieImg = getSprite('./assets/cats/oreo.png');
    let bx = CW / 2, by = CH - 66, bvx = 0, bvy = 0, ballRot = 0, shooting = false;
    let kx = CW / 2, kDir = 1, lives = 3;

    function resetBall() {
      bx = 72 + Math.random() * (CW - 144);
      by = CH - 66;
      bvx = 0; bvy = 0;
      shooting = false;
    }

    function drawSoccerBall(ctx, x, y, r, rot) {
      ctx.fillStyle = 'rgba(20, 65, 30, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x, y + r * 0.88, r * 0.9, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);

      const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      bg.addColorStop(0, '#FFFFFF');
      bg.addColorStop(0.75, '#E9EEF4');
      bg.addColorStop(1, '#C5D1DE');
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#472E22';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#2F3947';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * 72 - 90) * (Math.PI / 180);
        const px = Math.cos(a) * r * 0.42;
        const py = Math.sin(a) * r * 0.42;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(47, 57, 71, 0.55)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 5; i++) {
        const a = (i * 72 - 90) * (Math.PI / 180);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4);
        ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
        ctx.stroke();
      }
      ctx.restore();
    }

    return {
      onSwipe(_dir, dx, dy) {
        if (shooting || dy >= -15) return;
        shooting = true;
        bvx = Math.max(-240, Math.min(240, dx * 2.2));
        bvy = Math.min(-350, Math.max(-520, dy * 2.8));
        env.burst(bx, by, '#FFFFFF', 5);
        audio.pop();
      },
      onDown(x, y) {
        if (!shooting && y < CH - 120) {
          shooting = true;
          bvx = (x - bx) * 1.9;
          bvy = -430;
          env.burst(bx, by, '#FFFFFF', 5);
          audio.pop();
        }
      },
      update(dt) {
        const sc = env.getScore();
        const stage = sc < 5 ? 1 : (sc < 12 ? 2 : 3);
        const baseKSpd = stage === 1 ? 95 : (stage === 2 ? 140 : 185);
        const kSpd = baseKSpd + Math.min(90, sc * 7);

        kx += kDir * kSpd * dt;
        if (kx < 88) { kx = 88; kDir = 1; }
        if (kx > CW - 88) { kx = CW - 88; kDir = -1; }

        if (shooting) {
          bx += bvx * dt;
          by += bvy * dt;
          ballRot += 10 * dt;

          if (Math.abs(by - 108) < 22 && Math.abs(bx - kx) < 31) {
            audio.miss();
            lives--;
            if (env.shake) env.shake(7);
            env.popup('골키퍼 선방!', kx, 88, '#FF5964');
            if (lives <= 0) { env.gameOver('3번 막혔어요!'); return; }
            resetBall();
            return;
          }

          if (by <= 76) {
            if (bx >= 64 && bx <= CW - 64) {
              audio.fanfare();
              env.addScore(1, bx, 70, '#FFCA45');
              env.popup('GOAL!', bx, 58, '#FFCA45');
              env.burst(bx, 72, '#FFCA45', 16);
              if (env.ring) env.ring(bx, 72, '#FFE066', 40);
            } else {
              audio.miss();
              lives--;
              if (env.shake) env.shake(6);
              env.popup('골대 밖!', Math.max(44, Math.min(CW - 44, bx)), 76, '#FF5964');
              if (lives <= 0) { env.gameOver('슛 기회를 모두 썼어요!'); return; }
            }
            resetBall();
          }
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#D9EEFF';
        ctx.fillRect(0, 0, CW, 56);
        drawBevelBox(ctx, 8, 28, CW - 16, 26, 6, '#5A7EB8', '#3B588A', 'rgba(255,255,255,0.25)', '#472E22');

        for (let r = 0; r < 9; r++) {
          ctx.fillStyle = r % 2 === 0 ? '#78C77E' : '#6BBA72';
          ctx.fillRect(0, 54 + r * 40, CW, 40);
        }

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(44, 74, CW - 88, 114);
        ctx.beginPath();
        ctx.arc(CW / 2, 188, 42, 0, Math.PI);
        ctx.stroke();

        const gx = 58, gy = 36, gw = CW - 116, gh = 42;
        roundRect(ctx, gx, gy, gw, gh, 6, 'rgba(255, 255, 255, 0.22)');
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
        ctx.lineWidth = 1;
        for (let nx = gx + 10; nx < gx + gw; nx += 12) {
          ctx.beginPath(); ctx.moveTo(nx, gy); ctx.lineTo(nx, gy + gh); ctx.stroke();
        }
        for (let ny = gy + 10; ny < gy + gh; ny += 10) {
          ctx.beginPath(); ctx.moveTo(gx, ny); ctx.lineTo(gx + gw, ny); ctx.stroke();
        }
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(gx, gy + gh);
        ctx.lineTo(gx, gy);
        ctx.lineTo(gx + gw, gy);
        ctx.lineTo(gx + gw, gy + gh);
        ctx.stroke();

        ctx.fillStyle = 'rgba(20, 65, 30, 0.22)';
        ctx.beginPath(); ctx.ellipse(kx, 128, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
        drawCatSprite(ctx, goalieImg, kx, 106, 50, kDir < 0);
        roundRect(ctx, kx - 26, 103, 11, 11, 5.5, '#FFFFFF', '#472E22', 1.5);
        roundRect(ctx, kx + 15, 103, 11, 11, 5.5, '#FFFFFF', '#472E22', 1.5);

        if (!shooting) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.moveTo(bx, by - 18);
          ctx.lineTo(CW / 2, by - 62);
          ctx.stroke();
          ctx.setLineDash([]);

          roundRect(ctx, CW / 2 - 86, CH - 32, 172, 22, 11, 'rgba(30, 65, 38, 0.45)');
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 11.5px Jua, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('공을 골대 쪽으로 스와이프!', CW / 2, CH - 17);
        }

        const scaleR = shooting ? Math.max(10, 15 - (CH - 66 - by) * 0.015) : 15;
        drawSoccerBall(ctx, bx, by, scaleR, ballRot);
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // =========================================================================
  // 8. 간식 슬라이스 (dt 물리 보정 · 절단/검기 이펙트 · 3단계 난이도)
  // =========================================================================
  if (id === 'snack_slice') {
    const treatSprites = ['bakery_2', 'bakery_3', 'bakery_4', 'soup_2', 'tea_3', 'tea_4']
      .map(k => getSprite(`./assets/items/${k}.png`));
    const items = [];
    const halves = [];
    const trail = [];
    let spawnT = 0.4, lives = 3, elapsed = 0;

    return {
      onMove(x, y, _dx, _dy, down) {
        if (!down) return;
        trail.push({ x, y, life: 0.2 });
        for (const it of items) {
          if (it.sliced) continue;
          if (Math.hypot(it.x - x, it.y - y) < 28) {
            it.sliced = true;
            if (it.bomb) {
              audio.miss();
              if (env.shake) env.shake(10);
              if (env.flash) env.flash('#FF5964', 0.3);
              env.burst(it.x, it.y, '#FF6B57', 18);
              env.gameOver('심지 폭탄을 베어버렸어요!');
              return;
            }
            audio.found();
            env.addScore(3, it.x, it.y, '#FF8DA5');
            env.burst(it.x, it.y, it.color, 11);
            for (const dir of [-1, 1]) {
              halves.push({
                x: it.x + dir * 6,
                y: it.y,
                vx: it.vx * 0.4 + dir * 85,
                vy: -130,
                rot: it.rot,
                vrot: dir * 5,
                side: dir,
                img: it.img,
                color: it.color
              });
            }
          }
        }
      },
      update(dt) {
        elapsed += dt;
        const sc = env.getScore();
        const stage = sc < 90 ? 1 : (sc < 240 ? 2 : 3);

        spawnT -= dt;
        if (spawnT <= 0) {
          const extraChance = stage === 1 ? 0.22 : (stage === 2 ? 0.38 : 0.55);
          const count = 1 + (Math.random() < extraChance ? 1 : 0);
          const bombChance = stage === 1 ? 0.14 : (stage === 2 ? 0.22 : 0.3);
          const minVy = stage === 1 ? 425 : (stage === 2 ? 465 : 505);
          const colors = ['#FF8DA5', '#F4B740', '#6AC496', '#8AB6F9'];

          for (let k = 0; k < count; k++) {
            const x = 52 + Math.random() * (CW - 104);
            items.push({
              x, y: CH + 22,
              vx: (CW / 2 - x) * (0.4 + Math.random() * 0.4),
              vy: -(minVy + Math.random() * 105),
              rot: 0,
              vrot: (Math.random() - 0.5) * 4,
              bomb: Math.random() < bombChance,
              color: colors[Math.floor(Math.random() * colors.length)],
              img: treatSprites[Math.floor(Math.random() * treatSprites.length)],
              sliced: false
            });
          }
          spawnT = stage === 1 ? 1.05 : (stage === 2 ? 0.88 : 0.74);
        }

        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.x += it.vx * dt;
          it.y += it.vy * dt;
          it.vy += 560 * dt;
          it.rot += it.vrot * dt;
          if (it.y > CH + 38) {
            if (!it.sliced && !it.bomb && it.vy > 0) {
              lives--;
              audio.miss();
              if (env.shake) env.shake(6);
              if (lives <= 0) { env.gameOver('간식을 3번 놓쳤어요!'); return; }
            }
            items.splice(i, 1);
          }
        }

        for (let i = halves.length - 1; i >= 0; i--) {
          const h = halves[i];
          h.x += h.vx * dt;
          h.y += h.vy * dt;
          h.vy += 640 * dt;
          h.rot += h.vrot * dt;
          if (h.y > CH + 44) halves.splice(i, 1);
        }

        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= dt;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }
      },
      draw(ctx) {
        const wg = ctx.createLinearGradient(0, 0, 0, CH);
        wg.addColorStop(0, '#E8C9A3');
        wg.addColorStop(1, '#D7B289');
        ctx.fillStyle = wg;
        ctx.fillRect(0, 0, CW, CH);

        ctx.strokeStyle = 'rgba(130, 88, 48, 0.16)';
        ctx.lineWidth = 1.5;
        for (let py = 56; py < CH; py += 64) {
          ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(CW, py); ctx.stroke();
        }
        roundRect(ctx, 8, 8, CW - 16, CH - 16, 12, null, 'rgba(120, 78, 40, 0.22)', 2);

        for (const h of halves) {
          ctx.save();
          ctx.translate(h.x, h.y);
          ctx.rotate(h.rot);
          ctx.beginPath();
          if (h.side < 0) ctx.rect(-22, -22, 22, 44);
          else ctx.rect(0, -22, 22, 44);
          ctx.clip();
          if (h.img && h.img.complete && h.img.naturalWidth > 0) {
            ctx.drawImage(h.img, -21, -21, 42, 42);
          } else {
            drawPlumpFish(ctx, 0, 0, 17, h.color);
          }
          ctx.restore();
        }

        for (const it of items) {
          if (it.sliced) continue;
          if (it.bomb) {
            drawCartoonBomb(ctx, it.x, it.y, 17, elapsed);
          } else {
            ctx.save();
            ctx.translate(it.x, it.y);
            ctx.rotate(it.rot);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
            if (it.img && it.img.complete && it.img.naturalWidth > 0) {
              ctx.drawImage(it.img, -21, -21, 42, 42);
            } else {
              drawPlumpFish(ctx, 0, 0, 17, it.color);
            }
            ctx.restore();
          }
        }

        if (trail.length > 1) {
          for (let i = 1; i < trail.length; i++) {
            const p0 = trail[i - 1];
            const p1 = trail[i];
            const ratio = i / trail.length;
            ctx.strokeStyle = 'rgba(235, 82, 118, 0.55)';
            ctx.lineWidth = ratio * 9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = ratio * 3.8;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        }
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // =========================================================================
  // 9. 별빛 벽돌깨기 (dt 물리 보정 · 혜성 궤적/파괴 파티클 · 3단계 난이도)
  // =========================================================================
  if (id === 'star_breaker') {
    let padX = CW / 2, bx = CW / 2, by = CH - 75;
    let bvx = 145, bvy = -230;
    let wave = 1, bricks = [], lives = 3;
    const ballTrail = [];
    const cols = 6, bw = (CW - 36) / cols;

    function applyWaveSpeed(speedMult) {
      const mag = Math.hypot(bvx, bvy) || 270;
      const targetMag = (272 * speedMult);
      bvx = (bvx / mag) * targetMag;
      bvy = (bvy / mag) * targetMag;
    }

    function buildWave(waveNum) {
      const palette = [
        ['#FF8BA7', '#C95472'],
        ['#FFB940', '#C78016'],
        ['#56C794', '#2E8C62'],
        ['#69A6F5', '#3B6EB8'],
        ['#A682ED', '#6B49B3']
      ];
      const rows = waveNum === 1 ? 4 : 5;
      bricks = [];
      for (let r = 0; r < rows; r++) {
        const [main, dark] = palette[r % palette.length];
        for (let c = 0; c < cols; c++) {
          const hp = (waveNum >= 3 && r === 0 && (c === 1 || c === 4)) ? 2 : 1;
          bricks.push({
            x: 18 + c * bw + 2,
            y: 50 + r * 24,
            w: bw - 4,
            h: 18,
            color: main,
            dark,
            hp
          });
        }
      }
    }
    buildWave(wave);

    return {
      onDown(x) { padX = x; },
      onMove(x, _y, _dx, _dy, down) { if (down) padX = x; },
      update(dt) {
        if (env.pointer.down) padX = env.pointer.x;
        padX = Math.max(40, Math.min(CW - 40, padX));

        ballTrail.push({ x: bx, y: by, life: 0.16 });
        for (let i = ballTrail.length - 1; i >= 0; i--) {
          ballTrail[i].life -= dt;
          if (ballTrail[i].life <= 0) ballTrail.splice(i, 1);
        }

        bx += bvx * dt;
        by += bvy * dt;
        if (bx < 11) { bx = 11; bvx = Math.abs(bvx); }
        if (bx > CW - 11) { bx = CW - 11; bvx = -Math.abs(bvx); }
        if (by < 11) { by = 11; bvy = Math.abs(bvy); }

        if (bvy > 0 && by >= CH - 56 && by <= CH - 40 && Math.abs(bx - padX) < 44) {
          by = CH - 56;
          bvy = -Math.abs(bvy);
          bvx = (bx - padX) * 5.2;
          env.burst(bx, CH - 50, '#FFE885', 5);
          audio.pop();
        }

        for (let i = bricks.length - 1; i >= 0; i--) {
          const b = bricks[i];
          if (bx + 8 > b.x && bx - 8 < b.x + b.w && by + 8 > b.y && by - 8 < b.y + b.h) {
            bvy *= -1;
            b.hp -= 1;
            audio.found();
            if (b.hp <= 0) {
              env.addScore(2, b.x + b.w / 2, b.y, b.color);
              env.burst(b.x + b.w / 2, b.y + 9, b.color, 8);
              bricks.splice(i, 1);
            } else {
              env.popup('단단한 별!', b.x + b.w / 2, b.y, '#FFE066');
              env.burst(b.x + b.w / 2, b.y + 9, '#FFFFFF', 5);
            }
            if (bricks.length === 0) {
              wave++;
              audio.fanfare();
              env.addScore(20, CW / 2, CH / 2, '#FFCA45');
              if (env.ring) env.ring(CW / 2, CH / 2, '#FFCA45', 48);
              buildWave(wave);
              applyWaveSpeed(1 + Math.min(0.45, (wave - 1) * 0.14));
            }
            break;
          }
        }

        if (by > CH + 20) {
          lives--;
          audio.miss();
          if (env.shake) env.shake(8);
          if (env.flash) env.flash('#FF5964', 0.24);
          if (lives <= 0) { env.gameOver('별공을 모두 놓쳤어요!'); return; }
          bx = padX; by = CH - 72;
          bvx = 135 * (1 + Math.min(0.4, (wave - 1) * 0.12));
          bvy = -235 * (1 + Math.min(0.4, (wave - 1) * 0.12));
        }
      },
      draw(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#2E2B52');
        bg.addColorStop(1, '#4C437A');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);

        ctx.fillStyle = 'rgba(255, 244, 196, 0.45)';
        for (let i = 0; i < 16; i++) {
          ctx.beginPath();
          ctx.arc((i * 67 + 23) % CW, (i * 89 + 35) % CH, 1.3 + (i % 2), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = 0.85;
        drawCatSprite(ctx, catImg, CW - 28, CH - 18, 36);
        ctx.globalAlpha = 1;

        for (const b of bricks) {
          drawBevelBox(ctx, b.x, b.y, b.w, b.h, 6, b.color, b.dark, 'rgba(255,255,255,0.5)', '#472E22');
          if (b.hp > 1) {
            ctx.strokeStyle = '#FFF5C2';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6);
          }
        }

        drawBevelBox(ctx, padX - 40, CH - 48, 80, 14, 7, '#9B7CF2', '#5F41B0', 'rgba(255,255,255,0.55)', '#472E22');
        ctx.fillStyle = '#FFD15C';
        ctx.beginPath(); ctx.arc(padX - 33, CH - 41, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(padX + 33, CH - 41, 4, 0, Math.PI * 2); ctx.fill();
        drawStarShape(ctx, padX, CH - 41, 5.5, '#FFE885');

        for (const t of ballTrail) {
          ctx.fillStyle = `rgba(255, 214, 102, ${(t.life * 2.5).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(t.x, t.y, 6 * (t.life / 0.16), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FFF5CC';
        ctx.strokeStyle = '#472E22';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(bx, by, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawStarShape(ctx, bx, by, 6.5, '#FFAE2B');

        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // =========================================================================
  // 10. 털실 꼬리잡기 (dt 물리 보정 · 꼬리 포획 파티클/탄성 · 3단계 난이도)
  // =========================================================================
  if (id === 'yarn_snake') {
    const cols = 15, rows = 15, cell = 20;
    const ox = (CW - cols * cell) / 2, oy = 22;
    let snake = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
    let dir = { x: 1, y: 0 }, nextDir = { x: 1, y: 0 };
    let food = spawnFood();
    let stepT = 0;
    const YARN_PALETTE = [
      ['#F07B4F', '#FFC1A8', '#B84A24'],
      ['#F2AD3D', '#FFE09E', '#B87716'],
      ['#56BA8A', '#B2F0D1', '#2D7D57'],
      ['#7D96E8', '#C6D4FF', '#4860B0']
    ];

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
        if (y > oy + rows * cell + 2) {
          const dx = x - CW / 2;
          const dy = y - (CH - 37);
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
        const sc = env.getScore();
        const stage = sc < 12 ? 1 : (sc < 28 ? 2 : 3);
        const baseInterval = stage === 1 ? 0.165 : (stage === 2 ? 0.135 : 0.112);
        const minInterval = stage === 1 ? 0.125 : (stage === 2 ? 0.102 : 0.082);
        const interval = Math.max(minInterval, baseInterval - sc * 0.0018);

        if (stepT < interval) return;
        stepT = 0;
        dir = nextDir;

        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || snake.some(s => s.x === head.x && s.y === head.y)) {
          audio.miss();
          if (env.shake) env.shake(8);
          if (env.flash) env.flash('#FF5964', 0.24);
          env.gameOver('벽이나 털실 꼬리에 부딪혔어요!');
          return;
        }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
          audio.found();
          const hx = ox + head.x * cell + cell / 2;
          const hy = oy + head.y * cell + cell / 2;
          env.addScore(1, hx, hy - 8, '#FFCA45');
          env.burst(hx, hy, '#FFCA45', 9);
          if (env.ring) env.ring(hx, hy, '#FFBE3B', 22);
          food = spawnFood();
        } else {
          snake.pop();
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#E6D2BA';
        ctx.fillRect(0, 0, CW, CH);
        roundRect(ctx, ox - 5, oy - 5, cols * cell + 10, rows * cell + 10, 12, '#C7A98B', '#472E22', 1.8);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFDF9' : '#F6EFE4';
            ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
          }
        }

        const fx = ox + food.x * cell + cell / 2;
        const fy = oy + food.y * cell + cell / 2;
        ctx.strokeStyle = '#E09219';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(fx + 5, fy + 5);
        ctx.quadraticCurveTo(fx + 12, fy + 9, fx + 9, fy + 2);
        ctx.stroke();
        drawYarnBall(ctx, fx, fy, 8.5, '#FFBE3B', '#FFE9A3', '#472E22');

        if (snake.length > 1) {
          ctx.strokeStyle = '#E07A52';
          ctx.lineWidth = 4.5;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          snake.forEach((s, i) => {
            const sx = ox + s.x * cell + cell / 2;
            const sy = oy + s.y * cell + cell / 2;
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          });
          ctx.stroke();
        }

        for (let i = snake.length - 1; i >= 0; i--) {
          const s = snake[i];
          const sx = ox + s.x * cell + cell / 2;
          const sy = oy + s.y * cell + cell / 2;
          if (i === 0) {
            drawCatSprite(ctx, catImg, sx, sy - 1, 28, dir.x < 0, 0, 1.06, 0.94);
          } else {
            const [mc, hc, dc] = YARN_PALETTE[i % YARN_PALETTE.length];
            drawYarnBall(ctx, sx, sy, 8, mc, hc, dc);
          }
        }

        const cy = CH - 37;
        drawBevelBox(ctx, CW / 2 - 80, cy - 17, 46, 32, 9, '#FFF9F2', '#C9B39B', '#FFFFFF', '#472E22');
        drawBevelBox(ctx, CW / 2 + 34, cy - 17, 46, 32, 9, '#FFF9F2', '#C9B39B', '#FFFFFF', '#472E22');
        drawBevelBox(ctx, CW / 2 - 23, cy - 27, 46, 23, 8, '#FFF9F2', '#C9B39B', '#FFFFFF', '#472E22');
        drawBevelBox(ctx, CW / 2 - 23, cy + 2, 46, 23, 8, '#FFF9F2', '#C9B39B', '#FFFFFF', '#472E22');
        ctx.fillStyle = '#472E22';
        ctx.font = '700 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('◀', CW / 2 - 57, cy + 3);
        ctx.fillText('▶', CW / 2 + 57, cy + 3);
        ctx.fillText('▲', CW / 2, cy - 11);
        ctx.fillText('▼', CW / 2, cy + 18);
      }
    };
  }

  return null;
}
