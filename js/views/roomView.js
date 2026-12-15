// 냥이네 마법의 레시피 - 3층 셰어하우스 & 126종 실시간 꾸미기 뷰

import {
  CATS, SNACKS, HOUSE_FLOORS, FURNITURE_CATEGORIES, FURNITURE,
  DAILY_QUESTS, DAILY_MILESTONES,
  getIncomePerSec, getDailyHiddenProgress, getTodayGuest, formatNum
} from '../data.js';
import { getTodayKey } from '../art/hiddenStages.js';
import { renderCatSVG } from '../art/cats.js';
import { renderRoomSVG, getTimePeriod, getTimeLabel } from '../art/room.js';
import { canFulfillOrder } from './mergeView.js';

const WARM_MESSAGES = [
  '두 아이 돌보느라 오늘도 애썼어요. 마법 스프 한 그릇으로 쉬어가요 🍲💛',
  '좌우로 스와이프하면 탭을 부드럽게 넘길 수 있어요! 한 손으로 편하게 즐겨요 🌿',
  '오늘의 그림찾기(6판)와 일일 미션(6개)을 모두 깨면 전설 히든 아이템이 열려요 💎',
  '고양이 옷장 102종 · 하우스 가구 126종! 마음에 드는 스타일로 천천히 꾸며보세요 🎀',
  '매일 자정마다 새로운 중급 숨은그림·틀린그림 문제가 찾아와요 🔍✨'
];

export function renderRoomView(ctx) {
  const {
    state, activeFloor, happyCats, speechBubble,
    allPetCooldown, showSnacks, showDecorPanel, activeDecorCat
  } = ctx;

  const period = getTimePeriod(state.settings.timeOverride);
  const income = getIncomePerSec(state);
  const nickname = state.settings.nickname || '엄마';
  const dayIdx = Math.floor(Date.now() / (1000 * 60 * 30)) % WARM_MESSAGES.length;
  const warmMsg = WARM_MESSAGES[dayIdx].replace(/엄마/g, nickname);

  const unlockedFloors = state.unlockedFloors || ['kitchen'];
  const currentFloorObj = HOUSE_FLOORS.find(f => f.id === activeFloor) || HOUSE_FLOORS[0];
  const isFloorUnlocked = unlockedFloors.includes(currentFloorObj.id);
  const readyOrdersCount = state.orders.filter(o => canFulfillOrder(state.mergeBoard, o)).length;

  // 일일 퀘스트 & 히든 보물 진행 요약
  const dailyClaimed = state.daily?.claimedQuests || [];
  const dailyDoneCount = DAILY_QUESTS.filter(q => q.getVal(state) >= q.target).length;
  const hiddenProg = getDailyHiddenProgress(state);
  const dailyReadyClaim = DAILY_QUESTS.filter(q => q.getVal(state) >= q.target && !dailyClaimed.includes(q.id)).length
    + DAILY_MILESTONES.filter(ms => dailyClaimed.length >= ms.need && !(state.daily?.claimedMilestones || []).includes(ms.id)).length
    + (hiddenProg.ready ? 1 : 0);
  const dailyPct = Math.round((dailyDoneCount / DAILY_QUESTS.length) * 100);

  // 오늘의 손님 (데일리 특별 미션)
  const dateKey = state.daily?.dateKey || getTodayKey();
  const guest = getTodayGuest(dateKey);
  const guestCat = CATS.find(c => c.id === guest.catId) || CATS[0];
  const guestDone = !!state.daily?.guestClaimed;
  const hasGuestItem = (state.mergeBoard || []).includes(guest.item);
  const guestHtml = `
    <div class="daily-guest-card ${guestDone ? 'done' : (hasGuestItem ? 'ready' : '')}">
      <div class="dg-avatar">${renderCatSVG(guestCat.id, { mood: guestDone || hasGuestItem ? 'happy' : 'idle', costume: state.catCostumes?.[guestCat.id] || 'none' })}</div>
      <div class="dg-body">
        <div class="dg-tag">💌 오늘의 손님 · ${guestCat.name}</div>
        <div class="dg-msg">${guest.msg}</div>
        <div class="dg-rew">보상: ⭐+${guest.rewardStars} · 🐾+${guest.rewardJelly}</div>
      </div>
      <div class="dg-action">
        ${guestDone
          ? `<span class="dg-done-badge">✓ 완료</span>`
          : (hasGuestItem
              ? `<button type="button" class="mini-btn adopt pulse-btn" data-action="deliver-daily-guest">선물하기</button>`
              : `<button type="button" class="mini-btn outline" data-action="goto-tab" data-tab="merge">만들기 →</button>`)
        }
      </div>
    </div>
  `;

  // 3층 셰어하우스 탭
  const floorTabsHtml = `
    <div class="floor-tabs">
      ${HOUSE_FLOORS.map(f => {
        const unlocked = unlockedFloors.includes(f.id);
        const isActive = activeFloor === f.id;
        return `
          <button type="button" class="floor-tab ${isActive ? 'active' : ''} ${unlocked ? '' : 'locked'}"
                  data-action="select-floor" data-floor="${f.id}">
            <span>${f.icon} ${f.shortName}</span>
            ${unlocked ? '' : `<span class="floor-lock-star">🔒⭐${f.unlockStars}</span>`}
          </button>
        `;
      }).join('')}
    </div>
  `;

  const bubbleHtml = speechBubble ? `
    <div class="speech-bubble" style="left:${Math.min(78, Math.max(22, speechBubble.xPct))}%; top:${Math.max(12, speechBubble.yPct - 24)}%;">
      <span class="speech-name">${speechBubble.name}</span>
      <span>${speechBubble.text.replace(/엄마/g, nickname)}</span>
    </div>
  ` : '';

  // 잠긴 층일 때 확장 오버레이
  const lockedOverlayHtml = !isFloorUnlocked ? `
    <div class="floor-unlock-overlay">
      <div class="floor-unlock-card">
        <div class="floor-unlock-ico">${currentFloorObj.icon}</div>
        <h3>${currentFloorObj.name}</h3>
        <p>${currentFloorObj.desc}</p>
        <div class="floor-unlock-bonus">해금 시 방치 수익 🐾 +3.0/초 추가!</div>
        <button type="button" class="modal-primary-btn ${state.stars >= currentFloorObj.unlockStars ? '' : 'disabled'}"
                data-action="unlock-floor" data-floor="${currentFloorObj.id}">
          ⭐ ${currentFloorObj.unlockStars} 소망 별로 확장하기
        </button>
      </div>
    </div>
  ` : '';

  // 실시간 방 꾸미기 패널 (126종)
  const decorPanelHtml = showDecorPanel ? (() => {
    const catItems = FURNITURE.filter(f => f.category === activeDecorCat);
    const ownedInCat = catItems.filter(f => state.ownedFurniture.includes(f.id)).length;
    return `
      <div class="card decor-inline-panel">
        <div class="snack-drawer-header">
          <span>🎀 하우스 인테리어 (${state.ownedFurniture.length}/${FURNITURE.length}종)</span>
          <button type="button" class="icon-close-btn" data-action="toggle-decor" aria-label="닫기">✕</button>
        </div>
        <div class="cat-pills-scroll" role="tablist">
          ${FURNITURE_CATEGORIES.map(c => `
            <button type="button" class="cat-pill ${activeDecorCat === c.id ? 'active' : ''}" data-action="select-decor-cat" data-cat="${c.id}">
              <span>${c.icon}</span> ${c.label}
            </button>
          `).join('')}
        </div>
        <div class="decor-cat-summary">
          이 카테고리 보유: <strong>${ownedInCat} / ${catItems.length}종</strong>
        </div>
        <div class="decor-grid">
          ${catItems.map(item => {
            const isOwned = state.ownedFurniture.includes(item.id);
            const isEquipped = state.equipped[item.category] === item.id;
            const isHiddenLocked = item.isHidden && !isOwned;
            const canBuy = !isHiddenLocked && state.jelly >= item.cost;

            let btnHtml = '';
            if (isEquipped) btnHtml = `<button type="button" class="decor-btn equipped" disabled>✓ 배치 중</button>`;
            else if (isOwned) btnHtml = `<button type="button" class="decor-btn equip" data-action="equip-furn" data-furn-id="${item.id}">배치하기</button>`;
            else if (isHiddenLocked) btnHtml = `<button type="button" class="decor-btn hidden-lock" data-action="hidden-item-hint">💎 히든 전용</button>`;
            else btnHtml = `<button type="button" class="decor-btn buy ${canBuy ? '' : 'disabled'}" data-action="buy-furn" data-furn-id="${item.id}">🐾 ${formatNum(item.cost)} 구매</button>`;

            return `
              <div class="decor-card ${isEquipped ? 'is-equipped' : ''} ${item.isHidden ? 'is-legendary' : ''}">
                <div class="decor-swatch" style="background:${item.previewColor}">
                  <span class="decor-swatch-icon">${item.icon || '✨'}</span>
                  ${item.isHidden ? '<span class="legendary-mini-tag">히든</span>' : ''}
                </div>
                <div class="decor-body">
                  <div class="decor-name">${isHiddenLocked ? '??? (히든 가구)' : item.name}</div>
                  <div class="decor-desc">${isHiddenLocked ? '오늘의 그림찾기+일일미션 올클리어로 해금!' : item.desc}</div>
                  <div class="decor-bonus">${item.jellyPerSec > 0 ? `🐾 +${item.jellyPerSec}/초` : '기본 아이템'}</div>
                </div>
                <div class="decor-foot">${btnHtml}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  })() : '';

  const snacksDrawer = showSnacks ? `
    <div class="snack-drawer card">
      <div class="snack-drawer-header">
        <span>🍬 고양이들에게 간식 선물하기</span>
        <button type="button" class="icon-close-btn" data-action="toggle-snacks" aria-label="닫기">✕</button>
      </div>
      <div class="snack-grid">
        ${SNACKS.map(sn => {
          const canAfford = state.jelly >= sn.cost;
          return `
            <button type="button" class="snack-card ${canAfford ? '' : 'disabled'}" data-action="give-snack" data-snack-id="${sn.id}">
              <div class="snack-emoji">${sn.icon}</div>
              <div class="snack-name">${sn.name}</div>
              <div class="snack-desc">친밀도 +${sn.exp} · ❤️+${sn.hearts}</div>
              <div class="snack-cost">🐾 ${formatNum(sn.cost)}</div>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  ` : '';

  return `
    <section class="view-room">
      ${floorTabsHtml}

      <div class="room-stage-card">
        <div class="room-overlay-top">
          <span class="pill-badge time-badge">${getTimeLabel(period)}</span>
          <span class="pill-badge rate-badge">🐾 +${income}/초</span>
          <span class="pill-badge noad-badge">❤️ ${formatNum(state.hearts || 0)}</span>
        </div>

        <div class="room-canvas-wrap" id="roomCanvasWrap">
          ${renderRoomSVG(state, happyCats, activeFloor)}
          ${bubbleHtml}
          ${lockedOverlayHtml}
          <div class="particle-layer" id="particleLayer"></div>
        </div>

        <div class="room-hint-strip">
          ${activeFloor === 'kitchen'
            ? `🍲 가운데 <strong>마법 가마솥</strong>을 눌러 요리하거나 고양이를 쓰다듬어 보세요! (${state.ownedCats.length}/${CATS.length})`
            : `👆 고양이를 톡톡 쓰다듬어 주세요! · ${currentFloorObj.name}`}
        </div>
      </div>

      <div class="quick-actions four">
        <button type="button" class="action-pill primary ${allPetCooldown > 0 ? 'cooldown' : ''}" data-action="pet-all">
          <span class="act-ico">💕</span>
          <span class="act-txt">${allPetCooldown > 0 ? `${allPetCooldown}초` : '모두 쓰담'}</span>
        </button>
        <button type="button" class="action-pill secondary ${showSnacks ? 'active' : ''}" data-action="toggle-snacks">
          <span class="act-ico">🐟</span>
          <span class="act-txt">간식 주기</span>
        </button>
        <button type="button" class="action-pill lilac ${showDecorPanel ? 'active' : ''}" data-action="toggle-decor">
          <span class="act-ico">🎀</span>
          <span class="act-txt">방 꾸미기</span>
        </button>
        <button type="button" class="action-pill accent" data-action="goto-tab" data-tab="merge">
          <span class="act-ico">🍲</span>
          <span class="act-txt">마법요리${readyOrdersCount > 0 ? ` (${readyOrdersCount})` : ''}</span>
        </button>
      </div>

      ${snacksDrawer}
      ${decorPanelHtml}

      ${guestHtml}

      <!-- 오늘의 일일 미션 & 히든 보물 바로가기 -->
      <button type="button" class="daily-shortcut-card ${dailyReadyClaim > 0 ? 'has-reward' : ''}" data-action="open-daily-quests">
        <div class="dsc-left">
          <div class="dsc-ico">${hiddenProg.ready ? '💎' : (dailyReadyClaim > 0 ? '🎁' : '📋')}</div>
          <div class="dsc-info">
            <div class="dsc-title">
              <strong>${hiddenProg.ready ? '✨ 히든 전설 상자 오픈 가능!' : '오늘의 일일 미션'}</strong>
              <span class="dsc-count">${dailyDoneCount}/${DAILY_QUESTS.length}</span>
              ${state.stats?.dailyStreak > 0 ? `<span class="streak-pill">🔥 ${state.stats.dailyStreak}일</span>` : ''}
            </div>
            <div class="dsc-bar-bg">
              <div class="dsc-bar-fill" style="width:${dailyPct}%"></div>
            </div>
          </div>
        </div>
        <span class="dsc-cta">${hiddenProg.ready ? '히든 열기!' : (dailyReadyClaim > 0 ? `보상 ${dailyReadyClaim}개` : '보기 →')}</span>
      </button>

      <div class="warm-note-card">
        <div class="warm-note-icon">💌</div>
        <div class="warm-note-text">${warmMsg}</div>
      </div>
    </section>
  `;
}
