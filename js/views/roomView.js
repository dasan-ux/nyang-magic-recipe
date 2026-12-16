// 냥이네 마법의 레시피 - 하우스 뷰 (층별 독립 인테리어 & 스튜디오 감성 UI)

import {
  CATS, SNACKS, HOUSE_FLOORS, FURNITURE_CATEGORIES, FURNITURE,
  DAILY_QUESTS, DAILY_MILESTONES,
  getIncomePerSec, getDailyHiddenProgress, getTodayGuest, getCatDisplayName,
  getEquippedForFloor, formatNum
} from '../data.js';
import { getTodayKey } from '../art/hiddenStages.js';
import { renderCatSVG } from '../art/cats.js';
import { renderRoomSVG, getTimePeriod, getTimeLabel } from '../art/room.js';
import { icon } from '../art/icons.js';
import { canFulfillOrder } from './mergeView.js';

export function renderRoomView(ctx) {
  const {
    state, activeFloor, happyCats, speechBubble,
    allPetCooldown, showSnacks, showDecorPanel, activeDecorCat
  } = ctx;

  const period = getTimePeriod(state.settings.timeOverride);
  const income = getIncomePerSec(state);
  const nickname = state.settings.nickname || '엄마';

  const unlockedFloors = state.unlockedFloors || ['kitchen'];
  const currentFloorObj = HOUSE_FLOORS.find(f => f.id === activeFloor) || HOUSE_FLOORS[0];
  const isFloorUnlocked = unlockedFloors.includes(currentFloorObj.id);
  const floorEquipped = getEquippedForFloor(state, activeFloor);
  const readyOrdersCount = state.orders.filter(o => canFulfillOrder(state.mergeBoard, o)).length;

  const dailyClaimed = state.daily?.claimedQuests || [];
  const dailyDoneCount = DAILY_QUESTS.filter(q => q.getVal(state) >= q.target).length;
  const hiddenProg = getDailyHiddenProgress(state);
  const dailyReadyClaim = DAILY_QUESTS.filter(q => q.getVal(state) >= q.target && !dailyClaimed.includes(q.id)).length
    + DAILY_MILESTONES.filter(ms => dailyClaimed.length >= ms.need && !(state.daily?.claimedMilestones || []).includes(ms.id)).length
    + (hiddenProg.ready ? 1 : 0);
  const dailyPct = Math.round((dailyDoneCount / DAILY_QUESTS.length) * 100);

  const dateKey = state.daily?.dateKey || getTodayKey();
  const guest = getTodayGuest(dateKey);
  const guestCat = CATS.find(c => c.id === guest.catId) || CATS[0];
  const guestName = getCatDisplayName(guestCat, state);
  const guestDone = !!state.daily?.guestClaimed;
  const hasGuestItem = (state.mergeBoard || []).includes(guest.item);

  const guestHtml = `
    <div class="daily-guest-card ${guestDone ? 'done' : (hasGuestItem ? 'ready' : '')}">
      <div class="dg-avatar">${renderCatSVG(guestCat.id, { mood: guestDone || hasGuestItem ? 'happy' : 'idle', costume: state.catCostumes?.[guestCat.id] || 'none' })}</div>
      <div class="dg-body">
        <div class="dg-tag">오늘의 손님 · <strong>${guestName}</strong></div>
        <div class="dg-item-row">
          <img src="./assets/items/${guest.item}.png" alt="${guest.itemName}" class="dg-item-img" />
          <strong class="dg-item-name">${guest.itemName}</strong>
          <span class="dg-rew-chip">${icon('star')}+${guest.rewardStars} · ${icon('paw')}+${guest.rewardJelly}</span>
        </div>
      </div>
      <div class="dg-action">
        ${guestDone
          ? `<span class="dg-done-badge">${icon('check')} 완료</span>`
          : (hasGuestItem
              ? `<button type="button" class="mini-btn adopt pulse-btn" data-action="deliver-daily-guest">선물하기</button>`
              : `<button type="button" class="mini-btn outline" data-action="goto-tab" data-tab="merge">요리하기</button>`)
        }
      </div>
    </div>
  `;

  const floorTabsHtml = `
    <div class="floor-tabs">
      ${HOUSE_FLOORS.map(f => {
        const unlocked = unlockedFloors.includes(f.id);
        const isActive = activeFloor === f.id;
        return `
          <button type="button" class="floor-tab ${isActive ? 'active' : ''} ${unlocked ? '' : 'locked'}"
                  data-action="select-floor" data-floor="${f.id}">
            <span class="ft-label">${f.shortName}</span>
            ${unlocked ? '' : `<span class="floor-lock-star">${icon('lock')}${f.unlockStars}</span>`}
          </button>
        `;
      }).join('')}
    </div>
  `;

  const bubbleHtml = speechBubble ? `
    <div class="speech-bubble" style="left:${Math.min(78, Math.max(22, speechBubble.xPct))}%; top:${Math.max(12, speechBubble.yPct - 24)}%;">
      <span class="speech-name">${speechBubble.name}</span>
      <span>${speechBubble.text.replace(/주인님/g, nickname)}</span>
    </div>
  ` : '';

  const lockedOverlayHtml = !isFloorUnlocked ? `
    <div class="floor-unlock-overlay">
      <div class="floor-unlock-card">
        <div class="floor-unlock-ico">${icon('lock')}</div>
        <h3>${currentFloorObj.name}</h3>
        <div class="floor-unlock-bonus">초당 젤리 +2.0/s · 새 고양이 해금</div>
        <button type="button" class="modal-primary-btn ${state.stars >= currentFloorObj.unlockStars ? '' : 'disabled'}"
                data-action="unlock-floor" data-floor="${currentFloorObj.id}">
          ${icon('star')} ${currentFloorObj.unlockStars} 확장하기
        </button>
      </div>
    </div>
  ` : '';

  const decorPanelHtml = showDecorPanel ? (() => {
    const catItems = FURNITURE.filter(f => f.category === activeDecorCat);
    const ownedInCat = catItems.filter(f => state.ownedFurniture.includes(f.id)).length;
    return `
      <div class="card decor-inline-panel">
        <div class="snack-drawer-header">
          <span>${icon('decor')} <strong>${currentFloorObj.shortName}</strong> 인테리어 <small>${state.ownedFurniture.length}/${FURNITURE.length}</small></span>
          <button type="button" class="icon-close-btn" data-action="toggle-decor" aria-label="닫기">${icon('close')}</button>
        </div>
        <div class="cat-pills-scroll" role="tablist">
          ${FURNITURE_CATEGORIES.map(c => `
            <button type="button" class="cat-pill ${activeDecorCat === c.id ? 'active' : ''}" data-action="select-decor-cat" data-cat="${c.id}">
              ${c.label}
            </button>
          `).join('')}
        </div>
        <div class="decor-cat-summary">
          <span>${currentFloorObj.shortName} 전용 배치 · 보유 ${ownedInCat} / ${catItems.length}종</span>
        </div>
        <div class="decor-grid">
          ${catItems.map(item => {
            const isOwned = state.ownedFurniture.includes(item.id);
            const isEquipped = floorEquipped[item.category] === item.id;
            const isHiddenLocked = item.isHidden && !isOwned;
            const canBuy = !isHiddenLocked && state.jelly >= item.cost;

            let btnHtml = '';
            if (isEquipped) btnHtml = `<button type="button" class="decor-btn equipped" disabled>배치중</button>`;
            else if (isOwned) btnHtml = `<button type="button" class="decor-btn equip" data-action="equip-furn" data-furn-id="${item.id}">배치</button>`;
            else if (isHiddenLocked) btnHtml = `<button type="button" class="decor-btn hidden-lock" data-action="hidden-item-hint">히든 전설</button>`;
            else btnHtml = `<button type="button" class="decor-btn buy ${canBuy ? '' : 'disabled'}" data-action="buy-furn" data-furn-id="${item.id}">${icon('paw')} ${formatNum(item.cost)}</button>`;

            return `
              <div class="decor-card compact ${isEquipped ? 'is-equipped' : ''} ${item.isHidden ? 'is-legendary' : ''}">
                <div class="decor-swatch big" style="background:${item.previewColor}">
                  <span class="decor-swatch-icon">${item.icon || '✦'}</span>
                  ${item.isHidden ? '<span class="legendary-mini-tag">전설</span>' : ''}
                </div>
                <div class="decor-body">
                  <div class="decor-name">${isHiddenLocked ? '???' : item.name}</div>
                  <div class="decor-bonus">${item.jellyPerSec > 0 ? `+${(item.jellyPerSec * 0.65).toFixed(1)}/s` : '기본 테마'}</div>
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
        <span>${icon('fish')} 간식 챙겨주기 <small>포만감 100% 회복</small></span>
        <button type="button" class="icon-close-btn" data-action="toggle-snacks" aria-label="닫기">${icon('close')}</button>
      </div>
      <div class="snack-grid">
        ${SNACKS.map(sn => {
          const canAfford = state.jelly >= sn.cost;
          return `
            <button type="button" class="snack-card ${canAfford ? '' : 'disabled'}" data-action="give-snack" data-snack-id="${sn.id}">
              <div class="snack-emoji">${sn.icon}</div>
              <div class="snack-name">${sn.name}</div>
              <div class="snack-desc">EXP +${sn.exp} · ♥+${sn.hearts}</div>
              <div class="snack-cost">${icon('paw')} ${formatNum(sn.cost)}</div>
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
          <span class="pill-badge rate-badge">${icon('paw')} +${income}/s</span>
          <span class="pill-badge heart-badge">${icon('heart')} ${formatNum(state.hearts || 0)}</span>
        </div>

        <div class="room-canvas-wrap" id="roomCanvasWrap">
          ${renderRoomSVG(state, happyCats, activeFloor)}
          ${bubbleHtml}
          ${lockedOverlayHtml}
          <div class="particle-layer" id="particleLayer"></div>
        </div>
      </div>

      <div class="quick-actions">
        <button type="button" class="action-pill tone-rose ${allPetCooldown > 0 ? 'cooldown' : ''}" data-action="pet-all">
          <span class="act-ico">${icon('heart')}</span>
          <span class="act-txt">${allPetCooldown > 0 ? `${allPetCooldown}s` : '쓰담'}</span>
        </button>
        <button type="button" class="action-pill tone-amber ${showSnacks ? 'active' : ''}" data-action="toggle-snacks">
          <span class="act-ico">${icon('fish')}</span>
          <span class="act-txt">간식</span>
        </button>
        <button type="button" class="action-pill tone-violet ${showDecorPanel ? 'active' : ''}" data-action="toggle-decor">
          <span class="act-ico">${icon('decor')}</span>
          <span class="act-txt">꾸미기</span>
        </button>
        <button type="button" class="action-pill tone-mint" data-action="goto-tab" data-tab="merge">
          <span class="act-ico">${icon('pot')}</span>
          <span class="act-txt">요리${readyOrdersCount > 0 ? ` · ${readyOrdersCount}` : ''}</span>
        </button>
      </div>

      ${snacksDrawer}
      ${decorPanelHtml}

      ${guestHtml}

      <button type="button" class="daily-shortcut-card ${dailyReadyClaim > 0 ? 'has-reward' : ''}" data-action="open-daily-quests">
        <div class="dsc-left">
          <div class="dsc-ico">${hiddenProg.ready || dailyReadyClaim > 0 ? icon('gift') : icon('mission')}</div>
          <div class="dsc-info">
            <div class="dsc-title">
              <strong>${hiddenProg.ready ? '히든 전설 보물 오픈!' : '오늘의 미션'}</strong>
              <span class="dsc-count">${dailyDoneCount}/${DAILY_QUESTS.length}</span>
              ${state.stats?.dailyStreak > 0 ? `<span class="streak-pill">${state.stats.dailyStreak}일 연속</span>` : ''}
            </div>
            <div class="dsc-bar-bg">
              <div class="dsc-bar-fill" style="width:${dailyPct}%"></div>
            </div>
          </div>
        </div>
        <span class="dsc-cta">${hiddenProg.ready ? '보상 받기' : (dailyReadyClaim > 0 ? `보상 ${dailyReadyClaim}` : '보기')}</span>
      </button>
    </section>
  `;
}
