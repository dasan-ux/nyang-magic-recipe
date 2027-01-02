// 냥이네 마법의 레시피 — v141 PREVIEW: '요리 모험' (Cooking Adventure) 독립 모드
//  · 라이브 v140(main)은 건드리지 않고 preview/v141-adventure 브랜치에서만 도는 프리뷰 모드
//  · 실제 수채화 에셋 재사용: 고양이 스프라이트(assets/cats) · 4개 존 배경(assets/zones) ·
//    마법 가마솥(assets/world/spot-cauldron.webp, 뽑기 상자) · 신규 수채화 몬스터·보스 6종(assets/adventure) · 262종 의상 PNG·썸네일
//  · 프리뷰 전용 세이브(nyang_adventure_preview_v1)만 사용 — 라이브 세이브(nyang_attic_save_v1)는 읽지도 쓰지도 않는다.
//  · 컨셉: '고양이와 스프' 수채화 감성 × '메이플 키우기' 성장 루프 (요리력 CP · 크리 · 스킬 · AUTO · 장비 262종 · 뽑기 · 오늘 주문)
import { COSTUMES } from '../catalog.js';
import {
  COSTUME_PNG_MAP, COSTUME_THUMB_MAP,
  getCatImgPath, getCatAltName, renderCostumeOverlay
} from '../art/cats.js';
import { nicon } from '../icons.js';

// ─────────────────────────────────────────────────────────────
// 1) 상수 · 카탈로그
// ─────────────────────────────────────────────────────────────
const SAVE_KEY = 'nyang_adventure_preview_v1';
const BOSS_TIME_LIMIT = 20;          // BOSS 제한 시간(초)
const STAGES_PER_CHAPTER = 5;        // 매 5번째 스테이지가 BOSS
const FEVER_MS = 8000;
const GOLD_MS = 8000;
const RALLY_MS = 10000;
const MAX_ENHANCE = 15;
const PULL_COST_1 = 30;
const PULL_COST_5 = 140;

// 실제 카탈로그 262종(기본 모습 'none' 제외) — 1:1 로 PNG·썸네일이 존재한다
const POOL = COSTUMES.filter((c) => c.id !== 'none' && COSTUME_PNG_MAP[c.id]);
const POOL_BY_ID = new Map(POOL.map((c) => [c.id, c]));

// 5등급: 일반 → 고급 → 희귀 → 영웅 → 전설 (bonusPct 컷으로 262종을 매끄럽게 5단 피라미드로 나눈다: 78/72/54/39/19)
const TIERS = [
  { id: 'common',    label: '일반', color: '#8A94A6', soft: '#EEF1F5', order: 1, rate: 0.50, mult: 1.0 },
  { id: 'uncommon',  label: '고급', color: '#3E9A63', soft: '#E4F4EA', order: 2, rate: 0.27, mult: 1.5 },
  { id: 'rare',      label: '희귀', color: '#3E7EDB', soft: '#E6EFFC', order: 3, rate: 0.15, mult: 2.2 },
  { id: 'epic',      label: '영웅', color: '#8B4AD6', soft: '#F1E8FB', order: 4, rate: 0.06, mult: 3.2 },
  { id: 'legendary', label: '전설', color: '#E0940F', soft: '#FFF1D2', order: 5, rate: 0.02, mult: 4.5 }
];
const TIER_BY_ID = Object.fromEntries(TIERS.map((t) => [t.id, t]));
function tierIdOf(item) {
  const bp = item?.bonusPct || 0;
  if (bp <= 16) return 'common';
  if (bp <= 22) return 'uncommon';
  if (bp <= 28) return 'rare';
  if (bp <= 34) return 'epic';
  return 'legendary';
}
function tierOfId(id) {
  const item = POOL_BY_ID.get(id);
  return item ? TIER_BY_ID[tierIdOf(item)] : TIER_BY_ID.common;
}

// 4개 존 배경(낮 = 일반 스테이지 / 밤 = BOSS 스테이지)을 챕터마다 순환
const ZONES = [
  { id: 'lab',     name: '반짝 실험실',   bgDay: './assets/zones/zone-lab-day.webp',     bgNight: './assets/zones/zone-lab.webp' },
  { id: 'camp',    name: '모닥불 캠핑장', bgDay: './assets/zones/zone-camp-day.webp',    bgNight: './assets/zones/zone-camp.webp' },
  { id: 'karaoke', name: '냥냥 노래방',   bgDay: './assets/zones/zone-karaoke-day.webp', bgNight: './assets/zones/zone-karaoke.webp' },
  { id: 'arcade',  name: '레트로 게임존', bgDay: './assets/zones/zone-arcade-day.webp',  bgNight: './assets/zones/zone-arcade.webp' }
];

// 실제 수채화 음식 에셋(assets/items/*.png) — 주문 접시
const DISHES = [
  { img: './assets/items/soup_1.png',   name: '새싹 허브 수프' },
  { img: './assets/items/soup_2.png',   name: '아기 당근 크림 수프' },
  { img: './assets/items/soup_3.png',   name: '단호박 벨벳 수프' },
  { img: './assets/items/soup_4.png',   name: '버섯 향 버터 스튜' },
  { img: './assets/items/soup_5.png',   name: '별빛 토마토 미네스트로네' },
  { img: './assets/items/soup_6.png',   name: '무지개 마법 잡탕' },
  { img: './assets/items/bakery_1.png', name: '고소한 밀가루 롤빵' },
  { img: './assets/items/bakery_2.png', name: '버터 크루아상' },
  { img: './assets/items/bakery_3.png', name: '딸기 마카롱' },
  { img: './assets/items/bakery_4.png', name: '메이플 팬케이크' },
  { img: './assets/items/bakery_5.png', name: '구름 치즈 케이크' },
  { img: './assets/items/tea_1.png',    name: '향긋한 찻잎 라떼' },
  { img: './assets/items/tea_2.png',    name: '복숭아 아이스티' },
  { img: './assets/items/tea_3.png',    name: '밀크티 플로트' },
  { img: './assets/items/tea_4.png',    name: '장미 허브차' },
  { img: './assets/items/tea_5.png',    name: '별빛 버블티' }
];
const BOSS_DISHES = [
  { img: './assets/items/gen_soup.png',   name: '전설의 황금 가마솥 잔치' },
  { img: './assets/items/gen_bakery.png', name: '여왕님의 디저트 만찬' },
  { img: './assets/items/gen_tea.png',    name: '별의 눈물 황금 티파티' }
];

// 실제 수채화 몬스터·보스 스프라이트 6종 (assets/adventure/*.webp — 투명 배경으로 컷아웃된 신규 수채화)
//  일반 스테이지: 3종 순환 / BOSS 스테이지(매 5번째): 챕터별 3종 거대 보스 순환
const MOB_SPRITES = [
  { id: 'jelly',  name: '딸기 젤리 슬라임', img: './assets/adventure/mob-jelly-slime.webp' },
  { id: 'butter', name: '버터 큐브 골렘',   img: './assets/adventure/mob-butter-golem.webp' },
  { id: 'pepper', name: '매운 고추 버섯',   img: './assets/adventure/mob-pepper-mushroom.webp' }
];
const BOSS_SPRITES = [
  { id: 'bear',   name: '대왕 미식가 곰',     img: './assets/adventure/boss-gourmet-bear.webp' },
  { id: 'dragon', name: '황금 트러플 드래곤', img: './assets/adventure/boss-truffle-dragon.webp' },
  { id: 'teapot', name: '마법 심판관 주전자', img: './assets/adventure/boss-teapot-guardian.webp' }
];

// 실제 수채화 고양이 8종 (assets/cats/*.webp)
const MAIN_CAT = 'mochi';
const HELPER_CAT = 'bori';
const EXTRA_CATS = ['cloud', 'peach'];

// 스탯 4종
const STAT_DEFS = [
  { id: 'power',    name: '요리력',   icon: 'paw',     base: 60,  growth: 1.16, sub: '기본 공격력 +28',      maxLv: 999,
    fmt: (lv) => `${110 + (lv - 1) * 28}` },
  { id: 'crit',     name: '크리 확률', icon: 'sparkle', base: 90,  growth: 1.17, sub: '+1.5%p (최대 75%)',   maxLv: 48,
    fmt: (lv) => `${(Math.min(0.75, 0.05 + (lv - 1) * 0.015) * 100).toFixed(1)}%` },
  { id: 'critMult', name: '크리 배율', icon: 'bolt',    base: 110, growth: 1.17, sub: '+0.12배',              maxLv: 999,
    fmt: (lv) => `×${(1.5 + (lv - 1) * 0.12).toFixed(2)}` },
  { id: 'speed',    name: '공격 속도', icon: 'hourglass', base: 80, growth: 1.16, sub: '+0.07회/초 (최대 4.0)', maxLv: 43,
    fmt: (lv) => `${Math.min(4.0, 1.1 + (lv - 1) * 0.07).toFixed(2)}/s` }
];

// 액티브 스킬 3종
const SKILLS = [
  { id: 'stir',  name: '불꽃 저어주기', icon: 'fire',    cd: 10000, cls: 'sk-fire',  desc: '즉시 6연타 버스트' },
  { id: 'gold',  name: '황금 양념',     icon: 'sparkle', cd: 18000, cls: 'sk-gold',  desc: '8초간 100% 크리 + 젤리 2배' },
  { id: 'rally', name: '냥이 총출동',   icon: 'paw',     cd: 24000, cls: 'sk-rally', desc: '10초간 3배 속도' }
];

// 오늘 주문(일일 미니 퀘스트)
const QUESTS = [
  { id: 'cook',    icon: 'fire',    label: '몬스터 공격 30번',      target: 30, stars: 30, jelly: 600 },
  { id: 'crit',    icon: 'sparkle', label: '크리티컬 공격 8번',      target: 8,  stars: 25, jelly: 500 },
  { id: 'boss',    icon: 'crown',   label: 'BOSS 격파 1번',        target: 1,  stars: 40, jelly: 900 },
  { id: 'pull',    icon: 'gift',    label: '장비 상자 뽑기 1번',     target: 1,  stars: 20, jelly: 300 },
  { id: 'enhance', icon: 'hammer',  label: '장비 강화 1번',         target: 1,  stars: 20, jelly: 400 }
];

// 프리뷰 시작 선물 — 실제 카탈로그 의상 10종(일반~전설) + 중복 2개 (합성·강화를 바로 체험)
const STARTER_INV = [
  ['chef', 1], ['ribbon', 2], ['rib_lavender', 1],
  ['hat_cat', 1], ['wizard', 1], ['mag_midnight', 1],
  ['crn_cherry', 1], ['aura_blossom', 1],
  ['crn_amber', 1],
  ['aura_aurora', 1]
];

// ─────────────────────────────────────────────────────────────
// 2) 유틸
// ─────────────────────────────────────────────────────────────
const $ = (sel, root = document) => root.querySelector(sel);
const fmt = (n) => Math.floor(Number(n) || 0).toLocaleString('ko-KR');
function kstDateKey(ts = Date.now()) {
  const d = new Date(ts + 9 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}
function readSave() {
  try { return localStorage.getItem(SAVE_KEY); } catch { return null; }
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// ─────────────────────────────────────────────────────────────
// 3) 상태
// ─────────────────────────────────────────────────────────────
let state = null;
let ui = {
  open: false, tab: 'stats', lastPaneTab: '', buyMult: 1,
  buffs: { goldUntil: 0, rallyUntil: 0, feverUntil: 0 },
  cooldowns: [0, 0, 0], fever: 0, feverShown: -1, feverOn: false,
  gacha: { busy: false, results: [], revealedCount: 0, showBeam: false },
  gachaTimers: [], lastMerge: [], lastCpShown: -1, lastJellyShown: -1, lastStarShown: -1,
  lastBuffDom: 0, lastSkillDom: 0, atkCursor: 0, enemyKey: '', floatLane: 0
};
let battle = null;
let root = null;
let els = {};
let running = false, rafId = 0, lastTs = 0, lastUiSync = 0;
let saveTimer = 0, bannerTimer = 0, toastTimer = 0;
let sceneW = 360, sceneH = 300;
const particles = [];
const bolts = [];
const rings = [];
let audioCtx = null;
let enemyReactTimer = 0, enemyEnterTimer = 0, enemyDownTimer = 0;

function defaultState() {
  const inv = {};
  for (const [id, count] of STARTER_INV) {
    if (POOL_BY_ID.has(id)) inv[id] = { count, enhance: 0 };
  }
  return {
    v: 1,
    stats: { power: 1, crit: 1, critMult: 1, speed: 1 },
    jelly: 30000,
    stars: 1200,
    stage: 1,
    bestStage: 1,
    equipped: inv.chef ? 'chef' : (Object.keys(inv)[0] || 'chef'),
    inventory: inv,
    sound: true,
    auto: true,
    daily: { dateKey: kstDateKey(), progress: { cook: 0, crit: 0, boss: 0, pull: 0, enhance: 0 }, claimed: {} },
    totals: { pulls: 0, merges: 0, stages: 0, crits: 0 }
  };
}

function loadState() {
  const raw = readSave();
  if (!raw) return defaultState();
  try {
    const p = JSON.parse(raw);
    const base = defaultState();
    const s = { ...base, ...p };
    s.stats = { ...base.stats, ...(p.stats || {}) };
    for (const d of STAT_DEFS) s.stats[d.id] = clamp(Math.floor(Number(s.stats[d.id]) || 1), 1, d.maxLv);
    s.jelly = Math.max(0, Math.floor(Number(s.jelly) || 0));
    s.stars = Math.max(0, Math.floor(Number(s.stars) || 0));
    s.stage = clamp(Math.floor(Number(s.stage) || 1), 1, 999);
    s.bestStage = Math.max(s.stage, Math.floor(Number(s.bestStage) || 1));
    s.sound = p.sound !== false;
    s.auto = p.auto !== false;
    const inv = {};
    if (p.inventory && typeof p.inventory === 'object') {
      for (const [id, v] of Object.entries(p.inventory)) {
        if (!POOL_BY_ID.has(id)) continue;
        const count = Math.max(0, Math.floor(Number(v && v.count) || 0));
        const enhance = clamp(Math.floor(Number(v && v.enhance) || 0), 0, MAX_ENHANCE);
        if (count > 0) inv[id] = { count, enhance };
      }
    }
    s.inventory = Object.keys(inv).length ? inv : base.inventory;
    s.equipped = (p.equipped && s.inventory[p.equipped]) ? p.equipped : (Object.keys(s.inventory)[0] || base.equipped);
    if (!s.inventory[s.equipped]) s.equipped = Object.keys(s.inventory)[0] || base.equipped;
    const today = kstDateKey();
    const d = (p.daily && typeof p.daily === 'object') ? p.daily : {};
    const fresh = d.dateKey === today;
    s.daily = {
      dateKey: today,
      progress: fresh ? { ...base.daily.progress, ...(d.progress || {}) } : { ...base.daily.progress },
      claimed: fresh ? { ...(d.claimed || {}) } : {}
    };
    s.totals = { ...base.totals, ...(p.totals || {}) };
    return s;
  } catch {
    return defaultState();
  }
}

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 250);
}
function flushSave() {
  clearTimeout(saveTimer);
  if (!state) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* 저장 공간 부족 등은 무시 */ }
}
function ensureDailyFresh() {
  const today = kstDateKey();
  if (state.daily.dateKey !== today) {
    state.daily = { dateKey: today, progress: { cook: 0, crit: 0, boss: 0, pull: 0, enhance: 0 }, claimed: {} };
  }
}
function dailyInc(metric, n = 1) {
  ensureDailyFresh();
  const q = QUESTS.find((x) => x.id === metric);
  const cap = q ? q.target : 9999;
  state.daily.progress[metric] = Math.min(cap, (state.daily.progress[metric] || 0) + n);
  updateQuestDot();
}

// ─────────────────────────────────────────────────────────────
// 4) 성장 공식
// ─────────────────────────────────────────────────────────────
function outfitBonus(id) {
  const item = POOL_BY_ID.get(id);
  if (!item) return 0;
  const e = (state.inventory[id] && state.inventory[id].enhance) || 0;
  return (item.bonusPct || 0) + e * 2;
}
function cpNow() {
  const base = 110 + (state.stats.power - 1) * 28;
  return Math.round(base * (1 + outfitBonus(state.equipped) / 100));
}
function critRate() { return Math.min(0.75, 0.05 + (state.stats.crit - 1) * 0.015); }
function critMult() { return +(1.5 + (state.stats.critMult - 1) * 0.12).toFixed(2); }
function attackSpeed() { return Math.min(4.0, 1.1 + (state.stats.speed - 1) * 0.07); }

function statCost(def, lv) { return Math.round(def.base * Math.pow(def.growth, lv - 1)); }
function statBulk(def, lv, mult) {
  let levels = 0, total = 0;
  for (let i = 0; i < mult; i++) {
    const l = lv + i;
    if (l >= def.maxLv) break;
    total += statCost(def, l);
    levels++;
  }
  return { levels, total };
}
function buyStat(id, mult) {
  const def = STAT_DEFS.find((d) => d.id === id);
  if (!def) return;
  const lv = state.stats[id];
  const { levels, total } = statBulk(def, lv, mult);
  if (!levels) { toast('이미 최대예요!'); return; }
  if (state.jelly < total) { toast('젤리가 부족해요'); sfx('deny'); return; }
  state.jelly -= total;
  state.stats[id] = lv + levels;
  sfx('upgrade');
  toast(`${def.name} +${levels} → ${def.fmt(state.stats[id])}`);
  updateHudCounters(true);
  renderPane();
  save();
}

function enhanceCost(id) {
  const e = (state.inventory[id] && state.inventory[id].enhance) || 0;
  return Math.round(160 * Math.pow(1.55, e) * tierOfId(id).mult);
}
function enhanceChance(e) {
  if (e < 3) return 0.95;
  if (e < 6) return 0.88;
  if (e < 9) return 0.80;
  if (e < 12) return 0.70;
  return 0.60;
}
function enhanceEquipped() {
  const id = state.equipped;
  const inv = state.inventory[id];
  const item = POOL_BY_ID.get(id);
  if (!inv || !item) return;
  if (inv.enhance >= MAX_ENHANCE) { toast('이미 최고 강화예요!'); return; }
  const cost = enhanceCost(id);
  if (state.jelly < cost) { toast('젤리가 부족해요'); sfx('deny'); return; }
  state.jelly -= cost;
  const ok = Math.random() < enhanceChance(inv.enhance);
  if (ok) {
    inv.enhance++;
    dailyInc('enhance', 1);
    sfx('enhance');
    vibrate(14);
    sparkleAtCenter(true);
    toast(`⭐ 강화 성공! ${item.name} +${inv.enhance}`);
  } else {
    // 실패해도 강화 단계는 절대 내려가지 않는다 (no downgrade on fail)
    sfx('fail');
    toast('강화 실패… 그래도 강화 단계는 그대로예요!');
  }
  updateHudCounters(true);
  renderPane();
  save();
}

function equipOutfit(id) {
  if (!state.inventory[id] || !POOL_BY_ID.has(id)) return;
  if (state.equipped === id) { toast('이미 장착 중이에요'); return; }
  state.equipped = id;
  sfx('equip');
  sparkleAtCenter(false);
  toast(`${POOL_BY_ID.get(id).name} 장착!`);
  updateHudCounters(true);
  renderCats();
  renderPane();
  save();
}
function autoEquipBest() {
  let best = null, bestBonus = -1;
  for (const id of Object.keys(state.inventory)) {
    if (!state.inventory[id] || state.inventory[id].count <= 0 || !POOL_BY_ID.has(id)) continue;
    const b = outfitBonus(id);
    if (b > bestBonus) { bestBonus = b; best = id; }
  }
  if (!best) return;
  if (best === state.equipped) { toast('이미 최고 보너스 장비를 장착 중!'); return; }
  equipOutfit(best);
}

// ── 합성: 같은 등급 3개 → 상위 등급 1개 (장착 중인 마지막 1개는 보호) ──
function mergeAvailability() {
  return TIERS.map((t, idx) => {
    let copies = 0;
    for (const [id, inv] of Object.entries(state.inventory)) {
      if (!inv || inv.count <= 0 || !POOL_BY_ID.has(id)) continue;
      if (tierIdOf(POOL_BY_ID.get(id)) !== t.id) continue;
      copies += inv.count - (id === state.equipped ? 1 : 0);
    }
    copies = Math.max(0, copies);
    return { id: t.id, label: t.label, count: copies, merges: idx < TIERS.length - 1 ? Math.floor(copies / 3) : 0 };
  });
}
function pickMergeCandidates(tierId) {
  const units = [];
  for (const [id, inv] of Object.entries(state.inventory)) {
    if (!inv || inv.count <= 0 || !POOL_BY_ID.has(id)) continue;
    const item = POOL_BY_ID.get(id);
    if (tierIdOf(item) !== tierId) continue;
    const usable = inv.count - (id === state.equipped ? 1 : 0);
    for (let k = 0; k < usable; k++) {
      units.push({ id, enhance: inv.enhance || 0, bonus: item.bonusPct || 0 });
    }
  }
  if (units.length < 3) return null;
  units.sort((a, b) => (a.enhance - b.enhance) || (a.bonus - b.bonus));
  return units.slice(0, 3).map((u) => u.id);
}
function mergeAll() {
  const results = [];
  for (let pass = 0; pass < 8; pass++) {
    let did = false;
    for (let ti = 0; ti < TIERS.length - 1; ti++) {
      const fromTier = TIERS[ti].id, toTier = TIERS[ti + 1].id;
      for (let guard = 0; guard < 12; guard++) {
        const pick = pickMergeCandidates(fromTier);
        if (!pick) break;
        let ok = true;
        for (const id of pick) { if (!state.inventory[id] || state.inventory[id].count <= 0) { ok = false; break; } }
        if (!ok) break;
        for (const id of pick) {
          state.inventory[id].count--;
          if (state.inventory[id].count <= 0) delete state.inventory[id];
        }
        const pool = POOL.filter((c) => tierIdOf(c) === toTier);
        const item = pool[Math.floor(Math.random() * pool.length)];
        const isNew = !state.inventory[item.id];
        if (isNew) state.inventory[item.id] = { count: 1, enhance: 0 };
        else state.inventory[item.id].count++;
        results.push({ id: item.id, isNew, from: fromTier, to: toTier });
        did = true;
      }
    }
    if (!did) break;
  }
  if (!results.length) { toast('합성할 의상 3개가 모자라요'); sfx('deny'); return; }
  state.totals.merges += results.length;
  ui.lastMerge = results.slice(0, 8);
  sfx('merge');
  vibrate([12, 26, 12]);
  sparkleAtCenter(true);
  const best = results.reduce((a, r) => (TIER_BY_ID[r.to].order > TIER_BY_ID[a.to].order ? r : a), results[0]);
  toast(`일괄 합성 완료! ${results.length}개 획득 · 최고 ${TIER_BY_ID[best.to].label} ${POOL_BY_ID.get(best.id).name}`);
  updateHudCounters(true);
  renderPane();
  save();
}

// ── 뽑기: 실제 262종 풀에서 등급 확률로 추첨 ──
function rollTierId() {
  const r = Math.random();
  let acc = 0;
  for (const t of TIERS) { acc += t.rate; if (r < acc) return t.id; }
  return 'legendary';
}
function clearGachaTimers() {
  for (const id of ui.gachaTimers) clearTimeout(id);
  ui.gachaTimers = [];
}
function startGacha(n) {
  if (ui.gacha.busy) return;
  const cost = n === 5 ? PULL_COST_5 : PULL_COST_1;
  if (state.stars < cost) { toast('별이 부족해요! 오늘 주문에서 별을 모아보세요'); sfx('deny'); return; }
  state.stars -= cost;
  const results = [];
  for (let i = 0; i < n; i++) {
    const tier = rollTierId();
    const pool = POOL.filter((c) => tierIdOf(c) === tier);
    const item = pool[Math.floor(Math.random() * pool.length)];
    const isNew = !state.inventory[item.id];
    if (isNew) state.inventory[item.id] = { count: 1, enhance: 0 };
    else state.inventory[item.id].count++;
    results.push({ id: item.id, isNew });
  }
  state.totals.pulls += 1;
  dailyInc('pull', 1);
  ui.gacha = { busy: true, results, revealedCount: 0, showBeam: false };
  renderPane();
  updateHudCounters();
  syncQuestUi();
  sfx('shake');
  vibrate(10);
  clearGachaTimers();
  ui.gachaTimers.push(setTimeout(() => {
    if (!ui.open) return;
    ui.gacha.showBeam = true;
    const box = document.getElementById('advGachaBox');
    if (box) { box.classList.remove('is-shaking'); box.classList.add('is-beam'); }
    sfx('gold');
  }, 620));
  ui.gachaTimers.push(setTimeout(() => revealGachaStep(0), 1180));
  save();
}
function revealGachaStep(i) {
  if (!ui.open) return;
  const results = ui.gacha.results;
  if (!ui.gacha.busy || i >= results.length) { finishGacha(); return; }
  ui.gacha.revealedCount = i + 1;
  const wrap = document.getElementById('advGachaResults');
  const card = wrap ? wrap.querySelector(`.adv-gacha-card[data-i="${i}"]`) : null;
  if (card) card.classList.add('is-shown');
  const t = tierOfId(results[i].id);
  sfx(t.order >= 4 ? 'legend' : 'pop');
  if (t.order >= 4) vibrate(18);
  ui.gachaTimers.push(setTimeout(() => revealGachaStep(i + 1), 240));
}
function finishGacha() {
  ui.gacha.busy = false;
  ui.gacha.revealedCount = ui.gacha.results.length;
  ui.gacha.showBeam = false;
  clearGachaTimers();
  renderPane();
  updateHudCounters();
  syncQuestUi();
  save();
}

// ── 오늘 주문 ──
function claimQuest(id) {
  const q = QUESTS.find((x) => x.id === id);
  if (!q) return;
  ensureDailyFresh();
  const prog = Math.min(q.target, state.daily.progress[q.id] || 0);
  if (prog < q.target || state.daily.claimed[q.id]) return;
  state.daily.claimed[q.id] = true;
  state.stars += q.stars;
  state.jelly += q.jelly;
  sfx('reward');
  vibrate([10, 24, 10]);
  rainRewards();
  toast(`오늘 주문 완료! 별 +${q.stars} · 젤리 +${fmt(q.jelly)}`);
  updateHudCounters(true);
  renderPane();
  updateQuestDot();
  save();
}
function updateQuestDot() {
  const dot = document.getElementById('advQuestDot');
  if (!dot || !state) return;
  ensureDailyFresh();
  const ready = QUESTS.some((q) => (state.daily.progress[q.id] || 0) >= q.target && !state.daily.claimed[q.id]);
  dot.hidden = !ready;
}
function syncQuestUi() {
  if (!els.pane) return;
  updateQuestDot();
  const listEl = document.getElementById('advQuestList');
  if (!listEl) return;
  ensureDailyFresh();
  let claimedN = 0;
  for (const q of QUESTS) {
    const prog = Math.min(q.target, state.daily.progress[q.id] || 0);
    const done = prog >= q.target;
    const claimed = !!state.daily.claimed[q.id];
    if (claimed) claimedN++;
    const bar = listEl.querySelector(`[data-qbar="${q.id}"]`);
    if (bar) bar.style.width = Math.round((prog / q.target) * 100) + '%';
    const pr = listEl.querySelector(`[data-qprog="${q.id}"]`);
    if (pr) pr.textContent = `${prog} / ${q.target}`;
    const card = listEl.querySelector(`[data-quest="${q.id}"]`);
    if (!card) continue;
    card.classList.toggle('is-done', done && !claimed);
    card.classList.toggle('is-claimed', claimed);
    const btn = card.querySelector('[data-adv="claim-quest"]');
    if (btn) {
      btn.disabled = !done || claimed;
      const label = claimed ? '받음' : done ? '받기' : '진행 중';
      if (btn.textContent !== label) btn.textContent = label;
      btn.classList.toggle('adv-btn-gold', done && !claimed);
    }
  }
  const headSub = listEl.parentElement && listEl.parentElement.querySelector('.adv-pane-head small');
  if (headSub) headSub.textContent = `${kstDateKey()} · 보상 ${claimedN}/${QUESTS.length} 수령`;
}

// ─────────────────────────────────────────────────────────────
// 5) 스테이지 · 전투
// ─────────────────────────────────────────────────────────────
function stageInfo(n) {
  const chapter = Math.floor((n - 1) / STAGES_PER_CHAPTER) + 1;
  const pos = ((n - 1) % STAGES_PER_CHAPTER) + 1;
  const zone = ZONES[(chapter - 1) % ZONES.length];
  const boss = pos === STAGES_PER_CHAPTER;
  const dish = boss ? BOSS_DISHES[(chapter - 1) % BOSS_DISHES.length] : DISHES[(n - 1) % DISHES.length];
  const enemy = boss ? BOSS_SPRITES[(chapter - 1) % BOSS_SPRITES.length] : MOB_SPRITES[(n - 1) % MOB_SPRITES.length];
  const hp = Math.round(320 * Math.pow(1.343, n - 1) * (boss ? 2.6 : 1));
  return { n, chapter, pos, zone, boss, dish, enemy, bg: boss ? zone.bgNight : zone.bgDay, hp };
}
function jellyPerHit() { return 1 + Math.floor(battle.stage / 5); }
function attacksPerSec() {
  const now = performance.now();
  let sp = attackSpeed();
  if (now < ui.buffs.rallyUntil) sp *= 3;
  if (now < ui.buffs.feverUntil) sp *= 1.5;
  return sp;
}

function startStage(n) {
  state.stage = clamp(Math.floor(Number(n) || 1), 1, 999);
  const info = stageInfo(state.stage);
  battle = {
    stage: state.stage, info, hpMax: info.hp, hp: info.hp, boss: info.boss,
    timeLeft: info.boss ? BOSS_TIME_LIMIT : 0, inBattle: true,
    pendingAt: 0, pendingKind: null, atkAcc: 0, lastTimerUi: 0
  };
  ui.atkCursor = 0;
  bolts.length = 0;
  rings.length = 0;
  if (els.bgImg && els.bgImg.dataset.src !== info.bg) {
    els.bgImg.src = info.bg;
    els.bgImg.dataset.src = info.bg;
  }
  if (els.stageLabel) els.stageLabel.textContent = `${info.chapter}-${info.pos}`;
  if (els.zoneName) els.zoneName.textContent = info.zone.name;
  if (els.bossChip) els.bossChip.hidden = !info.boss;
  if (els.bossTimer) els.bossTimer.hidden = !info.boss;
  if (els.bossTimer) els.bossTimer.classList.remove('is-low');
  if (els.enemyTitle) els.enemyTitle.textContent = info.enemy.name;
  if (els.orderCardName) els.orderCardName.textContent = info.dish.name;
  if (els.orderImg) { els.orderImg.src = info.dish.img; els.orderImg.alt = info.dish.name; }
  if (els.orderCard) els.orderCard.classList.toggle('is-boss', info.boss);
  if (els.scene) els.scene.classList.toggle('is-boss', info.boss);
  if (els.tapHint) els.tapHint.textContent = info.boss ? 'BOSS! 탭해서 공격!' : '탭해서 공격!';
  // 몬스터 / 보스 스프라이트 교체 (보스는 더 크게 + 황금·진홍 오라 + 왕관 + 머리 위 HP 바)
  if (els.enemy) els.enemy.classList.toggle('is-boss', !!info.boss);
  if (els.enemyCrown) els.enemyCrown.hidden = !info.boss;
  if (els.enemyName) els.enemyName.textContent = info.enemy.name;
  if (els.enemyImg) {
    if (els.enemyImg.dataset.src !== info.enemy.img) {
      els.enemyImg.src = info.enemy.img;
      els.enemyImg.dataset.src = info.enemy.img;
    }
    els.enemyImg.alt = info.enemy.name;
  }
  if (els.enemyBody) {
    els.enemyBody.classList.remove('is-hit', 'is-crit', 'is-powered', 'is-down');
    void els.enemyBody.offsetWidth;
    els.enemyBody.classList.add('is-enter');
    clearTimeout(enemyEnterTimer);
    enemyEnterTimer = setTimeout(() => { if (els.enemyBody) els.enemyBody.classList.remove('is-enter'); }, 420);
  }
  if (els.stageBar) {
    els.stageBar.classList.toggle('is-boss', !!info.boss);
    els.stageBar.classList.remove('is-enter');
    void els.stageBar.offsetWidth;
    els.stageBar.classList.add('is-enter');
  }
  updateHpDom(true);
  updateSkillDom();
  updateBuffDom();
  renderCats();
  if (info.boss) { sfx('boss'); showBanner(`BOSS ${info.enemy.name} 등장!`, 'danger', 1300); }
  else { sfx('pop'); showBanner(`${info.enemy.name} 등장!`, 'cream', 900); }
}

function updateHpDom(force = false) {
  if (!battle || !battle.info) return;
  const pct = battle.hpMax ? clamp((battle.hp / battle.hpMax) * 100, 0, 100) : 0;
  if (els.hpFill) els.hpFill.style.width = pct.toFixed(1) + '%';
  if (els.enemyHpFill) els.enemyHpFill.style.width = pct.toFixed(1) + '%';
  if (els.hpText) els.hpText.textContent = `${fmt(Math.ceil(battle.hp))} / ${fmt(battle.hpMax)}`;
  if (battle.boss) {
    const now = performance.now();
    if (force || now - (battle.lastTimerUi || 0) > 80) {
      battle.lastTimerUi = now;
      const tp = clamp((battle.timeLeft / BOSS_TIME_LIMIT) * 100, 0, 100);
      if (els.bossTimerVal) els.bossTimerVal.textContent = battle.timeLeft.toFixed(1) + 's';
      if (els.bossTimerFill) els.bossTimerFill.style.width = tp.toFixed(1) + '%';
      if (els.bossTimer) els.bossTimer.classList.toggle('is-low', battle.timeLeft <= 5);
    }
  }
}

function doHit(opts = {}) {
  if (!ui.open || !battle || !battle.inBattle) return;
  const now = performance.now();
  const gold = now < ui.buffs.goldUntil;
  const rally = now < ui.buffs.rallyUntil;
  const fever = now < ui.buffs.feverUntil;
  const crit = gold ? true : Math.random() < critRate();
  let mult = opts.mult || 1;
  if (fever) mult *= 2;
  if (rally) mult *= 1.2;
  let dmg = Math.max(1, Math.round(cpNow() * mult * (crit ? critMult() : 1)));
  const jellyGain = jellyPerHit() * (gold ? 2 : 1);
  state.jelly += jellyGain;
  dailyInc('cook', 1);
  if (crit) { state.totals.crits++; dailyInc('crit', 1); }
  if (!fever && battle.inBattle) {
    ui.fever = Math.min(100, ui.fever + (crit ? 7 : 2));
    if (ui.fever >= 100) startFever();
  }
  battle.hp = Math.max(0, battle.hp - dmg);

  // 좌표: 항상 몬스터/보스 몸통 위로 (탭 지점과 무관하게 일관된 타격감)
  const pt = enemyHitPoint(1);
  const fpt = enemyFloatPoint();
  addFloat(dmg, crit, fpt.x, fpt.y);
  spawnHitParticles(pt.x, pt.y, crit, fever, gold);
  spawnImpactRing(pt.x, pt.y, crit, fever || gold);
  reactEnemy(crit, fever || gold);
  const catEl = nextCatEl();
  if (catEl) {
    const from = catCastPoint(catEl);
    spawnBolt(from.x, from.y, pt.x, pt.y, crit, fever || gold);
    lungeCat(catEl);
  }
  sfx(crit ? 'crit' : 'hit');
  if (crit) vibrate(6);
  updateHpDom();
  updateHudCounters();
  if (battle.hp <= 0) onStageClear();
}

function startFever() {
  ui.fever = 100;
  ui.buffs.feverUntil = performance.now() + FEVER_MS;
  showBanner('FEVER! 냥이 폭주!', 'fever', 1300);
  sfx('fever');
  vibrate([16, 30, 16]);
  if (els.fever) els.fever.classList.add('is-active');
  burstAtEnemy({ count: 26, colors: ['#FFE066', '#FFB347', '#FFF3B0', '#FF8A5C'], speed: 220, size: 4.5, life: 1.0, star: true });
}

function onStageClear() {
  if (!battle.inBattle) return;
  battle.inBattle = false;
  const n = battle.stage;
  const info = battle.info;
  const jelly = Math.round(45 * Math.pow(1.24, n - 1) * (info.boss ? 1.8 : 1));
  const stars = info.boss ? 20 + info.chapter * 8 : 3 + Math.floor((n - 1) / 3);
  state.jelly += jelly;
  state.stars += stars;
  state.totals.stages++;
  if (info.boss) dailyInc('boss', 1);
  state.bestStage = Math.max(state.bestStage, n + 1);
  state.stage = n + 1;
  sfx(info.boss ? 'bossWin' : 'clear');
  vibrate(info.boss ? [22, 40, 22] : 14);
  if (els.enemyBody) {
    els.enemyBody.classList.add('is-down');
    clearTimeout(enemyDownTimer);
    enemyDownTimer = setTimeout(() => { if (els.enemyBody) els.enemyBody.classList.remove('is-down'); }, 1000);
  }
  burstAtEnemy({ count: info.boss ? 42 : 18, colors: info.boss ? ['#FFE066', '#FFD15C', '#FFF3B0', '#FFB347', '#FF9BB5'] : ['#FFE9A8', '#FFF6D8', '#FFD15C'], speed: info.boss ? 260 : 180, size: 4.5, life: 1.0, star: true });
  showBanner(info.boss ? `BOSS 클리어! 별 +${stars}` : `전투 승리! 별 +${stars}`, info.boss ? 'gold' : 'cream', 1200);
  toast(`젤리 +${fmt(jelly)} · 별 +${stars}`);
  battle.pendingAt = performance.now() + 1150;
  battle.pendingKind = 'advance';
  updateHudCounters(true);
  syncQuestUi();
  save();
}

function onBossFail() {
  if (!battle.inBattle) return;
  battle.inBattle = false;
  showBanner('시간 초과! 다시 도전할게요', 'danger', 1300);
  sfx('fail');
  vibrate([30, 60, 30]);
  battle.pendingAt = performance.now() + 1400;
  battle.pendingKind = 'retry';
}

function useSkill(i) {
  const sk = SKILLS[i];
  if (!sk) return;
  const now = performance.now();
  if (!battle || !battle.inBattle) return;
  if (now < (ui.cooldowns[i] || 0)) { toast('아직 쿨타임이에요'); return; }
  ui.cooldowns[i] = now + sk.cd;
  if (i === 0) {
    sfx('stir');
    vibrate(18);
    showBanner('불꽃 저어주기!', 'fire', 1000);
    burstAtEnemy({ count: 20, colors: ['#FF8A4C', '#FFB347', '#FFE066', '#FF5E3A'], speed: 200, size: 4.5, life: 0.8 });
    for (let k = 0; k < 6; k++) setTimeout(() => doHit({ mult: 1.25 }), k * 70);
  } else if (i === 1) {
    ui.buffs.goldUntil = now + GOLD_MS;
    sfx('gold');
    vibrate(12);
    showBanner('황금 양념 — 100% 크리 + 젤리 2배!', 'gold', 1200);
    burstAtEnemy({ count: 22, colors: ['#FFE066', '#FFD15C', '#FFF3B0'], speed: 200, size: 4.5, life: 0.9, star: true });
  } else {
    ui.buffs.rallyUntil = now + RALLY_MS;
    sfx('rally');
    vibrate([10, 30, 10]);
    showBanner('냥이 총출동 — 3배 속도!', 'rally', 1200);
    renderCats();
    burstAtEnemy({ count: 18, colors: ['#CDB8FF', '#FFD6EE', '#B8E4FF'], speed: 190, size: 4.5, life: 0.9 });
  }
  updateSkillDom();
  updateBuffDom();
}

// ─────────────────────────────────────────────────────────────
// 6) 이펙트 — 플로팅 숫자 · 파티클 · 배너 · 토스트
// ─────────────────────────────────────────────────────────────
function addFloat(dmg, crit, x, y) {
  const layer = els.floatLayer;
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'adv-float ' + (crit ? 'is-crit' : 'is-hit') + (battle && battle.boss ? ' is-boss' : '');
  el.textContent = crit ? `CRIT +${fmt(dmg)}!` : `+${fmt(dmg)}`;
  layer.appendChild(el);
  // 같은 순간에 여러 숫자가 뜨여도 서로 겹치거나 화면 밖으로 잘리지 않게: 3개 레인으로 엇갈려 배치하고 장면 안으로 클램프
  const w = el.offsetWidth || 80, h = el.offsetHeight || 30;
  const cx = clamp(x, w / 2 + 4, Math.max(w / 2 + 4, sceneW - w / 2 - 4));
  const cy = clamp(y, h / 2 + 6, Math.max(h / 2 + 6, sceneH - h));
  el.style.left = Math.round(cx) + 'px';
  el.style.top = Math.round(cy) + 'px';
  const remove = () => { if (el.parentNode) el.remove(); };
  el.addEventListener('animationend', remove, { once: true });
  setTimeout(remove, 1400);
  while (layer.children.length > 12) layer.firstChild.remove();
}

function resizeCanvas() {
  const cv = els.fxCanvas || document.getElementById('advFxCanvas');
  const scene = els.scene || document.getElementById('advScene');
  if (!cv || !scene) return;
  const w = Math.max(1, scene.clientWidth), h = Math.max(1, scene.clientHeight);
  const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  cv._w = w; cv._h = h; cv._dpr = dpr;
  sceneW = w; sceneH = h;
}

function spawnParticles(x, y, opts = {}) {
  const { count = 6, colors = ['#FFD15C'], speed = 130, size = 4, life = 0.7, grav = 260, star = false } = opts;
  if (particles.length > 240) return;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - speed * 0.35,
      life: life * (0.6 + Math.random() * 0.6),
      max: life,
      size: size * (0.6 + Math.random() * 0.8),
      color: colors[Math.floor(Math.random() * colors.length)],
      grav, star
    });
  }
}
function spawnHitParticles(x, y, crit, fever, gold) {
  if (fever || gold) {
    spawnParticles(x, y, { count: crit ? 10 : 6, colors: ['#FFE066', '#FFD15C', '#FFF3B0', '#FFB347'], speed: 150, size: 4, life: 0.75, star: crit });
  } else if (crit) {
    spawnParticles(x, y, { count: 11, colors: ['#FFE066', '#FFD15C', '#FFF6D8', '#FFB347'], speed: 170, size: 4.2, life: 0.8, star: true });
  } else {
    spawnParticles(x, y, { count: 5, colors: ['#FFF6E0', '#FFE0A8', '#FFC27A', '#FFE9C8'], speed: 110, size: 3.2, life: 0.55 });
  }
}
function enemyHitPoint(spread = 1) {
  const scene = els.scene, body = els.enemyBody;
  if (scene && body) {
    const sr = scene.getBoundingClientRect();
    const er = body.getBoundingClientRect();
    if (er.width > 0 && er.height > 0) {
      return {
        x: (er.left - sr.left) + er.width * (0.5 + (Math.random() - 0.5) * 0.36 * spread),
        y: (er.top - sr.top) + er.height * (0.46 + (Math.random() - 0.5) * 0.24 * spread)
      };
    }
  }
  return { x: sceneW * 0.74, y: sceneH * 0.52 };
}
function enemyFloatPoint() {
  const lane = (ui.floatLane = ((ui.floatLane || 0) + 1) % 3);
  const scene = els.scene, body = els.enemyBody;
  if (scene && body) {
    const sr = scene.getBoundingClientRect(), er = body.getBoundingClientRect();
    if (er.width > 0 && er.height > 0) {
      const jx = (Math.random() - 0.5) * er.width * 0.14;
      const jy = (Math.random() - 0.5) * er.height * 0.08;
      return {
        x: (er.left - sr.left) + er.width * (0.34 + lane * 0.16) + jx,
        y: (er.top - sr.top) + er.height * (0.30 + lane * 0.16) + jy
      };
    }
  }
  return { x: sceneW * (0.66 + lane * 0.08), y: sceneH * 0.46 };
}
function enemyCenterPoint() {
  const scene = els.scene, body = els.enemyBody;
  if (scene && body) {
    const sr = scene.getBoundingClientRect(), er = body.getBoundingClientRect();
    if (er.width > 0) return { x: (er.left - sr.left) + er.width * 0.5, y: (er.top - sr.top) + er.height * 0.46 };
  }
  return { x: sceneW * 0.74, y: sceneH * 0.52 };
}
function burstAtEnemy(opts) {
  const p = enemyCenterPoint();
  spawnParticles(p.x, p.y, opts);
}
function activePartyCats() {
  const arr = [els.catMain, els.catHelper];
  if (els.catExtra1 && !els.catExtra1.hidden) arr.push(els.catExtra1);
  if (els.catExtra2 && !els.catExtra2.hidden) arr.push(els.catExtra2);
  return arr.filter(Boolean);
}
function nextCatEl() {
  const party = activePartyCats();
  if (!party.length) return null;
  const el = party[(ui.atkCursor || 0) % party.length];
  ui.atkCursor = ((ui.atkCursor || 0) + 1) % 4;
  return el;
}
function catCastPoint(catEl) {
  const scene = els.scene;
  if (!scene || !catEl) return { x: sceneW * 0.18, y: sceneH * 0.55 };
  const sr = scene.getBoundingClientRect(), cr = catEl.getBoundingClientRect();
  return { x: (cr.left - sr.left) + cr.width * 0.74, y: (cr.top - sr.top) + cr.height * 0.46 };
}
function lungeCat(el) {
  if (!el) return;
  el.classList.remove('is-lunge');
  void el.offsetWidth;
  el.classList.add('is-lunge');
  clearTimeout(el._lungeT);
  el._lungeT = setTimeout(() => { if (el) el.classList.remove('is-lunge'); }, 300);
}
function reactEnemy(crit, powered) {
  const b = els.enemyBody;
  if (!b) return;
  b.classList.remove('is-hit', 'is-crit', 'is-powered');
  void b.offsetWidth;
  b.classList.add(crit ? 'is-crit' : 'is-hit');
  if (powered) b.classList.add('is-powered');
  clearTimeout(enemyReactTimer);
  enemyReactTimer = setTimeout(() => { if (b) b.classList.remove('is-hit', 'is-crit', 'is-powered'); }, 320);
}
function spawnBolt(x1, y1, x2, y2, crit, powered) {
  if (bolts.length > 40) bolts.shift();
  bolts.push({
    x1, y1, x2, y2, t: 0, dur: crit ? 0.22 : 0.18,
    crit: !!crit, powered: !!powered,
    colors: crit
      ? ['#FFF8D8', '#FFE066', '#FFC23C']
      : powered
        ? ['#FFF3C4', '#FFC24E', '#FF8A4C']
        : ['#FFFDF2', '#FFE7A8', '#BFE4FF']
  });
}
function spawnImpactRing(x, y, crit, powered) {
  if (rings.length > 24) rings.shift();
  rings.push({
    x, y, life: crit ? 0.32 : 0.24, max: crit ? 0.32 : 0.24,
    r0: crit ? 10 : 7, r1: crit ? 44 : 28,
    color: crit ? '#FFE066' : (powered ? '#FFF3B0' : '#FFF8E8'),
    width: crit ? 4 : 2.6
  });
}
function burstAtCenter(opts) {
  spawnParticles(sceneW * 0.5, sceneH * 0.55, opts);
}
function sparkleAtCenter(big) {
  spawnParticles(sceneW * 0.5, sceneH * 0.55, { count: big ? 16 : 8, colors: ['#FFE066', '#FFF3B0', '#FFD15C'], speed: 150, size: 4, life: 0.85, star: true });
}
function rainRewards() {
  for (let i = 0; i < 26; i++) {
    particles.push({
      x: Math.random() * sceneW,
      y: -10 - Math.random() * 60,
      vx: (Math.random() - 0.5) * 40,
      vy: 90 + Math.random() * 90,
      life: 1.3 + Math.random() * 0.5, max: 1.6,
      size: 4 + Math.random() * 2.5,
      color: ['#FFD15C', '#FFE066', '#FFF3B0', '#FFB88C'][Math.floor(Math.random() * 4)],
      grav: 120, star: Math.random() < 0.6
    });
  }
}
function drawParticles(dt) {
  const cv = els.fxCanvas;
  if (!cv) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  if (!particles.length && !bolts.length && !rings.length) {
    if (cv._dirty) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); cv._dirty = false; }
    return;
  }
  cv._dirty = true;
  ctx.setTransform(cv._dpr, 0, 0, cv._dpr, 0, 0);
  ctx.clearRect(0, 0, cv._w, cv._h);

  // 1) 타격 임팩트 링
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.life -= dt;
    if (r.life <= 0) { rings.splice(i, 1); continue; }
    const k = 1 - r.life / r.max;
    const rad = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - k, 2));
    ctx.globalAlpha = clamp(r.life / r.max, 0, 1) * 0.9;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = Math.max(1, r.width * (1 - k * 0.6));
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, rad, rad * 0.86, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 2) 고양이 → 몬스터 마법 탄환
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i];
    b.t += dt;
    const p = clamp(b.t / b.dur, 0, 1);
    const e = p * p * (3 - 2 * p);
    if (p >= 1) { bolts.splice(i, 1); continue; }
    const hx = b.x1 + (b.x2 - b.x1) * e, hy = b.y1 + (b.y2 - b.y1) * e;
    const ang = Math.atan2(b.y2 - b.y1, b.x2 - b.x1);
    const len = b.crit ? 54 : 34;
    const tx = hx - Math.cos(ang) * len, ty = hy - Math.sin(ang) * len;
    const grad = ctx.createLinearGradient(tx, ty, hx, hy);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, b.colors[1]);
    grad.addColorStop(1, b.colors[0]);
    // 바깥 광채(넓고 흐린 선) → 가운데 밝은 선 → 머리 알갱이
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = b.colors[2];
    ctx.lineWidth = b.crit ? 13 : 10;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = grad;
    ctx.lineWidth = b.crit ? 6.5 : 5;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = b.colors[2];
    ctx.beginPath();
    ctx.arc(hx, hy, b.crit ? 10 : 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = b.colors[0];
    ctx.beginPath();
    ctx.arc(hx, hy, b.crit ? 6 : 4.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3) 반짝 파티클
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const alpha = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.star) {
      const s = p.size * (0.8 + alpha * 0.6);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - s);
      ctx.quadraticCurveTo(p.x, p.y, p.x + s, p.y);
      ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + s);
      ctx.quadraticCurveTo(p.x, p.y, p.x - s, p.y);
      ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - s);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function showBanner(text, kind = 'cream', ms = 1200) {
  if (!els.banner) return;
  els.banner.textContent = text;
  els.banner.className = 'adv-banner show k-' + kind;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { if (els.banner) els.banner.className = 'adv-banner'; }, ms);
}
function toast(msg) {
  if (!els.toast) return;
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { if (els.toast) els.toast.classList.remove('show'); }, 1800);
}

// ─────────────────────────────────────────────────────────────
// 7) 오디오 · 햅틱 (구형 iOS WebView 가드)
// ─────────────────────────────────────────────────────────────
function ensureAudio() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  } catch { audioCtx = null; }
  return audioCtx;
}
function tone(freq, dur, type = 'sine', vol = 0.04, when = 0, slideTo = 0) {
  if (!state || !state.sound) return;
  try {
    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch { /* ignore */ } }
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  } catch { /* 오디오 미지원 WebView는 조용히 무시 */ }
}
function sfx(name) {
  switch (name) {
    case 'hit':    tone(420 + Math.random() * 70, 0.06, 'triangle', 0.03, 0, 300); break;
    case 'crit':   tone(820, 0.08, 'square', 0.032); tone(1180, 0.14, 'triangle', 0.04, 0.055); break;
    case 'fire':   tone(260, 0.18, 'sawtooth', 0.025, 0, 520); break;
    case 'stir':   tone(300, 0.12, 'sawtooth', 0.03, 0, 700); tone(520, 0.16, 'triangle', 0.035, 0.09, 980); break;
    case 'gold':   tone(660, 0.1, 'triangle', 0.04); tone(880, 0.12, 'triangle', 0.04, 0.08); tone(1320, 0.18, 'triangle', 0.04, 0.16); break;
    case 'rally':  tone(523, 0.1, 'triangle', 0.04); tone(659, 0.1, 'triangle', 0.04, 0.08); tone(784, 0.16, 'triangle', 0.04, 0.16); break;
    case 'fever':  tone(523, 0.1, 'square', 0.03); tone(784, 0.1, 'square', 0.03, 0.09); tone(1047, 0.24, 'triangle', 0.045, 0.18); break;
    case 'boss':   tone(196, 0.22, 'sawtooth', 0.035, 0, 130); tone(147, 0.28, 'sawtooth', 0.035, 0.18, 98); break;
    case 'clear':  tone(659, 0.1, 'triangle', 0.04); tone(880, 0.18, 'triangle', 0.04, 0.09); break;
    case 'bossWin': tone(523, 0.12, 'triangle', 0.045); tone(659, 0.12, 'triangle', 0.045, 0.1); tone(784, 0.12, 'triangle', 0.045, 0.2); tone(1047, 0.3, 'triangle', 0.05, 0.3); break;
    case 'fail':   tone(300, 0.16, 'sawtooth', 0.03, 0, 180); tone(200, 0.24, 'sawtooth', 0.03, 0.15, 120); break;
    case 'pop':    tone(700, 0.07, 'triangle', 0.035); break;
    case 'deny':   tone(180, 0.1, 'square', 0.025); break;
    case 'upgrade': tone(500, 0.08, 'triangle', 0.04); tone(760, 0.12, 'triangle', 0.04, 0.06); break;
    case 'equip':  tone(620, 0.07, 'triangle', 0.035); tone(930, 0.1, 'triangle', 0.035, 0.06); break;
    case 'enhance': tone(700, 0.08, 'triangle', 0.04); tone(1050, 0.16, 'triangle', 0.04, 0.07); break;
    case 'merge':  tone(560, 0.08, 'triangle', 0.04); tone(840, 0.1, 'triangle', 0.04, 0.07); tone(1120, 0.16, 'triangle', 0.04, 0.15); break;
    case 'legend': tone(880, 0.1, 'triangle', 0.045); tone(1174, 0.12, 'triangle', 0.045, 0.09); tone(1568, 0.24, 'triangle', 0.05, 0.19); break;
    case 'reward': tone(784, 0.09, 'triangle', 0.04); tone(1047, 0.14, 'triangle', 0.04, 0.08); break;
    case 'shake':  tone(240, 0.1, 'square', 0.025, 0, 320); break;
    case 'charge': tone(400, 0.24, 'sine', 0.03, 0, 900); break;
    default: break;
  }
}
function vibrate(pattern) {
  if (!state || !state.sound) return;
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch { /* ignore */ }
}

// ─────────────────────────────────────────────────────────────
// 8) 고양이 · 의상 렌더 (실제 수채화 스프라이트 + 실제 의상 PNG 오버레이)
// ─────────────────────────────────────────────────────────────
function catFrameHtml(catId, costumeId) {
  const out = `<img class="adv-cat-sprite" src="${getCatImgPath(catId)}" alt="${getCatAltName(catId)}" draggable="false" decoding="async" />`;
  return out + renderCostumeOverlay(costumeId, catId);
}
function ownedIds() {
  return Object.keys(state.inventory).filter((id) => state.inventory[id] && state.inventory[id].count > 0 && POOL_BY_ID.has(id));
}
function pickHelperOutfit() {
  const cands = ownedIds().filter((id) => id !== state.equipped && POOL_BY_ID.get(id).slot !== 'aura');
  if (!cands.length) return state.equipped;
  cands.sort((a, b) => outfitBonus(b) - outfitBonus(a));
  return cands[0];
}
function pickExtraOutfits(n) {
  const used = new Set([state.equipped, pickHelperOutfit()]);
  const cands = ownedIds().filter((id) => !used.has(id) && POOL_BY_ID.get(id).slot !== 'aura');
  if (cands.length < n) {
    for (const id of ownedIds()) if (!used.has(id) && !cands.includes(id)) cands.push(id);
  }
  cands.sort((a, b) => outfitBonus(b) - outfitBonus(a));
  return cands.slice(0, n);
}
function renderCats() {
  if (!els.catMainFrame || !state) return;
  els.catMainFrame.innerHTML = catFrameHtml(MAIN_CAT, state.equipped);
  if (els.catHelperFrame) els.catHelperFrame.innerHTML = catFrameHtml(HELPER_CAT, pickHelperOutfit());
  const rally = performance.now() < ui.buffs.rallyUntil;
  const extras = rally ? pickExtraOutfits(2) : [];
  [els.catExtra1, els.catExtra2].forEach((wrap, i) => {
    if (!wrap) return;
    const frame = wrap.querySelector('.adv-cat-frame');
    const id = extras[i];
    if (id) {
      wrap.hidden = false;
      if (frame) frame.innerHTML = catFrameHtml(EXTRA_CATS[i], id);
    } else {
      wrap.hidden = true;
    }
  });
}

// ─────────────────────────────────────────────────────────────
// 9) DOM 구축 · 패널 렌더
// ─────────────────────────────────────────────────────────────
function buildRoot() {
  root = document.getElementById('adventureRoot');
  if (!root) {
    root = document.createElement('div');
    root.id = 'adventureRoot';
    document.body.appendChild(root);
  }
  root.className = 'adv-root';
  root.innerHTML = `
    <div class="adv-shell" id="advShell">
      <section class="adv-play" id="advPlay" aria-label="요리 모험 전장">
        <div class="adv-bg" aria-hidden="true"><img class="adv-bg-img" id="advBgImg" alt="" draggable="false" decoding="async" /></div>
        <div class="adv-play-shade" aria-hidden="true"></div>

        <header class="adv-topbar">
          <div class="adv-cp-badge" id="advCpBadge" title="요리력 (CP)">
            <span class="adv-cp-lbl">요리력</span>
            <span class="adv-cp-val" id="advCpVal">0</span>
          </div>
          <div class="adv-currencies">
            <div class="adv-cur adv-cur-jelly" title="젤리"><span class="adv-cur-ico">${nicon('paw')}</span><span id="advJellyVal">0</span></div>
            <div class="adv-cur adv-cur-star" title="별"><span class="adv-cur-ico">${nicon('star')}</span><span id="advStarVal">0</span></div>
          </div>
          <div class="adv-top-actions">
            <button type="button" class="adv-icon-btn" id="advSoundBtn" data-adv="sound" aria-label="소리 켜기/끄기"></button>
            <button type="button" class="adv-icon-btn adv-exit-btn" data-adv="exit" aria-label="마을로 나가기" title="마을로 돌아가기"><span>마을</span>${nicon('close')}</button>
          </div>
        </header>

        <div class="adv-stagebar" id="advStageBar">
          <div class="adv-stage-id" id="advStageLabel">1-1</div>
          <div class="adv-stage-mid">
            <div class="adv-stage-name-row">
              <span class="adv-zone-name" id="advZoneName">반짝 실험실</span>
              <span class="adv-preview-tag">PREVIEW</span>
              <span class="adv-boss-chip" id="advBossChip" hidden>BOSS</span>
              <span class="adv-order-name" id="advEnemyTitle">딸기 젤리 슬라임</span>
            </div>
            <div class="adv-hpbar"><div class="adv-hpfill" id="advHpFill"></div><span class="adv-hptext" id="advHpText">0 / 0</span></div>
          </div>
          <div class="adv-boss-timer" id="advBossTimer" hidden>
            <div class="adv-boss-timer-top"><span>남은 시간</span><b id="advBossTimerVal">20.0s</b></div>
            <div class="adv-boss-timer-track"><div class="adv-boss-timer-fill" id="advBossTimerFill"></div></div>
          </div>
        </div>

        <div class="adv-scene" id="advScene" role="button" aria-label="몬스터를 탭해서 공격하기">
          <div class="adv-order-card" id="advOrderCard">
            <img class="adv-order-img" id="advOrderImg" alt="" draggable="false" decoding="async" />
            <div class="adv-order-meta"><span class="adv-order-kicker">주문</span><strong id="advOrderCardName">메뉴</strong></div>
          </div>

          <!-- 좌측: 우리 편 고양이 파티 (모찌·보리 + 냥이 총출동 시 구름·복숭아) — 모두 잔디 바닥에 발을 붙인다 -->
          <div class="adv-party" id="advParty" aria-hidden="true">
            <div class="adv-cat adv-cat-extra adv-cat-extra1" id="advCatExtra1" hidden><div class="adv-cat-bob"><div class="adv-cat-frame"></div></div></div>
            <div class="adv-cat adv-cat-extra adv-cat-extra2" id="advCatExtra2" hidden><div class="adv-cat-bob"><div class="adv-cat-frame"></div></div></div>
            <div class="adv-cat adv-cat-helper" id="advCatHelper"><div class="adv-cat-bob"><div class="adv-cat-frame" id="advCatHelperFrame"></div></div></div>
            <div class="adv-cat adv-cat-main" id="advCatMain"><div class="adv-cat-bob"><div class="adv-cat-frame" id="advCatMainFrame"></div></div></div>
          </div>

          <!-- 우측: 몬스터(1~4번째) / 거대 BOSS(5번째) — 머리 위 이름·왕관·HP 바 -->
          <div class="adv-enemy" id="advEnemy">
            <div class="adv-boss-aura" aria-hidden="true"></div>
            <div class="adv-enemy-hud" id="advEnemyHud">
              <div class="adv-enemy-name-row"><span class="adv-enemy-crown" id="advEnemyCrown" hidden>${nicon('crown')}</span><span class="adv-enemy-name" id="advEnemyName">딸기 젤리 슬라임</span></div>
              <div class="adv-enemy-hp"><div class="adv-enemy-hp-fill" id="advEnemyHpFill"></div></div>
            </div>
            <div class="adv-enemy-shadow" aria-hidden="true"></div>
            <div class="adv-enemy-body" id="advEnemyBody">
              <img class="adv-enemy-img" id="advEnemyImg" alt="" draggable="false" decoding="async" />
            </div>
          </div>

          <div class="adv-tap-hint" id="advTapHint">탭해서 공격!</div>
          <canvas class="adv-fx-canvas" id="advFxCanvas" aria-hidden="true"></canvas>
          <div class="adv-float-layer" id="advFloatLayer" aria-hidden="true"></div>
          <div class="adv-buffrow" id="advBuffRow" aria-live="off">
            <span class="adv-buff-chip chip-gold" id="advBuffGold" hidden>황금 양념 <b>8.0s</b></span>
            <span class="adv-buff-chip chip-rally" id="advBuffRally" hidden>냥이 총출동 <b>10.0s</b></span>
            <span class="adv-buff-chip chip-fever" id="advBuffFever" hidden>FEVER <b>8.0s</b></span>
          </div>
          <div class="adv-banner" id="advBanner" aria-hidden="true"></div>
        </div>

        <div class="adv-skillbar">
          <div class="adv-skills" role="group" aria-label="액티브 스킬">
            ${SKILLS.map((sk, i) => `
              <button type="button" class="adv-skill ${sk.cls}" data-adv="skill" data-skill="${i}" id="advSkill${i}" title="${sk.name} — ${sk.desc}">
                <span class="adv-skill-ico">${nicon(sk.icon)}</span>
                <span class="adv-skill-lbl">${sk.name}</span>
                <span class="adv-skill-cd" hidden>0</span>
              </button>`).join('')}
          </div>
          <div class="adv-fever-wrap">
            <button type="button" class="adv-auto-btn is-on" id="advAutoBtn" data-adv="auto" aria-label="자동 공격 켜기/끄기"><span class="adv-auto-dot"></span>AUTO <b id="advAutoTxt">ON</b></button>
            <div class="adv-fever" id="advFever" title="크리티컬·공격으로 게이지를 채우면 FEVER!">
              <span class="adv-fever-lbl">FEVER</span>
              <div class="adv-fever-track"><div class="adv-fever-fill" id="advFeverFill"></div></div>
            </div>
          </div>
        </div>
      </section>

      <aside class="adv-drawer" id="advDrawer" aria-label="성장 패널">
        <nav class="adv-tabs" role="tablist" aria-label="성장 메뉴">
          <button type="button" class="adv-tab active" role="tab" aria-selected="true" data-adv="tab" data-tab="stats">스탯 강화</button>
          <button type="button" class="adv-tab" role="tab" aria-selected="false" data-adv="tab" data-tab="gear">장비·합성</button>
          <button type="button" class="adv-tab" role="tab" aria-selected="false" data-adv="tab" data-tab="gacha">뽑기</button>
          <button type="button" class="adv-tab" role="tab" aria-selected="false" data-adv="tab" data-tab="quests">오늘 주문<span class="adv-tab-dot" id="advQuestDot" hidden></span></button>
        </nav>
        <div class="adv-pane" id="advPane" role="tabpanel"></div>
      </aside>
    </div>
    <div class="adv-toast" id="advToast" role="status" aria-live="polite"></div>
  `;
  root.classList.add('adv-built');
  cacheEls();
  bindEvents();
}

function cacheEls() {
  const g = (id) => document.getElementById(id);
  els = {
    cpBadge: g('advCpBadge'), cpVal: g('advCpVal'), jellyVal: g('advJellyVal'), starVal: g('advStarVal'),
    soundBtn: g('advSoundBtn'), stageBar: g('advStageBar'), stageLabel: g('advStageLabel'), zoneName: g('advZoneName'),
    bossChip: g('advBossChip'), enemyTitle: g('advEnemyTitle'), hpFill: g('advHpFill'), hpText: g('advHpText'),
    bossTimer: g('advBossTimer'), bossTimerVal: g('advBossTimerVal'), bossTimerFill: g('advBossTimerFill'),
    orderCard: g('advOrderCard'), orderImg: g('advOrderImg'), orderCardName: g('advOrderCardName'),
    scene: g('advScene'), bgImg: g('advBgImg'),
    catMain: g('advCatMain'), catHelper: g('advCatHelper'), catMainFrame: g('advCatMainFrame'), catHelperFrame: g('advCatHelperFrame'),
    catExtra1: g('advCatExtra1'), catExtra2: g('advCatExtra2'),
    enemy: g('advEnemy'), enemyHud: g('advEnemyHud'), enemyName: g('advEnemyName'), enemyCrown: g('advEnemyCrown'),
    enemyBody: g('advEnemyBody'), enemyImg: g('advEnemyImg'), enemyHpFill: g('advEnemyHpFill'),
    tapHint: g('advTapHint'),
    fxCanvas: g('advFxCanvas'), floatLayer: g('advFloatLayer'),
    buffGold: g('advBuffGold'), buffRally: g('advBuffRally'), buffFever: g('advBuffFever'),
    banner: g('advBanner'), autoBtn: g('advAutoBtn'), autoTxt: g('advAutoTxt'), fever: g('advFever'), feverFill: g('advFeverFill'),
    skillBtns: [g('advSkill0'), g('advSkill1'), g('advSkill2')],
    drawer: g('advDrawer'), pane: g('advPane'), toast: g('advToast'), questDot: g('advQuestDot'),
    tabs: Array.from(root.querySelectorAll('.adv-tab'))
  };
}

function bindEvents() {
  if (!root || root.dataset.advBound === '1') return;
  root.dataset.advBound = '1';
  root.addEventListener('click', (e) => {
    const btn = e.target.closest ? e.target.closest('[data-adv]') : null;
    if (!btn || !root.contains(btn)) return;
    e.preventDefault();
    const act = btn.dataset.adv;
    switch (act) {
      case 'exit': closeAdventure(); break;
      case 'sound': toggleSound(); break;
      case 'skill': useSkill(Number(btn.dataset.skill)); break;
      case 'auto': toggleAuto(); break;
      case 'tab': switchTab(btn.dataset.tab); break;
      case 'buy-mult': ui.buyMult = Number(btn.dataset.mult) === 10 ? 10 : 1; renderPane(); sfx('pop'); break;
      case 'buy-stat': buyStat(btn.dataset.stat, ui.buyMult); break;
      case 'auto-equip': autoEquipBest(); break;
      case 'enhance': enhanceEquipped(); break;
      case 'merge-all': mergeAll(); break;
      case 'inv-equip': equipOutfit(btn.dataset.id); break;
      case 'pull': startGacha(Number(btn.dataset.n) === 5 ? 5 : 1); break;
      case 'claim-quest': claimQuest(btn.dataset.id); break;
      default: break;
    }
  });
  if (els.scene) {
    els.scene.addEventListener('pointerdown', (e) => {
      if (!ui.open || !battle || !battle.inBattle) return;
      if (e.target.closest && e.target.closest('button')) return;
      const rect = els.scene.getBoundingClientRect();
      doHit({ mult: 1, x: e.clientX - rect.left, y: e.clientY - rect.top });
    });
  }
}

function toggleSound() {
  state.sound = !state.sound;
  updateSoundDom();
  if (state.sound) { ensureAudio(); sfx('pop'); }
  toast(state.sound ? '소리 켜짐' : '소리 꺼짐');
  save();
}
function updateSoundDom() {
  if (!els.soundBtn || !state) return;
  els.soundBtn.innerHTML = state.sound ? nicon('music') : nicon('mute');
  els.soundBtn.classList.toggle('is-off', !state.sound);
  els.soundBtn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
}
function toggleAuto() {
  state.auto = !state.auto;
  updateAutoDom();
  toast(state.auto ? 'AUTO 공격 ON' : 'AUTO 공격 OFF — 직접 탭해서 공격!');
  save();
}
function updateAutoDom() {
  if (!els.autoBtn || !state) return;
  els.autoBtn.classList.toggle('is-on', !!state.auto);
  els.autoBtn.setAttribute('aria-pressed', state.auto ? 'true' : 'false');
  if (els.autoTxt) els.autoTxt.textContent = state.auto ? 'ON' : 'OFF';
}

function switchTab(tab) {
  if (!['stats', 'gear', 'gacha', 'quests'].includes(tab)) return;
  ui.tab = tab;
  sfx('pop');
  renderPane();
}

function renderPane() {
  if (!els.pane || !state) return;
  const sameTab = ui.lastPaneTab === ui.tab;
  const prevScroll = sameTab ? els.pane.scrollTop : 0;
  for (const t of els.tabs) {
    const on = t.dataset.tab === ui.tab;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', on ? 'true' : 'false');
  }
  if (ui.tab === 'stats') els.pane.innerHTML = statsPaneHtml();
  else if (ui.tab === 'gear') els.pane.innerHTML = gearPaneHtml();
  else if (ui.tab === 'gacha') els.pane.innerHTML = gachaPaneHtml();
  else els.pane.innerHTML = questsPaneHtml();
  ui.lastPaneTab = ui.tab;
  els.pane.scrollTop = sameTab ? prevScroll : 0;
  updateQuestDot();
}

function statsPaneHtml() {
  const mult = ui.buyMult;
  const rows = STAT_DEFS.map((d) => {
    const lv = state.stats[d.id];
    const maxed = lv >= d.maxLv;
    const bulk = statBulk(d, lv, mult);
    const cur = d.fmt(lv);
    const next = maxed ? cur : d.fmt(lv + 1);
    const can = !maxed && state.jelly >= bulk.total;
    return `<div class="adv-stat-card">
      <span class="adv-stat-ico">${nicon(d.icon)}</span>
      <div class="adv-stat-info">
        <div class="adv-stat-name">${d.name} <em>Lv.${lv}</em></div>
        <div class="adv-stat-val">${cur}${maxed ? '' : ` <i>→ ${next}</i>`}</div>
        <div class="adv-stat-sub">${d.sub}</div>
      </div>
      <button type="button" class="adv-btn adv-btn-buy ${can ? '' : 'is-poor'}" data-adv="buy-stat" data-stat="${d.id}" ${maxed ? 'disabled' : ''}>
        ${maxed ? 'MAX' : `<span class="adv-paw">${nicon('paw')}</span>${fmt(bulk.total)}`}
      </button>
    </div>`;
  }).join('');
  return `
    <div class="adv-pane-head">
      <div><strong>기본 능력치</strong><small>젤리로 즉시 성장 · ${mult === 10 ? '10레벨씩' : '1레벨씩'} 구매</small></div>
      <div class="adv-seg" role="group" aria-label="구매 단위">
        <button type="button" data-adv="buy-mult" data-mult="1" class="${mult === 1 ? 'active' : ''}">×1</button>
        <button type="button" data-adv="buy-mult" data-mult="10" class="${mult === 10 ? 'active' : ''}">×10</button>
      </div>
    </div>
    <div class="adv-stat-list">${rows}</div>
    <p class="adv-hint-line">현재 요리력 <b>${fmt(cpNow())}</b> · 크리 ${(critRate() * 100).toFixed(1)}% ×${critMult().toFixed(2)} · 초당 ${attackSpeed().toFixed(2)}회 공격</p>`;
}

function gearPaneHtml() {
  const eqId = state.equipped;
  const eqItem = POOL_BY_ID.get(eqId) || POOL[0];
  const eqInv = state.inventory[eqId] || { count: 1, enhance: 0 };
  const eqTier = TIER_BY_ID[tierIdOf(eqItem)];
  const enhCost = enhanceCost(eqId);
  const enhChance = enhanceChance(eqInv.enhance);
  const merges = mergeAvailability();
  const ids = ownedIds().sort((a, b) => {
    const ta = TIER_BY_ID[tierIdOf(POOL_BY_ID.get(a))].order;
    const tb = TIER_BY_ID[tierIdOf(POOL_BY_ID.get(b))].order;
    if (tb !== ta) return tb - ta;
    return (POOL_BY_ID.get(b).bonusPct || 0) - (POOL_BY_ID.get(a).bonusPct || 0);
  });
  const totalCopies = ids.reduce((s, id) => s + state.inventory[id].count, 0);
  const canMerge = merges.some((m) => m.merges > 0);
  const mergeRes = (ui.lastMerge && ui.lastMerge.length)
    ? `<div class="adv-merge-res"><span>합성 결과</span>${ui.lastMerge.map((r) => {
        const it = POOL_BY_ID.get(r.id);
        return `<span class="adv-merge-res-item t-${r.to}" title="${it.name}"><img src="${COSTUME_THUMB_MAP[r.id]}" alt="${it.name}" draggable="false" decoding="async"><i>${TIER_BY_ID[r.to].label}</i></span>`;
      }).join('')}</div>`
    : '';
  return `
    <div class="adv-equip-card t-${eqTier.id}">
      <div class="adv-thumb adv-thumb-eq t-${eqTier.id}"><img src="${COSTUME_THUMB_MAP[eqItem.id]}" alt="${eqItem.name}" draggable="false" decoding="async" /></div>
      <div class="adv-equip-info">
        <div class="adv-equip-top"><span class="adv-rar-chip t-${eqTier.id}">${eqTier.label}</span><span class="adv-equip-kicker">장착 중</span></div>
        <div class="adv-equip-name">${eqItem.name}${eqInv.enhance ? ` <span class="adv-enh-tag">+${eqInv.enhance}</span>` : ''}</div>
        <div class="adv-equip-bonus">요리력 보너스 <b>+${outfitBonus(eqId)}%</b></div>
      </div>
      <div class="adv-equip-acts">
        <button type="button" class="adv-btn adv-btn-sm" data-adv="auto-equip">최고 장착</button>
        <button type="button" class="adv-btn adv-btn-sm adv-btn-gold" data-adv="enhance" ${eqInv.enhance >= MAX_ENHANCE ? 'disabled' : ''}>
          ⭐ 강화 ${eqInv.enhance >= MAX_ENHANCE ? 'MAX' : '+1'} <span class="adv-cost"><span class="adv-paw">${nicon('paw')}</span>${fmt(enhCost)}</span>
        </button>
      </div>
      <div class="adv-enh-meta">성공 확률 <b>${Math.round(enhChance * 100)}%</b> · 실패해도 강화 단계는 내려가지 않아요</div>
    </div>

    <div class="adv-merge-card">
      <div class="adv-card-head"><strong>3개 → 상위 등급 일괄 합성</strong><small>같은 등급 의상 3개를 모아 윗 등급 1개로!</small></div>
      <div class="adv-merge-tiers">
        ${merges.map((m) => `<span class="adv-merge-chip t-${m.id} ${m.merges > 0 ? 'can' : ''}">${m.label} <b>${m.count}</b>${m.merges ? ` <em>→${m.merges}회</em>` : ''}</span>`).join('')}
      </div>
      <button type="button" class="adv-btn adv-btn-mint adv-btn-wide" data-adv="merge-all" ${canMerge ? '' : 'disabled'}>일괄 합성 시작</button>
      ${mergeRes}
    </div>

    <div class="adv-inv-head"><strong>보유 장비</strong><span>${ids.length}종 · ${totalCopies}개 / 전체 262종</span></div>
    <div class="adv-inv-grid" id="advInvGrid">
      ${ids.map((id) => {
        const item = POOL_BY_ID.get(id);
        const inv = state.inventory[id];
        const t = TIER_BY_ID[tierIdOf(item)];
        const eq = id === eqId;
        return `<button type="button" class="adv-inv-tile t-${t.id} ${eq ? 'is-eq' : ''}" data-adv="inv-equip" data-id="${id}" title="${item.name}${eq ? ' (장착 중)' : ' 장착'}" aria-label="${item.name}${eq ? ' 장착 중' : ' 장착'}">
          <span class="adv-inv-art"><img src="${COSTUME_THUMB_MAP[id]}" alt="" draggable="false" loading="lazy" decoding="async" /></span>
          ${inv.count > 1 ? `<span class="adv-inv-count">×${inv.count}</span>` : ''}
          ${inv.enhance ? `<span class="adv-inv-enh">+${inv.enhance}</span>` : ''}
          <span class="adv-inv-name">${item.name}</span>
          ${eq ? `<span class="adv-inv-eq">장착</span>` : ''}
        </button>`;
      }).join('')}
    </div>`;
}

function gachaPaneHtml() {
  const g = ui.gacha;
  const busy = g.busy;
  const cards = g.results.map((r, i) => {
    const item = POOL_BY_ID.get(r.id);
    const t = TIER_BY_ID[tierIdOf(item)];
    const shown = i < g.revealedCount || !busy;
    return `<div class="adv-gacha-card t-${t.id} ${shown ? 'is-shown' : ''}" data-i="${i}">
      <span class="adv-rar-chip t-${t.id}">${t.label}</span>
      <div class="adv-gacha-thumb"><img src="${COSTUME_THUMB_MAP[item.id]}" alt="${item.name}" draggable="false" decoding="async" /></div>
      <div class="adv-gacha-name">${item.name}</div>
      <div class="adv-gacha-tag ${r.isNew ? 'is-new' : 'is-dup'}">${r.isNew ? 'NEW' : '중복 +1'}</div>
    </div>`;
  }).join('');
  const can1 = state.stars >= PULL_COST_1 && !busy;
  const can5 = state.stars >= PULL_COST_5 && !busy;
  const boxCls = busy ? (g.showBeam ? 'is-beam' : 'is-shaking') : '';
  const resCls = g.results.length === 1 ? 'is-single' : g.results.length > 1 ? 'is-five' : '';
  return `
    <div class="adv-gacha-top ${g.results.length ? 'has-results' : ''}">
      <div class="adv-gacha-stage">
        <div class="adv-gacha-ring" aria-hidden="true"></div>
        <div class="adv-gacha-box ${boxCls}" id="advGachaBox">
          <img src="./assets/world/spot-cauldron.webp" alt="마법 주문 상자" draggable="false" decoding="async" />
          <span class="adv-gacha-spark s1" aria-hidden="true"></span>
          <span class="adv-gacha-spark s2" aria-hidden="true"></span>
          <span class="adv-gacha-spark s3" aria-hidden="true"></span>
        </div>
        <div class="adv-gacha-beam" aria-hidden="true"></div>
      </div>
      <div class="adv-gacha-title">마법 주문 상자</div>
      <div class="adv-gacha-rates">일반 50% · 고급 27% · 희귀 15% · 영웅 6% · <b>전설 2%</b></div>
      <div class="adv-gacha-btns">
        <button type="button" class="adv-btn adv-btn-gold" data-adv="pull" data-n="1" ${can1 ? '' : 'disabled'}>1회 뽑기 <span class="adv-cost"><span class="adv-star-ico">${nicon('star')}</span>30</span></button>
        <button type="button" class="adv-btn adv-btn-gold adv-btn-5" data-adv="pull" data-n="5" ${can5 ? '' : 'disabled'}>5회 뽑기 <span class="adv-cost"><span class="adv-star-ico">${nicon('star')}</span>140</span></button>
      </div>
    </div>
    <div class="adv-gacha-results ${resCls}" id="advGachaResults">
      ${g.results.length ? cards : `<div class="adv-gacha-empty"><span>${nicon('gift')}</span><p>가마솥 상자에서<br>수채화 의상 262종을 뽑아보세요!</p></div>`}
    </div>`;
}

function questsPaneHtml() {
  ensureDailyFresh();
  const claimedN = QUESTS.filter((q) => state.daily.claimed[q.id]).length;
  const list = QUESTS.map((q) => {
    const prog = Math.min(q.target, state.daily.progress[q.id] || 0);
    const done = prog >= q.target;
    const claimed = !!state.daily.claimed[q.id];
    const pct = Math.round((prog / q.target) * 100);
    return `<div class="adv-quest ${done && !claimed ? 'is-done' : ''} ${claimed ? 'is-claimed' : ''}" data-quest="${q.id}">
      <span class="adv-quest-ico">${nicon(q.icon)}</span>
      <div class="adv-quest-info">
        <div class="adv-quest-name">${q.label}</div>
        <div class="adv-quest-bar"><i style="width:${pct}%" data-qbar="${q.id}"></i></div>
        <div class="adv-quest-prog"><span data-qprog="${q.id}">${prog} / ${q.target}</span><span class="adv-quest-rew"><em>${nicon('star')} ${q.stars}</em><em>${nicon('paw')} ${q.jelly}</em></span></div>
      </div>
      <button type="button" class="adv-btn adv-btn-sm ${done && !claimed ? 'adv-btn-gold' : ''}" data-adv="claim-quest" data-id="${q.id}" ${(!done || claimed) ? 'disabled' : ''}>${claimed ? '받음' : done ? '받기' : '진행 중'}</button>
    </div>`;
  }).join('');
  return `
    <div class="adv-pane-head">
      <div><strong>오늘의 주문</strong><small>${kstDateKey()} · 보상 ${claimedN}/${QUESTS.length} 수령</small></div>
      <span class="adv-quest-rain-note">${nicon('sparkle')} 별·젤리가 쏟아져요</span>
    </div>
    <div class="adv-quest-list" id="advQuestList">${list}</div>
    <p class="adv-hint-line">오늘 주문은 매일 자정(KST)에 새로 열리고, 다 받으면 별과 젤리가 비처럼 내려요.</p>`;
}

// ─────────────────────────────────────────────────────────────
// 10) HUD · 루프
// ─────────────────────────────────────────────────────────────
function updateHudCounters(bump = false) {
  if (!state || !els.cpVal) return;
  const cp = cpNow();
  if (ui.lastCpShown !== cp || bump) {
    ui.lastCpShown = cp;
    els.cpVal.textContent = fmt(cp);
    if (els.cpBadge && bump) {
      els.cpBadge.classList.remove('is-bump');
      void els.cpBadge.offsetWidth;
      els.cpBadge.classList.add('is-bump');
    }
  }
  if (ui.lastJellyShown !== state.jelly) { ui.lastJellyShown = state.jelly; if (els.jellyVal) els.jellyVal.textContent = fmt(state.jelly); }
  if (ui.lastStarShown !== state.stars) { ui.lastStarShown = state.stars; if (els.starVal) els.starVal.textContent = fmt(state.stars); }
}

function updateBuffDom(now = performance.now()) {
  if (!els.buffGold) return;
  const defs = [
    [els.buffGold, ui.buffs.goldUntil, '황금 양념'],
    [els.buffRally, ui.buffs.rallyUntil, '냥이 총출동'],
    [els.buffFever, ui.buffs.feverUntil, 'FEVER']
  ];
  for (const [el, until, label] of defs) {
    const left = until - now;
    if (left > 0) {
      el.hidden = false;
      const txt = (left / 1000).toFixed(1) + 's';
      const b = el.querySelector('b');
      if (b && b.textContent !== txt) b.textContent = txt;
    } else if (!el.hidden) {
      el.hidden = true;
    }
  }
  if (els.scene) {
    const gold = ui.buffs.goldUntil > now, rally = ui.buffs.rallyUntil > now, fever = ui.buffs.feverUntil > now;
    els.scene.classList.toggle('is-gold', gold);
    els.scene.classList.toggle('is-rally', rally);
    els.scene.classList.toggle('is-fever', fever);
  }
}

function updateSkillDom(now = performance.now()) {
  if (!els.skillBtns) return;
  for (let i = 0; i < SKILLS.length; i++) {
    const btn = els.skillBtns[i];
    if (!btn) continue;
    const cdEl = btn.querySelector('.adv-skill-cd');
    const rem = (ui.cooldowns[i] || 0) - now;
    if (rem > 0) {
      btn.classList.add('is-cooling');
      if (cdEl) {
        cdEl.hidden = false;
        const sec = String(Math.ceil(rem / 1000));
        if (cdEl.textContent !== sec) cdEl.textContent = sec;
      }
    } else if (btn.classList.contains('is-cooling')) {
      btn.classList.remove('is-cooling');
      if (cdEl) cdEl.hidden = true;
      btn.classList.add('is-ready');
      setTimeout(() => btn.classList.remove('is-ready'), 700);
    }
  }
}

function stepBattle(dt, now) {
  if (battle.pendingAt && now >= battle.pendingAt) {
    const kind = battle.pendingKind;
    battle.pendingAt = 0;
    battle.pendingKind = null;
    if (kind === 'advance') startStage(state.stage);
    else if (kind === 'retry') startStage(battle.stage);
    return;
  }
  if (!battle.inBattle) return;
  if (battle.boss) {
    battle.timeLeft -= dt;
    if (battle.timeLeft <= 0) {
      battle.timeLeft = 0;
      updateHpDom(true);
      onBossFail();
      return;
    }
    updateHpDom();
  }
  if (!state.auto) return;
  const sp = attacksPerSec();
  battle.atkAcc += dt * sp;
  let guard = 0;
  while (battle.atkAcc >= 1 && battle.inBattle && guard++ < 8) {
    battle.atkAcc -= 1;
    doHit({ mult: 1 });
  }
  if (battle.atkAcc > 1) battle.atkAcc = 1;
}

function updateTimedState(now) {
  if (ui.buffs.goldUntil && now >= ui.buffs.goldUntil) ui.buffs.goldUntil = 0;
  if (ui.buffs.rallyUntil && now >= ui.buffs.rallyUntil) { ui.buffs.rallyUntil = 0; renderCats(); }
  if (ui.buffs.feverUntil && now >= ui.buffs.feverUntil) {
    ui.buffs.feverUntil = 0;
    ui.fever = 0;
    if (els.fever) els.fever.classList.remove('is-active');
  }
  // FEVER 게이지 표시
  let gauge = ui.fever;
  if (now < ui.buffs.feverUntil) gauge = 100 * clamp((ui.buffs.feverUntil - now) / FEVER_MS, 0, 1);
  const gRounded = Math.round(gauge);
  if (ui.feverShown !== gRounded) {
    ui.feverShown = gRounded;
    if (els.feverFill) els.feverFill.style.width = clamp(gRounded, 0, 100) + '%';
  }
  const feverOn = now < ui.buffs.feverUntil;
  if (ui.feverOn !== feverOn) {
    ui.feverOn = feverOn;
    if (els.fever) els.fever.classList.toggle('is-active', feverOn);
  }
  if (now - ui.lastBuffDom > 100) { ui.lastBuffDom = now; updateBuffDom(now); }
  if (now - ui.lastSkillDom > 90) { ui.lastSkillDom = now; updateSkillDom(now); }
}

function loop(ts) {
  if (!running) return;
  const dt = clamp((ts - lastTs) / 1000, 0, 0.1);
  lastTs = ts;
  const now = performance.now();
  if (state) {
    ensureDailyFresh();
    stepBattle(dt, now);
    updateTimedState(now);
    drawParticles(dt);
    if (now - lastUiSync > 260) {
      lastUiSync = now;
      updateHudCounters(false);
      if (ui.tab === 'quests') syncQuestUi();
      updateQuestDot();
    }
  }
  rafId = requestAnimationFrame(loop);
}

// ─────────────────────────────────────────────────────────────
// 11) 열기 · 닫기
// ─────────────────────────────────────────────────────────────
let preloadedArt = false;
function preloadArt() {
  if (preloadedArt) return;
  preloadedArt = true;
  try {
    const urls = new Set();
    for (const z of ZONES) { urls.add(z.bgDay); urls.add(z.bgNight); }
    for (const d of DISHES) urls.add(d.img);
    for (const d of BOSS_DISHES) urls.add(d.img);
    for (const m of MOB_SPRITES) urls.add(m.img);
    for (const b of BOSS_SPRITES) urls.add(b.img);
    for (const u of urls) { const im = new Image(); im.decoding = 'async'; im.src = u; }
  } catch { /* 프리로드는 힌트일 뿐 */ }
}

export function openAdventure() {
  state = loadState();
  if (!root || !root.classList.contains('adv-built')) buildRoot();
  ensureAudio();
  preloadArt();
  ui.open = true;
  ui.tab = ui.tab || 'stats';
  ui.buffs = { goldUntil: 0, rallyUntil: 0, feverUntil: 0 };
  ui.cooldowns = [0, 0, 0];
  ui.fever = 0; ui.feverShown = -1; ui.feverOn = false;
  ui.gacha = { busy: false, results: ui.gacha.results, revealedCount: ui.gacha.revealedCount, showBeam: false };
  clearGachaTimers();
  ui.lastCpShown = -1; ui.lastJellyShown = -1; ui.lastStarShown = -1;
  particles.length = 0;
  bolts.length = 0;
  rings.length = 0;
  if (els.floatLayer) els.floatLayer.innerHTML = '';
  root.hidden = false;
  document.body.classList.add('adventure-open');
  updateSoundDom();
  updateAutoDom();
  updateHudCounters(true);
  renderCats();
  renderPane();
  startStage(state.stage);
  updateSkillDom();
  updateBuffDom();
  resizeCanvas();
  running = true;
  lastTs = performance.now();
  lastUiSync = 0;
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
  flushSave();
}

export function closeAdventure() {
  if (!ui.open) return;
  ui.open = false;
  running = false;
  cancelAnimationFrame(rafId);
  clearGachaTimers();
  ui.gacha.busy = false;
  ui.gacha.showBeam = false;
  clearTimeout(bannerTimer);
  particles.length = 0;
  flushSave();
  if (root) root.hidden = true;
  document.body.classList.remove('adventure-open');
}

// ─────────────────────────────────────────────────────────────
// 12) 초기화 · 검증용 디버그 API
// ─────────────────────────────────────────────────────────────
function init() {
  if (typeof document === 'undefined') return;
  const entry = document.getElementById('advEntryBtn');
  if (entry) entry.addEventListener('click', () => { ensureAudio(); openAdventure(); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui.open) {
      e.preventDefault();
      e.stopPropagation();
      closeAdventure();
    }
  }, true);
  window.addEventListener('resize', () => { if (ui.open) resizeCanvas(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && ui.open) flushSave();
    lastTs = performance.now();
  });
  window.addEventListener('pagehide', () => { if (ui.open) flushSave(); });

  // 헤드리스 검증·미리보기용 디버그 핸들 (사용자 UI에는 노출되지 않음)
  window.__nyangAdventurePreview = {
    open: openAdventure,
    close: closeAdventure,
    state: () => JSON.parse(JSON.stringify(state || loadState())),
    reset: () => { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } state = defaultState(); if (ui.open) { closeAdventure(); openAdventure(); } },
    setStage: (n) => { if (!state) state = loadState(); state.stage = clamp(Math.floor(n) || 1, 1, 999); save(); if (ui.open) startStage(state.stage); },
    tap: (x, y) => doHit({ mult: 1, x, y }),
    useSkill,
    pull: startGacha,
    equip: equipOutfit,
    autoEquip: autoEquipBest,
    enhance: enhanceEquipped,
    mergeAll,
    claimQuest,
    switchTab,
    buyStat,
    info: () => ({
      open: ui.open, cp: cpNow(), critRate: critRate(), critMult: critMult(), speed: attackSpeed(),
      stage: battle ? battle.stage : state?.stage, hp: battle ? battle.hp : 0, hpMax: battle ? battle.hpMax : 0,
      boss: battle ? !!battle.boss : false, bossTimeLeft: battle ? battle.timeLeft : 0,
      inBattle: battle ? !!battle.inBattle : false,
      enemy: battle && battle.info ? battle.info.enemy.id : '', enemyName: battle && battle.info ? battle.info.enemy.name : '',
      enemyImg: battle && battle.info ? battle.info.enemy.img : '',
      enemyHitPoint: enemyCenterPoint(),
      bolts: bolts.length, rings: rings.length, particles: particles.length,
      poolSize: POOL.length, thresholds: TIERS.map((t) => t.label),
      inventoryCount: state ? Object.keys(state.inventory).length : 0,
      gachaBusy: ui.gacha.busy, gachaRevealed: ui.gacha.revealedCount
    })
  };
}

init();
