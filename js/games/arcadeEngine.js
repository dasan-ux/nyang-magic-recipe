// 냥이네 마법의 레시피 - 60fps HiDPI 아케이드 엔진 & 21종 게임별 전용 하단 컨트롤 덱 시스템

import { audio } from '../audio.js';
import { getCatImgPath } from '../art/cats.js';
import { createActionGame } from './gamesAction.js';
import { createPuzzleGame } from './gamesPuzzle.js';
import { createSpotDiffGame } from './gamesSpotDiff.js';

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

// Pou · 미니게임천국 스타일 입체 광택 하트 HUD
export function drawLivesHUD(ctx, lives, maxLives = 3, x = 16, y = 21) {
  const pillW = maxLives * 23 + 12;
  roundRect(ctx, x - 11, y - 13, pillW, 24, 12, 'rgba(255, 252, 245, 0.82)', 'rgba(71, 46, 34, 0.22)', 1.5);

  for (let i = 0; i < maxLives; i++) {
    const active = i < lives;
    ctx.save();
    ctx.translate(x + 2 + i * 23, y + 1);

    ctx.fillStyle = active ? 'rgba(155, 35, 55, 0.32)' : 'rgba(60, 45, 35, 0.08)';
    ctx.beginPath();
    ctx.moveTo(0, 7.2);
    ctx.bezierCurveTo(-9, 0.8, -8, -6.5, -3.5, -6.5);
    ctx.bezierCurveTo(-1.1, -6.5, 0, -4, 0, -4);
    ctx.bezierCurveTo(0, -4, 1.1, -6.5, 3.5, -6.5);
    ctx.bezierCurveTo(8, -6.5, 9, 0.8, 0, 7.2);
    ctx.fill();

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

  roundRect(ctx, barX, barY + 2, barW, barH, 7, 'rgba(71, 46, 34, 0.22)');
  roundRect(ctx, barX, barY, barW, barH, 7, 'rgba(48, 34, 26, 0.26)', OUTLINE_INK, 2);

  if (clamped > 0.01) {
    const fillCol = danger
      ? (Math.sin(performance.now() * 0.018) > 0 ? '#FF596A' : '#E03448')
      : color;
    const w = Math.max(12, (barW - 4) * clamped);

    ctx.save();
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(barX + 2, barY + 2, w, barH - 4, 5);
    else ctx.rect(barX + 2, barY + 2, w, barH - 4);
    ctx.clip();

    ctx.fillStyle = fillCol;
    ctx.fillRect(barX + 2, barY + 2, w, barH - 4);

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

    roundRect(ctx, barX + 4, barY + 3, Math.max(4, w - 4), 3.6, 1.8, 'rgba(255, 255, 255, 0.55)');
    ctx.restore();
  }
}

// ===== 게임별 맞춤형 하단 조작부(Bottom Control Deck) 마운트 빌더 =====
function mountBottomControlDeck(controlEl, spec, env, game, isEnded) {
  if (!controlEl || !spec) return () => {};

  const cleanups = [];
  let holdDir = 0; // slider 좌/우 버튼 홀드 이동용 (-1, 0, 1)

  const addEvt = (el, type, fn, opts) => {
    if (!el) return;
    el.addEventListener(type, fn, opts);
    cleanups.push(() => el.removeEventListener(type, fn, opts));
  };

  // 1) 좌우 연속 조향 슬라이드 패드 (sky_jump, free_fall, food_drop, star_breaker)
  // 상단 안내 라벨과 하단 노브 이동 트랙을 완전히 분리하여 노브가 글자를 절대 가리지 않음!
  if (spec.mode === 'slider') {
    const label = spec.label || '좌우로 밀거나 ◀ ▶ 버튼으로 이동';
    controlEl.innerHTML = `
      <div class="acd-shell acd-slider-box">
        <div class="acd-top-guide">${label}</div>
        <div class="acd-slider-row">
          <button type="button" class="acd-step-btn" data-step="-1" aria-label="왼쪽 이동">◀</button>
          <div class="acd-track" id="acdSliderTrack">
            <div class="acd-track-rail"></div>
            <div class="acd-thumb" id="acdSliderThumb" style="left:50%">🐾</div>
          </div>
          <button type="button" class="acd-step-btn" data-step="1" aria-label="오른쪽 이동">▶</button>
        </div>
      </div>
    `;
    const track = controlEl.querySelector('#acdSliderTrack');
    const thumb = controlEl.querySelector('#acdSliderThumb');
    let curX = CW / 2;

    const applyX = (nextX, isDown) => {
      if (isEnded()) return;
      curX = Math.max(16, Math.min(CW - 16, nextX));
      const pct = ((curX - 16) / (CW - 32)) * 100;
      if (thumb) thumb.style.left = `${Math.max(8, Math.min(92, pct))}%`;
      env.pointer.x = curX;
      env.pointer.down = isDown;
      if (spec.onX) spec.onX(curX);
      else if (game.onMove) game.onMove(curX, CH * 0.8, 0, 0, true);
      else if (game.onDown) game.onDown(curX, CH * 0.8);
    };

    const clientToGameX = (clientX) => {
      const rect = track.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / (rect.width || 1)));
      return 16 + ratio * (CW - 32);
    };

    let dragging = false;
    addEvt(track, 'pointerdown', (e) => {
      if (isEnded()) return;
      e.preventDefault();
      dragging = true;
      try { track.setPointerCapture(e.pointerId); } catch (_) {}
      applyX(clientToGameX(e.clientX), true);
    }, { passive: false });

    addEvt(track, 'pointermove', (e) => {
      if (!dragging || isEnded()) return;
      e.preventDefault();
      applyX(clientToGameX(e.clientX), true);
    }, { passive: false });

    const endDrag = () => {
      dragging = false;
      env.pointer.down = false;
    };
    addEvt(track, 'pointerup', endDrag);
    addEvt(track, 'pointercancel', endDrag);

    controlEl.querySelectorAll('.acd-step-btn').forEach((btn) => {
      const dir = Number(btn.dataset.step);
      addEvt(btn, 'pointerdown', (e) => {
        if (isEnded()) return;
        e.preventDefault();
        holdDir = dir;
        btn.classList.add('pressed');
        applyX(curX + dir * 28, true);
      }, { passive: false });
      const stopHold = () => {
        if (holdDir === dir) holdDir = 0;
        env.pointer.down = false;
        btn.classList.remove('pressed');
      };
      addEvt(btn, 'pointerup', stopHold);
      addEvt(btn, 'pointercancel', stopHold);
      addEvt(btn, 'pointerleave', stopHold);
    });

    return {
      tick(dt) {
        if (holdDir !== 0 && !isEnded()) {
          applyX(curX + holdDir * 290 * dt, true);
        }
      },
      destroy() { cleanups.forEach(fn => fn()); }
    };
  }

  // 2) 원버튼 빅 액션 패드 (cloud_flap, cake_stack)
  if (spec.mode === 'single') {
    controlEl.innerHTML = `
      <div class="acd-shell acd-single">
        <button type="button" class="acd-big-action" style="--acd-col:${spec.color || '#FF8A5B'};--acd-dark:${spec.dark || '#C85A32'}">
          <span class="acd-ba-ico">${spec.icon || '🐾'}</span>
          <span class="acd-ba-txt">
            <strong>${spec.label || '터치!'}</strong>
            ${spec.sub ? `<small>${spec.sub}</small>` : ''}
          </span>
        </button>
      </div>
    `;
    const btn = controlEl.querySelector('.acd-big-action');
    addEvt(btn, 'pointerdown', (e) => {
      if (isEnded()) return;
      e.preventDefault();
      btn.classList.add('pressed');
      if (spec.onPress) spec.onPress();
      else if (game.onDown) game.onDown(CW / 2, CH / 2);
    }, { passive: false });
    const release = () => btn.classList.remove('pressed');
    addEvt(btn, 'pointerup', release);
    addEvt(btn, 'pointercancel', release);
    return { tick() {}, destroy() { cleanups.forEach(fn => fn()); } };
  }

  // 3) 듀얼 액션 패드 (cat_knead: 왼발 꾹꾹 / 오른발 꾹꾹)
  if (spec.mode === 'dual') {
    controlEl.innerHTML = `
      <div class="acd-shell acd-dual">
        <button type="button" class="acd-dual-btn left" style="--acd-col:${spec.leftColor || '#F2AD3D'};--acd-dark:${spec.leftDark || '#B87716'}">
          <span class="acd-db-ico">${spec.leftIcon || '⬇'}</span>
          <strong>${spec.leftLabel || '슬라이드'}</strong>
        </button>
        <button type="button" class="acd-dual-btn right" style="--acd-col:${spec.rightColor || '#56C794'};--acd-dark:${spec.rightDark || '#2E8C62'}">
          <span class="acd-db-ico">${spec.rightIcon || '⬆'}</span>
          <strong>${spec.rightLabel || '점프'}</strong>
        </button>
      </div>
    `;
    const lBtn = controlEl.querySelector('.acd-dual-btn.left');
    const rBtn = controlEl.querySelector('.acd-dual-btn.right');
    addEvt(lBtn, 'pointerdown', (e) => {
      if (isEnded()) return;
      e.preventDefault();
      lBtn.classList.add('pressed');
      if (spec.onLeft) spec.onLeft();
    }, { passive: false });
    addEvt(rBtn, 'pointerdown', (e) => {
      if (isEnded()) return;
      e.preventDefault();
      rBtn.classList.add('pressed');
      if (spec.onRight) spec.onRight();
    }, { passive: false });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => {
      addEvt(lBtn, ev, () => lBtn.classList.remove('pressed'));
      addEvt(rBtn, ev, () => rBtn.classList.remove('pressed'));
    });
    return { tick() {}, destroy() { cleanups.forEach(fn => fn()); } };
  }

  // 4) 3레인 직결 + 스와이프 패드 (garden_dash)
  if (spec.mode === 'lanes') {
    controlEl.innerHTML = `
      <div class="acd-shell acd-lanes" id="acdLanesWrap">
        <button type="button" class="acd-lane-btn" data-lane="0">◀ 왼쪽 길</button>
        <button type="button" class="acd-lane-btn active" data-lane="1">● 가운데 길</button>
        <button type="button" class="acd-lane-btn" data-lane="2">오른쪽 길 ▶</button>
      </div>
    `;
    const wrap = controlEl.querySelector('#acdLanesWrap');
    const btns = [...controlEl.querySelectorAll('.acd-lane-btn')];
    const updateActive = (laneIdx) => {
      btns.forEach((b, idx) => b.classList.toggle('active', idx === laneIdx));
    };
    let swipeStartX = null;

    btns.forEach((btn) => {
      addEvt(btn, 'pointerdown', (e) => {
        if (isEnded()) return;
        e.preventDefault();
        const l = Number(btn.dataset.lane);
        swipeStartX = e.clientX;
        updateActive(l);
        if (spec.onLane) spec.onLane(l);
      }, { passive: false });
    });

    addEvt(wrap, 'pointerup', (e) => {
      if (swipeStartX === null || isEnded()) return;
      const dx = e.clientX - swipeStartX;
      swipeStartX = null;
      if (Math.abs(dx) >= 26 && game.onSwipe) {
        game.onSwipe(dx > 0 ? 'right' : 'left');
        if (spec.getLane) updateActive(spec.getLane());
      }
    });

    return {
      tick() {
        if (spec.getLane) updateActive(spec.getLane());
      },
      destroy() { cleanups.forEach(fn => fn()); }
    };
  }

  // 5) 정통 십자(+) D-Pad + 우측 엄지 스와이프 패드 듀얼 구성 (yarn_snake, pastry_2048)
  if (spec.mode === 'dpad') {
    controlEl.innerHTML = `
      <div class="acd-shell acd-dpad-dual" id="acdDpadWrap">
        <div class="acd-cross-pad" aria-label="십자 방향키">
          <span class="acd-cross-spacer"></span>
          <button type="button" class="acd-cross-btn up" data-dir="up" aria-label="위">▲</button>
          <span class="acd-cross-spacer"></span>
          <button type="button" class="acd-cross-btn left" data-dir="left" aria-label="왼쪽">◀</button>
          <span class="acd-cross-center">🐾</span>
          <button type="button" class="acd-cross-btn right" data-dir="right" aria-label="오른쪽">▶</button>
          <span class="acd-cross-spacer"></span>
          <button type="button" class="acd-cross-btn down" data-dir="down" aria-label="아래">▼</button>
          <span class="acd-cross-spacer"></span>
        </div>
        <div class="acd-swipe-zone" id="acdSwipeZone">
          <div class="acd-sz-arrows">▲<br/>◀ &nbsp; ▶<br/>▼</div>
          <span>스와이프 패드</span>
        </div>
      </div>
    `;
    const swipeZone = controlEl.querySelector('#acdSwipeZone');
    let startPt = null;

    const triggerDir = (dir) => {
      if (isEnded() || !dir) return;
      if (spec.onDir) spec.onDir(dir);
      else if (game.onSwipe) game.onSwipe(dir);
    };

    controlEl.querySelectorAll('.acd-cross-btn').forEach((btn) => {
      addEvt(btn, 'pointerdown', (e) => {
        if (isEnded()) return;
        e.preventDefault();
        btn.classList.add('pressed');
        triggerDir(btn.dataset.dir);
      }, { passive: false });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => {
        addEvt(btn, ev, () => btn.classList.remove('pressed'));
      });
    });

    addEvt(swipeZone, 'pointerdown', (e) => {
      if (isEnded()) return;
      e.preventDefault();
      try { swipeZone.setPointerCapture(e.pointerId); } catch (_) {}
      swipeZone.classList.add('active');
      startPt = { x: e.clientX, y: e.clientY, fired: false };
    }, { passive: false });

    addEvt(swipeZone, 'pointermove', (e) => {
      if (!startPt || startPt.fired || isEnded()) return;
      const dx = e.clientX - startPt.x;
      const dy = e.clientY - startPt.y;
      if (Math.hypot(dx, dy) >= 18) {
        startPt.fired = true;
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        triggerDir(dir);
      }
    }, { passive: false });

    const endSwipe = () => {
      startPt = null;
      swipeZone.classList.remove('active');
    };
    addEvt(swipeZone, 'pointerup', endSwipe);
    addEvt(swipeZone, 'pointercancel', endSwipe);

    return { tick() {}, destroy() { cleanups.forEach(fn => fn()); } };
  }

  // 6) 2차원 비례 매핑 스마트 트랙패드 (snack_slice, jelly_popper, match_tap)
  if (spec.mode === 'trackpad') {
    controlEl.innerHTML = `
      <div class="acd-shell acd-trackpad" id="acdTrackpad">
        <div class="acd-tp-grid"></div>
        <span class="acd-tp-label">${spec.label || '여기를 터치·드래그하여 조종하세요'}</span>
        <div class="acd-tp-dot" id="acdTpDot"></div>
      </div>
    `;
    const pad = controlEl.querySelector('#acdTrackpad');
    const dot = controlEl.querySelector('#acdTpDot');
    const area = spec.area || { x: 14, y: 24, w: CW - 28, h: CH - 44 };
    let active = false;
    let lastPt = { x: area.x + area.w / 2, y: area.y + area.h / 2 };

    const mapPt = (e) => {
      const rect = pad.getBoundingClientRect();
      const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / (rect.width || 1)));
      const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / (rect.height || 1)));
      if (dot) {
        dot.style.left = `${rx * 100}%`;
        dot.style.top = `${ry * 100}%`;
        dot.classList.add('show');
      }
      return {
        x: area.x + rx * area.w,
        y: area.y + ry * area.h
      };
    };

    addEvt(pad, 'pointerdown', (e) => {
      if (isEnded()) return;
      e.preventDefault();
      active = true;
      try { pad.setPointerCapture(e.pointerId); } catch (_) {}
      const p = mapPt(e);
      lastPt = p;
      env.pointer.down = true;
      env.pointer.x = p.x;
      env.pointer.y = p.y;
      if (spec.onPadDown) spec.onPadDown(p.x, p.y);
    }, { passive: false });

    addEvt(pad, 'pointermove', (e) => {
      if (!active || isEnded()) return;
      e.preventDefault();
      const p = mapPt(e);
      const dx = p.x - lastPt.x;
      const dy = p.y - lastPt.y;
      lastPt = p;
      env.pointer.x = p.x;
      env.pointer.y = p.y;
      if (spec.onPadMove) spec.onPadMove(p.x, p.y, dx, dy);
    }, { passive: false });

    const finishPad = (e) => {
      if (!active) return;
      active = false;
      env.pointer.down = false;
      if (dot) dot.classList.remove('show');
      if (!isEnded() && spec.onPadUp) {
        spec.onPadUp(lastPt.x, lastPt.y);
      }
    };
    addEvt(pad, 'pointerup', finishPad);
    addEvt(pad, 'pointercancel', finishPad);

    return { tick() {}, destroy() { cleanups.forEach(fn => fn()); } };
  }

  // 7) 동적 버튼 그리드 패드 (connect_four, find_cup, melody_simon, color_reflex, mouse_tap, memory_flip)
  if (spec.mode === 'buttons') {
    let lastSig = '';

    const renderButtons = () => {
      const state = spec.getState ? spec.getState() : { cols: spec.cols || 4, buttons: spec.buttons || [] };
      const sig = JSON.stringify(state);
      if (sig === lastSig) return;
      lastSig = sig;

      const cols = state.cols || 4;
      const total = state.buttons?.length || 0;
      const rows = Math.max(1, Math.ceil(total / cols));
      const sizeClass = rows >= 4 ? 'rows-4' : (rows === 3 ? 'rows-3' : (rows === 2 ? 'rows-2' : 'rows-1'));
      controlEl.innerHTML = `
        <div class="acd-shell acd-btn-grid ${sizeClass}" style="--acd-cols:${cols}">
          ${(state.buttons || []).map((b, idx) => `
            <button type="button"
                    class="acd-cell-btn ${b.lit ? 'lit' : ''} ${b.done ? 'done' : ''} ${b.disabled ? 'disabled' : ''}"
                    data-btn-id="${b.id ?? idx}"
                    style="${b.bg ? `--btn-bg:${b.bg};` : ''}${b.fg ? `--btn-fg:${b.fg};` : ''}${b.dark ? `--btn-dark:${b.dark};` : ''}"
                    ${b.disabled ? 'disabled' : ''}>
              ${b.sub ? `<small>${b.sub}</small>` : ''}
              <strong>${b.label ?? (idx + 1)}</strong>
            </button>
          `).join('')}
        </div>
      `;
    };

    renderButtons();

    addEvt(controlEl, 'pointerdown', (e) => {
      if (isEnded()) return;
      const btn = e.target.closest('.acd-cell-btn');
      if (!btn || btn.disabled) return;
      e.preventDefault();
      btn.classList.add('pressed');
      setTimeout(() => btn.classList.remove('pressed'), 120);
      const rawId = btn.dataset.btnId;
      const parsedId = /^\d+$/.test(rawId) ? Number(rawId) : rawId;
      if (spec.onButton) spec.onButton(parsedId);
    }, { passive: false });

    return {
      tick() { renderButtons(); },
      destroy() { cleanups.forEach(fn => fn()); }
    };
  }

  return { tick() {}, destroy() {} };
}

// 런타임 싱글톤 관리
let activeSession = null;

export function stopArcadeGame() {
  if (activeSession) {
    activeSession.destroy();
    activeSession = null;
  }
}

// v140: 현재 실행 중인 미니게임 세션 (일시정지·스냅샷 훅) — 없으면 null
export function getArcadeSession() {
  return activeSession;
}

export function finishArcadeGame(reason = '게임을 마치고 현재 점수를 정산했어요!') {
  if (activeSession && activeSession.finish) {
    activeSession.finish(reason);
  }
}

// v140: restore 를 넘기면 저장된 스냅샷(점수 + 게임 전체 상태)에서 그대로 이어서 시작한다.
//       { score, state } 형태이며 state 가 없으면 체크포인트(점수만) 복원으로 동작한다.
export function startArcadeGame({ canvas, controlEl, gameId, catId, onScore, onGameOver, restore = null }) {
  stopArcadeGame();
  if (!canvas) return;

  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  canvas.width = CW * dpr;
  canvas.height = CH * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const catImg = getSprite(getCatImgPath(catId || 'mochi'));
  const fx = [];
  const rings = [];
  const popups = [];
  let score = 0;
  let ended = false;
  let destroyed = false;
  let paused = false;        // v140: 일시정지 — rAF 루프·입력·타이머를 멈춘다
  let elapsed = 0;           // v140: 실제 플레이 누적 시간(초) — 0점 새 판 저장 방지용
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

  const game = createActionGame(gameId, env)
    || createPuzzleGame(gameId, env)
    || (gameId === 'spot_diff' ? createSpotDiffGame(env) : null);
  if (!game) return;

  // v140: 저장해 둔 판 이어하기 — 점수를 먼저 복원한 뒤(난이도 계산에 쓰임) 게임 내부 상태를 되돌린다
  if (restore && Number.isFinite(Number(restore.score))) {
    score = Math.max(0, Math.floor(Number(restore.score)));
  }
  if (restore && restore.state && typeof game.restore === 'function') {
    try {
      game.restore(restore.state);
    } catch (e) {
      if (typeof console !== 'undefined' && console.warn) console.warn('[arcade] restore failed', gameId, e && e.message);
    }
  }
  if (onScore) onScore(score);

  const deckController = mountBottomControlDeck(
    controlEl || document.getElementById('arcadeControlDeck'),
    game.controls,
    env,
    game,
    () => ended || destroyed || paused
  );

  // 캔버스 직접 터치도 보조 호환 유지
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
    if (ended || paused) return;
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
    if (ended || paused) return;
    const p = toCanvasPt(e);
    const dx = p.x - env.pointer.x;
    const dy = p.y - env.pointer.y;
    env.pointer.x = p.x;
    env.pointer.y = p.y;
    if (game.onMove) game.onMove(p.x, p.y, dx, dy, env.pointer.down);
  };

  const handleUp = (e) => {
    if (ended || paused) return;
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
    if (ended || paused || !game.onKey) return;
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
    if (ended || paused) return;
    const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    if (deckController && deckController.tick) deckController.tick(dt);

    ctx.clearRect(0, 0, CW, CH);
    game.update(dt);
    if (destroyed) return;

    ctx.save();
    if (shakeMag > 0.2) {
      const sx = (Math.random() - 0.5) * shakeMag * 2;
      const sy = (Math.random() - 0.5) * shakeMag * 2;
      ctx.translate(sx, sy);
      shakeMag = Math.max(0, shakeMag - dt * 28);
    }

    game.draw(ctx);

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
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5.5;
      ctx.strokeText(pp.text, 0, 0);
      ctx.strokeStyle = OUTLINE_INK;
      ctx.lineWidth = 2.6;
      ctx.strokeText(pp.text, 0, 0);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();

    if (flashAlpha > 0.01) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, CW, CH);
      ctx.globalAlpha = 1;
      flashAlpha = Math.max(0, flashAlpha - dt * 1.4);
    }

    const vig = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.42, CW / 2, CH / 2, CH * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(62, 38, 22, 0.10)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, CW, CH);

    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);

  // v140: 일시정지 — 루프를 멈추고(cancelAnimationFrame) 입력을 막는다. 게임 내부 상태는 그대로 유지된다.
  function pause() {
    if (ended || destroyed || paused) return false;
    paused = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    env.pointer.down = false; // 누르고 있던 조작이 풀린 상태로 멈춘다
    return true;
  }

  function resume() {
    if (ended || destroyed || !paused) return false;
    paused = false;
    lastTime = performance.now(); // 멈춰 있던 시간만큼 dt 가 튀지 않게
    rafId = requestAnimationFrame(loop);
    return true;
  }

  // v140: 직렬화 가능한 스냅샷 — 게임별 snapshot() 이 없으면 체크포인트(점수)만 남긴다
  function buildSnapshot() {
    if (typeof game.snapshot !== 'function') {
      return { score, elapsed, gameState: null, checkpoint: true };
    }
    let st = null;
    try {
      st = game.snapshot();
    } catch (e) {
      st = null;
    }
    const ok = st && typeof st === 'object';
    return { score, elapsed, gameState: ok ? st : null, checkpoint: !ok };
  }

  activeSession = {
    gameId,
    finish(reason) {
      env.gameOver(reason);
    },
    pause,
    resume,
    isPaused: () => paused,
    isEnded: () => ended || destroyed,
    getScore: () => score,
    getElapsed: () => elapsed,
    snapshot: buildSnapshot,
    destroy() {
      destroyed = true;
      ended = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (gameOverTimer) {
        clearTimeout(gameOverTimer);
        gameOverTimer = null;
      }
      if (deckController && deckController.destroy) deckController.destroy();
      canvas.removeEventListener('pointerdown', handleDown);
      canvas.removeEventListener('pointermove', handleMove);
      canvas.removeEventListener('pointerup', handleUp);
      canvas.removeEventListener('pointercancel', handleUp);
      window.removeEventListener('keydown', handleKey);
    }
  };
}
