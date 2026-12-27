// v99 존 DLC 1단계 — 4개 존 전용 활동·보상 루프 단위 테스트 (node --test tests/zoneActivities.test.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ZONE_ACTIVITY_INFO, BUFF_DEFS, POTIONS, FISH, CAMP_SNACKS, TROPHIES, GACHA_RARITIES,
  KARAOKE_GRADES, KARAOKE_NOTE_TIMES, KARAOKE_DURATION_MS, LAB_CRAFT_COOLDOWN_MS, POTION_INVENTORY_CAP,
  FISHING_COOLDOWN_MS, FISHING_ENERGY_COST, KARAOKE_COOLDOWN_MS, GACHA_SINGLE_COST, GACHA_FIVE_COST,
  createDefaultZoneDlcState, sanitizeZoneDlcState, ensureZoneDlcState, ensureZoneDlcDaily, pruneExpiredBuffs,
  getActiveBuffs, getZoneDlcIncomeMultiplier, getStarGainMultiplier, formatBuffRemaining, buffValueLabel,
  craftPotion, usePotion, canFish, resolveFishing, cookCampSnack, feedCampSnack,
  karaokeGradeForScore, canKaraoke, finishKaraoke, getGachaDailyView, canPullGacha, pullGacha,
  getZoneActivityChipBadge, renderActiveBuffChips, renderZoneActivityModal
} from '../js/zoneActivities.js';
import { getIncomePerSec } from '../js/data.js';
import { createInitialState, sanitizeLoadedState, exportSaveCode, importSaveCode } from '../js/storage.js';

const NOW = 1798050000000; // 고정 시각 (테스트 결정성)

function freshState(over = {}) {
  const s = createInitialState();
  s.jelly = 50000;
  s.stars = 500;
  s.energy = 60;
  s.hearts = 100;
  s.unlockedZones = ['village', 'lab', 'tent', 'karaoke', 'arcade'];
  s.zoneDlc = createDefaultZoneDlcState();
  return { ...s, ...over };
}

// rng: 항상 주어진 값을 돌려주는 결정적 난수기
const fixedRng = (v) => () => v;

test('존 활동 메타: 4개 존(lab/tent/karaoke/arcade) 모두 정의되고 전용 아이템 ID가 고유하다', () => {
  assert.deepEqual(Object.keys(ZONE_ACTIVITY_INFO), ['lab', 'tent', 'karaoke', 'arcade']);
  assert.equal(POTIONS.length, 3);
  assert.equal(CAMP_SNACKS.length, 3);
  assert.equal(FISH.length, 3);
  assert.equal(TROPHIES.length, 5);
  const ids = new Set();
  for (const item of [...POTIONS, ...CAMP_SNACKS, ...FISH, ...TROPHIES]) {
    assert.ok(!ids.has(item.id), `중복 id ${item.id}`);
    ids.add(item.id);
  }
  for (const t of TROPHIES) assert.ok(t.id.startsWith('trophy_arcade_'), t.id);
  // 확률 합 100%
  const pctSum = Object.values(GACHA_RARITIES).reduce((a, r) => a + r.pct, 0);
  assert.equal(pctSum, 100);
  // 등급 곡선 C < B < A < S
  assert.equal(karaokeGradeForScore(0).grade, 'C');
  assert.equal(karaokeGradeForScore(3).grade, 'C');
  assert.equal(karaokeGradeForScore(4).grade, 'B');
  assert.equal(karaokeGradeForScore(6).grade, 'B');
  assert.equal(karaokeGradeForScore(7).grade, 'A');
  assert.equal(karaokeGradeForScore(8).grade, 'A');
  assert.equal(karaokeGradeForScore(9).grade, 'S');
  assert.equal(karaokeGradeForScore(10).grade, 'S');
  assert.equal(KARAOKE_GRADES[0].buffMult, 1.8);
  assert.equal(KARAOKE_GRADES[3].buffMult, 1.3);
});

test('zoneDlc 정제: 구세이브에 없어도 기본값 병합, 알 수 없는 키·만료 버프는 버린다', () => {
  const base = createDefaultZoneDlcState();
  assert.deepEqual(Object.keys(base).sort(), ['buffs', 'codex', 'cooldowns', 'daily', 'events', 'ingredients', 'inventory', 'quests', 'stats', 'trophies', 'version'].sort());
  const empty = sanitizeZoneDlcState(undefined, NOW);
  assert.deepEqual(empty, base);

  const dirty = {
    buffs: [
      { id: 'lab_gold', mult: 2, endsAt: NOW + 60000 },
      { id: 'lab_gold', mult: 5, endsAt: NOW + 120000 },
      { id: 'hacked_buff', mult: 99, endsAt: NOW + 999999 },
      { id: 'lab_luck', mult: 1.5, endsAt: NOW - 1 }
    ],
    inventory: { potion_gold: 2, camp_marshmallow: 1, evil_item: 99, potion_energy: -3 },
    ingredients: { fish_silver: 4, fish_gold: '2', bad_fish: 7 },
    trophies: { trophy_arcade_pixel_cat: { count: 1, firstAt: NOW - 1000 }, fake_trophy: { count: 3 }, trophy_arcade_golden_claw: 2 },
    cooldowns: { labCraftUntil: NOW + 5000, tentFishUntil: 'abc', karaokeUntil: -50 },
    daily: { dateKey: '2026-12-24', arcadeFreeUsed: true },
    stats: { lab: { crafted: 3, used: 2 }, arcade: { pulls: 9, rarityCounts: { epic: 2 } } }
  };
  const out = sanitizeZoneDlcState(dirty, NOW);
  assert.equal(out.buffs.length, 1, '만료 버프·모르는 버프 제거, 중복 id는 합침');
  assert.equal(out.buffs[0].id, 'lab_gold');
  assert.equal(out.buffs[0].endsAt, NOW + 120000);
  assert.equal(out.buffs[0].mult, 3, 'mult는 최대 3으로 제한');
  assert.deepEqual(out.inventory, { potion_gold: 2, camp_marshmallow: 1 });
  assert.deepEqual(out.ingredients, { fish_silver: 4, fish_gold: 2 });
  assert.deepEqual(out.trophies, {
    trophy_arcade_pixel_cat: { count: 1, firstAt: NOW - 1000 },
    trophy_arcade_golden_claw: { count: 2, firstAt: NOW }
  });
  assert.equal(out.cooldowns.labCraftUntil, NOW + 5000);
  assert.equal(out.cooldowns.tentFishUntil, 0);
  assert.equal(out.cooldowns.karaokeUntil, 0);
  assert.deepEqual(out.daily, { dateKey: '2026-12-24', arcadeFreeUsed: true, karaokeRewarded: 0, gachaPaidPulls: 0 });
  assert.equal(out.stats.lab.crafted, 3);
  assert.equal(out.stats.arcade.pulls, 9);
  assert.equal(out.stats.arcade.rarityCounts.epic, 2);
});

test('세이브 병합: 기존 세이브(zoneDlc 없음)의 재화·고양이·존·배치 좌표가 100% 보존되고 zoneDlc 기본값이 붙는다', () => {
  const old = createInitialState();
  delete old.zoneDlc;
  old.jelly = 12345;
  old.hearts = 77;
  old.ownedCats = ['mochi', 'oreo'];
  old.unlockedZones = ['village', 'lab', 'tent'];
  old.furniturePlacements = { kitchen: { rug: { left: 40, top: 80, scale: 1.1, rotate: 0 } }, study: {}, terrace: {}, lounge: {} };
  const merged = sanitizeLoadedState(old);
  assert.equal(merged.jelly, 12345);
  assert.equal(merged.hearts, 77);
  assert.ok(merged.ownedCats.includes('mochi') && merged.ownedCats.includes('oreo'), '기존 고양이 보존');
  assert.deepEqual(merged.unlockedZones, ['village', 'lab', 'tent']);
  assert.equal(merged.furniturePlacements.kitchen.rug.left, 40);
  assert.ok(merged.zoneDlc);
  assert.deepEqual(merged.zoneDlc.buffs, []);

  // 백업 코드 내보내기/가져오기 왕복
  const code = exportSaveCode(merged);
  const restored = importSaveCode(code);
  assert.ok(restored && restored.zoneDlc);
  assert.equal(restored.jelly >= 12345, true);
});

test('실험실: 조제 → 쿨타임/상한/재화 검사 → 즉시 사용(에너지) · 보관(버프) · 전체 CPS ×2 반영', () => {
  const s = freshState();
  const beforeCps = getIncomePerSec(s);
  const jelly0 = s.jelly, stars0 = s.stars;

  const r1 = craftPotion(s, 'potion_gold', NOW, fixedRng(0.99));
  assert.equal(r1.ok, true);
  assert.equal(s.jelly, jelly0 - 500);
  assert.equal(s.stars, stars0 - 5);
  assert.equal(s.zoneDlc.inventory.potion_gold, 1);
  assert.equal(s.zoneDlc.stats.lab.crafted, 1);

  const cd = craftPotion(s, 'potion_luck', NOW + 1000);
  assert.equal(cd.ok, false);
  assert.equal(cd.reason, 'cooldown');
  assert.ok(cd.remainMs > 0 && cd.remainMs <= LAB_CRAFT_COOLDOWN_MS);

  // 쿨타임이 지나면 다른 물약 조제 가능, 보관 상한 5
  let t = NOW + LAB_CRAFT_COOLDOWN_MS;
  for (let i = 0; i < POTION_INVENTORY_CAP - 1; i++) {
    assert.equal(craftPotion(s, 'potion_gold', t, fixedRng(0.99)).ok, true);
    t += LAB_CRAFT_COOLDOWN_MS;
  }
  assert.equal(s.zoneDlc.inventory.potion_gold, POTION_INVENTORY_CAP);
  const cap = craftPotion(s, 'potion_gold', t, fixedRng(0.99));
  assert.equal(cap.ok, false);
  assert.equal(cap.reason, 'cap');

  // 사용: 황금 젤리 물약 → 10분 전체 수익 ×2
  const use = usePotion(s, 'potion_gold', t);
  assert.equal(use.ok, true);
  assert.equal(s.zoneDlc.inventory.potion_gold, POTION_INVENTORY_CAP - 1);
  assert.equal(getZoneDlcIncomeMultiplier(s, t), 2);
  // v129: getIncomePerSec은 실제 현재 시각으로 버프 만료를 판정하므로, 고정 NOW가 과거가 되면
  // 버프가 만료된 것으로 보여 시간폭탄이 된다 — 만료 시각을 실제 미래로 당겨 검증한다.
  const savedEndsAt = (s.zoneDlc.buffs || []).map(b => b.endsAt);
  for (const b of s.zoneDlc.buffs || []) b.endsAt = Date.now() + 600000;
  assert.ok(Math.abs(getIncomePerSec(s) - beforeCps * 2) <= 0.3, 'CPS ×2 반영');
  (s.zoneDlc.buffs || []).forEach((b, i) => { b.endsAt = savedEndsAt[i]; });
  // 같은 효과가 켜져 있으면 중복 사용 불가
  const again = usePotion(s, 'potion_gold', t);
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'active');
  // 10분 뒤 만료
  assert.equal(getZoneDlcIncomeMultiplier(s, t + 600001), 1);
  assert.equal(pruneExpiredBuffs(s, t + 600001), 1);
  assert.equal(getActiveBuffs(s, t + 600001).length, 0);

  // 에너지 엘릭서: +30 즉시 회복 (최대 에너지 상한)
  s.energy = 20;
  assert.equal(craftPotion(s, 'potion_energy', t + 700000, fixedRng(0.99)).ok, true);
  const e = usePotion(s, 'potion_energy', t + 700000, { maxEnergy: 70 });
  assert.equal(e.ok, true);
  assert.equal(e.energyGained, 30);
  assert.equal(s.energy, 50);
  // 가득 찬 상태에서는 사용 불가
  s.energy = 70;
  s.zoneDlc.inventory.potion_energy = 1;
  const full = usePotion(s, 'potion_energy', t + 800000, { maxEnergy: 70 });
  assert.equal(full.ok, false);
  assert.equal(full.reason, 'energy_full');

  // 행운 별빛 포션: 별 획득 +50%
  s.zoneDlc.inventory.potion_luck = 1;
  assert.equal(usePotion(s, 'potion_luck', t + 900000).ok, true);
  assert.equal(getStarGainMultiplier(s, t + 900000), 1.5);
  // 수익 버프 ×2와 행운 버프를 함께 켜면 곱해진다
  s.zoneDlc.inventory.potion_gold = 1;
  assert.equal(usePotion(s, 'potion_gold', t + 900000).ok, true);
  assert.equal(getZoneDlcIncomeMultiplier(s, t + 900000), 2);
  // 다른 존 버프까지 합산: 응원 버프 +80% → ×2 × 1.8 = 3.6
  finishKaraoke(s, 10, t + 900000);
  // v100/v113: 노래방 S등급 첫 공연에서 도감 3종이 등록돼 +3% CPS가 함께 적용된다 → 2 × 1.8 × 1.03 = 3.708
  assert.equal(getZoneDlcIncomeMultiplier(s, t + 900000), 3.708);
  for (const b of s.zoneDlc.buffs || []) b.endsAt = Date.now() + 600000; // 실제 시각 만료 판정과 맞춤
  assert.ok(Math.abs(getIncomePerSec(s) - beforeCps * 3.708) <= 0.5, 'CPS ×3.708 반영');

  // 재화 부족
  const poor = freshState({ jelly: 10, stars: 0 });
  const lack = craftPotion(poor, 'potion_gold', NOW);
  assert.equal(lack.ok, false);
  assert.equal(lack.reason, 'cost');
  assert.equal(lack.missingJelly, 490);
  assert.equal(lack.missingStars, 5);
});

test('캠핑장: 원탭 낚시(정확도별 확률) → 재료 획득 → 요리 3종 → 냥이에게 주기(하트·별·젤리·기분 버프)', () => {
  const s = freshState();
  const e0 = s.energy;
  // 정확도 1.0, rng 0.0 → 가장 희귀한 황금 잉어
  const gold = resolveFishing(s, 1.0, NOW, fixedRng(0.8));
  assert.equal(gold.ok, true);
  assert.equal(gold.fish.id, 'fish_gold');
  assert.equal(gold.bigBonus, true);
  assert.equal(s.energy, e0 - FISHING_ENERGY_COST);
  assert.equal(s.zoneDlc.ingredients.fish_gold, 1);
  assert.equal(s.zoneDlc.stats.tent.fished, 1);
  // 쿨타임
  const cd = resolveFishing(s, 1.0, NOW + 1000, fixedRng(0.8));
  assert.equal(cd.ok, false);
  assert.equal(cd.reason, 'cooldown');
  // 쿨타임 후 정확도 0 → rng 0.5이면 은빛 붕어 (0.08 이상이라 도감 드롭 없음)
  const silver = resolveFishing(s, 0.0, NOW + FISHING_COOLDOWN_MS, fixedRng(0.5));
  assert.equal(silver.ok, true);
  assert.equal(silver.fish.id, 'fish_silver');
  // 에너지 부족
  s.energy = 0;
  const noE = canFish(s, NOW + FISHING_COOLDOWN_MS * 2);
  assert.equal(noE.ok, false);
  assert.equal(noE.reason, 'energy');
  s.energy = 60;

  // 요리: 마시멜로 꼬치(젤리만) / 호수 생선구이(은빛 붕어 1) / 별빛 스튜(별빛 송어 1 + 황금 잉어 1 + 별 2)
  const t = NOW + FISHING_COOLDOWN_MS * 3;
  const j0 = s.jelly;
  const c1 = cookCampSnack(s, 'camp_marshmallow', t, fixedRng(0.99));
  assert.equal(c1.ok, true);
  assert.equal(s.jelly, j0 - 180);
  assert.equal(s.zoneDlc.inventory.camp_marshmallow, 1);

  const c2 = cookCampSnack(s, 'camp_fishgrill', t, fixedRng(0.99));
  assert.equal(c2.ok, true);
  assert.equal(s.zoneDlc.ingredients.fish_silver || 0, 0);
  assert.equal(s.zoneDlc.inventory.camp_fishgrill, 1);

  // 별빛 스튜는 별빛 송어가 없어 실패
  const noFish = cookCampSnack(s, 'camp_starstew', t, fixedRng(0.99));
  assert.equal(noFish.ok, false);
  assert.equal(noFish.reason, 'cost');
  assert.ok(noFish.missingText.includes('별빛 송어'));
  s.zoneDlc.ingredients.fish_star = 1;
  const c3 = cookCampSnack(s, 'camp_starstew', t, fixedRng(0.99));
  assert.equal(c3.ok, true);
  assert.equal(s.zoneDlc.inventory.camp_starstew, 1);
  assert.equal(s.zoneDlc.stats.tent.cooked, 3);

  // 먹이기: 별·젤리 + 기분 버프 · v113: 하트는 호감도 XP로 흡수
  const h0 = s.hearts, st0 = s.stars, jj0 = s.jelly;
  const aff0 = s.catAffection.mochi || 0;
  const feed = feedCampSnack(s, 'camp_starstew', t);
  assert.equal(feed.ok, true);
  assert.equal(s.hearts, h0);
  assert.equal(s.catAffection.mochi, aff0 + 60 + 4); // 하트 60 + 간식 호감도 +4
  assert.equal(s.stars, st0 + 14);
  assert.equal(s.jelly, jj0 + 2500);
  assert.equal(s.zoneDlc.inventory.camp_starstew, 0);
  assert.equal(s.zoneDlc.stats.tent.fed, 1);
  assert.equal(getZoneDlcIncomeMultiplier(s, t), 1.25);
  assert.equal(formatBuffRemaining(s.zoneDlc.buffs[0].endsAt - t), '10:00');
  // 행운 별빛 포션(+50%)이 켜진 상태에서 먹이면 별 보상도 1.5배
  s.zoneDlc.inventory.camp_marshmallow = 1;
  s.zoneDlc.buffs.push({ id: 'lab_luck', name: '행운 별빛 포션', icon: '✨', kind: 'star', source: 'lab', mult: 1.5, endsAt: t + 600000, appliedAt: t });
  const st1 = s.stars;
  const feed2 = feedCampSnack(s, 'camp_marshmallow', t);
  assert.equal(feed2.ok, true);
  assert.equal(feed2.starsGained, 3); // 2 × 1.5 = 3
  assert.equal(s.stars, st1 + 3);
  // 보유 간식 없으면 불가
  assert.equal(feedCampSnack(s, 'camp_marshmallow', t).reason, 'empty');
});

test('노래방: 리듬 점수 → C/B/A/S 등급 보상 + 등급별 응원 버프(10분) + 쿨타임', () => {
  const s = freshState();
  const j0 = s.jelly, st0 = s.stars;
  const c = finishKaraoke(s, 10, NOW); // S등급
  assert.equal(c.ok, true);
  assert.equal(c.grade.grade, 'S');
  assert.equal(s.jelly, j0 + 1200);
  assert.equal(s.stars, st0 + 22);
  assert.equal(c.buffMult, 1.8);
  // v100/v113: S등급 공연으로 노래방 도감 3종(마이크·티켓·리본)이 모여 +3% CPS가 함께 적용된다 → 1.8 × 1.03 = 1.854
  assert.equal(getZoneDlcIncomeMultiplier(s, NOW), 1.854);
  assert.equal(s.zoneDlc.stats.karaoke.performances, 1);
  assert.equal(s.zoneDlc.stats.karaoke.bestScore, 10);
  assert.equal(s.zoneDlc.stats.karaoke.bestGrade, 'S');
  // 쿨타임 중 재공연 불가
  assert.equal(finishKaraoke(s, 10, NOW + 5000).reason, 'cooldown');
  // 하위 등급은 기존 응원 버프 수치(+80%)를 낮추지 않는다
  const c2 = finishKaraoke(s, 1, NOW + KARAOKE_COOLDOWN_MS); // C등급
  assert.equal(c2.grade.grade, 'C');
  assert.equal(s.zoneDlc.stats.karaoke.bestScore, 10);
  assert.equal(getZoneDlcIncomeMultiplier(s, NOW + KARAOKE_COOLDOWN_MS), 1.854);
  // 10분 뒤 만료 (도감 +3% 영구 보너스만 남는다)
  assert.equal(getZoneDlcIncomeMultiplier(s, NOW + KARAOKE_COOLDOWN_MS + 600001), 1.03);
  // 행운 별빛 포션과 함께면 별 +50%
  s.zoneDlc.buffs.push({ id: 'lab_luck', name: '행운 별빛 포션', icon: '✨', kind: 'star', source: 'lab', mult: 1.5, endsAt: NOW + 9999999, appliedAt: NOW });
  const c3 = finishKaraoke(s, 7, NOW + KARAOKE_COOLDOWN_MS * 2); // A등급 ★14
  assert.equal(c3.grade.grade, 'A');
  assert.equal(c3.starsGained, 21);
  assert.equal(c3.buffMult, 1.55);
  assert.equal(KARAOKE_NOTE_TIMES.length * 2, 10);
  assert.ok(KARAOKE_DURATION_MS >= 5000 && KARAOKE_DURATION_MS <= 10000);
  assert.equal(canKaraoke(s, NOW + KARAOKE_COOLDOWN_MS * 4).ok, true);
  assert.equal(buffValueLabel({ kind: 'cps', mult: 1.3 }), '수익 +30%');
  assert.equal(buffValueLabel({ kind: 'cps', mult: 2 }), '수익 ×2');
  assert.equal(buffValueLabel({ kind: 'star', mult: 1.5 }), '별 +50%');
});

test('게임존 뽑기: 일일 무료 1회 · 1회/5회 할인 · 5회 레어 이상 보장 · 기념품 고유 ID 저장 · 확률', () => {
  const s = freshState({ jelly: 100000 });
  const day1 = NOW;
  // 무료 1회
  const free1 = pullGacha(s, 1, { free: true, now: day1, rng: fixedRng(0.1), maxEnergy: 70 });
  assert.equal(free1.ok, true);
  assert.equal(free1.free, true);
  assert.equal(free1.results.length, 1);
  assert.ok(s.jelly >= 100000, '무료 뽑기는 젤리를 쓰지 않는다 (보상으로 늘 수 있음)');
  assert.equal(getGachaDailyView(s, day1).freeUsed, true);
  const free2 = pullGacha(s, 1, { free: true, now: day1, rng: fixedRng(0.1), maxEnergy: 70 });
  assert.equal(free2.ok, false);
  assert.equal(free2.reason, 'daily');
  // 다음 KST 날짜가 되면 다시 무료
  assert.equal(ensureZoneDlcDaily(s, day1 + 24 * 3600 * 1000), true);
  assert.equal(getGachaDailyView(s, day1 + 24 * 3600 * 1000).freeUsed, false);
  ensureZoneDlcDaily(s, day1);

  // 1회 유료: 1,000 젤리
  const j0 = s.jelly;
  const p1 = pullGacha(s, 1, { now: day1, rng: fixedRng(0.99), maxEnergy: 70 }); // 0.99*100=99 → 전설
  assert.equal(p1.ok, true);
  assert.equal(p1.cost, GACHA_SINGLE_COST);
  assert.equal(p1.results[0].rarity, 'legend');
  assert.equal(s.jelly, j0 - GACHA_SINGLE_COST);
  const trophyIds = p1.results[0].type === 'trophy' ? [p1.results[0].itemId] : [];
  assert.equal(trophyIds.length, 1, '전설은 게임존 한정 기념품');
  assert.ok(TROPHIES.some(t => t.id === trophyIds[0]));
  assert.ok(s.zoneDlc.trophies[trophyIds[0]] && s.zoneDlc.trophies[trophyIds[0]].count === 1);

  // 5회 연속: 4,500 젤리(10% 할인) + 최소 레어 1개 보장 (모든 rng가 일반(0.01)이어도)
  const j1 = s.jelly;
  const p5 = pullGacha(s, 5, { now: day1, rng: fixedRng(0.01), maxEnergy: 70 });
  assert.equal(p5.ok, true);
  assert.equal(p5.results.length, 5);
  assert.equal(p5.cost, GACHA_FIVE_COST);
  assert.ok(s.jelly <= j1 - GACHA_FIVE_COST + 8000, '5회 비용 차감 (보상으로 일부 회수 가능)');
  assert.ok(p5.results.some(r => r.rarity !== 'common'), '5회 연속은 레어 이상 1개 보장');
  assert.equal(p5.results.filter(r => r.rarity !== 'common').length >= 1, true);
  assert.equal(s.zoneDlc.stats.arcade.paidPulls, 6);
  assert.equal(s.zoneDlc.stats.arcade.pulls, 7);

  // 전설을 모두 모으면 완성 보너스
  for (const t of TROPHIES) s.zoneDlc.trophies[t.id] = { count: 1, firstAt: day1 };
  const comp = pullGacha(s, 1, { now: day1, rng: fixedRng(0.99), maxEnergy: 70 });
  assert.equal(comp.results[0].type, 'trophyComp');
  assert.ok(comp.results[0].desc.includes('5,000'));
  // 전설 5종은 서로 다른 고유 ID
  assert.equal(new Set(TROPHIES.map(t => t.id)).size, TROPHIES.length);

  // 젤리 부족
  const poor = freshState({ jelly: 100 });
  const lack = canPullGacha(poor, 5, { now: day1 });
  assert.equal(lack.ok, false);
  assert.equal(lack.missingJelly, GACHA_FIVE_COST - 100);
  assert.equal(canPullGacha(poor, 1, { now: day1 }).missingJelly, GACHA_SINGLE_COST - 100);

  // 뽑기로 실험실 물약·캠핑 간식이 보관함에 들어간다 (에픽 rng=0.95*100=95 → roll<0.45? 그대로 사용)
  const box = freshState({ jelly: 100000 });
  // rng를 순서대로 소비: 등급은 에픽(0.75→75, 55<75<=85), 아이템 선택 0.0 → 첫 물약
  const seq = [0.9, 0.0];
  let k = 0;
  const seqRng = () => seq[Math.min(seq.length - 1, k++)];
  const epic = pullGacha(box, 1, { now: day1, rng: seqRng, maxEnergy: 70 });
  assert.equal(epic.results[0].rarity, 'epic');
  assert.equal(epic.results[0].type, 'potion');
  assert.equal(box.zoneDlc.inventory[epic.results[0].itemId], 1);
});

test('월드·모달 렌더: 존 활동 배지·활성 버프 칩·모달 4종이 상태를 반영하고 mask/will-change를 쓰지 않는다', () => {
  const s = freshState();
  // v113: renderZoneActivityChip 제거 — 활동 진입은 존 간판 메뉴(활동/스토리/시설 3타일)와 배지로 안내
  for (const zoneId of ['lab', 'tent', 'karaoke', 'arcade']) {
    const badge = getZoneActivityChipBadge(s, zoneId, NOW);
    assert.ok(badge.text.length > 0);
  }
  assert.equal(getZoneActivityChipBadge(s, 'arcade', NOW).text, '무료 1회');
  assert.equal(renderActiveBuffChips(s, NOW), '');

  // 버프를 켜면 버프 칩에 남은 시간이 포함된다
  s.zoneDlc.inventory.potion_gold = 1;
  assert.equal(usePotion(s, 'potion_gold', NOW).ok, true);
  const chipsHtml = renderActiveBuffChips(s, NOW);
  assert.ok(chipsHtml.includes('wm-buff-chips'), 'buff chips wrap');
  assert.ok(chipsHtml.includes('황금 젤리 물약'), 'buff name');
  assert.ok(chipsHtml.includes('data-buff-ends="' + (NOW + 600000) + '"'));
  assert.ok(chipsHtml.includes('10:00'), 'buff time');

  // 모달 4종 렌더
  for (const zoneId of ['lab', 'tent', 'karaoke', 'arcade']) {
    const html = renderZoneActivityModal(s, { type: 'zone-activity', zoneId }, {}, { now: NOW, maxEnergy: 70 });
    assert.ok(html.includes('zone-activity-modal'), zoneId + ' modal');
    assert.ok(html.includes('data-modal-backdrop="true"'), zoneId + ' backdrop');
    assert.ok(html.includes('data-action="close-modal"'), zoneId + ' close');
    assert.ok(!html.includes('mask-image'), zoneId + ' mask-image');
    assert.ok(!html.includes('will-change'), zoneId + ' will-change');
  }
  const karaokePerf = renderZoneActivityModal(s, { zoneId: 'karaoke' }, {
    karaoke: { startAt: NOW, notes: KARAOKE_NOTE_TIMES.map(() => ({ hit: false, miss: false, judge: '' })), score: 0, combo: 0, maxCombo: 0 }
  }, { now: NOW });
  assert.ok(karaokePerf.includes('za-karaoke-playhead'), 'karaoke playhead');
  assert.equal((karaokePerf.match(/za-k-note/g) || []).length, KARAOKE_NOTE_TIMES.length, 'karaoke notes count');
  // karaoke 안내 문단(.za-note)과 노트(.za-k-note) 클래스가 겹치지 않는다
  assert.ok(!karaokePerf.includes('class="za-note '), 'class collision');

  const arcadeResult = renderZoneActivityModal(s, { zoneId: 'arcade' }, {
    gacha: { free: false, count: 5, hasLegend: true, results: [
      { rarity: 'legend', rarityKey: 'legend', rarityLabel: '전설', rarityColor: '#C98A12', rarityBg: '#FFF4D6', icon: '🏆', name: '픽셀 고양이 트로피', desc: '게임존 한정' }
    ] }
  }, { now: NOW });
  assert.ok(arcadeResult.includes('za-gacha-card'), 'gacha card');
  assert.ok(arcadeResult.includes('전설 등장'), 'legend flash');
});
