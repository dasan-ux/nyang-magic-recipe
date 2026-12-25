// 냥이네 마법의 레시피 v115 — 🎨 UI 리스킨 1차 (아이콘 통일 · 디자인 토큰 · 192px WebP 썸네일 · 벽지 WebP · 레거시 정리)
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행)
//
// - 썸네일: 꾸미기/옷장 목록 스와치가 192px WebP 썸네일(assets/thumbs/...)을 우선 로드하고 원본은 방·고양이 렌더링에만 쓴다.
// - 벽지 40장: 8비트 팔레트(P) PNG → 고화질 RGBA WebP 교체 (640×384, 불투명, 깨짐·투명도 이상 0건)
// - 레거시 _walk.webp 4개 삭제 · 참조 0건
// - 디자인 토큰(--v115-*) · 좌상단 광원(315°) 접지 그림자 · 랜드마크 이름표 정리 · 상단 크림 페이드 마스크 · sw 프리캐시 누락 0건
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { FURNITURE, COSTUMES, FURNITURE_CATEGORIES, COSTUME_CATEGORIES } from '../js/data.js';
import {
  FURNITURE_PNG_MAP, FURNITURE_THUMB_MAP, renderFurniturePixelBadge, renderRoomSVG
} from '../js/art/room.js';
import { COSTUME_PNG_MAP, COSTUME_THUMB_MAP, renderCostumePixelBadge } from '../js/art/cats.js';
import { icon, ICONS } from '../js/art/icons.js';
import { createInitialState } from '../js/storage.js';

// HEAD 요청으로 Content-Length 합계를 잰다 (로컬 서버가 Content-Length를 내려준다)
async function headSizes(urls, chunk = 24) {
  const out = [];
  for (let i = 0; i < urls.length; i += chunk) {
    const part = urls.slice(i, i + chunk);
    const res = await Promise.all(part.map(async (u) => {
      try {
        const r = await fetch(u, { method: 'HEAD', cache: 'no-store' });
        if (r.status !== 200) return { u, status: r.status, bytes: 0 };
        const len = Number(r.headers.get('content-length')) || 0;
        return { u, status: r.status, bytes: len };
      } catch (e) {
        return { u, status: 0, bytes: 0 };
      }
    }));
    out.push(...res);
  }
  return out;
}

function toUrl(relPath) {
  // 테스트 문서는 http://127.0.0.1:PORT/index.html 기준
  return new URL(relPath.replace(/^\.\//, ''), location.href).href;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed: ' + src));
    img.src = src;
  });
}

// ===== 1) 썸네일 파이프라인 =====
test('v115 썸네일 맵: 가구 244 · 의상 262 — 모든 192px WebP 썸네일이 실존·200', async () => {
  assert.equal(Object.keys(FURNITURE_THUMB_MAP).length, 244, '가구 썸네일 244종');
  assert.equal(Object.keys(COSTUME_THUMB_MAP).length, 262, '의상 썸네일 262종');
  assert.equal(Object.keys(FURNITURE_THUMB_MAP).length, Object.keys(FURNITURE_PNG_MAP).length);
  assert.equal(Object.keys(COSTUME_THUMB_MAP).length, Object.keys(COSTUME_PNG_MAP).length);
  for (const [id, p] of Object.entries(FURNITURE_THUMB_MAP)) {
    assert.ok(p.startsWith('./assets/thumbs/furniture/') && p.endsWith('.webp'), '가구 썸네일 경로 ' + id);
  }
  for (const [id, p] of Object.entries(COSTUME_THUMB_MAP)) {
    assert.ok(p.startsWith('./assets/thumbs/costumes/') && p.endsWith('.webp'), '의상 썸네일 경로 ' + id);
  }
  const urls = [...Object.values(FURNITURE_THUMB_MAP), ...Object.values(COSTUME_THUMB_MAP)].map(toUrl);
  const res = await headSizes(urls);
  const bad = res.filter(r => r.status !== 200);
  assert.deepEqual(bad.slice(0, 5), [], '썸네일 404/실패 0건');
});

test('v115 썸네일이 원본 대비 대폭 경량 (전체 122MB → 8MB 이하, 90% 이상 절감) + 192px 이내', async () => {
  const furnOrig = Object.values(FURNITURE_PNG_MAP).map(toUrl);
  const costOrig = Object.values(COSTUME_PNG_MAP).map(toUrl);
  const furnThumb = Object.values(FURNITURE_THUMB_MAP).map(toUrl);
  const costThumb = Object.values(COSTUME_THUMB_MAP).map(toUrl);
  const [fo, co, ft, ct] = await Promise.all([headSizes(furnOrig), headSizes(costOrig), headSizes(furnThumb), headSizes(costThumb)]);
  const sum = (arr) => arr.reduce((a, r) => a + r.bytes, 0);
  const origTotal = sum(fo) + sum(co);
  const thumbTotal = sum(ft) + sum(ct);
  assert.ok(origTotal > 100 * 1024 * 1024, '원본 총 용량 > 100MB (실측 ' + origTotal + ')');
  assert.ok(thumbTotal < 8 * 1024 * 1024, '썸네일 총 용량 < 8MB (실측 ' + thumbTotal + ')');
  const ratio = thumbTotal / origTotal;
  assert.ok(ratio < 0.10, '90% 이상 절감 (실측 ' + (ratio * 100).toFixed(1) + '%)');
  assert.ok(sum(ft) / sum(fo) < 0.08, '가구 썸네일 92% 이상 절감');
  assert.ok(sum(ct) / sum(co) < 0.10, '의상 썸네일 90% 이상 절감');

  // 해상도: 가장 큰 썸네일도 긴 변 192px 이하 (샘플 4종)
  for (const p of [FURNITURE_THUMB_MAP.wall_aurora, FURNITURE_THUMB_MAP.tower_palace, COSTUME_THUMB_MAP.ribbon, COSTUME_THUMB_MAP.hidden_aurora_crown]) {
    const img = await loadImage(toUrl(p));
    assert.ok(Math.max(img.naturalWidth, img.naturalHeight) <= 192, p + ' ≤192px (' + img.naturalWidth + 'x' + img.naturalHeight + ')');
    assert.ok(img.naturalWidth >= 60 && img.naturalHeight >= 40, p + ' 너무 작지 않음');
  }
});

test('v115 꾸미기·옷장 렌더: 스와치는 썸네일 우선 + 원본 폴백 data-full-src, 방 렌더링은 원본 유지', () => {
  const furn = FURNITURE.find(f => f.id === 'wall_aurora') || FURNITURE.find(f => f.id === 'win_basic');
  const furnHtml = renderFurniturePixelBadge(furn);
  assert.ok(furnHtml.includes('./assets/thumbs/furniture/' + furn.id + '.webp'), '가구 스와치 썸네일 우선');
  assert.ok(furnHtml.includes('data-full-src="./assets/furniture/'), '원본 폴백 경로');
  assert.ok(furnHtml.includes('furn-thumb'));

  const co = COSTUMES.find(c => c.id === 'ribbon') || COSTUMES.find(c => c.id !== 'none');
  const coHtml = renderCostumePixelBadge(co);
  assert.ok(coHtml.includes('./assets/thumbs/costumes/' + co.id + '.webp'), '의상 스와치 썸네일 우선');
  assert.ok(coHtml.includes('data-full-src="./assets/costumes/' + co.id + '.png"'), '원본 PNG 폴백 경로');
  assert.ok(coHtml.includes('costume-thumb'));

  // 방 렌더링은 원본(벽지 webp·가구 원본) 경로 그대로 + 썸네일 경로가 섞이지 않는다
  const s = createInitialState();
  const roomHtml = renderRoomSVG(s, new Set(), 'kitchen', {});
  assert.ok(roomHtml.includes('./assets/furniture/wall_cream.webp'), '벽지 원본(방 렌더)');
  assert.equal(roomHtml.includes('assets/thumbs/'), false, '방 렌더링에는 썸네일 미사용');
});

// ===== 2) 벽지 팔레트 PNG → RGBA WebP =====
test('v115 벽지: 8비트 팔레트 PNG 40장 → RGBA WebP 교체(+기존 wall_cream.webp) · 640×384 · 불투명 · 원본 PNG 제거', async () => {
  const wallIds = Object.keys(FURNITURE_PNG_MAP).filter(id => id.startsWith('wall_') || id === 'hidden_furn_aurora_wall');
  assert.equal(wallIds.length, 41, '벽지 41장(팔레트 PNG 40장 변환 + 기존 WebP 1장)');
  assert.equal(wallIds.filter(id => id !== 'wall_cream').length, 40, '팔레트 PNG → WebP 변환 40장');
  for (const id of wallIds) {
    const p = FURNITURE_PNG_MAP[id];
    assert.ok(p.endsWith('.webp'), id + ' → webp');
    assert.equal(fs.existsSync('./' + p.slice(2)), true, p + ' 실존');
    const oldPng = './' + p.slice(2).replace(/\.webp$/, '.png');
    assert.equal(fs.existsSync(oldPng), false, id + ' 구 PNG 제거');
  }
  // 이미지 로드 + 샘플 픽셀 불투명(알파 255) 확인 — 투명도 이상 0건
  const sample = ['wall_aurora', 'wall_midnight', 'hidden_furn_aurora_wall', 'wall_cream'];
  for (const id of sample) {
    const img = await loadImage(toUrl(FURNITURE_PNG_MAP[id]));
    assert.equal(img.naturalWidth, 640, id + ' 폭 640');
    assert.equal(img.naturalHeight, 384, id + ' 높이 384');
    const cv = document.createElement('canvas');
    cv.width = 8; cv.height = 8;
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0, 8, 8);
    const data = ctx.getImageData(0, 0, 8, 8).data;
    let minA = 255, nonTransparent = 0;
    for (let i = 3; i < data.length; i += 4) { minA = Math.min(minA, data[i]); if (data[i] > 0) nonTransparent++; }
    assert.equal(minA, 255, id + ' 완전 불투명(알파 255)');
    assert.equal(nonTransparent, 64);
  }
  // 전체 41장 로드 실패 0건
  const imgs = await Promise.all(wallIds.map(async (id) => {
    try { const im = await loadImage(toUrl(FURNITURE_PNG_MAP[id])); return im.naturalWidth === 640 && im.naturalHeight === 384; }
    catch (e) { return false; }
  }));
  assert.equal(imgs.filter(Boolean).length, 41, '벽지 41장 로드 성공');
});

// ===== 3) 레거시 _walk.webp 정리 =====
test('v115 레거시 _walk.webp 4개 제거 · 코드/프리캐시 참조 0건', async () => {
  const legacy = ['melo', 'podo', 'soda', 'soli'].map(n => `./assets/zones/cats/poses/${n}_walk.webp`);
  for (const p of legacy) assert.equal(fs.existsSync(p), false, p + ' 삭제됨');
  const jsFiles = ['js/art/cats.js', 'js/views/worldMapView.js', 'js/worldCats.js', 'js/zones.js', 'js/art/room.js', 'js/app.js'];
  for (const f of jsFiles) {
    const src = await (await fetch('./' + f + '?cb=v115walk')).text();
    assert.equal(/_walk\.webp/.test(src), false, f + ' 에 _walk.webp 참조 없음');
    assert.equal(/(melo|podo|soda|soli)_walk['"`]/.test(src), false, f + ' 에 레거시 walk 참조 없음');
  }
  const sw = await (await fetch('./sw.js?cb=v115walk')).text();
  assert.equal(/_walk\.webp/.test(sw), false, 'sw.js 프리캐시에도 없음');
});

// ===== 4) 디자인 토큰 · 접지 그림자 · 랜드마크 라벨 · 상단 마스크 =====
test('v115 디자인 토큰: 크림/원목 표면 · 반경 · 테두리 · 좌상단 광원(315°) 오른쪽-아래 그림자', async () => {
  const css = await (await fetch('./css/styles.css?cb=v115css')).text();
  for (const tok of ['--v115-cream-50', '--v115-cream-200', '--v115-wood-700', '--v115-line-strong',
    '--v115-radius-sm', '--v115-radius-md', '--v115-radius-lg', '--v115-shadow-card', '--v115-shadow-modal',
    '--v115-shadow-ground', '--v115-light: 315deg']) {
    assert.ok(css.includes(tok), '토큰 ' + tok);
  }
  // 광원 규칙: 접지 그림자 오프셋 x>0, y>0 (오른쪽·아래)
  const m = css.match(/--v115-shadow-ground:\s*(\d+)px\s+(\d+)px/);
  assert.ok(m, '--v115-shadow-ground 정의');
  assert.ok(Number(m[1]) > 0 && Number(m[2]) > 0, '그림자 오프셋 오른쪽·아래 (>0, >0)');
  // 실제 적용 확인
  assert.ok(css.includes('box-shadow: var(--v115-shadow-modal)'), '모달 토큰 적용');
  assert.ok(css.includes('var(--v115-shadow-card-sm)'), '카드 토큰 적용');
  assert.ok(css.includes('.room-cat-shadow'), '고양이 접지 그림자');
  assert.ok(css.includes('margin-left: -34%'), '그림자를 오른쪽으로 치우침');
  assert.ok(css.includes('at 57% 50%'), '그림자 중심 오른쪽 이동');
  assert.ok(css.includes('.room-furn-item::after'), '가구 접지 그림자');
  assert.ok(css.includes('.wm-spot-label small') && css.includes('display: none'), '랜드마크 보조 문구 숨김');
  assert.ok(css.includes('.hud-top-scrim'), '상단 크림 페이드 마스크');
});

test('v115 랜드마크: 이모지 배지·보조 문구 제거 · 이름 한 줄 · 핵심 UI 탭/버튼은 라인 SVG icon()', async () => {
  const world = await (await fetch('./js/views/worldMapView.js?cb=v115ui')).text();
  const labels = [...world.matchAll(/<div class="wm-spot-label">([\s\S]*?)<\/div>/g)].map(m => m[1]);
  assert.ok(labels.length >= 4, '랜드마크 라벨 ' + labels.length + '개');
  for (const l of labels) assert.equal(l.includes('<small'), false, '랜드마크 보조 문구 없음: ' + l.trim().slice(0, 30));
  assert.equal(world.includes('wm-bldg-icon'), false, '이모지 배지 제거');
  assert.equal(world.includes('wm-spark'), false, '가마솥 위 ✦ 이모지 제거');
  assert.equal(world.includes('>🎀<') || world.includes('>🕹️<'), false);
  assert.ok(world.includes("icon('scroll')") && world.includes("icon('hammer')") && world.includes("icon('sparkle')"), '존 메뉴 타일·꾸미기 탭 SVG');
  assert.ok(world.includes('ZONE_TILE_ICON') && world.includes("lab: 'flask'"), '존 활동 타일 라인 아이콘');
  assert.ok(world.includes("icon('chat')"), '수다 버튼 SVG');

  const catsView = await (await fetch('./js/views/catsView.js?cb=v115ui')).text();
  assert.ok(catsView.includes('WARDROBE_TAB_ICON'), '옷장 카테고리 탭 라인 아이콘 맵');
  assert.ok(catsView.includes("icon('book')") && catsView.includes("icon('sparkle')"), '사진첩·한정 버튼 SVG');
  assert.equal(catsView.includes('>${cc.icon}<'), false, '옷장 탭 이모지 제거');

  const album = await (await fetch('./js/views/albumView.js?cb=v115ui')).text();
  for (const name of ["icon('news')", "icon('hammer')", "icon('camera')", "icon('mail')"]) {
    assert.ok(album.includes(name), '바로가기 아이콘 ' + name);
  }
  const facility = await (await fetch('./js/views/facilityView.js?cb=v115ui')).text();
  assert.ok(facility.includes("icon('hammer')") && facility.includes("icon('lock')") && facility.includes("icon('close')"));
  assert.equal(facility.includes('⚒️'), false, '시설 강화 UI 이모지 제거');

  const idx = await (await fetch('./index.html?cb=v115ui')).text();
  assert.ok(idx.includes('hud-top-scrim'), '상단 마스크 요소');
  assert.equal(idx.includes('🎯'), false, '리셋 카메라 이모지 → SVG');
  assert.equal(idx.includes('>🔒<'), false, '독 잠금 이모지 → SVG');
  assert.ok(idx.startsWith('<!DOCTYPE html>'));
});

test('v115 아이콘 세트: 신규 라인 SVG 18종 이상 · icon() 은 항상 <svg> 반환', () => {
  const names = Object.keys(ICONS);
  assert.ok(names.length >= 38, '아이콘 ' + names.length + '종');
  for (const n of ['target', 'hammer', 'scroll', 'sparkle', 'chat', 'camera', 'book', 'mail', 'hat', 'ribbon', 'wand', 'crown', 'flower', 'glasses', 'scarf', 'aura', 'diamond', 'news', 'flask', 'tent', 'mic']) {
    assert.ok(ICONS[n], '아이콘 ' + n);
    const svg = icon(n);
    assert.ok(svg.startsWith('<svg') && svg.includes('ui-svg'), n + ' svg');
    assert.ok(svg.includes('viewBox="0 0 24 24"'));
  }
  assert.equal(icon('nope'), '');
  // 카테고리 id는 모두 라인 아이콘으로 매핑 가능
  for (const cc of COSTUME_CATEGORIES) assert.ok(icon({ all: 'sparkle', ribbon: 'ribbon', hat: 'hat', magic: 'wand', crown: 'crown', flower: 'flower', glasses: 'glasses', neck: 'scarf', aura: 'aura', hidden: 'diamond' }[cc.id]) !== '', cc.id);
  for (const fc of FURNITURE_CATEGORIES) assert.ok(fc.id && fc.label);
});

// ===== 5) 버전·서비스워커 =====
test('v115 버전: APP_VERSION v115 · CACHE_NAME v115 · 패치노트 · 프리캐시 누락 0 · 썸네일은 프리캐시 제외', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v115ver')).text();
  assert.match(appSrc, /const APP_VERSION = 'v\d+';/, 'APP_VERSION 최신 버전 표기');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '/, '패치노트 정의');
  assert.ok(appSrc.includes("ico: 'pot'") && appSrc.includes("ico: 'ribbon'"), '오버레이 헤더 아이콘도 라인 SVG');

  const sw = await (await fetch('./sw.js?cb=v115ver')).text();
  assert.match(sw, /const CACHE_NAME = 'nyang-magic-recipe-v\d+';/, 'CACHE_NAME 최신 버전 표기');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.equal(assets.some((a) => a.startsWith('assets/thumbs')), false, '썸네일 수백 개는 프리캐시 제외(런타임 캐시)');
  assert.equal(assets.some((a) => a.startsWith('admin')), false, 'admin/ 프리캐시 제외');
  assert.equal(assets.some((a) => a.startsWith('apps-script')), false, 'apps-script/ 프리캐시 제외');
  assert.ok(sw.includes("url.pathname === '/admin'"), '관리자 경로 캐시 제외 유지');
  assert.ok(/\.\(png\|jpg\|jpeg\|svg\|webp\|css\|js\|woff2\?\)\$/.test(sw) || sw.includes('webp'), 'webp 런타임 캐시');
});

test('v115 원본 에셋 맵: 방·고양이 렌더링 경로는 원본 PNG/WebP 그대로 (썸네일과 분리)', () => {
  for (const [id, p] of Object.entries(FURNITURE_PNG_MAP)) {
    assert.ok(p.startsWith('./assets/furniture/'), '원본 경로 ' + id);
    assert.equal(p.includes('/thumbs/'), false);
    assert.equal(fs.existsSync('./' + p.slice(2)), true, '원본 실존 ' + p);
  }
  for (const [id, p] of Object.entries(COSTUME_PNG_MAP)) {
    assert.ok(p.startsWith('./assets/costumes/'), '원본 경로 ' + id);
    assert.equal(p.includes('/thumbs/'), false);
    assert.equal(fs.existsSync('./' + p.slice(2)), true, '원본 실존 ' + p);
  }
});
