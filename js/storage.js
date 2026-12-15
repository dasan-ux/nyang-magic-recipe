// 냥이네 마법의 레시피 - 영구 저장, 일일 퀘스트/퍼즐 날짜 리셋, 오프라인 보상, 머지 주문 생성, 백업 코드

import { CATS, MERGE_CHAINS, getIncomePerSec, getMaxEnergy } from './data.js';
import { getTodayKey } from './art/hiddenStages.js';

const SAVE_KEY = 'nyang_attic_save_v1';
const MAX_OFFLINE_SEC = 6 * 3600; // 최대 6시간 누적 (적극적 플레이 유도!)
export const BOARD_SIZE = 25;     // 5x5 모바일 한 손 최적화 머지 보드

export function createDailyState(dateKey = getTodayKey()) {
  return {
    dateKey,
    merges: 0,
    orders: 0,
    pets: 0,
    snacks: 0,
    completedHidden: [],        // 오늘 클리어한 숨은그림 stageId 목록
    completedDiff: [],          // 오늘 클리어한 틀린그림 stageId 목록
    inProgressHidden: {},       // { [stageId]: foundIds[] }
    inProgressDiff: {},         // { [stageId]: foundIds[] }
    stageHintsUsed: {},         // { [stageId]: number }
    stageMistakes: {},          // { [stageId]: number }
    stageLives: {},             // { [stageId]: number } (집중력 하트 5개)
    stageCombo: {},             // { [stageId]: number } (연속 정답 콤보)
    claimedQuests: [],          // 오늘 수령한 일일 퀘스트 ID 목록
    claimedMilestones: [],      // 오늘 수령한 마일스톤 상자 ID 목록 ('ms_2', 'ms_4', 'ms_6')
    hiddenClaimed: false,       // 오늘의 완벽한 하루 히든 보물상자 수령 여부
    guestClaimed: false         // 오늘의 손님 특별 주문 완료 여부
  };
}

export function ensureDailyState(state) {
  const today = getTodayKey();
  if (!state.daily || state.daily.dateKey !== today) {
    // 날짜가 바뀌었으면 일일 퀘스트 & 오늘의 그림찾기 초기화!
    const prevDate = state.daily?.dateKey;
    const prevAllCleared = (state.daily?.claimedMilestones || []).includes('ms_6');
    if (prevDate && !prevAllCleared) {
      // 어제 올클리어를 놓쳤으면 연속 스트릭은 유지/초기화 체크
      const dPrev = new Date(prevDate + 'T00:00:00');
      const dNow = new Date(today + 'T00:00:00');
      const gapDays = Math.round((dNow - dPrev) / (1000 * 3600 * 24));
      if (gapDays > 1 && state.stats) {
        state.stats.dailyStreak = 0;
      }
    }
    state.daily = createDailyState(today);
    return true;
  }
  // 누락 필드 보정
  const baseDaily = createDailyState(today);
  state.daily = {
    ...baseDaily,
    ...state.daily,
    completedHidden: Array.isArray(state.daily.completedHidden) ? state.daily.completedHidden : [],
    completedDiff: Array.isArray(state.daily.completedDiff) ? state.daily.completedDiff : [],
    inProgressHidden: state.daily.inProgressHidden || {},
    inProgressDiff: state.daily.inProgressDiff || {},
    stageHintsUsed: state.daily.stageHintsUsed || {},
    stageMistakes: state.daily.stageMistakes || {},
    stageLives: state.daily.stageLives || {},
    stageCombo: state.daily.stageCombo || {},
    claimedQuests: Array.isArray(state.daily.claimedQuests) ? state.daily.claimedQuests : [],
    claimedMilestones: Array.isArray(state.daily.claimedMilestones) ? state.daily.claimedMilestones : [],
    hiddenClaimed: !!state.daily.hiddenClaimed,
    guestClaimed: !!state.daily.guestClaimed
  };
  return false;
}

export function generateOrder(state, idxSeed = 0) {
  const catPool = CATS;
  const cat = catPool[(Math.floor(Math.random() * catPool.length) + idxSeed) % catPool.length];
  const completedCount = state?.stats?.ordersCompleted || 0;

  const chains = ['soup', 'bakery', 'tea'];
  const pickChain = () => chains[Math.floor(Math.random() * chains.length)];

  const reqs = [];
  const c1 = pickChain();
  const chainMax = MERGE_CHAINS[c1].items.length;
  // 도전 의욕을 살리는 중·고급 주문 스케일링 (Lv.3~6 VIP 주문 포함!)
  const maxLv1 = Math.min(chainMax, completedCount < 2 ? 3 : (completedCount < 5 ? 4 : (completedCount < 10 ? 5 : chainMax)));
  const minLv1 = completedCount < 3 ? 2 : (completedCount < 8 ? 3 : 4);
  const lv1 = minLv1 + Math.floor(Math.random() * (Math.max(minLv1, maxLv1) - minLv1 + 1));
  reqs.push(`${c1}_${lv1}`);

  // 2개 조합 주문 (2건 완료 이후 72% 확률)
  if (completedCount >= 2 && Math.random() < 0.72) {
    let c2 = pickChain();
    if (c2 === c1) c2 = chains[(chains.indexOf(c1) + 1) % chains.length];
    const maxLv2 = Math.min(MERGE_CHAINS[c2].items.length, completedCount < 8 ? 3 : 4);
    const lv2 = 2 + Math.floor(Math.random() * (maxLv2 - 2 + 1));
    reqs.push(`${c2}_${lv2}`);
  }

  // 적극적 요리 보상을 푸짐하게! (방치보다 직접 요리가 훨씬 빠르게 성장)
  let starSum = 0;
  let jellySum = 0;
  for (const id of reqs) {
    const lv = Number(id.split('_')[1]) || 2;
    starSum += Math.round(3.0 * Math.pow(1.75, lv - 1));
    jellySum += Math.round(18 * Math.pow(1.95, lv - 1));
  }
  if (reqs.length >= 2) {
    starSum = Math.round(starSum * 1.18);
    jellySum = Math.round(jellySum * 1.2);
  }

  return {
    id: 'ord_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
    catId: cat.id,
    reqs,
    rewardStars: Math.max(4, starSum),
    rewardJelly: Math.max(25, jellySum)
  };
}

export function createInitialBoard() {
  const board = Array(BOARD_SIZE).fill(null);
  board[6] = 'soup_1';
  board[7] = 'soup_1';
  board[11] = 'bakery_1';
  board[12] = 'bakery_1';
  board[16] = 'tea_1';
  board[17] = 'tea_1';
  return board;
}

// 보유 수량 인벤토리 보정 (1개 보유 = 1마리만 착용!)
export function normalizeCostumeInventory(state) {
  if (!state.costumeCounts || typeof state.costumeCounts !== 'object') {
    state.costumeCounts = {};
  }
  const owned = Array.isArray(state.ownedCostumes) ? state.ownedCostumes : ['none', 'chef'];
  for (const coId of owned) {
    if (coId && coId !== 'none' && (!state.costumeCounts[coId] || state.costumeCounts[coId] < 1)) {
      state.costumeCounts[coId] = 1;
    }
  }
  // 보유 수량보다 많은 고양이가 같은 코스튬을 중복 착용한 구버전 세이브 정리
  const usedCounts = {};
  for (const catId of (state.ownedCats || [])) {
    const coId = state.catCostumes?.[catId];
    if (!coId || coId === 'none') continue;
    const cap = state.costumeCounts[coId] || 0;
    const cur = usedCounts[coId] || 0;
    if (cur < cap) {
      usedCounts[coId] = cur + 1;
    } else {
      state.catCostumes[catId] = 'none';
    }
  }
  // ownedCostumes 배열 동기화
  const nextOwned = new Set(['none']);
  Object.entries(state.costumeCounts).forEach(([id, cnt]) => {
    if (cnt > 0) nextOwned.add(id);
  });
  state.ownedCostumes = [...nextOwned];
}

export function createInitialState() {
  const now = Date.now();
  const base = {
    version: 4,
    jelly: 40,
    hearts: 5,
    stars: 8,
    energy: 50,
    ownedCats: ['mochi'],
    catExp: { mochi: 0 },
    catNames: {},
    catCare: { mochi: { lastFedAt: now, lastPetAt: now } },
    catCostumes: { mochi: 'chef' },
    ownedCostumes: ['none', 'chef'],
    costumeCounts: { chef: 1 },
    orderCombo: 0,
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
    daily: createDailyState(),
    unlockedHiddenItems: [],
    unlockedCoupons: [],
    claimedAchievements: [],
    settings: {
      sound: true,
      timeOverride: 'auto',
      nickname: '엄마'
    },
    stats: {
      totalPets: 0,
      snacksGiven: 0,
      totalJellyEarned: 40,
      hiddenClearedCount: 0,
      diffClearedCount: 0,
      perfectPuzzleCount: 0,
      dailyAllClearCount: 0,
      dailyStreak: 0,
      totalMerges: 0,
      ordersCompleted: 0,
      firstPlayedAt: Date.now()
    },
    lastSavedAt: Date.now()
  };

  base.orders = [
    { id: 'ord_init_1', catId: 'mochi', reqs: ['soup_2'], rewardStars: 5, rewardJelly: 28 },
    { id: 'ord_init_2', catId: 'oreo', reqs: ['bakery_2'], rewardStars: 5, rewardJelly: 28 },
    { id: 'ord_init_3', catId: 'kong', reqs: ['tea_2'], rewardStars: 6, rewardJelly: 32 }
  ];
  return base;
}

export function getEnergyRecoverIntervalSec(state) {
  return state.ownedCats.includes('peach') ? 6 : 8;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return { state: createInitialState(), offlineReward: null };
    }
    const parsed = JSON.parse(raw);
    const base = createInitialState();

    // v1/v2/v3 -> v4 안전 마이그레이션
    const state = {
      ...base,
      ...parsed,
      version: 4,
      stars: typeof parsed.stars === 'number' ? parsed.stars : base.stars,
      energy: typeof parsed.energy === 'number' ? parsed.energy : base.energy,
      catCostumes: { ...base.catCostumes, ...(parsed.catCostumes || {}) },
      ownedCostumes: Array.isArray(parsed.ownedCostumes) ? parsed.ownedCostumes : base.ownedCostumes,
      costumeCounts: { ...(parsed.costumeCounts || {}) },
      catNames: { ...(parsed.catNames || {}) },
      catCare: { ...base.catCare, ...(parsed.catCare || {}) },
      orderCombo: typeof parsed.orderCombo === 'number' ? parsed.orderCombo : 0,
      unlockedFloors: Array.isArray(parsed.unlockedFloors) && parsed.unlockedFloors.length > 0 ? parsed.unlockedFloors : base.unlockedFloors,
      mergeBoard: Array.isArray(parsed.mergeBoard) && parsed.mergeBoard.length === BOARD_SIZE ? parsed.mergeBoard : base.mergeBoard,
      discoveredRecipes: Array.isArray(parsed.discoveredRecipes) ? parsed.discoveredRecipes : base.discoveredRecipes,
      orders: Array.isArray(parsed.orders) && parsed.orders.length === 3 ? parsed.orders : base.orders,
      equipped: { ...base.equipped, ...(parsed.equipped || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      catExp: { ...base.catExp, ...(parsed.catExp || {}) },
      unlockedHiddenItems: Array.isArray(parsed.unlockedHiddenItems) ? parsed.unlockedHiddenItems : [],
      unlockedCoupons: Array.isArray(parsed.unlockedCoupons) ? parsed.unlockedCoupons : [],
      daily: parsed.daily || createDailyState()
    };

    normalizeCostumeInventory(state);
    ensureDailyState(state);

    // 오프라인 방치 보상 (최대 6시간, 40% 효율 — 직접 플레이 보상 중심!)
    const now = Date.now();
    const elapsedSec = Math.max(0, Math.floor((now - (state.lastSavedAt || now)) / 1000));
    const maxE = getMaxEnergy(state);
    const recInterval = getEnergyRecoverIntervalSec(state);
    const recoveredE = Math.floor(elapsedSec / recInterval);
    state.energy = Math.min(maxE, (state.energy || 0) + recoveredE);

    let offlineReward = null;
    if (elapsedSec >= 90) {
      const cappedSec = Math.min(elapsedSec, MAX_OFFLINE_SEC);
      const rate = getIncomePerSec(state);
      const earnedJelly = Math.max(10, Math.floor(rate * cappedSec * 0.40));
      const earnedHearts = Math.max(1, Math.floor(cappedSec / 1200) * Math.max(1, state.ownedCats.length));
      offlineReward = {
        elapsedSec: cappedSec,
        jelly: earnedJelly,
        hearts: earnedHearts,
        recoveredEnergy: Math.min(recoveredE, maxE)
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
      version: 4,
      catCostumes: { ...base.catCostumes, ...(parsed.catCostumes || {}) },
      ownedCostumes: Array.isArray(parsed.ownedCostumes) ? parsed.ownedCostumes : base.ownedCostumes,
      costumeCounts: { ...(parsed.costumeCounts || {}) },
      catNames: { ...(parsed.catNames || {}) },
      catCare: { ...base.catCare, ...(parsed.catCare || {}) },
      unlockedFloors: Array.isArray(parsed.unlockedFloors) ? parsed.unlockedFloors : base.unlockedFloors,
      mergeBoard: Array.isArray(parsed.mergeBoard) && parsed.mergeBoard.length === BOARD_SIZE ? parsed.mergeBoard : base.mergeBoard,
      orders: Array.isArray(parsed.orders) && parsed.orders.length === 3 ? parsed.orders : base.orders,
      equipped: { ...base.equipped, ...(parsed.equipped || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      unlockedHiddenItems: Array.isArray(parsed.unlockedHiddenItems) ? parsed.unlockedHiddenItems : [],
      unlockedCoupons: Array.isArray(parsed.unlockedCoupons) ? parsed.unlockedCoupons : [],
      daily: parsed.daily || createDailyState(),
      lastSavedAt: Date.now()
    };
    normalizeCostumeInventory(merged);
    ensureDailyState(merged);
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
