// Vercel Serverless Function: 오락실 미니게임 TOP 10 랭킹 (v123)
//
// GET  /api/arcade-ranking?gameId=<id>&deviceId=<optional>
//   → Google Apps Script(Sheets) 웹훅 action:'arcade_ranking' 으로 해당 미니게임
//     점수 내림차순 TOP 10 (순위·닉네임·점수·달성 시각·isMe) + 내 순위(myRank)를 돌려줍니다.
// POST /api/arcade-ranking  { gameId, deviceId, nickname, score }
//   → 유효성 검사(게임 화이트리스트·유한한 정수 점수·양수·상한) 후 action:'arcade_submit'.
//     같은 (gameId, deviceId) 는 시트 쪽에서 최고 기록일 때만 덮어씁니다.
//
// - 시트 웹훅(SHEET_WEBHOOK_URL·SHEET_WEBHOOK_TOKEN)은 기존 접속 로그와 같은 값을 재사용합니다.
//   별도 환경변수 추가 없이 바로 연결됩니다.
// - 환경변수가 없거나 Apps Script 가 아직 새 버전이 아니면(unknown_action) 게임이 깨지지 않도록
//   HTTP 200 { ok:false, fallback:true, code, rankings:[] } 로 조용히 돌려줍니다.
// - IP·위치·UA 는 저장하지 않습니다. 다른 사람의 deviceId 는 응답에 내려주지 않습니다.

const { createRateLimiter, rejectIfRateLimited } = require('./_ratelimit');

const MAX_BODY_BYTES = 512;
const WEBHOOK_TIMEOUT_MS = 7000;
const MAX_NICKNAME_LEN = 12;
const DEVICE_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const DEFAULT_NICKNAME = '주인님';
const TOP_N = 10;
const MAX_SCORE = 10000000;

// js/games/arcadeCatalog.js 의 ARCADE_GAMES 21종 ID 와 동일 (서버는 ES 모듈을 require 할 수 없어 따로 둡니다)
const ARCADE_GAME_IDS = [
  'sky_jump', 'cloud_flap', 'free_fall',
  'cat_knead', 'food_drop', 'garden_dash', 'snack_slice', 'star_breaker', 'yarn_snake',
  'cake_stack', 'jelly_popper', 'match_tap', 'pastry_2048', 'connect_four', 'nyang_doku',
  'memory_flip', 'find_cup', 'melody_simon', 'color_reflex', 'mouse_tap', 'spot_diff'
];
const GAME_ID_SET = new Set(ARCADE_GAME_IDS);

const rankingReadLimit = createRateLimiter({ limit: 60, windowMs: 60 * 1000 });
const rankingSubmitLimit = createRateLimiter({ limit: 30, windowMs: 60 * 1000 });

function sanitizeDisplayName(val, maxLen = MAX_NICKNAME_LEN) {
  return String(val ?? '').replace(/[<>&"'`]/g, '').trim().slice(0, maxLen);
}

function getWebhookConfig() {
  const url = (process.env.SHEET_WEBHOOK_URL || '').trim();
  const token = (process.env.SHEET_WEBHOOK_TOKEN || '').trim();
  return { url, token, configured: Boolean(url && token) };
}

// 닉네임 1~12자 정제 · 미설정/'주인님'/'엄마'면 손님-{deviceId 앞4자} (api/visit.js 와 같은 규칙)
function resolveRankingNickname(nickname, deviceId) {
  const cleaned = String(nickname ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ');
  const nick = sanitizeDisplayName(cleaned, MAX_NICKNAME_LEN);
  if (nick && nick !== DEFAULT_NICKNAME && nick !== '엄마') return nick;
  const short = String(deviceId || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 4) || '0000';
  return `손님-${short}`;
}

function isValidGameId(gameId) {
  return typeof gameId === 'string' && GAME_ID_SET.has(gameId);
}

// 점수: 1 이상 MAX_SCORE 이하의 정수만 허용 (음수·소수·NaN·Infinity·비정상 값 차단)
function sanitizeScore(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n) || Math.floor(n) !== n || n <= 0 || n > MAX_SCORE) return 0;
  return n;
}

function parseRequestBody(rawBody) {
  if (!rawBody) return {};
  if (typeof rawBody === 'object') return rawBody;
  if (typeof rawBody === 'string') {
    try {
      const parsed = JSON.parse(rawBody);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

function bodySizeBytes(req) {
  const raw = req.body;
  if (typeof raw === 'string') return Buffer.byteLength(raw, 'utf8');
  if (raw && typeof raw === 'object') {
    try { return Buffer.byteLength(JSON.stringify(raw), 'utf8'); } catch { return 0; }
  }
  const len = Number((req.headers && req.headers['content-length']) || 0);
  return Number.isFinite(len) ? len : 0;
}

function getQuery(req) {
  if (req && req.query && typeof req.query === 'object') return req.query;
  try {
    const url = new URL(req && req.url ? req.url : '/', 'https://nyang.local');
    return Object.fromEntries(url.searchParams.entries());
  } catch {
    return {};
  }
}

async function fetchWithTimeout(url, options, timeoutMs = WEBHOOK_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

function normalizeEntry(raw, index, deviceId) {
  const score = Number(raw && raw.score);
  if (!Number.isFinite(score) || score <= 0) return null;
  const rankRaw = Number(raw && raw.rank);
  const rank = Number.isFinite(rankRaw) && rankRaw > 0 ? Math.floor(rankRaw) : index + 1;
  const nickname = sanitizeDisplayName(raw && raw.nickname, MAX_NICKNAME_LEN) || '손님';
  const isMe = Boolean(raw && raw.isMe)
    || (Boolean(deviceId) && String((raw && raw.deviceId) || '') === String(deviceId));
  return {
    rank,
    nickname,
    score: Math.floor(score),
    updatedAt: (raw && typeof raw.updatedAt === 'string') ? raw.updatedAt : null,
    isMe
  };
}

function normalizeRankingData(data, gameId, deviceId) {
  const list = Array.isArray(data && data.rankings) ? data.rankings : [];
  const rankings = list
    .map((r, i) => normalizeEntry(r, i, deviceId))
    .filter(Boolean)
    .slice(0, TOP_N);
  rankings.sort((a, b) => a.rank - b.rank);
  return {
    ok: true,
    configured: true,
    gameId,
    rankings,
    myRank: Number(data && data.myRank) || 0,
    total: Number(data && data.total) || rankings.length,
    generatedAt: (data && data.generatedAt) || null
  };
}

function fallbackBody(gameId, code, extra = {}) {
  return {
    ok: false,
    fallback: true,
    configured: code !== 'not_configured',
    code,
    gameId: gameId || '',
    rankings: [],
    myRank: 0,
    total: 0,
    ...extra
  };
}

async function callWebhook(cfg, payload) {
  let upstream;
  try {
    upstream = await fetchWithTimeout(cfg.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: cfg.token, ...payload })
    });
  } catch {
    const err = new Error('webhook network error');
    err.code = 'network_error';
    throw err;
  }
  if (!upstream.ok) {
    const err = new Error(`webhook HTTP ${upstream.status}`);
    err.code = 'upstream_error';
    throw err;
  }
  let data = null;
  try { data = await upstream.json(); } catch { data = null; }
  if (!data || data.ok === false) {
    const err = new Error(`webhook rejected: ${(data && data.code) || 'unknown'}`);
    err.code = (data && data.code) || 'upstream_rejected';
    throw err;
  }
  return data;
}

function mapWebhookErrorCode(code) {
  if (code === 'unauthorized') return 'webhook_unauthorized';
  if (code === 'unknown_action' || code === 'no_sheet') return 'not_ready';
  return code || 'upstream_error';
}

async function handleGet(req, res) {
  const q = getQuery(req);
  const gameId = String(q.gameId ?? '').trim();
  if (!isValidGameId(gameId)) {
    return res.status(400).json({ ok: false, code: 'bad_game_id', rankings: [] });
  }
  const deviceId = String(q.deviceId ?? '').trim();
  if (deviceId && !DEVICE_ID_RE.test(deviceId)) {
    return res.status(400).json({ ok: false, code: 'bad_device_id', rankings: [] });
  }
  const { url, token, configured } = getWebhookConfig();
  if (!configured) {
    return res.status(200).json(fallbackBody(gameId, 'not_configured'));
  }
  try {
    const data = await callWebhook({ url, token }, {
      action: 'arcade_ranking',
      gameId,
      deviceId
    });
    return res.status(200).json(normalizeRankingData(data, gameId, deviceId));
  } catch (err) {
    const code = mapWebhookErrorCode(err && err.code);
    if (code === 'not_ready') return res.status(200).json(fallbackBody(gameId, 'not_ready'));
    if (code === 'upstream_error') return res.status(200).json(fallbackBody(gameId, 'upstream_error'));
    return res.status(200).json(fallbackBody(gameId, code === 'network_error' ? 'network_error' : code));
  }
}

async function handlePost(req, res) {
  if (bodySizeBytes(req) > MAX_BODY_BYTES) {
    return res.status(413).json({ ok: false, code: 'too_large' });
  }
  const body = parseRequestBody(req.body);
  const gameId = String(body.gameId ?? '').trim();
  if (!isValidGameId(gameId)) {
    return res.status(400).json({ ok: false, code: 'bad_game_id' });
  }
  const deviceId = String(body.deviceId ?? '').trim();
  if (!DEVICE_ID_RE.test(deviceId)) {
    return res.status(400).json({ ok: false, code: 'bad_device_id' });
  }
  const score = sanitizeScore(body.score);
  if (!score) {
    return res.status(400).json({ ok: false, code: 'bad_score' });
  }
  const nickname = resolveRankingNickname(body.nickname, deviceId);
  const { url, token, configured } = getWebhookConfig();
  if (!configured) {
    return res.status(200).json(fallbackBody(gameId, 'not_configured'));
  }
  try {
    const data = await callWebhook({ url, token }, {
      action: 'arcade_submit',
      gameId,
      deviceId,
      nickname,
      score
    });
    return res.status(200).json({
      ok: true,
      configured: true,
      gameId,
      nickname,
      score,
      created: Boolean(data && data.created),
      updated: Boolean(data && data.updated),
      best: Number(data && data.best) || score,
      rank: Number(data && data.rank) || 0,
      total: Number(data && data.total) || 0
    });
  } catch (err) {
    const code = mapWebhookErrorCode(err && err.code);
    if (code === 'not_ready') return res.status(200).json(fallbackBody(gameId, 'not_ready'));
    if (code === 'upstream_error') return res.status(200).json(fallbackBody(gameId, 'upstream_error'));
    return res.status(200).json(fallbackBody(gameId, code === 'network_error' ? 'network_error' : code));
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    if (rejectIfRateLimited(rankingReadLimit, req, res, { ok: false, fallback: true, code: 'rate_limited', rankings: [] })) return;
    return handleGet(req, res);
  }
  if (req.method === 'POST') {
    if (rejectIfRateLimited(rankingSubmitLimit, req, res, { ok: false, fallback: true, code: 'rate_limited' })) return;
    return handlePost(req, res);
  }
  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ ok: false, code: 'method_not_allowed' });
};

// 테스트용 내보내기 (라우트 동작에는 쓰이지 않음)
module.exports.__test = {
  ARCADE_GAME_IDS,
  TOP_N,
  MAX_SCORE,
  sanitizeDisplayName,
  resolveRankingNickname,
  isValidGameId,
  sanitizeScore,
  normalizeEntry,
  normalizeRankingData,
  fallbackBody,
  getWebhookConfig
};
