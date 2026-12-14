// 냥이네 마법의 레시피 - 영구 저장, 오프라인 방치/에너지 회복, 머지 보드 초기화, 백업 코드

import { CATS, MERGE_CHAINS, getIncomePerSec, getMaxEnergy } from './data.js';

const SAVE_KEY = 'nyang_attic_save_v1';
const MAX_OFFLINE_SEC = 12 * 3600; // 최대 12시간 누적
export const BOARD_SIZE = 25; // 5x5 모바일 한 손 최적화 머지 보드!

export function generateOrder(state, idxSeed = 0) {
  const catPool = CATS;
  const cat = catPool[(Math.floor(Math.random() * catPool.length) + idxSeed) % catPool.length];
  const completedCount = state?.stats?.ordersCompleted || 0;

  // 초반에는 쉽고 친근한 Lv.2~3 주문, 진행될수록 Lv.3~5 + 2개 조합 주문 등장!
  const chains = ['soup', 'bakery', 'tea'];
  const pickChain = () => chains[Math.floor(Math.random() * chains.length)];

  const reqs = [];
  const c1 = pickChain();
  const maxLv1 = Math.min(MERGE_CHAINS[c1].items.length, completedCount < 2 ? 2 : (completedCount < 6 ? 3 : 4));
  const minLv1 = completedCount < 2 ? 2 : 2;
  const lv1 = minLv1 + Math.floor(Math.random() * (maxLv1 - minLv1 + 1));
  reqs.push(`${c1}_${lv1}`);

  // 2개짜리 주문 (3번 완료 이후 55% 확률)
  if (completedCount >= 2 && Math.random() < 0.55) {
    let c2 = pickChain();
    if (c2 === c1) c2 = chains[(chains.indexOf(c1) + 1) % chains.length];
    const lv2 = 2 + Math.floor(Math.random() * Math.min(2, completedCount < 6 ? 1 : 2));
    reqs.push(`${c2}_${lv2}`);
  }

  // 보상 계산
  let starSum = 0;
  let jellySum = 0;
  for (const id of reqs) {
    const lv = Number(id.split('_')[1]) || 2;
    starSum += Math.round(4 * Math.pow(1.9, lv - 1));
    jellySum += Math.round(18 * Math.pow(2.0, lv - 1));
  }

  return {
    id: 'ord_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
    catId: cat.id,
    reqs,
    rewardStars: starSum,
    rewardJelly: jellySum
  };
}

export function createInitialBoard() {
  const board = Array(BOARD_SIZE).fill(null);
  // 처음 열었을 때 바로 머지 손맛을 느낄 수 있도록 귀여운 시작 재료 배치!
  board[6] = 'soup_1';
  board[7] = 'soup_1';
  board[11] = 'bakery_1';
  board[12] = 'bakery_1';
  board[16] = 'tea_1';
  board[17] = 'tea_1';
  return board;
}

export function createInitialState() {
  const base = {
    version: 2,
    jelly: 50,
    hearts: 5,
    stars: 10,          // 소망 별 ⭐
    energy: 60,         // 마법 에너지 ⚡
    ownedCats: ['mochi'],
    catExp: { mochi: 0 },
    catCostumes: { mochi: 'chef' }, // 기본으로 모찌에게 귀염 셰프 모자!
    ownedCostumes: ['none', 'chef'],
    unlockedFloors: ['kitchen'],
    ownedFurniture: [
      'wall_cream',
      'win_basic',
      'tower_box',
      'rug_none',
      'plant_none',
      'prop_yarn'
    ],
    equipped: {
      wallpaper: 'wall_cream',
      window: 'win_basic',
      cattower: 'tower_box',
      rug: 'rug_none',
      plant: 'plant_none',
      prop: 'prop_yarn'
    },
    mergeBoard: createInitialBoard(),
    discoveredRecipes: ['soup_1', 'bakery_1', 'tea_1'],
    orders: [],
    completedHidden: [],
    completedDiff: [],
    inProgressHidden: {},
    inProgressDiff: {},
    claimedAchievements: [],
    settings: {
      sound: true,
      timeOverride: 'auto',
      nickname: '엄마'
    },
    stats: {
      totalPets: 0,
      snacksGiven: 0,
      totalJellyEarned: 50,
      hiddenClearedCount: 0,
      diffClearedCount: 0,
      totalMerges: 0,
      ordersCompleted: 0,
      firstPlayedAt: Date.now()
    },
    lastSavedAt: Date.now()
  };

  base.orders = [
    { id: 'ord_init_1', catId: 'mochi', reqs: ['soup_2'], rewardStars: 8, rewardJelly: 35 },
    { id: 'ord_init_2', catId: 'oreo', reqs: ['bakery_2'], rewardStars: 8, rewardJelly: 35 },
    { id: 'ord_init_3', catId: 'kong', reqs: ['tea_2'], rewardStars: 9, rewardJelly: 40 }
  ];
  return base;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return { state: createInitialState(), offlineReward: null };
    }
    const parsed = JSON.parse(raw);
    const base = createInitialState();

    // v1 -> v2 기존 세이브 안전 마이그레이션!
    const state = {
      ...base,
      ...parsed,
      version: 2,
      stars: typeof parsed.stars === 'number' ? parsed.stars : base.stars,
      energy: typeof parsed.energy === 'number' ? parsed.energy : base.energy,
      catCostumes: { ...base.catCostumes, ...(parsed.catCostumes || {}) },
      ownedCostumes: Array.isArray(parsed.ownedCostumes) ? parsed.ownedCostumes : base.ownedCostumes,
      unlockedFloors: Array.isArray(parsed.unlockedFloors) && parsed.unlockedFloors.length > 0 ? parsed.unlockedFloors : base.unlockedFloors,
      mergeBoard: Array.isArray(parsed.mergeBoard) && parsed.mergeBoard.length === BOARD_SIZE ? parsed.mergeBoard : base.mergeBoard,
      discoveredRecipes: Array.isArray(parsed.discoveredRecipes) ? parsed.discoveredRecipes : base.discoveredRecipes,
      orders: Array.isArray(parsed.orders) && parsed.orders.length === 3 ? parsed.orders : base.orders,
      equipped: { ...base.equipped, ...(parsed.equipped || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      catExp: { ...base.catExp, ...(parsed.catExp || {}) },
      inProgressHidden: parsed.inProgressHidden || {},
      inProgressDiff: parsed.inProgressDiff || {}
    };

    // 오프라인 방치 보상 + 에너지 자동 충전
    const now = Date.now();
    const elapsedSec = Math.max(0, Math.floor((now - (state.lastSavedAt || now)) / 1000));
    const maxE = getMaxEnergy(state);
    const recoveredE = Math.floor(elapsedSec / 3);
    state.energy = Math.min(maxE, (state.energy || 0) + recoveredE);

    let offlineReward = null;
    if (elapsedSec >= 60) {
      const cappedSec = Math.min(elapsedSec, MAX_OFFLINE_SEC);
      const rate = getIncomePerSec(state);
      const earnedJelly = Math.max(8, Math.floor(rate * cappedSec * 0.85));
      const earnedHearts = Math.max(1, Math.floor(cappedSec / 900) * Math.max(1, state.ownedCats.length));
      const earnedStars = Math.max(1, Math.floor(cappedSec / 1200));
      offlineReward = {
        elapsedSec: cappedSec,
        jelly: earnedJelly,
        hearts: earnedHearts,
        stars: earnedStars
      };
    }
    state.lastSavedAt = now;
    return { state, offlineReward };
  } catch (e) {
    console.warn('세이브 불러오기 실패, 새 게임 시작:', e);
    return { state: createInitialState(), offlineReward: null };
  }
}

export function saveState(state) {
  try {
    state.lastSavedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('저장 실패:', e);
  }
}

export function exportSaveCode(state) {
  try {
    const json = JSON.stringify(state);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return 'NYANG1:' + btoa(bin);
  } catch (e) {
    return '';
  }
}

export function importSaveCode(code) {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith('NYANG1:')) return null;
    const bin = atob(trimmed.slice(7));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!parsed || !Array.isArray(parsed.ownedCats)) return null;
    const base = createInitialState();
    const merged = {
      ...base,
      ...parsed,
      version: 2,
      catCostumes: { ...base.catCostumes, ...(parsed.catCostumes || {}) },
      ownedCostumes: Array.isArray(parsed.ownedCostumes) ? parsed.ownedCostumes : base.ownedCostumes,
      unlockedFloors: Array.isArray(parsed.unlockedFloors) ? parsed.unlockedFloors : base.unlockedFloors,
      mergeBoard: Array.isArray(parsed.mergeBoard) && parsed.mergeBoard.length === BOARD_SIZE ? parsed.mergeBoard : base.mergeBoard,
      orders: Array.isArray(parsed.orders) && parsed.orders.length === 3 ? parsed.orders : base.orders,
      equipped: { ...base.equipped, ...(parsed.equipped || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      lastSavedAt: Date.now()
    };
    saveState(merged);
    return merged;
  } catch (e) {
    return null;
  }
}

export function formatDuration(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0 && m > 0) return `${h}시간 ${m}분`;
  if (h > 0) return `${h}시간`;
  return `${Math.max(1, m)}분`;
}
