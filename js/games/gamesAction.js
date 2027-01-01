// 냥이네 마법의 레시피 - Pou · 미니게임천국 스타일 액션 · 점프 미니게임 (dt 물리 · Game Juice · 300/600/900 난이도)

import {
  roundRect, drawCatSprite, drawStarShape,
  drawLivesHUD, drawTimeBar, drawDifficultyBadge, getSprite
} from './arcadeEngine.js';
import {
  drawBevelBox, drawFluffyCloud, drawSpringPad, drawStormCloud,
  drawShinyCoin, drawPlumpFish, drawCartoonBomb,
  drawYarnBall, drawMeadowBackdrop
} from './arcadeArt.js';

function getDifficultyTier(score) {
  if (score < 300) return 1;
  if (score < 600) return 2;
  if (score < 900) return 3;
  return 4;
}

// v140: 저장된 스냅샷 값을 안전하게 되돌리기 위한 숫자 가드
const numOr = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const arrCopy = (v) => (Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? { ...x } : x)) : []);

export function createActionGame(id, env) {
  const { CW, CH, catImg, audio } = env;

  // =========================================================================
  // 1. 스카이 점프 (Pixepal 스타일 · dt 물리 보정 · 스쿼시&스트레치 · 300/600/900 난이도)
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
      const stage = getDifficultyTier(scoreNow);
      const progress = Math.min(1, scoreNow / 1400);
      const w = Math.max(44, Math.round(70 - progress * 22));

      let type = 'normal';
      let moveVx = 0;
      let spring = false;

      if (stage === 1) {
        type = 'normal';
      } else if (stage === 2) {
        const moveChance = Math.min(0.45, 0.2 + ((scoreNow - 300) / 300) * 0.22);
        if (Math.random() < moveChance) {
          type = 'move';
          const spd = 60 + ((scoreNow - 300) / 300) * 45;
          moveVx = (Math.random() < 0.5 ? 1 : -1) * spd;
        } else if (Math.random() < 0.24) {
          spring = true;
        }
      } else {
        const r = Math.random();
        if (r < (stage === 4 ? 0.28 : 0.22)) {
          type = 'crumble';
        } else if (r < 0.64) {
          type = 'move';
          const spd = stage === 4 ? 135 : 98 + Math.min(40, ((scoreNow - 600) / 300) * 35);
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
    let crowSpawnCooldown = 2.2;

    function spawnCrow(yPos, scoreNow) {
      const goRight = Math.random() < 0.5;
      const spd = 88 + Math.min(75, Math.max(0, (scoreNow - 600) / 600) * 65);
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
      // v140: 일시정지·화면 꺼짐·새로고침 이어하기용 전체 상태
      snapshot() {
        return {
          px, py, vx, vy, targetX, camY, maxH, stretchTimer, crowSpawnCooldown,
          plats: plats.map((p) => ({ ...p })),
          crows: crows.map((c) => ({ ...c })),
          farClouds: farClouds.map((c) => ({ x: c.x }))
        };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        px = numOr(s.px, px); py = numOr(s.py, py); vx = numOr(s.vx, 0); vy = numOr(s.vy, 0);
        targetX = numOr(s.targetX, px); camY = numOr(s.camY, 0); maxH = numOr(s.maxH, 0);
        stretchTimer = numOr(s.stretchTimer, 0); crowSpawnCooldown = numOr(s.crowSpawnCooldown, 2.2);
        if (Array.isArray(s.plats) && s.plats.length) {
          plats.length = 0;
          for (const p of s.plats) plats.push({ ...p });
        }
        crows.length = 0;
        for (const c of arrCopy(s.crows)) crows.push(c);
        if (Array.isArray(s.farClouds) && s.farClouds.length === farClouds.length) {
          for (let i = 0; i < farClouds.length; i++) farClouds[i].x = numOr(s.farClouds[i] && s.farClouds[i].x, farClouds[i].x);
        }
      },
      controls: {
        mode: 'slider',
        label: '좌우로 밀거나 ◀ ▶ 버튼으로 구름 점프 조향',
        onX(x) { targetX = x; }
      },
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
            maxH += 20;
            env.setScore(maxH);
            env.popup('+20', p.x + p.w / 2, p.y - camY - 26, '#FFCA45');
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

        if (maxH >= 600) {
          crowSpawnCooldown -= dt;
          if (crowSpawnCooldown <= 0 && crows.length < (maxH >= 900 ? 3 : 2)) {
            const spawnY = camY - 24 - Math.random() * 90;
            spawnCrow(spawnY, maxH);
            crowSpawnCooldown = Math.max(1.5, 3.0 - ((maxH - 600) / 600) * 1.1);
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
              maxH += 40;
              env.setScore(maxH);
              triggerJump(-560, cr.x, cr.y + 10, true);
              env.popup('+40 까마귀 밟기!', cr.x, cr.y - camY - 24, '#FFE066');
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
        const heightScore = Math.max(0, Math.floor(-camY / 8));
        if (heightScore > maxH) {
          maxH = heightScore;
          env.setScore(maxH);
        }

        let topY = Infinity;
        for (const p of plats) {
          if (!p.crumbling && p.y < topY) topY = p.y;
        }
        const stage = getDifficultyTier(maxH);
        while (topY > camY - 60) {
          const gapBase = stage === 1 ? 45 : (stage === 2 ? 49 : 53);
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
        const hRatio = Math.min(1, maxH / 1200);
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

        drawDifficultyBadge(ctx, maxH);
      }
    };
  }

  // =========================================================================
  // 2. 냥이 꾹꾹이 리듬 (왼발/오른발 꾹꾹이 리듬 게임 · 45초 코지 세션 · 300/600/900 난이도)
  // =========================================================================
  if (id === 'cat_knead') {
    const SESSION_TIME = 45;
    const HIT_Y = 304;
    const SPAWN_Y = -24;
    const LANE_X = [76, CW - 76];
    const PAD_Y = HIT_Y - 10;
    const CAT_X = CW / 2;
    const CAT_Y = 248;
    const CAT_SIZE = 122;

    const PERFECT_WIN = 0.085;
    const GOOD_WIN = 0.17;

    // 선택한 입양 고양이의 윙크 수채화 포즈 (없으면 평소 표정 유지)
    const idMatch = ((catImg && catImg.src) || '').match(/\/assets\/cats\/([a-z0-9_-]+)\.(?:png|webp)/i);
    const winkCatId = idMatch ? idMatch[1] : 'mochi';
    const winkImg = getSprite(`./assets/cats/poses/${winkCatId}_wink.webp`);

    // 칼림바 / 마림바 풍 펜타토닉 음계
    const KALIMBA_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    // 난이도 단계별 템포 (점수가 300/600/900을 넘을수록 빨라져요)
    const TIERS = {
      1: { beat: 0.86, travel: 1.34, rest: 0.26, dbl: 0.0, gold: 0.07 },
      2: { beat: 0.74, travel: 1.22, rest: 0.16, dbl: 0.10, gold: 0.08 },
      3: { beat: 0.64, travel: 1.12, rest: 0.10, dbl: 0.16, gold: 0.09 },
      4: { beat: 0.55, travel: 1.02, rest: 0.05, dbl: 0.22, gold: 0.10 }
    };

    let time = 0;
    let timeLeft = SESSION_TIME;
    let lives = 3;
    let ended = false;
    let sessionDone = false;
    const notes = [];
    let nextHitAt = 2.0;
    let lastLane = 0;
    let lastWasGold = false;
    let combo = 0;
    let maxCombo = 0;
    let hits = 0;
    let feverTimer = 0;
    let winkTimer = 0;
    let catBounce = 0;
    const pawBounce = [0, 0];
    const padFlash = [0, 0];
    let judgeText = '';
    let judgeColor = '#FF5E88';
    let judgeLife = 0;
    const heartsFx = [];

    const sparkles = Array.from({ length: 16 }, (_, i) => ({
      x: (i * 73 + 29) % CW,
      y: ((i * 47 + 21) % (CH - 90)) + 70,
      r: 1.2 + (i % 3) * 0.8,
      phase: i * 0.9,
      col: i % 3 === 0 ? '#FFD0DD' : (i % 3 === 1 ? '#FFF0B8' : '#D9CCFF')
    }));

    function spawnHeartBurst(x, y, count, strong = false) {
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.15;
        const spd = (strong ? 70 : 45) + Math.random() * 75;
        heartsFx.push({
          x: x + (Math.random() - 0.5) * 26,
          y: y + (Math.random() - 0.5) * 10,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          r: (strong ? 4.2 : 3.1) + Math.random() * 2.4,
          rot: (Math.random() - 0.5) * 0.8,
          vr: (Math.random() - 0.5) * 3,
          life: 0.55 + Math.random() * 0.35,
          maxLife: 0.9,
          col: i % 3 === 0 ? '#FF6F91' : (i % 3 === 1 ? '#FFA6BC' : '#FFD5E0')
        });
      }
    }

    function playKalimba(lane, grade, comb) {
      const step = (comb + lane * 2) % KALIMBA_SCALE.length;
      const f = KALIMBA_SCALE[step];
      const gain = grade === 'PERFECT' ? 0.085 : 0.05;
      audio.playTone(f, 0.34, 'sine', gain, 0);
      audio.playTone(f * 2, 0.15, 'triangle', gain * 0.32, 0.008);
      if (grade === 'PERFECT') audio.playTone(f * 1.5, 0.24, 'sine', gain * 0.24, 0.03);
    }

    function ensureScheduled() {
      while (nextHitAt <= time + 2.1 && nextHitAt <= SESSION_TIME - 0.1) {
        const cfg = TIERS[getDifficultyTier(env.getScore())];
        const hitAt = nextHitAt;
        const lanes = [];
        if (Math.random() >= cfg.rest) {
          if (Math.random() < cfg.dbl) {
            lanes.push(0, 1);
          } else {
            let lane = Math.random() < 0.5 ? 0 : 1;
            if (lane === lastLane && Math.random() < 0.55) lane = 1 - lane;
            lanes.push(lane);
            lastLane = lane;
          }
        }
        for (const lane of lanes) {
          let type;
          if (!lastWasGold && hitAt > 7 && Math.random() < cfg.gold) {
            type = 'gold';
            lastWasGold = true;
          } else {
            type = Math.random() < 0.42 ? 'heart' : 'paw';
            lastWasGold = false;
          }
          notes.push({
            lane,
            type,
            hitAt,
            spawnAt: hitAt - cfg.travel,
            resolved: false,
            missed: false,
            wobble: Math.random() * Math.PI * 2
          });
        }
        nextHitAt += cfg.beat;
      }
    }

    function handleMiss(note) {
      combo = 0;
      lives -= 1;
      judgeText = 'MISS';
      judgeColor = '#8A8FA3';
      judgeLife = 0.45;
      audio.miss();
      if (env.shake) env.shake(6);
      if (env.flash) env.flash('#FF9DB5', 0.13);
      if (lives <= 0) {
        lives = 0;
        ended = true;
        env.gameOver('하트를 모두 잃었어요… 천천히 다시 꾹꾹해요 🐾');
      }
    }

    function judgeLane(lane) {
      if (ended) return;
      pawBounce[lane] = 1;
      padFlash[lane] = 1;

      let best = null;
      let bestAbs = Infinity;
      for (const n of notes) {
        if (n.resolved || n.lane !== lane || time < n.spawnAt) continue;
        const abs = Math.abs(time - n.hitAt);
        if (abs <= GOOD_WIN && abs < bestAbs) {
          best = n;
          bestAbs = abs;
        }
      }

      if (!best) {
        // 빈 발딛임: 벌점 없이 부드러운 나무 소리만
        audio.playTone(lane === 0 ? 392.0 : 440.0, 0.06, 'sine', 0.022, 0);
        return;
      }

      const grade = bestAbs <= PERFECT_WIN ? 'PERFECT' : 'GOOD';
      best.resolved = true;
      best.grade = grade;

      combo += 1;
      if (combo > maxCombo) maxCombo = combo;
      hits += 1;

      const isGold = best.type === 'gold';
      const feverActive = feverTimer > 0;
      let base = isGold ? (grade === 'PERFECT' ? 40 : 20) : (grade === 'PERFECT' ? 16 : 8);
      if (grade === 'PERFECT') base += Math.min(8, Math.floor(combo / 4) * 2);
      const gain = base * (feverActive ? 2 : 1);
      env.addScore(gain, LANE_X[lane], HIT_Y - 56, isGold ? '#D99400' : (grade === 'PERFECT' ? '#FF5E88' : '#7E6CC8'));

      // 꾹꾹이 10번마다 잃은 하트 1개 회복 (코지 세션 — 꾸준히 하면 45초를 끝까지 즐길 수 있어요)
      if (hits % 10 === 0 && lives < 3) {
        lives += 1;
        env.popup('💗 하트 회복', CW / 2, 196, '#E8567C');
        env.burst(CAT_X, 150, '#FFB3C6', 10);
        audio.chime();
      }

      winkTimer = 0.42;
      catBounce = 1;
      judgeText = grade;
      judgeColor = isGold ? '#E39A00' : (grade === 'PERFECT' ? '#FF5E88' : '#8A79CE');
      judgeLife = 0.5;

      const px = LANE_X[lane];
      const py = PAD_Y - 12;
      if (grade === 'PERFECT') {
        env.ring(px, py, isGold ? '#FFD45C' : '#FF8FA8', 40);
        env.burst(px, py, isGold ? '#FFD45C' : '#FFB3C6', 12);
        spawnHeartBurst(px, py, isGold ? 12 : 8, true);
        audio.vibrate(14);
      } else {
        env.ring(px, py, '#C9B6F5', 30);
        spawnHeartBurst(px, py, 4);
      }

      if (isGold) {
        feverTimer = 4.6;
        env.flash('#FFE38A', 0.22);
        env.popup('츄르 보너스! 하트 피버', CW / 2, 148, '#D99400');
        audio.found();
      } else {
        playKalimba(lane, grade, combo);
      }
    }

    function drawNote(ctx, x, y, type, lane, scale = 1, dim = false, inZone = false) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      if (inZone && !dim) {
        ctx.globalAlpha = 0.35 + 0.25 * Math.sin(performance.now() * 0.018);
        ctx.fillStyle = type === 'gold' ? '#FFD45C' : (lane === 0 ? '#FF9DB5' : '#B39AF0');
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (type === 'gold') {
        // 골든 츄르 보너스 노트
        const pulse = 1 + 0.05 * Math.sin(performance.now() * 0.012);
        ctx.scale(pulse, pulse);
        ctx.shadowColor = 'rgba(255, 196, 60, 0.9)';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#FFE27A';
        ctx.strokeStyle = '#A96B12';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        // 작은 츄르 막대
        ctx.save();
        ctx.rotate(-0.5);
        roundRect(ctx, -13, -5, 26, 10, 5, '#FFFDF5', '#A96B12', 1.6);
        ctx.fillStyle = '#FF9EB5';
        ctx.fillRect(-3, -4, 6, 8);
        ctx.restore();
        drawStarShape(ctx, 15, -15, 5.5, '#FFF7C2', '#C48A1A');
        drawStarShape(ctx, -16, 13, 4, '#FFF7C2', '#C48A1A');
      } else if (type === 'heart') {
        const fillCol = dim ? '#CFC8CF' : (lane === 0 ? '#FF9DB5' : '#B79BF0');
        const dark = dim ? '#9A929A' : (lane === 0 ? '#B95574' : '#7759B9');
        ctx.fillStyle = fillCol;
        ctx.strokeStyle = dark;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.bezierCurveTo(-22, 0, -19, -15, -8, -15);
        ctx.bezierCurveTo(-3, -15, 0, -11, 0, -8);
        ctx.bezierCurveTo(0, -11, 3, -15, 8, -15);
        ctx.bezierCurveTo(19, -15, 21, 0, 0, 15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.ellipse(-7, -8, 4.5, 2.6, -0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 발바닥 노트
        const fillCol = dim ? '#D3CDD2' : (lane === 0 ? '#FFD0DC' : '#DCCDFB');
        const dark = dim ? '#9A929A' : (lane === 0 ? '#B95574' : '#7759B9');
        const jelly = dim ? '#B9B2B8' : (lane === 0 ? '#FF8FAA' : '#A88BE4');
        ctx.fillStyle = fillCol;
        ctx.strokeStyle = dark;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = jelly;
        ctx.beginPath();
        ctx.ellipse(0, 4, 8.5, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        [[-11, -4], [-4, -10], [4, -10], [11, -4]].forEach(([bx, by]) => {
          ctx.beginPath();
          ctx.ellipse(bx, by, 3.4, 4.2, 0, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();
    }

    return {
      // v140: 노트 배열·콤보·남은 시간·목숨까지 그대로 복원
      snapshot() {
        return {
          time, timeLeft, lives, nextHitAt, lastLane, lastWasGold,
          combo, maxCombo, hits, feverTimer, winkTimer, catBounce, judgeText, judgeColor, judgeLife,
          notes: notes.map((n) => ({ ...n }))
        };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        time = numOr(s.time, 0); timeLeft = Math.max(0, numOr(s.timeLeft, SESSION_TIME));
        lives = Math.max(1, Math.floor(numOr(s.lives, 3)));
        nextHitAt = numOr(s.nextHitAt, 2); lastLane = s.lastLane === 1 ? 1 : 0; lastWasGold = !!s.lastWasGold;
        combo = numOr(s.combo, 0); maxCombo = numOr(s.maxCombo, 0); hits = numOr(s.hits, 0);
        feverTimer = numOr(s.feverTimer, 0); winkTimer = numOr(s.winkTimer, 0); catBounce = numOr(s.catBounce, 0);
        judgeText = typeof s.judgeText === 'string' ? s.judgeText : '';
        judgeColor = typeof s.judgeColor === 'string' ? s.judgeColor : '#FF5E88';
        judgeLife = numOr(s.judgeLife, 0);
        notes.length = 0;
        for (const n of arrCopy(s.notes)) notes.push({ ...n, resolved: !!n.resolved, missed: !!n.missed });
        ended = false;
      },
      controls: {
        mode: 'dual',
        leftIcon: '🐾',
        leftLabel: '왼발 꾹꾹',
        leftColor: '#FF9DB5',
        leftDark: '#C96582',
        rightIcon: '🐾',
        rightLabel: '오른발 꾹꾹',
        rightColor: '#B79BF0',
        rightDark: '#7E63C4',
        onLeft: () => judgeLane(0),
        onRight: () => judgeLane(1)
      },
      onDown(x) { judgeLane(x < CW / 2 ? 0 : 1); },
      onKey(k) {
        if (k === 'ArrowLeft') judgeLane(0);
        else if (k === 'ArrowRight') judgeLane(1);
      },
      update(dt) {
        if (ended) return;
        time += dt;
        timeLeft = Math.max(0, SESSION_TIME - time);

        if (feverTimer > 0) feverTimer = Math.max(0, feverTimer - dt);
        if (winkTimer > 0) winkTimer = Math.max(0, winkTimer - dt);
        if (catBounce > 0) catBounce = Math.max(0, catBounce - dt * 4.2);
        if (judgeLife > 0) judgeLife = Math.max(0, judgeLife - dt);
        for (let l = 0; l < 2; l++) {
          if (pawBounce[l] > 0) pawBounce[l] = Math.max(0, pawBounce[l] - dt * 4.4);
          if (padFlash[l] > 0) padFlash[l] = Math.max(0, padFlash[l] - dt * 3.4);
        }

        ensureScheduled();

        for (let i = notes.length - 1; i >= 0; i--) {
          const n = notes[i];
          if (!n.resolved) {
            if (time > n.hitAt + GOOD_WIN) {
              n.resolved = true;
              n.missed = true;
              handleMiss(n);
              if (ended) return;
            }
          } else if (n.missed) {
            if (time > n.hitAt + GOOD_WIN + 0.55) notes.splice(i, 1);
          } else {
            notes.splice(i, 1);
          }
        }

        for (let i = heartsFx.length - 1; i >= 0; i--) {
          const hp = heartsFx[i];
          hp.life -= dt;
          if (hp.life <= 0) {
            heartsFx.splice(i, 1);
            continue;
          }
          hp.x += hp.vx * dt;
          hp.y += hp.vy * dt;
          hp.vy += 95 * dt;
          hp.rot += hp.vr * dt;
        }

        if (!sessionDone && time >= SESSION_TIME) sessionDone = true;
        if (sessionDone && time >= SESSION_TIME + 0.35) {
          ended = true;
          env.gameOver(`45초 꾹꾹이 세션 완주! ${Math.max(1, hits)}번 꾹꾹 · 최고 ${maxCombo}콤보 🐾`);
        }
      },
      draw(ctx) {
        const tNow = performance.now();

        // 1) 크림-블러시 파스텔 수채화 배경
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#FFF4F0');
        bg.addColorStop(0.55, '#FFEAF0');
        bg.addColorStop(1, '#F5E6FF');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);

        const glow = ctx.createRadialGradient(CAT_X, 235, 20, CAT_X, 235, 175);
        glow.addColorStop(0, feverTimer > 0 ? 'rgba(255, 225, 140, 0.55)' : 'rgba(255, 255, 255, 0.78)');
        glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 40, CW, CH - 40);

        for (const s of sparkles) {
          const tw = 0.45 + 0.55 * Math.sin(tNow * 0.0024 + s.phase);
          ctx.globalAlpha = Math.max(0.15, tw * 0.75);
          ctx.fillStyle = s.col;
          ctx.beginPath();
          ctx.arc(s.x, s.y + Math.sin(tNow * 0.0012 + s.phase) * 4, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 2) 두 레인 길
        for (let l = 0; l < 2; l++) {
          const x = LANE_X[l];
          roundRect(ctx, x - 34, 68, 68, HIT_Y - 50, 30,
            l === 0 ? 'rgba(255, 179, 199, 0.22)' : 'rgba(183, 155, 242, 0.22)',
            'rgba(255, 255, 255, 0.85)', 1.6);
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.lineWidth = 2;
          ctx.setLineDash([2, 9]);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x, 82);
          ctx.lineTo(x, HIT_Y - 34);
          ctx.stroke();
          ctx.restore();
        }

        // 3) 판정선 & 꾹꾹이 쿠션 패드 (왼발 핑크 / 오른발 라벤더)
        for (let l = 0; l < 2; l++) {
          const x = LANE_X[l];
          const scale = 1 + padFlash[l] * 0.14;
          const col = l === 0 ? '#FFC7D6' : '#D7C6FA';
          const hi = l === 0 ? '#FFE9EF' : '#EEE6FF';
          ctx.save();
          ctx.translate(x, PAD_Y + 8);
          ctx.scale(scale, scale);
          ctx.fillStyle = 'rgba(90, 55, 70, 0.14)';
          ctx.beginPath();
          ctx.ellipse(0, 13, 33, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          const pg = ctx.createLinearGradient(0, -18, 0, 20);
          pg.addColorStop(0, hi);
          pg.addColorStop(1, col);
          ctx.fillStyle = pg;
          ctx.strokeStyle = '#6B4A57';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, 31, 19, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = l === 0 ? '#F48CA6' : '#A688E8';
          ctx.beginPath();
          ctx.ellipse(0, 4, 11, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          for (let k = 0; k < 4; k++) {
            const a = -1.9 + k * 0.62;
            ctx.beginPath();
            ctx.ellipse(Math.cos(a) * 16, Math.sin(a) * 8 - 4, 4, 5, a + Math.PI / 2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // 4) 떨어지는 노트 (발바닥 · 하트 · 골드 츄르)
        for (const n of notes) {
          if (time < n.spawnAt) continue;
          if (n.resolved && n.missed) {
            const over = time - (n.hitAt + GOOD_WIN);
            const yMiss = HIT_Y + over * 250;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - over / 0.5);
            drawNote(ctx, LANE_X[n.lane], yMiss, n.type, n.lane, 0.86, true);
            ctx.restore();
            continue;
          }
          if (n.resolved) continue;
          const prog = Math.max(0, Math.min(1.1, (time - n.spawnAt) / (n.hitAt - n.spawnAt)));
          const y = SPAWN_Y + (HIT_Y - SPAWN_Y) * prog;
          const wob = Math.sin(tNow * 0.004 + n.wobble) * 2;
          drawNote(ctx, LANE_X[n.lane] + wob, y, n.type, n.lane, 1, false, time >= n.hitAt - GOOD_WIN);
        }

        // 5) 꾹꾹이 도우 쿠션
        ctx.save();
        ctx.translate(CAT_X, 329);
        ctx.fillStyle = 'rgba(70, 40, 55, 0.16)';
        ctx.beginPath();
        ctx.ellipse(0, 12, 82, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        const dg = ctx.createLinearGradient(0, -26, 0, 22);
        dg.addColorStop(0, '#FFF1D6');
        dg.addColorStop(0.55, '#F7DCA9');
        dg.addColorStop(1, '#EBC286');
        ctx.fillStyle = dg;
        ctx.strokeStyle = '#8A6145';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 78, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 250, 235, 0.72)';
        ctx.beginPath();
        ctx.ellipse(-10, -8, 52, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        [[-46, 6, 2.2], [-30, 13, 1.6], [36, 10, 2], [52, 2, 1.5], [10, 16, 1.8]].forEach(([fx, fy, fr]) => {
          ctx.beginPath();
          ctx.arc(fx, fy, fr, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();

        // 6) 고양이 (선택한 입양 냥이 · 꾹꾹이 성공 시 0.42초 윙크)
        const isWink = winkTimer > 0 && winkImg && winkImg.complete && winkImg.naturalWidth > 0;
        const activeImg = isWink ? winkImg : catImg;
        const bounce = catBounce > 0 ? Math.sin(catBounce * Math.PI) : 0;
        const sy = 1 - bounce * 0.07;
        const sx = 1 + bounce * 0.06;
        const tilt = (pawBounce[0] - pawBounce[1]) * 0.08;
        drawCatSprite(ctx, activeImg, CAT_X, CAT_Y - bounce * 4, CAT_SIZE, false, tilt, sx, sy);

        // 꾹꾹이 앞발 (좌/우) — 누를 때 통통 튀어 오르며 쿠션을 누릅니다
        for (let l = 0; l < 2; l++) {
          const b = pawBounce[l];
          const dir = l === 0 ? -1 : 1;
          const px = CAT_X + dir * 36 - dir * b * 3;
          const py = HIT_Y - 24 - b * 20;
          const pawScale = 1 + b * 0.16;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(dir * 0.28);
          ctx.scale(pawScale, pawScale);
          ctx.fillStyle = '#FFF4E4';
          ctx.strokeStyle = '#6B4A3A';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#F58CA7';
          ctx.beginPath();
          ctx.ellipse(0, 2, 6.5, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(-6, -5, 2.7, 3.3, -0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(0, -7, 2.7, 3.3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(6, -5, 2.7, 3.3, 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 7) 하트 버스트 파티클
        for (const hp of heartsFx) {
          const a = Math.max(0, hp.life / hp.maxLife);
          ctx.save();
          ctx.globalAlpha = Math.min(1, a * 1.3);
          ctx.translate(hp.x, hp.y);
          ctx.rotate(hp.rot);
          ctx.fillStyle = hp.col;
          ctx.strokeStyle = 'rgba(120, 50, 70, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, hp.r);
          ctx.bezierCurveTo(-hp.r * 1.6, -hp.r * 0.2, -hp.r * 1.2, -hp.r * 1.4, 0, -hp.r * 0.5);
          ctx.bezierCurveTo(hp.r * 1.2, -hp.r * 1.4, hp.r * 1.6, -hp.r * 0.2, 0, hp.r);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.globalAlpha = 1;

        // 8) 판정 텍스트 (PERFECT / GOOD / MISS)
        if (judgeLife > 0) {
          const age = 0.5 - judgeLife;
          const pop = age < 0.1 ? 0.7 + (age / 0.1) * 0.45 : Math.max(1, 1.15 - (age - 0.1) * 1.6);
          ctx.save();
          ctx.translate(CW / 2, 150);
          ctx.scale(pop, pop);
          ctx.globalAlpha = Math.min(1, judgeLife * 3.2);
          ctx.font = '800 22px Jua, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 6;
          ctx.strokeText(judgeText, 0, 0);
          ctx.strokeStyle = '#5B3A46';
          ctx.lineWidth = 2.6;
          ctx.strokeText(judgeText, 0, 0);
          ctx.fillStyle = judgeColor;
          ctx.fillText(judgeText, 0, 0);
          ctx.restore();
        }
        ctx.globalAlpha = 1;

        // 9) 하트 피버 표시
        if (feverTimer > 0) {
          const fp = 1 + 0.04 * Math.sin(tNow * 0.014);
          ctx.save();
          ctx.translate(CW / 2, 68);
          ctx.scale(fp, fp);
          roundRect(ctx, -56, -12, 112, 24, 12, 'rgba(255, 228, 138, 0.94)', '#C48A1A', 1.6);
          ctx.fillStyle = '#8A5A08';
          ctx.font = '800 12px Jua, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('💛 하트 피버 ×2', 0, 4);
          ctx.restore();
        }

        // 10) HUD — 45초 타임바 · 하트 3개 · 콤보 · LV 배지
        drawTimeBar(ctx, timeLeft / SESSION_TIME, feverTimer > 0 ? '#F2B84B' : '#F08DA8');
        drawLivesHUD(ctx, lives, 3, 24, 46);
        drawDifficultyBadge(ctx, env.getScore(), CW - 54, 42);
        if (combo >= 2) {
          ctx.save();
          ctx.textAlign = 'center';
          ctx.lineJoin = 'round';
          ctx.font = '800 13px Jua, sans-serif';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 4.5;
          ctx.strokeText(`COMBO ${combo}`, CW / 2, 49);
          ctx.strokeStyle = '#5B3A46';
          ctx.lineWidth = 2;
          ctx.strokeText(`COMBO ${combo}`, CW / 2, 49);
          ctx.fillStyle = combo >= 10 ? '#FF5E88' : '#D97B9C';
          ctx.fillText(`COMBO ${combo}`, CW / 2, 49);
          ctx.restore();
        }
      }
    };
  }

  // =========================================================================
  // 3. 구름 날기 (점수 상향 · 300/600/900 난이도)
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
      // v140: 새 높이·속도·기둥 배열 그대로 복원
      snapshot() {
        return { py, vy, scroll, flapAnim, spawnT, gates: gates.map((g) => ({ ...g })) };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        py = numOr(s.py, py); vy = numOr(s.vy, vy); scroll = numOr(s.scroll, 0);
        flapAnim = numOr(s.flapAnim, 0); spawnT = numOr(s.spawnT, 0.4);
        gates.length = 0;
        for (const g of arrCopy(s.gates)) gates.push({ ...g, passed: !!g.passed });
      },
      controls: {
        mode: 'single',
        icon: '🪽',
        label: '터치하여 날개짓 상승!',
        sub: '톡톡 눌러 정원 기둥 사이를 통과하세요',
        color: '#5CC89C',
        dark: '#358F6B',
        onPress: flap
      },
      onDown: flap,
      onKey(k) { if (k === ' ' || k === 'ArrowUp') flap(); },
      update(dt) {
        const sc = env.getScore();
        const stage = getDifficultyTier(sc);
        const moveSpd = stage === 1 ? 148 : (stage === 2 ? 176 : (stage === 3 ? 205 : 232));

        scroll += moveSpd * dt;
        vy += 760 * dt;
        py += vy * dt;
        if (flapAnim > 0) flapAnim = Math.max(0, flapAnim - dt);

        spawnT -= dt;
        if (spawnT <= 0) {
          const baseGap = stage === 1 ? 132 : (stage === 2 ? 118 : (stage === 3 ? 106 : 98));
          const gapH = Math.max(94, baseGap - Math.min(24, sc * 0.02));
          const gapY = 64 + Math.random() * (CH - 144 - gapH);
          const bobAmp = stage >= 2 ? (stage === 4 ? 22 : (stage === 3 ? 16 : 10)) : 0;
          gates.push({
            x: CW + 20,
            baseGapY: gapY,
            gapY,
            gapH,
            bobPhase: Math.random() * Math.PI * 2,
            bobAmp,
            passed: false
          });
          spawnT = stage === 1 ? 1.45 : (stage === 2 ? 1.3 : (stage === 3 ? 1.16 : 1.04));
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
            const pts = stage === 1 ? 10 : (stage === 2 ? 15 : (stage === 3 ? 20 : 25));
            env.addScore(pts, 86, py - 26, '#FFCA45');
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

        drawDifficultyBadge(ctx, env.getScore());
      }
    };
  }

  // =========================================================================
  // 4. 스카이 낙하 (풍선 점수 + 낙하 거리 점수 · 300/600/900 난이도)
  // =========================================================================
  if (id === 'free_fall') {
    let px = CW / 2, targetX = CW / 2;
    let fallDist = 0, distScoreAcc = 0, lives = 3, hitFlash = 0;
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
      // v140: 낙하 거리·목숨·별풍선/먹구름 배열 복원
      snapshot() {
        return { px, targetX, fallDist, distScoreAcc, lives, hitFlash, spawnT, objs: objs.map((o) => ({ ...o })) };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        px = numOr(s.px, px); targetX = numOr(s.targetX, px); fallDist = numOr(s.fallDist, 0);
        distScoreAcc = numOr(s.distScoreAcc, 0); lives = Math.max(1, Math.floor(numOr(s.lives, 3)));
        hitFlash = numOr(s.hitFlash, 0); spawnT = numOr(s.spawnT, 0.3);
        objs.length = 0;
        for (const o of arrCopy(s.objs)) objs.push(o);
      },
      controls: {
        mode: 'slider',
        label: '좌우로 밀거나 ◀ ▶ 버튼으로 낙하산 조종',
        onX(x) { targetX = x; }
      },
      onDown(x) { targetX = x; },
      onMove(x, _y, _dx, _dy, down) { if (down) targetX = x; },
      update(dt) {
        if (env.pointer.down) targetX = env.pointer.x;
        px += (targetX - px) * Math.min(1, dt * 11);
        px = Math.max(24, Math.min(CW - 24, px));
        if (hitFlash > 0) hitFlash = Math.max(0, hitFlash - dt);

        const sc = env.getScore();
        const stage = getDifficultyTier(sc);
        const spd = (stage === 1 ? 170 : (stage === 2 ? 210 : (stage === 3 ? 250 : 290))) + Math.min(90, sc * 0.15);
        const stepDist = spd * dt;
        fallDist += stepDist;
        distScoreAcc += stepDist;
        if (distScoreAcc >= 55) {
          const gained = Math.floor(distScoreAcc / 55) * (2 + stage);
          distScoreAcc %= 55;
          env.addScore(gained);
        }

        spawnT -= dt;
        if (spawnT <= 0) {
          const stormChance = stage === 1 ? 0.32 : (stage === 2 ? 0.44 : (stage === 3 ? 0.54 : 0.62));
          const isStorm = Math.random() < stormChance;
          objs.push({
            type: isStorm ? 'storm' : 'star',
            x: 30 + Math.random() * (CW - 60),
            y: CH + 28,
            vx: isStorm && stage >= 2 ? (Math.random() < 0.5 ? 1 : -1) * (stage >= 3 ? 56 : 32) : 0,
            col: BALLOON_COLS[Math.floor(Math.random() * BALLOON_COLS.length)]
          });
          spawnT = stage === 1 ? 0.46 : (stage === 2 ? 0.38 : (stage === 3 ? 0.32 : 0.27));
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
            env.addScore(15 + stage * 3, o.x, o.y, '#FFCA45');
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
        drawDifficultyBadge(ctx, env.getScore());
      }
    };
  }

  // =========================================================================
  // 5. 먹보 냥이 (마법요리 레벨 차등 점수 + 점수 상향 · 300/600/900 난이도)
  // =========================================================================
  if (id === 'food_drop') {
    const foodCatalog = [
      { key: 'bakery_2', lv: 1, pts: 12 },
      { key: 'bakery_3', lv: 1, pts: 15 },
      { key: 'soup_2',   lv: 2, pts: 24 },
      { key: 'bakery_4', lv: 2, pts: 28 },
      { key: 'tea_3',    lv: 3, pts: 40 },
      { key: 'soup_5',   lv: 3, pts: 45 },
      { key: 'tea_4',    lv: 4, pts: 60 }
    ].map(item => ({ ...item, img: getSprite(`./assets/items/${item.key}.png`) }));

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
      // v140: 바구니 위치·목숨·떨어지는 음식/폭탄 배열 복원 (이미지 객체는 카탈로그 인덱스로 저장)
      snapshot() {
        return {
          px, targetX, lives, elapsed, catchAnim, spawnT,
          drops: drops.map((d) => ({
            x: d.x, y: d.y, vy: d.vy, rot: d.rot, bad: !!d.bad, lv: d.lv, pts: d.pts,
            ci: foodCatalog.findIndex((f) => f.img === d.img)
          }))
        };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        px = numOr(s.px, px); targetX = numOr(s.targetX, px);
        lives = Math.max(1, Math.floor(numOr(s.lives, 3))); elapsed = numOr(s.elapsed, 0);
        catchAnim = numOr(s.catchAnim, 0); spawnT = numOr(s.spawnT, 0.3);
        drops.length = 0;
        for (const d of arrCopy(s.drops)) {
          const pick = foodCatalog[d.ci >= 0 && d.ci < foodCatalog.length ? d.ci : 0];
          drops.push({ x: numOr(d.x, CW / 2), y: numOr(d.y, -20), vy: numOr(d.vy, 160), rot: numOr(d.rot, 0), bad: !!d.bad, lv: numOr(d.lv, 1), pts: numOr(d.pts, 12), img: pick.img });
        }
      },
      controls: {
        mode: 'slider',
        label: '좌우로 밀거나 ◀ ▶ 버튼으로 바구니 이동',
        onX(x) { targetX = x; }
      },
      onDown(x) { targetX = x; },
      onMove(x, _y, _dx, _dy, down) { if (down) targetX = x; },
      update(dt) {
        elapsed += dt;
        if (catchAnim > 0) catchAnim = Math.max(0, catchAnim - dt);
        if (env.pointer.down) targetX = env.pointer.x;
        px += (targetX - px) * Math.min(1, dt * 14);
        px = Math.max(30, Math.min(CW - 30, px));

        const sc = env.getScore();
        const stage = getDifficultyTier(sc);

        spawnT -= dt;
        if (spawnT <= 0) {
          const bombChance = stage === 1 ? 0.16 : (stage === 2 ? 0.24 : (stage === 3 ? 0.31 : 0.37));
          const bad = Math.random() < bombChance;
          const baseVy = stage === 1 ? 145 : (stage === 2 ? 180 : (stage === 3 ? 215 : 245));
          const maxPool = Math.min(foodCatalog.length, 3 + stage);
          const pick = foodCatalog[Math.floor(Math.random() * maxPool)];
          drops.push({
            x: 28 + Math.random() * (CW - 56),
            y: -20,
            vy: baseVy + Math.min(130, sc * 0.25) + Math.random() * 42,
            rot: (Math.random() - 0.5) * 0.3,
            bad,
            lv: pick.lv,
            pts: pick.pts,
            img: pick.img
          });
          const minInterval = stage === 1 ? 0.46 : (stage === 2 ? 0.38 : (stage === 3 ? 0.31 : 0.26));
          spawnT = Math.max(minInterval, 0.68 - Math.min(0.32, sc * 0.0004));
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
              const col = d.lv >= 4 ? '#FFCA45' : (d.lv === 3 ? '#FF8A3D' : '#65B87A');
              env.addScore(d.pts, d.x, d.y - 12, col);
              env.burst(d.x, d.y, '#FFD166', 6 + d.lv * 2);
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
            const auraCol = d.lv >= 4 ? 'rgba(255, 202, 69, 0.5)' : (d.lv === 3 ? 'rgba(255, 145, 77, 0.4)' : 'rgba(255, 224, 140, 0.3)');
            ctx.fillStyle = auraCol;
            ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
            if (d.img && d.img.complete && d.img.naturalWidth > 0) {
              ctx.drawImage(d.img, -19, -19, 38, 38);
            } else {
              drawPlumpFish(ctx, 0, 0, 14);
            }
            if (d.lv >= 2) {
              ctx.fillStyle = d.lv >= 4 ? '#D9534F' : '#8C4A1E';
              ctx.font = '800 9.5px Jua, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`★${d.lv}`, 0, -21);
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
        drawDifficultyBadge(ctx, env.getScore(), CW - 54, 24);
      }
    };
  }

  // =========================================================================
  // 6. 3레인 산책 (달린 거리 점수 추가 · 300/600/900 난이도)
  // =========================================================================
  if (id === 'garden_dash') {
    const lanes = [CW * 0.24, CW * 0.5, CW * 0.76];
    let lane = 1, curX = lanes[1], prevX = lanes[1], lives = 3, scrollY = 0, distScoreAcc = 0;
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
      // v140: 레인 위치·달린 거리·목숨·울타리/간식 배열 복원
      snapshot() {
        return { lane, curX, prevX, lives, scrollY, distScoreAcc, spawnT, items: items.map((it) => ({ ...it })) };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        lane = Math.max(0, Math.min(2, Math.floor(numOr(s.lane, 1))));
        curX = numOr(s.curX, lanes[lane]); prevX = numOr(s.prevX, curX);
        lives = Math.max(1, Math.floor(numOr(s.lives, 3))); scrollY = numOr(s.scrollY, 0);
        distScoreAcc = numOr(s.distScoreAcc, 0); spawnT = numOr(s.spawnT, 0.3);
        items.length = 0;
        for (const it of arrCopy(s.items)) {
          const l = Math.max(0, Math.min(2, Math.floor(numOr(it.lane, 1))));
          items.push({ lane: l, x: numOr(it.x, lanes[l]), y: numOr(it.y, -26), bad: !!it.bad, gold: !!it.gold });
        }
      },
      controls: {
        mode: 'lanes',
        getLane: () => lane,
        onLane(nextLane) {
          if (nextLane !== lane) {
            lane = nextLane;
            env.burst(curX, CH - 44, '#A6E39B', 5);
          }
          audio.pop();
        }
      },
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
        const stage = getDifficultyTier(sc);
        const spd = (stage === 1 ? 190 : (stage === 2 ? 235 : (stage === 3 ? 280 : 325))) + Math.min(90, sc * 0.15);
        const step = spd * dt;
        scrollY += step;
        distScoreAcc += step;
        if (distScoreAcc >= 50) {
          const distPts = Math.floor(distScoreAcc / 50) * (2 + stage);
          distScoreAcc %= 50;
          env.addScore(distPts);
        }

        spawnT -= dt;
        if (spawnT <= 0) {
          const l = Math.floor(Math.random() * 3);
          const obsChance = stage === 1 ? 0.34 : (stage === 2 ? 0.45 : (stage === 3 ? 0.54 : 0.6));
          const isObstacle = Math.random() < obsChance;
          items.push({
            lane: l,
            x: lanes[l],
            y: -26,
            bad: isObstacle,
            gold: !isObstacle && Math.random() < 0.3
          });
          const minSpawn = stage === 1 ? 0.46 : (stage === 2 ? 0.36 : (stage === 3 ? 0.29 : 0.24));
          spawnT = Math.max(minSpawn, 0.7 - Math.min(0.32, sc * 0.0004));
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
              const pts = it.gold ? 20 : 10;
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
        drawDifficultyBadge(ctx, env.getScore());
      }
    };
  }

  // =========================================================================
  // 7. 간식 슬라이스 (먹보 냥이와 동일 등급 차등 점수 + 상향 · 300/600/900 난이도)
  // =========================================================================
  if (id === 'snack_slice') {
    const treatCatalog = [
      { key: 'bakery_2', lv: 1, pts: 12, color: '#F4B740' },
      { key: 'bakery_3', lv: 1, pts: 15, color: '#FF8DA5' },
      { key: 'soup_2',   lv: 2, pts: 24, color: '#FFA852' },
      { key: 'bakery_4', lv: 2, pts: 28, color: '#FF7896' },
      { key: 'tea_3',    lv: 3, pts: 40, color: '#6AC496' },
      { key: 'tea_4',    lv: 4, pts: 60, color: '#8AB6F9' }
    ].map(t => ({ ...t, img: getSprite(`./assets/items/${t.key}.png`) }));

    const items = [];
    const halves = [];
    const trail = [];
    let spawnT = 0.4, lives = 3, elapsed = 0;
    let bladeCursor = { x: CW / 2, y: CH / 2, active: false };

    function sliceAt(x, y) {
      trail.push({ x, y, life: 0.22 });
      for (const it of items) {
        if (it.sliced) continue;
        if (Math.hypot(it.x - x, it.y - y) < 30) {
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
          env.addScore(it.pts, it.x, it.y, '#FF8DA5');
          env.burst(it.x, it.y, it.color, 9 + it.lv * 2);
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
    }

    return {
      // v140: 목숨·날아오는 간식/폭탄 배열 복원 (이미지 객체는 카탈로그 인덱스로 저장)
      snapshot() {
        return {
          spawnT, lives, elapsed,
          items: items.map((it) => ({
            x: it.x, y: it.y, vx: it.vx, vy: it.vy, rot: it.rot, vrot: it.vrot,
            bomb: !!it.bomb, lv: it.lv, pts: it.pts, color: it.color, sliced: !!it.sliced,
            ti: treatCatalog.findIndex((t) => t.img === it.img)
          }))
        };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        spawnT = numOr(s.spawnT, 0.4); lives = Math.max(1, Math.floor(numOr(s.lives, 3))); elapsed = numOr(s.elapsed, 0);
        items.length = 0; halves.length = 0; trail.length = 0;
        bladeCursor = { x: CW / 2, y: CH / 2, active: false };
        for (const it of arrCopy(s.items)) {
          const pick = treatCatalog[it.ti >= 0 && it.ti < treatCatalog.length ? it.ti : 0];
          items.push({
            x: numOr(it.x, CW / 2), y: numOr(it.y, CH + 22), vx: numOr(it.vx, 0), vy: numOr(it.vy, -430), rot: numOr(it.rot, 0), vrot: numOr(it.vrot, 0),
            bomb: !!it.bomb, lv: numOr(it.lv, pick.lv), pts: numOr(it.pts, pick.pts), color: pick.color, img: pick.img, sliced: !!it.sliced
          });
        }
      },
      controls: {
        mode: 'trackpad',
        label: '하단 패드를 슥슥 그어 간식을 슬라이스!',
        area: { x: 16, y: 26, w: CW - 32, h: CH - 44 },
        onPadDown(x, y) { bladeCursor = { x, y, active: true }; sliceAt(x, y); },
        onPadMove(x, y) { bladeCursor = { x, y, active: true }; sliceAt(x, y); },
        onPadUp() { bladeCursor.active = false; }
      },
      onMove(x, y, _dx, _dy, down) {
        if (!down) return;
        sliceAt(x, y);
      },
      update(dt) {
        elapsed += dt;
        const sc = env.getScore();
        const stage = getDifficultyTier(sc);

        spawnT -= dt;
        if (spawnT <= 0) {
          const extraChance = stage === 1 ? 0.24 : (stage === 2 ? 0.38 : (stage === 3 ? 0.52 : 0.64));
          const count = 1 + (Math.random() < extraChance ? 1 : 0);
          const bombChance = stage === 1 ? 0.14 : (stage === 2 ? 0.2 : (stage === 3 ? 0.26 : 0.32));
          const minVy = stage === 1 ? 430 : (stage === 2 ? 465 : (stage === 3 ? 500 : 535));
          const maxPool = Math.min(treatCatalog.length, 3 + stage);

          for (let k = 0; k < count; k++) {
            const pick = treatCatalog[Math.floor(Math.random() * maxPool)];
            const x = 52 + Math.random() * (CW - 104);
            items.push({
              x, y: CH + 22,
              vx: (CW / 2 - x) * (0.4 + Math.random() * 0.4),
              vy: -(minVy + Math.random() * 105),
              rot: 0,
              vrot: (Math.random() - 0.5) * 4,
              bomb: Math.random() < bombChance,
              lv: pick.lv,
              pts: pick.pts,
              color: pick.color,
              img: pick.img,
              sliced: false
            });
          }
          spawnT = stage === 1 ? 1.02 : (stage === 2 ? 0.86 : (stage === 3 ? 0.74 : 0.64));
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
            if (it.lv >= 2) {
              ctx.fillStyle = it.lv >= 4 ? '#C93B3B' : '#7D3E16';
              ctx.font = '800 9.5px Jua, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`★${it.lv}`, 0, -22);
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
        if (bladeCursor.active) {
          ctx.save();
          ctx.translate(bladeCursor.x, bladeCursor.y);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 11, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#EB5276';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, 13, 0, Math.PI * 2);
          ctx.stroke();
          drawStarShape(ctx, 0, 0, 5.5, '#FFE066', '#472E22');
          ctx.restore();
        }
        drawLivesHUD(ctx, lives, 3);
        drawDifficultyBadge(ctx, env.getScore());
      }
    };
  }

  // =========================================================================
  // 8. 별빛 벽돌깨기 (아이템 3종 + 10스테이지 패턴 + 점수 상향 · 300/600/900 난이도)
  // =========================================================================
  if (id === 'star_breaker') {
    let padX = CW / 2, padHalfW = 40, wideTimer = 0;
    let balls = [{ x: CW / 2, y: CH - 75, vx: 155, vy: -240 }];
    let stageNum = 1, loopCount = 1, bricks = [], powerups = [], lives = 3;
    const ballTrail = [];
    const cols = 6, bw = (CW - 36) / cols;

    const STAGE_PATTERNS = [
      // 1: 기본 4줄 일렬
      [
        [1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1]
      ],
      // 2: 다이아몬드 형태
      [
        [0, 0, 1, 1, 0, 0],
        [0, 1, 1, 1, 1, 0],
        [1, 1, 1, 1, 1, 1],
        [0, 1, 1, 1, 1, 0],
        [0, 0, 1, 1, 0, 0]
      ],
      // 3: 성곽/기둥 형태
      [
        [2, 0, 1, 1, 0, 2],
        [2, 1, 1, 1, 1, 2],
        [1, 1, 0, 0, 1, 1],
        [1, 1, 1, 1, 1, 1]
      ],
      // 4: 지그재그 파도
      [
        [1, 1, 0, 1, 1, 0],
        [0, 1, 1, 0, 1, 1],
        [1, 0, 1, 1, 0, 1],
        [0, 1, 1, 0, 1, 1],
        [1, 1, 0, 1, 1, 0]
      ],
      // 5: 피라미드
      [
        [0, 0, 2, 2, 0, 0],
        [0, 1, 2, 2, 1, 0],
        [1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1]
      ],
      // 6: 좌우 쌍방어벽
      [
        [2, 2, 0, 0, 2, 2],
        [1, 1, 1, 1, 1, 1],
        [1, 0, 1, 1, 0, 1],
        [1, 1, 1, 1, 1, 1],
        [2, 2, 0, 0, 2, 2]
      ],
      // 7: 체스/격자
      [
        [2, 1, 2, 1, 2, 1],
        [1, 2, 1, 2, 1, 2],
        [2, 1, 2, 1, 2, 1],
        [1, 2, 1, 2, 1, 2],
        [1, 1, 1, 1, 1, 1]
      ],
      // 8: 왕관 형태
      [
        [2, 0, 1, 1, 0, 2],
        [2, 1, 2, 2, 1, 2],
        [1, 1, 1, 1, 1, 1],
        [1, 2, 1, 1, 2, 1],
        [1, 1, 1, 1, 1, 1]
      ],
      // 9: 역피라미드
      [
        [2, 2, 2, 2, 2, 2],
        [1, 2, 1, 1, 2, 1],
        [0, 1, 2, 2, 1, 0],
        [0, 0, 1, 1, 0, 0],
        [1, 1, 1, 1, 1, 1]
      ],
      // 10: 풀 요새(단단한 별 보강)
      [
        [2, 2, 2, 2, 2, 2],
        [2, 1, 2, 2, 1, 2],
        [1, 2, 1, 1, 2, 1],
        [2, 1, 2, 2, 1, 2],
        [1, 1, 1, 1, 1, 1]
      ]
    ];

    function getStageSpeedMult() {
      const tier = getDifficultyTier(env.getScore());
      // 10스테이지 순환 회차가 올라갈수록 볼이 조금씩 빨라지도록 회차 보정을 더한다 (최대치 유지)
      const cycleStage = (stageNum - 1) + Math.min(9, (loopCount - 1) * 3);
      return (1 + Math.min(0.45, cycleStage * 0.05)) * (1 + (tier - 1) * 0.08);
    }

    function applyBallsSpeed(speedMult) {
      for (const b of balls) {
        const mag = Math.hypot(b.vx, b.vy) || 285;
        const targetMag = 285 * speedMult;
        b.vx = (b.vx / mag) * targetMag;
        b.vy = (b.vy / mag) * targetMag;
      }
    }

    function buildStage(num) {
      const idx = (num - 1) % STAGE_PATTERNS.length;
      const pattern = STAGE_PATTERNS[idx] || STAGE_PATTERNS[0];
      const palette = [
        ['#FF8BA7', '#C95472'],
        ['#FFB940', '#C78016'],
        ['#56C794', '#2E8C62'],
        ['#69A6F5', '#3B6EB8'],
        ['#A682ED', '#6B49B3']
      ];
      bricks = [];
      for (let r = 0; r < pattern.length; r++) {
        const [main, dark] = palette[(r + idx) % palette.length];
        for (let c = 0; c < cols; c++) {
          const cellVal = pattern[r][c];
          if (!cellVal) continue;
          const hp = cellVal >= 2 || (num >= 6 && r === 0) ? 2 : 1;
          bricks.push({
            x: 18 + c * bw + 2,
            y: 50 + r * 22,
            w: bw - 4,
            h: 17,
            color: main,
            dark,
            hp
          });
        }
      }
      balls = [{ x: padX, y: CH - 72, vx: 155 * getStageSpeedMult(), vy: -240 * getStageSpeedMult() }];
    }

    function maybeSpawnPowerup(x, y) {
      if (Math.random() > 0.24 || powerups.length >= 3) return;
      const kinds = ['wide', 'multi', 'star'];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      powerups.push({ x, y, vy: 115, kind });
    }

    buildStage(stageNum);

    return {
      // v140: 패들·공·스테이지·벽돌·파워업·목숨 전부 복원
      snapshot() {
        return {
          padX, padHalfW, wideTimer, stageNum, loopCount, lives,
          balls: balls.map((b) => ({ ...b })),
          bricks: bricks.map((b) => ({ ...b })),
          powerups: powerups.map((p) => ({ ...p }))
        };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        padX = numOr(s.padX, padX); wideTimer = numOr(s.wideTimer, 0);
        padHalfW = wideTimer > 0 ? 58 : 40;
        stageNum = Math.max(1, Math.floor(numOr(s.stageNum, 1))); loopCount = Math.max(1, Math.floor(numOr(s.loopCount, 1)));
        lives = Math.max(1, Math.floor(numOr(s.lives, 3)));
        balls = arrCopy(s.balls).filter((b) => Number.isFinite(Number(b.x))).map((b) => ({ x: numOr(b.x, padX), y: numOr(b.y, CH - 75), vx: numOr(b.vx, 155), vy: numOr(b.vy, -240) }));
        if (!balls.length) balls = [{ x: padX, y: CH - 72, vx: 155, vy: -240 }];
        bricks = arrCopy(s.bricks);
        powerups = arrCopy(s.powerups);
        ballTrail.length = 0;
      },
      controls: {
        mode: 'slider',
        label: '좌우로 밀거나 ◀ ▶ 버튼으로 별빛 패들 이동',
        onX(x) { padX = x; }
      },
      onDown(x) { padX = x; },
      onMove(x, _y, _dx, _dy, down) { if (down) padX = x; },
      update(dt) {
        if (env.pointer.down) padX = env.pointer.x;
        if (wideTimer > 0) {
          wideTimer = Math.max(0, wideTimer - dt);
          padHalfW = wideTimer > 0 ? 58 : 40;
        } else {
          padHalfW = 40;
        }
        padX = Math.max(padHalfW, Math.min(CW - padHalfW, padX));

        for (let i = powerups.length - 1; i >= 0; i--) {
          const p = powerups[i];
          p.y += p.vy * dt;
          if (Math.abs(p.x - padX) < padHalfW + 10 && Math.abs(p.y - (CH - 41)) < 18) {
            audio.found();
            if (p.kind === 'wide') {
              wideTimer = 9;
              env.popup('와이드 패들!', p.x, CH - 64, '#A682ED');
            } else if (p.kind === 'multi') {
              const src = balls[0] || { x: padX, y: CH - 70, vx: 150, vy: -240 };
              balls.push({ x: src.x, y: src.y, vx: -src.vx || 150, vy: src.vy });
              env.popup('멀티볼!', p.x, CH - 64, '#56C794');
            } else {
              env.addScore(35, p.x, CH - 64, '#FFCA45');
              env.popup('+35 별 아이템!', p.x, CH - 78, '#FFCA45');
            }
            env.burst(p.x, p.y, '#FFE885', 10);
            powerups.splice(i, 1);
            continue;
          }
          if (p.y > CH + 24) powerups.splice(i, 1);
        }

        if (balls.length > 0) {
          ballTrail.push({ x: balls[0].x, y: balls[0].y, life: 0.16 });
        }
        for (let i = ballTrail.length - 1; i >= 0; i--) {
          ballTrail[i].life -= dt;
          if (ballTrail[i].life <= 0) ballTrail.splice(i, 1);
        }

        for (let bi = balls.length - 1; bi >= 0; bi--) {
          const b = balls[bi];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < 11) { b.x = 11; b.vx = Math.abs(b.vx); }
          if (b.x > CW - 11) { b.x = CW - 11; b.vx = -Math.abs(b.vx); }
          if (b.y < 11) { b.y = 11; b.vy = Math.abs(b.vy); }

          if (b.vy > 0 && b.y >= CH - 56 && b.y <= CH - 40 && Math.abs(b.x - padX) < padHalfW + 4) {
            b.y = CH - 56;
            b.vy = -Math.abs(b.vy);
            b.vx = (b.x - padX) * 5.2;
            env.burst(b.x, CH - 50, '#FFE885', 5);
            audio.pop();
          }

          for (let i = bricks.length - 1; i >= 0; i--) {
            const br = bricks[i];
            if (b.x + 8 > br.x && b.x - 8 < br.x + br.w && b.y + 8 > br.y && b.y - 8 < br.y + br.h) {
              b.vy *= -1;
              br.hp -= 1;
              audio.found();
              if (br.hp <= 0) {
                const cx = br.x + br.w / 2;
                const cy = br.y + br.h / 2;
                env.addScore(15, cx, br.y, br.color);
                env.burst(cx, cy, br.color, 8);
                maybeSpawnPowerup(cx, cy);
                bricks.splice(i, 1);
              } else {
                env.popup('단단한 별!', br.x + br.w / 2, br.y, '#FFE066');
                env.burst(br.x + br.w / 2, br.y + 9, '#FFFFFF', 5);
              }

              if (bricks.length === 0) {
                let looped = false;
                if (stageNum >= STAGE_PATTERNS.length) {
                  // 10스테이지 클리어 → 1스테이지로 순환 (점수·목숨 유지, 회차 +1)
                  stageNum = 1;
                  loopCount++;
                  looped = true;
                } else {
                  stageNum++;
                }
                audio.fanfare();
                const clearBonus = 60 + stageNum * 15 + (loopCount - 1) * 150;
                env.addScore(clearBonus, CW / 2, CH / 2, '#FFCA45');
                if (looped) {
                  env.popup(`10스테이지 클리어! (+${clearBonus})`, CW / 2, CH / 2 - 40, '#FFE066');
                  env.popup(`1스테이지 (${loopCount}회차) 시작!`, CW / 2, CH / 2 - 14, '#FFFFFF');
                } else {
                  env.popup(`STAGE ${stageNum} (+${clearBonus})`, CW / 2, CH / 2 - 22, '#FFE066');
                }
                if (env.ring) env.ring(CW / 2, CH / 2, '#FFCA45', 48);
                if (env.flash) env.flash('#FFE885', looped ? 0.2 : 0.1);
                buildStage(stageNum);
                applyBallsSpeed(getStageSpeedMult());
              }
              break;
            }
          }

          if (b.y > CH + 20) {
            balls.splice(bi, 1);
          }
        }

        if (balls.length === 0) {
          lives--;
          audio.miss();
          if (env.shake) env.shake(8);
          if (env.flash) env.flash('#FF5964', 0.24);
          if (lives <= 0) { env.gameOver('별공을 모두 놓쳤어요!'); return; }
          const mult = getStageSpeedMult();
          balls = [{ x: padX, y: CH - 72, vx: 145 * mult, vy: -240 * mult }];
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

        for (const br of bricks) {
          drawBevelBox(ctx, br.x, br.y, br.w, br.h, 6, br.color, br.dark, 'rgba(255,255,255,0.5)', '#472E22');
          if (br.hp > 1) {
            ctx.strokeStyle = '#FFF5C2';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(br.x + 3, br.y + 3, br.w - 6, br.h - 6);
          }
        }

        for (const p of powerups) {
          const col = p.kind === 'wide' ? '#A682ED' : (p.kind === 'multi' ? '#56C794' : '#FFCA45');
          const tag = p.kind === 'wide' ? 'W' : (p.kind === 'multi' ? 'M' : '★');
          roundRect(ctx, p.x - 11, p.y - 11, 22, 22, 11, col, '#472E22', 1.6);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 11px Jua, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(tag, p.x, p.y + 4);
        }

        drawBevelBox(ctx, padX - padHalfW, CH - 48, padHalfW * 2, 14, 7, '#9B7CF2', '#5F41B0', 'rgba(255,255,255,0.55)', '#472E22');
        ctx.fillStyle = '#FFD15C';
        ctx.beginPath(); ctx.arc(padX - padHalfW + 7, CH - 41, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(padX + padHalfW - 7, CH - 41, 4, 0, Math.PI * 2); ctx.fill();
        drawStarShape(ctx, padX, CH - 41, 5.5, '#FFE885');

        for (const t of ballTrail) {
          ctx.fillStyle = `rgba(255, 214, 102, ${(t.life * 2.5).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(t.x, t.y, 6 * (t.life / 0.16), 0, Math.PI * 2);
          ctx.fill();
        }
        for (const b of balls) {
          ctx.fillStyle = '#FFF5CC';
          ctx.strokeStyle = '#472E22';
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(b.x, b.y, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          drawStarShape(ctx, b.x, b.y, 6.5, '#FFAE2B');
        }

        drawLivesHUD(ctx, lives, 3);
        const stgLabel = loopCount > 1 ? `STG ${stageNum}/10 · ${loopCount}회차` : `STG ${stageNum}/10`;
        const stgPillW = loopCount > 1 ? 106 : 66;
        const stgPillX = CW - 58 - stgPillW;
        roundRect(ctx, stgPillX, 10, stgPillW, 20, 6, 'rgba(46, 43, 82, 0.78)', '#FFF5C2', 1.2);
        ctx.fillStyle = '#FFF5C2';
        ctx.font = '800 10.5px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(stgLabel, stgPillX + stgPillW / 2, 24);
        drawDifficultyBadge(ctx, env.getScore());
      }
    };
  }

  // =========================================================================
  // 9. 털실 꼬리잡기 (점수 상향 · 300/600/900 난이도)
  // =========================================================================
  if (id === 'yarn_snake') {
    const cols = 15, rows = 15, cell = 20;
    const ox = (CW - cols * cell) / 2, oy = 48;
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
      const free = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (!snake.some(s => s.x === x && s.y === y)) free.push({ x, y });
        }
      }
      if (free.length === 0) return { x: 0, y: 0 };
      return free[Math.floor(Math.random() * free.length)];
    }

    function setDir(nx, ny) {
      if (nx === -dir.x && ny === -dir.y) return;
      nextDir = { x: nx, y: ny };
    }

    return {
      // v140: 뱀 몸통·방향·먹이·스텝 타이머 복원
      snapshot() {
        return { stepT, snake: snake.map((p) => ({ ...p })), dir: { ...dir }, nextDir: { ...nextDir }, food: { ...food } };
      },
      restore(s) {
        if (!s || typeof s !== 'object') return;
        stepT = numOr(s.stepT, 0);
        const valid = (p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y));
        const savedSnake = arrCopy(s.snake).filter(valid).map((p) => ({ x: Math.floor(numOr(p.x, 7)), y: Math.floor(numOr(p.y, 7)) }));
        if (savedSnake.length) {
          snake = savedSnake;
          snake.forEach((p) => { p.x = ((p.x % cols) + cols) % cols; p.y = ((p.y % rows) + rows) % rows; });
        }
        if (valid(s.dir)) { const dx = Math.round(numOr(s.dir.x, 1)), dy = Math.round(numOr(s.dir.y, 0)); dir = (dx || dy) ? { x: dx, y: dy } : { x: 1, y: 0 }; }
        if (valid(s.nextDir)) nextDir = { x: Math.round(numOr(s.nextDir.x, dir.x)), y: Math.round(numOr(s.nextDir.y, dir.y)) };
        if (valid(s.food)) food = { x: Math.floor(numOr(s.food.x, 0)), y: Math.floor(numOr(s.food.y, 0)) };
      },
      controls: {
        mode: 'dpad',
        onDir(d) {
          if (d === 'up') setDir(0, -1);
          if (d === 'down') setDir(0, 1);
          if (d === 'left') setDir(-1, 0);
          if (d === 'right') setDir(1, 0);
          audio.pop();
        }
      },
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
        const stage = getDifficultyTier(sc);
        const baseInterval = stage === 1 ? 0.165 : (stage === 2 ? 0.14 : (stage === 3 ? 0.118 : 0.098));
        const minInterval = stage === 1 ? 0.125 : (stage === 2 ? 0.105 : (stage === 3 ? 0.088 : 0.074));
        const interval = Math.max(minInterval, baseInterval - Math.min(0.03, sc * 0.00005));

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
          const pts = 12 + stage * 4;
          env.addScore(pts, hx, hy - 8, '#FFCA45');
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

        ctx.fillStyle = '#5E432C';
        ctx.font = '800 12.5px Jua, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`털실 길이: ${snake.length}개`, ox, 28);
        drawDifficultyBadge(ctx, env.getScore(), CW - 54, 12);
      }
    };
  }

  return null;
}
