// 냥이네 마법의 레시피 v119 — 🐾 고양이 60fps 절차적 모션 + 실내 비·눈 가림(역마스크 클리핑)
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행)
//
// - js/catMotion.js 신규: 숨쉬기·스쿼시&스트레치·틸트·원근 스케일·접지 그림자·먼지 퍼프·젤리 바운스
//   · window.__nyangCatMotion 읽기 전용 { active, actorCount, fps, dustEmitted, bounces, reducedMotion }
//   · Pixi app.ticker(onPixiTick) dt 로 구동, Pixi 폴백 시 rAF 폴백, prefers-reduced-motion 존중
// - js/pixiWorld.js: 셰어하우스 실내(.wm-room-wrap) 역마스크(스크린 공간 제외) + emitDust/emitSparkleBurst
//   · window.__nyangClipMask 읽기 전용 { active, rectCount, rects, clippedWeather, clippedSoft }
//   · 방 안쪽 #roomWeatherFx 의 비·눈 낙하 레이어는 실제 창문 영역 안으로만 떨어지도록 제한
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  CAT_MOTION_CLASS, CAT_MOTION_STATUS_KEYS, CAT_MOTION_TUNING,
  shouldEnableCatMotion, hashPhase, computeBreathing, computeSquashStretch, computeTilt,
  computeDepthScale, createSpring, stepSpring, computePopScale, computeContactShadow,
  getCatMotionStatus, bounceCat, bounceAllCats
} from '../js/catMotion.js';
import {
  PIXI_CLIP_ROOM_SELECTOR, PIXI_CLIP_LAYERS,
  clipRectsToViewport, isPointInClipRects, layerPointToScreen,
  getClipMaskStatus, probeClipExclusion, emitDust, emitSparkleBurst, onPixiTick
} from '../js/pixiWorld.js';
import { getWeatherFxState, cycleWeatherPreview } from '../js/weatherSky.js';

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

async function closeAnyModal() {
  for (let i = 0; i < 6; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]');
    if (!closer) break;
    closer.click();
    await new Promise((r) => setTimeout(r, 280));
  }
}

async function resetPreviewToAuto() {
  for (let i = 0; i < 12 && getWeatherFxState().mode !== 'auto'; i++) cycleWeatherPreview();
}

async function goWeather(mode) {
  for (let i = 0; i < 12 && getWeatherFxState().mode !== mode; i++) {
    cycleWeatherPreview();
    await new Promise((r) => setTimeout(r, 40));
  }
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.weather === mode, 5000);
  await new Promise((r) => setTimeout(r, 320)); // particleCount 갱신 주기(180ms) + 클립 반영 대기
}

// ===== 1) 버전 · 서비스워커 =====
test('v119 버전: APP_VERSION 최신 · CACHE_NAME 최신 · catMotion 연결 · 프리캐시에 catMotion 포함 · 누락 0', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v119ver')).text();
  assert.match(appSrc, /const APP_VERSION = 'v\d+';/, 'APP_VERSION 최신 버전 표기');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '/, '패치노트 정의');
  assert.ok(appSrc.includes("from './catMotion.js'"), 'app.js 가 catMotion 모듈을 연결');
  assert.ok(appSrc.includes('initCatMotion('), '앱 부팅 시 initCatMotion 호출');
  assert.ok(appSrc.includes('bounceCat('), '쓰다듬기 젤리 바운스 연결');
  assert.ok(appSrc.includes('bounceAllCats('), '모두 쓰담 바운스 연결');

  const sw = await (await fetch('./sw.js?cb=v119ver')).text();
  assert.match(sw, /const CACHE_NAME = 'nyang-magic-recipe-v\d+';/, 'CACHE_NAME 최신 버전 표기');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.ok(assets.includes('js/catMotion.js'), '프리캐시에 js/catMotion.js');
  assert.ok(assets.includes('js/pixiWorld.js'), '프리캐시에 js/pixiWorld.js 유지');
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.ok(fs.existsSync('./js/catMotion.js'), 'js/catMotion.js 존재');

  const src = await (await fetch('./js/catMotion.js?cb=v119ver')).text();
  assert.ok(src.includes('prefers-reduced-motion: reduce'), '모션 최소화 감지');
  assert.ok(src.includes('onPixiTick'), 'Pixi ticker 연동');
  assert.ok(src.includes('requestAnimationFrame'), 'rAF 폴백');
  assert.ok(src.includes('emitDust('), '먼지 퍼프 API 호출');
  assert.ok(src.includes('emitSparkleBurst('), '스파클 버스트 API 호출');
  assert.equal(/console\.error\s*\(/.test(src), false, 'console.error 사용 안 함');

  const css = await (await fetch('./css/styles.css?cb=v119ver')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.ok(css.includes('html.cat-motion-active .room-cat-actor .room-cat-body'), 'cat-motion-active CSS 블록');
  assert.ok(css.includes('catPoseWalkCrossA'), '포즈 레이어 크로스페이드 키프레임');
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), '모션 최소화 미디어쿼리 유지');

  const px = await (await fetch('./js/pixiWorld.js?cb=v119ver')).text();
  assert.ok(px.includes('PIXI_CLIP_ROOM_SELECTOR'), '실내 제외 선택자');
  assert.ok(px.includes('probeClipExclusion'), '클립 검증 프로브');
  assert.ok(px.includes('export function emitDust'), 'emitDust API');
  assert.ok(px.includes('export function emitSparkleBurst'), 'emitSparkleBurst API');
  assert.equal(/console\.error\s*\(/.test(px), false, 'pixiWorld console.error 없음');
});

// ===== 2) catMotion 순수 물리 헬퍼 =====
test('v119 catMotion 순수 헬퍼: 위상 분산 · 숨쉬기 · 스쿼시/스트레치 · 틸트 · 원근 스케일 · 스프링 바운스 · 접지 그림자', () => {
  // 위상 분산: 개체마다 다른 위상(0~2π), 안정적
  const p1 = hashPhase('room:mochi'), p2 = hashPhase('world:kong'), p3 = hashPhase('world:cloud');
  assert.ok(p1 >= 0 && p1 < Math.PI * 2 + 0.001, '위상 0~2π 범위');
  assert.notEqual(p1, p2, '개체별 위상차');
  assert.notEqual(p2, p3, '개체별 위상차 2');
  assert.equal(hashPhase('room:mochi'), p1, '같은 키는 같은 위상(결정론적)');
  const phases = ['room:mochi', 'room:kong', 'world:oreo', 'world:cloud', 'world:latte', 'world:snow'].map(hashPhase);
  assert.equal(new Set(phases.map((x) => x.toFixed(4))).size, phases.length, '6마리 모두 다른 위상');

  // 숨쉬기: 사인파, idle < sleep(진폭·느림), phase 차이로 값이 달라진다
  const b0 = computeBreathing(0, 0, 'idle');
  const bq = computeBreathing(Math.PI / 2 / CAT_MOTION_TUNING.idleOmega, 0, 'idle');
  assert.ok(Math.abs(b0.scaleX - 1) < 0.011 && Math.abs(b0.scaleY - 1) < 0.015, 'idle 미세 진폭');
  assert.ok(bq.scaleY > b0.scaleY, '사인파 상승 구간');
  assert.ok(Math.abs(bq.scaleY - (1 + CAT_MOTION_TUNING.idleAmpY)) < 1e-9, '최대 scaleY = 1 + amp');
  assert.ok(bq.scaleX < 1, '들숨 때 scaleX 는 반대로 살짝 줄어듦(역상)');
  const bA = computeBreathing(1.234, 0.2, 'idle'), bB = computeBreathing(1.234, 2.4, 'idle');
  assert.notEqual(bA.scaleY.toFixed(5), bB.scaleY.toFixed(5), '위상차에 따라 값이 다름(군무 방지)');
  const sl = computeBreathing(Math.PI / 2 / CAT_MOTION_TUNING.sleepOmega, 0, 'sleep');
  assert.ok(Math.abs(sl.scaleY - 1) > Math.abs(bq.scaleY - 1), '낮잠 호흡이 더 깊다');

  // 스쿼시 & 스트레치: 정점에서 늘어나고(-hopY), 착지에서 눌린다
  const apex = computeSquashStretch(Math.PI / 2, 1, 'walk');
  const land = computeSquashStretch(0, 1, 'walk');
  assert.ok(apex.hopY < -1 && apex.lift > 0.99, '걷기 홉(음수 y)');
  assert.ok(apex.scaleY > 1 && apex.scaleX < 1, '정점: 세로로 늘어남');
  assert.ok(land.scaleY < 1 && land.scaleX > 1, '착지: 가로로 눌림');
  assert.ok(Math.abs(apex.scaleX * apex.scaleY - 1) < 0.01, '스쿼시·스트레치는 부피 보존에 가깝다');
  const runApex = computeSquashStretch(Math.PI / 2, 1, 'run');
  assert.ok(Math.abs(runApex.hopY) > Math.abs(apex.hopY), '달리기 홉이 걷기보다 크다');
  const still = computeSquashStretch(Math.PI / 2, 0, 'walk');
  assert.equal(still.hopY, 0, '정지(move=0)면 홉 0');
  assert.equal(still.scaleX, 1, '정지면 스쿼시 0');

  // 틸트: 진행 방향 부호, 달리기가 더 기울고, move 0~1 클램프
  assert.ok(computeTilt(1, 1, 'walk') > 0, '오른쪽 진행 = 양의 기울기');
  assert.ok(computeTilt(1, -1, 'walk') < 0, '왼쪽 진행 = 음의 기울기');
  assert.equal(computeTilt(0, 1, 'run'), 0, '정지 시 기울기 0');
  assert.ok(computeTilt(1, 1, 'run') > computeTilt(1, 1, 'walk'), '달리기가 더 기운다');
  assert.equal(computeTilt(5, 1, 'walk'), computeTilt(1, 1, 'walk'), 'move 상한 클램프');

  // 원근 스케일: 위(먼 쪽) 0.90 · 아래(가까운 쪽) 1.08 · 범위 클램프
  assert.equal(computeDepthScale(100, 100, 500), 0.90, '먼 쪽 0.90');
  assert.equal(computeDepthScale(500, 100, 500), 1.08, '가까운 쪽 1.08');
  assert.ok(Math.abs(computeDepthScale(300, 100, 500) - 0.99) < 1e-9, '중간 = 선형 보간');
  assert.equal(computeDepthScale(-999, 100, 500), 0.90, '위로 벗어나면 클램프');
  assert.equal(computeDepthScale(9999, 100, 500), 1.08, '아래로 벗어나면 클램프');
  assert.ok(computeDepthScale(200, 100, 500, 0.92, 1.06) < computeDepthScale(400, 100, 500, 0.92, 1.06), '커스텀 범위도 단조 증가');

  // 젤리 스프링: 눌린 상태(1)에서 시작해 되돌아오며 한 번 이상 반대로 튕긴다(오버슈트)
  const sp = createSpring(1, 0);
  let minX = 1;
  for (let i = 0; i < 120; i++) { stepSpring(sp, 1 / 60); if (sp.x < minX) minX = sp.x; }
  assert.ok(minX < -0.1, '스프링 오버슈트(반대로 튕김)');
  assert.ok(Math.abs(sp.x) < 0.02, '1.5초쯤 지나면 제자리로 수렴');
  const pop = computePopScale(1);
  assert.ok(Math.abs(pop.scaleX - 1.16) < 1e-9 && Math.abs(pop.scaleY - 0.84) < 1e-9, '탭 순간 scale 1.16 / 0.84');
  assert.equal(computePopScale(0).scaleX, 1, '복귀 상태 1');

  // 실시간 접지 그림자: 뜰수록 작아지고 흐려지며 315° 광원 기준 오른쪽 아래로 밀린다
  const ground = computeContactShadow(0, 10, 1);
  const air = computeContactShadow(-10, 10, 1);
  assert.equal(ground.lift, 0, '지면 lift 0');
  assert.equal(air.lift, 1, '정점 lift 1');
  assert.ok(air.scaleX < ground.scaleX && air.scaleY < ground.scaleY, '뜨면 그림자가 작아짐');
  assert.ok(air.opacity < ground.opacity, '뜨면 그림자가 흐려짐');
  assert.ok(air.offsetX > 0 && air.offsetY > 0, '315° 광원 → 오른쪽 아래로 이동');
  assert.ok(computeContactShadow(0, 10, 1.2).scaleX > ground.scaleX, '가로 스쿼시와 연동');

  // 모션 최소화 가드
  assert.equal(shouldEnableCatMotion({ reducedMotion: true, hasDom: true }), false, 'reduced-motion → 비활성');
  assert.equal(shouldEnableCatMotion({ reducedMotion: false, hasDom: false }), false, 'DOM 없음 → 비활성');
  assert.equal(shouldEnableCatMotion({ reducedMotion: false, hasDom: true }), true, '정상 → 활성');
  assert.equal(CAT_MOTION_CLASS, 'cat-motion-active');
});

// ===== 3) pixiWorld 클립 순수 헬퍼 =====
test('v119 실내 클리핑 순수 헬퍼: 뷰포트 클램프 · 점 포함 판정(여백) · 레이어→화면 좌표', () => {
  assert.equal(PIXI_CLIP_ROOM_SELECTOR, '.wm-room-wrap', '셰어하우스 방 박스 선택자');
  assert.deepEqual([...PIXI_CLIP_LAYERS], ['weather', 'mid', 'near', 'ripples'], '가림 적용 레이어');

  const clipped = clipRectsToViewport([
    { x: 100, y: 50, w: 300, h: 200 },      // 그대로
    { x: -40, y: -30, w: 100, h: 80 },      // 좌상단 잘림 → (0,0,60,50)
    { x: 1200, y: 700, w: 200, h: 200 },    // 부분 잘림 → 1280x720 뷰포트
    { x: 10, y: 10, w: 0, h: 50 },          // 빈 사각형 제거
    { x: 2000, y: 2000, w: 10, h: 10 }      // 뷰포트 밖 제거
  ], 1280, 720);
  assert.equal(clipped.length, 3, '유효 사각형만 3개');
  assert.deepEqual(clipped[0], { x: 100, y: 50, w: 300, h: 200 });
  assert.deepEqual(clipped[1], { x: 0, y: 0, w: 60, h: 50 }, '뷰포트 안으로 클램프');
  assert.deepEqual(clipped[2], { x: 1200, y: 700, w: 80, h: 20 }, '오른쪽·아래 경계 클램프');
  assert.deepEqual(clipRectsToViewport([], 1280, 720), [], '빈 목록');
  assert.deepEqual(clipRectsToViewport([{ x: 0, y: 0, w: 50, h: 50 }], 0, 0), [], '뷰포트 크기 0이면 제외');

  const rects = [{ x: 400, y: 200, w: 300, h: 200 }];
  assert.equal(isPointInClipRects(550, 300, rects), true, '방 중앙 → 제외 대상');
  assert.equal(isPointInClipRects(400, 200, rects), true, '경계 포함');
  assert.equal(isPointInClipRects(399, 200, rects), false, '바깥');
  assert.equal(isPointInClipRects(395, 300, rects, 6), true, '여백(mx)만큼 확장');
  assert.equal(isPointInClipRects(550, 205, rects, 2, 20), true, '여백(my)만큼 확장');
  assert.equal(isPointInClipRects(550, 190, rects, 2, 5), false, '세로 여백 밖');
  assert.equal(isPointInClipRects(550, 300, []), false, '사각형 없으면 거짓');

  const layer = { c: { x: 100, y: 50, scale: { x: 0.5, y: 0.5 } } };
  const sc = layerPointToScreen(layer, 120, 80);
  assert.equal(sc.x, 160, 'layer.x + x·scale');
  assert.equal(sc.y, 90, 'layer.y + y·scale');
  assert.deepEqual(layerPointToScreen(null, 10, 20), { x: 10, y: 20 }, '레이어 없으면 원좌표');
});

// ===== 4) 라이브 상태 노출 =====
test('v119 라이브: __nyangCatMotion 읽기 전용 6키 · __nyangClipMask 읽기 전용 · html.cat-motion-active · 액터 추적', async () => {
  await waitFor(() => window.__nyangCatMotion && window.__nyangCatMotion.active === true, 9000);
  // v137: 모달·기능 시트가 열려 있으면 배경(Pixi 티커)이 일시정지하므로 닫고 진행
  await closeAnyModal();
  const st = window.__nyangCatMotion;
  assert.deepEqual(Object.keys(st).sort(), [...CAT_MOTION_STATUS_KEYS].sort(), '__nyangCatMotion 상태 키 6종');
  assert.equal(Object.isFrozen(st), true, '읽기 전용(동결 사본)');
  const desc = Object.getOwnPropertyDescriptor(window, '__nyangCatMotion');
  assert.ok(desc && typeof desc.get === 'function', 'getter 로 노출');
  assert.equal(desc.set, undefined, 'setter 없음');
  assert.equal(st.reducedMotion, false, '모션 최소화 아님');
  assert.ok(st.actorCount >= 2, '실내 고양이 + 마을 산책 고양이 추적');
  assert.equal(document.documentElement.classList.contains('cat-motion-active'), true, 'html.cat-motion-active');
  await waitFor(() => window.__nyangCatMotion.fps > 0, 5000);
  assert.ok(window.__nyangCatMotion.fps > 0, 'FPS 측정값 > 0');

  // 모듈 export 사본과 값 일치
  const live = getCatMotionStatus();
  assert.equal(live.active, true, 'getCatMotionStatus().active');
  assert.equal(live.actorCount, st.actorCount, 'actorCount 일치');

  // 렌더된 액터 수 = 추적 수 (실내 + 마을 + 마스코트)
  const domActors = document.querySelectorAll('#roomSvg .room-cat-actor, #worldCatsLayer .world-cat-actor, .zone-mascot').length;
  assert.ok(domActors >= 2, 'DOM 액터 2마리 이상');
  await waitFor(() => window.__nyangCatMotion.actorCount === domActors, 3000);
  assert.equal(window.__nyangCatMotion.actorCount, domActors, '액터 수 동기화');

  // 실내 제외 사각형 상태
  await waitFor(() => window.__nyangClipMask && window.__nyangClipMask.rectCount >= 1, 6000);
  const cm = window.__nyangClipMask;
  assert.deepEqual(Object.keys(cm).sort(), ['active', 'clippedSoft', 'clippedWeather', 'rectCount', 'rects'], '__nyangClipMask 키');
  assert.equal(Object.isFrozen(cm), true, '동결 사본');
  const cdesc = Object.getOwnPropertyDescriptor(window, '__nyangClipMask');
  assert.ok(cdesc && typeof cdesc.get === 'function' && cdesc.set === undefined, 'getter 전용');
  assert.equal(cm.active, true, '클리핑 활성');
  assert.equal(cm.rectCount, 1, '셰어하우스 방 박스 1개');
  const roomRect = document.querySelector('.wm-room-wrap').getBoundingClientRect();
  const cvRect = document.querySelector('#pixiWorldMount canvas').getBoundingClientRect();
  const exp0 = clipRectsToViewport([{ x: roomRect.left - cvRect.left, y: roomRect.top - cvRect.top, w: roomRect.width, h: roomRect.height }], window.innerWidth, window.innerHeight)[0];
  const r = cm.rects[0];
  assert.ok(exp0, '방 박스가 뷰포트 안에 있음');
  assert.ok(Math.abs(r.x - exp0.x) <= 2, '제외 사각형 x = 방 박스 (캔버스 좌표)');
  assert.ok(Math.abs(r.y - exp0.y) <= 2, '제외 사각형 y = 방 박스 (캔버스 좌표)');
  assert.ok(Math.abs(r.w - exp0.w) <= 2, '제외 사각형 폭 = 방 박스 폭');
  assert.ok(Math.abs(r.h - exp0.h) <= 2, '제외 사각형 높이 = 방 박스 높이');
  assert.equal(isPointInClipRects(r.x + r.w / 2, r.y + r.h / 2, [r]), true, '방 중앙은 제외 영역');
  assert.equal(isPointInClipRects(r.x - 24, r.y + r.h / 2, [r]), false, '방 바깥 왼쪽은 비·눈 허용 영역');
  const gm = getClipMaskStatus();
  assert.equal(gm.rectCount, 1, 'getClipMaskStatus().rectCount');
});

// ===== 5) 실내 비·눈 가림(역마스크) — 비·눈 레이어에서 방 사각형 제외 =====
test('v119 실내 클리핑: rain·snow 파티클이 셰어하우스 방 사각형 안에 남지 않음 · 창문 연출은 창문 안으로만', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await closeAnyModal();
  await resetPreviewToAuto();

  await goWeather('rain');
  const pr = probeClipExclusion();
  assert.equal(window.__nyangPixi.weather, 'rain', '비 상태');
  assert.ok(pr.weather.visible >= 15, '방 바깥 빗줄기 다수 표시');
  assert.equal(pr.weather.inside, 0, '방 사각형 안에 남은 빗줄기 0');
  assert.ok(window.__nyangClipMask.clippedWeather > 0 || pr.weather.clipped > 0, '방 안으로 들어올 빗줄기를 제외 처리');

  await goWeather('snow');
  const sp = probeClipExclusion();
  assert.equal(window.__nyangPixi.weather, 'snow', '눈 상태');
  assert.ok(sp.weather.visible >= 8, '방 바깥 눈송이 표시');
  assert.equal(sp.weather.inside, 0, '방 사각형 안에 남은 눈송이 0');
  assert.ok(sp.soft.inside === 0, '부유 입자(mid·near)도 방 사각형 안에 남지 않음');
  assert.ok(sp.rects.length === 1 && sp.rects[0].w > 50 && sp.rects[0].h > 50, '제외 사각형이 실제 크기');

  // 방 안쪽 DOM 연출(#roomWeatherFx)은 유지되지만 비·눈 낙하 레이어는 실제 창문 영역 안으로만 떨어진다
  const fx = document.getElementById('roomWeatherFx');
  assert.ok(fx && fx.querySelector('.wfx-snow') && fx.querySelector('.wfx-rain'), '#roomWeatherFx 연출 유지');
  assert.ok(fx.dataset.winClip && fx.dataset.winClip !== 'none', '창문 영역으로 제한됨');
  const rainLayer = fx.querySelector('.wfx-rain');
  const snowLayer = fx.querySelector('.wfx-snow');
  const roomBox = document.querySelector('.wm-room-wrap').getBoundingClientRect();
  const winBox = document.querySelector('.wm-room-wrap .room-furn-item[data-furn-cat="window"]').getBoundingClientRect();
  for (const [name, layer] of [['rain', rainLayer], ['snow', snowLayer]]) {
    assert.equal(getComputedStyle(layer).overflow, 'hidden', name + ' 낙하 레이어 overflow hidden');
    assert.ok(layer.style.width && parseFloat(layer.style.width) > 0, name + ' 레이어 폭 제한');
    assert.ok(layer.style.height && parseFloat(layer.style.height) > 0, name + ' 레이어 높이 제한');
    assert.ok(parseFloat(layer.style.width) <= 75 && parseFloat(layer.style.height) <= 75, name + ' 레이어가 방 전체를 덮지 않음');
    if (getComputedStyle(layer).display !== 'none') {
      const lr = layer.getBoundingClientRect();
      assert.ok(lr.width > 0 && lr.height > 0, name + ' 레이어 실크기');
      assert.ok(lr.width <= roomBox.width * 0.75 && lr.height <= roomBox.height * 0.75, name + ' 레이어 실크기 < 방의 75%');
      assert.ok(lr.left >= winBox.left - 2 && lr.right <= winBox.right + 2, name + ' 가로로 창문 박스 안');
      assert.ok(lr.top >= winBox.top - 2 && lr.bottom <= winBox.bottom + 2, name + ' 세로로 창문 박스 안');
    }
  }
  assert.ok(getComputedStyle(snowLayer).display === 'block' || getComputedStyle(rainLayer).display === 'block', '현재 날씨 낙하 레이어 표시');

  await resetPreviewToAuto();
  const expected = window.__nyangPixi.weather;
  await waitFor(() => window.__nyangPixi.weather === expected, 3000);
  assert.equal(window.__nyangPixi.active, true, '날씨 순환 후에도 활성');
});

// ===== 6) 고양이 transform 실제 프레임 변화 · 원근 스케일 · 접지 그림자 =====
test('v119 고양이 모션: .room-cat-body transform 이 매 프레임 실제로 변한다 · 원근 스케일 · 그림자 연동', async () => {
  await waitFor(() => window.__nyangCatMotion && window.__nyangCatMotion.active === true, 9000);
  await closeAnyModal();
  const readBodies = () => Array.from(document.querySelectorAll('#roomSvg .room-cat-actor, #worldCatsLayer .world-cat-actor, .zone-mascot'))
    .map((el) => {
      const body = el.querySelector(':scope > .room-cat-body');
      const shadow = el.querySelector(':scope > .room-cat-shadow');
      return {
        body: body ? body.style.transform : '',
        shadow: shadow ? shadow.style.transform : '',
        checkShadowOpacity: shadow ? shadow.style.opacity : '',
        kind: el.closest('#roomSvg') ? 'room' : (el.closest('#worldCatsLayer') ? 'world' : 'mascot'),
        tf: el.style.transform, left: el.style.left, top: el.style.top
      };
    });
  const a = readBodies();
  assert.ok(a.length >= 2, '액터 >= 2');
  for (const it of a) {
    assert.ok(/^translate3d\(0px?, -?[\d.]+px, 0px?\) rotate\(-?[\d.]+deg\) scale\([\d.]+, ?[\d.]+\)$/.test(it.body), 'room-cat-body 에 GPU transform 적용: ' + it.body);
    assert.ok(it.shadow.includes('scale('), '접지 그림자 transform 적용');
    assert.ok(Number(it.checkShadowOpacity) > 0.2 && Number(it.checkShadowOpacity) <= 1, '그림자 불투명도 범위');
  }

  await new Promise((res) => setTimeout(res, 320));
  const b = readBodies();
  const changed = a.filter((it, i) => b[i] && it.body !== b[i].body).length;
  assert.equal(changed, a.length, '모든 고양이 transform 이 0.32초 사이 변했다(숨쉬기·걷기 모션)');
  const shadowChanged = a.filter((it, i) => b[i] && it.shadow !== b[i].shadow).length;
  assert.ok(shadowChanged >= 1, '접지 그림자도 홉·스쿼시에 연동해 변한다');

  // 기존 CSS 상태 애니메이션은 꺼져 JS transform 과 충돌하지 않는다
  const anyBody = document.querySelector('#roomSvg .room-cat-actor .room-cat-body') || document.querySelector('#worldCatsLayer .room-cat-actor .room-cat-body');
  assert.equal(getComputedStyle(anyBody).animationName, 'none', 'body CSS 애니메이션 꺼짐(JS 구동)');

  // 마을 산책 고양이: 원근 스케일이 y 에 따라 적용 (body scale 에 depth 가 반영)
  const worldEl = document.querySelector('#worldCatsLayer .world-cat-actor');
  const m = /translate3d\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(worldEl.style.transform || '');
  assert.ok(m, '산책 고양이 월드 좌표');
  const y = parseFloat(m[2]);
  const depth = computeDepthScale(y, 980 + 402, 980 + 1105, 0.90, 1.08);
  const bodyScale = /scale\(([\d.]+),\s*([\d.]+)\)/.exec(worldEl.querySelector('.room-cat-body').style.transform);
  assert.ok(bodyScale, 'body scale 파싱');
  const sy = parseFloat(bodyScale[2]), sx = parseFloat(bodyScale[1]);
  assert.ok(sy / depth > 0.9 && sy / depth < 1.12, 'body scale 은 원근 계수 × 미세 모션 범위');
  assert.ok(depth >= 0.90 && depth <= 1.08, '원근 계수 0.90~1.08 범위');
  assert.ok(sx > 0.7 && sx < 1.3, 'scaleX 합리적 범위');

  // 포즈 레이어 크로스페이드 규칙 (display:none 대신 opacity 전환)
  const poseLayer = document.querySelector('.cat-3d-torso.has-poses > .pose-layer');
  if (poseLayer) {
    assert.equal(getComputedStyle(poseLayer).transitionProperty.includes('opacity'), true, 'pose-layer opacity 크로스페이드');
  }
});

// ===== 7) Pixi 먼지 퍼프 · 스파클 버스트 API · onPixiTick =====
test('v119 먼지/스파클 API: emitDust · emitSparkleBurst · onPixiTick 동작 · 산책 먼지 자동 방출', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  assert.equal(typeof emitDust, 'function', 'emitDust export');
  assert.equal(typeof emitSparkleBurst, 'function', 'emitSparkleBurst export');
  assert.equal(typeof onPixiTick, 'function', 'onPixiTick export');

  // onPixiTick: 등록한 콜백이 Pixi ticker 의 dt 로 호출되고, 해제하면 멈춘다
  let tickCalls = 0, lastDt = 0;
  const off = onPixiTick((dtMs) => { tickCalls += 1; lastDt = dtMs; });
  await new Promise((r) => setTimeout(r, 260));
  off();
  assert.ok(tickCalls > 2, 'Pixi ticker 콜백 호출');
  assert.ok(lastDt > 0 && lastDt <= 100, 'dt(ms) 전달');
  const afterOff = tickCalls;
  await new Promise((r) => setTimeout(r, 180));
  assert.equal(tickCalls, afterOff, '해제 후 호출 중단');

  // emitDust: 월드 좌표에 먼지 퍼프 → true · particleCount 증가
  const before = window.__nyangPixi.particleCount;
  const dustOk = emitDust(2420, 1900, 1);
  assert.equal(dustOk, true, 'emitDust 성공');
  const burstN = emitSparkleBurst(2420, 1800);
  assert.ok(burstN > 0, 'emitSparkleBurst 생성 개수 > 0');
  await new Promise((r) => setTimeout(r, 320));
  assert.ok(window.__nyangPixi.particleCount >= before, '파티클 수 반영(>= 기존)');
  assert.ok(window.__nyangPixi.particleCount > 0, '파티클 수 > 0');

  // 산책 고양이가 걷/달리면 catMotion 이 스스로 먼지를 방출한다
  // (마을 고양이가 낮잠·휴식 중이거나 DOM 이 재생성될 수 있으므로, 검증 중에만 걷기 상태로 둔 뒤 방출을 확인한다)
  const forceWalk = () => {
    const el = document.querySelector('#worldCatsLayer .world-cat-actor');
    if (!el) return;
    el.classList.remove('state-idle', 'state-run', 'state-wink', 'state-sleep', 'state-groom', 'state-stretch');
    if (!el.classList.contains('state-walk')) el.classList.add('state-walk');
  };
  assert.ok(document.querySelector('#worldCatsLayer .world-cat-actor'), '마을 고양이 존재');
  const d0 = window.__nyangCatMotion.dustEmitted;
  for (let i = 0; i < 70 && window.__nyangCatMotion.dustEmitted < d0 + 2; i++) {
    forceWalk();
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.ok(window.__nyangCatMotion.dustEmitted >= d0 + 2, '걷는 동안 발밑 먼지 퍼프 방출이 계속 누적');
});

// ===== 8) 쓰다듬기 젤리 바운스 + 기존 상호작용 보존 =====
test('v119 쓰다듬기 바운스: 탭 시 bounces 증가 · 기존 고양이 쓰담(말풍선)·랜드마크 클릭 100% 보존', async () => {
  await waitFor(() => window.__nyangCatMotion && window.__nyangCatMotion.active === true, 9000);
  await closeAnyModal();
  // v129: 산책 고양이가 줌미즈로 마을을 크게 뛰어다녀 화면 밖에 있을 수 있으므로
  // 캔버스 히트 테스트는 "화면 안에 보이는" 고양이로 한다(화면 밖이면 elementFromPoint 가 null).
  const wcats = Array.from(document.querySelectorAll('#worldCatsLayer .world-cat-actor[data-action="pet-world-cat"]'));
  assert.ok(wcats.length >= 1, '마을 고양이 DOM 유지');
  const inViewport = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 8 && r.height > 8 && r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight;
  };
  const wcat = wcats.find(inViewport) || wcats[0];
  assert.equal(wcat.getAttribute('role'), 'button', '접근성 role 유지');
  assert.ok(wcat.getAttribute('aria-label').includes('쓰다듬기'), 'aria-label 유지');

  // 캔버스가 고양이를 가리지 않는다 (Pixi 캔버스 pointer-events none)
  const wr = wcat.getBoundingClientRect();
  if (inViewport(wcat)) {
    const hit = document.elementFromPoint(wr.left + wr.width / 2, wr.top + wr.height * 0.6);
    assert.ok(hit && !hit.closest('#pixiWorldMount'), 'Pixi 캔버스가 고양이 클릭을 가리지 않음');
  }

  const b0 = window.__nyangCatMotion.bounces;
  wcat.click();
  await new Promise((r) => setTimeout(r, 180));
  assert.ok(window.__nyangCatMotion.bounces > b0, '마을 고양이 탭 → 바운스 증가');
  const bubble = document.querySelector('.world-cat-bubble');
  assert.ok(bubble, '쓰다듬기 말풍선은 그대로 표시');
  const bodyAfter = wcat.querySelector('.room-cat-body').style.transform;
  assert.ok(bodyAfter.includes('scale('), '바운스 후에도 body transform 구동');

  // 실내 고양이 쓰다듬기 → 바운스 + 렌더 후에도 모션 유지
  const rcat = document.querySelector('#roomSvg .room-cat-actor.cat-interactive');
  assert.ok(rcat, '실내 고양이 DOM 유지');
  assert.equal(rcat.dataset.catId, 'mochi', '실내 고양이 데이터 속성 유지');
  const b1 = window.__nyangCatMotion.bounces;
  rcat.click();
  await new Promise((r) => setTimeout(r, 260));
  assert.ok(window.__nyangCatMotion.bounces > b1, '실내 고양이 탭 → 바운스 증가');
  const rcat2 = document.querySelector('#roomSvg .room-cat-actor.cat-interactive');
  assert.ok(rcat2, 'render 후 실내 고양이 재생성');
  await new Promise((r) => setTimeout(r, 150));
  assert.ok(/scale\(/.test(rcat2.querySelector('.room-cat-body').style.transform), '재렌더된 고양이도 모션 적용');

  // bounceCat / bounceAllCats export
  const n = bounceCat('mochi');
  assert.ok(n >= 1, 'bounceCat("mochi") 동작');
  const before = window.__nyangCatMotion.bounces;
  bounceAllCats();
  assert.ok(window.__nyangCatMotion.bounces > before, 'bounceAllCats 동작');

  // 랜드마크 버튼은 그대로 동작
  const cauldron = document.querySelector('.wm-cauldron-spot');
  assert.ok(cauldron && cauldron.tagName === 'BUTTON' && cauldron.dataset.action === 'open-world-panel', '가마솥 랜드마크 버튼 유지');
});

// ===== 9) 재렌더 후에도 클리핑·모션 유지 =====
test('v119 재렌더: 오버레이 열고 닫아 월드가 다시 그려져도 클립 사각형·고양이 모션 유지', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await waitFor(() => window.__nyangCatMotion && window.__nyangCatMotion.active === true, 9000);
  await closeAnyModal();
  document.querySelector('[data-action="open-daily-quests"]').click();
  await new Promise((r) => setTimeout(r, 500));
  const closer = document.querySelector('.overlay-sheet-layer.open [data-action="close-overlay"]');
  assert.ok(closer, '오늘의 할 일 오버레이 열림');
  closer.click();
  await new Promise((r) => setTimeout(r, 800));

  await waitFor(() => window.__nyangClipMask && window.__nyangClipMask.rectCount >= 1, 4000);
  const cm = window.__nyangClipMask;
  const roomRect = document.querySelector('.wm-room-wrap').getBoundingClientRect();
  const cvRect = document.querySelector('#pixiWorldMount canvas').getBoundingClientRect();
  const exp1 = clipRectsToViewport([{ x: roomRect.left - cvRect.left, y: roomRect.top - cvRect.top, w: roomRect.width, h: roomRect.height }], window.innerWidth, window.innerHeight)[0];
  assert.ok(exp1, '재렌더 후 방 박스가 뷰포트 안에 있음');
  await waitFor(() => {
    const c = window.__nyangClipMask.rects[0];
    return c && Math.abs(c.x - exp1.x) <= 2 && Math.abs(c.w - exp1.w) <= 2;
  }, 2000);
  assert.ok(Math.abs(cm.rects[0].x - exp1.x) <= 2, '재렌더 후 클립 사각형 x 갱신');
  assert.ok(Math.abs(cm.rects[0].w - exp1.w) <= 2, '재렌더 후 클립 사각형 폭 갱신');
  assert.equal(cm.active, true, '재렌더 후 클리핑 활성');

  const domActors = document.querySelectorAll('#roomSvg .room-cat-actor, #worldCatsLayer .world-cat-actor, .zone-mascot').length;
  await waitFor(() => window.__nyangCatMotion.actorCount === domActors, 3000);
  const t1 = document.querySelector('#roomSvg .room-cat-actor .room-cat-body').style.transform;
  await new Promise((r) => setTimeout(r, 300));
  const t2 = document.querySelector('#roomSvg .room-cat-actor .room-cat-body').style.transform;
  assert.notEqual(t1, t2, '재렌더 후에도 실내 고양이 transform 변화');
  assert.equal(window.__nyangPixi.active, true, '재렌더 후 Pixi 활성 유지');
  assert.equal(window.__nyangPixi.backend, 'webgl', '재렌더 후 WebGL 유지');
});

// ===== 10) 카메라 팬/줌·리사이즈 시 실내 제외 사각형 자동 추적 =====
test('v119 클립 추적: 휠 줌으로 카메라가 움직여도 제외 사각형이 방 박스를 실시간으로 따라간다', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await closeAnyModal();
  // 카메라를 마을 초기 화면(셰어하우스 중앙)으로 되돌린 뒤 줌 변화를 확인한다
  const homeBtn = document.querySelector('[data-action="go-home"]');
  if (homeBtn) { homeBtn.click(); await new Promise((r) => setTimeout(r, 600)); }
  const readPair = () => {
    window.__nyangClipMask; // getter 갱신
    const roomRect = document.querySelector('.wm-room-wrap').getBoundingClientRect();
    const cvRect = document.querySelector('#pixiWorldMount canvas').getBoundingClientRect();
    const exp = clipRectsToViewport([{ x: roomRect.left - cvRect.left, y: roomRect.top - cvRect.top, w: roomRect.width, h: roomRect.height }], window.innerWidth, window.innerHeight)[0];
    return { cm: window.__nyangClipMask, exp, roomRect };
  };
  const p0 = readPair();
  assert.ok(p0.exp, '줌 전 방 박스가 뷰포트 안');
  assert.ok(Math.abs(p0.cm.rects[0].w - p0.exp.w) <= 2 && Math.abs(p0.cm.rects[0].h - p0.exp.h) <= 2, '줌 전 크기 일치');

  const root = document.getElementById('worldRoot');
  const vp = document.getElementById('worldViewport').getBoundingClientRect();
  root.dispatchEvent(new WheelEvent('wheel', { deltaY: -180, clientX: vp.left + vp.width * 0.5, clientY: vp.top + vp.height * 0.5, bubbles: true, cancelable: true }));
  await waitFor(() => {
    const roomRect = document.querySelector('.wm-room-wrap').getBoundingClientRect();
    return Math.abs(roomRect.width - p0.roomRect.width) > 4;
  }, 3000);

  // 카메라 줌 이징이 끝나 방 박스가 멈출 때까지 기다린 뒤 실시간 추적 결과를 비교한다
  let lastW = -1, stable = 0;
  for (let i = 0; i < 80 && stable < 4; i++) {
    await new Promise((r) => setTimeout(r, 60));
    const w = document.querySelector('.wm-room-wrap').getBoundingClientRect().width;
    if (Math.abs(w - lastW) < 0.05) stable += 1; else stable = 0;
    lastW = w;
  }
  const p1 = readPair();
  const clip1 = p1.cm.rects[0] || null;
  assert.equal(!!clip1, !!p1.exp, `줌 후 클립 사각형 = 방 박스 가시 영역 (clip=${JSON.stringify(p1.cm.rects)} room=${JSON.stringify([Math.round(p1.roomRect.left), Math.round(p1.roomRect.top), Math.round(p1.roomRect.width), Math.round(p1.roomRect.height)])})`);
  assert.ok(p1.exp, `줌 후 방 박스가 뷰포트 안 room=${JSON.stringify([Math.round(p1.roomRect.left), Math.round(p1.roomRect.top), Math.round(p1.roomRect.width), Math.round(p1.roomRect.height)])} clip=${JSON.stringify(p1.cm.rects)} vp=${window.innerWidth}x${window.innerHeight}`);
  assert.ok(Math.abs(clip1.w - p1.exp.w) <= 3, `줌 후 폭 일치 (clip ${clip1.w} vs 방 ${p1.exp.w.toFixed(1)})`);
  assert.ok(Math.abs(clip1.h - p1.exp.h) <= 3, `줌 후 높이 일치 (clip ${clip1.h} vs 방 ${p1.exp.h.toFixed(1)})`);
  assert.ok(Math.abs(clip1.x - p1.exp.x) <= 3, `줌 후 x 일치 (clip ${clip1.x} vs 방 ${p1.exp.x.toFixed(1)})`);
  assert.ok(Math.abs(clip1.y - p1.exp.y) <= 3, `줌 후 y 일치 (clip ${clip1.y} vs 방 ${p1.exp.y.toFixed(1)})`);
  assert.ok(Math.abs(p1.roomRect.width - p0.roomRect.width) > 4, '실제로 카메라 줌 변화 발생');

  // 리사이즈(뷰포트 크기 변경) 후에도 추적
  window.dispatchEvent(new Event('resize'));
  await new Promise((r) => setTimeout(r, 300));
  const p2 = readPair();
  assert.ok(p2.cm.rectCount >= 1, '리사이즈 후에도 제외 사각형 유지');
  assert.equal(window.__nyangPixi.active, true, '카메라 조작 후에도 Pixi 활성');
});
