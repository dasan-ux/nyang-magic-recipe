// Vercel Serverless Function: 닉네임 기준 접속 로그 기록 (v114)
//
// POST /api/visit  { nickname, deviceId }
//   → Google Apps Script(Sheets) 웹훅으로 { token, action:'visit', nickname, deviceId, visitedAt } 전달
//
// - 서버 시각(KST ISO, +09:00)으로 기록합니다. 클라이언트가 보낸 시각은 쓰지 않습니다.
// - IP·위치·UA 는 저장하지 않습니다. (레이트리밋 카운터만 인메모리)
// - SHEET_WEBHOOK_URL / SHEET_WEBHOOK_TOKEN 이 없어도 앱이 깨지지 않게 200 { ok:false, configured:false } 로 조용히 끝냅니다.
// - 파일명이 '_'로 시작하지 않으므로 /api/visit 라우트로 노출됩니다.

const { createRateLimiter, rejectIfRateLimited } = require('./_ratelimit');

const MAX_BODY_BYTES = 1024;
const WEBHOOK_TIMEOUT_MS = 6000;
const MAX_NICKNAME_LEN = 12;
const DEVICE_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const DEFAULT_NICKNAME = '주인님';

// IP당 분당 30회
const visitRateLimit = createRateLimiter({ limit: 30, windowMs: 60 * 1000 });

function sanitizeDisplayName(val, maxLen = MAX_NICKNAME_LEN) {
  return String(val ?? '').replace(/[<>&"'`]/g, '').trim().slice(0, maxLen);
}

function getWebhookConfig() {
  const url = (process.env.SHEET_WEBHOOK_URL || '').trim();
  const token = (process.env.SHEET_WEBHOOK_TOKEN || '').trim();
  return { url, token, configured: Boolean(url && token) };
}

// KST ISO (예: 2026-12-25T23:40:12+09:00)
function formatKstIso(date = new Date()) {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${kst.getUTCFullYear()}-${p(kst.getUTCMonth() + 1)}-${p(kst.getUTCDate())}T${p(kst.getUTCHours())}:${p(kst.getUTCMinutes())}:${p(kst.getUTCSeconds())}+09:00`;
}

// 닉네임 1~12자 정제(sanitizeDisplayName 규칙) · 미설정/'주인님'이면 손님-{deviceId 앞4자}
function resolveVisitNickname(nickname, deviceId) {
  const cleaned = String(nickname ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ');
  const nick = sanitizeDisplayName(cleaned, MAX_NICKNAME_LEN);
  if (nick && nick !== DEFAULT_NICKNAME && nick !== '엄마') return nick;
  const short = String(deviceId || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 4) || '0000';
  return `손님-${short}`;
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

async function fetchWithTimeout(url, options, timeoutMs = WEBHOOK_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, code: 'method_not_allowed' });
  }
  if (rejectIfRateLimited(visitRateLimit, req, res, { ok: false, code: 'rate_limited' })) return;

  const { url, token, configured } = getWebhookConfig();
  if (!configured) {
    // 시트 연결 전에도 게임은 아무 영향 없이 조용히 넘어간다
    return res.status(200).json({ ok: false, configured: false });
  }

  if (bodySizeBytes(req) > MAX_BODY_BYTES) {
    return res.status(413).json({ ok: false, code: 'too_large' });
  }

  const body = parseRequestBody(req.body);
  const deviceId = String(body.deviceId ?? '').trim();
  if (!DEVICE_ID_RE.test(deviceId)) {
    return res.status(400).json({ ok: false, code: 'bad_device_id' });
  }
  const nickname = resolveVisitNickname(body.nickname, deviceId);
  const visitedAt = formatKstIso(new Date());

  try {
    const upstream = await fetchWithTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, action: 'visit', nickname, deviceId, visitedAt })
    });
    if (!upstream.ok) {
      return res.status(502).json({ ok: false, code: 'upstream_error' });
    }
    let data = null;
    try { data = await upstream.json(); } catch { data = null; }
    if (data && data.ok === false) {
      const code = data.code === 'unauthorized' ? 'webhook_unauthorized' : (data.code || 'upstream_rejected');
      return res.status(502).json({ ok: false, code });
    }
    return res.status(200).json({ ok: true, configured: true, nickname, visitedAt });
  } catch {
    return res.status(502).json({ ok: false, code: 'network_error' });
  }
};

// 테스트용 내보내기 (라우트 동작에는 쓰이지 않음)
module.exports.__test = {
  sanitizeDisplayName,
  resolveVisitNickname,
  formatKstIso,
  getWebhookConfig,
  MAX_BODY_BYTES,
  DEVICE_ID_RE
};
