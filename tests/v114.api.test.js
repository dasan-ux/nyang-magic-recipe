// 냥이네 마법의 레시피 v114 — API(서버리스 함수) Node 테스트
// 실행: node --test tests/v114.api.test.js  (crypto.scryptSync · HMAC · 타이밍 세이프 비교 · 인메모리 레이트리밋)
// 브라우저 하네스(tmp/v107_run_tests.py)가 아닌 Node 에서 실행합니다. (외부 의존성 없음)

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const auth = require('../api/_adminAuth.js');
const visitHandler = require('../api/visit.js');
const loginHandler = require('../api/admin/login.js');
const logoutHandler = require('../api/admin/logout.js');
const visitsHandler = require('../api/admin/visits.js');

const REAL_FETCH = globalThis.fetch;
const ENV_KEYS = ['ADMIN_USERNAME', 'ADMIN_PASSWORD_HASH', 'ADMIN_SESSION_SECRET', 'SHEET_WEBHOOK_URL', 'SHEET_WEBHOOK_TOKEN'];
const SAVED_ENV = {};
for (const k of ENV_KEYS) SAVED_ENV[k] = process.env[k];

const TEST_USER = 'gwongyeong';
const TEST_PASS = 'nyang-admin-pass-114!';
const TEST_SALT = '0123456789abcdef0123456789abcdef';
const TEST_HASH = auth.makePasswordHash(TEST_PASS, TEST_SALT);
const TEST_SECRET = 'unit-test-session-secret-please-change-0123456789';

function setEnv(overrides = {}) {
  for (const k of ENV_KEYS) delete process.env[k];
  Object.assign(process.env, overrides);
}

function adminEnv(extra = {}) {
  setEnv({
    ADMIN_USERNAME: TEST_USER,
    ADMIN_PASSWORD_HASH: TEST_HASH,
    ADMIN_SESSION_SECRET: TEST_SECRET,
    ...extra
  });
}

function makeRes() {
  const res = { statusCode: 200, headers: {}, jsonBody: undefined, body: undefined };
  res.setHeader = (k, v) => { res.headers[String(k).toLowerCase()] = v; return res; };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => { res.jsonBody = obj; res.body = obj; return res; };
  res.send = (s) => { res.body = s; return res; };
  return res;
}

function makeReq({ method = 'POST', body, query = {}, cookie, ip = '10.0.0.1', extraHeaders = {} } = {}) {
  const headers = { 'x-forwarded-for': ip, ...extraHeaders };
  if (cookie) headers.cookie = cookie;
  return { method, body, query, headers };
}

function sessionCookie(now = Date.now()) {
  const token = auth.createSessionToken(TEST_USER, TEST_SECRET, now);
  return `${auth.COOKIE_NAME}=${token}`;
}

async function withMockFetch(impl, fn) {
  globalThis.fetch = impl;
  try { return await fn(); } finally { globalThis.fetch = REAL_FETCH; }
}

// ===== 1) 비밀번호 해시 (scrypt) =====
test('v114 _adminAuth: scryptSync 해시 생성/검증 · 틀린 비밀번호·오염된 해시 거부', () => {
  assert.match(TEST_HASH, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.equal(auth.verifyPassword(TEST_PASS, TEST_HASH), true);
  assert.equal(auth.verifyPassword(TEST_PASS + 'x', TEST_HASH), false);
  assert.equal(auth.verifyPassword('', TEST_HASH), false);
  assert.equal(auth.verifyPassword(TEST_PASS, 'not-a-hash'), false);
  assert.equal(auth.verifyPassword(TEST_PASS, ''), false);
  assert.equal(auth.verifyPassword(TEST_PASS, null), false);
  assert.equal(auth.parsePasswordHash('zzzz:zzzz'), null);

  // salt 를 바꾸면 같은 비밀번호라도 다른 해시
  const other = auth.makePasswordHash(TEST_PASS, 'ffffffffffffffffffffffffffffffff');
  assert.notEqual(other, TEST_HASH);
  assert.equal(auth.verifyPassword(TEST_PASS, other), true);

  // 무작위 salt 발급
  const randomHash = auth.makePasswordHash('hello');
  assert.equal(auth.verifyPassword('hello', randomHash), true);
  assert.equal(auth.parsePasswordHash(randomHash).salt.length, 16);
});

test('v114 _adminAuth: 사용자명 비교 · 설정 파싱', () => {
  assert.equal(auth.verifyUsername(TEST_USER, TEST_USER), true);
  assert.equal(auth.verifyUsername(TEST_USER + ' ', TEST_USER), false);
  assert.equal(auth.verifyUsername('', TEST_USER), false);

  adminEnv();
  const cfg = auth.getAdminConfig();
  assert.equal(cfg.configured, true);
  assert.equal(cfg.username, TEST_USER);

  setEnv({ ADMIN_USERNAME: 'a', ADMIN_PASSWORD_HASH: 'broken', ADMIN_SESSION_SECRET: 's' });
  assert.equal(auth.getAdminConfig().configured, false, '해시 형식이 틀리면 미설정 처리');
  setEnv({});
  assert.equal(auth.getAdminConfig().configured, false);
});

// ===== 2) HMAC 세션 =====
test('v114 _adminAuth: HMAC-SHA256 세션 토큰 서명·검증 · 변조/만료/다른 비밀키 거부', () => {
  const now = 1798050000000;
  const token = auth.createSessionToken(TEST_USER, TEST_SECRET, now);
  assert.equal(token.split('.').length, 2);
  const payload = JSON.parse(Buffer.from(token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  assert.equal(payload.u, TEST_USER);
  assert.equal(payload.exp, Math.floor(now / 1000) + 28800);

  const ok = auth.verifySessionToken(token, TEST_SECRET, now + 1000);
  assert.equal(ok.username, TEST_USER);

  // 서명 변조
  const parts = token.split('.');
  const badSig = parts[0] + '.' + (parts[1][0] === 'A' ? 'B' : 'A') + parts[1].slice(1);
  assert.equal(auth.verifySessionToken(badSig, TEST_SECRET, now), null);
  // 페이로드 변조
  const fakePayload = Buffer.from(JSON.stringify({ u: 'attacker', exp: Math.floor(now / 1000) + 99999 })).toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  assert.equal(auth.verifySessionToken(fakePayload + '.' + parts[1], TEST_SECRET, now), null);
  // 만료 (8시간 초과)
  assert.equal(auth.verifySessionToken(token, TEST_SECRET, now + 28800 * 1000 + 1000), null);
  // 다른 비밀키
  assert.equal(auth.verifySessionToken(token, 'another-secret', now), null);
  // 형식 오류
  assert.equal(auth.verifySessionToken('', TEST_SECRET, now), null);
  assert.equal(auth.verifySessionToken('a.b.c', TEST_SECRET, now), null);
  assert.equal(auth.verifySessionToken(null, TEST_SECRET, now), null);

  // 쿠키 속성 (HttpOnly; Secure; SameSite=Strict; Max-Age=28800; Path=/api/admin)
  const cookie = auth.buildSessionCookie(token);
  assert.ok(cookie.startsWith(`nyang_admin=${token};`));
  assert.ok(cookie.includes('HttpOnly'));
  assert.ok(cookie.includes('Secure'));
  assert.ok(cookie.includes('SameSite=Strict'));
  assert.ok(cookie.includes('Max-Age=28800'));
  assert.ok(cookie.includes('Path=/api/admin'));
  assert.ok(auth.buildClearCookie().includes('Max-Age=0'));

  // readSession: 쿠키 헤더에서 꺼내 검증 · 다른 사용자명이면 거부
  adminEnv();
  const cfg = auth.getAdminConfig();
  const req = { headers: { cookie: `other=1; ${cookie}` } };
  assert.equal(auth.readSession(req, cfg, now + 1000).username, TEST_USER);
  assert.equal(auth.readSession({ headers: {} }, cfg, now), null);
  assert.equal(auth.readSession({ headers: { cookie: 'nyang_admin=bad.token' } }, cfg, now), null);
  // 관리자 사용자명이 바뀌면 기존 세션 무효
  adminEnv({ ADMIN_USERNAME: 'someone-else' });
  assert.equal(auth.readSession(req, auth.getAdminConfig(), now + 1000), null);
});

// ===== 3) 로그인 / 로그아웃 =====
test('v114 POST /api/admin/login: 미설정 503 안내 · 실패 메시지 통일 · 성공 시 세션 쿠키', async () => {
  // 미설정 → 503 + 정확한 안내
  setEnv({});
  let res = makeRes();
  await loginHandler(makeReq({ body: { username: 'a', password: 'b' }, ip: '10.0.1.1' }), res);
  assert.equal(res.statusCode, 503);
  assert.equal(res.jsonBody.error, '관리자 설정이 아직 완료되지 않았습니다.');

  adminEnv();
  // 아이디 틀림
  res = makeRes();
  await loginHandler(makeReq({ body: { username: 'nobody', password: TEST_PASS }, ip: '10.0.1.2' }), res);
  assert.equal(res.statusCode, 401);
  const msgUser = res.jsonBody.error;
  // 비밀번호 틀림 → 같은 메시지
  res = makeRes();
  await loginHandler(makeReq({ body: { username: TEST_USER, password: 'wrong' }, ip: '10.0.1.3' }), res);
  assert.equal(res.statusCode, 401);
  assert.equal(res.jsonBody.error, msgUser, '실패 메시지 통일');
  assert.equal(res.headers['set-cookie'], undefined);
  // 빈 값
  res = makeRes();
  await loginHandler(makeReq({ body: {}, ip: '10.0.1.4' }), res);
  assert.equal(res.statusCode, 401);
  assert.equal(res.jsonBody.error, msgUser);

  // 성공
  res = makeRes();
  await loginHandler(makeReq({ body: { username: TEST_USER, password: TEST_PASS }, ip: '10.0.1.5' }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.jsonBody.ok, true);
  assert.equal(res.jsonBody.username, TEST_USER);
  const setCookie = res.headers['set-cookie'];
  assert.ok(setCookie.startsWith('nyang_admin='));
  ['HttpOnly', 'Secure', 'SameSite=Strict', 'Max-Age=28800', 'Path=/api/admin'].forEach((flag) => {
    assert.ok(setCookie.includes(flag), flag);
  });
  const token = setCookie.split(';')[0].split('=')[1];
  assert.equal(auth.verifySessionToken(token, TEST_SECRET).username, TEST_USER);

  // 메서드
  res = makeRes();
  await loginHandler(makeReq({ method: 'GET', ip: '10.0.1.6' }), res);
  assert.equal(res.statusCode, 405);
});

test('v114 POST /api/admin/login: IP당 분당 5회 레이트리밋', async () => {
  adminEnv();
  const ip = '10.0.2.9';
  for (let i = 0; i < 5; i++) {
    const res = makeRes();
    await loginHandler(makeReq({ body: { username: TEST_USER, password: 'wrong' }, ip }), res);
    assert.equal(res.statusCode, 401);
  }
  const res = makeRes();
  await loginHandler(makeReq({ body: { username: TEST_USER, password: TEST_PASS }, ip }), res);
  assert.equal(res.statusCode, 429);
  assert.ok(res.headers['retry-after']);
  assert.equal(res.jsonBody.code, 'rate_limited');
});

test('v114 POST /api/admin/logout: 세션 쿠키 만료', async () => {
  let res = makeRes();
  await logoutHandler(makeReq({ ip: '10.0.3.1' }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.jsonBody.ok, true);
  assert.ok(res.headers['set-cookie'].includes('Max-Age=0'));
  assert.ok(res.headers['set-cookie'].includes('nyang_admin=;'));

  res = makeRes();
  await logoutHandler(makeReq({ method: 'GET', ip: '10.0.3.2' }), res);
  assert.equal(res.statusCode, 405);
});

// ===== 4) /api/admin/visits =====
test('v114 GET /api/admin/visits: 미설정 503 · 미로그인 401 · 시트 미연결 200 configured:false', async () => {
  setEnv({});
  let res = makeRes();
  await visitsHandler(makeReq({ method: 'GET', ip: '10.1.0.1' }), res);
  assert.equal(res.statusCode, 503);
  assert.equal(res.jsonBody.error, '관리자 설정이 아직 완료되지 않았습니다.');

  adminEnv();
  res = makeRes();
  await visitsHandler(makeReq({ method: 'GET', ip: '10.1.0.2' }), res);
  assert.equal(res.statusCode, 401);

  // 세션은 있지만 시트 웹훅 env 없음 → 화면 안내용 JSON
  res = makeRes();
  await visitsHandler(makeReq({ method: 'GET', cookie: sessionCookie(), query: { range: '7d' }, ip: '10.1.0.3' }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.jsonBody.ok, true);
  assert.equal(res.jsonBody.configured, false);
  assert.deepEqual(res.jsonBody.summary, []);
  assert.deepEqual(res.jsonBody.visits, []);
  assert.equal(res.jsonBody.range, '7d');
  assert.ok(res.jsonBody.message.includes('아직 연결되지 않았습니다'));
});

test('v114 GET /api/admin/visits: 웹훅 list 호출 · 정규화 · CSV(summary/visits)', async () => {
  adminEnv({ SHEET_WEBHOOK_URL: 'https://example.invalid/exec', SHEET_WEBHOOK_TOKEN: 'tok-114' });
  const calls = [];
  const upstream = {
    ok: true,
    summary: [
      { nickname: '권경', firstSeen: '2026-12-25T09:00:00+09:00', lastSeen: '2026-12-25T23:10:00+09:00', todayCount: 2, totalCount: 5, deviceCount: 2, online: true },
      { nickname: '손님-abcd', firstSeen: '2026-12-24T10:00:00+09:00', lastSeen: '2026-12-24T10:00:00+09:00', todayCount: 0, totalCount: 1, deviceCount: 1, online: false }
    ],
    visits: [
      { visitId: 'v1', nickname: '권경', deviceShort: 'abcd1234', firstSeen: '2026-12-25T23:00:00+09:00', lastSeen: '2026-12-25T23:10:00+09:00', visitNo: 3, returning: true, online: true },
      { visitId: 'v2', nickname: '손님-abcd', deviceShort: 'efgh5678', firstSeen: '2026-12-24T10:00:00+09:00', lastSeen: '2026-12-24T10:00:00+09:00', visitNo: 1, returning: false, online: false }
    ],
    totals: { todayVisitors: 1, todayVisits: 2, uniqueNicknamesAll: 2, uniqueNicknamesInRange: 2, visitsInRange: 2 },
    generatedAt: '2026-12-25T23:15:00+09:00'
  };

  await withMockFetch(async (url, opts) => {
    calls.push({ url, opts, body: JSON.parse(opts.body) });
    return { ok: true, status: 200, json: async () => upstream };
  }, async () => {
    let res = makeRes();
    await visitsHandler(makeReq({
      method: 'GET', cookie: sessionCookie(), ip: '10.1.1.1',
      query: { range: '30d', nickname: '권경<' }
    }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://example.invalid/exec');
    assert.equal(calls[0].body.token, 'tok-114');
    assert.equal(calls[0].body.action, 'list');
    assert.equal(calls[0].body.range, '30d');
    assert.equal(calls[0].body.nickname, '권경', '닉네임 정제');
    assert.equal(res.jsonBody.configured, true);
    assert.equal(res.jsonBody.summary.length, 2);
    assert.equal(res.jsonBody.visits.length, 2);
    assert.equal(res.jsonBody.totals.todayVisitors, 1);
    assert.equal(res.jsonBody.summary[0].online, true);
    assert.equal(res.jsonBody.visits[0].returning, true);

    // 알 수 없는 range 는 today 로
    res = makeRes();
    await visitsHandler(makeReq({ method: 'GET', cookie: sessionCookie(), ip: '10.1.1.2', query: { range: '999d' } }), res);
    assert.equal(res.jsonBody.range, 'today');

    // CSV (기본 summary)
    res = makeRes();
    await visitsHandler(makeReq({ method: 'GET', cookie: sessionCookie(), ip: '10.1.1.3', query: { format: 'csv' } }), res);
    assert.equal(res.statusCode, 200);
    assert.ok(res.headers['content-type'].includes('text/csv'));
    assert.ok(res.headers['content-disposition'].includes('attachment'));
    assert.ok(res.body.startsWith('\uFEFF'));
    assert.ok(res.body.includes('닉네임,첫 접속,최근 접속,오늘 횟수,누적 횟수,기기 수,온라인'));
    assert.ok(res.body.includes('권경,2026-12-25T09:00:00+09:00'));
    assert.ok(res.body.includes('온라인'));

    // CSV (visits)
    res = makeRes();
    await visitsHandler(makeReq({ method: 'GET', cookie: sessionCookie(), ip: '10.1.1.4', query: { format: 'csv', type: 'visits' } }), res);
    assert.ok(res.body.includes('접속 시각,닉네임,구분,최근 활동,기기(앞 8자),방문 번호'));
    assert.ok(res.body.includes('재방문 (접속 중)'));
    assert.ok(res.body.includes('첫 방문'));
  });
});

test('v114 DELETE /api/admin/visits: 닉네임 필수 · 웹훅 delete 호출 · 오류 처리', async () => {
  adminEnv({ SHEET_WEBHOOK_URL: 'https://example.invalid/exec', SHEET_WEBHOOK_TOKEN: 'tok-114' });

  // 닉네임 없음
  let res = makeRes();
  await visitsHandler(makeReq({ method: 'DELETE', cookie: sessionCookie(), ip: '10.1.2.1', query: {} }), res);
  assert.equal(res.statusCode, 400);

  const calls = [];
  await withMockFetch(async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push(body);
    if (body.action === 'delete' && body.nickname === '터짐') {
      return { ok: true, status: 200, json: async () => ({ ok: false, code: 'unauthorized' }) };
    }
    if (body.action === 'delete' && body.nickname === '네트워크') {
      throw new Error('offline');
    }
    return { ok: true, status: 200, json: async () => ({ ok: true, deleted: 3 }) };
  }, async () => {
    res = makeRes();
    await visitsHandler(makeReq({ method: 'DELETE', cookie: sessionCookie(), ip: '10.1.2.2', query: { nickname: '권경' } }), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.jsonBody, { ok: true, nickname: '권경', deleted: 3 });
    assert.deepEqual(calls[0], { token: 'tok-114', action: 'delete', nickname: '권경' });

    res = makeRes();
    await visitsHandler(makeReq({ method: 'DELETE', cookie: sessionCookie(), ip: '10.1.2.3', query: { nickname: '터짐' } }), res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.jsonBody.code, 'webhook_unauthorized');

    res = makeRes();
    await visitsHandler(makeReq({ method: 'DELETE', cookie: sessionCookie(), ip: '10.1.2.4', query: { nickname: '네트워크' } }), res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.jsonBody.code, 'upstream_error');
  });

  // 시트 미연결
  setEnv({ ADMIN_USERNAME: TEST_USER, ADMIN_PASSWORD_HASH: TEST_HASH, ADMIN_SESSION_SECRET: TEST_SECRET });
  res = makeRes();
  await visitsHandler(makeReq({ method: 'DELETE', cookie: sessionCookie(), ip: '10.1.2.5', query: { nickname: '권경' } }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.jsonBody.ok, false);
  assert.equal(res.jsonBody.configured, false);

  // 메서드
  res = makeRes();
  await visitsHandler(makeReq({ method: 'POST', cookie: sessionCookie(), ip: '10.1.2.6' }), res);
  assert.equal(res.statusCode, 405);
});

// ===== 5) POST /api/visit =====
test('v114 POST /api/visit: 미설정이면 200 { ok:false, configured:false } 로 조용히 (앱 안 깨짐)', async () => {
  setEnv({});
  const res = makeRes();
  await visitHandler(makeReq({ body: { nickname: '권경', deviceId: 'abcd1234-aaaa-bbbb-cccc-ddddeeeeffff' }, ip: '10.2.0.1' }), res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.jsonBody, { ok: false, configured: false });

  const res2 = makeRes();
  await visitHandler(makeReq({ method: 'GET', ip: '10.2.0.2' }), res2);
  assert.equal(res2.statusCode, 405);
});

test('v114 POST /api/visit: 서버 시각 KST ISO · 닉네임 정제/손님 폴백 · 토큰 전달', async () => {
  setEnv({ SHEET_WEBHOOK_URL: 'https://example.invalid/exec', SHEET_WEBHOOK_TOKEN: 'tok-114' });
  const calls = [];
  await withMockFetch(async (url, opts) => {
    calls.push({ url, opts, body: JSON.parse(opts.body) });
    return { ok: true, status: 200, json: async () => ({ ok: true, merged: true }) };
  }, async () => {
    // 정상 닉네임
    let res = makeRes();
    await visitHandler(makeReq({
      body: { nickname: '권경<script>', deviceId: 'abcd1234-aaaa-bbbb-cccc-ddddeeeeffff', visitedAt: '1999-01-01T00:00:00+09:00' },
      ip: '10.2.1.1'
    }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.jsonBody.ok, true);
    assert.equal(res.jsonBody.nickname, '권경script');
    assert.equal(calls[0].url, 'https://example.invalid/exec');
    assert.equal(calls[0].body.token, 'tok-114');
    assert.equal(calls[0].body.action, 'visit');
    assert.equal(calls[0].body.nickname, '권경script');
    assert.equal(calls[0].body.deviceId, 'abcd1234-aaaa-bbbb-cccc-ddddeeeeffff');
    // 클라이언트 시각이 아니라 서버 시각(KST ISO +09:00)을 기록
    assert.match(calls[0].body.visitedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+09:00$/);
    assert.notEqual(calls[0].body.visitedAt, '1999-01-01T00:00:00+09:00');
    assert.equal(res.jsonBody.visitedAt, calls[0].body.visitedAt);
    // KST 로 변환되는지 (UTC → +9h)
    const kst = new Date(calls[0].body.visitedAt);
    assert.ok(Math.abs(kst.getTime() - Date.now()) < 5000, '현재 시각의 KST 표현');

    // 미설정/주인님 → 손님-{deviceId 앞4자}
    res = makeRes();
    await visitHandler(makeReq({ body: { nickname: '', deviceId: 'wxyz-0000-1111-2222-333344445555' }, ip: '10.2.1.2' }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(calls[1].body.nickname, '손님-wxyz');

    res = makeRes();
    await visitHandler(makeReq({ body: { nickname: '주인님', deviceId: 'qwer-0000-1111-2222-333344445555' }, ip: '10.2.1.3' }), res);
    assert.equal(calls[2].body.nickname, '손님-qwer');

    // 12자 초과는 잘림
    res = makeRes();
    await visitHandler(makeReq({ body: { nickname: '가나다라마바사아자차카타파하', deviceId: 'abcd1234-aaaa-bbbb-cccc-ddddeeeeffff' }, ip: '10.2.1.4' }), res);
    assert.equal(calls[3].body.nickname, '가나다라마바사아자차카타');
  });
});

test('v114 POST /api/visit: 바디 크기 제한 · 잘못된 deviceId · 업스트림 오류(502)', async () => {
  setEnv({ SHEET_WEBHOOK_URL: 'https://example.invalid/exec', SHEET_WEBHOOK_TOKEN: 'tok-114' });

  // 너무 큰 바디
  let res = makeRes();
  await visitHandler(makeReq({ body: { nickname: 'x', deviceId: 'abcd1234', pad: 'a'.repeat(2000) }, ip: '10.2.2.1' }), res);
  assert.equal(res.statusCode, 413);

  // deviceId 형식 오류
  res = makeRes();
  await visitHandler(makeReq({ body: { nickname: '권경', deviceId: 'bad' }, ip: '10.2.2.2' }), res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.jsonBody.code, 'bad_device_id');

  // 업스트림 500
  await withMockFetch(async () => ({ ok: false, status: 500, json: async () => ({}) }), async () => {
    res = makeRes();
    await visitHandler(makeReq({ body: { nickname: '권경', deviceId: 'abcd1234-aaaa' }, ip: '10.2.2.3' }), res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.jsonBody.code, 'upstream_error');
  });

  // 업스트림 토큰 불일치
  await withMockFetch(async () => ({ ok: true, status: 200, json: async () => ({ ok: false, code: 'unauthorized' }) }), async () => {
    res = makeRes();
    await visitHandler(makeReq({ body: { nickname: '권경', deviceId: 'abcd1234-aaaa' }, ip: '10.2.2.4' }), res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.jsonBody.code, 'webhook_unauthorized');
  });

  // 네트워크 오류
  await withMockFetch(async () => { throw new Error('offline'); }, async () => {
    res = makeRes();
    await visitHandler(makeReq({ body: { nickname: '권경', deviceId: 'abcd1234-aaaa' }, ip: '10.2.2.5' }), res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.jsonBody.code, 'network_error');
  });

  // 레이트리밋: IP당 분당 30회 → 31번째 429 (미설정 상태에서도 카운트)
  setEnv({});
  const ip = '10.2.3.9';
  for (let i = 0; i < 30; i++) {
    res = makeRes();
    await visitHandler(makeReq({ body: { deviceId: 'abcd1234-aaaa' }, ip }), res);
    assert.equal(res.statusCode, 200);
  }
  res = makeRes();
  await visitHandler(makeReq({ body: { deviceId: 'abcd1234-aaaa' }, ip }), res);
  assert.equal(res.statusCode, 429);
  assert.equal(res.jsonBody.code, 'rate_limited');
});

// ===== 6) 소스 가드: 비밀값 하드코딩 없음 =====
test('v114 소스에 시트 URL·토큰·관리자 비밀번호 하드코딩이 없다', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const files = [
    '../api/visit.js', '../api/_adminAuth.js', '../api/admin/login.js', '../api/admin/logout.js',
    '../api/admin/visits.js', '../apps-script/visit-log.gs', '../admin/index.html'
  ];
  for (const rel of files) {
    const src = fs.readFileSync(path.join(__dirname, rel), 'utf8');
    assert.equal(/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}/.test(src), false, `${rel}: 웹훅 URL 하드코딩`);
    assert.equal(/ADMIN_PASSWORD_HASH\s*[:=]\s*['"][0-9a-f]{16,}/i.test(src), false, `${rel}: 비밀번호 해시 하드코딩`);
    assert.equal(/SHEET_WEBHOOK_TOKEN\s*[:=]\s*['"][A-Za-z0-9_-]{16,}/.test(src), false, `${rel}: 토큰 하드코딩`);
  }
  // 테스트가 끝나면 환경변수 원복
  for (const k of ENV_KEYS) {
    if (SAVED_ENV[k] === undefined) delete process.env[k];
    else process.env[k] = SAVED_ENV[k];
  }
});
