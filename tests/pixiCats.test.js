// 냥이네 마법의 레시피 v130-gpu — PixiJS WebGL 월드 고양이 스프라이트 단위 테스트 (node --test 실행)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  PIXI_CATS_ACTIVE_CLASS,
  ZONE_MASCOT_FILE_KEY,
  VILLAGE_LIGHT_POOLS,
  parseActorTransform,
  readActorStateFromClass,
  resolveCatPoseKey,
  resolveCatPoseSrc,
  computeWorldViewBounds,
  isCatInViewBounds,
  computeCatContainerLayout,
  computeCostumeSpriteBox,
  computeLightPoolStyle,
  computeLightPoolStyleBlended,
  computeLocalGlowPulse,
  computeRepRingPulse,
  computeRepSparkleOrbit,
  initPixiCats,
  updatePixiCats,
  onPixiCatsContextLost,
  onPixiCatsContextRestored,
  destroyPixiCats,
  getPixiCatsStatus
} from '../js/pixiCats.js';
import {
  PIXI_ACTIVE_CLASS,
  PIXI_PARALLAX,
  PIXI_STAGE_LAYERS,
  PIXI_WATCHDOG_TIMEOUT_MS,
  VILLAGE_POND_CENTER,
  CANOPY_SHADOW_SPOTS,
  FG_EDGE_FRACS,
  MOOD_LERP_DURATION_S,
  VILLAGE_CENTER_WARM_SPOTS,
  VILLAGE_CENTER_SPARKLES,
  capMidPointCounts,
  createMoodTransition,
  stepMoodTransition,
  computeFireflyMotion,
  computePollenDrift,
  computePetalFall,
  computeCanopySway,
  computeWaterSparkle,
  computeForegroundFoliagePose,
  getPixiStatus,
  getPixiPerfSnapshot,
  getPixiLayerSnapshot,
  getPixiWatchdogStatus,
  evaluatePixiWatchdog,
  checkPixiWatchdog,
  initPixiWorld,
  destroyPixiWorld,
  PIXI_EMITTERS
} from '../js/pixiWorld.js';
import * as catMotionApi from '../js/catMotion.js';
import * as catMotionMathApi from '../js/catMotionMath.js';
import { getWorldCatsSnapshot } from '../js/worldCats.js';

test('parseActorTransform: DOM translate3d + scale 문자열 파싱', () => {
  const r1 = parseActorTransform('translate3d(2420.5px, 1805.2px, 0) translate(-50%, -74%) scale(1.042)');
  assert.deepEqual(r1, { x: 2420.5, y: 1805.2, scale: 1.042 });

  const r2 = parseActorTransform('translate3d(-12.5px, 0px, 0)');
  assert.deepEqual(r2, { x: -12.5, y: 0, scale: 1 });

  assert.equal(parseActorTransform(''), null);
  assert.equal(parseActorTransform('none'), null);
  assert.equal(parseActorTransform(null), null);
});

test('readActorStateFromClass: 액터 클래스에서 상태 키 추출', () => {
  assert.equal(readActorStateFromClass('room-cat-actor world-cat-actor state-walk'), 'walk');
  assert.equal(readActorStateFromClass('world-cat-actor state-run is-representative'), 'run');
  assert.equal(readActorStateFromClass('room-cat-actor state-sleep'), 'sleep');
  assert.equal(readActorStateFromClass('room-cat-actor state-wink'), 'wink');
  assert.equal(readActorStateFromClass('room-cat-actor state-groom'), 'groom');
  assert.equal(readActorStateFromClass('room-cat-actor state-stretch'), 'stretch');
  assert.equal(readActorStateFromClass('room-cat-actor state-unknown'), 'idle');
  assert.equal(readActorStateFromClass(''), 'idle');
});

test('resolveCatPoseKey: 상태·프레임·4프레임/2프레임별 포즈 선택', () => {
  // 4프레임 고양이 (모찌 등)
  assert.deepEqual(
    [0, 1, 2, 3, 4, -1].map((f) => resolveCatPoseKey('walk', f, true, true)),
    ['walkA', 'walkMidA', 'walkB', 'walkMidB', 'walkA', 'walkMidB']
  );
  // 2프레임 고양이 (존 고양이·마스코트)
  assert.deepEqual(
    [0, 1, 2, 3].map((f) => resolveCatPoseKey('walk', f, true, false)),
    ['walkA', 'walkB', 'walkA', 'walkB']
  );
  assert.equal(resolveCatPoseKey('run', 2, true, true), 'run');
  assert.equal(resolveCatPoseKey('sleep', 1, true, true), 'sleep');
  assert.equal(resolveCatPoseKey('wink', 0, true, true), 'wink');
  assert.equal(resolveCatPoseKey('idle', 0, true, true), 'sit');
  assert.equal(resolveCatPoseKey('groom', 0, true, true), 'sit');
  assert.equal(resolveCatPoseKey('walk', 2, false, true), 'sit');
});

test('resolveCatPoseSrc: 고양이·존 마스코트 포즈 이미지 경로 해석 및 실파일 존재 확인', () => {
  const paths = [
    resolveCatPoseSrc('mochi', 'sit', 'world'),
    resolveCatPoseSrc('mochi', 'walkA', 'world'),
    resolveCatPoseSrc('mochi', 'walkMidA', 'world'),
    resolveCatPoseSrc('mochi', 'walkB', 'world'),
    resolveCatPoseSrc('mochi', 'walkMidB', 'world'),
    resolveCatPoseSrc('mochi', 'run', 'world'),
    resolveCatPoseSrc('mochi', 'sleep', 'world'),
    resolveCatPoseSrc('mochi', 'wink', 'world'),
    resolveCatPoseSrc('podo', 'walkB', 'world'),
    resolveCatPoseSrc('santany', 'wink', 'world'),
    resolveCatPoseSrc('lab', 'sit', 'mascot', 'lab'),
    resolveCatPoseSrc('tent', 'walkA', 'mascot', 'tent'),
    resolveCatPoseSrc('karaoke', 'sleep', 'mascot', 'karaoke'),
    resolveCatPoseSrc('arcade', 'run', 'mascot', 'arcade')
  ];
  assert.equal(ZONE_MASCOT_FILE_KEY.tent, 'camp');
  assert.ok(paths.includes('./assets/zones/cats/poses/mascot-camp_walk_a.webp'));
  for (const p of paths) {
    const clean = p.replace(/^\.\//, '');
    assert.ok(fs.existsSync(new URL(`../${clean}`, import.meta.url)), `포즈 파일 존재: ${p}`);
  }
});

test('computeWorldViewBounds & isCatInViewBounds: 화면 밖 스프라이트 컬링 판정', () => {
  const bounds = computeWorldViewBounds({ x: 2420, y: 1580, scale: 0.5 }, 400, 800, 100);
  // halfW = 400, halfH = 800 → x:[1920, 2920], y:[680, 2480]
  assert.deepEqual(bounds, { minX: 1920, maxX: 2920, minY: 680, maxY: 2480 });

  assert.equal(isCatInViewBounds(2420, 1580, bounds), true);
  assert.equal(isCatInViewBounds(1920, 680, bounds), true);
  assert.equal(isCatInViewBounds(1850, 1580, bounds, 80), true);   // pad 로 경계 걸침 허용
  assert.equal(isCatInViewBounds(1800, 1580, bounds, 80), false);  // 화면 왼쪽 밖 컬링
  assert.equal(isCatInViewBounds(3100, 1580, bounds, 80), false);  // 화면 오른쪽 밖 컬링
  assert.equal(isCatInViewBounds(2420, 2700, bounds, 80), false);  // 화면 아래쪽 밖 컬링
  assert.equal(isCatInViewBounds(NaN, 1580, bounds), false);
});

test('computeCatContainerLayout: 50%/90% 피벗 · 좌우 반전 · 접지 그림자 배치', () => {
  const layout = computeCatContainerLayout(
    { baseW: 104, depthScale: 1.05, facing: -1, state: 'walk' },
    {
      flipScale: -1,
      scaleX: 0.96,
      scaleY: 1.04,
      hopY: -4,
      tiltDeg: -3,
      shadowOffsetX: 2,
      shadowOffsetY: 1,
      shadowScaleX: 0.9,
      shadowScaleY: 0.92,
      shadowOpacity: 0.75
    }
  );
  assert.equal(layout.walkBoost, 1.08);
  assert.ok(Math.abs(layout.bodyY - (0.16 * 104 - 4) * 1.05) < 1e-6);
  assert.ok(layout.bodyScaleX < 0, '왼쪽 방향 시 X 반전');
  assert.ok(Math.abs(layout.bodyScaleY - 1.04 * 1.05) < 1e-6);
  assert.ok(Math.abs(layout.bodyRotation - (-3 * Math.PI) / 180) < 1e-6);
  assert.ok(Math.abs(layout.shadow.w - 0.8 * 104 * 1.05 * 0.9) < 1e-6);
  assert.equal(layout.shadow.alpha, 0.75);
});

test('computeCostumeSpriteBox: 의상 PNG 앵커 및 뒤쪽 오라 판정', () => {
  assert.equal(computeCostumeSpriteBox('none', 'mochi', 'sit', 104), null);

  const hat = computeCostumeSpriteBox('ribbon', 'mochi', 'walkA', 104);
  assert.ok(hat);
  assert.equal(hat.behindCat, false);
  assert.equal(hat.src, './assets/costumes/ribbon.png');
  assert.ok(hat.boxW > 0 && hat.boxH > 0);
  // walkA 포즈에서는 x 앵커가 sit(42.5)보다 오른쪽(60.0)으로 이동
  const hatSit = computeCostumeSpriteBox('ribbon', 'mochi', 'sit', 104);
  assert.ok(hat.x > hatSit.x, '걷기 포즈 전용 의상 앵커 반영');

  const aura = computeCostumeSpriteBox('aura_sparkle', 'mochi', 'sit', 104);
  if (aura) {
    assert.equal(aura.behindCat, true, '오라 슬롯은 고양이 뒤 레이어');
  }
});

test('computeLocalGlowPulse: 가마솥·모닥불·대표 고양이 국소 광원 밤/낮 밝기', () => {
  const day = computeLocalGlowPulse(1.0, 0, 'day', 'cauldron');
  const night = computeLocalGlowPulse(1.0, 0, 'night', 'cauldron');
  assert.ok(night.alpha > day.alpha, '밤에는 국소 글로우가 더 은은하게 돋보임');
  assert.ok(day.alpha > 0 && night.alpha <= 0.65);

  const rep = computeLocalGlowPulse(2.5, 1.1, 'sunset', 'rep');
  assert.ok(rep.scale >= 0.9 && rep.scale <= 1.1);
  assert.ok(PIXI_EMITTERS.cauldron.x === 2420 && PIXI_EMITTERS.campfire.x === 930);
});

test('폴백/미초기화 상태: pixiWorld · pixiCats · worldCats 스냅샷 안전 반환', () => {
  const pixiSt = getPixiStatus();
  assert.equal(pixiSt.active, false);
  assert.equal(pixiSt.backend, 'fallback');
  assert.ok(pixiSt.cats && typeof pixiSt.cats === 'object');
  assert.equal(pixiSt.cats.active, false);
  assert.equal(pixiSt.cats.count, 0);

  const catsSt = getPixiCatsStatus();
  assert.equal(catsSt.active, false);
  assert.equal(getPixiLayerSnapshot(), null);
  assert.deepEqual(getWorldCatsSnapshot(), []);
});

test('정적 무결성: sw.js(프리캐시) · styles.css(GPU 모드 visibility) · CDN·강제레이아웃 금지', () => {
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const swVer = sw.match(/const CACHE_NAME = 'nyang-magic-recipe-v(\d+)';/);
  assert.ok(swVer && Number(swVer[1]) >= 133, 'CACHE_NAME >= v133');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.ok(assets.includes('js/pixiCats.js'), 'sw.js 프리캐시에 js/pixiCats.js 포함');
  assert.ok(assets.includes('js/catMotionMath.js'), 'sw.js 프리캐시에 js/catMotionMath.js 포함');
  const missing = assets.filter((a) => !fs.existsSync(new URL(`../${a}`, import.meta.url)));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0건');
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0건');

  const css = fs.readFileSync(new URL('../css/styles.css', import.meta.url), 'utf8');
  assert.ok(css.includes(`.${PIXI_CATS_ACTIVE_CLASS}`), 'styles.css 에 pixi-cats-active 규칙 존재');
  assert.ok(css.includes('visibility: hidden !important;'), '몸통·그림자만 visibility: hidden');

  const src = fs.readFileSync(new URL('../js/pixiCats.js', import.meta.url), 'utf8');
  const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal(/getBoundingClientRect/i.test(codeOnly), false, 'pixiCats.js 코드에 getBoundingClientRect 호출 없음');
  assert.equal(/https?:\/\/|jsdelivr|unpkg|cdnjs/i.test(codeOnly), false, '외부 CDN 의존 없음');
});

test('모의 Pixi 라이프사이클: 텍스처 공유·화면 밖 컬링·국소 글로우·컨텍스트 로스트 폴백', async () => {
  class MockNode {
    constructor() {
      this.children = [];
      this.parent = null;
      this.x = 0; this.y = 0; this.width = 0; this.height = 0;
      this.alpha = 1; this.visible = true; this.rotation = 0; this.zIndex = 0;
      this.scale = { set: (sx, sy) => { this.sx = sx; this.sy = sy == null ? sx : sy; } };
      this.anchor = { set: (ax, ay) => { this.ax = ax; this.ay = ay; } };
    }
    addChild(c) { c.parent = this; this.children.push(c); return c; }
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; }
    destroy() { this.children = []; }
  }
  class MockSprite extends MockNode {
    constructor(tex) { super(); this.texture = tex; }
  }
  const EMPTY = { width: 1, height: 1, source: { update() {} }, destroy() {} };
  const fromCalls = [];
  const MockPIXI = {
    Container: MockNode,
    Sprite: MockSprite,
    Texture: {
      EMPTY,
      from(src) {
        fromCalls.push(src);
        return { width: 320, height: 320, src, source: { update() {} }, destroy() {} };
      }
    }
  };

  const prevImage = globalThis.Image;
  globalThis.Image = class MockImage {
    constructor() { this.naturalWidth = 320; this.complete = true; }
    decode() { return Promise.resolve(); }
    set src(v) { this._src = v; }
    get src() { return this._src; }
  };

  try {
    const catsLayer = new MockNode();
    const glowLayer = new MockNode();
    const snapshot = [
      { id: 'mochi', catId: 'mochi', kind: 'world', zoneId: null, x: 2420, y: 1850, facing: 1, state: 'idle', costume: 'none', isRepresentative: true, baseW: 104, depthScale: 1, zi: 1850, petUntil: 0, paused: false },
      { id: 'oreo', catId: 'oreo', kind: 'world', zoneId: null, x: 2460, y: 1860, facing: -1, state: 'idle', costume: 'none', isRepresentative: false, baseW: 104, depthScale: 1, zi: 1860, petUntil: 0, paused: false },
      { id: 'offscreen', catId: 'kong', kind: 'world', zoneId: null, x: 9999, y: 9999, facing: 1, state: 'walk', costume: 'none', isRepresentative: false, baseW: 104, depthScale: 1, zi: 9999, petUntil: 0, paused: false }
    ];

    assert.equal(initPixiCats({
      PIXI: MockPIXI,
      catsLayer,
      glowLayer,
      emitters: PIXI_EMITTERS,
      getCatsSnapshot: () => snapshot
    }), true);

    // 1차 틱: 비동기 Image.decode() 요청 시작
    updatePixiCats(16.7, 1.0, { cam: { x: 2420, y: 1850, scale: 1 }, vw: 400, vh: 800, mood: 'night', campfire: false });
    await new Promise((r) => setTimeout(r, 10));

    // 2차 틱: 로드 완료된 텍스처 반영 · 화면 밖 kong 컬링 · 대표 고양이/가마솥 국소 글로우 활성
    updatePixiCats(16.7, 1.02, { cam: { x: 2420, y: 1850, scale: 1 }, vw: 400, vh: 800, mood: 'night', campfire: false });
    const st = getPixiCatsStatus();
    assert.equal(st.active, true);
    assert.equal(st.count, 3);
    assert.equal(st.visible, 2);
    assert.equal(st.culled, 1);
    assert.ok(st.glows >= 3, `가마솥(2)+대표 고양이(1) 국소 글로우 ${st.glows}`);

    // 컨텍스트 로스트 시 즉시 DOM 폴백 상태 전환
    onPixiCatsContextLost();
    assert.equal(getPixiCatsStatus().active, false);
    assert.equal(catsLayer.visible, false);

    // 컨텍스트 복구 시 재활성
    onPixiCatsContextRestored();
    assert.equal(getPixiCatsStatus().active, true);
    assert.equal(catsLayer.visible, true);

    destroyPixiCats();
    assert.equal(getPixiCatsStatus().active, false);
    assert.equal(getPixiCatsStatus().count, 0);
  } finally {
    globalThis.Image = prevImage;
  }
});

test('순환 참조 제거 및 API 호환: pixiWorld ↔ pixiCats ↔ catMotionMath 비순환 그래프 유지', () => {
  const graph = new Map();
  const readDeps = (rel) => {
    const src = fs.readFileSync(new URL(`../js/${rel}`, import.meta.url), 'utf8');
    return [...src.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)].map((m) => m[1]);
  };
  for (const file of ['pixiWorld.js', 'pixiCats.js', 'catMotion.js', 'catMotionMath.js', 'worldCats.js']) {
    graph.set(file, readDeps(file));
  }
  assert.equal(graph.get('catMotionMath.js').length, 0, 'catMotionMath.js 는 외부 의존 0');
  assert.ok(graph.get('pixiCats.js').includes('catMotionMath.js'), 'pixiCats 가 catMotionMath 사용');
  assert.equal(graph.get('pixiCats.js').includes('catMotion.js'), false, 'pixiCats 가 catMotion 직접 import 금지');

  // DFS 로 순환 참조 0건 검증
  const visiting = new Set();
  const visited = new Set();
  const hasCycle = (node) => {
    if (visiting.has(node)) return true;
    if (visited.has(node) || !graph.has(node)) return false;
    visiting.add(node);
    for (const dep of graph.get(node)) {
      if (hasCycle(dep)) return true;
    }
    visiting.delete(node);
    visited.add(node);
    return false;
  };
  for (const node of graph.keys()) {
    assert.equal(hasCycle(node), false, `모듈 순환 참조 없음: ${node}`);
  }

  // 기존 catMotion.js 재수출 API 호환 검증
  for (const key of Object.keys(catMotionMathApi)) {
    assert.equal(catMotionApi[key], catMotionMathApi[key], `catMotion.js 가 ${key} 재수출 유지`);
  }
});

test('DOM 고양이 보호: 해당 프레임에 GPU 스프라이트가 렌더되지 않으면 data-pixi-ready 를 절대 유지하지 않음', async () => {
  class MockNode {
    constructor() {
      this.children = []; this.parent = null;
      this.x = 0; this.y = 0; this.width = 0; this.height = 0;
      this.alpha = 1; this.visible = true; this.rotation = 0; this.zIndex = 0;
      this.scale = { set: (sx, sy) => { this.sx = sx; this.sy = sy == null ? sx : sy; } };
      this.anchor = { set: (ax, ay) => { this.ax = ax; this.ay = ay; } };
    }
    addChild(c) { c.parent = this; this.children.push(c); return c; }
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; }
    destroy() { this.children = []; }
  }
  class MockSprite extends MockNode {
    constructor(tex) { super(); this.texture = tex; }
  }
  const EMPTY = { width: 1, height: 1, source: { update() {} }, destroy() {} };
  const MockPIXI = {
    Container: MockNode,
    Sprite: MockSprite,
    Texture: {
      EMPTY,
      from(src) {
        return { width: 320, height: 320, src, source: { update() {} }, destroy() {} };
      }
    }
  };

  const makeDomActor = (sel) => ({
    selector: sel,
    isConnected: true,
    dataset: {}
  });
  const mochiEl = makeDomActor('#worldCatsLayer .world-cat-actor[data-world-cat-id="mochi"]');
  const mascotEl = makeDomActor('.zone-mascot[data-mascot-zone="lab"]');
  const domElements = [mochiEl, mascotEl];
  const htmlClasses = new Set();

  const prevDoc = globalThis.document;
  const prevImage = globalThis.Image;
  globalThis.document = {
    documentElement: {
      classList: {
        toggle: (cls, force) => { if (force) htmlClasses.add(cls); else htmlClasses.delete(cls); },
        remove: (...cls) => cls.forEach((c) => htmlClasses.delete(c)),
        contains: (c) => htmlClasses.has(c)
      }
    },
    querySelector: (sel) => domElements.find((e) => e.selector === sel) || null,
    querySelectorAll: (sel) => {
      if (sel === '[data-pixi-ready]') return domElements.filter((e) => e.dataset.pixiReady != null);
      return [];
    },
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({
        createRadialGradient: () => ({ addColorStop() {} }),
        fillRect() {}, save() {}, restore() {}, translate() {}, scale() {},
        beginPath() {}, arc() {}, fill() {}
      })
    })
  };
  globalThis.Image = class MockImage {
    constructor() { this.naturalWidth = 320; this.complete = true; }
    decode() { return Promise.resolve(); }
    set src(v) { this._src = v; }
    get src() { return this._src; }
  };

  try {
    const catsLayer = new MockNode();
    const glowLayer = new MockNode();
    let cats = [
      { id: 'mochi', catId: 'mochi', kind: 'world', zoneId: null, x: 2420, y: 1850, facing: 1, state: 'idle', costume: 'none', isRepresentative: true, baseW: 104, depthScale: 1, zi: 1850, petUntil: 0, paused: false },
      { id: 'mascot:lab', catId: 'lab', kind: 'mascot', zoneId: 'lab', x: 2460, y: 1850, facing: 1, state: 'idle', costume: 'none', isRepresentative: false, baseW: 104, depthScale: 1, zi: 1850, petUntil: 0, paused: false }
    ];

    initPixiCats({ PIXI: MockPIXI, catsLayer, glowLayer, emitters: PIXI_EMITTERS, getCatsSnapshot: () => cats });

    // 1) 텍스처 로딩 전: DOM 고양이를 숨기면 안 된다
    updatePixiCats(16.7, 1.0, { cam: { x: 2420, y: 1850, scale: 1 }, vw: 400, vh: 800 });
    assert.equal(mochiEl.dataset.pixiReady, undefined, '텍스처 미준비 시 DOM 모찌 유지');
    assert.equal(mascotEl.dataset.pixiReady, undefined, '텍스처 미준비 시 DOM 마스코트 유지');

    await new Promise((r) => setTimeout(r, 10));

    // 2) 텍스처 준비 후: GPU 스프라이트 렌더된 프레임에만 data-pixi-ready="1"
    updatePixiCats(16.7, 1.02, { cam: { x: 2420, y: 1850, scale: 1 }, vw: 400, vh: 800 });
    assert.equal(mochiEl.dataset.pixiReady, '1');
    assert.equal(mascotEl.dataset.pixiReady, '1');

    // 3) 화면 밖 컬링 시 즉시 data-pixi-ready 해제
    cats = [
      { ...cats[0], x: 9999, y: 9999 },
      cats[1]
    ];
    updatePixiCats(16.7, 1.04, { cam: { x: 2420, y: 1850, scale: 1 }, vw: 400, vh: 800 });
    assert.equal(mochiEl.dataset.pixiReady, undefined, '컬링된 고양이는 data-pixi-ready 해제');
    assert.equal(mascotEl.dataset.pixiReady, '1', '화면 안 마스코트는 유지');

    // 4) 일시정지 시 모든 DOM 고양이 data-pixi-ready 해제
    cats = cats.map((c) => ({ ...c, x: 2420, y: 1850, paused: true }));
    updatePixiCats(16.7, 1.06, { cam: { x: 2420, y: 1850, scale: 1 }, vw: 400, vh: 800 });
    assert.equal(mochiEl.dataset.pixiReady, undefined);
    assert.equal(mascotEl.dataset.pixiReady, undefined);

    // 5) 컨텍스트 로스트 시 클래스·속성 전부 해제
    cats = cats.map((c) => ({ ...c, paused: false }));
    updatePixiCats(16.7, 1.08, { cam: { x: 2420, y: 1850, scale: 1 }, vw: 400, vh: 800 });
    assert.equal(mochiEl.dataset.pixiReady, '1');
    onPixiCatsContextLost();
    assert.equal(htmlClasses.has(PIXI_CATS_ACTIVE_CLASS), false);
    assert.equal(mochiEl.dataset.pixiReady, undefined);
    assert.equal(mascotEl.dataset.pixiReady, undefined);

    destroyPixiCats();
  } finally {
    globalThis.document = prevDoc;
    globalThis.Image = prevImage;
  }
});

test('evaluatePixiWatchdog: 순수 워치독 판정 규칙 검증', () => {
  // 정상 동작 (GPU 고양이 보임)
  assert.deepEqual(
    evaluatePixiWatchdog({ active: true, nowMs: 5000, startedAt: 1000, lastTickAt: 4980, noCatsSince: 2000, domCatsCount: 2, snapshotCount: 2, gpuVisibleCats: 2 }),
    { fallbackReason: null, nextNoCatsSince: null }
  );
  // 일시정지/백그라운드/컨텍스트 로스트 시 타이머 정지
  assert.deepEqual(
    evaluatePixiWatchdog({ active: true, paused: true, nowMs: 9000, startedAt: 1000, lastTickAt: 1000, noCatsSince: 2000, domCatsCount: 2, gpuVisibleCats: 0 }),
    { fallbackReason: null, nextNoCatsSince: null }
  );
  assert.deepEqual(
    evaluatePixiWatchdog({ active: true, allPaused: true, nowMs: 9000, startedAt: 1000, lastTickAt: 8900, noCatsSince: 2000, domCatsCount: 2, snapshotCount: 2, gpuVisibleCats: 0 }),
    { fallbackReason: null, nextNoCatsSince: null }
  );
  // 화면 밖 컬링만 된 경우 폴백 금지
  assert.deepEqual(
    evaluatePixiWatchdog({ active: true, nowMs: 9000, startedAt: 1000, lastTickAt: 8950, noCatsSince: 2000, domCatsCount: 2, snapshotCount: 2, gpuVisibleCats: 0, gpuCulledCats: 2 }),
    { fallbackReason: null, nextNoCatsSince: null }
  );
  // DOM 고양이 존재 + GPU 고양이 0마리 지속 → 타임아웃 전 대기 후 초과 시 no-gpu-cats 폴백
  const waitRes = evaluatePixiWatchdog({ active: true, nowMs: 2000, startedAt: 1000, lastTickAt: 1990, noCatsSince: null, domCatsCount: 1, snapshotCount: 1, gpuVisibleCats: 0 });
  assert.deepEqual(waitRes, { fallbackReason: null, nextNoCatsSince: 2000 });
  const tripRes = evaluatePixiWatchdog({ active: true, nowMs: 2000 + PIXI_WATCHDOG_TIMEOUT_MS, startedAt: 1000, lastTickAt: 5490, noCatsSince: 2000, domCatsCount: 1, snapshotCount: 1, gpuVisibleCats: 0 });
  assert.deepEqual(tripRes, { fallbackReason: 'no-gpu-cats', nextNoCatsSince: 2000 });
  // 틱 정지 감지
  const stallRes = evaluatePixiWatchdog({ active: true, nowMs: 6000, startedAt: 1000, lastTickAt: 1000, domCatsCount: 1, gpuVisibleCats: 1 });
  assert.equal(stallRes.fallbackReason, 'tick-stalled');
});

test('런타임 워치독 폴백: 불투명 캔버스 · 틱 예외 · 컨텍스트 로스트 · GPU 고양이 미표시 시 DOM 완전 복원', async () => {
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  const prevNavDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const prevImage = globalThis.Image;

  const setupMockEnv = ({ contextAlpha = true, rendererType = 1, domCats = 1, brokenImage = false } = {}) => {
    const htmlClasses = new Set();
    const mountChildren = [];
    const domActor = { isConnected: true, dataset: { pixiReady: '1' } };
    const canvasListeners = {};
    const canvas = {
      width: 390,
      height: 844,
      style: { display: 'block' },
      dataset: {},
      parentNode: null,
      setAttribute() {},
      addEventListener(ev, fn) { canvasListeners[ev] = fn; },
      removeEventListener(ev, fn) { if (canvasListeners[ev] === fn) delete canvasListeners[ev]; },
      getBoundingClientRect() { return { left: 0, top: 0, width: 390, height: 844 }; }
    };
    const mountEl = {
      id: 'pixiWorldMount',
      children: mountChildren,
      appendChild(el) { el.parentNode = this; mountChildren.push(el); },
      removeChild(el) { const i = mountChildren.indexOf(el); if (i >= 0) mountChildren.splice(i, 1); el.parentNode = null; }
    };
    const glStub = {
      getContextAttributes: () => ({ alpha: contextAlpha }),
      getExtension: () => ({ loseContext() {} })
    };
    const makeDomCanvas = () => ({
      width: 0, height: 0, style: {},
      getContext(kind) {
        if (kind === '2d') {
          return {
            createRadialGradient: () => ({ addColorStop() {} }),
            createLinearGradient: () => ({ addColorStop() {} }),
            fillRect() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
            beginPath() {}, arc() {}, fill() {}, moveTo() {}, lineTo() {}, stroke() {}
          };
        }
        return glStub;
      }
    });

    class MockNode {
      constructor() {
        this.children = []; this.parent = null;
        this.x = 0; this.y = 0; this.width = 0; this.height = 0;
        this.alpha = 1; this.visible = true; this.rotation = 0; this.zIndex = 0;
        this.scale = { set: (sx, sy) => { this.sx = sx; this.sy = sy == null ? sx : sy; } };
        this.anchor = { set: (ax, ay) => { this.ax = ax; this.ay = ay; } };
      }
      addChild(c) { c.parent = this; this.children.push(c); return c; }
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; }
      destroy() { this.children = []; }
    }
    class MockSprite extends MockNode {
      constructor(tex) { super(); this.texture = tex; }
    }
    const EMPTY = { width: 1, height: 1, source: { update() {} }, destroy() {} };
    const tickerHandlers = [];
    const ticker = {
      started: false,
      add(fn) { tickerHandlers.push(fn); },
      start() { this.started = true; },
      stop() { this.started = false; }
    };
    let lastApp = null;
    class MockApplication {
      async init() {
        lastApp = this;
        this.canvas = canvas;
        this.stage = new MockNode();
        this.ticker = ticker;
        this.renderer = {
          type: rendererType,
          resolution: 1,
          gl: glStub,
          background: { alpha: 0, clearBeforeRender: true },
          resize() {},
          render() {}
        };
      }
      destroy() {}
    }

    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { userAgent: 'Mozilla/5.0 (Linux; Android 14)', platform: 'Linux armv8l', maxTouchPoints: 5 }
    });
    globalThis.Image = class MockImage {
      constructor() { this.naturalWidth = brokenImage ? 0 : 320; this.complete = true; }
      decode() { return brokenImage ? Promise.reject(new Error('decode fail')) : Promise.resolve(); }
      set src(v) { this._src = v; if (brokenImage && this.onerror) this.onerror(); }
      get src() { return this._src; }
    };
    globalThis.document = {
      hidden: false,
      head: { appendChild() {} },
      documentElement: {
        classList: {
          add: (...c) => c.forEach((x) => htmlClasses.add(x)),
          remove: (...c) => c.forEach((x) => htmlClasses.delete(x)),
          toggle: (c, f) => { if (f) htmlClasses.add(c); else htmlClasses.delete(c); },
          contains: (c) => htmlClasses.has(c)
        }
      },
      createElement: () => makeDomCanvas(),
      getElementById: (id) => (id === 'pixiWorldMount' ? mountEl : null),
      querySelector: (sel) => (sel === '#pixiWorldMount' ? mountEl : null),
      querySelectorAll: (sel) => {
        if (sel === '[data-pixi-ready]') return domActor.dataset.pixiReady != null ? [domActor] : [];
        if (sel === '#worldCatsLayer .world-cat-actor, .zone-mascot') {
          return Array.from({ length: domCats }, () => domActor);
        }
        return [];
      },
      addEventListener() {},
      removeEventListener() {}
    };
    globalThis.window = {
      innerWidth: 390,
      innerHeight: 844,
      devicePixelRatio: 2,
      PIXI: {
        VERSION: '8.24.0',
        Application: MockApplication,
        Container: MockNode,
        Sprite: MockSprite,
        Texture: {
          EMPTY,
          from(src) { return { width: 128, height: 128, src, source: { update() {} }, destroy() {} }; }
        }
      },
      addEventListener() {},
      removeEventListener() {}
    };
    return { htmlClasses, domActor, canvas, canvasListeners, tickerHandlers, getApp: () => lastApp };
  };

  try {
    // 1) 불투명 WebGL 컨텍스트(alpha: false) → 초기화 즉시 DOM 폴백
    destroyPixiWorld();
    const envOpaque = setupMockEnv({ contextAlpha: false });
    const okOpaque = await initPixiWorld({ camera: { x: 2420, y: 1580, scale: 0.7 }, getViewport: () => ({ vw: 390, vh: 844 }) });
    assert.equal(okOpaque, false, '불투명 WebGL 은 즉시 폴백');
    assert.equal(getPixiStatus().backend, 'fallback');
    assert.equal(envOpaque.htmlClasses.has(PIXI_ACTIVE_CLASS), false);
    assert.equal(envOpaque.htmlClasses.has(PIXI_CATS_ACTIVE_CLASS), false);
    assert.equal(envOpaque.domActor.dataset.pixiReady, undefined);
    destroyPixiWorld();

    // 2) 틱 예외 발생 → 즉시 DOM 폴백(클래스 제거 · 캔버스 숨김 · data-pixi-ready 초기화)
    let failTick = false;
    const envTickErr = setupMockEnv({ contextAlpha: true, domCats: 1 });
    const okTick = await initPixiWorld({
      camera: { x: 2420, y: 1580, scale: 0.7 },
      getViewport: () => {
        if (failTick) throw new Error('boom');
        return { vw: 390, vh: 844 };
      }
    });
    assert.equal(okTick, true);
    assert.equal(envTickErr.htmlClasses.has(PIXI_ACTIVE_CLASS), true);
    assert.equal(envTickErr.htmlClasses.has(PIXI_CATS_ACTIVE_CLASS), true);
    failTick = true;
    envTickErr.tickerHandlers[0]({ deltaMS: 16.7 });
    assert.equal(getPixiStatus().active, false);
    assert.equal(getPixiStatus().backend, 'fallback');
    assert.equal(getPixiWatchdogStatus().reason, 'tick-error');
    assert.equal(envTickErr.htmlClasses.has(PIXI_ACTIVE_CLASS), false);
    assert.equal(envTickErr.htmlClasses.has(PIXI_CATS_ACTIVE_CLASS), false);
    assert.equal(envTickErr.canvas.style.display, 'none');
    assert.equal(envTickErr.domActor.dataset.pixiReady, undefined);
    destroyPixiWorld();

    // 3) WebGL 컨텍스트 로스트 이벤트 → 즉시 DOM 폴백
    const envLost = setupMockEnv({ contextAlpha: true, domCats: 1 });
    assert.equal(await initPixiWorld({ camera: { x: 2420, y: 1580, scale: 0.7 }, getViewport: () => ({ vw: 390, vh: 844 }) }), true);
    envLost.canvasListeners.webglcontextlost({ preventDefault() {} });
    assert.equal(getPixiStatus().active, false);
    assert.equal(getPixiWatchdogStatus().reason, 'context-lost');
    assert.equal(envLost.htmlClasses.has(PIXI_ACTIVE_CLASS), false);
    assert.equal(envLost.htmlClasses.has(PIXI_CATS_ACTIVE_CLASS), false);
    assert.equal(envLost.canvas.style.display, 'none');
    assert.equal(envLost.domActor.dataset.pixiReady, undefined);
    destroyPixiWorld();

    // 4) DOM 고양이가 존재하는데 틱은 도는데 워치독 시간 내 GPU 고양이가 0마리 → no-gpu-cats 폴백
    const envNoCats = setupMockEnv({ contextAlpha: true, domCats: 2, brokenImage: true });
    assert.equal(await initPixiWorld({
      camera: { x: 2420, y: 1580, scale: 0.7 },
      getViewport: () => ({ vw: 390, vh: 844 }),
      watchdogTimeoutMs: 60
    }), true);
    await new Promise((r) => setTimeout(r, 25));
    envNoCats.tickerHandlers[0]({ deltaMS: 25 });
    assert.equal(getPixiStatus().active, true, '타임아웃 전에는 아직 활성');
    await new Promise((r) => setTimeout(r, 45));
    envNoCats.tickerHandlers[0]({ deltaMS: 45 });
    assert.equal(getPixiStatus().active, false);
    assert.equal(getPixiStatus().backend, 'fallback');
    assert.equal(getPixiWatchdogStatus().reason, 'no-gpu-cats');
    assert.equal(envNoCats.htmlClasses.has(PIXI_ACTIVE_CLASS), false);
    assert.equal(envNoCats.htmlClasses.has(PIXI_CATS_ACTIVE_CLASS), false);
    assert.equal(envNoCats.canvas.style.display, 'none');
    assert.equal(envNoCats.domActor.dataset.pixiReady, undefined);
    destroyPixiWorld();

    // 5) 틱 자체가 멈춤(tick-stalled) → 워치독 폴백
    const envStall = setupMockEnv({ contextAlpha: true, domCats: 0 });
    assert.equal(await initPixiWorld({
      camera: { x: 2420, y: 1580, scale: 0.7 },
      getViewport: () => ({ vw: 390, vh: 844 }),
      watchdogTimeoutMs: 30
    }), true);
    await new Promise((r) => setTimeout(r, 50));
    const stallReason = checkPixiWatchdog();
    assert.equal(stallReason, 'tick-stalled');
    assert.equal(getPixiStatus().active, false);
    assert.equal(getPixiStatus().backend, 'fallback');
    assert.equal(envStall.htmlClasses.has(PIXI_ACTIVE_CLASS), false);
    assert.equal(envStall.htmlClasses.has(PIXI_CATS_ACTIVE_CLASS), false);
    assert.equal(envStall.canvas.style.display, 'none');
    destroyPixiWorld();
  } finally {
    destroyPixiWorld();
    globalThis.window = prevWin;
    globalThis.document = prevDoc;
    if (prevNavDesc) Object.defineProperty(globalThis, 'navigator', prevNavDesc);
    else delete globalThis.navigator;
    globalThis.Image = prevImage;
  }
});

test('v132 살아있는 마을 조명: 가로등·창문·가마솥 국소 빛 웅덩이 시간대별 강도·색온도', () => {
  assert.ok(VILLAGE_LIGHT_POOLS.length >= 10, '가로등·창문 국소 광원 다수 배치');
  for (const pool of VILLAGE_LIGHT_POOLS) {
    assert.ok(pool.width <= 260 && pool.height <= 200, `국소 크기 제한 준수: ${pool.id}`);
  }
  const dayLantern = computeLightPoolStyle(1.0, 0.4, 'day', 'lantern');
  const sunsetLantern = computeLightPoolStyle(1.0, 0.4, 'sunset', 'lantern');
  const nightLantern = computeLightPoolStyle(1.0, 0.4, 'night', 'lantern');
  assert.ok(nightLantern.alpha > sunsetLantern.alpha && sunsetLantern.alpha > dayLantern.alpha, '낮 < 황혼 < 밤 밝기');
  assert.notEqual(dayLantern.tint, nightLantern.tint, '낮/밤 색온도 차별화');
  assert.ok(nightLantern.alpha <= 0.55, '전체화면 블룸 방지 알파 상한');

  const winNight = computeLightPoolStyle(2.0, 1.1, 'night', 'window');
  const winDay = computeLightPoolStyle(2.0, 1.1, 'day', 'window');
  assert.ok(winNight.alpha > winDay.alpha && winNight.alpha <= 0.55);
});

test('v132 생동감 입자: 꽃가루·꽃잎·반딧불 궤적·나무 그늘·연못 반짝임·전경 깊이 순수 헬퍼', () => {
  // 반딧불 사인 궤적 + 위상 분산
  const f1 = computeFireflyMotion(1.2, { vx: 5, vy: -3, ph: 0.2, spd: 1.5 });
  const f2 = computeFireflyMotion(1.2, { vx: 5, vy: -3, ph: 3.3, spd: 1.5 });
  assert.notEqual(f1.pulse.toFixed(4), f2.pulse.toFixed(4), '반딧불 깜빡임 위상 분산');
  assert.ok(Number.isFinite(f1.trailOffsetX) && Number.isFinite(f1.trailOffsetY));

  // 낮 꽃가루 · 민들레
  const pol = computePollenDrift(2.0, { sw: 10, swf: 0.8, phase: 0.5, alpha: 0.5, isDandelion: true }, 'day');
  assert.ok(pol.gust > 0.5 && pol.alpha > 0 && pol.alpha <= 0.75);

  // 꽃잎 낙하 팔랑임
  const pet = computePetalFall(1.4, { sw: 14, swf: 1.2, size: 12, alpha: 0.65, phase: 0.3 });
  assert.ok(pet.scaleY > 0 && pet.scaleY <= pet.scaleX);

  // 나무 그늘 캐노피 sway
  assert.ok(CANOPY_SHADOW_SPOTS.length >= 6);
  const cDay = computeCanopySway(1.5, CANOPY_SHADOW_SPOTS[0], 'day', 'clear');
  const cNight = computeCanopySway(1.5, CANOPY_SHADOW_SPOTS[0], 'night', 'clear');
  const cRain = computeCanopySway(1.5, CANOPY_SHADOW_SPOTS[0], 'day', 'rain');
  assert.ok(cDay.alpha > 0 && cDay.alpha <= 0.24, '나무 그늘 과하지 않은 알파');
  assert.equal(cNight.alpha, 0, '밤에는 햇빛 나무 그늘 없음');
  assert.equal(cRain.alpha, 0, '비 올 때 그림자 없음');

  // 연못 물 반짝임 (시간차 점멸)
  assert.ok(VILLAGE_POND_CENTER.x === 1820 && VILLAGE_POND_CENTER.y === 1385);
  const wsA = computeWaterSparkle(1.0, { ph: 0.0, spd: 1.8, alpha: 0.8 }, 'day');
  const wsB = computeWaterSparkle(1.0, { ph: Math.PI, spd: 1.8, alpha: 0.8 }, 'day');
  assert.ok(wsA.alpha > 0.3 && wsB.alpha === 0, '시간차 위상 분리 점멸');

  // 전경 하단 풀잎·꽃 실루엣 (패럴랙스 > 1.0, 하단 가장자리만, 낮은 투명도)
  assert.ok(PIXI_PARALLAX.fg > PIXI_PARALLAX.world, '전경 패럴랙스가 월드보다 빠르게 이동');
  const fg = computeForegroundFoliagePose(1.2, { x: 2400, bottomMargin: 4, alpha: 0.22, spd: 1.1, phase: 0.5 }, { x0: 2000, x1: 2800, y0: 1000, y1: 1800 }, 'day');
  assert.equal(fg.y, 1796, '화면 하단 가장자리 배치');
  assert.ok(fg.alpha > 0 && fg.alpha <= 0.28, '투명도 낮게 유지');
});

test('v132 고양이 모션 강화 & 대표 고양이 링/반짝임 궤적 순수 헬퍼', () => {
  const {
    computeWalkBounceSync,
    computeEarTwitch,
    nextEarTwitchDelay,
    computeTailSway,
    resolveCatDepthScale,
    computeGallop
  } = catMotionMathApi;

  // 걷기 바운스-스쿼시 동기화
  const wbStill = computeWalkBounceSync(1.0, 0);
  assert.equal(wbStill.bounceY, 0);
  const wbMove = computeWalkBounceSync(Math.PI / 2, 1);
  assert.ok(wbMove.bounceY < 0 && wbMove.scaleY > 1);

  // 정지 시 귀 쫑긋 펄스 & 랜덤 간격
  const earOff = computeEarTwitch(-1);
  assert.equal(earOff.active, false);
  assert.equal(earOff.scaleY, 1);
  const earOn = computeEarTwitch(0.16, 0.32);
  assert.equal(earOn.active, true);
  assert.ok(earOn.scaleY > 1 && earOn.scaleY <= 1.02, '귀 쫑긋 시 미세 세로 스케일 펄스');
  const d0 = nextEarTwitchDelay(1.2, 0);
  const d1 = nextEarTwitchDelay(1.2, 1);
  assert.ok(d0 >= 6 && d0 <= 14 && d0 !== d1, '랜덤 간격 6~14초');

  // 꼬리 느낌 미세 회전 sway (sleep 가중 0)
  const tailIdle = computeTailSway(1.1, 0.4, 'idle');
  const tailSleep = computeTailSway(1.1, 0.4, 'sleep');
  const tailRun = computeTailSway(1.1, 0.4, 'run');
  assert.ok(Math.abs(tailIdle.tiltDeg) > 0 && Math.abs(tailIdle.tiltDeg) <= 0.56);
  assert.equal(tailSleep.tiltDeg, 0);
  assert.equal(tailRun.tiltDeg, 0);

  // y좌표 원근 스케일 & 그림자 크기 연동
  const farCat = resolveCatDepthScale({ y: 1400 }, 1382, 2085);
  const nearCat = resolveCatDepthScale({ y: 2050 }, 1382, 2085);
  assert.ok(nearCat.depth > farCat.depth);
  assert.ok(nearCat.shadowScale > farCat.shadowScale, '원근 스케일과 그림자 크기 연동');

  // 절제된 달리기 갤럽
  const gRun = computeGallop(Math.PI / 2, 1.7);
  assert.ok(-gRun.arcY >= 5.0 && -gRun.arcY <= 6.5, `달리기 갤럽 도약: ${-gRun.arcY}`);

  // 대표 고양이 발밑 금빛 링 펄스 + 작은 반짝임 궤적
  const ringDay = computeRepRingPulse(1.0, 0.3, 'day');
  const ringNight = computeRepRingPulse(1.0, 0.3, 'night');
  assert.ok(ringDay.alpha >= 0.12 && ringDay.alpha <= 0.20, `낮 링 알파: ${ringDay.alpha}`);
  assert.ok(ringNight.alpha > ringDay.alpha && ringNight.alpha <= 0.38, `밤 링 알파 상한: ${ringNight.alpha}`);
  assert.ok(ringDay.scaleY < ringDay.scaleX, '바닥 타원 링 비율');

  const sp0 = computeRepSparkleOrbit(1.2, 0.5, 0, 2, 104, 1);
  const sp1 = computeRepSparkleOrbit(1.2, 0.5, 1, 2, 104, 1);
  assert.notEqual(sp0.x.toFixed(2), sp1.x.toFixed(2), '반짝임 궤적 위상 분산');
  assert.ok(sp0.size >= 7 && sp0.size <= 10, `반짝임 크기: ${sp0.size}`);
  assert.ok(sp0.alpha >= 0 && sp0.alpha <= 0.45, `반짝임 알파 상한: ${sp0.alpha}`);
});

test('v132 전문가 비판 반영 검증: 베일 감량 · 모션 상한 · 시간대 lerp · 날씨 off 게이트 · 중앙 풍성함', async () => {
  // P0-1: mid 점 입자 총량 하드캡 (모바일 20 / 데스크톱 28)
  const capMob = capMidPointCounts({ motes: 18, pollen: 12, petals: 6 }, true);
  assert.ok(capMob.motes + capMob.pollen + capMob.petals <= 20, '모바일 mid 점 입자 총량 <= 20');
  const capDesk = capMidPointCounts({ motes: 18, pollen: 12, petals: 6 }, false);
  assert.ok(capDesk.motes + capDesk.pollen + capDesk.petals <= 28, '데스크톱 mid 점 입자 총량 <= 28');

  // P0-2 & P2: 전경 풀잎 가장자리 고정 frac + 60px wrap 경계 페이드 + 알파 하한 0.08 제거
  assert.deepEqual([...FG_EDGE_FRACS], [0.06, 0.18, 0.82, 0.94]);
  const fgEdgeIn = computeForegroundFoliagePose(0.5, { x: 2060, alpha: 0.07 }, { x0: 2000, x1: 2800, y0: 1000, y1: 1800 }, 'day');
  assert.ok(Math.abs(fgEdgeIn.alpha - 0.07) < 1e-6, '알파 하한 0.08 제거 확인');
  const fgEdgeMid = computeForegroundFoliagePose(0.5, { x: 1970, alpha: 0.10 }, { x0: 2000, x1: 2800, y0: 1000, y1: 1800 }, 'day');
  assert.ok(Math.abs(fgEdgeMid.alpha - 0.05) < 1e-6, 'wrap 30px 지점 50% 페이드');
  const fgEdgeOut = computeForegroundFoliagePose(0.5, { x: 1940, alpha: 0.10 }, { x0: 2000, x1: 2800, y0: 1000, y1: 1800 }, 'day');
  assert.equal(fgEdgeOut.alpha, 0, 'wrap 60px 경계 완전 페이드 아웃');

  // P0-3: 걷기 총 홉 <= 3.2px, scaleY 피크-피크 <= 4.5%, 달리기 총 홉 <= 13px, 틸트 진동 <= 3°
  const { computeSquashStretch, computeWalkBounceSync, computeTailSway, computeGallop } = catMotionMathApi;
  let maxWalkHop = 0, minWalkSy = 9, maxWalkSy = 0;
  let maxRunHop = 0, maxRunTiltOsc = 0;
  for (let i = 0; i < 128; i++) {
    const ph = (i / 128) * Math.PI * 2;
    const sqW = computeSquashStretch(ph, 1, 'walk');
    const wb = computeWalkBounceSync(ph, 1);
    const tailW = computeTailSway(i * 0.05, 0.3, 'walk');
    const walkHop = -(sqW.hopY + wb.bounceY + tailW.bobY);
    const walkSy = sqW.scaleY * wb.scaleY;
    maxWalkHop = Math.max(maxWalkHop, walkHop);
    minWalkSy = Math.min(minWalkSy, walkSy);
    maxWalkSy = Math.max(maxWalkSy, walkSy);

    const sqR = computeSquashStretch(ph, 1, 'run');
    const gal = computeGallop(ph, 1.7);
    maxRunHop = Math.max(maxRunHop, -(sqR.hopY + gal.arcY));
    maxRunTiltOsc = Math.max(maxRunTiltOsc, Math.abs(gal.tiltOsc));
  }
  assert.ok(maxWalkHop <= 3.2, `걷기 총 홉 <= 3.2px (${maxWalkHop.toFixed(3)})`);
  assert.ok((maxWalkSy - minWalkSy) <= 0.045, `걷기 scaleY 피크-피크 <= 4.5% (${((maxWalkSy - minWalkSy) * 100).toFixed(2)}%)`);
  assert.ok(maxRunHop <= 13, `달리기 총 홉 <= 13px (${maxRunHop.toFixed(3)})`);
  assert.ok(maxRunTiltOsc <= 3, `달리기 틸트 진동 <= 3° (${maxRunTiltOsc.toFixed(3)})`);

  // P0-5: lantern_n1/n2 제거 · 낮 0 · 아침 0.02 · sunset/night 수치 · mood 60-90초 lerp
  const poolIds = VILLAGE_LIGHT_POOLS.map((p) => p.id);
  assert.equal(poolIds.includes('lantern_n1'), false, '하늘 좌표 lantern_n1 제거');
  assert.equal(poolIds.includes('lantern_n2'), false, '하늘 좌표 lantern_n2 제거');
  assert.equal(computeLightPoolStyle(1.0, 0.2, 'day', 'lantern').alpha, 0);
  assert.equal(computeLightPoolStyle(1.0, 0.2, 'day', 'window').alpha, 0);
  assert.equal(computeLightPoolStyle(1.0, 0.2, 'morning', 'lantern').alpha, 0.02);
  const sl = computeLightPoolStyle(1.0, 0.2, 'sunset', 'lantern');
  assert.ok(sl.alpha >= 0.10 && sl.alpha <= 0.14);
  const nl = computeLightPoolStyle(1.0, 0.2, 'night', 'lantern');
  assert.ok(nl.alpha >= 0.18 && nl.alpha <= 0.24);
  const nw = computeLightPoolStyle(1.0, 0.2, 'night', 'window');
  assert.ok(nw.alpha >= 0.20 && nw.alpha <= 0.25);

  assert.ok(MOOD_LERP_DURATION_S >= 60 && MOOD_LERP_DURATION_S <= 90, `mood lerp 시간 60-90초 (${MOOD_LERP_DURATION_S})`);
  const mt = createMoodTransition('sunset');
  stepMoodTransition(mt, 'night', MOOD_LERP_DURATION_S / 2);
  assert.equal(mt.from, 'sunset');
  assert.equal(mt.to, 'night');
  assert.ok(Math.abs(mt.t - 0.5) < 1e-6);
  const blendedPool = computeLightPoolStyleBlended(1.0, 0.2, 'night', mt, 'lantern');
  assert.ok(blendedPool.alpha > sl.alpha && blendedPool.alpha < nl.alpha, 'mood 전환 중 빛 웅덩이 알파 lerp');

  // P1: 캐노피(6개, 알파<=0.10) · 반딧불(pulse>=0.02, halo 1.9-2.3) · 연못(알파<=0.5, 회전 0)
  assert.equal(CANOPY_SHADOW_SPOTS.length, 6);
  const canDay = computeCanopySway(1.2, CANOPY_SHADOW_SPOTS[0], 'day', 'clear');
  assert.ok(canDay.alpha > 0 && canDay.alpha <= 0.10, `캐노피 알파 <= 0.10 (${canDay.alpha})`);
  const ff = computeFireflyMotion(1.2, { vx: 4, vy: -2, ph: 0.5, spd: 1.8 });
  assert.ok(ff.pulse >= 0.02 && ff.haloScale >= 1.9 && ff.haloScale <= 2.3);
  const ws = computeWaterSparkle(1.5, { ph: 0.2, spd: 1.7, alpha: 0.5 }, 'day');
  assert.ok(ws.alpha <= 0.5 && ws.rotation === 0, '연못 반짝임 알파 <= 0.5 & 회전 고정');

  // 첫 화면 중앙(2100-2750, 1200-1950) 국소 따뜻한 빛 · 작은 반짝임 배치 검증
  for (const spot of VILLAGE_CENTER_WARM_SPOTS) {
    assert.ok(spot.x >= 2100 && spot.x <= 2750 && spot.y >= 1200 && spot.y <= 1950, `중앙 따뜻한 빛 범위: ${spot.x},${spot.y}`);
    assert.ok(spot.alpha <= 0.12 && spot.size <= 160, '베일이 되지 않는 국소 크기·알파');
  }
  for (const sp of VILLAGE_CENTER_SPARKLES) {
    assert.ok(sp.x >= 2100 && sp.x <= 2750 && sp.y >= 1200 && sp.y <= 1950, `중앙 반짝임 범위: ${sp.x},${sp.y}`);
    assert.ok(sp.size <= 10);
  }

  // P0-4 & P0-5: sleep/run 중 대표 링·반짝임 끄기 + weather off 시 전부 게이트
  class MockNode {
    constructor() {
      this.children = []; this.parent = null;
      this.x = 0; this.y = 0; this.width = 0; this.height = 0;
      this.alpha = 1; this.visible = true; this.rotation = 0; this.zIndex = 0;
      this.scale = { set: (sx, sy) => { this.sx = sx; this.sy = sy == null ? sx : sy; } };
      this.anchor = { set: (ax, ay) => { this.ax = ax; this.ay = ay; } };
    }
    addChild(c) { c.parent = this; this.children.push(c); return c; }
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; }
    destroy() { this.children = []; }
  }
  class MockSprite extends MockNode {
    constructor(tex) { super(); this.texture = tex; }
  }
  const EMPTY = { width: 1, height: 1, source: { update() {} }, destroy() {} };
  const MockPIXI = {
    Container: MockNode,
    Sprite: MockSprite,
    Texture: { EMPTY, from(src) { return { width: 128, height: 128, src, source: { update() {} }, destroy() {} }; } }
  };
  const prevImage = globalThis.Image;
  globalThis.Image = class MockImage {
    constructor() { this.naturalWidth = 128; this.complete = true; }
    decode() { return Promise.resolve(); }
    set src(v) { this._src = v; }
    get src() { return this._src; }
  };
  try {
    const catsLayer = new MockNode();
    const glowLayer = new MockNode();
    let curState = 'idle';
    const snap = () => [{ id: 'mochi', catId: 'mochi', kind: 'world', zoneId: null, x: 2420, y: 1850, facing: 1, state: curState, costume: 'none', isRepresentative: true, baseW: 104, depthScale: 1, zi: 1850, petUntil: 0, paused: false }];
    initPixiCats({ PIXI: MockPIXI, catsLayer, glowLayer, emitters: PIXI_EMITTERS, getCatsSnapshot: snap });
    updatePixiCats(16.7, 1.0, { cam: { x: 2420, y: 1850, scale: 1 }, vw: 400, vh: 800, mood: 'night', weather: 'night', fxActive: true });
    await new Promise((r) => setTimeout(r, 10));

    // idle + night: repGlow · repRing · repSparkles 는 fx(glowLayer)에 격리되어 활성 (catsLayer add-blend 0건)
    updatePixiCats(16.7, 1.05, { cam: { x: 2420, y: 1850, scale: 1 }, vw: 400, vh: 800, mood: 'night', weather: 'night', fxActive: true });
    const countAddBlend = (node) => {
      let n = node.blendMode === 'add' ? 1 : 0;
      for (const ch of (node.children || [])) n += countAddBlend(ch);
      return n;
    };
    assert.equal(countAddBlend(catsLayer), 0, 'world(catsLayer) 내 add-blend 스프라이트 0건 (배칭 보호)');
    const landmarkCount = 3 + VILLAGE_LIGHT_POOLS.length;
    const repGlowSp = glowLayer.children[landmarkCount];
    const repRingSp = glowLayer.children[landmarkCount + 1];
    const repSparkle0 = glowLayer.children[landmarkCount + 2];
    assert.equal(repGlowSp.blendMode, 'add', '대표 글로우는 fx(glowLayer)에 add 블렌드');
    assert.equal(repRingSp.visible, true, 'idle 중 대표 링 활성');
    assert.equal(repGlowSp.x, 2420, 'fx(glowLayer) 대표 글로우 월드 X 동기화');

    // sleep 중 링·반짝임 OFF
    curState = 'sleep';
    updatePixiCats(16.7, 1.10, { cam: { x: 2420, y: 1850, scale: 1 }, vw: 400, vh: 800, mood: 'night', weather: 'night', fxActive: true });
    assert.equal(repRingSp.visible, false, 'sleep 중 대표 링 끄기');
    assert.equal(repSparkle0.visible, false, 'sleep 중 대표 반짝임 끄기');

    // run 중 링·반짝임 OFF
    curState = 'run';
    updatePixiCats(16.7, 1.15, { cam: { x: 2420, y: 1850, scale: 1 }, vw: 400, vh: 800, mood: 'night', weather: 'night', fxActive: true });
    assert.equal(repRingSp.visible, false, 'run 중 대표 링 끄기');
    assert.equal(repSparkle0.visible, false, 'run 중 대표 반짝임 끄기');

    // weather off 시 pools·landmark·rep 링 전부 게이트
    curState = 'idle';
    updatePixiCats(16.7, 1.20, { cam: { x: 2420, y: 1850, scale: 1 }, vw: 400, vh: 800, mood: 'night', weather: 'off', fxActive: false });
    assert.equal(getPixiCatsStatus().glows, 0, '날씨 off 시 모든 글로우·풀·대표 링 게이트');
    assert.equal(repGlowSp.visible, false);
    assert.equal(repRingSp.visible, false);
    destroyPixiCats();
  } finally {
    globalThis.Image = prevImage;
  }
});

test('PixiJS v8 원칙 갭 반영: high-performance · webgl 고정 근거 · 5단계 매핑 · add-blend 배칭 · boundsArea/filterArea · ParticleContainer', async () => {
  // 1) 정적 검증: powerPreference high-performance 및 webgl vs webgpu 근거 주석
  const pixiWorldSrc = fs.readFileSync(new URL('../js/pixiWorld.js', import.meta.url), 'utf8');
  assert.ok(pixiWorldSrc.includes("powerPreference: 'high-performance'"), "pixiWorld powerPreference: 'high-performance'");
  assert.ok(pixiWorldSrc.includes("preference: 'webgl'"), "pixiWorld preference: 'webgl' 유지");
  assert.ok(/webgpu/i.test(pixiWorldSrc), 'pixiWorld 에 webgl 고정 vs webgpu 근거 주석 포함');

  // 2) 5단계 레이어 상수 매핑 검증
  assert.deepEqual([...PIXI_STAGE_LAYERS.bg], ['far', 'mid', 'near']);
  assert.deepEqual([...PIXI_STAGE_LAYERS.world], ['roam', 'cats', 'world']);
  assert.deepEqual([...PIXI_STAGE_LAYERS.fx], ['groundFx', 'catsGlow', 'fg']);
  assert.deepEqual([...PIXI_STAGE_LAYERS.particle], ['weather']);
  assert.equal(PIXI_STAGE_LAYERS.hud, 'DOM');

  // 3) 런타임 검증: 5단계 스냅샷 · bg/world add-blend 0건 · fx/particle boundsArea/filterArea · weather ParticleContainer
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  const prevNavDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const prevImage = globalThis.Image;

  class MockRect {
    constructor(x = 0, y = 0, width = 0, height = 0) {
      this.x = x; this.y = y; this.width = width; this.height = height;
    }
  }
  class MockNode {
    constructor() {
      this.children = []; this.parent = null;
      this.x = 0; this.y = 0; this.width = 0; this.height = 0;
      this.alpha = 1; this.visible = true; this.rotation = 0; this.zIndex = 0;
      this.scale = { x: 1, y: 1, set: (sx, sy) => { this.scale.x = sx; this.scale.y = sy == null ? sx : sy; } };
      this.anchor = { set: (ax, ay) => { this.ax = ax; this.ay = ay; } };
    }
    addChild(c) { c.parent = this; this.children.push(c); return c; }
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; }
    destroy() { this.children = []; }
  }
  class MockSprite extends MockNode {
    constructor(tex) { super(); this.texture = tex; }
  }
  class MockParticle {
    constructor(opts = {}) {
      Object.assign(this, { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, tint: 0xffffff, alpha: 1 }, opts);
    }
  }
  class MockParticleContainer extends MockNode {
    constructor(opts = {}) {
      super();
      this.texture = opts.texture || null;
      this.dynamicProperties = opts.dynamicProperties || {};
      this.particleChildren = [];
    }
    addParticle(p) { this.particleChildren.push(p); return p; }
    addChild() { throw new Error('ParticleContainer.addChild() is not available'); }
  }

  let capturedInitCfg = null;
  let capturedApp = null;
  const glStub = {
    getContextAttributes: () => ({ alpha: true }),
    getExtension: () => ({ loseContext() {} })
  };
  const canvas = {
    width: 400, height: 800, style: {}, dataset: {}, parentNode: null,
    setAttribute() {}, addEventListener() {}, removeEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 800 })
  };
  const mountEl = {
    id: 'pixiWorldMount', children: [],
    appendChild(el) { el.parentNode = this; this.children.push(el); },
    removeChild(el) { const i = this.children.indexOf(el); if (i >= 0) this.children.splice(i, 1); el.parentNode = null; }
  };
  const EMPTY = { width: 1, height: 1, source: { update() {} }, destroy() {} };

  class MockApplication {
    async init(cfg) {
      capturedInitCfg = cfg;
      capturedApp = this;
      this.canvas = canvas;
      this.stage = new MockNode();
      this.ticker = { add() {}, start() {}, stop() {} };
      this.renderer = {
        type: 1, resolution: cfg.resolution, gl: glStub,
        background: { alpha: 0, clearBeforeRender: true },
        resize() {}, render() {}
      };
    }
    destroy() {}
  }

  try {
    destroyPixiWorld();
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { userAgent: 'Mozilla/5.0 (Linux; Android 14)', platform: 'Linux armv8l', maxTouchPoints: 5 }
    });
    globalThis.Image = class MockImage {
      constructor() { this.naturalWidth = 128; this.complete = true; }
      decode() { return Promise.resolve(); }
      set src(v) { this._src = v; }
      get src() { return this._src; }
    };
    globalThis.document = {
      hidden: false,
      head: { appendChild() {} },
      documentElement: { classList: { add() {}, remove() {}, toggle() {} } },
      createElement: () => ({
        width: 0, height: 0, style: {},
        getContext: (kind) => kind === '2d'
          ? {
              createRadialGradient: () => ({ addColorStop() {} }),
              createLinearGradient: () => ({ addColorStop() {} }),
              fillRect() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
              beginPath() {}, arc() {}, fill() {}, moveTo() {}, lineTo() {}, stroke() {}
            }
          : glStub
      }),
      getElementById: (id) => (id === 'pixiWorldMount' ? mountEl : null),
      querySelector: (sel) => (sel === '#pixiWorldMount' ? mountEl : null),
      querySelectorAll: () => [],
      addEventListener() {},
      removeEventListener() {}
    };
    globalThis.window = {
      innerWidth: 400,
      innerHeight: 800,
      devicePixelRatio: 2,
      PIXI: {
        VERSION: '8.24.0',
        Application: MockApplication,
        Container: MockNode,
        Sprite: MockSprite,
        Rectangle: MockRect,
        ParticleContainer: MockParticleContainer,
        Particle: MockParticle,
        Texture: {
          EMPTY,
          from(src) { return { width: src && src.width ? src.width : 128, height: src && src.height ? src.height : 128, src, source: { update() {} }, destroy() {} }; }
        }
      },
      addEventListener() {},
      removeEventListener() {}
    };

    const ok = await initPixiWorld({
      camera: { x: 2420, y: 1580, scale: 0.7 },
      getViewport: () => ({ vw: 400, vh: 800 })
    });
    assert.equal(ok, true);
    assert.equal(capturedInitCfg.powerPreference, 'high-performance');
    assert.equal(capturedInitCfg.preference, 'webgl');

    // 5단계 스냅샷 검증
    const snap = getPixiLayerSnapshot();
    assert.ok(snap && snap.stages, 'getPixiLayerSnapshot().stages 존재');
    assert.deepEqual(Object.keys(snap.stages.bg), ['far', 'mid', 'near']);
    assert.deepEqual(Object.keys(snap.stages.world), ['roam', 'cats', 'world']);
    assert.deepEqual(Object.keys(snap.stages.fx), ['groundFx', 'catsGlow', 'fg']);
    assert.deepEqual(Object.keys(snap.stages.particle), ['weather']);
    assert.equal(snap.stages.hud, 'DOM');
    assert.ok(snap.roam, 'roam 레이어 스냅샷 포함');

    // 배칭 검증: bg(far/mid/near) · world(roam/cats/world) 에 add-blend 0건
    const byLabel = new Map(capturedApp.stage.children.map((c) => [c.label, c]));
    const countAdd = (node) => {
      let n = node.blendMode === 'add' ? 1 : 0;
      for (const ch of (node.children || [])) n += countAdd(ch);
      return n;
    };
    for (const label of ['bg:far', 'bg:mid', 'bg:near', 'world:roam', 'world:cats', 'world:world']) {
      const container = byLabel.get(label);
      assert.ok(container, `컨테이너 존재: ${label}`);
      assert.equal(countAdd(container), 0, `${label} 에 add-blend 스프라이트 0건 (배칭 보호)`);
    }
    assert.ok(countAdd(byLabel.get('fx:catsGlow')) > 0, 'fx:catsGlow 에 add-blend 글로우/파티클 격리');
    assert.ok(countAdd(byLabel.get('fx:groundFx')) > 0, 'fx:groundFx 에 add-blend 반짝임/온기 격리');

    // 고정 boundsArea / filterArea 검증 (fx · particle 컨테이너)
    for (const label of ['fx:groundFx', 'fx:catsGlow', 'fx:fg', 'particle:weather']) {
      const container = byLabel.get(label);
      assert.ok(container.boundsArea instanceof MockRect && container.boundsArea.width > 0 && container.boundsArea.height > 0, `${label} 고정 boundsArea 설정`);
      assert.ok(container.filterArea instanceof MockRect && container.filterArea.width > 0 && container.filterArea.height > 0, `${label} 고정 filterArea 설정`);
    }
    const weatherC = byLabel.get('particle:weather');
    assert.equal(weatherC.boundsArea.width, 400);
    assert.equal(weatherC.boundsArea.height, 800);

    // ParticleContainer 날씨 파티클 검증
    assert.equal(getPixiPerfSnapshot().weatherParticleContainer, true, 'Pixi v8 ParticleContainer 활성화');
    assert.ok(weatherC.children.length >= 2, 'rain + snow ParticleContainer 부착');
    for (const pc of weatherC.children) {
      assert.ok(pc instanceof MockParticleContainer, 'weather 자식이 ParticleContainer 인스턴스');
      assert.ok(pc.boundsArea instanceof MockRect, 'ParticleContainer 고정 boundsArea 설정');
    }

    destroyPixiWorld();
  } finally {
    destroyPixiWorld();
    globalThis.window = prevWin;
    globalThis.document = prevDoc;
    if (prevNavDesc) Object.defineProperty(globalThis, 'navigator', prevNavDesc);
    else delete globalThis.navigator;
    globalThis.Image = prevImage;
  }
});
