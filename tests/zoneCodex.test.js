// v100 존 DLC 2단계 — 존 한정 수집품 & 도감 영구 보너스 단위 테스트 (node --test tests/zoneCodex.test.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  CODEX_TOTAL, CODEX_ZONE_ORDER, ZONE_CODEX_ZONES, CODEX_GRADES, CODEX_MILESTONES,
  ZONE_CODEX_ITEMS, LAB_RESEARCH_DROPS, CAMP_FISH_DROP, CAMP_COOK_DROP,
  createDefaultCodexState, sanitizeCodexState, ensureCodexState,
  getCodexItem, getCodexItems, isCodexDiscovered, getZoneCodexEntry,
  recordCodexItem, recordCodexItems, getCodexUnseenIds, markCodexSeen, getCodexButtonBadge,
  getZoneCodexZoneSummary, getZoneCodexBonuses, getZoneCodexSummary,
  getZoneCodexIncomeMultiplier, getZoneCodexStarMultiplier,
  rollLabResearchDrop, rollChanceDrop, formatCodexDate,
  renderZoneCodexButton, renderZoneCodexBanner, renderZoneCodexModal
} from '../js/zoneCodex.js';
import {
  createDefaultZoneDlcState, sanitizeZoneDlcState, ensureZoneDlcState,
  craftPotion, resolveFishing, cookCampSnack, finishKaraoke, pullGacha,
  getZoneDlcIncomeMultiplier, getStarGainMultiplier, applyBuff, BUFF_DEFS,
  TROPHIES, POTIONS, FISH, LAB_CRAFT_COOLDOWN_MS, FISHING_COOLDOWN_MS, KARAOKE_COOLDOWN_MS
} from '../js/zoneActivities.js';
import { getIncomePerSec } from '../js/data.js';
import { createInitialState, sanitizeLoadedState } from '../js/storage.js';

const NOW = 1798050000000;
const fixedRng = (v) => () => v;
const seqRng = (arr) => {
  let i = 0;
  return () => arr[Math.min(arr.length - 1, i++)];
};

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

function discoverZone(s, zoneId, count = 5, now = NOW) {
  const items = getCodexItems(zoneId).slice(0, count);
  for (const it of items) recordCodexItem(s, it.id, now);
  return items;
}

test('존 한정 수집품 구성: 총 20종 · 존당 5종 · 고유 ID · 지정 수집품 모두 포함', () => {
  assert.equal(CODEX_TOTAL, 20);
  assert.equal(ZONE_CODEX_ITEMS.length, 20);
  assert.deepEqual(CODEX_ZONE_ORDER, ['lab', 'tent', 'karaoke', 'arcade']);
  assert.deepEqual(ZONE_CODEX_ZONES.map(z => z.id), ['all', 'lab', 'tent', 'karaoke', 'arcade']);
  for (let i = 0; i < CODEX_ZONE_ORDER.length; i++) {
    const zid = CODEX_ZONE_ORDER[i];
    const items = getCodexItems(zid);
    assert.equal(items.length, 5, `${zid} 5종`);
    assert.equal(getCodexItems('all').length, 20);
  }
  const ids = ZONE_CODEX_ITEMS.map(i => i.id);
  assert.equal(new Set(ids).size, 20, 'ID 고유');
  const required = [
    'potion_gold', 'potion_energy', 'potion_luck', 'lab_crystal_flask', 'lab_star_notebook',
    'fish_silver', 'fish_star', 'fish_gold', 'camp_golden_lantern', 'camp_pinecone_badge',
    'karaoke_mic_silver', 'karaoke_ticket_gold', 'karaoke_ribbon_s', 'karaoke_vinyl_moon', 'karaoke_crown_idol',
    'trophy_arcade_pixel_cat', 'trophy_arcade_golden_claw', 'trophy_arcade_neon_open', 'trophy_arcade_retro_cart', 'trophy_arcade_lucky_paw'
  ];
  for (const id of required) {
    const it = getCodexItem(id);
    assert.ok(it, `필수 수집품 ${id}`);
    assert.ok(it.name && it.icon && it.desc && it.hint, `${id} 메타`);
    assert.ok(CODEX_GRADES[it.grade], `${id} 등급`);
    assert.ok(CODEX_ZONE_ORDER.includes(it.zoneId), `${id} 존`);
  }
  // 기존 v99 활동 아이템 ID와 그대로 연결된다
  for (const p of POTIONS) assert.ok(getCodexItem(p.id), `물약 ${p.id}`);
  for (const f of FISH) assert.ok(getCodexItem(f.id), `물고기 ${f.id}`);
  assert.deepEqual(TROPHIES.map(t => t.id).sort(), getCodexItems('arcade').map(t => t.id).sort());
  // 마일스톤 수치(v113 밸런스): 3종 +3% CPS / 5종 +5% CPS + 별 +5%
  assert.equal(CODEX_MILESTONES.three.cpsPct, 3);
  assert.equal(CODEX_MILESTONES.five.cpsPct, 5);
  assert.equal(CODEX_MILESTONES.five.starPct, 5);
  // 발견 확률 상수
  assert.equal(LAB_RESEARCH_DROPS.length, 2);
  assert.equal(CAMP_FISH_DROP.id, 'camp_pinecone_badge');
  assert.equal(CAMP_COOK_DROP.id, 'camp_golden_lantern');
  assert.equal(rollLabResearchDrop(fixedRng(0.05)), 'lab_crystal_flask');
  assert.equal(rollLabResearchDrop(fixedRng(0.15)), 'lab_star_notebook');
  assert.equal(rollLabResearchDrop(fixedRng(0.99)), null);
  assert.equal(rollChanceDrop(CAMP_FISH_DROP, fixedRng(0.05)), 'camp_pinecone_badge');
  assert.equal(rollChanceDrop(CAMP_FISH_DROP, fixedRng(0.5)), null);
});

test('codex 상태 정제: 구세이브(codex 없음) 자동 병합 · 잘못된 키 제거 · v1 zoneDlc 데이터 100% 보존', () => {
  assert.deepEqual(createDefaultCodexState(), { discovered: {}, unseen: [] });
  assert.deepEqual(sanitizeCodexState(undefined, NOW), { discovered: {}, unseen: [] });

  const dirty = {
    discovered: {
      potion_gold: { count: 2, firstAt: NOW - 1000 },
      fish_silver: 3,
      unknown_item: { count: 5 },
      potion_luck: { count: -1 },
      potion_energy: { count: '2', firstAt: 'bad' }
    },
    unseen: ['potion_gold', 'potion_gold', 'unknown_item', 'fish_gold']
  };
  const out = sanitizeCodexState(dirty, NOW);
  assert.deepEqual(out.discovered, {
    potion_gold: { count: 2, firstAt: NOW - 1000 },
    fish_silver: { count: 3, firstAt: NOW },
    potion_energy: { count: 2, firstAt: NOW }
  });
  // unseen은 실제로 발견된 항목만 남긴다 (fish_gold는 discovered에 없으므로 제외)
  assert.deepEqual(out.unseen, ['potion_gold']);

  // v99(v1) 세이브: codex 필드가 없어도 기존 데이터는 그대로 보존되고 codex 기본값이 붙는다
  const v1 = {
    version: 1,
    buffs: [],
    inventory: { potion_gold: 2, camp_marshmallow: 1 },
    ingredients: { fish_silver: 4 },
    trophies: { trophy_arcade_pixel_cat: { count: 1, firstAt: NOW - 500 } },
    stats: { lab: { crafted: 3, used: 2 }, tent: { fished: 1, cooked: 1, fed: 0 }, karaoke: { performances: 2, bestScore: 7, bestGrade: 'A' }, arcade: { pulls: 4 } },
    cooldowns: { labCraftUntil: 0, tentFishUntil: 0, karaokeUntil: 0 },
    daily: { dateKey: '2026-12-24', arcadeFreeUsed: true }
  };
  const merged = sanitizeZoneDlcState(v1, NOW);
  assert.equal(merged.version, 4);
  assert.deepEqual(merged.inventory, { potion_gold: 2, camp_marshmallow: 1 });
  assert.deepEqual(merged.ingredients, { fish_silver: 4 });
  assert.deepEqual(merged.trophies, { trophy_arcade_pixel_cat: { count: 1, firstAt: NOW - 500 } });
  assert.equal(merged.stats.lab.crafted, 3);
  assert.equal(merged.stats.karaoke.bestGrade, 'A');
  assert.equal(merged.stats.karaoke.sGrades, 0);
  assert.deepEqual(merged.codex, { discovered: {}, unseen: [] });
  assert.deepEqual(merged.daily, { dateKey: '2026-12-24', arcadeFreeUsed: true, karaokeRewarded: 0, gachaPaidPulls: 0 });

  // 전체 세이브 병합: 기존 재화·고양이·존이 보존되고 zoneDlc.codex가 붙는다
  const old = createInitialState();
  delete old.zoneDlc;
  old.jelly = 7777;
  old.ownedCats = ['mochi', 'oreo'];
  const loaded = sanitizeLoadedState(old);
  assert.equal(loaded.jelly, 7777);
  assert.ok(loaded.zoneDlc && loaded.zoneDlc.codex);
  assert.deepEqual(loaded.zoneDlc.codex, { discovered: {}, unseen: [] });
  assert.equal(ensureZoneDlcState(loaded).codex !== undefined, true);
});

test('수집품 기록: 최초 발견 isNew·unseen NEW 추가, 반복 발견은 누적 횟수만 증가(첫 획득일 유지)', () => {
  const s = freshState();
  assert.equal(isCodexDiscovered(s, 'potion_gold'), false);
  assert.equal(getZoneCodexEntry(s, 'potion_gold'), null);

  const r1 = recordCodexItem(s, 'potion_gold', NOW);
  assert.equal(r1.ok, true);
  assert.equal(r1.isNew, true);
  assert.equal(r1.item.id, 'potion_gold');
  assert.equal(r1.count, 1);
  assert.equal(r1.firstAt, NOW);
  assert.equal(s.zoneDlc.codex.discovered.potion_gold.count, 1);
  assert.deepEqual(s.zoneDlc.codex.unseen, ['potion_gold']);
  assert.equal(isCodexDiscovered(s, 'potion_gold'), true);

  const r2 = recordCodexItem(s, 'potion_gold', NOW + 5000);
  assert.equal(r2.isNew, false);
  assert.equal(r2.count, 2);
  assert.equal(r2.firstAt, NOW, '첫 획득일 유지');
  assert.deepEqual(s.zoneDlc.codex.unseen, ['potion_gold'], 'unseen 중복 없음');
  assert.deepEqual(getZoneCodexEntry(s, 'potion_gold'), { count: 2, firstAt: NOW });

  // 모르는 id는 기록하지 않는다
  assert.equal(recordCodexItem(s, 'not_an_item', NOW).ok, false);

  // 여러 항목 일괄 기록 → 새로 발견된 항목만 newItems
  const batch = recordCodexItems(s, ['potion_gold', 'fish_silver', 'fish_gold'], NOW + 6000);
  assert.equal(batch.newItems.length, 2);
  assert.deepEqual(batch.newItems.map(i => i.id), ['fish_silver', 'fish_gold']);

  // NEW 배지 → 도감 열람(markCodexSeen)으로 해제
  assert.equal(getCodexButtonBadge(s).hasNew, true);
  assert.equal(getCodexButtonBadge(s).unseenCount, 3);
  assert.deepEqual(getCodexUnseenIds(s), ['potion_gold', 'fish_silver', 'fish_gold']);
  assert.equal(markCodexSeen(s), 3);
  assert.equal(getCodexButtonBadge(s).hasNew, false);
  assert.deepEqual(s.zoneDlc.codex.unseen, []);
});

test('v113 영구 도감 보너스: 존 3종 +3% CPS · 5종 +5% CPS/별+5% · 4개 존 올클리어 = CPS +32% · 별 +20%', () => {
  const s = freshState();
  const baseCps = getIncomePerSec(s);
  assert.equal(getZoneCodexIncomeMultiplier(s), 1);
  assert.equal(getZoneCodexStarMultiplier(s), 1);
  assert.equal(getZoneCodexSummary(s).found, 0);
  assert.equal(getZoneCodexSummary(s).allCleared, false);

  // 실험실 2종 → 보너스 없음
  discoverZone(s, 'lab', 2);
  assert.equal(getZoneCodexBonuses(s).cpsPct, 0);
  assert.equal(getZoneCodexIncomeMultiplier(s), 1);

  // 실험실 3종 → +3% CPS
  recordCodexItem(s, getCodexItems('lab')[2].id, NOW);
  let b = getZoneCodexBonuses(s);
  assert.equal(b.cpsPct, 3);
  assert.equal(b.starPct, 0);
  assert.equal(b.cpsMult, 1.03);
  assert.equal(getZoneCodexZoneSummary(s, 'lab').threeDone, true);
  assert.equal(getZoneCodexZoneSummary(s, 'lab').allDone, false);
  assert.ok(Math.abs(getIncomePerSec(s) - baseCps * 1.03) <= 0.1, 'CPS +3% 실제 반영');
  // 다른 존은 아직 0
  assert.equal(getZoneCodexZoneSummary(s, 'tent').cpsPct, 0);

  // 실험실 5종 올클리어 → +3% +5% = +8% CPS, 별 +5%
  discoverZone(s, 'lab', 5);
  b = getZoneCodexBonuses(s);
  assert.equal(b.cpsPct, 8);
  assert.equal(b.starPct, 5);
  assert.equal(b.cpsMult, 1.08);
  assert.equal(b.starMult, 1.05);
  assert.equal(getZoneCodexStarMultiplier(s), 1.05);
  assert.ok(Math.abs(getIncomePerSec(s) - baseCps * 1.08) <= 0.15, 'CPS +8% 실제 반영');
  // 행운 별빛 포션(+50%)과 곱: 1.5 × 1.05 = 1.575
  applyBuff(s, BUFF_DEFS.lab_luck, 1.5, NOW);
  assert.equal(getStarGainMultiplier(s, NOW), 1.575);

  // 4개 존 3종씩만 → CPS +12%
  const s3 = freshState();
  for (const zid of CODEX_ZONE_ORDER) discoverZone(s3, zid, 3);
  b = getZoneCodexBonuses(s3);
  assert.equal(b.cpsPct, 12);
  assert.equal(b.starPct, 0);
  assert.equal(b.threeZoneCount, 4);
  assert.equal(b.clearedZoneCount, 0);

  // 4개 존 모두 5종 올클리어 → CPS +32% (3종 12% + 5종 20%), 별 +20%
  const sAll = freshState();
  for (const zid of CODEX_ZONE_ORDER) discoverZone(sAll, zid, 5);
  b = getZoneCodexBonuses(sAll);
  assert.equal(b.cpsPct, 32);
  assert.equal(b.starPct, 20);
  assert.equal(b.cpsMult, 1.32);
  assert.equal(b.starMult, 1.2);
  assert.equal(b.clearedZoneCount, 4);
  assert.equal(b.found, 20);
  const baseAll = getIncomePerSec(freshState());
  assert.ok(Math.abs(getIncomePerSec(sAll) - baseAll * 1.32) <= 0.3, 'CPS +32% 실제 반영');
  // 도감 별 보너스 + 버프 +50% = 1.5 × 1.2 = 1.8
  applyBuff(sAll, BUFF_DEFS.lab_luck, 1.5, NOW);
  assert.equal(getStarGainMultiplier(sAll, NOW), 1.8);
  // 도감 CPS 보너스 + 버프 ×2 = 2 × 1.32 = 2.64
  applyBuff(sAll, BUFF_DEFS.lab_gold, 2, Date.now()); // v129: 실제 시각 기준 만료 판정과 맞춤(시간폭탄 방지)
  assert.equal(getZoneDlcIncomeMultiplier(sAll, Date.now()), 2.64);
  assert.ok(Math.abs(getIncomePerSec(sAll) - baseAll * 2.64) <= 0.5, 'CPS ×2.64 실제 반영');

  // v101/v102 연계용 순수 요약
  const sum = getZoneCodexSummary(sAll);
  assert.equal(sum.total, 20);
  assert.equal(sum.found, 20);
  assert.equal(sum.pct, 100);
  assert.equal(sum.allCleared, true);
  assert.equal(sum.clearedZoneCount, 4);
  assert.equal(sum.threeZoneCount, 4);
  assert.equal(sum.foundIds.length, 20);
  assert.deepEqual(sum.bonuses, { cpsPct: 32, starPct: 20, cpsMult: 1.32, starMult: 1.2 });
  assert.equal(sum.zones.lab.found, 5);
  assert.equal(sum.zones.lab.allDone, true);
  assert.equal(sum.unseenCount, 20);
  markCodexSeen(sAll);
  assert.equal(getZoneCodexSummary(sAll).unseenCount, 0);
});

test('활동 연동 발견: 실험실 조제(물약+희귀 연구 수집품) · 캠핑 낚시/요리 · 노래방 등급/누적 · 게임존 기념품', () => {
  // 🧪 실험실: 물약 조제 시 물약 기록 + rng에 따른 연구 수집품 희귀 발견
  const lab = freshState();
  const c1 = craftPotion(lab, 'potion_gold', NOW, fixedRng(0.05)); // 0.05 < 0.12 → 무지개 결정 플라스크
  assert.equal(c1.ok, true);
  assert.equal(c1.codexDrop.id, 'lab_crystal_flask');
  assert.deepEqual(c1.newCodex.map(i => i.id), ['potion_gold', 'lab_crystal_flask']);
  assert.equal(lab.zoneDlc.codex.discovered.potion_gold.count, 1);
  assert.equal(lab.zoneDlc.codex.discovered.lab_crystal_flask.count, 1);

  const c2 = craftPotion(lab, 'potion_luck', NOW + LAB_CRAFT_COOLDOWN_MS, fixedRng(0.15)); // 0.12~0.20 → 별빛 연구 수첩
  assert.equal(c2.ok, true);
  assert.equal(c2.codexDrop.id, 'lab_star_notebook');
  assert.deepEqual(c2.newCodex.map(i => i.id), ['potion_luck', 'lab_star_notebook']);

  const c3 = craftPotion(lab, 'potion_energy', NOW + LAB_CRAFT_COOLDOWN_MS * 2, fixedRng(0.99)); // 드롭 없음
  assert.equal(c3.ok, true);
  assert.equal(c3.codexDrop, null);
  assert.deepEqual(c3.newCodex.map(i => i.id), ['potion_energy']);
  // 실험실 5종 올클리어 → CPS +8%, 별 +5% (v113)
  assert.equal(getZoneCodexBonuses(lab).zones.lab.allDone, true);
  assert.equal(getZoneCodexBonuses(lab).cpsPct, 8);
  // 같은 물약 반복 조제 시 누적 횟수 증가
  const c4 = craftPotion(lab, 'potion_energy', NOW + LAB_CRAFT_COOLDOWN_MS * 3, fixedRng(0.99));
  assert.equal(c4.ok, true);
  assert.deepEqual(c4.newCodex, []);
  assert.equal(lab.zoneDlc.codex.discovered.potion_energy.count, 2);

  // 🔥 캠핑장: 낚시 → 물고기 자동 기록 + rng 낮으면 솔방울 배지 / 요리 → rng 낮으면 황금 랜턴
  const camp = freshState();
  const f1 = resolveFishing(camp, 1.0, NOW, seqRng([0.8, 0.05])); // 황금 잉어 + 솔방울 배지
  assert.equal(f1.ok, true);
  assert.equal(f1.fish.id, 'fish_gold');
  assert.equal(f1.codexDrop.id, 'camp_pinecone_badge');
  assert.deepEqual(f1.newCodex.map(i => i.id), ['fish_gold', 'camp_pinecone_badge']);
  const f2 = resolveFishing(camp, 0.5, NOW + FISHING_COOLDOWN_MS, seqRng([0.0, 0.5])); // 은빛 붕어, 드롭 없음
  assert.equal(f2.ok, true);
  assert.equal(f2.fish.id, 'fish_silver');
  assert.equal(f2.codexDrop, null);
  assert.deepEqual(f2.newCodex.map(i => i.id), ['fish_silver']);
  const cook = cookCampSnack(camp, 'camp_marshmallow', NOW + FISHING_COOLDOWN_MS, fixedRng(0.1)); // 0.1 < 0.15 → 랜턴
  assert.equal(cook.ok, true);
  assert.equal(cook.codexDrop.id, 'camp_golden_lantern');
  assert.deepEqual(cook.newCodex.map(i => i.id), ['camp_golden_lantern']);
  // tent 4종(황금 잉어·은빛 붕어·솔방울 배지·황금 랜턴) → 3종 달성 +5% CPS (별빛 송어만 남아 5종 미완)
  assert.equal(getZoneCodexZoneSummary(camp, 'tent').found, 4);
  assert.equal(getZoneCodexZoneSummary(camp, 'tent').allDone, false);
  assert.equal(getZoneCodexBonuses(camp).zones.tent.threeDone, true);

  // 🎤 노래방: S등급 → 마이크·티켓·리본 3종(3종 달성 +5%), 누적 5회 → 달빛 LP, S 3회 → 왕관
  const kar = freshState();
  const k1 = finishKaraoke(kar, 10, NOW);
  assert.equal(k1.ok, true);
  assert.equal(k1.grade.grade, 'S');
  assert.deepEqual(k1.newCodex.map(i => i.id).sort(), ['karaoke_mic_silver', 'karaoke_ribbon_s', 'karaoke_ticket_gold'].sort());
  assert.equal(kar.zoneDlc.stats.karaoke.sGrades, 1);
  assert.equal(getZoneCodexZoneSummary(kar, 'karaoke').threeDone, true);
  // 2회차: C등급 → 새 항목 없음
  const k2 = finishKaraoke(kar, 1, NOW + KARAOKE_COOLDOWN_MS);
  assert.equal(k2.grade.grade, 'C');
  assert.deepEqual(k2.newCodex, []);
  // 3회차: A등급 → 이미 가진 티켓 누적 증가
  const k3 = finishKaraoke(kar, 7, NOW + KARAOKE_COOLDOWN_MS * 2);
  assert.equal(k3.grade.grade, 'A');
  assert.deepEqual(k3.newCodex, []);
  assert.equal(kar.zoneDlc.codex.discovered.karaoke_ticket_gold.count, 2);
  // 4회차: B → 5회차: S (누적 5회 → 달빛 LP, S 3회 아님(sGrades=2))
  const k4 = finishKaraoke(kar, 5, NOW + KARAOKE_COOLDOWN_MS * 3);
  assert.equal(k4.grade.grade, 'B');
  assert.deepEqual(k4.newCodex, []);
  const k5 = finishKaraoke(kar, 10, NOW + KARAOKE_COOLDOWN_MS * 4);
  assert.equal(k5.grade.grade, 'S');
  assert.deepEqual(k5.newCodex.map(i => i.id), ['karaoke_vinyl_moon']);
  assert.equal(kar.zoneDlc.stats.karaoke.sGrades, 2);
  assert.equal(getZoneCodexZoneSummary(kar, 'karaoke').found, 4);
  // 6회차: S → S등급 누적 3회 → 전설 아이돌 왕관 → 노래방 5종 올클리어
  const k6 = finishKaraoke(kar, 10, NOW + KARAOKE_COOLDOWN_MS * 5);
  assert.equal(k6.grade.grade, 'S');
  assert.deepEqual(k6.newCodex.map(i => i.id), ['karaoke_crown_idol']);
  assert.equal(getZoneCodexZoneSummary(kar, 'karaoke').allDone, true);
  assert.equal(getZoneCodexBonuses(kar).zones.karaoke.cpsPct, 8);
  assert.equal(getZoneCodexBonuses(kar).zones.karaoke.starPct, 5);

  // 🕹️ 게임존: 뽑기 전설 기념품 → codex 게임존에 자동 등록
  const arc = freshState({ jelly: 100000 });
  const g = pullGacha(arc, 1, { now: NOW, rng: fixedRng(0.99), maxEnergy: 70 });
  assert.equal(g.ok, true);
  assert.equal(g.results[0].rarity, 'legend');
  assert.equal(g.results[0].type, 'trophy');
  assert.equal(g.newCodex.length, 1);
  assert.equal(g.newCodex[0].id, g.results[0].itemId);
  assert.equal(arc.zoneDlc.codex.discovered[g.results[0].itemId].count, 1);
  assert.equal(arc.zoneDlc.trophies[g.results[0].itemId].count, 1);
  assert.equal(getZoneCodexZoneSummary(arc, 'arcade').found, 1);
});

test('존 도감 렌더: 버튼 NEW 배지 · 모달 5개 탭 · 미발견 실루엣/힌트 · 발견 카드 · 영구 보너스 숫자 · mask/will-change 없음', () => {
  const s = freshState();
  // NEW 배지 없음, 진행도 0/20
  const btn0 = renderZoneCodexButton(s);
  assert.ok(btn0.includes('data-action="open-zone-codex"'));
  assert.ok(btn0.includes('0/20'));
  assert.ok(!btn0.includes('za-codex-new'));
  const banner0 = renderZoneCodexBanner(s);
  assert.ok(banner0.includes('data-action="open-zone-codex"'));
  assert.ok(banner0.includes('0 / 20'));
  assert.ok(banner0.includes('전체 수익 +3%'));

  // 전 구간 미발견 모달: 탭 5개 + 힌트 + 실루엣
  const emptyModal = renderZoneCodexModal(s, { tab: 'all' }, { now: NOW });
  assert.ok(emptyModal.includes('zone-codex-modal'));
  assert.ok(emptyModal.includes('data-modal-backdrop="true"'));
  assert.ok(emptyModal.includes('data-action="close-modal"'));
  for (const z of ZONE_CODEX_ZONES) {
    assert.ok(emptyModal.includes(`data-action="zone-codex-tab" data-tab="${z.id}"`), `${z.id} 탭`);
  }
  assert.equal((emptyModal.match(/data-codex-item="/g) || []).length, 20, '20종 카드');
  assert.equal((emptyModal.match(/is-locked/g) || []).length >= 20, true, '미발견 실루엣');
  assert.ok(emptyModal.includes('is-silhouette'));
  assert.ok(emptyModal.includes('물약 조제 시 희귀 발견'), '힌트 표시');
  assert.ok(emptyModal.includes('0 / 20'));
  assert.ok(emptyModal.includes('+0%'));
  assert.ok(emptyModal.includes('아직 적용 중인 보너스가 없어요'));
  assert.ok(!emptyModal.includes('mask-image'));
  assert.ok(!emptyModal.includes('will-change'));

  // 발견 상태: 실험실 5종(+8%/+5%) + 캠핑장 3종(+3%) → 합계 +11% CPS · 별 +5% (v113)
  discoverZone(s, 'lab', 5, NOW - 86400000 * 3);
  recordCodexItem(s, 'fish_gold', NOW - 86400000);
  discoverZone(s, 'tent', 3, NOW);
  // NEW 배지 표시
  const btn1 = renderZoneCodexButton(s);
  assert.ok(btn1.includes('za-codex-new'), 'NEW 배지');
  assert.ok(btn1.includes('8/20'));
  const banner1 = renderZoneCodexBanner(s);
  assert.ok(banner1.includes('za-codex-new'));
  assert.ok(banner1.includes('전체 수익 +11%'));
  assert.ok(banner1.includes('별 획득 +5%'));

  const freshIds = getCodexUnseenIds(s);
  assert.equal(freshIds.length, 8);
  const modal = renderZoneCodexModal(s, { tab: 'all', freshIds }, { now: NOW });
  assert.ok(modal.includes('8 / 20'));
  assert.ok(modal.includes('40%'));
  assert.ok(modal.includes('전체 수익') && modal.includes('+11%'));
  assert.ok(modal.includes('별 획득') && modal.includes('+5%'));
  assert.ok(modal.includes('전체 수익 ×1.11'));
  assert.ok(modal.includes('별 획득 ×1.05'));
  assert.ok(modal.includes('3종 달성 존 <strong>2/4</strong>'));
  assert.ok(modal.includes('5종 올클리어 존 <strong>1/4</strong>'));
  // 발견 카드 정보: 이름·등급·첫 획득일·누적 횟수·NEW 칩
  assert.ok(modal.includes('무지개 결정 플라스크'));
  assert.ok(modal.includes('첫 획득 2026-12-21'));
  assert.ok(modal.includes('누적 ×2'), '황금 잉어 누적 2회');
  assert.ok(modal.includes('zc-new-chip'));
  // 실험실 탭만 보기
  const labModal = renderZoneCodexModal(s, { tab: 'lab' }, { now: NOW });
  assert.ok(labModal.includes('실험실 수집품'));
  assert.ok(!labModal.includes('캠핑장 수집품'));
  assert.equal((labModal.match(/data-codex-item="/g) || []).length, 5);
  assert.ok(labModal.includes('올클리어'));
  // 캠핑장 탭: 3종 달성, 미발견 2종은 힌트
  const tentModal = renderZoneCodexModal(s, { tab: 'tent' }, { now: NOW });
  assert.ok(tentModal.includes('3종 달성'));
  assert.ok(tentModal.includes('모닥불 요리 완성 시 가끔 발견'));
  assert.ok(tentModal.includes('호수 낚시 중 아주 가끔 발견'));
  assert.ok(!labModal.includes('mask-image') && !tentModal.includes('will-change'));
  assert.equal(formatCodexDate(NOW).length, 10);

  // 새 codex 인스턴스 기본값 helper: ensureCodexState가 zoneDlc 없는 상태도 안전하게 만든다
  const bare = {};
  ensureCodexState(bare);
  assert.deepEqual(bare.zoneDlc.codex, { discovered: {}, unseen: [] });
});
