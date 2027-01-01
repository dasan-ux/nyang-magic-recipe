// 냥이네 마법의 레시피 v135 — 상단 뿌연 스크림 제거 · 투명 5버튼 한 줄 · 날짜/날씨 높이 통일
//  1) 상단 뿌옇게 덮던 배경 효과 전면 제거: .hud-top-scrim(어두운 그라데이션) 요소 삭제 +
//     모바일 .main-content.world-main::before(크림 156px 페이드) content:none — 모든 화면·모든 상태
//  2) 할 일·선물·테마·일괄강화·포토카드 5버튼 → 배경·테두리·그림자 없는 투명 아이콘 +
//     헤더 바로 아래 한 줄(#hudQuickRow, 헤더 자식)로 통합 · 이벤트 배너와 겹침 0 (모바일 390 · PC 1440)
//  3) 상단 날짜·날씨 위젯 높이 = 옆 재화 캡슐과 정확히 일치 (±2px 이내) — 모바일 390 · PC 1440
//  4) 유휴 제니 모드(4초 무입력 → opacity 0.45s 페이드아웃, 입력 시 복귀)가 모바일·PC 모두 유지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

async function waitFor(fn, timeout = 6000) {
  const start = performance.now();
  let lastErr = null;
  for (;;) {
    let v = false;
    try { v = fn(); } catch (e) { lastErr = e; v = false; }
    if (v) return v;
    if (performance.now() - start > timeout) throw new Error('waitFor timeout' + (lastErr ? ': ' + lastErr.message : ''));
    await new Promise((r) => setTimeout(r, 60));
  }
}

async function closeAnyModal() {
  for (let i = 0; i < 10; i++) {
    const closer = document.querySelector('.modal-backdrop [data-action="close-modal"]')
      || document.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
      || document.querySelector('.modal-backdrop [data-action="geo-notice-skip"]')
      || document.querySelector('#overlayRoot [data-action="close-overlay"]');
    if (!closer) break;
    closer.click();
    await new Promise((r) => setTimeout(r, 240));
  }
}

function rectOf(el) {
  const b = el.getBoundingClientRect();
  return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height };
}

function intersect(a, b) {
  if (!a || !b) return 0;
  const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
  const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
  return (w > 0 && h > 0) ? w * h : 0;
}

function wake() {
  window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
}

function textSpillsOut(btn) {
  const br = btn.getBoundingClientRect();
  const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    if (!n.textContent.trim()) continue;
    if (n.parentElement && n.parentElement.closest('.vhud-badge, .vhud-dot, .hud-quest-badge')) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 0.5) continue;
    if (r.left < br.left - 1 || r.right > br.right + 1 || r.top < br.top - 1 || r.bottom > br.bottom + 1) return true;
  }
  return false;
}

// ===== 1) 버전 · SW · CSS 불변식 =====
test('v135 버전·SW: APP_VERSION/CACHE_NAME v135 · 패치노트 1줄 · 프리캐시 무결 · v135 CSS 블록', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v135ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v140';"), 'APP_VERSION = v135');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('미니게임을 하다가 화면을 끄거나 뒤로가기를 눌러도'), 'v138 패치노트 문구');

  const sw = await (await fetch('./sw.js?cb=v135sw')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v140';"), 'CACHE_NAME = v135');
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  assert.deepEqual(assets.filter((a) => !fs.existsSync('./' + a)), [], '프리캐시 누락 파일 0');

  const css = await (await fetch('./css/styles.css?cb=v135css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.equal(css.includes('feTurbulence'), false, 'feTurbulence 0건 유지 (v133)');
  assert.equal(css.includes('mix-blend-mode: soft-light'), false, 'soft-light 0건 유지 (v133)');
  assert.ok(css.includes('   v135: 상단 뿌연 스크림 제거 · 투명 5버튼 한 줄 · 날짜/날씨 높이 통일'), 'v135 CSS 블록');
  const v135Css = css.slice(css.indexOf('   v135: 상단 뿌연 스크림 제거 · 투명 5버튼 한 줄 · 날짜/날씨 높이 통일'));
  for (const needle of [
    '.hud-top-scrim {', 'display: none !important;', 'background: none !important;',
    '.main-content.world-main::before,', 'content: none !important;',
    '.hud-quick-row {', 'top: calc(100% + 6px);', 'left: 50%;', 'transform: translateX(-50%);',
    '.hud-quick-row .village-hud-left,', '.hud-quick-row .village-hud-quick {', 'position: static !important;',
    '.hud-quick-row .vhud-btn,', '.hud-quick-row .vhq-btn,', '.hud-quick-row .vhq-btn.vhq-theme {',
    'border: none !important;', 'background: transparent !important;', 'background-image: none !important;', 'box-shadow: none !important;',
    '.hud-quick-row .vhud-ico .nyang-ico,', 'drop-shadow(0 1.5px 2px rgba(24, 14, 8, 0.60))',
    '.hud-quick-row .vhud-lbl,', '.hud-quick-row .vhq-lbl {', 'text-shadow: 0 1px 0 rgba(40, 22, 10, 0.95)',
    '.hud-quick-row .vhud-badge {', '.hud-quick-row .vhud-dot {',
    'body.hud-idle .hud-quick-row { opacity: 0 !important; }',
    'body.overlay-panel-open .hud-quick-row,',
    'top: calc(120px + env(safe-area-inset-top, 0px)) !important;',
    '@media (min-width: 990px) {', 'left: calc(50% + 256px);', 'top: calc(100% + 12px);',
    '--v135-hud-pill-h: 34px;', '--v135-hud-pill-h: 30px;', '--v135-hud-pill-h: 28px;',
    'height: var(--v135-hud-pill-h) !important;', 'line-height: 1.02 !important;'
  ]) {
    assert.ok(v135Css.includes(needle), 'v135 CSS ' + needle.slice(0, 48));
  }
  assert.equal(/backdrop-filter\s*:/.test(v135Css), false, 'v135 블록 안 backdrop-filter 0건');
});

// ===== 2) index.html 구조: 상단 스크림 삭제 · 5버튼 헤더 아래 한 줄 =====
test('v135 index.html: 상단 스크림 요소 삭제 · 5버튼이 헤더 안 #hudQuickRow 한 줄로 모임 · 짧은 라벨', async () => {
  const html = await (await fetch('./index.html?cb=v135html')).text();
  assert.equal(html.includes('<div class="hud-top-scrim"'), false, 'v135: 상단 스크림 요소 삭제');
  assert.ok(html.includes('id="hudQuickRow"'), '#hudQuickRow 존재');
  // 헤더 안에 5버튼 줄이 들어 있다 (헤더 자식 → 어떤 폭·safe-area에서도 헤더 바로 아래)
  const headerStart = html.indexOf('<header class="app-header world-header">');
  const headerEnd = html.indexOf('</header>', headerStart);
  assert.ok(headerStart > 0 && headerEnd > headerStart, '헤더 블록');
  const headerHtml = html.slice(headerStart, headerEnd + '</header>'.length);
  // v139: 4버튼 줄은 헤더 바로 뒤의 고정 레이어(#hudQuickRow) — 헤더 넘침 없이 헤더/배너 아래 끝에 맞춰 배치
  const rowBlock = html.slice(html.indexOf('id="hudQuickRow"', headerEnd), html.indexOf('<!-- 풀스크린 2D 자유 탐색 맵 영역 -->'));
  assert.ok(rowBlock.includes('id="villageHudLeft"') && rowBlock.includes('id="villageHudQuick"'), '두 그룹 모두 #hudQuickRow 안');
  const btns = [...rowBlock.matchAll(/class="(vh(?:u)?d?-btn[^"]*|vhq-btn[^"]*)"/g)].map((m) => m[1]);
  // v138: 중복 '할 일' 버튼 삭제 → 4버튼 (선물·테마·일괄강화·포토카드)
  assert.equal(btns.length, 4, '4버튼 (선물·테마·일괄강화·포토카드)');
  assert.deepEqual(btns, ['vhud-btn', 'vhq-btn vhq-theme', 'vhq-btn vhq-upgrade', 'vhq-btn vhq-photo'], '4버튼 순서');
  assert.equal(rowBlock.includes('>할 일<'), false, 'v138: 중복 할 일 버튼 삭제');
  assert.equal(rowBlock.includes('hudDailyBadge'), false, 'v138: 중복 할 일 배지 삭제');
  assert.ok(rowBlock.includes('<span class="vhud-lbl">선물</span>'), '선물 라벨');
  assert.ok(rowBlock.includes('<span class="vhq-lbl" id="vhqThemeLbl">기본</span>'), '테마 라벨');
  for (const act of ['open-weather-guide', 'cycle-village-theme', 'bulk-upgrade-facilities', 'open-photo-card']) {
    assert.ok(rowBlock.includes(`data-action="${act}"`), 'data-action ' + act);
  }
  assert.equal(rowBlock.includes('data-action="open-daily-quests"'), false, 'v138: 할 일 data-action 은 최상단 헤더 버튼에만');
  assert.ok(html.includes('class="hud-icon-btn" data-action="open-daily-quests"'), 'v138: 최상단 헤더 할 일 버튼 유지');
  assert.ok(html.includes('class="hud-bottom-scrim"'), '하단 스크림은 유지');
  // v133/v134 불변식
  assert.equal(html.includes('vhq-door'), false, '중복 방으로 없음');
  assert.equal(html.includes('dishShelfLayer'), false, '상시 요리 선반 없음');
});

// ===== 3) 라이브(모바일 390): 상단 스크림 0 · 투명 5버튼 한 줄 · 날짜/날씨 높이 일치 =====
test('v135 라이브: 상단 뿌연 스크림 0 · 5버튼 투명/테두리0/그림자0 헤더 아래 한 줄 · 겹침 0 · 날짜/날씨 높이 = 재화 캡슐(±2px)', async () => {
  await closeAnyModal();
  wake();
  await new Promise((r) => setTimeout(r, 700));
  assert.equal(document.body.classList.contains('hud-idle'), false, '입력 직후 메뉴 표시');

  // ---- 1) 상단 뿌연 스크림 0 ----
  assert.equal(document.querySelector('.hud-top-scrim'), null, 'v135: .hud-top-scrim 요소 없음');
  const mainBefore = getComputedStyle(document.querySelector('.main-content.world-main'), '::before');
  assert.ok(mainBefore.content === 'none' || mainBefore.display === 'none', 'v135: 모바일 크림 페이드 ::before 제거 (' + mainBefore.content + '/' + mainBefore.display + ')');
  assert.equal(mainBefore.backgroundImage, 'none', 'v135: ::before 배경 없음');
  const vp = document.getElementById('worldViewport');
  const beforeZ = getComputedStyle(vp, '::before');
  assert.equal(beforeZ.content, 'none', 'v135: 뷰포트 ::before 상단 페이드 없음');

  // ---- 2) 5버튼 한 줄 · 투명 아이콘 버튼 ----
  const header = document.querySelector('.app-header.world-header');
  const row = document.getElementById('hudQuickRow');
  assert.ok(row && row.parentElement && row.parentElement.classList.contains('app-shell'), 'v139: 4버튼 줄은 헤더 바로 뒤 고정 레이어');
  const btns = [...row.querySelectorAll('.vhud-btn, .vhq-btn')];
  assert.equal(btns.length, 4, 'v138: 상단 4버튼');
  const headerR = rectOf(header);
  const rowR = rectOf(row);
  const rects = btns.map(rectOf);
  const chipsM = document.querySelector('.wm-top-chips');
  const chipsMR = rectOf(chipsM);
  const bannerOnM = chipsMR.h > 0.5;
  for (let i = 0; i < btns.length; i++) {
    const b = btns[i], r = rects[i], cs = getComputedStyle(b);
    assert.ok(r.w >= 44 && r.h >= 44, `터치 44px+ (${Math.round(r.w)}×${Math.round(r.h)})`);
    assert.ok(Math.abs(r.t - rects[0].t) < 0.6, '한 줄 정렬 (top 동일)');
    assert.ok(r.t >= headerR.b - 0.5, '헤더 아래 (' + r.t.toFixed(1) + ' ≥ ' + headerR.b.toFixed(1) + ')');
    if (bannerOnM) {
      // v139: 깜짝 이벤트 배너가 헤더 바로 아래로 올라오고, 4버튼 줄은 그 배너 바로 아래
      assert.ok(r.t >= chipsMR.b + 1, '배너 아래 (' + r.t.toFixed(1) + ' ≥ ' + chipsMR.b.toFixed(1) + ')');
      assert.ok(r.t - chipsMR.b <= 10, '배너 바로 아래 (' + (r.t - chipsMR.b).toFixed(1) + 'px)');
    } else {
      assert.ok(r.t - headerR.b <= 12, '헤더 바로 아래 (' + (r.t - headerR.b).toFixed(1) + 'px)');
    }
    assert.ok(r.l >= 0 && r.r <= window.innerWidth + 0.5 && r.b <= window.innerHeight + 0.5, '뷰포트 안');
    assert.equal(cs.backgroundColor, 'rgba(0, 0, 0, 0)', '배경 투명');
    assert.equal(cs.backgroundImage, 'none', '배경 이미지 없음');
    assert.equal(parseFloat(cs.borderTopWidth), 0, '테두리 없음');
    assert.equal(cs.boxShadow, 'none', '그림자 없음');
    assert.ok(b.querySelector('.nyang-ico'), '커스텀 아이콘');
    const lbl = b.querySelector('.vhq-lbl, .vhud-lbl');
    assert.ok(lbl && lbl.textContent.trim().length >= 1 && lbl.textContent.trim().length <= 4, '짧은 라벨 (' + (lbl ? lbl.textContent : '') + ')');
    assert.equal(textSpillsOut(b), false, '글자 넘침 0: ' + (b.textContent || '').trim());
  }
  assert.ok(Math.abs((rowR.l + rowR.r) / 2 - window.innerWidth / 2) < 2, '모바일: 4버튼 줄 가운데 정렬');
  for (let i = 1; i < rects.length; i++) {
    const gap = rects[i].l - rects[i - 1].r;
    if (i === 2) assert.ok(gap >= 40, 'v139: 좌측 2버튼 ↔ 우측 2버튼 가운데 공간 (' + gap.toFixed(1) + 'px)');
    else assert.ok(gap >= -0.2 && gap <= 4.5, '같은 그룹 버튼 간격 0~4px (' + gap.toFixed(1) + ')');
  }
  // 옆 재화 캡슐과 같은 높이 (px) — 헤더 한 줄에 나란히
  const dtR = rectOf(document.getElementById('worldDateTimeWidget'));
  const pillRs = [...document.querySelectorAll('.app-header .curr-pill')].map(rectOf);
  const questR = rectOf(document.querySelector('.app-header .hud-icon-btn'));
  assert.ok(Math.abs(dtR.h - pillRs[0].h) <= 2, `v135: 날짜/날씨 높이 = 재화 캡슐 (±2px) — dt ${dtR.h.toFixed(2)} vs pill ${pillRs[0].h.toFixed(2)}`);
  for (const pr of pillRs) assert.ok(Math.abs(dtR.h - pr.h) <= 2, '재화 캡슐 높이 일치');
  assert.ok(Math.abs(dtR.h - questR.h) <= 2, '할 일 버튼 높이 일치');
  assert.ok(Math.abs((dtR.t + dtR.b) / 2 - (pillRs[0].t + pillRs[0].b) / 2) <= 1, '세로 중심 일치');
  // 날짜/날씨 두 줄이 캡슐 안에 다 들어간다
  const dateR = rectOf(document.getElementById('dtwDate'));
  const wxR = rectOf(document.getElementById('dtwWeather'));
  assert.ok(dateR.t >= dtR.t - 0.5 && wxR.b <= dtR.b + 0.5, '날짜·날씨 두 줄이 위젯 안');
  assert.ok(dateR.h > 6 && wxR.h > 6, '두 줄 모두 보임');

  // ---- 3) 겹침 0: 헤더 · 5버튼 줄 · 이벤트 배너 · 방 카드 · 수다 바 · 하단 독 ----
  assert.equal(intersect(rowR, headerR), 0, '5버튼 줄 ↔ 헤더 겹침 0');
  const chips = document.querySelector('.wm-top-chips');
  const chipsR = rectOf(chips);
  assert.equal(intersect(rowR, chipsR), 0, '5버튼 줄 ↔ 상단 칩(이벤트 배너) 트랙 겹침 0');
  const bannerSlot = document.querySelector('.wm-event-banner-slot');
  if (bannerSlot && bannerSlot.getBoundingClientRect().height > 0) {
    const bannerR = rectOf(bannerSlot);
    assert.equal(intersect(rowR, bannerR), 0, '5버튼 줄 ↔ 이벤트 배너 겹침 0');
    // v139: 이벤트 배너가 헤더 바로 아래(위) · 4버튼 줄은 배너 아래
    assert.ok(bannerR.t >= headerR.b - 0.5 && bannerR.t - headerR.b <= 12, '이벤트 배너는 헤더 바로 아래 (banner ' + bannerR.t.toFixed(1) + ' vs header ' + headerR.b.toFixed(1) + ')');
    assert.ok(rowR.t >= bannerR.b + 1, '4버튼 줄은 배너 아래 (row ' + rowR.t.toFixed(1) + ' ≥ banner ' + bannerR.b.toFixed(1) + ')');
    assert.ok(intersect(bannerR, rectOf(document.querySelector('.wm-house-landmark'))) === 0 || bannerR.b <= rectOf(document.querySelector('.wm-house-landmark')).t + 0.5, '이벤트 배너 ↔ 방 카드 겹침 0');
  }
  for (const b of btns) assert.equal(intersect(rectOf(b), rectOf(document.querySelector('.wm-house-landmark'))), 0, '4버튼 각각 ↔ 방 카드 겹침 0');
  assert.equal(intersect(rowR, rectOf(document.querySelector('.wm-house-quickbar'))), 0, '5버튼 줄 ↔ 쓰담·간식·꾸미기·수다 겹침 0');
  assert.equal(intersect(rowR, rectOf(document.getElementById('bottomNavDock'))), 0, '5버튼 줄 ↔ 하단 독 겹침 0');
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');

  // ---- 4) 유휴 제니 모드: 4초 무입력 → 스크림 없음 유지 · 5버튼 줄 포함 전부 페이드아웃 → 입력 시 복귀 ----
  const rowChild = getComputedStyle(row).transition.includes('0.45s');
  assert.ok(rowChild || getComputedStyle(document.querySelector('.village-hud-left')).transition.includes('0.45s'), '5버튼 줄 opacity 0.45s 전환');
  await new Promise((r) => setTimeout(r, 4700));
  assert.equal(document.body.classList.contains('hud-idle'), true, '4초 무입력 → body.hud-idle');
  await new Promise((r) => setTimeout(r, 650));
  assert.ok(parseFloat(getComputedStyle(row).opacity) < 0.05, '유휴 시 5버튼 줄 opacity 0 (' + getComputedStyle(row).opacity + ')');
  assert.ok(parseFloat(getComputedStyle(header).opacity) < 0.05, '유휴 시 헤더 opacity 0');
  assert.ok(parseFloat(getComputedStyle(chips).opacity) < 0.05, '유휴 시 배너 opacity 0');
  assert.ok(parseFloat(getComputedStyle(document.getElementById('bottomNavDock')).opacity) < 0.05, '유휴 시 독 opacity 0');
  // 유휴 중에도 상단에 뿌연 스크림 없음
  assert.equal(getComputedStyle(document.querySelector('.main-content.world-main'), '::before').display, 'none', '유휴 중에도 크림 페이드 없음');
  assert.equal(document.querySelector('.hud-top-scrim'), null, '유휴 중에도 상단 스크림 없음');
  // 유휴 중 버튼은 클릭 통과
  const br0 = rectOf(btns[0]);
  const hit = document.elementFromPoint(br0.l + br0.w / 2, br0.t + br0.h / 2);
  assert.ok(!hit || !hit.closest('.vhud-btn, .vhq-btn, #hudQuickRow'), '유휴 중 5버튼 클릭 통과');
  wake();
  await new Promise((r) => setTimeout(r, 650));
  assert.equal(document.body.classList.contains('hud-idle'), false, '입력 → 복귀');
  assert.ok(parseFloat(getComputedStyle(row).opacity) > 0.95, '복귀 후 5버튼 줄 opacity 1');
});

// ===== 4) 라이브 PC(1440×900) — iframe 뷰포트로 실제 미디어쿼리 재현 =====
test('v135 라이브 PC(1440×900): 5버튼 투명 한 줄 헤더 아래(배너 옆) · 겹침 0 · 날짜/날씨 높이 일치 · 유휴 페이드', async () => {
  await closeAnyModal();
  const frame = document.createElement('iframe');
  frame.src = './index.html?pc1440=1';
  frame.style.cssText = 'position:fixed;left:0;top:0;width:1440px;height:900px;border:0;z-index:99999;background:#fff;';
  document.body.appendChild(frame);
  try {
    await new Promise((res) => frame.addEventListener('load', res, { once: true }));
    const w = frame.contentWindow, d = frame.contentDocument;
    assert.equal(w.innerWidth, 1440, 'iframe 뷰포트 1440');
    await waitFor(() => d.querySelector('#hudQuickRow') && d.querySelector('#worldDateTimeWidget'), 8000);
    for (let i = 0; i < 10; i++) {
      const c = d.querySelector('.modal-backdrop [data-action="close-modal"]')
        || d.querySelector('.modal-backdrop [data-action="skip-nick-onboard"]')
        || d.querySelector('.modal-backdrop [data-action="geo-notice-skip"]')
        || d.querySelector('#overlayRoot [data-action="close-overlay"]');
      if (!c) break;
      c.click();
      await new Promise((r) => setTimeout(r, 220));
    }
    w.dispatchEvent(new w.PointerEvent('pointerdown', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 500));
    const R = (el) => { const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    assert.equal(w.matchMedia('(min-width: 990px)').matches, true, 'PC 미디어쿼리 활성');

    // 상단 스크림 0
    assert.equal(d.querySelector('.hud-top-scrim'), null, 'PC: 상단 스크림 요소 없음');
    const mb = w.getComputedStyle(d.querySelector('.main-content.world-main'), '::before');
    assert.ok(mb.content === 'none' || mb.display === 'none', 'PC: 상단 페이드 ::before 없음');

    // 5버튼 한 줄 — 헤더 아래 · 배너 오른쪽 옆
    const headerR = R(d.querySelector('.app-header.world-header'));
    const row = d.querySelector('#hudQuickRow');
    const rowR = R(row);
    const btns = [...row.querySelectorAll('.vhud-btn, .vhq-btn')];
    assert.equal(btns.length, 4, 'PC 4버튼');
    const rects = btns.map(R);
    const chipsR = R(d.querySelector('.wm-top-chips'));
    const bannerOnPC = chipsR.h > 0.5;
    for (let i = 0; i < btns.length; i++) {
      const b = btns[i], r = rects[i], cs = w.getComputedStyle(b);
      assert.ok(r.w >= 44 && r.h >= 44, 'PC 터치 44px+');
      assert.ok(Math.abs(r.t - rects[0].t) < 0.6, 'PC 한 줄 정렬');
      assert.ok(r.t >= headerR.b - 0.5, 'PC 헤더 아래');
      if (bannerOnPC) assert.ok(r.t >= chipsR.b + 1 && r.t - chipsR.b <= 10, 'PC 배너 바로 아래 (' + (r.t - chipsR.b).toFixed(1) + 'px)');
      else assert.ok(r.t - headerR.b <= 16, 'PC 헤더 바로 아래 (' + (r.t - headerR.b).toFixed(1) + 'px)');
      assert.ok(r.l >= 0 && r.r <= 1440.5 && r.b <= 900.5, 'PC 뷰포트 안 (' + Math.round(r.l) + '~' + Math.round(r.r) + ')');
      assert.equal(cs.backgroundColor, 'rgba(0, 0, 0, 0)', 'PC 배경 투명');
      assert.equal(cs.backgroundImage, 'none', 'PC 배경 이미지 없음');
      assert.equal(parseFloat(cs.borderTopWidth), 0, 'PC 테두리 없음');
      assert.equal(cs.boxShadow, 'none', 'PC 그림자 없음');
      assert.ok(b.querySelector('.nyang-ico'), 'PC 커스텀 아이콘');
    }
    assert.equal(intersect(rowR, chipsR), 0, 'PC: 5버튼 줄 ↔ 이벤트 배너 트랙 겹침 0');
    // v139: 좌측 2버튼(선물·기본)은 왼쪽 상단, 우측 2버튼(일괄강화·포토카드)은 오른쪽 상단 — 가운데는 비움
    assert.ok(rects[0].r < 720 && rects[1].r < 720, 'PC: 좌측 2버튼 왼쪽 절반 (' + Math.round(rects[0].l) + '~' + Math.round(rects[1].r) + ')');
    assert.ok(rects[2].l > 720 && rects[3].l > 720, 'PC: 우측 2버튼 오른쪽 절반 (' + Math.round(rects[2].l) + '~' + Math.round(rects[3].r) + ')');
    assert.ok(rects[2].l - rects[1].r >= 200, 'PC: 좌우 그룹 사이 가운데 공간 (' + Math.round(rects[2].l - rects[1].r) + 'px)');
    assert.equal(intersect(rowR, headerR), 0, 'PC: 5버튼 줄 ↔ 헤더 겹침 0');
    assert.equal(intersect(rowR, R(d.getElementById('bottomNavDock'))), 0, 'PC: 5버튼 줄 ↔ 하단 독 겹침 0');
    assert.equal(intersect(rowR, R(d.querySelector('.wm-house-quickbar'))), 0, 'PC: 5버튼 줄 ↔ 방 퀵바 겹침 0');
    const houseR = R(d.querySelector('.wm-house-landmark'));
    assert.equal(intersect(R(d.getElementById('villageHudLeft')), houseR), 0, 'PC: 좌측 그룹 ↔ 방 카드(roof 포함) 겹침 0');
    assert.equal(intersect(R(d.getElementById('villageHudQuick')), houseR), 0, 'PC: 우측 그룹 ↔ 방 카드(roof 포함) 겹침 0');
    for (const b of btns) assert.equal(intersect(R(b), houseR), 0, 'PC: 4버튼 각각 ↔ 방 카드 겹침 0');
    assert.equal(d.documentElement.scrollWidth - w.innerWidth, 0, 'PC 가로 넘침 0');

    // 날짜/날씨 높이 = 재화 캡슐
    const dtR = R(d.getElementById('worldDateTimeWidget'));
    const pillR = R(d.querySelector('.app-header .curr-pill'));
    const questR = R(d.querySelector('.app-header .hud-icon-btn'));
    assert.ok(Math.abs(dtR.h - pillR.h) <= 2, `PC: 날짜/날씨 높이 = 재화 캡슐 (±2px) — dt ${dtR.h.toFixed(2)} vs pill ${pillR.h.toFixed(2)}`);
    assert.ok(Math.abs(dtR.h - questR.h) <= 2, 'PC: 할 일 버튼 높이 일치');

    // 유휴 제니 모드 (PC)
    await new Promise((r) => setTimeout(r, 4700));
    assert.equal(d.body.classList.contains('hud-idle'), true, 'PC: 4초 무입력 → body.hud-idle');
    await new Promise((r) => setTimeout(r, 650));
    assert.ok(parseFloat(w.getComputedStyle(row).opacity) < 0.05, 'PC 유휴 시 5버튼 줄 opacity 0');
    assert.ok(parseFloat(w.getComputedStyle(d.querySelector('.app-header.world-header')).opacity) < 0.05, 'PC 유휴 시 헤더 opacity 0');
    assert.ok(parseFloat(w.getComputedStyle(d.querySelector('.wm-top-chips')).opacity) < 0.05, 'PC 유휴 시 배너 opacity 0');
    assert.ok(parseFloat(w.getComputedStyle(d.getElementById('bottomNavDock')).opacity) < 0.05, 'PC 유휴 시 독 opacity 0');
    w.dispatchEvent(new w.PointerEvent('pointermove', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 650));
    assert.equal(d.body.classList.contains('hud-idle'), false, 'PC: pointermove → 복귀');
    assert.ok(parseFloat(w.getComputedStyle(row).opacity) > 0.95, 'PC 복귀 후 5버튼 줄 opacity 1');
  } finally {
    frame.remove();
    await new Promise((r) => setTimeout(r, 200));
  }
});
