// 냥이네 마법의 레시피 v128 — 전문가 비평 반영 마이크로 폴리시 (목표 9.5/10)
//
// 1) 하단 독 `노래방` mic 대비 복구 — 캡슐 크림(#FFF4DF) + 라벤더 그릴(#9F7EC8) + 크림 언더 스트로크
//    + 독 5종 아이콘 밝은 외곽 림 필터(drop-shadow). (v126 회귀 해소)
// 2) 오락실 랭킹 1·2·3위 메달 — 금 #F6C343/#FFF0A8 · 은 #C0CCD9/#E8EFF5 · 동 #B86F3E/#E0A073
//    · 리본 3종 공통 블루 #6BA7D6 · 안쪽 크림 원 제거로 26px에서도 금속색이 크게 보임
// 3) 모달 잘림·줄바꿈 3곳 — 09 의상실 탭 우측 페이드(::after), 07 랭킹 하단 페이드(카드 하단 색 #F4E7CE),
//    06 오락실 로비 '출전 고양이' 한 줄 + '탭하여 변경' 칩 · 카드 조작 힌트 말줄임 일관
// 4) 의상실 카테고리 탭 nyang-ico 통일(10종) + 일기장 notebook 아이콘
// 5) 버전 v128 · CACHE_NAME v128 · 패치노트 1줄 · mask-image 0 · iOS 최적화 불변
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  NYANG_ICONS, EMOJI_ICON, NICON_STYLE, nicon, niconForEmoji, iconNameForEmoji,
  hasNicon, listNiconNames
} from '../js/icons.js';
import { renderCatsView } from '../js/views/catsView.js';
import { renderMinigameView } from '../js/views/minigameView.js';
import { renderArcadeRankingModal, renderRankingRows } from '../js/views/arcadeRankingView.js';
import { ARCADE_GAMES } from '../js/games/arcadeCatalog.js';
import { createInitialState } from '../js/storage.js';
import { COSTUME_CATEGORIES } from '../js/data.js';

const T_MINI = Date.UTC(2026, 11, 24, 3, 20); // 2026-12-24 12:20 KST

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
function ruleContains(css, needle) {
  // 선택자 일부가 needle 을 포함하는 규칙 블록들의 본문을 합쳐 돌려준다
  const out = [];
  const re = /(?:^|\n)([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const sel = m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' ');
    if (sel.includes(needle)) out.push(m[2]);
  }
  return out.join('\n');
}

function hexToRgb(hex) {
  const h = String(hex).replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function relLum(hex) {
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function contrast(a, b) {
  const la = relLum(a), lb = relLum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function hsv(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: mx ? d / mx : 0, v: mx };
}
function hueDist(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

async function closeAnyModal() {
  for (let i = 0; i < 10; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]')
      || document.querySelector('#overlayRoot [data-action="close-overlay"]');
    if (!closer) break;
    closer.click();
    await new Promise((r) => setTimeout(r, 260));
  }
}
async function waitFor(fn, timeout = 8000) {
  const start = performance.now();
  for (;;) {
    let v = false;
    try { v = fn(); } catch (e) { v = false; }
    if (v) return v;
    if (performance.now() - start > timeout) throw new Error('waitFor timeout');
    await new Promise((r) => setTimeout(r, 50));
  }
}

// ===== 1) 버전 · 프리캐시 · 불변식 =====
test('v128 버전·프리캐시: APP_VERSION·CACHE_NAME v128 · 패치노트 1줄 · 프리캐시 누락/중복 0 · mask-image 0 · iOS 불변', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v128ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v128';"), 'APP_VERSION = v128');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('하단 독 노래방 아이콘 대비·랭킹 메달 구분·의상실/오락실 모달 마감을 다듬었어요.'), 'v128 패치노트 문구');

  const sw = await (await fetch('./sw.js?cb=v128ver')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v128';"), 'CACHE_NAME = v128');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');
  assert.ok(sw.includes("'./js/icons.js'"), 'icons.js 프리캐시 유지');

  const css = await (await fetch('./css/styles.css?cb=v128css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.equal(/backdrop-filter\s*:\s*blur\((?:[89]|1\d)px/.test(css), false, '무거운 backdrop-filter blur 0건');
  assert.ok(css.includes('touch-action: manipulation'), 'v122 iOS touch-action 불변');
});

// ===== 2) 하단 독 노래방 mic 대비 복구 =====
test('v128 독 mic 대비 복구: 캡슐 크림 #FFF4DF · 그릴 라벤더 #9F7EC8 · 어두운 독 대비 4.5:1 이상(기존 3.2:1) · 밝은 탭 외곽선 유지 · 독 5종 밝은 림 필터', async () => {
  const svg = nicon('mic');
  assert.ok(svg.includes('fill="#FFF4DF"'), 'mic 캡슐 크림 채움');
  assert.ok(svg.includes('stroke="#9F7EC8"'), 'mic 그릴·디테일 따뜻한 라벤더');
  assert.ok(svg.includes('stroke="#4A2E20"'), 'mic 에스프레소 외곽선 유지 (밝은 탭 판독)');
  assert.equal(svg.includes('fill="#C2A6DC"'), false, '기존 어두운 라벤더 캡슐 제거');
  assert.equal((svg.match(/stroke="#FFF4DF"/g) || []).length >= 1, true, '크래들·스탠드 크림 언더 스트로크');

  // 실측 독 배경 픽셀(#6B5744, 02 모바일 독 캡처 중앙값) 기준 WCAG 대비
  const DOCK_BG = '#6B5744';
  const oldCr = contrast('#C2A6DC', DOCK_BG);
  const newCr = contrast('#FFF4DF', DOCK_BG);
  assert.ok(oldCr < 4.5, `기존 캡슐 대비 ${oldCr.toFixed(2)}:1 (4.5 미만이던 값)`);
  assert.ok(newCr >= 4.5, `새 캡슐 대비 ${newCr.toFixed(2)}:1 (>= 4.5)`);
  assert.ok(newCr >= oldCr * 1.8, `대비 ${oldCr.toFixed(2)} → ${newCr.toFixed(2)} (약 ${(newCr / oldCr).toFixed(1)}배)`);

  const css = await (await fetch('./css/styles.css?cb=v128dock')).text();
  const dockIco = ruleBlocks(css, '.zone-dock-btn .zone-dock-ico .zone-dock-art .nyang-ico').join('\n');
  assert.ok(/width:\s*27px/.test(dockIco) && /height:\s*27px/.test(dockIco), '독 아이콘 27px');
  assert.ok(/drop-shadow\(0 0 1px rgba\(255, 248, 235, 0\.65\)\)/.test(dockIco), '밝은 외곽 림 1px (255,248,235,0.65)');
  assert.ok(/drop-shadow\(0 1px 1px rgba\(42, 24, 14, 0\.45\)\)/.test(dockIco), '잉크 접지 그림자 유지');
  assert.equal(dockIco.includes('blur(2px)'), false, '과한 흐림 제거');
  assert.ok(css.includes('.zone-dock-btn .zone-dock-ico .zone-dock-art .nyang-ico { width: 24px; height: 24px; }'), '모바일 24px 유지');
  assert.ok(css.includes('.zone-dock-btn .zone-dock-ico .zone-dock-art .nyang-ico { width: 21px; height: 21px; }'), '소형 21px 유지');
});

// ===== 3) 랭킹 1·2·3위 메달 색 분리 =====
test('v128 랭킹 메달 3종: 금 #F6C343/#FFF0A8 · 은 #C0CCD9/#E8EFF5 · 동 #B86F3E/#E0A073 · 리본 3종 공통 블루 #6BA7D6 · 26px에서 색 분리', async () => {
  const spec = {
    'medal-gold': ['#F6C343', '#FFF0A8'],
    'medal-silver': ['#C0CCD9', '#E8EFF5'],
    'medal-bronze': ['#B86F3E', '#E0A073']
  };
  for (const [name, [fill, hi]] of Object.entries(spec)) {
    const svg = nicon(name);
    assert.ok(svg.includes(`fill="${fill}"`), `${name} 원판 채움 ${fill}`);
    assert.ok(svg.includes(`fill="${hi}"`), `${name} 별 하이라이트 ${hi}`);
    assert.ok(svg.includes('fill="#6BA7D6"'), `${name} 리본 공통 블루 #6BA7D6`);
    assert.equal(svg.includes('fill="#FFF4DF"'), false, `${name} 안쪽 크림 원 제거(금속색 면적 확대)`);
    assert.ok(svg.includes('stroke="#4A2E20"'), `${name} 에스프레소 외곽선`);
    assert.ok(svg.includes('viewBox="0 0 24 24"'), `${name} 24×24`);
  }
  assert.equal(nicon('medal-gold').includes('#EF7D68'), false, '금메달 리본 코랄 제거');
  assert.equal(nicon('medal-silver').includes('#88C2E6'), false, '은메달 리본 스카이 제거');
  assert.equal(nicon('medal-bronze').includes('#8FB97A'), false, '동메달 리본 세이지 제거');
  assert.equal(nicon('medal-gold').includes('#F4BC4D'), false, '기존 골드(#F4BC4D) 교체');
  assert.equal(nicon('medal-silver').includes('#DDE5ED'), false, '기존 은(#DDE5ED) 교체');
  assert.equal(nicon('medal-bronze').includes('#C98A5E'), false, '기존 동(#C98A5E) 교체');

  // 색 분리 실측 (26px 표시에서 금속색 판독)
  const gold = hsv('#F6C343'), silver = hsv('#C0CCD9'), bronze = hsv('#B86F3E');
  assert.ok(hueDist(gold.h, silver.h) >= 120, `금-은 색상각 ${hueDist(gold.h, silver.h).toFixed(0)}° (>= 120°)`);
  assert.ok((gold.v - bronze.v) >= 0.15, `금-동 명도차 ${((gold.v - bronze.v) * 100).toFixed(0)}% (>= 15%)`);
  assert.ok((gold.v - silver.v) >= 0.08, `금-은 명도차 ${((gold.v - silver.v) * 100).toFixed(0)}% (>= 8%)`);
  assert.ok(contrast('#B86F3E', '#FFF9EC') >= 2.5, '동메달-카드 대비 >= 2.5');
  assert.ok(contrast('#C0CCD9', '#FFF9EC') >= 1.4, '은메달-크림 카드 대비 >= 1.4 (흰 메달처럼 흐리지 않음)');
  assert.ok(contrast('#F6C343', '#B86F3E') >= 2.2, '금-동 대비 >= 2.2 (기존 1.67)');
  // 새 색은 아이콘 팔레트(NICON_STYLE)에 등록
  const pal = Object.values(NICON_STYLE.palette).map((v) => String(v).toUpperCase());
  for (const c of ['#F6C343', '#FFF0A8', '#C0CCD9', '#E8EFF5', '#B86F3E', '#E0A073', '#6BA7D6', '#9F7EC8']) {
    assert.ok(pal.includes(c), 'NICON_STYLE.palette 에 ' + c);
  }

  const rows = renderRankingRows(Array.from({ length: 3 }, (_, i) => ({
    rank: i + 1, nickname: '냥이' + (i + 1), score: 3000 - i * 500,
    updatedAt: '2026-12-24T02:10:00+09:00', isMe: false
  })), T_MINI);
  assert.equal((rows.match(/nyang-ico--medal-gold/g) || []).length, 1, '1위 금메달 1개');
  assert.equal((rows.match(/nyang-ico--medal-silver/g) || []).length, 1, '2위 은메달 1개');
  assert.equal((rows.match(/nyang-ico--medal-bronze/g) || []).length, 1, '3위 동메달 1개');
});

// ===== 4) 의상실 카테고리 탭 nyang-ico 통일 · 일기장 아이콘 =====
test('v128 의상실: 카테고리 탭 10종 nyang-ico 통일(라인 SVG 0) · 신규 아이콘 6종 규격 · 탭 우측 페이드 CSS · 일기장 notebook 아이콘', async () => {
  // 신규 nyang-ico 6종 규격
  const NEW_ICONS = { hat: '#F4BC4D', wand: '#B88154', glasses: '#FFF4DF', scarf: '#EF7D68', aura: '#F4BC4D', diamond: '#88C2E6' };
  const pal = ['#FFF4DF', '#F4BC4D', '#EF7D68', '#8FB97A', '#88C2E6', '#C2A6DC', '#B88154', '#FFD9A0', '#9F7EC8', '#F6C343', '#FFF0A8', '#C0CCD9', '#E8EFF5', '#B86F3E', '#E0A073', '#6BA7D6'];
  for (const [n, fill] of Object.entries(NEW_ICONS)) {
    assert.ok(hasNicon(n), '신규 아이콘 ' + n);
    const svg = nicon(n);
    assert.ok(svg.startsWith(`<svg class="nyang-ico nyang-ico--${n}`), n + ' 클래스 규격');
    assert.ok(svg.includes('viewBox="0 0 24 24"') && svg.includes('aria-hidden="true"'), n + ' 24×24 aria-hidden');
    assert.ok(svg.includes('stroke="#4A2E20"'), n + ' 에스프레소 외곽선');
    assert.ok(svg.includes(`fill="${fill}"`), n + ' 채움 ' + fill);
    assert.ok(pal.some((c) => svg.includes(c)), n + ' 팔레트 색');
    assert.ok(/stroke-width="(1\.[4-9]|2(\.[0-3])?)"/.test(svg), n + ' 1.8~2.2px 둥근 선');
    assert.ok(svg.includes('stroke-linecap="round"'), n + ' 둥근 캡');
  }
  assert.ok(nicon('aura').includes('stroke="#9F7EC8"'), 'aura 빛줄기 따뜻한 라벤더');
  assert.equal(iconNameForEmoji('👒'), 'hat');
  assert.equal(iconNameForEmoji('💎'), 'diamond');
  assert.equal(iconNameForEmoji('👓'), 'glasses');
  assert.equal(iconNameForEmoji('🧣'), 'scarf');
  assert.equal(iconNameForEmoji('🧙'), 'wand');
  assert.ok(listNiconNames().length >= 80, `커스텀 아이콘 ${listNiconNames().length}종 (74 + 신규 6)`);

  const s = createInitialState();
  s.ownedCats = ['mochi', 'oreo'];
  s.settings = s.settings || {};
  s.settings.nickname = '권경';
  s.catAffection = { mochi: 60 };

  const view = renderCatsView({ state: s, selectedDiaryCatId: 'mochi', selectedWardrobeCatId: 'mochi', activeWardrobeCat: 'all', previewCostumeId: null });
  assert.ok(view.includes('class="wardrobe-cat-tabs-wrap"'), '탭 페이드 래퍼');
  assert.ok(view.includes('class="wardrobe-cat-tabs"'), '스크롤 탭 컨테이너 유지');
  const tabs = view.slice(view.indexOf('class="wardrobe-cat-tabs-wrap"'), view.indexOf('class="wardrobe-grid"'));
  assert.equal(tabs.includes('ui-svg'), false, '탭 안 라인 SVG 0');
  const expectedIcons = ['sparkle', 'sparkle', 'ribbon', 'hat', 'wand', 'crown', 'blossom', 'glasses', 'scarf', 'aura', 'diamond'];
  const tabIcons = [...tabs.matchAll(/class="nyang-ico nyang-ico--([a-z-]+)/g)].map((m) => m[1]);
  assert.deepEqual(tabIcons, expectedIcons, '오늘의 한정 + 카테고리 10종 nyang-ico 순서');
  assert.equal((tabs.match(/class="w-cat-tab /g) || []).length, 1 + COSTUME_CATEGORIES.length, '탭 버튼 11개');
  assert.ok(tabs.includes('오늘의 한정') && tabs.includes('리본·핀') && tabs.includes('모자') && tabs.includes('화관'), '탭 라벨 유지');
  for (const cc of COSTUME_CATEGORIES) assert.ok(tabs.includes(`data-wcat="${cc.id}"`), '탭 data-wcat ' + cc.id);

  // 일기장 버튼 아이콘 (쓰다듬기 하트 · 옷장 행거 · 일기장 노트 3버튼 균형)
  const diaryBtn = view.slice(view.indexOf('data-action="toggle-diary"'), view.indexOf('data-action="toggle-diary"') + 260);
  assert.ok(diaryBtn.includes('nyang-ico--notebook'), '일기장 notebook 아이콘');
  assert.ok(view.includes('nyang-ico--heart') && view.includes('nyang-ico--hanger'), '쓰다듬기·옷장 아이콘 유지');

  const css = await (await fetch('./css/styles.css?cb=v128wardrobe')).text();
  const wrap = ruleBlocks(css, '.wardrobe-cat-tabs-wrap').join('\n');
  assert.ok(/position:\s*relative/.test(wrap), '탭 래퍼 position relative');
  const after = ruleBlocks(css, '.wardrobe-cat-tabs-wrap::after').join('\n');
  assert.ok(/content:\s*''/.test(after), '::after 오버레이');
  assert.ok(/position:\s*absolute/.test(after) && /right:\s*0/.test(after), '우측 고정');
  assert.ok(/width:\s*28px/.test(after), '페이드 폭 28px (24~32)');
  assert.ok(/pointer-events:\s*none/.test(after), '터치 통과');
  assert.ok(/linear-gradient\(to left,/.test(after), '우→좌 그라데이션 (mask-image 미사용)');
  const tabsRule = ruleBlocks(css, '.wardrobe-cat-tabs-wrap .wardrobe-cat-tabs').join('\n');
  assert.ok(/padding-right:\s*28px/.test(tabsRule), '마지막 탭이 페이드 아래 숨지 않는 우측 여백');
  assert.ok(css.includes('.w-cat-tab-ico .nyang-ico { width: 14px; height: 14px; display: block; }'), '탭 아이콘 14px');
});

// ===== 5) 오락실 랭킹 하단 페이드 =====
test('v128 랭킹 하단 페이드: 카드 하단 그라데이션 실제 색(#F4E7CE)과 일치 · 높이 28px · 10위 행 슬라이버(≈7px)가 불투명 구간에 덮임', async () => {
  const css = await (await fetch('./css/styles.css?cb=v128rank')).text();
  const sel = '.modal-card.arcade-rank-card.is-scrollable .ar-body-wrap::after';
  const rule = ruleBlocks(css, sel).join('\n');
  assert.ok(rule, '랭킹 하단 페이드 규칙');
  assert.ok(/height:\s*28px/.test(rule), '페이드 높이 28px (20~28)');
  assert.ok(/linear-gradient\(to top, #F4E7CE 0%/.test(rule), '바탕색 #F4E7CE');
  // 카드 배경 linear-gradient(180deg, #FFF6E6 0%, #F3E5CC 100%) 의 ar-body 하단(≈94.7%) 위치 색과 ±4 이내
  const t = 0.947;
  const exp = [255 + (243 - 255) * t, 246 + (229 - 246) * t, 230 + (204 - 230) * t];
  const got = hexToRgb('#F4E7CE');
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(got[i] - exp[i]) <= 4, `페이드 바탕 RGB[${i}] ${got[i]} ≈ 카드 하단 ${Math.round(exp[i])}`);
  assert.ok(rule.includes('rgba(244, 231, 206, 0) 100%'), '위쪽 완전 투명 → 행이 자연스럽게 소멸');
  const stopM = /#F4E7CE 0%, #F4E7CE (\d+)%/.exec(rule);
  assert.ok(stopM && Number(stopM[1]) >= 20, '하단 불투명 구간 30% (>= 20%)');
  assert.equal(rule.includes('#FFF6E6'), false, '기존 밝은 양피지(#FFF6E6) 흰 띠 색 제거');
  // 기존 공용 규칙(다른 모달) 유지
  assert.ok(css.includes('.modal-card.is-scrollable .ar-body-wrap::after,\n.modal-card.is-scrollable .fu-scroll-wrap::after'), '다른 모달 하단 페이드 공용 규칙 유지');
});

// ===== 6) 오락실 로비 — 한 줄 정리 + 말줄임 일관 =====
test('v128 오락실 로비: "출전 고양이" 한 줄 + "탭하여 변경" 칩 분리(고아 줄바꿈 0) · 21종 카드 조작 힌트 말줄임 규칙 일관', async () => {
  const s = createInitialState();
  s.ownedCats = ['mochi', 'oreo'];
  s.settings = s.settings || {};
  s.settings.nickname = '권경';
  const html = renderMinigameView({ state: s, activeArcadeId: null, arcadeCatFilter: 'all' });
  assert.ok(html.includes('<small>출전 고양이</small>'), '작은 라벨은 "출전 고양이" 한 줄만');
  assert.equal(html.includes('출전 고양이 · 탭하여 변경'), false, '기존 한 줄 묶음 문구 제거');
  assert.ok(html.includes('class="acp-name-row"'), '이름 + 변경 칩 행');
  assert.ok(html.includes('class="acp-switch-hint">탭하여 변경</span>'), '탭하여 변경 칩');
  assert.equal((html.match(/class="ac-ctrl"/g) || []).length, ARCADE_GAMES.length, '카드 조작 힌트 전 게임 표시');
  assert.ok(html.includes('하단 슬라이드 조향 바'), '조향 바 힌트 문구 유지');

  // 고양이 1마리면 변경 칩 숨김
  const s1 = createInitialState();
  s1.ownedCats = ['mochi'];
  s1.settings = s1.settings || {};
  const html1 = renderMinigameView({ state: s1, activeArcadeId: null, arcadeCatFilter: 'all' });
  assert.ok(html1.includes('<small>출전 고양이</small>'), '1마리 라벨');
  assert.equal(html1.includes('acp-switch-hint'), false, '1마리면 변경 칩 없음');

  const css = await (await fetch('./css/styles.css?cb=v128lobby')).text();
  assert.ok(/\.acp-text small\s*\{[^}]*white-space:\s*nowrap/.test(css), '작은 라벨 한 줄 고정');
  const hint = ruleBlocks(css, '.acp-switch-hint').join('\n');
  assert.ok(/white-space:\s*nowrap/.test(hint) && /flex:\s*0 0 auto/.test(hint), '변경 칩 한 줄 고정');
  const row = ruleBlocks(css, '.acp-name-row').join('\n');
  assert.ok(/display:\s*flex/.test(row) && /min-width:\s*0/.test(row), '이름 행 flex + 축소 허용');

  const ctrl = ruleBlocks(css, '.arcade-card .ac-ctrl').join('\n');
  assert.ok(/flex:\s*1 1 auto/.test(ctrl), '힌트가 남은 폭 차지');
  assert.ok(/min-width:\s*0/.test(ctrl), 'flex 최소폭 0');
  assert.ok(/overflow:\s*hidden/.test(ctrl), '넘침 숨김');
  assert.ok(/text-overflow:\s*ellipsis/.test(ctrl), '말줄임표');
  assert.ok(/white-space:\s*nowrap/.test(ctrl), '한 줄 고정');
  const best = ruleBlocks(css, '.arcade-card .ac-best').join('\n');
  assert.ok(/flex:\s*0 0 auto/.test(best), 'NEW/최고 배지 고정 폭');
});

// ===== 7) 라이브 DOM — 독 림 필터 · 로비 한 줄 · 랭킹 페이드 · 의상실 탭 =====
test('v128 라이브 DOM: 독 5종+mic 밝은 림 · 로비 "출전 고양이" 한 줄 무넘침 · 랭킹 하단 페이드 실측 · 의상실 탭 페이드/일기장 아이콘 · 가로 넘침 0', async () => {
  await closeAnyModal();
  await waitFor(() => {
    const im = document.querySelector('.world-backdrop-img');
    return im && im.complete && im.naturalWidth > 0;
  }, 9000);

  // 1) 하단 독 5종 + mic 림 필터
  const dockIcons = [...document.querySelectorAll('#bottomNavDock .zone-dock-art .nyang-ico')];
  assert.equal(dockIcons.length, 5, '독 아이콘 5종');
  assert.ok(document.querySelector('#bottomNavDock .nyang-ico--mic'), '독 mic 아이콘');
  const micFilter = getComputedStyle(document.querySelector('#bottomNavDock .nyang-ico--mic')).filter;
  assert.equal((micFilter.match(/drop-shadow/g) || []).length, 2, 'mic 밝은 림 + 접지 그림자 2겹');
  assert.ok(micFilter.includes('255, 248, 235'), '밝은 림 색상 적용');
  const micSvg = document.querySelector('#bottomNavDock .nyang-ico--mic').innerHTML;
  assert.ok(micSvg.includes('#FFF4DF') && micSvg.includes('#9F7EC8'), '독 mic 크림+라벤더 렌더');
  for (const svg of dockIcons) {
    const r = svg.getBoundingClientRect();
    assert.ok(r.width >= 20 && r.width <= 30, `독 아이콘 렌더 크기 ${Math.round(r.width)}px`);
  }

  // 2) 로비 (실제 UI) — 기본 상태 1마리: "출전 고양이" 한 줄
  document.querySelector('[data-action="open-world-panel"][data-panel="minigame"]').click();
  await waitFor(() => document.querySelector('.view-arcade .arcade-cat-picker'), 5000);
  const smallReal = document.querySelector('.arcade-cat-picker .acp-text small');
  const lh = parseFloat(getComputedStyle(smallReal).lineHeight);
  assert.equal(smallReal.textContent.trim(), '출전 고양이', '실제 UI 라벨 한 줄 문구');
  assert.ok(smallReal.getBoundingClientRect().height <= lh + 1, `라벨 1줄 높이 (${smallReal.getBoundingClientRect().height} <= ${lh})`);
  const ctrlsReal = [...document.querySelectorAll('.view-arcade .arcade-card .ac-ctrl')];
  assert.equal(ctrlsReal.length, ARCADE_GAMES.length, '21종 카드 힌트');
  for (const el of ctrlsReal) {
    const cs = getComputedStyle(el);
    assert.equal(cs.overflow, 'hidden', '힌트 overflow hidden');
    assert.equal(cs.textOverflow, 'ellipsis', '힌트 ellipsis');
    assert.equal(cs.whiteSpace, 'nowrap', '힌트 nowrap');
    assert.equal(cs.minWidth, '0px', '힌트 min-width 0');
    assert.equal(cs.flexGrow, '1', '힌트 flex-grow 1');
  }
  // 3장 보이는 카드의 힌트 박스 폭이 모두 같은 규칙(남은 폭 전부)으로 계산됨
  const widths = ctrlsReal.slice(0, 4).map((el) => Math.round(el.getBoundingClientRect().width));
  assert.equal(new Set(widths).size, 1, '상단 카드 힌트 4개 동일 폭 계산 ' + JSON.stringify(widths));
  await closeAnyModal();

  // 2b) 2마리 로비 주입 — "탭하여 변경" 칩이 이름과 한 줄에, 넘침 0 (390px / 360px)
  const host = document.createElement('div');
  host.id = 'v128LiveHost';
  host.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:844px;z-index:99998;background:#FFFDF9;overflow:hidden;box-sizing:border-box;padding:14px;';
  const st2 = createInitialState();
  st2.ownedCats = ['mochi', 'oreo'];
  st2.settings = st2.settings || {};
  host.innerHTML = renderMinigameView({ state: st2, activeArcadeId: null, arcadeCatFilter: 'all' });
  document.body.appendChild(host);
  for (const w of [390, 360]) {
    host.style.width = w + 'px';
    const rowEl = host.querySelector('.acp-name-row');
    const hintEl = host.querySelector('.acp-switch-hint');
    const smallEl = host.querySelector('.acp-text small');
    assert.ok(hintEl && hintEl.textContent === '탭하여 변경', '탭하여 변경 칩');
    assert.ok(smallEl.getBoundingClientRect().height <= parseFloat(getComputedStyle(smallEl).lineHeight) + 1, `${w}px 라벨 1줄`);
    assert.ok(rowEl.scrollWidth <= rowEl.clientWidth + 1, `${w}px 이름 행 넘침 0 (${rowEl.scrollWidth}/${rowEl.clientWidth})`);
    const hr = hintEl.getBoundingClientRect(), pr = host.querySelector('.arcade-cat-picker').getBoundingClientRect();
    assert.ok(hr.right <= pr.right - 1, `${w}px 변경 칩이 버튼 안`);
    assert.ok(Math.abs((hr.top + hr.bottom) / 2 - (host.querySelector('.acp-name-row strong').getBoundingClientRect().top + host.querySelector('.acp-name-row strong').getBoundingClientRect().bottom) / 2) <= 2, `${w}px 칩-이름 세로 중앙 정렬`);
  }
  host.remove();

  // 3) 랭킹 모달 주입 — 10위 행 슬라이버가 페이드 불투명 구간에 덮이고 ::after 색 = 카드 하단 색
  const TOP10 = Array.from({ length: 10 }, (_, i) => ({
    rank: i + 1, nickname: '냥이' + (i + 1), score: 12345 - i * 800,
    updatedAt: '2026-12-24T02:10:00+09:00', isMe: i === 3
  }));
  const rHost = document.createElement('div');
  rHost.id = 'v128RankHost';
  rHost.innerHTML = renderArcadeRankingModal(
    { type: 'arcade-ranking', gameId: 'sky_jump', status: 'ready', rankings: TOP10, myRank: 4, total: 27 },
    { localBest: 0, nicknameUnset: false, nowMs: T_MINI }
  );
  document.body.appendChild(rHost);
  const card = rHost.querySelector('.arcade-rank-card');
  const body = rHost.querySelector('.ar-body');
  const scrollable = body.scrollHeight > body.clientHeight + 2;
  card.classList.toggle('is-scrollable', scrollable);
  assert.equal(scrollable, true, 'TOP 10 랭킹 본문 스크롤 넘침');
  const after = getComputedStyle(rHost.querySelector('.ar-body-wrap'), '::after');
  assert.equal(after.content, '""', '페이드 ::after 활성');
  assert.equal(after.height, '28px', '페이드 28px');
  assert.ok(after.backgroundImage.includes('rgb(244, 231, 206)'), '페이드 바탕 rgb(244,231,206)');
  assert.equal(after.pointerEvents, 'none', '페이드 터치 통과');
  const rows = [...rHost.querySelectorAll('.ar-row')];
  assert.equal(rows.length, 10, '10개 행');
  const bodyR = body.getBoundingClientRect();
  body.scrollTop = 0;
  const row10 = rows[9].getBoundingClientRect();
  const sliver = bodyR.bottom - row10.top; // 10위 행이 본문 하단에서 잘려 보이는 높이
  assert.ok(sliver > 0 && sliver <= 8.4 + 0.6, `10위 행 슬라이버 ${sliver.toFixed(1)}px ≤ 불투명 페이드 8.4px(30%)`);
  assert.ok(row10.top <= bodyR.bottom, '10위 행이 잘림 경계 안');
  const medalFills = [...rHost.querySelectorAll('.ar-rank .nyang-ico')].map((el) => el.innerHTML);
  assert.ok(medalFills[0].includes('#F6C343') && medalFills[1].includes('#C0CCD9') && medalFills[2].includes('#B86F3E'), '라이브 메달 3종 금속색');
  assert.ok(medalFills.every((h) => h.includes('#6BA7D6')), '라이브 메달 리본 공통 블루');
  rHost.remove();

  // 4) 의상실 — 탭 우측 페이드 · nyang-ico · 일기장 아이콘 (390px)
  const st3 = createInitialState();
  st3.ownedCats = ['mochi', 'oreo'];
  st3.settings = st3.settings || {};
  st3.catAffection = { mochi: 60 };
  const cHost = document.createElement('div');
  cHost.id = 'v128CatHost';
  cHost.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:844px;z-index:99997;background:#FFFDF9;overflow:auto;';
  cHost.innerHTML = `<div style="padding:12px">${renderCatsView({ state: st3, selectedDiaryCatId: 'mochi', selectedWardrobeCatId: 'mochi', activeWardrobeCat: 'all', previewCostumeId: null })}</div>`;
  document.body.appendChild(cHost);
  const wWrap = cHost.querySelector('.wardrobe-cat-tabs-wrap');
  const wTabs = cHost.querySelector('.wardrobe-cat-tabs');
  const wAfter = getComputedStyle(wWrap, '::after');
  assert.equal(wAfter.content, '""', '의상실 탭 ::after 활성');
  assert.equal(wAfter.width, '28px', '의상실 탭 페이드 28px');
  assert.ok(wAfter.backgroundImage.includes('linear-gradient(to left'), '의상실 우→좌 그라데이션');
  assert.equal(wAfter.pointerEvents, 'none', '터치 통과');
  assert.ok(wTabs.scrollWidth > wTabs.clientWidth, '탭 가로 스크롤 상태');
  assert.equal(getComputedStyle(wTabs).paddingRight, '28px', '탭 우측 여백 28px');
  assert.equal(wTabs.querySelectorAll('.ui-svg').length, 0, '탭 라인 SVG 0');
  assert.equal(wTabs.querySelectorAll('.nyang-ico').length, 11, '탭 nyang-ico 11개');
  for (const ico of wTabs.querySelectorAll('.nyang-ico')) {
    const r = ico.getBoundingClientRect();
    assert.ok(r.width >= 12 && r.width <= 16, `탭 아이콘 ${Math.round(r.width)}px (14px)`);
    assert.ok(Math.abs(r.width - r.height) <= 1, '탭 아이콘 정비율');
  }
  const diaryB = cHost.querySelector('[data-action="toggle-diary"]');
  assert.ok(diaryB.querySelector('.nyang-ico--notebook'), '일기장 notebook 아이콘');
  const actIcons = [...cHost.querySelectorAll('.cat-card-actions .mini-btn .nyang-ico')].map((el) => el.classList[1]);
  assert.deepEqual(actIcons.slice(0, 3), ['nyang-ico--heart', 'nyang-ico--hanger', 'nyang-ico--notebook'], '3버튼 아이콘 균형');
  const sizes = [...cHost.querySelectorAll('.cat-card-actions .mini-btn .nyang-ico')].slice(0, 3).map((el) => Math.round(el.getBoundingClientRect().width));
  assert.equal(new Set(sizes).size, 1, '3버튼 아이콘 동일 크기 ' + JSON.stringify(sizes));
  cHost.remove();

  // 5) 페이지 가로 넘침 0 · 깨진 이미지 0
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');
  const broken = [...document.querySelectorAll('img')].filter((x) => {
    const r = x.getBoundingClientRect();
    return (r.width || r.height) && x.complete && x.naturalWidth === 0;
  }).map((x) => x.getAttribute('src'));
  assert.deepEqual(broken, [], '깨진 이미지 0');
});
