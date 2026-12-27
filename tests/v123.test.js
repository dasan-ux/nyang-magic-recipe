// 냥이네 마법의 레시피 v123 — 🏆 오락실 미니게임 TOP 10 랭킹 (Google 시트 웹훅 연동)
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행 · 고정 시각 2026-12-24 03:20 KST)
//
// - js/arcadeRanking.js: 제출 페이로드·점수 검증·순위 정규화(isMe)·달성 시각·기본 게임 선택 · fetch/submit graceful fallback
// - js/views/arcadeRankingView.js: 랭킹 모달 HTML (로딩·TOP 10·빈 상태·준비 중·내 기록 강조·닉네임 미설정 안내·HTML 이스케이프)
// - api/arcade-ranking.js: GET/POST 핸들러(브라우저에서 CommonJS 셰임으로 실제 코드 실행) — 화이트리스트·점수 검증·fallback·TOP 10 정규화
// - apps-script/visit-log.gs: buildArcadeBoard_/handleArcadeSubmit_/handleArcadeRanking_ 실제 코드를 목 시트로 실행 (최고 기록만 갱신·TOP 10·내 순위)
// - 라이브 DOM: 오락실 로비 🏆 랭킹 버튼 → 모달 → 게임 전환/빈 상태/준비 중 → 게임 종료 자동 제출 → 결과 모달 랭킹 버튼
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { createInitialState } from '../js/storage.js';
import { ARCADE_GAMES } from '../js/games/arcadeCatalog.js';
import {
  ARCADE_RANKING_ENDPOINT, ARCADE_RANKING_TOP_N, ARCADE_RANKING_GAME_IDS, ARCADE_MAX_SCORE,
  isValidArcadeGameId, sanitizeRankingScore, getRankingNickname, isRankingNicknameUnset,
  buildRankingSubmitPayload, buildRankingQuery, rankMedal, normalizeRankingEntry,
  normalizeRankingResponse, fetchArcadeRanking, submitArcadeScore, formatAchievedDate,
  pickDefaultRankingGameId
} from '../js/arcadeRanking.js';
import {
  escapeRankingHtml, rankingFallbackMessage, renderRankingRows, renderArcadeRankingModal
} from '../js/views/arcadeRankingView.js';

const NOW = 1798050000000; // 2026-12-24 03:20 KST (하네스 고정 시각)
const DEV_ME = 'device-meee-9999';
const DEV_A = 'device-aaaa-0001';
const DEV_B = 'device-bbbb-0002';

function makeState(nickname = '주인님') {
  const s = createInitialState();
  s.settings = s.settings || {};
  s.settings.nickname = nickname;
  return s;
}

function jsonResponse(obj, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => obj };
}

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function closeAnyModal() {
  for (let i = 0; i < 8; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]');
    if (!closer) break;
    closer.click();
    await new Promise((r) => setTimeout(r, 280));
  }
}

async function waitFor(fn, timeout = 6000) {
  const start = performance.now();
  let lastErr = null;
  for (;;) {
    let v = false;
    try { v = fn(); } catch (e) { lastErr = e; v = false; }
    if (v) return v;
    if (performance.now() - start > timeout) throw new Error('waitFor timeout' + (lastErr ? ': ' + lastErr.message : ''));
    await new Promise((r) => setTimeout(r, 50));
  }
}

const TOP10 = [
  { rank: 1, nickname: '모찌팬', score: 12345, updatedAt: '2026-12-24T02:10:00+09:00', isMe: false },
  { rank: 2, nickname: '냥집사', score: 9800, updatedAt: '2026-12-24T01:40:00+09:00', isMe: false },
  { rank: 3, nickname: '구름이', score: 7700, updatedAt: '2026-12-23T23:50:00+09:00', isMe: false },
  { rank: 4, nickname: '권경', score: 4321, updatedAt: '2026-12-23T22:00:00+09:00', isMe: true },
  { rank: 5, nickname: '보리', score: 3900, updatedAt: '2026-12-23T20:00:00+09:00', isMe: false },
  { rank: 6, nickname: '콩이', score: 3000, updatedAt: '2026-12-23T10:00:00+09:00', isMe: false },
  { rank: 7, nickname: '라떼', score: 2500, updatedAt: '2026-12-22T10:00:00+09:00', isMe: false },
  { rank: 8, nickname: '눈송이', score: 2000, updatedAt: '2026-12-21T10:00:00+09:00', isMe: false },
  { rank: 9, nickname: '복숭아', score: 1500, updatedAt: '2026-12-20T10:00:00+09:00', isMe: false },
  { rank: 10, nickname: '오레오', score: 1000, updatedAt: '2026-12-20T09:00:00+09:00', isMe: false }
];

// ===== 1) 버전 · 프리캐시 · 패치노트 =====
test('v123 버전·프리캐시: APP_VERSION·CACHE_NAME v123 · 패치노트 1줄 · arcadeRanking 프리캐시 · mask-image 0건', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v123ver')).text();
  // v124부터 버전 문자열은 최신 버전으로 바뀌므로 정규식으로 완화 — v123 기능(랭킹 모달·자동 제출)은 아래 테스트로 확인한다
  assert.match(appSrc, /const APP_VERSION = 'v\d+';/, 'APP_VERSION 최신 버전 표기');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('arcade-ranking'), 'v123 랭킹 기능 유지');
  assert.ok(appSrc.includes("data-action=\"open-arcade-ranking\""), '결과 모달 랭킹 버튼');
  assert.ok(appSrc.includes("type: 'arcade-ranking'"), '랭킹 모달 타입');
  assert.ok(appSrc.includes('submitArcadeScore(app.state, gameId, score)'), '게임 종료 자동 제출');

  const sw = await (await fetch('./sw.js?cb=v123ver')).text();
  assert.match(sw, /const CACHE_NAME = 'nyang-magic-recipe-v\d+';/, 'CACHE_NAME 최신 버전 표기');
  assert.ok(sw.includes("'./js/arcadeRanking.js'"), 'arcadeRanking.js 프리캐시');
  assert.ok(sw.includes("'./js/views/arcadeRankingView.js'"), 'arcadeRankingView.js 프리캐시');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');

  const css = await (await fetch('./css/styles.css?cb=v123ver')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.ok(css.includes('.arcade-rank-btn') && css.includes('.arcade-rank-card') && css.includes('.ar-row.is-me'), 'v123 랭킹 CSS');
  const manipSel = [...css.matchAll(/([^{}]+)\{([^{}]*touch-action\s*:\s*manipulation[^{}]*)\}/g)].map((m) => m[1]).join(',');
  assert.ok(manipSel.includes('button'), '버튼 touch-action: manipulation 규칙 유지 (새 랭킹 버튼·칩 포함)');

  // api·apps-script 파일이 존재하고 새 action 을 이름으로 노출한다
  const apiSrc = await (await fetch('./api/arcade-ranking.js?cb=v123ver')).text();
  assert.ok(apiSrc.includes("action: 'arcade_ranking'"), 'API → arcade_ranking');
  assert.ok(apiSrc.includes("action: 'arcade_submit'"), 'API → arcade_submit');
  const gsSrc = await (await fetch('./apps-script/visit-log.gs?cb=v123ver')).text();
  assert.ok(gsSrc.includes("action === 'arcade_submit'") && gsSrc.includes("action === 'arcade_ranking'"), 'GS action 라우팅');
  assert.ok(gsSrc.includes("var SHEET_ARCADE = '오락실랭킹'"), 'GS 오락실랭킹 시트');
  assert.ok(gsSrc.includes("version: 'v123'"), 'GS doGet v123');
});

// ===== 2) 순수 함수 — 페이로드 · 검증 · 정규화 · 달성 시각 =====
test('v123 랭킹 순수 함수: 페이로드(닉네임/점수 검증) · 쿼리 · isMe 정규화 · 날짜 · 기본 게임 · 메달', () => {
  assert.equal(ARCADE_RANKING_ENDPOINT, '/api/arcade-ranking');
  assert.equal(ARCADE_RANKING_TOP_N, 10);
  assert.equal(ARCADE_MAX_SCORE, 10000000);
  assert.deepEqual(ARCADE_RANKING_GAME_IDS, ARCADE_GAMES.map((g) => g.id), '클라이언트 게임 ID 목록 = 카탈로그 21종');
  assert.equal(ARCADE_RANKING_GAME_IDS.length, 21);
  assert.equal(isValidArcadeGameId('sky_jump'), true);
  assert.equal(isValidArcadeGameId('nope'), false);
  assert.equal(isValidArcadeGameId(''), false);

  // 점수: 1 이상 정수, 상한 이하만
  assert.equal(sanitizeRankingScore(123), 123);
  assert.equal(sanitizeRankingScore('456'), 456);
  assert.equal(sanitizeRankingScore(0), 0);
  assert.equal(sanitizeRankingScore(-5), 0);
  assert.equal(sanitizeRankingScore(1.5), 0);
  assert.equal(sanitizeRankingScore(NaN), 0);
  assert.equal(sanitizeRankingScore(Infinity), 0);
  assert.equal(sanitizeRankingScore('abc'), 0);
  assert.equal(sanitizeRankingScore(ARCADE_MAX_SCORE + 1), 0);

  // 닉네임 미설정 판별
  assert.equal(getRankingNickname(makeState()), '', '주인님 = 미설정');
  assert.equal(isRankingNicknameUnset(makeState()), true);
  assert.equal(isRankingNicknameUnset(makeState('권경')), false);
  assert.equal(getRankingNickname(makeState('권경')), '권경');

  // 제출 페이로드
  const unset = makeState();
  const p1 = buildRankingSubmitPayload(unset, 'sky_jump', 1234, DEV_ME);
  assert.deepEqual(p1, { gameId: 'sky_jump', deviceId: DEV_ME, nickname: '손님-devi', score: 1234 });
  const p2 = buildRankingSubmitPayload(makeState('권경'), 'spot_diff', 77, DEV_ME);
  assert.equal(p2.nickname, '권경');
  assert.equal(p2.score, 77);
  assert.equal(buildRankingSubmitPayload(makeState('권경'), 'bogus', 10, DEV_ME), null, '모르는 게임');
  assert.equal(buildRankingSubmitPayload(makeState('권경'), 'sky_jump', 0, DEV_ME), null, '점수 0 제출 안 함');
  assert.equal(buildRankingSubmitPayload(makeState('권경'), 'sky_jump', -3, DEV_ME), null);
  assert.equal(buildRankingSubmitPayload(makeState('권경'), 'sky_jump', 10.5, DEV_ME), null);
  assert.equal(buildRankingSubmitPayload(makeState('권경'), 'sky_jump', 10, 'short'), null, '잘못된 deviceId');

  // 쿼리
  assert.equal(buildRankingQuery('sky_jump', DEV_ME), `/api/arcade-ranking?gameId=sky_jump&deviceId=${DEV_ME}`);
  assert.equal(buildRankingQuery('sky_jump', ''), '/api/arcade-ranking?gameId=sky_jump');

  // 정규화: 상위 10개만 · 순위 오름차순 · isMe(플래그 또는 deviceId 일치) · 닉네임 문자 제거
  const resp = normalizeRankingResponse({
    ok: true, gameId: 'sky_jump', myRank: 12, total: 40, configured: true,
    rankings: [
      ...TOP10,
      { rank: 11, nickname: '열한번', score: 900, updatedAt: '2026-12-19T10:00:00+09:00' },
      { rank: 12, nickname: '열두번', score: 800, updatedAt: '2026-12-19T09:00:00+09:00', deviceId: DEV_ME }
    ]
  }, DEV_ME);
  assert.equal(resp.ok, true);
  assert.equal(resp.fallback, false);
  assert.equal(resp.rankings.length, 10, 'TOP 10 까지만');
  assert.equal(resp.rankings[0].rank, 1);
  assert.equal(resp.rankings[9].rank, 10);
  assert.equal(resp.rankings.filter((r) => r.isMe).length, 1, 'isMe 는 한 명');
  assert.equal(resp.rankings.find((r) => r.isMe).rank, 4);
  assert.equal(resp.myRank, 12);
  assert.equal(resp.total, 40);
  assert.equal(resp.rankings.some((r) => 'deviceId' in r), false, 'deviceId 노출 안 함');

  // deviceId 일치로도 isMe 판별 (구버전 시트 응답 호환)
  const viaDev = normalizeRankingEntry({ rank: 2, nickname: '나', score: 50, updatedAt: '2026-12-24T01:00:00+09:00', deviceId: DEV_ME }, 1, DEV_ME);
  assert.equal(viaDev.isMe, true);
  assert.equal(normalizeRankingEntry({ rank: 2, nickname: '남', score: 50, deviceId: DEV_A }, 1, DEV_ME).isMe, false);
  assert.equal(normalizeRankingEntry({ rank: 1, nickname: '<b>x</b>', score: 10 }, 0, '').nickname, 'bx/b');
  assert.equal(normalizeRankingEntry({ rank: 1, nickname: 'x', score: 0 }, 0, ''), null, '점수 0 항목 제거');
  assert.equal(normalizeRankingEntry(null, 0, ''), null);
  // ok:false 응답 → fallback
  const fb = normalizeRankingResponse({ ok: false, fallback: true, code: 'not_ready', rankings: [] }, DEV_ME);
  assert.equal(fb.ok, false);
  assert.equal(fb.fallback, true);
  assert.equal(fb.code, 'not_ready');
  assert.deepEqual(fb.rankings, []);

  // 메달
  // v127: 1·2·3위는 커스텀 금·은·동 리본 메달 아이콘 SVG
  assert.ok(rankMedal(1).includes('nyang-ico--medal-gold'), '1위 금메달');
  assert.ok(rankMedal(2).includes('nyang-ico--medal-silver'), '2위 은메달');
  assert.ok(rankMedal(3).includes('nyang-ico--medal-bronze'), '3위 동메달');
  assert.equal(rankMedal(4), '4');
  assert.equal(rankMedal(10), '10');

  // 달성 시각 (KST 기준)
  assert.equal(formatAchievedDate('2026-12-24T01:00:00+09:00', NOW), '오늘');
  assert.equal(formatAchievedDate('2026-12-23T23:59:00+09:00', NOW), '어제');
  assert.equal(formatAchievedDate('2026-12-23T10:00:00+09:00', NOW), '어제');
  assert.equal(formatAchievedDate('2026-12-20T10:00:00+09:00', NOW), '12.20');
  assert.equal(formatAchievedDate('garbage', NOW), '');
  assert.equal(formatAchievedDate(null, NOW), '');

  // 기본 게임: 마지막 플레이 → 최고 기록이 가장 높은 게임 → 첫 게임
  const st = makeState('권경');
  st.arcadeHighScores = { sky_jump: 50, spot_diff: 900, cat_knead: 300 };
  assert.equal(pickDefaultRankingGameId(st, 'cat_knead'), 'cat_knead');
  assert.equal(pickDefaultRankingGameId(st, null), 'spot_diff');
  assert.equal(pickDefaultRankingGameId(makeState(), null), ARCADE_GAMES[0].id);
});

// ===== 3) fetch/submit — mock fetch · graceful fallback =====
test('v123 fetch/submit: GET 쿼리·POST 본문·keepalive · 네트워크/준비 중 fallback 에서 절대 throw 안 함', async () => {
  const state = makeState('권경');
  const calls = [];

  // GET 정상
  const okFetch = async (url, init) => {
    calls.push({ url, init });
    return jsonResponse({ ok: true, configured: true, gameId: 'sky_jump', rankings: TOP10, myRank: 4, total: 12 });
  };
  const got = await fetchArcadeRanking('sky_jump', { deviceId: DEV_ME, fetchImpl: okFetch });
  assert.equal(got.ok, true);
  assert.equal(got.rankings.length, 10);
  assert.equal(got.myRank, 4);
  assert.equal(calls[0].url, `/api/arcade-ranking?gameId=sky_jump&deviceId=${DEV_ME}`);
  assert.equal((calls[0].init.method || 'GET').toUpperCase(), 'GET');

  // GET 준비 중(시트 미갱신)
  const notReady = await fetchArcadeRanking('sky_jump', {
    deviceId: DEV_ME,
    fetchImpl: async () => jsonResponse({ ok: false, fallback: true, code: 'not_ready', rankings: [] })
  });
  assert.equal(notReady.ok, false);
  assert.equal(notReady.fallback, true);
  assert.equal(notReady.code, 'not_ready');
  assert.deepEqual(notReady.rankings, []);

  // GET 환경변수 누락
  const notCfg = await fetchArcadeRanking('sky_jump', {
    deviceId: DEV_ME,
    fetchImpl: async () => jsonResponse({ ok: false, fallback: true, configured: false, code: 'not_configured', rankings: [] })
  });
  assert.equal(notCfg.code, 'not_configured');
  assert.equal(notCfg.configured, false);

  // GET 네트워크 오류 → fallback (throw 없음)
  const netErr = await fetchArcadeRanking('sky_jump', {
    deviceId: DEV_ME,
    fetchImpl: async () => { throw new TypeError('Failed to fetch'); }
  });
  assert.equal(netErr.ok, false);
  assert.equal(netErr.fallback, true);
  assert.equal(netErr.code, 'network');
  assert.deepEqual(netErr.rankings, []);

  // GET 잘못된 gameId → fetch 자체를 안 함
  let called = 0;
  const badGame = await fetchArcadeRanking('bogus', { deviceId: DEV_ME, fetchImpl: async () => { called += 1; return jsonResponse({ ok: true, rankings: [] }); } });
  assert.equal(called, 0);
  assert.equal(badGame.code, 'bad_game_id');

  // POST 정상
  const postCalls = [];
  const postRes = await submitArcadeScore(state, 'sky_jump', 1234, {
    deviceId: DEV_ME,
    fetchImpl: async (url, init) => {
      postCalls.push({ url, init });
      return jsonResponse({ ok: true, gameId: 'sky_jump', best: 1234, rank: 3, total: 12, created: true, updated: false });
    }
  });
  assert.equal(postRes.ok, true);
  assert.equal(postRes.rank, 3);
  assert.equal(postRes.total, 12);
  assert.equal(postRes.created, true);
  assert.equal(postCalls[0].url, '/api/arcade-ranking');
  assert.equal(postCalls[0].init.method, 'POST');
  assert.equal(postCalls[0].init.keepalive, true);
  assert.equal(postCalls[0].init.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(postCalls[0].init.body), { gameId: 'sky_jump', deviceId: DEV_ME, nickname: '권경', score: 1234 });

  // POST 점수 0 → 제출 안 함
  let postCalled = 0;
  const skipped = await submitArcadeScore(state, 'sky_jump', 0, { deviceId: DEV_ME, fetchImpl: async () => { postCalled += 1; return jsonResponse({ ok: true }); } });
  assert.equal(skipped.skipped, true);
  assert.equal(postCalled, 0);

  // POST 네트워크 오류 → fallback (throw 없음)
  const postNet = await submitArcadeScore(state, 'sky_jump', 99, {
    deviceId: DEV_ME,
    fetchImpl: async () => { throw new TypeError('Failed to fetch'); }
  });
  assert.equal(postNet.ok, false);
  assert.equal(postNet.fallback, true);
  assert.equal(postNet.code, 'network');
  assert.equal(postNet.gameId, 'sky_jump');

  // POST 준비 중
  const postNotReady = await submitArcadeScore(state, 'sky_jump', 99, {
    deviceId: DEV_ME,
    fetchImpl: async () => jsonResponse({ ok: false, fallback: true, code: 'not_ready' })
  });
  assert.equal(postNotReady.ok, false);
  assert.equal(postNotReady.code, 'not_ready');
});

// ===== 4) 랭킹 모달 뷰 (순수 HTML) =====
test('v123 랭킹 모달 뷰: 로딩 · TOP 10(🥇🥈🥉·숫자) · isMe 강조 · 빈 상태 · 준비 중/오프라인 · 닉네임 안내 · HTML 이스케이프', () => {
  assert.equal(escapeRankingHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  assert.equal(escapeRankingHtml('a&"b\'c'), 'a&amp;&quot;b&#39;c');
  assert.ok(rankingFallbackMessage('not_ready').includes('준비'));
  assert.ok(rankingFallbackMessage('not_configured').includes('준비'));
  assert.ok(rankingFallbackMessage('network').includes('인터넷'));
  assert.ok(rankingFallbackMessage('upstream_error').includes('불러오지'));

  // 로딩
  const loading = renderArcadeRankingModal({ type: 'arcade-ranking', gameId: 'sky_jump', status: 'loading', rankings: [], myRank: 0, total: 0 }, { localBest: 0, nicknameUnset: true, nowMs: NOW });
  assert.ok(loading.includes('랭킹 불러오는 중'), '로딩 문구');
  assert.ok(loading.includes('arcade-rank-card'), '랭킹 모달 카드');
  assert.equal((loading.match(/class="ar-pill/g) || []).length, 21, '게임 선택 칩 21종');
  assert.ok(loading.includes('class="ar-pill active"'), '현재 게임 칩 활성');
  assert.ok(loading.includes('data-game-id="sky_jump"'), '게임 ID 칩');
  assert.ok(loading.includes('스카이 점프'), '게임 제목');
  assert.ok(loading.includes('닉네임을 정하면'), '닉네임 미설정 안내');
  assert.equal(loading.includes('ar-row'), false, '로딩 중 행 없음');

  // TOP 10
  const ready = renderArcadeRankingModal({ type: 'arcade-ranking', gameId: 'sky_jump', status: 'ready', rankings: TOP10, myRank: 4, total: 12 }, { localBest: 4321, nicknameUnset: false, nowMs: NOW });
  assert.equal((ready.match(/<li class="ar-row/g) || []).length, 10, 'TOP 10 행 10개');
  assert.ok(ready.includes('nyang-ico--medal-gold') && ready.includes('nyang-ico--medal-silver') && ready.includes('nyang-ico--medal-bronze'), '1~3위 커스텀 메달');
  assert.ok(ready.includes('>4</span>'), '4위 숫자');
  assert.ok(ready.includes('>10</span>'), '10위 숫자');
  assert.equal((ready.match(/class="ar-row is-me[^"]*" data-rank/g) || []).length, 1, 'isMe 행 1개 강조');
  assert.ok(ready.includes('ar-me-tag">나<'), '나 배지');
  assert.ok(ready.includes('4,321'), '점수 포맷');
  assert.ok(ready.includes('12.3K'), '1위 점수 포맷 (formatNum 10,000 이상 = K 단위)');
  assert.ok(ready.includes('오늘') && ready.includes('어제') && ready.includes('12.20'), '달성 시각 표시');
  assert.ok(ready.includes('내 순위 <b>4위</b>') && ready.includes('12명 참가'), '내 순위 푸터');
  assert.ok(ready.includes('내 최고 기록 <b>4,321점</b>'), '내 최고 기록');
  assert.equal(ready.includes('닉네임을 정하면'), false, '닉네임 설정 시 안내 없음');

  // TOP 10 밖 내 순위
  const out = renderArcadeRankingModal({ type: 'arcade-ranking', gameId: 'sky_jump', status: 'ready', rankings: TOP10, myRank: 12, total: 40 }, { localBest: 800, nicknameUnset: false, nowMs: NOW });
  assert.ok(out.includes('내 순위 <b>12위</b>') && out.includes('TOP 10 밖'), 'TOP 10 밖 표시');

  // 빈 상태
  const empty = renderArcadeRankingModal({ type: 'arcade-ranking', gameId: 'spot_diff', status: 'ready', rankings: [], myRank: 0, total: 0 }, { localBest: 0, nicknameUnset: false, nowMs: NOW });
  assert.ok(empty.includes('아직 기록이 없어요!'), '빈 상태 문구');
  assert.ok(empty.includes('첫 1등에 도전해 보세요!'), '빈 상태 도전 문구');
  assert.ok(empty.includes('아직 내 기록이 없어요'), '내 기록 없음 안내');
  assert.ok(empty.includes('냥이 틀린그림찾기'), '게임 제목 전환');

  // 준비 중 / 오프라인 fallback
  const fb = renderArcadeRankingModal({ type: 'arcade-ranking', gameId: 'sky_jump', status: 'fallback', code: 'not_ready', rankings: [], myRank: 0, total: 0 }, { localBest: 4321, nicknameUnset: false, nowMs: NOW });
  assert.ok(fb.includes('랭킹을 준비하고 있어요'), '준비 중 문구');
  assert.ok(fb.includes('내 최고 기록은 4,321점이에요'), '로컬 최고 기록 안내');
  assert.ok(fb.includes('data-action="reload-arcade-ranking"'), '다시 시도 버튼');
  const net = renderArcadeRankingModal({ type: 'arcade-ranking', gameId: 'sky_jump', status: 'fallback', code: 'network', rankings: [], myRank: 0, total: 0 }, { localBest: 0, nicknameUnset: false, nowMs: NOW });
  assert.ok(net.includes('인터넷 연결을 확인'), '오프라인 문구');

  // HTML 이스케이프: 다른 사람 닉네임에 태그가 들어와도 그대로 실행되지 않는다
  const evil = renderRankingRows([{ rank: 1, nickname: '<img src=x onerror=alert(1)>', score: 100, updatedAt: '2026-12-24T01:00:00+09:00', isMe: false }], NOW);
  assert.equal(evil.includes('<img'), false, '원본 <img 태그 없음');
  assert.ok(evil.includes('&lt;img src=x onerror=alert(1)&gt;'), '이스케이프된 닉네임');
});

// ===== 5) api/arcade-ranking.js 실제 핸들러 (CommonJS 셰임으로 브라우저에서 실행) =====
async function loadArcadeApi() {
  const src = await (await fetch('./api/arcade-ranking.js?cb=v123api')).text();
  const mod = { exports: {} };
  const fakeRatelm = () => ({
    createRateLimiter: () => () => null,
    rejectIfRateLimited: () => false
  });
  const bufferShim = { byteLength: (s) => new TextEncoder().encode(String(s)).length };
  const proc = { env: {} };
  const factory = new Function('require', 'module', 'exports', 'process', 'Buffer', src);
  factory(fakeRatelm, mod, mod.exports, proc, bufferShim);
  mod.exports.__env = proc.env;
  return mod.exports;
}

function makeRes() {
  const res = { statusCode: 200, headers: {}, jsonBody: undefined };
  res.setHeader = (k, v) => { res.headers[String(k).toLowerCase()] = v; return res; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { res.jsonBody = o; return res; };
  return res;
}

function apiReq({ method = 'GET', query = {}, body, ip = '10.1.2.3' } = {}) {
  return { method, query, body, headers: { 'x-forwarded-for': ip }, url: '/api/arcade-ranking' };
}

test('v123 API 핸들러: 검증(400/405/413) · 미설정/준비 중 fallback · 시트 웹훅 호출 본문 · TOP 10 정규화·deviceId 비노출', async () => {
  const handler = await loadArcadeApi();
  const ENV = handler.__env;
  const T = handler.__test;
  assert.equal(T.ARCADE_GAME_IDS.length, 21);
  assert.deepEqual(T.ARCADE_GAME_IDS, ARCADE_RANKING_GAME_IDS, 'API 게임 화이트리스트 = 카탈로그 21종');
  assert.equal(T.isValidGameId('pastry_2048'), true);
  assert.equal(T.isValidGameId('nope'), false);
  assert.equal(T.sanitizeScore('77'), 77);
  assert.equal(T.sanitizeScore(0), 0);
  assert.equal(T.sanitizeScore(-1), 0);
  assert.equal(T.sanitizeScore(2.5), 0);
  assert.equal(T.sanitizeScore(1e9), 0);
  assert.equal(T.resolveRankingNickname('', DEV_ME), '손님-devi');
  assert.equal(T.resolveRankingNickname('권경', DEV_ME), '권경');
  assert.equal(T.resolveRankingNickname('주인님', DEV_ME), '손님-devi');

  const REAL_FETCH = window.fetch.bind(window);
  const webhookCalls = [];
  const mockWebhook = async (url, init) => {
    webhookCalls.push({ url, body: JSON.parse(init.body) });
    return jsonResponse({ ok: true, gameId: 'sky_jump', rankings: TOP10, myRank: 4, total: 12, generatedAt: '2026-12-24T03:20:00+09:00' });
  };

  try {
    // (a) 환경변수 없음 → 200 graceful fallback
    const res0 = makeRes();
    await handler(apiReq({ method: 'GET', query: { gameId: 'sky_jump' } }), res0);
    assert.equal(res0.statusCode, 200);
    assert.equal(res0.jsonBody.ok, false);
    assert.equal(res0.jsonBody.fallback, true);
    assert.equal(res0.jsonBody.code, 'not_configured');
    assert.deepEqual(res0.jsonBody.rankings, []);

    // (b) 잘못된 입력 → 400 · 405 · 413
    const bad1 = makeRes();
    await handler(apiReq({ method: 'GET', query: { gameId: 'evil;drop' } }), bad1);
    assert.equal(bad1.statusCode, 400);
    assert.equal(bad1.jsonBody.code, 'bad_game_id');
    const bad2 = makeRes();
    await handler(apiReq({ method: 'GET', query: { gameId: 'sky_jump', deviceId: 'short' } }), bad2);
    assert.equal(bad2.statusCode, 400);
    assert.equal(bad2.jsonBody.code, 'bad_device_id');
    const bad3 = makeRes();
    await handler(apiReq({ method: 'PUT' }), bad3);
    assert.equal(bad3.statusCode, 405);
    assert.equal(bad3.headers.allow, 'GET, POST');
    const tooBig = makeRes();
    await handler(apiReq({ method: 'POST', body: { gameId: 'sky_jump', deviceId: DEV_ME, nickname: 'x'.repeat(600), score: 10 } }), tooBig);
    assert.equal(tooBig.statusCode, 413);

    // (c) GET 정상 — 웹훅 호출 본문 확인 + 응답 정규화
    window.fetch = mockWebhook;
    ENV.SHEET_WEBHOOK_URL = 'https://script.google.com/macros/s/unit/exec';
    ENV.SHEET_WEBHOOK_TOKEN = 'unit-token';

    const res1 = makeRes();
    await handler(apiReq({ method: 'GET', query: { gameId: 'sky_jump', deviceId: DEV_ME } }), res1);
    assert.equal(res1.statusCode, 200);
    assert.equal(res1.headers['cache-control'], 'no-store');
    assert.equal(res1.jsonBody.ok, true);
    assert.equal(res1.jsonBody.rankings.length, 10);
    assert.equal(res1.jsonBody.rankings[0].rank, 1);
    assert.equal(res1.jsonBody.rankings[0].nickname, '모찌팬');
    assert.equal(res1.jsonBody.rankings.filter((r) => r.isMe).length, 1);
    assert.equal(res1.jsonBody.rankings.find((r) => r.isMe).rank, 4);
    assert.equal(res1.jsonBody.myRank, 4);
    assert.equal(res1.jsonBody.total, 12);
    assert.equal(res1.jsonBody.rankings.some((r) => 'deviceId' in r), false, 'deviceId 응답 비노출');
    assert.equal(webhookCalls[0].url, 'https://script.google.com/macros/s/unit/exec');
    assert.deepEqual(webhookCalls[0].body, { token: 'unit-token', action: 'arcade_ranking', gameId: 'sky_jump', deviceId: DEV_ME });

    // (d) 시트가 아직 새 버전이 아님(unknown_action) → 200 not_ready fallback
    window.fetch = async () => jsonResponse({ ok: false, code: 'unknown_action' });
    const res2 = makeRes();
    await handler(apiReq({ method: 'GET', query: { gameId: 'sky_jump' } }), res2);
    assert.equal(res2.statusCode, 200);
    assert.equal(res2.jsonBody.ok, false);
    assert.equal(res2.jsonBody.fallback, true);
    assert.equal(res2.jsonBody.code, 'not_ready');
    assert.deepEqual(res2.jsonBody.rankings, []);

    // (e) 시트 웹훅 네트워크 오류 → 200 fallback
    window.fetch = async () => { throw new TypeError('Failed to fetch'); };
    const res3 = makeRes();
    await handler(apiReq({ method: 'GET', query: { gameId: 'sky_jump' } }), res3);
    assert.equal(res3.statusCode, 200);
    assert.equal(res3.jsonBody.fallback, true);
    assert.equal(res3.jsonBody.code, 'network_error');

    // (f) POST 검증 — 잘못된 점수·게임·기기
    for (const badScore of [0, -10, 1.5, 10000001, 'abc', null]) {
      const r = makeRes();
      await handler(apiReq({ method: 'POST', body: { gameId: 'sky_jump', deviceId: DEV_ME, nickname: '권경', score: badScore } }), r);
      assert.equal(r.statusCode, 400, 'score=' + badScore);
      assert.equal(r.jsonBody.code, 'bad_score');
    }
    const badG = makeRes();
    await handler(apiReq({ method: 'POST', body: { gameId: 'bogus', deviceId: DEV_ME, score: 10 } }), badG);
    assert.equal(badG.jsonBody.code, 'bad_game_id');
    const badD = makeRes();
    await handler(apiReq({ method: 'POST', body: { gameId: 'sky_jump', deviceId: 'x', score: 10 } }), badD);
    assert.equal(badD.jsonBody.code, 'bad_device_id');

    // (g) POST 정상 — 웹훅 본문(닉네임 해석·서버 시각 비전송) + 응답
    const submitCalls = [];
    window.fetch = async (url, init) => {
      submitCalls.push({ url, body: JSON.parse(init.body) });
      return jsonResponse({ ok: true, gameId: 'sky_jump', created: true, updated: false, best: 1234, rank: 3, total: 12 });
    };
    const res4 = makeRes();
    await handler(apiReq({ method: 'POST', body: { gameId: 'sky_jump', deviceId: DEV_ME, nickname: '', score: 1234 } }), res4);
    assert.equal(res4.statusCode, 200);
    assert.equal(res4.jsonBody.ok, true);
    assert.equal(res4.jsonBody.rank, 3);
    assert.equal(res4.jsonBody.total, 12);
    assert.equal(res4.jsonBody.best, 1234);
    assert.equal(res4.jsonBody.nickname, '손님-devi', '닉네임 미설정 → 손님-xxxx');
    assert.deepEqual(submitCalls[0].body, { token: 'unit-token', action: 'arcade_submit', gameId: 'sky_jump', deviceId: DEV_ME, nickname: '손님-devi', score: 1234 });

    const res5 = makeRes();
    await handler(apiReq({ method: 'POST', body: JSON.stringify({ gameId: 'spot_diff', deviceId: DEV_ME, nickname: '권경', score: '88' }) }), res5);
    assert.equal(res5.statusCode, 200);
    assert.equal(res5.jsonBody.ok, true);
    assert.equal(submitCalls[1].body.score, 88, '문자열 점수는 숫자로 변환');
    assert.equal(submitCalls[1].body.nickname, '권경');

    // (h) POST 시트 미갱신 → 200 not_ready fallback
    window.fetch = async () => jsonResponse({ ok: false, code: 'unknown_action' });
    const res6 = makeRes();
    await handler(apiReq({ method: 'POST', body: { gameId: 'sky_jump', deviceId: DEV_ME, nickname: '권경', score: 50 } }), res6);
    assert.equal(res6.statusCode, 200);
    assert.equal(res6.jsonBody.fallback, true);
    assert.equal(res6.jsonBody.code, 'not_ready');
  } finally {
    window.fetch = REAL_FETCH;
    delete ENV.SHEET_WEBHOOK_URL;
    delete ENV.SHEET_WEBHOOK_TOKEN;
  }
});

// ===== 6) apps-script/visit-log.gs 실제 함수 (목 시트로 실행) =====
async function loadVisitLogGs() {
  const src = await (await fetch('./apps-script/visit-log.gs?cb=v123gs')).text();
  const utilities = {
    formatDate(date, tz, fmt) {
      const t = date instanceof Date ? date : new Date(date);
      const kst = new Date(t.getTime() + 9 * 3600 * 1000);
      const p = (n) => String(n).padStart(2, '0');
      return `${kst.getUTCFullYear()}-${p(kst.getUTCMonth() + 1)}-${p(kst.getUTCDate())}T${p(kst.getUTCHours())}:${p(kst.getUTCMinutes())}:${p(kst.getUTCSeconds())}+09:00`;
    }
  };
  const factory = new Function('Utilities', src + '\n;return { handleArcadeSubmit_, handleArcadeRanking_, buildArcadeBoard_, readArcadeRows_, ensureSheets_, doGet, SHEET_ARCADE, ARCADE_HEADERS, ARCADE_TOP_N };');
  return factory(utilities);
}

function makeArcadeSheet(rows) {
  const data = rows.map((r) => r.slice());
  const sheet = {
    data,
    getLastRow: () => data.length + 1,
    getRange: (row, col, numRows, numCols) => ({
      getValues: () => data.slice(row - 2, row - 2 + numRows).map((r) => r.slice(col - 1, col - 1 + numCols)),
      setValue: (v) => { data[row - 2][col - 1] = v; }
    }),
    appendRow: (arr) => { data.push(arr.slice()); },
    setFrozenRows: () => {}
  };
  const ss = { getSheetByName: (name) => (name === '오락실랭킹' ? sheet : null) };
  return { sheet, ss };
}

test('v123 Apps Script: 오락실랭킹 시트 자동 생성 · 최고 기록만 덮어쓰기 · 닉네임 동기화 · TOP 10 + 내 순위 · 입력 검증', async () => {
  const gs = await loadVisitLogGs();
  assert.equal(gs.SHEET_ARCADE, '오락실랭킹');
  assert.deepEqual(gs.ARCADE_HEADERS, ['gameId', 'deviceId', 'nickname', 'score', 'updatedAt']);
  assert.equal(gs.ARCADE_TOP_N, 10);

  // ensureSheets_: 오락실랭킹 탭이 없으면 헤더와 함께 자동 생성
  const created = [];
  const fakeSheets = {
    접속로그: { getLastRow: () => 1 },
    닉네임요약: { getLastRow: () => 1 }
  };
  const ssEnsure = {
    getSheetByName: (n) => fakeSheets[n] || null,
    insertSheet: (n) => {
      const sh = { name: n, rows: [], appendRow: (r) => sh.rows.push(r), setFrozenRows: () => {} };
      created.push(sh);
      fakeSheets[n] = sh;
      return sh;
    },
    getSheets: () => Object.values(fakeSheets)
  };
  gs.ensureSheets_(ssEnsure);
  assert.equal(created.length, 1, '새 시트 1개 생성');
  assert.equal(created[0].name, '오락실랭킹');
  assert.deepEqual(created[0].rows[0], ['gameId', 'deviceId', 'nickname', 'score', 'updatedAt']);

  const { sheet, ss } = makeArcadeSheet([]);

  // 빈 시트 랭킹
  const empty = gs.handleArcadeRanking_(ss, { gameId: 'sky_jump' });
  assert.equal(empty.ok, true);
  assert.deepEqual(empty.rankings, []);
  assert.equal(empty.total, 0);
  assert.equal(empty.myRank, 0);

  // 3명 제출
  const s1 = gs.handleArcadeSubmit_(ss, { gameId: 'sky_jump', deviceId: DEV_A, nickname: '권경', score: 120 });
  assert.equal(s1.ok, true);
  assert.equal(s1.created, true);
  assert.equal(s1.best, 120);
  const s2 = gs.handleArcadeSubmit_(ss, { gameId: 'sky_jump', deviceId: DEV_B, nickname: '형', score: 340 });
  assert.equal(s2.rank, 1, '340점 → 1위');
  const s3 = gs.handleArcadeSubmit_(ss, { gameId: 'sky_jump', deviceId: DEV_ME, nickname: '모찌', score: 250 });
  assert.equal(s3.rank, 2, '250점 → 2위');
  assert.equal(sheet.data.length, 3, '행 3개');

  // 같은 기기 낮은 점수 → 최고 기록 유지, 닉네임만 최신으로 동기화, updatedAt 유지
  const beforeRow = sheet.data.find((r) => r[1] === DEV_A).slice();
  const s4 = gs.handleArcadeSubmit_(ss, { gameId: 'sky_jump', deviceId: DEV_A, nickname: '권경님', score: 50 });
  assert.equal(s4.ok, true);
  assert.equal(s4.updated, false);
  assert.equal(s4.best, 120, '낮은 점수는 기록 안 함');
  assert.equal(sheet.data.length, 3, '행 늘지 않음');
  const afterRow = sheet.data.find((r) => r[1] === DEV_A);
  assert.equal(afterRow[2], '권경님', '닉네임은 최신값으로 동기화');
  assert.equal(afterRow[3], 120, '점수 유지');
  assert.equal(afterRow[4].getTime(), beforeRow[4].getTime(), '달성 시각 유지');

  // 같은 기기 높은 점수 → 최고 기록 갱신
  const s5 = gs.handleArcadeSubmit_(ss, { gameId: 'sky_jump', deviceId: DEV_A, nickname: '권경님', score: 500 });
  assert.equal(s5.updated, true);
  assert.equal(s5.best, 500);
  assert.equal(s5.rank, 1, '500점 → 1위');
  assert.equal(sheet.data.length, 3, '기존 행 덮어쓰기');
  assert.equal(sheet.data.find((r) => r[1] === DEV_A)[3], 500);

  // 다른 게임은 따로 집계
  gs.handleArcadeSubmit_(ss, { gameId: 'spot_diff', deviceId: DEV_A, nickname: '권경님', score: 999 });
  const otherGame = gs.handleArcadeRanking_(ss, { gameId: 'spot_diff', deviceId: DEV_A });
  assert.equal(otherGame.total, 1);
  assert.equal(otherGame.rankings.length, 1);
  assert.equal(otherGame.rankings[0].isMe, true);
  assert.equal(otherGame.myRank, 1);

  // 입력 검증
  assert.equal(gs.handleArcadeSubmit_(ss, { gameId: 'Bad Game!', deviceId: DEV_A, score: 10 }).code, 'bad_game_id');
  assert.equal(gs.handleArcadeSubmit_(ss, { gameId: 'sky_jump', deviceId: 'x', score: 10 }).code, 'bad_device_id');
  for (const bad of [0, -10, 1.5, 10000001, 'abc', null, Infinity]) {
    assert.equal(gs.handleArcadeSubmit_(ss, { gameId: 'sky_jump', deviceId: DEV_A, score: bad }).code, 'bad_score', 'score=' + bad);
  }
  assert.equal(gs.handleArcadeRanking_(ss, { gameId: 'Bad Game!' }).code, 'bad_game_id');
  assert.equal(gs.handleArcadeRanking_(ss, { gameId: 'sky_jump', deviceId: 'x' }).code, 'bad_device_id');

  // 12명으로 늘려 TOP 10 · 내 순위 · 동점 정렬 확인
  for (let i = 1; i <= 9; i++) {
    gs.handleArcadeSubmit_(ss, {
      gameId: 'cat_knead',
      deviceId: `device-knead-${String(i).padStart(4, '0')}`,
      nickname: `리듬${i}`,
      score: 1000 + i * 10
    });
  }
  // 동점 3명(1050): 먼저 세운 기록이 앞 (과거 날짜 행을 직접 넣어 확인 — knead-0005 는 NOW)
  sheet.data.push(['cat_knead', 'device-tie-0001', '먼저', 1050, new Date(NOW - 60000)]);
  sheet.data.push(['cat_knead', 'device-tie-0002', '나중', 1050, new Date(NOW - 1000)]);
  const board = gs.handleArcadeRanking_(ss, { gameId: 'cat_knead', deviceId: 'device-knead-0005' });
  assert.equal(board.ok, true);
  assert.equal(board.total, 11);
  assert.equal(board.rankings.length, 10, 'TOP 10 만');
  assert.equal(board.rankings[0].score, 1090, '가장 높은 점수가 1위');
  assert.deepEqual(
    [board.rankings[4].nickname, board.rankings[5].nickname, board.rankings[6].nickname],
    ['먼저', '나중', '리듬5'],
    '동점은 먼저 세운 기록이 위'
  );
  for (let i = 1; i < board.rankings.length; i++) {
    assert.ok(board.rankings[i - 1].score >= board.rankings[i].score, '점수 내림차순 ' + i);
    assert.equal(board.rankings[i].rank, i + 1, '순위 1..10');
  }
  assert.equal(board.rankings.some((r) => 'deviceId' in r), false, 'deviceId 비노출');
  assert.equal(board.rankings.filter((r) => r.isMe).length, 1, '내 행 1개');
  assert.equal(board.rankings.find((r) => r.isMe).rank, 7, 'knead-0005 = 1050점 동점 3인 중 3번째 → 7위');
  assert.equal(board.myRank, 7);

  // TOP 10 밖 내 순위
  sheet.data.push(['cat_knead', 'device-outside-99', '밖', 1, new Date(NOW - 500)]);
  const outside = gs.handleArcadeRanking_(ss, { gameId: 'cat_knead', deviceId: 'device-outside-99' });
  assert.equal(outside.total, 12);
  assert.equal(outside.rankings.length, 10);
  assert.equal(outside.myRank, 12, 'TOP 10 밖이어도 내 순위는 계산');
  assert.equal(outside.rankings.some((r) => r.isMe), false);

  // readArcadeRows_ 는 잘못된 행을 건너뛴다
  sheet.data.push(['sky_jump', 'device-badrow-1', '이상', 'NaN', new Date(NOW)]);
  sheet.data.push(['', '', '', '', '']);
  assert.equal(gs.readArcadeRows_(ss).length, sheet.data.length - 2, '잘못된 행 2개 무시');
});

// ===== 7) 라이브 DOM: 오락실 로비 → 랭킹 모달 → 상태 전환 → 게임 종료 자동 제출 =====
test('v123 라이브 DOM: 🏆 랭킹 버튼 → TOP 10 모달(isMe 강조) → 게임 전환(빈 상태·준비 중·재시도) → 게임 종료 자동 제출·결과 모달', async () => {
  await closeAnyModal();
  const realFetch = window.fetch.bind(window);
  const calls = [];
  let mode = 'top';

  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (!url.includes('/api/arcade-ranking')) return realFetch(input, init);
    const method = String(init.method || 'GET').toUpperCase();
    const parsedUrl = new URL(url, location.origin);
    const gameId = parsedUrl.searchParams.get('gameId') || '';
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url, method, gameId, deviceId: parsedUrl.searchParams.get('deviceId'), body, keepalive: !!init.keepalive });
    if (method === 'POST') {
      return jsonResponse({ ok: true, configured: true, gameId: body.gameId, nickname: body.nickname, score: body.score, created: true, updated: false, best: body.score, rank: 3, total: 12 });
    }
    if (mode === 'top') return jsonResponse({ ok: true, configured: true, gameId, rankings: TOP10, myRank: 4, total: 12, generatedAt: '2026-12-24T03:20:00+09:00' });
    if (mode === 'empty') return jsonResponse({ ok: true, configured: true, gameId, rankings: [], myRank: 0, total: 0 });
    if (mode === 'not_ready') return jsonResponse({ ok: false, fallback: true, configured: true, code: 'not_ready', gameId, rankings: [], myRank: 0, total: 0 });
    if (mode === 'network') throw new TypeError('Failed to fetch');
    return jsonResponse({ ok: true, configured: true, gameId, rankings: TOP10, myRank: 4, total: 12 });
  };

  try {
    // 1) 오락실 열기
    const arcadeSpot = document.querySelector('[data-action="open-world-panel"][data-panel="minigame"]');
    assert.ok(arcadeSpot, '마을 오락실 텐트 랜드마크');
    arcadeSpot.click();
    await waitFor(() => document.querySelector('#overlayRoot .arcade-rank-btn'), 4000);
    const rankBtn = document.querySelector('#overlayRoot .arcade-rank-btn');
    assert.ok(rankBtn.textContent.includes('랭킹'), '로비 🏆 랭킹 버튼');
    assert.equal(rankBtn.getAttribute('data-action'), 'open-arcade-ranking');
    // 390px 가로 넘침 없음
    assert.ok(document.documentElement.scrollWidth <= window.innerWidth + 1, '로비 가로 넘침 0');
    const overlayBody = document.getElementById('overlayScrollBody');
    assert.ok(overlayBody.scrollWidth <= overlayBody.clientWidth + 1, '오락실 패널 내부 가로 넘침 0');

    // 2) 랭킹 모달 열기 → 로딩 → TOP 10
    rankBtn.click();
    await waitFor(() => document.querySelector('.arcade-rank-card'), 3000);
    const modal = document.querySelector('.arcade-rank-card');
    assert.ok(modal, '랭킹 모달 표시');
    await waitFor(() => document.querySelectorAll('.ar-row').length === 10, 4000);
    assert.equal(calls[0].method, 'GET');
    assert.equal(calls[0].deviceId && calls[0].deviceId.length >= 8, true, 'deviceId 쿼리 포함');
    assert.equal(calls[0].gameId, rankBtn.getAttribute('data-game-id'), '기본 게임은 로비 버튼의 게임');
    const rows = [...document.querySelectorAll('.ar-row')];
    assert.equal(rows.length, 10, 'TOP 10 렌더');
    assert.ok(rows[0].querySelector('.ar-rank .nyang-ico--medal-gold'), '1위 금메달 아이콘');
    assert.ok(rows[1].querySelector('.ar-rank .nyang-ico--medal-silver'), '2위 은메달 아이콘');
    assert.ok(rows[2].querySelector('.ar-rank .nyang-ico--medal-bronze'), '3위 동메달 아이콘');
    assert.equal(rows[3].querySelector('.ar-rank').textContent.trim(), '4', '4위 숫자');
    const meRows = rows.filter((r) => r.classList.contains('is-me'));
    assert.equal(meRows.length, 1, 'isMe 행 강조 1개');
    assert.equal(meRows[0].querySelector('.ar-me-tag').textContent.trim(), '나');
    assert.ok(document.body.textContent.includes('내 순위 4위'), '내 순위 푸터');
    assert.ok(document.querySelector('.arcade-rank-card').textContent.includes('12명 참가'));
    // 모달 가로 넘침 0
    const card = document.querySelector('.arcade-rank-card');
    assert.ok(card.scrollWidth <= card.clientWidth + 1, '랭킹 모달 가로 넘침 0');
    // 터치 타깃 touch-action
    const pill = document.querySelector('.ar-pill');
    assert.equal(getComputedStyle(pill).touchAction, 'manipulation', '게임 칩 touch-action manipulation');

    // 3) 게임 전환 → 빈 상태
    mode = 'empty';
    const otherPill = document.querySelector('.ar-pill[data-game-id="spot_diff"]');
    assert.ok(otherPill, '다른 게임 칩 존재');
    otherPill.click();
    await waitFor(() => document.querySelector('.ar-empty'), 4000);
    assert.equal(calls[calls.length - 1].gameId, 'spot_diff', '게임 전환 시 gameId 쿼리 변경');
    assert.ok(document.querySelector('.ar-empty').textContent.includes('아직 기록이 없어요!'), '빈 상태 문구');
    assert.ok(document.querySelector('.ar-pill.active').getAttribute('data-game-id') === 'spot_diff', '활성 칩 이동');

    // 4) 준비 중(시트 미갱신) fallback → 다시 시도 → 성공
    mode = 'not_ready';
    document.querySelector('.ar-pill[data-game-id="sky_jump"]').click();
    await waitFor(() => document.querySelector('.ar-fallback'), 4000);
    assert.ok(document.querySelector('.ar-fallback').textContent.includes('랭킹을 준비하고 있어요'), '준비 중 문구');
    assert.ok(document.querySelector('.ar-retry-btn'), '다시 시도 버튼');
    mode = 'top';
    document.querySelector('.ar-retry-btn').click();
    await waitFor(() => document.querySelectorAll('.ar-row').length === 10, 4000);
    assert.equal(calls[calls.length - 1].gameId, 'sky_jump', '재시도도 같은 게임');

    // 5) 오프라인(네트워크 오류) → fallback (throw 없음 · 앱 에러 없음)
    mode = 'network';
    document.querySelector('.ar-pill[data-game-id="cat_knead"]').click();
    await waitFor(() => document.querySelector('.ar-fallback'), 4000);
    assert.ok(document.querySelector('.ar-fallback').textContent.includes('인터넷 연결을 확인'), '오프라인 문구');

    // 6) 모달 닫기
    document.querySelector('.arcade-rank-card [data-action="close-modal"]').click();
    await waitFor(() => !document.querySelector('.arcade-rank-card'), 2000);

    // 7) 게임 시작 → 점수 올린 뒤 정산 → 자동 제출 + 결과 모달 랭킹 버튼
    //    (3레인 산책 = 달린 거리로 점수가 일정하게 쌓이는 게임 — 타이밍에 따른 점수 0 플레이크 없음)
    mode = 'top';
    const before = calls.length;
    const playCard = document.querySelector('#overlayRoot .arcade-card[data-game-id="garden_dash"]');
    assert.ok(playCard, '3레인 산책 카드');
    playCard.click();
    await waitFor(() => document.querySelector('#arcadeCanvas'), 4000);
    await new Promise((r) => setTimeout(r, 1500)); // 달린 거리 점수 누적
    document.querySelector('[data-action="finish-arcade"]').click();
    await waitFor(() => document.querySelector('.modal-backdrop .modal-card'), 4000);
    await waitFor(() => calls.slice(before).some((c) => c.method === 'POST'), 4000);
    const post = calls.slice(before).find((c) => c.method === 'POST');
    assert.equal(post.url, '/api/arcade-ranking');
    assert.equal(post.keepalive, true, 'keepalive 전송');
    assert.equal(post.body.gameId, 'garden_dash');
    assert.equal(post.body.deviceId && post.body.deviceId.length >= 8, true, '같은 deviceId 재사용');
    assert.ok(post.body.score > 0, '유효 점수 제출 (score=' + post.body.score + ')');
    assert.equal(typeof post.body.nickname, 'string');
    assert.ok(post.body.nickname.length >= 2, '닉네임 (미설정이면 손님-xxxx)');
    // 결과 모달에 랭킹 반영 한 줄 + 랭킹 보기 버튼
    await waitFor(() => document.querySelector('.ar-result-rank'), 3000);
    assert.ok(document.querySelector('.ar-result-rank').textContent.includes('3위'), '결과 모달 랭킹 순위');
    const viewRankBtn = document.querySelector('.ar-open-from-result');
    assert.ok(viewRankBtn && viewRankBtn.getAttribute('data-action') === 'open-arcade-ranking', '결과 모달 🏆 랭킹 보기 버튼');
    assert.equal(viewRankBtn.getAttribute('data-game-id'), 'garden_dash');

    // 결과 모달에서 랭킹 버튼 → 해당 게임 랭킹 모달
    const before2 = calls.length;
    viewRankBtn.click();
    await waitFor(() => document.querySelectorAll('.ar-row').length === 10, 4000);
    assert.equal(calls[before2].gameId, 'garden_dash', '결과 모달에서 연 랭킹은 그 게임');
    document.querySelector('.arcade-rank-card [data-action="close-modal"]').click();
    await waitFor(() => !document.querySelector('.arcade-rank-card'), 2000);

    // 8) 오락실 나가기
    const exitBtn = document.querySelector('[data-action="exit-arcade"]') || document.querySelector('[data-action="close-overlay"]');
    if (exitBtn) exitBtn.click();
    await new Promise((r) => setTimeout(r, 400));
  } finally {
    window.fetch = realFetch;
  }
});
