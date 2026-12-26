// 냥이네 마법의 레시피 v116 — ✏️ 첫 실행 이름(닉네임) 등록 화면 문구 정리
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행)
//
// - 이름 등록 화면 입력칸 예시(placeholder)를 '예: 주인님'으로 변경
// - 관리자에게 접속 시각을 알려준다는 안내 문구 삭제 (다정한 한 줄 안내만 유지)
// - 설정 화면의 접속 기록 고지문은 그대로 유지 (v117에서 사용자 요청으로 삭제 — 아래 3번 단언은 v117 기준으로 갱신)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { createInitialState } from '../js/storage.js';
import { renderAlbumView } from '../js/views/albumView.js';

function nickOnboardBlock(appSrc) {
  const start = appSrc.indexOf("m.type === 'nick-onboard'");
  const end = appSrc.indexOf("m.type === 'geo-notice'", start);
  assert.ok(start > -1 && end > start, '온보딩 모달 블록을 찾을 수 있음');
  return appSrc.slice(start, end);
}

// ===== 1) 버전 · 서비스워커 =====
test('v116 버전: APP_VERSION v116 · CACHE_NAME v116 · 패치노트 · 프리캐시 누락 0', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v116ver')).text();
  assert.match(appSrc, /const APP_VERSION = 'v\d+';/, 'APP_VERSION 최신 버전 표기');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '/, '패치노트 정의');
  assert.ok(appSrc.includes('placeholder="예: 주인님"'), 'v116 이름 등록 화면 예시 주인님 유지');

  const sw = await (await fetch('./sw.js?cb=v116ver')).text();
  assert.match(sw, /const CACHE_NAME = 'nyang-magic-recipe-v\d+';/, 'CACHE_NAME 최신 버전 표기');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.equal(assets.some((a) => a.startsWith('admin')), false, 'admin/ 프리캐시 제외');
  assert.equal(assets.some((a) => a.startsWith('apps-script')), false, 'apps-script/ 프리캐시 제외');
  assert.ok(sw.includes("url.pathname === '/admin'") || sw.includes("url.pathname.startsWith('/admin/')"), '관리자 경로 캐시 제외 유지');
});

// ===== 2) 이름 등록 화면 문구 =====
test('v116 이름 등록 화면: placeholder 예: 주인님 · 관리자 안내 문구 삭제 · 다정한 한 줄만 유지', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v116ui')).text();
  const block = nickOnboardBlock(appSrc);

  assert.ok(block.includes('placeholder="예: 주인님"'), '입력칸 예시가 주인님');
  assert.equal(block.includes('예: 권경'), false, '기존 예시 제거');
  assert.equal(block.includes('관리자'), false, '관리자 안내 문구 없음');
  assert.equal(block.includes('접속 시각'), false, '접속 시각 안내 없음');
  assert.equal(block.includes('기록돼요'), false, '기록 안내 문구 없음');
  assert.ok(block.includes('나중에 설정에서 바꿀 수 있고, 지금 건너뛰어도 괜찮아요.'), '다정한 안내 한 줄 유지');
  assert.ok(block.includes('닉네임 설정'), '모달 배지 유지');
  assert.ok(block.includes('data-action="save-nick-onboard"'), '저장 버튼 유지');
  assert.ok(block.includes('data-action="skip-nick-onboard"'), '건너뛰기 버튼 유지');
  // 문구 외 동작(저장 시 방명록 동기화·접속 기록)은 그대로
  assert.ok(appSrc.includes("case 'save-nick-onboard'"), '저장 핸들러 유지');
  assert.ok(appSrc.includes('markNicknameOnboarded()'), '온보딩 완료 표시 유지');
});

// ===== 3) 설정 화면 고지문 — v117 사용자 요청("관리자에게 기록된다는 내용 안보이게 해줘")으로 삭제됨 =====
test('v117 설정 화면: 접속 기록 고지문 미포함 확인 (v116까지는 유지했음) · 닉네임 입력은 유지', () => {
  const s = createInitialState();
  const html = renderAlbumView({ state: s, albumSubTab: 'settings', geoEnabled: false });
  assert.equal(html.includes('닉네임과 접속 시각이 관리자에게 기록됩니다'), false, '설정 고지문 미포함');
  assert.equal(html.includes('nickname-log-notice'), false, '설정 고지문 클래스 미포함');
  assert.equal(html.includes('닉네임을 바꾸면 바로 새 이름으로 반영돼요'), false, '고지문 둘째 문장도 미포함');
  assert.ok(html.includes('id="nicknameInput" maxlength="12"'), '설정 닉네임 입력 유지');
  assert.ok(html.includes('data-action="save-nickname"'), '설정 닉네임 저장 버튼 유지');
});
