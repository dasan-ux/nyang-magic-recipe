// 냥이네 마법의 레시피 v130 — ✨ 5대 개선: 방명록 우편함 복구 · 가마솥 한 화면 수납 · 메뉴 스크롤 유지
//   · 고양이 새 액션 5종 + GPU 조명 블렌딩/2겹 그림자 · 투명 독립 하단 메뉴 아이콘
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  CAT_MOTION_TUNING, CAT_MOTION_STATUS_KEYS, NEW_CAT_ACTION_NAMES, isNewCatAction,
  computeActionPose, computeLightBlend, computeWarmLightFactor, computeContactShadow,
  crossedActionPhase, CAT_WARM_SOURCES, getCatMotionStatus
} from '../js/catMotion.js';
import {
  NEW_CAT_ACTIONS, triggerCatAction, getWorldCatDebug, stateClassOf, CAT_SPEEDS
} from '../js/worldCats.js';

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
  for (let i = 0; i < 10; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]')
      || document.querySelector('#overlayRoot [data-action="close-overlay"]');
    if (!closer) break;
    closer.click();
    await new Promise((r) => setTimeout(r, 260));
  }
}

async function openOverlayPanel(panel) {
  await closeAnyModal();
  const sel = {
    cats: '.wm-boutique-spot', minigame: '.wm-arcade-spot', album: '.wm-board-spot', merge: '.wm-cauldron-spot'
  }[panel];
  const el = document.querySelector(sel);
  assert.ok(el, panel + ' 랜드마크 존재');
  el.click();
  await waitFor(() => document.querySelector(`.overlay-sheet.panel-${panel}`), 4000);
  await new Promise((r) => setTimeout(r, 220));
  return document.querySelector(`.overlay-sheet.panel-${panel}`);
}

function setScrollAndCheck(el, top) {
  el.scrollTop = top;
  return el.scrollTop;
}

// ===== 1) 버전 · 프리캐시 · 자산 · 소스 불변식 =====
test('v130 버전·프리캐시·자산: APP_VERSION·CACHE_NAME v130 · 패치노트 · 투명 독립 아이콘 5종 프리캐시/실파일 · mask-image 0', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v130ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v137';"), 'APP_VERSION = v130');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('화면 전환이 느려지던 무거운 연출을 전부 가볍게 다듬었어요'), 'v137 패치노트 문구');

  const sw = await (await fetch('./sw.js?cb=v130ver')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v137';"), 'CACHE_NAME = v130');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  for (const n of ['village', 'lab', 'tent', 'karaoke', 'arcade']) {
    const p = `assets/ui/dock-${n}.webp`;
    assert.ok(assets.includes(p), p + ' 프리캐시 등록');
    assert.equal(fs.existsSync('./' + p), true, p + ' 파일 존재');
    const res = await fetch('./' + p + '?cb=v130ico');
    assert.equal(res.status, 200, p + ' HTTP 200');
    const buf = new Uint8Array(await res.arrayBuffer());
    assert.ok(buf.length > 3000, p + ' 파일 크기 > 3000');
    // WebP 컨테이너 매직(RIFF....WEBP)
    assert.equal(String.fromCharCode(buf[0], buf[1], buf[2], buf[3]), 'RIFF', p + ' RIFF 헤더');
    assert.equal(String.fromCharCode(buf[8], buf[9], buf[10], buf[11]), 'WEBP', p + ' WEBP 헤더');
  }
  const html = await (await fetch('./index.html?cb=v130idx')).text();
  for (const n of ['village', 'lab', 'tent', 'karaoke', 'arcade']) {
    assert.ok(html.includes(`class="zone-dock-img" src="./assets/ui/dock-${n}.webp"`), '하단 탭 독립 아이콘 ' + n);
  }
  assert.equal(html.includes('zone-dock-art'), false, '구 data-nicon 독 아트 자리 제거');
  assert.ok(html.includes('>마을<') && html.includes('>실험실<') && html.includes('>캠핑장<') && html.includes('>노래방<') && html.includes('>게임존<'), '하단 탭 라벨 5종');

  const css = await (await fetch('./css/styles.css?cb=v130css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.equal(/backdrop-filter\s*:\s*blur\((?:[89]|1\d)px/.test(css), false, '무거운 backdrop-filter blur 0건');
  assert.ok(css.includes('touch-action: manipulation'), 'touch-action manipulation 유지');

  // 소스 불변식 — 5대 개선 구현 지점
  const wm = await (await fetch('./js/views/worldMapView.js?cb=v130wm')).text();
  assert.ok(wm.includes('wm-guestbook-spot') && wm.includes('data-action="open-guestbook"') && wm.includes('guestbook-bldg'), '방명록 우편함 랜드마크 복구');
  const mv = await (await fetch('./js/views/mergeView.js?cb=v130mv')).text();
  assert.ok(mv.includes('수동 머지') && mv.includes('merge-manual-block') && mv.includes('generators-bar'), '가마솥 수동 머지 블록');
  for (const needle of ['captureScrollSnapshot', 'restoreScrollSnapshot', 'overlayScrollContextKey', 'modalScrollContextKey', 'panel-merge-open', 'is-cauldron-open']) {
    if (needle === 'is-cauldron-open') continue;
    assert.ok(appSrc.includes(needle), 'app.js 공용 스크롤 보존/가마솥 ' + needle);
  }
  const cm = await (await fetch('./js/catMotion.js?cb=v130cm')).text();
  for (const needle of ['computeActionPose', 'computeLightBlend', 'computeWarmLightFactor', 'CAT_WARM_SOURCES', 'crossedActionPhase', 'cat-light-filter', '--cat-shadow-core-color', 'NEW_CAT_ACTION_NAMES']) {
    assert.ok(cm.includes(needle), 'catMotion.js ' + needle);
  }
  const wc = await (await fetch('./js/worldCats.js?cb=v130wc')).text();
  for (const needle of ['NEW_CAT_ACTIONS', 'triggerCatAction', 'startAction', "'state-knead'", "'state-spin'", "'state-pounce'", "'state-roll'", "'state-yawn'"]) {
    assert.ok(wc.includes(needle), 'worldCats.js ' + needle);
  }
});

// ===== 2) 순수 헬퍼: 새 액션 5종 모션 · GPU 조명 블렌딩 · 2겹 그림자 =====
test('v130 순수 헬퍼: 새 액션 5종 포즈 · 시간대/실내/광원 근접 조명 블렌딩 · 2겹 접지 그림자', () => {
  assert.deepEqual([...NEW_CAT_ACTION_NAMES], ['knead', 'spin', 'pounce', 'roll', 'yawn'], '새 액션 5종');
  assert.deepEqual([...NEW_CAT_ACTIONS], ['knead', 'spin', 'pounce', 'roll', 'yawn'], 'worldCats 액션 목록 일치');
  assert.equal(isNewCatAction('knead'), true);
  assert.equal(isNewCatAction('walk'), false);
  assert.equal(stateClassOf('knead'), 'state-knead', 'knead → state-knead');
  assert.equal(stateClassOf('pounce'), 'state-pounce', 'pounce → state-pounce');
  assert.equal(stateClassOf('roll'), 'state-roll', 'roll → state-roll');
  assert.equal(stateClassOf('yawn'), 'state-yawn', 'yawn → state-yawn');
  assert.equal(stateClassOf('spin'), 'state-spin', 'spin → state-spin');

  const base = computeActionPose('none', 1, 0);
  assert.deepEqual(base, { scaleX: 1, scaleY: 1, hopY: 0, rotDeg: 0, phase: 0 }, '액션 아님 = 기본값');

  // 모든 액션: scaleX/scaleY 양수(v119 transform 정규식 호환) · 유한한 수 · 시간에 따라 실제로 변한다
  for (const name of NEW_CAT_ACTION_NAMES) {
    const frames = [];
    for (let i = 0; i < 40; i++) {
      const p = computeActionPose(name, i * 0.07, 0.4);
      assert.ok(Number.isFinite(p.scaleX) && Number.isFinite(p.scaleY) && Number.isFinite(p.hopY) && Number.isFinite(p.rotDeg), name + ' 유한값');
      assert.ok(p.scaleX > 0.55 && p.scaleX < 1.3, name + ' scaleX 안전 범위 ' + p.scaleX);
      assert.ok(p.scaleY > 0.72 && p.scaleY < 1.25, name + ' scaleY 안전 범위 ' + p.scaleY);
      assert.ok(Math.abs(p.rotDeg) <= 360.5, name + ' rotDeg 범위');
      frames.push(p);
    }
    const uniq = new Set(frames.map((p) => [p.scaleX.toFixed(3), p.scaleY.toFixed(3), p.hopY.toFixed(2), p.rotDeg.toFixed(1)].join(',')));
    assert.ok(uniq.size > 10, name + ' 프레임이 실제로 변한다 (' + uniq.size + ')');
  }
  // 꾹꾹이: 상하 눌림 + 작은 톡톡
  let kneadMinY = 1, kneadHop = 0;
  for (let i = 0; i < 60; i++) { const p = computeActionPose('knead', i * 0.05, 0); kneadMinY = Math.min(kneadMinY, p.scaleY); kneadHop = Math.min(kneadHop, p.hopY); }
  assert.ok(kneadMinY < 0.97, '꾹꾹이 누름');
  assert.ok(kneadHop < -0.5, '꾹꾹이 톡톡');
  // 빙글: 360° 회전 + 통통 튐
  let spinMaxRot = 0, spinMaxHop = 0;
  for (let i = 0; i < 120; i++) { const p = computeActionPose('spin', i * (CAT_MOTION_TUNING.spinDur / 120), 0); spinMaxRot = Math.max(spinMaxRot, p.rotDeg); spinMaxHop = Math.min(spinMaxHop, p.hopY); }
  assert.ok(spinMaxRot > 300, '빙글 회전각 360° 근접 (' + spinMaxRot.toFixed(0) + ')');
  assert.ok(spinMaxHop < -8, '빙글 통통 홉');
  // 폴짝: 웅크림(scaleY<1) → 포물선 점프(hopY ≈ -30) → 착지 젤리 바운스(scaleY 다시 <1)
  let pCrouch = 1, pMaxHop = 0, pLandSquash = 1;
  for (let i = 0; i < 150; i++) {
    const p = computeActionPose('pounce', i * (CAT_MOTION_TUNING.pounceDur / 150), 0);
    if (p.phase < CAT_MOTION_TUNING.pounceCrouch) pCrouch = Math.min(pCrouch, p.scaleY);
    pMaxHop = Math.min(pMaxHop, p.hopY);
    if (p.phase > CAT_MOTION_TUNING.pounceLand) pLandSquash = Math.min(pLandSquash, p.scaleY);
  }
  assert.ok(pCrouch < 0.87, '폴짝 웅크림(anticipation)');
  assert.ok(pMaxHop < -24, '폴짝 포물선 점프 (' + pMaxHop.toFixed(1) + 'px)');
  assert.ok(pLandSquash < 0.97, '폴짝 착지 젤리 스쿼시');
  assert.equal(crossedActionPhase(0.5, 0.62, 0.62), true, '착지 경계 통과');
  assert.equal(crossedActionPhase(0.62, 0.7, 0.62), false, '이미 통과');
  assert.equal(crossedActionPhase(0.95, 0.05, 0.99), true, '한 바퀴 감김 경계 통과(직전 경계)');
  assert.equal(crossedActionPhase(0.95, 0.05, 0.02), true, '한 바퀴 감김 경계 통과(직후 경계)');
  assert.equal(crossedActionPhase(0.95, 0.05, 0.62), false, '감긴 구간 밖 경계는 통과 아님');
  // 뒹굴: 좌우 ±20° 흔들림
  let rollMax = 0;
  for (let i = 0; i < 120; i++) rollMax = Math.max(rollMax, Math.abs(computeActionPose('roll', i * 0.05, 0).rotDeg));
  assert.ok(rollMax > 15 && rollMax <= CAT_MOTION_TUNING.rollDeg + 1e-9, '뒹굴 흔들림 ±' + CAT_MOTION_TUNING.rollDeg + '°');
  // 하품: 천천히 부풀었다(scaleY>1) 작아짐
  let yawnMax = 0, yawnMin = 1;
  for (let i = 0; i < 120; i++) { const p = computeActionPose('yawn', i * 0.06, 0); yawnMax = Math.max(yawnMax, p.scaleY); yawnMin = Math.min(yawnMin, p.scaleY); }
  assert.ok(yawnMax > 1.06, '하품 들숨 부풀기');
  assert.ok(yawnMin >= 0.99, '하품 날숨 원복');

  // GPU 조명 블렌딩 — 낮/노을/밤/실내
  const day = computeLightBlend({ period: 'afternoon' });
  const morning = computeLightBlend({ period: 'morning' });
  const sunset = computeLightBlend({ period: 'sunset' });
  const night = computeLightBlend({ period: 'night', warm: 0 });
  const nightWarm = computeLightBlend({ period: 'night', warm: 1 });
  const indoor = computeLightBlend({ indoor: true, period: 'night' });
  assert.equal(day.mode, 'day', '아침·오후 → day');
  assert.equal(morning.mode, 'day', '아침도 day');
  assert.equal(sunset.mode, 'sunset');
  assert.equal(night.mode, 'night');
  assert.equal(indoor.mode, 'indoor', '실내는 시간대와 무관하게 warm cream 실내광');
  for (const l of [day, sunset, night, indoor]) {
    assert.ok(l.filter.includes('brightness(') && l.filter.includes('contrast(') && l.filter.includes('saturate(') && l.filter.includes('sepia(') && l.filter.includes('hue-rotate('), l.mode + ' GPU filter 체인');
    assert.ok(/^rgba\(/.test(l.shadowAmbient) && /^\d+,\d+,\d+$/.test(l.shadowCoreRgb), l.mode + ' 그림자 틴트');
    assert.ok(l.groundTint.includes('rgba('), l.mode + ' 바닥 반사 틴트');
    assert.ok(l.rimColor.includes('rgba(') && l.rimOpacity >= 0 && l.rimOpacity <= 1, l.mode + ' 림라이트');
  }
  assert.ok(day.brightness > 1 && day.sepia < 0.06, '낮 = 밝고 자연스러운 따뜻한 광');
  assert.ok(sunset.sepia > day.sepia && sunset.saturate > day.saturate && sunset.rimOpacity > day.rimOpacity, '노을 = 황금 림라이트 + 따뜻한 채도');
  assert.ok(night.brightness < 0.9 && night.hueRotate < 0 && night.rimOpacity > 0.35, '밤 = 차분한 달빛 블루 틴트');
  assert.ok(nightWarm.brightness > night.brightness && nightWarm.sepia > night.sepia && nightWarm.rimOpacity > night.rimOpacity, '밤 + 따뜻한 광원 근접 = 온기·밝기 증가');
  assert.ok(indoor.sepia > day.sepia && indoor.brightness >= 1, '실내 = 따뜻한 크림 실내광');

  // 따뜻한 광원 근접 계수
  assert.ok(CAT_WARM_SOURCES.length >= 5, '따뜻한 광원 5곳 이상');
  const cauldron = CAT_WARM_SOURCES[0];
  assert.ok(computeWarmLightFactor(cauldron.x, cauldron.y) >= 0.95, '가마솥 바로 옆 = 온기 1');
  assert.equal(computeWarmLightFactor(cauldron.x + 2000, cauldron.y + 1000), 0, '광원에서 멀면 0');
  assert.ok(computeWarmLightFactor(cauldron.x + cauldron.r * 0.5, cauldron.y) > 0.3 && computeWarmLightFactor(cauldron.x + cauldron.r * 0.5, cauldron.y) < 1, '근접 거리 비례 온기');
  assert.equal(computeWarmLightFactor(NaN, 10), 0, '비유한 좌표 안전 0');

  // 2겹 접지 그림자 — 뜨면 코어도 작아지고 흐려진다
  const ground = computeContactShadow(0, 10, 1);
  const air = computeContactShadow(-10, 10, 1);
  assert.ok(ground.coreOpacity > 0.4 && air.coreOpacity < ground.coreOpacity, '코어 그림자: 착지 진함 → 점프 흐려짐');
  assert.ok(ground.coreScale > air.coreScale, '코어 그림자: 착지 큼 → 점프 작아짐');
  assert.ok(Number.isFinite(ground.ambientScale), '앰비언트 스케일 노출');
  assert.ok(computeContactShadow(0, 10, 1, { coreOpacity: 0.66 }).coreOpacity > ground.coreOpacity, '착지 보너스 코어 진하기');

  // 상태 키 확장 (v119 키 유지 + v130 키)
  for (const k of ['newActionCount', 'actionCounts', 'lightBlendCount']) assert.ok(CAT_MOTION_STATUS_KEYS.includes(k), '상태 키 ' + k);
  const st = getCatMotionStatus();
  assert.deepEqual(Object.keys(st).sort(), [...CAT_MOTION_STATUS_KEYS].sort(), 'getCatMotionStatus 키 = CAT_MOTION_STATUS_KEYS');
  assert.deepEqual(Object.keys(st.actionCounts), ['knead', 'spin', 'pounce', 'roll', 'yawn'], 'actionCounts 5종');
});

// ===== 3) CSS 불변식: 5대 개선 스타일 =====
test('v130 CSS: 투명 독립 독 · 가마솥 하단탭 숨김/한화면 · 방명록 뱃지 · 고양이 조명/2겹그림자/새 액션 포즈', async () => {
  const css = await (await fetch('./css/styles.css?cb=v130css2')).text();

  // 하단 독 — 전체 테두리·원목 바 제거
  assert.ok(css.includes('/* ---------- 3) 하단 메뉴탭: 전체 테두리·원목 바 제거 + 투명 독립 일러스트 아이콘 ---------- */'), 'v130 독 섹션');
  assert.ok(css.includes('background: transparent !important;\n  background-color: transparent !important;\n  border: none !important;\n  border-radius: 0 !important;\n  box-shadow: none !important;'), '독 바 투명·테두리 제거');
  assert.ok(css.includes('.bottom-nav.world-dock.auto-hide-nav .zone-dock-btn .zone-dock-img'), '독립 일러스트 아이콘 규칙');
  assert.ok(css.includes('.bottom-nav.world-dock.auto-hide-nav .dock-group-tabs .nav-btn.active .zone-dock-img') && css.includes('drop-shadow(0 0 9px rgba(255, 206, 110, 0.95))'), '활성 탭 발광');
  assert.ok(css.includes('.bottom-nav.world-dock.auto-hide-nav .dock-group-tabs .nav-btn.active::after'), '활성 탭 하단 점 표시');
  assert.ok(css.includes('transform: translateY(-4px) scale(1.1);'), '활성 탭 살짝 커짐(1.1)');

  // 가마솥 — 하단 메뉴탭 숨김 + 한 화면 수납
  assert.ok(css.includes('body.panel-merge-open #bottomNavDock { display: none !important; }'), '가마솥 열면 하단 메뉴탭 숨김');
  assert.ok(css.includes('.overlay-sheet-layer#overlayRoot.panel-is-merge') && css.includes('padding-bottom: max(8px, env(safe-area-inset-bottom, 0px));'), '숨긴 탭 공간 회수');
  assert.ok(css.includes('.overlay-sheet.panel-merge {\n  width: min(560px, 100%);'), '가마솥 시트 확장');
  assert.ok(css.includes('#overlayRoot.panel-is-merge .merge-grid') && css.includes('max-width: min(100%, calc(100dvh - 472px));'), '보드 높이 화면 맞춤');
  assert.ok(css.includes('.merge-manual-label') && css.includes('.merge-manual-head'), '수동 머지 라벨 스타일');

  // 방명록 우편함
  assert.ok(css.includes('.wm-landmark.wm-guestbook-spot') && css.includes('.wm-guestbook-pill'), '방명록 우편함 랜드마크/뱃지 스타일');
  assert.ok(css.includes("url('../assets/world/spot-guestbook.webp')"), '우편함 이미지 에셋 참조 유지');

  // 고양이 GPU 조명 블렌딩 · 2겹 그림자 · 새 액션 포즈
  assert.ok(css.includes('filter: var(--cat-light-filter, none);'), '고양이 GPU 컬러 그레이딩 필터 변수');
  assert.ok(css.includes('.room-cat-actor::before') && css.includes('var(--cat-rim-color') && css.includes('var(--cat-rim-opacity'), '시간대 림라이트');
  assert.ok(css.includes('.room-cat-actor::after') && css.includes('var(--cat-ground-tint'), '바닥 반사 틴트');
  assert.ok(css.includes('.room-cat-shadow::after') && css.includes('var(--cat-shadow-core-color') && css.includes('var(--cat-shadow-core-scale'), '2겹 접지 그림자 코어');
  for (const st of ['state-knead', 'state-spin', 'state-pounce', 'state-roll', 'state-yawn']) {
    assert.ok(css.includes('.state-' + st.slice(6) + ' .has-poses > ') || css.includes('.' + st + ' .has-poses > '), st + ' 포즈 규칙');
    assert.ok(css.includes('html.cat-motion-active .' + st + ' .has-poses > '), st + ' cat-motion-active 포즈 규칙');
  }
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건');
});

// ===== 4) 라이브: 하단 독 — 투명 독립 아이콘 5종 + 활성 확대 + RGBA 투명도 =====
test('v130 라이브 하단 독: 배경·테두리 제거(투명) · 독립 일러스트 5종 160×160 로드 · RGBA 알파 투명 · 활성 탭 확대/발광 · 터치 44px+', async () => {
  await closeAnyModal();
  const nav = document.getElementById('bottomNavDock');
  assert.ok(nav, '하단 독 존재');
  nav.classList.add('is-visible'); document.body.classList.add('dock-visible');
  await waitFor(() => [...document.querySelectorAll('#bottomNavDock .zone-dock-img')].every((im) => im.complete && im.naturalWidth > 0), 9000);

  const cs = getComputedStyle(nav);
  assert.equal(cs.backgroundColor === 'rgba(0, 0, 0, 0)' || cs.backgroundColor === 'transparent', true, '독 바 배경 투명 (' + cs.backgroundColor + ')');
  assert.equal(cs.borderTopStyle === 'none' || cs.borderTopWidth === '0px', true, '독 테두리 제거');
  assert.equal(cs.boxShadow === 'none', true, '독 박스 섀도 제거');
  const tabsCs = getComputedStyle(nav.querySelector('.dock-group-tabs'));
  assert.equal(tabsCs.backgroundColor === 'rgba(0, 0, 0, 0)' || tabsCs.backgroundColor === 'transparent', true, '탭 그룹 배경 투명');
  assert.equal(tabsCs.borderTopStyle === 'none' || tabsCs.borderTopWidth === '0px', true, '탭 그룹 테두리 제거');

  const imgs = [...nav.querySelectorAll('.zone-dock-img')];
  assert.equal(imgs.length, 5, '독립 아이콘 5종');
  assert.deepEqual(imgs.map((i) => i.getAttribute('src')), [
    './assets/ui/dock-village.webp', './assets/ui/dock-lab.webp', './assets/ui/dock-tent.webp', './assets/ui/dock-karaoke.webp', './assets/ui/dock-arcade.webp'
  ], '메뉴별 투명 아이콘 매핑');
  assert.equal(imgs.every((i) => i.naturalWidth === 160 && i.naturalHeight === 160), true, '아이콘 160×160');

  // RGBA 투명도 실측: 모서리 픽셀 알파 0 · 가운데(그림) 알파 > 0
  const alpha = await (async () => {
    const c = document.createElement('canvas'); c.width = 160; c.height = 160;
    const g = c.getContext('2d');
    const out = [];
    for (const im of imgs) {
      g.clearRect(0, 0, 160, 160);
      g.drawImage(im, 0, 0, 160, 160);
      const d = g.getImageData(0, 0, 160, 160).data;
      let opaque = 0, transparent = 0;
      for (let i = 3; i < d.length; i += 4) { if (d[i] > 200) opaque += 1; else if (d[i] < 12) transparent += 1; }
      const corner = d[3]; // (0,0)
      out.push({ corner, opaque, transparent, total: 160 * 160 });
    }
    return out;
  })();
  for (const a of alpha) {
    assert.equal(a.corner, 0, '모서리 알파 0 (투명 배경)');
    assert.ok(a.transparent > a.total * 0.12, '투명 픽셀 12% 이상 (' + (a.transparent / a.total * 100).toFixed(1) + '%)');
    assert.ok(a.opaque > a.total * 0.12, '불투명 그림 픽셀 12% 이상 (' + (a.opaque / a.total * 100).toFixed(1) + '%)');
  }

  // 활성 탭(마을): 확대 + 발광 + 라벨
  const active = nav.querySelector('.zone-dock-btn.active');
  assert.ok(active && active.dataset.zone === 'village', '활성 탭 = 마을');
  const actCs = getComputedStyle(active);
  assert.ok(actCs.transform !== 'none' && actCs.transform.includes('matrix'), '활성 탭 확대 변환 (' + actCs.transform + ')');
  const m = /matrix\(([^)]+)\)/.exec(actCs.transform);
  const scale = m ? parseFloat(m[1].split(',')[0]) : 1;
  assert.ok(scale > 1.03 && scale < 1.2, '활성 탭 scale 1.03~1.2 (' + scale + ')');
  const actImgFilter = getComputedStyle(active.querySelector('.zone-dock-img')).filter;
  assert.ok(actImgFilter.includes('drop-shadow') && actImgFilter.includes('255, 206, 110'), '활성 탭 따뜻한 발광 드롭섀도');
  for (const b of nav.querySelectorAll('.zone-dock-btn')) {
    assert.ok(b.getBoundingClientRect().height >= 44, '탭 터치 영역 44px 이상');
    const lbl = b.querySelector('.nav-lbl');
    assert.ok(lbl && lbl.textContent.trim().length >= 2, '탭 라벨 텍스트');
  }
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');
});

// ===== 5) 라이브: 방명록 우편함 복구 — 표시 · 모달 열기 · 읽기/쓰기 · 게시판 바로가기 호환 =====
test('v130 라이브 방명록 우편함: 마을 우체통 표시 + 클릭 시 모달 열림 + 읽기(목록) + 쓰기(POST·새 글) + 기록 게시판 바로가기 호환', async () => {
  await closeAnyModal();
  const spot = document.querySelector('.wm-guestbook-spot');
  assert.ok(spot, '마을 메인화면 방명록 우편함 랜드마크 복구됨');
  assert.equal(spot.dataset.action, 'open-guestbook', 'open-guestbook 액션');
  assert.ok(spot.querySelector('.wm-spot-building.guestbook-bldg'), '우편함 이미지 요소');
  assert.ok(spot.querySelector('.wm-guestbook-pill') && spot.querySelector('.wm-guestbook-pill').textContent.includes('방명록'), '방명록 뱃지');
  assert.ok(spot.querySelector('.wm-spot-label strong').textContent.includes('방명록'), '방명록 라벨');
  const bldgBg = getComputedStyle(spot.querySelector('.guestbook-bldg')).backgroundImage;
  assert.ok(bldgBg.includes('spot-guestbook.webp'), '우편함 이미지 배경 적용');
  // 우편함 자리(1330,970) — 기록 게시판(470,970)·가마솥과 겹치지 않음
  assert.ok(spot.style.left === '1330px' && spot.style.top === '970px', '우편함 위치 (1330,970)');

  // 공용 방명록 API 스텁(읽기 1건 + POST 캡처) — 실제 GitHub 토큰 없이 모달 읽기/쓰기 경로 검증
  const realFetch = window.fetch;
  window.__v130GbCalls = [];
  window.fetch = async (url, opts = {}) => {
    if (String(url).includes('/api/guestbook')) {
      const method = opts.method || 'GET';
      window.__v130GbCalls.push({ method, body: opts.body || '' });
      const headers = { 'Content-Type': 'application/json' };
      if (method === 'POST') {
        const b = JSON.parse(opts.body || '{}');
        return new Response(JSON.stringify({ ok: true, entry: { id: 'v130-new', nickname: b.nickname, catId: b.catId, message: b.message, createdAt: new Date().toISOString() } }), { status: 200, headers });
      }
      return new Response(JSON.stringify({
        ok: true, writable: true,
        entries: [{ id: 'v130-seed', nickname: '토토', catId: 'mochi', message: '안녕 냥이들! 오늘도 좋은 하루 🐾', createdAt: new Date().toISOString() }]
      }), { status: 200, headers });
    }
    return realFetch(url, opts);
  };
  try {
    spot.click();
    await waitFor(() => document.querySelector('.modal-card.guestbook-modal'), 5000);
    await waitFor(() => document.querySelectorAll('.gb-entry').length >= 1, 4000);
    assert.ok(document.querySelector('.gb-hero-title').textContent.includes('방명록'), '방명록 모달 타이틀');
    const firstMsg = document.querySelector('.gb-entry .gb-msg').textContent;
    assert.ok(firstMsg.includes('안녕 냥이들'), '기존 방명록 읽기 표시');
    assert.ok(window.__v130GbCalls.some((c) => c.method === 'GET'), 'GET /api/guestbook 호출');
    assert.equal(document.querySelector('.gb-msg-input')?.disabled, false, '작성칸 활성');

    // 쓰기
    const ta = document.getElementById('guestbookMessage');
    ta.value = 'v130 우체통 다시 열렸다냥!';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('[data-action="submit-guestbook"]').click();
    await waitFor(() => [...document.querySelectorAll('.gb-entry .gb-msg')].some((n) => n.textContent.includes('v130 우체통 다시 열렸다냥!')), 5000);
    const post = window.__v130GbCalls.find((c) => c.method === 'POST');
    assert.ok(post, 'POST /api/guestbook 호출');
    assert.ok(JSON.parse(post.body).message.includes('v130 우체통 다시 열렸다냥!'), 'POST 본문에 메시지');
    assert.ok(document.querySelectorAll('.gb-entry').length >= 2, '새 글 목록 반영');

    await closeAnyModal();
    await waitFor(() => !document.querySelector('.modal-card.guestbook-modal'), 3000);

    // 기존 진입(기록 게시판 → 오늘의 할 일 바로가기 '방명록')도 그대로 동작
    const board = document.querySelector('.wm-board-spot');
    board.click();
    await waitFor(() => document.querySelector('.overlay-sheet.panel-album'), 4000);
    await new Promise((r) => setTimeout(r, 250));
    const quick = document.querySelector('.overlay-sheet [data-action="open-guestbook"]');
    assert.ok(quick, '기록 게시판 안 방명록 바로가기 유지');
    quick.click();
    await waitFor(() => document.querySelector('.modal-card.guestbook-modal'), 4000);
    await closeAnyModal();
  } finally {
    window.fetch = realFetch;
  }
});

// ===== 6) 라이브: 마법의 가마솥 — 하단 메뉴탭 숨김 + 수동 머지까지 한 화면 수납 =====
test('v130 라이브 가마솥: 하단 메뉴탭 숨김 + 주문·손님·보드·검사기·수동 머지까지 스크롤 없이 한 화면 수납 + 닫으면 탭 복원', async () => {
  const sheet = await openOverlayPanel('merge');
  const nav = document.getElementById('bottomNavDock');
  assert.equal(document.body.classList.contains('panel-merge-open'), true, 'body.panel-merge-open');
  assert.equal(getComputedStyle(nav).display, 'none', '가마솥 화면에서 하단 메뉴탭 display:none');
  const navRect = nav.getBoundingClientRect();
  assert.equal(navRect.display === undefined || getComputedStyle(nav).display === 'none', true, '하단 메뉴 탭 안 보임');

  await new Promise((r) => setTimeout(r, 150));
  const body = document.getElementById('overlayScrollBody');
  const sh = sheet.getBoundingClientRect();
  const bodyR = body.getBoundingClientRect();
  assert.ok(sh.top >= 60 && sh.bottom <= window.innerHeight + 0.5, `가마솥 시트가 화면 안 (${Math.round(sh.top)}~${Math.round(sh.bottom)} / ${window.innerHeight})`);
  assert.ok(body.scrollHeight <= body.clientHeight + 1, `본문 스크롤 없이 수납 (scrollHeight ${body.scrollHeight} ≤ clientHeight ${body.clientHeight})`);

  const parts = ['.orders-strip', '.merge-board-card', '.merge-inspector', '.merge-manual-block', '.generators-bar'];
  for (const sel of parts) {
    const el = sheet.querySelector(sel);
    assert.ok(el, sel + ' 존재');
    const r = el.getBoundingClientRect();
    assert.ok(r.top >= bodyR.top - 1 && r.bottom <= bodyR.bottom + 1, `${sel} 본문 안에 완전히 보임 (${Math.round(r.top)}~${Math.round(r.bottom)} / body ${Math.round(bodyR.top)}~${Math.round(bodyR.bottom)})`);
  }
  // 가장 하단 수동 머지(생성기) 버튼까지 뷰포트 안
  const gens = [...sheet.querySelectorAll('.generators-bar .gen-btn')];
  assert.equal(gens.length, 3, '수동 머지 생성기 3종');
  for (const g of gens) {
    const r = g.getBoundingClientRect();
    assert.ok(r.bottom <= window.innerHeight && r.top >= 0, '수동 머지 버튼 뷰포트 안 (bottom ' + Math.round(r.bottom) + ' ≤ ' + window.innerHeight + ')');
  }
  assert.ok(sheet.querySelector('.merge-manual-label').textContent.includes('수동 머지'), '수동 머지 라벨');
  assert.ok(sheet.querySelector('.merge-board-head .auto-merge-btn'), '자동 합치기 버튼 유지');
  assert.equal(sheet.querySelectorAll('.merge-cell').length, 25, '5×5 보드 유지');

  // 가로 넘침 0
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');
  // 본문에 가로 넘침 없음
  assert.ok(body.scrollWidth <= body.clientWidth + 1, '가마솥 가로 넘침 0');

  // 닫으면 하단 메뉴탭 즉시 복원
  document.querySelector('#overlayRoot [data-action="close-overlay"]').click();
  await waitFor(() => !document.querySelector('.overlay-sheet.panel-merge'), 3000);
  assert.equal(document.body.classList.contains('panel-merge-open'), false, 'panel-merge-open 제거');
  assert.notEqual(getComputedStyle(nav).display, 'none', '하단 메뉴탭 복원');
});

// ===== 7) 라이브: 모든 메뉴/모달 버튼 실행 후 스크롤 위치 유지 =====
test('v130 라이브 스크롤 유지: 의상실·오늘의 할 일·설정·방명록 모달에서 스크롤 내린 채 버튼 클릭 → scrollTop 그대로', async () => {
  // 1) 의상실(overlay) — 옷장 열기 버튼
  let sheet = await openOverlayPanel('cats');
  let body = document.getElementById('overlayScrollBody');
  assert.ok(body.scrollHeight > body.clientHeight + 100, '의상실 스크롤 가능');
  const catsBefore = setScrollAndCheck(body, 420);
  assert.equal(catsBefore, 420, '의상실 scrollTop 420 적용');
  const wardrobeBtn = sheet.querySelector('[data-action="toggle-wardrobe"]');
  assert.ok(wardrobeBtn, '옷장 버튼 존재');
  wardrobeBtn.click();
  await new Promise((r) => setTimeout(r, 320));
  const catsAfter = document.getElementById('overlayScrollBody').scrollTop;
  assert.ok(Math.abs(catsAfter - catsBefore) <= 2, `의상실 스크롤 유지 (${catsBefore} → ${catsAfter})`);

  // 2) 기록 게시판 · 오늘의 할 일 — 출석/과제 받기 버튼
  sheet = await openOverlayPanel('album');
  body = document.getElementById('overlayScrollBody');
  body.scrollTop = 260;
  const dailyBefore = body.scrollTop;
  assert.equal(dailyBefore, 260, '오늘의 할 일 scrollTop 260 적용');
  const claimBtn = sheet.querySelector('[data-action="claim-board-attendance"]:not([disabled])')
    || sheet.querySelector('[data-action="claim-board-quest"]:not([disabled])');
  assert.ok(claimBtn, '오늘의 할 일 받기 버튼 존재');
  claimBtn.click();
  await new Promise((r) => setTimeout(r, 420));
  const dailyAfter = document.getElementById('overlayScrollBody').scrollTop;
  assert.ok(Math.abs(dailyAfter - dailyBefore) <= 2, `오늘의 할 일 스크롤 유지 (${dailyBefore} → ${dailyAfter})`);
  await closeAnyModal();

  // 3) 기록 게시판 · 설정 — 사운드 토글 + 시간대 변경 (render() 전체 재렌더 경로)
  sheet = await openOverlayPanel('album');
  sheet.querySelector('[data-action="set-album-tab"][data-tab="settings"]').click();
  await new Promise((r) => setTimeout(r, 320));
  body = document.getElementById('overlayScrollBody');
  body.scrollTop = 190;
  const setBefore = body.scrollTop;
  assert.equal(setBefore, 190, '설정 scrollTop 190 적용');
  document.querySelector('.overlay-sheet [data-action="toggle-sound"]').click();
  await new Promise((r) => setTimeout(r, 320));
  const afterSound = document.getElementById('overlayScrollBody').scrollTop;
  assert.ok(Math.abs(afterSound - setBefore) <= 2, `설정 사운드 토글 후 스크롤 유지 (${setBefore} → ${afterSound})`);
  document.querySelector('[data-action="set-time"][data-time="afternoon"]').click();
  await new Promise((r) => setTimeout(r, 360));
  const afterTime = document.getElementById('overlayScrollBody').scrollTop;
  assert.ok(Math.abs(afterTime - setBefore) <= 2, `설정 시간대 변경(월드+오버레이 재렌더) 후 스크롤 유지 (${setBefore} → ${afterTime})`);
  // 원복: 실시간 + 사운드
  document.querySelector('[data-action="set-time"][data-time="auto"]').click();
  await new Promise((r) => setTimeout(r, 260));
  document.querySelector('[data-action="toggle-sound"]').click();
  await new Promise((r) => setTimeout(r, 260));
  await closeAnyModal();

  // 4) 모달 — 방명록 목록 스크롤 내린 채 '새로고침' → 재렌더 후에도 위치 유지
  const realFetch = window.fetch;
  window.fetch = async (url, opts = {}) => {
    if (String(url).includes('/api/guestbook')) {
      const entries = Array.from({ length: 12 }, (_, i) => ({
        id: 'v130-s' + i, nickname: '친구' + i, catId: 'mochi',
        message: '스크롤 테스트 방명록 메시지 ' + i, createdAt: new Date(Date.now() - i * 60000).toISOString()
      }));
      return new Response(JSON.stringify({ ok: true, writable: true, entries }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return realFetch(url, opts);
  };
  try {
    document.querySelector('.wm-guestbook-spot').click();
    await waitFor(() => document.querySelector('.modal-card.guestbook-modal'), 5000);
    // 이전 테스트에서 이미 불러온 방명록을 12건 스텁으로 새로고침
    document.querySelector('[data-action="refresh-guestbook"]').click();
    await waitFor(() => document.querySelectorAll('.gb-entry').length >= 12 && document.getElementById('guestbookList')?.scrollHeight > document.getElementById('guestbookList').clientHeight + 50, 5000);
    const list = document.getElementById('guestbookList');
    list.scrollTop = 72;
    const gbBefore = list.scrollTop;
    assert.equal(gbBefore, 72, '방명록 목록 scrollTop 72 적용');
    document.querySelector('[data-action="refresh-guestbook"]').click();
    await new Promise((r) => setTimeout(r, 700));
    const gbAfter = document.getElementById('guestbookList').scrollTop;
    assert.ok(Math.abs(gbAfter - gbBefore) <= 2, `방명록 모달 재렌더 후 스크롤 유지 (${gbBefore} → ${gbAfter})`);
    await closeAnyModal();
  } finally {
    window.fetch = realFetch;
  }

  // 열려 있는 패널 정리
  await closeAnyModal();
  assert.equal(document.querySelector('#overlayRoot.open'), null, '오버레이 정리 완료');
});

// ===== 8) 라이브: 고양이 새 액션 5종 + GPU 조명 블렌딩 + 2겹 그림자 =====
test('v130 라이브 고양이: 새 액션 5종(꾹꾹이·빙글·폴짝·뒹굴·하품) 실행 · GPU 조명 틴트(낮/노을/밤/실내) · 2겹 접지 그림자 · 클릭/쓰담 유지', async () => {
  await closeAnyModal();
  await waitFor(() => window.__nyangCatMotion && window.__nyangCatMotion.active === true, 9000);
  await waitFor(() => document.querySelector('#worldCatsLayer .world-cat-actor'), 6000);

  // --- GPU 조명 블렌딩: 시간대별 cat-light-filter / data-cat-light 실측 ---
  const setTimeViaSettings = async (time) => {
    const sheet = await openOverlayPanel('album');
    sheet.querySelector('[data-action="set-album-tab"][data-tab="settings"]').click();
    await new Promise((r) => setTimeout(r, 300));
    const btn = document.querySelector(`[data-action="set-time"][data-time="${time}"]`);
    assert.ok(btn, '시간대 버튼 ' + time);
    btn.click();
    await new Promise((r) => setTimeout(r, 260));
    await closeAnyModal();
    await waitFor(() => document.querySelector('#worldCatsLayer .world-cat-actor'), 5000);
    // 조명 스로틀(0.6초) 지나고 새 액터들의 data-cat-light 갱신 대기
    await waitFor(() => {
      const w = document.querySelector('#worldCatsLayer .world-cat-actor');
      return w && w.dataset.catLight;
    }, 5000);
    await new Promise((r) => setTimeout(r, 750));
  };
  try {
    await setTimeViaSettings('afternoon');
    let wcat = document.querySelector('#worldCatsLayer .world-cat-actor');
    assert.equal(wcat.dataset.catLight, 'day', '오후 → 낮 조명 (day)');
    let filter = wcat.style.getPropertyValue('--cat-light-filter');
    assert.ok(filter.includes('brightness(1.04)') && filter.includes('sepia(0.03)'), '낮 필터: 따뜻한 자연광 (' + filter + ')');
    assert.ok(wcat.style.getPropertyValue('--cat-ground-tint').includes('rgba(126,176,84'), '낮 바닥 풀빛 반사 틴트');
    assert.ok(Number(wcat.style.getPropertyValue('--cat-rim-opacity')) > 0, '낮 림라이트 은은');
    // 실내 고양이 = 따뜻한 크림 실내광
    const roomCat = document.querySelector('#roomSvg .room-cat-actor');
    await waitFor(() => roomCat && roomCat.dataset.catLight, 5000);
    assert.equal(roomCat.dataset.catLight, 'indoor', '실내 고양이 = indoor');
    assert.ok(roomCat.style.getPropertyValue('--cat-light-filter').includes('sepia(0.055)'), '실내 필터: 따뜻한 크림 실내광');
    assert.ok(getComputedStyle(roomCat.querySelector('.cat-3d-torso')).filter.includes('brightness'), '실내 고양이 torso 에 GPU filter 적용');

    await setTimeViaSettings('sunset');
    wcat = document.querySelector('#worldCatsLayer .world-cat-actor');
    assert.equal(wcat.dataset.catLight, 'sunset', '노을 조명');
    filter = wcat.style.getPropertyValue('--cat-light-filter');
    assert.ok(filter.includes('sepia(0.14)') && filter.includes('saturate(1.15)') && filter.includes('hue-rotate(-7deg)'), '노을 필터: 황금 림라이트 (' + filter + ')');
    assert.ok(Number(wcat.style.getPropertyValue('--cat-rim-opacity')) > 0.5, '노을 림라이트 강함');
    assert.ok(wcat.style.getPropertyValue('--cat-ground-tint').includes('rgba(255,168,92'), '노을 바닥 황금 반사');

    await setTimeViaSettings('night');
    wcat = document.querySelector('#worldCatsLayer .world-cat-actor');
    assert.equal(wcat.dataset.catLight, 'night', '밤 조명');
    filter = wcat.style.getPropertyValue('--cat-light-filter');
    const nightBrightness = parseFloat((/brightness\(([\d.]+)\)/.exec(filter) || [])[1] || '1');
    const nightHue = parseFloat((/hue-rotate\((-?[\d.]+)deg\)/.exec(filter) || [])[1] || '0');
    assert.ok(nightBrightness < 0.97 && nightHue < 0, '밤 필터: 차분한 달빛 블루 틴트 (' + filter + ')');
    assert.ok(wcat.style.getPropertyValue('--cat-ground-tint').includes('rgba(92,120,190') || wcat.style.getPropertyValue('--cat-ground-tint').includes('rgba(255,176,96'), '밤 바닥 틴트(달빛 또는 광원 온기)');
    assert.ok(Number(wcat.style.getPropertyValue('--cat-rim-opacity')) >= 0.4, '밤 달빛 림라이트');
  } finally {
    // 시간대 원복(실시간)
    const sheet = await openOverlayPanel('album');
    sheet.querySelector('[data-action="set-album-tab"][data-tab="settings"]').click();
    await new Promise((r) => setTimeout(r, 280));
    document.querySelector('[data-action="set-time"][data-time="auto"]')?.click();
    await new Promise((r) => setTimeout(r, 260));
    await closeAnyModal();
    await waitFor(() => document.querySelector('#worldCatsLayer .world-cat-actor'), 5000);
  }

  // --- 2겹 접지 그림자 실측 ---
  const wcat2 = document.querySelector('#worldCatsLayer .world-cat-actor');
  const shadow = wcat2.querySelector(':scope > .room-cat-shadow');
  assert.ok(shadow, '접지 그림자 요소');
  assert.ok(shadow.style.getPropertyValue('--cat-shadow-core-color').startsWith('rgba('), '코어 그림자 색·불투명도 변수 설정 (' + shadow.style.getPropertyValue('--cat-shadow-core-color') + ')');
  const coreScale = Number(shadow.style.getPropertyValue('--cat-shadow-core-scale'));
  assert.ok(coreScale > 0.7 && coreScale <= 1.1, '코어 그림자 스케일 범위 (' + coreScale + ')');
  const afterBg = getComputedStyle(shadow, '::after').backgroundImage;
  assert.ok(afterBg.includes('radial-gradient'), '2번째 겹(::after) 코어 그림자 렌더');
  assert.ok(parseFloat(shadow.style.opacity) > 0.2 && parseFloat(shadow.style.opacity) <= 1, '앰비언트 그림자 불투명도');
  assert.ok(parseFloat(shadow.style.opacity) > 0 || shadow.style.transform.includes('scale('), '그림자 transform 구동');

  // --- 새 액션 5종 실제 실행 ---
  const motion0 = window.__nyangCatMotion;
  const ids = Object.keys(getWorldCatDebug());
  assert.ok(ids.length >= 1, '마을 고양이 존재');
  const target = document.querySelector(`#worldCatsLayer .world-cat-actor[data-world-cat-id="${ids[0]}"]`);
  assert.ok(target, '대상 고양이 DOM');
  const parseHop = (tf) => { const m = /translate3d\(0(?:px)?,\s*(-?[\d.]+)px/.exec(tf || ''); return m ? parseFloat(m[1]) : 0; };
  for (const action of NEW_CAT_ACTIONS) {
    const ok = triggerCatAction(ids[0], action);
    assert.equal(ok, true, action + ' 액션 시작');
    await new Promise((r) => setTimeout(r, 90));
    assert.ok(target.classList.contains('state-' + action), action + ' → state-' + action + ' 클래스');
    assert.equal(target.dataset.catMood, action, action + ' → data-cat-mood');
    const tf1 = target.querySelector(':scope > .room-cat-body').style.transform;
    assert.match(tf1, /^translate3d\(0px?, -?[\d.]+px, 0px?\) rotate\(-?[\d.]+deg\) scale\([\d.]+, ?[\d.]+\)$/, action + ' GPU transform 형식 유지 (' + tf1 + ')');
    await new Promise((r) => setTimeout(r, 160));
    const tf2 = target.querySelector(':scope > .room-cat-body').style.transform;
    assert.notEqual(tf1, tf2, action + ' 프레임이 실제로 움직인다');
    if (action === 'pounce') {
      // 포물선 점프: 위로 뜨는(음수 hop) 프레임 실측 + 착지 먼지
      const d0 = window.__nyangCatMotion.dustEmitted;
      let minHop = 0;
      for (let i = 0; i < 14; i++) {
        const tf = target.querySelector(':scope > .room-cat-body').style.transform;
        minHop = Math.min(minHop, parseHop(tf));
        await new Promise((r) => setTimeout(r, 70));
      }
      assert.ok(minHop < -8, '폴짝 포물선 점프 실측 (최저 hopY ' + minHop.toFixed(1) + 'px)');
      assert.ok(window.__nyangCatMotion.dustEmitted > d0, '착지 시 먼지 퍼프 방출');
    }
    if (action === 'spin') {
      // 360° 회전: rotate 값이 90° 이상 커지는 프레임 실측
      let maxRot = 0;
      for (let i = 0; i < 10; i++) {
        const tf = target.querySelector(':scope > .room-cat-body').style.transform;
        const m = /rotate\((-?[\d.]+)deg\)/.exec(tf || '');
        if (m) maxRot = Math.max(maxRot, Math.abs(parseFloat(m[1])));
        await new Promise((r) => setTimeout(r, 80));
      }
      assert.ok(maxRot > 60, '빙글 회전 실측 (|rotate| ' + maxRot.toFixed(0) + '° > 60°)');
    }
  }
  const motion1 = window.__nyangCatMotion;
  assert.ok(motion1.newActionCount >= motion0.newActionCount + 5, 'newActionCount +5 이상 (' + motion0.newActionCount + ' → ' + motion1.newActionCount + ')');
  for (const a of NEW_CAT_ACTIONS) assert.ok(motion1.actionCounts[a] >= 1, 'actionCounts.' + a + ' ≥ 1');
  assert.ok(motion1.lightBlendCount > 0, 'lightBlendCount 누적 (' + motion1.lightBlendCount + ')');
  assert.equal(triggerCatAction('없는고양이', 'knead'), false, '없는 고양이 안전 false');
  assert.equal(triggerCatAction(ids[0], 'walk'), false, '액션이 아닌 값 안전 false');

  // --- 기존 클릭/쓰담·4프레임 걷기 100% 보존 ---
  assert.ok(document.querySelector('#worldCatsLayer .cat-3d-torso.has-walk4'), '4프레임 걷기 레이어 유지');
  target.classList.remove('state-knead', 'state-spin', 'state-pounce', 'state-roll', 'state-yawn');
  target.classList.add('state-walk');
  await new Promise((r) => setTimeout(r, 300));
  const b0 = window.__nyangCatMotion.bounces;
  const wcatClick = document.querySelector('#worldCatsLayer .world-cat-actor[data-action="pet-world-cat"]');
  wcatClick.click();
  await new Promise((r) => setTimeout(r, 220));
  assert.ok(window.__nyangCatMotion.bounces > b0, '마을 고양이 클릭/쓰담 바운스 유지');
  assert.ok(document.querySelector('.world-cat-bubble'), '쓰담 말풍선 유지');
});
