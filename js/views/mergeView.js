// 냥이네 마법의 레시피 - 5x5 마법요리 머지 보드 (Phase 4: 손맛 연출 · 짝 반짝임 · 친밀도 최대 에너지 표시)

import {
  CATS, MERGE_CHAINS,
  getMergeItemMeta, getMaxEnergy, getCatAffinityEnergyBonus,
  getCatDisplayName, getOrderComboMult, getTodayGuest
} from '../data.js';
import { getEnergyRecoverIntervalSec } from '../storage.js';
import { getTodayKey } from '../art/hiddenStages.js';
import { renderCatSVG } from '../art/cats.js';
import { icon } from '../art/icons.js';
// v134: 하단 요리 선반을 가마솥 모달 안 「요리 선반」 탭으로 이동
import { nicon } from '../icons.js';
import { renderDishShelf } from '../dishShelf.js';

export function canFulfillOrder(board, order) {
  const counts = {};
  for (const cell of board) {
    if (cell) counts[cell] = (counts[cell] || 0) + 1;
  }
  const need = {};
  for (const r of order.reqs) need[r] = (need[r] || 0) + 1;
  return Object.entries(need).every(([id, cnt]) => (counts[id] || 0) >= cnt);
}

export function renderMergeView(ctx) {
  const { state, selectedCell, lastMergedCell, mergeMagicNote, autoCooking } = ctx;
  const board = state.mergeBoard;
  const maxE = getMaxEnergy(state);
  const affinityBonus = getCatAffinityEnergyBonus(state);
  const recSec = getEnergyRecoverIntervalSec(state);
  const combo = state.orderCombo || 0;
  const comboMult = getOrderComboMult(combo);

  const neededSet = new Set();
  state.orders.forEach(o => o.reqs.forEach(r => neededSet.add(r)));

  // 오늘의 손님: 아직 선물 전이면 손님이 원하는 재료도 '필요한 재료'로 표시하고 컴팩트 배너를 노출
  const dateKey = state.daily?.dateKey || getTodayKey();
  const guest = getTodayGuest(dateKey);
  const guestDone = !!state.daily?.guestClaimed;
  const guestCat = CATS.find(c => c.id === guest.catId) || CATS[0];
  const guestName = getCatDisplayName(guestCat, state);
  const hasGuestItem = board.includes(guest.item);
  if (!guestDone) neededSet.add(guest.item);

  // 보드 위 합칠 수 있는 짝(2개 이상 + 최고 등급 미만) 탐색
  const itemCounts = {};
  for (const cell of board) {
    if (cell) itemCounts[cell] = (itemCounts[cell] || 0) + 1;
  }

  const selectedItem = selectedCell !== null ? board[selectedCell] : null;
  const selectedMeta = selectedItem ? getMergeItemMeta(selectedItem) : null;
  const canUpgradeSelected = selectedMeta && selectedMeta.level < selectedMeta.maxLevel;

  const ordersHtml = state.orders.map((order, orderIdx) => {
    const ready = canFulfillOrder(board, order);
    const cat = CATS.find(c => c.id === order.catId) || CATS[0];
    const dispName = getCatDisplayName(cat, state);
    const costume = (state.catCostumes && state.catCostumes[cat.id]) || 'none';

    const tempBoard = [...board];
    let haveCount = 0;
    const reqChips = order.reqs.map(reqId => {
      const meta = getMergeItemMeta(reqId);
      const foundIdx = tempBoard.indexOf(reqId);
      const hasIt = foundIdx !== -1;
      if (hasIt) {
        tempBoard[foundIdx] = null;
        haveCount++;
      }
      return `
        <span class="order-req ${hasIt ? 'have' : ''}" title="${meta?.name || ''}">
          <img src="./assets/items/${reqId}.png" alt="${meta?.name || ''}" class="order-req-img" draggable="false" />
          <span class="order-req-lv">${meta?.level || 1}${hasIt ? '✓' : ''}</span>
        </span>
      `;
    }).join('');

    return `
      <div class="order-card ${ready ? 'ready' : ''}" data-order-slot="${orderIdx}" data-order-id="${order.id}">
        <div class="order-top-row">
          <div class="order-cat-mini">
            ${renderCatSVG(cat.id, { mood: ready ? 'happy' : 'idle', costume })}
          </div>
          <div class="order-meta">
            <span class="order-wait-txt">${dispName}</span>
            <span class="order-reward">${icon('star')}+${order.rewardStars}</span>
          </div>
        </div>
        <div class="order-reqs">${reqChips}</div>
        ${ready
          ? `<button type="button" class="order-deliver-btn" data-action="deliver-order" data-order-id="${order.id}">배달하기</button>`
          : `<div class="order-status-slot">재료 ${haveCount}/${order.reqs.length}</div>`
        }
      </div>
    `;
  }).join('');

  const guestBannerHtml = guestDone ? '' : `
    <div class="merge-guest-banner ${hasGuestItem ? 'is-ready' : ''}">
      <div class="mgb-avatar">
        ${renderCatSVG(guestCat.id, { mood: hasGuestItem ? 'happy' : 'idle', costume: (state.catCostumes && state.catCostumes[guestCat.id]) || 'none' })}
      </div>
      <div class="mgb-info">
        <span class="mgb-tag">오늘의 손님 · <strong>${guestName}</strong></span>
        <span class="mgb-item">
          <img src="./assets/items/${guest.item}.png" alt="${guest.itemName}" class="mgb-item-img" draggable="false" />
          <strong class="mgb-item-name">${guest.itemName}</strong>
        </span>
      </div>
      <span class="mgb-reward">${icon('star')}+${guest.rewardStars} · ${icon('paw')}+${guest.rewardJelly}</span>
      ${hasGuestItem
        ? `<button type="button" class="mgb-deliver-btn" data-action="deliver-daily-guest">선물하기</button>`
        : `<span class="mgb-status">재료 필요</span>`}
    </div>
  `;

  const cellsHtml = board.map((itemId, idx) => {
    const meta = itemId ? getMergeItemMeta(itemId) : null;
    const isSelected = selectedCell === idx;
    const isMatchTarget = canUpgradeSelected && !isSelected && itemId === selectedItem;
    const isFresh = lastMergedCell === idx;
    const isNeeded = itemId && neededSet.has(itemId);
    const isMaxTier = meta && meta.level >= meta.maxLevel;
    const canPair = meta && !isMaxTier && itemCounts[itemId] >= 2 && selectedCell === null;
    const isAlt = (Math.floor(idx / 5) + (idx % 5)) % 2 === 1;

    return `
      <div class="merge-cell ${isAlt ? 'alt-tile' : ''} ${itemId ? 'filled' : 'empty'} ${isSelected ? 'selected' : ''} ${isMatchTarget ? 'match-glow' : ''} ${canPair ? 'can-merge-pair' : ''} ${isMaxTier ? 'is-max-tier' : ''} ${isFresh ? 'just-merged' : ''}"
           data-cell-idx="${idx}"
           style="${meta ? `--cell-tint:${meta.tint};--cell-accent:${meta.accent}` : ''}">
        ${meta ? `
          <img src="./assets/items/${itemId}.png" alt="${meta.name}" class="cell-item-img" draggable="false" />
          <span class="cell-lv lv-${meta.level}">Lv.${meta.level}</span>
          ${isNeeded ? `<span class="cell-star-mark">${icon('star')}</span>` : ''}
          ${isMaxTier ? `<span class="cell-max-spark" aria-hidden="true">✦</span>` : ''}
        ` : ''}
      </div>
    `;
  }).join('');

  let inspectorHtml = '';
  if (selectedMeta) {
    const nextItem = selectedMeta.level < selectedMeta.maxLevel
      ? MERGE_CHAINS[selectedMeta.chainId].items[selectedMeta.level]
      : null;
    const sellPrice = Math.round(5 * Math.pow(1.9, selectedMeta.level - 1));
    inspectorHtml = `
      <div class="merge-inspector active">
        <div class="insp-left">
          <img src="./assets/items/${selectedMeta.id}.png" alt="${selectedMeta.name}" class="insp-item-img" />
          <div class="insp-text">
            <div><strong>${selectedMeta.name}</strong> <span class="insp-lv">Lv.${selectedMeta.level}</span></div>
            <div class="insp-sub">${nextItem ? `합치면 → ${nextItem.name}` : '최고 등급 완성! 주문서에 배달해요'}</div>
          </div>
        </div>
        <button type="button" class="insp-sell-btn" data-action="sell-merge-cell" data-cell-idx="${selectedCell}">
          비우기 +${sellPrice}
        </button>
      </div>
    `;
  } else {
    inspectorHtml = `
      <div class="merge-inspector idle">
        <span class="insp-idle-hint">
          ${autoCooking
            ? '✨ 냥이 셰프가 주문 재료를 자동으로 생성·조합·배달하고 있어요!'
            : '재료를 탭하거나 드래그해 합쳐보세요 · 합체 시 하트·에너지 보너스 드롭!'}
        </span>
      </div>
    `;
  }

  // v134: 가마솥 모달 하위 탭 — '요리 합치기'(기존 5×5 머지 보드) | '요리 선반'(완성 요리 최대 8접시 판매)
  const subTab = ctx.mergeSubTab === 'shelf' ? 'shelf' : 'merge';
  const shelfCount = (state.dishShelf && Array.isArray(state.dishShelf.items)) ? state.dishShelf.items.length : 0;
  const subTabsHtml = `
    <div class="merge-subtabs" role="tablist" aria-label="마법의 가마솥 메뉴">
      <button type="button" role="tab" aria-selected="${subTab === 'merge'}" class="merge-subtab ${subTab === 'merge' ? 'active' : ''}" data-action="set-merge-tab" data-tab="merge">
        <span class="mst-ico">${nicon('pot')}</span><span>요리 합치기</span>
      </button>
      <button type="button" role="tab" aria-selected="${subTab === 'shelf'}" class="merge-subtab ${subTab === 'shelf' ? 'active' : ''}" data-action="set-merge-tab" data-tab="shelf">
        <span class="mst-ico">${nicon('stew')}</span><span>요리 선반</span><span class="mst-count">${shelfCount}</span>
      </button>
    </div>`;

  if (subTab === 'shelf') {
    return `
    <section class="view-merge is-shelf-tab" id="mergeViewRoot">
      ${subTabsHtml}
      <div class="merge-shelf-view" id="mergeDishShelfSlot">${renderDishShelf(state)}</div>
      <p class="merge-shelf-hint">가마솥에서 완성한 요리가 선반에 올라와요 · 접시를 누르면 하나씩, 모두 판매를 누르면 한 번에 팔려요 · 45초마다 한 접시씩 자동으로 채워져요</p>
    </section>`;
  }

  return `
    <section class="view-merge ${autoCooking ? 'is-auto-cooking' : ''}" id="mergeViewRoot">
      ${subTabsHtml}
      <div class="orders-strip">
        ${ordersHtml}
      </div>

      ${guestBannerHtml}

      <div class="merge-board-card">
        ${mergeMagicNote ? `<div class="magic-toast-floating">${mergeMagicNote}</div>` : ''}
        <div class="merge-board-head">
          <span class="energy-pill" title="고양이 친밀도 레벨업마다 최대 에너지 +2 영구 증가">
            ${icon('bolt')} <strong>${state.energy}/${maxE}</strong>
            ${affinityBonus > 0 ? `<span class="energy-affinity-tag">💕+${affinityBonus}</span>` : ''}
            <small>${recSec}s</small>
          </span>
          ${combo > 0 ? `<span class="combo-pill">${combo}콤보 ×${comboMult}</span>` : ''}
          <button type="button" class="auto-merge-btn ${autoCooking ? 'running' : ''}" data-action="auto-merge">
            ${autoCooking ? '⏹ 자동 멈춤' : '✨ 자동 합치기'}
          </button>
        </div>

        <div class="merge-grid-stage">
          <div class="merge-grid" id="mergeGrid">
            ${cellsHtml}
          </div>
          <div class="merge-fx-layer" id="mergeFxLayer"></div>
        </div>

        ${inspectorHtml}
      </div>

      <div class="merge-manual-block">
        <div class="merge-manual-head">
          <span class="merge-manual-label"><strong>수동 머지</strong> 재료 넣기</span>
          <span class="merge-manual-hint">재료를 탭해 생성 · 같은 재료 2개를 합치세요</span>
        </div>
        <div class="generators-bar">
          ${Object.values(MERGE_CHAINS).map(ch => `
            <button type="button" class="gen-btn" data-gen-chain="${ch.id}" style="--gen-tint:${ch.tint};--gen-accent:${ch.accent}" data-action="spawn-item" data-chain="${ch.id}">
              <img src="./assets/items/gen_${ch.id}.png" alt="${ch.generatorName}" class="gen-item-img" draggable="false" />
              <div class="gen-meta">
                <span class="gen-name">${ch.generatorName}</span>
                <span class="gen-cost">${icon('bolt')} 1</span>
              </div>
            </button>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}
