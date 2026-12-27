// v101 존 DLC 3단계 — 돌발 방문·깜짝 이벤트 알림 배지 단위 테스트 (node --test tests/zoneEvents.test.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ZONE_EVENT_TEMPLATES, EVENT_ZONE_ORDER, EVENT_ZONE_META,
  EVENT_SPAWN_MIN_MS, EVENT_SPAWN_MAX_MS, EVENT_DURATION_MIN_MS, EVENT_DURATION_MAX_MS,
  getEventTemplate, getEventTemplates,
  createDefaultZoneEventsState, sanitizeZoneEventsState, ensureZoneEventsState,
  getActiveZoneEvent, getActiveZoneEventForZone, getZoneEventsSummary,
  spawnZoneEvent, tickZoneEvents, claimZoneEvent,
  getEventSpawnGapMs, getEventDurationMs, formatEventRemaining,
  renderZoneEventBadge, renderZoneEventChip, renderVillageEventBanner, renderZoneEventModal
} from '../js/zoneEvents.js';
import {
  createDefaultZoneDlcState, sanitizeZoneDlcState, ensureZoneDlcDaily,
  getActiveBuffs, getZoneDlcIncomeMultiplier, applyBuff, BUFF_DEFS, POTIONS, CAMP_SNACKS
} from '../js/zoneActivities.js';
import { getZoneCodexEntry, isCodexDiscovered, getCodexItems } from '../js/zoneCodex.js';
import { createInitialState, sanitizeLoadedState } from '../js/storage.js';

const NOW = 1798050000000;
const fixedRng = (v) => () => v;
const seqRng = (arr) => {
  let i = 0;
  return () => arr[Math.min(arr.length - 1, i++)];
};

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

function withEvent(s, templateId, over = {}, now = NOW) {
  const tpl = getEventTemplate(templateId);
  ensureZoneEventsState(s, now);
  s.zoneDlc.events.active = {
    id: `evt_test_${templateId}`,
    zoneId: tpl.zoneId,
    templateId,
    startedAt: now,
    endsAt: now + 600000,
    claimed: false,
    ...over
  };
  s.zoneDlc.events.lastZoneId = tpl.zoneId;
  return s.zoneDlc.events.active;
}

test('이벤트 템플릿 구성: 4개 존 × 2종 = 8종 · 고유 ID · 지정 제목·보상 포함', () => {
  assert.equal(ZONE_EVENT_TEMPLATES.length, 8);
  assert.deepEqual(EVENT_ZONE_ORDER, ['lab', 'tent', 'karaoke', 'arcade']);
  for (const zid of EVENT_ZONE_ORDER) {
    assert.ok(EVENT_ZONE_META[zid] && EVENT_ZONE_META[zid].icon && EVENT_ZONE_META[zid].label, `${zid} 메타`);
    assert.equal(getEventTemplates(zid).length, 2, `${zid} 2종`);
  }
  assert.equal(getEventTemplates('all').length, 8);
  const ids = ZONE_EVENT_TEMPLATES.map(t => t.id);
  assert.equal(new Set(ids).size, 8, 'ID 고유');

  const required = {
    lab: ['반짝 요정 연구원의 방문', '황금 버블 폭주 타임'],
    tent: ['희귀 손님 고양이 모닥불 도착!', '황금 어군 떼 출현'],
    karaoke: ['깜짝 게릴라 콘서트', '달빛 앙코르 타임'],
    arcade: ['럭키 캡슐 보너스 타임', '레트로 대박 보물상자']
  };
  for (const zid of EVENT_ZONE_ORDER) {
    const titles = getEventTemplates(zid).map(t => t.title);
    assert.deepEqual(titles, required[zid], `${zid} 제목`);
    for (const t of getEventTemplates(zid)) {
      assert.equal(t.zoneId, zid);
      assert.ok(t.icon && t.short && t.cta && t.desc, `${t.id} 기본 문구`);
      assert.ok(Array.isArray(t.rewardItems) && t.rewardItems.length >= 2, `${t.id} 보상 목록`);
      assert.ok(t.rewardItems.every(r => r.icon && r.label));
      assert.equal(getEventTemplate(t.id), t);
    }
  }
  assert.equal(getEventTemplate('nope'), null);
});

test('타이밍 상수: 다음 이벤트 3~5분 · 유지 10~15분 · 시간 표기 m:ss', () => {
  assert.equal(EVENT_SPAWN_MIN_MS, 3 * 60 * 1000);
  assert.equal(EVENT_SPAWN_MAX_MS, 5 * 60 * 1000);
  assert.equal(EVENT_DURATION_MIN_MS, 10 * 60 * 1000);
  assert.equal(EVENT_DURATION_MAX_MS, 15 * 60 * 1000);
  assert.equal(getEventSpawnGapMs(fixedRng(0)), EVENT_SPAWN_MIN_MS);
  assert.ok(getEventSpawnGapMs(fixedRng(0.9999)) <= EVENT_SPAWN_MAX_MS && getEventSpawnGapMs(fixedRng(0.9999)) >= EVENT_SPAWN_MAX_MS - 100);
  assert.equal(getEventDurationMs(fixedRng(0)), EVENT_DURATION_MIN_MS);
  assert.ok(getEventDurationMs(fixedRng(0.9999)) <= EVENT_DURATION_MAX_MS && getEventDurationMs(fixedRng(0.9999)) >= EVENT_DURATION_MAX_MS - 100);
  assert.equal(formatEventRemaining(582000), '9:42');
  assert.equal(formatEventRemaining(600000), '10:00');
  assert.equal(formatEventRemaining(59999), '1:00');
  assert.equal(formatEventRemaining(0), '0:00');
  assert.equal(formatEventRemaining(-5000), '0:00');
});

test('zoneDlc v3 확장: 구세이브(v1/v2)에 events 기본값 병합 · 기존 데이터 100% 보존', () => {
  const base = createDefaultZoneDlcState();
  assert.equal(base.version, 4);
  assert.deepEqual(base.events, createDefaultZoneEventsState());
  assert.deepEqual(Object.keys(base.events).sort(), ['active', 'byZone', 'historyCount', 'lastZoneId', 'nextSpawnAt'].sort());
  assert.deepEqual(base.events.byZone, { lab: 0, tent: 0, karaoke: 0, arcade: 0 });

  const empty = sanitizeZoneDlcState(undefined, NOW);
  assert.deepEqual(empty, base);

  // v100(v2) 세이브: events 필드가 없어도 기존 인벤토리·도감·기록이 그대로 보존된다
  const v2 = {
    version: 2,
    buffs: [{ id: 'lab_gold', mult: 2, endsAt: NOW + 60000 }],
    inventory: { potion_gold: 2 },
    ingredients: { fish_gold: 1 },
    trophies: { trophy_arcade_pixel_cat: { count: 1, firstAt: NOW - 1000 } },
    codex: { discovered: { potion_gold: { count: 2, firstAt: NOW - 500 } }, unseen: ['potion_gold'] },
    stats: { lab: { crafted: 3, used: 1 } },
    cooldowns: { labCraftUntil: 0, tentFishUntil: 0, karaokeUntil: 0 },
    daily: { dateKey: '2026-12-24', arcadeFreeUsed: true }
  };
  const merged = sanitizeZoneDlcState(v2, NOW);
  assert.equal(merged.version, 4);
  assert.deepEqual(merged.inventory, { potion_gold: 2 });
  assert.deepEqual(merged.ingredients, { fish_gold: 1 });
  assert.equal(merged.codex.discovered.potion_gold.count, 2);
  assert.deepEqual(merged.events, createDefaultZoneEventsState());
  assert.equal(merged.stats.lab.crafted, 3);
  assert.equal(merged.buffs.length, 1);
});

test('이벤트 상태 정제: 잠긴 존·모르는 템플릿·망가진 active 제거 · 기간 15분 상한 · 카운터 정제', () => {
  const s = freshState(['village', 'lab']);
  const valid = {
    active: { id: 'evt_1', zoneId: 'lab', templateId: 'lab_fairy', startedAt: NOW, endsAt: NOW + 600000, claimed: false },
    nextSpawnAt: 0, historyCount: 3, byZone: { lab: 2, tent: 1, karaoke: -5, arcade: 'x' }, lastZoneId: 'lab'
  };
  const kept = sanitizeZoneEventsState(valid, NOW, { unlockedZones: s.unlockedZones });
  assert.deepEqual(kept.active, valid.active);
  assert.equal(kept.historyCount, 3);
  assert.deepEqual(kept.byZone, { lab: 2, tent: 1, karaoke: 0, arcade: 0 });
  assert.equal(kept.lastZoneId, 'lab');

  // 잠긴 존(캠핑장) 이벤트는 해금 목록 기준으로 제거되고 바로 새 이벤트를 열 수 있게 nextSpawnAt=0
  const locked = sanitizeZoneEventsState({
    active: { id: 'evt_2', zoneId: 'tent', templateId: 'tent_fish', startedAt: NOW, endsAt: NOW + 600000, claimed: false },
    nextSpawnAt: NOW + 999999
  }, NOW, { unlockedZones: ['village', 'lab'] });
  assert.equal(locked.active, null);
  assert.equal(locked.nextSpawnAt, 0);

  // 모르는 템플릿·존 불일치도 버린다
  const mismatch = sanitizeZoneEventsState({
    active: { id: 'evt_3', zoneId: 'lab', templateId: 'tent_fish', startedAt: NOW, endsAt: NOW + 600000 }
  }, NOW, { unlockedZones: s.unlockedZones });
  assert.equal(mismatch.active, null);
  const unknown = sanitizeZoneEventsState({
    active: { id: 'evt_4', zoneId: 'lab', templateId: 'evil_event', startedAt: NOW, endsAt: NOW + 600000 }
  }, NOW, { unlockedZones: s.unlockedZones });
  assert.equal(unknown.active, null);

  // 15분을 넘는 endsAt은 15분으로 잘라 저장 조작을 막는다
  const long = sanitizeZoneEventsState({
    active: { id: 'evt_5', zoneId: 'lab', templateId: 'lab_fairy', startedAt: NOW, endsAt: NOW + 99 * 3600 * 1000, claimed: false }
  }, NOW, { unlockedZones: s.unlockedZones });
  assert.equal(long.active.endsAt, NOW + EVENT_DURATION_MAX_MS);

  // 엉뚱한 값·과도한 카운터 정제
  const dirty = sanitizeZoneEventsState({
    active: null, nextSpawnAt: NOW + 99 * 24 * 3600 * 1000, historyCount: 9999999,
    byZone: { lab: 99999999 }, lastZoneId: 'village'
  }, NOW);
  assert.equal(dirty.historyCount, 999999);
  assert.equal(dirty.byZone.lab, 999999);
  assert.equal(dirty.lastZoneId, '');
  assert.ok(dirty.nextSpawnAt <= NOW + 24 * 3600 * 1000);
});

test('첫 접속 즉시 오픈: 해금 존이 있으면 tick 첫 호출에 이벤트 1건 발생 · 활성 중엔 추가 발생 없음', () => {
  const s = freshState(['village', 'lab', 'tent']);
  const res = tickZoneEvents(s, NOW, seqRng([0.1, 0.0, 0.5]));
  assert.equal(res.changed, true);
  assert.ok(res.spawned);
  const ev = s.zoneDlc.events.active;
  assert.equal(ev.zoneId, 'lab');
  assert.equal(ev.templateId, 'lab_fairy');
  assert.equal(ev.startedAt, NOW);
  assert.equal(ev.claimed, false);
  assert.ok(ev.endsAt - ev.startedAt >= EVENT_DURATION_MIN_MS && ev.endsAt - ev.startedAt <= EVENT_DURATION_MAX_MS);
  assert.equal(s.zoneDlc.events.lastZoneId, 'lab');

  const active = getActiveZoneEvent(s, NOW + 1000);
  assert.ok(active && active.template && active.template.id === 'lab_fairy');
  assert.equal(getActiveZoneEventForZone(s, 'lab', NOW + 1000).id, ev.id);
  assert.equal(getActiveZoneEventForZone(s, 'tent', NOW + 1000), null);

  // 유지 시간 중 1초 틱은 아무것도 바꾸지 않는다
  const mid = tickZoneEvents(s, NOW + 60000, fixedRng(0));
  assert.equal(mid.changed, false);
  assert.equal(mid.spawned, null);
  assert.equal(s.zoneDlc.events.active.id, ev.id);
});

test('잠긴 존에는 절대 이벤트가 뜨지 않는다 — 해금 전엔 0건 · 해금 후에만 그 존에서 발생', () => {
  // 마을만 열린 상태: 이벤트 없음
  const onlyVillage = freshState(['village']);
  const r0 = tickZoneEvents(onlyVillage, NOW, fixedRng(0.3));
  assert.equal(r0.spawned, null);
  assert.equal(onlyVillage.zoneDlc.events.active, null);
  assert.equal(getActiveZoneEvent(onlyVillage, NOW), null);

  // 실험실만 열림: 여러 번 생성해도 항상 실험실
  const onlyLab = freshState(['village', 'lab']);
  for (let i = 0; i < 20; i++) {
    onlyLab.zoneDlc.events.active = null;
    onlyLab.zoneDlc.events.nextSpawnAt = 0;
    const ev = spawnZoneEvent(onlyLab, NOW + i * 1000, seqRng([0.99, 0.99, 0.5]));
    assert.equal(ev.zoneId, 'lab');
    assert.equal(ev.templateId, 'lab_bubble');
  }

  // 잠긴 존에 대한 활성 이벤트는 조회 자체가 되지 않는다
  const s = freshState(['village', 'lab']);
  withEvent(s, 'tent_fish');
  assert.equal(getActiveZoneEvent(s, NOW + 1000), null);
  assert.equal(renderZoneEventChip(s, 'tent', NOW), '');
  assert.equal(renderVillageEventBanner(s, NOW), '');

  // 해금하면 다음 틱에 바로 이벤트가 열린다 (해금 전에는 이벤트가 없던 상태)
  const s2 = freshState(['village', 'lab']);
  assert.equal(tickZoneEvents(s2, NOW, seqRng([0.0, 0.0, 0.5])).spawned.zoneId, 'lab');
  s2.zoneDlc.events.active = null;
  s2.zoneDlc.events.nextSpawnAt = 0;
  s2.unlockedZones.push('tent');
  const res = tickZoneEvents(s2, NOW + 2000, seqRng([0.99, 0.0, 0.5]));
  assert.ok(res.spawned);
  assert.equal(s2.zoneDlc.events.active.zoneId, 'tent');
});

test('만료와 다음 예약: 시간이 지나면 사라지고 3~5분 뒤 새 이벤트 · 방치 30분 후엔 돌아오자마자 1건만', () => {
  const s = freshState();
  const ev = withEvent(s, 'lab_fairy', { endsAt: NOW + 600000 });

  // 만료 직후(1초 뒤): active 제거 + 다음 예약(3~5분)
  const expNow = NOW + 600000 + 1000;
  const res = tickZoneEvents(s, expNow, fixedRng(0.5));
  assert.equal(res.changed, true);
  assert.equal(res.expired.id, ev.id);
  assert.equal(res.spawned, null);
  assert.equal(s.zoneDlc.events.active, null);
  assert.equal(s.zoneDlc.events.nextSpawnAt, expNow + 240000); // 3분 + 0.5×2분 = 4분
  assert.equal(getActiveZoneEvent(s, expNow), null);

  // 예약 전에는 발생하지 않는다
  const before = tickZoneEvents(s, s.zoneDlc.events.nextSpawnAt - 1, fixedRng(0));
  assert.equal(before.spawned, null);
  assert.equal(s.zoneDlc.events.active, null);

  // 예약 시각이 되면 새 이벤트 1건 — 직전 존(실험실)은 피하고 다른 해금 존에서 연다
  const at = s.zoneDlc.events.nextSpawnAt;
  const next = tickZoneEvents(s, at, seqRng([0.0, 0.0, 0.5]));
  assert.ok(next.spawned);
  assert.notEqual(s.zoneDlc.events.active.zoneId, 'lab');
  assert.equal(s.zoneDlc.events.active.startedAt, at);
  assert.equal(s.zoneDlc.events.active.claimed, false);

  // 30분 방치 후 복귀: 한참 전에 끝난 이벤트는 정리하고 바로 1건만 새로 연다
  const s2 = freshState();
  withEvent(s2, 'karaoke_moon', { endsAt: NOW + 600000 });
  const later = NOW + 600000 + 30 * 60 * 1000;
  const back = tickZoneEvents(s2, later, seqRng([0.2, 0.2, 0.5]));
  assert.ok(back.spawned);
  assert.equal(back.expired.templateId, 'karaoke_moon');
  assert.equal(s2.zoneDlc.events.active.claimed, false);
  assert.ok(s2.zoneDlc.events.active.endsAt > later);
  // 이어서 틱을 더 돌려도 활성 이벤트가 1건뿐이라 추가로 쌓이지 않는다
  const again = tickZoneEvents(s2, later + 1000, fixedRng(0.1));
  assert.equal(again.spawned, null);
  assert.equal(s2.zoneDlc.events.active.startedAt, later);
});

test('참여하기: 완료 표시 · 누적/존별 횟수 증가 · 다음 이벤트 3~5분 예약 · 활성/안내/배지에서 사라짐', () => {
  const s = freshState();
  const ev = withEvent(s, 'tent_fish', { endsAt: NOW + 600000 });
  const claimNow = NOW + 5000;
  const res = claimZoneEvent(s, ev.id, claimNow, { rng: seqRng([0.5]) });
  assert.equal(res.ok, true);
  assert.equal(res.event.claimed, true);
  assert.equal(res.event.claimedAt, claimNow);
  assert.equal(res.template.id, 'tent_fish');
  assert.equal(s.zoneDlc.events.active.claimed, true);
  assert.equal(s.zoneDlc.events.historyCount, 1);
  assert.deepEqual(s.zoneDlc.events.byZone, { lab: 0, tent: 1, karaoke: 0, arcade: 0 });
  assert.equal(s.zoneDlc.events.nextSpawnAt, claimNow + 240000);

  // 참여 직후엔 배지·칩·안내 칩·모달 활성 대상에서 빠진다
  assert.equal(getActiveZoneEvent(s, claimNow + 1000), null);
  assert.equal(renderZoneEventChip(s, 'tent', claimNow + 1000), '');
  assert.equal(renderVillageEventBanner(s, claimNow + 1000), '');

  // 예약 시각 전엔 새 이벤트가 오지 않고, 예약 시각에 다음 이벤트가 열린다
  const t1 = tickZoneEvents(s, s.zoneDlc.events.nextSpawnAt - 1, fixedRng(0));
  assert.equal(t1.spawned, null);
  const t2 = tickZoneEvents(s, s.zoneDlc.events.nextSpawnAt, seqRng([0.2, 0.1, 0.5]));
  assert.ok(t2.spawned);
  assert.notEqual(t2.spawned.id, ev.id);
  assert.equal(t2.spawned.claimed, false);

  // 중복 참여·잘못된 id·만료·없음 오류 처리
  withEvent(s, 'lab_fairy');
  const wrong = claimZoneEvent(s, 'other_id', NOW + 1000);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.reason, 'mismatch');
  const expired = claimZoneEvent(s, s.zoneDlc.events.active.id, NOW + 600001);
  assert.equal(expired.ok, false);
  assert.equal(expired.reason, 'expired');
  const ok = claimZoneEvent(s, s.zoneDlc.events.active.id, NOW + 1000, { rng: fixedRng(0.5) });
  assert.equal(ok.ok, true);
  const twice = claimZoneEvent(s, s.zoneDlc.events.active.id, NOW + 2000);
  assert.equal(twice.ok, false);
  assert.equal(twice.reason, 'claimed');
  const none = claimZoneEvent(freshState(), 'x', NOW);
  assert.equal(none.ok, false);
  assert.equal(none.reason, 'none');
});

test('보상 ① 실험실: 요정의 방문(별+물약·도감 등록) · 황금 버블 폭주(젤리+에너지+연구 수집품 확률)', () => {
  // 🧚 반짝 요정 연구원의 방문 — 0.0 → 황금 젤리 물약
  const s = freshState();
  const ev = withEvent(s, 'lab_fairy');
  const res = claimZoneEvent(s, ev.id, NOW + 1000, { rng: seqRng([0.0, 0.5]) });
  assert.equal(res.ok, true);
  assert.equal(s.stars, 506, 'v113: ★ +6');
  assert.equal(s.zoneDlc.inventory.potion_gold, 1, '무료 물약 1개');
  assert.equal(isCodexDiscovered(s, 'potion_gold'), true);
  assert.equal(getZoneCodexEntry(s, 'potion_gold').count, 1);
  assert.equal(res.newCodex.some(i => i.id === 'potion_gold'), true, '도감 신규 등록');
  assert.ok(res.rewards.some(r => r.type === 'stars' && r.amount === 6));
  assert.ok(res.rewards.some(r => r.type === 'potion' && r.name === POTIONS[0].name));

  // 0.9 → 행운 별빛 포션
  const s2 = freshState();
  withEvent(s2, 'lab_fairy');
  const res2 = claimZoneEvent(s2, s2.zoneDlc.events.active.id, NOW + 1000, { rng: seqRng([0.9, 0.5]) });
  assert.equal(s2.zoneDlc.inventory.potion_luck, 1);
  assert.ok(res2.rewards.some(r => r.name === '행운 별빛 포션'));

  // 🫧 황금 버블 폭주 타임 — 젤리+에너지+연구 수집품(0.1 → 무지개 결정 플라스크)
  const s3 = freshState();
  const ev3 = withEvent(s3, 'lab_bubble');
  const res3 = claimZoneEvent(s3, ev3.id, NOW + 1000, { rng: seqRng([0.1, 0.5]) });
  assert.equal(res3.ok, true);
  assert.equal(s3.jelly, 51100);
  assert.equal(s3.energy, 38);
  assert.equal(isCodexDiscovered(s3, 'lab_crystal_flask'), true);
  assert.equal(res3.newCodex.some(i => i.id === 'lab_crystal_flask'), true);
  assert.equal(s3.stats.totalJellyEarned >= 1100, true);
  // 0.25 → 별빛 연구 수첩
  const s4 = freshState();
  withEvent(s4, 'lab_bubble');
  const res4 = claimZoneEvent(s4, s4.zoneDlc.events.active.id, NOW + 1000, { rng: seqRng([0.25, 0.5]) });
  assert.equal(isCodexDiscovered(s4, 'lab_star_notebook'), true);
  assert.equal(res4.newCodex.some(i => i.id === 'lab_star_notebook'), true);
  // 0.9 → 꽝(보상은 젤리·에너지)
  const s5 = freshState();
  withEvent(s5, 'lab_bubble');
  const res5 = claimZoneEvent(s5, s5.zoneDlc.events.active.id, NOW + 1000, { rng: seqRng([0.9, 0.5]) });
  assert.equal(res5.newCodex.length, 0);
  assert.equal(s5.zoneDlc.codex.discovered.lab_crystal_flask, undefined);

  // 별 획득 배율(행운 별빛 포션 ×1.5)이 이벤트 별에도 적용된다
  const sb = freshState();
  applyBuff(sb, BUFF_DEFS.lab_luck, 1.5, NOW);
  withEvent(sb, 'lab_fairy');
  claimZoneEvent(sb, sb.zoneDlc.events.active.id, NOW + 1000, { rng: seqRng([0.0, 0.5]) });
  assert.equal(sb.stars, 500 + Math.round(6 * 1.5));
});

test('보상 ② 캠핑장: 희귀 손님(특별 간식+별+하트+랜턴 기회) · 황금 어군 떼(희귀 물고기+젤리)', () => {
  const s = freshState();
  const ev = withEvent(s, 'tent_guest');
  const res = claimZoneEvent(s, ev.id, NOW + 1000, { rng: seqRng([0.1, 0.1, 0.5]) });
  assert.equal(res.ok, true);
  assert.equal(s.zoneDlc.inventory[CAMP_SNACKS[0].id], 1, '마시멜로 꼬치');
  assert.equal(s.stars, 504);
  assert.equal(s.hearts, 100); // v113: 하트는 호감도로 흡수
  assert.equal(isCodexDiscovered(s, 'camp_golden_lantern'), true);
  assert.equal(res.newCodex.some(i => i.id === 'camp_golden_lantern'), true);
  assert.ok(res.rewards.some(r => r.type === 'hearts' && r.amount === 30));
  // 0.9 → 별빛 스튜, 랜턴 확률 실패
  const s2 = freshState();
  withEvent(s2, 'tent_guest');
  const res2 = claimZoneEvent(s2, s2.zoneDlc.events.active.id, NOW + 1000, { rng: seqRng([0.9, 0.9, 0.5]) });
  assert.equal(s2.zoneDlc.inventory.camp_starstew, 1);
  assert.equal(res2.newCodex.length, 0);

  const s3 = freshState();
  const ev3 = withEvent(s3, 'tent_fish');
  const res3 = claimZoneEvent(s3, ev3.id, NOW + 1000, { rng: seqRng([0.5]) });
  assert.equal(res3.ok, true);
  assert.equal(s3.zoneDlc.ingredients.fish_gold, 1);
  assert.equal(isCodexDiscovered(s3, 'fish_gold'), true);
  assert.equal(res3.newCodex.some(i => i.id === 'fish_gold'), true);
  assert.equal(s3.jelly, 50900);
  assert.ok(res3.rewards.some(r => r.type === 'fish'));
});

test('보상 ③ 노래방: 게릴라 콘서트(응원 버프+별 대량) · 달빛 앙코르(별+젤리+기분 보너스)', () => {
  const s = freshState();
  const cpsBefore = getZoneDlcIncomeMultiplier(s, NOW + 1000);
  const ev = withEvent(s, 'karaoke_concert');
  const res = claimZoneEvent(s, ev.id, NOW + 1000, { rng: seqRng([0.5]) });
  assert.equal(res.ok, true);
  assert.equal(s.stars, 506);
  assert.equal(res.buffActive, true);
  const buff = getActiveBuffs(s, NOW + 1000).find(b => b.id === 'karaoke_support');
  assert.ok(buff, '응원 버프 활성');
  assert.equal(buff.mult, 1.8);
  assert.equal(buff.endsAt, NOW + 1000 + 600000);
  assert.equal(getZoneDlcIncomeMultiplier(s, NOW + 1000), Math.round(cpsBefore * 1.8 * 1000) / 1000);
  assert.equal(isCodexDiscovered(s, 'karaoke_ticket_gold'), true);
  assert.equal(res.newCodex.some(i => i.id === 'karaoke_ticket_gold'), true);

  const s2 = freshState();
  const ev2 = withEvent(s2, 'karaoke_moon');
  const res2 = claimZoneEvent(s2, ev2.id, NOW + 1000, { rng: seqRng([0.5]) });
  assert.equal(res2.ok, true);
  assert.equal(s2.stars, 503);
  assert.equal(s2.jelly, 50700);
  const mood = getActiveBuffs(s2, NOW + 1000).find(b => b.id === 'event_encore_mood');
  assert.ok(mood, '달빛 앙코르 기분 보너스');
  assert.equal(mood.mult, 1.25);
  assert.equal(mood.endsAt, NOW + 1000 + 300000);
  assert.equal(getZoneDlcIncomeMultiplier(s2, NOW + 1000), 1.25);
  assert.equal(isCodexDiscovered(s2, 'karaoke_vinyl_moon'), true);
  assert.equal(res2.newCodex.some(i => i.id === 'karaoke_vinyl_moon'), true);
  assert.ok(res2.rewards.some(r => r.type === 'buff'));
});

test('보상 ④ 게임존: 럭키 캡슐(무료 뽑기권 충전+별+젤리) · 레트로 보물상자(젤리+에너지+기념품 기회)', () => {
  // 무료 뽑기를 이미 쓴 상태 → 다시 충전
  const s = freshState();
  ensureZoneDlcDaily(s, NOW);
  s.zoneDlc.daily.arcadeFreeUsed = true;
  const ev = withEvent(s, 'arcade_capsule');
  const res = claimZoneEvent(s, ev.id, NOW + 1000, { rng: seqRng([0.5]) });
  assert.equal(res.ok, true);
  assert.equal(s.stars, 506);
  assert.equal(s.jelly, 51000);
  assert.equal(s.zoneDlc.daily.arcadeFreeUsed, false, '무료 뽑기 1회 충전');
  assert.ok(res.rewards.some(r => r.type === 'ticket' && /무료 뽑기 1회 충전/.test(r.text)));

  // 무료 뽑기가 아직 남아 있으면 보너스 젤리 +1,200
  const s2 = freshState();
  ensureZoneDlcDaily(s2, NOW);
  s2.zoneDlc.daily.arcadeFreeUsed = false;
  withEvent(s2, 'arcade_capsule');
  const res2 = claimZoneEvent(s2, s2.zoneDlc.events.active.id, NOW + 1000, { rng: seqRng([0.5]) });
  assert.equal(s2.jelly, 50000 + 1000 + 500);
  assert.equal(s2.zoneDlc.daily.arcadeFreeUsed, false);
  assert.ok(res2.rewards.some(r => r.type === 'ticket' && /사용 가능/.test(r.text)));

  // 레트로 보물상자 — 0.1 → 확률 성공 · 0.0 → 첫 미보유 기념품
  const s3 = freshState();
  const ev3 = withEvent(s3, 'arcade_treasure');
  const res3 = claimZoneEvent(s3, ev3.id, NOW + 1000, { rng: seqRng([0.1, 0.0, 0.5]) });
  assert.equal(res3.ok, true);
  assert.equal(s3.jelly, 51200);
  assert.equal(s3.energy, 40);
  const firstTrophy = getCodexItems('arcade')[0];
  assert.equal(s3.zoneDlc.trophies[firstTrophy.id].count, 1);
  assert.equal(isCodexDiscovered(s3, firstTrophy.id), true);
  assert.equal(res3.newCodex.some(i => i.id === firstTrophy.id), true);
  assert.ok(res3.rewards.some(r => r.type === 'trophy'));

  // 확률 실패(0.9) → 보너스 젤리 +1,500
  const s4 = freshState();
  withEvent(s4, 'arcade_treasure');
  const res4 = claimZoneEvent(s4, s4.zoneDlc.events.active.id, NOW + 1000, { rng: seqRng([0.9, 0.0, 0.5]) });
  assert.equal(s4.jelly, 50000 + 1200 + 600);
  assert.equal(s4.zoneDlc.trophies && Object.keys(s4.zoneDlc.trophies).length, 0);
  assert.equal(res4.newCodex.length, 0);
});

test('새로고침 유지: 활성 이벤트·남은 시간·완료 여부·누적 횟수가 저장/복원 후에도 그대로', () => {
  const s = freshState(['village', 'lab', 'tent']);
  const ev = withEvent(s, 'tent_guest', { endsAt: NOW + 600000 });
  const saveObj = JSON.parse(JSON.stringify(s));
  const loaded = sanitizeLoadedState(saveObj);
  assert.equal(loaded.zoneDlc.version, 4);
  assert.deepEqual(loaded.zoneDlc.events.active, ev);
  const act = getActiveZoneEvent(loaded, NOW + 60000);
  assert.ok(act && act.id === ev.id && act.template.id === 'tent_guest');
  assert.equal(formatEventRemaining(act.endsAt - (NOW + 60000)), '9:00');

  // 참여 완료 상태도 완료 여부·누적 횟수·다음 예약 시각까지 유지
  const c = claimZoneEvent(loaded, ev.id, NOW + 1000, { rng: seqRng([0.1, 0.9, 0.5]) });
  assert.equal(c.ok, true);
  const reloaded = sanitizeLoadedState(JSON.parse(JSON.stringify(loaded)));
  assert.equal(reloaded.zoneDlc.events.active.claimed, true);
  assert.equal(reloaded.zoneDlc.events.historyCount, 1);
  assert.equal(reloaded.zoneDlc.events.byZone.tent, 1);
  assert.equal(reloaded.zoneDlc.events.nextSpawnAt, c.nextSpawnAt);
  assert.equal(getActiveZoneEvent(reloaded, NOW + 2000), null, '완료된 이벤트는 다시 뜨지 않는다');
  const summary = getZoneEventsSummary(reloaded);
  assert.equal(summary.historyCount, 1);
  assert.equal(summary.byZone.tent, 1);

  // 구세이브(v2) 전체 세이브도 events 기본값과 함께 병합
  const old = createInitialState();
  old.unlockedZones = ['village', 'lab'];
  old.zoneDlc = { version: 2, buffs: [], inventory: {}, ingredients: {}, trophies: {}, codex: { discovered: {}, unseen: [] } };
  const oldLoaded = sanitizeLoadedState(old);
  assert.equal(oldLoaded.zoneDlc.version, 4);
  assert.deepEqual(oldLoaded.zoneDlc.events, createDefaultZoneEventsState());
});

test('렌더: ! 배지 · 1줄 안내 칩 · 존 참여 칩 · 카드 모달(참여/완료/종료) · mask-image·will-change 없음', () => {
  const s = freshState();
  const ev = withEvent(s, 'karaoke_moon', { endsAt: NOW + 582000 });

  const badge = renderZoneEventBadge(true);
  assert.match(badge, /data-zone-event-badge/);
  assert.match(badge, />!</);
  assert.match(renderZoneEventBadge(false), /hidden/);

  const chip = renderZoneEventChip(s, 'karaoke', NOW);
  assert.match(chip, /data-action="open-zone-event"/);
  assert.match(chip, /이벤트 참여/);
  assert.match(chip, /9:42/);
  assert.match(chip, /data-event-ends="\d+"/);
  assert.equal(renderZoneEventChip(s, 'lab', NOW), '');

  const banner = renderVillageEventBanner(s, NOW);
  assert.match(banner, /data-action="zone-event-banner"/);
  assert.match(banner, /nyang-ico--mic/);
  assert.match(banner, /노래방 깜짝 이벤트/);
  assert.match(banner, /달빛 앙코르 타임/);
  assert.match(banner, /9:42/);
  assert.equal(renderVillageEventBanner(freshState(['village']), NOW), '');

  const modal = renderZoneEventModal(s, { zoneId: 'karaoke', eventId: ev.id }, { now: NOW });
  assert.match(modal, /달빛 앙코르 타임/);
  assert.match(modal, /data-action="claim-zone-event"/);
  assert.match(modal, /9:42/);
  assert.match(modal, /참여 보상/);
  assert.match(modal, /달빛 앙코르 기분 보너스/);

  const res = claimZoneEvent(s, ev.id, NOW + 1000, { rng: seqRng([0.5]) });
  const done = renderZoneEventModal(s, { zoneId: 'karaoke', eventId: ev.id }, { now: NOW + 1000, result: res });
  assert.match(done, /이벤트 참여 완료/);
  assert.match(done, /도감 신규 등록/);
  assert.match(done, /누적 참여/);
  assert.match(done, /nyang-ico--star/);
  assert.match(done, /\+3/);

  const ended = renderZoneEventModal(s, { zoneId: 'karaoke' }, { now: NOW + 2000 });
  assert.match(ended, /이벤트가 막을 내렸어요/);

  for (const html of [badge, chip, banner, modal, done, ended]) {
    assert.equal(/mask-image|mask-composite|will-change/.test(html), false, '금지 CSS 없음');
  }
});
