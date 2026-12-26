// 냥이네 마법의 레시피 v117 — ✏️ 설정 탭 접속 기록 안내문 제거 + '고양이가 부르는 호칭' 줄 정리
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행)
//
// - 사용자 요청: "관리자에게 기록된다는 내용 안보이게 해줘"
// - js/views/albumView.js 설정 탭의 <p class="setting-desc nickname-log-notice"> 완전히 제거
// - css/styles.css 의 .nickname-log-notice 규칙 제거 + .setting-row.nickname-row 한 줄 정렬 규칙 추가
// - 닉네임 저장 · /api/visit 전송 동작은 그대로 유지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { createInitialState } from '../js/storage.js';
import { renderAlbumView } from '../js/views/albumView.js';

// ===== 1) 버전 · 서비스워커 (v118부터 최신 버전 표기는 정규식으로 검증) =====
test('v117 버전: APP_VERSION 최신 · CACHE_NAME 최신 · 패치노트 · 프리캐시 누락 0', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v117ver')).text();
  assert.match(appSrc, /const APP_VERSION = 'v\d+';/, 'APP_VERSION 최신 버전 표기');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '/, '패치노트 정의');
  const albumSrc = await (await fetch('./js/views/albumView.js?cb=v117ver')).text();
  assert.ok(albumSrc.includes('고양이가 부르는 호칭'), 'v117 호칭 행 정리 유지');

  const sw = await (await fetch('./sw.js?cb=v117ver')).text();
  assert.match(sw, /const CACHE_NAME = 'nyang-magic-recipe-v\d+';/, 'CACHE_NAME 최신 버전 표기');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.equal(assets.some((a) => a.startsWith('admin')), false, 'admin/ 프리캐시 제외');
  assert.equal(assets.some((a) => a.startsWith('apps-script')), false, 'apps-script/ 프리캐시 제외');
});

// ===== 2) 설정 탭 — 접속 기록 안내문 완전 제거 =====
test('v117 설정 탭: 접속 기록 안내 박스·문구 미포함 · 닉네임 입력·저장 버튼은 유지', () => {
  const s = createInitialState();
  s.settings.nickname = '권경';
  const html = renderAlbumView({ state: s, albumSubTab: 'settings', geoEnabled: false });

  assert.equal(html.includes('nickname-log-notice'), false, '안내 박스 클래스 제거');
  assert.equal(html.includes('관리자에게 기록'), false, '관리자 기록 안내 문구 제거');
  assert.equal(html.includes('접속 시각'), false, '접속 시각 문구 제거');
  assert.equal(html.includes('기록됩니다'), false, '기록됩니다 문구 제거');
  assert.equal(html.includes('바로 새 이름으로 반영돼요'), false, '안내 박스 둘째 문장도 제거');

  assert.ok(html.includes('고양이가 부르는 호칭'), '호칭 라벨 유지');
  assert.ok(html.includes('class="setting-row nickname-row"'), '호칭 행 전용 클래스');
  assert.ok(html.includes('id="nicknameInput" maxlength="12"'), '닉네임 입력 유지');
  assert.ok(html.includes('value="권경"'), '저장된 닉네임 표시');
  assert.ok(html.includes('data-action="save-nickname"'), '저장 버튼 유지');
  // 환경 설정 카드의 다른 항목은 그대로
  assert.ok(html.includes('배경음 · 효과음'), '사운드 토글 유지');
  assert.ok(html.includes('사운드 분위기 선택'), '사운드 테마 유지');
  assert.ok(html.includes('하우스 시간대'), '하우스 시간대 유지');
});

// ===== 3) CSS — 안내 박스 규칙 제거 + 한 줄 정렬 규칙 =====
test('v117 CSS: .nickname-log-notice 규칙 제거 · .setting-row.nickname-row 한 줄 정렬 규칙 추가', async () => {
  const css = await (await fetch('./css/styles.css?cb=v117css')).text();
  assert.equal(css.includes('.nickname-log-notice'), false, '안내 박스 CSS 제거');

  const m = css.match(/\.setting-row\.nickname-row\s*\{[^}]*\}/);
  assert.ok(m, '.setting-row.nickname-row 규칙 존재');
  assert.ok(/flex-wrap:\s*wrap/.test(m[0]), '좁은 화면에서 자연스러운 2단 허용');
  const label = css.match(/\.setting-row\.nickname-row\s*>\s*strong\s*\{[^}]*\}/);
  assert.ok(label && /white-space:\s*nowrap/.test(label[0]), '라벨 한 줄 고정');
  const wrap = css.match(/\.setting-row\.nickname-row\s+\.nickname-input-wrap\s*\{[^}]*\}/);
  assert.ok(wrap && /flex:\s*1 1 150px/.test(wrap[0]), '입력 묶음이 남는 폭을 채우고 오른쪽 정렬');
  assert.ok(wrap && /justify-content:\s*flex-end/.test(wrap[0]), '입력칸·저장 버튼 오른쪽 정렬');
  const input = css.match(/\.setting-row\.nickname-row\s+\.nickname-input-wrap\s+\.text-input\s*\{[^}]*\}/);
  assert.ok(input && /min-width:\s*64px/.test(input[0]), '입력칸이 먼저 줄어들도록 최소 폭 지정');
});

// ===== 4) 다른 화면에 안내 문구 잔존 없음 =====
test('v117 게임 화면 어디에도 접속 기록 안내 문구 없음 (albumView · app.js · index.html)', async () => {
  const views = ['js/views/albumView.js'];
  for (const v of views) {
    const src = await (await fetch('./' + v + '?cb=v117src')).text();
    assert.equal(src.includes('관리자에게 기록'), false, v + ' 안내 문구 없음');
    assert.equal(src.includes('nickname-log-notice'), false, v + ' 안내 박스 클래스 없음');
  }
  const appSrc = await (await fetch('./js/app.js?cb=v117src')).text();
  assert.equal(appSrc.includes('관리자에게 기록'), false, 'app.js 안내 문구 없음');
  assert.equal(appSrc.includes('접속 시각이 관리자'), false, 'app.js 접속 시각 안내 없음');
  const idx = await (await fetch('./index.html?cb=v117src')).text();
  assert.equal(idx.includes('관리자에게 기록'), false, 'index.html 안내 문구 없음');
  assert.equal(idx.includes('nickname-log-notice'), false, 'index.html 안내 박스 없음');
});

// ===== 5) 동작 유지 — 닉네임 저장 · /api/visit 전송 =====
test('v117 동작 유지: 닉네임 저장 핸들러 · 닉네임 변경 시 즉시 /api/visit · 로드 기록', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v117app')).text();
  assert.ok(appSrc.includes("case 'save-nickname'"), '닉네임 저장 핸들러 유지');
  assert.ok(appSrc.includes('sendVisit(app.state, { force: true })'), '닉네임 저장 직후 즉시 전송 유지');
  assert.ok(appSrc.includes('initVisitTracker({ getState: () => app.state })'), '로드 1회 트래커 연결 유지');

  const tracker = await (await fetch('./js/visitTracker.js?cb=v117app')).text();
  assert.ok(tracker.includes('/api/visit'), '방문 기록 API 경로 유지');

  // api/visit.js · admin 은 이번 작업에서 손대지 않음 (존재 확인만)
  assert.equal(fs.existsSync('./api/visit.js'), true, 'api/visit.js 그대로');
  assert.equal(fs.existsSync('./admin/index.html') || fs.existsSync('./admin.html'), true, '관리자 페이지 그대로');
});
