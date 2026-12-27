// 냥이네 마법의 레시피 v126 — 전문가 비평 반영 최종 마감 폴리시
//
// 1) PC 상단 스크림 전폭화(640px 직사각형·하드 세로선 제거)
// 2) 낮/밤 하늘 분리 — viewport-day.webp 신규(맑은 파스텔 하늘·뭉게구름·햇살 초원, 달·별 없음) · 낮엔 반딧불 숨김
//    · 노을/밤엔 viewport-dusk.webp(달을 아래로 옮겨 이벤트 배너와 겹치지 않게) · 밤 마을 창문·랜턴 금빛 글로우
// 3) 모달 하단 절단 제거 — 본문 padding-bottom 32px+ · 양피지 하단 페이드 ::after(.is-scrollable 일 때만)
// 4) 가로 스크롤 탭 우측 페이드·여백 · 선택 탭 가운데 정렬(scrollIntoView)
// 5) 잠금 존 카드 역스케일(--lock-card-scale) + 화면 안 클램프 · 별도 레이어(z20) · 안개 톤 정돈
// 6) 캠핑장 모닥이 이름표가 하단 독 위로 · 노래방 프레이밍
// 7) PC 랭킹 모달 max-height min(86vh, 640px) · PC 폭 480px
// 8) 접지 그림자 · 2× 칩 전체 이름 · 시즌패스 부제 축약 · 크리스마스 진행바 단색 · 코드x 부제 평문
//    · 의상실 '가족 12/13'·성장/호감 라벨 · HUD 온도 폴백
import { test } from 'node:test';
import assert from 'node:assert/strict';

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

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed: ' + src));
    img.src = src;
  });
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

// ===== 1) 버전 · 프리캐시 · 낮/밤 풍경 이미지 =====
test('v126 버전·프리캐시: APP_VERSION·CACHE_NAME v126 · 패치노트 1줄 · viewport-day 프리캐시 · viewport-day/dusk 1024×1536 · iOS 불변', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v126ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v129';"), 'APP_VERSION = v127');
  assert.ok(appSrc.includes('고양이들이 줌미즈 질주·추격전·식빵 포즈로 더 활기차게 뛰어다니고'), 'v127 패치노트 문구');
  const sw = await (await fetch('./sw.js?cb=v126ver')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v129';"), 'CACHE_NAME = v127');
  for (const a of ['./assets/world/viewport-day.webp', './assets/world/viewport-dusk.webp']) {
    assert.ok(sw.includes(`'${a}'`), `${a} 프리캐시`);
  }
  const day = await loadImage('./assets/world/viewport-day.webp?cb=v126img');
  assert.equal(day.naturalWidth, 1024, 'viewport-day 가로 1024');
  assert.equal(day.naturalHeight, 1536, 'viewport-day 세로 1536');
  const duskRes = await fetch('./assets/world/viewport-dusk.webp?cb=v126img');
  assert.equal(duskRes.ok, true, 'viewport-dusk HTTP 200');
  // 낮 하늘은 달·별이 없는 맑은 파스텔 톤(상단 하늘 평균이 밝고 푸르다)
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 96;
  const cx = cv.getContext('2d'); cx.drawImage(day, 0, 0, 64, 96);
  const d = cx.getImageData(0, 0, 64, 96).data;
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = 4; y < 28; y++) for (let x = 4; x < 60; x++) { const i = (y * 64 + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  r /= n; g /= n; b /= n;
  assert.ok(b > r && g > 180 && b > 200, `viewport-day 상단 하늘 = 맑은 파스텔 블루 (${Math.round(r)},${Math.round(g)},${Math.round(b)})`);
  const css = await (await fetch('./css/styles.css?cb=v126css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.equal(/backdrop-filter\s*:\s*blur\((?:[89]|1\d)px/.test(css), false, '무거운 backdrop-filter blur 0건');
});

// ===== 2) CSS 계약 — 스크림·낮/밤 풍경·반딧불·글로우 =====
test('v126 CSS: 상단 스크림 전폭(640px 직사각형 제거) · 아침/오후 viewport-day · 노을/밤 viewport-dusk · 낮 반딧불 숨김 · 밤 글로우', async () => {
  const css = await (await fetch('./css/styles.css?cb=v126css2')).text();
  const scrim = ruleBlocks(css, '.hud-top-scrim').join('\n');
  assert.ok(/width\s*:\s*100%/.test(scrim), '스크림 width 100%');
  assert.ok(/left\s*:\s*0/.test(scrim) && /right\s*:\s*0/.test(scrim), '스크림 left/right 0 (전폭)');
  assert.ok(/max-width\s*:\s*none/.test(scrim), '스크림 max-width none');
  assert.equal(scrim.includes('translateX(-50%)'), false, '스크림 중앙 정렬 translateX 제거');
  assert.equal(/min\(640px/.test(scrim), false, '640px 직사각형 제거');
  assert.ok(scrim.includes('rgba(44, 30, 28, 0.42)'), '스크림 소프트 그라데이션');

  const dayRule = ruleBlocks(css, '.world-viewport, .world-viewport.period-morning, .world-viewport.period-afternoon').join('\n');
  assert.ok(dayRule.includes('viewport-day.webp'), '아침/오후 = viewport-day.webp');
  assert.equal(dayRule.includes('viewport-dusk'), false, '아침/오후에 dusk 미사용');
  const duskRule = ruleBlocks(css, '.world-viewport.period-sunset, .world-viewport.period-night').join('\n');
  assert.ok(duskRule.includes('viewport-dusk.webp'), '노을/밤 = viewport-dusk.webp');

  const flyRule = ruleBlocks(css, '.world-viewport.period-morning .wa-firefly, .world-viewport.period-afternoon .wa-firefly').join('\n');
  assert.ok(/opacity\s*:\s*0\s*!important/.test(flyRule), '낮에는 반딧불 숨김');

  assert.ok(css.includes('.village-night-glow') && css.includes('.house-window-glow'), '밤 마을 랜턴·창문 글로우');
  assert.ok(ruleBlocks(css, '.world-viewport.period-night .house-window-glow').join('\n').includes('opacity: 1'), '밤 창문 글로우 표시');
  assert.ok(css.includes('.world-viewport.period-night .wm-house-frame::after'), '밤 방 창문 글로우 ::after');
});

// ===== 3) renderWorldMap — data-period · 야간 글로우 · 잠금 카드 레이어 =====
test('v126 renderWorldMap: data-period · village-night-glow(8) · house-window-glow · 잠금 카드는 별도 레이어(z20)로 마을 위에', () => {
  const s = createInitialState();
  ensureDailyBoardState(s, TODAY);
  const world = renderWorldMap({
    state: s, activeFloor: 'kitchen', happyCats: new Set(), speechBubble: null,
    allPetCooldown: 0, showSnacks: false, showDecorPanel: false, previewFurnId: null,
    decorSplitEnter: false, houseRestoreAnim: false, selectedFurnCat: null
  });
  assert.ok(/id="worldViewport" data-period="(morning|afternoon|sunset|night)"/.test(world), 'data-period 출력');
  assert.ok(world.includes('class="village-night-glow"'), '밤 마을 랜턴 글로우 레이어');
  assert.equal((world.match(/class="village-night-glow"[\s\S]*?<\/div>/)[0].match(/<span/g) || []).length, 8, '랜턴 글로우 8개');
  assert.ok(world.includes('class="house-window-glow"'), '지붕 창문 글로우');

  // 잠긴 존(실험실) 카드 — 마을 배경/랜드마크 위(z20)로 world-canvas 끝에 렌더
  const lockedPos = world.indexOf('class="zone-lock-layer"');
  const catsPos = world.indexOf('id="worldCatsMount"');
  assert.ok(lockedPos > 0, '잠금 카드 레이어 출력');
  assert.ok(lockedPos > catsPos, '잠금 카드는 고양이·마을 레이어 뒤(위)에 렌더');
  assert.ok(world.includes('class="zone-lock-card dir-east"'), '잠금 카드(실험실)');
  assert.ok(world.includes('data-action="unlock-zone" data-zone="lab"'), '존 열기 버튼');
  // 잠긴 존 section 안에는 안개만 남는다 (카드 중복 0)
  assert.equal((world.match(/class="zone-lock-card /g) || []).length, 1, '잠금 카드 1개');
  assert.ok(world.includes('class="zone-fog"'), '잠긴 존 안개 유지');

  // 잠금 카드 역스케일·클램프 CSS/JS 계약
  assert.ok(world.includes('data-period'), 'data-period');
});

// ===== 4) CSS 계약 — 모달 페이드·탭·보드·카드 디테일 =====
test('v126 CSS: 모달 본문 여백·하단 페이드(is-scrollable) · 랭킹 max-height/PC 480px · 탭 우측 페이드 · 출석 보드 · 시즌패스 카드 · xmas 단색 · 접지 그림자', async () => {
  const css = await (await fetch('./css/styles.css?cb=v126css3')).text();
  assert.ok(ruleBlocks(css, '.overlay-sheet-body').join('\n').includes('padding-bottom: 40px'), '오버레이 시트 본문 하단 40px');
  assert.equal(ruleBlocks(css, '.overlay-sheet::after').length, 0, '스크롤 없을 때까지 페이드 노출 안 함');
  const sheetAfter = ruleBlocks(css, '.overlay-sheet.is-scrollable::after').join('\n');
  assert.ok(sheetAfter.includes('linear-gradient(to top, var(--parchment)') && sheetAfter.includes('pointer-events: none'), '오버레이 시트 하단 페이드');
  assert.ok(/height\s*:\s*26px/.test(sheetAfter), '페이드 높이 26px');
  assert.ok(ruleBlocks(css, '.modal-card .zc-body').join('\n').includes('padding-bottom: 36px'), '도감 본문 하단 여백');
  assert.ok(ruleBlocks(css, '.modal-card .ar-body').join('\n').includes('padding-bottom: 26px'), '랭킹 본문 하단 여백');

  const rankCard = ruleBlocks(css, '.modal-backdrop .modal-card.arcade-rank-card').join('\n');
  assert.ok(/max-height\s*:\s*min\(86vh, 640px\)/.test(rankCard), '랭킹 max-height min(86vh,640px)');
  assert.ok(/display\s*:\s*flex/.test(rankCard) && /flex-direction\s*:\s*column/.test(rankCard), '랭킹 flex column');
  assert.ok(css.includes('@media (min-width: 720px)') && /width\s*:\s*480px/.test(css.slice(css.indexOf('@media (min-width: 720px)', css.indexOf('arcade-rank-card')))), 'PC 랭킹 폭 480px');

  const zcWrap = css.slice(css.indexOf('.zc-tabs-wrap'), css.indexOf('.zc-tabs-wrap') + 700);
  assert.ok(zcWrap.includes('linear-gradient(to left') && zcWrap.includes('padding: 0 30px 2px 0'), '도감 탭 우측 페이드 + 오른쪽 여백');
  const arWrap = css.slice(css.indexOf('.ar-tabs-wrap'), css.indexOf('.ar-tabs-wrap') + 700);
  assert.ok(arWrap.includes('linear-gradient(to left') && arWrap.includes('padding: 2px 30px 8px 3px'), '랭킹 탭 우측 페이드 + 오른쪽 여백');

  assert.ok(ruleBlocks(css, '.db-stamp').join('\n').includes('gap: 3px'), '7일 출석 스탬프 여유');
  const spBannerBlocks = ruleBlocks(css, '.sp-banner').map(b => b.trim());
  const spBannerFinal = spBannerBlocks[spBannerBlocks.length - 1] || '';
  assert.ok(spBannerFinal.includes('#EAF0DA'), '시즌패스 미니 카드 세이지 톤 (최종 규칙)');
  assert.equal(spBannerFinal.includes('#F0E4F3'), false, '연보라 그라데이션 제거 (최종 규칙)');
  assert.ok(ruleBlocks(css, '.sp-banner-arrow').join('\n').includes('align-self: center'), '시즌패스 화살표 세로 중앙');
  const xmasBlocks = ruleBlocks(css, '.xmas-progress span.on').map(b => b.trim());
  const xmasOn = xmasBlocks[xmasBlocks.length - 1] || '';
  assert.ok(xmasOn.includes('#E8B04B') && !xmasOn.includes('linear-gradient'), '크리스마스 진행바 단색 골드');
  const badge = ruleBlocks(css, '.modal-card .zc-head .zc-head-badge').join('\n');
  assert.ok(/border\s*:\s*0/.test(badge) && /background\s*:\s*transparent/.test(badge), '도감 부제 평문');
  assert.ok(ruleBlocks(css, '.abs-name').join('\n').includes('flex: 1 0 100%') && ruleBlocks(css, '.abs-name').join('\n').includes('keep-all'), '2× 칩 이름 전체 표시');
  assert.ok(ruleBlocks(css, '.world-cat-actor .room-cat-shadow').join('\n').includes('rgba(45, 28, 16'), '야외 고양이 접지 그림자');
  assert.ok(css.includes(".cat-name-row .lv-badge::before { content: '성장 '") && css.includes(".affection-chip::before { content: '호감 '"), '성장/호감 라벨 구분');
  const fog = css.slice(css.lastIndexOf('.zone-fog {'));
  assert.ok(fog.includes('opacity: 0.58'), '잠긴 존 안개 0.58');
  assert.ok(css.includes('.zone-lock-card') && /scale\(var\(--lock-card-scale/.test(css), '잠금 카드 역스케일');
  assert.ok(css.includes('.zone-lock-layer') && /z-index\s*:\s*20/.test(ruleBlocks(css, '.zone-lock-layer').join('\n')), '잠금 카드 레이어 z20');
});

// ===== 5) 라이브: 월드 시간대·스크림 전폭·글로우 =====
test('v126 라이브 월드: data-period와 배경 일치(낮=viewport-day·밤=viewport-dusk) · 낮 반딧불 0 · 스크림 전폭 · 야간 글로우', async () => {
  await closeAnyModal();
  await waitFor(() => document.querySelector('.world-backdrop-img')?.complete, 8000);
  const vp = document.getElementById('worldViewport');
  const period = vp.dataset.period;
  assert.ok(['morning', 'afternoon', 'sunset', 'night'].includes(period), `data-period (${period})`);
  const bg = getComputedStyle(vp).backgroundImage;
  if (period === 'morning' || period === 'afternoon') {
    assert.ok(bg.includes('viewport-day.webp'), '낮 배경 = viewport-day');
    const fly = document.querySelector('.wa-firefly');
    assert.equal(getComputedStyle(fly).opacity, '0', '낮 반딧불 숨김');
  } else {
    assert.ok(bg.includes('viewport-dusk.webp'), '노을/밤 배경 = viewport-dusk');
    const fly = document.querySelector('.wa-firefly');
    assert.equal(getComputedStyle(fly).animationName, 'waFireflyFloat', '밤 반딧불 반짝임');
  }
  const scrim = document.querySelector('.hud-top-scrim');
  const sr = scrim.getBoundingClientRect();
  assert.ok(Math.abs(sr.width - window.innerWidth) <= 1, `스크림 전폭 (${sr.width}/${window.innerWidth})`);
  assert.equal(getComputedStyle(scrim).transform, 'none', '스크림 translateX 없음');
  const glow = document.querySelector('.village-night-glow');
  assert.ok(glow && glow.children.length === 8, '랜턴 글로우 8개');
  assert.ok(document.querySelector('.house-window-glow'), '창문 글로우');
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');
});

// ===== 6) 라이브: 오늘 할 일 모달 — 하단 페이드·4일★10 여유·시즌패스 카드 =====
test('v126 라이브 오늘 할 일: 시트 하단 페이드(is-scrollable) · 본문 40px · 출석 카드 내용 넘침 0 · 시즌패스 화살표 중앙·따뜻한 톤', async () => {
  await closeAnyModal();
  document.querySelector('[data-action="open-daily-quests"]').click();
  await waitFor(() => document.querySelector('.overlay-sheet'), 5000);
  const sheet = document.querySelector('.overlay-sheet');
  const body = sheet.querySelector('.overlay-sheet-body');
  assert.equal(getComputedStyle(body).paddingBottom, '40px', '본문 하단 40px');
  assert.ok(body.scrollHeight > body.clientHeight, '본문 스크롤 존재');
  assert.ok(sheet.classList.contains('is-scrollable'), '스크롤 시 is-scrollable');
  assert.equal(getComputedStyle(sheet, '::after').content, '""', '하단 페이드 ::after 표시');
  assert.equal(getComputedStyle(sheet, '::after').height, '26px', '페이드 높이 26px');
  // 7일 출석 카드: 내용이 카드 안에 (4일 ★10 우측 닿음 0)
  for (const st of [...sheet.querySelectorAll('.db-stamp')].slice(0, 4)) {
    const r = st.getBoundingClientRect();
    for (const el of st.querySelectorAll('*')) {
      const er = el.getBoundingClientRect();
      if (er.width === 0) continue;
      assert.ok(er.right <= r.right - 3, `${st.querySelector('.db-day')?.textContent || ''} 내용이 카드 오른쪽 안쪽 (${Math.round(er.right)} <= ${Math.round(r.right - 3)})`);
    }
  }
  // 시즌 패스 미니 카드
  const banner = sheet.querySelector('.sp-banner');
  assert.ok(banner, '시즌 패스 미니 카드');
  const bg = getComputedStyle(banner).backgroundImage;
  assert.ok(bg.includes('rgb(234, 240, 218)') && !bg.includes('240, 228, 243'), '연보라 제거·세이지 톤');
  const br = banner.getBoundingClientRect(), ar = sheet.querySelector('.sp-banner-arrow').getBoundingClientRect();
  assert.ok(Math.abs((ar.top + ar.bottom) / 2 - (br.top + br.bottom) / 2) <= 1.5, '화살표 세로 중앙');
  await closeAnyModal();
});

// ===== 7) 라이브: 시즌 패스 모달 — 부제 축약·한 줄·하단 페이드 =====
test('v126 라이브 시즌 패스: 부제 "한정 미니 시즌 · D-n" 한 줄 · 닫기 버튼과 간격 · 하단 여백/스티키 페이드', async () => {
  await closeAnyModal();
  document.querySelector('[data-action="open-daily-quests"]').click();
  await waitFor(() => document.querySelector('.sp-banner'), 5000);
  document.querySelector('.sp-banner').click();
  await waitFor(() => document.querySelector('.season-pass-modal'), 5000);
  const card = document.querySelector('.season-pass-modal');
  const sub = card.querySelector('.sp-head-sub');
  assert.ok(sub.textContent.includes('한정 미니 시즌'), '부제 축약 문구');
  assert.ok(/D-(D-?DAY|\d+)/.test(sub.textContent), 'D-day 표시');
  assert.equal(sub.textContent.includes('일 남음'), false, '(n일 남음) 제거');
  const sr = sub.getBoundingClientRect();
  const lh = parseFloat(getComputedStyle(sub).lineHeight);
  assert.ok(sr.height <= lh * 1.6, `부제 한 줄 (${sub.textContent})`);
  const cb = card.querySelector('.sp-head .icon-close-btn').getBoundingClientRect();
  assert.ok(sr.right <= cb.left - 6, '부제와 닫기 버튼 여유');
  assert.equal(getComputedStyle(card).paddingBottom, '40px', '시즌 패스 하단 40px');
  assert.ok(card.classList.contains('is-scrollable'), '스크롤 시 is-scrollable');
  const after = getComputedStyle(card, '::after');
  assert.equal(after.content, '""', '하단 페이드');
  assert.equal(after.position, 'sticky', '스티키 페이드');
  await closeAnyModal();
});

// ===== 8) 라이브: 도감 모달 — 부제 평문·탭 페이드·선택 탭 가운데 =====
test('v126 라이브 도감: 부제 평문 · 탭 우측 페이드/여백 · 다른 탭 클릭 시 가운데 정렬 · 하단 페이드', async () => {
  await closeAnyModal();
  document.querySelector('[data-action="open-daily-quests"]').click();
  await waitFor(() => document.querySelector('[data-action="set-album-tab"][data-tab="stamps"]'), 5000);
  document.querySelector('[data-action="set-album-tab"][data-tab="stamps"]').click();
  await waitFor(() => document.querySelector('.zc-banner'), 5000);
  document.querySelector('.zc-banner').click();
  await waitFor(() => document.querySelector('.zone-codex-modal'), 5000);
  const card = document.querySelector('.zone-codex-modal');
  const badge = card.querySelector('.zc-head-badge');
  assert.equal(getComputedStyle(badge).borderTopWidth, '0px', '부제 알약 테두리 제거');
  assert.equal(getComputedStyle(badge).backgroundColor, 'rgba(0, 0, 0, 0)', '부제 배경 투명');
  const tabs = card.querySelector('.zc-tabs');
  assert.ok(tabs.parentElement.classList.contains('zc-tabs-wrap'), '탭 래퍼');
  assert.equal(getComputedStyle(tabs).paddingRight, '30px', '탭 우측 여백');
  assert.equal(getComputedStyle(tabs.parentElement, '::after').content, '""', '탭 우측 페이드');
  assert.ok(tabs.scrollWidth > tabs.clientWidth, '탭 가로 스크롤 존재');
  // 전체 탭(기본)은 내용이 길어 스크롤 → 하단 페이드 표시
  assert.ok(card.classList.contains('is-scrollable'), '도감 전체 탭 is-scrollable');
  assert.equal(getComputedStyle(card, '::after').content, '""', '도감 하단 페이드');
  assert.equal(getComputedStyle(card.querySelector('.zc-body')).paddingBottom, '36px', '도감 본문 하단 36px');
  // 4번째 탭(노래방) 클릭 → 가운데 정렬
  const fourth = tabs.querySelectorAll('.zc-tab')[3];
  fourth.click();
  await waitFor(() => document.querySelector('.zone-codex-modal .zc-tabs .zc-tab.active')?.dataset.tab === 'karaoke', 4000);
  await new Promise((r) => setTimeout(r, 120));
  const card2 = document.querySelector('.zone-codex-modal');
  const tabs2 = card2.querySelector('.zc-tabs');
  const active = tabs2.querySelector('.zc-tab.active');
  const tr = tabs2.getBoundingClientRect(), xr = active.getBoundingClientRect();
  assert.ok(tabs2.scrollLeft > 0, '선택 탭 보이도록 스크롤');
  assert.ok(Math.abs((xr.left + xr.width / 2) - (tr.left + tr.width / 2)) <= 3, '선택 탭 가운데 정렬');
  await closeAnyModal();
});

// ===== 9) 라이브: 오락실 로비 2× 칩 · 랭킹 모달 크기/탭 =====
test('v126 라이브 오락실: 2× 칩 이름 전체 표시 · 설명 keep-all · 랭킹 모달 max-height/뷰포트 안 · 탭 페이드·가운데', async () => {
  await closeAnyModal();
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (!url.includes('/api/arcade-ranking')) return realFetch(input, init);
    const u = new URL(url, location.origin);
    return jsonResponse({ ok: true, configured: true, gameId: u.searchParams.get('gameId') || 'sky_jump', rankings: TOP10, myRank: 4, total: 27 });
  };
  try {
    document.querySelector('[data-action="open-world-panel"][data-panel="minigame"]').click();
    await waitFor(() => document.querySelector('#overlayRoot .abs-game-chip'), 5000);
    for (const chip of document.querySelectorAll('.abs-game-chip')) {
      const name = chip.querySelector('.abs-name');
      assert.ok(name.textContent.trim().length >= 2, '칩 이름 존재');
      assert.ok(name.scrollWidth <= name.clientWidth + 1, `칩 이름 말줄임 없음 (${name.textContent})`);
      assert.equal(getComputedStyle(name).wordBreak, 'keep-all', '칩 이름 keep-all');
    }
    const sub = document.querySelector('.arcade-card .ac-sub');
    assert.equal(getComputedStyle(sub).wordBreak, 'keep-all', '설명 keep-all');
    assert.equal(getComputedStyle(document.querySelector('.overlay-sheet-body')).paddingBottom, '40px', '오락실 본문 하단 40px');

    document.querySelector('#overlayRoot .arcade-rank-btn').click();
    await waitFor(() => document.querySelectorAll('.ar-row').length === 10, 5000);
    const card = document.querySelector('.arcade-rank-card');
    const cr = card.getBoundingClientRect();
    assert.ok(cr.bottom <= window.innerHeight + 0.5, `랭킹 모달 화면 안 (bottom ${Math.round(cr.bottom)} <= ${window.innerHeight})`);
    assert.ok(cr.top >= 0, '랭킹 모달 상단 화면 안');
    assert.ok(cr.height <= Math.min(window.innerHeight * 0.86, 640) + 1, `랭킹 높이 상한 (${Math.round(cr.height)})`);
    const pills = card.querySelector('.ar-game-pills');
    assert.ok(pills.parentElement.classList.contains('ar-tabs-wrap'), '탭 래퍼');
    assert.equal(getComputedStyle(pills).paddingRight, '30px', '랭킹 탭 우측 여백');
    assert.equal(getComputedStyle(pills.parentElement, '::after').content, '""', '랭킹 탭 우측 페이드');
    // 두 번째 칸으로 스크롤되는 탭을 골라 가운데 정렬 확인 (재렌더 후 다시 조회)
    const pillsAll = pills.querySelectorAll('.ar-pill');
    const pickIdx = Math.min(pillsAll.length - 1, 8);
    const pickId = pillsAll[pickIdx].dataset.gameId;
    pillsAll[pickIdx].click();
    await new Promise((r) => setTimeout(r, 600));
    const card2 = document.querySelector('.arcade-rank-card');
    const pills2 = card2.querySelector('.ar-game-pills');
    const active = pills2.querySelector('.ar-pill.active');
    assert.ok(active && active.dataset.gameId === pickId, '선택한 게임 칩이 활성');
    const pr = pills2.getBoundingClientRect(), ar = active.getBoundingClientRect();
    assert.ok(pills2.scrollLeft > 0, '선택 게임 탭 스크롤');
    assert.ok(Math.abs((ar.left + ar.width / 2) - (pr.left + pr.width / 2)) <= 3, '선택 게임 탭 가운데');
    if (card2.classList.contains('is-scrollable')) {
      assert.equal(getComputedStyle(card2.querySelector('.ar-body-wrap'), '::after').content, '""', '랭킹 본문 끝 페이드');
    }
  } finally {
    window.fetch = realFetch;
    await closeAnyModal();
  }
});

// ===== 10) 라이브: 의상실 · 크리스마스 · HUD 온도 폴백 =====
test('v126 라이브 디테일: 의상실 "가족 n/m"·성장/호감 라벨 · 크리스마스 진행바 단색 · HUD 온도 폴백 숨김', async () => {
  await closeAnyModal();
  // HUD 온도 폴백: 온도 미수신이면 도 기호만 남기지 않고 숨김
  const tempEl = document.getElementById('dtwTemp');
  if (tempEl) {
    const hasTemp = /\d+°/.test(tempEl.textContent);
    assert.ok(hasTemp || tempEl.hidden, `온도 폴백 깔끔히 숨김 (text="${tempEl.textContent}", hidden=${tempEl.hidden})`);
    assert.equal(tempEl.textContent.includes('–°'), false, '도 기호만 남지 않음');
  }

  document.querySelector('[data-action="open-world-panel"][data-panel="cats"]').click();
  await waitFor(() => document.querySelector('.cat-card.owned'), 5000);
  const h2 = document.querySelector('.compact-view-head h2');
  assert.ok(/가족 \d+\/\d+/.test(h2.textContent), `의상실 가족 표기 (${h2.textContent.trim()})`);
  const lv = document.querySelector('.cat-card.owned .lv-badge');
  const aff = document.querySelector('.cat-card.owned .affection-chip');
  assert.ok(lv.title.includes('성장 레벨'), '성장 Lv 툴팁');
  assert.ok(aff.title.includes('하트 호감도'), '호감 Lv 툴팁');
  assert.equal(getComputedStyle(lv, '::before').content, '"성장 "', '성장 라벨');
  assert.equal(getComputedStyle(aff, '::before').content, '"호감 "', '호감 라벨');
  assert.equal(getComputedStyle(document.querySelector('.overlay-sheet-body')).paddingBottom, '40px', '의상실 본문 하단 40px');
  await closeAnyModal();

  const xmasBtn = document.querySelector('[data-action="open-christmas"]');
  if (xmasBtn) {
    xmasBtn.click();
    await waitFor(() => document.querySelector('.christmas-modal'), 5000);
    const on = document.querySelector('.xmas-progress span.on');
    if (on) {
      assert.equal(getComputedStyle(on).backgroundImage, 'none', '진행바 그라데이션 없음');
      assert.equal(getComputedStyle(on).backgroundColor, 'rgb(232, 176, 75)', '진행바 단색 골드');
    }
    assert.equal(getComputedStyle(document.querySelector('.christmas-modal')).paddingBottom, '40px', '크리스마스 모달 하단 40px');
    await closeAnyModal();
  }
});

// ===== 11) 정적: PC/모바일 잠금 카드·탐색 스타일 계약 =====
test('v126 잠금 카드 계약: renderZonePanelModal 래퍼 · app.js 역스케일/클램프 · 팀 독 위 이름표 · 노래방 프레이밍', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v126src')).text();
  assert.ok(appSrc.includes('--lock-card-scale') && appSrc.includes('--lock-shift-x'), '잠금 카드 역스케일·클램프 변수');
  assert.ok(appSrc.includes('0.62 / Math.max(0.05, worldCam.scale)'), '최소 글자 11px 기준 역스케일');
  assert.ok(appSrc.includes("zone.dir === 'north'") && appSrc.includes('0.78'), '노래방 모바일 프레이밍');
  assert.ok(appSrc.includes("zone.dir === 'west'") && appSrc.includes('0.60'), '캠핑장 모닥이 이름표 프레이밍');
  assert.ok(appSrc.includes('markScrollablePanels'), '스크롤 모달 페이드 게이팅');
  assert.ok(appSrc.includes("scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' })"), '선택 탭 가운데 정렬');
  assert.ok(appSrc.includes("tempEl.hidden = !text"), 'HUD 온도 폴백 숨김');

  const wmSrc = await (await fetch('./js/views/worldMapView.js?cb=v126src')).text();
  assert.ok(wmSrc.includes('renderLockedZoneCardLayer') && wmSrc.includes('zone-lock-layer'), '잠금 카드 레이어 렌더');
  assert.ok(wmSrc.includes('renderVillageNightGlow'), '밤 글로우 렌더');
  assert.ok(wmSrc.includes('data-period="${period}"'), 'data-period 출력');

  const rk = renderArcadeRankingModal({ type: 'arcade-ranking', gameId: 'sky_jump', status: 'ready', rankings: TOP10, myRank: 4, total: 27 }, { localBest: 0, nicknameUnset: false, nowMs: Date.now() });
  assert.ok(rk.includes('ar-tabs-wrap') && rk.includes('ar-body-wrap'), '랭킹 탭·본문 래퍼');
  assert.equal((rk.match(/class="ar-pill/g) || []).length, 21, '게임 선택 칩 21종 유지');
});
