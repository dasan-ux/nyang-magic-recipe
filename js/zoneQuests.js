// 냥이네 마법의 레시피 - v102 「존 DLC 4단계: 마스코트 스토리 · 전용 퀘스트」
//  · 4개 존 마스코트(🧪 비커 · 🔥 모닥이 · 🎤 에코 · 🕹️ 픽셀)가 들려주는 3화짜리 스토리 미니 퀘스트 12개
//  · v99 활동 누적 stats · v100 도감(getZoneCodexSummary) · v101 이벤트(getZoneEventsSummary)를 그대로 진행도로 연결
//  · 완료 보상(★·🐾·에너지·물약·간식·물고기·무료 뽑기권) + 3화 완주 시 영구 칭호(+3% CPS, v113) · 4마스코트 올클리어 +12% CPS
//  · state.zoneDlc.quests: { claimed: { questId: claimedAt }, titles: [...], unseenReady: [...] } (version 4)
//  · 진입점: 존 마스코트 클릭 · 존 활동 모달 헤더 `📜 퀘스트` 버튼(! 배지) · 마을 게시판 '도감·쿠폰' 요약 배너
//
// 데이터·로직·뷰(HTML 문자열)를 담는다. DOM에 의존하지 않으며 1초 틱에서는 배지 hidden/카운터만 제자리 갱신한다.
// CSS mask / will-change 없음. 애니메이션은 transform/opacity만 사용한다.

import { isZoneUnlocked } from './zones.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon, niconForEmoji, iconText } from './icons.js';
import { getZoneCodexSummary, recordCodexItem } from './zoneCodex.js';
import { getZoneEventsSummary } from './zoneEvents.js';
import {
  ensureZoneDlcState, ensureZoneDlcDaily, getStarGainMultiplier, getGachaDailyView,
  POTIONS, CAMP_SNACKS, FISH,
  ZONE_QUEST_TITLE_CPS_PCT, ZONE_QUEST_IDS, ZONE_QUEST_TITLE_IDS,
  createDefaultZoneQuestsShape, getZoneQuestTitleCpsPct
} from './zoneActivities.js';

export const ZONE_QUEST_ORDER = ['lab', 'tent', 'karaoke', 'arcade'];
export const ZONE_QUEST_TOTAL = 12;
// zoneActivities.js의 상수와 같은 값 (테스트에서 일치 확인)
export { ZONE_QUEST_TITLE_CPS_PCT, getZoneQuestTitleCpsPct };

// ===== 마스코트 메타 (아바타는 기존 경량 cat-*.webp 재사용) =====
export const ZONE_QUEST_MASCOTS = {
  lab: {
    zoneId: 'lab', mark: '🧪', name: '비커', zoneName: '반짝 실험실', zoneLabel: '실험실',
    avatar: 'assets/zones/cats/cat-lab.webp', theme: 'lab',
    role: '호기심 많은 실험실 연금술 고양이',
    greeting: '냐아! 비커예요! 반짝이는 실험실의 비밀을 같이 풀어 봐요!',
    readyLine: '냐핫! 실험 조건을 다 채웠어요! 보상 상자 열어 볼까요?',
    allClearLine: '수석 연금술사 탄생! 실험실이 온통 반짝반짝해요! 내 이야기는 다 들었어요!'
  },
  tent: {
    zoneId: 'tent', mark: '🔥', name: '모닥이', zoneName: '모닥불 캠핑장', zoneLabel: '캠핑장',
    avatar: 'assets/zones/cats/cat-camp.webp', theme: 'tent',
    role: '모닥불 곁이 제일 편한 캠핑 고양이',
    greeting: '안녕, 나는 모닥이야. 모닥불 옆에 앉아서 천천히 이야기해 보자~',
    readyLine: '따뜻하게 잘 익었어! 상자 열어 보자~',
    allClearLine: '고마워~ 별빛 캠프장지기! 오늘 모닥불이 더 환해졌어.'
  },
  karaoke: {
    zoneId: 'karaoke', mark: '🎤', name: '에코', zoneName: '냥냥 노래방', zoneLabel: '노래방',
    avatar: 'assets/zones/cats/cat-karaoke.webp', theme: 'karaoke',
    role: '무대 위에서 빛나는 노래방 아이돌 고양이',
    greeting: '헤이 헤이~ 에코예요! 오늘의 무대를 함께 빛내 봐요!',
    readyLine: '짝짝짝! 앵콜이에요! 보상 트로피를 열어 볼까요?',
    allClearLine: '우리 최고! 냥냥 슈퍼스타 탄생이에요! 다음 무대에서 또 만나요~!'
  },
  arcade: {
    zoneId: 'arcade', mark: '🕹️', name: '픽셀', zoneName: '레트로 게임존', zoneLabel: '게임존',
    avatar: 'assets/zones/cats/cat-arcade.webp', theme: 'arcade',
    role: '8비트 말투의 레트로 게임 마니아 고양이',
    greeting: '삐빅! 픽셀입니다. 레트로 퀘스트를 시작하시겠습니까? ▶ START',
    readyLine: 'STAGE CLEAR! 상자가 반짝반짝 열렸습니다, 삐빅-',
    allClearLine: 'ALL CLEAR! 레트로 챔피언 등극입니다, 삐빅- CONTINUE?'
  }
};

// ===== 칭호 정의 (3화 완주 시 획득 · v113: 칭호당 영구 전체 수익 +3%) =====
export const ZONE_QUEST_TITLES = {
  lab_master: { id: 'lab_master', zoneId: 'lab', name: '수석 연금술사', icon: '⚗️', zoneLabel: '실험실 칭호', cpsPct: 3 },
  tent_master: { id: 'tent_master', zoneId: 'tent', name: '별빛 캠프장지기', icon: '🏕️', zoneLabel: '캠핑장 칭호', cpsPct: 3 },
  karaoke_master: { id: 'karaoke_master', zoneId: 'karaoke', name: '냥냥 슈퍼스타', icon: '🌟', zoneLabel: '노래방 칭호', cpsPct: 3 },
  arcade_master: { id: 'arcade_master', zoneId: 'arcade', name: '레트로 챔피언', icon: '👾', zoneLabel: '게임존 칭호', cpsPct: 3 }
};

export function getZoneTitleId(zoneId) {
  const t = Object.values(ZONE_QUEST_TITLES).find(x => x.zoneId === zoneId);
  return t ? t.id : '';
}

// ===== 마스코트별 3화 스토리 퀘스트 체인 (4 × 3 = 12) =====
// parts: [{ kind, zoneId?, target, label, icon }] — 모든 조건을 채우면 완료
// kind: lab_crafted · zone_codex · zone_event · tent_fished · tent_snack ·
//       karaoke_perf · karaoke_grade_a · arcade_pulls
export const ZONE_QUEST_CHAINS = {
  lab: [
    {
      id: 'lab_1', zoneId: 'lab', episode: 1, title: '첫 번째 반짝 실험',
      story: '실험실의 첫 물약을 조제해 반짝이는 마법을 시작해요.',
      line: '냐아! 첫 실험은 역시 물약 조제예요. 보글보글 반짝이는 물약을 1번 만들어 볼까요?',
      readyLine: '냐핫! 물약이 반짝반짝 완성됐어요! 보상 상자 열어 볼까요?',
      doneLine: '첫 실험 성공! 이제 실험실의 단골 손님이 되어 볼까요?',
      parts: [{ kind: 'lab_crafted', target: 1, label: '물약 조제', icon: '🧪' }],
      rewards: { stars: 25, jelly: 1200, energy: 10 }
    },
    {
      id: 'lab_2', zoneId: 'lab', episode: 2, title: '실험실의 단골 손님',
      story: '실험실 도감 3종을 발견해 실험실의 진짜 단골이 돼요.',
      line: '실험실 도감 3종을 모아 보세요! 물약을 조제하다 보면 희귀 연구 수집품도 반짝 나타나요.',
      readyLine: '우와! 실험실 도감 3종 달성! 이제 진짜 단골 손님이네요!',
      doneLine: '단골 손님 등극! 마지막 실험도 같이 가요!',
      parts: [{ kind: 'zone_codex', zoneId: 'lab', target: 3, label: '실험실 도감 발견', icon: '📖' }],
      rewards: { stars: 45, items: [{ kind: 'potion', id: 'potion_gold', count: 1 }] }
    },
    {
      id: 'lab_3', zoneId: 'lab', episode: 3, title: '마스터 연금술사의 상자',
      story: '물약 5회 조제와 실험실 깜짝 이벤트 1회 참여로 최고 상자를 열어요.',
      line: '마지막 실험! 물약을 5번 조제하고, 실험실 깜짝 이벤트에도 1번 참여해 주세요!',
      readyLine: '냐아아! 드디어 마스터 상자 조건 완성! 수석 연금술사의 상자를 열어 볼까요?',
      doneLine: '수석 연금술사 탄생! 실험실이 온통 반짝반짝해요! 내 이야기는 다 들었어요!',
      parts: [
        { kind: 'lab_crafted', target: 5, label: '물약 조제', icon: '🧪' },
        { kind: 'zone_event', zoneId: 'lab', target: 1, label: '실험실 깜짝 이벤트 참여', icon: '✨' }
      ],
      rewards: { stars: 100, jelly: 5000, title: 'lab_master' }
    }
  ],
  tent: [
    {
      id: 'tent_1', zoneId: 'tent', episode: 1, title: '호숫가의 첫 입질',
      story: '호수 낚시로 첫 물고기를 낚아요.',
      line: '호수에 낚싯대를 던져 봐. 가운데 반짝 구역에서 당기면 희귀 물고기가 온대~',
      readyLine: '오, 첫 입질 성공이야! 은빛 붕어가 반짝반짝해~ 보상 받아 가자!',
      doneLine: '첫 낚시 성공~ 다음엔 모닥불 요리를 해 볼까?',
      parts: [{ kind: 'tent_fished', target: 1, label: '호수 낚시', icon: '🎣' }],
      rewards: { stars: 25, items: [{ kind: 'fish', id: 'fish_silver', count: 1 }] }
    },
    {
      id: 'tent_2', zoneId: 'tent', episode: 2, title: '모닥불의 따뜻한 요리',
      story: '특별 간식을 조리하거나 냥이에게 먹여 누적 3회를 채워요.',
      line: '모닥불 특별 간식을 조리하거나 냥이들에게 먹여서 누적 3회를 채워 보자~',
      readyLine: '따뜻한 간식 냄새가 솔솔~ 3번이나! 고마워, 보상 줄게~',
      doneLine: '냠냠 잘 먹었지? 이제 캠핑장의 보물을 찾아가 보자~',
      parts: [{ kind: 'tent_snack', target: 3, label: '특별 간식 조리·먹이기', icon: '🍡' }],
      rewards: { stars: 45, items: [{ kind: 'snack', id: 'camp_marshmallow', count: 2 }] }
    },
    {
      id: 'tent_3', zoneId: 'tent', episode: 3, title: '별빛 캠프장의 보물',
      story: '캠핑장 도감 3종과 캠핑장 깜짝 이벤트 1회로 보물을 찾아요.',
      line: '캠핑장 도감 3종을 모으고, 별빛 깜짝 이벤트에도 1번 참여해 보자! 보물이 기다려~',
      readyLine: '와~ 별빛 보물상자가 반짝여! 별빛 캠프장지기의 상자야~',
      doneLine: '별빛 캠프장지기 탄생~ 고마워! 오늘 모닥불이 더 환해졌어.',
      parts: [
        { kind: 'zone_codex', zoneId: 'tent', target: 3, label: '캠핑장 도감 발견', icon: '📖' },
        { kind: 'zone_event', zoneId: 'tent', target: 1, label: '캠핑장 깜짝 이벤트 참여', icon: '✨' }
      ],
      rewards: { stars: 100, jelly: 5000, title: 'tent_master' }
    }
  ],
  karaoke: [
    {
      id: 'karaoke_1', zoneId: 'karaoke', episode: 1, title: '첫 번째 응원 무대',
      story: '노래방 공연을 1회 완료해 첫 무대를 빛내요.',
      line: '7초 리듬 탭 한 곡! 첫 무대에 올라가 볼까요? 박자에 맞춰 TAP!',
      readyLine: '짝짝짝! 첫 무대 멋졌어요! 보상 챙겨 가요~',
      doneLine: '첫 무대 성공! 다음엔 앵콜을 불러 볼까요?',
      parts: [{ kind: 'karaoke_perf', target: 1, label: '노래방 공연', icon: '🎤' }],
      rewards: { stars: 25, jelly: 1200 }
    },
    {
      id: 'karaoke_2', zoneId: 'karaoke', episode: 2, title: '앵콜을 부르는 목소리',
      story: 'A등급 이상 무대를 보여 주거나, 공연을 누적 3회 채워요.',
      line: 'A등급 이상 무대를 보여 주거나, 공연을 누적 3회 채우면 앵콜이 터져요!',
      readyLine: '앵코오오르! 관객들이 다 일어났어요! 보상 받아 가요~',
      doneLine: '목소리가 무대를 가득 채웠어요! 이제 전설의 트로피를 향해!',
      parts: [{ kind: 'karaoke_grade_a', target: 3, label: 'A등급 이상 또는 공연 3회', icon: '🌟' }],
      rewards: { stars: 45, items: [{ kind: 'potion', id: 'potion_luck', count: 1 }] }
    },
    {
      id: 'karaoke_3', zoneId: 'karaoke', episode: 3, title: '전설의 아이돌 트로피',
      story: '노래방 도감 3종과 노래방 깜짝 이벤트 1회로 트로피를 받아요.',
      line: '노래방 도감 3종을 모으고, 노래방 깜짝 이벤트에도 1번 참여해 주세요! 전설의 트로피가 기다려요!',
      readyLine: '전설의 아이돌 트로피가 반짝반짝! 무대 위로 올라와 주세요~!',
      doneLine: '냥냥 슈퍼스타 탄생! 다음 무대에서 또 만나요~!',
      parts: [
        { kind: 'zone_codex', zoneId: 'karaoke', target: 3, label: '노래방 도감 발견', icon: '📖' },
        { kind: 'zone_event', zoneId: 'karaoke', target: 1, label: '노래방 깜짝 이벤트 참여', icon: '✨' }
      ],
      rewards: { stars: 100, jelly: 5000, title: 'karaoke_master' }
    }
  ],
  arcade: [
    {
      id: 'arcade_1', zoneId: 'arcade', episode: 1, title: '운명의 첫 캡슐',
      story: '캡슐 뽑기를 1회 돌려 운명의 첫 캡슐을 열어요.',
      line: '삐빅! 운명의 첫 캡슐을 열어 보세요. 오늘의 무료 뽑기 1회부터! ▶ START',
      readyLine: '삐빅- 첫 캡슐 오픈 성공! 보상 아이템 획득입니다!',
      doneLine: 'NEXT STAGE: 캡슐 누적 5회! 계속하시겠습니까? ▶',
      parts: [{ kind: 'arcade_pulls', target: 1, label: '캡슐 뽑기', icon: '🎁' }],
      rewards: { stars: 25, jelly: 1500 }
    },
    {
      id: 'arcade_2', zoneId: 'arcade', episode: 2, title: '레트로 마니아의 도전',
      story: '캡슐 뽑기를 누적 5회 달성해 레트로 마니아에 도전해요.',
      line: '캡슐 누적 5회! 레트로 마니아의 손가락을 보여 주세요, 삐빅-',
      readyLine: 'COMBO x5! 레트로 마니아 인증 완료입니다, 삐빅-',
      doneLine: 'HIGH SCORE! 마지막 스테이지가 열렸습니다 ▶',
      parts: [{ kind: 'arcade_pulls', target: 5, label: '캡슐 뽑기 누적', icon: '🕹️' }],
      rewards: { stars: 45, ticket: 'gacha_free' }
    },
    {
      id: 'arcade_3', zoneId: 'arcade', episode: 3, title: '오락실 챔피언의 상자',
      story: '게임존 도감 2종과 게임존 깜짝 이벤트 1회로 챔피언 상자를 열어요.',
      line: '게임존 도감 2종과 깜짝 이벤트 1회 참여! 오락실 챔피언의 상자를 오픈하세요, 삐빅-',
      readyLine: 'FINAL BOSS DOWN! 오락실 챔피언의 상자가 열렸습니다, 삐빅-',
      doneLine: 'ALL CLEAR! 레트로 챔피언 등극입니다, 삐빅- CONTINUE?',
      parts: [
        { kind: 'zone_codex', zoneId: 'arcade', target: 2, label: '게임존 도감 발견', icon: '📖' },
        { kind: 'zone_event', zoneId: 'arcade', target: 1, label: '게임존 깜짝 이벤트 참여', icon: '✨' }
      ],
      rewards: { stars: 100, jelly: 5000, title: 'arcade_master' }
    }
  ]
};

const QUEST_BY_ID = {};
const QUEST_INDEX = {};
for (const zid of ZONE_QUEST_ORDER) {
  QUEST_INDEX[zid] = {};
  ZONE_QUEST_CHAINS[zid].forEach((q, i) => {
    QUEST_BY_ID[q.id] = q;
    QUEST_INDEX[zid][q.id] = i;
  });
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

// ===== 조회 =====
export function getZoneQuestIds() {
  return ZONE_QUEST_IDS.slice();
}

export function getZoneQuest(questId) {
  return QUEST_BY_ID[questId] || null;
}

export function getZoneQuestsByZone(zoneId) {
  return (ZONE_QUEST_CHAINS[zoneId] || []).slice();
}

// 상태를 바꾸지 않고 읽기만 하는 안전 뷰
function peekQuests(state) {
  const q = state && state.zoneDlc && state.zoneDlc.quests;
  if (!q || typeof q !== 'object') return { claimed: {}, titles: [], unseenReady: [] };
  return {
    claimed: q.claimed && typeof q.claimed === 'object' ? q.claimed : {},
    titles: Array.isArray(q.titles) ? q.titles.filter(id => ZONE_QUEST_TITLES[id] && ZONE_QUEST_TITLE_IDS.includes(id)) : [],
    unseenReady: Array.isArray(q.unseenReady) ? q.unseenReady.filter(id => QUEST_BY_ID[id]) : []
  };
}

// ===== 상태 기본값 · 정제 (화이트리스트) =====
export function createDefaultZoneQuestsState() {
  return createDefaultZoneQuestsShape();
}

// 구세이브(v1~v3, quests 없음)도 기본값으로 안전하게 병합한다.
export function sanitizeZoneQuestsState(raw, now = Date.now()) {
  const out = createDefaultZoneQuestsShape();
  if (!raw || typeof raw !== 'object') return out;
  const rc = raw.claimed && typeof raw.claimed === 'object' ? raw.claimed : {};
  for (const id of ZONE_QUEST_IDS) {
    const t = Number(rc[id]);
    if (Number.isFinite(t) && t > 0) out.claimed[id] = t;
  }
  if (Array.isArray(raw.titles)) {
    for (const tid of ZONE_QUEST_TITLE_IDS) {
      if (raw.titles.includes(tid) && !out.titles.includes(tid)) out.titles.push(tid);
    }
  }
  // 3화 수령 기록이 있으면 칭호도 함께 보정한다 (무손실)
  for (const zid of ZONE_QUEST_ORDER) {
    const finale = ZONE_QUEST_CHAINS[zid][2];
    if (finale && out.claimed[finale.id] && !out.titles.includes(finale.rewards.title)) {
      out.titles.push(finale.rewards.title);
    }
  }
  if (Array.isArray(raw.unseenReady)) {
    for (const id of raw.unseenReady) {
      if (QUEST_BY_ID[id] && !out.claimed[id] && !out.unseenReady.includes(id)) out.unseenReady.push(id);
    }
  }
  return out;
}

// state.zoneDlc.quests를 항상 유효한 형태로 보장한다 (기존 객체 참조 유지)
export function ensureZoneQuestsState(state) {
  const z = ensureZoneDlcState(state);
  if (!z.quests || typeof z.quests !== 'object') z.quests = createDefaultZoneQuestsShape();
  const q = z.quests;
  if (!q.claimed || typeof q.claimed !== 'object') q.claimed = {};
  if (!Array.isArray(q.titles)) q.titles = [];
  if (!Array.isArray(q.unseenReady)) q.unseenReady = [];
  return q;
}

// ===== 진행도 측정 (v99 stats · v100 도감 · v101 이벤트 실제 누적치 그대로) =====
export function getQuestPartView(state, part) {
  const target = Math.max(1, toNonNegInt(part && part.target, 9999) || 1);
  const kind = part && part.kind;
  const z = state && state.zoneDlc;
  const stats = z && z.stats && typeof z.stats === 'object' ? z.stats : {};
  let rawCount = 0;

  if (kind === 'lab_crafted') {
    rawCount = toNonNegInt(stats.lab && stats.lab.crafted);
  } else if (kind === 'zone_codex') {
    const summary = getZoneCodexSummary(state);
    const zoneId = part.zoneId;
    rawCount = toNonNegInt(summary.zones && summary.zones[zoneId] ? summary.zones[zoneId].found : 0);
  } else if (kind === 'zone_event') {
    const summary = getZoneEventsSummary(state);
    rawCount = toNonNegInt(summary.byZone ? summary.byZone[part.zoneId] : 0);
  } else if (kind === 'tent_fished') {
    rawCount = toNonNegInt(stats.tent && stats.tent.fished);
  } else if (kind === 'tent_snack') {
    rawCount = toNonNegInt(stats.tent && stats.tent.cooked) + toNonNegInt(stats.tent && stats.tent.fed);
  } else if (kind === 'karaoke_perf') {
    rawCount = toNonNegInt(stats.karaoke && stats.karaoke.performances);
  } else if (kind === 'karaoke_grade_a') {
    // A등급 이상(7점+)을 한 번이라도 받았거나, 공연을 누적 3회 채우면 완료 (진행 바는 /3)
    const kar = stats.karaoke && typeof stats.karaoke === 'object' ? stats.karaoke : {};
    const bestScore = toNonNegInt(kar.bestScore, 999);
    const bestGrade = ['S', 'A', 'B', 'C'].includes(kar.bestGrade) ? kar.bestGrade : '';
    const gotA = bestScore >= 7 || bestGrade === 'A' || bestGrade === 'S' || toNonNegInt(kar.sGrades, 9999) > 0;
    rawCount = gotA ? target : Math.min(target, toNonNegInt(kar.performances));
  } else if (kind === 'arcade_pulls') {
    rawCount = toNonNegInt(stats.arcade && stats.arcade.pulls);
  }

  const count = Math.min(rawCount, target);
  return {
    kind,
    zoneId: part.zoneId || '',
    icon: (part && part.icon) || '✦',
    label: (part && part.label) || kind || '',
    count,
    raw: rawCount,
    target,
    pct: Math.round((count / target) * 100),
    done: count >= target
  };
}

export function getQuestProgress(state, questId) {
  const quest = QUEST_BY_ID[questId];
  if (!quest) return null;
  const parts = (quest.parts || []).map(p => getQuestPartView(state, p));
  const total = parts.reduce((a, p) => a + p.target, 0);
  const progress = parts.reduce((a, p) => a + p.count, 0);
  return {
    questId,
    parts,
    progress,
    total,
    pct: total > 0 ? Math.round((progress / total) * 100) : 0,
    done: parts.length > 0 && parts.every(p => p.done)
  };
}

// 퀘스트 상태: 'claimed' | 'ready' | 'active' | 'locked' (이전 화 미완료)
export function getQuestStatus(state, questId) {
  const quest = QUEST_BY_ID[questId];
  if (!quest) return null;
  const q = peekQuests(state);
  const prog = getQuestProgress(state, questId);
  const idx = QUEST_INDEX[quest.zoneId][questId];
  const prev = idx > 0 ? ZONE_QUEST_CHAINS[quest.zoneId][idx - 1] : null;
  const prevClaimed = !prev || !!q.claimed[prev.id];
  const claimedAt = Number(q.claimed[questId]) > 0 ? Number(q.claimed[questId]) : 0;
  let status;
  if (claimedAt) status = 'claimed';
  else if (!prevClaimed) status = 'locked';
  else if (prog.done) status = 'ready';
  else status = 'active';
  return {
    ...quest,
    ...prog,
    status,
    claimedAt,
    prevId: prev ? prev.id : null,
    prevClaimed,
    isFinale: idx === ZONE_QUEST_CHAINS[quest.zoneId].length - 1
  };
}

export function getZoneQuestZoneSummary(state, zoneId) {
  const chain = ZONE_QUEST_CHAINS[zoneId] || [];
  if (!chain.length) return null;
  const q = peekQuests(state);
  const list = chain.map(item => getQuestStatus(state, item.id));
  const readyList = list.filter(s => s.status === 'ready');
  const claimedCount = list.filter(s => s.status === 'claimed').length;
  const titleId = getZoneTitleId(zoneId);
  const titleEarned = q.titles.includes(titleId);
  const current = readyList[0] || list.find(s => s.status === 'active') || list[list.length - 1];
  return {
    zoneId,
    total: chain.length,
    claimedCount,
    readyCount: readyList.length,
    readyIds: readyList.map(s => s.id),
    list,
    current,
    titleId,
    title: ZONE_QUEST_TITLES[titleId] || null,
    titleEarned,
    cleared: claimedCount >= chain.length
  };
}

export function getZoneQuestReadyCount(state, zoneId = '') {
  if (zoneId && ZONE_QUEST_CHAINS[zoneId]) {
    const chain = ZONE_QUEST_CHAINS[zoneId];
    return chain.reduce((n, q) => n + (getQuestStatus(state, q.id).status === 'ready' ? 1 : 0), 0);
  }
  return ZONE_QUEST_ORDER.reduce((n, zid) => n + getZoneQuestReadyCount(state, zid), 0);
}

export function getZoneQuestsSummary(state) {
  const zones = {};
  let claimed = 0;
  let ready = 0;
  let total = 0;
  for (const zid of ZONE_QUEST_ORDER) {
    const zs = getZoneQuestZoneSummary(state, zid);
    zones[zid] = zs;
    claimed += zs.claimedCount;
    ready += zs.readyCount;
    total += zs.total;
  }
  const q = peekQuests(state);
  const titles = q.titles.slice();
  const titleCount = titles.length;
  return {
    total,
    claimed,
    ready,
    remaining: total - claimed,
    pct: total > 0 ? Math.round((claimed / total) * 100) : 0,
    titleCount,
    titleTotal: ZONE_QUEST_ORDER.length,
    titles,
    cpsPct: getZoneQuestTitleCpsPct(state),
    allCleared: titleCount === ZONE_QUEST_ORDER.length,
    zones
  };
}

// 보상 대기(ready) 퀘스트 id 목록을 state.zoneDlc.quests.unseenReady에 동기화한다 (1초 틱용)
export function syncZoneQuestReady(state) {
  const q = ensureZoneQuestsState(state);
  const next = [];
  for (const zid of ZONE_QUEST_ORDER) {
    for (const quest of ZONE_QUEST_CHAINS[zid]) {
      if (q.claimed[quest.id]) continue;
      const st = getQuestStatus(state, quest.id);
      if (st && st.status === 'ready') next.push(quest.id);
    }
  }
  const changed = JSON.stringify(next) !== JSON.stringify(q.unseenReady);
  if (changed) q.unseenReady = next;
  return changed;
}

// ===== 보상 지급 =====
function applyQuestRewards(state, quest, now, maxEnergy) {
  const z = ensureZoneDlcState(state);
  const starMult = getStarGainMultiplier(state, now);
  const rewards = [];
  const newCodex = [];
  const r = quest.rewards || {};

  if (r.stars) {
    const gain = Math.max(0, Math.round(r.stars * starMult));
    state.stars = (state.stars || 0) + gain;
    rewards.push({
      type: 'stars', icon: '★', name: '소망 별', amount: gain,
      text: `★ +${fmtNum(gain)}${starMult > 1 ? ` (×${starMult})` : ''}`
    });
  }
  if (r.jelly) {
    const gain = Math.max(0, Math.floor(r.jelly));
    state.jelly = (state.jelly || 0) + gain;
    if (state.stats) state.stats.totalJellyEarned = (state.stats.totalJellyEarned || 0) + gain;
    rewards.push({ type: 'jelly', icon: '🐾', name: '발바닥 젤리', amount: gain, text: `🐾 +${fmtNum(gain)}` });
  }
  if (r.energy) {
    const before = state.energy || 0;
    state.energy = Math.min(maxEnergy + 30, before + r.energy);
    const gain = Math.max(0, state.energy - before);
    rewards.push({
      type: 'energy', icon: '⚡', name: '마법 에너지', amount: gain,
      text: gain > 0 ? `⚡ +${gain}` : '⚡ 이미 가득!'
    });
  }
  for (const it of r.items || []) {
    const count = Math.max(1, toNonNegInt(it.count, 99) || 1);
    if (it.kind === 'potion') {
      const potion = POTIONS.find(p => p.id === it.id);
      if (!potion) continue;
      z.inventory[it.id] = toNonNegInt(z.inventory[it.id], 99) + count;
      const rec = recordCodexItem(state, it.id, now);
      if (rec.ok && rec.isNew) newCodex.push(rec.item);
      rewards.push({
        type: 'potion', icon: potion.icon, name: potion.name, amount: count,
        text: `${potion.icon} ${potion.name} ×${count}${rec.ok && rec.isNew ? ' · 📖 NEW' : ''}`,
        desc: potion.short
      });
    } else if (it.kind === 'snack') {
      const snack = CAMP_SNACKS.find(s => s.id === it.id);
      if (!snack) continue;
      z.inventory[it.id] = toNonNegInt(z.inventory[it.id], 99) + count;
      rewards.push({
        type: 'snack', icon: snack.icon, name: snack.name, amount: count,
        text: `${snack.icon} ${snack.name} ×${count}`, desc: snack.short
      });
    } else if (it.kind === 'fish') {
      const fish = FISH.find(f => f.id === it.id);
      if (!fish) continue;
      z.ingredients[it.id] = toNonNegInt(z.ingredients[it.id], 9999) + count;
      const rec = recordCodexItem(state, it.id, now);
      if (rec.ok && rec.isNew) newCodex.push(rec.item);
      rewards.push({
        type: 'fish', icon: fish.icon, name: fish.name, amount: count,
        text: `${fish.icon} ${fish.name} ×${count}${rec.ok && rec.isNew ? ' · 📖 NEW' : ''}`,
        desc: fish.desc
      });
    }
  }
  if (r.ticket === 'gacha_free') {
    ensureZoneDlcDaily(state, now);
    const daily = getGachaDailyView(state, now);
    if (daily.freeUsed) {
      z.daily.arcadeFreeUsed = false;
      rewards.push({
        type: 'ticket', icon: '🎁', name: '무료 뽑기권', amount: 1,
        text: '🎁 오늘의 무료 뽑기 1회 충전!', desc: '게임존 캡슐 뽑기에서 무료로 뽑아 보세요!'
      });
    } else {
      const bonusStars = Math.max(0, Math.round(12 * starMult));
      const bonusJelly = 1200;
      state.stars = (state.stars || 0) + bonusStars;
      state.jelly = (state.jelly || 0) + bonusJelly;
      if (state.stats) state.stats.totalJellyEarned = (state.stats.totalJellyEarned || 0) + bonusJelly;
      rewards.push({
        type: 'ticket', icon: '🎁', name: '무료 뽑기권', amount: 1,
        text: `🎁 무료 뽑기 사용 가능 · 보너스 ★+${fmtNum(bonusStars)} 🐾+${fmtNum(bonusJelly)}`,
        desc: '오늘의 무료 뽑기는 이미 열려 있어 보너스를 함께 받았어요!'
      });
    }
  }
  if (r.title) {
    const t = ZONE_QUEST_TITLES[r.title];
    if (t) {
      rewards.push({
        type: 'title', icon: t.icon, name: t.name, amount: 1,
        text: `🏅 영구 칭호 「${t.name}」 · 전체 수익 +${t.cpsPct}%`
      });
    }
  }
  return { rewards, newCodex, starMult, title: r.title ? (ZONE_QUEST_TITLES[r.title] || null) : null };
}

// 보상 수령. 이전 화를 완료해야 다음 화를 받을 수 있고, 조건을 채운(ready) 퀘스트만 받을 수 있다.
export function claimZoneQuest(state, questId, now = Date.now(), opts = {}) {
  const quest = QUEST_BY_ID[questId];
  if (!quest) return { ok: false, reason: 'unknown' };
  const st = getQuestStatus(state, questId);
  if (st.status === 'claimed') return { ok: false, reason: 'claimed' };
  if (!isZoneUnlocked(state, quest.zoneId)) return { ok: false, reason: 'locked_zone' };
  if (st.status === 'locked') return { ok: false, reason: 'locked', prevId: st.prevId };
  if (st.status !== 'ready') return { ok: false, reason: 'not_ready', progress: st.progress, total: st.total };

  const maxEnergy = Number.isFinite(Number(opts.maxEnergy)) ? Number(opts.maxEnergy) : 50;
  const q = ensureZoneQuestsState(state);
  const applied = applyQuestRewards(state, quest, now, maxEnergy);

  q.claimed[questId] = now;
  if (applied.title && !q.titles.includes(applied.title.id)) q.titles.push(applied.title.id);
  q.unseenReady = q.unseenReady.filter(id => id !== questId);
  // 다음 화가 이미 조건을 채웠으면 unseenReady에 바로 반영
  syncZoneQuestReady(state);

  const summary = getZoneQuestsSummary(state);
  return {
    ok: true,
    quest,
    rewards: applied.rewards,
    newCodex: applied.newCodex,
    starMult: applied.starMult,
    title: applied.title,
    cpsPct: summary.cpsPct,
    summary
  };
}

// ===== 뷰 (HTML 문자열) =====

// 보상 미리보기 문구
export function describeQuestRewards(quest) {
  const r = quest && quest.rewards ? quest.rewards : {};
  const out = [];
  if (r.stars) out.push(`★ ${fmtNum(r.stars)}`);
  if (r.jelly) out.push(`🐾 ${fmtNum(r.jelly)}`);
  if (r.energy) out.push(`⚡ +${r.energy}`);
  for (const it of r.items || []) {
    const count = Math.max(1, toNonNegInt(it.count, 99) || 1);
    if (it.kind === 'potion') {
      const p = POTIONS.find(x => x.id === it.id);
      out.push(`${p ? p.icon : '🧪'} ${p ? p.name : it.id}${count > 1 ? ` ×${count}` : ''}`);
    } else if (it.kind === 'snack') {
      const s = CAMP_SNACKS.find(x => x.id === it.id);
      out.push(`${s ? s.icon : '🍡'} ${s ? s.name : it.id}${count > 1 ? ` ×${count}` : ''}`);
    } else if (it.kind === 'fish') {
      const f = FISH.find(x => x.id === it.id);
      out.push(`${f ? f.icon : '🐟'} ${f ? f.name : it.id}${count > 1 ? ` ×${count}` : ''}`);
    }
  }
  if (r.ticket === 'gacha_free') out.push('🎁 무료 뽑기권 1회');
  if (r.title) {
    const t = ZONE_QUEST_TITLES[r.title];
    if (t) out.push(`🏅 칭호 「${t.name}」`);
  }
  return out;
}

// 존 활동 모달 헤더의 `📜 퀘스트` 버튼 (보상 대기 시 빨간 `!` 배지)
export function renderZoneQuestButton(state, zoneId) {
  const zs = getZoneQuestZoneSummary(state, zoneId);
  if (!zs) return '';
  const meta = ZONE_QUEST_MASCOTS[zoneId];
  const hasReady = zs.readyCount > 0;
  const badge = hasReady ? '<span class="za-quest-badge" data-zone-quest-badge>!</span>' : '';
  return `<button type="button" class="za-quest-btn${hasReady ? ' has-ready' : ''}" data-action="open-zone-quest" data-zone="${zoneId}" aria-label="${escapeHtml(meta.name)} 마스코트 스토리 퀘스트 열기">
    <span class="za-quest-btn-ico" aria-hidden="true">${nicon('scroll')}</span>
    <span class="za-quest-btn-lbl">퀘스트</span>
    <span class="za-quest-btn-prog">${zs.cleared ? nicon('check') : `${zs.claimedCount}/${zs.total}`}</span>
    ${badge}
  </button>`;
}

// 월드 마스코트 위 `!` 배지 (보상 대기 중일 때만 hidden 해제)
export function renderZoneQuestMascotBadge(state, zoneId) {
  const zs = getZoneQuestZoneSummary(state, zoneId);
  const show = !!(zs && zs.readyCount > 0);
  return `<span class="zm-quest-badge" data-mascot-quest-badge="${zoneId}"${show ? '' : ' hidden'} aria-hidden="true">!</span>`;
}

// 마을 게시판 '도감·쿠폰' 탭 상단의 4마스코트 스토리 요약 배너
export function renderZoneQuestBanner(state) {
  const s = getZoneQuestsSummary(state);
  const sub = s.cpsPct > 0
    ? `영구 보너스 적용 중 · 전체 수익 +${s.cpsPct}% (칭호 ${s.titleCount}/${s.titleTotal})`
    : '4마스코트 스토리 12개 · 3화 완주 시 칭호 + 전체 수익 +5% (올클리어 +20%)';
  const badge = s.ready > 0
    ? `<span class="za-codex-new" data-zone-quest-ready>!${s.ready > 1 ? ` ${s.ready}` : ''}</span>`
    : '';
  return `<button type="button" class="zq-banner${s.ready > 0 ? ' has-ready' : ''}" data-action="open-zone-quest" aria-label="마스코트 스토리 퀘스트 열기">
    <span class="zq-banner-ico" aria-hidden="true">${nicon('scroll')}</span>
    <span class="zq-banner-main">
      <strong>마스코트 스토리 <em>${s.claimed} / ${s.total}</em> · 칭호 <em>${s.titleCount} / ${s.titleTotal}</em> ${badge}</strong>
      <small>${sub}</small>
    </span>
    <span class="zq-banner-arrow" aria-hidden="true">›</span>
  </button>`;
}

function renderQuestResult(result) {
  const quest = result.quest;
  const mascot = ZONE_QUEST_MASCOTS[quest.zoneId];
  const rewards = Array.isArray(result.rewards) ? result.rewards : [];
  const newCodex = Array.isArray(result.newCodex) ? result.newCodex : [];
  const title = result.title || null;
  return `<div class="zqm-result" data-quest-result="${quest.id}">
    <div class="zqm-result-burst" aria-hidden="true"><span>✦</span><span>✨</span><span>★</span><span>✨</span><span>✦</span></div>
    <span class="zqm-result-badge">${nicon('scroll')} ${quest.episode}화 완료!</span>
    <h4 class="zqm-result-title">${escapeHtml(quest.title)}</h4>
    <div class="zqm-result-pills">${rewards.map(r => `<span class="zeum-pill type-${r.type}">${iconText(escapeHtml(r.text))}</span>`).join('')}</div>
    ${title ? `<div class="zqm-title-earned" data-title-earned="${title.id}">
      <span class="zqm-title-medal" aria-hidden="true">${niconForEmoji(title.icon)}</span>
      <div><small>영구 칭호 획득!</small><strong>「${escapeHtml(title.name)}」</strong><em>전체 수익 +${title.cpsPct}% 영구 적용</em></div>
    </div>` : ''}
    ${newCodex.length ? `<div class="zeum-codex-new">${nicon('book')} 도감 신규 등록! ${newCodex.map(i => `${niconForEmoji(i.icon)} ${escapeHtml(i.name)}`).join(' · ')}</div>` : ''}
    <p class="zqm-result-note">${niconForEmoji(mascot.mark)} ${escapeHtml(mascot.name)}: “${escapeHtml(quest.doneLine)}”</p>
    <button type="button" class="zqm-result-ok" data-action="zone-quest-dismiss-result">계속 이야기하기</button>
  </div>`;
}

function renderTitleStrip(summary) {
  const cells = ZONE_QUEST_ORDER.map(zid => {
    const t = ZONE_QUEST_TITLES[getZoneTitleId(zid)];
    const got = summary.titles.includes(t.id);
    return `<span class="zqm-title ${got ? 'is-earned' : 'is-locked'}" data-quest-title="${t.id}">
      <span class="zqm-title-ico" aria-hidden="true">${got ? niconForEmoji(t.icon) : nicon('lock')}</span>
      <span class="zqm-title-name">${got ? escapeHtml(t.name) : '???'}</span>
      <small>${got ? `+${t.cpsPct}% CPS` : escapeHtml(t.zoneLabel)}</small>
    </span>`;
  }).join('');
  return `<div class="zqm-titles">
    <div class="zqm-titles-head"><span>${nicon('medal-ribbon')} 획득 칭호</span><strong>${summary.titleCount} / ${summary.titleTotal}</strong></div>
    <div class="zqm-title-row">${cells}</div>
    <div class="zqm-titles-note">${summary.cpsPct > 0
      ? `영구 보너스 적용 중 · 전체 수익 +${summary.cpsPct}%`
      : '3화 완주 시 영구 칭호 + 전체 수익 +5% · 4마스코트 올클리어 +20%'}</div>
  </div>`;
}

function renderQuestStep(st, zoneUnlocked = true) {
  const rewardChips = describeQuestRewards(st).map(t => `<span class="zqm-reward-chip">${iconText(escapeHtml(t))}</span>`).join('');
  const line = st.status === 'claimed' ? st.doneLine : (st.status === 'ready' ? st.readyLine : st.line);
  const partsHtml = st.parts.map(p => `<div class="zqm-part${p.done ? ' is-done' : ''}">
      <div class="zqm-part-top">
        <span class="zqm-part-lbl">${niconForEmoji(p.icon)} ${escapeHtml(p.label)}</span>
        <span class="zqm-part-num">${p.count}/${p.target}${p.done ? ` ${nicon('check')}` : ''}</span>
      </div>
      <div class="zqm-part-bar" role="progressbar" aria-label="${escapeHtml(p.label)}" aria-valuemin="0" aria-valuemax="${p.target}" aria-valuenow="${p.count}"><span style="width:${p.pct}%"></span></div>
    </div>`).join('');
  const stateLabel = !zoneUnlocked ? `${nicon('lock')} 잠긴 존` : st.status === 'claimed' ? `완료 ${nicon('check')}`
    : st.status === 'ready' ? `${nicon('gift')} 보상 준비!`
      : st.status === 'locked' ? `${nicon('lock')} 잠김` : `${st.progress}/${st.total}`;
  let actionHtml;
  if (!zoneUnlocked) {
    actionHtml = `<button type="button" class="zqm-claim is-disabled" disabled>${nicon('lock')} 먼저 이 존을 열어 주세요</button>`;
  } else if (st.status === 'ready') {
    actionHtml = `<button type="button" class="zqm-claim" data-action="claim-zone-quest" data-quest-id="${st.id}">${nicon('gift')} 보상 받기</button>`;
  } else if (st.status === 'claimed') {
    actionHtml = `<div class="zqm-claimed-note">${st.isFinale ? `${nicon('medal-ribbon')} 칭호 획득 완료` : `${nicon('check')} 보상 수령 완료`}</div>`;
  } else {
    actionHtml = `<button type="button" class="zqm-claim is-disabled" disabled>${st.status === 'locked' ? `${nicon('lock')} 이전 화를 먼저 완료해 주세요` : `진행 중 · ${st.progress}/${st.total}`}</button>`;
  }
  return `<div class="zqm-step is-${st.status}${st.isFinale ? ' is-finale' : ''}" data-quest-step="${st.id}">
    <div class="zqm-step-head">
      <span class="zqm-ep">${st.episode}화</span>
      <strong class="zqm-step-title">${escapeHtml(st.title)}</strong>
      <span class="zqm-state is-${st.status}">${stateLabel}</span>
    </div>
    <p class="zqm-story">${escapeHtml(st.story)}</p>
    <p class="zqm-line">“${escapeHtml(line)}”</p>
    <div class="zqm-parts">${partsHtml}</div>
    <div class="zqm-rewards-row">${rewardChips}</div>
    ${actionHtml}
  </div>`;
}

// 마스코트 스토리·전용 퀘스트 모달 (수채화 크림 톤)
export function renderZoneQuestModal(state, modal = {}, ctx = {}) {
  const now = Number.isFinite(Number(ctx.now)) ? Number(ctx.now) : Date.now();
  const result = ctx.result || null;

  const unlockedZoneIds = ZONE_QUEST_ORDER.filter(zid => isZoneUnlocked(state, zid));
  let zoneId = modal && ZONE_QUEST_CHAINS[modal.zoneId] ? modal.zoneId : '';
  if (!zoneId || !isZoneUnlocked(state, zoneId)) {
    zoneId = unlockedZoneIds.find(zid => getZoneQuestReadyCount(state, zid) > 0) || unlockedZoneIds[0] || 'lab';
  }
  const mascot = ZONE_QUEST_MASCOTS[zoneId];
  const zoneUnlocked = isZoneUnlocked(state, zoneId);
  const zs = getZoneQuestZoneSummary(state, zoneId);
  const summary = getZoneQuestsSummary(state);
  const hasReady = zs.readyCount > 0;
  const readyQuest = zs.list.find(s => s.status === 'ready') || null;

  let speech;
  if (!zoneUnlocked) speech = '아직 이 존은 열려 있지 않아요! 마을에서 존을 먼저 열면 이야기를 시작할 수 있어요.';
  else if (result && result.quest && result.quest.zoneId === zoneId) speech = result.quest.doneLine;
  else if (zs.cleared) speech = mascot.allClearLine;
  else if (readyQuest) speech = readyQuest.readyLine || mascot.readyLine;
  else speech = (zs.current && zs.current.line) || mascot.greeting;

  const tabsHtml = ZONE_QUEST_ORDER.map(zid => {
    const m = ZONE_QUEST_MASCOTS[zid];
    const unlocked = isZoneUnlocked(state, zid);
    const z = unlocked ? getZoneQuestZoneSummary(state, zid) : null;
    const dot = z && z.readyCount > 0 ? '<span class="zqm-tab-dot" aria-hidden="true">!</span>' : '';
    return `<button type="button" class="zqm-tab zqm-theme-${zid}${zid === zoneId ? ' active' : ''}${unlocked ? '' : ' is-locked'}" role="tab" aria-selected="${zid === zoneId ? 'true' : 'false'}" data-action="zone-quest-tab" data-zone="${zid}" ${unlocked ? '' : 'disabled'}>
      <span class="zqm-tab-mark" aria-hidden="true">${unlocked ? niconForEmoji(m.mark) : nicon('lock')}</span>
      <span class="zqm-tab-name">${unlocked ? escapeHtml(m.name) : '잠김'}</span>
      <em>${unlocked ? (z.cleared ? nicon('check') : `${z.claimedCount}/3`) : '-'}</em>${dot}
    </button>`;
  }).join('');

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card modal-pop zone-quest-modal zqm-theme-${zoneId}" role="dialog" aria-label="${escapeHtml(mascot.name)} 마스코트 스토리 퀘스트">
        <div class="zqm-head">
          <div class="zqm-head-title">
            <span class="zqm-head-ico" aria-hidden="true">${nicon('scroll')}</span>
            <div>
              <span class="zqm-head-badge">${niconForEmoji(mascot.mark)} ${escapeHtml(mascot.zoneName)} · 마스코트 스토리</span>
              <h3>${escapeHtml(mascot.name)}의 3화 이야기</h3>
            </div>
          </div>
          <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${nicon('close')}</button>
        </div>
        <div class="zqm-body">
          <div class="zqm-tabs" role="tablist">${tabsHtml}</div>
          ${result ? renderQuestResult(result) : ''}
          <div class="zqm-hero">
            <div class="zqm-avatar-wrap" aria-hidden="true">
              <span class="zqm-avatar-ring"></span>
              <img class="zqm-avatar" src="./${mascot.avatar}" alt="" draggable="false" decoding="async" />
              <span class="zqm-avatar-mark">${niconForEmoji(mascot.mark)}</span>
            </div>
            <div class="zqm-bubble">
              <span class="zqm-bubble-name">${niconForEmoji(mascot.mark)} ${escapeHtml(mascot.name)} <small>${escapeHtml(mascot.role)}</small></span>
              <p class="zqm-bubble-line">${escapeHtml(speech)}</p>
              <div class="zqm-zone-progress">
                <div class="zqm-zone-progress-top">
                  <span>이야기 진행도</span>
                  <strong>${zs.claimedCount} / ${zs.total}</strong>
                  ${hasReady ? `<span class="zqm-ready-chip">${nicon('gift')} 보상 받을 준비!</span>` : ''}
                </div>
                <div class="zqm-zone-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${zs.total}" aria-valuenow="${zs.claimedCount}"><span style="width:${Math.round((zs.claimedCount / zs.total) * 100)}%"></span></div>
              </div>
            </div>
          </div>
          ${renderTitleStrip(summary)}
          <div class="zqm-timeline">
            ${zs.list.map((st, i) => `${i > 0 ? '<div class="zqm-arrow" aria-hidden="true">▾</div>' : ''}${renderQuestStep(st, zoneUnlocked)}`).join('')}
          </div>
          <p class="zqm-foot">3화까지 모두 완주하면 <strong>영구 칭호</strong>와 <strong>전체 수익 +5%</strong>가 적용돼요. 네 마스코트를 모두 완주하면 <strong>+20% CPS</strong>! 진행도는 실험실 활동·수집 도감·깜짝 이벤트 기록과 자동으로 이어져요.</p>
        </div>
      </div>
    </div>`;
}
