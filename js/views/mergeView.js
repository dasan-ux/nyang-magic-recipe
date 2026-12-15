// 냥이네 마법의 레시피 - 5x5 마법요리 머지 보드 (스튜디오 클린 UI · 모바일 한 화면 최적화)

import {
  CATS, MERGE_CHAINS,
  getMergeItemMeta, getMaxEnergy, getCatDisplayName, getOrderComboMult
} from '../data.js';
import { getEnergyRecoverIntervalSec } from '../storage.js';
import { renderCatSVG } from '../art/cats.js';
import { icon } from '../art/icons.js';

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
  const { state, selectedCell, lastMergedCell, mergeMagicNote } = ctx;
  const board = state.mergeBoard;
  const maxE = getMaxEnergy(state);
  const recSec = getEnergyRecoverIntervalSec(state);
  const combo = state.orderCombo || 0;
  const comboMult = getOrderComboMult(combo);

  const neededSet = new Set();
  state.orders.forEach(o => o.reqs.forEach(r => neededSet.add(r)));

  const selectedItem = selectedCell !== null ? board[selectedCell] : null;
  const selectedMeta = selectedItem ? getMergeItemMeta(selectedItem) : null;
  const canUpgradeSelected = selectedMeta && selectedMeta.level < selectedMeta.maxLevel;

  let hasMergeablePair = false;
  const seen = {};
  for (const cell of board) {
    if (!cell) continue;
    const m = getMergeItemMeta(cell);
    if (m && m.level < m.maxLevel) {
      if (seen[cell]) { hasMergeablePair = true; break; }
      seen[cell] = true;
    }
  }

  const ordersHtml = state.orders.map(order => {
    const ready = canFulfillOrder(board, order);
    const cat = CATS.find(c => c.id === order.catId) || CATS[0];
    const dispName = getCatDisplayName(cat, state);
    const costume = (state.catCostumes && state.catCostumes[cat.id]) || 'none';

    const tempBoard = [...board];
    const reqChips = order.reqs.map(reqId => {
      const meta = getMergeItemMeta(reqId);
      const foundIdx = tempBoard.indexOf(reqId);
      const hasIt = foundIdx !== -1;
      if (hasIt) tempBoard[foundIdx] = null;
      return `
        <span class="order-req ${hasIt ? 'have' : ''}" title="${meta?.name || ''}">
          <img src="./assets/items/${reqId}.png" alt="${meta?.name || ''}" class="order-req-img" draggable="false" />
          <span class="order-req-lv">${meta?.level || 1}${hasIt ? '✓' : ''}</span>
        </span>
      `;
    }).join('');

    return `
      <div class="order-card ${ready ? 'ready' : ''}">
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
          : ''
        }
      </div>
    `;
  }).join('');

  const cellsHtml = board.map((itemId, idx) => {
    const meta = itemId ? getMergeItemMeta(itemId) : null;
    const isSelected = selectedCell === idx;
    const isMatchTarget = canUpgradeSelected && !isSelected && itemId === selectedItem;
    const isFresh = lastMergedCell === idx;
    const isNeeded = itemId && neededSet.has(itemId);
    const isAlt = (Math.floor(idx / 5) + (idx % 5)) % 2 === 1;

    return `
      <div class="merge-cell ${isAlt ? 'alt-tile' : ''} ${itemId ? 'filled' : 'empty'} ${isSelected ? 'selected' : ''} ${isMatchTarget ? 'match-glow' : ''} ${isFresh ? 'just-merged' : ''}"
           data-cell-idx="${idx}"
           style="${meta ? `--cell-tint:${meta.tint};--cell-accent:${meta.accent}` : ''}">
        ${meta ? `
          <img src="./assets/items/${itemId}.png" alt="${meta.name}" class="cell-item-img" draggable="false" />
          <span class="cell-lv lv-${meta.level}">Lv.${meta.level}</span>
          ${isNeeded ? `<span class="cell-star-mark">${icon('star')}</span>` : ''}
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
          <div>
            <strong>${selectedMeta.name}</strong> <span class="insp-lv">Lv.${selectedMeta.level}</span>
            <div class="insp-sub">${nextItem ? `합치면 → ${nextItem.name}` : '최고 등급 완성'}</div>
          </div>
        </div>
        <button type="button" class="insp-sell-btn" data-action="sell-merge-cell" data-cell-idx="${selectedCell}">
          비우기 +${sellPrice}
        </button>
      </div>
    `;
  }

  return `
    <section class="view-merge">
      <div class="orders-strip">
        ${ordersHtml}
      </div>

      ${mergeMagicNote ? `<div class="magic-toast-banner">${mergeMagicNote}</div>` : ''}

      <div class="merge-board-card">
        <div class="merge-board-head">
          <span class="energy-pill">${icon('bolt')} <strong>${state.energy}/${maxE}</strong> <small>${recSec}s</small></span>
          ${combo > 0 ? `<span class="combo-pill">${combo}콤보 ×${comboMult}</span>` : ''}
          <button type="button" class="auto-merge-btn ${hasMergeablePair ? '' : 'dim'}" data-action="auto-merge">
            자동 합치기
          </button>
        </div>

        <div class="merge-grid" id="mergeGrid">
          ${cellsHtml}
        </div>

        ${inspectorHtml}
      </div>

      <div class="generators-bar">
        ${Object.values(MERGE_CHAINS).map(ch => `
          <button type="button" class="gen-btn" style="--gen-tint:${ch.tint};--gen-accent:${ch.accent}" data-action="spawn-item" data-chain="${ch.id}">
            <img src="./assets/items/gen_${ch.id}.png" alt="${ch.generatorName}" class="gen-item-img" draggable="false" />
            <div class="gen-meta">
              <span class="gen-name">${ch.generatorName}</span>
              <span class="gen-cost">${icon('bolt')} 1</span>
            </div>
          </button>
        `).join('')}
      </div>
    </section>
  `;
}
