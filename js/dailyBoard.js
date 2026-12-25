// 냥이네 마법의 레시피 - v113 「오늘의 할 일」 통합 보드
//  · v76의 7일 출석 보드(KST 자정)와 v1~의 state.daily(로컬 자정 일일 미션 6종+마일스톤)를
//    KST 자정(getKstDateKey) 기준 하나의 「오늘의 할 일」로 합쳤다.
//  · 오늘의 할 일 = 7일 출석 도장 1 + 미니 과제 4 + 올클리어 보너스 + 히든 전설 상자(오락실 4종·과제 4/4).
//  · [받을 것 모두 받기] 한 번으로 오늘 받을 수 있는 몫을 정산한다.
//  · v113 재화 밸런스: 일일 별 공급 ★378 → ★~65, 젤리도 대폭 축소.

import { getKstDateKey } from './limitedShop.js';
import { HIDDEN_REWARD_POOL } from './catalog.js';
import { saveState } from './storage.js';
// v99: 행운 별빛 포션(별 획득 +50%)을 출석·퀘스트 보상에도 반영
import { getStarGainMultiplier } from './zoneActivities.js';

// 7일 출석 도장 보상 곡선 (1일차 → 7일차). 7일을 완주한 다음 날은 다시 1일차로 순환한다.
// v113: 일일 별 공급 축소 — 주간 합계 ★76 (구 ★285)
export const STAMP_REWARDS = [
  { day: 1, stars: 5,  jelly: 200 },
  { day: 2, stars: 6,  jelly: 300 },
  { day: 3, stars: 8,  jelly: 400 },
  { day: 4, stars: 10, jelly: 600 },
  { day: 5, stars: 12, jelly: 800 },
  { day: 6, stars: 15, jelly: 1100 },
  { day: 7, stars: 20, jelly: 1600 }
];

// 오늘의 할 일 — 미니 과제 4종 (매일 KST 자정 리셋). v113: 보상 축소 (합계 ★17 · 🐾1,550)
export const BOARD_QUESTS = [
  {
    id: 'pet_cat', icon: '🐾', short: '고양이 쓰다듬기',
    title: '고양이 쓰다듬기 3회', desc: '마을이나 의상실, 방 안에서 냥이를 다정하게 쓰다듬어요',
    target: 3, rewardStars: 4, rewardJelly: 300
  },
  {
    id: 'play_arcade', icon: '🕹️', short: '오락실 한 판',
    title: '오락실 미니게임 1판 플레이', desc: '냥이 오락실에서 좋아하는 미니게임을 한 판 즐겨요',
    target: 1, rewardStars: 5, rewardJelly: 500
  },
  {
    id: 'decor_or_shop', icon: '🛋️', short: '꾸미기·한정 상점',
    title: '꾸미기 배치·변경 또는 오늘의 한정 상점 열기 1회', desc: '방 가구를 배치·변경하거나 오늘의 한정 상점을 열어요',
    target: 1, rewardStars: 4, rewardJelly: 350
  },
  {
    id: 'merge_or_snack', icon: '🍲', short: '레시피 합성·간식',
    title: '가마솥 레시피 합성 또는 고양이 간식 주기 1회', desc: '가마솥에서 재료를 합치거나 냥이에게 간식을 챙겨줘요',
    target: 1, rewardStars: 4, rewardJelly: 400
  }
];

// 4개 과제를 모두 수령하면 한 번 더 받는 올클리어 보너스 (v113: ★40→★6 · 🐾6,000→🐾800)
export const ALL_CLEAR_REWARD = { stars: 6, jelly: 800 };

// 오늘의 히든 전설 상자 (오락실 서로 다른 게임 4종 + 미니 과제 4/4) — v113: ★25→★6 · 🐾500→🐾300
export const HIDDEN_BOX_REWARD = { stars: 6, jelly: 300 };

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

// v113: stats.dailyStreak 은 7일 출석 도장(stampCount)과 같은 뜻으로 맞춘다 (옛 '일일 미션 올클리어 연속' 불일치 해소)
export function syncAttendanceStreak(state) {
  if (!state || typeof state !== 'object') return 0;
  const stamp = Math.max(0, Math.min(STAMP_REWARDS.length, Math.floor(Number(state.dailyBoard?.stampCount) || 0)));
  if (!state.stats || typeof state.stats !== 'object') state.stats = {};
  state.stats.dailyStreak = stamp;
  return stamp;
}

// 매일 KST 자정 리셋:
//  - 날짜가 바뀌면 일일 퀘스트 진행도·수령 기록·올클리어 기록 초기화
//  - 출석 도장(stampCount)은 7일 주기로 이어지고, 7일 완주(stampCount === 7) 뒤 날이 바뀌면 새 1일차로 순환
export function ensureDailyBoardState(state, dateKey = getKstDateKey()) {
  if (!state) return false;
  const prev = sanitizeDailyBoard(state.dailyBoard);
  let rolled = false;
  if (prev.dateKey !== dateKey) {
    const nextStamp = prev.stampCount >= STAMP_REWARDS.length ? 0 : prev.stampCount;
    state.dailyBoard = {
      ...createDailyBoardState(dateKey),
      attendanceDateKey: prev.attendanceDateKey,
      stampCount: nextStamp
    };
    rolled = true;
  } else {
    state.dailyBoard = prev;
  }
  syncAttendanceStreak(state);
  return rolled;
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
  const nextStampReward = STAMP_REWARDS[(nextClaimDay || 1) - 1];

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
    nextStampReward,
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

// 오늘의 히든 전설 상자 해금 진행도 (v113: 통합 '오늘의 할 일' 과제 4/4 + 오락실 서로 다른 게임 4종)
export function getDailyHiddenProgress(state, dateKey = getKstDateKey()) {
  const gamesDone = (state?.daily?.arcadeUnique || []).length;
  const gamesTotal = 4;
  const db = (state?.dailyBoard && state.dailyBoard.dateKey === dateKey)
    ? state.dailyBoard
    : sanitizeDailyBoard(state?.dailyBoard);
  const missionsDone = BOARD_QUESTS.filter(q => Math.max(0, Number(db.counts?.[q.id]) || 0) >= q.target).length;
  const missionsTotal = BOARD_QUESTS.length;
  const claimed = !!(state?.daily?.hiddenClaimed);
  const ready = gamesDone >= gamesTotal && missionsDone >= missionsTotal && !claimed;
  const collectedCount = (state?.unlockedHiddenItems || []).length;
  return {
    puzzlesDone: gamesDone,
    puzzlesTotal: gamesTotal,
    gamesDone,
    gamesTotal,
    missionsDone,
    missionsTotal,
    claimed,
    ready,
    collectedCount,
    totalHiddenItems: HIDDEN_REWARD_POOL.length
  };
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
  syncAttendanceStreak(state);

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

// v113: [받을 것 모두 받기] — 오늘 받을 수 있는 출석 도장 + 완료 과제 + 올클리어 보너스를 한 번에 정산한다.
//  (히든 전설 상자는 HIDDEN_REWARD_POOL 아이템 지급 때문에 app.js 에서 이어서 처리)
export function claimAllToday(state, dateKey = getKstDateKey()) {
  ensureDailyBoardState(state, dateKey);
  const out = {
    ok: false, reason: '', attendance: null, quests: [], allClear: null,
    stars: 0, jelly: 0, count: 0, hiddenReady: getDailyHiddenProgress(state, dateKey).ready
  };
  const att = claimAttendance(state, dateKey);
  if (att.ok) {
    out.attendance = att;
    out.stars += att.stars;
    out.jelly += att.jelly;
    out.count += 1;
  }
  for (const q of BOARD_QUESTS) {
    const r = claimQuest(state, q.id, dateKey);
    if (r.ok) {
      out.quests.push({ id: q.id, short: q.short, icon: q.icon, stars: r.stars, jelly: r.jelly });
      out.stars += r.stars;
      out.jelly += r.jelly;
      out.count += 1;
    }
  }
  const ac = claimAllClear(state, dateKey);
  if (ac.ok) {
    out.allClear = ac;
    out.stars += ac.stars;
    out.jelly += ac.jelly;
    out.count += 1;
  }
  out.ok = out.count > 0;
  if (!out.ok) {
    out.reason = out.hiddenReady ? 'hidden-only' : 'nothing';
  }
  return out;
}

// 오늘의 할 일 한눈요약 (헤더 배지 · 카드 표시용)
export function getTodayTaskSummary(state, dateKey = getKstDateKey()) {
  const status = getDailyBoardStatus(state, dateKey);
  const hidden = getDailyHiddenProgress(state, dateKey);
  const claimable = status.claimableCount + (hidden.ready ? 1 : 0);
  const doneQuests = status.quests.filter(q => q.complete).length;
  return { status, hidden, claimable, doneQuests, totalQuests: BOARD_QUESTS.length };
}
