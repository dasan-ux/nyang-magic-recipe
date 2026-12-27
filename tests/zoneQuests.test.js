// v102 존 DLC 4단계 — 마스코트 스토리·전용 퀘스트 단위 테스트 (node --test tests/zoneQuests.test.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ZONE_QUEST_ORDER, ZONE_QUEST_TOTAL, ZONE_QUEST_MASCOTS, ZONE_QUEST_TITLES,
  ZONE_QUEST_CHAINS, ZONE_QUEST_TITLE_CPS_PCT,
  getZoneQuest, getZoneQuestsByZone, getZoneQuestIds, getZoneTitleId,
  createDefaultZoneQuestsState, sanitizeZoneQuestsState, ensureZoneQuestsState,
  getQuestPartView, getQuestProgress, getQuestStatus,
  getZoneQuestZoneSummary, getZoneQuestsSummary, getZoneQuestReadyCount, syncZoneQuestReady,
  claimZoneQuest, describeQuestRewards,
  renderZoneQuestButton, renderZoneQuestMascotBadge, renderZoneQuestBanner, renderZoneQuestModal
} from '../js/zoneQuests.js';
import {
  createDefaultZoneDlcState, sanitizeZoneDlcState, ensureZoneDlcState,
  getZoneDlcIncomeMultiplier, getStarGainMultiplier, applyBuff,
  BUFF_DEFS, craftPotion, renderZoneActivityModal,
  ZONE_QUEST_IDS, ZONE_QUEST_TITLE_IDS
} from '../js/zoneActivities.js';
import { getCodexItems, getZoneCodexSummary } from '../js/zoneCodex.js';
import { createInitialState, sanitizeLoadedState } from '../js/storage.js';
import { getIncomePerSec } from '../js/data.js';

const NOW = 1798050000000;

function doesNotMatch(str, re, msg) {
  assert.ok(!new RegExp(re).test(String(str)), msg || `expected no match: ${re}`);
}

function freshState(unlocked = ['village', 'lab', 'tent', 'karaoke', 'arcade']) {
  const s = createInitialState();
  s.jelly = 50000;
  s.stars = 500;
  s.energy = 30;
  s.hearts = 100;
  s.unlockedZones = unlocked.slice();
  s.zoneDlc = createDefaultZoneDlcState();
  return s;
}

function discover(state, ids, now = NOW) {
  const z = ensureZoneDlcState(state);
  for (const id of ids) {
    z.codex.discovered[id] = { count: 1, firstAt: now };
  }
}

function fillEvents(state, zoneId, count = 1) {
  ensureZoneDlcState(state);
  state.zoneDlc.events.byZone[zoneId] = count;
  state.zoneDlc.events.historyCount = ZONE_QUEST_ORDER.reduce((a, z) => a + (state.zoneDlc.events.byZone[z] || 0), 0);
}

function prepareZone(state, zoneId) {
  const z = ensureZoneDlcState(state);
  if (zoneId === 'lab') {
    z.stats.lab.crafted = 5;
    discover(state, ['potion_energy', 'potion_gold', 'potion_luck']);
    fillEvents(state, 'lab', 1);
  } else if (zoneId === 'tent') {
    z.stats.tent.fished = 3;
    z.stats.tent.cooked = 2;
    z.stats.tent.fed = 1;
    discover(state, ['fish_star', 'camp_pinecone_badge', 'camp_golden_lantern']);
    fillEvents(state, 'tent', 1);
  } else if (zoneId === 'karaoke') {
    z.stats.karaoke.performances = 3;
    z.stats.karaoke.bestScore = 7;
    z.stats.karaoke.bestGrade = 'A';
    discover(state, ['karaoke_mic_silver', 'karaoke_ticket_gold', 'karaoke_vinyl_moon']);
    fillEvents(state, 'karaoke', 1);
  } else if (zoneId === 'arcade') {
    z.stats.arcade.pulls = 5;
    discover(state, ['trophy_arcade_pixel_cat', 'trophy_arcade_golden_claw']);
    fillEvents(state, 'arcade', 1);
  }
  return state;
}

test('퀘스트 체인 구성: 4마스코트 × 3화 = 12개 · 고유 ID · 지정 제목·보상·칭호', () => {
  assert.deepEqual(ZONE_QUEST_ORDER, ['lab', 'tent', 'karaoke', 'arcade']);
  assert.equal(ZONE_QUEST_TOTAL, 12);
  assert.equal(ZONE_QUEST_IDS.length, 12);
  assert.equal(ZONE_QUEST_TITLE_IDS.length, 4);
  assert.equal(ZONE_QUEST_TITLE_CPS_PCT, 3); // v113: 칭호당 +3%

  const ids = [];
  for (const zid of ZONE_QUEST_ORDER) {
    const meta = ZONE_QUEST_MASCOTS[zid];
    assert.ok(meta && meta.name && meta.mark && meta.avatar.startsWith('assets/zones/cats/cat-'), `${zid} 마스코트`);
    assert.ok(meta.greeting && meta.readyLine && meta.allClearLine, `${zid} 대사`);
    const chain = ZONE_QUEST_CHAINS[zid];
    assert.equal(chain.length, 3, `${zid} 3화`);
    assert.deepEqual(chain.map(q => q.episode), [1, 2, 3]);
    for (const q of chain) {
      ids.push(q.id);
      assert.equal(q.zoneId, zid);
      assert.ok(q.title && q.line && q.readyLine && q.doneLine && q.story, `${q.id} 스토리 텍스트`);
      assert.ok(Array.isArray(q.parts) && q.parts.length >= 1, `${q.id} 조건`);
      assert.ok(Array.isArray(describeQuestRewards(q)) && describeQuestRewards(q).length >= 1, `${q.id} 보상 문구`);
      assert.equal(getZoneQuest(q.id).title, q.title);
    }
    assert.equal(chain[2].rewards.title, getZoneTitleId(zid));
  }
  assert.equal(new Set(ids).size, 12, '고유 ID');
  assert.deepEqual(ids.sort(), ZONE_QUEST_IDS.slice().sort());
  assert.deepEqual(Object.keys(ZONE_QUEST_TITLES).sort(), ZONE_QUEST_TITLE_IDS.slice().sort());
  assert.equal(ZONE_QUEST_TITLES.lab_master.name, '수석 연금술사');
  assert.equal(ZONE_QUEST_TITLES.tent_master.name, '별빛 캠프장지기');
  assert.equal(ZONE_QUEST_TITLES.karaoke_master.name, '냥냥 슈퍼스타');
  assert.equal(ZONE_QUEST_TITLES.arcade_master.name, '레트로 챔피언');
  for (const t of Object.values(ZONE_QUEST_TITLES)) assert.equal(t.cpsPct, 3);

  // 지정 보상 값
  const q = (zid, i) => ZONE_QUEST_CHAINS[zid][i];
  assert.deepEqual(q('lab', 0).rewards, { stars: 25, jelly: 1200, energy: 10 });
  assert.deepEqual(q('lab', 1).rewards, { stars: 45, items: [{ kind: 'potion', id: 'potion_gold', count: 1 }] });
  assert.deepEqual(q('lab', 2).rewards, { stars: 100, jelly: 5000, title: 'lab_master' });
  assert.deepEqual(q('tent', 0).rewards, { stars: 25, items: [{ kind: 'fish', id: 'fish_silver', count: 1 }] });
  assert.deepEqual(q('tent', 1).rewards, { stars: 45, items: [{ kind: 'snack', id: 'camp_marshmallow', count: 2 }] });
  assert.deepEqual(q('tent', 2).rewards, { stars: 100, jelly: 5000, title: 'tent_master' });
  assert.deepEqual(q('karaoke', 0).rewards, { stars: 25, jelly: 1200 });
  assert.deepEqual(q('karaoke', 1).rewards, { stars: 45, items: [{ kind: 'potion', id: 'potion_luck', count: 1 }] });
  assert.deepEqual(q('karaoke', 2).rewards, { stars: 100, jelly: 5000, title: 'karaoke_master' });
  assert.deepEqual(q('arcade', 0).rewards, { stars: 25, jelly: 1500 });
  assert.deepEqual(q('arcade', 1).rewards, { stars: 45, ticket: 'gacha_free' });
  assert.deepEqual(q('arcade', 2).rewards, { stars: 100, jelly: 5000, title: 'arcade_master' });

  // 3화 조건: 도감 N종 + 존 깜짝 이벤트 1회
  const codexPart = (zid) => q(zid, 2).parts.find(p => p.kind === 'zone_codex');
  const eventPart = (zid) => q(zid, 2).parts.find(p => p.kind === 'zone_event');
  assert.equal(codexPart('tent').target, 3);
  assert.equal(codexPart('karaoke').target, 3);
  assert.equal(codexPart('arcade').target, 2);
  for (const zid of ZONE_QUEST_ORDER) {
    assert.equal(eventPart(zid).zoneId, zid);
    assert.equal(eventPart(zid).target, 1);
  }
  // 🧪 실험실 3화는 도감이 아니라 '물약 5회 + 실험실 이벤트 1회'
  assert.equal(codexPart('lab'), undefined);
  assert.equal(q('lab', 2).parts.find(p => p.kind === 'lab_crafted').target, 5);
});

test('zoneDlc v4 확장: 구세이브(v1~v3)에 quests 기본값 병합 · 기존 데이터 100% 보존', () => {
  const base = createDefaultZoneDlcState();
  assert.equal(base.version, 4);
  assert.deepEqual(base.quests, createDefaultZoneQuestsState());
  assert.deepEqual(Object.keys(base.quests).sort(), ['claimed', 'titles', 'unseenReady']);
  assert.deepEqual(base.quests, { claimed: {}, titles: [], unseenReady: [] });

  const empty = sanitizeZoneDlcState(undefined, NOW);
  assert.deepEqual(empty, base);

  // v101(v3) 세이브: quests가 없어도 기존 데이터가 그대로 보존되고 quests 기본값이 붙는다
  const v3 = {
    version: 3,
    buffs: [],
    inventory: { potion_gold: 2 },
    ingredients: { fish_gold: 1 },
    trophies: { trophy_arcade_pixel_cat: { count: 1, firstAt: NOW - 1000 } },
    codex: { discovered: { potion_gold: { count: 2, firstAt: NOW - 500 } }, unseen: ['potion_gold'] },
    events: { active: null, nextSpawnAt: 0, historyCount: 2, byZone: { lab: 1, tent: 1, karaoke: 0, arcade: 0 }, lastZoneId: 'tent' },
    stats: {
      lab: { crafted: 4, used: 1 }, tent: { fished: 2, cooked: 1, fed: 1 },
      karaoke: { performances: 2, bestScore: 7, bestGrade: 'A', sGrades: 0 },
      arcade: { pulls: 4, paidPulls: 3, freePulls: 1, legendCount: 1, rarityCounts: { common: 1, rare: 1, epic: 1, legend: 1 } }
    },
    cooldowns: { labCraftUntil: 0, tentFishUntil: 0, karaokeUntil: 0 },
    daily: { dateKey: '2026-12-24', arcadeFreeUsed: true }
  };
  const merged = sanitizeZoneDlcState(v3, NOW);
  assert.equal(merged.version, 4);
  assert.deepEqual(merged.quests, createDefaultZoneQuestsState());
  assert.deepEqual(merged.inventory, { potion_gold: 2 });
  assert.deepEqual(merged.ingredients, { fish_gold: 1 });
  assert.equal(merged.codex.discovered.potion_gold.count, 2);
  assert.equal(merged.events.historyCount, 2);
  assert.equal(merged.events.byZone.tent, 1);
  assert.equal(merged.stats.lab.crafted, 4);
  assert.equal(merged.stats.karaoke.bestGrade, 'A');
  assert.equal(merged.stats.arcade.pulls, 4);
  assert.equal(merged.daily.arcadeFreeUsed, true);

  // v1 세이브(많은 필드 없음)도 안전하게 병합
  const v1 = { version: 1, buffs: [], inventory: {}, ingredients: {}, trophies: {}, stats: { lab: { crafted: 1, used: 0 } } };
  const merged1 = sanitizeZoneDlcState(v1, NOW);
  assert.equal(merged1.version, 4);
  assert.deepEqual(merged1.quests, createDefaultZoneQuestsState());
  assert.equal(merged1.stats.lab.crafted, 1);

  // ensureZoneDlcState: quests 필드가 망가져도 기본 골격으로 복구
  const broken = freshState();
  broken.zoneDlc.quests = null;
  const ensured = ensureZoneDlcState(broken);
  assert.equal(broken.zoneDlc.version, 4);
  assert.deepEqual(ensured.quests, createDefaultZoneQuestsState());
});

test('퀘스트 상태 정제: 화이트리스트 — 모르는 퀘스트·칭호 제거, 3화 수령 시 칭호 보정', () => {
  const raw = {
    claimed: { lab_1: NOW - 5000, hacked_quest: NOW - 100, lab_3: NOW - 1000, arcade_3: NOW - 3000 },
    titles: ['lab_master', 'hacked_title', 'lab_master', 'tent_master'],
    unseenReady: ['lab_1', 'lab_2', 'nope', 'lab_2', 'arcade_3']
  };
  const out = sanitizeZoneQuestsState(raw, NOW);
  assert.deepEqual(Object.keys(out.claimed).sort(), ['arcade_3', 'lab_1', 'lab_3']);
  assert.equal(out.claimed.lab_1, NOW - 5000);
  assert.equal(out.claimed.hacked_quest, undefined);
  assert.ok(out.titles.includes('lab_master'));
  assert.ok(out.titles.includes('tent_master'));
  assert.ok(out.titles.includes('arcade_master'), '3화 수령 기록으로 칭호 자동 보정');
  assert.ok(!out.titles.includes('hacked_title'));
  assert.equal(out.titles.length, new Set(out.titles).size, '중복 제거');
  // 이미 수령한 퀘스트는 unseenReady에서 빠지고, 미수령 lab_2만 남는다
  assert.deepEqual(out.unseenReady, ['lab_2']);

  // sanitizeZoneDlcState를 통해서도 같은 정제가 적용된다
  const merged = sanitizeZoneDlcState({ version: 3, quests: raw }, NOW);
  assert.deepEqual(merged.quests, out);

  // 잘못된 타입·음수 시각은 버린다
  const dirty = sanitizeZoneQuestsState({ claimed: { lab_1: -5, lab_2: 'abc' }, titles: 'nope', unseenReady: 'x' }, NOW);
  assert.deepEqual(dirty, createDefaultZoneQuestsState());
});

test('진행도 측정: v99 활동 stats · v100 도감 · v101 깜짝 이벤트 누적치를 그대로 연결', () => {
  const s = freshState();
  // 아무 기록이 없으면 0/1 · 0/3 · 0/6
  assert.deepEqual(getQuestProgress(s, 'lab_1').parts[0].count, 0);
  assert.equal(getQuestProgress(s, 'lab_1').done, false);
  assert.equal(getQuestProgress(s, 'lab_2').total, 3);
  assert.equal(getQuestProgress(s, 'lab_3').total, 6);
  assert.equal(getQuestProgress(s, 'lab_3').parts.length, 2);

  // 🧪 실험실: 물약 5회 + 도감 3종 + 이벤트 1회
  prepareZone(s, 'lab');
  assert.equal(getQuestProgress(s, 'lab_1').done, true);
  assert.equal(getQuestProgress(s, 'lab_2').progress, 3);
  assert.equal(getQuestProgress(s, 'lab_2').done, true);
  const lp = getQuestProgress(s, 'lab_3');
  assert.equal(lp.progress, 6);
  assert.equal(lp.done, true);
  assert.equal(lp.pct, 100);

  // 🔥 캠핑장: 낚시 1회 · 간식 조리+먹이기 3회 · 도감 3종 + 이벤트 1회
  prepareZone(s, 'tent');
  assert.equal(getQuestProgress(s, 'tent_1').done, true);
  assert.equal(getQuestProgress(s, 'tent_2').progress, 3);
  assert.equal(getQuestProgress(s, 'tent_2').done, true);
  assert.equal(getQuestProgress(s, 'tent_3').done, true);

  // 🎤 노래방: A등급 이상 또는 공연 3회
  const k = freshState();
  ensureZoneDlcState(k).stats.karaoke.performances = 1;
  ensureZoneDlcState(k).stats.karaoke.bestScore = 5;
  ensureZoneDlcState(k).stats.karaoke.bestGrade = 'B';
  const k1 = getQuestPartView(k, { kind: 'karaoke_grade_a', target: 3 });
  assert.equal(k1.count, 1);
  assert.equal(k1.done, false);
  ensureZoneDlcState(k).stats.karaoke.performances = 3;
  assert.equal(getQuestPartView(k, { kind: 'karaoke_grade_a', target: 3 }).done, true, '공연 3회');
  const kA = freshState();
  Object.assign(ensureZoneDlcState(kA).stats.karaoke, { performances: 1, bestScore: 7, bestGrade: 'A' });
  const kAView = getQuestPartView(kA, { kind: 'karaoke_grade_a', target: 3 });
  assert.equal(kAView.count, 3);
  assert.equal(kAView.done, true, 'A등급 이상 1회');
  prepareZone(kA, 'karaoke');
  assert.equal(getQuestProgress(kA, 'karaoke_2').done, true);
  assert.equal(getQuestProgress(kA, 'karaoke_3').done, true);

  // 🕹️ 게임존: 뽑기 1회/5회 · 도감 2종 + 이벤트 1회
  const a = freshState();
  ensureZoneDlcState(a).stats.arcade.pulls = 1;
  assert.equal(getQuestProgress(a, 'arcade_1').done, true);
  assert.equal(getQuestProgress(a, 'arcade_2').progress, 1);
  prepareZone(a, 'arcade');
  assert.equal(getQuestProgress(a, 'arcade_2').done, true);
  assert.equal(getQuestProgress(a, 'arcade_3').done, true);
});

test('체인 잠금: 이전 화를 완료해야 다음 화가 열린다 (locked → ready)', () => {
  const s = prepareZone(freshState(), 'lab');
  const st1 = getQuestStatus(s, 'lab_1');
  const st2 = getQuestStatus(s, 'lab_2');
  const st3 = getQuestStatus(s, 'lab_3');
  assert.equal(st1.status, 'ready');
  assert.equal(st2.status, 'locked');
  assert.equal(st3.status, 'locked');
  assert.equal(st2.prevId, 'lab_1');
  assert.equal(getZoneQuestZoneSummary(s, 'lab').readyCount, 1);

  const res = claimZoneQuest(s, 'lab_1', NOW, { maxEnergy: 50 });
  assert.equal(res.ok, true);
  assert.equal(getQuestStatus(s, 'lab_1').status, 'claimed');
  assert.equal(getQuestStatus(s, 'lab_2').status, 'ready');
  assert.equal(getQuestStatus(s, 'lab_3').status, 'locked');

  // 잠긴 2화는 바로 수령할 수 없다
  const wrong = claimZoneQuest(s, 'lab_3', NOW + 10, { maxEnergy: 50 });
  assert.equal(wrong.ok, false);
  assert.equal(wrong.reason, 'locked');
});

test('보상 수령: 1화 별·젤리·에너지 · 2화 물약+도감 NEW · 3화 칭호', () => {
  const s = freshState();
  const z6 = ensureZoneDlcState(s);
  z6.stats.lab.crafted = 5;
  discover(s, ['potion_energy', 'lab_crystal_flask', 'lab_star_notebook']);
  fillEvents(s, 'lab', 1);
  s.energy = 30;
  const res1 = claimZoneQuest(s, 'lab_1', NOW, { maxEnergy: 50 });
  assert.equal(res1.ok, true);
  assert.equal(s.stars, 500 + 25);
  assert.equal(s.jelly, 50000 + 1200);
  assert.equal(s.energy, 40);
  assert.equal(res1.rewards.some(r => r.type === 'stars' && r.amount === 25), true);
  assert.equal(res1.rewards.some(r => r.type === 'jelly' && r.amount === 1200), true);
  assert.equal(res1.rewards.some(r => r.type === 'energy' && r.amount === 10), true);

  // 2화: 황금 젤리 물약 +1 (아직 도감에 없었다면 NEW)
  const res2 = claimZoneQuest(s, 'lab_2', NOW + 1000, { maxEnergy: 50 });
  assert.equal(res2.ok, true);
  assert.equal(s.zoneDlc.inventory.potion_gold, 1);
  assert.equal(s.stars, 525 + 45);
  assert.ok(res2.newCodex.some(i => i.id === 'potion_gold'), '도감 신규 등록');
  assert.equal(res2.title, null);

  // 3화: 별·젤리 + 영구 칭호
  const res3 = claimZoneQuest(s, 'lab_3', NOW + 2000, { maxEnergy: 50 });
  assert.equal(res3.ok, true);
  assert.equal(s.stars, 570 + 100);
  assert.equal(s.jelly, 51200 + 5000);
  assert.ok(res3.title && res3.title.id === 'lab_master' && res3.title.name === '수석 연금술사');
  assert.deepEqual(s.zoneDlc.quests.titles, ['lab_master']);
  assert.ok(res3.rewards.some(r => r.type === 'title' && r.text.includes('수석 연금술사')));
  assert.equal(res3.cpsPct, 3);
  assert.equal(res3.summary.titleCount, 1);
  assert.equal(res3.summary.claimed, 3);

  // 이미 받은 퀘스트는 다시 못 받는다
  const again = claimZoneQuest(s, 'lab_3', NOW + 3000, { maxEnergy: 50 });
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'claimed');
  // 모르는 퀘스트
  assert.equal(claimZoneQuest(s, 'nope', NOW).reason, 'unknown');

  // 조건 미달이면 not_ready + 진행도 반환
  const s2 = freshState();
  assert.equal(getQuestStatus(s2, 'lab_1').status, 'active');
  const nr = claimZoneQuest(s2, 'lab_1', NOW, { maxEnergy: 50 });
  assert.equal(nr.ok, false);
  assert.equal(nr.reason, 'not_ready');
  assert.equal(nr.progress, 0);
  assert.equal(nr.total, 1);

  // 별 획득 배율(행운 별빛 포션 ×1.5)이 퀘스트 별 보상에도 적용된다
  const s3 = freshState();
  ensureZoneDlcState(s3).stats.lab.crafted = 1;
  applyBuff(s3, BUFF_DEFS.lab_luck, 1.5, NOW);
  assert.equal(getStarGainMultiplier(s3, NOW), 1.5);
  claimZoneQuest(s3, 'lab_1', NOW, { maxEnergy: 50 });
  assert.equal(s3.stars, 500 + Math.round(25 * 1.5));
});

test('보상 수령: 캠핑장 물고기·간식 · 노래방 포션 · 게임존 무료 뽑기권 충전/보너스', () => {
  // 🔥 캠핑장
  const t = prepareZone(freshState(), 'tent');
  const r1 = claimZoneQuest(t, 'tent_1', NOW, { maxEnergy: 50 });
  assert.equal(r1.ok, true);
  assert.equal(t.zoneDlc.ingredients.fish_silver, 1);
  assert.equal(r1.newCodex.some(i => i.id === 'fish_silver'), true);
  const r2 = claimZoneQuest(t, 'tent_2', NOW + 100, { maxEnergy: 50 });
  assert.equal(r2.ok, true);
  assert.equal(t.zoneDlc.inventory.camp_marshmallow, 2);
  const r3 = claimZoneQuest(t, 'tent_3', NOW + 200, { maxEnergy: 50 });
  assert.equal(r3.title.id, 'tent_master');
  assert.equal(r3.title.name, '별빛 캠프장지기');

  // 🎤 노래방
  const k = prepareZone(freshState(), 'karaoke');
  assert.equal(claimZoneQuest(k, 'karaoke_1', NOW, { maxEnergy: 50 }).ok, true);
  const kr2 = claimZoneQuest(k, 'karaoke_2', NOW + 100, { maxEnergy: 50 });
  assert.equal(kr2.ok, true);
  assert.equal(k.zoneDlc.inventory.potion_luck, 1);
  assert.equal(claimZoneQuest(k, 'karaoke_3', NOW + 200, { maxEnergy: 50 }).title.name, '냥냥 슈퍼스타');

  // 🕹️ 게임존: 오늘의 무료 뽑기를 이미 썼으면 무료 1회 충전
  const a = prepareZone(freshState(), 'arcade');
  a.zoneDlc.daily.dateKey = '2026-12-24';
  a.zoneDlc.daily.arcadeFreeUsed = true;
  assert.equal(claimZoneQuest(a, 'arcade_1', NOW, { maxEnergy: 50 }).ok, true);
  assert.equal(a.jelly, 50000 + 1500);
  const ar2 = claimZoneQuest(a, 'arcade_2', NOW + 100, { maxEnergy: 50 });
  assert.equal(ar2.ok, true);
  assert.equal(a.zoneDlc.daily.arcadeFreeUsed, false, '무료 뽑기 1회 충전');
  assert.ok(ar2.rewards.some(r => r.type === 'ticket' && r.text.includes('충전')));
  const ar3 = claimZoneQuest(a, 'arcade_3', NOW + 200, { maxEnergy: 50 });
  assert.equal(ar3.title.name, '레트로 챔피언');
  assert.equal(ar3.title.id, 'arcade_master');

  // 오늘의 무료 뽑기가 아직 남아 있으면 보너스 별·젤리
  const a2 = prepareZone(freshState(), 'arcade');
  a2.zoneDlc.daily.dateKey = '2026-12-24';
  a2.zoneDlc.daily.arcadeFreeUsed = false;
  claimZoneQuest(a2, 'arcade_1', NOW, { maxEnergy: 50 });
  const starsBefore = a2.stars;
  const jellyBefore = a2.jelly;
  const bonus = claimZoneQuest(a2, 'arcade_2', NOW + 100, { maxEnergy: 50 });
  assert.equal(bonus.ok, true);
  assert.equal(a2.stars, starsBefore + 45 + 12);
  assert.equal(a2.jelly, jellyBefore + 1200);
  assert.ok(bonus.rewards.some(r => r.type === 'ticket' && r.text.includes('보너스')));
});

test('v113 칭호 영구 보너스: 칭호당 +3% CPS · 4개 올클리어 +12% — getIncomePerSec 실제 반영', () => {
  const s = freshState();
  s.ownedCats = ['mochi'];
  s.stats.totalJellyEarned = 0;
  const baseRate = getIncomePerSec(s);
  assert.ok(baseRate > 0, '기본 수익 > 0');
  assert.equal(getZoneDlcIncomeMultiplier(s), 1);

  const q = ensureZoneQuestsState(s);
  q.titles.push('lab_master');
  assert.equal(getZoneDlcIncomeMultiplier(s), 1.03);
  const rate1 = getIncomePerSec(s);
  assert.ok(Math.abs(rate1 - baseRate * 1.03) < 0.11, `+3% 반영 (${baseRate} → ${rate1})`);

  q.titles.push('tent_master', 'karaoke_master', 'arcade_master');
  assert.equal(getZoneDlcIncomeMultiplier(s), 1.12);
  const rateAll = getIncomePerSec(s);
  assert.ok(Math.abs(rateAll - baseRate * 1.12) < 0.11, `올클리어 +12% 반영 (${baseRate} → ${rateAll})`);
  assert.equal(getZoneQuestsSummary(s).cpsPct, 12);
  assert.equal(getZoneQuestsSummary(s).allCleared, true);

  // 버프·도감 보너스와 합연산으로 자연스럽게 곱해진다 (×2 버프 · 도감 3종 +3% · 칭호 +3% → ×2.12)
  const s2 = freshState();
  ensureZoneDlcState(s2).quests.titles.push('lab_master');
  discover(s2, ['potion_energy', 'potion_gold', 'potion_luck']);
  assert.equal(getZoneCodexSummary(s2).bonuses.cpsPct, 3);
  assert.equal(getZoneDlcIncomeMultiplier(s2), 1.06);
  applyBuff(s2, BUFF_DEFS.lab_gold, 2, NOW);
  assert.equal(getZoneDlcIncomeMultiplier(s2, NOW), 2.12);
});

test('새로고침 유지: 수령 기록·칭호·unseenReady가 저장/복원 후에도 그대로 + 보너스 유지', () => {
  const s = freshState();
  prepareZone(s, 'lab');
  claimZoneQuest(s, 'lab_1', NOW, { maxEnergy: 50 });
  claimZoneQuest(s, 'lab_2', NOW + 100, { maxEnergy: 50 });
  claimZoneQuest(s, 'lab_3', NOW + 200, { maxEnergy: 50 });
  const before = JSON.parse(JSON.stringify(s.zoneDlc.quests));
  const multBefore = getZoneDlcIncomeMultiplier(s);

  const loaded = sanitizeLoadedState(JSON.parse(JSON.stringify(s)));
  assert.equal(loaded.zoneDlc.version, 4);
  assert.deepEqual(loaded.zoneDlc.quests, before);
  assert.deepEqual(loaded.zoneDlc.quests.titles, ['lab_master']);
  assert.equal(loaded.zoneDlc.quests.claimed.lab_1, NOW);
  assert.equal(loaded.zoneDlc.quests.claimed.lab_3, NOW + 200);
  assert.equal(getZoneDlcIncomeMultiplier(loaded), multBefore);
  assert.equal(getZoneQuestsSummary(loaded).claimed, 3);
  assert.equal(getZoneQuestsSummary(loaded).titleCount, 1);

  // 구세이브(v3) 전체 세이브도 quests 기본값과 함께 병합
  const old = createInitialState();
  old.unlockedZones = ['village', 'lab'];
  old.zoneDlc = { version: 3, buffs: [], inventory: {}, ingredients: {}, trophies: {}, codex: { discovered: {}, unseen: [] } };
  const oldLoaded = sanitizeLoadedState(old);
  assert.equal(oldLoaded.zoneDlc.version, 4);
  assert.deepEqual(oldLoaded.zoneDlc.quests, createDefaultZoneQuestsState());
});

test('syncZoneQuestReady: 조건을 채운 미수령 퀘스트만 unseenReady로 동기화', () => {
  const s = freshState();
  assert.equal(syncZoneQuestReady(s), false);
  assert.deepEqual(s.zoneDlc.quests.unseenReady, []);

  ensureZoneDlcState(s).stats.lab.crafted = 1;
  assert.equal(syncZoneQuestReady(s), true);
  assert.deepEqual(s.zoneDlc.quests.unseenReady, ['lab_1']);
  assert.equal(getZoneQuestReadyCount(s, 'lab'), 1);
  assert.equal(getZoneQuestReadyCount(s), 1);
  assert.equal(syncZoneQuestReady(s), false, '변화 없으면 false');

  claimZoneQuest(s, 'lab_1', NOW, { maxEnergy: 50 });
  assert.ok(!s.zoneDlc.quests.unseenReady.includes('lab_1'), '수령하면 대기 목록에서 빠진다');

  // 여러 존이 동시에 준비돼도 모두 반영
  prepareZone(s, 'tent');
  prepareZone(s, 'arcade');
  syncZoneQuestReady(s);
  assert.deepEqual(s.zoneDlc.quests.unseenReady.slice().sort(), ['arcade_1', 'tent_1']);
  assert.equal(getZoneQuestReadyCount(s), 2);
});

test('렌더: 퀘스트 버튼(! 배지) · 마스코트 배지 · 게시판 요약 배너 · 스토리 모달(아바타/대사/타임라인/진행바/칭호)', () => {
  // 조건 미달: 배지 없음
  const s0 = freshState();
  const btn0 = renderZoneQuestButton(s0, 'lab');
  assert.match(btn0, /data-action="open-zone-quest"/);
  assert.match(btn0, /data-zone="lab"/);
  assert.match(btn0, /nyang-ico--scroll/);
  assert.match(btn0, /퀘스트/);
  assert.match(btn0, /0\/3/);
  doesNotMatch(btn0, /data-zone-quest-badge/);
  assert.match(renderZoneQuestMascotBadge(s0, 'lab'), / hidden /);
  const banner0 = renderZoneQuestBanner(s0);
  assert.match(banner0, /마스코트 스토리/);
  assert.match(banner0, /0 \/ 12/);
  assert.match(banner0, /칭호/);
  assert.match(banner0, /0 \/ 4/);

  // 조건 충족: 빨간 `!` 배지 + 보상 받기 버튼 + 진행 바 + 아바타/대사/타임라인
  const s = prepareZone(freshState(), 'lab');
  const btn = renderZoneQuestButton(s, 'lab');
  assert.match(btn, /data-zone-quest-badge/);
  assert.match(btn, />!</);
  assert.match(btn, /has-ready/);
  doesNotMatch(renderZoneQuestMascotBadge(s, 'lab'), / hidden /);
  assert.match(renderZoneQuestMascotBadge(s, 'tent'), / hidden /);

  const modal = renderZoneQuestModal(s, { zoneId: 'lab' }, { now: NOW });
  assert.match(modal, /zone-quest-modal/);
  assert.match(modal, /assets\/zones\/cats\/cat-lab\.webp/, '마스코트 아바타 재사용');
  assert.match(modal, /비커의 3화 이야기/);
  assert.match(modal, /냐핫! 물약이 반짝반짝 완성됐어요/, '보상 대기 대사 말풍선');
  const earlyModal = renderZoneQuestModal(s0, { zoneId: 'lab' }, { now: NOW });
  assert.match(earlyModal, /냐아! 첫 실험은 역시 물약 조제예요/, '진행 중 대사 말풍선');
  assert.match(earlyModal, /진행 중 · 0\/1/, '진행 중 퀘스트 버튼');
  assert.match(modal, /첫 번째 반짝 실험/);
  assert.match(modal, /실험실의 단골 손님/);
  assert.match(modal, /마스터 연금술사의 상자/);
  assert.match(modal, /data-quest-step="lab_1"/);
  assert.match(modal, /data-quest-step="lab_2"/);
  assert.match(modal, /data-quest-step="lab_3"/);
  assert.match(modal, /role="progressbar"/);
  assert.match(modal, /aria-valuenow="5"/, '물약 5회 진행 바');
  assert.match(modal, /5\/5/);
  assert.match(modal, /nyang-ico--gift/);
  assert.match(modal, /보상 받기/);
  assert.match(modal, /data-action="claim-zone-quest" data-quest-id="lab_1"/);
  assert.match(modal, /획득 칭호/);
  assert.match(modal, /0 \/ 4/);
  assert.match(modal, /수석 연금술사/, '칭호 이름 표시');
  assert.match(modal, /이전 화를 먼저 완료해 주세요/, '2·3화 잠금 안내');
  assert.match(modal, /data-action="zone-quest-tab" data-zone="tent"/);
  assert.match(modal, /이야기 진행도/);
  assert.match(modal, /0 \/ 3/);

  // 수령 결과 화면
  const res = claimZoneQuest(s, 'lab_1', NOW, { maxEnergy: 50 });
  const resultModal = renderZoneQuestModal(s, { zoneId: 'lab' }, { now: NOW, result: res });
  assert.match(resultModal, /data-quest-result="lab_1"/);
  assert.match(resultModal, /1화 완료!/);
  assert.match(resultModal, /nyang-ico--star/);
  assert.match(resultModal, /\+25/);
  assert.match(resultModal, /nyang-ico--paw/);
  assert.match(resultModal, /\+1,200/);
  assert.match(resultModal, /계속 이야기하기/);
  assert.match(resultModal, /1 \/ 3/);

  // 3화 수령 후: 칭호 획득 배지 + 결과 카드 + 보너스 표시
  claimZoneQuest(s, 'lab_2', NOW + 100, { maxEnergy: 50 });
  const res3 = claimZoneQuest(s, 'lab_3', NOW + 200, { maxEnergy: 50 });
  const titleModal = renderZoneQuestModal(s, { zoneId: 'lab' }, { now: NOW + 300, result: res3 });
  assert.match(titleModal, /data-title-earned="lab_master"/);
  assert.match(titleModal, /영구 칭호 획득!/);
  assert.match(titleModal, /수석 연금술사/);
  assert.match(titleModal, /전체 수익 \+3%/);
  assert.match(titleModal, /1 \/ 4/);
  assert.match(titleModal, /3화 완료!/);
  assert.match(titleModal, /칭호 획득 완료/);
  const bannerDone = renderZoneQuestBanner(s);
  assert.match(bannerDone, /3 \/ 12/);
  assert.match(bannerDone, /1 \/ 4/);
  assert.match(bannerDone, /전체 수익 \+3%/);

  // 금지 CSS 없음
  for (const html of [btn, modal, resultModal, titleModal, banner0, bannerDone]) {
    doesNotMatch(html, /mask-image|mask-composite|will-change/);
  }
});

test('진입점 통합: 존 활동 모달 헤더에 📜 퀘스트 버튼이 함께 렌더 · 잠긴 존 퀘스트는 수령 차단', () => {
  const s = prepareZone(freshState(), 'lab');
  const modal = renderZoneActivityModal(s, { zoneId: 'lab' }, {}, { now: NOW });
  assert.match(modal, /data-action="open-zone-quest" data-zone="lab"/);
  assert.match(modal, /nyang-ico--scroll/);
  assert.match(modal, /data-zone-quest-badge>!</);
  assert.match(modal, /data-action="open-zone-codex"/, '기존 도감 버튼 유지');

  // 잠긴 존: 조건을 채웠어도 수령 불가 · 모달 탭은 잠김으로 비활성
  const locked = prepareZone(freshState(['village']), 'lab');
  const r = claimZoneQuest(locked, 'lab_1', NOW, { maxEnergy: 50 });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'locked_zone');
  const lockedModal = renderZoneQuestModal(locked, {}, { now: NOW });
  assert.match(lockedModal, /data-action="zone-quest-tab" data-zone="lab"[^>]*disabled/);
  doesNotMatch(lockedModal, /data-action="claim-zone-quest"/);

  // 모달은 잠긴 존 id가 와도 열 수 있는(해금된) 존으로 대체한다
  const s2 = freshState(['village', 'tent']);
  prepareZone(s2, 'tent');
  const tabModal = renderZoneQuestModal(s2, { zoneId: 'lab' }, { now: NOW });
  assert.match(tabModal, /모닥이의 3화 이야기/);
  assert.match(tabModal, /assets\/zones\/cats\/cat-camp\.webp/);
  assert.match(tabModal, /data-action="claim-zone-quest" data-quest-id="tent_1"/);
  assert.match(tabModal, /호숫가의 첫 입질/);
});
