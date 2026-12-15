// 냥이네 마법의 레시피 - 메인 앱 컨트롤러 (v3: 일일 퍼즐 · 일일 퀘스트 · 모달/스크롤 완전 수정)

import {
  CATS, COSTUMES, HOUSE_FLOORS, FURNITURE, SNACKS, ACHIEVEMENTS,
  DAILY_QUESTS, DAILY_MILESTONES, MERGE_CHAINS, HIDDEN_REWARD_POOL, FAMILY_COUPONS,
  getMergeItemMeta, getMaxEnergy, getIncomePerSec, getChefRank,
  getDailyHiddenProgress, getTodayGuest, getCatDisplayName,
  getCostumeInventoryInfo, getOrderComboMult, formatNum
} from './data.js';
import {
  loadState, saveState, exportSaveCode, importSaveCode, formatDuration,
  generateOrder, ensureDailyState, getEnergyRecoverIntervalSec
} from './storage.js';
import { audio } from './audio.js';
import { renderCatSVG } from './art/cats.js';
import { getHiddenStageById, getTodayKey } from './art/hiddenStages.js';
import { getDiffStageById } from './art/diffStages.js';
import { renderRoomView } from './views/roomView.js';
import { renderMergeView, canFulfillOrder } from './views/mergeView.js';
import { renderCatsView } from './views/catsView.js';
import { renderMinigameView } from './views/minigameView.js';
import { renderAlbumView, getReadyMissionCounts } from './views/albumView.js';

const { state: initialState, offlineReward: initialOffline } = loadState();

const TAB_ORDER = ['room', 'merge', 'cats', 'minigame', 'album'];

const app = {
  state: initialState,
  activeTab: 'room',         // 'room' | 'merge' | 'cats' | 'minigame' | 'album'
  tabTransition: null,       // 'from-right' | 'from-left' | null
  activeFloor: 'kitchen',    // 'kitchen' | 'study' | 'terrace'
  showDecorPanel: false,
  activeDecorCat: 'wallpaper',
  activeWardrobeCat: 'all',
  minigameTab: 'hidden',
  activeHiddenId: null,
  activeDiffId: null,
  albumSubTab: 'daily',      // 'daily' | 'achievements' | 'stamps' | 'settings'
  selectedDiaryCatId: null,
  selectedWardrobeCatId: null,
  showSnacks: false,
  happyCats: new Set(),
  happyTimers: {},
  catPetCooldowns: {},       // { [catId]: timestampMs }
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
  hitBurst: null,
  hitBurstTimer: null,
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
const headerQuestBadge = document.getElementById('headerQuestBadge');
const headerSoundIcon = document.getElementById('headerSoundIcon');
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

function openRewardModal({ hero = '🎉', title, desc, stars = 0, jelly = 0, energy = 0, hearts = 0, badge = '', btnText = '확인 💛' }) {
  app.modal = {
    type: 'reward',
    hero,
    title,
    desc,
    stars,
    jelly,
    energy,
    hearts,
    badge,
    btnText
  };
}

function updateHeaderOnly() {
  jellyNumEl.textContent = formatNum(app.state.jelly);
  starNumEl.textContent = formatNum(app.state.stars || 0);
  energyNumEl.textContent = `${app.state.energy || 0}`;
  const rank = getChefRank(app.state);
  rateNumEl.textContent = `Lv.${rank.lv} · +${getIncomePerSec(app.state)}/초`;
  if (headerSoundIcon) {
    headerSoundIcon.textContent = app.state.settings.sound ? '🔊' : '🔇';
  }

  const missionCounts = getReadyMissionCounts(app.state);
  const albumBadge = document.getElementById('albumNavBadge');
  if (albumBadge) {
    albumBadge.textContent = missionCounts.totalReady;
    albumBadge.style.display = missionCounts.totalReady > 0 ? 'inline-flex' : 'none';
  }
  if (headerQuestBadge) {
    headerQuestBadge.textContent = missionCounts.totalReady;
    headerQuestBadge.style.display = missionCounts.totalReady > 0 ? 'inline-flex' : 'none';
  }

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

function renderRewardPills(m) {
  const pills = [];
  if (m.stars > 0) pills.push(`<span class="reward-big star">⭐ +${formatNum(m.stars)}</span>`);
  if (m.jelly > 0) pills.push(`<span class="reward-big">🐾 +${formatNum(m.jelly)}</span>`);
  if (m.energy > 0) pills.push(`<span class="reward-big mint">⚡ +${formatNum(m.energy)}</span>`);
  if (m.hearts > 0) pills.push(`<span class="reward-big pink">❤️ +${formatNum(m.hearts)}</span>`);
  if (pills.length === 0) return '';
  return `<div class="reward-pill-row">${pills.join('')}</div>`;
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

  // 중요: modal-card에 stopPropagation을 걸지 않아야 내부 확인 버튼 클릭이 정상 작동함!
  // 대신 modal-backdrop 자체(data-modal-backdrop="true")를 직접 터치한 경우만 바깥 닫기 처리!
  if (m.type === 'offline') {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop">
          <div class="modal-sparkles" aria-hidden="true"><span>✦</span><span>✨</span><span>✦</span></div>
          <div class="modal-hero">🧺</div>
          <h3>${nickname} 없는 동안 모았어요!</h3>
          <p class="modal-desc">
            <strong>${formatDuration(m.elapsedSec)}</strong> 동안 고양이들이 집을 지키며 젤리를 모으고 에너지도 채워뒀어요 💛
          </p>
          ${renderRewardPills({ jelly: m.jelly, hearts: m.hearts, energy: m.recoveredEnergy || 0 })}
          <button type="button" class="modal-primary-btn" data-action="claim-offline">선물 바구니 받기 ✨</button>
        </div>
      </div>
    `;
  } else if (m.type === 'reward') {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop">
          <div class="modal-sparkles" aria-hidden="true"><span>✦</span><span>✨</span><span>✦</span></div>
          ${m.badge ? `<div class="modal-top-badge">${m.badge}</div>` : ''}
          <div class="modal-hero">${m.hero || '🎉'}</div>
          <h3>${m.title}</h3>
          <p class="modal-desc">${m.desc}</p>
          ${renderRewardPills(m)}
          <button type="button" class="modal-primary-btn" data-action="close-modal">${m.btnText || '확인 💛'}</button>
        </div>
      </div>
    `;
  } else if (m.type === 'rename-cat') {
    const cat = CATS.find(c => c.id === m.catId);
    const curName = getCatDisplayName(m.catId, app.state);
    const costume = app.state.catCostumes?.[m.catId] || 'none';
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop">
          <div class="rename-cat-avatar">${renderCatSVG(m.catId, { mood: 'happy', costume })}</div>
          <h3>고양이 이름 짓기</h3>
          <p class="modal-desc">기본 이름: ${cat?.name || ''}</p>
          <input type="text" id="renameCatInput" class="rename-input" maxlength="8" value="${curName}" placeholder="새 이름 (최대 8자)" />
          <div class="modal-btn-row">
            <button type="button" class="mini-btn outline" data-action="reset-cat-name" data-cat-id="${m.catId}">기본 이름</button>
            <button type="button" class="mini-btn adopt" data-action="confirm-rename-cat" data-cat-id="${m.catId}">저장 ✨</button>
          </div>
        </div>
      </div>
    `;
  } else if (m.type === 'puzzle-fail') {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop">
          <div class="modal-hero">😿</div>
          <div class="modal-top-badge">집중력 하트 소진!</div>
          <h3>아쉽게 놓쳤어요!</h3>
          <p class="modal-desc">🐾 50 젤리로 하트 3개를 채워 이어서 도전하거나, 처음부터 다시 도전할 수 있어요!</p>
          <div class="modal-btn-row">
            <button type="button" class="mini-btn outline" data-action="restart-puzzle">🔄 처음부터</button>
            <button type="button" class="mini-btn adopt" data-action="revive-puzzle">🐾 50 이어하기</button>
          </div>
        </div>
      </div>
    `;
  } else if (m.type === 'restore') {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop">
          <div class="modal-hero">📥</div>
          <h3>백업 코드로 복원하기</h3>
          <p class="modal-desc">복사해 둔 <code>NYANG1:...</code> 코드를 아래에 붙여넣어 주세요.</p>
          <textarea id="restoreCodeInput" class="restore-textarea" rows="4" placeholder="NYANG1:..."></textarea>
          <div class="modal-btn-row">
            <button type="button" class="mini-btn outline" data-action="close-modal">취소</button>
            <button type="button" class="mini-btn adopt" data-action="confirm-restore">복원하기</button>
          </div>
        </div>
      </div>
    `;
  }
}

function switchTab(newTab, extra = {}) {
  if (!TAB_ORDER.includes(newTab)) return;
  const oldIdx = TAB_ORDER.indexOf(app.activeTab);
  const newIdx = TAB_ORDER.indexOf(newTab);
  if (newTab !== app.activeTab) {
    app.tabTransition = newIdx > oldIdx ? 'from-right' : 'from-left';
  } else {
    app.tabTransition = null;
  }
  app.activeTab = newTab;
  app.selectedCell = null;
  if (extra.albumSubTab) app.albumSubTab = extra.albumSubTab;
  if (app.activeTab !== 'minigame') {
    app.activeHiddenId = null;
    app.activeDiffId = null;
  }
  render();
  mainEl.scrollTop = 0;
}

function render() {
  ensureDailyState(app.state);
  updateHeaderOnly();
  renderNav();

  let html = '';
  if (app.activeTab === 'room') html = renderRoomView(app);
  else if (app.activeTab === 'merge') html = renderMergeView(app);
  else if (app.activeTab === 'cats') html = renderCatsView(app);
  else if (app.activeTab === 'minigame') html = renderMinigameView(app);
  else if (app.activeTab === 'album') html = renderAlbumView(app);

  mainEl.innerHTML = html;

  if (app.tabTransition) {
    const viewEl = mainEl.firstElementChild;
    if (viewEl) {
      viewEl.classList.add(app.tabTransition === 'from-right' ? 'tab-slide-right' : 'tab-slide-left');
    }
    app.tabTransition = null;
  }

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
    showToast('⚡ 에너지가 부족해요! 잠시 쉬거나 그림찾기·일일미션으로 충전해 보세요!');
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
  audio.soupBubble();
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

  if (!toItem) {
    board[toIdx] = fromItem;
    board[fromIdx] = null;
    app.selectedCell = null;
    audio.pop();
    saveState(app.state);
    render();
    return;
  }

  if (fromItem === toItem) {
    const meta = getMergeItemMeta(fromItem);
    if (meta && meta.level < meta.maxLevel) {
      const upgradedId = `${meta.chainId}_${meta.level + 1}`;
      board[toIdx] = upgradedId;
      board[fromIdx] = null;
      app.selectedCell = null;
      app.lastMergedCell = toIdx;
      app.state.stats.totalMerges = (app.state.stats.totalMerges || 0) + 1;
      app.state.daily.merges = (app.state.daily.merges || 0) + 1;
      app.state.jelly += 2;
      app.state.stats.totalJellyEarned += 2;

      if (app.state.ownedCats.includes('kong') && Math.random() < 0.16) {
        app.state.energy = Math.min(getMaxEnergy(app.state), app.state.energy + 2);
        showMagicNote('콩이의 에너지 마법 발동! ⚡+2 회복!');
      }
      if (app.state.ownedCats.includes('bori')) {
        app.state.jelly += 6;
        app.state.stats.totalJellyEarned += 6;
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

  for (const reqId of order.reqs) {
    const pos = app.state.mergeBoard.indexOf(reqId);
    if (pos !== -1) app.state.mergeBoard[pos] = null;
  }

  const starMult = app.state.ownedCats.includes('latte') ? 1.2 : 1.0;
  const jellyMult = app.state.ownedCats.includes('snow') ? 1.25 : 1.0;
  const nextCombo = Math.min(4, (app.state.orderCombo || 0) + 1);
  app.state.orderCombo = nextCombo;
  const comboMult = getOrderComboMult(nextCombo);

  const gainedStars = Math.round(order.rewardStars * starMult * comboMult);
  const gainedJelly = Math.round(order.rewardJelly * jellyMult * comboMult);

  app.state.stars += gainedStars;
  app.state.jelly += gainedJelly;
  app.state.hearts += 3;
  app.state.stats.totalJellyEarned += gainedJelly;
  app.state.stats.ordersCompleted = (app.state.stats.ordersCompleted || 0) + 1;
  app.state.daily.orders = (app.state.daily.orders || 0) + 1;

  app.state.orders[idx] = generateOrder(app.state, idx + 1);
  app.selectedCell = null;
  audio.fanfare();
  showToast(`🎉 배달 완료!${nextCombo >= 2 ? ` 🔥${nextCombo}콤보!` : ''} ⭐+${gainedStars} · 🐾+${gainedJelly}`);
  saveState(app.state);
  render();
}

function sellMergeCell(cellIdx) {
  const item = app.state.mergeBoard[cellIdx];
  if (!item) return;
  const meta = getMergeItemMeta(item);
  const price = meta ? Math.round(5 * Math.pow(1.9, meta.level - 1)) : 5;
  app.state.mergeBoard[cellIdx] = null;
  app.state.jelly += price;
  app.state.stats.totalJellyEarned += price;
  app.state.orderCombo = 0;
  app.selectedCell = null;
  audio.chime();
  showToast(`🧹 정리 완료! 🐾+${price}`);
  saveState(app.state);
  render();
}

// ===== 고양이 쓰다듬기 & 간식 (POU 컨디션 연동!) =====
function petCat(catId, fromRoom = true, posPct = null) {
  const cat = CATS.find(c => c.id === catId);
  if (!cat) return;

  audio.pet();
  const now = Date.now();
  const dispName = getCatDisplayName(cat, app.state);
  if (!app.state.catCare) app.state.catCare = {};
  app.state.catCare[catId] = { ...(app.state.catCare[catId] || {}), lastPetAt: now };

  const readyForReward = !app.catPetCooldowns[catId] || now >= app.catPetCooldowns[catId];

  let bonusJelly = 0;
  let gainedHeart = 0;
  if (readyForReward) {
    app.catPetCooldowns[catId] = now + 6000;
    bonusJelly = Math.max(2, Math.round(cat.jellyPerSec * 1.4));
    gainedHeart = cat.heartPerPet;
    app.state.jelly += bonusJelly;
    app.state.hearts += gainedHeart;
    app.state.catExp[catId] = (app.state.catExp[catId] || 0) + 4;
    app.state.stats.totalPets += 1;
    app.state.daily.pets = (app.state.daily.pets || 0) + 1;
    app.state.stats.totalJellyEarned += bonusJelly;
  } else {
    app.state.catExp[catId] = (app.state.catExp[catId] || 0) + 1;
  }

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
    app.speechBubble = { name: dispName, text: quote, xPct, yPct };
    clearTimeout(app.speechTimer);
    app.speechTimer = setTimeout(() => {
      app.speechBubble = null;
      if (app.activeTab === 'room') render();
    }, 3200);
    render();
    spawnParticle(readyForReward ? `❤️+${gainedHeart} 🐾+${bonusJelly}` : '💕 기분 UP!', xPct, yPct - 10);
  } else {
    const quote = cat.quotes[Math.floor(Math.random() * cat.quotes.length)];
    showToast(`${dispName}: "${quote}"`);
    render();
  }
  saveState(app.state);
}

function petAllCats() {
  if (app.allPetCooldown > 0) return;
  audio.chime();
  const now = Date.now();
  if (!app.state.catCare) app.state.catCare = {};
  let totalJ = 0;
  let totalH = 0;
  app.state.ownedCats.forEach(catId => {
    const cat = CATS.find(c => c.id === catId);
    if (!cat) return;
    const j = Math.max(2, Math.round(cat.jellyPerSec * 1.5));
    totalJ += j;
    totalH += cat.heartPerPet;
    app.state.catExp[catId] = (app.state.catExp[catId] || 0) + 5;
    app.state.catCare[catId] = { ...(app.state.catCare[catId] || {}), lastPetAt: now };
    app.state.stats.totalPets += 1;
    app.state.daily.pets = (app.state.daily.pets || 0) + 1;
    app.happyCats.add(catId);
  });
  app.state.jelly += totalJ;
  app.state.hearts += totalH;
  app.state.stats.totalJellyEarned += totalJ;
  app.allPetCooldown = 12;

  app.speechBubble = { name: '셰어하우스 냥이들', text: '다 같이 갸르릉~ 컨디션 최고다옹! 💕', xPct: 50, yPct: 68 };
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
    showToast('젤리가 조금 부족해요 🐾');
    return;
  }
  audio.chime();
  const now = Date.now();
  if (!app.state.catCare) app.state.catCare = {};
  app.state.jelly -= sn.cost;
  app.state.hearts += sn.hearts;
  app.state.stats.snacksGiven += 1;
  app.state.daily.snacks = (app.state.daily.snacks || 0) + 1;
  app.state.ownedCats.forEach(id => {
    app.state.catExp[id] = (app.state.catExp[id] || 0) + sn.exp;
    app.state.catCare[id] = { lastFedAt: now, lastPetAt: now };
    app.happyCats.add(id);
  });
  app.showSnacks = false;
  app.speechBubble = { name: '냥이들', text: `${sn.icon} 배부르다옹! 수익 ×1.4 최상 컨디션 ✨`, xPct: 50, yPct: 68 };
  clearTimeout(app.speechTimer);
  app.speechTimer = setTimeout(() => {
    app.speechBubble = null;
    app.happyCats.clear();
    if (app.activeTab === 'room') render();
  }, 2400);

  showToast(`${sn.icon} 포만감 100%! EXP +${sn.exp} · ❤️+${sn.hearts}`);
  saveState(app.state);
  render();
}

// ===== 매일 바뀌는 중급 숨은그림 & 틀린그림 찾기 =====
function handleSvgPoint(svgEl, clientX, clientY, vbW, vbH) {
  const rect = svgEl.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * vbW;
  const y = ((clientY - rect.top) / rect.height) * vbH;
  return { x, y };
}

function checkFamilyCoupons() {
  if (!Array.isArray(app.state.unlockedCoupons)) app.state.unlockedCoupons = [];
  const totalPuzzles = (app.state.stats.hiddenClearedCount || 0) + (app.state.stats.diffClearedCount || 0);
  const rules = [
    { count: 3, id: 'coupon_free_1h' },
    { count: 5, id: 'coupon_dish_bed' },
    { count: 10, id: 'coupon_coffee_chicken' }
  ];
  for (const r of rules) {
    if (totalPuzzles >= r.count && !app.state.unlockedCoupons.includes(r.id)) {
      app.state.unlockedCoupons.push(r.id);
      const cp = FAMILY_COUPONS.find(c => c.id === r.id);
      if (cp) return cp;
    }
  }
  return null;
}

function triggerHitBurst(type, x, y) {
  app.hitBurst = { type, x, y };
  clearTimeout(app.hitBurstTimer);
  app.hitBurstTimer = setTimeout(() => {
    app.hitBurst = null;
    if (app.activeHiddenId || app.activeDiffId) render();
  }, 560);
}

function handleHiddenTap(svgEl, clientX, clientY) {
  if (app.justDragged) return;
  const dateKey = app.state.daily?.dateKey || getTodayKey();
  const stage = getHiddenStageById(app.activeHiddenId, dateKey);
  if (!stage) return;
  const { x, y } = handleSvgPoint(svgEl, clientX, clientY, 380, 300);
  const found = app.state.daily.inProgressHidden[stage.id] || [];
  const maxLives = stage.maxLives || 5;

  const hit = stage.items.find(item => {
    if (found.includes(item.id)) return false;
    return Math.hypot(item.x - x, item.y - y) <= item.r;
  });

  if (hit) {
    audio.found();
    const nextFound = [...found, hit.id];
    app.state.daily.inProgressHidden[stage.id] = nextFound;
    const nextCombo = (app.state.daily.stageCombo[stage.id] || 0) + 1;
    app.state.daily.stageCombo[stage.id] = nextCombo;
    app.hintTarget = null;
    app.missMarker = null;
    triggerHitBurst('hidden', hit.x, hit.y);

    if (nextCombo >= 2) {
      const cBonus = nextCombo * 4;
      app.state.jelly += cBonus;
      app.state.stats.totalJellyEarned += cBonus;
      showToast(`✨ '${hit.name}'! 🔥${nextCombo}콤보 (+🐾${cBonus})`);
    } else {
      showToast(`✨ '${hit.name}' 발견! (${nextFound.length}/${stage.items.length})`);
    }

    if (nextFound.length >= stage.items.length) {
      const isFirst = !app.state.daily.completedHidden.includes(stage.id);
      const mistakes = app.state.daily.stageMistakes[stage.id] || 0;
      const isPerfect = isFirst && mistakes <= 2;

      if (isFirst) app.state.daily.completedHidden.push(stage.id);
      delete app.state.daily.inProgressHidden[stage.id];
      delete app.state.daily.stageHintsUsed[stage.id];
      delete app.state.daily.stageMistakes[stage.id];
      delete app.state.daily.stageLives[stage.id];
      delete app.state.daily.stageCombo[stage.id];

      const rewardJ = isFirst ? stage.rewardJelly : stage.replayJelly;
      const rewardS = (isFirst ? stage.rewardStars : stage.replayStars) + (isPerfect ? 5 : 0);
      const rewardE = isFirst ? stage.rewardEnergy : stage.replayEnergy;
      const rewardH = isFirst ? stage.rewardHearts : 2;

      app.state.jelly += rewardJ;
      app.state.stars += rewardS;
      app.state.energy = Math.min(getMaxEnergy(app.state) + 20, app.state.energy + rewardE);
      app.state.hearts += rewardH;
      app.state.stats.totalJellyEarned += rewardJ;
      app.state.stats.hiddenClearedCount = (app.state.stats.hiddenClearedCount || 0) + 1;
      if (isPerfect) app.state.stats.perfectPuzzleCount = (app.state.stats.perfectPuzzleCount || 0) + 1;

      audio.fanfare();
      app.activeHiddenId = null;
      resetPuzzleZoom();
      const newCoupon = checkFamilyCoupons();
      openRewardModal({
        hero: newCoupon ? newCoupon.icon : (isPerfect ? '👑' : '🎉'),
        badge: newCoupon ? `💝 깜짝 가족 쿠폰! (${newCoupon.triggerLabel})` : (isPerfect ? '✨ 퍼펙트 보너스 ⭐+5!' : stage.modeLabel),
        title: newCoupon ? newCoupon.title : `${stage.title} 클리어!`,
        desc: newCoupon ? newCoupon.desc : `오답 ${mistakes}회로 ${stage.items.length}개를 모두 찾았어요!`,
        stars: rewardS,
        jelly: rewardJ,
        energy: rewardE,
        hearts: rewardH,
        btnText: '확인 💛'
      });
    }
    saveState(app.state);
    render();
  } else {
    audio.miss();
    app.state.daily.stageMistakes[stage.id] = (app.state.daily.stageMistakes[stage.id] || 0) + 1;
    app.state.daily.stageCombo[stage.id] = 0;
    const curLives = typeof app.state.daily.stageLives[stage.id] === 'number' ? app.state.daily.stageLives[stage.id] : maxLives;
    const nextLives = Math.max(0, curLives - 1);
    app.state.daily.stageLives[stage.id] = nextLives;
    app.missMarker = { type: 'hidden', x, y };
    clearTimeout(app.missTimer);
    app.missTimer = setTimeout(() => {
      app.missMarker = null;
      if (app.activeHiddenId) render();
    }, 550);
    if (nextLives <= 0) {
      app.modal = { type: 'puzzle-fail', kind: 'hidden', stageId: stage.id };
    }
    saveState(app.state);
    render();
  }
}

function handleDiffTap(svgEl, clientX, clientY) {
  if (app.justDragged) return;
  const dateKey = app.state.daily?.dateKey || getTodayKey();
  const stage = getDiffStageById(app.activeDiffId, dateKey);
  if (!stage) return;
  const { x, y } = handleSvgPoint(svgEl, clientX, clientY, 380, 215);
  const found = app.state.daily.inProgressDiff[stage.id] || [];
  const maxLives = stage.maxLives || 5;

  const hit = stage.diffs.find(d => {
    if (found.includes(d.id)) return false;
    return Math.hypot(d.x - x, d.y - y) <= d.r;
  });

  if (hit) {
    audio.found();
    const nextFound = [...found, hit.id];
    app.state.daily.inProgressDiff[stage.id] = nextFound;
    const nextCombo = (app.state.daily.stageCombo[stage.id] || 0) + 1;
    app.state.daily.stageCombo[stage.id] = nextCombo;
    app.hintTarget = null;
    app.missMarker = null;
    triggerHitBurst('diff', hit.x, hit.y);

    if (nextCombo >= 2) {
      const cBonus = nextCombo * 5;
      app.state.jelly += cBonus;
      app.state.stats.totalJellyEarned += cBonus;
      showToast(`✨ "${hit.label}"! 🔥${nextCombo}콤보 (+🐾${cBonus})`);
    } else {
      showToast(`✨ "${hit.label}" (${nextFound.length}/${stage.diffs.length})`);
    }

    if (nextFound.length >= stage.diffs.length) {
      const isFirst = !app.state.daily.completedDiff.includes(stage.id);
      const mistakes = app.state.daily.stageMistakes[stage.id] || 0;
      const isPerfect = isFirst && mistakes <= 2;

      if (isFirst) app.state.daily.completedDiff.push(stage.id);
      delete app.state.daily.inProgressDiff[stage.id];
      delete app.state.daily.stageHintsUsed[stage.id];
      delete app.state.daily.stageMistakes[stage.id];
      delete app.state.daily.stageLives[stage.id];
      delete app.state.daily.stageCombo[stage.id];

      const rewardJ = isFirst ? stage.rewardJelly : stage.replayJelly;
      const rewardS = (isFirst ? stage.rewardStars : stage.replayStars) + (isPerfect ? 5 : 0);
      const rewardE = isFirst ? stage.rewardEnergy : stage.replayEnergy;
      const rewardH = isFirst ? stage.rewardHearts : 2;

      app.state.jelly += rewardJ;
      app.state.stars += rewardS;
      app.state.energy = Math.min(getMaxEnergy(app.state) + 20, app.state.energy + rewardE);
      app.state.hearts += rewardH;
      app.state.stats.totalJellyEarned += rewardJ;
      app.state.stats.diffClearedCount = (app.state.stats.diffClearedCount || 0) + 1;
      if (isPerfect) app.state.stats.perfectPuzzleCount = (app.state.stats.perfectPuzzleCount || 0) + 1;

      audio.fanfare();
      app.activeDiffId = null;
      resetPuzzleZoom();
      const newCoupon = checkFamilyCoupons();
      openRewardModal({
        hero: newCoupon ? newCoupon.icon : (isPerfect ? '👑' : '🎉'),
        badge: newCoupon ? `💝 깜짝 가족 쿠폰! (${newCoupon.triggerLabel})` : (isPerfect ? '✨ 퍼펙트 보너스 ⭐+5!' : stage.diffLabel),
        title: newCoupon ? newCoupon.title : `${stage.title} 클리어!`,
        desc: newCoupon ? newCoupon.desc : `오답 ${mistakes}회로 ${stage.diffs.length}곳의 차이를 모두 찾았어요!`,
        stars: rewardS,
        jelly: rewardJ,
        energy: rewardE,
        hearts: rewardH,
        btnText: '확인 💛'
      });
    }
    saveState(app.state);
    render();
  } else {
    audio.miss();
    app.state.daily.stageMistakes[stage.id] = (app.state.daily.stageMistakes[stage.id] || 0) + 1;
    app.state.daily.stageCombo[stage.id] = 0;
    const curLives = typeof app.state.daily.stageLives[stage.id] === 'number' ? app.state.daily.stageLives[stage.id] : maxLives;
    const nextLives = Math.max(0, curLives - 1);
    app.state.daily.stageLives[stage.id] = nextLives;
    app.missMarker = { type: 'diff', panel: svgEl.dataset.diffPanel, x, y };
    clearTimeout(app.missTimer);
    app.missTimer = setTimeout(() => {
      app.missMarker = null;
      if (app.activeDiffId) render();
    }, 550);
    if (nextLives <= 0) {
      app.modal = { type: 'puzzle-fail', kind: 'diff', stageId: stage.id };
    }
    saveState(app.state);
    render();
  }
}

function useHint() {
  const dateKey = app.state.daily?.dateKey || getTodayKey();
  const stageId = app.activeHiddenId || app.activeDiffId;
  if (!stageId) return;

  const isHidden = !!app.activeHiddenId;
  const stage = isHidden ? getHiddenStageById(stageId, dateKey) : getDiffStageById(stageId, dateKey);
  if (!stage) return;

  const used = app.state.daily.stageHintsUsed[stageId] || 0;
  const freeMax = stage.freeHints || 2;
  if (used >= freeMax) {
    if (app.state.jelly < 40) {
      audio.miss();
      showToast('무료 힌트(2회)를 모두 사용했어요! 추가 힌트는 🐾 40 젤리가 필요해요.');
      return;
    }
    app.state.jelly -= 40;
  }

  if (isHidden) {
    const found = app.state.daily.inProgressHidden[stage.id] || [];
    const remain = stage.items.filter(it => !found.includes(it.id));
    if (remain.length === 0) return;
    const pick = remain[0];
    app.state.daily.stageHintsUsed[stageId] = used + 1;
    audio.hint();
    app.hintTarget = { type: 'hidden', id: pick.id };
    showToast(`💡 반짝이는 곳에서 '${pick.name}'을 찾아보세요!`);
    clearTimeout(app.hintTimer);
    app.hintTimer = setTimeout(() => {
      app.hintTarget = null;
      if (app.activeHiddenId) render();
    }, 3200);
    saveState(app.state);
    render();
  } else {
    const found = app.state.daily.inProgressDiff[stage.id] || [];
    const remain = stage.diffs.filter(d => !found.includes(d.id));
    if (remain.length === 0) return;
    const pick = remain[0];
    app.state.daily.stageHintsUsed[stageId] = used + 1;
    audio.hint();
    app.hintTarget = { type: 'diff', id: pick.id };
    showToast(`💡 반짝이는 원 안의 '${pick.label}' 부분을 비교해 보세요!`);
    clearTimeout(app.hintTimer);
    app.hintTimer = setTimeout(() => {
      app.hintTarget = null;
      if (app.activeDiffId) render();
    }, 3200);
    saveState(app.state);
    render();
  }
}

// ===== 모바일 스크롤 방해 없는 드래그 & 탭 머지 포인터 지원 =====
document.addEventListener('pointerdown', (e) => {
  const cell = e.target.closest('.merge-cell');
  if (!cell) return;
  const idx = Number(cell.dataset.cellIdx);
  if (!app.state.mergeBoard[idx]) return;
  app.dragInfo = { fromIdx: idx, x: e.clientX, y: e.clientY, wasSelected: app.selectedCell === idx };
});

document.addEventListener('pointercancel', () => {
  app.dragInfo = null;
});

document.addEventListener('pointerup', (e) => {
  if (!app.dragInfo) return;
  const { fromIdx, x, y, wasSelected } = app.dragInfo;
  app.dragInfo = null;
  const dx = e.clientX - x;
  const dy = e.clientY - y;
  const dist = Math.hypot(dx, dy);

  // 가로 드래그이거나 이미 선택된 셀의 드래그일 때만 드래그 머지 실행 (세로 스크롤 방해 금지!)
  if (dist >= 18 && (wasSelected || Math.abs(dx) >= Math.abs(dy) * 0.75)) {
    const targetEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('.merge-cell');
    if (targetEl) {
      const toIdx = Number(targetEl.dataset.cellIdx);
      if (toIdx !== fromIdx) {
        app.justDragged = true;
        setTimeout(() => { app.justDragged = false; }, 120);
        tryMergeOrMove(fromIdx, toIdx);
      }
    }
  }
});

// ===== 모달 닫기 헬퍼 =====
function closeActiveModal() {
  if (!app.modal) return;
  if (app.modal.type === 'offline') {
    app.state.jelly += app.modal.jelly;
    app.state.hearts += app.modal.hearts;
    app.state.stats.totalJellyEarned += app.modal.jelly;
    saveState(app.state);
  } else if (app.modal.type === 'puzzle-fail') {
    app.activeHiddenId = null;
    app.activeDiffId = null;
    resetPuzzleZoom();
  }
  app.modal = null;
  render();
}

// ===== 글로벌 클릭 이벤트 위임 =====
document.addEventListener('click', (e) => {
  // 첫 사용자 터치 시 오르골 BGM 자동 시작 (소리 켜짐 상태일 때)
  if (app.state.settings.sound && !audio.bgmPlaying) {
    audio.startBgm();
  }
  // -1. 모달 바깥쪽 배경 직접 클릭 시 닫기
  if (e.target && e.target.dataset && e.target.dataset.modalBackdrop === 'true') {
    audio.pop();
    closeActiveModal();
    return;
  }

  // 0. 액션 버튼 최우선 처리 (모달 내부 확인 버튼 포함!)
  const btn = e.target.closest('[data-action]');
  if (btn) {
    const action = btn.dataset.action;

    switch (action) {
      case 'close-modal':
        audio.pop();
        closeActiveModal();
        return;

      case 'claim-offline':
        if (app.modal && app.modal.type === 'offline') {
          audio.fanfare();
          const m = app.modal;
          app.modal = null;
          app.state.jelly += m.jelly;
          app.state.hearts += m.hearts;
          app.state.stats.totalJellyEarned += m.jelly;
          saveState(app.state);
          showToast(`🧺 선물 바구니 수령 완료! 🐾+${formatNum(m.jelly)}`);
          render();
        }
        return;

      case 'open-daily-quests':
        audio.pop();
        switchTab('album', { albumSubTab: 'daily' });
        return;

      case 'select-floor':
        audio.pop();
        app.activeFloor = btn.dataset.floor;
        render();
        return;

      case 'unlock-floor': {
        const floor = HOUSE_FLOORS.find(f => f.id === btn.dataset.floor);
        if (!floor || (app.state.unlockedFloors || []).includes(floor.id)) return;
        if (app.state.stars < floor.unlockStars) {
          audio.miss();
          showToast(`소망 별이 ⭐${floor.unlockStars - app.state.stars}개 더 필요해요! 마법요리 주문·일일미션으로 모아보세요!`);
          return;
        }
        audio.fanfare();
        app.state.stars -= floor.unlockStars;
        app.state.unlockedFloors.push(floor.id);
        saveState(app.state);
        openRewardModal({
          hero: floor.icon,
          badge: '🏡 셰어하우스 확장 완료!',
          title: `${floor.name} 오픈!`,
          desc: `${floor.desc} 이제 새로운 고양이 가족을 맞이하고 방치 수익도 +3.0/초 올라가요!`,
          btnText: '새 공간 구경하기 ✨'
        });
        render();
        return;
      }

      case 'spawn-item':
        spawnMergeItem(btn.dataset.chain);
        return;

      case 'auto-merge':
        runAutoMerge();
        return;

      case 'deliver-order':
        deliverOrder(btn.dataset.orderId);
        return;

      case 'sell-merge-cell':
        sellMergeCell(Number(btn.dataset.cellIdx));
        return;

      case 'pet-all':
        petAllCats();
        return;

      case 'toggle-snacks':
        audio.pop();
        app.showSnacks = !app.showSnacks;
        if (app.showSnacks) app.showDecorPanel = false;
        render();
        return;

      case 'toggle-decor':
        audio.pop();
        app.showDecorPanel = !app.showDecorPanel;
        if (app.showDecorPanel) app.showSnacks = false;
        render();
        return;

      case 'give-snack':
        giveSnack(btn.dataset.snackId);
        return;

      case 'goto-tab':
        audio.pop();
        switchTab(btn.dataset.tab);
        return;

      case 'select-wardrobe-cat':
        audio.pop();
        app.activeWardrobeCat = btn.dataset.wcat || 'all';
        render();
        return;

      case 'deliver-daily-guest': {
        const dateKey = app.state.daily?.dateKey || getTodayKey();
        const guest = getTodayGuest(dateKey);
        if (app.state.daily.guestClaimed) return;
        const pos = (app.state.mergeBoard || []).indexOf(guest.item);
        if (pos === -1) {
          audio.miss();
          showToast(`마법요리 보드에 '${guest.itemName}'이(가) 필요해요!`);
          return;
        }
        app.state.mergeBoard[pos] = null;
        app.state.daily.guestClaimed = true;
        app.state.stars += guest.rewardStars;
        app.state.jelly += guest.rewardJelly;
        app.state.hearts += 5;
        app.state.stats.totalJellyEarned += guest.rewardJelly;
        audio.fanfare();
        saveState(app.state);
        openRewardModal({
          hero: '💌',
          badge: '오늘의 손님 감사 선물',
          title: `${guest.itemName} 전달 완료!`,
          desc: '오늘의 손님 냥이가 너무 행복해하며 특별 선물을 남겼어요 💛',
          stars: guest.rewardStars,
          jelly: guest.rewardJelly,
          hearts: 5,
          btnText: '확인 💛'
        });
        render();
        return;
      }

      case 'trigger-secret-cat': {
        if (!Array.isArray(app.state.unlockedCoupons)) app.state.unlockedCoupons = [];
        const cp = FAMILY_COUPONS.find(c => c.id === 'coupon_secret_cat');
        const isFirst = !app.state.unlockedCoupons.includes('coupon_secret_cat');
        if (isFirst) {
          app.state.unlockedCoupons.push('coupon_secret_cat');
          app.state.stars += 15;
          app.state.jelly += 300;
          saveState(app.state);
        }
        audio.fanfare();
        openRewardModal({
          hero: cp?.icon || '💝',
          badge: isFirst ? '✨ 가족 전용 이스터에그 발견!' : '💝 언제나 간직하는 쿠폰',
          title: cp?.title || '우리 가족 사랑해 깜짝 쿠폰',
          desc: cp?.desc || '세상에서 제일 멋진 우리 와이프, 언제나 고맙고 사랑해 💕',
          stars: isFirst ? 15 : 0,
          jelly: isFirst ? 300 : 0,
          btnText: '고마워, 힘낼게! 💛'
        });
        render();
        return;
      }

      case 'reset-puzzle-zoom':
        audio.pop();
        resetPuzzleZoom();
        return;

      case 'hidden-item-hint':
        audio.pop();
        showToast('💎 오늘의 그림찾기(6판) + 일일 미션(6개)을 모두 완수하면 해금되는 전설 히든 아이템이에요!');
        return;

      case 'claim-daily-hidden': {
        const hp = getDailyHiddenProgress(app.state);
        if (!hp.ready) {
          audio.miss();
          showToast('오늘의 그림찾기(6/6)와 일일 미션(6/6)을 모두 달성해야 열 수 있어요!');
          return;
        }
        audio.fanfare();
        app.state.daily.hiddenClaimed = true;
        if (!Array.isArray(app.state.unlockedHiddenItems)) app.state.unlockedHiddenItems = [];
        if (!app.state.costumeCounts) app.state.costumeCounts = {};

        const nextHidden = HIDDEN_REWARD_POOL.find(h => !app.state.unlockedHiddenItems.includes(h.id));
        if (nextHidden) {
          app.state.unlockedHiddenItems.push(nextHidden.id);
          if (nextHidden.kind === 'costume') {
            if (!app.state.ownedCostumes.includes(nextHidden.id)) app.state.ownedCostumes.push(nextHidden.id);
            app.state.costumeCounts[nextHidden.id] = (app.state.costumeCounts[nextHidden.id] || 0) + 1;
          } else {
            if (!app.state.ownedFurniture.includes(nextHidden.id)) app.state.ownedFurniture.push(nextHidden.id);
          }
          app.state.stars += 25;
          app.state.jelly += 500;
          app.state.hearts += 20;
          app.state.stats.totalJellyEarned += 500;
          saveState(app.state);
          openRewardModal({
            hero: nextHidden.icon,
            badge: `💎 히든 전설 획득! (${app.state.unlockedHiddenItems.length}/${HIDDEN_REWARD_POOL.length})`,
            title: `${nextHidden.name}`,
            desc: `[${nextHidden.sub}]이(가) 추가되었어요! (코스튬은 보유 수량만큼 착용 가능)`,
            stars: 25,
            jelly: 500,
            hearts: 20,
            btnText: '확인 💎'
          });
        } else {
          // 12종 모두 수집 후에는 히든 전설 코스튬 +1개 추가 증정 (다른 고양이에게도 착용 가능!)
          const hiddenCostumePool = HIDDEN_REWARD_POOL.filter(h => h.kind === 'costume');
          const bonusItem = hiddenCostumePool[Math.floor(Math.random() * hiddenCostumePool.length)];
          app.state.costumeCounts[bonusItem.id] = (app.state.costumeCounts[bonusItem.id] || 1) + 1;
          app.state.stars += 45;
          app.state.jelly += 1200;
          app.state.energy = Math.min(getMaxEnergy(app.state) + 30, app.state.energy + 30);
          app.state.hearts += 35;
          app.state.stats.totalJellyEarned += 1200;
          saveState(app.state);
          openRewardModal({
            hero: bonusItem.icon,
            badge: `💎 히든 코스튬 +1 추가 획득! (총 ×${app.state.costumeCounts[bonusItem.id]})`,
            title: `${bonusItem.name} ×1 추가!`,
            desc: `이제 여러 마리 고양이에게 '${bonusItem.name}'을(를) 함께 입혀줄 수 있어요!`,
            stars: 45,
            jelly: 1200,
            energy: 30,
            hearts: 35,
            btnText: '확인 💛'
          });
        }
        render();
        return;
      }

      case 'open-rename-cat':
        audio.pop();
        app.modal = { type: 'rename-cat', catId: btn.dataset.catId };
        renderModal();
        setTimeout(() => {
          const inp = document.getElementById('renameCatInput');
          if (inp) { inp.focus(); inp.select(); }
        }, 60);
        return;

      case 'confirm-rename-cat': {
        const catId = btn.dataset.catId;
        const inp = document.getElementById('renameCatInput');
        const val = (inp?.value || '').trim();
        if (!val) {
          audio.miss();
          showToast('이름을 1자 이상 입력해 주세요!');
          return;
        }
        if (!app.state.catNames) app.state.catNames = {};
        app.state.catNames[catId] = val;
        app.modal = null;
        audio.chime();
        saveState(app.state);
        showToast(`✏️ 고양이 이름을 '${val}'(으)로 바꿨어요!`);
        render();
        return;
      }

      case 'reset-cat-name': {
        const catId = btn.dataset.catId;
        const cat = CATS.find(c => c.id === catId);
        if (app.state.catNames) delete app.state.catNames[catId];
        app.modal = null;
        audio.pop();
        saveState(app.state);
        showToast(`기본 이름 '${cat?.name || ''}'(으)로 되돌렸어요!`);
        render();
        return;
      }

      case 'revive-puzzle': {
        const m = app.modal;
        if (!m || m.type !== 'puzzle-fail') return;
        if (app.state.jelly < 50) {
          audio.miss();
          showToast('젤리가 🐾 50개 필요해요!');
          return;
        }
        app.state.jelly -= 50;
        app.state.daily.stageLives[m.stageId] = 3;
        app.modal = null;
        audio.chime();
        saveState(app.state);
        showToast('❤️ 집중력 하트 +3 충전! 이어서 찾아보세요!');
        render();
        return;
      }

      case 'restart-puzzle': {
        const m = app.modal;
        if (!m || m.type !== 'puzzle-fail') return;
        if (m.kind === 'hidden') delete app.state.daily.inProgressHidden[m.stageId];
        else delete app.state.daily.inProgressDiff[m.stageId];
        delete app.state.daily.stageMistakes[m.stageId];
        delete app.state.daily.stageLives[m.stageId];
        delete app.state.daily.stageCombo[m.stageId];
        app.modal = null;
        resetPuzzleZoom();
        audio.pop();
        saveState(app.state);
        showToast('🔄 처음부터 다시 도전!');
        render();
        return;
      }

      case 'pet-cat-card':
        petCat(btn.dataset.catId, false);
        return;

      case 'toggle-wardrobe':
        audio.pop();
        app.selectedWardrobeCatId = app.selectedWardrobeCatId === btn.dataset.catId ? null : btn.dataset.catId;
        app.selectedDiaryCatId = null;
        render();
        return;

      case 'toggle-diary':
        audio.pop();
        app.selectedDiaryCatId = app.selectedDiaryCatId === btn.dataset.catId ? null : btn.dataset.catId;
        app.selectedWardrobeCatId = null;
        render();
        return;

      case 'buy-costume':
      case 'buy-costume-extra': {
        const co = COSTUMES.find(c => c.id === btn.dataset.costumeId);
        const catId = btn.dataset.catId;
        if (!co || co.isHidden) return;
        if (co.costType === 'stars') {
          if (app.state.stars < co.cost) {
            audio.miss();
            showToast(`소망 별이 ⭐${co.cost - app.state.stars}개 더 필요해요!`);
            return;
          }
          app.state.stars -= co.cost;
        } else {
          if (app.state.jelly < co.cost) {
            audio.miss();
            showToast(`젤리가 🐾${formatNum(co.cost - app.state.jelly)}개 더 필요해요!`);
            return;
          }
          app.state.jelly -= co.cost;
        }
        audio.fanfare();
        if (!app.state.costumeCounts) app.state.costumeCounts = {};
        app.state.costumeCounts[co.id] = (app.state.costumeCounts[co.id] || 0) + 1;
        if (!app.state.ownedCostumes.includes(co.id)) app.state.ownedCostumes.push(co.id);
        if (app.state.catCostumes[catId] !== co.id) {
          app.state.catCostumes[catId] = co.id;
        }
        saveState(app.state);
        showToast(`🎀 '${co.name}' 구매 완료! (보유 ×${app.state.costumeCounts[co.id]})`);
        render();
        return;
      }

      case 'equip-costume': {
        const co = COSTUMES.find(c => c.id === btn.dataset.costumeId);
        const catId = btn.dataset.catId;
        if (!co) return;
        if (co.id !== 'none' && app.state.catCostumes[catId] !== co.id) {
          const inv = getCostumeInventoryInfo(co.id, app.state);
          if (inv.free <= 0) {
            audio.miss();
            showToast(`보유 수량(${inv.owned}개)을 모두 착용 중이에요! 옮겨 입히거나 추가 구매해 주세요.`);
            return;
          }
        }
        audio.pop();
        app.state.catCostumes[catId] = co.id;
        saveState(app.state);
        showToast(`👒 '${co.name}' 착용 완료!`);
        render();
        return;
      }

      case 'swap-costume': {
        const co = COSTUMES.find(c => c.id === btn.dataset.costumeId);
        const catId = btn.dataset.catId;
        const fromCatId = btn.dataset.fromCat;
        if (!co || !fromCatId) return;
        const inv = getCostumeInventoryInfo(co.id, app.state);
        if (inv.owned <= 0) return;
        // 기존 착용 고양이에게서 벗기고 새 고양이에게 입힘 (1개=1마리 엄격 유지!)
        app.state.catCostumes[fromCatId] = 'none';
        app.state.catCostumes[catId] = co.id;
        audio.pop();
        saveState(app.state);
        const fromName = getCatDisplayName(fromCatId, app.state);
        const toName = getCatDisplayName(catId, app.state);
        showToast(`🔄 '${co.name}' ${fromName} → ${toName} 옮겨 입혔어요! (보유 ×${inv.owned})`);
        render();
        return;
      }

      case 'adopt-cat': {
        const cat = CATS.find(c => c.id === btn.dataset.catId);
        if (!cat || app.state.ownedCats.includes(cat.id)) return;
        if (cat.requireFloor && !(app.state.unlockedFloors || []).includes(cat.requireFloor)) {
          audio.miss();
          showToast('먼저 해당 층을 소망 별로 확장해 주세요!');
          return;
        }
        if (app.state.jelly < cat.cost) {
          audio.miss();
          showToast(`젤리가 ${formatNum(cat.cost - app.state.jelly)}개 더 필요해요 🐾`);
          return;
        }
        audio.fanfare();
        app.state.jelly -= cat.cost;
        app.state.ownedCats.push(cat.id);
        app.state.catExp[cat.id] = 0;
        app.state.catCostumes[cat.id] = 'none';
        if (!app.state.catCare) app.state.catCare = {};
        app.state.catCare[cat.id] = { lastFedAt: Date.now(), lastPetAt: Date.now() };
        saveState(app.state);
        openRewardModal({
          hero: '🐱',
          badge: `🪄 ${cat.magicTitle} 활성화!`,
          title: `${cat.name}가 가족이 되었어요!`,
          desc: `${cat.breed} '${cat.name}'이(가) 셰어하우스에 입주했어요! (${cat.magicDesc})`,
          btnText: '반가워, 고양이! 💕'
        });
        render();
        return;
      }

      case 'select-decor-cat':
        audio.pop();
        app.activeDecorCat = btn.dataset.cat;
        render();
        return;

      case 'buy-furn': {
        const item = FURNITURE.find(f => f.id === btn.dataset.furnId);
        if (!item || app.state.ownedFurniture.includes(item.id)) return;
        if (app.state.jelly < item.cost) {
          audio.miss();
          showToast(`젤리가 ${formatNum(item.cost - app.state.jelly)}개 더 필요해요 🐾`);
          return;
        }
        audio.chime();
        app.state.jelly -= item.cost;
        app.state.ownedFurniture.push(item.id);
        app.state.equipped[item.category] = item.id;
        saveState(app.state);
        showToast(`✨ '${item.name}' 구매 및 배치 완료!`);
        render();
        return;
      }

      case 'equip-furn': {
        const item = FURNITURE.find(f => f.id === btn.dataset.furnId);
        if (!item || !app.state.ownedFurniture.includes(item.id)) return;
        audio.pop();
        app.state.equipped[item.category] = item.id;
        saveState(app.state);
        showToast(`🏡 '${item.name}' 배치했어요!`);
        render();
        return;
      }

      case 'set-minigame-tab':
        audio.pop();
        app.minigameTab = btn.dataset.tab;
        render();
        return;

      case 'start-hidden':
        audio.pop();
        app.activeHiddenId = btn.dataset.stageId;
        app.activeDiffId = null;
        app.hintTarget = null;
        resetPuzzleZoom();
        render();
        mainEl.scrollTop = 0;
        return;

      case 'start-diff':
        audio.pop();
        app.activeDiffId = btn.dataset.stageId;
        app.activeHiddenId = null;
        app.hintTarget = null;
        resetPuzzleZoom();
        render();
        mainEl.scrollTop = 0;
        return;

      case 'exit-minigame':
        audio.pop();
        app.activeHiddenId = null;
        app.activeDiffId = null;
        app.hintTarget = null;
        resetPuzzleZoom();
        saveState(app.state);
        render();
        return;

      case 'use-hint':
        useHint();
        return;

      case 'set-album-tab':
        audio.pop();
        app.albumSubTab = btn.dataset.tab;
        render();
        return;

      case 'claim-daily-quest': {
        const q = DAILY_QUESTS.find(item => item.id === btn.dataset.questId);
        if (!q || app.state.daily.claimedQuests.includes(q.id) || q.getVal(app.state) < q.target) return;
        audio.fanfare();
        app.state.daily.claimedQuests.push(q.id);
        app.state.stars += q.rewardStars;
        app.state.jelly += q.rewardJelly;
        app.state.energy = Math.min(getMaxEnergy(app.state) + 20, app.state.energy + q.rewardEnergy);
        app.state.stats.totalJellyEarned += q.rewardJelly;
        saveState(app.state);
        openRewardModal({
          hero: q.icon,
          badge: `📋 일일 미션 달성 (${app.state.daily.claimedQuests.length}/${DAILY_QUESTS.length})`,
          title: `${q.title}`,
          desc: '오늘의 미션을 멋지게 해냈어요! 완료 개수를 채워 상단 보물상자도 열어보세요 🎁',
          stars: q.rewardStars,
          jelly: q.rewardJelly,
          energy: q.rewardEnergy,
          btnText: '확인 💛'
        });
        render();
        return;
      }

      case 'claim-daily-milestone': {
        const ms = DAILY_MILESTONES.find(item => item.id === btn.dataset.msId);
        const claimedQ = (app.state.daily.claimedQuests || []).length;
        if (!ms || claimedQ < ms.need || app.state.daily.claimedMilestones.includes(ms.id)) return;
        audio.fanfare();
        app.state.daily.claimedMilestones.push(ms.id);
        app.state.stars += ms.rewardStars;
        app.state.jelly += ms.rewardJelly;
        app.state.energy = Math.min(getMaxEnergy(app.state) + 25, app.state.energy + ms.rewardEnergy);
        app.state.hearts += ms.rewardHearts;
        app.state.stats.totalJellyEarned += ms.rewardJelly;

        if (ms.id === 'ms_6') {
          app.state.stats.dailyAllClearCount = (app.state.stats.dailyAllClearCount || 0) + 1;
          app.state.stats.dailyStreak = (app.state.stats.dailyStreak || 0) + 1;
        }
        saveState(app.state);
        openRewardModal({
          hero: ms.icon,
          badge: ms.id === 'ms_6' ? `🔥 ${app.state.stats.dailyStreak}일 연속 올클리어!` : `🎁 일일 ${ms.need}개 달성 상자`,
          title: `${ms.label} 보물상자 오픈!`,
          desc: ms.id === 'ms_6'
            ? '오늘의 모든 일일 미션을 정복했어요! 정말 대단해요 👑💛'
            : '꾸준한 도전으로 반짝이는 선물을 얻었어요!',
          stars: ms.rewardStars,
          jelly: ms.rewardJelly,
          energy: ms.rewardEnergy,
          hearts: ms.rewardHearts,
          btnText: '확인 💛'
        });
        render();
        return;
      }

      case 'claim-ach': {
        const ach = ACHIEVEMENTS.find(a => a.id === btn.dataset.achId);
        if (!ach || app.state.claimedAchievements.includes(ach.id) || !ach.check(app.state)) return;
        audio.fanfare();
        app.state.claimedAchievements.push(ach.id);
        app.state.jelly += ach.rewardJelly;
        app.state.stars += (ach.rewardStars || 10);
        app.state.hearts += ach.rewardHearts;
        app.state.stats.totalJellyEarned += ach.rewardJelly;
        saveState(app.state);
        openRewardModal({
          hero: '🏆',
          badge: '마스터 업적 달성!',
          title: ach.title,
          desc: `${ach.desc} 목표를 이뤄냈어요! 소중한 보상을 드려요 ✨`,
          stars: ach.rewardStars || 10,
          jelly: ach.rewardJelly,
          hearts: ach.rewardHearts,
          btnText: '확인 💛'
        });
        render();
        return;
      }

      case 'toggle-sound':
        app.state.settings.sound = !app.state.settings.sound;
        audio.setEnabled(app.state.settings.sound);
        if (app.state.settings.sound) audio.pop();
        saveState(app.state);
        render();
        return;

      case 'set-time':
        audio.pop();
        app.state.settings.timeOverride = btn.dataset.time;
        saveState(app.state);
        showToast('창밖 하늘 분위기를 바꿨어요!');
        render();
        return;

      case 'save-nickname': {
        const input = document.getElementById('nicknameInput');
        const val = (input?.value || '').trim();
        if (!val) return;
        audio.chime();
        app.state.settings.nickname = val;
        saveState(app.state);
        showToast(`이제 고양이들이 '${val}'(이)라고 불러줄게요 💛`);
        render();
        return;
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
        return;
      }

      case 'open-restore':
        audio.pop();
        app.modal = { type: 'restore' };
        renderModal();
        return;

      case 'confirm-restore': {
        const ta = document.getElementById('restoreCodeInput');
        const restored = importSaveCode(ta?.value || '');
        if (!restored) {
          audio.miss();
          showToast('올바른 백업 코드가 아니에요. NYANG1: 으로 시작하는 코드를 넣어주세요!');
          return;
        }
        audio.fanfare();
        app.state = restored;
        audio.setEnabled(app.state.settings.sound);
        app.modal = null;
        showToast('✨ 게임 데이터를 성공적으로 복원했어요!');
        render();
        return;
      }
    }
  }

  // 1. 머지 보드 셀 탭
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

  // 2. 숨은그림 SVG 클릭
  const hiddenSvg = e.target.closest('#hiddenSvg');
  if (hiddenSvg) {
    handleHiddenTap(hiddenSvg, e.clientX, e.clientY);
    return;
  }

  // 3. 틀린그림 SVG 클릭
  const diffSvg = e.target.closest('.diff-svg');
  if (diffSvg) {
    handleDiffTap(diffSvg, e.clientX, e.clientY);
    return;
  }

  // 4. 방 안 고양이 클릭
  const catSprite = e.target.closest('.cat-interactive');
  if (catSprite && catSprite.dataset.catId) {
    const xPct = parseFloat(catSprite.style.left) || 50;
    const yPct = parseFloat(catSprite.style.top) || 74;
    petCat(catSprite.dataset.catId, true, { xPct, yPct });
    return;
  }

  // 5. 하단 네비게이션 탭
  const navBtn = e.target.closest('.nav-btn');
  if (navBtn) {
    audio.pop();
    switchTab(navBtn.dataset.tab);
    return;
  }
});

// ===== 탭 좌우 스와이프 제스처 (부드러운 앱 전환) =====
let tabSwipe = null;

mainEl.addEventListener('touchstart', (e) => {
  if (app.modal || app.activeHiddenId || app.activeDiffId) return;
  if (e.touches.length !== 1) return;
  // 머지 그리드, 퍼즐 SVG, 가로 스크롤 탭바, 입력창 내부에서는 탭 스와이프 비활성화
  if (e.target.closest('.merge-grid, .puzzle-svg, .wardrobe-cat-tabs, .cat-pills-scroll, input, textarea')) return;
  const t = e.touches[0];
  tabSwipe = { x: t.clientX, y: t.clientY, dx: 0, locked: false, cancelled: false };
}, { passive: true });

mainEl.addEventListener('touchmove', (e) => {
  if (!tabSwipe || tabSwipe.cancelled || e.touches.length !== 1) return;
  const t = e.touches[0];
  const dx = t.clientX - tabSwipe.x;
  const dy = t.clientY - tabSwipe.y;

  if (!tabSwipe.locked) {
    if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
      tabSwipe.cancelled = true;
      return;
    }
    if (Math.abs(dx) > 18 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      tabSwipe.locked = true;
    }
  }

  if (tabSwipe.locked) {
    tabSwipe.dx = dx;
    const curIdx = TAB_ORDER.indexOf(app.activeTab);
    const atEdge = (curIdx === 0 && dx > 0) || (curIdx === TAB_ORDER.length - 1 && dx < 0);
    const damped = Math.max(-72, Math.min(72, dx * (atEdge ? 0.14 : 0.34)));
    const viewEl = mainEl.firstElementChild;
    if (viewEl) {
      viewEl.style.transition = 'none';
      viewEl.style.transform = `translateX(${damped}px)`;
    }
  }
}, { passive: true });

function endTabSwipe() {
  if (!tabSwipe) return;
  const { dx, locked, cancelled } = tabSwipe;
  tabSwipe = null;

  const viewEl = mainEl.firstElementChild;
  if (locked && !cancelled && Math.abs(dx) >= 56) {
    const curIdx = TAB_ORDER.indexOf(app.activeTab);
    const nextIdx = dx < 0 ? curIdx + 1 : curIdx - 1;
    if (nextIdx >= 0 && nextIdx < TAB_ORDER.length) {
      audio.pop();
      switchTab(TAB_ORDER[nextIdx]);
      return;
    }
  }
  if (viewEl) {
    viewEl.style.transition = 'transform 0.2s ease';
    viewEl.style.transform = '';
    setTimeout(() => {
      if (viewEl) viewEl.style.transition = '';
    }, 210);
  }
}

mainEl.addEventListener('touchend', endTabSwipe, { passive: true });
mainEl.addEventListener('touchcancel', endTabSwipe, { passive: true });

// ===== 그림찾기 부드러운 핀치 줌 & 드래그 팬 =====
const puzzleZoom = { scale: 1, x: 0, y: 0, mode: null, startDist: 0, startScale: 1, startX: 0, startY: 0, origX: 0, origY: 0, moved: false };

function applyPuzzleZoom() {
  document.querySelectorAll('.zoomable-svg').forEach(svg => {
    svg.style.transform = `translate(${puzzleZoom.x}px, ${puzzleZoom.y}px) scale(${puzzleZoom.scale})`;
  });
}

function resetPuzzleZoom() {
  puzzleZoom.scale = 1;
  puzzleZoom.x = 0;
  puzzleZoom.y = 0;
  applyPuzzleZoom();
}

mainEl.addEventListener('touchstart', (e) => {
  const vp = e.target.closest('.puzzle-zoom-viewport');
  if (!vp) return;
  if (e.touches.length === 2) {
    e.preventDefault();
    const t1 = e.touches[0], t2 = e.touches[1];
    puzzleZoom.mode = 'pinch';
    puzzleZoom.startDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    puzzleZoom.startScale = puzzleZoom.scale;
    puzzleZoom.moved = true;
  } else if (e.touches.length === 1 && puzzleZoom.scale > 1.02) {
    puzzleZoom.mode = 'pan';
    puzzleZoom.startX = e.touches[0].clientX;
    puzzleZoom.startY = e.touches[0].clientY;
    puzzleZoom.origX = puzzleZoom.x;
    puzzleZoom.origY = puzzleZoom.y;
    puzzleZoom.moved = false;
  }
}, { passive: false });

mainEl.addEventListener('touchmove', (e) => {
  if (!puzzleZoom.mode) return;
  if (puzzleZoom.mode === 'pinch' && e.touches.length === 2) {
    e.preventDefault();
    const t1 = e.touches[0], t2 = e.touches[1];
    const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    const nextScale = Math.max(1, Math.min(2.6, puzzleZoom.startScale * (dist / Math.max(10, puzzleZoom.startDist))));
    puzzleZoom.scale = nextScale;
    if (nextScale <= 1.02) {
      puzzleZoom.scale = 1;
      puzzleZoom.x = 0;
      puzzleZoom.y = 0;
    }
    applyPuzzleZoom();
  } else if (puzzleZoom.mode === 'pan' && e.touches.length === 1) {
    const dx = e.touches[0].clientX - puzzleZoom.startX;
    const dy = e.touches[0].clientY - puzzleZoom.startY;
    if (Math.hypot(dx, dy) > 8) puzzleZoom.moved = true;
    if (puzzleZoom.moved) {
      e.preventDefault();
      const maxPan = (puzzleZoom.scale - 1) * 140;
      puzzleZoom.x = Math.max(-maxPan, Math.min(maxPan, puzzleZoom.origX + dx));
      puzzleZoom.y = Math.max(-maxPan, Math.min(maxPan, puzzleZoom.origY + dy));
      applyPuzzleZoom();
    }
  }
}, { passive: false });

mainEl.addEventListener('touchend', () => {
  if (puzzleZoom.moved) {
    app.justDragged = true;
    setTimeout(() => { app.justDragged = false; }, 140);
  }
  puzzleZoom.mode = null;
});

// 방치형 1초 틱 루프 (자동 젤리 수익 + 자동 에너지 회복 + 자정 리셋 감지 + 쿨다운)
let tickCount = 0;
setInterval(() => {
  const rate = getIncomePerSec(app.state);
  app.state.jelly += rate;
  app.state.stats.totalJellyEarned += rate;

  tickCount++;
  const recoverInterval = getEnergyRecoverIntervalSec(app.state);
  const maxE = getMaxEnergy(app.state);
  if (tickCount % recoverInterval === 0 && app.state.energy < maxE) {
    app.state.energy += 1;
    const ep = document.querySelector('.energy-pill strong');
    if (ep) ep.textContent = `${app.state.energy}/${maxE}`;
  }

  // 자정 넘김 체크 (30초마다)
  if (tickCount % 30 === 0) {
    if (ensureDailyState(app.state)) {
      app.activeHiddenId = null;
      app.activeDiffId = null;
      saveState(app.state);
      showToast('🌅 새로운 하루가 시작되었어요! 오늘의 일일 그림찾기와 미션이 도착했어요!');
      render();
      return;
    }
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

// 백그라운드 전환 / 복귀 시 자동 저장 & 오프라인 선물 + 에너지 충전 + 자정 체크
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    app.hiddenAt = Date.now();
    saveState(app.state);
  } else if (app.hiddenAt) {
    const elapsedSec = Math.floor((Date.now() - app.hiddenAt) / 1000);
    app.hiddenAt = null;
    const rolledOver = ensureDailyState(app.state);
    const maxE = getMaxEnergy(app.state);
    const recSec = getEnergyRecoverIntervalSec(app.state);
    const recoveredE = Math.floor(elapsedSec / recSec);
    app.state.energy = Math.min(maxE, app.state.energy + recoveredE);
    if (elapsedSec >= 90) {
      const capped = Math.min(elapsedSec, 8 * 3600);
      const rate = getIncomePerSec(app.state);
      const jelly = Math.max(10, Math.floor(rate * capped * 0.55));
      const hearts = Math.max(1, Math.floor(capped / 1200) * Math.max(1, app.state.ownedCats.length));
      app.modal = { type: 'offline', elapsedSec: capped, jelly, hearts, recoveredEnergy: Math.min(recoveredE, maxE) };
      renderModal();
    }
    if (rolledOver) {
      app.activeHiddenId = null;
      app.activeDiffId = null;
      render();
    } else {
      updateHeaderOnly();
    }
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
