// 냥이네 마법의 레시피 - v101 「존 DLC 3단계: 돌발 방문 · 깜짝 이벤트 알림 배지」
//  · 4개 존 테마별 깜짝 이벤트 8종(존당 2종)
//  · 해금된 존 중 한 곳에 3~5분 간격으로 돌발 이벤트 발생 → 10~15분간 유지
//  · 하단 독 존 탭 `!` 배지 · 메인 마을 1줄 안내 칩 · 존 안 `✨ 이벤트 참여` 칩 · 수채화 크림 톤 이벤트 카드 모달
//  · 원탭 참여 → 즉시 보상(젤리·별·에너지·하트·물약·간식·물고기·버프·무료 뽑기) + v100 도감 신규 등록 연계
//  · state.zoneDlc.events: { active, nextSpawnAt, historyCount, byZone } — v102 마스코트 퀘스트에서 참여 횟수 재사용
//
// 데이터·로직·뷰(HTML 문자열)를 담는다. 1초 틱에서는 배지·칩·안내 칩·모달의 카운트다운 글자만 제자리 갱신하고
// 월드 전체 innerHTML은 다시 그리지 않는다. CSS mask / will-change 없음.

import { isZoneUnlocked } from './zones.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon, niconForEmoji, iconText } from './icons.js';
// v109: 깜짝 이벤트 참여 보상 → 보유 고양이 하트 호감도 +3
import { addAffectionToOwned, absorbHearts } from './cozyLife.js';
import { getCodexItem, getCodexItems, recordCodexItem } from './zoneCodex.js';
import {
  ensureZoneDlcState, ensureZoneDlcDaily, applyBuff, BUFF_DEFS,
  POTIONS, CAMP_SNACKS, FISH, getStarGainMultiplier, getGachaDailyView,
  createDefaultZoneEventsShape
} from './zoneActivities.js';

// ===== 타이밍 상수 =====
export const EVENT_SPAWN_MIN_MS = 3 * 60 * 1000;      // 이벤트 종료 후 다음 이벤트까지 최소 3분
export const EVENT_SPAWN_MAX_MS = 5 * 60 * 1000;      // 최대 5분
export const EVENT_DURATION_MIN_MS = 10 * 60 * 1000;  // 이벤트 유지 10분
export const EVENT_DURATION_MAX_MS = 15 * 60 * 1000;  // 최대 15분

export const EVENT_ZONE_ORDER = ['lab', 'tent', 'karaoke', 'arcade'];

export const EVENT_ZONE_META = {
  lab: { id: 'lab', icon: '🧪', label: '실험실', name: '반짝 실험실' },
  tent: { id: 'tent', icon: '🔥', label: '캠핑장', name: '모닥불 캠핑장' },
  karaoke: { id: 'karaoke', icon: '🎤', label: '노래방', name: '냥냥 노래방' },
  arcade: { id: 'arcade', icon: '🕹️', label: '게임존', name: '레트로 게임존' }
};

// ===== 돌발 깜짝 이벤트 템플릿 8종 (존당 2종) =====
export const ZONE_EVENT_TEMPLATES = [
  // 🧪 반짝 실험실
  {
    id: 'lab_fairy',
    zoneId: 'lab',
    icon: '🧚',
    title: '반짝 요정 연구원의 방문',
    short: '요정의 선물',
    cta: '별가루와 물약 받기',
    desc: '반짝이는 날개를 단 요정 연구원이 실험실 창가에 내려앉았어요! 별가루와 비밀 물약 한 병을 선물로 남기고 갑니다.',
    rewardItems: [
      { icon: '★', label: '소망 별 대량 (+35 · 별 배율 적용)' },
      { icon: '🧪', label: '무료 물약 1개 (황금 젤리 · 반짝 에너지 · 행운 별빛 중 하나)' },
      { icon: '📖', label: '물약 도감 신규 등록 기회' }
    ]
  },
  {
    id: 'lab_bubble',
    zoneId: 'lab',
    icon: '🫧',
    title: '황금 버블 폭주 타임',
    short: '황금 버블 폭주',
    cta: '황금 버블 터뜨리기',
    desc: '황금빛 버블이 실험실 천장까지 부글부글 쏟아져요! 톡톡 터뜨리면 젤리와 에너지가 쏟아지고, 희귀 연구 수집품이 숨어 있을지도 몰라요.',
    rewardItems: [
      { icon: '🐾', label: '발바닥 젤리 +2,800' },
      { icon: '⚡', label: '마법 에너지 +8' },
      { icon: '🔮', label: '희귀 연구 수집품 확률 기회 (무지개 결정 플라스크 20% · 별빛 연구 수첩 12%)' }
    ]
  },
  // 🔥 모닥불 캠핑장
  {
    id: 'tent_guest',
    zoneId: 'tent',
    icon: '🐈',
    title: '희귀 손님 고양이 모닥불 도착!',
    short: '희귀 손님 방문',
    cta: '손님 맞이하기',
    desc: '모닥불 곁에 낯선 손님 고양이가 포근하게 앉아 있어요! 함께 나눌 특별 간식과 별, 하트를 가득 남기고 갔어요.',
    rewardItems: [
      { icon: '🍡', label: '특별 간식 1개 (마시멜로 꼬치 · 호수 생선구이 · 별빛 스튜)' },
      { icon: '★', label: '소망 별 +20 (별 배율 적용)' },
      { icon: '♥', label: '하트 +30' },
      { icon: '🏮', label: '황금 모닥불 랜턴 발견 기회 (20%)' }
    ]
  },
  {
    id: 'tent_fish',
    zoneId: 'tent',
    icon: '🏆',
    title: '황금 어군 떼 출현',
    short: '황금 어군 떼',
    cta: '황금 잉어 잡기',
    desc: '호수 수면이 황금빛으로 반짝여요! 황금 어군 떼가 몰려와 전설의 황금 잉어를 만날 절호의 기회가 찾아왔어요.',
    rewardItems: [
      { icon: '🏆', label: '황금 잉어 ×1 (도감 등록)' },
      { icon: '🐾', label: '발바닥 젤리 +2,200' }
    ]
  },
  // 🎤 냥냥 노래방
  {
    id: 'karaoke_concert',
    zoneId: 'karaoke',
    icon: '🎸',
    title: '깜짝 게릴라 콘서트',
    short: '게릴라 콘서트',
    cta: '응원봉 흔들기',
    desc: '무대 조명이 깜짝 켜지고 게릴라 콘서트가 시작됐어요! 다 같이 응원하면 별이 쏟아지고 응원 버프가 켜져요.',
    rewardItems: [
      { icon: '★', label: '소망 별 대량 (+30 · 별 배율 적용)' },
      { icon: '🎤', label: '응원 버프 · 전체 수익 +80% · 10분' },
      { icon: '🎫', label: '황금 콘서트 티켓 도감 등록' }
    ]
  },
  {
    id: 'karaoke_moon',
    zoneId: 'karaoke',
    icon: '🌙',
    title: '달빛 앙코르 타임',
    short: '달빛 앙코르',
    cta: '앙코르 한 곡',
    desc: '달빛이 무대 위로 쏟아지는 앙코르 타임! 한 곡 더 부르면 별과 젤리, 달콤한 기분 보너스가 찾아와요.',
    rewardItems: [
      { icon: '★', label: '소망 별 +18 (별 배율 적용)' },
      { icon: '🐾', label: '발바닥 젤리 +1,800' },
      { icon: '🌙', label: '달빛 앙코르 기분 보너스 · 전체 수익 +25% · 5분' },
      { icon: '💿', label: '달빛 LP 레코드 도감 등록' }
    ]
  },
  // 🕹️ 레트로 게임존
  {
    id: 'arcade_capsule',
    zoneId: 'arcade',
    icon: '🎁',
    title: '럭키 캡슐 보너스 타임',
    short: '럭키 캡슐 타임',
    cta: '럭키 캡슐 열기',
    desc: '게임존 캡슐 머신이 반짝반짝! 오늘의 무료 뽑기가 다시 충전되고, 대량의 별과 젤리가 함께 쏟아져요.',
    rewardItems: [
      { icon: '★', label: '소망 별 대량 (+32 · 별 배율 적용)' },
      { icon: '🐾', label: '발바닥 젤리 +2,600' },
      { icon: '🎁', label: '오늘의 무료 뽑기 1회 충전 (이미 남아 있으면 보너스 젤리 +1,200)' }
    ]
  },
  {
    id: 'arcade_treasure',
    zoneId: 'arcade',
    icon: '🧰',
    title: '레트로 대박 보물상자',
    short: '레트로 보물상자',
    cta: '보물상자 열기',
    desc: '게임기 아래 묻혀 있던 레트로 보물상자가 활짝 열렸어요! 젤리와 에너지, 그리고 게임존 한정 기념품이 쏟아져요.',
    rewardItems: [
      { icon: '🐾', label: '발바닥 젤리 +3,200' },
      { icon: '⚡', label: '마법 에너지 +10' },
      { icon: '🏆', label: '게임존 한정 기념품/수집품 기회 (45% · 없으면 보너스 젤리 +1,500)' }
    ]
  }
];

const TEMPLATE_BY_ID = {};
for (const t of ZONE_EVENT_TEMPLATES) TEMPLATE_BY_ID[t.id] = t;

export function getEventTemplate(templateId) {
  return TEMPLATE_BY_ID[templateId] || null;
}

export function getEventTemplates(zoneId = 'all') {
  if (!zoneId || zoneId === 'all') return ZONE_EVENT_TEMPLATES.slice();
  return ZONE_EVENT_TEMPLATES.filter(t => t.zoneId === zoneId);
}

// ===== 공통 유틸 =====
function escapeHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fmtNum(n) {
  const safe = Number.isFinite(Number(n)) ? Number(n) : 0;
  const num = Math.floor(safe);
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 10000) return (num / 1000).toFixed(1) + 'K';
  return num.toLocaleString('ko-KR');
}

function toNonNegInt(v, max = 999999) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

function clampRoll(rng) {
  const v = Number(typeof rng === 'function' ? rng() : rng);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(0.9999, v));
}

function pickOne(arr, rng) {
  const r = clampRoll(rng);
  return arr[Math.min(arr.length - 1, Math.floor(r * arr.length))];
}

export function formatEventRemaining(ms) {
  const total = Math.max(0, Math.ceil(Number(ms) / 1000) || 0);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function getEventSpawnGapMs(rng = Math.random) {
  const r = clampRoll(rng);
  return EVENT_SPAWN_MIN_MS + Math.floor(r * (EVENT_SPAWN_MAX_MS - EVENT_SPAWN_MIN_MS));
}

export function getEventDurationMs(rng = Math.random) {
  const r = clampRoll(rng);
  return EVENT_DURATION_MIN_MS + Math.floor(r * (EVENT_DURATION_MAX_MS - EVENT_DURATION_MIN_MS));
}

// ===== 상태 기본값 · 정제 =====
export function createDefaultZoneEventsState() {
  return createDefaultZoneEventsShape();
}

// 활성 이벤트가 유효한지(템플릿·존 일치·해금 존) 검증한다. 만료된 유효 이벤트는 남겨 두어 틱이 정리하게 한다.
export function sanitizeZoneEventsState(raw, now = Date.now(), opts = {}) {
  const out = createDefaultZoneEventsShape();
  if (!raw || typeof raw !== 'object') return out;

  out.historyCount = toNonNegInt(raw.historyCount, 999999);
  const bz = raw.byZone && typeof raw.byZone === 'object' ? raw.byZone : {};
  for (const zid of EVENT_ZONE_ORDER) out.byZone[zid] = toNonNegInt(bz[zid], 999999);
  if (EVENT_ZONE_ORDER.includes(raw.lastZoneId)) out.lastZoneId = raw.lastZoneId;
  const ns = Number(raw.nextSpawnAt);
  if (Number.isFinite(ns) && ns > 0) out.nextSpawnAt = Math.min(ns, now + 24 * 3600 * 1000);

  const unlocked = Array.isArray(opts.unlockedZones) ? new Set(opts.unlockedZones) : null;
  const a = raw.active;
  let dropped = false;
  if (a && typeof a === 'object') {
    const tpl = getEventTemplate(a.templateId);
    const zoneId = a.zoneId;
    const startedAt = Number(a.startedAt);
    const endsAt = Number(a.endsAt);
    const zoneOk = EVENT_ZONE_ORDER.includes(zoneId) && (!unlocked || unlocked.has(zoneId));
    if (tpl && tpl.zoneId === zoneId && zoneOk
      && Number.isFinite(startedAt) && startedAt > 0
      && Number.isFinite(endsAt) && endsAt > startedAt) {
      const dur = Math.min(endsAt - startedAt, EVENT_DURATION_MAX_MS);
      const id = typeof a.id === 'string' && a.id.trim() ? a.id.trim().slice(0, 80) : `evt_${startedAt}_${zoneId}_${tpl.id}`;
      const clean = {
        id, zoneId, templateId: tpl.id, startedAt, endsAt: startedAt + dur,
        claimed: !!a.claimed
      };
      const claimedAt = Number(a.claimedAt);
      if (Number.isFinite(claimedAt) && claimedAt > 0) clean.claimedAt = claimedAt;
      out.active = clean;
    } else if (a) {
      dropped = true;
    }
  }
  if (dropped) out.nextSpawnAt = 0; // 망가진/잠긴 존 이벤트는 버리고 새 이벤트를 바로 띄울 수 있게
  return out;
}

// state.zoneDlc.events를 항상 유효한 형태로 보장한다 (해금 존 목록 반영)
// 틱·참여 처리 중에 같은 객체 참조를 계속 쓰므로, 기존 events 객체를 제자리에서 갱신한다.
export function ensureZoneEventsState(state, now = Date.now()) {
  const z = ensureZoneDlcState(state);
  const unlockedZones = Array.isArray(state.unlockedZones) ? state.unlockedZones : ['village'];
  const clean = sanitizeZoneEventsState(z.events, now, { unlockedZones });
  if (z.events && typeof z.events === 'object') {
    const target = z.events;
    for (const key of Object.keys(target)) {
      if (!(key in clean)) delete target[key];
    }
    Object.assign(target, clean);
    return target;
  }
  z.events = clean;
  return clean;
}

function peekEvents(state) {
  const e = state && state.zoneDlc && state.zoneDlc.events;
  if (!e || typeof e !== 'object') return createDefaultZoneEventsState();
  return e;
}

// ===== 활성 이벤트 조회 =====
// 지금 화면에 떠야 하는(미완료·유효 시간·해금 존) 활성 이벤트. 없으면 null. template가 붙어 돌아온다.
export function getActiveZoneEvent(state, now = Date.now()) {
  const e = peekEvents(state).active;
  if (!e || typeof e !== 'object') return null;
  if (e.claimed) return null;
  if (!(Number(e.endsAt) > now)) return null;
  if (!EVENT_ZONE_ORDER.includes(e.zoneId)) return null;
  if (!isZoneUnlocked(state, e.zoneId)) return null;
  const template = getEventTemplate(e.templateId);
  if (!template || template.zoneId !== e.zoneId) return null;
  return { ...e, template };
}

export function getZoneIdOfActiveEvent(state, now = Date.now()) {
  const e = getActiveZoneEvent(state, now);
  return e ? e.zoneId : null;
}

export function getActiveZoneEventForZone(state, zoneId, now = Date.now()) {
  const e = getActiveZoneEvent(state, now);
  return e && e.zoneId === zoneId ? e : null;
}

// v102 마스코트 퀘스트용 요약 (누적 참여 횟수·존별 참여 횟수)
export function getZoneEventsSummary(state) {
  const e = peekEvents(state);
  const byZone = { lab: 0, tent: 0, karaoke: 0, arcade: 0 };
  for (const zid of EVENT_ZONE_ORDER) byZone[zid] = toNonNegInt(e.byZone && e.byZone[zid], 999999);
  return {
    historyCount: toNonNegInt(e.historyCount, 999999),
    byZone,
    totalParticipations: toNonNegInt(e.historyCount, 999999),
    active: e.active ? { ...e.active } : null
  };
}

// ===== 발생 스케줄 =====
// 해금된 존 중 한 곳에 새 이벤트를 띄운다. 직전 존은 가능하면 피한다.
export function spawnZoneEvent(state, now = Date.now(), rng = Math.random) {
  const events = ensureZoneEventsState(state, now);
  const zoneIds = EVENT_ZONE_ORDER.filter(id => isZoneUnlocked(state, id));
  if (!zoneIds.length) {
    events.nextSpawnAt = 0;
    return null;
  }
  let candidates = zoneIds;
  if (zoneIds.length > 1 && events.lastZoneId && zoneIds.includes(events.lastZoneId)) {
    candidates = zoneIds.filter(id => id !== events.lastZoneId);
  }
  const zoneId = pickOne(candidates, rng);
  const templates = getEventTemplates(zoneId);
  const template = pickOne(templates, rng);
  const durationMs = getEventDurationMs(rng);
  events.active = {
    id: `evt_${now}_${zoneId}_${template.id}`,
    zoneId,
    templateId: template.id,
    startedAt: now,
    endsAt: now + durationMs,
    claimed: false
  };
  events.nextSpawnAt = 0;
  events.lastZoneId = zoneId;
  return events.active;
}

// 1초 틱에서 호출. 이벤트 만료 정리 → 다음 예약 시각이 되면 해금 존에 1건 발생.
// 반환: { changed, spawned, expired, active } — changed가 true일 때만 저장·DOM 배지/칩을 제자리 반영한다.
export function tickZoneEvents(state, now = Date.now(), rng = Math.random) {
  const events = ensureZoneEventsState(state, now);
  let changed = false;
  let spawned = null;
  let expired = null;

  const active = events.active;
  if (active && !active.claimed && active.endsAt <= now) {
    expired = { ...active };
    events.active = null;
    // 방금(3분 안) 끝났으면 3~5분 뒤 다음 이벤트를 예약.
    // 30분 이상 방치처럼 한참 전에 끝났다면 돌아왔을 때 바로 1건만 새로 연다(스팸 없음).
    const awayMs = now - active.endsAt;
    events.nextSpawnAt = awayMs >= EVENT_SPAWN_MIN_MS ? 0 : now + getEventSpawnGapMs(rng);
    changed = true;
  }

  const current = events.active;
  const canSpawn = !current || current.claimed || current.endsAt <= now;
  if (canSpawn && (!events.nextSpawnAt || events.nextSpawnAt <= now)) {
    const unlocked = EVENT_ZONE_ORDER.some(id => isZoneUnlocked(state, id));
    if (unlocked) {
      const before = JSON.stringify(events.active);
      spawned = spawnZoneEvent(state, now, rng);
      if (spawned && JSON.stringify(events.active) !== before) changed = true;
    } else if (events.nextSpawnAt !== 0) {
      events.nextSpawnAt = 0;
      changed = true;
    }
  }
  return { changed, spawned, expired, active: events.active };
}

// ===== 보상 지급 =====
function applyEventRewards(state, template, now, rng, maxEnergy) {
  const z = ensureZoneDlcState(state);
  const events = z.events || createDefaultZoneEventsState();
  const starMult = getStarGainMultiplier(state, now);
  const rewards = [];
  const newCodex = [];

  const addJelly = (amount, name = '발바닥 젤리') => {
    const gain = Math.max(0, Math.floor(amount));
    state.jelly = (state.jelly || 0) + gain;
    if (state.stats) state.stats.totalJellyEarned = (state.stats.totalJellyEarned || 0) + gain;
    rewards.push({ type: 'jelly', icon: '🐾', name, amount: gain, text: `🐾 +${fmtNum(gain)}` });
    return gain;
  };
  const addStars = (base) => {
    const gain = Math.max(0, Math.round(base * starMult));
    state.stars = (state.stars || 0) + gain;
    rewards.push({
      type: 'stars', icon: '★', name: '소망 별', amount: gain,
      text: `★ +${fmtNum(gain)}${starMult > 1 ? ` (×${starMult})` : ''}`
    });
    return gain;
  };
  const addEnergy = (amount) => {
    const before = state.energy || 0;
    state.energy = Math.min(maxEnergy + 30, before + amount);
    const gain = Math.max(0, state.energy - before);
    rewards.push({ type: 'energy', icon: '⚡', name: '마법 에너지', amount: gain, text: gain > 0 ? `⚡ +${gain}` : '⚡ 이미 가득!' });
    return gain;
  };
  const addHearts = (amount) => {
    const gain = Math.max(0, Math.floor(amount));
    // v113: 하트 재화는 호감도 XP로 흡수
    absorbHearts(state, gain);
    rewards.push({ type: 'hearts', icon: '♥', name: '호감도', amount: gain, text: `♥ 호감도 +${fmtNum(gain)}` });
    return gain;
  };
  const recordCodex = (itemId) => {
    const rec = recordCodexItem(state, itemId, now);
    if (!rec.ok) return null;
    if (rec.isNew) newCodex.push(rec.item);
    return rec;
  };
  const addPotion = (potion) => {
    z.inventory[potion.id] = toNonNegInt(z.inventory[potion.id], 99) + 1;
    const rec = recordCodex(potion.id);
    rewards.push({
      type: 'potion', icon: potion.icon, name: potion.name, amount: 1,
      text: `${potion.icon} ${potion.name} ×1${rec && rec.isNew ? ' · 📖 NEW' : ''}`,
      desc: potion.short
    });
  };
  const addSnack = (snack) => {
    z.inventory[snack.id] = toNonNegInt(z.inventory[snack.id], 99) + 1;
    rewards.push({
      type: 'snack', icon: snack.icon, name: snack.name, amount: 1,
      text: `${snack.icon} ${snack.name} ×1`, desc: snack.short
    });
  };
  const addFish = (fish) => {
    z.ingredients[fish.id] = toNonNegInt(z.ingredients[fish.id], 9999) + 1;
    const rec = recordCodex(fish.id);
    rewards.push({
      type: 'fish', icon: fish.icon, name: fish.name, amount: 1,
      text: `${fish.icon} ${fish.name} ×1${rec && rec.isNew ? ' · 📖 NEW' : ''}`,
      desc: fish.desc
    });
  };
  const addCodexDrop = (itemId) => {
    const item = getCodexItem(itemId);
    if (!item) return null;
    const rec = recordCodex(itemId);
    if (!rec) return null;
    rewards.push({
      type: 'codex', icon: item.icon, name: item.name, amount: 1,
      text: `📖 ${item.icon} ${item.name}${rec.isNew ? ' · NEW' : ''}`, desc: item.desc
    });
    return rec;
  };
  const addBuffReward = (def, mult, extraText) => {
    applyBuff(state, def, mult, now);
    rewards.push({
      type: 'buff', icon: def.icon, name: def.name,
      text: extraText || `${def.icon} ${def.name} · ${Math.round((mult - 1) * 100)}% · ${Math.round(def.durationSec / 60)}분`
    });
  };

  if (template.id === 'lab_fairy') {
    addStars(6);
    const potion = pickOne(POTIONS, rng);
    addPotion(potion);
  } else if (template.id === 'lab_bubble') {
    addJelly(1100);
    addEnergy(8);
    const r = clampRoll(rng);
    if (r < 0.20) addCodexDrop('lab_crystal_flask');
    else if (r < 0.32) addCodexDrop('lab_star_notebook');
  } else if (template.id === 'tent_guest') {
    const r = clampRoll(rng);
    const snack = r < 0.40 ? CAMP_SNACKS[0] : (r < 0.80 ? CAMP_SNACKS[1] : CAMP_SNACKS[2]);
    addSnack(snack);
    addStars(4);
    addHearts(30);
    if (clampRoll(rng) < 0.20) addCodexDrop('camp_golden_lantern');
  } else if (template.id === 'tent_fish') {
    const fish = FISH.find(f => f.id === 'fish_gold') || FISH[FISH.length - 1];
    addFish(fish);
    addJelly(900);
  } else if (template.id === 'karaoke_concert') {
    addStars(6);
    addBuffReward(BUFF_DEFS.karaoke_support, 1.8, '🎤 응원 버프 · 전체 수익 +80% · 10분');
    addCodexDrop('karaoke_ticket_gold');
  } else if (template.id === 'karaoke_moon') {
    addStars(3);
    addJelly(700);
    addBuffReward(BUFF_DEFS.event_encore_mood, 1.25, '🌙 달빛 앙코르 기분 보너스 · 전체 수익 +25% · 5분');
    addCodexDrop('karaoke_vinyl_moon');
  } else if (template.id === 'arcade_capsule') {
    ensureZoneDlcDaily(state, now);
    const daily = getGachaDailyView(state, now);
    addStars(6);
    addJelly(1000);
    if (daily.freeUsed) {
      z.daily.arcadeFreeUsed = false;
      rewards.push({
        type: 'ticket', icon: '🎁', name: '무료 뽑기권', amount: 1,
        text: '🎁 오늘의 무료 뽑기 1회 충전!', desc: '게임존 캡슐 뽑기에서 무료로 뽑아 보세요!'
      });
    } else {
      addJelly(500, '보너스 젤리');
      rewards.push({
        type: 'ticket', icon: '🎁', name: '무료 뽑기권', amount: 1,
        text: '🎁 무료 뽑기 사용 가능', desc: '오늘의 무료 뽑기는 이미 열려 있어요!'
      });
    }
  } else if (template.id === 'arcade_treasure') {
    addJelly(1200);
    addEnergy(10);
    const r = clampRoll(rng);
    const unowned = getCodexItems('arcade').filter(t => !z.trophies[t.id]);
    if (r < 0.45 && unowned.length) {
      const trophy = pickOne(unowned, rng);
      const prev = z.trophies[trophy.id];
      z.trophies[trophy.id] = { count: (prev && prev.count ? prev.count : 0) + 1, firstAt: (prev && prev.firstAt) || now };
      const rec = recordCodex(trophy.id);
      rewards.push({
        type: 'trophy', icon: trophy.icon, name: trophy.name, amount: 1,
        text: `🏆 ${trophy.icon} ${trophy.name} ×1${rec && rec.isNew ? ' · 📖 NEW' : ''}`, desc: trophy.desc
      });
    } else {
      addJelly(600, '보너스 젤리');
    }
  }

  return { rewards, newCodex, starMult, historyCount: events.historyCount };
}

// 이벤트 참여(원탭) → 즉시 보상 지급 + 완료 표시 + 다음 이벤트 예약.
export function claimZoneEvent(state, eventId, now = Date.now(), opts = {}) {
  const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
  const maxEnergy = Number.isFinite(Number(opts.maxEnergy)) ? Number(opts.maxEnergy) : 50;
  const z = ensureZoneDlcState(state);
  const events = ensureZoneEventsState(state, now);
  const active = events.active;
  if (!active) return { ok: false, reason: 'none' };
  if (eventId && active.id !== eventId) return { ok: false, reason: 'mismatch' };
  if (active.claimed) return { ok: false, reason: 'claimed' };
  if (!(Number(active.endsAt) > now)) return { ok: false, reason: 'expired' };
  if (!isZoneUnlocked(state, active.zoneId)) return { ok: false, reason: 'locked' };
  const template = getEventTemplate(active.templateId);
  if (!template || template.zoneId !== active.zoneId) return { ok: false, reason: 'unknown' };

  const result = applyEventRewards(state, template, now, rng, maxEnergy);
  addAffectionToOwned(state, 3);

  active.claimed = true;
  active.claimedAt = now;
  events.historyCount = toNonNegInt(events.historyCount, 999999) + 1;
  events.byZone[active.zoneId] = toNonNegInt(events.byZone[active.zoneId], 999999) + 1;
  events.nextSpawnAt = now + getEventSpawnGapMs(rng);
  events.lastZoneId = active.zoneId;

  return {
    ok: true,
    event: { ...active },
    template,
    rewards: result.rewards,
    newCodex: result.newCodex,
    starMult: result.starMult,
    historyCount: events.historyCount,
    byZone: { ...events.byZone },
    nextSpawnAt: events.nextSpawnAt,
    buffActive: result.rewards.some(r => r.type === 'buff')
  };
}

// ===== 뷰 (HTML 문자열) =====

// 하단 독 존 탭 `!` 배지 — renderNav/in-place 동기화에서 hidden만 토글한다
export function renderZoneEventBadge(show = true) {
  return `<span class="zone-event-badge" data-zone-event-badge${show ? '' : ' hidden'} aria-hidden="true">!</span>`;
}

// 존 안 `✨ 이벤트 참여` 칩 (활동 칩 아래)
export function renderZoneEventChip(state, zoneId, now = Date.now()) {
  if (!isZoneUnlocked(state, zoneId)) return '';
  const ev = getActiveZoneEventForZone(state, zoneId, now);
  if (!ev) return '';
  const tpl = ev.template;
  const meta = EVENT_ZONE_META[zoneId] || { icon: '🎪', label: zoneId };
  return `<button type="button" class="zone-event-chip zeum-theme-${zoneId}" data-action="open-zone-event" data-zone="${zoneId}" data-event-id="${escapeHtml(ev.id)}" aria-label="${escapeHtml(meta.label)} 깜짝 이벤트 참여 열기">
      <span class="zec-spark" aria-hidden="true">${nicon('sparkle')}</span>
      <span class="zec-text">
        <strong>이벤트 참여</strong>
        <small>${niconForEmoji(tpl.icon)} ${escapeHtml(tpl.short)}</small>
      </span>
      <span class="zec-time" data-event-ends="${ev.endsAt}">${formatEventRemaining(ev.endsAt - now)}</span>
    </button>`;
}

// 메인 마을 상단 1줄 안내 칩 (탭하면 해당 존으로 카메라 이동)
export function renderVillageEventBanner(state, now = Date.now()) {
  const ev = getActiveZoneEvent(state, now);
  if (!ev) return '';
  const tpl = ev.template;
  const meta = EVENT_ZONE_META[ev.zoneId] || { icon: '🎪', label: ev.zoneId };
  return `<button type="button" class="wm-event-banner zeum-theme-${ev.zoneId}" data-action="zone-event-banner" data-zone="${ev.zoneId}" aria-label="${escapeHtml(meta.label)} 깜짝 이벤트로 이동">
      <span class="wm-eb-ico" aria-hidden="true">${niconForEmoji(tpl.icon)}</span>
      <strong class="wm-eb-main">${niconForEmoji(meta.icon)} ${meta.label} 깜짝 이벤트</strong>
      <span class="wm-eb-sub">${escapeHtml(tpl.title)}</span>
      <span class="wm-eb-time" data-event-ends="${ev.endsAt}">${formatEventRemaining(ev.endsAt - now)}</span>
      <span class="wm-eb-go" aria-hidden="true">›</span>
    </button>`;
}

function renderEventResultView(state, result, now) {
  const tpl = result.template;
  const rewards = Array.isArray(result.rewards) ? result.rewards : [];
  const newCodex = Array.isArray(result.newCodex) ? result.newCodex : [];
  const meta = EVENT_ZONE_META[tpl.zoneId] || { icon: '🎪', label: tpl.zoneId };
  const nextText = result.nextSpawnAt ? formatEventRemaining(Math.max(0, result.nextSpawnAt - now)) : '';
  return `
    <div class="zeum-body is-result">
      <div class="zeum-burst" aria-hidden="true"><span>✦</span><span>✨</span><span>★</span><span>✨</span><span>✦</span></div>
      <div class="zeum-result-hero" aria-hidden="true">${niconForEmoji(tpl.icon)}</div>
      <span class="zeum-result-badge">${nicon('sparkle')} 이벤트 참여 완료!</span>
      <h4 class="zeum-result-title">${escapeHtml(tpl.title)}</h4>
      <div class="zeum-result-pills">
        ${rewards.map(r => `<span class="zeum-pill type-${r.type}">${iconText(escapeHtml(r.text))}</span>`).join('')}
      </div>
      ${newCodex.length ? `<div class="zeum-codex-new">${nicon('book')} 도감 신규 등록! ${newCodex.map(i => `${niconForEmoji(i.icon)} ${escapeHtml(i.name)}`).join(' · ')}</div>` : ''}
      <p class="zeum-result-note">${niconForEmoji(meta.icon)} ${escapeHtml(meta.label)} 돌발 이벤트 누적 참여 <strong>${result.historyCount}회</strong>${nextText ? ` · 다음 이벤트까지 약 ${nextText}` : ''}</p>
      <button type="button" class="zeum-cta" data-action="close-modal">마을로 돌아가기</button>
    </div>`;
}

// 돌발 깜짝 이벤트 카드 모달 (수채화 크림 톤)
export function renderZoneEventModal(state, modal = {}, ctx = {}) {
  const now = Number.isFinite(Number(ctx.now)) ? Number(ctx.now) : Date.now();
  const result = ctx.result || null;
  const tpl = result && result.template ? result.template : null;
  const zoneId = (tpl && tpl.zoneId) || modal.zoneId || '';
  const meta = EVENT_ZONE_META[zoneId] || { icon: '🎪', label: '마을' };

  if (result && result.ok !== false && tpl) {
    return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card modal-pop zone-event-modal is-result zeum-theme-${zoneId}" role="dialog" aria-label="${escapeHtml(tpl.title)} 참여 완료">
        <div class="zeum-head">
          <div class="zeum-head-title">
            <span class="zeum-head-ico" aria-hidden="true">${niconForEmoji(tpl.icon)}</span>
            <div>
              <span class="zeum-badge">${niconForEmoji(meta.icon)} ${escapeHtml(meta.label)} · 돌발 깜짝 이벤트</span>
              <h3>${escapeHtml(tpl.title)}</h3>
            </div>
          </div>
          <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${nicon('close')}</button>
        </div>
        ${renderEventResultView(state, result, now)}
      </div>
    </div>`;
  }

  const ev = getActiveZoneEvent(state, now);
  if (!ev || (modal.zoneId && ev.zoneId !== modal.zoneId) || (modal.eventId && ev.id !== modal.eventId)) {
    return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card modal-pop zone-event-modal is-ended zeum-theme-${zoneId}" role="dialog" aria-label="깜짝 이벤트 종료">
        <div class="zeum-head">
          <div class="zeum-head-title">
            <span class="zeum-head-ico" aria-hidden="true">${nicon('cloud')}</span>
            <div>
              <span class="zeum-badge">돌발 깜짝 이벤트</span>
              <h3>이벤트가 막을 내렸어요</h3>
            </div>
          </div>
          <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${nicon('close')}</button>
        </div>
        <div class="zeum-body is-ended">
          <div class="zeum-result-hero" aria-hidden="true">${nicon('cloud')}</div>
          <p class="zeum-desc">아쉽지만 이번 깜짝 이벤트는 끝났어요. 3~5분 뒤 새로운 깜짝 이벤트가 다시 찾아올 거예요!</p>
          <button type="button" class="zeum-cta" data-action="close-modal">확인</button>
        </div>
      </div>
    </div>`;
  }

  const eMeta = EVENT_ZONE_META[ev.zoneId] || meta;
  const eTpl = ev.template;
  const items = Array.isArray(eTpl.rewardItems) ? eTpl.rewardItems : [];
  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card modal-pop zone-event-modal zeum-theme-${ev.zoneId}" role="dialog" aria-label="${escapeHtml(eTpl.title)}">
        <div class="zeum-head">
          <div class="zeum-head-title">
            <span class="zeum-head-ico" aria-hidden="true">${niconForEmoji(eTpl.icon)}</span>
            <div>
              <span class="zeum-badge">${niconForEmoji(eMeta.icon)} ${escapeHtml(eMeta.label)} · 돌발 깜짝 이벤트</span>
              <h3>${escapeHtml(eTpl.title)}</h3>
            </div>
          </div>
          <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${nicon('close')}</button>
        </div>
        <div class="zeum-body">
          <div class="zeum-hero-wrap" aria-hidden="true">
            <span class="zeum-hero-ring"></span>
            <span class="zeum-hero-ico">${niconForEmoji(eTpl.icon)}</span>
          </div>
          <div class="zeum-timer"><span>${nicon('hourglass')} 남은 시간</span><strong data-event-ends="${ev.endsAt}">${formatEventRemaining(ev.endsAt - now)}</strong></div>
          <p class="zeum-desc">${escapeHtml(eTpl.desc)}</p>
          <div class="zeum-rewards">
            <div class="zeum-rewards-title">${nicon('gift')} 참여 보상</div>
            <ul>${items.map(it => `<li><span class="zeum-rw-ico" aria-hidden="true">${niconForEmoji(it.icon)}</span><span>${iconText(escapeHtml(it.label))}</span></li>`).join('')}</ul>
          </div>
          <button type="button" class="zeum-cta" data-action="claim-zone-event" data-event-id="${escapeHtml(ev.id)}">${nicon('sparkle')} ${escapeHtml(eTpl.cta)}</button>
          <button type="button" class="zeum-later" data-action="close-modal">나중에 참여할게요</button>
        </div>
      </div>
    </div>`;
}
