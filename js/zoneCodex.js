// 냥이네 마법의 레시피 - v100 「존 DLC 2단계: 존 한정 수집품 & 도감 영구 보너스」
//  · 4개 존(실험실·캠핑장·노래방·게임존) 한정 수집품 20종(존당 5종)
//  · 수집 도감 모달(전체 / 실험실 / 캠핑장 / 노래방 / 게임존 탭)
//  · 영구 도감 보너스(v113 밸런스): 각 존 3종 달성 → 전체 수익 +3% / 5종 올클리어 → 전체 수익 +5% + 별 획득 +5%
//    (4개 존 올클리어 시 전체 수익 +32% = 3종 12% + 5종 20%, 별 획득 +20%)
//
// 이 모듈은 DOM·다른 게임 모듈에 의존하지 않는 순수 데이터·로직·뷰(HTML 문자열)다.
// state.zoneDlc.codex 안에 발견 기록({ count, firstAt })과 미확인 NEW 목록(unseen)을 저장한다.
// v101/v102에서 getZoneCodexSummary(state)의 결과를 그대로 활용할 수 있다.
// v127: 도감 리본·탭·수집품 아이콘을 '고양이와 스프' 감성 커스텀 아이콘 세트로 통일한다.
import { nicon, niconForEmoji } from './icons.js';

export const CODEX_TOTAL = 20;
export const CODEX_ZONE_ORDER = ['lab', 'tent', 'karaoke', 'arcade'];

export const ZONE_CODEX_ZONES = [
  { id: 'all', label: '전체', icon: '📖' },
  { id: 'lab', label: '실험실', icon: '🧪' },
  { id: 'tent', label: '캠핑장', icon: '🔥' },
  { id: 'karaoke', label: '노래방', icon: '🎤' },
  { id: 'arcade', label: '게임존', icon: '🕹️' }
];

// 등급 배지 (v99 게임존 뽑기 등급 색과 통일)
export const CODEX_GRADES = {
  common: { key: 'common', label: '일반', color: '#8A7A68', bg: '#F6F1E8' },
  rare: { key: 'rare', label: '레어', color: '#2F7DC2', bg: '#EAF3FC' },
  epic: { key: 'epic', label: '에픽', color: '#7A4BC2', bg: '#F2EBFC' },
  legend: { key: 'legend', label: '전설', color: '#C98A12', bg: '#FFF4D6' }
};

// 존별 마일스톤 영구 보너스 (합연산)
// v113: 승수 곱연산 축소 — 존 3종 달성 +3% CPS · 5종 올클리어 +5% CPS + 별 +5% (4존 올클리어 최대 +32% CPS · 별 +20%)
export const CODEX_MILESTONES = {
  three: { count: 3, cpsPct: 3, starPct: 0, label: '3종 달성' },
  five: { count: 5, cpsPct: 5, starPct: 5, label: '5종 올클리어' }
};

// 존 한정 수집품 20종 (존당 정확히 5종) — id는 v99 활동 아이템 ID와 그대로 이어진다
export const ZONE_CODEX_ITEMS = [
  // 🧪 반짝 실험실 (5종): 기존 물약 3종 + 조제 시 희귀 드롭 연구 수집품 2종
  {
    id: 'potion_energy', zoneId: 'lab', name: '반짝 에너지 엘릭서', icon: '⚡', grade: 'common',
    hint: '실험실에서 물약을 조제하면 발견',
    desc: '톡 쏘는 민트빛 엘릭서. 마법 에너지를 30 즉시 회복해요.'
  },
  {
    id: 'potion_gold', zoneId: 'lab', name: '황금 젤리 물약', icon: '🌟', grade: 'rare',
    hint: '실험실에서 물약을 조제하면 발견',
    desc: '반짝이는 황금빛 물약. 10분간 전체 젤리 수익이 2배.'
  },
  {
    id: 'potion_luck', zoneId: 'lab', name: '행운 별빛 포션', icon: '✨', grade: 'rare',
    hint: '실험실에서 물약을 조제하면 발견',
    desc: '별가루가 반짝이는 보랏빛 포션. 10분간 별 획득 +50%.'
  },
  {
    id: 'lab_crystal_flask', zoneId: 'lab', name: '무지개 결정 플라스크', icon: '🔮', grade: 'epic',
    hint: '물약 조제 시 희귀 발견 (12%)',
    desc: '일곱 빛깔 결정이 자라난 연구 플라스크. 실험실의 자랑이에요!'
  },
  {
    id: 'lab_star_notebook', zoneId: 'lab', name: '별빛 연구 수첩', icon: '📓', grade: 'legend',
    hint: '물약 조제 시 아주 희귀 발견 (8%)',
    desc: '밤하늘 별자리가 저절로 그려지는 신비한 연구 수첩.'
  },

  // 🔥 모닥불 캠핑장 (5종): 기존 물고기 3종 + 낚시/요리 발견품 2종
  {
    id: 'fish_silver', zoneId: 'tent', name: '은빛 붕어', icon: '🐟', grade: 'common',
    hint: '모닥불 캠핑장 호수 낚시 성공',
    desc: '반짝이는 은비늘 붕어. 호수 낚시의 기본이죠.'
  },
  {
    id: 'fish_star', zoneId: 'tent', name: '별빛 송어', icon: '✨', grade: 'rare',
    hint: '모닥불 캠핑장 호수 낚시 성공',
    desc: '몸에 별가루가 흐르는 송어. 별빛 스튜의 주재료!'
  },
  {
    id: 'fish_gold', zoneId: 'tent', name: '황금 잉어', icon: '🏆', grade: 'epic',
    hint: '호수 낚시에서 가운데 반짝 구역 성공',
    desc: '호수 속 전설의 황금 잉어. 빅 찬스 때 자주 만나요.'
  },
  {
    id: 'camp_golden_lantern', zoneId: 'tent', name: '황금 모닥불 랜턴', icon: '🏮', grade: 'epic',
    hint: '모닥불 요리 완성 시 가끔 발견 (15%)',
    desc: '모닥불 불씨를 담아 밤길을 밝혀 주는 황금 랜턴.'
  },
  {
    id: 'camp_pinecone_badge', zoneId: 'tent', name: '별빛 솔방울 배지', icon: '🌰', grade: 'legend',
    hint: '호수 낚시 중 아주 가끔 발견 (8%)',
    desc: '별빛이 반짝이는 솔방울로 만든 캠핑장 명예 배지.'
  },

  // 🎤 냥냥 노래방 (5종): 공연 등급·누적 달성 트로피·응원 수집품
  {
    id: 'karaoke_mic_silver', zoneId: 'karaoke', name: '은빛 마이크', icon: '🎙️', grade: 'common',
    hint: '노래방 공연을 완료하면 발견',
    desc: '첫 무대의 설렘이 담긴 은빛 마이크.'
  },
  {
    id: 'karaoke_ticket_gold', zoneId: 'karaoke', name: '황금 콘서트 티켓', icon: '🎫', grade: 'rare',
    hint: '노래방 A등급 이상 달성',
    desc: '앵콜이 터진 무대의 황금 초대권.'
  },
  {
    id: 'karaoke_ribbon_s', zoneId: 'karaoke', name: 'S등급 응원 리본', icon: '🎀', grade: 'epic',
    hint: '노래방 S등급 달성',
    desc: '전설의 가수에게만 주는 반짝이는 응원 리본.'
  },
  {
    id: 'karaoke_vinyl_moon', zoneId: 'karaoke', name: '달빛 LP 레코드', icon: '💿', grade: 'epic',
    hint: '노래방 공연 누적 5회 달성',
    desc: '달빛 아래에서 한 곡이 자꾸 생각나는 LP 레코드.'
  },
  {
    id: 'karaoke_crown_idol', zoneId: 'karaoke', name: '전설 아이돌 왕관', icon: '👑', grade: 'legend',
    hint: '노래방 S등급 누적 3회 달성',
    desc: '무대를 빛낸 전설의 가수에게 내리는 왕관.'
  },

  // 🕹️ 레트로 게임존 (5종): v99 게임존 한정 기념품 5종 그대로 연결
  {
    id: 'trophy_arcade_pixel_cat', zoneId: 'arcade', name: '픽셀 고양이 트로피', icon: '🏆', grade: 'epic',
    hint: '게임존 캡슐 뽑기 전설(3%)에서 발견',
    desc: '게임존 한정 · 반짝이는 픽셀 트로피.'
  },
  {
    id: 'trophy_arcade_golden_claw', zoneId: 'arcade', name: '황금 집게 인형', icon: '🧸', grade: 'rare',
    hint: '게임존 캡슐 뽑기 전설(3%)에서 발견',
    desc: '게임존 한정 · 황금 집게가 잡아 올린 인형.'
  },
  {
    id: 'trophy_arcade_neon_open', zoneId: 'arcade', name: '네온 OPEN 간판', icon: '🪧', grade: 'rare',
    hint: '게임존 캡슐 뽑기 전설(3%)에서 발견',
    desc: '게임존 한정 · 밤마다 반짝이는 네온 간판.'
  },
  {
    id: 'trophy_arcade_retro_cart', zoneId: 'arcade', name: '레트로 게임팩', icon: '💾', grade: 'epic',
    hint: '게임존 캡슐 뽑기 전설(3%)에서 발견',
    desc: '게임존 한정 · 추억의 8비트 게임팩.'
  },
  {
    id: 'trophy_arcade_lucky_paw', zoneId: 'arcade', name: '행운의 발바닥 메달', icon: '🥇', grade: 'legend',
    hint: '게임존 캡슐 뽑기 전설(3%)에서 발견',
    desc: '게임존 한정 · 행운을 부르는 금빛 메달.'
  }
];

const CODEX_BY_ID = {};
for (const item of ZONE_CODEX_ITEMS) CODEX_BY_ID[item.id] = item;

// ===== 발견 확률 (활동 모듈에서 사용) =====
// 🧪 물약 조제 1회당 연구 수집품 발견 기회 (total 20%)
export const LAB_RESEARCH_DROPS = [
  { id: 'lab_crystal_flask', chance: 0.12 },
  { id: 'lab_star_notebook', chance: 0.08 }
];
// 🔥 호수 낚시 성공 시 솔방울 배지 / 모닥불 요리 완성 시 황금 랜턴
export const CAMP_FISH_DROP = { id: 'camp_pinecone_badge', chance: 0.08 };
export const CAMP_COOK_DROP = { id: 'camp_golden_lantern', chance: 0.15 };

function clampRoll(rng) {
  const v = Number(typeof rng === 'function' ? rng() : rng);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(0.9999, v));
}

// 조제 시 research 수집품 1종이 나올지 결정 (없으면 null)
export function rollLabResearchDrop(rng = Math.random) {
  const r = clampRoll(rng);
  let acc = 0;
  for (const d of LAB_RESEARCH_DROPS) {
    acc += d.chance;
    if (r < acc) return d.id;
  }
  return null;
}

export function rollChanceDrop(drop, rng = Math.random) {
  if (!drop || !drop.id) return null;
  return clampRoll(rng) < drop.chance ? drop.id : null;
}

// ===== 상태 기본값 · 정제 =====
export function createDefaultCodexState() {
  return { discovered: {}, unseen: [] };
}

function toNonNegInt(v, max = 99999) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

// 구세이브(codex 없음)도 기본값으로 안전하게 병합. 모르는 id·잘못된 값은 버린다.
export function sanitizeCodexState(raw, now = Date.now()) {
  const out = createDefaultCodexState();
  if (!raw || typeof raw !== 'object') return out;
  const src = raw.discovered && typeof raw.discovered === 'object' ? raw.discovered : {};
  for (const [id, v] of Object.entries(src)) {
    if (!CODEX_BY_ID[id]) continue;
    let count = 0;
    let firstAt = now;
    if (typeof v === 'number') {
      count = v;
    } else if (v && typeof v === 'object') {
      count = v.count;
      const fa = Number(v.firstAt);
      if (Number.isFinite(fa) && fa > 0) firstAt = fa;
    }
    count = toNonNegInt(count, 99999);
    if (count > 0) out.discovered[id] = { count, firstAt };
  }
  if (Array.isArray(raw.unseen)) {
    for (const id of raw.unseen) {
      if (CODEX_BY_ID[id] && out.discovered[id] && !out.unseen.includes(id)) out.unseen.push(id);
    }
  }
  return out;
}

// 항상 안전한 codex 객체를 보장한다 (state.zoneDlc가 없어도 최소 형태로 만든다)
export function ensureCodexState(state) {
  if (!state || typeof state !== 'object') return createDefaultCodexState();
  if (!state.zoneDlc || typeof state.zoneDlc !== 'object') state.zoneDlc = {};
  if (!state.zoneDlc.codex || typeof state.zoneDlc.codex !== 'object') {
    state.zoneDlc.codex = createDefaultCodexState();
  }
  const c = state.zoneDlc.codex;
  if (!c.discovered || typeof c.discovered !== 'object') c.discovered = {};
  if (!Array.isArray(c.unseen)) c.unseen = [];
  return c;
}

// 상태를 바꾸지 않고 읽기만 하는 안전 뷰
function peekCodex(state) {
  const c = state && state.zoneDlc && state.zoneDlc.codex;
  if (!c || typeof c !== 'object') return { discovered: {}, unseen: [] };
  return {
    discovered: c.discovered && typeof c.discovered === 'object' ? c.discovered : {},
    unseen: Array.isArray(c.unseen) ? c.unseen.filter(id => CODEX_BY_ID[id]) : []
  };
}

// ===== 수집품 조회 · 기록 =====
export function getCodexItem(itemId) {
  return CODEX_BY_ID[itemId] || null;
}

export function getCodexItems(zoneId = 'all') {
  if (!zoneId || zoneId === 'all') return ZONE_CODEX_ITEMS.slice();
  return ZONE_CODEX_ITEMS.filter(it => it.zoneId === zoneId);
}

export function isCodexDiscovered(state, itemId) {
  const codex = peekCodex(state);
  return !!(CODEX_BY_ID[itemId] && codex.discovered[itemId] && toNonNegInt(codex.discovered[itemId].count) > 0);
}

export function getZoneCodexEntry(state, itemId) {
  const codex = peekCodex(state);
  const e = codex.discovered[itemId];
  if (!e || toNonNegInt(e.count) <= 0) return null;
  return { count: toNonNegInt(e.count, 99999), firstAt: Number.isFinite(Number(e.firstAt)) ? Number(e.firstAt) : 0 };
}

// 수집품 1종 기록. 처음 발견이면 isNew=true, unseen(NEW 배지) 목록에 추가.
export function recordCodexItem(state, itemId, now = Date.now()) {
  const item = CODEX_BY_ID[itemId];
  if (!item) return { ok: false, reason: 'unknown' };
  const codex = ensureCodexState(state);
  const prev = codex.discovered[itemId];
  const prevCount = prev ? toNonNegInt(typeof prev === 'number' ? prev : prev.count, 99999) : 0;
  const isNew = prevCount <= 0;
  const prevFirstAt = prev && typeof prev === 'object' ? Number(prev.firstAt) : NaN;
  const firstAt = Number.isFinite(prevFirstAt) && prevFirstAt > 0 ? prevFirstAt : now;
  const entry = { count: Math.min(99999, prevCount + 1), firstAt };
  codex.discovered[itemId] = entry;
  if (isNew && !codex.unseen.includes(itemId)) codex.unseen.push(itemId);
  return {
    ok: true, isNew, item: getPublicItem(item), grade: CODEX_GRADES[item.grade] || CODEX_GRADES.common,
    count: entry.count, firstAt: entry.firstAt
  };
}

// 여러 항목을 한 번에 기록하고, 새로 발견된 항목만 newItems로 돌려준다.
export function recordCodexItems(state, itemIds, now = Date.now()) {
  const newItems = [];
  const records = [];
  for (const id of itemIds) {
    if (!id) continue;
    const rec = recordCodexItem(state, id, now);
    if (!rec.ok) continue;
    records.push(rec);
    if (rec.isNew) newItems.push(rec.item);
  }
  return { records, newItems };
}

// 도감을 열어 보면 NEW 배지를 지운다. 지운 개수를 반환.
export function getCodexUnseenIds(state) {
  return peekCodex(state).unseen.slice();
}

export function markCodexSeen(state) {
  const codex = ensureCodexState(state);
  const cleared = codex.unseen.length;
  codex.unseen = [];
  return cleared;
}

export function getCodexButtonBadge(state) {
  const unseenCount = peekCodex(state).unseen.length;
  return { unseenCount, hasNew: unseenCount > 0 };
}

function getPublicItem(item) {
  if (!item) return null;
  const g = CODEX_GRADES[item.grade] || CODEX_GRADES.common;
  return {
    id: item.id, zoneId: item.zoneId, name: item.name, icon: item.icon, grade: item.grade,
    gradeLabel: g.label, gradeColor: g.color, gradeBg: g.bg, hint: item.hint, desc: item.desc
  };
}

// ===== 영구 보너스 · 요약 (v101/v102 연계용 순수 헬퍼) =====
export function getZoneCodexZoneSummary(state, zoneId) {
  const codex = peekCodex(state);
  const items = getCodexItems(zoneId);
  const foundIds = items.filter(it => {
    const e = codex.discovered[it.id];
    return e && toNonNegInt(typeof e === 'number' ? e : e.count) > 0;
  }).map(it => it.id);
  const found = foundIds.length;
  const threeDone = found >= CODEX_MILESTONES.three.count;
  const allDone = found >= CODEX_MILESTONES.five.count;
  const cpsPct = (threeDone ? CODEX_MILESTONES.three.cpsPct : 0) + (allDone ? CODEX_MILESTONES.five.cpsPct : 0);
  const starPct = allDone ? CODEX_MILESTONES.five.starPct : 0;
  return {
    zoneId, total: items.length, found, foundIds,
    missingIds: items.filter(it => !foundIds.includes(it.id)).map(it => it.id),
    threeDone, allDone, cpsPct, starPct
  };
}

// 현재 도감 상태에서 적용 중인 영구 보너스 (합연산: 전체 수익 +%, 별 획득 +%)
export function getZoneCodexBonuses(state) {
  const zones = {};
  let cpsPct = 0;
  let starPct = 0;
  let found = 0;
  let threeZoneCount = 0;
  let clearedZoneCount = 0;
  for (const zoneId of CODEX_ZONE_ORDER) {
    const zs = getZoneCodexZoneSummary(state, zoneId);
    zones[zoneId] = zs;
    cpsPct += zs.cpsPct;
    starPct += zs.starPct;
    found += zs.found;
    if (zs.threeDone) threeZoneCount += 1;
    if (zs.allDone) clearedZoneCount += 1;
  }
  return {
    cpsPct, starPct,
    cpsMult: Math.round((1 + cpsPct / 100) * 1000) / 1000,
    starMult: Math.round((1 + starPct / 100) * 1000) / 1000,
    found, total: CODEX_TOTAL,
    threeZoneCount, clearedZoneCount, zones
  };
}

export function getZoneCodexIncomeMultiplier(state) {
  return getZoneCodexBonuses(state).cpsMult;
}

export function getZoneCodexStarMultiplier(state) {
  return getZoneCodexBonuses(state).starMult;
}

// v101/v102에서 그대로 쓰는 순수 요약: 달성 개수·존별 진행도·영구 보너스·미확인 NEW 수
export function getZoneCodexSummary(state) {
  const bonuses = getZoneCodexBonuses(state);
  const codex = peekCodex(state);
  const foundIds = [];
  for (const item of ZONE_CODEX_ITEMS) {
    const e = codex.discovered[item.id];
    if (e && toNonNegInt(typeof e === 'number' ? e : e.count) > 0) foundIds.push(item.id);
  }
  return {
    total: CODEX_TOTAL,
    found: bonuses.found,
    pct: CODEX_TOTAL > 0 ? Math.round((bonuses.found / CODEX_TOTAL) * 100) : 0,
    foundIds,
    zones: bonuses.zones,
    bonuses: {
      cpsPct: bonuses.cpsPct, starPct: bonuses.starPct,
      cpsMult: bonuses.cpsMult, starMult: bonuses.starMult
    },
    threeZoneCount: bonuses.threeZoneCount,
    clearedZoneCount: bonuses.clearedZoneCount,
    allCleared: bonuses.clearedZoneCount === CODEX_ZONE_ORDER.length,
    unseenCount: codex.unseen.length
  };
}

// ===== 뷰 (HTML 문자열) =====
function escapeHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function formatCodexDate(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return '-';
  try {
    return new Date(n + 9 * 3600 * 1000).toISOString().slice(0, 10);
  } catch (e) {
    return '-';
  }
}

function zoneMeta(zoneId) {
  return ZONE_CODEX_ZONES.find(z => z.id === zoneId) || { id: zoneId, label: zoneId, icon: '✦' };
}

// 존 활동 모달 헤더·도감 배너에 쓰는 「📖 존 도감」 버튼 (미확인 NEW 배지 포함)
export function renderZoneCodexButton(state, opts = {}) {
  const summary = getZoneCodexSummary(state);
  const badge = summary.unseenCount > 0
    ? `<span class="za-codex-new" data-codex-new>NEW${summary.unseenCount > 1 ? ` ${summary.unseenCount}` : ''}</span>`
    : '';
  return `<button type="button" class="za-codex-btn${opts.compact ? ' is-compact' : ''}" data-action="open-zone-codex" aria-label="존 수집 도감 열기">
    <span class="za-codex-btn-ico" aria-hidden="true">${nicon('book')}</span>
    <span class="za-codex-btn-lbl">존 도감</span>
    <span class="za-codex-btn-prog">${summary.found}/${summary.total}</span>
    ${badge}
  </button>`;
}

// 마을 게시판 '도감·쿠폰' 탭 상단의 존 수집 도감 입구 배너
export function renderZoneCodexBanner(state) {
  const summary = getZoneCodexSummary(state);
  const b = summary.bonuses;
  const bonusText = (b.cpsPct > 0 || b.starPct > 0)
    ? `영구 보너스 적용 중 · 전체 수익 +${b.cpsPct}% · 별 획득 +${b.starPct}%`
    : `4개 존 한정 수집품 20종 · 각 존 3종 달성 시 전체 수익 +${CODEX_MILESTONES.three.cpsPct}%`;
  const badge = summary.unseenCount > 0
    ? `<span class="za-codex-new" data-codex-new>NEW${summary.unseenCount > 1 ? ` ${summary.unseenCount}` : ''}</span>`
    : '';
  return `<button type="button" class="zc-banner" data-action="open-zone-codex" aria-label="존 수집 도감 열기">
    <span class="zc-banner-ico" aria-hidden="true">${nicon('book')}</span>
    <span class="zc-banner-main">
      <strong>존 수집 도감 <em>${summary.found} / ${summary.total}</em> ${badge}</strong>
      <small>${bonusText}</small>
    </span>
    <span class="zc-banner-arrow" aria-hidden="true">›</span>
  </button>`;
}

function renderCodexItemCard(item, codex, freshSet) {
  const entry = codex.discovered[item.id];
  const grade = CODEX_GRADES[item.grade] || CODEX_GRADES.common;
  if (!entry || toNonNegInt(entry.count) <= 0) {
    return `<div class="zc-item is-locked" data-codex-item="${item.id}">
      <div class="zc-item-top">
        <span class="zc-item-ico is-silhouette" aria-hidden="true">${niconForEmoji(item.icon)}</span>
        <span class="zc-grade is-mystery">???</span>
      </div>
      <strong class="zc-item-name">???</strong>
      <p class="zc-item-hint">${nicon('search')} ${escapeHtml(item.hint)}</p>
    </div>`;
  }
  const fresh = freshSet.has(item.id);
  return `<div class="zc-item is-found grade-${item.grade}${fresh ? ' is-fresh' : ''}" data-codex-item="${item.id}" style="--zc-grade:${grade.color}; --zc-grade-bg:${grade.bg};">
    <div class="zc-item-top">
      <span class="zc-item-ico" aria-hidden="true">${niconForEmoji(item.icon)}</span>
      <span class="zc-grade">${grade.label}</span>
      ${fresh ? '<span class="zc-new-chip">NEW</span>' : ''}
    </div>
    <strong class="zc-item-name">${escapeHtml(item.name)}</strong>
    <p class="zc-item-desc">${escapeHtml(item.desc)}</p>
    <div class="zc-item-meta"><span>첫 획득 ${formatCodexDate(entry.firstAt)}</span><span>누적 ×${toNonNegInt(entry.count, 99999)}</span></div>
  </div>`;
}

function renderZoneBlock(zoneId, summary, codex, freshSet) {
  const meta = zoneMeta(zoneId);
  const zs = summary.zones[zoneId];
  const items = getCodexItems(zoneId);
  const stateLabel = zs.allDone ? `올클리어 ${nicon('sparkle')}` : (zs.threeDone ? `3종 달성 ${nicon('check')}` : `${zs.found}/5`);
  return `<section class="zc-zone-block zone-${zoneId}">
    <div class="zc-zone-head">
      <strong>${niconForEmoji(meta.icon)} ${meta.label} 수집품</strong>
      <span>${stateLabel}</span>
    </div>
    <div class="zc-grid">
      ${items.map(it => renderCodexItemCard(it, codex, freshSet)).join('')}
    </div>
  </section>`;
}

function renderMilestoneStrip(summary) {
  const rows = CODEX_ZONE_ORDER.map(zoneId => {
    const meta = zoneMeta(zoneId);
    const zs = summary.zones[zoneId];
    const cls = zs.allDone ? 'is-clear' : (zs.threeDone ? 'is-three' : '');
    return `<div class="zc-mzone ${cls}">
      <span class="zc-mzone-name">${niconForEmoji(meta.icon)} ${meta.label} <em>${zs.found}/5</em></span>
      <span class="zc-mstone ${zs.threeDone ? 'done' : ''}">3종 수익 +${CODEX_MILESTONES.three.cpsPct}%</span>
      <span class="zc-mstone ${zs.allDone ? 'done' : ''}">5종 수익 +${CODEX_MILESTONES.five.cpsPct}% · 별 +${CODEX_MILESTONES.five.starPct}%</span>
    </div>`;
  }).join('');
  return `<div class="zc-zone-milestones">${rows}</div>`;
}

export function renderZoneCodexModal(state, modal = {}, ctx = {}) {
  const codex = peekCodex(state);
  const summary = getZoneCodexSummary(state);
  const b = summary.bonuses;
  const tab = ZONE_CODEX_ZONES.some(z => z.id === modal.tab) ? modal.tab : 'all';
  const freshIds = Array.isArray(modal.freshIds) ? modal.freshIds : [];
  const freshSet = new Set(freshIds);
  const bonusActive = b.cpsPct > 0 || b.starPct > 0;

  const tabsHtml = ZONE_CODEX_ZONES.map(z => {
    const prog = z.id === 'all' ? `${summary.found}/${summary.total}` : `${summary.zones[z.id].found}/5`;
    return `<button type="button" class="zc-tab ${tab === z.id ? 'active' : ''}" role="tab" aria-selected="${tab === z.id ? 'true' : 'false'}" data-action="zone-codex-tab" data-tab="${z.id}">
      <span>${niconForEmoji(z.icon)}</span> ${z.label} <em>${prog}</em>
    </button>`;
  }).join('');

  const contentHtml = tab === 'all'
    ? CODEX_ZONE_ORDER.map(zoneId => renderZoneBlock(zoneId, summary, codex, freshSet)).join('')
    : renderZoneBlock(tab, summary, codex, freshSet);

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card modal-pop zone-codex-modal" role="dialog" aria-label="존 수집 도감">
        <div class="zc-head">
          <div class="zc-head-title">
            <div class="v125-ribbon v125-ribbon-modal"><span class="v125-ribbon-tail l" aria-hidden="true"></span><span class="v125-ribbon-face"><span class="v125-ribbon-ico" aria-hidden="true">${nicon('book')}</span><strong class="v125-ribbon-text">존 수집 도감</strong></span><span class="v125-ribbon-tail r" aria-hidden="true"></span></div>
            <span class="zc-head-badge">존 한정 수집 도감</span>
          </div>
          <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${nicon('close')}</button>
        </div>
        <div class="zc-body">
          <section class="zc-summary">
            <div class="zc-summary-top">
              <span class="zc-progress-label">전체 진행도 <strong>${summary.found} / ${summary.total}</strong></span>
              <span class="zc-progress-pct">${summary.pct}%</span>
            </div>
            <div class="zc-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${summary.total}" aria-valuenow="${summary.found}"><span style="width:${summary.pct}%"></span></div>
            <div class="zc-bonus-total ${bonusActive ? 'is-active' : ''}">
              <div class="zc-bonus-total-head">${nicon('sparkle')} 현재 적용 중인 영구 도감 보너스</div>
              <div class="zc-bonus-numbers">
                <span class="zc-bonus-num is-cps"><small>전체 수익</small><strong>+${b.cpsPct}%</strong></span>
                <span class="zc-bonus-num is-star"><small>별 획득</small><strong>+${b.starPct}%</strong></span>
              </div>
              <p class="zc-bonus-note">${bonusActive
                ? `전체 수익 ×${b.cpsMult.toFixed(2)} · 별 획득 ×${b.starMult.toFixed(2)} 배율이 실제 수익·별 보상에 반영돼요!`
                : `아직 적용 중인 보너스가 없어요. 각 존에서 3종을 모으면 전체 수익 +${CODEX_MILESTONES.three.cpsPct}%, 5종을 모두 모으면 +${CODEX_MILESTONES.five.cpsPct}%와 별 +${CODEX_MILESTONES.five.starPct}%가 영구 적용돼요!`}</p>
              <div class="zc-bonus-counters">
                <span>3종 달성 존 <strong>${summary.threeZoneCount}/4</strong></span>
                <span>5종 올클리어 존 <strong>${summary.clearedZoneCount}/4</strong></span>
              </div>
            </div>
            ${renderMilestoneStrip(summary)}
          </section>
          <div class="zc-tabs-wrap"><div class="zc-tabs" role="tablist">${tabsHtml}</div></div>
          <div class="zc-content">${contentHtml}</div>
          <p class="zc-foot">각 존 <strong>3종 달성 → 전체 수익 +${CODEX_MILESTONES.three.cpsPct}%</strong> · <strong>5종 올클리어 → 전체 수익 +${CODEX_MILESTONES.five.cpsPct}% + 별 획득 +${CODEX_MILESTONES.five.starPct}%</strong>가 영구 적용돼요. 네 존을 모두 완성하면 전체 수익 <strong>+${CODEX_MILESTONES.three.cpsPct * 4 + CODEX_MILESTONES.five.cpsPct * 4}%</strong> · 별 <strong>+${CODEX_MILESTONES.five.starPct * 4}%</strong>!</p>
        </div>
      </div>
    </div>`;
}
