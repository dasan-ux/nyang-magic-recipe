// 냥이네 마법의 레시피 — 마법의 가마솥 GPU 스테이지(magicStage.js) 단위·통합 테스트
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  MAGIC_STAGE_DEFAULT_W,
  MAGIC_STAGE_DEFAULT_H,
  MAGIC_STAGE_GPU_CLASS,
  MAGIC_STAGE_MAX_FPS,
  MAGIC_STAGE_CENTER_GLOW_ALPHA_CAP,
  MAGIC_STAGE_ASSETS,
  MAGIC_STAGE_CAT_SPECS,
  resolveMagicStageCatSrc,
  resolveMagicStagePropSrc,
  canMountMagicStage,
  computeStageLayout,
  computeStirringPose,
  computeLadleTransform,
  stepSteamParticle,
  stepBubbleParticle,
  computeLocalGlowPulse,
  computeCauldronGlowAlphas,
  mountMagicStage,
  destroyMagicStage,
  getMagicStageStatus,
  triggerMagicStageBurst
} from '../js/magicStage.js';
import { setPixiWorldPaused, getPixiStatus, destroyPixiWorld } from '../js/pixiWorld.js';
import { renderMergeView } from '../js/views/mergeView.js';
import { createInitialState } from '../js/storage.js';

function makeMockElement(w = 360, h = 216) {
  const classes = new Set();
  const children = [];
  return {
    clientWidth: w,
    clientHeight: h,
    children,
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c)
    },
    appendChild(node) {
      if (node.parentNode && node.parentNode.removeChild) {
        node.parentNode.removeChild(node);
      }
      node.parentNode = this;
      children.push(node);
      return node;
    },
    removeChild(node) {
      const i = children.indexOf(node);
      if (i >= 0) children.splice(i, 1);
      node.parentNode = null;
      return node;
    }
  };
}

function makeMockPixi({ initDelayPromise = null } = {}) {
  class MockNode {
    constructor() {
      this.children = [];
      this.parent = null;
      this.x = 0; this.y = 0; this.width = 0; this.height = 0;
      this.alpha = 1; this.visible = true; this.rotation = 0; this.tint = 0xffffff;
      this.eventMode = 'auto';
      this.interactiveChildren = true;
      this.sx = 1; this.sy = 1;
      this.scale = {
        get x() { return this._p.sx; },
        get y() { return this._p.sy; },
        _p: this,
        set: (sx, sy) => {
          this.sx = sx;
          this.sy = sy == null ? sx : sy;
        }
      };
      this.anchor = { set: (ax, ay) => { this.ax = ax; this.ay = ay; } };
    }
    addChild(c) { c.parent = this; this.children.push(c); return c; }
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; }
    destroy() { this.children = []; }
  }
  class MockSprite extends MockNode {
    constructor(tex) { super(); this.texture = tex; }
  }
  const EMPTY = { width: 1, height: 1, destroyed: false, destroy() { this.destroyed = true; } };
  let appInstances = 0;
  let lastApp = null;
  const allApps = [];

  class MockApp {
    constructor() {
      appInstances += 1;
      lastApp = this;
      allApps.push(this);
      this.stage = new MockNode();
      this.destroyed = false;
      this.tickFns = [];
      this.tickerRunning = false;
      this.ticker = {
        maxFPS: 0,
        add: (fn) => { this.tickFns.push(fn); },
        remove: (fn) => {
          const i = this.tickFns.indexOf(fn);
          if (i >= 0) this.tickFns.splice(i, 1);
        },
        start: () => { this.tickerRunning = true; },
        stop: () => { this.tickerRunning = false; }
      };
      this.renderer = {
        type: 1,
        width: MAGIC_STAGE_DEFAULT_W,
        height: MAGIC_STAGE_DEFAULT_H,
        resize: (w, h) => { this.renderer.width = w; this.renderer.height = h; }
      };
      const listeners = new Map();
      const canvasClasses = new Set();
      this.canvas = {
        parentNode: null,
        style: {},
        dataset: {},
        attrs: {},
        classList: {
          add: (c) => canvasClasses.add(c),
          remove: (c) => canvasClasses.delete(c),
          contains: (c) => canvasClasses.has(c)
        },
        setAttribute(k, v) { this.attrs[k] = v; },
        addEventListener(ev, fn) { listeners.set(ev, fn); },
        removeEventListener(ev) { listeners.delete(ev); },
        dispatch(ev, payload) {
          const fn = listeners.get(ev);
          if (fn) fn(payload || { preventDefault() {} });
        }
      };
    }
    async init(cfg) {
      if (initDelayPromise) await initDelayPromise();
      this.initCfg = cfg;
      this.renderer.width = cfg.width;
      this.renderer.height = cfg.height;
    }
    destroy() {
      this.destroyed = true;
      this.tickerRunning = false;
    }
  }

  const MockPIXI = {
    Application: MockApp,
    Container: MockNode,
    Sprite: MockSprite,
    Rectangle: class MockRect {
      constructor(x = 0, y = 0, width = 0, height = 0) {
        this.x = x; this.y = y; this.width = width; this.height = height;
      }
    },
    Texture: {
      EMPTY,
      from(src) {
        return { width: 256, height: 256, src, destroyed: false, destroy() { this.destroyed = true; } };
      }
    }
  };
  return {
    MockPIXI,
    getAppInstances: () => appInstances,
    getLastApp: () => lastApp,
    getAllApps: () => allApps
  };
}

test('magicStage 자산 검증: assets/roam svg 고양이 2종 + prop-pot/lantern/tree 실파일 존재', () => {
  assert.equal(MAGIC_STAGE_CAT_SPECS.length, 2);
  assert.notEqual(MAGIC_STAGE_CAT_SPECS[0].phase, MAGIC_STAGE_CAT_SPECS[1].phase, '2마리 위상 분리');
  assert.notEqual(MAGIC_STAGE_CAT_SPECS[0].speedMult, MAGIC_STAGE_CAT_SPECS[1].speedMult, '2마리 속도 분리');

  const urls = [
    MAGIC_STAGE_ASSETS.pot,
    MAGIC_STAGE_ASSETS.lantern,
    MAGIC_STAGE_ASSETS.tree,
    MAGIC_STAGE_ASSETS.catLeft,
    MAGIC_STAGE_ASSETS.catRight,
    resolveMagicStageCatSrc('orange', 'sit'),
    resolveMagicStageCatSrc('cream', 'sit'),
    resolveMagicStagePropSrc('pot'),
    resolveMagicStagePropSrc('lantern'),
    resolveMagicStagePropSrc('tree')
  ];
  for (const url of urls) {
    assert.ok(url.endsWith('.svg'), `SVG 자산 사용: ${url}`);
    const rel = url.replace(/^\.\//, '');
    assert.ok(fs.existsSync(new URL(`../${rel}`, import.meta.url)), `실파일 존재: ${rel}`);
  }
});

test('magicStage 순수 헬퍼: 배치 레이아웃 · 2마리 젓기 · 국자 림 안쪽 궤적 · 김/거품 · 국소 글로우 <= 0.4 캡', () => {
  const layout = computeStageLayout(380, 260);
  assert.equal(layout.w, 380);
  assert.equal(layout.h, 260);
  assert.equal(layout.cats.length, 2);
  assert.equal(layout.trees.length, 2);
  assert.equal(layout.lanterns.length, 2);
  assert.ok(layout.cats[0].x < layout.cauldron.x && layout.cats[1].x > layout.cauldron.x, '고양이 2마리가 가마솥 좌·우 배치');
  assert.ok(layout.cauldron.size > layout.cats[0].size, '가마솥이 고양이보다 크게 배치');
  assert.ok(layout.moon.radius >= 14, '달 반지름 유효');
  assert.ok(layout.moon.y <= layout.h * 0.30, `달은 상단 밤하늘에 노출(y=${layout.moon.y.toFixed(1)})`);

  // 몸통 기울임: 왼쪽 고양이는 오른쪽(+각도)으로, 오른쪽 고양이는 왼쪽(-각도)으로 기울임
  const leftSamples = [0, 0.4, 0.8, 1.2, 1.6].map((t) => computeStirringPose(t, MAGIC_STAGE_CAT_SPECS[0]));
  const rightSamples = [0, 0.4, 0.8, 1.2, 1.6].map((t) => computeStirringPose(t, MAGIC_STAGE_CAT_SPECS[1]));
  const leftAvgRot = leftSamples.reduce((s, p) => s + p.rotation, 0) / leftSamples.length;
  const rightAvgRot = rightSamples.reduce((s, p) => s + p.rotation, 0) / rightSamples.length;
  assert.ok(leftAvgRot > 0, `왼쪽 고양이 안쪽 기울임(${leftAvgRot.toFixed(3)}) > 0`);
  assert.ok(rightAvgRot < 0, `오른쪽 고양이 안쪽 기울임(${rightAvgRot.toFixed(3)}) < 0`);

  // 국자 궤적: 전 구간(t=0..4)에서 좌·우 국자 끝(tipX)이 반드시 가마솥 림 안쪽(rimRx 이내)에 위치
  for (const catDef of layout.cats) {
    for (let t = 0; t <= 4.0; t += 0.2) {
      const ladle = computeLadleTransform(t, catDef, layout.cauldron);
      const dx = Math.abs(ladle.tipX - layout.cauldron.x);
      assert.ok(dx <= layout.cauldron.rimRx, `${catDef.id} 국자 tipX(${ladle.tipX.toFixed(1)}) 가 림 안쪽(dx=${dx.toFixed(1)} <= ${layout.cauldron.rimRx.toFixed(1)})`);
      assert.ok(Math.abs(ladle.tipY - layout.cauldron.rimY) <= layout.cauldron.rimRx * 0.4, '국자 tipY 가 가마솥 입구 높이');
    }
  }

  // 시간에 따라 회전이 실제로 변화(젓기 애니메이션 동작)
  const rotRange = Math.max(...leftSamples.map((p) => p.rotation)) - Math.min(...leftSamples.map((p) => p.rotation));
  assert.ok(rotRange > 0.08, `젓기 몸통 기울임 진폭 확보: ${rotRange.toFixed(3)}`);

  // 자동 요리 시 젓기 위상 속도 증가
  const slowP = computeStirringPose(0.5, MAGIC_STAGE_CAT_SPECS[0], { autoCooking: false });
  const fastP = computeStirringPose(0.5, MAGIC_STAGE_CAT_SPECS[0], { autoCooking: true });
  assert.notEqual(slowP.rotation, fastP.rotation, '자동 요리 시 젓기 리듬 변화');

  // 김(스팀) 파티클 상승 · 페이드 · 리스폰
  let st = stepSteamParticle({ age: 10, life: 1 }, 0.016, layout.cauldron, () => 0.5);
  assert.equal(st.age, 0);
  const startY = st.y;
  st = stepSteamParticle(st, 0.1, layout.cauldron, () => 0.5);
  assert.ok(st.y < startY, '김 파티클은 위로 상승');
  assert.ok(st.alpha > 0 && st.alpha <= 0.5, `김 알파 범위: ${st.alpha}`);

  // 거품(버블) 파티클 상승 · 팽창 · 팝
  let bb = stepBubbleParticle({ age: 10, life: 1 }, 0.016, layout.cauldron, () => 0.4);
  const bbStartY = bb.y;
  bb = stepBubbleParticle(bb, 0.1, layout.cauldron, () => 0.4);
  assert.ok(bb.y < bbStartY, '거품 파티클은 위로 상승');
  assert.ok(bb.alpha > 0, '거품 가시화');

  // 국소 글로우 (달 · 가로등 · 가마솥) + 중앙 합산 알파 <= 0.4 하드캡
  assert.equal(MAGIC_STAGE_CENTER_GLOW_ALPHA_CAP, 0.4);
  for (const kind of ['moon', 'lantern', 'cauldron']) {
    for (let t = 0; t < 6.3; t += 0.5) {
      const g = computeLocalGlowPulse(t, kind, 0.5);
      assert.ok(g.alpha > 0.10 && g.alpha <= 0.35, `${kind} 국소 글로우 알파 절제: ${g.alpha}`);
      assert.ok(g.scale > 0.8 && g.scale < 1.2, `${kind} 국소 글로우 스케일: ${g.scale}`);
      if (kind === 'cauldron') {
        const cap = computeCauldronGlowAlphas(g.alpha);
        assert.ok(cap.total <= MAGIC_STAGE_CENTER_GLOW_ALPHA_CAP + 1e-9, `가마솥 중앙 합산 알파 <= 0.4: ${cap.total}`);
      }
    }
  }
  // 과도한 입력에도 0.4 상한 강제
  assert.ok(computeCauldronGlowAlphas(0.95).total <= MAGIC_STAGE_CENTER_GLOW_ALPHA_CAP + 1e-9);

  // 시작 가드
  assert.equal(canMountMagicStage({ reducedMotion: true, hasPixi: true, hasWebGL: true }), false);
  assert.equal(canMountMagicStage({ reducedMotion: false, hasPixi: false, hasWebGL: true }), false);
  assert.equal(canMountMagicStage({ reducedMotion: false, hasPixi: true, hasWebGL: false }), false);
  assert.equal(canMountMagicStage({ reducedMotion: false, hasPixi: true, hasWebGL: true }), true);
});

test('magicStage 라이프사이클: 모의 Pixi 마운트 · 국자 z-order/무디밍 틴트 · 30fps · IO 일시정지 · 컨텍스트 로스트 앱 파기', async () => {
  const { MockPIXI, getAppInstances, getLastApp } = makeMockPixi();
  const prevImage = globalThis.Image;
  const prevIO = globalThis.IntersectionObserver;
  let ioCb = null;
  let ioDisconnected = false;

  globalThis.IntersectionObserver = class MockIO {
    constructor(cb) { ioCb = cb; ioDisconnected = false; }
    observe() {}
    disconnect() { ioDisconnected = true; }
  };
  globalThis.Image = class MockImage {
    constructor() { this.naturalWidth = 256; this.complete = true; }
    decode() { return Promise.resolve(); }
    set src(v) { this._src = v; }
    get src() { return this._src; }
  };

  try {
    destroyMagicStage();
    const el1 = makeMockElement(360, 260);
    const ok = await mountMagicStage(el1, { PIXI: MockPIXI, hasWebGL: true, reducedMotion: false });
    assert.equal(ok, true, '모의 Pixi 마운트 성공');
    assert.equal(el1.classList.contains(MAGIC_STAGE_GPU_CLASS), true, '핵심 텍스처 로드 완료 후 GPU 활성 클래스 부여');
    assert.equal(el1.children.length, 1, '캔버스 1개 부착');

    const appInst = getLastApp();
    assert.equal(appInst.ticker.maxFPS, MAGIC_STAGE_MAX_FPS, '30fps 상한 설정');
    assert.equal(MAGIC_STAGE_MAX_FPS, 30);
    assert.equal(appInst.initCfg.powerPreference, 'high-performance', 'Pixi v8 powerPreference: high-performance');
    assert.equal(appInst.initCfg.preference, 'webgl', 'Pixi v8 preference: webgl 고정');

    // 씬 구조 검증: 국자 2개가 가마솥(cauldronSp) 앞에 배치되고, 스프라이트 디밍 틴트 없음(0xffffff)
    const root = appInst.stage.children[0];
    const propLayer = root.children[1];
    const stageLayer = root.children[2];
    const fxLayer = root.children[3];
    const fgLayer = root.children[4];
    assert.ok(fxLayer.boundsArea && fxLayer.boundsArea.width === 360 && fxLayer.boundsArea.height === 260, 'fxLayer 고정 boundsArea 설정');
    assert.ok(fxLayer.filterArea && fxLayer.filterArea.width === 360 && fxLayer.filterArea.height === 260, 'fxLayer 고정 filterArea 설정');
    assert.ok(fgLayer.boundsArea && fgLayer.boundsArea.width === 360 && fgLayer.boundsArea.height === 260, 'fgLayer 고정 boundsArea 설정');
    assert.ok(fgLayer.filterArea && fgLayer.filterArea.width === 360 && fgLayer.filterArea.height === 260, 'fgLayer 고정 filterArea 설정');
    const cauldronIdx = stageLayer.children.findIndex((n) => n.texture && n.texture.src && String(n.texture.src.src || '').includes('prop-pot'));
    const ladleIndices = [];
    for (let i = 0; i < stageLayer.children.length; i++) {
      const n = stageLayer.children[i];
      if (n.ay === 0.88) ladleIndices.push(i);
    }
    assert.ok(cauldronIdx >= 0, '가마솥 스프라이트 존재');
    assert.equal(ladleIndices.length, 2, '국자 2개가 stageLayer 에 직접 배치');
    for (const li of ladleIndices) {
      assert.ok(li > cauldronIdx, `국자(${li})가 가마솥(${cauldronIdx}) 앞에 배치`);
    }
    // 디밍 틴트 제거 확인 (나무·가로등·가마솥·고양이 모두 0xffffff)
    assert.equal(stageLayer.children[cauldronIdx].tint, 0xffffff, '가마솥 디밍 틴트 제거');
    for (const child of propLayer.children) {
      if (child.ay === 0.96) assert.equal(child.tint, 0xffffff, '나무·가로등 디밍 틴트 제거');
    }

    // 중앙 글로우 합산 알파 <= 0.4 검증 (cauldronUnderGlow + cauldronRimGlow)
    const underGlow = stageLayer.children[1];
    const rimGlow = stageLayer.children[stageLayer.children.length - 1];
    assert.ok(underGlow.alpha + rimGlow.alpha <= MAGIC_STAGE_CENTER_GLOW_ALPHA_CAP + 1e-9,
      `실제 씬 중앙 글로우 합산 알파 <= 0.4: ${(underGlow.alpha + rimGlow.alpha).toFixed(3)}`);

    // IntersectionObserver 오프스크린 일시정지 / 복귀 재개
    assert.equal(typeof ioCb, 'function', 'IntersectionObserver 등록됨');
    ioCb([{ isIntersecting: false, intersectionRatio: 0 }]);
    assert.equal(getMagicStageStatus().paused, true, '화면 밖에서 일시정지');
    assert.equal(appInst.tickerRunning, false, '티커 정지');
    ioCb([{ isIntersecting: true, intersectionRatio: 0.5 }]);
    assert.equal(getMagicStageStatus().paused, false, '화면 복귀 시 재개');
    assert.equal(appInst.tickerRunning, true, '티커 재개');

    const st = getMagicStageStatus();
    assert.equal(st.active, true);
    assert.equal(st.backend, 'webgl');
    assert.equal(st.texturesReady, true);
    assert.equal(st.catCount, 2);
    assert.ok(st.particleCount > 0, `활성 파티클 > 0: ${st.particleCount}`);

    // 머지 DOM 교체 시 새 마운트 엘리먼트로 기존 컨텍스트 재부착 (App 재생성 0회) + fx boundsArea 리사이즈 동기화
    const el2 = makeMockElement(380, 270);
    const okReattach = await mountMagicStage(el2, { PIXI: MockPIXI, hasWebGL: true, reducedMotion: false });
    assert.equal(okReattach, true);
    assert.equal(getAppInstances(), 1, 'WebGL App 재생성 없이 캔버스 재부착');
    assert.equal(fxLayer.boundsArea.width, 380, '리사이즈 시 fxLayer boundsArea 폭 동기화');
    assert.equal(fxLayer.boundsArea.height, 270, '리사이즈 시 fxLayer boundsArea 높이 동기화');
    assert.equal(el1.classList.contains(MAGIC_STAGE_GPU_CLASS), false);
    assert.equal(el2.classList.contains(MAGIC_STAGE_GPU_CLASS), true);
    assert.equal(el2.children.length, 1);

    // 주문 완료 빛 폭발 버스트
    assert.equal(triggerMagicStageBurst(), true);

    // WebGL 컨텍스트 로스트 → 기존 Pixi 앱 즉시 파기(누수 0) + DOM 폴백 전환
    appInst.canvas.dispatch('webglcontextlost');
    assert.equal(appInst.destroyed, true, '컨텍스트 로스트 시 구 Pixi 앱 파기');
    assert.equal(ioDisconnected, true, '컨텍스트 로스트 시 IntersectionObserver 해제');
    assert.equal(getMagicStageStatus().active, false);
    assert.equal(getMagicStageStatus().backend, 'fallback');
    assert.equal(getMagicStageStatus().reason, 'context-lost');
    assert.equal(el2.children.length, 0, '구 캔버스 제거');
    assert.equal(el2.classList.contains(MAGIC_STAGE_GPU_CLASS), false);

    // 컨텍스트 로스트 후 재마운트 시 새 앱으로 깔끔 복구
    const okRecover = await mountMagicStage(el2, { PIXI: MockPIXI, hasWebGL: true, reducedMotion: false });
    assert.equal(okRecover, true);
    assert.equal(getAppInstances(), 2, '새 WebGL 앱으로 깔끔 복구');
    const recoveredApp = getLastApp();
    assert.equal(recoveredApp.destroyed, false);
    assert.equal(el2.classList.contains(MAGIC_STAGE_GPU_CLASS), true);

    // 해제 및 중복 호출 안전성
    destroyMagicStage();
    assert.equal(getMagicStageStatus().active, false);
    assert.equal(recoveredApp.destroyed, true);
    assert.equal(el2.children.length, 0);
    assert.equal(el2.classList.contains(MAGIC_STAGE_GPU_CLASS), false);
    destroyMagicStage(); // 2회 호출 예외 없음
  } finally {
    destroyMagicStage();
    globalThis.Image = prevImage;
    globalThis.IntersectionObserver = prevIO;
  }
});

test('magicStage 마운트 가드 프로미스: 시작 중 반복 마운트 호출 시 WebGL 컨텍스트 1개만 생성', async () => {
  let releaseInit = null;
  const initGate = new Promise((r) => { releaseInit = r; });
  const { MockPIXI, getAppInstances } = makeMockPixi({ initDelayPromise: () => initGate });
  const prevImage = globalThis.Image;
  globalThis.Image = class MockImage {
    constructor() { this.naturalWidth = 256; this.complete = true; }
    decode() { return Promise.resolve(); }
    set src(v) { this._src = v; }
    get src() { return this._src; }
  };

  try {
    destroyMagicStage();
    const el1 = makeMockElement(360, 260);
    const el2 = makeMockElement(370, 265);
    const el3 = makeMockElement(380, 270);

    const p1 = mountMagicStage(el1, { PIXI: MockPIXI, hasWebGL: true, reducedMotion: false });
    const p2 = mountMagicStage(el2, { PIXI: MockPIXI, hasWebGL: true, reducedMotion: false });
    const p3 = mountMagicStage(el3, { PIXI: MockPIXI, hasWebGL: true, reducedMotion: false });
    assert.equal(p1, p2, '동시 마운트 호출은 동일 mountPromise 공유');
    assert.equal(p2, p3, '3회 동시 마운트 호출도 동일 mountPromise 공유');

    releaseInit();
    const results = await Promise.all([p1, p2, p3]);
    assert.deepEqual(results, [true, true, true]);
    assert.equal(getAppInstances(), 1, '시작 중 반복 마운트에도 Pixi Application 은 1개만 생성');
    assert.equal(el3.children.length, 1, '최신 엘리먼트(el3)에 캔버스 부착');
    assert.equal(el3.classList.contains(MAGIC_STAGE_GPU_CLASS), true);
    assert.equal(el1.children.length, 0);
  } finally {
    destroyMagicStage();
    globalThis.Image = prevImage;
  }
});

test('magicStage 자산별 폴백: 텍스처 로딩 전 DOM 폴백 유지 · 핵심 실패 시 빈 무대 방지 · 소품 실패 시 개별 폴백', async () => {
  const { MockPIXI, getLastApp } = makeMockPixi();
  const prevImage = globalThis.Image;
  const images = [];

  globalThis.Image = class AsyncMockImage {
    constructor() {
      this.naturalWidth = 0;
      this.complete = false;
      this.onload = null;
      this.onerror = null;
      images.push(this);
    }
    set src(v) { this._src = v; }
    get src() { return this._src; }
    triggerLoad() {
      this.naturalWidth = 256;
      this.complete = true;
      if (this.onload) this.onload();
    }
    triggerError() {
      this.naturalWidth = 0;
      this.complete = true;
      if (this.onerror) this.onerror();
    }
  };

  try {
    // 1) 로딩 중에는 DOM 폴백 유지 → 소품(tree) 실패해도 핵심 3종(pot·고양이2) 로드 완료 시 GPU 활성화
    destroyMagicStage();
    const el1 = makeMockElement(360, 260);
    const ok1 = await mountMagicStage(el1, { PIXI: MockPIXI, hasWebGL: true, reducedMotion: false });
    assert.equal(ok1, true);
    assert.equal(el1.classList.contains(MAGIC_STAGE_GPU_CLASS), false, '핵심 텍스처 로드 전에는 DOM 폴백 유지');
    assert.equal(getLastApp().canvas.style.visibility, 'hidden', '로드 전 캔버스 숨김으로 DOM 폴백 비가림');

    // tree 로드 실패(개별 절차적 폴백 유지) + 나머지 핵심 텍스처 로드 성공
    for (const img of images) {
      if (img.src.includes('prop-tree')) img.triggerError();
      else img.triggerLoad();
    }
    assert.equal(el1.classList.contains(MAGIC_STAGE_GPU_CLASS), true, '핵심 텍스처 로드 완료 시 GPU 무대 활성화');
    assert.equal(getLastApp().canvas.style.visibility, 'visible');
    assert.equal(getMagicStageStatus().texturesReady, true);

    // 2) 핵심 텍스처(pot) 로드 실패 시 빈 무대 대신 DOM 폴백 유지 + 앱 파기
    destroyMagicStage();
    images.length = 0;
    const el2 = makeMockElement(360, 260);
    await mountMagicStage(el2, { PIXI: MockPIXI, hasWebGL: true, reducedMotion: false });
    const app2 = getLastApp();
    for (const img of images) {
      if (img.src.includes('prop-pot')) img.triggerError();
      else img.triggerLoad();
    }
    assert.equal(el2.classList.contains(MAGIC_STAGE_GPU_CLASS), false, '핵심 텍스처 실패 시 DOM 폴백 유지');
    assert.equal(getMagicStageStatus().active, false);
    assert.equal(getMagicStageStatus().backend, 'fallback');
    assert.equal(getMagicStageStatus().reason, 'texture-load-failed');
    assert.equal(app2.destroyed, true, '핵심 텍스처 실패 시 미사용 Pixi 앱 파기');
  } finally {
    destroyMagicStage();
    globalThis.Image = prevImage;
  }
});

test('pixiWorld 오버레이 일시정지 연동: setPixiWorldPaused 토글 안전 동작', () => {
  destroyPixiWorld();
  assert.equal(setPixiWorldPaused(true), true, '머지 오버레이 시 월드 Pixi 일시정지 플래그 반영');
  assert.equal(getPixiStatus().paused, true);
  assert.equal(setPixiWorldPaused(false), false, '마을 복귀 시 일시정지 해제');
  assert.equal(getPixiStatus().paused, false);
  destroyPixiWorld();
});

test('magicStage 조용한 폴백: reduced-motion · WebGL 미지원 · 마운트 누락 시 에러 없이 false 반환', async () => {
  destroyMagicStage();
  const el = makeMockElement(360, 210);

  // 1) prefers-reduced-motion: reduce
  const r1 = await mountMagicStage(el, { reducedMotion: true, hasWebGL: true });
  assert.equal(r1, false);
  assert.equal(getMagicStageStatus().backend, 'fallback');
  assert.equal(getMagicStageStatus().reason, 'reduced-motion');
  assert.equal(getMagicStageStatus().reducedMotion, true);
  assert.equal(el.classList.contains(MAGIC_STAGE_GPU_CLASS), false);

  // 2) WebGL 미지원
  const r2 = await mountMagicStage(el, { reducedMotion: false, hasWebGL: false });
  assert.equal(r2, false);
  assert.equal(getMagicStageStatus().backend, 'fallback');
  assert.equal(getMagicStageStatus().reason, 'no-webgl');

  // 3) null 엘리먼트
  const r3 = await mountMagicStage(null);
  assert.equal(r3, false);
  assert.equal(getMagicStageStatus().reason, 'no-mount');
  destroyMagicStage();
});

test('mergeView · CSS · app.js 통합 및 정적 무결성: 가마솥 무대 상단 배치 · 주문 말풍선 · 베일 금지 · 마을 버튼 유지', () => {
  const state = createInitialState();
  const html = renderMergeView({
    state,
    selectedCell: null,
    lastMergedCell: null,
    mergeMagicNote: null,
    autoCooking: false
  });

  const stageIdx = html.indexOf('id="magicStageMount"');
  const bubbleIdx = html.indexOf('magic-stage-order-bubbles');
  const boardIdx = html.indexOf('class="merge-board-card"');
  assert.ok(stageIdx > -1, 'mergeView 에 #magicStageMount 존재');
  assert.ok(bubbleIdx > -1, 'mergeView 에 주문 말풍선 영역 존재');
  assert.ok(html.includes('stage-order-bubble'), '주문 카드에 말풍선 클래스 적용');
  assert.ok(stageIdx < boardIdx && bubbleIdx < boardIdx, '가마솥 무대와 주문 말풍선이 머지 보드 위에 배치');
  assert.equal(/assets\/roam\/[^"']+\.webp/i.test(html), false, 'mergeView 폴백 이미지에 assets/roam/*.webp 미사용');
  assert.ok(html.includes('./assets/roam/prop-pot.svg'), 'mergeView 폴백 이미지에 .svg 경로 사용');
  const fallbackImgs = html.match(/<img[^>]*class="msf-[^"]*"[^>]*>/g) || [];
  assert.equal(fallbackImgs.length, 7, '폴백 이미지 7종 존재');
  for (const imgTag of fallbackImgs) {
    assert.ok(imgTag.includes('.svg"'), `폴백 이미지 SVG 사용: ${imgTag}`);
    assert.ok(imgTag.includes("onerror=\"this.style.display='none'\""), `폴백 이미지 깨진 아이콘 숨김 onerror 적용: ${imgTag}`);
  }

  // CSS: dvh 연동 보조 스테이지 높이(~24dvh, 소형 ~21dvh) · 컴팩트 하단 주문 행(상단 비가림·ready 높이 고정) · 소형 폰 보드 수납 · 베일/디밍 금지
  const css = fs.readFileSync(new URL('../css/styles.css', import.meta.url), 'utf8');
  const stageCssIdx = css.indexOf('#overlayRoot.panel-is-merge {\n  --magic-stage-h:');
  assert.ok(stageCssIdx > -1, 'styles.css 에 마법의 가마솥 #overlayRoot.panel-is-merge 블록 정의');
  const stageCss = css.slice(stageCssIdx);
  assert.ok(stageCss.includes('.magic-stage-section'), 'styles.css 에 .magic-stage-section 정의');
  assert.ok(stageCss.includes('.magic-stage-mount'), '.magic-stage-mount 규칙');
  assert.ok(stageCss.includes('.magic-stage-order-bubbles'), '.magic-stage-order-bubbles 규칙');
  assert.ok(stageCss.includes('clamp(132px, 24dvh, 200px)'), '스테이지 높이 clamp(132px, 24dvh, 200px) 연동');
  assert.ok(stageCss.includes('clamp(118px, 21dvh, 168px)'), '소형 높이 스테이지 clamp(118px, 21dvh, 168px) 연동');
  assert.ok(stageCss.includes('height: var(--magic-stage-h'), '주문 ready 전환 시 높이 흔들림 없는 고정 height 사용');
  assert.ok(stageCss.includes('height: 60px'), '주문 말풍선 카드 고정 높이');
  assert.ok(stageCss.includes('max-height: 740px'), '소형 폰 한 화면 수납 미디어 쿼리');
  assert.ok(stageCss.includes('prefers-reduced-motion: reduce'), 'CSS reduced-motion 규칙');
  assert.equal(/backdrop-filter\s*:/i.test(stageCss), false, '스테이지 CSS 에 뿌연 베일(backdrop-filter) 금지');
  assert.equal(/brightness\s*\(\s*0\./i.test(stageCss), false, '폴백 나무 디밍 필터 제거');

  // app.js: 마운트/해제 연동 · 월드 Pixi 일시정지 연동 · 초기 탭 room(마을 메인) · 마을 버튼 유지
  const appJs = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.ok(appJs.includes("from './magicStage.js'"), 'app.js 가 magicStage.js import');
  assert.ok(appJs.includes("activeTab: 'room'"), "초기 activeTab 이 'room'(마을 메인)");
  assert.ok(appJs.includes('mountMagicStage('), '머지 렌더 시 mountMagicStage 호출');
  assert.ok(appJs.includes('destroyMagicStage()'), '탭 전환 시 destroyMagicStage 호출');
  assert.ok(appJs.includes('setPixiWorldPaused(true)'), '머지 오버레이 시 월드 Pixi 일시정지');
  assert.ok(appJs.includes('setPixiWorldPaused(false)'), '마을 복귀 시 월드 Pixi 재개');
  assert.ok(appJs.includes('<span>마을</span>') && appJs.includes('data-action="close-overlay"'), '마을 버튼 유지');

  // magicStage.js 정적 무결성: pixiWorld 벤더 패턴 재사용 · 외부 CDN 금지 · 비순환 의존성 · Pixi v8 옵션
  const stageJs = fs.readFileSync(new URL('../js/magicStage.js', import.meta.url), 'utf8');
  const codeOnly = stageJs.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(stageJs.includes("from './pixiWorld.js'"), 'pixiWorld.js 벤더 패턴 재사용');
  assert.ok(stageJs.includes("powerPreference: 'high-performance'"), "magicStage powerPreference: 'high-performance'");
  assert.ok(/webgpu/i.test(stageJs), 'magicStage webgl 고정 vs webgpu 근거 주석 포함');
  assert.equal(/https?:\/\/|jsdelivr|unpkg|cdnjs/i.test(codeOnly), false, '외부 CDN 의존 없음');
  assert.equal(/getBoundingClientRect/i.test(codeOnly), false, '강제 레이아웃(getBoundingClientRect) 호출 없음');
});
