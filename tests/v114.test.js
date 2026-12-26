// 냥이네 마법의 레시피 v114 — 🔐 관리자 계정(/admin) + 닉네임 기준 접속 로그
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행 · 고정 시각 2026-12-24 03:20 KST)
//
// - 이 파일은 클라이언트 모듈(닉네임 정제·방명록 동기화·방문 트래커 쿨다운·온보딩·UI/프리캐시·소스 가드)을 검증합니다.
// - API(scrypt/HMAC·api/visit graceful no-op)·Apps Script 소스의 실제 동작은 Node 테스트 tests/v114.api.test.js 가 검증합니다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  createInitialState, sanitizeDisplayName, syncGuestbookNickname, readGuestbookNickname,
  GUESTBOOK_NICK_STORAGE_KEY
} from '../js/storage.js';
import {
  DEVICE_ID_KEY, NICK_ONBOARDED_KEY, VISIT_LAST_SENT_KEY, VISIT_COOLDOWN_MS, VISIT_ENDPOINT,
  generateDeviceId, isValidDeviceId, getOrCreateDeviceId, getVisitNickname, resolveVisitNickname,
  shouldSendVisit, buildVisitPayload, shouldShowNicknameOnboarding, markNicknameOnboarded,
  sendVisit, initVisitTracker
} from '../js/visitTracker.js';
import { renderAlbumView } from '../js/views/albumView.js';

const NOW = 1798050000000; // 테스트 고정 시각 (2026-12-24 03:20 KST)
const MIN = 60 * 1000;

function makeStorage() {
  const store = new Map();
  return {
    store,
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
}

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// ===== 1) 닉네임 정제 · 표시 규칙 =====
test('v114 닉네임 정제: 1~12자 · HTML 특수문자 제거 · 미설정/주인님은 손님-{deviceId 앞4자}', () => {
  assert.equal(sanitizeDisplayName('  권경<script>  ', 12), '권경script');
  assert.equal(sanitizeDisplayName('가나다라마바사아자차카타파', 12), '가나다라마바사아자차카타');
  assert.equal(sanitizeDisplayName('a"b\'c&d<e>f`g', 12), 'abcdefg');
  assert.equal(sanitizeDisplayName(null, 12), '');

  // 미리보기/해석 규칙은 서버(api/visit.js)와 동일
  assert.equal(resolveVisitNickname('권경', 'abcd1234-aaaa-bbbb-cccc-ddddeeeeffff'), '권경');
  assert.equal(resolveVisitNickname('', 'abcd1234-aaaa-bbbb-cccc-ddddeeeeffff'), '손님-abcd');
  assert.equal(resolveVisitNickname('주인님', 'wxyz-0000-1111-2222-333344445555'), '손님-wxyz');
  assert.equal(resolveVisitNickname(null, 'x'), '손님-x');
  assert.equal(resolveVisitNickname('   ', 'abcd1234'), '손님-abcd');
  // 12자 초과는 잘라서
  assert.equal(resolveVisitNickname('가나다라마바사아자차카타파하', 'abcd1234'), '가나다라마바사아자차카타');
  // 제어문자는 공백 처리 후 trim
  assert.equal(resolveVisitNickname('권\n경', 'abcd1234'), '권 경');

  const s = createInitialState();
  assert.equal(getVisitNickname(s), '', '기본 주인님은 미설정 취급');
  s.settings.nickname = '권경';
  assert.equal(getVisitNickname(s), '권경');
  s.settings.nickname = '엄마';
  assert.equal(getVisitNickname(s), '', '레거시 엄마 표기도 미설정 취급');
  s.settings.nickname = '<b>권경</b>';
  assert.equal(getVisitNickname(s), 'b권경/b');
});

test('v114 닉네임 동기화: 설정 닉네임 ↔ 방명록 키(nyang_guestbook_nick_v1) · 여전히 동일 규칙', () => {
  const stor = makeStorage();
  const s = createInitialState();
  assert.equal(syncGuestbookNickname(s, stor), '', '기본값은 방명록 키를 덮어쓰지 않음');
  s.settings.nickname = '권경<';
  assert.equal(syncGuestbookNickname(s, stor), '권경');
  assert.equal(stor.store.get(GUESTBOOK_NICK_STORAGE_KEY), '권경');
  assert.equal(readGuestbookNickname(s, stor), '권경');
  s.settings.nickname = '새이름';
  syncGuestbookNickname(s, stor);
  assert.equal(readGuestbookNickname(s, stor), '새이름');
});

// ===== 2) deviceId =====
test('v114 기기 ID: 무작위 UUID v4 · localStorage 재사용 · 형식 검증', () => {
  const id = generateDeviceId();
  assert.equal(isValidDeviceId(id), true, `deviceId ${id}`);
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.notEqual(generateDeviceId(), id, '매번 새 무작위');

  // 폴백(랜덤 함수 주입)
  const fixed = generateDeviceId(() => 0.5, null);
  assert.equal(fixed.length, 36);
  assert.equal(isValidDeviceId(fixed), true);

  const stor = makeStorage();
  const a = getOrCreateDeviceId(stor, undefined, null);
  assert.equal(isValidDeviceId(a), true);
  assert.equal(stor.store.get(DEVICE_ID_KEY), a, 'localStorage 에 저장');
  const b = getOrCreateDeviceId(stor, undefined, null);
  assert.equal(b, a, '한 번 만든 deviceId 재사용');

  // 오염된 값은 새로 발급
  stor.store.set(DEVICE_ID_KEY, 'bad id!');
  const c = getOrCreateDeviceId(stor, undefined, null);
  assert.notEqual(c, 'bad id!');
  assert.equal(isValidDeviceId(c), true);
});

// ===== 3) 30분 쿨다운 · 전송 =====
test('v114 방문 트래커 쿨다운: 30분 이내 재호출은 건너뛰고 force 면 즉시 전송', () => {
  assert.equal(VISIT_COOLDOWN_MS, 30 * 60 * 1000);
  assert.equal(shouldSendVisit(null, NOW), true);
  assert.equal(shouldSendVisit('', NOW), true);
  assert.equal(shouldSendVisit(NOW, NOW + 29 * MIN), false);
  assert.equal(shouldSendVisit(NOW, NOW + 30 * MIN), true);
  assert.equal(shouldSendVisit(NOW, NOW + 10 * MIN, { force: true }), true);
  assert.equal(shouldSendVisit(NOW + 5 * MIN, NOW), true, '시계가 뒤로 간 경우는 보냄');
});

test('v114 sendVisit: POST /api/visit { nickname, deviceId } · 쿨다운 저장 · 실패해도 조용히', async () => {
  const stor = makeStorage();
  const calls = [];
  const fetchOk = async (url, opts) => {
    calls.push({ url, opts, body: JSON.parse(opts.body) });
    return { ok: true, status: 200, json: async () => ({ ok: true, configured: true }) };
  };
  const s = createInitialState();
  s.settings.nickname = '권경';

  const r1 = await sendVisit(s, { storage: stor, fetchImpl: fetchOk, force: true, now: NOW });
  assert.equal(r1.ok, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, VISIT_ENDPOINT);
  assert.equal(calls[0].url, '/api/visit');
  assert.equal(calls[0].opts.method, 'POST');
  assert.deepEqual(Object.keys(calls[0].body).sort(), ['deviceId', 'nickname']);
  assert.equal(calls[0].body.nickname, '권경');
  assert.equal(stor.store.get(DEVICE_ID_KEY), calls[0].body.deviceId);
  assert.equal(stor.store.get(VISIT_LAST_SENT_KEY), String(NOW));

  // 30분 이내 → 건너뜀
  const r2 = await sendVisit(s, { storage: stor, fetchImpl: fetchOk, now: NOW + 10 * MIN });
  assert.equal(r2.skipped, true);
  assert.equal(calls.length, 1);
  // 30분 뒤 → 다시 전송
  const r3 = await sendVisit(s, { storage: stor, fetchImpl: fetchOk, now: NOW + 30 * MIN });
  assert.equal(r3.ok, true);
  assert.equal(calls.length, 2);
  // force → 즉시
  const r4 = await sendVisit(s, { storage: stor, fetchImpl: fetchOk, force: true, now: NOW + 31 * MIN });
  assert.equal(r4.ok, true);
  assert.equal(calls.length, 3);

  // 닉네임 미설정 → 손님-{deviceId 앞4자}
  const s2 = createInitialState();
  const r5 = await sendVisit(s2, { storage: stor, fetchImpl: fetchOk, force: true, now: NOW + 32 * MIN });
  assert.equal(r5.nickname, '손님-' + calls[0].body.deviceId.replace(/[^A-Za-z0-9]/g, '').slice(0, 4));

  // 서버 미설정 응답(200 {ok:false, configured:false}) → configured:false, throw 없음
  const fetchUnconfigured = async () => ({ ok: true, status: 200, json: async () => ({ ok: false, configured: false }) });
  const r6 = await sendVisit(s, { storage: makeStorage(), fetchImpl: fetchUnconfigured, force: true, now: NOW });
  assert.equal(r6.ok, false);
  assert.equal(r6.configured, false);

  // 네트워크 실패 → 조용히 false (게임에 영향 없음)
  const fetchFail = async () => { throw new Error('offline'); };
  const r7 = await sendVisit(s, { storage: makeStorage(), fetchImpl: fetchFail, force: true, now: NOW });
  assert.equal(r7.ok, false);
  assert.equal(r7.error, 'network');
});

test('v114 initVisitTracker: 앱 로드 1회(force) + visible 복귀 시 30분 쿨다운 갱신', async () => {
  const stor = makeStorage();
  const calls = [];
  const fetchMock = async (url, opts) => {
    calls.push(JSON.parse(opts.body));
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  };
  const listeners = {};
  const doc = {
    visibilityState: 'hidden',
    addEventListener: (t, fn) => { listeners[t] = fn; },
    removeEventListener: (t) => { delete listeners[t]; }
  };
  let nowVal = NOW;
  const s = createInitialState();
  s.settings.nickname = '권경';

  const off = initVisitTracker({ getState: () => s, storage: stor, fetchImpl: fetchMock, now: () => nowVal, doc });
  await flush();
  assert.equal(calls.length, 1, '앱 로드 1회 전송');
  assert.equal(calls[0].nickname, '권경');
  assert.ok(typeof listeners.visibilitychange === 'function');

  // hidden → visible 전환(5분 뒤): 30분 쿨다운 중이라 건너뜀
  nowVal = NOW + 5 * MIN;
  doc.visibilityState = 'visible';
  listeners.visibilitychange();
  await flush();
  assert.equal(calls.length, 1, '30분 이내 visible 복귀는 건너뜀');

  // 30분이 지난 visible 복귀 → 갱신 전송
  nowVal = NOW + 40 * MIN;
  listeners.visibilitychange();
  await flush();
  assert.equal(calls.length, 2, '30분 뒤 visible 복귀는 전송');
  assert.equal(calls[1].nickname, '권경');

  // hidden 이면 보내지 않음
  nowVal = NOW + 90 * MIN;
  doc.visibilityState = 'hidden';
  listeners.visibilitychange();
  await flush();
  assert.equal(calls.length, 2);

  off();
  assert.equal(listeners.visibilitychange, undefined, '정리 함수가 리스너 제거');
});

// ===== 4) 첫 실행 1회 닉네임 온보딩 =====
test('v114 닉네임 온보딩: nyang_nick_onboarded_v1 없고 닉네임이 기본일 때만 1회 노출', () => {
  const stor = makeStorage();
  const s = createInitialState();
  assert.equal(s.settings.nickname, '주인님');
  assert.equal(shouldShowNicknameOnboarding(s, stor), true);
  markNicknameOnboarded(stor);
  assert.equal(stor.store.get(NICK_ONBOARDED_KEY), '1');
  assert.equal(shouldShowNicknameOnboarding(s, stor), false, '건너뛰기/저장 후 다시 묻지 않음');

  // 플래그가 없어도 닉네임이 이미 있으면 묻지 않음
  const stor2 = makeStorage();
  const s2 = createInitialState();
  s2.settings.nickname = '권경';
  assert.equal(shouldShowNicknameOnboarding(s2, stor2), false);
  // 레거시 '엄마'는 기본값으로 보고 다시 물어봄
  const s3 = createInitialState();
  s3.settings.nickname = '엄마';
  assert.equal(shouldShowNicknameOnboarding(s3, makeStorage()), true);
});

// ===== 5) 설정 화면 닉네임 UI (v114의 접속 기록 고지문은 v117 사용자 요청으로 제거됨) =====
test('v114 설정 화면: 닉네임 12자 입력 · 저장 버튼 유지 (접속 기록 고지문은 v117에서 제거)', () => {
  const s = createInitialState();
  const html = renderAlbumView({ state: s, albumSubTab: 'settings', geoEnabled: false });
  assert.ok(html.includes('id="nicknameInput" maxlength="12"'), '닉네임 12자 입력');
  assert.ok(html.includes('data-action="save-nickname"'), '닉네임 저장 버튼');
  assert.equal(html.includes('nickname-log-notice'), false, 'v117에서 고지문 박스 제거');
  assert.equal(html.includes('관리자에게 기록됩니다'), false, 'v117에서 접속 기록 고지 문구 제거');
});

test('v114 앱 소스: 첫 실행 온보딩 모달 · 저장 시 방명록 동기화 + 즉시 /api/visit · 앱 로드 기록', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v114test')).text();
  assert.match(appSrc, /const APP_VERSION = 'v\d+';/, 'APP_VERSION 최신 버전 표기');
  assert.ok(appSrc.includes('nick-onboard-modal'), '온보딩 모달');
  assert.ok(appSrc.includes('data-action="save-nick-onboard"'));
  assert.ok(appSrc.includes('data-action="skip-nick-onboard"'));
  assert.ok(appSrc.includes('enqueueNicknameOnboardingIfNeeded()'));
  assert.ok(appSrc.includes('initVisitTracker({ getState: () => app.state })'), '로드 1회 트래커 연결');
  assert.ok(appSrc.includes('sendVisit(app.state, { force: true })'), '닉네임 저장 직후 즉시 전송');
  assert.ok(appSrc.includes('markNicknameOnboarded()'));
  // 게임 코드 어디에도 관리자 페이지 링크 없음
  assert.equal(appSrc.includes('/admin'), false, '게임 화면에서 /admin 링크하지 않음');
  const idx = await (await fetch('./index.html?cb=v114test')).text();
  assert.equal(idx.includes('/admin'), false);
  assert.equal(idx.includes('admin/'), false);
  assert.equal(idx.includes('visitTracker'), false, 'index.html 은 app.js 를 통해서만 로드');
});

test('v114 sw.js: CACHE_NAME v114 · visitTracker 프리캐시 · admin/apps-script 제외', async () => {
  const sw = await (await fetch('./sw.js?cb=v114test')).text();
  assert.match(sw, /const CACHE_NAME = 'nyang-magic-recipe-v\d+';/, 'CACHE_NAME 최신 버전 표기');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.ok(assets.includes('js/visitTracker.js'), '방문 트래커 프리캐시');
  assert.equal(assets.some((a) => a.startsWith('admin')), false, 'admin/ 프리캐시 제외');
  assert.equal(assets.some((a) => a.startsWith('apps-script')), false, 'apps-script/ 프리캐시 제외');
  assert.ok(sw.includes("url.pathname.startsWith('/admin/')"), '런타임 캐시에서도 /admin 제외');
});

test('v114 admin/index.html: noindex · 로그인/대시보드 UI · 기간 필터·검색·CSV·2단계 삭제', async () => {
  assert.equal(fs.existsSync('./admin/index.html'), true);
  const html = await (await fetch('./admin/index.html?cb=v114test')).text();
  assert.ok(html.includes('<meta name="robots" content="noindex,nofollow"'), 'noindex,nofollow');
  assert.ok(html.includes('id="loginUsername"') && html.includes('id="loginPassword"'), '로그인 입력');
  assert.ok(html.includes("'/api/admin/login'"));
  assert.ok(html.includes("'/api/admin/logout'"));
  assert.ok(html.includes("'/api/admin/visits?'"));
  // 기간 필터 4개
  ['today', '7d', '30d', 'all'].forEach((r) => assert.ok(html.includes(`data-range="${r}"`), `기간 ${r}`));
  // 탭 2개
  assert.ok(html.includes('data-tab="summary"') && html.includes('닉네임별 요약'));
  assert.ok(html.includes('data-tab="visits"') && html.includes('시간별 접속 내역'));
  // 상단 요약 3개
  assert.ok(html.includes('오늘 접속자') && html.includes('오늘 방문 수') && html.includes('전체 고유 닉네임'));
  // 검색·새로고침·CSV·2단계 삭제
  assert.ok(html.includes('id="nickSearch"') && html.includes('닉네임 검색'));
  assert.ok(html.includes('id="refreshBtn"'));
  assert.ok(html.includes("qs.set('format', 'csv')") && html.includes('⬇ CSV'));
  assert.ok(html.includes('confirmNick') && html.includes('정말 삭제?') && html.includes('data-confirm-del'));
  // 시트 미연결 안내 배너
  assert.ok(html.includes('id="configBanner"') && html.includes('SHEET_WEBHOOK_URL'));
  // 외부 스크립트 없음(자체 완결 · 추적 없음)
  assert.equal(/<script[^>]+src=/i.test(html), false, '외부 스크립트 없음');
});

test('v114 API·Apps Script 소스 가드: 비밀값 하드코딩 금지 · 환경변수/속성에서만 읽음', async () => {
  for (const p of [
    './api/visit.js', './api/_adminAuth.js', './api/admin/login.js', './api/admin/logout.js',
    './api/admin/visits.js', './apps-script/visit-log.gs', './apps-script/README.md'
  ]) {
    assert.equal(fs.existsSync(p), true, `${p} 존재`);
  }
  const visit = await (await fetch('./api/visit.js?cb=v114test')).text();
  assert.ok(visit.includes('process.env.SHEET_WEBHOOK_URL'));
  assert.ok(visit.includes('process.env.SHEET_WEBHOOK_TOKEN'));
  assert.ok(visit.includes('configured: false'), '미설정 graceful no-op');
  assert.ok(visit.includes('limit: 30'), 'IP당 분당 30회');
  assert.equal(visit.includes('script.google.com/macros/s/'), false, '웹훅 URL 하드코딩 없음');

  const auth = await (await fetch('./api/_adminAuth.js?cb=v114test')).text();
  assert.ok(auth.includes('process.env.ADMIN_USERNAME'));
  assert.ok(auth.includes('process.env.ADMIN_PASSWORD_HASH'));
  assert.ok(auth.includes('process.env.ADMIN_SESSION_SECRET'));
  assert.ok(auth.includes('scryptSync'));
  assert.ok(auth.includes('timingSafeEqual'));
  assert.ok(auth.includes("createHmac('sha256'"));
  assert.ok(auth.includes('HttpOnly; Secure; SameSite=Strict; Max-Age=28800; Path=/api/admin'));

  const login = await (await fetch('./api/admin/login.js?cb=v114test')).text();
  assert.ok(login.includes('관리자 설정이 아직 완료되지 않았습니다.'), '503 안내 메시지');
  assert.ok(login.includes('limit: 5'), '로그인 IP당 분당 5회');
  assert.ok(login.includes('LOGIN_FAILED_MESSAGE'), '실패 메시지 통일');

  const visits = await (await fetch('./api/admin/visits.js?cb=v114test')).text();
  assert.ok(visits.includes('readSession'));
  assert.ok(visits.includes("action: 'list'") && visits.includes("action: 'delete'"));
  assert.ok(visits.includes('text/csv'));
  assert.ok(visits.includes('summaryToCsv') && visits.includes('visitsToCsv'));

  const gs = await (await fetch('./apps-script/visit-log.gs?cb=v114test')).text();
  assert.ok(gs.includes('LockService.getScriptLock()'), 'LockService 동시성 보호');
  assert.ok(gs.includes("getProperty('SHEET_WEBHOOK_TOKEN')"), '토큰은 스크립트 속성에서');
  assert.ok(gs.includes("getProperty('SPREADSHEET_ID')"));
  assert.ok(gs.includes('MERGE_WINDOW_MS = 30 * 60 * 1000'), '30분 같은 방문 병합');
  assert.ok(gs.includes("SHEET_LOG = '접속로그'") && gs.includes("SHEET_SUMMARY = '닉네임요약'"), '2개 탭 자동 생성');
  assert.ok(gs.includes("action === 'visit'") && gs.includes("action === 'list'") && gs.includes("action === 'delete'"));
  assert.equal(gs.includes('script.google.com/macros/s/'), false, 'URL 하드코딩 없음');
  // 토큰으로 보이는 긴 리터럴이 코드에 없는지(속성 키 이름 제외)
  assert.equal(/getProperty\('SHEET_WEBHOOK_TOKEN'\)\s*\|\|\s*'[^']+'/.test(gs), false, '토큰 기본값 하드코딩 없음');

  const readme = await (await fetch('./apps-script/README.md?cb=v114test')).text();
  assert.ok(readme.includes('SHEET_WEBHOOK_URL') && readme.includes('SHEET_WEBHOOK_TOKEN'));
  assert.ok(readme.includes('배포'));
});
