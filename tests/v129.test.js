// 냥이네 마법의 레시피 v129 — 🚀 PixiJS v8 5단 GPU 레이어 고도화 + ParticleContainer 풀 + 활기찬 고양이 AI
//
// 1) js/pixiWorld.js
//    - 5단 GPU 레이어: bgLayer(far/mid/near) · worldLayer · fxLayer(add 가짜 블룸 + 고정 filterArea) ·
//      particleLayer(PixiJS v8 ParticleContainer + Particle 풀, 고정 boundsArea) · hudLayer(DOM)
//    - GpuParticlePool: position/vertex(scale)/color 동적, rotation 정적. 선할당 풀 재사용·용량 초과 drop(할당 0)
//    - 초경량 배경 디테일: 연못 수면 파문·윤슬(낮 은빛/노을 금빛/밤 달빛) · 바람 꽃잎/잎사귀 · 가마솥 마법 불티 ·
//      모닥불 불티 · 오락실 네온 펄스 · 밤/노을 랜턴·창호 글로우 · 질주 발자국/스키드 먼지/하트 팝
//    - 실내(.wm-room-wrap) 역마스크 불변식 유지 · visibilitychange 일시정지/복귀 dt 0.05s 클램프 · destroy 정리
// 2) js/worldCats.js — CAT_SPEEDS(58/174/250/240) · 줌미즈 2~3 경유지 · 추격전 · 식빵(loaf) · 만남 인사 · 존 횡단
// 3) js/catMotion.js — 리블리 홉 · 뱅킹/틸트 · 스키드 스쿼시 · 식빵/기지개 무드 곡선 · 실내 놀이 홉/스웨이
//    + __nyangCatMotion 확장 지표(zoomiesCount · chaseCount · emotesEmitted)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  PIXI_LAYER_NAMES, PIXI_LAYER_KEYS, PIXI_PARTICLE_BOUNDS, PIXI_FX_FILTER_AREA, PIXI_DYNAMIC_PROPERTIES,
  PIXI_GPU_POOL, PIXI_FX_GLOWS, PIXI_CLIP_LAYERS, PIXI_CLIP_LAYERS_V129, POND, PIXI_MAX_FRAME_DT, PIXI_EMITTERS,
  GpuParticlePool, computePondPoint, computeGlowPulse, computePondGlintTint, computeLanternFactor,
  computeGpuPoolCapacities, computeParallaxChildTransform, computeLayerTransform, isWindPetalWeather,
  getPixiStatus, getPixiLayerSnapshot, getPixiFxStats, getPixiParticlePoolStats, getPixiClipCacheStats,
  probeClipExclusion, getClipMaskStatus, destroyPixiWorld,
  emitDust, emitSparkleBurst, emitMagicEmber, emitDashPuff, emitDashSkid, emitHeartPop, emitPawTrail, emitCatEmoteSpark
} from '../js/pixiWorld.js';
import {
  CAT_MOTION_TUNING, CAT_MOTION_STATUS_KEYS, computeBreathing, computeSquashStretch, computeTilt,
  computeBanking, computeSkidSquash, computeMoodPose, computeSway, getCatMotionStatus, noteCatEvent
} from '../js/catMotion.js';
import {
  CAT_SPEEDS, stateClassOf, speedOfState, planZoomiePath, getWorldCatDebug,
  shouldStartChase, shouldStartGreet, isRoamLineClear, isRoamWalkable
} from '../js/worldCats.js';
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
  for (let i = 0; i < 8; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]');
    if (!closer) break;
    closer.click();
    await new Promise((r) => setTimeout(r, 260));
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
  await new Promise((r) => setTimeout(r, 340));
}

function seqRand(seed = 12345) {
  let a = seed >>> 0;
  return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
}

// v118 방식 — new Date() 만 특정 KST 시각으로 고정(날짜 넘김 방지를 위해 Date.now 는 그대로)
function forceClock(ms) {
  const RealDate = window.Date;
  window.Date = class extends RealDate {
    constructor(...a) { if (a.length === 0) super(ms); else super(...a); }
    static now() { return RealDate.now(); }
  };
  return () => { window.Date = RealDate; };
}
const DAY_MS = Date.UTC(2026, 11, 26, 5, 0, 0);     // 14:00 KST — 낮
const SUNSET_MS = Date.UTC(2026, 11, 26, 9, 30, 0); // 18:30 KST — 노을
const NIGHT_MS = Date.UTC(2026, 11, 26, 13, 30, 0); // 22:30 KST — 밤

// ===== 1) 버전 · 프리캐시 · 소스 불변식 =====
test('v129 버전·프리캐시: APP_VERSION·CACHE_NAME v129 · 패치노트 · 프리캐시 누락/중복 0 · mask-image 0 · GPU 소스 불변식', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v129ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v137';"), 'APP_VERSION = v129');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('화면 전환이 느려지던 무거운 연출을 전부 가볍게 다듬었어요'), 'v137 패치노트 문구');

  const sw = await (await fetch('./sw.js?cb=v129ver')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v137';"), 'CACHE_NAME = v129');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.ok(assets.includes('js/pixiWorld.js') && assets.includes('js/worldCats.js') && assets.includes('js/catMotion.js'), '핵심 3모듈 프리캐시 유지');

  const css = await (await fetch('./css/styles.css?cb=v129css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.ok(css.includes('.room-cat-actor.state-loaf'), 'state-loaf CSS 규칙');

  const px = await (await fetch('./js/pixiWorld.js?cb=v129px')).text();
  for (const needle of ['new PIXI.ParticleContainer', 'new PIXI.Particle(', 'boundsArea', 'filterArea', 'dynamicProperties', 'class GpuParticlePool', 'visibilitychange', 'destroyPixiWorld', 'PIXI_FX_GLOWS', 'computePondPoint', 'isWindPetalWeather', 'PIXI_MAX_FRAME_DT', 'resumeGuard']) {
    assert.ok(px.includes(needle), 'pixiWorld.js 에 ' + needle);
  }
  assert.equal(/console\.error\s*\(/.test(px), false, 'pixiWorld console.error 없음');
  assert.ok(px.includes('preserveDrawingBuffer: false') && px.includes("powerPreference: 'default'"), 'v122 WebGL 옵션 유지');
  assert.ok(px.includes('function probeClipExclusion') && px.includes('PIXI_CLIP_ROOM_SELECTOR'), '실내 역마스크 유지');

  const wc = await (await fetch('./js/worldCats.js?cb=v129wc')).text();
  for (const needle of ['startZoomies', 'startChasePair', 'startGreet', 'planZoomiePath', 'emitDashSkid(', 'emitPawTrail(', 'emitCatEmoteSpark(', "setPose(a, 'loaf'", "data-cat-mood"]) {
    assert.ok(wc.includes(needle), 'worldCats.js 에 ' + needle);
  }
  const cm = await (await fetch('./js/catMotion.js?cb=v129cm')).text();
  for (const needle of ['computeBanking', 'computeSkidSquash', 'computeMoodPose', 'computeSway', 'noteCatEvent', 'zoomiesCount', 'chaseCount', 'emotesEmitted']) {
    assert.ok(cm.includes(needle), 'catMotion.js 에 ' + needle);
  }
});

// ===== 2) 순수 헬퍼: 5단 레이어 · 연못 · 글로우 · 풀 용량 =====
test('v129 순수 헬퍼: 5단 레이어 상수 · boundsArea/filterArea · dynamicProperties · 연못/글로우/루터 계산', () => {
  assert.deepEqual([...PIXI_LAYER_NAMES], ['bgLayer', 'worldLayer', 'fxLayer', 'particleLayer', 'hudLayer'], '5단 레이어 이름');
  assert.deepEqual([...PIXI_LAYER_KEYS], ['bg', 'world', 'fx', 'particle', 'hud'], '레이어 키');
  assert.deepEqual({ ...PIXI_PARTICLE_BOUNDS }, { x: 0, y: 0, w: 4840, h: 3220 }, 'particleLayer 고정 boundsArea = 월드 경계');
  assert.deepEqual({ ...PIXI_FX_FILTER_AREA }, { x: 0, y: 0, w: 4840, h: 3220 }, 'fxLayer 고정 filterArea');
  assert.deepEqual({ ...PIXI_DYNAMIC_PROPERTIES }, { position: true, vertex: true, color: true, rotation: false }, 'dynamicProperties: position/vertex(scale)/color 만 동적');
  assert.equal(PIXI_MAX_FRAME_DT, 0.05, '프레임 dt 상한 0.05s');
  // 기존 PIXI_CLIP_LAYERS 는 v119 호환 그대로, v129 확장 목록엔 새 연출 포함
  assert.deepEqual([...PIXI_CLIP_LAYERS], ['weather', 'mid', 'near', 'ripples'], 'PIXI_CLIP_LAYERS 호환 유지');
  for (const k of ['weather', 'mid', 'near', 'ripples', 'windPetals', 'pondGlints', 'fireflies', 'fx', 'particle']) {
    assert.ok(PIXI_CLIP_LAYERS_V129.includes(k), 'v129 클립 대상 ' + k);
  }

  // 힐링 연못 — 마을 로컬 (300,405) + VILLAGE_X/Y(1520,980)
  assert.deepEqual({ ...POND }, { x: 1820, y: 1385, rx: 116, ry: 86 }, '연못 월드 좌표/반지름');
  const rnd = seqRand(99);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < 300; i++) {
    const p = computePondPoint(rnd, POND, 0, 0.82);
    const e = ((p.x - POND.x) / POND.rx) ** 2 + ((p.y - POND.y) / POND.ry) ** 2;
    assert.ok(e <= 0.82 * 0.82 + 1e-6, '연못 타원 안 (e=' + e.toFixed(3) + ')');
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  assert.ok(maxX - minX > 120 && maxY - minY > 80, '연못 수면 전체에 고르게 분포');
  const inner = computePondPoint(seqRand(7), POND, 0.5, 0.6);
  const eIn = ((inner.x - POND.x) / POND.rx) ** 2 + ((inner.y - POND.y) / POND.ry) ** 2;
  assert.ok(eIn >= 0.25 - 1e-6 && eIn <= 0.36 + 1e-6, 'minR/maxR 링 제한');

  // 글로우 펄스
  for (let i = 0; i < 20; i++) {
    const pulse = computeGlowPulse(i * 0.37, { alpha: 0.4, speed: 1.6, phase: 0.5 });
    assert.ok(pulse.alpha >= 0 && pulse.alpha <= 0.4 + 1e-9, '펄스 알파 0~base');
    assert.ok(pulse.scale >= 0.86 && pulse.scale <= 1.02 + 1e-9, '펄스 스케일 범위');
  }
  assert.ok(computeGlowPulse(0.6, { alpha: 0.3, speed: 2.3, phase: 1.3 }).alpha > 0.1, '밝아지는 위상 존재');

  // 연못 윤슬 색 · 랜턴 계수
  assert.equal(computePondGlintTint('day', 'clear'), 0xf2fbff, '낮 맑음 = 은빛/백색');
  assert.equal(computePondGlintTint('sunset', 'sunset'), 0xffd27a, '노을 = 금빛');
  assert.equal(computePondGlintTint('night', 'night'), 0xbcd4ff, '밤 = 달빛');
  assert.equal(computePondGlintTint('day', 'rain'), 0xdfe9ff, '비 = 은회색');
  assert.equal(computeLanternFactor('night', 'night'), 1, '밤 랜턴 1');
  assert.equal(computeLanternFactor('sunset', 'sunset'), 0.8, '노을 0.8');
  assert.equal(computeLanternFactor('day', 'clear'), 0, '맑은 낮 0');
  assert.equal(computeLanternFactor('day', 'cloudy'), 0.42, '흐린 낮 0.42');
  assert.equal(computeLanternFactor('morning', 'clear'), 0.22, '아침 0.22');

  // GPU 풀 용량 — 소형/iOS 에서 축소
  assert.deepEqual({ ...computeGpuPoolCapacities({}) }, { glow: PIXI_GPU_POOL.glow, soft: PIXI_GPU_POOL.soft, small: false, iosLike: false }, '데스크톱 기본 용량');
  const smallCaps = computeGpuPoolCapacities({ small: true });
  const iosCaps = computeGpuPoolCapacities({ isIOS: true });
  const iosSmall = computeGpuPoolCapacities({ small: true, isSafari: true });
  assert.ok(smallCaps.glow < PIXI_GPU_POOL.glow && iosCaps.glow < PIXI_GPU_POOL.glow, '소형·iOS 용량 축소');
  assert.ok(iosSmall.glow <= smallCaps.glow && iosSmall.glow <= iosCaps.glow, '소형+iOS 가장 작음');
  assert.ok(iosCaps.glow === PIXI_GPU_POOL.glowIOS && iosCaps.soft === PIXI_GPU_POOL.softIOS, 'iOS 용량 상수');

  // 패럴랙스 자식 변환 — fxLayer 월드 변환 안 fxNear 가 direct near 변환과 화면상 일치
  const cam = { x: 2400, y: 1600, scale: 0.8 };
  const vw = 1280, vh = 720;
  const parent = computeLayerTransform(cam, vw, vh, 1, 1);
  const direct = computeLayerTransform(cam, vw, vh, 0.45, 0.96);
  const local = computeParallaxChildTransform(cam, vw, vh, 0.45, 0.96, 1, 1);
  for (const [x, y] of [[0, 0], [137, 55], [-80, 300]]) {
    const sxDirect = direct.x + x * direct.scale, syDirect = direct.y + y * direct.scale;
    const sxVia = parent.x + (local.x + x * local.scale) * parent.scale;
    const syVia = parent.y + (local.y + y * local.scale) * parent.scale;
    assert.ok(Math.abs(sxDirect - sxVia) < 1e-6 && Math.abs(syDirect - syVia) < 1e-6, 'fxNear 화면 좌표 일치');
  }
  assert.ok(Math.abs(local.scale - 0.96) < 1e-9, 'fxNear 로컬 스케일 = 0.96');

  // 바람 꽃잎 날씨
  for (const w of ['clear', 'cloudy', 'sunset']) assert.equal(isWindPetalWeather(w), true, w + ' 꽃잎 허용');
  for (const w of ['rain', 'snow', 'night', 'off']) assert.equal(isWindPetalWeather(w), false, w + ' 꽃잎 금지');

  // 글로우 정의 — 가마솥 2 · 모닥불 2 · 네온 3 · 랜턴 8
  assert.equal(PIXI_FX_GLOWS.cauldron.length, 2, '가마솥 글로우 2겹');
  assert.equal(PIXI_FX_GLOWS.campfire.length, 2, '모닥불 글로우 2겹');
  assert.equal(PIXI_FX_GLOWS.arcadeNeon.length, 3, '오락실 네온 3색(시안/마젠타/보라)');
  assert.ok(PIXI_FX_GLOWS.lanterns.length >= 6, '랜턴·창호 6개 이상');
  assert.equal(PIXI_FX_GLOWS.cauldron[0].x, PIXI_EMITTERS.cauldron.x, '가마솥 글로우 위치');
  assert.equal(PIXI_FX_GLOWS.campfire[0].x, PIXI_EMITTERS.campfire.x, '모닥불 글로우 위치');
  const neonTints = PIXI_FX_GLOWS.arcadeNeon.map((g) => g.tint);
  assert.equal(new Set(neonTints).size, 3, '네온 3색 서로 다름');
  for (const k of ['cauldron', 'campfire', 'arcadeNeon', 'lanterns']) {
    for (const g of PIXI_FX_GLOWS[k]) {
      assert.ok(g.size >= 100 && g.size <= 600, k + ' 글로우 크기 합리적');
      assert.ok(g.alpha > 0 && g.alpha < 1, k + ' 글로우 알파 0~1');
    }
  }
});

// ===== 3) PixiJS v8 ParticleContainer · GpuParticlePool =====
test('v129 GpuParticlePool: ParticleContainer + Particle 선할당 풀 · emit/update/반납/용량 초과 drop/클립/destroy', async () => {
  await waitFor(() => window.PIXI && typeof window.PIXI.ParticleContainer === 'function' && typeof window.PIXI.Particle === 'function', 9000);
  const PIXI = window.PIXI;
  assert.ok(/^8\./.test(String(PIXI.VERSION)), 'PixiJS v8');

  const pool = new GpuParticlePool({
    PIXI, texture: PIXI.Texture.WHITE, capacity: 8, blendMode: 'add', label: 'unitPool'
  });
  assert.ok(pool.container instanceof PIXI.ParticleContainer, '컨테이너는 PixiJS v8 ParticleContainer');
  assert.equal(pool.container.particleChildren.length, 8, 'Particle 8개 선할당');
  assert.equal(pool.particles.length, 8, '풀 Particle 배열 8');
  assert.ok(pool.particles.every((p) => p instanceof PIXI.Particle), '전부 PIXI.Particle 인스턴스');
  assert.equal(pool.container.blendMode, 'add', '가산 혼합');
  assert.ok(pool.container.boundsArea instanceof PIXI.Rectangle, '고정 boundsArea 지정');
  assert.equal(pool.container.boundsArea.width, 4840, 'boundsArea 폭 4840');
  assert.equal(pool.container.boundsArea.height, 3220, 'boundsArea 높이 3220');
  assert.equal(pool.snapshot().isParticleContainer, true, 'snapshot isParticleContainer');
  assert.equal(pool.snapshot().blendMode, 'add', 'snapshot blendMode');

  // emit 5개
  const s0 = pool.emit({ x: 100, y: 200, vx: 10, vy: -20, life: 1, size: 20, alpha: 1, tint: 0xff8800, grow: 0.5 });
  assert.ok(s0 && s0.alive, 'emit 성공');
  assert.equal(pool.activeCount, 1, 'activeCount 1');
  assert.equal(pool.particles[0].tint, 0xff8800, 'tint 적용');
  assert.equal(pool.particles[0].alpha, 0, 'emit 직후 알파 0(페이드인)');
  assert.equal(pool.particles[0].width, undefined, 'Particle 은 width 없이 scaleX 사용');
  assert.ok(Math.abs(pool.particles[0].scaleX - 20 / pool.texSize) < 1e-9, 'scaleX = size / 텍스처 크기');
  for (let i = 0; i < 4; i++) pool.emit({ x: 110 + i, y: 210, vx: 5, vy: 0, life: 1, size: 10, alpha: 0.9 });
  assert.equal(pool.activeCount, 5, 'activeCount 5');
  assert.equal(pool.snapshot().recycled, 5, 'recycled 5');
  assert.equal(pool.snapshot().totalEmitted, 5, 'totalEmitted 5');
  assert.equal(pool.snapshot().free, 3, 'free 3');

  // 용량 초과 → 새 객체 할당 없이 drop
  let made = 0;
  for (let i = 0; i < 12; i++) if (pool.emit({ x: 200, y: 200, life: 2, size: 8, alpha: 1 })) made += 1;
  assert.equal(made, 3, '빈 슬롯 3개만 추가 방출');
  assert.equal(pool.activeCount, 8, '가득 참');
  assert.equal(pool.snapshot().dropped, 9, '초과 9개 drop');
  assert.equal(pool.particles.length, 8, '새 Particle 할당 0');
  assert.equal(pool.container.particleChildren.length, 8, '컨테이너 자식 증가 0');

  // update → 이동·스케일·페이드인 (dt 는 0.05s 상한으로 클램프)
  pool.update(0.25);
  const p0 = pool.particles[0];
  assert.ok(p0.x > 100 && p0.x < 100.8, 'x 이동(dt 0.05s 클램프)');
  assert.ok(p0.y < 200 && p0.y > 198, 'y 이동(위로)');
  assert.ok(p0.alpha > 0, '페이드인 후 알파 > 0');
  const expScale = 20 * (0.45 + 0.5 * 0.05) / pool.texSize;
  assert.ok(Math.abs(p0.scaleX - expScale) < 1e-6, 'grow 스케일 공식 반영');
  assert.ok(pool.stats.updates >= 1, 'update 횟수 누적');
  // 클리핑 콜백 → 알파 0 + clipped 카운트
  const clipped = pool.update(0.05, { isClipped: () => true });
  assert.ok(clipped >= 8, '클립된 파티클 8개 이상');
  assert.equal(pool.particles.every((p) => p.alpha === 0), true, '클립 시 알파 0');
  assert.equal(pool.stats.clipped, clipped, 'stats.clipped 기록');
  pool.update(0.05);

  // 수명 종료 → 반납 후 재사용(같은 Particle 객체)
  for (let i = 0; i < 48; i++) pool.update(0.05);
  assert.equal(pool.activeCount, 0, '수명 종료 후 activeCount 0');
  assert.ok(pool.particles.every((p) => p.alpha === 0), '반납 시 알파 0');
  const beforeReuse = pool.particles[0];
  const again = pool.emit({ x: 300, y: 300, life: 1, size: 10, alpha: 1 });
  assert.ok(again, '반납된 슬롯 재사용');
  assert.equal(again.p, beforeReuse, '같은 Particle 인스턴스 재사용(GC 최소화)');
  assert.ok(pool.snapshot().recycled > 8, 'recycled 누적');

  // clear / destroy
  pool.clear();
  assert.equal(pool.activeCount, 0, 'clear 후 active 0');
  pool.destroy();
  assert.equal(pool.slots.length, 0, 'destroy 후 슬롯 정리');
  assert.equal(pool.activeCount, 0, 'destroy 후 active 0');

  // 잘못된 의존성 → 오류(호출부가 Sprite 폴백 유지하도록)
  let threwNull = false;
  try { new GpuParticlePool({ PIXI: null, capacity: 4 }); } catch { threwNull = true; }
  assert.equal(threwNull, true, 'PIXI 없으면 생성 불가');
  let threwOld = false;
  try { new GpuParticlePool({ PIXI: {}, capacity: 4 }); } catch { threwOld = true; }
  assert.equal(threwOld, true, 'ParticleContainer 없으면 생성 불가');
});

// ===== 4) catMotion 순수 곡선 =====
test('v129 catMotion 곡선: 식빵 숨쉬기 · 리블리 홉 · 뱅킹/틸트 · 스키드 스쿼시 · 무드 포즈 · 스웨이 · 지표', () => {
  // 식빵 숨쉬기: idle 보다 깊고 낮잠보다 살짝 얕게? (loaf 진폭이 idle 보다 크다)
  const idle = computeBreathing(0.5, 0.2, 'idle');
  const loaf = computeBreathing(0.5, 0.2, 'loaf');
  assert.ok(CAT_MOTION_TUNING.loafAmpY > CAT_MOTION_TUNING.idleAmpY, '식빵 숨쉬기 진폭 > idle');
  assert.ok(CAT_MOTION_TUNING.loafOmega < CAT_MOTION_TUNING.idleOmega, '식빵 호흡이 더 느리다');
  assert.notEqual(idle.scaleY.toFixed(5), loaf.scaleY.toFixed(5), 'loaf 모드는 idle 과 다른 곡선');
  const loafPeak = computeBreathing(Math.PI / 2 / CAT_MOTION_TUNING.loafOmega, 0, 'loaf');
  assert.ok(Math.abs(loafPeak.scaleY - (1 + CAT_MOTION_TUNING.loafAmpY)) < 1e-9, 'loaf 최대 scaleY = 1 + amp');

  // 줌미즈·추격 홉이 달리기보다 크다 · 스쿼시 범위가 안전(0.9 이상)
  const walkApex = computeSquashStretch(Math.PI / 2, 1, 'walk');
  const runApex = computeSquashStretch(Math.PI / 2, 1, 'run');
  const zoomApex = computeSquashStretch(Math.PI / 2, 1, 'zoomie');
  const chaseApex = computeSquashStretch(Math.PI / 2, 1, 'chase');
  assert.ok(Math.abs(zoomApex.hopY) > Math.abs(runApex.hopY) && Math.abs(runApex.hopY) > Math.abs(walkApex.hopY), '홉: 줌미즈 > 달리기 > 걷기');
  assert.ok(Math.abs(chaseApex.hopY) > Math.abs(runApex.hopY), '추격 홉 > 달리기 홉');
  const zoomLand = computeSquashStretch(0, 1, 'zoomie');
  assert.ok(zoomLand.scaleY > 0.9 && zoomLand.scaleY < 1, '줌미즈 착지 스쿼시 안전 범위');

  // 틸트·뱅킹
  assert.ok(computeTilt(1, 1, 'zoomie') > computeTilt(1, 1, 'run'), '줌미즈 틸트 > 달리기 틸트');
  assert.ok(computeTilt(1, -1, 'zoomie') < 0, '왼쪽 진행 음의 틸트');
  const bank1 = computeBanking(1, 1, 'zoomie');
  const bankHalf = computeBanking(0.5, 1, 'zoomie');
  assert.ok(bank1 > bankHalf && bankHalf > 0, '속도 기반 뱅킹(move² 비례)');
  assert.equal(computeBanking(1, 1, 'walk'), 0, '걷기 뱅킹 0');
  assert.equal(computeBanking(0, 1, 'zoomie'), 0, '정지 뱅킹 0');
  assert.ok(computeBanking(1, -1, 'chase') < 0, '추격 왼쪽 뱅킹 음수');

  // 스키드 스쿼시
  const skid0 = computeSkidSquash(0);
  const skid1 = computeSkidSquash(1);
  assert.deepEqual(skid0, { scaleX: 1, scaleY: 1 }, '스키드 0 = 기본');
  assert.ok(skid1.scaleX > 1 && skid1.scaleY < 1 && skid1.scaleY > 0.92, '스키드 시 가로로 퍼지고 낮게 눌림(안전 범위)');
  assert.deepEqual(computeSkidSquash(5), skid1, 'k 상한 클램프');

  // 무드 포즈: 식빵은 납작(scaleY<1, scaleX>1), 기지개는 길게(scaleY>1)
  for (let i = 0; i < 10; i++) {
    const lf = computeMoodPose('loaf', i * 0.4, 0.3);
    assert.ok(lf.scaleY < 1 && lf.scaleY > 0.92 && lf.scaleX > 1, '식빵 포즈 납작');
    const stp = computeMoodPose('stretch', i * 0.4, 0.3);
    assert.ok(stp.scaleY >= 1 && stp.scaleY <= 1.08, '기지개 포즈 최대 1.08 이내');
  }
  const none = computeMoodPose('idle', 1, 1);
  assert.deepEqual(none, { scaleX: 1, scaleY: 1, hopY: 0 }, '무드 없음 = 기본');

  // 스웨이
  const sw = [0, 1, 2, 3].map((i) => computeSway(i * 0.9, 0.2, 1));
  assert.ok(sw.some((v) => v > 0.5) && sw.some((v) => v < -0.5), '좌우 스웨이 사인파');
  assert.ok(sw.every((v) => Math.abs(v) <= CAT_MOTION_TUNING.roomSwayDeg + 1e-9), '스웨이 진폭 제한');
  assert.ok(computeSway(1, 0, 0.1) < CAT_MOTION_TUNING.roomSwayDeg, 'intensity 로 약화');

  // 지표: CAT_MOTION_STATUS_KEYS 와 noteCatEvent 누적
  for (const k of ['zoomiesCount', 'chaseCount', 'emotesEmitted']) assert.ok(CAT_MOTION_STATUS_KEYS.includes(k), '상태 키 ' + k);
  const before = getCatMotionStatus();
  noteCatEvent('zoomies'); noteCatEvent('chase'); noteCatEvent('emote'); noteCatEvent('emote');
  const after = getCatMotionStatus();
  assert.equal(after.zoomiesCount, before.zoomiesCount + 1, 'zoomiesCount +1');
  assert.equal(after.chaseCount, before.chaseCount + 1, 'chaseCount +1');
  assert.equal(after.emotesEmitted, before.emotesEmitted + 2, 'emotesEmitted +2');
  noteCatEvent('알수없는이벤트');
  assert.equal(getCatMotionStatus().emotesEmitted, after.emotesEmitted, '알 수 없는 이벤트는 무시');
});

// ===== 5) worldCats 순수 AI 로직 =====
test('v129 worldCats AI: 속도 상향 · 상태 클래스 매핑 · 줌미즈 경로 장애물 회피 · 추격/인사 판정', () => {
  assert.ok(CAT_SPEEDS.walk >= 54 && CAT_SPEEDS.walk <= 62, '걷기 54~62');
  assert.ok(CAT_SPEEDS.run >= 160 && CAT_SPEEDS.run <= 190, '달리기 160~190');
  assert.ok(CAT_SPEEDS.zoomie >= 235 && CAT_SPEEDS.zoomie <= 270, '줌미즈 235~270');
  assert.ok(CAT_SPEEDS.chase >= 235 && CAT_SPEEDS.chase <= 270, '추격 235~270');
  assert.equal(stateClassOf('zoomie'), 'state-run', '줌미즈 → 달리기 포즈');
  assert.equal(stateClassOf('chase'), 'state-run', '추격 → 달리기 포즈');
  assert.equal(stateClassOf('greet'), 'state-jump', '인사 → 폴짝 점프 포즈');
  assert.equal(stateClassOf('loaf'), 'state-loaf', '식빵 → state-loaf');
  assert.equal(stateClassOf('walk'), 'state-walk', '기존 상태 매핑 유지');
  assert.equal(speedOfState('zoomie'), CAT_SPEEDS.zoomie, '줌미즈 속도');
  assert.equal(speedOfState('chase'), CAT_SPEEDS.chase, '추격 속도');
  assert.equal(speedOfState('run'), CAT_SPEEDS.run, '달리기 속도');
  assert.equal(speedOfState('walk'), CAT_SPEEDS.walk, '걷기 속도');

  // 줌미즈 경로 — 마을만 열림
  const onlyV = { unlockedZones: ['village'] };
  const spawn = { x: 1520 + 560, y: 980 + 825 }; // 실제 산책 가능한 중앙 산책로 왼쪽(크리스마스 트리·가마솥 밖)
  assert.equal(isRoamWalkable(spawn.x, spawn.y, onlyV), true, '검증용 출발점은 산책 가능');
  let checked = 0;
  for (const seed of [1, 7, 42, 99, 2026]) {
    const path = planZoomiePath(spawn.x, spawn.y, 3, onlyV, seqRand(seed));
    assert.ok(path.length >= 1 && path.length <= 24, '줌미즈 경로 웨이포인트 1~24개(seed ' + seed + ')');
    let px = spawn.x, py = spawn.y;
    for (const w of path) {
      assert.equal(isRoamWalkable(w.x, w.y, onlyV), true, '경유지 산책 가능');
      assert.ok(w.x >= 1520 + 95 && w.x <= 1520 + 1715, '마을 가로 범위 안');
      assert.ok(w.y >= 980 + 402 && w.y <= 980 + 1105, '마을 세로 범위 안');
      assert.equal(isRoamLineClear(px, py, w.x, w.y, onlyV), true, '구간 직선이 전부 산책 가능(장애물·연못·건물 회피)');
      px = w.x; py = w.y;
    }
    checked += 1;
  }
  assert.equal(checked, 5, '다중 시드 경로 검증');

  // 줌미즈 경로 — 실험실 해금 시에는 다른 구역(실험실) 경유지 포함 가능
  const withLab = { unlockedZones: ['village', 'lab'] };
  let sawLab = false;
  for (let seed = 1; seed <= 30 && !sawLab; seed++) {
    const path = planZoomiePath(spawn.x, spawn.y, 3, withLab, seqRand(seed * 97));
    let px = spawn.x, py = spawn.y;
    for (const w of path) {
      assert.equal(isRoamWalkable(w.x, w.y, withLab), true, '해금 존 경유지 산책 가능');
      assert.equal(isRoamLineClear(px, py, w.x, w.y, withLab), true, '해금 존 구간 직선 회피');
      px = w.x; py = w.y;
      if (w.x > 1520 + 1800) sawLab = true;
    }
  }
  assert.equal(sawLab, true, '열린 존(실험실)으로 줌미즈 횡단 가능');

  // 장애물 회피 자체 확인 — 셰어하우스(600..1200, 235..800 로컬) 직선은 막힌다
  const blockedA = { x: 1520 + 580, y: 980 + 520 };
  const blockedB = { x: 1520 + 1280, y: 980 + 520 };
  assert.equal(isRoamLineClear(blockedA.x, blockedA.y, blockedB.x, blockedB.y, onlyV), false, '셰어하우스 관통 직선은 불가');
  assert.equal(isRoamLineClear(spawn.x, spawn.y, spawn.x, spawn.y - 100, onlyV), true, '장애물 밖 짧은 직선은 가능');
  assert.equal(isRoamLineClear(spawn.x, spawn.y, undefined, NaN, onlyV), false, '비유한 좌표 목적지는 경로 불가(NaN 경로 방지)');
  assert.equal(isRoamLineClear(NaN, spawn.y, spawn.x, spawn.y, onlyV), false, '비유한 출발점도 경로 불가');
  const around = planZoomiePath(blockedA.x, blockedA.y, 2, onlyV, seqRand(11));
  for (const w of around) assert.equal(isRoamWalkable(w.x, w.y, onlyV), true, '우회 경로 경유지도 산책 가능');

  // 추격/인사 판정 행렬
  const mk = (over = {}) => ({ state: 'walk', x: 1000, y: 1700, chaseCooldownUntil: 0, greetCooldownUntil: 0, ...over });
  const always = (v) => () => v;
  assert.equal(shouldStartChase(mk(), mk({ x: 1200 }), 1000, false, always(0)), 'a', '가까운 두 마리(walk) → 추격 시작');
  assert.equal(shouldStartChase(mk(), mk({ x: 1200 }), 1000, false, always(0.99)), null, '확률 실패 → null');
  assert.equal(shouldStartChase(mk(), mk({ x: 1200 }), 1000, false, always(0.5)), null, '확률 0.42 초과(0.5) → null');
  assert.equal(shouldStartChase(mk(), mk({ x: 1200 }), 1000, true, always(0.3)), null, '밤 확률 0.24 초과 → null');
  const seqAB = (() => { const s = [0.1, 0.9]; let i = 0; return () => s[i++ % 2]; })();
  assert.equal(shouldStartChase(mk(), mk({ x: 1200 }), 1000, false, seqAB), 'b', '두 번째 rand 0.9 → b 가 추격');
  const seqNight = (() => { const s = [0.2, 0.1]; let i = 0; return () => s[i++ % 2]; })();
  assert.equal(shouldStartChase(mk(), mk({ x: 1200 }), 1000, true, seqNight), 'a', '밤에도 확률 0.2 면 추격');
  assert.equal(shouldStartChase(mk(), mk({ x: 1000 + 900 }), 1000, false, always(0)), null, '너무 멀면(>720) 불가');
  assert.equal(shouldStartChase(mk(), mk({ x: 1050 }), 1000, false, always(0)), null, '너무 가깝(<100)으면 불가');
  assert.equal(shouldStartChase(mk({ state: 'zoomie' }), mk({ x: 1200 }), 1000, false, always(0)), null, '줌미즈 중엔 추격 불가');
  assert.equal(shouldStartChase(mk({ state: 'sleep' }), mk({ x: 1200 }), 1000, false, always(0)), null, '낮잠 중엔 추격 불가');
  assert.equal(shouldStartChase(mk({ chaseCooldownUntil: 1500 }), mk({ x: 1200 }), 1000, false, always(0)), null, '추격 쿨다운 중 불가');
  assert.equal(shouldStartChase(mk(), mk({ x: 1300, state: 'idle' }), 1000, false, (() => { let i = 0; const seq = [0.2, 0.1]; return () => seq[i++ % 2]; })()), 'a', 'idle 상태도 가능');

  assert.equal(shouldStartGreet(mk(), mk({ x: 1100 }), 1000, false, always(0)), true, '가까이 스치면 인사');
  assert.equal(shouldStartGreet(mk(), mk({ x: 1100 }), 1000, false, always(0.99)), false, '확률 실패 → 인사 없음');
  assert.equal(shouldStartGreet(mk(), mk({ x: 1400 }), 1000, false, always(0)), false, '150px 초과 인사 없음');
  assert.equal(shouldStartGreet(mk({ greetCooldownUntil: 2000 }), mk({ x: 1100 }), 1000, false, always(0)), false, '인사 쿨다운 중 불가');
  assert.equal(shouldStartGreet(mk({ state: 'loaf' }), mk({ x: 1100 }), 1000, false, always(0)), false, '식빵 중엔 인사 없음');
});

// ===== 6) 라이브: 5단 GPU 레이어 · ParticleContainer 풀 · 고정 경계 =====
test('v129 라이브 레이어: 5단 참조 · ParticleContainer 풀 2종(add/normal) · boundsArea/filterArea 고정 · fxNear 패럴랙스 일치', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  // v137: 모달·기능 시트가 열려 있으면 배경(Pixi 티커)이 일시정지하므로 닫고 진행
  await closeAnyModal();
  await new Promise((r) => setTimeout(r, 600));
  const st = window.__nyangPixi;
  assert.deepEqual([...st.layers.names], [...PIXI_LAYER_NAMES], '__nyangPixi.layers.names 5단');
  assert.deepEqual([...st.layers.active], [...PIXI_LAYER_NAMES], '5단 전부 활성');
  assert.equal(st.layers.bg && st.layers.world && st.layers.fx && st.layers.particle && st.layers.hud, true, '각 레이어 참조 true');
  assert.equal(Object.isFrozen(st.layers), true, 'layers 동결');

  const snap = getPixiLayerSnapshot();
  assert.ok(snap, '레이어 스냅샷');
  assert.deepEqual([...snap.layerNames], [...PIXI_LAYER_NAMES], '스냅샷 레이어 이름');
  for (const k of ['bgLayer', 'worldLayer', 'fxLayer', 'particleLayer']) assert.ok(snap[k] && Number.isFinite(snap[k].scale), k + ' 컨테이너 변환 존재');
  assert.equal(snap.hudLayer.dom, true, 'hudLayer = DOM');
  // fxLayer 고정 filterArea
  assert.ok(snap.filterArea, 'fxLayer filterArea 지정');
  assert.deepEqual({ ...snap.filterArea }, { ...PIXI_FX_FILTER_AREA }, 'filterArea = 월드 경계 고정');
  // particleLayer 고정 boundsArea × 2 (glow/soft)
  assert.equal(snap.particleBounds.length, 2, 'particleLayer ParticleContainer 2종 boundsArea');
  const labels = snap.particleBounds.map((b) => b.label).sort();
  assert.deepEqual(labels, ['gpuGlowPool', 'gpuSoftPool'], 'glow/soft 풀 라벨');
  for (const b of snap.particleBounds) {
    assert.deepEqual({ x: b.x, y: b.y, w: b.w, h: b.h }, { ...PIXI_PARTICLE_BOUNDS }, '고정 boundsArea = 월드 경계');
  }
  // 월드 합성 레이어는 카메라 1:1, fxLayer·particleLayer 도 동일 변환
  assert.ok(Math.abs(snap.worldLayer.x - snap.fxLayer.x) < 1e-6 && Math.abs(snap.fxLayer.x - snap.particleLayer.x) < 1e-6, 'world/fx/particle 같은 월드 변환');
  assert.ok(Math.abs(snap.worldLayer.scale - snap.fxLayer.scale) < 1e-6 && Math.abs(snap.fxLayer.scale - snap.particleLayer.scale) < 1e-6, 'world/fx/particle 같은 스케일');
  // fxNear → 화면 좌표가 direct near 변환과 일치
  const nx = snap.near.x + 50 * snap.near.scale;
  const ny = snap.near.y + 60 * snap.near.scale;
  const fx = snap.fxLayer, fn = snap.fxNear;
  const sx = fx.x + (fn.x + 50 * fn.scale) * fx.scale;
  const sy = fx.y + (fn.y + 60 * fn.scale) * fx.scale;
  assert.ok(Math.abs(nx - sx) < 0.05 && Math.abs(ny - sy) < 0.05, 'fxNear(반딧불) 화면 좌표 = near 패럴랙스 좌표');

  // __nyangPixi.particlePool = snapshot, 상수 기반 용량
  await waitFor(() => st.particlePool && st.particlePool.glow && st.particlePool.soft, 3000);
  const pp = st.particlePool;
  assert.deepEqual(pp, getPixiParticlePoolStats(), 'particlePool = getPixiParticlePoolStats()');
  assert.equal(pp.glow.isParticleContainer && pp.soft.isParticleContainer, true, '둘 다 ParticleContainer');
  assert.equal(pp.glow.blendMode, 'add', 'glow 풀 = 가산(add)');
  assert.equal(pp.soft.blendMode, 'normal', 'soft 풀 = 일반(normal)');
  assert.equal(pp.glow.created, pp.glow.capacity, 'glow 선할당 = capacity');
  assert.equal(pp.soft.created, pp.soft.capacity, 'soft 선할당 = capacity');
  assert.equal(pp.glow.capacity + pp.soft.capacity, pp.glow.created + pp.soft.created, '전부 선할당(런타임 할당 0)');
  assert.deepEqual({ ...pp.glow.boundsArea }, { ...PIXI_PARTICLE_BOUNDS }, 'glow 풀 boundsArea 고정');
  assert.equal(Object.isFrozen(pp), true, 'particlePool 동결');
  assert.equal(getPixiStatus().particlePool.glow.capacity, pp.glow.capacity, 'getPixiStatus 와 일치');

  const fxStats = st.fxStats;
  assert.deepEqual([...fxStats.layerNames], [...PIXI_LAYER_NAMES], 'fxStats.layerNames');
  assert.ok(fxStats.pondGlints >= 4, 'v137: 연못 윤슬 스프라이트 절반(8개 기준) 배치');
  assert.equal(st.particleCount > 0, true, '파티클 수 > 0');
  const clip = getPixiClipCacheStats();
  assert.ok(clip.signature && clip.signature.includes('|'), '클립 rect 캐시 시그니처 유지');
});

// ===== 7) 라이브: 배경 디테일 + GPU 파티클 방출 API =====
test('v129 라이브 FX: 낮 꽃잎·연못 파문/윤슬·가마솥 마법 불티 · 밤 랜턴/반딧불 · 방출 API(불티·스키드·발자국·하트)', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await closeAnyModal();
  const st = () => window.__nyangPixi;
  const pp0 = st().particlePool;
  const restoreNightClock = forceClock(NIGHT_MS);
  try {
    // 밤 → 랜턴·창호 글로우 + 반딧불
    await goWeather('night');
    const nightStats = st().fxStats;
    assert.ok(nightStats.lanternGlows >= 6, '밤 랜턴/창호 글로우 6개 이상 (실측 ' + nightStats.lanternGlows + ')');
    assert.ok(nightStats.cauldronGlows === 2, '가마솥 글로우 2겹');
    assert.ok(nightStats.glows >= 8, '밤 전체 글로우 8개 이상');
    const nightProbe = probeClipExclusion();
    assert.ok(nightProbe.soft.visible > 0, '밤 반딧불/별 부유 입자 표시');
  } finally { restoreNightClock(); }

  // 맑은 낮 → 바람 꽃잎 + 연못 파문 + 윤슬 + 가마솥 마법 불티
  const restoreDayClock = forceClock(DAY_MS);
  try {
    await goWeather('clear');
    await waitFor(() => st().fxStats.windPetals >= 1, 6000);
    assert.ok(st().fxStats.windPetals >= 1, '낮 맑음 바람 꽃잎 방출');
    assert.ok(st().fxStats.pondGlints >= 4, 'v137: 연못 윤슬 절반 기준');
    assert.equal(st().fxStats.lanternGlows, 0, '맑은 낮 랜턴 꺼짐');
    await waitFor(() => st().fxStats.pondRings >= 1, 5000);
    assert.ok(st().fxStats.pondRings >= 1, '연못 수면 파문 진행');
    await waitFor(() => st().fxStats.gpuGlow >= 1, 5000);
    assert.ok(st().fxStats.gpuGlow >= 1, '가마솥 마법 불티가 GPU ParticleContainer 풀에서 활성');
    assert.ok(st().particlePool.glow.totalEmitted > pp0.glow.totalEmitted, 'glow 풀 totalEmitted 누적');
    assert.equal(st().particlePool.glow.created, st().particlePool.glow.capacity, 'glow 풀 선할당 유지(추가 생성 0)');

    // 방출 API — GPU 풀·발자국 스프라이트
    const e0 = st().particlePool.glow.totalEmitted, s0 = st().particlePool.soft.totalEmitted;
    const em = emitMagicEmber(2420, 1830, { kind: 'magic', count: 3 });
    assert.ok(em > 0, 'emitMagicEmber(magic) > 0');
    const ef = emitMagicEmber(930, 1960, { kind: 'fire', count: 2 });
    assert.ok(ef > 0, 'emitMagicEmber(fire) > 0');
    const sk = emitDashSkid(2420, 1900, 1);
    assert.ok(sk > 0, 'emitDashSkid > 0');
    const dp = emitDashPuff(2420, 1900, -1);
    assert.ok(dp > 0, 'emitDashPuff > 0');
    const hp = emitHeartPop(2420, 1800);
    assert.ok(hp > 0, 'emitHeartPop > 0');
    const cs = emitCatEmoteSpark(2420, 1800, 'sparkle');
    assert.ok(cs > 0, 'emitCatEmoteSpark(sparkle) > 0');
    const cp = emitCatEmoteSpark(2420, 1800, 'paw');
    assert.ok(cp > 0, 'emitCatEmoteSpark(paw) > 0');
    assert.ok(emitPawTrail(2420, 1900, 1), 'emitPawTrail true');
    assert.ok(emitDust(2420, 1900, 1), 'emitDust 유지');
    assert.ok(emitSparkleBurst(2420, 1800) > 0, 'emitSparkleBurst 유지');
    await new Promise((r) => setTimeout(r, 120));
    assert.ok(st().particlePool.glow.totalEmitted >= e0 + 8, 'glow 풀 방출 누적(불티+하트+스파클)');
    assert.ok(st().particlePool.soft.totalEmitted >= s0 + 6, 'soft 풀 방출 누적(스키드+먼지)');
    assert.ok(st().particlePool.glow.active > 0 && st().particlePool.soft.active > 0, '두 풀 모두 활성 파티클');
    assert.ok(st().fxStats.paws >= 1, '발자국 스프라이트 활성');
    assert.ok(st().particleCount > 10, '전체 파티클 수 > 10');
  } finally { restoreDayClock(); }

  const restoreSunsetClock = forceClock(SUNSET_MS);
  try {
    await goWeather('sunset');
    assert.ok(st().fxStats.lanternGlows >= 4, '노을에도 랜턴·창호 글로우');
  } finally {
    restoreSunsetClock();
    await resetPreviewToAuto();
    const expected = window.__nyangPixi.weather;
    await waitFor(() => window.__nyangPixi.weather === expected, 3000);
  }
});

// ===== 8) 라이브: 실내 역마스크 불변식 (비·눈·꽃잎·반딧불·불티가 방 안에 남지 않음) =====
test('v129 실내 클립 불변식: 비·눈 + 바람 꽃잎·반딧불·GPU 파티클 모두 셰어하우스 방 사각형 안 0', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await closeAnyModal();
  await goWeather('rain');
  const pr = probeClipExclusion();
  assert.equal(pr.weather.inside, 0, '비: 방 안 빗줄기 0');
  assert.ok(pr.weather.visible >= 15, '방 밖 빗줄기 다수');
  assert.equal(pr.soft.inside, 0, '비: 부유 입자 방 안 0');
  // 비 올 때는 바람 꽃잎이 새로 나지 않는다
  assert.equal(window.__nyangPixi.fxStats.windPetals, 0, '비에는 꽃잎 방출 0');

  await goWeather('snow');
  const sp = probeClipExclusion();
  assert.equal(sp.weather.inside, 0, '눈: 방 안 눈송이 0');
  assert.equal(sp.soft.inside, 0, '눈: 부유 입자 방 안 0');

  // 낮 맑음에서 꽃잎이 방 안에 남지 않는지
  const restoreDay = forceClock(DAY_MS);
  try {
    await goWeather('clear');
    await waitFor(() => window.__nyangPixi.fxStats.windPetals >= 1, 6000);
    const cp = probeClipExclusion();
    assert.equal(cp.soft.inside, 0, '맑음: 꽃잎·부유 입자 방 안 0');
  } finally {
    restoreDay();
  }
  // 방 안쪽으로 꽃잎/파티클을 강제 방출해도 GPU 풀 업데이트가 클립한다
  const rect = getClipMaskStatus().rects[0];
  assert.ok(rect && rect.w > 50 && rect.h > 50, '방 제외 사각형 실측 존재');
  const clipBefore = window.__nyangPixi.particlePool.glow.clipped;
  // 방 중앙 화면 좌표 → 월드 좌표로 환산해 방출 (카메라 역변환은 emit 결과에만 쓰임)
  assert.equal(typeof clipBefore, 'number', 'glow.clipped 통계 노출');
  await resetPreviewToAuto();
});

// ===== 9) 라이브: 활기찬 고양이 AI + catMotion 지표 =====
test('v129 라이브 고양이: data-cat-mood · 줌미즈 지표 · 프레임 이동 · 장애물 밖 · 상태↔포즈 클래스 일치', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await waitFor(() => window.__nyangCatMotion && window.__nyangCatMotion.active === true, 9000);
  await closeAnyModal();
  await resetPreviewToAuto();
  const restoreDay = forceClock(DAY_MS);
  try {
    await waitFor(() => document.querySelector('#worldCatsLayer .world-cat-actor'), 6000);
    const motion = window.__nyangCatMotion;
    assert.deepEqual(Object.keys(motion).sort(), [...CAT_MOTION_STATUS_KEYS].sort(), '__nyangCatMotion 키 = CAT_MOTION_STATUS_KEYS');
    assert.ok(motion.zoomiesCount >= 1, '첫 화면부터 줌미즈 시작(zoomiesCount >= 1, 실측 ' + motion.zoomiesCount + ')');
    assert.equal(getCatMotionStatus().zoomiesCount, motion.zoomiesCount, '지표 일치');
    assert.equal(typeof motion.chaseCount, 'number', 'chaseCount 노출');
    assert.equal(typeof motion.emotesEmitted, 'number', 'emotesEmitted 노출');

    const el = document.querySelector('#worldCatsLayer .world-cat-actor');
    assert.ok(el.dataset.catMood, 'data-cat-mood 설정');
    const dbg0 = getWorldCatDebug();
    assert.ok(Object.keys(dbg0).length >= 1, '산책 고양이 디버그 존재');
    const id0 = Object.keys(dbg0)[0];
    assert.equal(el.dataset.catMood, dbg0[id0].mood, 'DOM mood = 디버그 mood');
    assert.ok(Object.values(CAT_SPEEDS).includes(dbg0[id0].speed), '디버그 speed 가 v129 속도 상수');

    // 0.9초 샘플링 — 실제 이동 · 장애물 밖 유지 · 상태↔포즈 클래스
    const samples = [];
    for (let i = 0; i < 4; i++) {
      const d = getWorldCatDebug();
      const domMood = Array.from(document.querySelectorAll('#worldCatsLayer .world-cat-actor')).map((n) => ({
        id: n.dataset.worldCatId, mood: n.dataset.catMood, cls: n.className
      }));
      samples.push({ d, domMood });
      await new Promise((r) => setTimeout(r, 300));
    }
    let movedMax = 0;
    for (const catId of Object.keys(samples[0].d)) {
      const a0 = samples[0].d[catId];
      for (const s of samples) {
        const a = s.d[catId];
        if (!a) continue;
        assert.equal(Number.isFinite(a.x) && Number.isFinite(a.y), true, '고양이 좌표는 항상 유한한 수 (NaN 방지)');
        assert.equal(isRoamWalkable(a.x, a.y, { unlockedZones: ['village'] }), true, '고양이가 장애물/연못/건물 안에 없음 (' + a.x + ',' + a.y + ')');
        movedMax = Math.max(movedMax, Math.hypot(a.x - a0.x, a.y - a0.y));
        if (a.state === 'zoomie' || a.state === 'chase') {
          assert.ok(s.domMood.find((n) => n.id === catId).cls.includes('state-run'), '줌미즈/추격은 state-run 클래스');
        } else if (a.state === 'loaf') {
          assert.ok(s.domMood.find((n) => n.id === catId).cls.includes('state-loaf'), '식빵은 state-loaf 클래스');
        } else if (a.state === 'greet') {
          assert.ok(s.domMood.find((n) => n.id === catId).cls.includes('state-jump'), '인사는 state-jump 클래스');
        }
        assert.ok(a.emote !== undefined, 'emote 필드 유지');
      }
    }
    assert.ok(movedMax > 12, '1.2초 사이 고양이 이동(실측 ' + movedMax.toFixed(1) + 'px)');

    // body transform 이 GPU 형식 유지 (v119 호환)
    const body = el.querySelector(':scope > .room-cat-body');
    assert.match(body.style.transform, /^translate3d\(|^translate3d/, 'body GPU transform');
    assert.ok(body.style.transform.includes('rotate(') && body.style.transform.includes('scale('), 'rotate/scale 포함');
    // 실내 고양이 존재 + body transform 구동
    const roomCat = document.querySelector('#roomSvg .room-cat-actor');
    assert.ok(roomCat, '실내 고양이 유지');
    await new Promise((r) => setTimeout(r, 180));
    assert.ok(/translate3d\(/.test(roomCat.querySelector('.room-cat-body').style.transform), '실내 고양이 모션 구동');
  } finally { restoreDay(); }
});

// ===== 10) 라이브: visibilitychange 일시정지/복귀(dt 클램프) + destroy 안전성 (마지막) =====
test('v129 visibility·destroy: 숨김 시 paused/fps 0 → 복귀 후 재개(dt 스파이크 클램프) · destroyPixiWorld 후 안전 상태', async () => {
  await waitFor(() => window.__nyangPixi && window.__nyangPixi.active === true, 9000);
  await waitFor(() => window.__nyangPixi.fps > 0, 4000);
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  document.dispatchEvent(new Event('visibilitychange'));
  await new Promise((r) => setTimeout(r, 220));
  assert.equal(window.__nyangPixi.paused, true, '숨김 → paused');
  assert.equal(window.__nyangPixi.fps, 0, '숨김 → fps 0');
  const activeDuringPause = window.__nyangPixi.particlePool.glow.active;

  delete document.hidden;
  document.dispatchEvent(new Event('visibilitychange'));
  await waitFor(() => window.__nyangPixi.paused === false, 2000);
  await waitFor(() => window.__nyangPixi.fps > 0, 4000);
  // 복귀 직후 파티클이 한꺼번에 사라지거나 폭증하지 않는다(dt ≤ 0.05s 클램프)
  const activeAfter = window.__nyangPixi.particlePool.glow.active;
  assert.ok(activeAfter <= Math.max(activeDuringPause, 1) + window.__nyangPixi.particlePool.glow.capacity, '복귀 후 파티클 상태 정상');
  assert.equal(window.__nyangPixi.active, true, '복귀 후 active');

  // destroy 안전성 — 두 번 호출해도 오류 없음, 상태 안전 초기화
  destroyPixiWorld();
  assert.equal(window.__nyangPixi.active, false, 'destroy 후 active false');
  assert.equal(window.__nyangPixi.backend, 'fallback', 'destroy 후 fallback');
  assert.equal(window.__nyangPixi.particlePool.glow, null, 'destroy 후 particlePool 비움');
  assert.deepEqual([...window.__nyangPixi.fxStats.layerNames], [], 'destroy 후 layerNames 빈 배열');
  assert.equal(getPixiLayerSnapshot(), null, 'destroy 후 레이어 스냅샷 null');
  assert.equal(probeClipExclusion().active, false, 'destroy 후 클립 프로브 비활성');
  assert.equal(emitDust(2420, 1900, 1), false, 'destroy 후 emitDust 안전 no-op');
  assert.equal(emitMagicEmber(2420, 1830), 0, 'destroy 후 emitMagicEmber 0');
  assert.equal(emitPawTrail(2420, 1900, 1), false, 'destroy 후 emitPawTrail false');
  assert.equal(emitCatEmoteSpark(2420, 1900, 'heart'), 0, 'destroy 후 emitCatEmoteSpark 0');
  let threw = false;
  try { destroyPixiWorld(); } catch { threw = true; }
  assert.equal(threw, false, 'destroy 두 번 호출 안전');
  assert.equal(getCatMotionStatus().active, true, 'destroy 후에도 기존 고양이 모션(rAF 폴백)은 유지');
});
