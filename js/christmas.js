// 크리스마스 기간 한정 이벤트 (12/24~12/31 KST) — 마을 트리 키우기 + 산타냥
export const CHRISTMAS_CAT_ID = 'santany';
export const CHRISTMAS_PERIOD_LABEL = '12월 24일 ~ 12월 31일';
// v107: 트리도 이모지 스티커 대신 수채화 4단계 그림(투명 RGBA WebP)으로 — 작은 트리 → 리본·방울 → 전구·오너먼트 → 별·선물
export const TREE_STAGES = [
  { stage: 0, name: '작은 트리', img: './assets/christmas/tree-stage0.webp', desc: '마을 광장에 작은 트리가 도착했어요.' },
  { stage: 1, name: '장식 시작', img: './assets/christmas/tree-stage1.webp', desc: '빨간 리본과 노란 방울을 달기 시작했어요.' },
  { stage: 2, name: '반짝 트리', img: './assets/christmas/tree-stage2.webp', desc: '전구와 오너먼트가 반짝여요.' },
  { stage: 3, name: '완성! 마을 크리스마스 트리', img: './assets/christmas/tree-stage3.webp', desc: '별까지 달았어요. 산타냥이 찾아왔어요!' }
];
export const TREE_UPGRADE_COSTS = [200, 500, 1200]; // stage n -> n+1 젤리 비용
export const TREE_MAX_STAGE = TREE_STAGES.length - 1;

export function isChristmasEventActive(now = new Date()) {
  // KST(UTC+9) 기준 12/24~12/31
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.getUTCMonth() === 11 && kst.getUTCDate() >= 24 && kst.getUTCDate() <= 31;
}

export function createDefaultChristmasState() {
  return { christmas: { treeStage: 0, metSanta: false } };
}

export function sanitizeChristmasState(parsed) {
  const raw = parsed && typeof parsed.christmas === 'object' && parsed.christmas ? parsed.christmas : {};
  const stage = Math.floor(Number(raw.treeStage));
  return {
    christmas: {
      treeStage: Number.isFinite(stage) ? Math.max(0, Math.min(TREE_MAX_STAGE, stage)) : 0,
      metSanta: raw.metSanta === true
    }
  };
}

export function getTreeStageInfo(state) {
  const stage = sanitizeChristmasState(state).christmas.treeStage;
  return TREE_STAGES[stage];
}

export function getNextTreeCost(state) {
  const stage = sanitizeChristmasState(state).christmas.treeStage;
  return stage >= TREE_MAX_STAGE ? null : TREE_UPGRADE_COSTS[stage];
}

// 젤리를 써서 트리 단계 올리기. 성공 시 { ok:true, stage, cost }, 실패 시 { ok:false, reason }
export function upgradeChristmasTree(state) {
  const cost = getNextTreeCost(state);
  if (cost === null) return { ok: false, reason: 'max' };
  if (!state || typeof state.jelly !== 'number' || state.jelly < cost) return { ok: false, reason: 'jelly', cost };
  state.jelly -= cost;
  if (!state.christmas || typeof state.christmas !== 'object') state.christmas = { treeStage: 0, metSanta: false };
  state.christmas.treeStage = sanitizeChristmasState(state).christmas.treeStage + 1;
  return { ok: true, stage: state.christmas.treeStage, cost };
}

export function canMeetSanta(state) {
  const c = sanitizeChristmasState(state).christmas;
  return c.treeStage >= TREE_MAX_STAGE && !c.metSanta;
}

// v107: 마을 크리스마스 트리 스팟 자리(마을 로컬 1800x1260).
//   미션 게시판(오른쪽 끝 588)과 마법의 가마솥(왼쪽 끝 765) 사이의 빈 잔디 —
//   셰어하우스 카드(아래 780)·수다 버튼(quickbar 아래 770)·방명록과 겹치지 않고,
//   모바일 390 첫 화면(마을 로컬 x 600~1196) 안에 온전히 들어온다.
export const XMAS_SPOT = { x: 680, y: 889 };
export const XMAS_SPOT_SIZE = { w: 140, h: 196 };
// 산책 고양이가 트리 뒤로 파고들지 않도록 막는 점유 영역(마을 로컬 좌표, 여유 6px)
export const XMAS_SPOT_OBSTACLE = { x1: 602, y1: 785, x2: 750, y2: 993 };
