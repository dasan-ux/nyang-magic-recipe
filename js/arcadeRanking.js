// 냥이네 마법의 레시피 v123 — 오락실 미니게임 TOP 10 랭킹 (Google 시트 웹훅 연동)
//
// - 미니게임 한 판이 끝나면 유효 점수(> 0)를 POST /api/arcade-ranking 으로 백그라운드 제출합니다.
//   실패해도 게임 진행·보상에는 어떤 영향도 주지 않습니다 (모두 조용히 삼킴).
// - 랭킹 모달을 열면 GET /api/arcade-ranking?gameId=…&deviceId=… 으로 TOP 10 을 가져옵니다.
// - deviceId 는 접속 로그와 같은 무작위 기기ID(nyang_device_id_v1)를 재사용합니다 (지문 아님).
// - 보내는 항목은 gameId·deviceId·닉네임·점수뿐입니다. 시각은 서버가 기록합니다.

import { ARCADE_GAMES } from './games/arcadeCatalog.js';
// v127: 1·2·3위 금·은·동 메달을 커스텀 일러스트 아이콘으로 (OS 이모지 🥇🥈🥉 대체)
import { nicon } from './icons.js';
import {
  getOrCreateDeviceId, getVisitNickname, resolveVisitNickname, isValidDeviceId
} from './visitTracker.js';

export const ARCADE_RANKING_ENDPOINT = '/api/arcade-ranking';
export const ARCADE_RANKING_TOP_N = 10;
export const ARCADE_MAX_SCORE = 10000000;
export const ARCADE_RANKING_GAME_IDS = ARCADE_GAMES.map((g) => g.id);
export const RANKING_FETCH_TIMEOUT_MS = 8000;

function resolveStorage(storage) {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function resolveFetch(fetchImpl) {
  if (typeof fetchImpl === 'function') return fetchImpl;
  try {
    if (typeof fetch === 'function') return fetch.bind(globalThis);
  } catch { /* ignore */ }
  return null;
}

export function isValidArcadeGameId(gameId) {
  return typeof gameId === 'string' && ARCADE_RANKING_GAME_IDS.includes(gameId);
}

// 1 이상 ARCADE_MAX_SCORE 이하의 정수만 유효. 그 외(0·음수·소수·NaN·문자)는 0.
export function sanitizeRankingScore(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n) || Math.floor(n) !== n || n <= 0 || n > ARCADE_MAX_SCORE) return 0;
  return n;
}

// 설정에 닉네임을 정했는지 (기본 '주인님'·'엄마'는 미설정 취급)
export function getRankingNickname(state) {
  return getVisitNickname(state);
}

export function isRankingNicknameUnset(state) {
  return !getVisitNickname(state);
}

// 게임 종료 시 제출할 본문. 유효하지 않으면 null.
export function buildRankingSubmitPayload(state, gameId, score, deviceId) {
  if (!isValidArcadeGameId(gameId)) return null;
  const cleanScore = sanitizeRankingScore(score);
  if (!cleanScore) return null;
  if (!isValidDeviceId(deviceId)) return null;
  const nickname = resolveVisitNickname(getRankingNickname(state), deviceId);
  return { gameId, deviceId, nickname, score: cleanScore };
}

export function buildRankingQuery(gameId, deviceId = '') {
  const params = new URLSearchParams();
  params.set('gameId', String(gameId ?? ''));
  if (isValidDeviceId(deviceId)) params.set('deviceId', deviceId);
  return `${ARCADE_RANKING_ENDPOINT}?${params.toString()}`;
}

export function rankMedal(rank) {
  const n = Number(rank);
  if (n === 1) return nicon('medal-gold', 'ar-medal-ico');
  if (n === 2) return nicon('medal-silver', 'ar-medal-ico');
  if (n === 3) return nicon('medal-bronze', 'ar-medal-ico');
  return String(Number.isFinite(n) && n > 0 ? Math.floor(n) : '');
}

export function normalizeRankingEntry(raw, index = 0, deviceId = '') {
  if (!raw || typeof raw !== 'object') return null;
  const score = Number(raw.score);
  if (!Number.isFinite(score) || score <= 0) return null;
  const rankRaw = Number(raw.rank);
  const rank = Number.isFinite(rankRaw) && rankRaw > 0 ? Math.floor(rankRaw) : index + 1;
  const nickname = String(raw.nickname ?? '')
    .replace(/[<>&"'`]/g, '')
    .trim()
    .slice(0, 12) || '손님';
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;
  const isMe = Boolean(raw.isMe)
    || (Boolean(deviceId) && String(raw.deviceId || '') === String(deviceId));
  return { rank, nickname, score: Math.floor(score), updatedAt, isMe };
}

// 서버 응답 → 화면이 쓰는 모양 (TOP 10 까지, 순위 오름차순)
export function normalizeRankingResponse(data, deviceId = '') {
  const d = data && typeof data === 'object' ? data : {};
  const list = Array.isArray(d.rankings) ? d.rankings : [];
  const rankings = list
    .map((r, i) => normalizeRankingEntry(r, i, deviceId))
    .filter(Boolean)
    .slice(0, ARCADE_RANKING_TOP_N)
    .sort((a, b) => a.rank - b.rank);
  return {
    ok: Boolean(d.ok),
    fallback: Boolean(d.fallback) || !d.ok,
    configured: d.configured !== false,
    code: typeof d.code === 'string' ? d.code : '',
    gameId: typeof d.gameId === 'string' ? d.gameId : '',
    rankings,
    myRank: Number(d.myRank) || 0,
    total: Number(d.total) || rankings.length,
    generatedAt: typeof d.generatedAt === 'string' ? d.generatedAt : null
  };
}

function emptyRankingResult(gameId, code) {
  return {
    ok: false, fallback: true, configured: code !== 'not_configured', code,
    gameId: gameId || '', rankings: [], myRank: 0, total: 0, generatedAt: null
  };
}

// GET 랭킹. 절대 throw 하지 않음.
export async function fetchArcadeRanking(gameId, {
  deviceId = null,
  storage = null,
  fetchImpl = null,
  timeoutMs = RANKING_FETCH_TIMEOUT_MS
} = {}) {
  if (!isValidArcadeGameId(gameId)) return emptyRankingResult(gameId, 'bad_game_id');
  const store = resolveStorage(storage);
  const doFetch = resolveFetch(fetchImpl);
  if (!doFetch) return emptyRankingResult(gameId, 'no_fetch');
  const did = isValidDeviceId(deviceId) ? deviceId : getOrCreateDeviceId(store);
  const url = buildRankingQuery(gameId, did);

  let timer = null;
  let controller = null;
  try {
    if (typeof AbortController === 'function' && timeoutMs > 0) {
      controller = new AbortController();
      timer = setTimeout(() => { try { controller.abort(); } catch { /* ignore */ } }, timeoutMs);
    }
    const res = await doFetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller ? controller.signal : undefined
    });
    let data = null;
    try { data = res && typeof res.json === 'function' ? await res.json() : null; } catch { data = null; }
    if (!data || typeof data !== 'object') return emptyRankingResult(gameId, 'bad_response');
    const out = normalizeRankingResponse(data, did);
    if (!out.ok && out.code === 'not_ready') out.configured = true;
    return out;
  } catch {
    return emptyRankingResult(gameId, 'network');
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// POST 점수 제출. 절대 throw 하지 않음. 유효하지 않은 점수는 skipped.
export async function submitArcadeScore(state, gameId, score, {
  storage = null,
  fetchImpl = null,
  deviceId = null,
  timeoutMs = RANKING_FETCH_TIMEOUT_MS
} = {}) {
  const store = resolveStorage(storage);
  const did = isValidDeviceId(deviceId) ? deviceId : getOrCreateDeviceId(store);
  const payload = buildRankingSubmitPayload(state, gameId, score, did);
  if (!payload) return { ok: false, skipped: true, code: 'invalid' };
  const doFetch = resolveFetch(fetchImpl);
  if (!doFetch) return { ok: false, skipped: true, code: 'no_fetch' };

  let timer = null;
  let controller = null;
  try {
    if (typeof AbortController === 'function' && timeoutMs > 0) {
      controller = new AbortController();
      timer = setTimeout(() => { try { controller.abort(); } catch { /* ignore */ } }, timeoutMs);
    }
    const res = await doFetch(ARCADE_RANKING_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
      signal: controller ? controller.signal : undefined
    });
    let data = null;
    try { data = res && typeof res.json === 'function' ? await res.json() : null; } catch { data = null; }
    if (!data || typeof data !== 'object') {
      return { ok: false, fallback: true, code: 'bad_response', gameId, deviceId: did };
    }
    return {
      ok: Boolean(data.ok),
      fallback: Boolean(data.fallback) || !data.ok,
      configured: data.configured !== false,
      code: typeof data.code === 'string' ? data.code : '',
      gameId,
      deviceId: did,
      nickname: payload.nickname,
      score: payload.score,
      best: Number(data.best) || payload.score,
      rank: Number(data.rank) || 0,
      total: Number(data.total) || 0,
      created: Boolean(data.created),
      updated: Boolean(data.updated)
    };
  } catch {
    return { ok: false, fallback: true, code: 'network', gameId, deviceId: did };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// 달성 시각 → '오늘' / '어제' / 'M.D' (KST 기준)
export function formatAchievedDate(iso, nowMs = Date.now()) {
  const t = Date.parse(String(iso ?? ''));
  if (!Number.isFinite(t)) return '';
  const KST = 9 * 60 * 60 * 1000;
  const d = new Date(t + KST);
  const n = new Date(nowMs + KST);
  const key = (x) => `${x.getUTCFullYear()}-${x.getUTCMonth() + 1}-${x.getUTCDate()}`;
  if (key(d) === key(n)) return '오늘';
  if (key(d) === key(new Date(nowMs - 24 * 60 * 60 * 1000 + KST))) return '어제';
  return `${d.getUTCMonth() + 1}.${d.getUTCDate()}`;
}

// 랭킹 모달을 열었을 때 기본으로 보여 줄 미니게임: 마지막으로 플레이한 게임 → 최고 기록이 가장 높은 게임 → 첫 게임
export function pickDefaultRankingGameId(state, lastGameId = null) {
  const ids = ARCADE_RANKING_GAME_IDS;
  if (lastGameId && ids.includes(lastGameId)) return lastGameId;
  const hs = (state && state.arcadeHighScores) || {};
  let bestId = ids[0];
  let bestScore = 0;
  for (const id of ids) {
    const s = Number(hs[id]) || 0;
    if (s > bestScore) { bestScore = s; bestId = id; }
  }
  return bestId;
}
