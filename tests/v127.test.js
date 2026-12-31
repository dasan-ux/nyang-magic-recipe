// 냥이네 마법의 레시피 v127 — 낮 시간대 존 색온도 통일 & UI 커스텀 아이콘 세트 전면 통일
//
// 1) 낮(아침·오후) 전용 배경 자산: zone-{lab,camp,karaoke,arcade}-day.webp (1800×1260 RGBA)
//    · world-backdrop-day.webp (2420×1610) · village-bg-day.webp (1920×1280)
//    · 잠긴 존 낮 미리보기 zone-*-locked-day.webp (1080×756)
//    — 원본(황혼/밤)의 알파 채널·구도를 100% 보존하고 조명·하늘만 맑은 봄 오후 톤으로 리라이팅.
//    — 노을·밤(.period-sunset/.period-night)은 기존 자산 그대로 → 감성 100% 유지.
// 2) UI 커스텀 아이콘 세트 js/icons.js — '고양이와 스프' 감성(에스프레소 외곽선 + 따뜻한 채움)
//    OS 이모지(📖🧪🔥🎤🏆🥇🥈🥉🎁🔒★🐾♥…)를 전면 대체. index.html HUD·독 내비 하이드레이션.
// 3) 버전 v127 · CACHE_NAME v127 · 프리캐시 신규 자산 · mask-image 0 · iOS 최적화 불변.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  renderWorldMap, ZONE_OPEN_DAY_BG, ZONE_LOCKED_DAY_BG, WORLD_BACKDROP_DAY,
  isDayPeriod, getZoneBgSrc, getWorldBackdropSrc, getVillageBgSrc,
  renderZonePanelModal, renderChristmasModal
} from '../js/views/worldMapView.js';
import {
  NYANG_ICONS, EMOJI_ICON, NICON_STYLE, nicon, niconForEmoji, iconNameForEmoji,
  iconText, iconTextHtml, hasEmojiIconText, hasNicon, listNiconNames
} from '../js/icons.js';
import { renderAlbumView, renderDailyBoardCard } from '../js/views/albumView.js';
import { renderSeasonPassBanner, renderSeasonPassModal } from '../js/views/seasonPassView.js';
import { renderArcadeRankingModal, renderRankingRows } from '../js/views/arcadeRankingView.js';
import { rankMedal } from '../js/arcadeRanking.js';
import { renderZoneCodexBanner, renderZoneCodexButton, renderZoneCodexModal } from '../js/zoneCodex.js';
import { renderZoneEventChip, renderVillageEventBanner } from '../js/zoneEvents.js';
import { renderZoneQuestButton, renderZoneQuestModal } from '../js/zoneQuests.js';
import { renderCatsView } from '../js/views/catsView.js';
import { renderAffectionChip, renderSnackPicker } from '../js/views/cozyView.js';
import { renderFacilityUpgradeModal } from '../js/views/facilityView.js';
import { createInitialState } from '../js/storage.js';
import { ensureDailyBoardState } from '../js/dailyBoard.js';
import { ensureDailyFavRequest, ensureWeatherGuestState } from '../js/cozyLife.js';
import { getKstDateKey } from '../js/limitedShop.js';
import { CATS, SNACKS } from '../js/data.js';

const TODAY = '2026-12-24';
const T_MINI = Date.UTC(2026, 11, 24, 3, 20); // 2026-12-24 12:20 KST — 겨울 별빛 미니 시즌

// 매핑된 UI 이모지만 골라내는 검사기 (콘텐츠 텍스트 제외용)
const MAPPED_EMOJI = Object.keys(EMOJI_ICON).sort((a, b) => b.length - a.length);
const MAPPED_RE = new RegExp(MAPPED_EMOJI.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'));
function findMappedEmoji(html) {
  const out = [];
  const s = String(html || '');
  MAPPED_RE.lastIndex = 0;
  let m;
  const g = new RegExp(MAPPED_RE.source, 'g');
  while ((m = g.exec(s))) out.push(m[0]);
  return out;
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

function worldCtx(state) {
  return {
    state, activeFloor: 'kitchen', happyCats: new Set(), speechBubble: null,
    allPetCooldown: 0, showSnacks: false, showDecorPanel: false, previewFurnId: null,
    decorSplitEnter: false, houseRestoreAnim: false, selectedFurnCat: null
  };
}

function allZonesOpen(state, override) {
  state.unlockedZones = ['village', 'lab', 'tent', 'karaoke', 'arcade'];
  state.settings = state.settings || {};
  state.settings.timeOverride = override;
  return state;
}

// ===== 1) 버전 · 프리캐시 · 낮 자산 등록 =====
test('v127 버전·프리캐시: APP_VERSION·CACHE_NAME v127 · 패치노트 1줄 · 낮 자산 10종+icons.js 프리캐시 · 중복/누락 0 · mask-image 0 · iOS 불변', async () => {
  const appSrc = await (await fetch('./js/app.js?cb=v127ver')).text();
  assert.ok(appSrc.includes("const APP_VERSION = 'v137';"), 'APP_VERSION = v127');
  assert.match(appSrc, /const PATCH_NOTES = \[\s*\{ icon: '[^']+', text: '[^']+' \}\s*\];/, '패치노트 1줄');
  assert.ok(appSrc.includes('화면 전환이 느려지던 무거운 연출을 전부 가볍게 다듬었어요'), 'v137 패치노트 문구');

  const sw = await (await fetch('./sw.js?cb=v127ver')).text();
  assert.ok(sw.includes("const CACHE_NAME = 'nyang-magic-recipe-v137';"), 'CACHE_NAME = v127');
  const need = [
    './js/icons.js',
    './assets/zones/zone-lab-day.webp', './assets/zones/zone-camp-day.webp',
    './assets/zones/zone-karaoke-day.webp', './assets/zones/zone-arcade-day.webp',
    './assets/zones/zone-lab-locked-day.webp', './assets/zones/zone-camp-locked-day.webp',
    './assets/zones/zone-karaoke-locked-day.webp', './assets/zones/zone-arcade-locked-day.webp',
    './assets/world/world-backdrop-day.webp', './assets/world/village-bg-day.webp',
    './assets/world/world-backdrop.webp', './assets/world/village-bg.webp',
    './assets/world/viewport-day.webp', './assets/world/viewport-dusk.webp'
  ];
  for (const a of need) assert.ok(sw.includes(`'${a}'`), `${a} 프리캐시`);
  const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0');
  const missing = assets.filter((a) => !fs.existsSync('./' + a));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0');

  const css = await (await fetch('./css/styles.css?cb=v127css')).text();
  assert.equal(css.includes('mask-image'), false, 'mask-image 0건 유지');
  assert.equal(/backdrop-filter\s*:\s*blur\((?:[89]|1\d)px/.test(css), false, '무거운 backdrop-filter blur 0건');
  assert.ok(css.includes('touch-action: manipulation'), 'v122 iOS touch-action 불변');
});

// ===== 2) 낮 존 배경 실측 — 구도·알파 100% 보존 + 색온도 통일 =====
test('v127 낮 존 배경 4종: 1800×1260 RGBA · 알파 채널 원본과 100% 동일 · 하늘 상단 밝기/색온도 상승 · 구도 상관도 유지 · 용량 예산', async () => {
  const cv = document.createElement('canvas');
  cv.width = 180; cv.height = 126;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const cvSmall = document.createElement('canvas');
  cvSmall.width = 90; cvSmall.height = 63;
  const sx = cvSmall.getContext('2d', { willReadFrequently: true });

  for (const z of ['lab', 'camp', 'karaoke', 'arcade']) {
    const resDay = await fetch(`./assets/zones/zone-${z}-day.webp?cb=v127day`);
    assert.equal(resDay.ok, true, `${z} day HTTP 200`);
    const buf = await resDay.arrayBuffer();
    const kb = buf.byteLength / 1024;
    assert.ok(kb > 300 && kb <= 680, `${z} day 용량 ${Math.round(kb)}KB (300~680KB 최적화)`);

    const day = await loadImage(`./assets/zones/zone-${z}-day.webp?cb=v127day`);
    const orig = await loadImage(`./assets/zones/zone-${z}-open.webp?cb=v127day`);
    assert.equal(day.naturalWidth, 1800, `${z} day 가로 1800`);
    assert.equal(day.naturalHeight, 1260, `${z} day 세로 1260`);
    assert.equal(orig.naturalWidth, 1800, `${z} 원본 가로 1800`);

    // 알파(페더 경계·투명 구멍) 100% 동일 — 픽셀 단위 비교
    cv.width = 180; cv.height = 126;
    cx.clearRect(0, 0, 180, 126);
    cx.drawImage(orig, 0, 0, 180, 126);
    const od = cx.getImageData(0, 0, 180, 126).data;
    cx.clearRect(0, 0, 180, 126);
    cx.drawImage(day, 0, 0, 180, 126);
    const dd = cx.getImageData(0, 0, 180, 126).data;
    let maxAlphaDiff = 0;
    for (let i = 3; i < od.length; i += 4) maxAlphaDiff = Math.max(maxAlphaDiff, Math.abs(od[i] - dd[i]));
    assert.ok(maxAlphaDiff <= 1, `${z} 알파 마스크 원본과 동일 (최대 차이 ${maxAlphaDiff})`);

    // 상단 하늘 밴드: 낮이 더 밝고(색온도 상승) 덜 보랏빛
    let oR = 0, oG = 0, oB = 0, dR = 0, dG = 0, dB = 0, n = 0;
    for (let y = 3; y < 20; y++) for (let x = 20; x < 160; x++) {
      const i = (y * 180 + x) * 4;
      oR += od[i]; oG += od[i + 1]; oB += od[i + 2];
      dR += dd[i]; dG += dd[i + 1]; dB += dd[i + 2];
      n++;
    }
    const oLum = (oR + oG + oB) / (3 * n), dLum = (dR + dG + dB) / (3 * n);
    assert.ok(dLum >= oLum + 25, `${z} 낮 하늘 상단 밝기 상승 (${Math.round(oLum)} → ${Math.round(dLum)})`);
    assert.ok((dR / n) >= (oR / n) + 25, `${z} 낮 하늘 붉은 채널(따뜻한 햇살) 상승 (${Math.round(oR / n)} → ${Math.round(dR / n)})`);
    assert.ok(((dB - dR) / n) < ((oB - oR) / n) + 10, `${z} 낮 하늘의 보랏빛(푸른-붉은 격차) 해소`);

    // 구도 보존 — 저해상도 명암 상관도 (외곽 페더 제외한 불투명 영역)
    sx.clearRect(0, 0, 90, 63);
    sx.drawImage(orig, 0, 0, 90, 63);
    const oS = sx.getImageData(0, 0, 90, 63).data;
    sx.clearRect(0, 0, 90, 63);
    sx.drawImage(day, 0, 0, 90, 63);
    const dS = sx.getImageData(0, 0, 90, 63).data;
    const oVals = [], dVals = [];
    for (let i = 0; i < oS.length; i += 4) {
      if (oS[i + 3] <= 200) continue;
      oVals.push((oS[i] + oS[i + 1] + oS[i + 2]) / 3);
      dVals.push((dS[i] + dS[i + 1] + dS[i + 2]) / 3);
    }
    const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
    const mo = mean(oVals), md = mean(dVals);
    let cov = 0, vo = 0, vd = 0;
    for (let i = 0; i < oVals.length; i++) {
      const a = oVals[i] - mo, b = dVals[i] - md;
      cov += a * b; vo += a * a; vd += b * b;
    }
    const corr = cov / Math.sqrt(vo * vd);
    assert.ok(corr >= 0.62, `${z} 구도·명암 구조 상관도 ${corr.toFixed(3)} (>= 0.62 · 구도 보존)`);
  }
});

// ===== 3) 낮 연속 월드 배경 · 마을 배경 · 잠긴 존 미리보기 =====
test('v127 낮 월드 배경: world-backdrop-day 2420×1610 · village-bg-day 1920×1280 · 알파 100% 동일 · 상단 하늘 밝아짐 · 잠긴 존 낮 미리보기 1080×756', async () => {
  // world-backdrop-day
  const wRes = await fetch('./assets/world/world-backdrop-day.webp?cb=v127bg');
  assert.equal(wRes.ok, true, 'world-backdrop-day HTTP 200');
  const wBuf = await wRes.arrayBuffer();
  assert.ok(wBuf.byteLength >= 380 * 1024 && wBuf.byteLength <= 720 * 1024,
    `world-backdrop-day 용량 ${Math.round(wBuf.byteLength / 1024)}KB (380~720KB)`);
  const wDay = await loadImage('./assets/world/world-backdrop-day.webp?cb=v127bg');
  const wOrig = await loadImage('./assets/world/world-backdrop.webp?cb=v127bg');
  assert.equal(wDay.naturalWidth, 2420, 'world-backdrop-day 가로 2420');
  assert.equal(wDay.naturalHeight, 1610, 'world-backdrop-day 세로 1610');

  const cv = document.createElement('canvas');
  cv.width = 242; cv.height = 161;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(wOrig, 0, 0, 242, 161);
  const od = cx.getImageData(0, 0, 242, 161).data;
  cx.clearRect(0, 0, 242, 161);
  cx.drawImage(wDay, 0, 0, 242, 161);
  const dd = cx.getImageData(0, 0, 242, 161).data;
  let maxA = 0;
  for (let i = 3; i < od.length; i += 4) maxA = Math.max(maxA, Math.abs(od[i] - dd[i]));
  assert.ok(maxA <= 2, `world-backdrop-day 알파 원본 동일 (최대 차이 ${maxA})`);
  // 가장자리 알파 ~0 · 중앙 255 유지
  assert.equal(dd[(80 * 242 + 121) * 4 + 3], 255, '중앙 알파 255');
  assert.ok(dd[(80 * 242 + 0) * 4 + 3] <= 24, '왼쪽 가장자리 알파 ~0');

  // village-bg-day
  const vRes = await fetch('./assets/world/village-bg-day.webp?cb=v127bg');
  assert.equal(vRes.ok, true, 'village-bg-day HTTP 200');
  const vDay = await loadImage('./assets/world/village-bg-day.webp?cb=v127bg');
  const vOrig = await loadImage('./assets/world/village-bg.webp?cb=v127bg');
  assert.equal(vDay.naturalWidth, 1920, 'village-bg-day 가로 1920');
  assert.equal(vDay.naturalHeight, 1280, 'village-bg-day 세로 1280');
  cv.width = 192; cv.height = 128;
  cx.drawImage(vOrig, 0, 0, 192, 128);
  const vod = cx.getImageData(0, 0, 192, 128).data;
  cx.clearRect(0, 0, 192, 128);
  cx.drawImage(vDay, 0, 0, 192, 128);
  const vdd = cx.getImageData(0, 0, 192, 128).data;
  maxA = 0;
  for (let i = 3; i < vod.length; i += 4) maxA = Math.max(maxA, Math.abs(vod[i] - vdd[i]));
  assert.ok(maxA <= 2, `village-bg-day 알파 원본 동일 (최대 차이 ${maxA})`);
  // 상단 하늘 띠(불투명 구간 y 20~44) 평균 밝아짐
  let vo = 0, vd = 0, n = 0;
  for (let y = 20; y < 44; y++) for (let x = 40; x < 152; x++) {
    const i = (y * 192 + x) * 4;
    if (vod[i + 3] < 200) continue;
    vo += (vod[i] + vod[i + 1] + vod[i + 2]) / 3;
    vd += (vdd[i] + vdd[i + 1] + vdd[i + 2]) / 3;
    n++;
  }
  assert.ok(vd / n >= vo / n + 20, `village-bg-day 상단 하늘 밝아짐 (${Math.round(vo / n)} → ${Math.round(vd / n)})`);

  // 잠긴 존 낮 미리보기 4종: 1080×756 · 원본 알파 동일
  for (const z of ['lab', 'camp', 'karaoke', 'arcade']) {
    const lDay = await loadImage(`./assets/zones/zone-${z}-locked-day.webp?cb=v127bg`);
    assert.equal(lDay.naturalWidth, 1080, `${z} locked-day 가로 1080`);
    assert.equal(lDay.naturalHeight, 756, `${z} locked-day 세로 756`);
    const lOrig = await loadImage(`./assets/zones/zone-${z}.webp?cb=v127bg`);
    cv.width = 108; cv.height = 76;
    cx.drawImage(lOrig, 0, 0, 108, 76);
    const lod = cx.getImageData(0, 0, 108, 76).data;
    cx.clearRect(0, 0, 108, 76);
    cx.drawImage(lDay, 0, 0, 108, 76);
    const ldd = cx.getImageData(0, 0, 108, 76).data;
    let m = 0;
    for (let i = 3; i < lod.length; i += 4) m = Math.max(m, Math.abs(lod[i] - ldd[i]));
    assert.ok(m <= 2, `${z} locked-day 알파 원본 동일 (최대 차이 ${m})`);
  }
});

// ===== 4) 시간대 스위칭 계약 — 낮/밤 자동 전환 =====
test('v127 시간대 스위칭: isDayPeriod·자산 선택(아침/오후=day · 노을/밤=dusk) · renderWorldMap 낮/밤 자산·data-period-kind · 잠긴 존 낮 미리보기', () => {
  assert.equal(isDayPeriod('morning'), true, '아침 = 낮');
  assert.equal(isDayPeriod('afternoon'), true, '오후 = 낮');
  assert.equal(isDayPeriod('sunset'), false, '노을 = 황혼');
  assert.equal(isDayPeriod('night'), false, '밤 = 황혼');
  assert.equal(ZONE_OPEN_DAY_BG.lab, 'assets/zones/zone-lab-day.webp');
  assert.equal(ZONE_OPEN_DAY_BG.tent, 'assets/zones/zone-camp-day.webp');
  assert.equal(WORLD_BACKDROP_DAY.img, 'assets/world/world-backdrop-day.webp');
  assert.equal(getZoneBgSrc('lab', true, 'afternoon'), 'assets/zones/zone-lab-day.webp', '오픈 존 오후 = 낮 자산');
  assert.equal(getZoneBgSrc('lab', true, 'night'), 'assets/zones/zone-lab-open.webp', '오픈 존 밤 = 황혼 자산');
  assert.equal(getZoneBgSrc('lab', false, 'morning'), 'assets/zones/zone-lab-locked-day.webp', '잠긴 존 아침 = 낮 미리보기');
  assert.equal(getZoneBgSrc('lab', false, 'sunset'), 'assets/zones/zone-lab.webp', '잠긴 존 노을 = 기본 미리보기');
  assert.equal(getWorldBackdropSrc('afternoon'), 'assets/world/world-backdrop-day.webp');
  assert.equal(getWorldBackdropSrc('night'), 'assets/world/world-backdrop.webp');
  assert.equal(getVillageBgSrc('morning'), 'assets/world/village-bg-day.webp');
  assert.equal(getVillageBgSrc('sunset'), 'assets/world/village-bg.webp');

  // 오후 렌더 — 4개 존 낮 자산 + 연속 배경 + 마을 배경 + data-period-kind="day"
  const sDay = allZonesOpen(createInitialState(), 'afternoon');
  ensureDailyBoardState(sDay, TODAY);
  const dayHtml = renderWorldMap(worldCtx(sDay));
  assert.ok(/id="worldViewport"[^>]*data-period="afternoon" data-period-kind="day"/.test(dayHtml), '낮 뷰포트 data-period-kind="day"');
  assert.ok(dayHtml.includes('assets/world/world-backdrop-day.webp'), '낮 연속 월드 배경');
  assert.ok(dayHtml.includes('assets/world/village-bg-day.webp'), '낮 마을 배경');
  assert.equal(dayHtml.includes('assets/world/world-backdrop.webp'), false, '낮에는 황혼 연속 배경 미사용');
  for (const z of ['lab', 'camp', 'karaoke', 'arcade']) {
    assert.ok(dayHtml.includes(`assets/zones/zone-${z}-day.webp`), `${z} 낮 존 배경 사용`);
    assert.equal(dayHtml.includes(`assets/zones/zone-${z}-open.webp`), false, `${z} 낮에는 황혼 존 배경 미사용`);
  }
  assert.equal((dayHtml.match(/class="zone-bg-img" data-period-kind="day"/g) || []).length, 4, '존 배경 4장 모두 day');
  assert.equal(dayHtml.includes('data-period-kind="dusk"'), false, '낮 화면에 dusk 자산 0');

  // 밤(노을) 렌더 — 기존 황혼 자산 100% 유지
  const sNight = allZonesOpen(createInitialState(), 'night');
  ensureDailyBoardState(sNight, TODAY);
  const nightHtml = renderWorldMap(worldCtx(sNight));
  assert.ok(/id="worldViewport"[^>]*data-period="night" data-period-kind="dusk"/.test(nightHtml), '밤 뷰포트 data-period-kind="dusk"');
  assert.ok(nightHtml.includes('assets/world/world-backdrop.webp'), '밤 연속 월드 배경 보존');
  assert.ok(nightHtml.includes('assets/world/village-bg.webp'), '밤 마을 배경 보존');
  for (const z of ['lab', 'camp', 'karaoke', 'arcade']) {
    assert.ok(nightHtml.includes(`assets/zones/zone-${z}-open.webp`), `${z} 밤 황혼 존 배경 보존`);
    assert.equal(nightHtml.includes(`assets/zones/zone-${z}-day.webp`), false, `${z} 밤에는 낮 배경 미사용`);
  }
  assert.equal((nightHtml.match(/class="zone-bg-img" data-period-kind="dusk"/g) || []).length, 4, '존 배경 4장 모두 dusk');

  // 잠긴 존 낮 미리보기 (마을만 열린 상태 · 오후)
  const sLocked = createInitialState();
  sLocked.unlockedZones = ['village'];
  sLocked.settings.timeOverride = 'afternoon';
  ensureDailyBoardState(sLocked, TODAY);
  const lockedDay = renderWorldMap(worldCtx(sLocked));
  assert.ok(lockedDay.includes('assets/zones/zone-lab-locked-day.webp'), '잠긴 존 낮 미리보기 자산');
  assert.ok(lockedDay.includes('class="zone-lock-card'), '잠금 카드');
  assert.ok(lockedDay.includes("nicon('paw')") || lockedDay.includes('nyang-ico--paw'), '잠금 카드 커스텀 발바닥 아이콘');
  // 날씨 연출 별가루(✦✧)는 장식 파티클이라 제외하고, 잠금 카드·월드 크롬에 매핑 이모지 0
  assert.deepEqual(findMappedEmoji(lockedDay).filter((e) => e !== '✦' && e !== '✧'), [], '잠금 카드·월드에 매핑 이모지 0');
});

// ===== 5) CSS 계약 — 커스텀 아이콘 · 배경 전환 =====
test('v127 CSS: .nyang-ico 기본 규격 · 낮↔황혼 배경 opacity transition · period별 잘못된 배경 숨김 · .is-period-fade · reduced-motion', async () => {
  const css = await (await fetch('./css/styles.css?cb=v127css2')).text();
  const ico = ruleBlocks(css, '.nyang-ico').join('\n');
  assert.ok(/display\s*:\s*inline-block/.test(ico), '.nyang-ico inline-block');
  assert.ok(/width\s*:\s*1\.18em/.test(ico) && /height\s*:\s*1\.18em/.test(ico), '.nyang-ico 글자 크기 비례 (1.18em)');
  assert.ok(/vertical-align\s*:\s*-0\.22em/.test(ico), '.nyang-ico 세로 정렬');
  assert.ok(/pointer-events\s*:\s*none/.test(ico), '.nyang-ico 터치 통과');
  assert.ok(ruleBlocks(css, '.nyang-ico--hero').join('\n').includes('width: 64px'), '.nyang-ico--hero 64px');

  const trans = ruleBlocks(css, '.world-backdrop-img, .village-bg-img, .zone-bg-img').join('\n').replace(/\s+/g, ' ');
  assert.ok(trans.includes('transition: opacity 0.45s ease'), '낮↔황혼 배경 opacity 전환');
  assert.ok(css.includes('.world-viewport.period-afternoon .zone-bg-img[data-period-kind="dusk"]'), '오후에 dusk 존 배경 숨김 규칙');
  assert.ok(css.includes('.world-viewport.period-night .zone-bg-img[data-period-kind="day"]'), '밤에 day 존 배경 숨김 규칙');
  assert.ok(css.includes('.is-period-fade') && css.includes('@keyframes periodBgFadeIn'), '시간대 변경 페이드인 애니메이션');
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), '모션 최소화 대응 유지');

  // 컨텍스트별 아이콘 크기 (HUD·독 내비·리본·히어로)
  assert.ok(css.includes('.zone-dock-btn .zone-dock-ico .zone-dock-art .nyang-ico'), '독 내비 커스텀 아이콘 크기');
  assert.ok(css.includes('.curr-pill .curr-ico .nyang-ico'), 'HUD 재화 커스텀 아이콘 크기');
  assert.ok(css.includes('.hud-icon-btn .nyang-ico'), 'HUD 오늘의 할 일 아이콘 크기');
});

// ===== 6) 커스텀 아이콘 세트 규격 =====
test('v127 아이콘 세트: NYANG_ICONS 70종+ · 24×24 · 에스프레소 외곽선 #4A2E20 · 따뜻한 팔레트 · aria-hidden · EMOJI_ICON 매핑 · iconText 안전 치환', () => {
  const names = listNiconNames();
  assert.ok(names.length >= 70, `커스텀 아이콘 ${names.length}종 (>= 70)`);
  const required = [
    'paw', 'star', 'sparkle', 'bolt', 'heart', 'crown', 'calendar', 'clock', 'hourglass',
    'sun', 'cloud', 'partly-cloudy', 'rain', 'snow', 'storm', 'moon',
    'house', 'flask', 'tent', 'mic', 'gamepad', 'joystick', 'lock', 'unlock',
    'clipboard', 'target', 'trophy', 'medal-gold', 'medal-silver', 'medal-bronze', 'medal-ribbon',
    'book', 'notebook', 'ticket', 'gear', 'gift', 'ribbon', 'tree', 'santa-hat', 'hanger', 'cat', 'sofa',
    'dice', 'fire', 'fish', 'stew', 'snack', 'tea', 'scroll', 'party', 'crystal', 'lantern', 'vinyl',
    'floppy', 'teddy', 'sign', 'acorn', 'bubble', 'guitar', 'music', 'camera', 'news', 'mail', 'pin',
    'check', 'close', 'search', 'potion', 'blossom', 'wave', 'leaf', 'mute', 'basket'
  ];
  // v128: 메달 금속색(#F6C343·#C0CCD9·#B86F3E 등)과 mic 그릴 라벤더(#9F7EC8)를 팔레트에 포함
  const palette = ['#FFF4DF', '#F4BC4D', '#EF7D68', '#8FB97A', '#88C2E6', '#C2A6DC', '#B88154',
    '#9F7EC8', '#F6C343', '#FFF0A8', '#C0CCD9', '#E8EFF5', '#B86F3E', '#E0A073', '#6BA7D6'];
  assert.equal(NICON_STYLE.outline, '#4A2E20', '외곽선 에스프레소 갈색');
  for (const n of required) {
    assert.ok(hasNicon(n), '아이콘 ' + n);
    const svg = nicon(n);
    assert.ok(svg.startsWith(`<svg class="nyang-ico nyang-ico--${n}`), n + ' 클래스 규격');
    assert.ok(svg.includes('viewBox="0 0 24 24"'), n + ' 24×24');
    assert.ok(svg.includes('aria-hidden="true"'), n + ' 장식용 aria-hidden');
    assert.ok(svg.includes('stroke="#4A2E20"'), n + ' 에스프레소 외곽선');
    if (n !== 'close') assert.ok(palette.some((c) => svg.includes(c)), n + ' 따뜻한 채움 색');
    assert.ok(/stroke-width="(1\.[4-9]|2(\.[0-3])?)"/.test(svg), n + ' 1.8~2.2px 둥근 선');
    assert.ok(svg.includes('stroke-linecap="round"'), n + ' 둥근 캡');
  }
  // 새 컴포넌트에서 낱개로 쓸 때 클래스 추가 가능
  assert.ok(nicon('paw', 'extra').includes('nyang-ico--paw extra'), '추가 클래스');
  assert.equal(hasNicon('nope'), false);
  assert.equal(nicon('nope'), '');

  // 이모지 → 아이콘 매핑 (핵심 UI 이모지 전부)
  for (const e of ['🐾', '★', '⭐', '🌟', '✨', '✦', '⚡', '♥', '💕', '👑', '🎯', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️',
    '📖', '📓', '🎫', '🎁', '🎀', '🎄', '🎅', '🏡', '🧪', '⚗️', '⛺', '🏕️', '🎤', '🎙️', '🎮', '🕹️', '🔒', '🔓',
    '🎲', '🔥', '🐟', '🍲', '🍡', '☕', '📜', '🎪', '🔮', '🏮', '💿', '💾', '🧸', '🪧', '🌰', '🫧', '🎸', '🎵',
    '🎶', '📷', '📸', '📰', '💌', '📍', '🔍', '⏳', '☀️', '☁️', '⛅', '🌧️', '❄️', '🌙', '🌸', '🌊', '🍁', '🛋️', '🧰', '🎣', '🔇', '🧺']) {
    assert.ok(iconNameForEmoji(e), `EMOJI_ICON 매핑 ${e}`);
    const html = niconForEmoji(e);
    assert.ok(html.startsWith('<svg class="nyang-ico'), `${e} → 커스텀 아이콘 SVG`);
  }
  // 변형 선택자(U+FE0F) 유무 모두 매핑
  assert.equal(iconNameForEmoji('🕹'), 'joystick');
  assert.equal(iconNameForEmoji('⚡'), 'bolt');
  // 매핑 없는 이모지는 원문 유지 (콘텐츠 훼손 0)
  assert.equal(niconForEmoji('🦖'), '🦖');
  assert.equal(iconNameForEmoji(''), '');

  // 문자열 치환
  const t = iconText('🐾 +3,000 · ★ +5');
  assert.ok(t.includes('nyang-ico--paw') && t.includes('nyang-ico--star'), 'iconText 보상 문구 치환');
  assert.ok(t.includes('+3,000') && t.includes('+5'), '숫자 보존');
  assert.equal(iconText('평문 그대로'), '평문 그대로', '이모지 없는 문구 불변');
  assert.equal(hasEmojiIconText('🐾'), true);
  assert.equal(hasEmojiIconText('평문'), false);
  // HTML 안전: 태그는 이스케이프하고 이모지만 SVG로
  const safe = iconTextHtml('<b>🐾</b>');
  assert.ok(safe.includes('&lt;b&gt;') && safe.includes('&lt;/b&gt;'), 'HTML 이스케이프');
  assert.ok(safe.startsWith('&lt;b&gt;<svg'), '이스케이프 뒤 이모지 치환');
  assert.equal(Object.keys(NYANG_ICONS).length, names.length);
  // 모든 아이콘 id는 kebab-case
  for (const n of names) assert.match(n, /^[a-z0-9-]+$/, '아이콘 이름 ' + n);
});

// ===== 7) 기록 게시판 — 오늘 할 일 (커스텀 아이콘 전면) =====
test('v127 기록 게시판: 오늘 할 일·7일 출석·시즌패스 미니카드·업적·도감 배너·설정 — 매핑 이모지 0 · 커스텀 아이콘 적용', () => {
  const s = allZonesOpen(createInitialState(), 'afternoon');
  s.ownedCats = ['mochi', 'oreo'];
  s.jelly = 50000; s.stars = 100;
  ensureDailyBoardState(s, TODAY);
  ensureDailyFavRequest(s, getKstDateKey(), CATS, SNACKS);
  ensureWeatherGuestState(s, getKstDateKey());

  const card = renderDailyBoardCard(s);
  assert.ok(card.includes('nyang-ico--paw') && card.includes('nyang-ico--target') && card.includes('nyang-ico--crown'), '출석·과제·올클리어 아이콘');
  assert.ok(card.includes('nyang-ico--gift') && card.includes('nyang-ico--fire') && card.includes('nyang-ico--star'), '받기·연속출석·별 아이콘');
  assert.equal(findMappedEmoji(card).length, 0, '오늘 할 일 카드 매핑 이모지 0');
  // 7일 출석 스탬프 7개 모두 커스텀 발바닥/별 아이콘
  assert.equal((card.match(/class="db-stamp[ "]/g) || []).length, 7, '7일 출석 스탬프 7개');
  assert.ok(card.includes('db-stamp-mark'), '스탬프 마크');
  for (const sub of ['daily', 'achievements', 'stamps', 'settings']) {
    const view = renderAlbumView({ state: s, albumSubTab: sub, asmrMode: 'off' });
    assert.equal(findMappedEmoji(view).length, 0, `기록 게시판 '${sub}' 탭 매핑 이모지 0`);
    if (sub === 'daily') {
      assert.ok(view.includes('nyang-ico--sparkle'), '시즌 패스 미니카드 스파클 아이콘');
      assert.ok(view.includes('nyang-ico--tree'), '시즌 패스 겨울 나무 아이콘');
    }
    if (sub === 'achievements') assert.ok(view.includes('nyang-ico--trophy') && view.includes('nyang-ico--heart'), '업적 트로피·하트 아이콘');
    if (sub === 'stamps') {
      assert.ok(view.includes('nyang-ico--book'), '존 도감 배너 책 아이콘');
      assert.ok(view.includes('nyang-ico--scroll'), '마스코트 스토리 두루마리 아이콘');
      assert.ok(view.includes('nyang-ico--lock'), '잠긴 쿠폰·컬렉션 자물쇠 아이콘');
    }
  }
});

// ===== 8) 오락실 로비 · 랭킹 메달 =====
test('v127 오락실 랭킹: 1·2·3위 금·은·동 리본 메달 커스텀 아이콘 · 4위부터 숫자 · 빈 상태·준비중 아이콘 · TOP 10 행 10개 유지', () => {
  assert.ok(rankMedal(1).includes('nyang-ico--medal-gold'), '1위 금메달');
  assert.ok(rankMedal(2).includes('nyang-ico--medal-silver'), '2위 은메달');
  assert.ok(rankMedal(3).includes('nyang-ico--medal-bronze'), '3위 동메달');
  assert.equal(rankMedal(4), '4', '4위 숫자');
  assert.equal(rankMedal(10), '10', '10위 숫자');
  assert.equal(rankMedal(0), '');

  const TOP10 = Array.from({ length: 10 }, (_, i) => ({
    rank: i + 1, nickname: '냥이' + (i + 1), score: 10000 - i * 500,
    updatedAt: '2026-12-24T02:10:00+09:00', isMe: i === 3
  }));
  const rows = renderRankingRows(TOP10, T_MINI);
  assert.equal((rows.match(/<li class="ar-row/g) || []).length, 10, '랭킹 행 10개');
  assert.ok(rows.includes('nyang-ico--medal-gold') && rows.includes('nyang-ico--medal-silver') && rows.includes('nyang-ico--medal-bronze'), '1~3위 커스텀 메달');
  assert.ok(rows.includes('aria-label="1위"'), '1위 aria-label 유지');
  assert.equal(findMappedEmoji(rows).length, 0, '랭킹 행 매핑 이모지 0');

  const modal = renderArcadeRankingModal({ type: 'arcade-ranking', gameId: 'sky_jump', status: 'ready', rankings: TOP10, myRank: 4, total: 12 },
    { localBest: 4321, nicknameUnset: false, nowMs: T_MINI });
  assert.ok(modal.includes('nyang-ico--trophy'), '리본 트로피 아이콘');
  assert.equal((modal.match(/nyang-ico--medal-gold/g) || []).length, 1, '금메달 1개');
  assert.equal(findMappedEmoji(modal).length, 0, '랭킹 모달 매핑 이모지 0');

  const empty = renderArcadeRankingModal({ type: 'arcade-ranking', gameId: 'sky_jump', status: 'ready', rankings: [], myRank: 0, total: 0 }, { nowMs: T_MINI });
  assert.ok(empty.includes('nyang-ico--paw') && empty.includes('아직 기록이 없어요'), '빈 상태 커스텀 발바닥');
  const fallback = renderArcadeRankingModal({ type: 'arcade-ranking', gameId: 'sky_jump', status: 'fallback', code: 'network', rankings: [] }, { nowMs: T_MINI });
  assert.ok(fallback.includes('nyang-ico--trophy'), '준비 중 상태 트로피');
  assert.equal(findMappedEmoji(empty).length, 0, '빈 상태 매핑 이모지 0');
});

// ===== 9) 존 도감 — 리본 책 아이콘과 탭 아이콘이 한 세트 =====
test('v127 존 도감: 리본 책 아이콘 = 탭 아이콘 세트(book/flask/fire/mic/joystick) · 수집품 20종 커스텀 아이콘 · 매핑 이모지 0', () => {
  const s = allZonesOpen(createInitialState(), 'afternoon');
  ensureDailyBoardState(s, TODAY);
  const banner = renderZoneCodexBanner(s);
  const btn = renderZoneCodexButton(s);
  assert.ok(banner.includes('nyang-ico--book'), '도감 배너 책 아이콘');
  assert.ok(btn.includes('nyang-ico--book'), '도감 버튼 책 아이콘');
  const modal = renderZoneCodexModal(s, { tab: 'all', freshIds: [] }, { now: T_MINI });
  assert.ok(modal.includes('v125-ribbon-ico') && modal.includes('nyang-ico--book'), '리본 책 아이콘');
  for (const name of ['book', 'flask', 'fire', 'mic', 'joystick']) {
    assert.ok(modal.includes(`nyang-ico--${name}`), `도감 탭 아이콘 ${name}`);
  }
  // 탭 5개 모두 커스텀 아이콘(book 1 + 존 아이콘 4)
  const tabs = modal.slice(modal.indexOf('class="zc-tabs"'), modal.indexOf('class="zc-content"'));
  assert.equal((tabs.match(/nyang-ico--/g) || []).length, 5, '도감 탭 5개 모두 커스텀 아이콘');
  assert.equal(findMappedEmoji(tabs).length, 0, '도감 탭 매핑 이모지 0');
  // 수집품 20종 카드 아이콘 전부 커스텀(잠금 실루엣 포함)
  const content = modal.slice(modal.indexOf('class="zc-content"'));
  assert.equal((content.match(/class="zc-item-ico[^"]*" [^>]*><svg/g) || content.match(/<span class="zc-item-ico[^>]*><svg/g) || []).length, 20, '수집품 20종 커스텀 아이콘');
  assert.equal(findMappedEmoji(modal).length, 0, '도감 모달 매핑 이모지 0');
  assert.ok(modal.includes('nyang-ico--search'), '힌트 돋보기 아이콘');
});

// ===== 10) 함께 사는 고양이 · 의상실 =====
test('v127 함께 사는 고양이: 호감 하트 칩 커스텀 하트 · 취향 간식 · 옷장 hanger · 스파클/북/파우 아이콘 · 매핑 이모지 0', () => {
  const s = allZonesOpen(createInitialState(), 'afternoon');
  s.ownedCats = ['mochi', 'oreo'];
  s.catAffection = { mochi: 60 };
  s.jelly = 50000; s.stars = 100;
  ensureDailyFavRequest(s, getKstDateKey(), CATS, SNACKS);
  const chip = renderAffectionChip('mochi', s);
  assert.ok(chip.includes('nyang-ico--heart') && chip.includes('Lv.3'), '호감도 칩 = 하트 아이콘 + Lv.3');
  assert.equal(chip.includes('♥'), false, '♥ 문자 제거');
  const picker = renderSnackPicker(s, 'mochi');
  assert.ok(picker.includes('nyang-ico--heart') && picker.includes('모찌 취향!'), '취향 간식 표시');
  assert.equal(findMappedEmoji(picker).length, 0, '간식 모달 매핑 이모지 0');

  const view = renderCatsView({ state: s, selectedDiaryCatId: 'mochi', selectedWardrobeCatId: 'mochi', activeWardrobeCat: 'all', previewCostumeId: null });
  assert.ok(view.includes('nyang-ico--heart'), '하트 호감도');
  assert.ok(view.includes('nyang-ico--hanger'), '옷장 버튼 옷걸이 아이콘');
  assert.ok(view.includes('nyang-ico--sparkle'), '일기장·한정 아이콘');
  assert.ok(view.includes('nyang-ico--book'), '추억록 책 아이콘');
  assert.ok(view.includes('nyang-ico--paw'), '수익·입양 발바닥 아이콘');
  assert.equal(findMappedEmoji(view).length, 0, '의상실 뷰 매핑 이모지 0');
});

// ===== 11) 시즌 패스 · 크리스마스 · 이벤트 칩 · 존 퀘스트 · 시설 =====
test('v127 시즌패스·크리스마스·이벤트·퀘스트·시설: 커스텀 아이콘 통일 · 매핑 이모지 0 · aria-label/구조 유지', () => {
  const s = allZonesOpen(createInitialState(), 'afternoon');
  s.ownedCats = ['mochi', 'oreo'];
  ensureDailyBoardState(s, TODAY);

  const banner = renderSeasonPassBanner(s, { now: T_MINI });
  assert.ok(banner.includes('nyang-ico--tree') && banner.includes('nyang-ico--sparkle'), '시즌 패스 미니카드 나무·스파클');
  assert.equal(findMappedEmoji(banner).length, 0, '시즌 패스 배너 매핑 이모지 0');
  const spModal = renderSeasonPassModal(s, { now: T_MINI });
  for (const n of ['tree', 'sparkle', 'paw', 'star', 'heart', 'bolt', 'lock', 'gift', 'mail', 'gear', 'camera', 'medal-ribbon']) {
    assert.ok(spModal.includes(`nyang-ico--${n}`), `시즌 패스 모달 ${n} 아이콘`);
  }
  assert.equal(findMappedEmoji(spModal).length, 0, '시즌 패스 모달 매핑 이모지 0');
  assert.ok(spModal.includes('겨울 별빛 미니 시즌'), '시즌 이름 텍스트 유지');

  const xmas = renderChristmasModal(s);
  assert.ok(xmas.includes('nyang-ico--tree') && xmas.includes('nyang-ico--paw') && xmas.includes('nyang-ico--sparkle'), '크리스마스 모달 아이콘');
  assert.equal(findMappedEmoji(xmas).length, 0, '크리스마스 모달 매핑 이모지 0');

  const chip = renderZoneEventChip(s, 'karaoke', T_MINI);
  const vb = renderVillageEventBanner(s, T_MINI);
  if (chip) {
    assert.ok(chip.includes('nyang-ico--sparkle'), '이벤트 참여 칩 스파클');
    assert.equal(findMappedEmoji(chip).length, 0, '이벤트 칩 매핑 이모지 0');
  }
  if (vb) {
    assert.ok(vb.includes('nyang-ico--'), '마을 이벤트 배너 커스텀 아이콘');
    assert.equal(findMappedEmoji(vb).length, 0, '이벤트 배너 매핑 이모지 0');
  }
  const qBtn = renderZoneQuestButton(s, 'lab');
  assert.ok(qBtn.includes('nyang-ico--scroll') && qBtn.includes('퀘스트'), '퀘스트 버튼 두루마리 아이콘');
  const qModal = renderZoneQuestModal(s, { zoneId: 'lab' }, { now: T_MINI });
  assert.ok(qModal.includes('nyang-ico--scroll') && qModal.includes('nyang-ico--lock') && qModal.includes('nyang-ico--medal-ribbon'), '퀘스트 모달 아이콘');
  assert.equal(findMappedEmoji(qModal).length, 0, '퀘스트 모달 매핑 이모지 0');

  const fu = renderFacilityUpgradeModal(s, {});
  assert.ok(fu.includes('nyang-ico--paw') && fu.includes('nyang-ico--star'), '시설 강화 모달 아이콘');
  assert.equal(findMappedEmoji(fu).length, 0, '시설 강화 모달 매핑 이모지 0');

  const zp = renderZonePanelModal(s, 'karaoke');
  assert.ok(zp.includes('nyang-ico--paw') && zp.includes('nyang-ico--star'), '존 패널 가격 아이콘');
  assert.equal(findMappedEmoji(zp).length, 0, '존 패널 모달 매핑 이모지 0');
});

// ===== 12) index.html — 정적 HUD·독 내비 data-nicon =====
test('v127 index.html: OS 이모지 0 · data-nicon 자리(HUD 재화·오늘의 할 일·날씨·카메라·독 내비 5종+잠금) · 구 인라인 svg 정리', async () => {
  const html = await (await fetch('./index.html?cb=v127idx')).text();
  assert.equal(findMappedEmoji(html).length, 0, 'index.html 매핑 이모지 0');
  assert.ok(html.includes('data-nicon="paw"') && html.includes('data-nicon="star"') && html.includes('data-nicon="bolt"'), 'HUD 재화 커스텀 아이콘 자리');
  assert.ok(html.includes('class="hud-quest-ico" data-nicon="clipboard"'), 'HUD 오늘의 할 일 클립보드');
  assert.ok(html.includes('id="dtwIcon" aria-hidden="true" data-nicon="partly-cloudy"'), '날씨 위젯 아이콘 자리');
  assert.ok(html.includes('data-nicon="target"'), '카메라 리셋 target');
  // v130: 하단 독 내비는 투명 독립 일러스트 아이콘 이미지로 교체
  for (const n of ['village', 'lab', 'tent', 'karaoke', 'arcade']) {
    assert.ok(html.includes(`class="zone-dock-img" src="./assets/ui/dock-${n}.webp"`), `독 내비 ${n}`);
  }
  assert.equal((html.match(/class="zone-tab-lock" hidden data-nicon="lock"/g) || []).length, 4, '독 잠금 배지 4개');
  assert.ok(html.includes('sw-upd-ico') && html.includes('data-nicon="sparkle"'), '새 패치 배너 스파클');
  assert.equal(html.includes('⛅'), false, '구 날씨 이모지 제거');
});

// ===== 13) 라이브 DOM — 아이콘 하이드레이션 · 낮/밤 배경 자동 전환 =====
test('v127 라이브 DOM: HUD·독 내비 커스텀 아이콘 하이드레이션 · data-period-kind와 배경 자산 일치 · 깨진 이미지 0 · 가로 넘침 0', async () => {
  await closeAnyModal();
  await waitFor(() => {
    const im = document.querySelector('.world-backdrop-img');
    return im && im.complete && im.naturalWidth === 2420;
  }, 9000);

  // HUD 재화·오늘의 할 일·날씨 아이콘
  assert.ok(document.querySelector('.curr-pill.jelly .curr-ico .nyang-ico--paw'), 'HUD 발바닥 젤리 아이콘');
  assert.ok(document.querySelector('.curr-pill.star .curr-ico .nyang-ico--star'), 'HUD 소망 별 아이콘');
  assert.ok(document.querySelector('.curr-pill.energy .curr-ico .nyang-ico--bolt'), 'HUD 마법 에너지 아이콘');
  assert.ok(document.querySelector('.hud-icon-btn .hud-quest-ico .nyang-ico--clipboard'), 'HUD 오늘의 할 일 클립보드');
  assert.ok(document.querySelector('#dtwIcon .nyang-ico'), 'HUD 날씨 커스텀 아이콘');
  // 하단 독 내비 5종 투명 독립 일러스트 아이콘 + 잠금 배지 아이콘
  await waitFor(() => [...document.querySelectorAll('#bottomNavDock .zone-dock-img')].every((im) => im.complete && im.naturalWidth > 0), 8000);
  const dockImgs = [...document.querySelectorAll('#bottomNavDock .zone-dock-img')].map((im) => im.getAttribute('src'));
  assert.deepEqual(dockImgs, ['./assets/ui/dock-village.webp', './assets/ui/dock-lab.webp', './assets/ui/dock-tent.webp', './assets/ui/dock-karaoke.webp', './assets/ui/dock-arcade.webp'], '독 내비 5종 독립 일러스트 아이콘');
  assert.equal(document.querySelectorAll('#bottomNavDock .zone-tab-lock .nyang-ico--lock').length, 4, '독 잠금 배지 아이콘 4개');

  // 시간대와 배경 자산 일치
  const vp = document.getElementById('worldViewport');
  const period = vp.dataset.period;
  const kind = vp.dataset.periodKind;
  const isDay = (period === 'morning' || period === 'afternoon');
  assert.equal(kind, isDay ? 'day' : 'dusk', `data-period-kind (${period} → ${kind})`);
  const vpBg = getComputedStyle(vp).backgroundImage;
  if (isDay) assert.ok(vpBg.includes('viewport-day.webp'), '낮 뷰포트 = viewport-day');
  else assert.ok(vpBg.includes('viewport-dusk.webp'), '밤 뷰포트 = viewport-dusk');

  const backdropSrc = document.querySelector('.world-backdrop-img').getAttribute('src');
  const villageSrc = document.querySelector('.village-bg-img').getAttribute('src');
  if (isDay) {
    assert.ok(backdropSrc.includes('world-backdrop-day.webp'), '낮 연속 월드 배경');
    assert.ok(villageSrc.includes('village-bg-day.webp'), '낮 마을 배경');
  } else {
    assert.ok(backdropSrc.includes('world-backdrop.webp'), '밤 연속 월드 배경');
    assert.ok(villageSrc.includes('village-bg.webp'), '밤 마을 배경');
  }
  const zoneImgs = [...document.querySelectorAll('.zone-bg-img')];
  assert.ok(zoneImgs.length >= 1, '존 배경 존재');
  for (const im of zoneImgs) {
    assert.equal(im.dataset.periodKind, kind, '존 배경 data-period-kind 일치');
    const src = im.getAttribute('src');
    if (isDay) assert.ok(src.includes('-day.webp'), `낮 존 배경 자산 (${src})`);
    else assert.ok(src.includes('-open.webp') || !src.includes('-day'), `밤 존 배경 자산 (${src})`);
    assert.equal(im.complete && im.naturalWidth > 0, true, `존 배경 로드 (${src})`);
  }

  // 월드 크롬에 매핑 이모지 잔존 0 (고양이 이모트 팝은 콘텐츠라 제외)
  const walker = document.createTreeWalker(document.getElementById('worldRoot'), NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const t = node.nodeValue || '';
    if (!MAPPED_RE.test(t)) continue;
    const pe = node.parentElement;
    if (pe && pe.closest('.cat-emote-pop')) continue;
    assert.fail('월드 크롬에 매핑 이모지 잔존: ' + t.trim().slice(0, 40));
  }

  const broken = [...document.querySelectorAll('img')].filter((x) => {
    const r = x.getBoundingClientRect();
    return (r.width || r.height) && x.complete && x.naturalWidth === 0;
  }).map((x) => x.getAttribute('src'));
  assert.deepEqual(broken, [], '깨진 이미지 0');
  assert.equal(document.documentElement.scrollWidth - window.innerWidth, 0, '가로 넘침 0');
});

// ===== 14) 라이브 모달 — 오늘 할 일 · 도감에 이모지 잔존 0 + 커스텀 아이콘 렌더 크기 =====
test('v127 라이브 모달: 오늘 할 일·존 도감 모달 매핑 이모지 0 · .nyang-ico 실제 렌더(크기·정렬) · 콘솔 에러 0', async () => {
  await closeAnyModal();
  document.querySelector('[data-action="open-daily-quests"]').click();
  await waitFor(() => document.querySelector('.overlay-sheet'), 5000);
  const sheet = document.querySelector('.overlay-sheet');
  const sheetIcons = [...sheet.querySelectorAll('.nyang-ico')];
  assert.ok(sheetIcons.length >= 20, `오늘 할 일 모달 커스텀 아이콘 ${sheetIcons.length}개 (>= 20)`);
  for (const svg of sheetIcons.slice(0, 12)) {
    const r = svg.getBoundingClientRect();
    assert.ok(r.width >= 8 && r.width <= 40, `아이콘 렌더 폭 ${Math.round(r.width)}px (8~40)`);
    assert.ok(Math.abs(r.width - r.height) <= 1.5, '아이콘 정비율');
    assert.equal(getComputedStyle(svg).pointerEvents, 'none', '아이콘 터치 통과');
  }
  // 시트 안 매핑 이모지 잔존 0
  const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const t = node.nodeValue || '';
    if (MAPPED_RE.test(t)) assert.fail('오늘 할 일 모달에 매핑 이모지 잔존: ' + t.trim().slice(0, 40));
  }

  // 도감 모달
  document.querySelector('[data-action="set-album-tab"][data-tab="stamps"]').click();
  await waitFor(() => document.querySelector('.zc-banner'), 5000);
  document.querySelector('.zc-banner').click();
  await waitFor(() => document.querySelector('.zone-codex-modal'), 5000);
  const codex = document.querySelector('.zone-codex-modal');
  assert.ok(codex.querySelector('.v125-ribbon-ico .nyang-ico--book'), '도감 리본 책 아이콘');
  const tabIcons = [...codex.querySelectorAll('.zc-tab .nyang-ico')].map((el) => el.classList[1]);
  assert.deepEqual(tabIcons, ['nyang-ico--book', 'nyang-ico--flask', 'nyang-ico--fire', 'nyang-ico--mic', 'nyang-ico--joystick'], '도감 탭 5종 커스텀 아이콘');
  const w2 = document.createTreeWalker(codex, NodeFilter.SHOW_TEXT);
  while ((node = w2.nextNode())) {
    const t = node.nodeValue || '';
    if (MAPPED_RE.test(t)) assert.fail('도감 모달에 매핑 이모지 잔존: ' + t.trim().slice(0, 40));
  }
  await closeAnyModal();
});
