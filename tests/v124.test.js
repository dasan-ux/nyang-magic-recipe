// 냥이네 마법의 레시피 v124 → v125 계약 갱신: 🌿 4모서리 개별 타일 → 하나로 이어지는 연속 월드 배경
//
// v124에서는 4모서리 풍경 타일(corner-nw/ne/sw/se.webp)을 각자 배치했지만, 타일이 십자형 5존과
// 점 하나로만 맞닿아 전체보기에서 '네모난 섬 4장 + 십자형'으로 보였다(사용자 스샷 1번).
// v125는 월드 전체(4840×3220)를 덮는 연속 풍경(world-backdrop.webp) 하나로 모서리까지 채우고,
// 마을·4존 배경은 유기적 알파로 그 위에 녹아든다. 이에 맞춰 v124의 단언을 v125 계약으로 갱신했다
// (v122→v121 완화, v124→v123 갱신과 같은 선례).
//
// - js/zones.js: WORLD_BACKDROP(연속 월드 배경) · WORLD_CORNERS 좌표는 호환용으로 유지
// - js/views/worldMapView.js: corner-scene 대신 world-backdrop <img> + world-ambient
// - assets/world/world-backdrop.webp: 2420×1610 RGBA WebP · 가장자리 알파 0 · 중앙 불투명
// - sw.js·index.html: corner-*.webp 제거 → world-backdrop.webp · viewport-dusk.webp 프리캐시/프리로드
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { WORLD_BACKDROP, WORLD_CORNERS, VILLAGE_X, VILLAGE_Y } from '../js/zones.js';

const CORNER_IDS = ['nw', 'ne', 'sw', 'se'];
const BACKDROP_W = 2420;
const BACKDROP_H = 1610;

async function closeAnyModal() {
  for (let i = 0; i < 8; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]')
      || document.querySelector('#overlayRoot [data-action="close-overlay"]');
    if (!closer) break;
    closer.click();
    await new Promise((r) => setTimeout(r, 280));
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

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed: ' + src));
    img.src = src;
  });
}

// ===== 1) 버전 · 프리캐시 · 프리로드 =====
test('v124→v126 버전·프리캐시: APP_VERSION·CACHE_NAME v126 · 패치노트 1줄 · world-backdrop·viewport-day·viewport-dusk 프리캐시/프리로드 · corner 타일 참조 0건', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v126ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v129';"), 'APP_VERSION = v127');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('고양이들이 줌미즈 질주·추격전·식빵 포즈로 더 활기차게 뛰어다니고'), 'v127 패치노트 문구');

  const sw = await (await fetch('./sw.js?cb=v126ver')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v129';"), 'CACHE_NAME = v127');
  for (const a of ['./assets/world/world-backdrop.webp', './assets/world/viewport-day.webp', './assets/world/viewport-dusk.webp']) {
    assert.ok(sw.includes(`'${a}'`), `${a} 프리캐시`);
  }
  for (const id of CORNER_IDS) {
    assert.equal(sw.includes(`corner-${id}.webp`), false, `corner-${id}.webp 프리캐시 제거`);
    assert.equal(fs.existsSync(`./assets/world/corner-${id}.webp`), false, `구 corner-${id}.webp 파일 정리`);
  }
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');

  const html = await (await fetch('./index.html?cb=v125ver')).text();
  assert.ok(html.includes('<link rel="preload" as="image" href="./assets/world/world-backdrop.webp"'), 'preload world-backdrop');
  assert.ok(html.includes('<link rel="preload" as="image" href="./assets/world/viewport-dusk.webp"'), 'preload viewport-dusk');
  assert.equal(html.includes('corner-'), false, 'index.html 구 모서리 타일 참조 0건');

  const viewSrc = await (await fetch('./js/views/worldMapView.js?cb=v125ver')).text();
  assert.equal(viewSrc.includes('corner-scene'), false, 'worldMapView corner-scene 참조 0건');
  assert.equal(viewSrc.includes('corner-mist'), false, 'worldMapView corner-mist 참조 0건');
  assert.ok(viewSrc.includes('class="world-backdrop"') && viewSrc.includes('class="world-backdrop-img"'), 'world-backdrop img 출력');
  assert.ok(viewSrc.includes('src="./${WORLD_BACKDROP.img}"'), 'WORLD_BACKDROP.img 사용');
  assert.ok(viewSrc.includes('class="world-ambient"'), 'world-ambient(구름·반딧불) 출력');
  assert.ok(viewSrc.includes('class="world-period-veil period-${period}"'), 'world-period-veil 출력');
});

// ===== 2) WORLD_BACKDROP · WORLD_CORNERS 호환 · CSS =====
test('v124→v125 연속 월드 배경 정의: WORLD_BACKDROP 4840×3220 · WORLD_CORNERS 좌표 호환 유지 · mask-image 0건 · .world-backdrop CSS', async () => {
  assert.equal(WORLD_BACKDROP.img, 'assets/world/world-backdrop.webp', 'WORLD_BACKDROP.img');
  assert.equal(WORLD_BACKDROP.width, 4840, 'WORLD_BACKDROP.width = 4840');
  assert.equal(WORLD_BACKDROP.height, 3220, 'WORLD_BACKDROP.height = 3220');
  assert.deepEqual(WORLD_CORNERS.map((c) => c.id), CORNER_IDS, '모서리 id 순서(호환)');
  assert.equal(WORLD_CORNERS[0].x, 0);
  assert.equal(WORLD_CORNERS[0].y, 0);
  assert.equal(WORLD_CORNERS[3].x + WORLD_CORNERS[3].width, 4840);
  assert.equal(WORLD_CORNERS[3].y + WORLD_CORNERS[3].height, 3220);
  assert.equal(WORLD_CORNERS[1].x, 4840 - VILLAGE_X, 'NE x = 4840 - 1520');

  const css = await (await fetch('./css/styles.css?cb=v125ver')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.ok(css.includes('.world-backdrop {') && css.includes('.world-backdrop-img {'), 'world-backdrop 스타일');
  assert.equal(css.includes('.corner-scene'), false, 'corner-scene 스타일 제거');
  assert.equal(css.includes('.seam-mist'), false, 'seam-mist 스타일 제거');
  const bd = ruleBlocks(css, '.world-backdrop').join('\n');
  assert.ok(/z-index\s*:\s*1\b/.test(bd), '.world-backdrop z-index 1 (존 z5·마을 배경 z9 아래)');
  const bimg = ruleBlocks(css, '.world-backdrop-img').join('\n');
  assert.ok(/width\s*:\s*100%/.test(bimg) && /height\s*:\s*100%/.test(bimg), '.world-backdrop-img 가 월드 전체를 채운다');
  const canvasRule = ruleBlocks(css, '.world-canvas').join('\n');
  assert.ok(/background(-color)?\s*:\s*transparent\s*!important/.test(canvasRule), '.world-canvas 바탕 투명(크림 여백 제거)');
  const vp = css.slice(css.indexOf('v125: \'고양이와 스프'), css.indexOf('v125 UI:'));
  assert.ok(vp.includes('viewport-dusk.webp'), '뷰포트 배경이 viewport-dusk.webp 사용');
  assert.equal(vp.includes('#F3EFE1'), false, 'v125 월드 섹션에 구 크림(#F3EFE1) 바탕 0건');
});

// ===== 3) 실제 이미지 파일 — 연속 배경 · 뷰포트 하늘 · 유기적 알파 =====
test('v124→v125 배경 실측: world-backdrop 2420×1610 RGBA · 가장자리 알파 0 · 중앙 불투명 · viewport-dusk 1024×1536 · 존 배경 네 변 모두 유기 페더', async () => {
  const url = './assets/world/world-backdrop.webp?cb=v125img';
  const res = await fetch(url);
  assert.equal(res.ok, true, 'world-backdrop HTTP 200');
  const buf = await res.arrayBuffer();
  assert.ok(buf.byteLength >= 380 * 1024 && buf.byteLength <= 720 * 1024,
    `world-backdrop 용량 ${Math.round(buf.byteLength / 1024)}KB (380~720KB)`);
  const img = await loadImage(url);
  assert.equal(img.naturalWidth, BACKDROP_W, 'naturalWidth 2420');
  assert.equal(img.naturalHeight, BACKDROP_H, 'naturalHeight 1610');
  assert.ok(Math.abs(BACKDROP_W / BACKDROP_H - 4840 / 3220) < 0.005, '월드 비율(4840:3220)과 일치');

  const cv = document.createElement('canvas');
  cv.width = 242; cv.height = 161;
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0, 242, 161);
  const d = ctx.getImageData(0, 0, 242, 161).data;
  const A = (x, y) => d[(y * 242 + x) * 4 + 3];
  assert.equal(A(121, 80), 255, '중앙 알파 255');
  // 242x161 로 다운샘플해 재는 값이라 가장자리 몇 px 이 섞인다 → 24 이하(사실상 투명)로 확인
  for (const [x, y] of [[0, 80], [241, 80], [121, 0], [121, 160]]) assert.ok(A(x, y) <= 24, `가장자리 알파 ~0 (${x},${y}=${A(x, y)})`);
  for (const [x, y] of [[0, 0], [241, 0], [0, 160], [241, 160]]) assert.ok(A(x, y) <= 14, `모서리 픽셀 알파 ~0 (${x},${y}=${A(x, y)})`);

  // 뷰포트 하늘·초원 풍경
  const dusk = await loadImage('./assets/world/viewport-dusk.webp?cb=v125img');
  assert.equal(dusk.naturalWidth, 1024, 'viewport-dusk 가로 1024');
  assert.equal(dusk.naturalHeight, 1536, 'viewport-dusk 세로 1536');

  // 존 오픈 배경: 네 변 모두 유기적 페더(가장자리 <130 · 200px쯤 반투명 · 380px 안쪽 불투명) — '열린 변 255' 경계 규칙은 v125에서 폐기
  for (const z of ['lab', 'camp', 'karaoke', 'arcade']) {
    const zi = await loadImage(`./assets/zones/zone-${z}-open.webp?cb=v125img`);
    assert.equal(zi.naturalWidth, 1800, `${z} 1800`);
    assert.equal(zi.naturalHeight, 1260, `${z} 1260`);
    const c = document.createElement('canvas');
    c.width = 180; c.height = 126;
    const cx = c.getContext('2d');
    cx.drawImage(zi, 0, 0, 180, 126);
    const q = cx.getImageData(0, 0, 180, 126).data;
    const Q = (x, y) => q[(y * 180 + x) * 4 + 3];
    assert.equal(Q(90, 63), 255, `${z} 중앙 불투명`);
    assert.ok(Q(0, 0) < 8, `${z} 모서리 투명`);
    for (const [x, y] of [[0, 63], [179, 63], [90, 0], [90, 125]]) assert.ok(Q(x, y) < 130, `${z} 변 가장자리 유기 페더 (${x},${y}=${Q(x, y)})`);
    for (const [x, y] of [[38, 63], [141, 63], [90, 38], [90, 87]]) assert.ok(Q(x, y) === 255, `${z} 안쪽 380px 불투명 (${x},${y}=${Q(x, y)})`);
    assert.ok(Q(20, 63) > 90 && Q(20, 63) < 250, `${z} 200px 지점은 반투명 그라데이션 (${Q(20, 63)})`);
  }
});

// ===== 4) 라이브 DOM — world-backdrop 로드 · corner-scene 0 · 잠긴 존 안개 유지 =====
test('v124→v125 라이브 DOM: .world-backdrop-img 로드 완료 · corner-scene/seam-mist 0개 · world-ambient·period-veil 존재 · 잠긴 존 .zone-fog 유지', async () => {
  await closeAnyModal();
  await waitFor(() => {
    const im = document.querySelector('.world-backdrop-img');
    return im && im.complete && im.naturalWidth === BACKDROP_W;
  }, 8000);

  const im = document.querySelector('.world-backdrop-img');
  assert.equal(im.naturalHeight, BACKDROP_H, 'backdrop naturalHeight 1610');
  assert.equal(document.querySelectorAll('.corner-scene').length, 0, '.corner-scene 0개');
  assert.equal(document.querySelectorAll('.corner-mist-img').length, 0, '.corner-mist-img 0개');
  assert.equal(document.querySelectorAll('.seam-mist').length, 0, '.seam-mist 0개');
  assert.equal(document.querySelectorAll('.village-mist-layer').length, 0, '.village-mist-layer 0개');
  assert.equal(document.querySelectorAll('.zone-mist-rims').length, 0, '.zone-mist-rims 0개');
  assert.ok(document.querySelector('.zone-fog'), '잠긴 존 안개(.zone-fog)는 유지');

  const bd = document.querySelector('.world-backdrop');
  const canvas = document.getElementById('worldCanvas');
  const br = bd.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
  assert.ok(Math.abs(br.width - cr.width) < 2 && Math.abs(br.height - cr.height) < 2, '배경이 월드 캔버스와 같은 크기(4840×3220)');
  assert.ok(Math.abs(br.left - cr.left) < 2 && Math.abs(br.top - cr.top) < 2, '배경이 월드 캔버스와 같은 위치');

  const ambient = document.querySelector('.world-ambient');
  assert.ok(ambient, '.world-ambient 존재');
  assert.equal(ambient.querySelectorAll('.wa-cloud').length, 3, '흐르는 구름 3겹');
  assert.ok(ambient.querySelectorAll('.wa-firefly').length >= 12, '길목·숲속 반딧불 12개 이상');

  const veil = document.querySelector('.world-period-veil');
  assert.ok(veil, '.world-period-veil 존재');
  assert.ok(/period-(morning|afternoon|sunset|night)/.test(veil.className), '시간대 클래스');

  const vp = document.getElementById('worldViewport');
  // v127: 아침·오후엔 viewport-day, 노을·밤엔 viewport-dusk (실행 시각에 따라 달라짐)
  const vpPeriod = vp.dataset.period || '';
  if (vpPeriod === 'morning' || vpPeriod === 'afternoon') {
    assert.ok(getComputedStyle(vp).backgroundImage.includes('viewport-day.webp'), '뷰포트 배경 = viewport-day.webp (낮)');
  } else {
    assert.ok(getComputedStyle(vp).backgroundImage.includes('viewport-dusk.webp'), '뷰포트 배경 = viewport-dusk.webp (노을/밤)');
  }
  const cs = getComputedStyle(canvas);
  assert.ok(cs.backgroundColor === 'rgba(0, 0, 0, 0)' || cs.backgroundColor === 'transparent', `월드 캔버스 바탕 투명 (${cs.backgroundColor})`);

  const broken = [...document.querySelectorAll('img')].filter((x) => {
    const r = x.getBoundingClientRect();
    return (r.width || r.height) && x.complete && x.naturalWidth === 0;
  }).map((x) => x.getAttribute('src'));
  assert.deepEqual(broken, [], '깨진 이미지 0');
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');
});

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
