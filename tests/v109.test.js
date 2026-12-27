// 냥이네 마법의 레시피 v109 — 감성·소리·일상 연동 (ASMR 추천/저장 · 취향 간식 · 하트 호감도 · 오늘의 부탁 · 날씨 보너스/손님)
// (브라우저 모듈 하네스 tmp/v107_run_tests.py 로 실행)
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ASMR_MODES, ASMR_STORAGE_KEY, sanitizeAsmrMode, loadAsmrPref, saveAsmrPref, getAsmrModeMeta,
  getAsmrRecommendation,
  WEATHER_BONUS_DEFS, WEATHER_GUESTS, getWeatherBonusKey, getWeatherBonus, getWeatherGuest,
  createDefaultWeatherGuestState, sanitizeWeatherGuest, ensureWeatherGuestState, claimWeatherGuest,
  AFFECTION_MAX_LV, AFFECTION_THRESHOLDS, getAffectionLevel, getAffectionInfo, addAffection,
  getAffectionCpsMultiplier, sanitizeCatAffection,
  FAV_SNACK_EXP_MULT, FAV_SNACK_AFFECTION_MULT, isFavSnack, getSnackRewardForCat, applySnackRewards, getFavLines,
  DAILY_FAV_REWARD, sanitizeDailyFavRequest, pickDailyFavRequest, ensureDailyFavRequest, completeDailyFavRequest
} from '../js/cozyLife.js';
import { CATS, SNACKS, getIncomePerSec } from '../js/data.js';
import { createInitialState, sanitizeLoadedState } from '../js/storage.js';
import { setWeatherSnapshot, clearWeatherSnapshot } from '../js/weatherSky.js';
import { getStarGainMultiplier } from '../js/zoneActivities.js';
import { getKstDateKey } from '../js/limitedShop.js';
import {
  renderAsmrControls, renderSnackPicker, renderDailyFavCard,
  renderWeatherGuideModal, renderAffectionChip
} from '../js/views/cozyView.js';
import { renderWorldDrawer } from '../js/views/worldMapView.js';

test('v109 ASMR: 모드 4종 · 정제 · localStorage 저장/복원', () => {
  assert.deepEqual(ASMR_MODES.map(m => m.id), ['off', 'pot', 'rain', 'sun']);
  assert.equal(sanitizeAsmrMode('rain'), 'rain');
  assert.equal(sanitizeAsmrMode('bogus'), 'off');
  assert.equal(sanitizeAsmrMode(undefined), 'off');
  assert.equal(saveAsmrPref('sun'), 'sun');
  assert.equal(localStorage.getItem(ASMR_STORAGE_KEY), 'sun');
  assert.equal(loadAsmrPref(), 'sun');
  assert.equal(saveAsmrPref('off'), 'off');
  assert.equal(loadAsmrPref(), 'off');
  assert.equal(getAsmrModeMeta('pot').label, '가마솥');
});

test('v109 ASMR 추천: 비→빗소리 · 맑은 낮→햇살 · 밤/눈/흐림→가마솥', () => {
  assert.equal(getAsmrRecommendation({ hasSnapshot: true, liveCond: 'rain', liveMood: 'day' }).mode, 'rain');
  assert.equal(getAsmrRecommendation({ hasSnapshot: true, liveCond: 'rain', liveMood: 'night' }).mode, 'rain');
  assert.equal(getAsmrRecommendation({ hasSnapshot: true, liveCond: 'clear', liveMood: 'day' }).mode, 'sun');
  assert.equal(getAsmrRecommendation({ hasSnapshot: true, liveCond: 'clear', liveMood: 'morning' }).mode, 'sun');
  assert.equal(getAsmrRecommendation({ hasSnapshot: true, liveCond: 'clear', liveMood: 'night' }).mode, 'pot');
  assert.equal(getAsmrRecommendation({ hasSnapshot: true, liveCond: 'snow', liveMood: 'day' }).mode, 'pot');
  assert.equal(getAsmrRecommendation({ hasSnapshot: true, liveCond: 'cloudy', liveMood: 'day' }).mode, 'pot');
  assert.equal(getAsmrRecommendation({ hasSnapshot: false, liveCond: 'clear', liveMood: 'day' }).mode, 'sun');
  assert.equal(getAsmrRecommendation({ hasSnapshot: false, liveCond: 'clear', liveMood: 'night' }).mode, 'pot');
  assert.ok(getAsmrRecommendation({ hasSnapshot: true, liveCond: 'rain', liveMood: 'day' }).message.includes('빗소리'));
});

test('v109 날씨 보너스: 날씨별 배율 (맑음·흐림·밤 수익 +10% · 비 젤리 +15% · 눈 별 +15%)', () => {
  assert.equal(getWeatherBonusKey({}), 'none');
  assert.equal(getWeatherBonusKey({ hasSnapshot: true, liveCond: 'clear', liveMood: 'day' }), 'clear');
  assert.equal(getWeatherBonusKey({ hasSnapshot: true, liveCond: 'rain', liveMood: 'night' }), 'rain');
  assert.equal(getWeatherBonusKey({ hasSnapshot: true, liveCond: 'snow', liveMood: 'day' }), 'snow');
  assert.equal(getWeatherBonusKey({ hasSnapshot: true, liveCond: 'clear', liveMood: 'night' }), 'night');
  assert.equal(getWeatherBonusKey({ hasSnapshot: true, liveCond: 'cloudy', liveMood: 'day' }), 'cloudy');
  assert.equal(getWeatherBonus({}).cpsMult, 1);
  assert.equal(getWeatherBonus({ hasSnapshot: true, liveCond: 'clear', liveMood: 'day' }).cpsMult, 1.1);
  assert.equal(getWeatherBonus({ hasSnapshot: true, liveCond: 'cloudy', liveMood: 'day' }).cpsMult, 1.1);
  assert.equal(getWeatherBonus({ hasSnapshot: true, liveCond: 'clear', liveMood: 'night' }).cpsMult, 1.1);
  assert.equal(getWeatherBonus({ hasSnapshot: true, liveCond: 'rain', liveMood: 'day' }).jellyMult, 1.15);
  assert.equal(getWeatherBonus({ hasSnapshot: true, liveCond: 'rain', liveMood: 'day' }).cpsMult, 1);
  assert.equal(getWeatherBonus({ hasSnapshot: true, liveCond: 'snow', liveMood: 'day' }).starMult, 1.15);
  assert.equal(getWeatherBonus({ hasSnapshot: true, liveCond: 'snow', liveMood: 'day' }).cpsMult, 1);
  assert.equal(Object.keys(WEATHER_BONUS_DEFS).length, 5);
});

test('v109 날씨 보너스 실반영: 맑음 CPS +10% · 눈 별 +15% · 스냅샷 없으면 정확히 ×1', () => {
  clearWeatherSnapshot();
  const s = createInitialState();
  s.ownedCats = ['mochi', 'oreo', 'kong'];
  s.catExp = { mochi: 0, oreo: 0, kong: 0 };
  s.catAffection = {};
  const base = getIncomePerSec(s);
  const baseStar = getStarGainMultiplier(s, 1000);
  assert.equal(baseStar, 1);
  setWeatherSnapshot({ currentSky: '맑음', currentIcon: '☀️', currentTemp: 5 });
  const boosted = getIncomePerSec(s);
  assert.ok(Math.abs(boosted - base * 1.1) <= 0.1, `${base} → ${boosted}`);
  assert.equal(getStarGainMultiplier(s, 1000), baseStar);
  setWeatherSnapshot({ currentSky: '눈', currentIcon: '❄️', currentTemp: -2 });
  assert.ok(Math.abs(getStarGainMultiplier(s, 1000) - baseStar * 1.15) <= 0.001, '눈 → 별 +15%');
  assert.equal(getIncomePerSec(s), base, '눈은 CPS 배율 없음');
  clearWeatherSnapshot();
  assert.equal(getIncomePerSec(s), base);
  assert.equal(getStarGainMultiplier(s, 1000), baseStar);
});

test('v109 하트 호감도: Lv.1~10 임계값 · addAffection 레벨업 · 최고 단계 고정', () => {
  assert.equal(AFFECTION_MAX_LV, 10);
  assert.equal(getAffectionLevel(0), 1);
  assert.equal(getAffectionLevel(19), 1);
  assert.equal(getAffectionLevel(20), 2);
  assert.equal(getAffectionLevel(60), 3);
  assert.equal(getAffectionLevel(1700), 10);
  assert.equal(getAffectionLevel(99999), 10);
  const info = getAffectionInfo(30); // Lv.2 구간 20~60 → 10/40
  assert.equal(info.lv, 2); assert.equal(info.current, 10); assert.equal(info.needed, 40); assert.equal(info.pct, 25);
  assert.equal(getAffectionInfo(99999).max, true);
  const st = { ownedCats: ['mochi'], catAffection: {} };
  const r1 = addAffection(st, 'mochi', 25);
  assert.equal(r1.lv, 2); assert.equal(r1.leveledUp, true); assert.equal(st.catAffection.mochi, 25);
  assert.equal(r1.diff, 1);
  const r2 = addAffection(st, 'mochi', 5000);
  assert.equal(r2.lv, 10); assert.equal(st.catAffection.mochi, AFFECTION_THRESHOLDS[9]);
  const r3 = addAffection(st, 'mochi', 100);
  assert.equal(r3.leveledUp, false); assert.equal(st.catAffection.mochi, AFFECTION_THRESHOLDS[9]);
});

test('v113 하트 호감도 CPS 반영: Lv.1은 ×1 · Lv.2부터 레벨당 +0.15% · getIncomePerSec 실제 반영', () => {
  const s = createInitialState();
  s.ownedCats = ['mochi'];
  s.catAffection = {};
  assert.equal(getAffectionCpsMultiplier(s), 1);
  const base = getIncomePerSec(s);
  s.catAffection = { mochi: 20 }; // Lv.2 → +0.15%
  assert.equal(getAffectionCpsMultiplier(s), 1.0015);
  const boosted = getIncomePerSec(s);
  assert.ok(Math.abs(boosted - base * 1.0015) <= 0.05, `${base} → ${boosted}`);
  s.ownedCats = ['mochi', 'oreo', 'kong'];
  s.catAffection = { mochi: 20, oreo: 60, kong: 1700 }; // +0.15 +0.3 +1.35 = +1.8%
  assert.equal(getAffectionCpsMultiplier(s), 1.018);
  // 보유하지 않은 고양이의 호감도는 CPS 보너스에 포함되지 않는다
  s.catAffection.oreo = 0;
  s.catAffection.cloud = 1700;
  assert.equal(getAffectionCpsMultiplier(s), 1.015);
});

test('v109 취향 간식: favSnack 일치 시 EXP ×1.5 · 호감도 ×2 (일반 대비)', () => {
  assert.equal(FAV_SNACK_EXP_MULT, 1.5);
  assert.equal(FAV_SNACK_AFFECTION_MULT, 2);
  const mochi = CATS.find(c => c.id === 'mochi'); // 좋아하는 간식: 바삭 멸치 붕어빵
  const fish = SNACKS.find(s => s.id === 'snack_fish');
  const milk = SNACKS.find(s => s.id === 'snack_milk');
  assert.equal(fish.name, mochi.favSnack);
  assert.equal(isFavSnack(mochi, fish), true);
  assert.equal(isFavSnack(mochi, milk), false);
  const favR = getSnackRewardForCat(mochi, fish);
  assert.equal(favR.fav, true);
  assert.equal(favR.exp, Math.round(fish.exp * 1.5));
  assert.equal(favR.affection, fish.hearts * 2);
  const normR = getSnackRewardForCat(mochi, milk);
  assert.equal(normR.fav, false);
  assert.equal(normR.exp, milk.exp);
  assert.equal(normR.affection, milk.hearts);
});

test('v109 취향 간식 보너스 정확 적용: 취향 고양이만 보너스, 나머지 보유 고양이는 일반 지급', () => {
  const s = createInitialState();
  s.ownedCats = ['mochi', 'oreo', 'kong']; // mochi: 붕어빵 · oreo: 캣밀크 · kong: 츄르
  s.catExp = { mochi: 0, oreo: 0, kong: 0 };
  s.catAffection = {};
  const fish = SNACKS.find(sn => sn.id === 'snack_fish');
  const res = applySnackRewards(s, fish, CATS);
  assert.deepEqual(res.favCats, ['mochi']);
  assert.equal(s.catExp.mochi, Math.round(fish.exp * 1.5));
  assert.equal(s.catExp.oreo, fish.exp);
  assert.equal(s.catExp.kong, fish.exp);
  assert.equal(s.catAffection.mochi, fish.hearts * 2);
  assert.equal(s.catAffection.oreo, fish.hearts);
  assert.equal(s.catAffection.kong, fish.hearts);
  // 없는 고양이의 취향 간식(예: 복숭아=츄르)에는 아무도 보너스를 못 받는다
  const res2 = applySnackRewards(s, SNACKS.find(sn => sn.id === 'snack_tuna_tart'), CATS);
  assert.deepEqual(res2.favCats, []);
});

test('v109 오늘의 부탁: 보유 고양이 중 날짜 해시로 결정 · 같은 날 고정 · 날짜 바뀌면 리셋', () => {
  const s = createInitialState();
  s.ownedCats = ['mochi', 'oreo'];
  const a = ensureDailyFavRequest(s, '2026-12-25', CATS, SNACKS);
  assert.ok(s.ownedCats.includes(a.catId));
  const cat = CATS.find(c => c.id === a.catId);
  assert.equal(a.snackName, cat.favSnack);
  assert.ok(a.snackId && SNACKS.some(sn => sn.id === a.snackId));
  assert.equal(a.completed, false);
  const b = pickDailyFavRequest('2026-12-25', s.ownedCats, CATS, SNACKS);
  assert.deepEqual(a, b);
  // 한 달 날짜를 돌며 항상 보유 고양이만, 날짜에 따라 고양이가 바뀐다
  const ids = new Set();
  for (let d = 1; d <= 28; d++) {
    const k = `2026-12-${String(d).padStart(2, '0')}`;
    const p = pickDailyFavRequest(k, s.ownedCats, CATS, SNACKS);
    ids.add(p.catId);
    assert.ok(s.ownedCats.includes(p.catId));
  }
  assert.ok(ids.size >= 2, '날짜에 따라 부탁 고양이가 바뀐다');
  const req = s.dailyFavRequest;
  req.completed = true; req.completedAt = 123;
  const rolled = ensureDailyFavRequest(s, '2026-12-26', CATS, SNACKS);
  assert.equal(rolled.dateKey, '2026-12-26');
  assert.equal(rolled.completed, false);
  const p2 = pickDailyFavRequest('2026-12-25', ['mochi'], CATS, SNACKS);
  assert.equal(p2.catId, 'mochi');
  assert.equal(p2.snackName, '바삭 멸치 붕어빵');
});

test('v109 오늘의 부탁 완료: 부탁한 간식만 성공 · 별/젤리/호감도 보상 · 하루 1회 중복 방지', () => {
  const s = createInitialState();
  s.ownedCats = ['mochi', 'oreo'];
  s.jelly = 1000; s.stars = 10; s.catAffection = {};
  const req = ensureDailyFavRequest(s, '2026-12-25', CATS, SNACKS);
  const wrong = SNACKS.find(sn => sn.name !== req.snackName);
  const r0 = completeDailyFavRequest(s, wrong, '2026-12-25', { now: 111 });
  assert.equal(r0.ok, false); assert.equal(r0.reason, 'mismatch');
  const right = SNACKS.find(sn => sn.name === req.snackName);
  const r1 = completeDailyFavRequest(s, right, '2026-12-25', { now: 222, starMult: 1.15, jellyMult: 1.15 });
  assert.equal(r1.ok, true);
  assert.equal(s.stars, 10 + Math.round(DAILY_FAV_REWARD.stars * 1.15));
  assert.equal(s.jelly, 1000 + Math.round(DAILY_FAV_REWARD.jelly * 1.15));
  assert.equal(s.dailyFavRequest.completed, true);
  assert.equal(s.dailyFavRequest.completedAt, 222);
  assert.equal(s.catAffection[req.catId], DAILY_FAV_REWARD.affection);
  const r2 = completeDailyFavRequest(s, right, '2026-12-25', { now: 333 });
  assert.equal(r2.ok, false); assert.equal(r2.reason, 'already');
  const r3 = completeDailyFavRequest(s, right, '2026-12-26', { now: 444 });
  assert.equal(r3.ok, false); assert.equal(r3.reason, 'none');
});

test('v109 날씨 손님: 날씨별 손님 · 1일 1회(중복 방지) · 날짜 바뀌면 새로 · 날씨 보너스 반영', () => {
  const liveRain = { hasSnapshot: true, liveCond: 'rain', liveMood: 'day' };
  assert.equal(getWeatherGuest(liveRain).key, 'rain');
  assert.ok(getWeatherGuest(liveRain).title.includes('우산'));
  assert.equal(getWeatherGuest({ hasSnapshot: true, liveCond: 'snow', liveMood: 'day' }).title, '목도리 손님');
  assert.equal(getWeatherGuest({ hasSnapshot: true, liveCond: 'clear', liveMood: 'day' }).title, '햇살 소풍 손님');
  assert.equal(getWeatherGuest({ hasSnapshot: true, liveCond: 'clear', liveMood: 'night' }).key, 'night');
  const s = createInitialState();
  s.ownedCats = ['mochi', 'cloud']; s.stars = 0; s.jelly = 0; s.hearts = 0; s.catAffection = {};
  const g1 = claimWeatherGuest(s, liveRain, '2026-12-25', 1000, { starMult: 1, jellyMult: 1.15 });
  assert.equal(g1.ok, true); assert.equal(g1.guest.key, 'rain');
  assert.equal(g1.stars, WEATHER_GUESTS.rain.rewards.stars);
  assert.equal(g1.jelly, Math.round(WEATHER_GUESTS.rain.rewards.jelly * 1.15));
  assert.equal(s.weatherGuest.claimed, true);
  assert.equal(s.weatherGuest.weatherKey, 'rain');
  // v113: 날씨 손님의 하트도 호감도로 흡수 (+3) → cloud = 손님 호감도 5 + 하트 3
  assert.equal(s.catAffection.cloud, WEATHER_GUESTS.rain.affection + WEATHER_GUESTS.rain.rewards.hearts);
  assert.equal(s.catAffection.mochi, WEATHER_GUESTS.rain.rewards.hearts);
  assert.equal(s.hearts, 0);
  const g2 = claimWeatherGuest(s, liveRain, '2026-12-25', 2000);
  assert.equal(g2.ok, false); assert.equal(g2.reason, 'already');
  const g3 = claimWeatherGuest(s, { hasSnapshot: true, liveCond: 'snow', liveMood: 'day' }, '2026-12-26', 3000);
  assert.equal(g3.ok, true); assert.equal(g3.guest.key, 'snow');
  assert.equal(sanitizeWeatherGuest({ dateKey: 'bad' }).dateKey, '');
  assert.equal(sanitizeWeatherGuest({ dateKey: '2026-12-25', claimed: true, weatherKey: 'bogus' }).weatherKey, '');
  assert.equal(ensureWeatherGuestState(s, '2026-12-27'), true);
  assert.equal(s.weatherGuest.claimed, false);
  assert.equal(createDefaultWeatherGuestState('2026-12-27').claimed, false);
});

test('v109 저장 마이그레이션: 구세이브에 호감도·오늘의 부탁·날씨 손님 기본값 병합 · 오염 값 정제', () => {
  const base = createInitialState();
  assert.deepEqual(base.catAffection, { mochi: 0 });
  assert.equal(base.dailyFavRequest.completed, false);
  assert.equal(base.weatherGuest.claimed, false);
  const migrated = sanitizeLoadedState({ jelly: 123, ownedCats: ['mochi', 'oreo'] });
  assert.equal(migrated.jelly, 123);
  assert.ok(migrated.catAffection && typeof migrated.catAffection === 'object');
  assert.equal(migrated.dailyFavRequest.dateKey, getKstDateKey());
  assert.ok(migrated.ownedCats.includes(migrated.dailyFavRequest.catId));
  assert.equal(migrated.weatherGuest.dateKey, getKstDateKey());
  assert.equal(migrated.weatherGuest.claimed, false);
  const todayKey = getKstDateKey();
  const dirty = sanitizeLoadedState({
    ownedCats: ['mochi', 'oreo'],
    catAffection: { mochi: 99999, hacker: 50, oreo: -3 },
    weatherGuest: { dateKey: todayKey, claimed: true, weatherKey: 'rain', claimedAt: 77 },
    dailyFavRequest: { dateKey: todayKey, catId: 'ghost', snackId: '', snackName: 'x', completed: true }
  });
  assert.equal(dirty.catAffection.mochi, AFFECTION_THRESHOLDS[9]);
  assert.equal(dirty.catAffection.hacker, undefined);
  assert.equal(dirty.weatherGuest.claimed, true);
  assert.equal(dirty.weatherGuest.weatherKey, 'rain');
  assert.notEqual(dirty.dailyFavRequest.catId, 'ghost');
  assert.equal(dirty.dailyFavRequest.completed, false);
  const san = sanitizeCatAffection({ mochi: 30, ghost: 100 }, new Set(['mochi']));
  assert.deepEqual(san, { mochi: 30 });
  assert.equal(sanitizeDailyFavRequest({ dateKey: '2026-12-25', catId: '', snackName: '' }).catId, '');
});

test('v109 UI 렌더: ASMR 추천 칩 · 간식 ♥ 취향 · 오늘의 부탁 카드 · 날씨 팝업 · 하트 배지', () => {
  clearWeatherSnapshot();
  const s = createInitialState();
  s.ownedCats = ['mochi', 'oreo'];
  s.catAffection = { mochi: 60 }; // Lv.3
  s.jelly = 50000; s.stars = 100;
  ensureDailyFavRequest(s, getKstDateKey(), CATS, SNACKS);
  ensureWeatherGuestState(s, getKstDateKey());

  const asmrHtml = renderAsmrControls('pot', { rec: getAsmrRecommendation({ hasSnapshot: true, liveCond: 'rain', liveMood: 'day' }) });
  for (const mode of ['off', 'pot', 'rain', 'sun']) assert.ok(asmrHtml.includes(`data-mode="${mode}"`), mode);
  assert.ok(asmrHtml.includes('asmr-rec-badge') && asmrHtml.includes('추천'));
  assert.ok(asmrHtml.includes('data-action="set-asmr"'));
  assert.ok(asmrHtml.includes('빗소리'));

  const picker = renderSnackPicker(s, 'mochi');
  assert.ok(picker.includes('snack-cat-chips'));
  assert.ok(picker.includes('data-action="select-snack-cat"'));
  assert.ok(picker.includes('nyang-ico--heart') && picker.includes('모찌 취향!'), '선택 고양이 취향 간식 강조 (v127 커스텀 하트 아이콘)');
  assert.ok(picker.includes('is-fav'));
  assert.ok(picker.includes('scc-aff') && picker.includes('</svg>3</span>'), '호감도 단계 칩 (하트 아이콘 + 단계)');

  const favCard = renderDailyFavCard(s, { dateKey: getKstDateKey() });
  assert.ok(favCard.includes('오늘의 부탁'));
  assert.ok(favCard.includes('data-action="open-fav-request"'));

  const drawer = renderWorldDrawer({ state: s, activeFloor: 'kitchen', showSnacks: true, showDecorPanel: false, previewFurnId: null, snackTargetCatId: 'mochi' });
  assert.ok(drawer.includes('snack-picker') && drawer.includes('nyang-ico--heart') && drawer.includes('모찌 취향!'));

  // v113: 마을 상단 칩 제거 → 날씨 안내 모달 안에 날씨 보너스·날씨 손님·오늘의 부탁이 함께 들어간다
  const modal = renderWeatherGuideModal(s, { asmrMode: 'pot' });
  assert.ok(modal.includes('cozy-fav-mini'), '날씨 안내 모달 안 오늘의 부탁 통합');
  assert.ok(modal.includes('오늘의 부탁'));
  assert.ok(modal.includes('날씨 손님'));
  assert.ok(modal.includes('data-action="open-fav-request"'));
  assert.ok(modal.includes('오늘의 날씨 보너스'));
  assert.ok(modal.includes('data-action="claim-weather-guest"'));
  assert.ok(modal.includes('data-action="set-asmr"'));
  assert.ok(modal.includes('cozy-bonus-grid'));

  const affChip = renderAffectionChip('mochi', s);
  assert.ok(affChip.includes('nyang-ico--heart') && affChip.includes('Lv.3'), '하트 호감도 배지 (커스텀 하트 + Lv.3)');
  const favLines = getFavLines(CATS.find(c => c.id === 'mochi'));
  assert.ok(favLines.ask.includes('바삭 멸치 붕어빵'));
  assert.ok(favLines.thanks.length > 4);
});
