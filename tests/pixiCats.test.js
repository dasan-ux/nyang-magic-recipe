// 냥이네 마법의 레시피 v130-gpu — PixiJS WebGL 월드 고양이 스프라이트 단위 테스트 (node --test 실행)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  PIXI_CATS_ACTIVE_CLASS,
  ZONE_MASCOT_FILE_KEY,
  parseActorTransform,
  readActorStateFromClass,
  resolveCatPoseKey,
  resolveCatPoseSrc,
  computeWorldViewBounds,
  isCatInViewBounds,
  computeCatContainerLayout,
  computeCostumeSpriteBox,
  computeLocalGlowPulse,
  initPixiCats,
  updatePixiCats,
  onPixiCatsContextLost,
  onPixiCatsContextRestored,
  destroyPixiCats,
  getPixiCatsStatus
} from '../js/pixiCats.js';
import { getPixiStatus, getPixiLayerSnapshot, PIXI_EMITTERS } from '../js/pixiWorld.js';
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

test('정적 무결성: sw.js(v130-gpu·프리캐시) · styles.css(GPU 모드 visibility) · CDN·강제레이아웃 금지', () => {
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v130-gpu';"));
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.ok(assets.includes('js/pixiCats.js'), 'sw.js 프리캐시에 js/pixiCats.js 포함');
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
