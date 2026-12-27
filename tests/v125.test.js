// 냥이네 마법의 레시피 v125 — '고양이와 스프' 감성 월드·UI 전면 승화
//
// 1) 하나로 이어지는 동화 마을: 연속 월드 배경(world-backdrop) + 유기적 알파 + 뷰포트 황혼 풍경
// 2) 아트 디렉션 토큰: 잉크(#564137) · 원목(#8B6548/#A87F5D) · 양피지(#FFF6E6/#F3E5CC) · 골든(#E8B04B)
// 3) 원목 프레임 + 리본 타이틀 모달 · 코랄 원형 닫기 버튼 · 골든 선택 칩 · 에스프레소 HUD/독
// 4) 살아있는 동화 마을: 흐르는 구름 3겹 · 길목 반딧불 · 시간대 빛 베일 (transform/opacity만)
// 5) iOS Safari 최적화 불변: mask-image 0 · 무거운 backdrop-filter blur 0 · touch-action manipulation
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { ribbonTitle } from '../js/viewChrome.js';
import { renderWorldMap } from '../js/views/worldMapView.js';
import { renderArcadeRankingModal } from '../js/views/arcadeRankingView.js';
import { createInitialState } from '../js/storage.js';
import { ensureDailyBoardState } from '../js/dailyBoard.js';

const TODAY = '2026-12-24';
const TOP10 = [
  { rank: 1, nickname: '모찌팬', score: 12345, updatedAt: '2026-12-24T02:10:00+09:00', isMe: false },
  { rank: 2, nickname: '냥집사', score: 9800, updatedAt: '2026-12-24T01:40:00+09:00', isMe: false },
  { rank: 3, nickname: '구름이', score: 7700, updatedAt: '2026-12-23T23:50:00+09:00', isMe: false },
  { rank: 4, nickname: '권경', score: 4321, updatedAt: '2026-12-23T22:00:00+09:00', isMe: true },
  { rank: 5, nickname: '보리', score: 3900, updatedAt: '2026-12-23T20:00:00+09:00', isMe: false },
  { rank: 6, nickname: '콩이', score: 3000, updatedAt: '2026-12-23T10:00:00+09:00', isMe: false },
  { rank: 7, nickname: '라떼', score: 2500, updatedAt: '2026-12-22T10:00:00+09:00', isMe: false },
  { rank: 8, nickname: '눈송이', score: 2000, updatedAt: '2026-12-21T10:00:00+09:00', isMe: false },
  { rank: 9, nickname: '복숭아', score: 1500, updatedAt: '2026-12-20T10:00:00+09:00', isMe: false },
  { rank: 10, nickname: '오레오', score: 1000, updatedAt: '2026-12-20T09:00:00+09:00', isMe: false }
];

function jsonResponse(obj, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => obj };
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

async function closeAnyModal() {
  for (let i = 0; i < 10; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]')
      || document.querySelector('#overlayRoot [data-action="close-overlay"]');
    if (!closer) break;
    closer.click();
    await new Promise((r) => setTimeout(r, 280));
  }
}

async function waitFor(fn, timeout = 7000) {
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

// ===== 1) 아트 디렉션 토큰 · CSS =====
test('v125 아트 디렉션 토큰: 잉크/원목/양피지/골든 토큰 · 리본·코랄 원형 닫기 · 에스프레소 HUD · 원목 독 · iOS 최적화 불변', async () => {
  const css = await (await fetch('./css/styles.css?cb=v125css')).text();
  for (const decl of [
    '--ink-dark: #564137;', '--wood-frame: #8B6548;', '--wood-bevel: #A87F5D;',
    '--parchment: #FFF6E6;', '--parchment-deep: #F3E5CC;', '--ink-shadow: 0 3px 0 #564137;',
    '--gold-select: #E8B04B;'
  ]) {
    assert.ok(css.includes(decl), `토큰 ${decl}`);
  }
  // 리본 타이틀
  const face = ruleBlocks(css, '.v125-ribbon-face').join('\n');
  assert.ok(/border\s*:\s*2\.5px solid var\(--ink-dark\)/.test(face), '리본 잉크 테두리');
  assert.ok(/linear-gradient/.test(face), '리본 크림·골드 그라데이션');
  assert.ok(ruleBlocks(css, '.v125-ribbon-tail').length > 0, '리본 꼬리');
  assert.ok(ruleBlocks(css, '.v125-ribbon-text').join('\n').includes('var(--font-display)'), '리본 Jua 타이틀');
  // 코랄 원형 닫기 버튼
  const closeBtn = ruleBlocks(css, '.icon-close-btn').join('\n');
  assert.ok(/border-radius\s*:\s*50%/.test(closeBtn), '닫기 버튼 원형');
  assert.ok(closeBtn.includes('#FF9E8B') && closeBtn.includes('var(--ink-dark)'), '코랄핑크 + 잉크 테두리');
  assert.ok(/0 3px 0 #6d3a2c/.test(closeBtn), '입체 그림자');
  const ovClose = ruleBlocks(css, '.overlay-close-btn').join('\n');
  assert.ok(/border-radius\s*:\s*50%/.test(ovClose) && ovClose.includes('#FF9E8B'), '시트 닫기 버튼도 코랄 원형');
  // 에스프레소 HUD 캡슐
  const pill = ruleBlocks(css, '.app-header.world-header .curr-pill').join('\n');
  assert.ok(/rgba\(92, 65, 48/.test(pill) && /border\s*:\s*2px solid #33231a/.test(pill), 'HUD 캡슐 에스프레소 + 잉크 아웃라인');
  // v130: 하단 독은 전체 테두리·원목 바를 제거하고 투명 독립 일러스트 아이콘으로 떠 있는다
  const dock = ruleBlocks(css, '.bottom-nav.world-dock.auto-hide-nav .dock-group-tabs').join('\n');
  assert.ok(dock.includes('background: transparent !important') && dock.includes('border: none !important'), 'v130: 하단 독 테두리·바 배경 제거');
  const dockActive = ruleBlocks(css, '.bottom-nav.world-dock.auto-hide-nav .dock-group-tabs .nav-btn.active').join('\n');
  assert.ok(dockActive.includes('transform: translateY(-4px) scale(1.1)'), 'v130: 활성 탭 확대 하이라이트');
  assert.ok(css.includes('.zone-dock-btn .zone-dock-img') && css.includes('drop-shadow(0 0 9px rgba(255, 206, 110, 0.95))'), 'v130: 투명 독립 아이콘 + 활성 발광');
  // 골든 선택 상태
  assert.ok(ruleBlocks(css, '.seg-btn.active').join('\n').includes('var(--gold-select)'), '세그먼트 활성 골든 테두리');
  assert.ok(ruleBlocks(css, '.ar-pill.active').join('\n').includes('#FFE4A0'), '오락실 게임 칩 활성 골든');
  assert.ok(ruleBlocks(css, '.ar-row.is-me').join('\n').includes('var(--gold-select)'), '내 기록 행 골든 테두리');
  // 모달 원목 프레임
  const card = ruleBlocks(css, '.modal-backdrop .modal-card').join('\n');
  assert.ok(/border\s*:\s*4px solid var\(--wood-frame\)/.test(card), '모달 원목 4px 프레임');
  assert.ok(card.includes('0 5px 0 var(--ink-dark)'), '모달 잉크 접지 그림자');
  // iOS 최적화 불변
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.equal(/backdrop-filter\s*:\s*blur\((?:[89]|1\d)px/.test(css), false, '무거운 backdrop-filter blur 0건');
  assert.ok(/touch-action\s*:\s*manipulation/.test(css), 'touch-action manipulation 유지');
  // 움직임 최소화 설정 존중
  const rm = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.ok(rm.includes('.wa-cloud') && rm.includes('.wa-firefly'), 'prefers-reduced-motion 에서 구름·반딧불 정지');
});

// ===== 2) 리본 조각 · 모달 뷰 소스 =====
test('v125 리본 타이틀: ribbonTitle() 출력 · 오버레이/랭킹/시즌패스/도감/존패널/크리스마스 모달에 리본 적용', async () => {
  const html = ribbonTitle('기록 게시판', { icon: '<span>📋</span>', cls: 'v125-ribbon-modal' });
  assert.ok(html.includes('class="v125-ribbon v125-ribbon-modal"'), '리본 클래스');
  assert.ok(html.includes('v125-ribbon-face') && html.includes('v125-ribbon-text') && html.includes('v125-ribbon-ico'), '리본 구성 요소');
  assert.equal((html.match(/v125-ribbon-tail/g) || []).length, 2, '리본 꼬리 좌우 2개');
  assert.ok(html.includes('기록 게시판'), '타이틀 텍스트');
  assert.equal(ribbonTitle('제목').includes('v125-ribbon-ico'), false, '아이콘 없으면 아이콘 칩 생략');

  const appSrc = await (await fetch('./js/app.js?cb=v125src')).text();
  assert.ok(appSrc.includes("import { ribbonTitle } from './viewChrome.js'"), 'app.js 리본 import');
  assert.ok(appSrc.includes('ribbonTitle(meta.title'), '오버레이 시트(기록 게시판·오락실·의상실·가마솥) 리본 타이틀');

  const rkSrc = await (await fetch('./js/views/arcadeRankingView.js?cb=v125src')).text();
  assert.ok(rkSrc.includes("ribbonTitle('오락실 TOP 10'"), '랭킹 모달 리본');
  const spSrc = await (await fetch('./js/views/seasonPassView.js?cb=v125src')).text();
  // v127: 시즌 이름 앞 이모지는 리본 커스텀 아이콘으로 분리 → 이름 텍스트만 리본에 (cleanSeasonName)
  assert.ok(spSrc.includes('ribbonTitle(esc(cleanSeasonName)'), '시즌 패스 모달 리본');
  const zcSrc = await (await fetch('./js/zoneCodex.js?cb=v125src')).text();
  assert.ok(zcSrc.includes('v125-ribbon') && zcSrc.includes('>존 수집 도감<'), '도감 모달 리본');
  const wmSrc = await (await fetch('./js/views/worldMapView.js?cb=v125src')).text();
  assert.ok(wmSrc.includes('ribbonTitle(zone.name'), '존 패널 모달 리본');
  assert.ok(wmSrc.includes("ribbonTitle('크리스마스 트리'"), '크리스마스 모달 리본');

  const rk = renderArcadeRankingModal({ type: 'arcade-ranking', gameId: 'sky_jump', status: 'ready', rankings: TOP10, myRank: 4, total: 12 },
    { localBest: 4321, nicknameUnset: false, nowMs: Date.now() });
  assert.ok(rk.includes('v125-ribbon') && rk.includes('오락실 TOP 10'), '랭킹 모달 HTML 리본');
  assert.ok(rk.includes('class="ar-sub"') && rk.includes('스카이 점프'), '게임 이름 부제');
  assert.equal((rk.match(/<li class="ar-row/g) || []).length, 10, '랭킹 행 10개 유지');
});

// ===== 3) renderWorldMap 정적 계약 =====
test('v125 renderWorldMap: 연속 배경·구름·반딧불·시간대 베일 출력 · corner-scene/seam-mist/village-mist-layer/zone-mist-rims 0건 · 잠긴 존 안개 유지', () => {
  const s = createInitialState();
  ensureDailyBoardState(s, TODAY);
  const world = renderWorldMap({
    state: s, activeFloor: 'kitchen', happyCats: new Set(), speechBubble: null,
    allPetCooldown: 0, showSnacks: false, showDecorPanel: false, previewFurnId: null,
    decorSplitEnter: false, houseRestoreAnim: false, selectedFurnCat: null
  });
  assert.ok(world.includes('class="world-backdrop"') && world.includes('class="world-backdrop-img"'), '연속 월드 배경');
  assert.ok(world.includes('assets/world/world-backdrop.webp') || world.includes('assets/world/world-backdrop-day.webp'), 'world-backdrop 경로 (시간대별 낮/황혼)');
  assert.equal((world.match(/class="wa-cloud /g) || []).length, 3, '흐르는 구름 3겹');
  assert.ok((world.match(/class="wa-firefly"/g) || []).length >= 12, '반딧불 12개 이상');
  assert.ok(/class="world-period-veil period-(morning|afternoon|sunset|night)"/.test(world), '시간대 빛 베일');
  for (const gone of ['corner-scene', 'corner-mist-img', 'seam-mist', 'village-mist-layer', 'zone-mist-rims']) {
    assert.equal(world.includes(gone), false, `${gone} 미출력`);
  }
  assert.ok(world.includes('class="zone-fog"'), '잠긴 존 안개(.zone-fog) 유지');
  assert.ok(world.includes('class="village-bg-img"'), '마을 배경 유지');
  assert.ok(world.includes('class="zone-bg-img"'), '잠긴 다음 존 미리보기 배경 유지');
  assert.ok(/assets\/zones\/zone-lab(-locked-day)?\.webp/.test(world), '잠긴 존은 기본 배경(zone-lab.webp / 낮 변형)');
});

// ===== 4) 라이브: 오버레이 시트 리본 + 코랄 원형 닫기 =====
test('v125 라이브 시트: 기록 게시판·오락실·의상실 시트에 리본 타이틀 · 코랄 원형 닫기 버튼 · 원목 테두리 · 골든 활성 탭', async () => {
  await closeAnyModal();
  const openDaily = document.querySelector('[data-action="open-daily-quests"]');
  assert.ok(openDaily, 'HUD 오늘의 할 일 버튼');
  openDaily.click();
  await waitFor(() => document.querySelector('.overlay-sheet-layer.open .overlay-sheet .v125-ribbon'), 5000);

  let sheet = document.querySelector('.overlay-sheet-layer.open .overlay-sheet');
  let ribbon = sheet.querySelector('.overlay-sheet-head .v125-ribbon');
  assert.ok(ribbon.textContent.includes('기록 게시판'), '기록 게시판 리본');
  assert.ok(sheet.querySelector('.osh-sub').textContent.includes('오늘의 할 일'), '부제 유지');
  const cb = sheet.querySelector('.overlay-close-btn');
  const ccs = getComputedStyle(cb);
  assert.equal(ccs.borderRadius, '50%', '닫기 버튼 원형');
  const cbox = cb.getBoundingClientRect();
  assert.ok(cbox.width >= 36 && cbox.height >= 36, `닫기 버튼 터치 크기 (${Math.round(cbox.width)}×${Math.round(cbox.height)})`);
  assert.ok(ccs.backgroundImage.includes('linear-gradient'), '닫기 버튼 코랄 그라데이션');
  const scs = getComputedStyle(sheet);
  assert.ok(parseFloat(scs.borderTopWidth) >= 4, `시트 원목 프레임 두께 (${scs.borderTopWidth})`);
  assert.equal(scs.borderTopColor, 'rgb(139, 101, 72)', '원목 프레임 색 #8B6548');
  assert.ok(ribbon.getBoundingClientRect().right <= cbox.left + 1, '리본이 닫기 버튼과 겹치지 않음');
  assert.ok(ribbon.scrollWidth <= ribbon.clientWidth + 1, '리본 가로 넘침 0');
  const activeTab = sheet.querySelector('.seg-btn.active');
  assert.ok(activeTab, '활성 탭');
  assert.ok(getComputedStyle(activeTab).boxShadow.includes('rgb(232, 176, 75)'), '활성 탭 골든 앰버 테두리');
  await closeAnyModal();

  // 오락실 시트
  document.querySelector('[data-action="open-world-panel"][data-panel="minigame"]').click();
  await waitFor(() => document.querySelector('#overlayRoot .overlay-sheet .v125-ribbon'), 5000);
  sheet = document.querySelector('#overlayRoot .overlay-sheet');
  assert.ok(sheet.querySelector('.v125-ribbon').textContent.includes('냥이 오락실'), '오락실 리본');
  await closeAnyModal();

  // 의상실 & 쉼터 시트
  document.querySelector('[data-action="open-world-panel"][data-panel="cats"]').click();
  await waitFor(() => document.querySelector('#overlayRoot .overlay-sheet .v125-ribbon'), 5000);
  sheet = document.querySelector('#overlayRoot .overlay-sheet');
  assert.ok(sheet.querySelector('.v125-ribbon').textContent.includes('의상실'), '의상실 리본');
  assert.ok(sheet.querySelector('.v125-ribbon').scrollWidth <= sheet.querySelector('.v125-ribbon').clientWidth + 1, '긴 리본도 넘침 0');
  await closeAnyModal();
});

// ===== 5) 라이브: 랭킹 모달 리본 + 골든 선택 =====
test('v125 라이브 랭킹 모달: 리본 타이틀 · 코랄 원형 닫기(겹침 0) · 골든 활성 칩 · 내 기록 골든 테두리', async () => {
  await closeAnyModal();
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (!url.includes('/api/arcade-ranking')) return realFetch(input, init);
    const u = new URL(url, location.origin);
    return jsonResponse({ ok: true, configured: true, gameId: u.searchParams.get('gameId') || 'sky_jump', rankings: TOP10, myRank: 4, total: 12 });
  };
  try {
    document.querySelector('[data-action="open-world-panel"][data-panel="minigame"]').click();
    await waitFor(() => document.querySelector('#overlayRoot .arcade-rank-btn'), 4000);
    document.querySelector('#overlayRoot .arcade-rank-btn').click();
    await waitFor(() => document.querySelectorAll('.ar-row').length === 10, 5000);
    const card = document.querySelector('.arcade-rank-card');
    const ribbon = card.querySelector('.ar-head .v125-ribbon');
    assert.ok(ribbon && ribbon.textContent.includes('오락실 TOP 10'), '랭킹 리본 타이틀');
    assert.ok(card.querySelector('.ar-sub').textContent.includes('스카이 점프'), '게임 이름 부제');
    const cb = card.querySelector('.ar-head .icon-close-btn');
    assert.equal(getComputedStyle(cb).borderRadius, '50%', '닫기 버튼 원형');
    assert.ok(ribbon.getBoundingClientRect().right <= cb.getBoundingClientRect().left + 1, '리본·닫기 버튼 겹침 0');
    assert.ok(card.scrollWidth <= card.clientWidth + 1, '카드 가로 넘침 0');
    const pill = card.querySelector('.ar-pill.active');
    assert.ok(getComputedStyle(pill).backgroundImage.includes('linear-gradient'), '활성 게임 칩 골든');
    const me = card.querySelector('.ar-row.is-me');
    assert.ok(me, '내 기록 행');
    assert.equal(getComputedStyle(me).borderTopColor, 'rgb(232, 176, 75)', '내 기록 행 골든 테두리');
    assert.equal(getComputedStyle(me).borderTopWidth, '2px', '내 기록 행 두툼한 테두리');
  } finally {
    window.fetch = realFetch;
    await closeAnyModal();
  }
});

// ===== 6) 라이브: 시즌 패스 · 도감 모달 리본 =====
test('v125 라이브 시즌 패스·도감 모달: 리본 타이틀 · 원목 프레임 · 가로 넘침 0', async () => {
  await closeAnyModal();
  document.querySelector('[data-action="open-daily-quests"]').click();
  await waitFor(() => document.querySelector('.sp-banner'), 5000);
  document.querySelector('.sp-banner').click();
  await waitFor(() => document.querySelector('.season-pass-modal'), 5000);
  let card = document.querySelector('.season-pass-modal');
  let ribbon = card.querySelector('.sp-head .v125-ribbon');
  assert.ok(ribbon && ribbon.textContent.includes('별빛'), '시즌 패스 리본 타이틀');
  // v126: 부제를 "8일 한정 미니 시즌 · D-4"로 축약(한 줄)
  assert.ok(card.querySelector('.sp-head-sub').textContent.includes('한정 미니 시즌'), '시즌 패스 부제 (v126 축약)');
  assert.ok(card.scrollWidth <= card.clientWidth + 1, '시즌 패스 가로 넘침 0');
  assert.ok(ribbon.scrollWidth <= ribbon.clientWidth + 1, '시즌 패스 리본 넘침 0');
  assert.ok(parseFloat(getComputedStyle(card).borderTopWidth) >= 4, '시즌 패스 원목 프레임');
  assert.equal(getComputedStyle(card.querySelector('.sp-head .icon-close-btn')).borderRadius, '50%', '시즌 패스 닫기 원형');
  await closeAnyModal();

  document.querySelector('[data-action="open-daily-quests"]').click();
  await waitFor(() => document.querySelector('[data-action="set-album-tab"][data-tab="stamps"]'), 5000);
  document.querySelector('[data-action="set-album-tab"][data-tab="stamps"]').click();
  await waitFor(() => document.querySelector('.zc-banner'), 5000);
  document.querySelector('.zc-banner').click();
  await waitFor(() => document.querySelector('.zone-codex-modal'), 5000);
  card = document.querySelector('.zone-codex-modal');
  ribbon = card.querySelector('.zc-head .v125-ribbon');
  assert.ok(ribbon && ribbon.textContent.includes('존 수집 도감'), '도감 리본 타이틀');
  assert.ok(card.scrollWidth <= card.clientWidth + 1, '도감 가로 넘침 0');
  const zcClose = card.querySelector('.zc-head .icon-close-btn');
  assert.equal(getComputedStyle(zcClose).borderRadius, '50%', '도감 닫기 원형');
  assert.ok(getComputedStyle(zcClose).backgroundImage.includes('linear-gradient'), '도감 닫기 코랄 그라디언트(변형 덮어쓰기 제거)');
  await closeAnyModal();
});

// ===== 7) 라이브: 연속 월드 · 살아있는 움직임 · 모바일 넘침 0 =====
test('v125 라이브 월드: 연속 배경이 월드 전체 덮음 · 구름·반딧불 애니메이션 동작 · 시간대 베일 · 모바일 HUD/독 넘침 0 · 깨진 이미지 0', async () => {
  await closeAnyModal();
  await waitFor(() => {
    const im = document.querySelector('.world-backdrop-img');
    return im && im.complete && im.naturalWidth === 2420;
  }, 9000);
  const bd = document.querySelector('.world-backdrop');
  const canvas = document.getElementById('worldCanvas');
  const br = bd.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
  assert.ok(Math.abs(br.width - cr.width) < 2 && Math.abs(br.height - cr.height) < 2, '배경 크기 = 월드 캔버스(4840×3220)');

  // 뷰포트 배경 = 황혼 풍경 · 월드 캔버스 투명
  const vp = document.getElementById('worldViewport');
  // v127: 실행 시각이 아침·오후면 낮 풍경(viewport-day), 노을·밤이면 황혼 풍경(viewport-dusk)
  const vpPeriod = vp.dataset.period || '';
  if (vpPeriod === 'morning' || vpPeriod === 'afternoon') {
    assert.ok(getComputedStyle(vp).backgroundImage.includes('viewport-day.webp'), '뷰포트 낮 풍경');
  } else {
    assert.ok(getComputedStyle(vp).backgroundImage.includes('viewport-dusk.webp'), '뷰포트 황혼 풍경');
  }
  assert.ok(getComputedStyle(vp).backgroundSize.includes('cover'), '뷰포트 배경 cover');
  const canvasBg = getComputedStyle(canvas).backgroundColor;
  assert.ok(canvasBg === 'rgba(0, 0, 0, 0)' || canvasBg === 'transparent', `월드 캔버스 투명 (${canvasBg})`);

  // 살아있는 동화 마을 — CSS 애니메이션이 실제로 걸려 있다
  const cloud = document.querySelector('.wa-cloud');
  assert.ok(cloud, '.wa-cloud 존재');
  assert.equal(getComputedStyle(cloud).animationName, 'waCloudDrift', '구름 흐르기 애니메이션');
  const fly = document.querySelector('.wa-firefly');
  assert.ok(fly, '.wa-firefly 존재');
  // v126: 아침·오후(낮)에는 반딧불 숨김(opacity 0 · animation none), 노을·밤에만 반짝임
  if (vpPeriod === 'morning' || vpPeriod === 'afternoon') {
    assert.equal(getComputedStyle(fly).animationName, 'none', '낮에는 반딧불 정지');
    assert.equal(getComputedStyle(fly).opacity, '0', '낮에는 반딧불 숨김');
  } else {
    assert.equal(getComputedStyle(fly).animationName, 'waFireflyFloat', '반딧불 반짝임 애니메이션');
  }
  assert.equal(getComputedStyle(document.querySelector('.world-ambient')).pointerEvents, 'none', '장식 레이어는 터치 통과');

  // 시간대 베일: 화면 고정 · 포인터 통과 · 오버레이 z-index(칩 z40·Pixi z3 아래)
  const veil = document.querySelector('.world-period-veil');
  assert.ok(veil, '시간대 베일 존재');
  assert.equal(getComputedStyle(veil).pointerEvents, 'none', '베일 터치 통과');
  assert.equal(getComputedStyle(veil).position, 'absolute', '베일 절대 배치');
  assert.ok(['3', 'auto'].includes(getComputedStyle(veil).zIndex) || Number(getComputedStyle(veil).zIndex) <= 3, `베일 z-index (${getComputedStyle(veil).zIndex})`);

  // 모바일 390×844: 상단 HUD · 하단 독 · 문서 넘침 0
  const header = document.querySelector('.app-header.world-header');
  assert.ok(header.scrollWidth <= header.clientWidth + 1, `HUD 한 줄 넘침 0 (${header.scrollWidth}/${header.clientWidth})`);
  const dock = document.querySelector('.bottom-nav.world-dock');
  assert.ok(dock.getBoundingClientRect().width <= window.innerWidth, '독 화면 안에 들어옴');
  const tabs = dock.querySelector('.dock-group-tabs');
  if (tabs) assert.ok(tabs.scrollWidth <= tabs.clientWidth + 1, '독 탭 그룹 넘침 0');
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '문서 가로 넘침 0');

  // v130: 독 전체 테두리/배경 제거 + 활성 탭은 살짝 커진 독립 아이콘 + 골든 점 표시
  const activeNav = dock.querySelector('.nav-btn.active');
  const dockBg = getComputedStyle(dock);
  assert.equal(dockBg.backgroundColor === 'rgba(0, 0, 0, 0)' || dockBg.backgroundColor === 'transparent', true, 'v130: 독 바 배경 투명');
  assert.equal(dockBg.borderTopWidth === '0px' || dockBg.borderTopStyle === 'none', true, 'v130: 독 테두리 제거');
  if (activeNav) assert.ok(getComputedStyle(activeNav).transform !== 'none', 'v130: 활성 독 탭 확대 변환');
  // 탭 터치 영역 높이 44px 이상
  if (activeNav) assert.ok(activeNav.getBoundingClientRect().height >= 43, `독 버튼 터치 높이 (${Math.round(activeNav.getBoundingClientRect().height)})`);

  const broken = [...document.querySelectorAll('img')].filter((x) => {
    const r = x.getBoundingClientRect();
    return (r.width || r.height) && x.complete && x.naturalWidth === 0;
  }).map((x) => x.getAttribute('src'));
  assert.deepEqual(broken, [], '깨진 이미지 0');
});

// ===== 8) 렌더된 월드에 직선 사각 경계 흔적 없음 =====
test('v125 직선 경계 흔적 0: 코너 타일·십자 안개·외곽 미스트 레이어 미존재 · 존 배경은 모두 유기적 알파(네 변 페더)', async () => {
  for (const sel of ['.corner-scene', '.corner-mist-img', '.seam-mist', '.village-mist-layer', '.zone-mist-rims']) {
    assert.equal(document.querySelectorAll(sel).length, 0, `${sel} 0개`);
  }
  // 월드 배경·존 배경·마을 배경 모두 실제 로드 완료
  await waitFor(() => {
    const imgs = [...document.querySelectorAll('.world-backdrop-img, .village-bg-img, .zone-bg-img')];
    return imgs.length >= 2 && imgs.every((i) => i.complete && i.naturalWidth > 0);
  }, 9000);
  const zoneImgs = [...document.querySelectorAll('.zone-bg-img')];
  assert.ok(zoneImgs.length >= 1, '존 배경 이미지 존재');
  const openImgs = [...document.querySelectorAll('.zone-strip.is-unlocked .zone-bg-img')];
  const lockedImgs = [...document.querySelectorAll('.zone-strip.is-locked .zone-bg-img')];
  assert.ok(openImgs.every((i) => i.naturalWidth === 1800 && i.naturalHeight === 1260), '오픈 존 배경 1800×1260');
  if (lockedImgs.length) assert.ok(lockedImgs.every((i) => i.naturalWidth === 1080 && i.naturalHeight === 756), '잠긴 존 미리보기 1080×756');
  const village = document.querySelector('.village-bg-img');
  assert.equal(village.naturalWidth, 1920, '마을 배경 1920 폭');
  assert.equal(village.naturalHeight, 1280, '마을 배경 1280 높이');

  // 유기적 알파 실측(존 lab-open): 네 변 가장자리 투명·반투명(<130), 안쪽 불투명
  const lab = await (async () => {
    const img = new Image();
    img.src = './assets/zones/zone-lab-open.webp?cb=v125live';
    await img.decode();
    const c = document.createElement('canvas'); c.width = 90; c.height = 63;
    const cx = c.getContext('2d'); cx.drawImage(img, 0, 0, 90, 63);
    const d = cx.getImageData(0, 0, 90, 63).data;
    const A = (x, y) => d[(y * 90 + x) * 4 + 3];
    return { l: A(0, 31), r: A(89, 31), t: A(45, 0), b: A(45, 62), c: A(45, 31), corner: A(0, 0) };
  })();
  assert.equal(lab.c, 255, 'lab 중앙 불투명');
  assert.ok(lab.corner < 8, 'lab 모서리 투명');
  assert.ok(lab.l < 130 && lab.r < 130 && lab.t < 130 && lab.b < 130, `lab 네 변 유기 페더 (${lab.l},${lab.r},${lab.t},${lab.b})`);
  assert.equal(fs.existsSync('./assets/world/corner-nw.webp'), false, '구 corner-nw 파일 없음');
});
