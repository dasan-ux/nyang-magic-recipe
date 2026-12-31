// 냥이네 마법의 레시피 v132 — 그래픽 고도화 6종 + v131 미세 폴리시
//  0) 피크닉 돗자리(크리스마스 트리 겹침 해소)·빈백 이름표 이동·'딸기밭' 라벨 가독성
//  1) 발광·블룸(창문·가로등·회전목마·가마솥·반딧불) 2) 빛줄기(방 창문 사선 빛 + 가로등·가마솥 안개 기둥)
//  3) 수면 반사(연못·온천) 4) 파티클 고도화(마법 김·거품·수증기·반딧불 코어)
//  5) 수채화 종이 결 텍스처 매핑 6) 푸른 밤빛 색온도 그라데이션
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  VILLAGE_PROPS, getVillageProp, listVillageProps
} from '../js/villageProps.js';
import {
  POND, POND_WATER, FOOTBATH_WATER, PIXI_GLOWS_V132, PIXI_MIST_PILLARS, V132_REFLECTION, V132_PARTICLES,
  computePondPoint, computeReflectionTint, computeMistPillarAlpha, computeReflectionFactor, computeLanternFactor
} from '../js/pixiWorld.js';
import { getVillageThemeVars, listVillageThemes } from '../js/villageTheme.js';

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
    await new Promise((r) => setTimeout(r, 240));
  }
}

function rectOf(el) {
  const b = el.getBoundingClientRect();
  return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height };
}

function intersect(a, b) {
  const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
  const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
  return (w > 0 && h > 0) ? w * h : 0;
}

// ===== 1) 버전 · SW · CSS · 소스 불변식 =====
test('v132 버전·SW·CSS: APP_VERSION/CACHE_NAME v132 · 패치노트 1줄 · 종이 결/빛줄기/밤빛 CSS · mask-image 0 · 무거운 blur 0', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v132ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v137';"), 'APP_VERSION = v132');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('화면 전환이 느려지던 무거운 연출을 전부 가볍게 다듬었어요'), 'v137 패치노트 문구');

  const sw = await (await fetch('./sw.js?cb=v132sw')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v137';"), 'CACHE_NAME = v132');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  assert.deepEqual(assets.filter((a) => !fs.existsSync('./' + a)), [], '프리캐시 누락 파일 0');
  for (const p of ['js/pixiWorld.js', 'js/weatherSky.js', 'js/villageProps.js', 'js/villageTheme.js']) assert.ok(assets.includes(p), p + ' 프리캐시');

  const css = await (await fetch('./css/styles.css?cb=v132css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.ok(css.includes('/* ==========================================================================\n   v132:'), 'v132 CSS 블록');
  for (const needle of [
    'body::after {', 'paper-grain.png', 'mix-blend-mode: normal;',
    '.room-sunshafts', '.room-sunshafts .rs-beam', '.rs-beam.b4', '@keyframes rsBeamSway',
    '.weather-fx:not(.fx-off).mood-night .room-sunshafts .rs-beam',
    '.world-viewport.period-night .world-period-veil.period-night',
    '.world-viewport.period-night .village-bg-img', '.world-viewport.period-night .house-window-glow',
    '.wm-village-prop.label-top .wm-village-prop-label', '--lbl-lift'
  ]) {
    assert.ok(css.includes(needle), 'CSS ' + needle.slice(0, 48));
  }
  // 종이 결 오버레이는 클릭을 막지 않는다 (v133: 정적 PNG 타일 + normal 혼합 — feTurbulence/soft-light 제거)
  const grainBlock = css.slice(css.indexOf('body::after {'), css.indexOf('body::after {') + 520);
  assert.ok(grainBlock.includes('pointer-events: none;') && grainBlock.includes('position: fixed;'), '종이 결 fixed·pointer-events none');
  assert.ok(/z-index:\s*6500;/.test(grainBlock), '종이 결 최상층 z 6500');
  assert.equal(css.includes('feTurbulence'), false, 'v133: feTurbulence 제거');
  assert.equal(css.includes('mix-blend-mode: soft-light'), false, 'v133: soft-light 혼합 제거');
  // 신규 CSS(v132 블록)에서도 무거운 backdrop-filter/blur 금지 불변식
  assert.equal(/backdrop-filter\s*:\s*blur\((?:[89]|1\d)px/.test(css), false, '무거운 backdrop-filter blur 0건');
  const v132Css = css.slice(css.indexOf('   v132: 그래픽 고도화 6종'));
  assert.ok(v132Css.length > 2000, 'v132 CSS 블록 길이');
  assert.equal(/blur\((?:[89]|1\d|\d\d)(?:\.\d+)?px\)/.test(v132Css), false, 'v132 블록 안 무거운 blur(8px+) 0건');
  assert.equal(/backdrop-filter\s*:/.test(v132Css), false, 'v132 블록 안 backdrop-filter 선언 0건');

  const px = await (await fetch('./js/pixiWorld.js?cb=v132px')).text();
  for (const needle of [
    'POND_WATER', 'FOOTBATH_WATER', 'PIXI_GLOWS_V132', 'PIXI_MIST_PILLARS', 'V132_REFLECTION', 'V132_PARTICLES',
    'computeReflectionTint', 'computeMistPillarAlpha', 'computeReflectionFactor',
    'T.pillar', 'fireflyCores', 'magicSteam', 'magicBubbles', 'onsenSteam', 'scene.reflections', 'scene.pillars'
  ]) {
    assert.ok(px.includes(needle), 'pixiWorld.js 에 ' + needle);
  }
  assert.equal(/console\.error\s*\(/.test(px), false, 'pixiWorld console.error 없음');

  const ws = await (await fetch('./js/weatherSky.js?cb=v132ws')).text();
  for (const needle of ['room-sunshafts', 'rs-beam b1', 'rs-glow']) assert.ok(ws.includes(needle), 'weatherSky.js 에 ' + needle);
});

// ===== 2) 순수 헬퍼: 수면 타원 · 반사 색/계수 · 발광·기둥 스펙 · v131 폴리시 좌표 =====
test('v132 순수 헬퍼: 실제 수면 타원(POND_WATER/FOOTBATH_WATER) · 반사 색·계수 · 빛기둥 알파 · 발광 4그룹 · 피크닉/빈백 정리', () => {
  // 실제 연못 물결 타원(마을 로컬 393·548 → 월드 1913·1528), v129 POND 는 호환 유지
  assert.deepEqual({ ...POND }, { x: 1820, y: 1385, rx: 116, ry: 86 }, 'v129 POND 호환 유지');
  assert.deepEqual({ ...POND_WATER }, { x: 1913, y: 1528, rx: 245, ry: 74 }, 'POND_WATER 실제 수면');
  assert.deepEqual({ ...FOOTBATH_WATER }, { x: 2006, y: 1299, rx: 45, ry: 20 }, 'FOOTBATH_WATER 온천 물 표면');
  let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < 40; i++) {
    const p = computePondPoint(rnd, POND_WATER, 0.05, 0.9);
    const e = ((p.x - POND_WATER.x) / POND_WATER.rx) ** 2 + ((p.y - POND_WATER.y) / POND_WATER.ry) ** 2;
    assert.ok(e <= 0.9001 * 0.9001 + 1e-6, 'POND_WATER 타원 안 (' + e.toFixed(3) + ')');
  }
  // 반사 색: 밤 푸른 달빛, 노을 금빛, 낮 하늘빛, 비 흐린 은빛
  assert.equal(computeReflectionTint('night', 'clear'), 0x9cc4ff, '밤 반사 = 푸른 달빛');
  assert.equal(computeReflectionTint('day', 'sunset'), 0xffc27a, '노을 반사 = 금빛');
  assert.equal(computeReflectionTint('day', 'clear'), 0xe6f6ff, '낮 반사 = 하늘빛');
  assert.equal(computeReflectionTint('day', 'rain'), 0xdce9ff, '비 반사 = 은빛');
  assert.equal(computeReflectionTint('morning', 'clear'), 0xfff0c8, '아침 반사 = 크림');
  // 반사 계수
  assert.equal(computeReflectionFactor('day', 'off'), 0);
  assert.equal(computeReflectionFactor('day', 'rain'), 0.45);
  assert.equal(computeReflectionFactor('night', 'clear'), 1);
  assert.equal(computeReflectionFactor('day', 'sunset'), 1);
  assert.ok(computeReflectionFactor('day', 'snow') > 0.4 && computeReflectionFactor('day', 'snow') < 1);
  // 발광·블룸 스펙 — v129 cauldron 그룹(2)은 그대로, v132 는 새 그룹
  assert.equal(PIXI_GLOWS_V132.bloom.length, 2, '가마솥 보라 후광 2겹');
  assert.equal(PIXI_GLOWS_V132.windows.length, 4, '셰어하우스 창문 4곳(지붕 3 + 방 창문)');
  assert.equal(PIXI_GLOWS_V132.carousel.length, 2, '회전목마 조명 2겹');
  assert.equal(PIXI_GLOWS_V132.lampHalos.length, 8, '가로등 후광 8곳');
  for (const g of ['bloom', 'windows', 'carousel', 'lampHalos']) {
    for (const d of PIXI_GLOWS_V132[g]) {
      assert.ok(d.x > 1520 && d.x < 3320 && d.y > 980 && d.y < 2240, g + ' 마을 월드 좌표');
      assert.ok(d.size >= 80 && d.size <= 700 && d.alpha > 0 && d.alpha <= 0.5, g + ' 은은한 크기·알파');
      assert.ok(Number.isFinite(d.tint) && Number.isFinite(d.speed), g + ' tint/speed');
    }
  }
  // 빛줄기 기둥: 가로등 8 + 가마솥 1
  assert.equal(PIXI_MIST_PILLARS.length, 9, '빛기둥 9개');
  assert.equal(PIXI_MIST_PILLARS.filter((p) => p.lamp).length, 8, '가로등 기둥 8');
  assert.equal(PIXI_MIST_PILLARS.filter((p) => !p.lamp).length, 1, '가마솥 기둥 1');
  const lampPillar = PIXI_MIST_PILLARS[0], cauldronPillar = PIXI_MIST_PILLARS[8];
  assert.equal(computeMistPillarAlpha(lampPillar, 'day', 'clear', 0), 0, '낮 맑음 가로등 기둥 0');
  assert.ok(Math.abs(computeMistPillarAlpha(lampPillar, 'night', 'clear', 1) - lampPillar.alpha) < 1e-9, '밤 가로등 기둥 = 기본 알파');
  assert.ok(Math.abs(computeMistPillarAlpha(lampPillar, 'sunset', 'clear', 0.8) - lampPillar.alpha * 0.8) < 1e-9, '노을 0.8배');
  assert.ok(Math.abs(computeMistPillarAlpha(cauldronPillar, 'day', 'clear', 0) - cauldronPillar.alpha) < 1e-9, '가마솥 기둥은 낮에도');
  assert.equal(computeMistPillarAlpha(cauldronPillar, 'night', 'off', 1), 0, '날씨 off 면 0');
  // 파티클/반사 스펙
  assert.deepEqual({ ...V132_REFLECTION }, { pondShimmer: 15, pondWide: 4, pondLampWarm: 4, pondDeckWarm: 3, footbathShimmer: 5, footbathWarm: 2 });
  assert.deepEqual({ ...V132_PARTICLES }, { magicSteam: 14, magicBubbles: 10, onsenSteam: 12 });

  // --- v131 미세 폴리시: 피크닉 돗자리·빈백 이름표 ---
  assert.equal(listVillageProps().length, 8, '소품 8종 유지');
  const picnic = getVillageProp('picnic');
  const beanbag = getVillageProp('beanbag');
  // 크리스마스 트리 점유 영역(XMAS_SPOT_OBSTACLE 마을 로컬 602~750, 785~993)과 겹침 0
  const tree = { x1: 602, y1: 785, x2: 750, y2: 993 };
  const pbox = { x1: picnic.x - picnic.w / 2, x2: picnic.x + picnic.w / 2, y1: picnic.y - picnic.h / 2, y2: picnic.y + picnic.h / 2 };
  const hit = pbox.x1 < tree.x2 && pbox.x2 > tree.x1 && pbox.y1 < tree.y2 && pbox.y2 > tree.y1;
  assert.equal(hit, false, '피크닉 돗자리 ↔ 크리스마스 트리 겹침 0 (' + JSON.stringify(pbox) + ')');
  assert.ok(pbox.x1 > 40 && pbox.x2 < 1520 && pbox.y1 > 200 && pbox.y2 < 1120, '피크닉 돗자리 마을 안');
  assert.ok(picnic.lure.x > 95 && picnic.lure.x < 1715 && picnic.lure.y > 402 && picnic.lure.y < 1105, '피크닉 lure 산책 범위');
  assert.equal(beanbag.labelPos, 'top', '빈백 이름표는 그림 위쪽');
  assert.ok(beanbag.y <= 866, '빈백 9px 위로 이동 (' + beanbag.y + ')');
  for (const p of VILLAGE_PROPS) assert.ok(p.labelLift == null || (p.labelLift >= 0 && p.labelLift <= 24), p.id + ' labelLift 범위');
  // 테마 5종 유지(v132 밤빛과 조화)
  assert.equal(listVillageThemes().length, 5, '테마 5종 유지');
  assert.ok(getVillageThemeVars('forest')['--th-bg-filter'].includes('saturate'), '테마 배경 필터 유지');
});

// ===== 3) 라이브: 종이 결 오버레이 · 방 창문 빛줄기 · 밤빛 색온도 CSS 적용 =====
test('v132 라이브 종이 결·빛줄기·밤빛: body::after soft-light 오버레이 · 방 .room-sunshafts 4줄기 · 푸른 밤빛 베일', async () => {
  await closeAnyModal();
  // 빛줄기 표시를 결정적으로 보기 위해 맑음 미리보기로 고정
  const ws = await import('/js/weatherSky.js');
  {
    let s = ws.getWeatherFxState(); let n = 0;
    while (s.mode !== 'clear' && n++ < 14) { ws.cycleWeatherPreview(); s = ws.getWeatherFxState(); }
  }
  await new Promise((r) => setTimeout(r, 450));
  // 5) 수채화 종이 결 — 최상층 fixed, pointer-events none, v133: 정적 PNG 타일(normal 혼합)
  const after = getComputedStyle(document.body, '::after');
  assert.equal(after.content, '""', 'body::after 생성');
  assert.equal(after.position, 'fixed', 'fixed 오버레이');
  assert.equal(after.pointerEvents, 'none', '클릭 통과');
  assert.equal(Number(after.zIndex) >= 6001, true, '모달(1000)·최상위(6001) 위 (' + after.zIndex + ')');
  assert.equal(after.mixBlendMode, 'normal', 'v133: normal 알파 혼합(재합성 유발 soft-light 제거)');
  const op = parseFloat(after.opacity);
  assert.ok(op > 0.2 && op <= 0.6, '은은한 불투명도 (' + op + ')');
  assert.ok(after.backgroundImage.includes('paper-grain.png'), 'v133: 정적 PNG 타일');
  // 화면 중앙의 요소는 그대로 클릭 가능 (오버레이가 가로채지 않음)
  const mid = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
  assert.ok(mid && mid !== document.body && !mid.closest('.paper-grain'), '오버레이가 히트테스트를 가로채지 않음');

  // 2) 방 창문 빛줄기 — #roomWeatherFx 안 .room-sunshafts (rs-beam 4 + rs-glow)
  const fx = document.getElementById('roomWeatherFx');
  assert.ok(fx, '실내 날씨 연출 레이어');
  const shafts = fx.querySelector('.room-sunshafts');
  assert.ok(shafts, '방 빛줄기 레이어');
  assert.equal(shafts.getAttribute('aria-hidden'), 'true', '장식 레이어 aria-hidden');
  const beams = [...shafts.querySelectorAll('.rs-beam')];
  assert.equal(beams.length, 4, '사선 빛줄기 4개');
  assert.ok(shafts.querySelector('.rs-glow'), '창문 발광');
  const fxr = rectOf(fx), rr = rectOf(document.querySelector('.wm-room-wrap'));
  for (const b of beams) {
    const cs = getComputedStyle(b);
    assert.equal(cs.pointerEvents, 'none', '빛줄기 클릭 통과');
    assert.ok(cs.backgroundImage.includes('linear-gradient'), '빛줄기 그라데이션');
    assert.ok(cs.mixBlendMode === 'screen' || cs.mixBlendMode === 'plus-lighter' || cs.mixBlendMode === 'normal', '빛줄기 블렌딩');
    const rsOp = parseFloat(getComputedStyle(b).getPropertyValue('--rs-op') || 'NaN');
    assert.ok(Number.isFinite(rsOp) && rsOp > 0, '--rs-op 지정 (' + rsOp + ')');
    const br = rectOf(b);
    // 회전한 빛줄기는 방 아래로 20px 정도 넘칠 수 있지만(overflow:hidden 으로 잘림) 창문 아래·방 안(가로)에서 시작한다
    assert.ok(br.t >= rr.t - 2 && br.t <= rr.t + rr.h * 0.35 && br.b <= rr.b + 60, '빛줄기가 방 위쪽(창문)에서 시작');
    assert.ok(br.l >= rr.l - 80 && br.r <= rr.r + 80, '빛줄기가 방 가로 안');
  }
  // 방 밖(마을)에는 room-sunshafts 가 없다
  assert.equal(document.querySelectorAll('.room-sunshafts').length, 1, '방에만 1개');
  // 방 날씨 레이어가 fx-off 가 아니면 빛줄기 표시(--rs-op>0)
  assert.equal(fx.classList.contains('fx-off'), false, '자동 날씨 연출 활성');
  const beamOp = parseFloat(getComputedStyle(beams[0]).opacity);
  assert.ok(beamOp > 0.05, '빛줄기 표시 중 (' + beamOp + ')');

  // 6) 푸른 밤빛 색온도 — 같은 클래스 조합의 임시 노드로 계산 스타일 확인(현재 시각과 무관하게 결정적)
  const probe = document.createElement('div');
  probe.className = 'world-viewport period-night';
  probe.innerHTML = '<div class="world-period-veil period-night"></div>';
  probe.style.cssText = 'position:fixed;left:-9999px;top:0;width:10px;height:10px;';
  document.body.appendChild(probe);
  const veilBg = getComputedStyle(probe.querySelector('.world-period-veil')).backgroundImage;
  assert.ok(veilBg.includes('radial-gradient') && veilBg.includes('rgba(152, 198, 255'), '밤 베일 = 푸른 달빛 그라데이션');
  assert.ok(veilBg.includes('rgba(16, 34, 88'), '밤 베일 = 차분한 푸른 남색 하늘');
  const sunProbe = document.createElement('div');
  sunProbe.className = 'world-viewport period-sunset';
  sunProbe.innerHTML = '<div class="world-period-veil period-sunset"></div>';
  sunProbe.style.cssText = 'position:fixed;left:-9999px;top:0;width:10px;height:10px;';
  document.body.appendChild(sunProbe);
  const sunBg = getComputedStyle(sunProbe.querySelector('.world-period-veil')).backgroundImage;
  assert.ok(sunBg.includes('rgba(255, 152, 94'), '노을 베일 유지');
  probe.remove(); sunProbe.remove();
});

// ===== 4) 라이브: v131 폴리시 — 소품 라벨 가독성 · 선반/트리/랜드마크 겹침 0 =====
test('v132 라이브 소품 폴리시: 라벨 14px·절대배치 · 빈백 이름표 위쪽 · 모든 이름표 독과 겹침 0(선반은 v134 가마솥 모달로) · 피크닉↔크리스마스트리 0', async () => {
  await closeAnyModal();
  await waitFor(() => document.querySelectorAll('.wm-village-prop').length === 8, 5000);
  await waitFor(() => [...document.querySelectorAll('.wm-village-prop img')].every((im) => im.complete && im.naturalWidth > 0), 9000);
  // v134: 요리 선반은 가마솥 모달 안으로 이동 — 마을 화면에는 상시 선반이 없다
  assert.equal(document.getElementById('dishShelfLayer'), null, 'v134: 마을 하단 상시 선반 제거');
  const dock = rectOf(document.getElementById('bottomNavDock'));
  const xmasEl = document.querySelector('.wm-xmas-spot');
  const xmasRect = xmasEl ? rectOf(xmasEl) : null;
  const landmarkSelectors = ['.wm-house-landmark', '.wm-cauldron-spot', '.wm-boutique-spot', '.wm-arcade-spot', '.wm-board-spot', '.wm-guestbook-spot'];
  for (const p of [...document.querySelectorAll('.wm-village-prop')]) {
    const label = p.querySelector('.wm-village-prop-label');
    const cs = getComputedStyle(label);
    assert.equal(cs.position, 'absolute', p.dataset.prop + ' 라벨 절대배치');
    assert.ok(parseFloat(cs.fontSize) >= 14, p.dataset.prop + ' 라벨 14px+ (' + cs.fontSize + ')');
    const ls = cs.letterSpacing;
    assert.ok(ls === 'normal' || parseFloat(ls) >= 0.1, p.dataset.prop + ' 자간 유지 (' + ls + ')');
    assert.ok(label.textContent.trim().length >= 2, p.dataset.prop + ' 이름표 문구');
    const lr = rectOf(label);
    assert.equal(intersect(lr, dock), 0, p.dataset.prop + ' 이름표 ↔ 하단 독 겹침 0');
    const pr = rectOf(p);
    for (const sel of landmarkSelectors) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const r = rectOf(el);
      const inter = intersect(pr, r);
      const area = Math.min(pr.w * pr.h, r.w * r.h);
      assert.ok(inter < area * 0.18, `${p.dataset.prop} ↔ ${sel} 겹침 미미 (${Math.round(inter)}px²)`);
    }
    if (xmasRect) {
      const inter = intersect(pr, xmasRect);
      assert.ok(inter < (pr.w * pr.h) * 0.05, `${p.dataset.prop} ↔ 크리스마스 트리 겹침 미미 (${Math.round(inter)}px²)`);
    }
  }
  const beanbag = document.querySelector('.wm-village-prop[data-prop="beanbag"]');
  assert.equal(beanbag.classList.contains('label-top'), true, '빈백 label-top');
  const bl = rectOf(beanbag.querySelector('.wm-village-prop-label'));
  const bi = rectOf(beanbag.querySelector('img'));
  assert.ok(bl.b <= bi.t + 2, '빈백 이름표는 그림 위 (' + Math.round(bl.b) + ' ≤ ' + Math.round(bi.t) + ')');
  assert.ok(bl.t >= 0, '빈백 이름표 뷰포트 안');
  // 딸기밭 라벨 폭이 3글자를 담을 만큼 여유 있게(붙어 보이지 않게) — 월드 0.66~0.98배 축소 반영
  const straw = document.querySelector('.wm-village-prop[data-prop="strawberry"] .wm-village-prop-label');
  assert.ok(rectOf(straw).w >= 34, '딸기밭 라벨 폭 여유 (' + Math.round(rectOf(straw).w) + ')');
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');
});

// ===== 5) 라이브: Pixi v132 발광·빛줄기·수면 반사·파티클 =====
test('v132 라이브 Pixi: 밤 발광 4그룹·빛기둥 9·연못/온천 반사·반딧불 코어 · 마법 김/거품/수증기 · visibilitychange 정지', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 12000);
  await closeAnyModal();
  const ws = await import('/js/weatherSky.js');
  const pixi = await import('/js/pixiWorld.js');
  // v137: 실행 시각과 무관하게 '맑음(낮)'을 검증하도록 new Date() 만 14시 KST 로 고정(v118 테스트와 같은 방식)
  //  — 밤·노을 시간대에는 preview 'clear' 가 mood night/sunset 으로 해석돼 pixi weather 'clear' 대기가 타임아웃되던 시간대 의존 제거
  const RealDate = window.Date;
  const dayMs = Date.UTC(2026, 11, 26, 5, 0, 0);
  window.Date = class extends RealDate {
    constructor(...a) { if (a.length === 0) super(dayMs); else super(...a); }
    static now() { return RealDate.now(); }
  };
  const setMode = async (mode) => {
    let s = ws.getWeatherFxState(); let n = 0;
    while (s.mode !== mode && n++ < 14) { ws.cycleWeatherPreview(); s = ws.getWeatherFxState(); }
    return s;
  };
  try {
    // 밤(맑음) → 창문 4 · 회전목마 2 · 가로등 후광 8 · 가마솥 후광 2 · 빛기둥 9 · 반사 · 반딧불 코어
    await setMode('night');
    await waitFor(() => window.__nyangPixi.weather === 'night', 6000);
    await new Promise((r) => setTimeout(r, 450));
    const fx = window.__nyangPixi.fxStats;
    assert.equal(fx.cauldronGlows, 2, 'v129 가마솥 글로우 2 유지');
    assert.equal(fx.bloomGlows, 2, '가마솥 보라 후광 2겹');
    assert.ok(fx.windowsGlows >= 4, '셰어하우스 창문 발광 4 (' + fx.windowsGlows + ')');
    assert.ok(fx.carouselGlows >= 2, '회전목마 조명 (' + fx.carouselGlows + ')');
    assert.ok(fx.lanternGlows >= 8 && fx.lampHaloGlows >= 8, '가로등 글로우+후광 8 (' + fx.lanternGlows + '/' + fx.lampHaloGlows + ')');
    assert.ok(fx.mistPillars >= 9, '빛기둥 9개 (' + fx.mistPillars + ')');
    assert.ok(fx.pondShimmer >= 12, '연못 수면 반사 (' + fx.pondShimmer + ')');
    assert.ok(fx.footbathShimmer >= 3, '온천 수면 반사 (' + fx.footbathShimmer + ')');
    assert.ok(fx.pondGlints >= 4, 'v137: 연못 윤슬 절반 기준 (' + fx.pondGlints + ')');
    assert.ok(fx.fireflyCores >= 4, '반딧불 코어 (' + fx.fireflyCores + ')');
    // 반사·기둥 스프라이트는 전부 fxLayer 가산 혼합(무거운 필터 없음)
    assert.equal(window.__nyangPixi.layers.fx, true, 'fx 레이어 활성');

    // 파티클: 가마솥 보랏빛 김·거품, 온천 수증기
    await waitFor(() => {
      const f = window.__nyangPixi.fxStats;
      return f.magicSteam >= 1 && f.magicBubbles >= 1 && f.onsenSteam >= 1;
    }, 9000);
    const f2 = window.__nyangPixi.fxStats;
    assert.ok(f2.magicSteam >= 1, '가마솥 마법 김 (' + f2.magicSteam + ')');
    assert.ok(f2.magicBubbles >= 1, '가마솥 마법 거품 (' + f2.magicBubbles + ')');
    assert.ok(f2.onsenSteam >= 1, '온천 수증기 (' + f2.onsenSteam + ')');

    // 낮(맑음) → 창문·가로등 후광·가로등 기둥 꺼짐, 가마솥 보라 후광과 회전목마 조명은 은은히 유지
    await setMode('clear');
    await waitFor(() => window.__nyangPixi.weather === 'clear', 6000);
    await new Promise((r) => setTimeout(r, 500));
    const day = window.__nyangPixi.fxStats;
    // 현재 시각(mood)에 따라 랜턴 세기가 달라진다 — 순수 헬퍼로 기대값을 계산해 시간 무관하게 단언
    const moodNow = ws.getWeatherFxState().mood;
    const lanternF = computeLanternFactor(moodNow, 'clear');
    assert.equal(day.bloomGlows, 2, '낮에도 가마솥 보라 후광은 은은히');
    assert.ok(day.carouselGlows >= 1, '회전목마 조명은 낮에도');
    assert.ok(day.pondShimmer >= 12, '낮 연못 반사 유지');
    if (lanternF === 0) {
      assert.equal(day.lanternGlows, 0, '맑은 낮 가로등 꺼짐');
      assert.equal(day.lampHaloGlows, 0, '맑은 낮 가로등 후광 꺼짐');
      assert.equal(day.windowsGlows, 0, '맑은 낮 창문 발광 꺼짐');
      assert.equal(day.mistPillars, 1, '맑은 낮엔 가마솥 빛기둥만');
    } else {
      assert.ok(day.lanternGlows >= 8, '아침·노을·밤엔 가로등 글로우 유지 (' + day.lanternGlows + ')');
      assert.ok(day.windowsGlows >= 4, '아침·노을·밤엔 창문 발광 유지 (' + day.windowsGlows + ')');
    }
    // 파티클 스펙 검증(순수 상수)
    assert.equal(pixi.V132_PARTICLES.onsenSteam, 12, '온천 수증기 풀 12');
    assert.equal(pixi.POND_WATER.x, 1913, '연못 실제 수면 중심 x');

    // 탭 비활성(visibilitychange) → 티커 정지(paused) → 복귀 시 재개
    await new Promise((r) => setTimeout(r, 300));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(window.__nyangPixi.paused, true, '숨김 → 파티클 티커 정지');
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => window.__nyangPixi.paused === false, 4000);
    assert.equal(window.__nyangPixi.paused, false, '복귀 → 재개');
  } finally {
    window.Date = RealDate;
    // 미리보기 → 자동으로 복귀
    let s = ws.getWeatherFxState(); let n = 0;
    while (s.mode !== 'auto' && n++ < 14) { ws.cycleWeatherPreview(); s = ws.getWeatherFxState(); }
  }
});

// ===== 6) 라이브: 실내 불변식 — 방 안 비·눈 0 유지 + 빛줄기는 방 밖으로 새지 않음 =====
test('v132 라이브 실내 불변식: 방 창문 빛줄기는 .wm-room-wrap 안에만 · 비·눈 낙하는 창문 유리 안 그대로', async () => {
  await closeAnyModal();
  const room = document.querySelector('.wm-room-wrap');
  const rr = rectOf(room);
  const shafts = room.querySelector('.room-sunshafts');
  assert.ok(shafts, '방 빛줄기 레이어');
  const sr = rectOf(shafts);
  assert.ok(sr.l >= rr.l - 2 && sr.r <= rr.r + 2 && sr.t >= rr.t - 2 && sr.b <= rr.b + 2, '빛줄기 레이어가 방 사각형 안');
  const fx = document.getElementById('roomWeatherFx');
  for (const sel of ['.wfx-snow', '.wfx-rain']) {
    const layer = fx.querySelector(sel);
    const lr = rectOf(layer);
    const win = room.querySelector('.room-furn-item[data-furn-cat="window"] img.room-furn-png');
    const wr = rectOf(win);
    assert.ok(lr.w <= rr.w * 0.75 && lr.h <= rr.h * 0.75, sel + ' 창문 유리 박스로 제한 유지');
    if (getComputedStyle(layer).display !== 'none' && lr.w > 1) {
      assert.ok(lr.l >= wr.l - 2 && lr.r <= wr.r + 2 && lr.t >= wr.t - 2 && lr.b <= wr.b + 2, sel + ' 레이어가 창문 그림 안');
    }
  }
  // room-sunshafts 는 비·끄기에서 opacity 0 (규칙 확인)
  const css = await (await fetch('./css/styles.css?cb=v132rain')).text();
  assert.ok(css.includes('.weather-fx:not(.fx-off):not(.cond-rain) .room-sunshafts .rs-beam'), '비(cond-rain)·끄기(fx-off)에서 빛줄기 숨김 규칙');
});
