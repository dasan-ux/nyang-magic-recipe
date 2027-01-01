// 냥이네 마법의 레시피 v140 — ⏸ 미니게임 일시정지 · 자동 저장 · 이어하기
//  1) 버전·SW·프리캐시·CSS v140 블록·불변식(정적)
//  2) js/games/arcadeResume.js 슬롯 모듈 (저장/읽기/만료/정리/포맷)
//  3) 21종 미니게임 전부 snapshot() → JSON → restore() 왕복 + 복원 후 계속 진행
//  4) 라이브 DOM: ⏸ 버튼 → 일시정지(루프 정지·점수 고정) → 계속하기 / visibilitychange 자동 멈춤·저장 / popstate 가드 / 닫기 가드 / 자동 저장
//  5) 라이브 DOM: 로비 이어하기 배너 → 게임 진입 [이어하기/새로 시작] → 이어하기 복원 → 정산 시 저장 삭제
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ARCADE_GAMES } from '../js/games/arcadeCatalog.js';
import { createActionGame } from '../js/games/gamesAction.js';
import { createPuzzleGame } from '../js/games/gamesPuzzle.js';
import { createSpotDiffGame } from '../js/games/gamesSpotDiff.js';
import {
  ARCADE_RESUME_KEY, ARCADE_RESUME_TTL_MS,
  readArcadeResume, writeArcadeResume, clearArcadeResume, isValidArcadeResume,
  formatResumeAge, formatResumeClock
} from '../js/games/arcadeResume.js';

async function waitFor(fn, timeout = 6000) {
  const start = performance.now();
  let lastErr = null;
  for (;;) {
    let v = false;
    try { v = fn(); } catch (e) { lastErr = e; v = false; }
    if (v) return v;
    if (performance.now() - start > timeout) throw new Error('waitFor timeout' + (lastErr ? ': ' + lastErr.message : ''));
    await new Promise((r) => setTimeout(r, 60));
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function closeAnyModal() {
  for (let i = 0; i < 12; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]')
      || document.querySelector('#overlayRoot [data-action="close-overlay"]');
    if (!closer) break;
    closer.click();
    await sleep(240);
  }
}

async function openArcadeLobby() {
  await closeAnyModal();
  // 이미 오락실 로비면 그대로
  if (document.querySelector('#overlayRoot .view-arcade')) return;
  const spot = document.querySelector('[data-action="open-world-panel"][data-panel="minigame"]');
  assert.ok(spot, '마을 오락실 랜드마크');
  spot.click();
  await waitFor(() => document.querySelector('#overlayRoot .view-arcade'), 5000);
  await sleep(120);
}

function scoreNow() {
  const el = document.getElementById('arcadeLiveScore');
  return el ? Number(String(el.textContent).replace(/[^0-9]/g, '')) : -1;
}

function slotRaw() {
  try { return JSON.parse(localStorage.getItem(ARCADE_RESUME_KEY)); } catch (e) { return null; }
}

function jsonResponse(obj, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => obj };
}

// ===== 1) 버전 · SW · 프리캐시 · CSS v140 블록 · 불변식 (정적) =====
test('v140 버전·SW·CSS: APP_VERSION/CACHE_NAME v140 · 패치노트 1줄 · arcadeResume 프리캐시 · v140 CSS 블록 · mask-image 0건', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v140ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v140';"), 'APP_VERSION = v140');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('미니게임을 하다가 화면을 끄거나 뒤로가기를 눌러도'), 'v140 패치노트 문구');
  assert.ok(appSrc.includes('이어하기 배너'), 'v140 패치노트에 이어하기 배너 안내');
  // 앱 쪽 핵심 배선
  assert.ok(appSrc.includes('function enterArcadePause'), 'enterArcadePause');
  assert.ok(appSrc.includes('function saveArcadeProgress'), 'saveArcadeProgress');
  assert.ok(appSrc.includes('function syncArcadePauseUI'), 'syncArcadePauseUI');
  assert.ok(appSrc.includes("case 'pause-arcade'") && appSrc.includes("case 'resume-arcade'"), '일시정지/계속하기 액션');
  assert.ok(appSrc.includes("case 'pause-exit-arcade'") && appSrc.includes("case 'pause-discard-exit'"), '저장 유지/저장 지우고 나가기 액션');
  assert.ok(appSrc.includes("case 'resume-arcade-saved'") && appSrc.includes("case 'discard-arcade-save'"), '로비 이어하기 액션');
  assert.ok(appSrc.includes("window.addEventListener('popstate'"), 'popstate 뒤로가기 가드');
  assert.ok(appSrc.includes("window.addEventListener('pagehide'"), 'pagehide 저장');
  assert.ok(appSrc.includes("enterArcadePause('pause', 'hidden')"), 'visibilitychange hidden 자동 멈춤');
  assert.ok(appSrc.includes('restore: restoreRec ? { score: restoreRec.score, state: restoreRec.state } : null'), '마운트 시 스냅샷 복원 전달');
  assert.ok(appSrc.includes('clearArcadeResume();'), '정상 종료 시 저장 삭제');

  const engineSrc = await (await fetch('./js/games/arcadeEngine.js?cb=v140eng')).text();
  assert.ok(engineSrc.includes('export function getArcadeSession'), 'getArcadeSession export');
  assert.ok(engineSrc.includes('function pause()') && engineSrc.includes('function resume()'), '엔진 pause/resume');
  assert.ok(engineSrc.includes('function buildSnapshot()'), '엔진 buildSnapshot');
  assert.ok(engineSrc.includes('elapsed += dt;'), '플레이 시간 누적');
  assert.ok(engineSrc.includes('() => ended || destroyed || paused'), '일시정지 중 조작 덱 입력 차단');

  const viewSrc = await (await fetch('./js/views/minigameView.js?cb=v140view')).text();
  assert.ok(viewSrc.includes('export function arcadePauseOverlayHtml'), '오버레이 빌더 export');
  assert.ok(viewSrc.includes('data-action="pause-arcade"'), '⏸ 버튼');
  assert.ok(viewSrc.includes('id="arcadePauseLayer"'), '오버레이 레이어');
  assert.ok(viewSrc.includes('data-action="resume-arcade"') && viewSrc.includes('data-action="restart-arcade"'), '계속하기/처음부터');
  assert.ok(viewSrc.includes('data-action="pause-exit-arcade"') && viewSrc.includes('data-action="pause-discard-exit"'), '목록으로(저장 유지)/저장 지우고 나가기');
  assert.ok(viewSrc.includes('arcade-resume-banner') && viewSrc.includes('data-action="resume-arcade-saved"'), '로비 이어하기 배너');
  assert.ok(viewSrc.includes("'저장 유지'") || viewSrc.includes('저장을 <b>유지</b>'), '저장 유지 여부 표기');

  const sw = await (await fetch('./sw.js?cb=v140sw')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v140';"), 'CACHE_NAME = v140');
  assert.ok(sw.includes("'./js/games/arcadeResume.js'"), 'arcadeResume.js 프리캐시');
  const assets = [...sw.matchAll(/\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  assert.deepEqual(assets.filter((a) => !fs.existsSync('./' + a)), [], '프리캐시 누락 파일 0');

  const css = await (await fetch('./css/styles.css?cb=v140css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.equal(css.includes('feTurbulence'), false, 'feTurbulence 0건 유지');
  const V140_HEAD = 'v140: ⏸ 미니게임 일시정지 · 자동 저장 · 이어하기';
  assert.ok(css.includes(V140_HEAD), 'v140 CSS 블록');
  const v140Css = css.slice(css.indexOf(V140_HEAD));
  for (const needle of [
    '.arcade-canvas-card {', 'position: relative;',
    '.arc-guide-pause-btn {', '.arc-pause-layer {', 'position: absolute;', 'inset: 0;',
    '.arc-pause-layer[hidden] {', 'display: none !important;',
    'body.arc-paused .arcade-control-deck {', 'pointer-events: none;',
    '.arc-pause-card {', '.arc-pause-primary {', '.arc-pause-btn {', '.arc-pause-btn.keep {', '.arc-pause-discard {',
    '.arcade-resume-banner {', '.arres-go {', '.arres-x {', '.ac-resume-tag {'
  ]) assert.ok(v140Css.includes(needle), 'v140 CSS ' + needle);
  assert.equal(/backdrop-filter\s*:/.test(v140Css), false, 'v140 블록 안 blur 선언 0건 (v137 최적화 유지)');
});

// ===== 2) 슬롯 모듈 (arcadeResume.js) =====
test('v140 arcadeResume: 저장/읽기 왕복 · 잘못된 값·7일 만료 정리 · 표기 포맷', () => {
  const mkStore = () => {
    const m = new Map();
    return {
      getItem: (k) => (m.has(k) ? m.get(k) : null),
      setItem: (k, v) => m.set(k, String(v)),
      removeItem: (k) => m.delete(k),
      _map: m
    };
  };
  assert.equal(ARCADE_RESUME_KEY, 'nyang_arcade_resume_v1');
  assert.equal(ARCADE_RESUME_TTL_MS, 7 * 24 * 60 * 60 * 1000);

  const store = mkStore();
  const now = 1800000000000;
  assert.equal(readArcadeResume(now, store), null, '빈 슬롯 → null');

  const rec = writeArcadeResume({ gameId: 'sky_jump', catId: 'mochi', score: 321.9, savedAt: now - 5000, elapsed: 12.5, reason: 'pause', state: { px: 1, plats: [{ x: 2, y: 3 }] } }, store);
  assert.ok(rec && rec.v === 1, '저장 레코드 v1');
  assert.equal(rec.score, 321, '점수 내림 정수화');
  const back = readArcadeResume(now, store);
  assert.equal(back.gameId, 'sky_jump');
  assert.equal(back.score, 321);
  assert.equal(back.state.plats[0].y, 3, '게임 상태 보존');
  assert.equal(JSON.parse(store.getItem(ARCADE_RESUME_KEY)).reason, 'pause');

  // 체크포인트(상태 없는) 저장도 허용
  writeArcadeResume({ gameId: 'yarn_snake', score: 0, savedAt: now, checkpoint: true, state: null }, store);
  const cp = readArcadeResume(now, store);
  assert.equal(cp.state, null);
  assert.equal(cp.checkpoint, true);

  // 깨진 JSON → 지우고 null
  store.setItem(ARCADE_RESUME_KEY, '{not json');
  assert.equal(readArcadeResume(now, store), null, '깨진 JSON → null');
  assert.equal(store.getItem(ARCADE_RESUME_KEY), null, '깨진 값은 정리');

  // 스키마 위반 → null + 정리
  store.setItem(ARCADE_RESUME_KEY, JSON.stringify({ v: 2, gameId: 'sky_jump', score: 10, savedAt: now }));
  assert.equal(readArcadeResume(now, store), null, '버전 불일치 → null');
  assert.equal(isValidArcadeResume({ v: 1, gameId: '', score: 1, savedAt: now }), false, 'gameId 없음');
  assert.equal(isValidArcadeResume({ v: 1, gameId: 'a', score: -1, savedAt: now }), false, '음수 점수');
  assert.equal(isValidArcadeResume({ v: 1, gameId: 'a', score: 1, savedAt: now, state: 'oops' }), false, 'state 형식');

  // 7일 만료 → null + 정리
  writeArcadeResume({ gameId: 'sky_jump', score: 55, savedAt: now - ARCADE_RESUME_TTL_MS - 1000, state: {} }, store);
  assert.equal(readArcadeResume(now, store), null, '7일 지난 판은 버린다');
  assert.equal(store.getItem(ARCADE_RESUME_KEY), null, '만료 슬롯 정리');
  // 미래 시각(시계 역행)도 버린다
  writeArcadeResume({ gameId: 'sky_jump', score: 55, savedAt: now + 10 * 60 * 1000, state: {} }, store);
  assert.equal(readArcadeResume(now, store), null, '미래 저장 시각 → 버림');

  // 정리
  writeArcadeResume({ gameId: 'sky_jump', score: 55, savedAt: now, state: {} }, store);
  clearArcadeResume(store);
  assert.equal(store.getItem(ARCADE_RESUME_KEY), null, 'clearArcadeResume');

  // 표기 포맷
  assert.equal(formatResumeAge(now - 10 * 1000, now), '방금 전');
  assert.equal(formatResumeAge(now - 3 * 60 * 1000, now), '3분 전');
  assert.equal(formatResumeAge(now - 2 * 3600 * 1000, now), '2시간 전');
  assert.equal(formatResumeAge(now - 26 * 3600 * 1000, now), '1일 전');
  assert.equal(formatResumeClock(Date.UTC(2027, 0, 1, 3, 5)), '12:05', 'KST HH:MM (+9)');
});

// ===== 3) 21종 미니게임 전체 스냅샷 왕복 =====
test('v140 21종 snapshot/restore: 모든 게임이 전체 상태를 직렬화해 새 판에 그대로 되돌리고, 복원 후에도 계속 플레이된다', async () => {
  const noop = () => {};
  const audio = new Proxy({}, { get: () => noop });
  const makeEnv = (get, extra = {}) => ({
    CW: 340, CH: 400, catImg: null, audio,
    pointer: { down: false, x: 170, y: 200 },
    getScore: get.get, setScore: get.set, addScore: get.add,
    shake: noop, flash: noop, ring: noop, burst: noop, popup: noop, gameOver: noop,
    ...extra
  });
  const mk = (id, env) => createActionGame(id, env) || createPuzzleGame(id, env) || (id === 'spot_diff' ? createSpotDiffGame(env) : null);

  assert.equal(ARCADE_GAMES.length, 21, '오락실 미니게임 21종');
  const covered = [];
  for (const meta of ARCADE_GAMES) {
    const id = meta.id;
    let score = 0;
    let over = null;
    const getter = { get: () => score, set: (v) => { score = Math.max(0, Math.floor(v)); }, add: (d) => { score = Math.max(0, Math.floor(score + d)); } };
    const env = makeEnv(getter, { gameOver: (r) => { over = r; } });
    let g = mk(id, env);
    assert.ok(g, id + ': 게임 생성');
    assert.equal(typeof g.snapshot, 'function', id + ': snapshot() 제공');
    assert.equal(typeof g.restore, 'function', id + ': restore() 제공');

    // 실제 플레이처럼 조작을 섞으며 진행
    for (let i = 0; i < 70 && !over; i++) {
      if (g.controls && i % 9 === 3) {
        const c = g.controls;
        try {
          if (c.mode === 'lanes' && c.onLane) c.onLane(i % 3);
          if (c.mode === 'slider' && c.onX) c.onX(60 + (i % 5) * 50);
          if (c.mode === 'single' && c.onPress) c.onPress();
          if (c.mode === 'dual') { if (i % 2 === 0) { if (c.onLeft) c.onLeft(); } else if (c.onRight) c.onRight(); }
          if (c.mode === 'dpad' && c.onDir) c.onDir(['up', 'down', 'left', 'right'][i % 4]);
          if (c.mode === 'buttons' && c.getState && c.onButton) {
            const pick = (c.getState().buttons || []).find((b) => !b.disabled);
            if (pick) c.onButton(pick.id);
          }
          if (c.mode === 'trackpad' && c.onPadDown && c.onPadUp) {
            if (i % 2 === 0 && c.onPadDown) c.onPadDown(100 + (i * 7) % 140, 120 + (i * 11) % 160);
            else if (c.onPadUp) c.onPadUp(100, 150);
          }
        } catch (e) { /* 게임별 조작 시그니처 차이는 무시 */ }
      }
      if (g.onDown && i % 11 === 5) { try { g.onDown(170, 200); } catch (e) { /* ignore */ } }
      g.update(0.033);
    }
    if (over) {
      // 시뮬레이션 중 게임오버가 난 경우(예: color_reflex)는 새 판에서 몇 프레임 진행한 상태로 검사
      score = 0; over = null;
      g = mk(id, env);
      for (let i = 0; i < 5; i++) g.update(0.033);
    }

    const snap = g.snapshot();
    const json = JSON.stringify(snap);
    assert.ok(json && json.length > 20, id + ': 스냅샷이 비어 있지 않다 (' + json.length + ' bytes)');
    const savedScore = score;

    // 새 판을 만들고 저장된 점수 + 스냅샷만 넣어 복원 (새로고침 후 이어하기와 같은 경로)
    let score2 = savedScore;
    const getter2 = { get: () => score2, set: (v) => { score2 = Math.max(0, Math.floor(v)); }, add: (d) => { score2 = Math.max(0, Math.floor(score2 + d)); } };
    const g2 = mk(id, makeEnv(getter2));
    g2.restore(JSON.parse(json));
    const json2 = JSON.stringify(g2.snapshot());
    assert.equal(json2, json, id + ': 복원 후 스냅샷 동일');
    assert.equal(score2, savedScore, id + ': 점수 유지');

    // 복원 후 이어서 플레이 + 그리기 (예외 없이)
    const cv = document.createElement('canvas');
    cv.width = 340; cv.height = 400;
    const ctx = cv.getContext('2d');
    for (let i = 0; i < 30; i++) g2.update(0.033);
    g2.draw(ctx);
    covered.push(id);
  }
  assert.equal(covered.length, 21, '21종 전부 검증');
  assert.equal(new Set(covered).size, 21, '중복 없음');
});

// ===== 4) 라이브 DOM: ⏸ 일시정지 · 화면 꺼짐 · 뒤로가기 가드 · 닫기 가드 · 자동 저장 =====
test('v140 라이브: ⏸ 버튼 → 일시정지(루프·점수 정지) → 계속하기 · visibilitychange 화면 꺼짐 자동 저장/멈춤 · popstate 뒤로가기 가드 · 닫기 가드', async () => {
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.includes('/api/arcade-ranking')) return jsonResponse({ ok: true, configured: true, rankings: [], myRank: 0, total: 0 });
    return realFetch(input, init);
  };
  try {
    clearArcadeResume();
    await openArcadeLobby();
    assert.equal(document.querySelector('.arcade-resume-banner'), null, '저장이 없으면 로비 배너 없음');

    // 3레인 산책: 달린 거리로 점수가 일정하게 쌓이는 대표 게임
    const card = document.querySelector('#overlayRoot .arcade-card[data-game-id="garden_dash"]');
    assert.ok(card, '3레인 산책 카드');
    card.click();
    await waitFor(() => document.querySelector('#arcadeCanvas'), 4000);
    await sleep(350);

    // ① 플레이 중 ⏸ 버튼: TIP 줄 오른쪽, 캔버스·조작부를 가리지 않는다
    const pauseBtn = document.querySelector('[data-action="pause-arcade"]');
    assert.ok(pauseBtn, '⏸ 일시정지 버튼');
    assert.ok(pauseBtn.closest('.arc-guide-strip'), '⏸ 버튼은 TIP 줄 안');
    const pb = pauseBtn.getBoundingClientRect();
    const cvRect = document.getElementById('arcadeCanvas').getBoundingClientRect();
    assert.ok(pb.width >= 24 && pb.height >= 24, '⏸ 버튼 터치 크기');
    assert.ok(pb.bottom <= cvRect.top + 1, '⏸ 버튼이 캔버스(HUD·점수·조작 영역)를 가리지 않는다');
    assert.equal(document.getElementById('arcadePauseLayer').hidden, true, '처음엔 오버레이 숨김');

    // 진행 → 점수 상승 + 주기 자동 저장
    await waitFor(() => scoreNow() > 0, 4000);
    await sleep(1700);
    const before = scoreNow();
    assert.ok(before > 0, '점수 누적');
    const autoSlot = slotRaw();
    assert.ok(autoSlot && autoSlot.gameId === 'garden_dash', '주기 자동 저장 슬롯');
    assert.ok(autoSlot.state && Array.isArray(autoSlot.state.items), '자동 저장에 게임 상태 포함(체크포인트 아님)');
    assert.equal(autoSlot.checkpoint, false, '전체 상태 저장');
    assert.ok(autoSlot.savedAt > 0 && typeof autoSlot.score === 'number', '저장 시각·점수 포함');

    // ② ⏸ → 일시정지 오버레이
    pauseBtn.click();
    await waitFor(() => document.getElementById('arcadePauseLayer').hidden === false, 2000);
    const layer = document.getElementById('arcadePauseLayer');
    const txt = layer.textContent;
    assert.ok(txt.includes('일시정지'), '오버레이 제목');
    assert.ok(txt.includes('계속하기') && txt.includes('처음부터') && txt.includes('목록으로 나가기'), '계속하기/처음부터/목록으로 나가기');
    assert.ok(txt.includes('유지'), '저장 유지 여부 명확히 표기');
    assert.ok(document.body.classList.contains('arc-paused'), 'body.arc-paused');
    assert.equal(document.querySelectorAll('#arcadePauseLayer [data-action="resume-arcade"]').length, 1, '계속하기 버튼');
    assert.equal(document.querySelectorAll('#arcadePauseLayer [data-action="restart-arcade"]').length, 1, '처음부터 버튼');
    assert.equal(document.querySelectorAll('#arcadePauseLayer [data-action="pause-exit-arcade"]').length, 1, '목록으로 나가기 버튼');
    assert.equal(document.querySelectorAll('#arcadePauseLayer [data-action="pause-discard-exit"]').length, 1, '저장 지우고 나가기');

    // 루프·물리·점수 감소 정지: 점수와 캔버스 픽셀이 그대로다
    const frozenScore = scoreNow();
    const frozenShot = document.getElementById('arcadeCanvas').toDataURL();
    await sleep(800);
    assert.equal(scoreNow(), frozenScore, '일시정지 중 점수 고정');
    assert.equal(document.getElementById('arcadeCanvas').toDataURL(), frozenShot, '일시정지 중 캔버스 정지 (rAF 루프 멈춤)');
    // 조작부 입력도 차단
    const deck = document.getElementById('arcadeControlDeck');
    assert.equal(getComputedStyle(deck).pointerEvents, 'none', '일시정지 중 조작 덱 입력 차단');
    const pausedSlot = slotRaw();
    assert.equal(pausedSlot.reason, 'pause', '일시정지 순간 저장');
    assert.equal(pausedSlot.gameId, 'garden_dash');

    // 계속하기 → 다시 진행
    layer.querySelector('[data-action="resume-arcade"]').click();
    await waitFor(() => document.getElementById('arcadePauseLayer').hidden === true, 2000);
    assert.equal(document.body.classList.contains('arc-paused'), false, '계속하기 후 arc-paused 해제');
    await waitFor(() => scoreNow() > frozenScore, 4000);
    assert.ok(scoreNow() > frozenScore, '계속하기 후 점수 다시 누적');

    // (보너스) 플레이 중 랭킹만 살짝 보기 → 모달을 닫으면 같은 판이 그 자리에서 이어진다 (리셋 없음)
    const beforeRank = scoreNow();
    document.querySelector('.arc-guide-rank-btn').click();
    await waitFor(() => document.querySelector('.arcade-rank-card'), 3000);
    const rankShot = document.getElementById('arcadeCanvas').toDataURL();
    await sleep(500);
    assert.equal(document.getElementById('arcadeCanvas').toDataURL(), rankShot, '랭킹 모달을 보는 동안 게임 정지');
    document.querySelector('.arcade-rank-card [data-action="close-modal"]').click();
    await waitFor(() => !document.querySelector('.arcade-rank-card'), 2000);
    assert.ok(document.querySelector('#arcadeCanvas'), '랭킹 모달을 닫아도 게임 화면 유지');
    assert.equal(document.getElementById('arcadePauseLayer').hidden, true, '랭킹 모달을 닫으면 오버레이 없이 바로 재개');
    await waitFor(() => scoreNow() > beforeRank, 4000);
    assert.ok(scoreNow() > beforeRank, '랭킹 모달을 닫은 뒤 같은 판이 이어서 진행');

    // ③ 화면 꺼짐(visibilitychange hidden) → 자동 저장 + 자동 일시정지
    const beforeHide = scoreNow();
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => document.getElementById('arcadePauseLayer').hidden === false, 2000);
    assert.ok(document.getElementById('arcadePauseLayer').textContent.includes('화면이 꺼져서 멈췄어요'), '화면 꺼짐 안내');
    assert.equal(slotRaw().reason, 'hidden', '화면 꺼짐 순간 저장');
    const hiddenScore = scoreNow();
    await sleep(700);
    assert.equal(scoreNow(), hiddenScore, '화면 꺼짐 중 점수 고정');
    // 다시 켜짐(visible): 리셋 없이 일시정지 대기 유지
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
    await sleep(400);
    assert.equal(document.getElementById('arcadePauseLayer').hidden, false, '다시 켜져도 계속하기 대기');
    assert.equal(scoreNow(), hiddenScore, '다시 켜져도 진행 유지(리셋 없음)');
    assert.ok(document.querySelector('#arcadeCanvas'), '캔버스 유지');
    document.querySelector('#arcadePauseLayer [data-action="resume-arcade"]').click();
    await sleep(500);

    // ④ 뒤로가기(popstate) → 바로 이탈하지 않고 자동 저장 + 일시정지 오버레이 + 히스토리 가드 재설치
    const beforePop = scoreNow();
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await waitFor(() => document.getElementById('arcadePauseLayer').hidden === false, 2000);
    assert.ok(document.getElementById('arcadePauseLayer').textContent.includes('뒤로가기를 눌렀어요'), '뒤로가기 가드 안내');
    assert.equal(slotRaw().reason, 'back', '뒤로가기 순간 저장');
    assert.equal(history.state && history.state.nyangArcade, 'garden_dash', '히스토리 가드 재설치');
    await sleep(500);
    assert.equal(scoreNow(), beforePop, '뒤로가기 가드 중에도 리셋 없음');
    assert.ok(document.querySelector('#arcadeCanvas'), '게임 화면 유지');
    document.querySelector('#arcadePauseLayer [data-action="resume-arcade"]').click();
    await sleep(500);

    // ⑤ 닫기(×)·'< 오락실' 버튼도 바로 나가지 않고 가드
    document.querySelector('#overlayRoot [data-action="close-overlay"]').click();
    await waitFor(() => document.getElementById('arcadePauseLayer').hidden === false, 2000);
    assert.ok(document.querySelector('#arcadeCanvas'), '닫기(×) 클릭해도 게임 유지');
    assert.ok(document.getElementById('arcadePauseLayer').textContent.includes('뒤로가기를 눌렀어요'), '닫기 가드');
    document.querySelector('#arcadePauseLayer [data-action="resume-arcade"]').click();
    await sleep(400);
    document.querySelector('[data-action="exit-arcade"]').click();
    await waitFor(() => document.getElementById('arcadePauseLayer').hidden === false, 2000);
    assert.ok(document.querySelector('#arcadeCanvas'), "'< 오락실' 클릭해도 게임 유지");
    assert.ok(slotRaw() && slotRaw().gameId === 'garden_dash', '나가기 직전 저장 유지');

    // 목록으로 나가기(저장 유지) → 로비에 이어하기 배너
    document.querySelector('#arcadePauseLayer [data-action="pause-exit-arcade"]').click();
    await waitFor(() => document.querySelector('#overlayRoot .arcade-resume-banner'), 3000);
    const banner = document.querySelector('.arcade-resume-banner');
    assert.ok(banner.textContent.includes('3레인 산책'), '배너에 게임 이름');
    assert.ok(banner.querySelector('[data-action="resume-arcade-saved"]'), '배너 이어하기 버튼');
    assert.ok(banner.querySelector('[data-action="discard-arcade-save"]'), '배너 저장 지우기 버튼');
    assert.ok(document.querySelector('#overlayRoot .arcade-card[data-game-id="garden_dash"] .ac-resume-tag'), '게임 카드 이어하기 태그');
    assert.ok(slotRaw() && slotRaw().gameId === 'garden_dash', '목록으로 나가기 = 저장 유지');
  } finally {
    delete document.hidden;
    window.fetch = realFetch;
  }
});

// ===== 5) 라이브 DOM: 재진입 이어하기 / 새로 시작 / 정상 종료 시 슬롯 삭제 =====
test('v140 라이브: 로비 이어하기 배너 → 게임 진입 [이어하기·새로 시작] → 진행 그대로 복원 → 정산(정상 종료) 시 저장 슬롯 삭제', async () => {
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.includes('/api/arcade-ranking')) return jsonResponse({ ok: true, configured: true, rankings: [], myRank: 0, total: 0 });
    return realFetch(input, init);
  };
  try {
    await openArcadeLobby();
    // 앞 테스트에서 목록으로 나가며 남긴 저장 슬롯이 있어야 한다
    let slot = slotRaw();
    if (!slot) {
      // 단독 실행 대비: 저장 슬롯을 하나 만들어 둔다
      writeArcadeResume({ gameId: 'garden_dash', catId: 'mochi', score: 63, savedAt: Date.now(), elapsed: 5, reason: 'exit',
        state: { lane: 1, curX: 170, prevX: 170, lives: 3, scrollY: 900, distScoreAcc: 10, spawnT: 0.2, items: [] } });
      document.querySelector('#overlayRoot [data-action="close-overlay"]').click();
      await openArcadeLobby();
      slot = slotRaw();
    }
    assert.ok(slot && slot.gameId === 'garden_dash', '저장 슬롯 존재');
    const savedScore = slot.score;

    // 이어하기 배너 → 저장된 판이 있으므로 게임 카드로 들어가면 [이어하기 / 새로 시작] 선택 창
    const card = document.querySelector('#overlayRoot .arcade-card[data-game-id="garden_dash"]');
    assert.ok(card && card.querySelector('.ac-resume-tag'), '이어하기 태그가 붙은 카드');
    card.click();
    await waitFor(() => document.querySelector('#arcadePauseLayer') && document.getElementById('arcadePauseLayer').hidden === false, 4000);
    const offer = document.getElementById('arcadePauseLayer');
    assert.ok(offer.textContent.includes('하던 판이 저장돼 있어요'), '이어하기/새로 시작 선택 창');
    assert.ok(offer.querySelector('[data-action="resume-arcade"]') && offer.querySelector('[data-action="restart-arcade"]'), '이어하기 / 새로 시작 버튼');
    assert.ok(offer.textContent.includes('이어하기') && offer.textContent.includes('새로 시작'), '버튼 라벨');
    // 복원된 판은 멈춘 상태: 점수가 저장 점수와 같다
    await sleep(300);
    assert.equal(scoreNow(), savedScore, '복원된 점수 = 저장 점수 (멈춘 상태)');
    const shotA = document.getElementById('arcadeCanvas').toDataURL();
    await sleep(600);
    assert.equal(document.getElementById('arcadeCanvas').toDataURL(), shotA, '선택 대기 중에는 진행되지 않는다');
    assert.equal(document.body.classList.contains('arc-paused'), true, '선택 대기 중 arc-paused');

    // 이어하기 → 그대로 이어서 진행
    offer.querySelector('[data-action="resume-arcade"]').click();
    await waitFor(() => document.getElementById('arcadePauseLayer').hidden === true, 2000);
    await waitFor(() => scoreNow() > savedScore, 4000);
    assert.ok(scoreNow() > savedScore, '이어하기 후 점수 계속 누적 (저장 점수에서 이어짐)');

    // 다시 일시정지 → '새로 시작(처음부터)' = 저장 지우고 새 판
    document.querySelector('[data-action="pause-arcade"]').click();
    await waitFor(() => document.getElementById('arcadePauseLayer').hidden === false, 2000);
    document.querySelector('#arcadePauseLayer [data-action="restart-arcade"]').click();
    await waitFor(() => document.querySelector('#arcadeCanvas'), 3000);
    await sleep(200);
    assert.equal(slotRaw(), null, '처음부터 = 저장 슬롯 삭제');
    assert.ok(scoreNow() < savedScore, '처음부터 = 점수 초기화 후 새 판');
    assert.equal(document.getElementById('arcadePauseLayer').hidden, true, '새 판은 오버레이 없이 바로 진행');

    // 진행 후 정산(정상 종료) → 저장 슬롯 삭제 + 결과 모달
    await waitFor(() => slotRaw() && slotRaw().gameId === 'garden_dash', 4000);
    assert.ok(slotRaw() && slotRaw().gameId === 'garden_dash', '정산 전에는 자동 저장되어 있다');
    document.querySelector('[data-action="finish-arcade"]').click();
    await waitFor(() => document.querySelector('.modal-backdrop .modal-card'), 4000);
    assert.equal(slotRaw(), null, '정상 종료 시 저장 슬롯 삭제');
    assert.equal(document.body.classList.contains('arc-paused'), false, '종료 후 arc-paused 해제');

    // 결과 모달의 [오락실 목록] → 로비로 이동 → 이어하기 배너 없음
    const exitBtn = document.querySelector('.modal-backdrop [data-action="exit-arcade"]');
    assert.ok(exitBtn, '결과 모달 오락실 목록 버튼');
    exitBtn.click();
    await waitFor(() => document.querySelector('#overlayRoot .view-arcade'), 3000);
    assert.equal(document.querySelector('.arcade-resume-banner'), null, '종료 후 로비에 이어하기 배너 없음');
    // 정리: 마을로
    document.querySelector('#overlayRoot [data-action="close-overlay"]').click();
    await sleep(300);
  } finally {
    clearArcadeResume();
    window.fetch = realFetch;
  }
});
