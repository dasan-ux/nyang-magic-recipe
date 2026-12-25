// 관리자 인증 공용 헬퍼 (v114)
// - 환경변수: ADMIN_USERNAME · ADMIN_PASSWORD_HASH('salt:hash', scrypt hex) · ADMIN_SESSION_SECRET
// - 비밀번호 비교는 crypto.scryptSync + crypto.timingSafeEqual
// - 세션은 HMAC-SHA256 서명 쿠키 nyang_admin (HttpOnly; Secure; SameSite=Strict; Max-Age=28800; Path=/api/admin)
// 파일명이 '_'로 시작하므로 Vercel 라우트로 노출되지 않습니다.

const crypto = require('crypto');

const COOKIE_NAME = 'nyang_admin';
const SESSION_TTL_SEC = 8 * 3600; // 28800초 = 8시간
const SCRYPT_KEYLEN = 64;
const NOT_CONFIGURED_MESSAGE = '관리자 설정이 아직 완료되지 않았습니다.';
const LOGIN_FAILED_MESSAGE = '아이디 또는 비밀번호가 올바르지 않습니다.';

function getAdminConfig() {
  const username = (process.env.ADMIN_USERNAME || '').trim();
  const passwordHash = (process.env.ADMIN_PASSWORD_HASH || '').trim();
  const sessionSecret = (process.env.ADMIN_SESSION_SECRET || '').trim();
  const configured = Boolean(username && passwordHash && sessionSecret && parsePasswordHash(passwordHash));
  return { username, passwordHash, sessionSecret, configured };
}

// 'salt:hash' (hex) 형식 파싱
function parsePasswordHash(spec) {
  const m = /^([0-9a-fA-F]{16,128}):([0-9a-fA-F]{64,256})$/.exec(String(spec || '').trim());
  if (!m) return null;
  return { salt: Buffer.from(m[1], 'hex'), hash: Buffer.from(m[2], 'hex') };
}

// 비밀번호 해시 생성 (관리자 계정 준비·테스트용): salt 미지정 시 무작위 16바이트
function makePasswordHash(password, saltHex, cryptoImpl = crypto) {
  const salt = saltHex ? Buffer.from(String(saltHex), 'hex') : cryptoImpl.randomBytes(16);
  const hash = cryptoImpl.scryptSync(String(password ?? ''), salt, SCRYPT_KEYLEN);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

// scryptSync + timingSafeEqual 비교
function verifyPassword(password, spec, cryptoImpl = crypto) {
  const parsed = parsePasswordHash(spec);
  if (!parsed) return false;
  try {
    const derived = cryptoImpl.scryptSync(String(password ?? ''), parsed.salt, parsed.hash.length);
    if (derived.length !== parsed.hash.length) return false;
    return cryptoImpl.timingSafeEqual(derived, parsed.hash);
  } catch {
    return false;
  }
}

// 사용자명 비교도 길이·시간이 새지 않게 SHA-256 후 timingSafeEqual
function verifyUsername(input, expected, cryptoImpl = crypto) {
  const a = cryptoImpl.createHash('sha256').update(String(input ?? '')).digest();
  const b = cryptoImpl.createHash('sha256').update(String(expected ?? '')).digest();
  const sameHash = cryptoImpl.timingSafeEqual(a, b);
  return sameHash && String(input ?? '') === String(expected ?? '');
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64urlDecode(str) {
  const s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(s, 'base64');
}

function signPayload(payloadB64, secret) {
  return b64url(crypto.createHmac('sha256', secret).update(payloadB64).digest());
}

// HMAC-SHA256 서명 세션 토큰: base64url(payload).base64url(sig)
function createSessionToken(username, secret, now = Date.now(), ttlSec = SESSION_TTL_SEC) {
  const exp = Math.floor(now / 1000) + ttlSec;
  const payload = b64url(JSON.stringify({ u: username, exp }));
  return `${payload}.${signPayload(payload, secret)}`;
}

function verifySessionToken(token, secret, now = Date.now()) {
  if (!token || typeof token !== 'string' || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expected = signPayload(payload, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(b64urlDecode(payload).toString('utf8'));
    if (!data || typeof data.u !== 'string' || typeof data.exp !== 'number') return null;
    if (data.exp * 1000 <= now) return null;
    return { username: data.u, exp: data.exp };
  } catch {
    return null;
  }
}

function parseCookies(header) {
  const out = {};
  String(header || '').split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i < 0) return;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (!k) return;
    try { out[k] = decodeURIComponent(v); } catch { out[k] = v; }
  });
  return out;
}

function buildSessionCookie(token, maxAgeSec = SESSION_TTL_SEC) {
  return `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSec}; Path=/api/admin`;
}

function buildClearCookie() {
  return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Max-Age=0; Path=/api/admin`;
}

// 요청 쿠키의 세션 검증 — 서명·만료·사용자명 일치 모두 통과해야 함
function readSession(req, config = getAdminConfig(), now = Date.now()) {
  if (!config || !config.configured) return null;
  const cookies = parseCookies((req && req.headers && req.headers.cookie) || '');
  const token = cookies[COOKIE_NAME];
  if (!token) return null;
  const data = verifySessionToken(token, config.sessionSecret, now);
  if (!data) return null;
  if (data.username !== config.username) return null;
  return data;
}

module.exports = {
  COOKIE_NAME,
  SESSION_TTL_SEC,
  SCRYPT_KEYLEN,
  NOT_CONFIGURED_MESSAGE,
  LOGIN_FAILED_MESSAGE,
  getAdminConfig,
  parsePasswordHash,
  makePasswordHash,
  verifyPassword,
  verifyUsername,
  createSessionToken,
  verifySessionToken,
  parseCookies,
  buildSessionCookie,
  buildClearCookie,
  readSession
};
