// 크리스마스 이벤트 순수 로직 테스트 — node tests/christmas.test.js
import assert from 'node:assert';
import {
  isChristmasEventActive, sanitizeChristmasState, upgradeChristmasTree,
  canMeetSanta, getNextTreeCost, TREE_MAX_STAGE
} from '../js/christmas.js';

let passed = 0;
function check(name, fn) { fn(); passed++; console.log('ok -', name); }

// KST 12/24 00:30 = UTC 12/23 15:30
check('12/24 KST active', () => assert.equal(isChristmasEventActive(new Date('2026-12-23T15:30:00Z')), true));
check('12/31 KST active', () => assert.equal(isChristmasEventActive(new Date('2026-12-31T10:00:00Z')), true));
check('12/23 KST inactive', () => assert.equal(isChristmasEventActive(new Date('2026-12-23T10:00:00Z')), false));
check('1/1 KST inactive', () => assert.equal(isChristmasEventActive(new Date('2026-12-31T16:00:00Z')), false));

check('sanitize clamps stage', () => {
  assert.equal(sanitizeChristmasState({ christmas: { treeStage: 99 } }).christmas.treeStage, TREE_MAX_STAGE);
  assert.equal(sanitizeChristmasState({ christmas: { treeStage: -2 } }).christmas.treeStage, 0);
  assert.equal(sanitizeChristmasState({}).christmas.treeStage, 0);
  assert.equal(sanitizeChristmasState({ christmas: { treeStage: 'x', metSanta: 'yes' } }).christmas.metSanta, false);
});

check('upgrade spends jelly and stages up', () => {
  const st = { jelly: 5000, christmas: { treeStage: 0, metSanta: false } };
  assert.equal(getNextTreeCost(st), 200);
  assert.deepEqual(upgradeChristmasTree(st), { ok: true, stage: 1, cost: 200 });
  assert.equal(st.jelly, 4800);
  upgradeChristmasTree(st); upgradeChristmasTree(st);
  assert.equal(st.christmas.treeStage, 3);
  assert.equal(getNextTreeCost(st), null);
  assert.equal(upgradeChristmasTree(st).ok, false);
});

check('upgrade fails without jelly', () => {
  const st = { jelly: 100, christmas: { treeStage: 0, metSanta: false } };
  const r = upgradeChristmasTree(st);
  assert.equal(r.ok, false); assert.equal(r.reason, 'jelly'); assert.equal(st.jelly, 100);
});

check('canMeetSanta only at max stage before meeting', () => {
  assert.equal(canMeetSanta({ christmas: { treeStage: 2, metSanta: false } }), false);
  assert.equal(canMeetSanta({ christmas: { treeStage: 3, metSanta: false } }), true);
  assert.equal(canMeetSanta({ christmas: { treeStage: 3, metSanta: true } }), false);
});

console.log(`\n${passed} passed`);
