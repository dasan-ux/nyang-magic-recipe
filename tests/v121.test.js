// 냥이네 마법의 레시피 v121 — 🐈 마을 고양이 7종 4프레임 걷기 확장 (총 8종 전원 walk4)
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행)
//
// - v120 모찌 시범 → v121 오레오·콩이·구름이·라떼·눈송이·보리·복숭아 확장
// - assets/cats/poses/{cat}_walk_mid_a.webp · {cat}_walk_mid_b.webp (7종 × 2 = 14장 신규, 384×384 RGBA WebP q84)
// - js/data.js CAT_WALK_CYCLES 8종 전원 · CATS.{id}.walkFrames 8종 전원 · sw.js 프리캐시 16장
// - 라이브: 마을 고양이 8종 액터 has-walk4 · data-walk-frame 0~3 순환
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  CAT_WALK_CYCLES, DEFAULT_WALK_CYCLE, CATS, getCatWalkCycle, hasWalk4Cycle
} from '../js/data.js';
import { getCatPoseSet, WALK4_CAT_IDS, getPoseKeyFromSrc, render3DCatActorInner } from '../js/art/cats.js';
import { computeWalk4Frame, WALK4_FRAMES } from '../js/catMotion.js';

const VILLAGE_CATS = ['mochi', 'oreo', 'kong', 'cloud', 'latte', 'snow', 'bori', 'peach'];
const OTHER_CATS = ['podo', 'soli', 'melo', 'soda', 'santany'];
const FRAMES = ['walk_a', 'walk_mid_a', 'walk_b', 'walk_mid_b'];
const MID_FILES = VILLAGE_CATS.flatMap((c) => [
  `assets/cats/poses/${c}_walk_mid_a.webp`,
  `assets/cats/poses/${c}_walk_mid_b.webp`
]);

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

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed: ' + src));
    img.src = src;
  });
}

function readAlpha(img, w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h).data;
}

// 알파 맵(384×384)에서 bbox · 불투명 비율 · 무게중심 · 다리 영역 차이(%) 계산
function alphaStats(d, w = 384, h = 384) {
  let x0 = w, x1 = -1, y0 = h, y1 = -1, opaque = 0, sx = 0, sy = 0, n = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = d[(y * w + x) * 4 + 3];
      if (a > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (a > 200) { opaque++; sx += x; sy += y; n++; }
    }
  }
  return { x0, y0, x1: x1 + 1, y1: y1 + 1, opaqueFrac: opaque / (w * h), cx: n ? sx / n : 0, cy: n ? sy / n : 0 };
}

// 다리 영역(y ≥ 230) 알파 마스크 차이 — 서로 다른 포즈인지 확인
function legDiffPct(dA, dB, w = 384, h = 384, yStart = 230) {
  let diff = 0, uni = 0;
  for (let y = yStart; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4 + 3;
      const a = dA[i] > 128, b = dB[i] > 128;
      if (a !== b) diff++;
      if (a || b) uni++;
    }
  }
  return uni ? (diff / uni) * 100 : 0;
}

// ===== 1) 버전 · 서비스워커 · 프리캐시 =====
test('v121 버전·프리캐시: APP_VERSION·CACHE_NAME 최신 · 16장 walk_mid 전부 프리캐시 포함 · 누락 0 · mask-image 0', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v121ver')).text();
  assert.match(appSrc, /const APP_VERSION = 'v\d+';/, 'APP_VERSION 최신 버전 표기');
  assert.ok(appSrc.includes('const PATCH_NOTES = ['), '패치노트 정의');
  assert.ok(appSrc.includes('4프레임 걷기'), 'v121 패치노트 문구');
  assert.match(appSrc, /const APP_VERSION = 'v121';/, 'APP_VERSION = v121');

  const sw = await (await fetch('./sw.js?cb=v121ver')).text();
  assert.match(sw, /const CACHE_NAME = 'nyang-magic-recipe-v\d+';/, 'CACHE_NAME 최신 버전 표기');
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v121';"), 'CACHE_NAME = v121');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  for (const f of MID_FILES) assert.ok(assets.includes(f), '프리캐시에 ' + f);
  // v121: 라떼·눈송이 걷기 프레임(walk_a·walk_b)도 프리캐시에 함께 포함
  for (const c of ['latte', 'snow']) {
    for (const k of ['walk_a', 'walk_b']) {
      assert.ok(assets.includes(`assets/cats/poses/${c}_${k}.webp`), `프리캐시에 ${c}_${k}.webp`);
    }
  }
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');

  const css = await (await fetch('./css/styles.css?cb=v121ver')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.ok(css.includes('.has-poses.has-walk4'), '4프레임 걷기 CSS 유지');
  assert.ok(css.includes('data-walk-frame="3"'), 'data-walk-frame 0~3 전환 규칙 유지');
});

// ===== 2) 데이터: 마을 고양이 8종 전원 4프레임 =====
test('v121 데이터: 마을 고양이 8종 전원 hasWalk4Cycle · CATS.walkFrames · POSE_SETS mid 레이어 · 존 고양이는 2프레임 유지', () => {
  assert.deepEqual(Object.keys(CAT_WALK_CYCLES).sort(), VILLAGE_CATS.slice().sort(), 'CAT_WALK_CYCLES = 마을 고양이 8종');
  for (const id of VILLAGE_CATS) {
    assert.deepEqual([...CAT_WALK_CYCLES[id]], FRAMES, `${id} 걷기 사이클 = walk_a → walk_mid_a → walk_b → walk_mid_b`);
    assert.equal(getCatWalkCycle(id), CAT_WALK_CYCLES[id], `getCatWalkCycle(${id})`);
    assert.equal(hasWalk4Cycle(id), true, `${id} hasWalk4Cycle`);
    const cat = CATS.find((c) => c.id === id);
    assert.ok(cat && Array.isArray(cat.walkFrames), `CATS ${id} walkFrames`);
    assert.deepEqual([...cat.walkFrames], FRAMES, `CATS ${id}.walkFrames 4장`);

    const set = getCatPoseSet(id);
    assert.ok(set && set.walkMidA && set.walkMidB, `${id} 포즈 세트에 중간 프레임 2장`);
    assert.ok(set.walkMidA.src.endsWith(`/assets/cats/poses/${id}_walk_mid_a.webp`), `${id} walkMidA 경로`);
    assert.ok(set.walkMidB.src.endsWith(`/assets/cats/poses/${id}_walk_mid_b.webp`), `${id} walkMidB 경로`);
    assert.deepEqual([...set.walkCycle], ['walkA', 'walkMidA', 'walkB', 'walkMidB'], `${id} 4프레임 순서`);
    assert.deepEqual(set.walkMidA.anchors, set.walkA.anchors, `${id} walkMidA 의상 앵커 = walkA`);
    assert.deepEqual(set.walkMidB.anchors, set.walkB.anchors, `${id} walkMidB 의상 앵커 = walkB`);
    assert.equal(getPoseKeyFromSrc(`./assets/cats/poses/${id}_walk_mid_a.webp`), 'walkMidA', `${id} src → walkMidA`);
    assert.equal(getPoseKeyFromSrc(`./assets/cats/poses/${id}_walk_mid_b.webp`), 'walkMidB', `${id} src → walkMidB`);
  }
  assert.deepEqual([...WALK4_CAT_IDS], VILLAGE_CATS, 'WALK4_CAT_IDS = 마을 고양이 8종');

  // 존 고양이 등 나머지는 기본 2프레임 유지
  assert.deepEqual([...DEFAULT_WALK_CYCLE], ['walk_a', 'walk_b'], '기본 2프레임 사이클');
  for (const id of OTHER_CATS) {
    assert.equal(hasWalk4Cycle(id), false, `${id} 는 4프레임 아님`);
    assert.deepEqual([...getCatWalkCycle(id)], ['walk_a', 'walk_b'], `${id} 는 기본 2프레임`);
    const cat = CATS.find((c) => c.id === id);
    if (cat) assert.equal(cat.walkFrames, undefined, `${id} CATS.walkFrames 없음`);
  }

  for (const f of MID_FILES) assert.ok(fs.existsSync('./' + f), f + ' 존재');
});

// ===== 3) 신규 에셋 16장 품질 =====
test('v121 에셋: walk_mid_{a,b}.webp 16장 384×384 RGBA · 모서리 알파 0 · 레퍼런스 bbox·발밑 y 정렬 · 다리 포즈 구분', async () => {
  const loaded = {};
  for (const f of MID_FILES) {
    const src = './' + f + '?cb=v121asset';
    const res = await fetch(src);
    assert.equal(res.ok, true, f + ' 응답 200');
    const img = await loadImage(src);
    assert.equal(img.naturalWidth, 384, f + ' 폭 384');
    assert.equal(img.naturalHeight, 384, f + ' 높이 384');
    const d = readAlpha(img, 384, 384);
    assert.equal(d[3], 0, f + ' 왼쪽 위 모서리 투명');
    assert.equal(d[(0 * 384 + 383) * 4 + 3], 0, f + ' 오른쪽 위 모서리 투명');
    assert.equal(d[(383 * 384 + 0) * 4 + 3], 0, f + ' 왼쪽 아래 모서리 투명');
    assert.equal(d[(383 * 384 + 383) * 4 + 3], 0, f + ' 오른쪽 아래 모서리 투명');
    const st = alphaStats(d);
    assert.ok(st.opaqueFrac > 0.2, `${f} 불투명 비율 ${(st.opaqueFrac * 100).toFixed(1)}% > 20%`);
    assert.ok(st.cx > 150 && st.cx < 240, `${f} 무게중심 x ${st.cx.toFixed(1)} 가운데`);
    assert.ok(st.cy > 150 && st.cy < 300, `${f} 무게중심 y ${st.cy.toFixed(1)} 가운데`);
    assert.ok(st.x0 >= 6 && st.x1 <= 378, `${f} bbox 좌우 여백 (${st.x0}..${st.x1})`);
    assert.ok(st.y1 <= 380, `${f} bbox 아래 여백 (bottom ${st.y1})`);
    loaded[f] = d;
  }

  // 레퍼런스(walk_a/walk_b)와 같은 프레임: 발밑 y = 두 레퍼런스 bbox 의 아래 끝, 가로 중심 일치
  for (const c of VILLAGE_CATS) {
    const ref = {};
    for (const k of ['walk_a', 'walk_b']) {
      const img = await loadImage(`./assets/cats/poses/${c}_${k}.webp?cb=v121ref`);
      const st = alphaStats(readAlpha(img, 384, 384));
      ref[k] = st;
    }
    const refBottom = Math.max(ref.walk_a.y1, ref.walk_b.y1);
    const left = Math.min(ref.walk_a.x0, ref.walk_b.x0);
    const right = Math.max(ref.walk_a.x1, ref.walk_b.x1);
    const expectCx = (left + right) / 2;
    for (const m of ['mid_a', 'mid_b']) {
      const d = loaded[`assets/cats/poses/${c}_walk_${m}.webp`];
      const st = alphaStats(d);
      assert.ok(Math.abs(st.y1 - refBottom) <= 1, `${c}_${m} 발밑 y ${st.y1} ≈ 레퍼런스 ${refBottom}`);
      assert.ok(Math.abs((st.x0 + st.x1) / 2 - expectCx) <= 3, `${c}_${m} 가로 중심 ${(st.x0 + st.x1) / 2} ≈ ${expectCx}`);
      assert.ok(Math.abs(st.x0 - left) <= 4 && Math.abs(st.x1 - right) <= 4, `${c}_${m} bbox 폭이 레퍼런스와 같음 (${st.x0}..${st.x1} vs ${left}..${right})`);
    }
    // 똑같은 포즈 금지: 각 중간 프레임은 walk_a·walk_b 어느 쪽과도 다리 영역이 5% 이상 달라야 한다
    const da = loaded[`assets/cats/poses/${c}_walk_a.webp`] || readAlpha(await loadImage(`./assets/cats/poses/${c}_walk_a.webp?cb=v121ref`), 384, 384);
    const db = loaded[`assets/cats/poses/${c}_walk_b.webp`] || readAlpha(await loadImage(`./assets/cats/poses/${c}_walk_b.webp?cb=v121ref`), 384, 384);
    const dma = loaded[`assets/cats/poses/${c}_walk_mid_a.webp`];
    const dmb = loaded[`assets/cats/poses/${c}_walk_mid_b.webp`];
    for (const [name, dm] of [['mid_a', dma], ['mid_b', dmb]]) {
      const diffA = legDiffPct(da, dm), diffB = legDiffPct(db, dm);
      assert.ok(diffA >= 5, `${c}_${name} 는 walk_a 와 다른 다리 포즈 (${diffA.toFixed(1)}% ≥ 5%)`);
      assert.ok(diffB >= 5, `${c}_${name} 는 walk_b 와 다른 다리 포즈 (${diffB.toFixed(1)}% ≥ 5%)`);
    }
  }
});

// ===== 4) 라이브 DOM: 8종 액터 전부 has-walk4 · 걷기 레이어 4장 =====
test('v121 라이브 DOM: 마을 고양이 8종 액터 모두 has-walk4 · pose-layer 8장 · mid 이미지 경로 일치 · 실주문 모찌도 4프레임', async () => {
  await closeAnyModal();
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-9999px;top:0;width:200px;height:200px;overflow:hidden;';
  document.body.appendChild(host);
  const srcs = new Set();
  try {
    for (const id of VILLAGE_CATS) {
      const cat = CATS.find((c) => c.id === id);
      const wrap = document.createElement('div');
      wrap.className = 'room-cat-actor';
      wrap.setAttribute('data-cat-id', id);
      wrap.innerHTML = render3DCatActorInner(id, cat ? cat.name : id, 'none');
      host.appendChild(wrap);
      const torso = wrap.querySelector('.cat-3d-torso.has-poses.has-walk4');
      assert.ok(torso, `${id} torso 에 has-walk4`);
      assert.equal(torso.querySelectorAll(':scope > .pose-layer').length, 8, `${id} pose-layer 8장`);
      for (const cls of ['pose-walk-a', 'pose-walk-mid-a', 'pose-walk-b', 'pose-walk-mid-b']) {
        const layer = torso.querySelector(':scope > .' + cls);
        assert.ok(layer, `${id} 레이어 ${cls}`);
        const im = layer.querySelector('img.pose-img');
        const src = im && im.getAttribute('src');
        assert.ok(src && src.endsWith(`/assets/cats/poses/${id}_${cls.includes('mid') ? (cls.endsWith('a') ? 'walk_mid_a' : 'walk_mid_b') : (cls.endsWith('a') ? 'walk_a' : 'walk_b')}.webp`), `${id} ${cls} 이미지 경로 (${src})`);
        srcs.add(src);
      }
    }
  } finally {
    host.remove();
  }
  assert.equal(srcs.size, 32, '8종 × 4프레임 = 32장 경로');
  for (const src of srcs) {
    const img = await loadImage(src + '?cb=v121dom');
    assert.equal(img.naturalWidth, 384, src + ' 폭 384');
    assert.equal(img.naturalHeight, 384, src + ' 높이 384');
  }

  // 실제 화면의 마을 산책 액터(기본 보유 모찌)도 has-walk4 · mid 레이어 포함
  const wm = document.querySelector('#worldCatsLayer .world-cat-actor[data-world-cat-id="mochi"]');
  assert.ok(wm, '마을 산책 모찌 존재');
  const torso = wm.querySelector('.cat-3d-torso.has-poses.has-walk4');
  assert.ok(torso, '마을 모찌 torso has-walk4');
  assert.ok(torso.querySelector(':scope > .pose-walk-mid-a') && torso.querySelector(':scope > .pose-walk-mid-b'), '마을 모찌 mid 레이어 2장');
  // 마을 8종 중 has-walk4 가 아닌 torso 가 있으면 실패 (존 마스코트 등 다른 종류는 제외)
  const worldTorsos = Array.from(document.querySelectorAll('#worldCatsLayer .world-cat-actor .cat-3d-torso'));
  assert.ok(worldTorsos.length >= 1, '마을 고양이 torso 존재');
  for (const t of worldTorsos) assert.ok(t.classList.contains('has-walk4'), '마을 고양이 torso 는 모두 has-walk4');
});

// ===== 5) 라이브 순환: data-walk-frame 0~3 =====
test('v121 라이브 순환: 마을 산책 모찌 data-walk-frame 0~3 순환 · 현재 프레임 레이어만 opacity 1 · 4프레임 헬퍼 유지', async () => {
  assert.equal(WALK4_FRAMES, 4);
  assert.equal(computeWalk4Frame(0), 0);
  assert.equal(computeWalk4Frame(Math.PI * 0.5), 1);
  assert.equal(computeWalk4Frame(Math.PI), 2);
  assert.equal(computeWalk4Frame(Math.PI * 1.5), 3);
  assert.equal(computeWalk4Frame(Math.PI * 2), 0);

  await closeAnyModal();
  const wm = document.querySelector('#worldCatsLayer .world-cat-actor[data-world-cat-id="mochi"]');
  assert.ok(wm, '마을 산책 모찌 존재');
  const torso = wm.querySelector('.cat-3d-torso.has-walk4');
  assert.ok(torso, '모찌 torso has-walk4');
  const layerOf = (f) => torso.querySelector(':scope > ' + ['.pose-walk-a', '.pose-walk-mid-a', '.pose-walk-b', '.pose-walk-mid-b'][f]);
  const forceWalk = () => {
    wm.classList.remove('state-idle', 'state-run', 'state-wink', 'state-sleep', 'state-groom', 'state-stretch');
    if (!wm.classList.contains('state-walk')) wm.classList.add('state-walk');
  };
  const seen = new Set();
  const started = performance.now();
  while (performance.now() - started < 4500 && seen.size < 4) {
    forceWalk();
    await new Promise((r) => setTimeout(r, 55));
    const f = torso.dataset.walkFrame;
    if (f != null) seen.add(f);
  }
  forceWalk();
  await new Promise((r) => setTimeout(r, 120));
  assert.ok(seen.size >= 3, `걷는 동안 data-walk-frame 순환 (본 프레임: ${[...seen].join(',')})`);
  for (const f of seen) assert.ok(['0', '1', '2', '3'].includes(f), '프레임 값 0~3');

  let visOk = false, visFrame = null, hiddenOk = 0;
  for (let i = 0; i < 60 && !visOk; i++) {
    forceWalk();
    await new Promise((r) => setTimeout(r, 40));
    const curNow = torso.dataset.walkFrame;
    if (curNow == null) continue;
    const op = Number(getComputedStyle(layerOf(Number(curNow))).opacity);
    if (op > 0.5) {
      visOk = true; visFrame = curNow;
      hiddenOk = [0, 1, 2, 3].filter((j) => String(j) !== curNow && Number(getComputedStyle(layerOf(j)).opacity) < 0.5).length;
    }
  }
  assert.ok(visOk, `현재 프레임 레이어(${visFrame})가 보인다`);
  assert.ok(hiddenOk >= 2, `나머지 걷기 레이어는 숨김 (${hiddenOk}/3)`);

  wm.classList.remove('state-walk');
  wm.classList.add('state-idle');
  await new Promise((r) => setTimeout(r, 200));
  const fAfter = torso.dataset.walkFrame;
  assert.ok(fAfter === undefined || ['0', '1', '2', '3'].includes(fAfter), 'idle 전환 시 프레임 정리');
  assert.ok(torso.querySelector(':scope > .pose-sit'), 'sit 레이어 유지');
});
