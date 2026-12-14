// 냥이네 마법의 레시피 - 메인 앱 컨트롤러

import {
  CATS, COSTUMES, HOUSE_FLOORS, FURNITURE, SNACKS, ACHIEVEMENTS, MERGE_CHAINS,
  getMergeItemMeta, getMaxEnergy, getIncomePerSec, formatNum
} from './data.js';
import {
  loadState, saveState, exportSaveCode, importSaveCode, formatDuration, generateOrder
} from './storage.js';
import { audio } from './audio.js';
import { HIDDEN_STAGES } from './art/hiddenStages.js';
import { DIFF_STAGES } from './art/diffStages.js';
import { renderRoomView } from './views/roomView.js';
import { renderMergeView, canFulfillOrder } from './views/mergeView.js';
import { renderCatsView } from './views/catsView.js';
import { renderMinigameView } from './views/minigameView.js';
import { renderAlbumView } from './views/albumView.js';

const { state: initialState, offlineReward: initialOffline } = loadState();

const app = {
  state: initialState,
  activeTab: 'room',         // 'room' | 'merge' | 'cats' | 'minigame' | 'album'
  activeFloor: 'kitchen',    // 'kitchen' | 'study' | 'terrace'
  showDecorPanel: false,
  activeDecorCat: 'wallpaper',
  minigameTab: 'hidden',
  activeHiddenId: null,
  activeDiffId: null,
  albumSubTab: 'achievements',
  selectedDiaryCatId: null,
  selectedWardrobeCatId: null,
  showSnacks: false,
  happyCats: new Set(),
  happyTimers: {},
  speechBubble: null,
  speechTimer: null,
  allPetCooldown: 0,
  // 머지 보드 UI 상태
  selectedCell: null,
  lastMergedCell: null,
  mergeMagicNote: null,
  magicNoteTimer: null,
  dragInfo: null,
  justDragged: false,
  // 미니게임 상태
  hintTarget: null,
  hintTimer: null,
  missMarker: null,
  missTimer: null,
  modal: null,
  toastTimer: null,
  hiddenAt: null
};

audio.setEnabled(app.state.settings.sound);

const mainEl = document.getElementById('mainContent');
const jellyNumEl = document.getElementById('headerJelly');
const starNumEl = document.getElementById('headerStars');
const energyNumEl = document.getElementById('headerEnergy');
const rateNumEl = document.getElementById('headerRate');
const modalRoot = document.getElementById('modalRoot');
const toastEl = document.getElementById('toastBox');

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2400);
}

function showMagicNote(msg) {
  app.mergeMagicNote = msg;
  clearTimeout(app.magicNoteTimer);
  app.magicNoteTimer = setTimeout(() => {
    app.mergeMagicNote = null;
    if (app.activeTab === 'merge') render();
  }, 2600);
}

function updateHeaderOnly() {
  jellyNumEl.textContent = formatNum(app.state.jelly);
  starNumEl.textContent = formatNum(app.state.stars || 0);
  energyNumEl.textContent = `${app.state.energy || 0}`;
  rateNumEl.textContent = `+${getIncomePerSec(app.state)}/초`;

  // 업적 알림 뱃지
  const readyAch = ACHIEVEMENTS.filter(
    a => a.check(app.state) && !app.state.claimedAchievements.includes(a.id)
  ).length;
  const albumBadge = document.getElementById('albumNavBadge');
  if (albumBadge) {
    albumBadge.textContent = readyAch;
    albumBadge.style.display = readyAch > 0 ? 'inline-flex' : 'none';
  }

  // 배달 가능 주문 뱃지
  const readyOrders = app.state.orders.filter(o => canFulfillOrder(app.state.mergeBoard, o)).length;
  const mergeBadge = document.getElementById('mergeNavBadge');
  if (mergeBadge) {
    mergeBadge.textContent = readyOrders;
    mergeBadge.style.display = readyOrders > 0 ? 'inline-flex' : 'none';
  }
}

function renderNav() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === app.activeTab);
  });
}

function renderModal() {
  if (!app.modal) {
    modalRoot.innerHTML = '';
    modalRoot.classList.remove('open');
    return;
  }
  modalRoot.classList.add('open');
  const m = app.modal;
  const nickname = app.state.settings.nickname || '엄마';

  if (m.type === 'offline') {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card" onclick="event.stopPropagation()">
          <div class="modal-hero">🧺</div>
          <h3>${nickname} 없는 동안 모았어요!</h3>
          <p class="modal-desc">
            <strong>${formatDuration(m.elapsedSec)}</strong> 동안 고양이들이 스프를 끓이며 선물을 모으고 에너지도 가득 채워뒀어요 💛
          </p>
          <div class="reward-pill-row">
            <span class="reward-big">🐾 +${formatNum(m.jelly)}</span>
            <span class="reward-big star">⭐ +${formatNum(m.stars || 1)}</span>
            <span class="reward-big pink">❤️ +${formatNum(m.hearts)}</span>
          </div>
          <button class="modal-primary-btn" data-action="claim-offline">선물 바구니 받기 ✨</button>
        </div>
      </div>
    `;
  } else if (m.type === 'stage-clear') {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card" onclick="event.stopPropagation()">
          <div class="modal-hero">🎉</div>
          <h3>${m.title} 완료!</h3>
          <p class="modal-desc">
            ${m.isFirst ? '꼼꼼한 눈썰미로 모든 보물을 찾았어요! 소망 별과 에너지도 함께 드려요 👑' : '다시 찾아도 역시 최고예요! 보너스 선물을 드려요 🐾'}
          </p>
          <div class="reward-pill-row">
            <span class="reward-big star">⭐ +${formatNum(m.stars)}</span>
            <span class="reward-big mint">⚡ +${m.energy}</span>
            <span class="reward-big">🐾 +${formatNum(m.jelly)}</span>
          </div>
          <button class="modal-primary-btn" data-action="close-modal">보상 받고 돌아가기 💛</button>
        </div>
      </div>
    `;
  } else if (m.type === 'restore') {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card" onclick="event.stopPropagation()">
          <div class="modal-hero">📥</div>
          <h3>백업 코드로 복원하기</h3>
          <p class="modal-desc">복사해 둔 <code>NYANG1:...</code> 코드를 아래에 붙여넣어 주세요.</p>
          <textarea id="restoreCodeInput" class="restore-textarea" rows="4" placeholder="NYANG1:..."></textarea>
          <div class="modal-btn-row">
            <button class="mini-btn outline" data-action="close-modal">취소</button>
            <button class="mini-btn adopt" data-action="confirm-restore">복원하기</button>
          </div>
        </div>
      </div>
    `;
  }
}

function render() {
  updateHeaderOnly();
  renderNav();

  let html = '';
  if (app.activeTab === 'room') html = renderRoomView(app);
  else if (app.activeTab === 'merge') html = renderMergeView(app);
  else if (app.activeTab === 'cats') html = renderCatsView(app);
  else if (app.activeTab === 'minigame') html = renderMinigameView(app);
  else if (app.activeTab === 'album') html = renderAlbumView(app);

  mainEl.innerHTML = html;
  renderModal();
}

function spawnParticle(text, xPct, yPct) {
  const layer = document.getElementById('particleLayer');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'float-particle';
  el.textContent = text;
  el.style.left = `${xPct}%`;
  el.style.top = `${yPct}%`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

// ===== 마법의 레시피 머지 로직 =====
function recordRecipe(itemId) {
  if (!app.state.discoveredRecipes) app.state.discoveredRecipes = [];
  if (!app.state.discoveredRecipes.includes(itemId)) {
    app.state.discoveredRecipes.push(itemId);
    const meta = getMergeItemMeta(itemId);
    if (meta) {
      app.state.stars += 3;
      showToast(`📖 새 레시피 발견! ${meta.icon} ${meta.name} (보너스 ⭐+3)`);
    }
  }
}

function spawnMergeItem(chainId) {
  const chain = MERGE_CHAINS[chainId];
  if (!chain) return;
  if (app.state.energy < 1) {
    audio.miss();
    showToast('⚡ 에너지가 잠깐 쉬고 있어요! 3초마다 자동 회복되고, 그림찾기로도 채울 수 있어요!');
    return;
  }

  const emptyIndices = [];
  app.state.mergeBoard.forEach((v, i) => { if (!v) emptyIndices.push(i); });
  if (emptyIndices.length === 0) {
    audio.miss();
    showToast('보드가 가득 찼어요! 같은 재료를 합치거나 [자동합치기]를 눌러보세요 ✨');
    return;
  }

  app.state.energy -= 1;
  const targetIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];

  // 고양이 마법 능력 발동 체크 (확률적 Lv.2 바로 생성!)
  let spawnLv = 1;
  if (chainId === 'soup' && app.state.ownedCats.includes('mochi') && Math.random() < 0.15) {
    spawnLv = 2;
    showMagicNote('모찌의 따끈 스프 마법! Lv.2 아기 당근 바로 등장 🥕');
  } else if (chainId === 'bakery' && app.state.ownedCats.includes('oreo') && Math.random() < 0.18) {
    spawnLv = 2;
    showMagicNote('오레오의 달콤 오븐 마법! Lv.2 크루아상 바로 등장 🥐');
  } else if (chainId === 'tea' && app.state.ownedCats.includes('cloud') && Math.random() < 0.18) {
    spawnLv = 2;
    showMagicNote('구름이의 티타임 마법! Lv.2 캐모마일 티 바로 등장 🫖');
  }

  const newItemId = `${chainId}_${spawnLv}`;
  app.state.mergeBoard[targetIdx] = newItemId;
  app.lastMergedCell = targetIdx;
  app.selectedCell = null;
  recordRecipe(newItemId);
  audio.pop();
  saveState(app.state);
  render();
}

function tryMergeOrMove(fromIdx, toIdx) {
  if (fromIdx === toIdx) {
    app.selectedCell = null;
    render();
    return;
  }
  const board = app.state.mergeBoard;
  const fromItem = board[fromIdx];
  const toItem = board[toIdx];
  if (!fromItem) return;

  // 빈 칸으로 이동
  if (!toItem) {
    board[toIdx] = fromItem;
    board[fromIdx] = null;
    app.selectedCell = null;
    audio.pop();
    saveState(app.state);
    render();
    return;
  }

  // 같은 아이템이면 머지(합성)!
  if (fromItem === toItem) {
    const meta = getMergeItemMeta(fromItem);
    if (meta && meta.level < meta.maxLevel) {
      const upgradedId = `${meta.chainId}_${meta.level + 1}`;
      board[toIdx] = upgradedId;
      board[fromIdx] = null;
      app.selectedCell = null;
      app.lastMergedCell = toIdx;
      app.state.stats.totalMerges = (app.state.stats.totalMerges || 0) + 1;
      app.state.jelly += 3;
      app.state.stats.totalJellyEarned += 3;

      // 콩이 마법: 머지 시 18% 확률 에너지 +2
      if (app.state.ownedCats.includes('kong') && Math.random() < 0.18) {
        app.state.energy = Math.min(getMaxEnergy(app.state), app.state.energy + 2);
        showMagicNote('콩이의 에너지 마법 발동! ⚡+2 회복!');
      }
      // 보리 마법: 머지마다 보너스 젤리 +8
      if (app.state.ownedCats.includes('bori')) {
        app.state.jelly += 8;
        app.state.stats.totalJellyEarned += 8;
      }

      audio.found();
      recordRecipe(upgradedId);
      saveState(app.state);
      render();
      return;
    } else {
      audio.pop();
      showToast('이미 최고 단계 마법 요리예요! 주문서에 배달하거나 정리해 보세요 ✨');
      app.selectedCell = toIdx;
      render();
      return;
    }
  }

  // 다른 아이템이면 선택 대상 전환
  audio.pop();
  app.selectedCell = toIdx;
  render();
}

function runAutoMerge() {
  const board = app.state.mergeBoard;
  const seenIndex = {};
  for (let i = 0; i < board.length; i++) {
    const item = board[i];
    if (!item) continue;
    const meta = getMergeItemMeta(item);
    if (!meta || meta.level >= meta.maxLevel) continue;
    if (seenIndex[item] !== undefined) {
      tryMergeOrMove(seenIndex[item], i);
      return;
    }
    seenIndex[item] = i;
  }
  audio.miss();
  showToast('지금 합칠 수 있는 짝꿍이 없어요! 아래 생성기에서 재료를 뽑아보세요 🫖');
}

function deliverOrder(orderId) {
  const idx = app.state.orders.findIndex(o => o.id === orderId);
  if (idx === -1) return;
  const order = app.state.orders[idx];
  if (!canFulfillOrder(app.state.mergeBoard, order)) return;

  // 보드에서 재료 차감
  for (const reqId of order.reqs) {
    const pos = app.state.mergeBoard.indexOf(reqId);
    if (pos !== -1) app.state.mergeBoard[pos] = null;
  }

  // 라떼 / 눈송이 마법 보너스 적용
  const starMult = app.state.ownedCats.includes('latte') ? 1.2 : 1.0;
  const jellyMult = app.state.ownedCats.includes('snow') ? 1.25 : 1.0;
  const gainedStars = Math.round(order.rewardStars * starMult);
  const gainedJelly = Math.round(order.rewardJelly * jellyMult);

  app.state.stars += gainedStars;
  app.state.jelly += gainedJelly;
  app.state.hearts += 3;
  app.state.stats.totalJellyEarned += gainedJelly;
  app.state.stats.ordersCompleted = (app.state.stats.ordersCompleted || 0) + 1;

  // 새 주문 교체
  app.state.orders[idx] = generateOrder(app.state, idx + 1);
  app.selectedCell = null;
  audio.fanfare();
  showToast(`🎉 주문 배달 완료! ⭐+${gainedStars} · 🐾+${gainedJelly} · ❤️+3`);
  saveState(app.state);
  render();
}

function sellMergeCell(cellIdx) {
  const item = app.state.mergeBoard[cellIdx];
  if (!item) return;
  const meta = getMergeItemMeta(item);
  const price = meta ? Math.round(6 * Math.pow(2, meta.level - 1)) : 6;
  app.state.mergeBoard[cellIdx] = null;
  app.state.jelly += price;
  app.state.stats.totalJellyEarned += price;
  app.selectedCell = null;
  audio.chime();
  showToast(`🧹 보드 정리 완료! 🐾+${price}`);
  saveState(app.state);
  render();
}

// ===== 고양이 쓰다듬기 & 간식 =====
function petCat(catId, fromRoom = true, posPct = null) {
  const cat = CATS.find(c => c.id === catId);
  if (!cat) return;

  audio.pet();
  const bonusJelly = Math.max(2, Math.round(cat.jellyPerSec * 1.5));
  app.state.jelly += bonusJelly;
  app.state.hearts += cat.heartPerPet;
  app.state.catExp[catId] = (app.state.catExp[catId] || 0) + 4;
  app.state.stats.totalPets += 1;
  app.state.stats.totalJellyEarned += bonusJelly;

  app.happyCats.add(catId);
  clearTimeout(app.happyTimers[catId]);
  app.happyTimers[catId] = setTimeout(() => {
    app.happyCats.delete(catId);
    if (app.activeTab === 'room') render();
  }, 1400);

  if (fromRoom) {
    const xPct = posPct ? posPct.xPct : 50;
    const yPct = posPct ? posPct.yPct : 74;
    const quote = cat.quotes[Math.floor(Math.random() * cat.quotes.length)];
    app.speechBubble = { name: cat.name, text: quote, xPct, yPct };
    clearTimeout(app.speechTimer);
    app.speechTimer = setTimeout(() => {
      app.speechBubble = null;
      if (app.activeTab === 'room') render();
    }, 2800);
    render();
    spawnParticle(`❤️+${cat.heartPerPet} 🐾+${bonusJelly}`, xPct, yPct - 10);
  } else {
    showToast(`${cat.name}가 갸르릉~ 좋아해요! ❤️+${cat.heartPerPet} 🐾+${bonusJelly}`);
    render();
  }
  saveState(app.state);
}

function petAllCats() {
  if (app.allPetCooldown > 0) return;
  audio.chime();
  let totalJ = 0;
  let totalH = 0;
  app.state.ownedCats.forEach(catId => {
    const cat = CATS.find(c => c.id === catId);
    if (!cat) return;
    const j = Math.max(2, Math.round(cat.jellyPerSec * 1.6));
    totalJ += j;
    totalH += cat.heartPerPet;
    app.state.catExp[catId] = (app.state.catExp[catId] || 0) + 5;
    app.state.stats.totalPets += 1;
    app.happyCats.add(catId);
  });
  app.state.jelly += totalJ;
  app.state.hearts += totalH;
  app.state.stats.totalJellyEarned += totalJ;
  app.allPetCooldown = 5;

  app.speechBubble = { name: '셰어하우스 냥이들', text: '모두 같이 갸르릉~ 행복해 냥! 💕', xPct: 50, yPct: 68 };
  clearTimeout(app.speechTimer);
  app.speechTimer = setTimeout(() => {
    app.speechBubble = null;
    app.happyCats.clear();
    if (app.activeTab === 'room') render();
  }, 2400);

  render();
  spawnParticle(`💕 모두 쓰담! 🐾+${totalJ}`, 50, 56);
  saveState(app.state);
}

function giveSnack(snackId) {
  const sn = SNACKS.find(s => s.id === snackId);
  if (!sn) return;
  if (app.state.jelly < sn.cost) {
    audio.miss();
    showToast('젤리가 조금 부족해요 🐾 마법요리나 그림찾기로 모아보세요!');
    return;
  }
  audio.chime();
  app.state.jelly -= sn.cost;
  app.state.hearts += sn.hearts;
  app.state.stats.snacksGiven += 1;
  app.state.ownedCats.forEach(id => {
    app.state.catExp[id] = (app.state.catExp[id] || 0) + sn.exp;
    app.happyCats.add(id);
  });
  app.showSnacks = false;
  app.speechBubble = { name: '냥이들', text: `${sn.icon} ${sn.name} 너무 맛있어 냥!!`, xPct: 50, yPct: 68 };
  clearTimeout(app.speechTimer);
  app.speechTimer = setTimeout(() => {
    app.speechBubble = null;
    app.happyCats.clear();
    if (app.activeTab === 'room') render();
  }, 2400);

  showToast(`${sn.icon} 간식 선물 완료! 모든 고양이 친밀도 +${sn.exp}, ❤️+${sn.hearts}`);
  saveState(app.state);
  render();
}

// ===== 숨은그림 & 틀린그림 찾기 =====
function handleSvgPoint(svgEl, clientX, clientY, vbW, vbH) {
  const rect = svgEl.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * vbW;
  const y = ((clientY - rect.top) / rect.height) * vbH;
  return { x, y };
}

function handleHiddenTap(svgEl, clientX, clientY) {
  const stage = HIDDEN_STAGES.find(s => s.id === app.activeHiddenId);
  if (!stage) return;
  const { x, y } = handleSvgPoint(svgEl, clientX, clientY, 380, 300);
  const found = app.state.inProgressHidden[stage.id] || [];

  const hit = stage.items.find(item => {
    if (found.includes(item.id)) return false;
    return Math.hypot(item.x - x, item.y - y) <= item.r;
  });

  if (hit) {
    audio.found();
    const nextFound = [...found, hit.id];
    app.state.inProgressHidden[stage.id] = nextFound;
    app.hintTarget = null;
    app.missMarker = null;
    showToast(`${hit.icon} ${hit.name} 발견! (${nextFound.length}/${stage.items.length})`);

    if (nextFound.length >= stage.items.length) {
      const isFirst = !app.state.completedHidden.includes(stage.id);
      if (isFirst) app.state.completedHidden.push(stage.id);
      delete app.state.inProgressHidden[stage.id];
      const rewardJ = isFirst ? stage.rewardJelly : stage.replayJelly;
      const rewardS = isFirst ? 18 : 5;
      const rewardE = isFirst ? 20 : 10;
      app.state.jelly += rewardJ;
      app.state.stars += rewardS;
      app.state.energy = Math.min(getMaxEnergy(app.state) + 20, app.state.energy + rewardE);
      app.state.hearts += isFirst ? stage.rewardHearts : 3;
      app.state.stats.totalJellyEarned += rewardJ;
      app.state.stats.hiddenClearedCount += 1;
      audio.fanfare();
      app.activeHiddenId = null;
      app.modal = { type: 'stage-clear', title: stage.title, isFirst, jelly: rewardJ, stars: rewardS, energy: rewardE };
    }
    saveState(app.state);
    render();
  } else {
    audio.miss();
    app.missMarker = { type: 'hidden', x, y };
    clearTimeout(app.missTimer);
    app.missTimer = setTimeout(() => {
      app.missMarker = null;
      if (app.activeHiddenId) render();
    }, 550);
    render();
  }
}

function handleDiffTap(svgEl, clientX, clientY) {
  const stage = DIFF_STAGES.find(s => s.id === app.activeDiffId);
  if (!stage) return;
  const { x, y } = handleSvgPoint(svgEl, clientX, clientY, 380, 215);
  const found = app.state.inProgressDiff[stage.id] || [];

  const hit = stage.diffs.find(d => {
    if (found.includes(d.id)) return false;
    return Math.hypot(d.x - x, d.y - y) <= d.r;
  });

  if (hit) {
    audio.found();
    const nextFound = [...found, hit.id];
    app.state.inProgressDiff[stage.id] = nextFound;
    app.hintTarget = null;
    app.missMarker = null;
    showToast(`✨ 발견! "${hit.label}" (${nextFound.length}/${stage.diffs.length})`);

    if (nextFound.length >= stage.diffs.length) {
      const isFirst = !app.state.completedDiff.includes(stage.id);
      if (isFirst) app.state.completedDiff.push(stage.id);
      delete app.state.inProgressDiff[stage.id];
      const rewardJ = isFirst ? stage.rewardJelly : stage.replayJelly;
      const rewardS = isFirst ? 20 : 6;
      const rewardE = isFirst ? 20 : 10;
      app.state.jelly += rewardJ;
      app.state.stars += rewardS;
      app.state.energy = Math.min(getMaxEnergy(app.state) + 20, app.state.energy + rewardE);
      app.state.hearts += isFirst ? stage.rewardHearts : 4;
      app.state.stats.totalJellyEarned += rewardJ;
      app.state.stats.diffClearedCount += 1;
      audio.fanfare();
      app.activeDiffId = null;
      app.modal = { type: 'stage-clear', title: stage.title, isFirst, jelly: rewardJ, stars: rewardS, energy: rewardE };
    }
    saveState(app.state);
    render();
  } else {
    audio.miss();
    app.missMarker = { type: 'diff', panel: svgEl.dataset.diffPanel, x, y };
    clearTimeout(app.missTimer);
    app.missTimer = setTimeout(() => {
      app.missMarker = null;
      if (app.activeDiffId) render();
    }, 550);
    render();
  }
}

function useHint() {
  if (app.activeHiddenId) {
    const stage = HIDDEN_STAGES.find(s => s.id === app.activeHiddenId);
    const found = app.state.inProgressHidden[stage.id] || [];
    const remain = stage.items.filter(it => !found.includes(it.id));
    if (remain.length === 0) return;
    const pick = remain[0];
    audio.hint();
    app.hintTarget = { type: 'hidden', id: pick.id };
    showToast(`💡 반짝이는 곳에서 '${pick.name}'을 찾아보세요!`);
    clearTimeout(app.hintTimer);
    app.hintTimer = setTimeout(() => {
      app.hintTarget = null;
      if (app.activeHiddenId) render();
    }, 3200);
    render();
  } else if (app.activeDiffId) {
    const stage = DIFF_STAGES.find(s => s.id === app.activeDiffId);
    const found = app.state.inProgressDiff[stage.id] || [];
    const remain = stage.diffs.filter(d => !found.includes(d.id));
    if (remain.length === 0) return;
    const pick = remain[0];
    audio.hint();
    app.hintTarget = { type: 'diff', id: pick.id };
    showToast(`💡 반짝이는 동그라미 근처를 비교해 보세요!`);
    clearTimeout(app.hintTimer);
    app.hintTimer = setTimeout(() => {
      app.hintTarget = null;
      if (app.activeDiffId) render();
    }, 3200);
    render();
  }
}

// ===== 드래그 & 드롭 머지 포인터 지원 =====
document.addEventListener('pointerdown', (e) => {
  const cell = e.target.closest('.merge-cell');
  if (!cell) return;
  const idx = Number(cell.dataset.cellIdx);
  if (!app.state.mergeBoard[idx]) return;
  app.dragInfo = { fromIdx: idx, x: e.clientX, y: e.clientY };
});

document.addEventListener('pointerup', (e) => {
  if (!app.dragInfo) return;
  const { fromIdx, x, y } = app.dragInfo;
  app.dragInfo = null;
  const dist = Math.hypot(e.clientX - x, e.clientY - y);
  if (dist >= 18) {
    const targetEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('.merge-cell');
    if (targetEl) {
      const toIdx = Number(targetEl.dataset.cellIdx);
      app.justDragged = true;
      setTimeout(() => { app.justDragged = false; }, 100);
      tryMergeOrMove(fromIdx, toIdx);
    }
  }
});

// ===== 글로벌 클릭 이벤트 위임 =====
document.addEventListener('click', (e) => {
  // 0. 머지 보드 셀 탭
  const mergeCell = e.target.closest('.merge-cell');
  if (mergeCell) {
    if (app.justDragged) return;
    const idx = Number(mergeCell.dataset.cellIdx);
    if (app.selectedCell === null) {
      if (app.state.mergeBoard[idx]) {
        audio.pop();
        app.selectedCell = idx;
        render();
      }
    } else {
      tryMergeOrMove(app.selectedCell, idx);
    }
    return;
  }

  // 1. 숨은그림 SVG 클릭
  const hiddenSvg = e.target.closest('#hiddenSvg');
  if (hiddenSvg) {
    handleHiddenTap(hiddenSvg, e.clientX, e.clientY);
    return;
  }

  // 2. 틀린그림 SVG 클릭
  const diffSvg = e.target.closest('.diff-svg');
  if (diffSvg) {
    handleDiffTap(diffSvg, e.clientX, e.clientY);
    return;
  }

  // 3. 방 안 고양이 클릭
  const catSprite = e.target.closest('.cat-interactive');
  if (catSprite && catSprite.dataset.catId) {
    const xPct = parseFloat(catSprite.style.left) || 50;
    const yPct = parseFloat(catSprite.style.top) || 74;
    petCat(catSprite.dataset.catId, true, { xPct, yPct });
    return;
  }

  // 4. 하단 네비게이션 탭
  const navBtn = e.target.closest('.nav-btn');
  if (navBtn) {
    audio.pop();
    app.activeTab = navBtn.dataset.tab;
    app.selectedCell = null;
    if (app.activeTab !== 'minigame') {
      app.activeHiddenId = null;
      app.activeDiffId = null;
    }
    render();
    mainEl.scrollTop = 0;
    return;
  }

  // 5. 액션 버튼 처리
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  switch (action) {
    case 'select-floor':
      audio.pop();
      app.activeFloor = btn.dataset.floor;
      render();
      break;
    case 'unlock-floor': {
      const floor = HOUSE_FLOORS.find(f => f.id === btn.dataset.floor);
      if (!floor) break;
      if ((app.state.unlockedFloors || []).includes(floor.id)) break;
      if (app.state.stars < floor.unlockStars) {
        audio.miss();
        showToast(`소망 별이 ⭐${floor.unlockStars - app.state.stars}개 더 필요해요! 마법요리 주문 배달로 모아보세요!`);
        break;
      }
      audio.fanfare();
      app.state.stars -= floor.unlockStars;
      app.state.unlockedFloors.push(floor.id);
      saveState(app.state);
      showToast(`🎉 ${floor.name} 확장 완료! 고양이들이 새 공간을 너무 좋아해요!`);
      render();
      break;
    }
    case 'spawn-item':
      spawnMergeItem(btn.dataset.chain);
      break;
    case 'auto-merge':
      runAutoMerge();
      break;
    case 'deliver-order':
      deliverOrder(btn.dataset.orderId);
      break;
    case 'sell-merge-cell':
      sellMergeCell(Number(btn.dataset.cellIdx));
      break;
    case 'pet-all':
      petAllCats();
      break;
    case 'toggle-snacks':
      audio.pop();
      app.showSnacks = !app.showSnacks;
      if (app.showSnacks) app.showDecorPanel = false;
      render();
      break;
    case 'toggle-decor':
      audio.pop();
      app.showDecorPanel = !app.showDecorPanel;
      if (app.showDecorPanel) app.showSnacks = false;
      render();
      break;
    case 'give-snack':
      giveSnack(btn.dataset.snackId);
      break;
    case 'goto-tab':
      audio.pop();
      app.activeTab = btn.dataset.tab;
      app.selectedCell = null;
      render();
      mainEl.scrollTop = 0;
      break;
    case 'pet-cat-card':
      petCat(btn.dataset.catId, false);
      break;
    case 'toggle-wardrobe':
      audio.pop();
      app.selectedWardrobeCatId = app.selectedWardrobeCatId === btn.dataset.catId ? null : btn.dataset.catId;
      app.selectedDiaryCatId = null;
      render();
      break;
    case 'toggle-diary':
      audio.pop();
      app.selectedDiaryCatId = app.selectedDiaryCatId === btn.dataset.catId ? null : btn.dataset.catId;
      app.selectedWardrobeCatId = null;
      render();
      break;
    case 'buy-costume': {
      const co = COSTUMES.find(c => c.id === btn.dataset.costumeId);
      const catId = btn.dataset.catId;
      if (!co) break;
      if (co.costType === 'stars') {
        if (app.state.stars < co.cost) {
          audio.miss();
          showToast(`소망 별이 ⭐${co.cost - app.state.stars}개 더 필요해요!`);
          break;
        }
        app.state.stars -= co.cost;
      } else {
        if (app.state.jelly < co.cost) {
          audio.miss();
          showToast(`젤리가 🐾${formatNum(co.cost - app.state.jelly)}개 더 필요해요!`);
          break;
        }
        app.state.jelly -= co.cost;
      }
      audio.fanfare();
      if (!app.state.ownedCostumes.includes(co.id)) app.state.ownedCostumes.push(co.id);
      app.state.catCostumes[catId] = co.id;
      saveState(app.state);
      showToast(`🎀 '${co.name}' 구매 및 착용 완료!`);
      render();
      break;
    }
    case 'equip-costume': {
      const co = COSTUMES.find(c => c.id === btn.dataset.costumeId);
      const catId = btn.dataset.catId;
      if (!co) break;
      audio.pop();
      app.state.catCostumes[catId] = co.id;
      saveState(app.state);
      showToast(`👒 '${co.name}'(으)로 갈아입혔어요!`);
      render();
      break;
    }
    case 'adopt-cat': {
      const cat = CATS.find(c => c.id === btn.dataset.catId);
      if (!cat || app.state.ownedCats.includes(cat.id)) break;
      if (app.state.jelly < cat.cost) {
        audio.miss();
        showToast(`젤리가 ${formatNum(cat.cost - app.state.jelly)}개 더 필요해요 🐾`);
        break;
      }
      audio.fanfare();
      app.state.jelly -= cat.cost;
      app.state.ownedCats.push(cat.id);
      app.state.catExp[cat.id] = 0;
      app.state.catCostumes[cat.id] = 'none';
      saveState(app.state);
      showToast(`🎉 ${cat.name}가 셰어하우스 가족이 되었어요! (${cat.magicTitle} 활성화!)`);
      render();
      break;
    }
    case 'select-decor-cat':
      audio.pop();
      app.activeDecorCat = btn.dataset.cat;
      render();
      break;
    case 'buy-furn': {
      const item = FURNITURE.find(f => f.id === btn.dataset.furnId);
      if (!item || app.state.ownedFurniture.includes(item.id)) break;
      if (app.state.jelly < item.cost) {
        audio.miss();
        showToast(`젤리가 ${formatNum(item.cost - app.state.jelly)}개 더 필요해요 🐾`);
        break;
      }
      audio.chime();
      app.state.jelly -= item.cost;
      app.state.ownedFurniture.push(item.id);
      app.state.equipped[item.category] = item.id;
      saveState(app.state);
      showToast(`✨ '${item.name}' 구매 및 배치 완료!`);
      render();
      break;
    }
    case 'equip-furn': {
      const item = FURNITURE.find(f => f.id === btn.dataset.furnId);
      if (!item || !app.state.ownedFurniture.includes(item.id)) break;
      audio.pop();
      app.state.equipped[item.category] = item.id;
      saveState(app.state);
      showToast(`🏡 '${item.name}' 배치했어요!`);
      render();
      break;
    }
    case 'set-minigame-tab':
      audio.pop();
      app.minigameTab = btn.dataset.tab;
      render();
      break;
    case 'start-hidden':
      audio.pop();
      app.activeHiddenId = btn.dataset.stageId;
      app.activeDiffId = null;
      app.hintTarget = null;
      render();
      mainEl.scrollTop = 0;
      break;
    case 'start-diff':
      audio.pop();
      app.activeDiffId = btn.dataset.stageId;
      app.activeHiddenId = null;
      app.hintTarget = null;
      render();
      mainEl.scrollTop = 0;
      break;
    case 'exit-minigame':
      audio.pop();
      app.activeHiddenId = null;
      app.activeDiffId = null;
      app.hintTarget = null;
      saveState(app.state);
      render();
      break;
    case 'use-hint':
      useHint();
      break;
    case 'set-album-tab':
      audio.pop();
      app.albumSubTab = btn.dataset.tab;
      render();
      break;
    case 'claim-ach': {
      const ach = ACHIEVEMENTS.find(a => a.id === btn.dataset.achId);
      if (!ach || app.state.claimedAchievements.includes(ach.id) || !ach.check(app.state)) break;
      audio.fanfare();
      app.state.claimedAchievements.push(ach.id);
      app.state.jelly += ach.rewardJelly;
      app.state.stars += (ach.rewardStars || 10);
      app.state.hearts += ach.rewardHearts;
      app.state.stats.totalJellyEarned += ach.rewardJelly;
      saveState(app.state);
      showToast(`🎁 업적 보상 수령! ⭐+${ach.rewardStars || 10} · 🐾+${formatNum(ach.rewardJelly)}`);
      render();
      break;
    }
    case 'toggle-sound':
      app.state.settings.sound = !app.state.settings.sound;
      audio.setEnabled(app.state.settings.sound);
      if (app.state.settings.sound) audio.pop();
      saveState(app.state);
      render();
      break;
    case 'set-time':
      audio.pop();
      app.state.settings.timeOverride = btn.dataset.time;
      saveState(app.state);
      showToast('창밖 하늘 분위기를 바꿨어요!');
      render();
      break;
    case 'save-nickname': {
      const input = document.getElementById('nicknameInput');
      const val = (input?.value || '').trim();
      if (!val) return;
      audio.chime();
      app.state.settings.nickname = val;
      saveState(app.state);
      showToast(`이제 고양이들이 '${val}'(이)라고 불러줄게요 💛`);
      render();
      break;
    }
    case 'copy-backup': {
      const code = exportSaveCode(app.state);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(() => {
          audio.chime();
          showToast('📋 백업 코드가 복사됐어요! 메모장에 붙여넣어 보관하세요.');
        }).catch(() => {
          window.prompt('아래 백업 코드를 복사해 메모장에 저장해 주세요:', code);
        });
      } else {
        window.prompt('아래 백업 코드를 복사해 메모장에 저장해 주세요:', code);
      }
      break;
    }
    case 'open-restore':
      audio.pop();
      app.modal = { type: 'restore' };
      renderModal();
      break;
    case 'confirm-restore': {
      const ta = document.getElementById('restoreCodeInput');
      const restored = importSaveCode(ta?.value || '');
      if (!restored) {
        audio.miss();
        showToast('올바른 백업 코드가 아니에요. NYANG1: 으로 시작하는 코드를 넣어주세요!');
        break;
      }
      audio.fanfare();
      app.state = restored;
      audio.setEnabled(app.state.settings.sound);
      app.modal = null;
      showToast('✨ 게임 데이터를 성공적으로 복원했어요!');
      render();
      break;
    }
    case 'claim-offline':
      if (app.modal && app.modal.type === 'offline') {
        audio.fanfare();
        app.state.jelly += app.modal.jelly;
        app.state.hearts += app.modal.hearts;
        app.state.stars += (app.modal.stars || 1);
        app.state.stats.totalJellyEarned += app.modal.jelly;
        app.modal = null;
        saveState(app.state);
        showToast('🧺 오프라인 선물 바구니를 받았어요!');
        render();
      }
      break;
    case 'close-modal':
      audio.pop();
      if (app.modal && app.modal.type === 'offline') {
        app.state.jelly += app.modal.jelly;
        app.state.hearts += app.modal.hearts;
        app.state.stars += (app.modal.stars || 1);
        app.state.stats.totalJellyEarned += app.modal.jelly;
        saveState(app.state);
      }
      app.modal = null;
      render();
      break;
  }
});

// 방치형 1초 틱 루프 (자동 젤리 수익 + 자동 에너지 회복 + 쿨다운 + 주기 저장)
let tickCount = 0;
setInterval(() => {
  const rate = getIncomePerSec(app.state);
  app.state.jelly += rate;
  app.state.stats.totalJellyEarned += rate;

  tickCount++;
  const recoverInterval = app.state.ownedCats.includes('peach') ? 2 : 3;
  const maxE = getMaxEnergy(app.state);
  if (tickCount % recoverInterval === 0 && app.state.energy < maxE) {
    app.state.energy += 1;
    const ep = document.querySelector('.energy-pill strong');
    if (ep) ep.textContent = `${app.state.energy}/${maxE}`;
  }

  updateHeaderOnly();

  if (app.allPetCooldown > 0) {
    app.allPetCooldown -= 1;
    if (app.activeTab === 'room') {
      const petBtn = document.querySelector('[data-action="pet-all"] .act-txt');
      if (petBtn) petBtn.textContent = app.allPetCooldown > 0 ? `${app.allPetCooldown}초` : '모두 쓰담';
      const btnEl = document.querySelector('[data-action="pet-all"]');
      if (btnEl) btnEl.classList.toggle('cooldown', app.allPetCooldown > 0);
    }
  }

  if (tickCount % 10 === 0) {
    saveState(app.state);
  }
}, 1000);

// 백그라운드 전환 / 복귀 시 자동 저장 & 오프라인 선물 + 에너지 충전
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    app.hiddenAt = Date.now();
    saveState(app.state);
  } else if (app.hiddenAt) {
    const elapsedSec = Math.floor((Date.now() - app.hiddenAt) / 1000);
    app.hiddenAt = null;
    const maxE = getMaxEnergy(app.state);
    app.state.energy = Math.min(maxE, app.state.energy + Math.floor(elapsedSec / 3));
    if (elapsedSec >= 60) {
      const capped = Math.min(elapsedSec, 12 * 3600);
      const rate = getIncomePerSec(app.state);
      const jelly = Math.max(8, Math.floor(rate * capped * 0.85));
      const hearts = Math.max(1, Math.floor(capped / 900) * Math.max(1, app.state.ownedCats.length));
      const stars = Math.max(1, Math.floor(capped / 1200));
      app.modal = { type: 'offline', elapsedSec: capped, jelly, hearts, stars };
      renderModal();
    }
    updateHeaderOnly();
  }
});

window.addEventListener('beforeunload', () => saveState(app.state));

if (initialOffline) {
  app.modal = { type: 'offline', ...initialOffline };
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

render();
