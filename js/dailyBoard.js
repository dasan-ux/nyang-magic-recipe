// 냥이네 마법의 레시피 - v76 「🎁 일일 퀘스트 & 7일 출석 보드」
// 한국 시간(Asia/Seoul, UTC+9) 자정 기준 · 기존 state.daily(일일 미션)와 완전히 분리된 state.dailyBoard에만 저장

import { getKstDateKey } from './limitedShop.js';
import { saveState } from './storage.js';
// v99: 행운 별빛 포션(별 획득 +50%)을 출석·퀘스트 보상에도 반영
import { getStarGainMultiplier } from './zoneActivities.js';

// 7일 출석 도장 보상 곡선 (1일차 → 7일차). 7일을 완주한 다음 날은 다시 1일차로 순환한다.
export const STAMP_REWARDS = [
  { day: 1, stars: 15,  jelly: 2000 },
  { day: 2, stars: 20,  jelly: 3500 },
  { day: 3, stars: 25,  jelly: 5000 },
  { day: 4, stars: 30,  jelly: 8000 },
  { day: 5, stars: 40,  jelly: 12000 },
  { day: 6, stars: 55,  jelly: 18000 },
  { day: 7, stars: 100, jelly: 30000 }
];

// 일일 퀘스트 4종 (매일 KST 자정 리셋)
export const BOARD_QUESTS = [
  {
    id: 'pet_cat', icon: '🐾', short: '고양이 쓰다듬기',
    title: '고양이 쓰다듬기 3회', desc: '마을이나 의상실에서 냥이를 다정하게 쓰다듬어요',
    target: 3, rewardStars: 15, rewardJelly: 1500
  },
  {
    id: 'play_arcade', icon: '🕹️', short: '오락실 한 판',
    title: '오락실 미니게임 1판 플레이', desc: '냥이 오락실에서 좋아하는 미니게임을 한 판 즐겨요',
    target: 1, rewardStars: 25, rewardJelly: 3000
  },
  {
    id: 'decor_or_shop', icon: '🛋️', short: '꾸미기·한정 상점',
    title: '꾸미기 배치·변경 또는 오늘의 한정 상점 열기 1회', desc: '방 가구를 배치·변경하거나 오늘의 한정 상점을 열어요',
    target: 1, rewardStars: 15, rewardJelly: 2000
  },
  {
    id: 'merge_or_snack', icon: '🍲', short: '레시피 합성·간식',
    title: '가마솥 레시피 합성 또는 고양이 간식 주기 1회', desc: '가마솥에서 재료를 합치거나 냥이에게 간식을 챙겨줘요',
    target: 1, rewardStars: 20, rewardJelly: 2500
  }
];

// 4개 퀘스트를 모두 수령하면 한 번 더 받는 올클리어 보너스
export const ALL_CLEAR_REWARD = { stars: 40, jelly: 6000 };

const BOARD_QUEST_BY_ID = Object.fromEntries(BOARD_QUESTS.map(q => [q.id, q]));

// 한국 시간(KST) 기준 YYYY-MM-DD 날짜 키 (dailyBoard 전용 — limitedShop의 getKstDateKey와 같은 규칙)
export function getBoardDateKey(now = Date.now()) {
  return getKstDateKey(now);
}

export function createDailyBoardState(dateKey = getKstDateKey()) {
  return {
    dateKey,
    attendanceDateKey: '',
    stampCount: 0,
    counts: { pet_cat: 0, play_arcade: 0, decor_or_shop: 0, merge_or_snack: 0 },
    claimedQuests: [],
    allClearClaimed: false
  };
}

// 저장된 dailyBoard 값을 안전하게 정리 (알 수 없는 키·범위 밖 값 차단)
export function sanitizeDailyBoard(raw) {
  const base = createDailyBoardState();
  if (!raw || typeof raw !== 'object') return base;

  const counts = {};
  for (const q of BOARD_QUESTS) {
    const n = Math.floor(Number(raw.counts?.[q.id]) || 0);
    counts[q.id] = Math.max(0, Math.min(q.target, n));
  }

  const claimedQuests = Array.isArray(raw.claimedQuests)
    ? Array.from(new Set(raw.claimedQuests.filter(id => BOARD_QUEST_BY_ID[id])))
    : [];

  const stampCount = Math.max(0, Math.min(STAMP_REWARDS.length, Math.floor(Number(raw.stampCount) || 0)));
  const dateKey = (typeof raw.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dateKey)) ? raw.dateKey : base.dateKey;
  const attendanceDateKey = (typeof raw.attendanceDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.attendanceDateKey))
    ? raw.attendanceDateKey : '';

  return {
    dateKey,
    attendanceDateKey,
    stampCount,
    counts,
    claimedQuests,
    allClearClaimed: !!raw.allClearClaimed
  };
}

// 매일 KST 자정 리셋:
//  - 날짜가 바뀌면 일일 퀘스트 진행도·수령 기록·올클리어 기록 초기화
//  - 출석 도장(stampCount)은 7일 주기로 이어지고, 7일 완주(stampCount === 7) 뒤 날이 바뀌면 새 1일차로 순환
export function ensureDailyBoardState(state, dateKey = getKstDateKey()) {
  if (!state) return false;
  const prev = sanitizeDailyBoard(state.dailyBoard);
  if (prev.dateKey !== dateKey) {
    const nextStamp = prev.stampCount >= STAMP_REWARDS.length ? 0 : prev.stampCount;
    state.dailyBoard = {
      ...createDailyBoardState(dateKey),
      attendanceDateKey: prev.attendanceDateKey,
      stampCount: nextStamp
    };
    return true;
  }
  state.dailyBoard = prev;
  return false;
}

// 오늘 보드 전체 상태 (표시용 스냅샷)
export function getDailyBoardStatus(state, dateKey = getKstDateKey()) {
  if (!state.dailyBoard || state.dailyBoard.dateKey !== dateKey) {
    ensureDailyBoardState(state, dateKey);
  }
  const db = state.dailyBoard;
  const claimedToday = db.attendanceDateKey === dateKey;
  const stampCount = Math.max(0, Math.min(STAMP_REWARDS.length, db.stampCount || 0));
  const nextClaimDay = claimedToday ? 0 : (stampCount >= STAMP_REWARDS.length ? 1 : stampCount + 1);

  const quests = BOARD_QUESTS.map(q => {
    const count = Math.max(0, Math.min(q.target, db.counts?.[q.id] || 0));
    const claimed = db.claimedQuests.includes(q.id);
    const complete = count >= q.target;
    return { ...q, count, claimed, complete, ready: complete && !claimed };
  });

  const claimedCount = quests.filter(q => q.claimed).length;
  const allClearClaimed = !!db.allClearClaimed;
  const allClearReady = claimedCount >= quests.length && !allClearClaimed;
  const claimableCount = (claimedToday ? 0 : 1)
    + quests.filter(q => q.ready).length
    + (allClearReady ? 1 : 0);

  return {
    dateKey,
    claimedToday,
    stampCount,
    nextClaimDay,
    quests,
    claimedCount,
    allClearClaimed,
    allClearReady,
    claimableCount
  };
}

// 진입 칩 배지용: 지금 바로 받을 수 있는 보상 개수 (오늘 미출석 1 + 완료 퀘스트 + 올클리어)
export function getClaimableBoardCount(state, dateKey = getKstDateKey()) {
  return getDailyBoardStatus(state, dateKey).claimableCount;
}

// 진행도 연동 훅: 해당 행동이 일어날 때 카운트 증가 + 저장 (기본 save 포함)
// 이미 수령했거나 목표를 채운 퀘스트는 더 이상 세지 않아 불필요한 저장을 하지 않는다.
export function trackDailyEvent(state, key, amount = 1, opts = {}) {
  if (!state || !BOARD_QUEST_BY_ID[key]) return false;
  ensureDailyBoardState(state);
  const db = state.dailyBoard;
  const def = BOARD_QUEST_BY_ID[key];
  if (db.claimedQuests.includes(key)) return false;
  const cur = db.counts[key] || 0;
  if (cur >= def.target) return false;
  const inc = Math.max(1, Math.floor(Number(amount) || 1));
  db.counts[key] = Math.min(def.target, cur + inc);
  if (!opts.noSave) saveState(state);
  return true;
}

// 출석 도장 받기: 하루 1회. 도장을 찍으면 그 날짜 보상을 지급한다.
export function claimAttendance(state, dateKey = getKstDateKey()) {
  ensureDailyBoardState(state, dateKey);
  const db = state.dailyBoard;
  if (db.attendanceDateKey === dateKey) return { ok: false, reason: 'already' };

  const day = db.stampCount >= STAMP_REWARDS.length ? 1 : db.stampCount + 1;
  const reward = STAMP_REWARDS[day - 1];
  db.stampCount = day === 1 ? 1 : db.stampCount + 1;
  db.attendanceDateKey = dateKey;

  const starsGained = Math.round(reward.stars * getStarGainMultiplier(state));
  state.stars = (state.stars || 0) + starsGained;
  state.jelly = (state.jelly || 0) + reward.jelly;
  if (!state.stats) state.stats = {};
  state.stats.totalJellyEarned = (state.stats.totalJellyEarned || 0) + reward.jelly;
  saveState(state);
  return {
    ok: true,
    day,
    stars: starsGained,
    jelly: reward.jelly,
    weekComplete: day === STAMP_REWARDS.length
  };
}

// 일일 퀘스트 보상 받기
export function claimQuest(state, questId, dateKey = getKstDateKey()) {
  ensureDailyBoardState(state, dateKey);
  const def = BOARD_QUEST_BY_ID[questId];
  if (!def) return { ok: false, reason: 'unknown' };
  const db = state.dailyBoard;
  if (db.claimedQuests.includes(questId)) return { ok: false, reason: 'claimed' };
  if ((db.counts[questId] || 0) < def.target) return { ok: false, reason: 'incomplete' };

  db.claimedQuests.push(questId);
  const questStars = Math.round(def.rewardStars * getStarGainMultiplier(state));
  state.stars = (state.stars || 0) + questStars;
  state.jelly = (state.jelly || 0) + def.rewardJelly;
  if (!state.stats) state.stats = {};
  state.stats.totalJellyEarned = (state.stats.totalJellyEarned || 0) + def.rewardJelly;
  saveState(state);
  return {
    ok: true,
    quest: def,
    stars: questStars,
    jelly: def.rewardJelly,
    allQuestsDone: db.claimedQuests.length >= BOARD_QUESTS.length
  };
}

// 올클리어 보너스 받기 (4종 퀘스트 모두 수령 완료 시 1회)
export function claimAllClear(state, dateKey = getKstDateKey()) {
  ensureDailyBoardState(state, dateKey);
  const db = state.dailyBoard;
  if (db.allClearClaimed) return { ok: false, reason: 'claimed' };
  if (db.claimedQuests.length < BOARD_QUESTS.length) return { ok: false, reason: 'incomplete' };

  db.allClearClaimed = true;
  const allClearStars = Math.round(ALL_CLEAR_REWARD.stars * getStarGainMultiplier(state));
  state.stars = (state.stars || 0) + allClearStars;
  state.jelly = (state.jelly || 0) + ALL_CLEAR_REWARD.jelly;
  if (!state.stats) state.stats = {};
  state.stats.totalJellyEarned = (state.stats.totalJellyEarned || 0) + ALL_CLEAR_REWARD.jelly;
  saveState(state);
  return { ok: true, stars: allClearStars, jelly: ALL_CLEAR_REWARD.jelly };
}

