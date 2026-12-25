// Vercel Serverless Function: 관리자 로그인 (v114)
// POST /api/admin/login  { username, password }
// - 환경변수 미설정 → 503 { error: '관리자 설정이 아직 완료되지 않았습니다.' } (안전 실패)
// - IP당 분당 5회 레이트리밋 · 실패 메시지 통일 · scryptSync + timingSafeEqual
// - 성공 시 HMAC-SHA256 서명 세션 쿠키 nyang_admin 발급

const { createRateLimiter, rejectIfRateLimited } = require('../_ratelimit');
const auth = require('../_adminAuth');

const MAX_BODY_BYTES = 1024;
const loginRateLimit = createRateLimiter({ limit: 5, windowMs: 60 * 1000 });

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

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  if (rejectIfRateLimited(loginRateLimit, req, res, {
    ok: false,
    error: '로그인 시도가 너무 많아요. 잠시 후 다시 시도해 주세요.',
    code: 'rate_limited'
  })) return;

  const config = auth.getAdminConfig();
  if (!config.configured) {
    return res.status(503).json({ ok: false, error: auth.NOT_CONFIGURED_MESSAGE, code: 'admin_not_configured' });
  }

  if (bodySizeBytes(req) > MAX_BODY_BYTES) {
    return res.status(413).json({ ok: false, error: '요청이 너무 커요.', code: 'too_large' });
  }

  const body = parseRequestBody(req.body);
  const username = String(body.username ?? '').trim();
  const password = String(body.password ?? '');
  if (!username || !password || username.length > 64 || password.length > 200) {
    return res.status(401).json({ ok: false, error: auth.LOGIN_FAILED_MESSAGE });
  }

  const userOk = auth.verifyUsername(username, config.username);
  const passOk = auth.verifyPassword(password, config.passwordHash);
  if (!(userOk && passOk)) {
    // 실패 메시지는 아이디/비밀번호 어느 쪽이 틀렸든 동일
    return res.status(401).json({ ok: false, error: auth.LOGIN_FAILED_MESSAGE });
  }

  const token = auth.createSessionToken(config.username, config.sessionSecret);
  res.setHeader('Set-Cookie', auth.buildSessionCookie(token));
  return res.status(200).json({ ok: true, username: config.username, maxAgeSec: auth.SESSION_TTL_SEC });
};
