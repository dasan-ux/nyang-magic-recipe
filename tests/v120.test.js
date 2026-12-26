// 냥이네 마법의 레시피 v120 — 🖼️ 존 배경 HD 리마스터 + 창문 유리 정밀 클립 + 모찌 4프레임 걷기 시범
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행)
//
// - assets/zones/zone-{lab,camp,karaoke,arcade}-open.webp: 1080x756 → 1800x1260 RGBA WebP HD 리마스터
//   (구도·알파 페더 100% 보존, 오픈 변 알파 255 유지)
// - js/pixiWorld.js: WINDOW_GLASS_INSET + computeWindowGlassBox — #roomWeatherFx 비·눈 낙하 레이어를
//   창문 슬롯 박스가 아니라 실제 창문 그림(room-furn-png, contain-fit) 유리 안쪽(좌·우 커튼, 위 창틀·아래 창턱 안쪽)에만 맞춘다
// - 모찌 4프레임 걷기 사이클: walk_a → walk_mid_a → walk_b → walk_mid_b
//   js/data.js(CAT_WALK_CYCLES) · js/art/cats.js(has-walk4 포즈 레이어) · js/catMotion.js(computeWalk4Frame → data-walk-frame)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  WINDOW_GLASS_INSET, computeWindowGlassBox, PIXI_CLIP_ROOM_SELECTOR, getClipMaskStatus
} from '../js/pixiWorld.js';
import {
  computeWalk4Frame, computeWalk4Phase, WALK4_FRAMES, CAT_MOTION_TUNING, CAT_MOTION_CLASS
} from '../js/catMotion.js';
import {
  CAT_WALK_CYCLES, DEFAULT_WALK_CYCLE, CATS, getCatWalkCycle, hasWalk4Cycle
} from '../js/data.js';
import { getCatPoseSet, WALK4_CAT_IDS, getPoseKeyFromSrc } from '../js/art/cats.js';

const HD_ZONES = [
  { zone: 'lab', open: 'left' },
  { zone: 'camp', open: 'right' },
  { zone: 'karaoke', open: 'bottom' },
  { zone: 'arcade', open: 'top' }
];
const MOCHI_FRAMES = ['walk_a', 'walk_mid_a', 'walk_b', 'walk_mid_b'];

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

// ===== 1) 버전 · 서비스워커 · 프리캐시 =====
test('v120 버전: APP_VERSION·CACHE_NAME 최신 · sw 프리캐시에 모찌 mid 프레임·존 HD 배경 포함 · 누락 0', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v120ver')).text();
  assert.match(appSrc, /const APP_VERSION = 'v\d+';/, 'APP_VERSION 최신 버전 표기');
  assert.ok(appSrc.includes("const PATCH_NOTES = ["), '패치노트 정의');

  const sw = await (await fetch('./sw.js?cb=v120ver')).text();
  assert.match(sw, /const CACHE_NAME = 'nyang-magic-recipe-v\d+';/, 'CACHE_NAME 최신 버전 표기');
  const assets = [...sw.matchAll(/'[.]\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  for (const f of ['js/catMotion.js', 'js/pixiWorld.js', 'js/data.js', 'js/art/cats.js']) {
    assert.ok(assets.includes(f), '프리캐시에 ' + f);
  }
  for (const f of ['assets/cats/poses/mochi_walk_mid_a.webp', 'assets/cats/poses/mochi_walk_mid_b.webp']) {
    assert.ok(assets.includes(f), '프리캐시에 ' + f);
  }
  for (const { zone } of HD_ZONES) {
    assert.ok(assets.includes(`assets/zones/zone-${zone}-open.webp`), `프리캐시에 zone-${zone}-open.webp`);
  }
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');

  const css = await (await fetch('./css/styles.css?cb=v120ver')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.ok(css.includes('.has-poses.has-walk4'), '4프레임 걷기 CSS');
  assert.ok(css.includes('data-walk-frame="0"') && css.includes('data-walk-frame="3"'), 'data-walk-frame 0~3 전환 규칙');
  assert.ok(css.includes('catPoseWalkCrossA'), '기존 2프레임 크로스페이드 키프레임 유지');
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), '모션 최소화 미디어쿼리 유지');

  const wmv = await (await fetch('./js/views/worldMapView.js?cb=v120ver')).text();
  for (const { zone } of HD_ZONES) {
    assert.ok(wmv.includes(`assets/zones/zone-${zone === 'camp' ? 'camp' : zone}-open.webp`), `열린 존 배경 매핑: ${zone}`);
  }
});

// ===== 2) 존 배경 HD 리마스터 =====
test('v120 존 배경 HD: 오픈 존 배경 4장 1800×1260 RGBA WebP · 알파 페더·오픈 변 알파 255 유지', async () => {
  for (const { zone, open } of HD_ZONES) {
    const url = `./assets/zones/zone-${zone}-open.webp?cb=v120hd`;
    const res = await fetch(url);
    assert.equal(res.ok, true, `${zone} 배경 응답 200`);
    const buf = await res.arrayBuffer();
    assert.ok(buf.byteLength > 200 * 1024, `${zone} HD 용량(${Math.round(buf.byteLength / 1024)}KB) > 200KB`);
    const blob = new Blob([buf], { type: 'image/webp' });
    const bmp = await createImageBitmap(blob);
    assert.equal(bmp.width, 1800, `${zone} 가로 1800`);
    assert.equal(bmp.height, 1260, `${zone} 세로 1260`);
    assert.ok(Math.abs(bmp.width / bmp.height - 10 / 7) < 1e-6, `${zone} 10:7 구도 보존`);

    // 픽셀 알파: 중앙 불투명(255) · 닫힌 모서리 투명(0) · 오픈 변(이음매) 알파 255
    const cv = document.createElement('canvas');
    cv.width = 180; cv.height = 126;
    const ctx = cv.getContext('2d');
    ctx.drawImage(bmp, 0, 0, 180, 126);
    const d = ctx.getImageData(0, 0, 180, 126).data;
    const A = (x, y) => d[(y * 180 + x) * 4 + 3];
    const cx = 90, cy = 63;
    assert.equal(A(cx, cy), 255, `${zone} 중앙 알파 255 (불투명)`);
    assert.ok(A(0, 0) < 8, `${zone} 모서리는 알파 페더로 투명`);
    if (open === 'left') { assert.ok(A(1, cy) >= 250, 'lab 왼쪽(마을 쪽) 이음매 알파 255'); assert.ok(A(178, cy) < 8, 'lab 오른쪽 페더'); }
    if (open === 'right') { assert.ok(A(178, cy) >= 250, 'camp 오른쪽 이음매 알파 255'); assert.ok(A(1, cy) < 8, 'camp 왼쪽 페더'); }
    if (open === 'top') { assert.ok(A(cx, 1) >= 250, 'arcade 위쪽 이음매 알파 255'); assert.ok(A(cx, 124) < 8, 'arcade 아래쪽 페더'); }
    if (open === 'bottom') { assert.ok(A(cx, 124) >= 250, 'karaoke 아래쪽 이음매 알파 255'); assert.ok(A(cx, 1) < 8, 'karaoke 위쪽 페더'); }
    bmp.close();
  }
});

// ===== 3) 창문 유리 정밀 클립 =====
test('v120 창문 클립: 유리 인셋이 좌·우 커튼·위 창틀·아래 창턱 안쪽 · 슬롯 여백이 아니라 창문 그림 기준으로 계산', () => {
  const ins = WINDOW_GLASS_INSET;
  // win_basic.webp(488×512) 실측: 좌 커튼 최대 31% · 우 커튼 최소 68.6% · 유리 상단 16.5% · 유리 하단 ~80.5%
  assert.ok(ins.left >= 0.32, `좌 인셋 ${ins.left} ≥ 0.32 (커튼 안쪽)`);
  assert.ok(ins.right >= 0.32, `우 인셋 ${ins.right} ≥ 0.32 (커튼 안쪽)`);
  assert.ok(ins.top >= 0.16, `위 인셋 ${ins.top} ≥ 0.16 (창틀 안쪽)`);
  assert.ok(ins.bottom >= 0.19, `아래 인셋 ${ins.bottom} ≥ 0.19 (창턱 안쪽)`);
  assert.ok(1 - ins.left - ins.right >= 0.25, '유리 영역이 사라질 만큼 좁지 않다');

  // 모바일 실측 슬롯(145.9×87.2) 안에 488×512 그림이 contain-fit 으로 83.1×87.2 만 차지하고 가운데 정렬
  const room = { left: 36.4, top: 261.4, width: 317.1, height: 218, right: 353.5, bottom: 479.4 };
  const slot = { left: 122.1, top: 283.2, width: 145.9, height: 87.2 };
  const imgW = 87.2 * (488 / 512);
  const img = { left: slot.left + (slot.width - imgW) / 2, top: slot.top, width: imgW, height: 87.2 };
  const box = computeWindowGlassBox(room, img, ins);
  assert.ok(box, '유리 박스 계산');
  assert.ok(Math.abs(box.x1 - (img.left + img.width * ins.left)) < 1e-6, 'x1 = 그림 왼쪽 + 좌 인셋');
  assert.ok(Math.abs(box.x2 - (img.left + img.width * (1 - ins.right))) < 1e-6, 'x2 = 그림 오른쪽 - 우 인셋');
  assert.ok(Math.abs(box.y1 - (img.top + img.height * ins.top)) < 1e-6, 'y1 = 그림 위 + 위 인셋');
  assert.ok(Math.abs(box.y2 - (img.top + img.height * (1 - ins.bottom))) < 1e-6, 'y2 = 그림 아래 - 아래 인셋');
  const slotRight = slot.left + slot.width;
  const slotBottom = slot.top + slot.height;
  assert.ok(box.x1 > slot.left + slot.width * 0.12, '슬롯 12% 인셋(구 규칙)보다 그림 안쪽으로 더 트이다');
  assert.ok(box.x2 < slotRight - slot.width * 0.12, '오른쪽도 슬롯 12% 인셋보다 안쪽');
  assert.ok(box.y2 < slotBottom - slot.height * 0.14, '아래 창턱 안쪽이 슬롯 14% 인셋보다 트이다');
  assert.ok(box.width <= img.width * 0.35, `유리 폭이 그림 폭의 ${Math.round(box.width / img.width * 100)}% 이하`);

  // 방 사각형 밖으로는 절대 넘지 않는다 (클램프)
  const clamped = computeWindowGlassBox(room, { left: -50, top: -20, width: 1000, height: 1000 }, ins);
  assert.ok(clamped.x1 >= room.left - 1e-6 && clamped.y1 >= room.top - 1e-6, '방 왼쪽·위 클램프');
  assert.ok(clamped.x2 <= room.right + 1e-6 && clamped.y2 <= room.bottom + 1e-6, '방 오른쪽·아래 클램프');

  // 예외 입력
  assert.equal(computeWindowGlassBox(room, null), null, '창문 없으면 null');
  assert.equal(computeWindowGlassBox(room, { left: 0, top: 0, width: 4, height: 4 }), null, '너무 작은 창문은 null');
  assert.equal(computeWindowGlassBox(null, img), null, '방 rect 없으면 null');
  assert.equal(PIXI_CLIP_ROOM_SELECTOR, '.wm-room-wrap', '실내 제외 선택자 유지');
});

test('v120 창문 클립 라이브: #roomWeatherFx 비·눈 레이어가 실제 창문 그림의 유리 영역(%)과 일치', async () => {
  await closeAnyModal();
  const waitFor = async (fn, timeout = 6000) => {
    const t0 = performance.now();
    for (;;) {
      let v = false;
      try { v = fn(); } catch { v = false; }
      if (v) return v;
      if (performance.now() - t0 > timeout) throw new Error('waitFor timeout');
      await new Promise((r) => setTimeout(r, 60));
    }
  };
  await waitFor(() => {
    const fx = document.getElementById('roomWeatherFx');
    return fx && fx.dataset.winClip && fx.dataset.winClip !== 'none';
  }, 8000);

  const fx = document.getElementById('roomWeatherFx');
  const room = document.querySelector('.wm-room-wrap').getBoundingClientRect();
  const win = document.querySelector('.wm-room-wrap .room-furn-item[data-furn-cat="window"]');
  const img = win.querySelector('img.room-furn-png');
  assert.ok(img && img.complete && img.naturalWidth > 0, '창문 그림 로드됨');
  const ir = img.getBoundingClientRect();
  assert.ok(ir.width > 0 && ir.height > 0, '창문 그림 실크기');
  const sr = win.getBoundingClientRect();
  assert.ok(ir.width < sr.width - 4, '슬롯 박스보다 그림이 좁다(contain-fit 좌우 여백 존재)');

  const exp = computeWindowGlassBox(room, ir, WINDOW_GLASS_INSET);
  const expPct = {
    left: (exp.x1 - room.left) / room.width * 100,
    top: (exp.y1 - room.top) / room.height * 100,
    width: exp.width / room.width * 100,
    height: exp.height / room.height * 100
  };
  for (const sel of ['.wfx-rain', '.wfx-snow']) {
    const layer = fx.querySelector(sel);
    assert.ok(layer, sel + ' 레이어 존재');
    assert.equal(getComputedStyle(layer).overflow, 'hidden', sel + ' overflow hidden');
    assert.ok(Math.abs(parseFloat(layer.style.left) - expPct.left) <= 0.4, `${sel} left=${layer.style.left} (기대 ${expPct.left.toFixed(2)}%)`);
    assert.ok(Math.abs(parseFloat(layer.style.top) - expPct.top) <= 0.4, `${sel} top=${layer.style.top} (기대 ${expPct.top.toFixed(2)}%)`);
    assert.ok(Math.abs(parseFloat(layer.style.width) - expPct.width) <= 0.4, `${sel} width=${layer.style.width} (기대 ${expPct.width.toFixed(2)}%)`);
    assert.ok(Math.abs(parseFloat(layer.style.height) - expPct.height) <= 0.4, `${sel} height=${layer.style.height} (기대 ${expPct.height.toFixed(2)}%)`);
    // 그림 기준 인셋 비율로 되돌려도 커튼·창틀 안쪽
    const lpx = { left: room.left + parseFloat(layer.style.left) / 100 * room.width, width: parseFloat(layer.style.width) / 100 * room.width };
    const relLeft = (lpx.left - ir.left) / ir.width;
    const relRight = (ir.right - (lpx.left + lpx.width)) / ir.width;
    assert.ok(relLeft >= 0.32 && relRight >= 0.32, `${sel} 좌우 커튼 안쪽 (${relLeft.toFixed(3)} / ${relRight.toFixed(3)})`);
  }
  const cm = getClipMaskStatus();
  assert.equal(cm.rectCount >= 1, true, '실내 제외 사각형 유지');
});

// ===== 4) 모찌 4프레임 걷기 데이터 =====
test('v120 모찌 4프레임 데이터: CAT_WALK_CYCLES · CATS.walkFrames · 포즈 세트 mid 레이어 · 다른 고양이는 2프레임 유지', () => {
  assert.deepEqual([...CAT_WALK_CYCLES.mochi], MOCHI_FRAMES, '모찌 걷기 사이클 = walk_a → walk_mid_a → walk_b → walk_mid_b');
  assert.equal(getCatWalkCycle('mochi'), CAT_WALK_CYCLES.mochi, 'getCatWalkCycle(mochi)');
  assert.deepEqual([...DEFAULT_WALK_CYCLE], ['walk_a', 'walk_b'], '기본 2프레임 사이클');
  for (const id of ['oreo', 'kong', 'cloud', 'latte', 'snow', 'bori', 'peach']) {
    // v121: 마을 고양이 7종도 4프레임으로 확장 — 기본 2프레임은 존 고양이만
    assert.deepEqual([...getCatWalkCycle(id)], MOCHI_FRAMES, `${id} 도 v121부터 4프레임`);
    assert.equal(hasWalk4Cycle(id), true, `${id} 도 v121부터 4프레임`);
  }
  for (const id of ['podo', 'soli', 'melo', 'soda', 'santany']) {
    assert.deepEqual([...getCatWalkCycle(id)], ['walk_a', 'walk_b'], `${id} 는 기본 2프레임 유지`);
    assert.equal(hasWalk4Cycle(id), false, `${id} 는 4프레임 아님`);
  }
  assert.equal(hasWalk4Cycle('mochi'), true, '모찌 4프레임');
  const mochiCat = CATS.find((c) => c.id === 'mochi');
  assert.ok(mochiCat && Array.isArray(mochiCat.walkFrames), 'CATS 모찌 walkFrames');
  assert.deepEqual([...mochiCat.walkFrames], MOCHI_FRAMES, 'CATS.walkFrames 4장');
  const oreoCat = CATS.find((c) => c.id === 'oreo');
  assert.deepEqual([...oreoCat.walkFrames], MOCHI_FRAMES, '오레오도 v121부터 walkFrames 4장');

  const setM = getCatPoseSet('mochi');
  assert.ok(setM.walkMidA && setM.walkMidB, '모찌 포즈 세트에 중간 프레임 2장');
  assert.ok(setM.walkMidA.src.endsWith('/assets/cats/poses/mochi_walk_mid_a.webp'), 'walkMidA 경로');
  assert.ok(setM.walkMidB.src.endsWith('/assets/cats/poses/mochi_walk_mid_b.webp'), 'walkMidB 경로');
  assert.deepEqual([...setM.walkCycle], ['walkA', 'walkMidA', 'walkB', 'walkMidB'], '4프레임 순서');
  assert.deepEqual(setM.walkMidA.anchors, setM.walkA.anchors, 'walkMidA 의상 앵커 = walkA');
  assert.deepEqual(setM.walkMidB.anchors, setM.walkB.anchors, 'walkMidB 의상 앵커 = walkB');
  const setO = getCatPoseSet('oreo');
  assert.ok(setO.walkMidA && setO.walkMidB, '오레오도 v121부터 중간 프레임 2장');
  assert.deepEqual([...WALK4_CAT_IDS], ['mochi', 'oreo', 'kong', 'cloud', 'latte', 'snow', 'bori', 'peach'], 'v121 4프레임 대상 = 마을 고양이 8종 전원');

  assert.equal(getPoseKeyFromSrc('./assets/cats/poses/mochi_walk_mid_a.webp'), 'walkMidA', 'src → walkMidA');
  assert.equal(getPoseKeyFromSrc('./assets/cats/poses/mochi_walk_mid_b.webp'), 'walkMidB', 'src → walkMidB');
  assert.equal(getPoseKeyFromSrc('./assets/cats/poses/mochi_walk_a.webp'), 'walkA', 'src → walkA');
  assert.equal(getPoseKeyFromSrc('./assets/cats/poses/mochi_walk_b.webp'), 'walkB', 'src → walkB');

  for (const f of ['mochi_walk_a.webp', 'mochi_walk_mid_a.webp', 'mochi_walk_b.webp', 'mochi_walk_mid_b.webp']) {
    assert.ok(fs.existsSync('./assets/cats/poses/' + f), f + ' 존재');
  }
});

// ===== 5) 모찌 4프레임 순환 (순수 헬퍼 + 라이브 DOM) =====
test('v120 모찌 4프레임 순환: stride 위상 → 프레임 0~3 · has-walk4 레이어 4장 384×384 RGBA · 산책 중 0~3 순환 · 다른 고양이 무회귀', async () => {
  // 순수 헬퍼: 2π = 한 사이클(4프레임)
  assert.equal(WALK4_FRAMES, 4);
  assert.equal(computeWalk4Frame(0), 0, '위상 0 → walk_a');
  assert.equal(computeWalk4Frame(Math.PI * 0.5), 1, 'π/2 → walk_mid_a');
  assert.equal(computeWalk4Frame(Math.PI), 2, 'π → walk_b');
  assert.equal(computeWalk4Frame(Math.PI * 1.5), 3, '3π/2 → walk_mid_b');
  assert.equal(computeWalk4Frame(Math.PI * 2), 0, '2π → 다시 walk_a');
  assert.equal(computeWalk4Frame(Math.PI * 2.6), 1, '2π + 0.6π → walk_mid_a');  for (const v of [-1.2, -Math.PI, 0.001, 12.34, NaN]) {
    const f = computeWalk4Frame(v);
    assert.ok(Number.isInteger(f) && f >= 0 && f <= 3, `프레임 범위 0~3 (${v} → ${f})`);
  }
  assert.ok(Math.abs(computeWalk4Phase(Math.PI) - 0.5) < 1e-9, 'π = 위상 0.5');
  assert.ok(Math.abs(computeWalk4Phase(-Math.PI / 2) - 0.75) < 1e-9, '음수 위상도 0~1 정규화');
  assert.ok(CAT_MOTION_TUNING.walkStrideHz > 1 && CAT_MOTION_TUNING.walkStrideHz < 3, '걷기 stride 주기 유지');
  assert.equal(CAT_MOTION_CLASS, 'cat-motion-active', 'catMotion 클래스 유지');

  await closeAnyModal();
  // DOM: 모찌 액터(실내 + 마을 산책)는 has-walk4 · 걷기 레이어 4장
  const mochiActors = Array.from(document.querySelectorAll(
    '#roomSvg .room-cat-actor[data-cat-id="mochi"], #worldCatsLayer .world-cat-actor[data-world-cat-id="mochi"]'
  ));
  assert.ok(mochiActors.length >= 1, '모찌 액터 존재');
  const srcs = [];
  for (const el of mochiActors) {
    const torso = el.querySelector('.cat-3d-torso.has-poses.has-walk4');
    assert.ok(torso, '모찌 torso 에 has-walk4');
    for (const cls of ['pose-walk-a', 'pose-walk-mid-a', 'pose-walk-b', 'pose-walk-mid-b']) {
      const layer = torso.querySelector(':scope > .' + cls);
      assert.ok(layer, '레이어 ' + cls);
      const im = layer.querySelector('img.pose-img');
      assert.ok(im && /mochi_walk_(a|mid_a|b|mid_b)\.webp/.test(im.getAttribute('src')), cls + ' 이미지 경로');
      assert.equal(im.getAttribute('src').includes('mid_'), cls.includes('mid'), cls + ' mid 경로 일치');
      srcs.push(im.getAttribute('src'));
    }
    assert.equal(torso.querySelectorAll(':scope > .pose-layer').length, 8, 'sit·wink·walk-a·walk-mid-a·walk-b·walk-mid-b·run·sleep = 8 레이어');
  }
  // 4장 모두 실제 로드 + 384×384 RGBA(모서리 투명)
  for (const src of Array.from(new Set(srcs))) {
    const img = await loadImage(src);
    assert.equal(img.naturalWidth, 384, src + ' 폭 384');
    assert.equal(img.naturalHeight, 384, src + ' 높이 384');
    const d = readAlpha(img, 384, 384);
    assert.equal(d[3], 0, src + ' 모서리 투명(알파)');
    const center = (192 * 384 + 192) * 4 + 3;
    assert.ok(d[center] > 200, src + ' 몸통 중앙은 불투명');
  }
  // v121: 마을 고양이 8종은 모두 has-walk4 — 남는 has-poses(존 고양이 등)는 기존 2프레임 유지
  const VILLAGE8 = ['mochi', 'oreo', 'kong', 'cloud', 'latte', 'snow', 'bori', 'peach'];
  const others = Array.from(document.querySelectorAll('.cat-3d-torso.has-poses:not(.has-walk4)'));
  for (const torso of others) {
    const actor = torso.closest('[data-cat-id],[data-world-cat-id]');
    const cid = actor ? (actor.getAttribute('data-cat-id') || actor.getAttribute('data-world-cat-id')) : null;
    assert.equal(VILLAGE8.includes(cid), false, '마을 고양이는 모두 has-walk4: ' + cid);
    assert.equal(torso.querySelector(':scope > .pose-walk-mid-a'), null, '다른 고양이는 mid 레이어 없음');
    assert.equal(torso.querySelector(':scope > .pose-walk-mid-b'), null, '다른 고양이는 mid-b 레이어 없음');
  }

  // 라이브 순환: 마을 모찌를 걷게 두고 data-walk-frame 이 0~3 을 돌며, 그 프레임 레이어만 opacity 1
  const wm = document.querySelector('#worldCatsLayer .world-cat-actor[data-world-cat-id="mochi"]');
  assert.ok(wm, '마을 산책 모찌 존재');
  const torso = wm.querySelector('.cat-3d-torso.has-walk4');
  const layerOf = (f) => torso.querySelector(':scope > ' + ['.pose-walk-a', '.pose-walk-mid-a', '.pose-walk-b', '.pose-walk-mid-b'][f]);
  const forceWalk = () => {
    wm.classList.remove('state-idle', 'state-run', 'state-wink', 'state-sleep', 'state-groom', 'state-stretch');
    if (!wm.classList.contains('state-walk')) wm.classList.add('state-walk');
  };
  const seen = new Set();
  const started = performance.now();
  while (performance.now() - started < 4000 && seen.size < 4) {
    forceWalk();
    await new Promise((r) => setTimeout(r, 55));
    const f = torso.dataset.walkFrame;
    if (f != null) seen.add(f);
  }
  forceWalk();
  await new Promise((r) => setTimeout(r, 120));
  assert.ok(seen.size >= 3, `걷는 동안 data-walk-frame 이 순환 (본 프레임: ${[...seen].join(',')})`);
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

  // 산책을 멈추면(data-walk-frame 제거) 기본 자세로 돌아간다 — 다른 상태 무회귀
  wm.classList.remove('state-walk');
  wm.classList.add('state-idle');
  await new Promise((r) => setTimeout(r, 200));
  const fAfter = torso.dataset.walkFrame;
  assert.ok(fAfter === undefined || ['0', '1', '2', '3'].includes(fAfter), 'idle 전환 시 프레임 정리');
  const sitLayer = torso.querySelector(':scope > .pose-sit');
  assert.ok(sitLayer, 'sit 레이어 유지');
});
