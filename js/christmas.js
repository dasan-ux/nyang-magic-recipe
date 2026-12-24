// 크리스마스 기간 한정 이벤트 (12/24~12/31 KST) — 마을 트리 키우기 + 산타냥
export const CHRISTMAS_CAT_ID = 'santany';
export const CHRISTMAS_PERIOD_LABEL = '12월 24일 ~ 12월 31일';
export const TREE_STAGES = [
  { stage: 0, name: '작은 트리', img: './assets/christmas/tree-small.svg', desc: '마을 광장에 작은 트리가 도착했어요.' },
  { stage: 1, name: '장식 시작', img: './assets/christmas/tree-small.svg', desc: '리본과 방울을 달기 시작했어요.' },
  { stage: 2, name: '반짝 트리', img: './assets/christmas/tree-decorated.svg', desc: '전구와 오너먼트가 반짝여요.' },
  { stage: 3, name: '완성! 마을 크리스마스 트리', img: './assets/christmas/tree-decorated.svg', desc: '별까지 달았어요. 산타냥이 찾아왔어요!' }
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
