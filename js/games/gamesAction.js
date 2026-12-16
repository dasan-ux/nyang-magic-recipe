// 냥이네 마법의 레시피 - Pou 스타일 액션 · 점프 12종 미니게임 (캐주얼 2D 일러스트 그래픽 업그레이드)

import {
  roundRect, drawCatSprite, drawStarShape,
  drawLivesHUD, drawTimeBar, getSprite
} from './arcadeEngine.js';
import {
  drawBevelBox, drawFluffyCloud, drawSpringPad, drawStormCloud,
  drawLilyPad, drawShinyCoin, drawPlumpFish, drawCartoonBomb,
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

    // 점프 시 0.15초간 세로 1.2배 늘어나는 스트레치 타이머
    const STRETCH_DURATION = 0.15;
    let stretchTimer = 0;
    let dustTimer = 0;

    // 픽셀/패럴랙스 배경 요소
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

    // 발판 생성 (점수 구간별 3단계 난이도 적용)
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

    // 1,500점 이상 구간 방해꾼(까마귀) 생성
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

    // 하얀 먼지 파티클 5개 생성 헬퍼
    function spawnWhiteDust5(worldX, worldY) {
      const screenY = worldY - camY;
      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI + (i / 4) * Math.PI + (Math.random() - 0.5) * 0.25;
        const spd = 34 + Math.random() * 48;
        env.burst(worldX, screenY, '#FFFFFF', 0);
        // 직접 하얀 먼지 입자 5개를 스파크/버스트와 별도로 선명하게 추가
        const dx = Math.cos(ang) * spd;
        const dy = Math.sin(ang) * spd - 12;
        // env.burst는 고정 개수를 생성하므로 아래 draw에서 전용 먼지 배열로 렌더링
        dustParticles.push({
          x: worldX + (i - 2) * 5,
          y: worldY,
          vx: dx,
          vy: dy,
          r: 4 + (i % 2) * 1.5,
          life: 0.36 + Math.random() * 0.1,
          maxLife: 0.46
        });
      }
    }

    const dustParticles = [];

    // 초기 발판 세팅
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
      dustTimer = 0.22;
      spawnWhiteDust5(platX, platY);
      if (isSpring) {
        audio.found();
        env.ring(platX, platY - camY, '#FFCA45', 32);
      } else {
        audio.pop();
      }
    }

    return {
      onDown(x) {
        targetX = x;
      },
      onMove(x, _y, _dx, _dy, isDown) {
        if (isDown) targetX = x;
      },
      onKey(k) {
        if (k === 'ArrowLeft') targetX -= 38;
        if (k === 'ArrowRight') targetX += 38;
      },
      update(dt) {
        if (env.pointer.down) targetX = env.pointer.x;

        // 1. dt 기반 수평·수직 물리 보정
        const steer = Math.max(-14, Math.min(14, (targetX - px) * 0.11));
        vx = steer * 110;
        px = Math.max(20, Math.min(CW - 20, px + vx * dt));

        const gravity = 940;
        vy += gravity * dt;
        py += vy * dt;

        // 2. 스쿼시 & 스트레치 타이머 갱신 (0.15초 세로 1.2배 늘어난 뒤 복귀)
        if (stretchTimer > 0) {
          stretchTimer = Math.max(0, stretchTimer - dt);
        }
        if (dustTimer > 0) {
          dustTimer = Math.max(0, dustTimer - dt);
        }

        // 배경 패럴랙스 구름 이동
        for (const fc of farClouds) {
          fc.x += fc.vx * fc.dir * dt;
          if (fc.x < -55) fc.x = CW + 55;
          if (fc.x > CW + 55) fc.x = -55;
        }

        // 하얀 먼지 파티클 5개 물리 갱신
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

        // 3. 발판 이동 · 별 획득 · 점프 판정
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

          // 기본 별 수집
          if (p.star && Math.hypot(px - (p.x + p.w / 2), py - (p.y - 24)) < 26) {
            p.star = false;
            audio.found();
            maxH += 15;
            env.setScore(maxH);
            env.popup('+15', p.x + p.w / 2, p.y - camY - 26, '#FFCA45');
            env.burst(p.x + p.w / 2, p.y - camY - 22, '#FFCA45', 8);
          }

          // 하강 중 발판 착지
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

        // 4. 3단계(1,500점 이상) 방해꾼 까마귀 스폰 & 충돌 판정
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
            // 까마귀 위에서 밟으면 튕겨 오르며 보너스 점수!
            if (vy > 0 && dy < 2) {
              cr.stomped = true;
              maxH += 35;
              env.setScore(maxH);
              triggerJump(-560, cr.x, cr.y + 10, true);
              env.popup('+35 까마귀 밟기!', cr.x, cr.y - camY - 24, '#FFE066');
            } else {
              // 옆이나 아래에서 까마귀와 부딪히면 추락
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

        // 5. 카메라 상승 & 점수 업데이트 (10px 상승당 1점)
        if (py - camY < CH * 0.42) {
          camY = py - CH * 0.42;
        }
        const heightScore = Math.max(0, Math.floor(-camY / 10));
        if (heightScore > maxH) {
          maxH = heightScore;
          env.setScore(maxH);
        }

        // 상단 새 발판 생성 및 하단 이탈 발판 정리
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
        // Pixepal 스타일 고도별 하늘 그라데이션 (낮 -> 노을 -> 밤하늘)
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

        // 픽셀 스타일 반짝이는 별 & 초승달/태양
        const tSec = performance.now() * 0.004;
        if (hRatio >= 0.35) {
          const starAlpha = Math.min(0.9, (hRatio - 0.35) * 1.6);
          for (const st of bgStars) {
            const sy = Math.floor((((st.y - camY * 0.14) % CH + CH) % CH) / PIXEL_STEP) * PIXEL_STEP;
            const blink = 0.55 + 0.45 * Math.sin(tSec + st.phase);
            ctx.fillStyle = `rgba(255, 246, 194, ${(starAlpha * blink).toFixed(2)})`;
            ctx.fillRect(st.x, sy, st.size, st.size);
          }
          // 픽셀 초승달
          ctx.fillStyle = '#FFE98A';
          ctx.fillRect(CW - 64, 44, 24, 24);
          ctx.fillStyle = hRatio < 0.8 ? '#7B69B0' : '#1E284B';
          ctx.fillRect(CW - 56, 40, 20, 20);
        } else {
          // 픽셀 스타일 해
          ctx.fillStyle = 'rgba(255, 238, 155, 0.35)';
          ctx.fillRect(CW - 72, 38, 36, 36);
          ctx.fillStyle = '#FFE066';
          ctx.strokeStyle = PIXEL_INK;
          ctx.lineWidth = 2;
          ctx.fillRect(CW - 66, 44, 24, 24);
          ctx.strokeRect(CW - 66, 44, 24, 24);
        }

        // 패럴랙스 원경 구름 레이어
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

        // 하얀 먼지 파티클 5개 렌더링 (발판 밟을 때 퍼짐)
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

        // 발판 렌더링 (고정 / 이동 / 부서지는 구름 / 스프링)
        for (const p of plats) {
          const sy = p.y - camY;
          const cx = p.x + p.w / 2;

          ctx.save();
          ctx.globalAlpha = p.alpha;

          if (p.type === 'crumble') {
            // 점선/균열 느낌의 부서지는 구름 발판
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

        // 1,500점 이상 구간 방해꾼(까마귀) 렌더링
        for (const cr of crows) {
          const sy = cr.y - camY;
          const flapY = Math.sin(cr.wingPhase) * 9;
          ctx.save();
          ctx.translate(cr.x, sy);
          if (cr.vx < 0) ctx.scale(-1, 1);

          // 그림자/경계 오라
          ctx.fillStyle = 'rgba(255, 95, 95, 0.16)';
          ctx.beginPath();
          ctx.arc(0, 0, 19, 0, Math.PI * 2);
          ctx.fill();

          // 날개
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

          // 까마귀 몸통
          ctx.fillStyle = '#4A395C';
          ctx.beginPath();
          ctx.ellipse(0, 1, 13, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // 노란 부리 & 뾰로통한 눈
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

        // 고양이 캐릭터 렌더링 (점프 시 0.15초간 세로 1.2배 늘어나다 복귀)
        let scaleX = 1;
        let scaleY = 1;
        if (stretchTimer > 0) {
          // 0.15초 동안 세로 1.2배까지 쭉 늘어난 뒤 부드럽게 1.0으로 복귀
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

        // 현재 난이도 단계 배지 (우측 상단 컴팩트 표시)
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
  // 2. 워터 홉 (Pou Water Hop - 강변 풍경 · 연꽃 연잎 · 물결 파문 · 입체 발판 버튼)
  // =========================================================================
  if (id === 'water_hop') {
    const pads = [true];
    for (let i = 1; i < 30; i++) {
      if (!pads[i - 1]) pads.push(true);
      else pads.push(Math.random() < 0.62);
    }
    let idx = 0;
    let timer = 1.0;
    let hopAnim = 0;
    let waveTime = 0;
    const ripples = [];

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
        env.burst(72, 255, '#89D8F0', 16);
        env.gameOver('풍덩! 연잎이 없는 물속으로 뛰었어요');
        return;
      }
      ripples.push({ r: 16, alpha: 0.75 });
      audio.pop();
      env.addScore(1, 72, 210, '#2A916E');
      timer = Math.min(1.0, timer + 0.24);
    }

    return {
      onDown(x) { jump(x < CW / 2 ? 1 : 2); },
      onKey(k) {
        if (k === 'ArrowLeft') jump(1);
        if (k === 'ArrowRight' || k === ' ') jump(2);
      },
      update(dt) {
        waveTime += dt;
        const speed = 0.22 + Math.min(0.32, env.getScore() * 0.004);
        timer -= speed * dt;
        if (hopAnim > 0) hopAnim = Math.max(0, hopAnim - dt * 5);
        for (let i = ripples.length - 1; i >= 0; i--) {
          ripples[i].r += 48 * dt;
          ripples[i].alpha -= 1.2 * dt;
          if (ripples[i].alpha <= 0) ripples.splice(i, 1);
        }
        if (timer <= 0) {
          audio.miss();
          env.gameOver('제한 시간이 다 되었어요!');
        }
      },
      draw(ctx) {
        // 맑은 연못 그라데이션
        const g = ctx.createLinearGradient(0, 0, 0, CH);
        g.addColorStop(0, '#96DCF0');
        g.addColorStop(0.22, '#78CCE6');
        g.addColorStop(1, '#4EA8C7');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CW, CH);

        // 상단 강둑 잔디 & 갈대 풍경
        ctx.fillStyle = '#8CCB84';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(CW, 0);
        ctx.lineTo(CW, 52);
        ctx.quadraticCurveTo(CW * 0.65, 64, CW * 0.35, 50);
        ctx.quadraticCurveTo(CW * 0.15, 44, 0, 56);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#6DB365';
        for (let rx = 24; rx < CW; rx += 54) {
          ctx.beginPath();
          ctx.arc(rx, 46, 11, Math.PI, 0);
          ctx.arc(rx + 12, 48, 8, Math.PI, 0);
          ctx.fill();
        }

        // 반짝이는 수면 물결 라인
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        for (let wy = 95; wy < CH - 75; wy += 42) {
          const wx = ((wy * 37 - idx * 24 + waveTime * 18) % (CW + 60) + (CW + 60)) % (CW + 60) - 30;
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.quadraticCurveTo(wx + 16, wy - 4, wx + 32, wy);
          ctx.stroke();
        }

        const baseX = 72;
        const stepX = 56;
        const padY = 252;

        // 착지 물결 이펙트
        for (const rp of ripples) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${rp.alpha.toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(baseX, padY + 2, rp.r, rp.r * 0.48, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 연잎 & 연꽃 그리기
        for (let i = idx - 1; i <= idx + 5; i++) {
          if (i < 0 || !pads[i]) continue;
          const x = baseX + (i - idx) * stepX;
          drawLilyPad(ctx, x, padY, 24, 11.5, i > 0 && i % 3 === 0, i === idx);
        }

        const bounceY = Math.sin(hopAnim * Math.PI) * 36;
        drawCatSprite(ctx, catImg, baseX, padY - 22 - bounceY, 54, false, hopAnim * 0.14);

        // 하단 입체 조작 버튼 2개
        const bw = CW / 2 - 22;
        drawBevelBox(ctx, 16, CH - 66, bw, 46, 13, '#FBFDF9', '#BDD9C8', '#FFFFFF', '#7AB898');
        drawBevelBox(ctx, CW / 2 + 6, CH - 66, bw, 46, 13, '#E8FAF0', '#A4D4BA', '#FFFFFF', '#4CA87E');

        ctx.fillStyle = '#25664D';
        ctx.font = '700 14px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('1칸 껑충', 16 + bw / 2, CH - 38);
        ctx.fillText('2칸 폴짝 ▶', CW / 2 + 6 + bw / 2, CH - 38);

        drawTimeBar(ctx, timer, '#2FA884');
      }
    };
  }

  // =========================================================================
  // 3. 절벽 질주 (Pou Cliff Dash - 패럴랙스 초원 · 절벽 섬 지형 · 이끼 바위 & 나무상자)
  // =========================================================================
  if (id === 'cliff_dash') {
    const groundY = 290;
    let py = groundY, vy = 0, jumps = 0;
    let speed = 185, dist = 0;
    const obs = [];
    let nextSpawn = 1.0;

    function doJump() {
      if (jumps < 2) {
        vy = jumps === 0 ? -435 : -375;
        jumps++;
        audio.pop();
      }
    }

    function drawCliffSegment(ctx, x1, x2) {
      const w = x2 - x1;
      if (w <= 2) return;
      // 흙 단면
      roundRect(ctx, x1, groundY + 6, w, CH - groundY, 8, '#B8845A', '#8C5E3B', 1.5);
      // 지층 음영 줄무늬 & 자갈 디테일
      ctx.fillStyle = 'rgba(120, 74, 42, 0.25)';
      ctx.fillRect(x1 + 3, groundY + 32, Math.max(0, w - 6), 10);
      ctx.fillRect(x1 + 3, groundY + 62, Math.max(0, w - 6), 14);
      // 상단 잔디 덮개
      roundRect(ctx, x1 - 2, groundY - 2, w + 4, 16, 7, '#7CC46E', '#4F9143', 1.5);
      roundRect(ctx, x1 + 2, groundY, Math.max(0, w - 4), 5, 2.5, '#A5E096');
    }

    function drawRockOrCrate(ctx, o) {
      const topY = groundY - o.h;
      if (o.kind === 'crate') {
        drawBevelBox(ctx, o.x, topY, o.w, o.h, 5, '#D99B5E', '#9C6634', 'rgba(255,255,255,0.3)', '#784B22');
        ctx.strokeStyle = '#9C6634';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(o.x + 4, topY + 4); ctx.lineTo(o.x + o.w - 4, topY + o.h - 4);
        ctx.moveTo(o.x + o.w - 4, topY + 4); ctx.lineTo(o.x + 4, topY + o.h - 4);
        ctx.stroke();
      } else {
        // 다각형 이끼 바위
        ctx.fillStyle = '#7E8791';
        ctx.strokeStyle = '#4B5259';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(o.x, groundY);
        ctx.lineTo(o.x + 3, topY + 9);
        ctx.lineTo(o.x + o.w * 0.45, topY);
        ctx.lineTo(o.x + o.w - 3, topY + 7);
        ctx.lineTo(o.x + o.w, groundY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 바위 밝은 면
        ctx.fillStyle = '#A4AEB8';
        ctx.beginPath();
        ctx.moveTo(o.x + 4, topY + 10);
        ctx.lineTo(o.x + o.w * 0.45, topY + 2);
        ctx.lineTo(o.x + o.w * 0.55, topY + 14);
        ctx.lineTo(o.x + 6, topY + 18);
        ctx.closePath();
        ctx.fill();

        // 바위 위 작은 풀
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
        speed = Math.min(340, 185 + env.getScore() * 1.1);
        dist += speed * dt;
        env.setScore(Math.floor(dist / 22));

        vy += 1050 * dt;
        py += vy * dt;

        let overGap = false;
        for (const o of obs) {
          if (o.type === 'gap' && 76 > o.x + 8 && 76 < o.x + o.w - 8) {
            overGap = true;
          }
        }

        if (!overGap && py >= groundY && py - vy * dt <= groundY + 14) {
          py = groundY;
          vy = 0;
          jumps = 0;
        }

        nextSpawn -= dt;
        if (nextSpawn <= 0) {
          const isGap = Math.random() < 0.36;
          if (isGap) {
            obs.push({ type: 'gap', x: CW + 20, w: 60 + Math.random() * 26 });
          } else {
            obs.push({
              type: 'rock',
              kind: Math.random() < 0.45 ? 'crate' : 'boulder',
              x: CW + 20,
              w: 28,
              h: 28 + Math.random() * 12,
              star: Math.random() < 0.55
            });
          }
          nextSpawn = 0.95 + Math.random() * 0.65;
        }

        for (let i = obs.length - 1; i >= 0; i--) {
          const o = obs[i];
          o.x -= speed * dt;
          if (o.type === 'rock') {
            if (o.star && Math.hypot(76 - (o.x + 14), (py - 22) - (groundY - o.h - 36)) < 27) {
              o.star = false;
              audio.found();
              dist += 110;
              env.popup('+5', 76, py - 46, '#E09219');
              env.burst(76, py - 40, '#FFCA45', 8);
            }
            if (Math.abs(76 - (o.x + o.w / 2)) < 19 && py - 8 > groundY - o.h) {
              audio.miss();
              env.gameOver('장애물에 부딪혔어요!');
              return;
            }
          }
          if (o.x + (o.w || 40) < -40) obs.splice(i, 1);
        }

        if (py > CH + 30) {
          audio.miss();
          env.gameOver('절벽 아래로 떨어졌어요!');
        }
      },
      draw(ctx) {
        drawMeadowBackdrop(ctx, CW, CH, groundY + 12, dist, '#FFE3C8', '#FFF8EC');

        // 중경 패럴랙스 나무
        for (let i = 0; i < 4; i++) {
          const tx = ((CW + 80) - ((dist * 0.55 + i * 110) % (CW + 80))) - 40;
          ctx.fillStyle = '#9C724E';
          ctx.fillRect(tx - 3, groundY - 22, 6, 24);
          ctx.fillStyle = '#7EC479';
          ctx.beginPath(); ctx.arc(tx, groundY - 30, 15, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#98D694';
          ctx.beginPath(); ctx.arc(tx - 4, groundY - 34, 8, 0, Math.PI * 2); ctx.fill();
        }

        // 구덩이(gap) 구간을 제외한 절벽 섬 세그먼트 계산
        const gaps = obs.filter(o => o.type === 'gap').sort((a, b) => a.x - b.x);
        let curX = -10;
        for (const g of gaps) {
          drawCliffSegment(ctx, curX, g.x);
          curX = g.x + g.w;
        }
        drawCliffSegment(ctx, curX, CW + 12);

        // 바위/나무상자 및 코인 렌더링
        for (const o of obs) {
          if (o.type === 'rock') {
            drawRockOrCrate(ctx, o);
            if (o.star) drawShinyCoin(ctx, o.x + 14, groundY - o.h - 36, 10);
          }
        }

        drawCatSprite(ctx, catImg, 76, py - 22, 50, false, vy * 0.0005);
      }
    };
  }

  // =========================================================================
  // 4. 구름 날기 (Pou Cloud Flap - 덩굴 정원 원통 기둥 · 퍼덕이는 천사 날개)
  // =========================================================================
  if (id === 'cloud_flap') {
    let py = CH / 2, vy = -120, scroll = 0;
    const gates = [];
    let spawnT = 0.4;

    function flap() {
      vy = -285;
      audio.pop();
    }

    function drawGardenPillar(ctx, x, y, w, h, capAtBottom) {
      if (h <= 0) return;
      // 원통 기둥 입체 그라데이션
      const pg = ctx.createLinearGradient(x, 0, x + w, 0);
      pg.addColorStop(0, '#72B87D');
      pg.addColorStop(0.32, '#9CE0A6');
      pg.addColorStop(0.85, '#5FA66B');
      pg.addColorStop(1, '#478552');
      roundRect(ctx, x, y, w, h, 6, pg, '#376B40', 1.5);

      // 기둥 세로 홈 & 덩굴 잎사귀 디테일
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 4);
      ctx.lineTo(x + 9, y + h - 4);
      ctx.stroke();

      // 입구 몰딩 캡 (마리오 파이프/정원 기둥 스타일)
      const capY = capAtBottom ? y + h - 18 : y;
      drawBevelBox(ctx, x - 4, capY, w + 8, 18, 6, '#87CF92', '#478552', 'rgba(255,255,255,0.5)', '#376B40');
    }

    return {
      onDown: flap,
      onKey(k) { if (k === ' ' || k === 'ArrowUp') flap(); },
      update(dt) {
        scroll += 145 * dt;
        vy += 760 * dt;
        py += vy * dt;

        spawnT -= dt;
        if (spawnT <= 0) {
          const gapH = Math.max(106, 132 - env.getScore() * 1.2);
          const gapY = 64 + Math.random() * (CH - 144 - gapH);
          gates.push({ x: CW + 20, gapY, gapH, passed: false });
          spawnT = 1.45;
        }

        for (let i = gates.length - 1; i >= 0; i--) {
          const g = gates[i];
          g.x -= 145 * dt;
          if (!g.passed && g.x + 22 < 86) {
            g.passed = true;
            audio.found();
            env.addScore(1, 86, py - 26, '#478552');
          }
          if (86 + 15 > g.x && 86 - 15 < g.x + 44) {
            if (py - 15 < g.gapY || py + 15 > g.gapY + g.gapH) {
              audio.miss();
              env.gameOver('정원 기둥에 부딪혔어요!');
              return;
            }
          }
          if (g.x < -56) gates.splice(i, 1);
        }

        if (py < 14 || py > CH - 22) {
          audio.miss();
          env.gameOver('하늘 경계를 벗어났어요!');
        }
      },
      draw(ctx) {
        drawMeadowBackdrop(ctx, CW, CH, CH - 18, scroll, '#BFE2FF', '#F2F8FF');

        // 하단 잔디 띠
        ctx.fillStyle = '#7AC470';
        ctx.fillRect(0, CH - 18, CW, 18);
        ctx.fillStyle = '#5B9E52';
        ctx.fillRect(0, CH - 18, CW, 3);

        for (const g of gates) {
          drawGardenPillar(ctx, g.x, -4, 44, g.gapY + 4, true);
          drawGardenPillar(ctx, g.x, g.gapY + g.gapH, 44, CH - 18 - (g.gapY + g.gapH), false);
        }

        // 고양이 등 뒤 퍼덕이는 하얀 날개
        const wingAng = Math.max(-0.55, Math.min(0.55, vy * 0.0018));
        ctx.save();
        ctx.translate(74, py - 2);
        ctx.rotate(-wingAng);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#9BB0D1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-20, -16, -22, -3);
        ctx.quadraticCurveTo(-17, 7, -2, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        drawCatSprite(ctx, catImg, 86, py, 46, false, Math.max(-0.38, Math.min(0.42, vy * 0.0011)));
      }
    };
  }

  // =========================================================================
  // 5. 스카이 낙하 (Pou Free Fall - 줄무늬 낙하산 · 번개 먹구름 · 광택 별풍선)
  // =========================================================================
  if (id === 'free_fall') {
    let px = CW / 2, targetX = CW / 2;
    let fallDist = 0, lives = 3;
    const objs = [];
    let spawnT = 0.3;

    function drawStarBalloon(ctx, x, y, col) {
      ctx.save();
      ctx.translate(x, y);
      // 풍선 끈
      ctx.strokeStyle = 'rgba(110, 95, 130, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.quadraticCurveTo(4, 21, -2, 27);
      ctx.stroke();

      // 풍선 매듭
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-3, 14); ctx.lineTo(3, 14); ctx.lineTo(0, 11);
      ctx.closePath();
      ctx.fill();

      // 풍선 몸통
      ctx.fillStyle = col;
      ctx.strokeStyle = 'rgba(80, 50, 90, 0.25)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 13.5, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 중앙 별 & 좌상단 광택
      drawStarShape(ctx, 0, 1, 6.8, '#FFF6CC');
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.ellipse(-5, -6, 3.5, 2, -0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawStripedParachute(ctx, x, y, tilt) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);

      // 낙하산 줄
      ctx.strokeStyle = '#7D6B5D';
      ctx.lineWidth = 1.4;
      for (const sx of [-24, -10, 10, 24]) {
        ctx.beginPath();
        ctx.moveTo(sx, -16);
        ctx.lineTo(sx * 0.25, 12);
        ctx.stroke();
      }

      // 줄무늬 캐노피 돔
      ctx.fillStyle = '#FF7E6B';
      ctx.strokeStyle = '#B84637';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -16, 26, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 가운데 크림색 패널
      ctx.fillStyle = '#FFF5E4';
      ctx.beginPath();
      ctx.ellipse(0, -16, 11, 25.5, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      // 하단 물결 스캘럽 장식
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

        const spd = 165 + Math.min(140, env.getScore() * 0.9);
        fallDist += spd * dt;
        spawnT -= dt;
        if (spawnT <= 0) {
          const isStorm = Math.random() < 0.42;
          objs.push({
            type: isStorm ? 'storm' : 'star',
            x: 30 + Math.random() * (CW - 60),
            y: CH + 28,
            col: BALLOON_COLS[Math.floor(Math.random() * BALLOON_COLS.length)]
          });
          spawnT = 0.44;
        }

        for (let i = objs.length - 1; i >= 0; i--) {
          const o = objs[i];
          o.y -= spd * dt;
          if (o.type === 'star' && Math.hypot(px - o.x, 96 - o.y) < 29) {
            audio.found();
            env.addScore(10, o.x, o.y, '#8765C9');
            env.burst(o.x, o.y, o.col, 9);
            objs.splice(i, 1);
            continue;
          }
          if (o.type === 'storm' && Math.abs(px - o.x) < 34 && Math.abs(96 - o.y) < 22) {
            audio.miss();
            lives--;
            env.burst(px, 96, '#6E6A7C', 10);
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

        // 바람 속도선 & 원경 구름
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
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
        drawCatSprite(ctx, catImg, px, 100, 46, false, tilt * 0.6);
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // =========================================================================
  // 6. 언덕 카트 (Pou Hill Drive - 패럴랙스 들판 · 회전 바퀴 로드스터 카트 · 연료통)
  // =========================================================================
  if (id === 'hill_drive') {
    let worldX = 0, speed = 80, angle = 0, angVel = 0;
    let fuel = 1.0, nextCoinX = 200, nextFuelX = 650;
    const coins = [];

    function hillY(wx) {
      return 274 + Math.sin(wx * 0.011) * 32 + Math.sin(wx * 0.023 + 1.2) * 16;
    }

    function drawFuelCan(ctx, cx, cy) {
      ctx.save();
      ctx.translate(cx, cy);
      drawBevelBox(ctx, -10, -11, 20, 22, 5, '#46B57B', '#287D51', 'rgba(255,255,255,0.35)', '#226B45');
      // 손잡이
      roundRect(ctx, -5, -14, 10, 4, 2, '#287D51');
      // 번개 마크
      ctx.fillStyle = '#FFE47A';
      ctx.beginPath();
      ctx.moveTo(2, -6); ctx.lineTo(-4, 1); ctx.lineTo(0, 1);
      ctx.lineTo(-2, 7); ctx.lineTo(5, 0); ctx.lineTo(1, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawKartWheel(ctx, x, y, r, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      // 타이어
      ctx.fillStyle = '#332C28';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      // 휠 림
      ctx.fillStyle = '#F5E6D3';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2); ctx.fill();
      // 스포크 십자선 (회전 시각 효과!)
      ctx.strokeStyle = '#A38B73';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, 0); ctx.lineTo(r * 0.5, 0);
      ctx.moveTo(0, -r * 0.5); ctx.lineTo(0, r * 0.5);
      ctx.stroke();
      ctx.restore();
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
              env.popup('연료 충전!', 95, hillY(worldX) - 48, '#2E9462');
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
        drawMeadowBackdrop(ctx, CW, CH, 265, worldX, '#C2E8FF', '#F5FBFF');

        // 언덕 위 배경 나무
        for (let tx = Math.floor((worldX - 120) / 180) * 180; tx < worldX + CW + 80; tx += 180) {
          const sx = 95 + (tx - worldX);
          const sy = hillY(tx);
          ctx.fillStyle = '#9C704C';
          ctx.fillRect(sx - 3, sy - 24, 6, 24);
          ctx.fillStyle = '#75BD6C';
          ctx.beginPath(); ctx.arc(sx, sy - 30, 14, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#92D689';
          ctx.beginPath(); ctx.arc(sx - 4, sy - 34, 8, 0, Math.PI * 2); ctx.fill();
        }

        // 흙 지층 채우기
        ctx.fillStyle = '#C28D62';
        ctx.beginPath();
        ctx.moveTo(0, CH);
        for (let sx = 0; sx <= CW; sx += 8) {
          ctx.lineTo(sx, hillY(worldX + (sx - 95)));
        }
        ctx.lineTo(CW, CH);
        ctx.closePath();
        ctx.fill();

        // 어두운 하부 흙 단면
        ctx.fillStyle = '#A67249';
        ctx.beginPath();
        ctx.moveTo(0, CH);
        for (let sx = 0; sx <= CW; sx += 10) {
          ctx.lineTo(sx, hillY(worldX + (sx - 95)) + 26);
        }
        ctx.lineTo(CW, CH);
        ctx.closePath();
        ctx.fill();

        // 상단 두꺼운 잔디 라인
        ctx.strokeStyle = '#72BF64';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let sx = -6; sx <= CW + 6; sx += 8) {
          const sy = hillY(worldX + (sx - 95));
          if (sx === -6) ctx.moveTo(sx, sy + 2);
          else ctx.lineTo(sx, sy + 2);
        }
        ctx.stroke();

        // 코인 & 연료 아이템
        for (const c of coins) {
          const sx = 95 + (c.wx - worldX);
          const sy = hillY(c.wx) - 24;
          if (c.isFuel) drawFuelCan(ctx, sx, sy);
          else drawShinyCoin(ctx, sx, sy, 10.5);
        }

        // 클래식 로드스터 카트 + 고양이
        const cy = hillY(worldX) - 17;
        ctx.save();
        ctx.translate(95, cy);
        ctx.rotate(angle);

        drawCatSprite(ctx, catImg, -2, -19, 44);

        // 차체 바디
        drawBevelBox(ctx, -26, -8, 52, 16, 7, '#E86348', '#A83E28', 'rgba(255,255,255,0.4)', '#6E2719');
        // 전면 유리창 & 헤드라이트
        ctx.strokeStyle = '#BEE6FF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(10, -8);
        ctx.lineTo(16, -16);
        ctx.stroke();
        ctx.fillStyle = '#FFF3A8';
        ctx.beginPath(); ctx.arc(25, -1, 3.2, 0, Math.PI * 2); ctx.fill();

        // 회전 바퀴 2개
        const wheelRot = worldX * 0.08;
        drawKartWheel(ctx, -15, 10, 8, wheelRot);
        drawKartWheel(ctx, 15, 10, 8, wheelRot);
        ctx.restore();

        // 입체 페달 버튼 2개
        const gasDown = env.pointer.down && env.pointer.x >= CW / 2;
        const brkDown = env.pointer.down && env.pointer.x < CW / 2;
        drawBevelBox(ctx, 14, CH - 54 + (brkDown ? 2 : 0), 108, 38, 11, '#FFF7F2', '#D9C2B2', '#FFFFFF', '#B89B87');
        drawBevelBox(ctx, CW - 122, CH - 54 + (gasDown ? 2 : 0), 108, 38, 11, '#ECFAF0', '#A8D4B4', '#FFFFFF', '#5CA66F');
        ctx.fillStyle = '#5E4638';
        ctx.font = '700 13px Jua, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('◀ 브레이크', 68, CH - 31 + (brkDown ? 2 : 0));
        ctx.fillStyle = '#28663B';
        ctx.fillText('가속 페달 ▶', CW - 68, CH - 31 + (gasDown ? 2 : 0));

        drawTimeBar(ctx, fuel, '#5CA64B');
      }
    };
  }

  // =========================================================================
  // 7. 먹보 냥이 (Pou Food Drop - 카페 어닝 인테리어 · 라탄 피크닉 바구니 · 심지 폭탄)
  // =========================================================================
  if (id === 'food_drop') {
    const foodSprites = ['soup_2', 'soup_5', 'bakery_2', 'bakery_3', 'bakery_4', 'tea_3', 'tea_4']
      .map(k => getSprite(`./assets/items/${k}.png`));
    let px = CW / 2, targetX = CW / 2, lives = 3, elapsed = 0;
    const drops = [];
    let spawnT = 0.3;

    function drawWickerBasket(ctx, x, y) {
      ctx.save();
      ctx.translate(x, y);
      // 바구니 몸통
      ctx.fillStyle = '#D99B58';
      ctx.strokeStyle = '#8C5828';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-22, -6);
      ctx.lineTo(22, -6);
      ctx.lineTo(17, 11);
      ctx.lineTo(-17, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 격자 라탄 무늬
      ctx.strokeStyle = 'rgba(120, 70, 25, 0.35)';
      ctx.lineWidth = 1.2;
      for (let gx = -12; gx <= 12; gx += 8) {
        ctx.beginPath(); ctx.moveTo(gx, -5); ctx.lineTo(gx * 0.8, 10); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-19, 2); ctx.lineTo(19, 2); ctx.stroke();

      // 바구니 상단 테두리 림
      roundRect(ctx, -24, -9, 48, 5.5, 2.7, '#F0B875', '#8C5828', 1.4);
      ctx.restore();
    }

    return {
      onDown(x) { targetX = x; },
      onMove(x, _y, _dx, _dy, down) { if (down) targetX = x; },
      update(dt) {
        elapsed += dt;
        if (env.pointer.down) targetX = env.pointer.x;
        px += (targetX - px) * Math.min(1, dt * 14);
        px = Math.max(30, Math.min(CW - 30, px));

        spawnT -= dt;
        if (spawnT <= 0) {
          const bad = Math.random() < 0.25;
          drops.push({
            x: 28 + Math.random() * (CW - 56),
            y: -20,
            vy: 145 + Math.min(150, env.getScore() * 2.2) + Math.random() * 45,
            rot: (Math.random() - 0.5) * 0.3,
            bad,
            img: foodSprites[Math.floor(Math.random() * foodSprites.length)]
          });
          spawnT = Math.max(0.34, 0.72 - env.getScore() * 0.004);
        }

        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.y += d.vy * dt;
          if (Math.hypot(d.x - px, d.y - (CH - 60)) < 33) {
            if (d.bad) {
              audio.miss();
              lives--;
              env.burst(px, CH - 64, '#555', 12);
              env.popup('앗 뜨거!', px, CH - 88, '#EF5D6C');
              if (lives <= 0) {
                env.gameOver('폭탄을 바구니에 받았어요!');
                return;
              }
            } else {
              audio.found();
              env.addScore(3, d.x, d.y - 12, '#E88B38');
              env.burst(d.x, d.y, '#FFD166', 7);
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
        // 포근한 베이커리 스트라이프 벽지
        ctx.fillStyle = '#FFF9F0';
        ctx.fillRect(0, 0, CW, CH);
        ctx.fillStyle = 'rgba(244, 218, 190, 0.32)';
        for (let sx = 0; sx < CW; sx += 28) {
          ctx.fillRect(sx, 0, 14, CH - 46);
        }

        // 상단 카페 어닝 차양막
        for (let i = 0; i < 9; i++) {
          const aw = CW / 9;
          ctx.fillStyle = i % 2 === 0 ? '#F2846E' : '#FFF7EE';
          ctx.beginPath();
          ctx.rect(i * aw, 0, aw + 1, 14);
          ctx.arc(i * aw + aw / 2, 14, aw / 2, 0, Math.PI);
          ctx.fill();
        }

        // 나무 마루바닥 & 걸레받이
        ctx.fillStyle = '#E0C3A2';
        ctx.fillRect(0, CH - 46, CW, 6);
        ctx.fillStyle = '#C99E74';
        ctx.fillRect(0, CH - 40, CW, 40);
        ctx.strokeStyle = 'rgba(110, 74, 42, 0.25)';
        ctx.lineWidth = 1.2;
        for (let fx = 25; fx < CW; fx += 55) {
          ctx.beginPath(); ctx.moveTo(fx, CH - 40); ctx.lineTo(fx - 14, CH); ctx.stroke();
        }

        // 떨어지는 간식 & 폭탄
        for (const d of drops) {
          if (d.bad) {
            drawCartoonBomb(ctx, d.x, d.y, 14, elapsed);
          } else {
            ctx.save();
            ctx.translate(d.x, d.y);
            ctx.rotate(d.rot);
            // 은은한 후광 원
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

        // 고양이 & 앞에 든 피크닉 바구니
        drawCatSprite(ctx, catImg, px, CH - 64, 58);
        drawWickerBasket(ctx, px, CH - 42);
        drawLivesHUD(ctx, lives, 3, 16, 36);
      }
    };
  }

  // =========================================================================
  // 8. 3레인 산책 (Pou Garden Dash - 꽃밭 정원 산책로 · 나무 허들 울타리 · 통통 연어)
  // =========================================================================
  if (id === 'garden_dash') {
    const lanes = [CW * 0.24, CW * 0.5, CW * 0.76];
    let lane = 1, curX = lanes[1], lives = 3, scrollY = 0;
    const items = [];
    let spawnT = 0.3;

    function drawGardenFence(ctx, cx, cy) {
      ctx.save();
      ctx.translate(cx, cy);
      // 그림자
      ctx.fillStyle = 'rgba(60, 45, 30, 0.16)';
      ctx.beginPath(); ctx.ellipse(0, 13, 25, 6, 0, 0, Math.PI * 2); ctx.fill();

      // 수풀 베이스
      ctx.fillStyle = '#539E5A';
      ctx.beginPath();
      ctx.arc(-13, 6, 10, 0, Math.PI * 2);
      ctx.arc(0, 4, 12, 0, Math.PI * 2);
      ctx.arc(13, 6, 10, 0, Math.PI * 2);
      ctx.fill();

      // 좌우 나무 기둥
      roundRect(ctx, -20, -14, 7, 26, 2.5, '#C98A55', '#7D4E27', 1.3);
      roundRect(ctx, 13, -14, 7, 26, 2.5, '#C98A55', '#7D4E27', 1.3);
      // 가로 허들 판자
      drawBevelBox(ctx, -24, -8, 48, 10, 3.5, '#F27D63', '#B54832', 'rgba(255,255,255,0.4)', '#7D3222');
      ctx.restore();
    }

    return {
      onDown(x) {
        if (x < CW * 0.36) lane = 0;
        else if (x > CW * 0.64) lane = 2;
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
        scrollY += spd * dt;

        spawnT -= dt;
        if (spawnT <= 0) {
          const l = Math.floor(Math.random() * 3);
          const isObstacle = Math.random() < 0.45;
          items.push({ lane: l, x: lanes[l], y: -26, bad: isObstacle, gold: !isObstacle && Math.random() < 0.25 });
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
                env.gameOver('정원 울타리에 걸렸어요!');
                return;
              }
            } else {
              audio.found();
              const pts = it.gold ? 8 : 4;
              env.addScore(pts, it.x, it.y, '#3C945B');
              env.burst(it.x, it.y, '#FFCA45', 7);
            }
            items.splice(i, 1);
            continue;
          }
          if (it.y > CH + 32) items.splice(i, 1);
        }
      },
      draw(ctx) {
        // 좌우 초록 잔디 화단
        ctx.fillStyle = '#7EC476';
        ctx.fillRect(0, 0, CW, CH);

        // 산책로 돌담 경계석 & 흙길
        ctx.fillStyle = '#D4C0A7';
        ctx.fillRect(34, 0, CW - 68, CH);
        ctx.fillStyle = '#F7EFE2';
        ctx.fillRect(40, 0, CW - 80, CH);

        // 스크롤되는 보도블록 줄눈 & 좌우 꽃송이
        const stepOff = scrollY % 56;
        for (let y = -56 + stepOff; y < CH + 56; y += 56) {
          ctx.fillStyle = 'rgba(180, 155, 125, 0.22)';
          roundRect(ctx, 54, y, 42, 18, 5, 'rgba(185, 160, 130, 0.18)');
          roundRect(ctx, CW - 98, y + 28, 42, 18, 5, 'rgba(185, 160, 130, 0.18)');

          // 좌우 잔디 위 꽃과 덤불
          ctx.fillStyle = '#5CA656';
          ctx.beginPath(); ctx.arc(17, y + 14, 10, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(CW - 17, y + 40, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FF94AC';
          ctx.beginPath(); ctx.arc(19, y + 38, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFE066';
          ctx.beginPath(); ctx.arc(CW - 19, y + 16, 4.5, 0, Math.PI * 2); ctx.fill();
        }

        // 레인 점선 가이드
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

        // 고양이 발밑 그림자 & 스프라이트
        ctx.fillStyle = 'rgba(60, 45, 30, 0.2)';
        ctx.beginPath(); ctx.ellipse(curX, CH - 40, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
        drawCatSprite(ctx, catImg, curX, CH - 62, 54);
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // =========================================================================
  // 9. 슈팅 스타 골 (Pou Goal - 잔디 구장 줄무늬 · 그물망 골대 · 장갑 골키퍼 · 오각형 축구공)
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
      // 바닥 그림자
      ctx.fillStyle = 'rgba(20, 65, 30, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x, y + r * 0.88, r * 0.9, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);

      // 입체 흰 공
      const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      bg.addColorStop(0, '#FFFFFF');
      bg.addColorStop(0.75, '#E9EEF4');
      bg.addColorStop(1, '#C5D1DE');
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#2B333E';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 중앙 오각형 패치 & 이음선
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
        audio.pop();
      },
      onDown(x, y) {
        if (!shooting && y < CH - 120) {
          shooting = true;
          bvx = (x - bx) * 1.9;
          bvy = -430;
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
          ballRot += 10 * dt;

          if (Math.abs(by - 108) < 22 && Math.abs(bx - kx) < 31) {
            audio.miss();
            lives--;
            env.popup('골키퍼 선방!', kx, 88, '#EF5D6C');
            if (lives <= 0) { env.gameOver('3번 막혔어요!'); return; }
            resetBall();
            return;
          }

          if (by <= 76) {
            if (bx >= 64 && bx <= CW - 64) {
              audio.fanfare();
              env.addScore(1, bx, 70, '#2B7CC4');
              env.popup('GOAL!', bx, 58, '#F4B740');
              env.burst(bx, 72, '#FFCA45', 14);
            } else {
              audio.miss();
              lives--;
              env.popup('골대 밖!', Math.max(44, Math.min(CW - 44, bx)), 76, '#EF5D6C');
              if (lives <= 0) { env.gameOver('슛 기회를 모두 썼어요!'); return; }
            }
            resetBall();
          }
        }
      },
      draw(ctx) {
        // 상단 관중석 펜스 & 하늘
        ctx.fillStyle = '#D9EEFF';
        ctx.fillRect(0, 0, CW, 56);
        drawBevelBox(ctx, 8, 28, CW - 16, 26, 6, '#5A7EB8', '#3B588A', 'rgba(255,255,255,0.25)');

        // 투톤 잔디 구장 스트라이프
        for (let r = 0; r < 9; r++) {
          ctx.fillStyle = r % 2 === 0 ? '#78C77E' : '#6BBA72';
          ctx.fillRect(0, 54 + r * 40, CW, 40);
        }

        // 페널티 박스 백색 라인 & 아크
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(44, 74, CW - 88, 114);
        ctx.beginPath();
        ctx.arc(CW / 2, 188, 42, 0, Math.PI);
        ctx.stroke();

        // 골대 그물망 (격자 메쉬)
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
        // 입체 골포스트 프레임
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(gx, gy + gh);
        ctx.lineTo(gx, gy);
        ctx.lineTo(gx + gw, gy);
        ctx.lineTo(gx + gw, gy + gh);
        ctx.stroke();

        // 라이벌 골키퍼 고양이 + 골키퍼 장갑
        ctx.fillStyle = 'rgba(20, 65, 30, 0.22)';
        ctx.beginPath(); ctx.ellipse(kx, 128, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
        drawCatSprite(ctx, goalieImg, kx, 106, 50);
        roundRect(ctx, kx - 26, 103, 11, 11, 5.5, '#FFFFFF', '#D9534F', 1.5);
        roundRect(ctx, kx + 15, 103, 11, 11, 5.5, '#FFFFFF', '#D9534F', 1.5);

        // 조준 화살표 가이드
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

        // 축구공
        const scaleR = shooting ? Math.max(10, 15 - (CH - 66 - by) * 0.015) : 15;
        drawSoccerBall(ctx, bx, by, scaleR, ballRot);
        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // =========================================================================
  // 10. 간식 슬라이스 (Snack Slice - 원목 도마 배경 · 반쪽 절단 연출 · 검기 블레이드)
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
              env.burst(it.x, it.y, '#FF6B57', 18);
              env.gameOver('심지 폭탄을 베어버렸어요!');
              return;
            }
            audio.found();
            env.addScore(3, it.x, it.y, '#DF5A78');
            env.burst(it.x, it.y, it.color, 11);
            // 반으로 갈라져 떨어지는 조각 2개 생성!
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
        spawnT -= dt;
        if (spawnT <= 0) {
          const count = 1 + (Math.random() < 0.36 ? 1 : 0);
          const colors = ['#FF8DA5', '#F4B740', '#6AC496', '#8AB6F9'];
          for (let k = 0; k < count; k++) {
            const x = 52 + Math.random() * (CW - 104);
            items.push({
              x, y: CH + 22,
              vx: (CW / 2 - x) * (0.4 + Math.random() * 0.4),
              vy: -(445 + Math.random() * 100),
              rot: 0,
              vrot: (Math.random() - 0.5) * 4,
              bomb: Math.random() < 0.2,
              color: colors[Math.floor(Math.random() * colors.length)],
              img: treatSprites[Math.floor(Math.random() * treatSprites.length)],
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
          it.rot += it.vrot * dt;
          if (it.y > CH + 38) {
            if (!it.sliced && !it.bomb && it.vy > 0) {
              lives--;
              audio.miss();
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
        // 원목 키친 도마 배경
        const wg = ctx.createLinearGradient(0, 0, 0, CH);
        wg.addColorStop(0, '#E8C9A3');
        wg.addColorStop(1, '#D7B289');
        ctx.fillStyle = wg;
        ctx.fillRect(0, 0, CW, CH);

        // 나무 판자 결 구분선
        ctx.strokeStyle = 'rgba(130, 88, 48, 0.16)';
        ctx.lineWidth = 1.5;
        for (let py = 56; py < CH; py += 64) {
          ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(CW, py); ctx.stroke();
        }
        roundRect(ctx, 8, 8, CW - 16, CH - 16, 12, null, 'rgba(120, 78, 40, 0.22)', 2);

        // 반으로 잘린 조각 연출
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

        // 날아오르는 간식 & 심지 폭탄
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

        // 끝이 뾰족하게 모이는 투톤 검기(Blade Slash) 궤적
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
  // 11. 별빛 벽돌깨기 (Star Breaker - 별밤 아틀리에 · 3D 캔디 크리스탈 블록 · 혜성 별공)
  // =========================================================================
  if (id === 'star_breaker') {
    let padX = CW / 2, bx = CW / 2, by = CH - 75, bvx = 145, bvy = -230;
    let bricks = [], lives = 3;
    const ballTrail = [];
    const cols = 6, bw = (CW - 36) / cols;

    function buildWave() {
      const palette = [
        ['#FF8BA7', '#C95472'],
        ['#FFB940', '#C78016'],
        ['#56C794', '#2E8C62'],
        ['#69A6F5', '#3B6EB8'],
        ['#A682ED', '#6B49B3']
      ];
      bricks = [];
      for (let r = 0; r < 5; r++) {
        const [main, dark] = palette[r % palette.length];
        for (let c = 0; c < cols; c++) {
          bricks.push({
            x: 18 + c * bw + 2,
            y: 50 + r * 24,
            w: bw - 4,
            h: 18,
            color: main,
            dark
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

        // 패들 충돌
        if (bvy > 0 && by >= CH - 56 && by <= CH - 40 && Math.abs(bx - padX) < 44) {
          by = CH - 56;
          bvy = -Math.abs(bvy);
          bvx = (bx - padX) * 5.2;
          audio.pop();
        }

        // 벽돌 충돌
        for (let i = bricks.length - 1; i >= 0; i--) {
          const b = bricks[i];
          if (bx + 8 > b.x && bx - 8 < b.x + b.w && by + 8 > b.y && by - 8 < b.y + b.h) {
            bvy *= -1;
            audio.found();
            env.addScore(2, b.x + b.w / 2, b.y, b.color);
            env.burst(b.x + b.w / 2, b.y + 9, b.color, 7);
            bricks.splice(i, 1);
            if (bricks.length === 0) {
              audio.fanfare();
              env.addScore(20, CW / 2, CH / 2, '#FFCA45');
              buildWave();
            }
            break;
          }
        }

        if (by > CH + 20) {
          lives--;
          audio.miss();
          if (lives <= 0) { env.gameOver('별공을 모두 놓쳤어요!'); return; }
          bx = padX; by = CH - 72; bvx = 135; bvy = -235;
        }
      },
      draw(ctx) {
        // 별빛 밤하늘 그라데이션
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#2E2B52');
        bg.addColorStop(1, '#4C437A');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);

        // 반짝이는 배경 별
        ctx.fillStyle = 'rgba(255, 244, 196, 0.45)';
        for (let i = 0; i < 16; i++) {
          ctx.beginPath();
          ctx.arc((i * 67 + 23) % CW, (i * 89 + 35) % CH, 1.3 + (i % 2), 0, Math.PI * 2);
          ctx.fill();
        }

        // 우측 하단 응원 고양이
        ctx.globalAlpha = 0.85;
        drawCatSprite(ctx, catImg, CW - 28, CH - 18, 36);
        ctx.globalAlpha = 1;

        // 3D 베벨 크리스탈 벽돌
        for (const b of bricks) {
          drawBevelBox(ctx, b.x, b.y, b.w, b.h, 6, b.color, b.dark, 'rgba(255,255,255,0.5)');
        }

        // 마법 쿠션 패들 (양끝 골드 캡 + 중앙 보석)
        drawBevelBox(ctx, padX - 40, CH - 48, 80, 14, 7, '#9B7CF2', '#5F41B0', 'rgba(255,255,255,0.55)', '#FFF2C8');
        ctx.fillStyle = '#FFD15C';
        ctx.beginPath(); ctx.arc(padX - 33, CH - 41, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(padX + 33, CH - 41, 4, 0, Math.PI * 2); ctx.fill();
        drawStarShape(ctx, padX, CH - 41, 5.5, '#FFE885');

        // 혜성 꼬리 + 빛나는 별공
        for (const t of ballTrail) {
          ctx.fillStyle = `rgba(255, 214, 102, ${(t.life * 2.5).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(t.x, t.y, 6 * (t.life / 0.16), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FFF5CC';
        ctx.strokeStyle = '#E89B1E';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(bx, by, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawStarShape(ctx, bx, by, 6.5, '#FFAE2B');

        drawLivesHUD(ctx, lives, 3);
      }
    };
  }

  // =========================================================================
  // 12. 털실 꼬리잡기 (Yarn Snake - 퀼트 체크 러그 · 이어진 털실 줄과 입체 실뭉치)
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
          env.burst(ox + head.x * cell + 10, oy + head.y * cell + 10, '#FFCA45', 7);
          food = spawnFood();
        } else {
          snake.pop();
        }
      },
      draw(ctx) {
        // 원목 마루 외곽 & 스티치 퀼트 카펫 보드
        ctx.fillStyle = '#E6D2BA';
        ctx.fillRect(0, 0, CW, CH);
        roundRect(ctx, ox - 5, oy - 5, cols * cell + 10, rows * cell + 10, 12, '#C7A98B', '#9E7D5D', 1.5);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFDF9' : '#F6EFE4';
            ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
          }
        }

        // 먹이 황금 털실 + 풀린 실오라기
        const fx = ox + food.x * cell + cell / 2;
        const fy = oy + food.y * cell + cell / 2;
        ctx.strokeStyle = '#E09219';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(fx + 5, fy + 5);
        ctx.quadraticCurveTo(fx + 12, fy + 9, fx + 9, fy + 2);
        ctx.stroke();
        drawYarnBall(ctx, fx, fy, 8.5, '#FFBE3B', '#FFE9A3', '#B87714');

        // 꼬리 털실들을 잇는 연결 실선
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

        // 꼬리부터 머리 고양이까지 렌더링
        for (let i = snake.length - 1; i >= 0; i--) {
          const s = snake[i];
          const sx = ox + s.x * cell + cell / 2;
          const sy = oy + s.y * cell + cell / 2;
          if (i === 0) {
            drawCatSprite(ctx, catImg, sx, sy - 1, 28, dir.x < 0);
          } else {
            const [mc, hc, dc] = YARN_PALETTE[i % YARN_PALETTE.length];
            drawYarnBall(ctx, sx, sy, 8, mc, hc, dc);
          }
        }

        // 하단 입체 방향키 패드
        const cy = CH - 37;
        drawBevelBox(ctx, CW / 2 - 80, cy - 17, 46, 32, 9, '#FFF9F2', '#C9B39B', '#FFFFFF', '#A88F76');
        drawBevelBox(ctx, CW / 2 + 34, cy - 17, 46, 32, 9, '#FFF9F2', '#C9B39B', '#FFFFFF', '#A88F76');
        drawBevelBox(ctx, CW / 2 - 23, cy - 27, 46, 23, 8, '#FFF9F2', '#C9B39B', '#FFFFFF', '#A88F76');
        drawBevelBox(ctx, CW / 2 - 23, cy + 2, 46, 23, 8, '#FFF9F2', '#C9B39B', '#FFFFFF', '#A88F76');
        ctx.fillStyle = '#5E4735';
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
