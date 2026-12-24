// 크리스마스 기간 한정 이벤트(v107) — 순수 로직 + 수채화 에셋·배치·모달 불변식 테스트
// (node --test tests/christmas.test.js · 브라우저 러너 tmp/v107_run_tests.py)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  TREE_STAGES, TREE_MAX_STAGE, TREE_UPGRADE_COSTS, CHRISTMAS_CAT_ID, CHRISTMAS_PERIOD_LABEL,
  isChristmasEventActive, sanitizeChristmasState, upgradeChristmasTree,
  canMeetSanta, getNextTreeCost, getTreeStageInfo
} from '../js/christmas.js';
import { ZONES, getZoneById, VILLAGE_X, VILLAGE_Y } from '../js/zones.js';
import { getZoneObstacleRects, isRoamWalkable, isWorldCatWalkable, getZoneWalkBounds, snapToWalkable } from '../js/worldCats.js';
import { getCatImgPath, getPoseImgPath, POSE_CAT_IDS, EVENT_CAT_IDS_ART } from '../js/art/cats.js';
import { renderChristmasModal, renderZonePanelModal, XMAS_SPOT, XMAS_SPOT_SIZE } from '../js/views/worldMapView.js';
import { CATS, HOUSE_FLOORS } from '../js/data.js';
import { createInitialState, sanitizeLoadedState } from '../js/storage.js';

// ── KST 12/24~12/31 기간 판정 ──
test('v107 크리스마스 기간 한정: KST 12/24 00:30 ~ 12/31 23:59 활성, 12/23·1/1 비활성', () => {
  assert.equal(isChristmasEventActive(new Date('2026-12-23T15:30:00Z')), true); // 12/24 00:30 KST
  assert.equal(isChristmasEventActive(new Date('2026-12-31T10:00:00Z')), true); // 12/31 19:00 KST
  assert.equal(isChristmasEventActive(new Date('2026-12-23T10:00:00Z')), false); // 12/23 19:00 KST
  assert.equal(isChristmasEventActive(new Date('2026-12-31T16:00:00Z')), false); // 1/1 01:00 KST
  assert.equal(CHRISTMAS_PERIOD_LABEL, '12월 24일 ~ 12월 31일');
});

test('v107 트리 상태: 정제·단계별 비용·업그레이드·산타냥 맞이 조건', () => {
  assert.equal(sanitizeChristmasState({ christmas: { treeStage: 99 } }).christmas.treeStage, TREE_MAX_STAGE);
  assert.equal(sanitizeChristmasState({ christmas: { treeStage: -2 } }).christmas.treeStage, 0);
  assert.equal(sanitizeChristmasState({}).christmas.treeStage, 0);
  assert.equal(sanitizeChristmasState({ christmas: { treeStage: 'x', metSanta: 'yes' } }).christmas.metSanta, false);

  const st = { jelly: 5000, christmas: { treeStage: 0, metSanta: false } };
  assert.equal(getNextTreeCost(st), 200);
  assert.deepEqual(upgradeChristmasTree(st), { ok: true, stage: 1, cost: 200 });
  assert.equal(st.jelly, 4800);
  upgradeChristmasTree(st); upgradeChristmasTree(st);
  assert.equal(st.christmas.treeStage, 3);
  assert.equal(getNextTreeCost(st), null);
  assert.equal(upgradeChristmasTree(st).ok, false);
  assert.equal(TREE_UPGRADE_COSTS.length, 3);

  const poor = { jelly: 100, christmas: { treeStage: 0, metSanta: false } };
  const r = upgradeChristmasTree(poor);
  assert.equal(r.ok, false); assert.equal(r.reason, 'jelly'); assert.equal(poor.jelly, 100);

  assert.equal(canMeetSanta({ christmas: { treeStage: 2, metSanta: false } }), false);
  assert.equal(canMeetSanta({ christmas: { treeStage: 3, metSanta: false } }), true);
  assert.equal(canMeetSanta({ christmas: { treeStage: 3, metSanta: true } }), false);
  assert.equal(getTreeStageInfo({ christmas: { treeStage: 3 } }).img, './assets/christmas/tree-stage3.webp');
});

// ── 수채화 트리 4단계 (투명 RGBA WebP) ──
async function imageInfo(rel) {
  const img = new Image(); img.src = '/' + rel; await img.decode();
  const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
  const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
  const d = cx.getImageData(0, 0, cv.width, cv.height).data;
  let opaque = 0, transparent = 0, minX = cv.width, minY = cv.height, maxX = -1, maxY = -1;
  const alpha = new Uint8Array(cv.width * cv.height);
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
    const a = d[(y * cv.width + x) * 4 + 3]; alpha[y * cv.width + x] = a;
    if (a > 200) opaque++; if (a < 20) transparent++;
    if (a > 25) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  }
  return { w: cv.width, h: cv.height, alpha, opaque, transparent, minX, minY, maxX, maxY };
}

test('v107 트리 4단계 수채화 이미지: 단계마다 다른 투명 RGBA WebP · 이모지 장식 없음', async () => {
  assert.equal(TREE_STAGES.length, 4);
  const srcs = TREE_STAGES.map(s => s.img);
  assert.equal(new Set(srcs).size, 4, '단계별 그림이 모두 달라야 한다');
  for (const s of TREE_STAGES) {
    assert.ok(/^\.\/assets\/christmas\/tree-stage[0-3]\.webp$/.test(s.img), s.img);
    assert.ok(fs.existsSync('/' + s.img.slice(2) + '?v=107'), `트리 그림 존재 ${s.img}`);
    const info = await imageInfo(s.img.slice(2));
    assert.ok(info.opaque > 20000, `${s.img} 수채화 트리 내용`);
    assert.ok(info.transparent > 20000, `${s.img} 투명 배경(RGBA)`);
    assert.equal(info.alpha[0], 0, `${s.img} 모서리 투명`);
  }
  const html3 = renderChristmasModal({ jelly: 5000, ownedCats: [], christmas: { treeStage: 3, metSanta: false } });
  assert.ok(html3.includes('./assets/christmas/tree-stage3.webp'));
  for (const emoji of ['🎀', '🔔', '⭐']) assert.ok(!html3.includes(emoji), `이모지 장식 제거 ${emoji}`);
  assert.ok(!html3.includes('xmas-orn'), '이모지 장식 span 제거');
  assert.ok(!/\.svg/.test(html3), '크리스마스 모달에 SVG 스티커 없음');
  assert.ok(html3.includes(CHRISTMAS_PERIOD_LABEL), '기간 한정 기간 표시');
  assert.ok(html3.includes('4/4단계'), '4/4단계 표시');
  assert.ok(html3.includes('data-action="christmas-meet-santa"'), '산타냥 맞이하기 버튼');
  assert.ok(html3.includes('./assets/christmas/santany.webp'), '산타냥 수채화 그림');
  const html0 = renderChristmasModal({ jelly: 50, ownedCats: [], christmas: { treeStage: 0, metSanta: false } });
  assert.ok(html0.includes('./assets/christmas/tree-stage0.webp'));
  assert.ok(html0.includes('data-action="christmas-upgrade-tree"'));
  assert.ok(!html0.includes('christmas-meet-santa'));
});

// ── 수채화 산타냥 6포즈 (sit + wink·walk_a·walk_b·run·sleep) ──
test('v107 산타냥 수채화 6포즈: 경로·투명 RGBA·320 프레임 정렬', async () => {
  assert.ok(EVENT_CAT_IDS_ART.includes(CHRISTMAS_CAT_ID));
  assert.ok(POSE_CAT_IDS.includes(CHRISTMAS_CAT_ID));
  assert.equal(getCatImgPath('santany'), './assets/christmas/santany.webp');
  const poses = ['wink', 'walk_a', 'walk_b', 'run', 'sleep'];
  const paths = [getCatImgPath('santany'), ...poses.map(p => getPoseImgPath('santany', p))];
  assert.equal(new Set(paths).size, 6, 'sit 포함 6장 모두 다른 파일');
  assert.equal(getPoseImgPath('santany', 'sit'), './assets/christmas/poses/santany_walk_a.webp');
  for (const rel of paths) {
    assert.ok(rel.startsWith('./assets/christmas/'), rel);
    assert.ok(fs.existsSync('/' + rel.slice(2) + '?v=107'), rel);
    const info = await imageInfo(rel.slice(2));
    assert.equal(info.w, 320); assert.equal(info.h, 320);
    assert.ok(info.opaque > 8000, `${rel} 내용`);
    assert.ok(info.transparent > 15000, `${rel} 투명 배경`);
    assert.equal(info.alpha[0], 0, `${rel} 모서리 투명`);
    assert.ok(Math.abs(info.maxY - 311) <= 2, `${rel} 발끝 정렬 y=${info.maxY}`);
    assert.ok(info.minX >= 2 && info.maxX <= 318, `${rel} 좌우 여백`);
  }
  // 데이터: 4층 존 라운지 가족 + 이벤트 고양이 등록
  const santa = CATS.find(c => c.id === 'santany');
  assert.ok(santa && santa.eventId === 'christmas' && santa.floor === 'lounge');
  const lounge = HOUSE_FLOORS.find(f => f.id === 'lounge');
  assert.deepEqual(lounge.cats, ['podo', 'soli', 'melo', 'soda', 'santany']);
  const loaded = sanitizeLoadedState({ christmas: { treeStage: 3, metSanta: true }, ownedCats: ['santany'] });
  assert.equal(loaded.christmas.treeStage, 3);
  assert.ok(loaded.ownedCats.includes('santany'));
  // 초기 상태에도 christmas 기본값이 들어간다
  assert.deepEqual(createInitialState().christmas, { treeStage: 0, metSanta: false });
});

test('v107 산타냥 walk_a ↔ walk_b 대각선 교차 보행: 앞뒤 실루엣이 갈리고 근측 뒷발이 들리고/착지한다', async () => {
  const A = (await imageInfo('assets/christmas/poses/santany_walk_a.webp')).alpha;
  const B = (await imageInfo('assets/christmas/poses/santany_walk_b.webp')).alpha;
  const bandDiff = (x0, x1, y0 = 250, y1 = 315) => {
    let n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * 320 + x;
      if ((A[i] > 60) !== (B[i] > 60)) n++;
    }
    return n;
  };
  const bottomIn = (arr, x0, x1) => {
    for (let y = 319; y >= 0; y--) for (let x = x0; x < x1; x++) if (arr[y * 320 + x] > 60) return y;
    return -1;
  };
  assert.ok(bandDiff(0, 100) >= 1200, `근측 뒷다리 교차 diff=${bandDiff(0, 100)}`);
  assert.ok(bandDiff(155, 225) >= 700, `근측 앞다리 교차 diff=${bandDiff(155, 225)}`);
  assert.ok(bandDiff(100, 155) >= 250, `뒷다리 사이 교차 diff=${bandDiff(100, 155)}`);
  assert.ok(bottomIn(A, 0, 100) <= 300, `walk_a 근측 뒷발 들림 y=${bottomIn(A, 0, 100)}`);
  assert.ok(bottomIn(B, 0, 100) >= 305, `walk_b 근측 뒷발 착지 y=${bottomIn(B, 0, 100)}`);
});

// ── 캠핑장 모닥불 ↔ 모닥이 가림 수정 ──
test('v107 캠핑장 모닥이 가림 0: mascotLane이 모닥불 z(1030)보다 앞(아래)에 있고, 모닥이 발끝 z가 항상 더 크다', () => {
  const tent = getZoneById('tent');
  const lane = tent.mascotLane;
  const fireSlot = tent.facilities.find(f => f.id === 'fire');
  assert.ok(fireSlot && fireSlot.place);
  const fireZ = fireSlot.place.y; // renderZonePlacedItem 기본 z = place.y
  assert.equal(fireZ, 1030);
  assert.ok(lane.y1 >= fireZ + 8, `lane.y1=${lane.y1} > fireZ=${fireZ}`);
  assert.ok(lane.y2 > lane.y1);
  // 모닥이(발끝 y=zone-local)의 z-index가 모닥불 z보다 항상 크다 → 불꽃·돌링에 가려지지 않는다
  assert.ok(Math.round(lane.y1) > fireZ, 'mascot z min > fire z');
  // 산책 고양이: 모닥불 점유 영역은 막히고, 앞/옆은 지나갈 수 있다
  const rects = getZoneObstacleRects('tent');
  const fire = rects.find(r => r.id === 'fire');
  assert.ok(fire, '캠핑장 모닥불 장애물 rect');
  const fireCx = (fire.x1 + fire.x2) / 2, fireCy = (fire.y1 + fire.y2) / 2;
  const state = { unlockedZones: ['village', 'tent'] };
  assert.equal(isRoamWalkable(fireCx, fireCy, state), false, '모닥불 속은 못 걷는다');
  assert.equal(isWorldCatWalkable(fireCx, fireCy, 'tent'), false);
  // 모닥불 앞(바닥 쪽)과 옆(왼쪽·오른쪽)은 열려 있다
  const b = getZoneWalkBounds('tent');
  const front = { x: fireCx, y: fire.y2 + 26 };
  assert.ok(front.y <= b.y2, 'front inside walk bounds');
  assert.equal(isRoamWalkable(front.x, front.y, state), true, '모닥불 앞 통행');
  assert.equal(isRoamWalkable(fire.x1 - 40, fireCy, state), true, '모닥불 왼쪽 옆 통행');
  assert.equal(isRoamWalkable(fire.x2 + 40, fireCy, state), true, '모닥불 오른쪽 옆 통행');
});

// ── v107: 존 메뉴 모달에서 통합 자유 산책 안내 카드 제거 ──
test('v107 존 메뉴 모달: 통합 자유 산책 안내 카드 제거 (산책 기능은 유지)', () => {
  const st = createInitialState();
  st.unlockedZones = ['village', 'lab'];
  const html = renderZonePanelModal(st, 'lab');
  assert.ok(html.includes('zone-panel-body') && html.includes('open-zone-activity'), '존 메뉴는 그대로');
  assert.ok(!html.includes('zone-roam-info'), '안내 카드 제거');
  assert.ok(!html.includes('통합 자유 산책'), '통합 자유 산책 문구 제거');
  assert.ok(!html.includes('zone-roam-stats') && !html.includes('zone-roam-areas'));
  // 기능 자체(통합 산책 판정)는 그대로 살아 있다
  const zone = getZoneById('lab');
  assert.equal(isRoamWalkable(zone.x + 900, zone.y + 900, st), true, '열린 존 산책 가능');
  assert.equal(isRoamWalkable(VILLAGE_X + 1150, VILLAGE_Y + 822, st), true, '마을 산책 가능');
});

// ── v107: 마을 크리스마스 트리 스팟 위치·겹침 ──
test('v107 마을 크리스마스 트리 스팟: 셰어하우스·수다 버튼·가마솥·방명록과 겹치지 않는 빈 자리', () => {
  const halfW = XMAS_SPOT_SIZE.w / 2, halfH = XMAS_SPOT_SIZE.h / 2;
  const xmas = { x1: XMAS_SPOT.x - halfW, x2: XMAS_SPOT.x + halfW, y1: XMAS_SPOT.y - halfH, y2: XMAS_SPOT.y + halfH };
  // v106 라이브 실측(마을 로컬 1800x1260) 박스들 — 여유를 두고 겹침 0을 요구한다
  const boxes = {
    sharehouse: { x1: 640, y1: 250, x2: 1160, y2: 780 },
    houseRoof: { x1: 608, y1: 248, x2: 1192, y2: 576 },
    quickbar: { x1: 653, y1: 733, x2: 1145, y2: 770 },
    cauldron: { x1: 765, y1: 816, x2: 1033, y2: 1058 },
    guestbook: { x1: 1236, y1: 859, x2: 1424, y2: 1041 },
    board: { x1: 352, y1: 845, x2: 588, y2: 1063 },
    boutique: { x1: 235, y1: 521, x2: 495, y2: 769 },
    arcade: { x1: 1306, y1: 521, x2: 1562, y2: 767 },
    guest: { x1: 1295, y1: 258, x2: 1525, y2: 490 }
  };
  const hit = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
  for (const [name, b] of Object.entries(boxes)) {
    assert.equal(hit(xmas, b), false, `크리스마스 트리 스팟 ↔ ${name} 겹침 0`);
  }
  // 마을 안 + 배경이 완전히 불투명한 영역(가장자리 페더 x>1520·y>1000 밖)
  assert.ok(xmas.x1 > 40 && xmas.x2 < 1520 && xmas.y1 > 200 && xmas.y2 < 1000, `스팟 박스=${JSON.stringify(xmas)}`);
  // 크리스마스 기간에는 트리 자리도 산책 장애물 — 안에 있던 스폰(700,825)은 가까운 빈 잔디로 자동 이동
  if (isChristmasEventActive()) {
    const stV = { unlockedZones: ['village'] };
    assert.equal(isRoamWalkable(VILLAGE_X + XMAS_SPOT.x, VILLAGE_Y + XMAS_SPOT.y, stV), false, '트리 자리 점유');
    assert.equal(isRoamWalkable(VILLAGE_X + 700, VILLAGE_Y + 825, stV), false, '스폰 0이 트리 자리와 겹침');
    const snapped = snapToWalkable(VILLAGE_X + 700, VILLAGE_Y + 825, stV);
    assert.ok(isRoamWalkable(snapped.x, snapped.y, stV), '스냅 결과는 산책 가능');
    assert.ok(Math.hypot(snapped.x - (VILLAGE_X + 700), snapped.y - (VILLAGE_Y + 825)) < 200, '가까운 곳으로 스냅');
  }
});
