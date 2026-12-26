// 냥이네 마법의 레시피 v124 — 🌿 4모서리 숲·안개 개별 수채화 교체
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행)
//
// - js/zones.js: WORLD_CORNERS 4개가 각자 고유한 수채화 타일(img)을 가진다
// - js/views/worldMapView.js: corner-scene <img> 가 c.img 를 쓴다(미러 없음)
// - css/styles.css: .corner-ne/.corner-sw/.corner-se 미러 transform 0건
// - assets/world/corner-nw/ne/sw/se.webp: 1280x854 RGBA WebP · SHA-256 4장 모두 다름 ·
//   가장자리 알파 0(코사인 페더 베이크) · 실이미지 로드·디코드 확인
// - sw.js·index.html 프리캐시/프리로드에 4장 포함, 구 corner-mist.webp 참조 0건
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { WORLD_CORNERS, VILLAGE_X, VILLAGE_Y } from '../js/zones.js';

const CORNER_IDS = ['nw', 'ne', 'sw', 'se'];
const TILE_W = 1280;
const TILE_H = 854;
const MIN_BYTES = 150 * 1024;
const MAX_BYTES = 250 * 1024;

async function closeAnyModal() {
  for (let i = 0; i < 8; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]');
    if (!closer) break;
    closer.click();
    await new Promise((r) => setTimeout(r, 280));
  }
}

async function waitFor(fn, timeout = 8000) {
  const start = performance.now();
  let lastErr = null;
  for (;;) {
    let v = false;
    try { v = fn(); } catch (e) { lastErr = e; v = false; }
    if (v) return v;
    if (performance.now() - start > timeout) throw new Error('waitFor timeout' + (lastErr ? ': ' + lastErr.message : ''));
    await new Promise((r) => setTimeout(r, 50));
  }
}

function ruleBlocks(css, selector) {
  const out = [];
  const re = /(?:^|\n)([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const sel = m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' ');
    if (sel === selector) out.push(m[2]);
  }
  return out;
}

function fnv1a(bytes) {
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return ('00000000' + h.toString(16)).slice(-8);
}

async function sha256Hex(buf) {
  if (globalThis.crypto && globalThis.crypto.subtle && globalThis.crypto.subtle.digest) {
    try {
      const d = await globalThis.crypto.subtle.digest('SHA-256', buf);
      return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch (e) { /* fall through */ }
  }
  return fnv1a(new Uint8Array(buf));
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed: ' + src));
    img.src = src;
  });
}

// ===== 1) 버전 · 프리캐시 · 프리로드 · 미러 제거 =====
test('v124 버전·프리캐시: APP_VERSION·CACHE_NAME v124 · 패치노트 1줄 · 4모서리 타일 프리캐시·프리로드 · 구 corner-mist 참조 0건', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v124ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v124';"), 'APP_VERSION = v124');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('네 모서리 숲·안개 배경이 저마다 다른 수채화 풍경 4종'), 'v124 패치노트 문구');

  const sw = await (await fetch('./sw.js?cb=v124ver')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v124';"), 'CACHE_NAME = v124');
  for (const id of CORNER_IDS) {
    assert.ok(sw.includes(`'./assets/world/corner-${id}.webp'`), `corner-${id}.webp 프리캐시`);
  }
  assert.equal(sw.includes('corner-mist.webp'), false, '구 corner-mist.webp 프리캐시 제거');
  assert.equal(fs.existsSync('./assets/world/corner-mist.webp'), false, '구 corner-mist.webp 파일 정리');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');

  const html = await (await fetch('./index.html?cb=v124ver')).text();
  for (const id of CORNER_IDS) {
    assert.ok(html.includes(`<link rel="preload" as="image" href="./assets/world/corner-${id}.webp"`), `preload corner-${id}`);
  }
  assert.equal(html.includes('corner-mist.webp'), false, 'index.html 구 타일 참조 0건');

  const viewSrc = await (await fetch('./js/views/worldMapView.js?cb=v124ver')).text();
  assert.equal(viewSrc.includes('corner-mist.webp'), false, 'worldMapView 구 타일 참조 0건');
  assert.ok(viewSrc.includes('src="./${c.img}"'), 'corner-scene img 가 WORLD_CORNERS.img 를 사용');
  assert.ok(viewSrc.includes('data-corner="${c.id}"'), 'corner-scene img 에 data-corner 식별자');
});

// ===== 2) WORLD_CORNERS · CSS 미러 transform 0건 · mask-image 0건 =====
test('v124 4모서리 타일 정의: WORLD_CORNERS 마다 서로 다른 img 경로 · CSS 미러 transform 0건 · mask-image 0건', async () => {
  assert.deepEqual(WORLD_CORNERS.map((c) => c.id), CORNER_IDS, '모서리 id 순서');
  const imgs = [];
  for (const c of WORLD_CORNERS) {
    assert.equal(c.img, `assets/world/corner-${c.id}.webp`, `${c.id} 전용 타일 경로`);
    assert.equal(c.width, VILLAGE_X, `${c.id} width`);
    assert.equal(c.height, VILLAGE_Y, `${c.id} height`);
    assert.equal(fs.existsSync('./' + c.img), true, `${c.id} 타일 파일 존재`);
    imgs.push(c.img);
  }
  assert.equal(new Set(imgs).size, 4, '4모서리 서로 다른 파일 경로');

  const css = await (await fetch('./css/styles.css?cb=v124ver')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.ok(css.includes('.corner-scene') && css.includes('.corner-mist-img'), 'corner-scene 스타일 유지');
  // v124: 미러 transform 규칙 완전 제거 — .corner-ne/.corner-sw/.corner-se 에 transform 0건
  for (const id of ['ne', 'sw', 'se']) {
    const blocks = ruleBlocks(css, `.corner-${id}`).join('\n');
    assert.equal(/transform\s*:/.test(blocks), false, `.corner-${id} 미러 transform 제거`);
    assert.equal(/scaleX|scaleY|scale\(/.test(blocks), false, `.corner-${id} scale 반전 제거`);
  }
  assert.equal(/\.corner-(ne|sw|se)\s*\{[^{}]*transform/.test(css), false, 'corner-ne/sw/se transform 규칙 0건');
  // 미러 transform 은 네 모서리 타일 구역에만 있던 것이므로 corner-scene 구역에 scaleX(-1) 이 남지 않았는지 확인
  const secStart = css.indexOf('.corner-scene {');
  assert.ok(secStart > 0, '.corner-scene 규칙 위치');
  const secEnd = css.indexOf('/* 존 스트립은 마을 배경', secStart);
  const cornerSection = css.slice(secStart, secEnd > secStart ? secEnd : secStart + 900);
  assert.equal(/transform\s*:/.test(cornerSection), false, 'corner-scene CSS 구역 transform 0건');
  const fogStart = css.indexOf('/* v122: 4모서리 개별 자연 안개');
  assert.ok(fogStart > 0, 'v122 CSS 안개 구역 유지');
});

// ===== 3) 실제 이미지 파일 — 해시 4장 모두 다름 · 크기 · 알파 페더 · 로드·디코드 =====
test('v124 타일 4장 실측: SHA-256 서로 다름 · 150~250KB · 1280×854 · 가장자리 알파 0 · 중앙 불투명 · 실이미지 로드', async () => {
  const hashes = [];
  const pixelSigs = [];
  for (const id of CORNER_IDS) {
    const url = `./assets/world/corner-${id}.webp?cb=v124img`;
    const res = await fetch(url);
    assert.equal(res.ok, true, `${id} HTTP 200`);
    const buf = await res.arrayBuffer();
    assert.ok(buf.byteLength >= MIN_BYTES && buf.byteLength <= MAX_BYTES,
      `${id} 용량 ${Math.round(buf.byteLength / 1024)}KB (150~250KB 목표)`);
    hashes.push(await sha256Hex(buf));

    const img = await loadImage(url);
    assert.equal(img.naturalWidth, TILE_W, `${id} naturalWidth 1280`);
    assert.equal(img.naturalHeight, TILE_H, `${id} naturalHeight 854`);

    // 캔버스에 그려 RGBA 실측: 가장자리 알파 0(페더 베이크) · 중앙 불투명 · 좌우/상하 끝 모두 투명
    const cv = document.createElement('canvas');
    cv.width = TILE_W; cv.height = TILE_H;
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const px = (x, y) => [...ctx.getImageData(x, y, 1, 1).data];
    const edges = [px(0, TILE_H >> 1), px(TILE_W - 1, TILE_H >> 1), px(TILE_W >> 1, 0), px(TILE_W >> 1, TILE_H - 1)];
    for (const e of edges) assert.ok(e[3] <= 8, `${id} 가장자리 알파 ~0 (${e[3]})`);
    for (const c of [px(0, 0), px(TILE_W - 1, 0), px(0, TILE_H - 1), px(TILE_W - 1, TILE_H - 1)]) {
      assert.ok(c[3] <= 4, `${id} 모서리 픽셀 알파 0 (${c[3]})`);
    }
    const center = px(TILE_W >> 1, TILE_H >> 1);
    assert.ok(center[3] >= 240, `${id} 중앙 알파 불투명 (${center[3]})`);
    // 안쪽(페더 끝 140px) 은 거의 완전 불투명
    const inner = px(150, TILE_H >> 1);
    assert.ok(inner[3] >= 235, `${id} 안쪽 알파 복원 (${inner[3]})`);

    // 32x32 다운샘플 색상 서명 — 4장 그림 내용이 실제로 다름을 픽셀 수준에서도 확인
    const sm = document.createElement('canvas');
    sm.width = 32; sm.height = 32;
    const sctx = sm.getContext('2d');
    sctx.drawImage(img, 0, 0, 32, 32);
    const data = sctx.getImageData(0, 0, 32, 32).data;
    let acc = 0;
    for (let i = 0; i < data.length; i++) acc = (Math.imul(acc, 31) + data[i] + i) >>> 0;
    pixelSigs.push(acc);
  }
  assert.equal(new Set(hashes).size, 4, 'SHA-256 4장 모두 서로 다름');
  assert.equal(new Set(pixelSigs).size, 4, '픽셀 서명 4장 모두 서로 다름');
  assert.equal(new Set(hashes.map((h) => h.slice(0, 8))).size, 4, '해시 앞 8자리도 모두 다름');
});

// ===== 4) 라이브 DOM — 4모서리 corner-scene 각자 다른 이미지 · 미러 transform none · 실제 로드 =====
test('v124 라이브 DOM: corner-scene 4개가 저마다 다른 corner-<id>.webp 를 쓰고 미러 transform none · 이미지 로드 완료 · 좌표 일치', async () => {
  await closeAnyModal();
  await waitFor(() => document.querySelectorAll('.corner-scene').length === 4, 8000);

  const scenes = [...document.querySelectorAll('.corner-scene')];
  assert.equal(scenes.length, 4, '.corner-scene 4개');
  const srcs = [];
  for (const id of CORNER_IDS) {
    const scene = document.querySelector(`.corner-scene.corner-${id}`);
    assert.ok(scene, `.corner-scene.corner-${id} 존재`);
    const tf = getComputedStyle(scene).transform;
    assert.ok(tf === 'none', `corner-${id} 씬 미러 transform none (${tf})`);
    const img = scene.querySelector('img.corner-mist-img');
    assert.ok(img, `corner-${id} img.corner-mist-img 존재`);
    assert.ok(img.getAttribute('src').includes(`assets/world/corner-${id}.webp`), `corner-${id} 고유 src`);
    assert.equal(img.getAttribute('data-corner'), id, `corner-${id} data-corner`);
    assert.ok(img.complete && img.naturalWidth === TILE_W && img.naturalHeight === TILE_H,
      `corner-${id} 이미지 로드·디코드 완료 (${img.naturalWidth}x${img.naturalHeight})`);
    const imgTf = getComputedStyle(img).transform;
    assert.ok(imgTf === 'none', `corner-${id} img 미러 transform none (${imgTf})`);
    srcs.push(img.getAttribute('src'));
  }
  assert.equal(new Set(srcs).size, 4, '라이브 4모서리 img src 4개 모두 서로 다름');

  // 월드 좌표: NW(0,0) · NE(우상) · SW(좌하) · SE(우하) 순서 그대로
  const rectOf = (id) => document.querySelector(`.corner-scene.corner-${id}`).getBoundingClientRect();
  const nw = rectOf('nw'), ne = rectOf('ne'), sw = rectOf('sw'), se = rectOf('se');
  assert.ok(nw.left < ne.left && sw.left < se.left, 'NW/SW 가 왼쪽, NE/SE 가 오른쪽');
  assert.ok(nw.top < sw.top && ne.top < se.top, 'NW/NE 가 위쪽, SW/SE 가 아래쪽');
  assert.ok(Math.abs(nw.width - ne.width) < 2 && Math.abs(nw.height - sw.height) < 2, '4모서리 타일 크기 동일');
});
