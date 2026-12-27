// 냥이네 마법의 레시피 v138 — 마을 자유 산책 고양이(roamCats) & 소품 GPU 레이어 단위 테스트
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  ROAM_VILLAGE_W,
  ROAM_VILLAGE_H,
  ROAM_CAT_ANCHOR_Y,
  ROAM_PROP_ANCHOR_Y,
  ROAM_LANTERN_GLOW_Y_FRAC,
  ROAM_OBSTACLE_INFLATE,
  ROAM_POSE_CROSSFADE_S,
  ROAM_APPROACH_SCALE_MAX,
  ROAM_TURN_AWAY_S,
  ROAM_SPIRAL_LIGHT_CAP,
  ROAM_POND_SHIMMER_CAP,
  ROAM_FIREFLY_CAP,
  ROAM_COATS,
  ROAM_POSES,
  ROAM_STATES,
  ROAM_SUB_ACTIONS,
  ROAM_LOCAL_BOUNDS,
  ROAM_OBSTACLE_RECTS,
  ROAM_OBSTACLE_CIRCLES,
  ROAM_APPROACH_SPOTS,
  ROAM_PROPS,
  ROAM_SPIRAL_LIGHTS,
  ROAM_POND_SHIMMER_STRIP,
  ROAM_FIREFLIES,
  ROAM_SIT_SPOTS,
  ROAM_SLEEP_SPOTS,
  ROAM_WAYPOINTS,
  ROAM_CAT_SPECS,
  villageLocalToWorld,
  resolveRoamPoseForState,
  resolveRoamCatSrc,
  resolveRoamPropSrc,
  isVillageLocalWalkable,
  clampToVillageLocal,
  findVillageRoute,
  computeRouteLength,
  computeRoamTravelTimer,
  computePoseCrossfadeAlphas,
  computeApproachScale,
  computeTurnAwayScaleX,
  startRoamCameraApproach,
  computeRoamMoodTint,
  computeRoamViewBounds,
  isRoamInViewBounds,
  createRoamCatState,
  pickNextRoamBehavior,
  stepRoamCatState,
  stepRoamCatPairs,
  computeLandingSquash,
  computeGroomMotion,
  computeLookAroundMotion,
  computeStretchMotion,
  computePlayHopMotion,
  computePondShimmer,
  computeSpiralLightPoint,
  computeForegroundPondShimmer,
  computeRoamFirefly,
  computeRoamCatMotion,
  computeRoamCatLayout,
  computePropSway,
  computeRoamLanternGlow,
  computePropLayout,
  initRoamCats,
  updateRoamCats,
  onRoamCatsContextLost,
  onRoamCatsContextRestored,
  destroyRoamCats,
  getRoamCatsStatus,
  getRoamCatsSnapshot
} from '../js/roamCats.js';
import { VILLAGE_X, VILLAGE_Y } from '../js/zones.js';
import { getPixiStatus, initPixiWorld, destroyPixiWorld } from '../js/pixiWorld.js';

function makeMockPixi() {
  class MockNode {
    constructor() {
      this.children = [];
      this.parent = null;
      this.x = 0; this.y = 0; this.width = 0; this.height = 0;
      this.alpha = 1; this.visible = true; this.rotation = 0; this.zIndex = 0;
      this.eventMode = 'auto';
      this.interactiveChildren = true;
      this.sx = 1; this.sy = 1;
      this.scale = {
        get x() { return this._parent.sx; },
        get y() { return this._parent.sy; },
        _parent: this,
        set: (sx, sy) => {
          this.sx = sx;
          this.sy = sy == null ? sx : sy;
        }
      };
      this.anchor = { set: (ax, ay) => { this.ax = ax; this.ay = ay; } };
    }
    addChild(c) { c.parent = this; this.children.push(c); return c; }
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; }
    destroy() { this.children = []; }
  }
  class MockSprite extends MockNode {
    constructor(tex) { super(); this.texture = tex; }
  }
  const EMPTY = { width: 1, height: 1, source: { update() {} }, destroy() {} };
  const fromCalls = [];
  const MockPIXI = {
    Container: MockNode,
    Sprite: MockSprite,
    Texture: {
      EMPTY,
      from(src) {
        fromCalls.push(src);
        return { width: 256, height: 256, src, source: { update() {} }, destroy() {} };
      }
    }
  };
  return { MockNode, MockPIXI, EMPTY, fromCalls };
}

test('roamCats 자산 및 좌표계: 8마리 · 4모색×4포즈 SVG · 고밀도 bg/mid/fg 소품 · 거대 나무 센터피스 · 1800x1260 @ VILLAGE_X/Y', () => {
  assert.equal(ROAM_VILLAGE_W, 1800);
  assert.equal(ROAM_VILLAGE_H, 1260);
  assert.equal(VILLAGE_X, 1520);
  assert.equal(VILLAGE_Y, 980);
  assert.equal(ROAM_CAT_ANCHOR_Y, 0.9625);
  assert.ok(Math.abs(ROAM_PROP_ANCHOR_Y - (268 / 280)) < 1e-6);
  assert.equal(ROAM_CAT_SPECS.length, 8);
  assert.ok(ROAM_PROPS.length >= 36 && ROAM_PROPS.length <= 56, `고밀도 bg/mid/fg 소품 확보: ${ROAM_PROPS.length}`);

  // bg / mid / fg 3단 깊이 밀도 + 거대 나무 센터피스 검증
  const bgProps = ROAM_PROPS.filter((p) => p.layer === 'bg');
  const midProps = ROAM_PROPS.filter((p) => p.layer === 'mid');
  const fgProps = ROAM_PROPS.filter((p) => p.layer === 'fg');
  assert.ok(bgProps.length >= 8, `bg 소품 >= 8: ${bgProps.length}`);
  assert.ok(midProps.length >= 16, `mid 소품 >= 16: ${midProps.length}`);
  assert.ok(fgProps.length >= 10, `fg 소품 >= 10: ${fgProps.length}`);
  const giantTrees = ROAM_PROPS.filter((p) => p.id.startsWith('tree_giant_'));
  assert.ok(giantTrees.length >= 3, '거대 나무 센터피스(layered prop-tree) 3겹 이상');
  const crown = ROAM_PROPS.find((p) => p.id === 'tree_giant_crown');
  assert.ok(crown && crown.kind === 'tree' && crown.size >= 340 && crown.zOffset < 0, '거대 나무 메인 크라운 대형·배경 zOffset');

  // 모바일 첫 화면(x 605~1195) 안 5마리 이상 스폰 + 혼합 초기 상태 + 중앙 소품
  const centerCats = ROAM_CAT_SPECS.filter((s) => s.spawnX >= 605 && s.spawnX <= 1195);
  assert.ok(centerCats.length >= 5, `모바일 중앙 스폰 고양이 >= 5: ${centerCats.length}`);
  const centerStates = new Set(centerCats.map((s) => s.initState));
  assert.ok(centerStates.has('walk') && centerStates.has('sit') && centerStates.has('sleep'), '중앙 고양이 walk/sit/sleep 혼합 상태');

  const centerProps = ROAM_PROPS.filter((p) => p.lx >= 605 && p.lx <= 1195);
  assert.ok(centerProps.length >= 14, `모바일 중앙 고밀도 소품 >= 14: ${centerProps.length}`);
  const propKinds = new Set(ROAM_PROPS.map((p) => p.kind));
  assert.ok(propKinds.has('fence') && propKinds.has('sign') && propKinds.has('pot') && propKinds.has('pond') && propKinds.has('tree') && propKinds.has('lantern'));

  const w0 = villageLocalToWorld(0, 0);
  assert.deepEqual(w0, { x: 1520, y: 980 });
  const w1 = villageLocalToWorld(900, 630);
  assert.deepEqual(w1, { x: 2420, y: 1610 });

  // 모든 자산은 assets/roam/*.svg 래퍼만 사용
  for (const coat of ROAM_COATS) {
    for (const pose of ROAM_POSES) {
      const src = resolveRoamCatSrc(coat, pose);
      assert.ok(src.startsWith('./assets/roam/') && src.endsWith('.svg'));
      const p = src.replace(/^\.\//, '');
      assert.ok(fs.existsSync(new URL(`../${p}`, import.meta.url)), `고양이 포즈 SVG 존재: ${p}`);
    }
  }
  for (const state of ROAM_STATES) {
    const mapped = resolveRoamPoseForState(state);
    assert.ok(ROAM_POSES.includes(mapped), `상태 ${state} -> 유효 SVG 포즈 ${mapped}`);
    const src = resolveRoamCatSrc('orange', state);
    assert.ok(src.endsWith(`-${mapped}.svg`), `resolveRoamCatSrc 상태 매핑: ${state} -> ${src}`);
  }
  for (const prop of ROAM_PROPS) {
    const src = resolveRoamPropSrc(prop.kind);
    assert.ok(src.startsWith('./assets/roam/') && src.endsWith('.svg'));
    const p = src.replace(/^\.\//, '');
    assert.ok(fs.existsSync(new URL(`../${p}`, import.meta.url)), `소품 SVG 존재: ${p}`);
  }

  // 개체별 phase 중복 없음 & 카메라 접근 고양이 시차(staggered rhythm) 확인
  const phases = new Set(ROAM_CAT_SPECS.map((s) => createRoamCatState(s, () => 0.5).phase));
  assert.equal(phases.size, 8, '8마리 모두 고유한 개체 위상');
  const approachSpecs = ROAM_CAT_SPECS.filter((s) => s.canApproach);
  assert.ok(approachSpecs.length >= 3 && approachSpecs.length <= 5, `일부 고양이만 카메라 접근: ${approachSpecs.length}`);
  const delays = approachSpecs.map((s) => s.approachDelay).sort((a, b) => a - b);
  for (let i = 1; i < delays.length; i++) {
    assert.ok(delays[i] - delays[i - 1] >= 6, `개체별 접근 리듬 시차 >= 6초: ${delays.join(', ')}`);
  }
});

test('roamCats 경로/장애물 회피: 40px 확장 건물·연못 회피 · 전경 접근 스팟 포함 전 노드 보행 가능', () => {
  assert.equal(ROAM_OBSTACLE_INFLATE, 40);
  assert.equal(isVillageLocalWalkable(900, 500), false, '셰어하우스 내부 회피');
  assert.equal(isVillageLocalWalkable(900, 820), false, '셰어하우스 40px 확장 아래쪽 회피');
  assert.equal(isVillageLocalWalkable(900, 920), false, '가마솥 내부 회피');
  assert.equal(isVillageLocalWalkable(295, 425), false, '연못 수면 회피');
  assert.equal(isVillageLocalWalkable(295, 425 + 120), false, '연못 40px 확장 외곽 회피');
  assert.equal(isVillageLocalWalkable(665, 842), true, '서쪽 광장 진입로 가능');
  assert.equal(isVillageLocalWalkable(900, 1114), true, '남쪽 앞마당 산책로 가능');
  for (const w of ROAM_WAYPOINTS) {
    assert.equal(isVillageLocalWalkable(w.lx, w.ly), true, `웨이포인트 가능: ${w.id}`);
  }
  for (const s of ROAM_SIT_SPOTS) {
    assert.equal(isVillageLocalWalkable(s.lx, s.ly), true, `앉기 스팟 가능: ${s.id}`);
  }
  for (const s of ROAM_SLEEP_SPOTS) {
    assert.equal(isVillageLocalWalkable(s.lx, s.ly), true, `낮잠 스팟 가능: ${s.id}`);
  }
  for (const a of ROAM_APPROACH_SPOTS) {
    assert.equal(isVillageLocalWalkable(a.lx, a.ly), true, `전경 카메라 접근 스팟 가능: ${a.id}`);
  }
  for (const c of ROAM_CAT_SPECS) {
    assert.equal(isVillageLocalWalkable(c.spawnX, c.spawnY), true, `초기 스폰 가능: ${c.id}`);
  }

  assert.deepEqual(clampToVillageLocal(-100, 9999), { x: ROAM_LOCAL_BOUNDS.x1, y: ROAM_LOCAL_BOUNDS.y2 });

  const route = findVillageRoute(472, 468, 1630, 830);
  assert.ok(Array.isArray(route) && route.length >= 2, '건물 우회 다중 웨이포인트');
  assert.deepEqual(route[route.length - 1], { lx: 1630, ly: 830 });
});

test('roamCats v138 카메라 전경 접근: approach → sitFace(확대+꼬리) → turnAway(scaleX 턴) → 작아지며 복귀', () => {
  // 1) computeApproachScale 순수 검증
  const baseWalkScale = computeApproachScale(800, 'walk', 0);
  const midApproachScale = computeApproachScale(920, 'approach', 0.45);
  const fgApproachScale = computeApproachScale(1130, 'approach', 0.95);
  const sitFaceScale = computeApproachScale(1130, 'sitFace', 1.0);
  assert.equal(baseWalkScale, 1.0, '일반 산책은 접근 배율 1.0');
  assert.ok(midApproachScale > 1.05 && fgApproachScale > midApproachScale, '전경 y+ 접근 시 점진적 확대');
  assert.ok(sitFaceScale >= 1.30 && sitFaceScale <= ROAM_APPROACH_SCALE_MAX, `sitFace 최대 확대: ${sitFaceScale.toFixed(3)}`);

  // 2) computeTurnAwayScaleX 순수 검증 (+1 → 0 통과 → -1)
  const tStart = computeTurnAwayScaleX(0, ROAM_TURN_AWAY_S, 1, -1);
  const tMid = computeTurnAwayScaleX(ROAM_TURN_AWAY_S * 0.5, ROAM_TURN_AWAY_S, 1, -1);
  const tEnd = computeTurnAwayScaleX(ROAM_TURN_AWAY_S, ROAM_TURN_AWAY_S, 1, -1);
  assert.ok(Math.abs(tStart.scaleX - 1) < 1e-6 && tStart.done === false);
  assert.ok(Math.abs(tMid.scaleX) < 1e-6 && tMid.pivotLift < -2.5, `턴 중간 scaleX=0 통과 + 리프트: sx=${tMid.scaleX}, lift=${tMid.pivotLift}`);
  assert.ok(Math.abs(tEnd.scaleX - (-1)) < 1e-6 && tEnd.done === true);

  // 3) 전체 4단계 상태 머신 전이 시뮬레이션 (approach → sitFace → turnAway → walk back smaller)
  const st = createRoamCatState({ ...ROAM_CAT_SPECS[0], spawnX: 665, spawnY: 842, initState: 'walk' }, () => 0.4);
  const startLayout = computeRoamCatLayout(st, null);
  startRoamCameraApproach(st, () => 0.3);
  assert.equal(st.state, 'approach', '카메라 접근 시작');
  assert.ok(st.route.length >= 1);

  // approach → sitFace 도착까지 전진
  for (let i = 0; i < 200 && st.state === 'approach'; i++) {
    stepRoamCatState(st, 0.1, () => 0.5);
  }
  assert.equal(st.state, 'sitFace', '전경 도착 시 sitFace 상태 진입');
  assert.ok(st.ly >= 1120, `전경 y+ 도달: ly=${st.ly}`);
  const sitFaceRt = { move: 0, stride: 0, tilt: 0, dirTilt: 0, flipScale: 1 };
  const sitFaceMot = computeRoamCatMotion(st, sitFaceRt, 0.016, 1.3);
  const sitFaceLayout = computeRoamCatLayout(st, sitFaceMot);
  assert.equal(sitFaceMot.sitFaceActive, true);
  assert.ok(sitFaceLayout.totalScale > startLayout.totalScale * 1.35, `전경 확대 확실: ${sitFaceLayout.totalScale.toFixed(3)} vs ${startLayout.totalScale.toFixed(3)}`);
  assert.ok(sitFaceLayout.zIndex > Math.round(villageLocalToWorld(st.lx, st.ly).y), '전경 접근 시 zIndex 우선권');

  // sitFace 만료 → turnAway 진입
  st.timer = 0.05;
  stepRoamCatState(st, 0.1, () => 0.5);
  assert.equal(st.state, 'turnAway', 'sitFace 종료 후 turnAway 전이');

  // turnAway 중간 프레임에서 scaleX 가 0 부근 통과 (stepDt 0.25 클램프 고려해 분할 스텝)
  stepRoamCatState(st, 0.14, () => 0.5);
  stepRoamCatState(st, 0.14, () => 0.5);
  assert.equal(st.state, 'turnAway');
  assert.ok(Math.abs(st.flipScale) < 0.25, `turnAway 중간 scaleX 반전 통과: ${st.flipScale.toFixed(3)}`);
  const turnMot = computeRoamCatMotion(st, { move: 0, stride: 0, tilt: 0, dirTilt: 0, flipScale: st.flipScale }, 0.016, 2.0);
  assert.equal(turnMot.turnAwayActive, true);

  // turnAway 완료 → walk 로 안쪽 복귀 + 작아짐
  stepRoamCatState(st, 0.16, () => 0.5);
  stepRoamCatState(st, 0.16, () => 0.5);
  assert.equal(st.state, 'walk', 'turnAway 완료 후 walk 복귀');
  assert.ok(st.approachCooldown >= 20, '재접근 쿨다운 재설정');

  for (let i = 0; i < 120; i++) {
    stepRoamCatState(st, 0.1, () => 0.5);
  }
  const backLayout = computeRoamCatLayout(st, null);
  assert.ok(backLayout.totalScale < sitFaceLayout.totalScale * 0.85, `복귀 후 스케일 축소: ${backLayout.totalScale.toFixed(3)} < ${sitFaceLayout.totalScale.toFixed(3)}`);
});

test('roamCats 상태 머신: 도착 보장 타이머(pathLen/speed*1.15) · 휴식 비중 · 행동 전환', () => {
  const spec = ROAM_CAT_SPECS[1]; // canApproach: false 개체로 순수 기본 전환 검증
  const st = createRoamCatState(spec, () => 0.5);

  const routeLen = computeRouteLength(0, 0, [{ lx: 440, ly: 0 }]);
  assert.equal(routeLen, 440);
  assert.ok(Math.abs(computeRoamTravelTimer(440, 44) - 11.5) < 1e-6, 'travelTimer = pathLen/speed*1.15');

  // 1) 걷기 이동 & 방향 전환 시 |flipScale| 감속
  st.state = 'walk';
  st.lx = 675;
  st.ly = 865;
  st.facing = 1;
  st.flipScale = 1;
  st.route = [{ lx: 500, ly: 865 }];
  st.arrivalAction = 'sit';
  st.arrivalFacing = -1;
  st.timer = computeRoamTravelTimer(175, 44);

  const beforeTurnX = st.lx;
  stepRoamCatState(st, 0.045, () => 0.5);
  const turnDist = Math.abs(st.lx - beforeTurnX);
  const fullDist = 44 * (st.speedMult || 1) * 0.045;
  assert.ok(turnDist < fullDist * 0.65, `플립 중 감속 이동: ${turnDist.toFixed(3)} < ${(fullDist * 0.65).toFixed(3)}`);
  assert.equal(st.facing, -1, '이동 방향에 맞춰 facing=-1');

  // 2) 연못/벤치 스팟 도착 → sit 전환
  for (let i = 0; i < 60 && st.state === 'walk'; i++) {
    stepRoamCatState(st, 0.15, () => 0.5);
  }
  assert.equal(st.state, 'sit', '앉기 스팟 도착 시 sit 상태 진입');

  // 3) sit 타이머 만료 → walk/run 으로 재개 (roll < 0.28 => run)
  st.timer = 0.05;
  stepRoamCatState(st, 0.1, () => 0.1);
  assert.equal(st.state, 'run', '휴식 종료 후 run 도약 재개');
  assert.ok(st.route.length >= 1, '재개 시 새 목적지 경로 확보');

  // 4) 나무 아래 낮잠 도착 → sleep 전환 → 타이머 만료 후 walk 재개
  st.state = 'walk';
  st.lx = 220;
  st.ly = 1082;
  st.facing = 1;
  st.flipScale = 1;
  st.route = [{ lx: 225, ly: 1082 }];
  st.arrivalAction = 'sleep';
  st.arrivalFacing = 1;
  st.timer = 10;
  stepRoamCatState(st, 0.2, () => 0.5);
  assert.equal(st.state, 'sleep', '나무 아래 스팟 도착 시 sleep 상태 진입');
  assert.equal(st.facing, 1);

  st.timer = 0.05;
  stepRoamCatState(st, 0.1, () => 0.6);
  assert.equal(st.state, 'walk', '낮잠 종료 후 walk 재개');

  const bSit = pickNextRoamBehavior({ state: 'walk', lx: 665, ly: 842 }, () => 0.65);
  assert.equal(bSit.arrivalAction, 'sit');
  const bSleep = pickNextRoamBehavior({ state: 'walk', lx: 665, ly: 842 }, () => 0.9);
  assert.equal(bSleep.arrivalAction, 'sleep');

  // 5) 장기 시뮬레이션으로 전체 7개 상태 정상 순환 + 휴식(sit+sitFace+sleep) 30-42% 비중 검증
  let seed = 1337;
  const detRand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const simCats = ROAM_CAT_SPECS.map((s) => createRoamCatState(s, detRand));
  const timeByState = Object.fromEntries(ROAM_STATES.map((k) => [k, 0]));
  const simDt = 0.1;
  for (let step = 0; step < 6000; step++) {
    for (const c of simCats) {
      timeByState[c.state] += simDt;
      stepRoamCatState(c, simDt, detRand);
    }
  }
  const totalSim = Object.values(timeByState).reduce((a, b) => a + b, 0);
  const restShare = (timeByState.sit + timeByState.sitFace + timeByState.sleep) / totalSim;
  assert.ok(restShare >= 0.30 && restShare <= 0.42, `sit+sitFace+sleep 시간 비중 30-42%: ${(restShare * 100).toFixed(1)}%`);
  assert.ok(timeByState.approach > 0 && timeByState.sitFace > 0 && timeByState.turnAway > 0, '장기 시뮬레이션에서 approach/sitFace/turnAway 전부 발생');
});

test('roamCats 절차적 모션: 걷기 5-6px 홉+바디롤 · 갤럽 · 두리번 틸트 · 기지개 · 크로스페이드 · 원근/접지 그림자', () => {
  const stWalkLeft = createRoamCatState({ ...ROAM_CAT_SPECS[0], initState: 'walk', spawnX: 665, spawnY: 455, facing: -1 }, () => 0.5);
  const stWalkFront = createRoamCatState({ ...ROAM_CAT_SPECS[2], initState: 'walk', spawnX: 665, spawnY: 1110, facing: 1 }, () => 0.5);

  const mNorth = { move: 1.0, stride: 1.2, tilt: 0, dirTilt: 0, flipScale: -1 };
  const mSouth = { move: 1.0, stride: 1.2, tilt: 0, dirTilt: 0, flipScale: 1 };
  const layoutNorth = computeRoamCatLayout(stWalkLeft, computeRoamCatMotion(stWalkLeft, mNorth, 0.016, 1.0));
  const layoutSouth = computeRoamCatLayout(stWalkFront, computeRoamCatMotion(stWalkFront, mSouth, 0.016, 1.0));

  assert.ok(layoutNorth.bodyScaleX < 0, '왼쪽 이동 시 X축 반전');
  assert.ok(layoutSouth.bodyScaleX > 0, '오른쪽 이동 시 정방향');
  assert.ok(layoutSouth.depth > layoutNorth.depth, '남쪽(아래)일수록 y-깊이 스케일 증가');
  assert.ok(layoutSouth.zIndex > layoutNorth.zIndex, '남쪽(아래)일수록 zIndex 증가');

  // 걷기 5~6px 홉 + 좌우 바디 롤 검증
  let maxWalkHop = 0;
  let minRollTilt = Infinity;
  let maxRollTilt = -Infinity;
  const stWalkHop = { ...stWalkFront, vx: 1, vy: 0, flipScale: 1 };
  for (let i = 0; i < 64; i++) {
    const mW = { move: 1.0, stride: (i / 64) * Math.PI * 2, tilt: 3.2, dirTilt: 0, flipScale: 1 };
    const wm = computeRoamCatMotion(stWalkHop, mW, 0.016, 0.5);
    maxWalkHop = Math.max(maxWalkHop, -wm.hopY);
    minRollTilt = Math.min(minRollTilt, wm.tiltDeg);
    maxRollTilt = Math.max(maxRollTilt, wm.tiltDeg);
  }
  assert.ok(maxWalkHop >= 5.0 && maxWalkHop <= 6.2, `걷기 홉 5~6px 범위: ${maxWalkHop.toFixed(2)}px`);
  assert.ok((maxRollTilt - minRollTilt) >= 4.0, `걷기 바디 롤 진폭 확보: ${(maxRollTilt - minRollTilt).toFixed(2)}°`);

  // 세로 이동 시 진행 방향 틸트 검증
  const stDown = { ...stWalkFront, facing: 1, flipScale: 1, vx: 0.2, vy: 0.98 };
  const stUp = { ...stWalkFront, facing: 1, flipScale: 1, vx: 0.2, vy: -0.98 };
  const mDown = { move: 1.0, stride: 0, tilt: 0, dirTilt: 0, flipScale: 1 };
  const mUp = { move: 1.0, stride: 0, tilt: 0, dirTilt: 0, flipScale: 1 };
  for (let i = 0; i < 20; i++) {
    computeRoamCatMotion(stDown, mDown, 0.04, 1.0);
    computeRoamCatMotion(stUp, mUp, 0.04, 1.0);
  }
  assert.ok(mDown.dirTilt > 6.0 && mUp.dirTilt < -6.0, `세로 이동 시 상/하 진행방향 틸트: down=${mDown.dirTilt.toFixed(2)}°, up=${mUp.dirTilt.toFixed(2)}°`);

  // 달리기 갤럽 강화
  const stRun = createRoamCatState({ ...ROAM_CAT_SPECS[4], initState: 'run', spawnX: 860, spawnY: 1114, facing: 1 }, () => 0.5);
  const mRun = { move: 1.7, stride: Math.PI * 0.5, tilt: 3, dirTilt: 0, flipScale: 1 };
  const runMotion = computeRoamCatMotion(stRun, mRun, 0.016, 1.2);
  assert.ok(runMotion.hopY < -8, `강화된 달리기 도약 음수 hopY: ${runMotion.hopY}`);
  assert.ok(runMotion.shadowScaleX < 0.95 && runMotion.shadowOpacity < 0.85, '도약 시 접지 그림자 축소 및 투명화');
  assert.ok(runMotion.shadowOffsetX > 0, '도약 시 접지 그림자 오프셋');

  // v138: 앉아서 두리번 헤드 틸트(look) + 기지개(stretch)
  assert.ok(ROAM_SUB_ACTIONS.includes('look') && ROAM_SUB_ACTIONS.includes('stretch'));
  const lookL = computeLookAroundMotion(Math.PI / (2 * 1.15), 0);
  const lookR = computeLookAroundMotion((3 * Math.PI) / (2 * 1.15), 0);
  assert.ok(lookL.tiltDeg > 5 && lookR.tiltDeg < -5, `앉아 두리번 좌우 헤드 틸트: L=${lookL.tiltDeg.toFixed(2)}°, R=${lookR.tiltDeg.toFixed(2)}°`);

  const strMid = computeStretchMotion(0, 0, 1.2, 2.4);
  const strDone = computeStretchMotion(0, 0, 2.5, 2.4);
  assert.equal(strMid.active, true);
  assert.ok(strMid.scaleX > 1.10 && strMid.scaleY < 0.96, `기지개 가로 신장·세로 낮춤: sx=${strMid.scaleX.toFixed(3)}, sy=${strMid.scaleY.toFixed(3)}`);
  assert.equal(strDone.active, false);

  const stLook = { ...createRoamCatState({ ...ROAM_CAT_SPECS[1], initState: 'sit' }, () => 0.5), subAction: 'look' };
  const stStretch = { ...createRoamCatState({ ...ROAM_CAT_SPECS[1], initState: 'sit' }, () => 0.5), subAction: 'stretch' };
  const motLook = computeRoamCatMotion(stLook, { move: 0, stride: 0, tilt: 0, dirTilt: 0, flipScale: 1 }, 0.016, 1.2);
  const motStretch = computeRoamCatMotion(stStretch, { move: 0, stride: 0, tilt: 0, dirTilt: 0, flipScale: 1 }, 0.016, 1.2);
  assert.equal(motLook.lookActive, true);
  assert.equal(motStretch.stretchActive, true);
  assert.ok(motStretch.scaleX > 1.02, '기지개 상태 모션 통합 반영');

  // 150ms 포즈 크로스페이드 순수 계산
  assert.equal(ROAM_POSE_CROSSFADE_S, 0.15);
  const cfMid = computePoseCrossfadeAlphas(0.075);
  assert.equal(cfMid.active, true);
  assert.ok(Math.abs(cfMid.currentAlpha - 0.5) < 1e-6 && Math.abs(cfMid.prevAlpha - 0.5) < 1e-6);
  const cfDone = computePoseCrossfadeAlphas(0.15);
  assert.equal(cfDone.active, false);
  assert.equal(cfDone.currentAlpha, 1);

  // 앉기·낮잠 숨쉬기 개체별 위상 차이
  const stSitA = createRoamCatState({ ...ROAM_CAT_SPECS[1], initState: 'sit' }, () => 0.5);
  const stSitB = createRoamCatState({ ...ROAM_CAT_SPECS[5], initState: 'sit' }, () => 0.5);
  stSitA.subAction = 'none';
  stSitB.subAction = 'none';
  const sitMotA = computeRoamCatMotion(stSitA, { move: 0, stride: 0, tilt: 0, dirTilt: 0, flipScale: 1 }, 0.016, 0.8);
  const sitMotB = computeRoamCatMotion(stSitB, { move: 0, stride: 0, tilt: 0, dirTilt: 0, flipScale: 1 }, 0.016, 0.8);
  assert.notEqual(sitMotA.scaleY, sitMotB.scaleY, '개체별 호흡 위상 분리');
});

test('roamCats v138 배경·조명·쉬머·반딧불: 거대 나무 z-정렬 · 나선 빛 아크 · 전경 연못 쉬머 · 밤숲 반딧불 · 베일 금지', () => {
  const treeSway = computePropSway(1.2, 0.5, 'tree');
  const bushSway = computePropSway(1.2, 0.5, 'bush');
  const benchSway = computePropSway(1.2, 0.5, 'bench');
  assert.notEqual(treeSway.rotation, 0, '나무 흔들림 활성');
  assert.notEqual(bushSway.rotation, 0, '덤불 흔들림 활성');
  assert.deepEqual(benchSway, { rotation: 0, scaleX: 1, scaleY: 1 });

  // 시간대 틴트
  assert.equal(computeRoamMoodTint('day'), 0xffffff);
  const tintSunset = computeRoamMoodTint('sunset');
  const tintNight = computeRoamMoodTint('night');
  assert.ok(((tintSunset >> 16) & 0xff) > (tintSunset & 0xff), '황혼 틴트: R > B 따뜻한 톤');
  assert.ok((tintNight & 0xff) > ((tintNight >> 16) & 0xff), '밤 틴트: B > R 차가운 청회색 톤');
  const tintMid = computeRoamMoodTint('night', { from: 'sunset', to: 'night', t: 0.5 });
  assert.notEqual(tintMid, tintSunset);
  assert.notEqual(tintMid, tintNight);

  // 가로등 글로우 (낮 off, 황혼/밤 on, 상한 <= 0.60)
  for (const dayMood of ['day', 'morning', 'afternoon']) {
    const g = computeRoamLanternGlow(2.0, 0.4, dayMood, null, true);
    assert.equal(g.visible, false, `${dayMood} 에 가로등 글로우 꺼짐`);
    assert.equal(g.alpha, 0);
  }
  const dusk = computeRoamLanternGlow(2.0, 0.4, 'sunset', null, true);
  const night = computeRoamLanternGlow(2.0, 0.4, 'night', null, true);
  assert.equal(dusk.visible, true);
  assert.equal(night.visible, true);
  assert.ok(night.alpha > dusk.alpha && night.alpha <= 0.6, '밤 글로우가 황혼보다 밝고 상한 이내');
  assert.equal(computeRoamLanternGlow(2.0, 0.4, 'night', null, false).visible, false, 'fxActive=false 시 글로우 꺼짐');

  // 거대 나무 센터피스(bg) vs 광장 소품(mid) vs 전경 연못(fg zOffset -120) vs 고양이 z-정렬
  const giantCrown = ROAM_PROPS.find((p) => p.id === 'tree_giant_crown');
  const lanternProp = ROAM_PROPS.find((p) => p.id === 'lantern_w');
  const fgPond = ROAM_PROPS.find((p) => p.id === 'pond_fg_l');
  const giantLayout = computePropLayout(giantCrown, 1.0, 'night');
  const propLayout = computePropLayout(lanternProp, 1.0, 'night');
  const fgPondLayout = computePropLayout(fgPond, 1.0, 'night');
  const catFgApproach = computeRoamCatLayout({ lx: 835, ly: 1130, state: 'sitFace', approachBoost: 1, facing: 1, baseW: 88 }, null);
  assert.ok(giantLayout.zIndex < propLayout.zIndex, '거대 나무 센터피스가 광장 소품 뒤(낮은 zIndex)');
  assert.ok(fgPondLayout.zIndex < catFgApproach.zIndex, '전경 연못 수면이 카메라 접근 고양이 발 아래');
  assert.ok(Math.abs(propLayout.glow.y - (propLayout.y - ROAM_LANTERN_GLOW_Y_FRAC * propLayout.size)) < 1e-6);

  // 나선형 빛 아크 성능 상한 · 황혼/밤 전용 · 소형 국소 광점(베일 금지)
  assert.ok(ROAM_SPIRAL_LIGHTS.length >= 8 && ROAM_SPIRAL_LIGHTS.length <= ROAM_SPIRAL_LIGHT_CAP);
  const spDay = computeSpiralLightPoint(1.5, ROAM_SPIRAL_LIGHTS[0], 'day', null, true);
  const spNight = computeSpiralLightPoint(1.5, ROAM_SPIRAL_LIGHTS[0], 'night', null, true);
  assert.equal(spDay.visible, false, '낮에는 나선 빛 아크 꺼짐');
  assert.equal(spNight.visible, true, '밤에는 나선 빛 아크 켜짐');
  assert.ok(spNight.alpha > 0 && spNight.alpha <= 0.50 && spNight.size <= 56, '나선 빛 아크 알파/크기 국소 상한(베일 금지)');

  // 전경 연못 수면 가로 쉬머 스트립
  assert.ok(ROAM_POND_SHIMMER_STRIP.length >= 10 && ROAM_POND_SHIMMER_STRIP.length <= ROAM_POND_SHIMMER_CAP);
  const shOn = computeForegroundPondShimmer(1.8, ROAM_POND_SHIMMER_STRIP[0], 'night', null, true);
  const shOff = computeForegroundPondShimmer(1.8, ROAM_POND_SHIMMER_STRIP[0], 'night', null, false);
  assert.equal(shOn.visible, true);
  assert.ok(shOn.width > shOn.height * 3 && shOn.alpha <= 0.42, '가로 쉬머 스트립 비율 및 알파 상한');
  assert.equal(shOff.visible, false, 'fxActive=false 시 쉬머 꺼짐');

  // 밤숲·연못 반딧불 (성능 상한 · 낮 off · 황혼/밤 on · 소형 헤일로)
  assert.ok(ROAM_FIREFLIES.length >= 10 && ROAM_FIREFLIES.length <= ROAM_FIREFLY_CAP);
  const ffDay = computeRoamFirefly(2.0, ROAM_FIREFLIES[0], 'day', null, true);
  const ffSunset = computeRoamFirefly(2.0, ROAM_FIREFLIES[0], 'sunset', null, true);
  const ffNight = computeRoamFirefly(2.0, ROAM_FIREFLIES[0], 'night', null, true);
  const ffOff = computeRoamFirefly(2.0, ROAM_FIREFLIES[0], 'night', null, false);
  assert.equal(ffDay.visible, false, '낮에는 반딧불 꺼짐');
  assert.equal(ffSunset.visible, true, '황혼 반딧불 켜짐');
  assert.equal(ffNight.visible, true, '밤 반딧불 켜짐');
  assert.ok(ffNight.alpha <= 0.56 && ffNight.haloAlpha <= 0.20 && ffNight.haloSize <= 26, '반딧불 국소 상한(베일 금지)');
  assert.equal(ffOff.visible, false, 'fxActive=false 시 반딧불 꺼짐');
});

test('roamCats Pixi 라이프사이클: 고양이·소품·나선빛·쉬머·반딧불 · 컬링 · 컨텍스트 로스트 · DOM 고양이 미숨김 · pointer-events none', async () => {
  assert.equal(initRoamCats({}), false);
  updateRoamCats(16.7, 1.0);

  const { MockNode, MockPIXI } = makeMockPixi();
  const prevImage = globalThis.Image;
  const prevDoc = globalThis.document;
  const htmlClasses = new Set();
  const domCat = { dataset: {} };

  globalThis.Image = class MockImage {
    constructor() { this.naturalWidth = 256; this.complete = true; }
    decode() { return Promise.resolve(); }
    set src(v) { this._src = v; }
    get src() { return this._src; }
  };
  globalThis.document = {
    documentElement: {
      classList: {
        add: (c) => htmlClasses.add(c),
        toggle: (c, f) => { if (f) htmlClasses.add(c); else htmlClasses.delete(c); },
        contains: (c) => htmlClasses.has(c)
      }
    },
    querySelectorAll: () => [domCat],
    createElement: () => ({
      width: 0, height: 0,
      getContext: () => ({
        createRadialGradient: () => ({ addColorStop() {} }),
        fillRect() {}, save() {}, restore() {}, translate() {}, scale() {},
        beginPath() {}, arc() {}, fill() {}
      })
    })
  };

  try {
    const roamLayer = new MockNode();
    const glowLayer = new MockNode();
    assert.equal(initRoamCats({ PIXI: MockPIXI, roamLayer, glowLayer }), true);
    assert.equal(roamLayer.sortableChildren, true);
    assert.equal(roamLayer.eventMode, 'none');

    await new Promise((r) => setTimeout(r, 15));

    // 낮(day) 전체 마을 가시 → 가로등 글로우 0, 나선 빛 0, 반딧불 0, 연못 쉬머 활성
    updateRoamCats(16.7, 1.0, { cam: { x: 2420, y: 1610, scale: 0.7 }, vw: 1600, vh: 1100, mood: 'day' });
    const stDay = getRoamCatsStatus();
    assert.equal(stDay.active, true);
    assert.equal(stDay.catCount, 8);
    assert.equal(stDay.propCount, ROAM_PROPS.length);
    assert.equal(stDay.visibleCats, 8);
    assert.equal(stDay.visibleProps, ROAM_PROPS.length);
    assert.equal(stDay.activeLanternGlows, 0, '낮에는 가로등 글로우 0');
    assert.equal(stDay.activeSpiralLights, 0, '낮에는 나선 빛 아크 0');
    assert.equal(stDay.activeFireflies, 0, '낮에는 반딧불 0');
    assert.ok(stDay.activePondShimmers > 0, '낮에도 전경 연못 쉬머 스트립 활성');

    // 밤(night) 업데이트 → 가로등 글로우·나선 빛 아크·반딧불·쉬머 전부 활성 + 밤 틴트 적용
    const totalLanterns = ROAM_PROPS.filter((p) => p.glow).length;
    updateRoamCats(16.7, 2.0, { cam: { x: 2420, y: 1610, scale: 0.7 }, vw: 1600, vh: 1100, mood: 'night' });
    const stNight = getRoamCatsStatus();
    assert.equal(stNight.activeLanternGlows, totalLanterns, `밤에는 마을 가로등 ${totalLanterns}곳 글로우 활성`);
    assert.equal(stNight.activeSpiralLights, ROAM_SPIRAL_LIGHTS.length, '밤에는 나선 빛 아크 활성');
    assert.ok(stNight.activeFireflies > 0 && stNight.activeFireflies <= ROAM_FIREFLY_CAP, '밤에는 반딧불 활성 및 성능 캡 준수');
    assert.ok(stNight.activePondShimmers > 0 && stNight.activePondShimmers <= ROAM_POND_SHIMMER_CAP, '밤에는 연못 쉬머 활성 및 성능 캡 준수');

    const firstCatNode = roamLayer.children[ROAM_PROPS.length];
    const firstCatBody = firstCatNode.children[1];
    const firstCatPrevSp = firstCatBody.children[0];
    const firstCatSp = firstCatBody.children[1];
    assert.equal(firstCatSp.ay, 0.9625, '고양이 스프라이트 anchorY = 0.9625');
    assert.equal(firstCatSp.tint, computeRoamMoodTint('night'), '밤 시간대 고양이 틴트 적용');
    const firstPropSp = roamLayer.children[0].children[0];
    assert.equal(firstPropSp.tint, computeRoamMoodTint('night'), '밤 시간대 소품 틴트 적용');
    assert.equal(firstCatPrevSp.alpha, 0, '평상시 크로스페이드 이전 스프라이트 투명');

    // 포즈 전환 시 150ms 크로스페이드 런타임 동작 검증
    let sawCrossfade = false;
    const catEndIdx = ROAM_PROPS.length + ROAM_CAT_SPECS.length;
    for (let step = 0; step < 400; step++) {
      updateRoamCats(50, 2.05 + step * 0.05, { cam: { x: 2420, y: 1610, scale: 0.7 }, vw: 1600, vh: 1100, mood: 'sunset' });
      for (let ci = ROAM_PROPS.length; ci < catEndIdx; ci++) {
        const body = roamLayer.children[ci].children[1];
        const prevSp = body.children[0];
        const curSp = body.children[1];
        if (prevSp.visible && prevSp.alpha > 0 && curSp.alpha < 1) {
          sawCrossfade = true;
          assert.ok(Math.abs((prevSp.alpha + curSp.alpha) - 1) < 1e-6, '크로스페이드 알파 합 = 1');
          assert.equal(prevSp.tint, computeRoamMoodTint('sunset'), '크로스페이드 중 이전 스프라이트도 황혼 틴트 유지');
          break;
        }
      }
      if (sawCrossfade) break;
    }
    assert.equal(sawCrossfade, true, '런타임 포즈 전환 시 150ms 크로스페이드 동작 확인');

    // DOM 고양이를 절대 숨기지 않음
    assert.equal(htmlClasses.has('pixi-cats-active'), false);
    assert.equal(domCat.dataset.pixiReady, undefined);

    // 모든 자식 노드의 eventMode === 'none' 확인 + world(roamLayer) add-blend 0건(fx glowLayer 격리)
    const countAdd = (node) => {
      let n = node.blendMode === 'add' ? 1 : 0;
      for (const ch of (node.children || [])) n += countAdd(ch);
      return n;
    };
    assert.equal(countAdd(roamLayer), 0, 'world(roamLayer) 내 add-blend 0건 (나선빛·쉬머·반딧불은 glowLayer 격리)');
    assert.ok(countAdd(glowLayer) > 0, 'fx(glowLayer)에 add-blend 글로우·쉬머·반딧불 배치');
    for (const child of roamLayer.children) {
      assert.equal(child.eventMode, 'none');
    }
    for (const g of glowLayer.children) {
      assert.equal(g.eventMode, 'none');
    }

    // 스냅샷 확인 (approachScale / totalScale 포함)
    const snap = getRoamCatsSnapshot();
    assert.equal(snap.length, 8);
    assert.ok(snap.every((c) => c.x >= VILLAGE_X && c.y >= VILLAGE_Y && Number.isFinite(c.approachScale) && Number.isFinite(c.totalScale)));

    // 뷰포트 밖 컬링 확인 (고양이·소품·나선빛·쉬머·반딧불 전부 컬링)
    updateRoamCats(16.7, 2.1, { cam: { x: 9999, y: 9999, scale: 1 }, vw: 400, vh: 400, mood: 'night' });
    const stCulled = getRoamCatsStatus();
    assert.equal(stCulled.culledCats, 8);
    assert.equal(stCulled.visibleCats, 0);
    assert.equal(stCulled.visibleProps, 0);
    assert.equal(stCulled.activeSpiralLights, 0);
    assert.equal(stCulled.activePondShimmers, 0);
    assert.equal(stCulled.activeFireflies, 0);

    // 컨텍스트 로스트 / 복구
    onRoamCatsContextLost();
    assert.equal(getRoamCatsStatus().active, false);
    assert.equal(roamLayer.visible, false);
    assert.ok(glowLayer.children.every((g) => g.visible === false), '컨텍스트 로스트 시 glowLayer 의 roam FX 스프라이트 전부 숨김');
    onRoamCatsContextRestored();
    assert.equal(getRoamCatsStatus().active, true);
    assert.equal(roamLayer.visible, true);

    const vb = computeRoamViewBounds({ x: 2420, y: 1610, scale: 1 }, 400, 400, 50);
    assert.equal(isRoamInViewBounds(2420, 1610, vb), true);
    assert.equal(isRoamInViewBounds(0, 0, vb), false);

    destroyRoamCats();
    assert.equal(getRoamCatsStatus().active, false);
    assert.equal(getRoamCatsStatus().catCount, 0);
  } finally {
    globalThis.Image = prevImage;
    globalThis.document = prevDoc;
  }
});

test('pixiWorld 통합: reduced-motion · WebGL 실패 시 조용히 무동작 (silent no-op)', async () => {
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  try {
    globalThis.window = { matchMedia: () => ({ matches: true }) };
    globalThis.document = {
      documentElement: { classList: { remove() {}, add() {}, toggle() {} } },
      querySelectorAll: () => []
    };
    const okReduced = await initPixiWorld({ camera: { x: 2420, y: 1610, scale: 0.7 }, getViewport: () => ({ vw: 390, vh: 844 }) });
    assert.equal(okReduced, false);
    assert.equal(getPixiStatus().active, false);
    assert.equal(getRoamCatsStatus().active, false);
    destroyPixiWorld();
  } finally {
    globalThis.window = prevWin;
    globalThis.document = prevDoc;
  }
});

test('roamCats 동적 생활감: 속도 변화 · 돌발 대시 · 그루밍/장난 · 페어 술래잡기 · 착지 스쿼시 · 귀 쫑긋 · 연못 물결', () => {
  const landEarly = computeLandingSquash(0.04, 0.24, 1.0);
  assert.equal(landEarly.active, true);
  assert.ok(landEarly.scaleX > 1.03 && landEarly.scaleY < 0.97, `착지 스쿼시: sx=${landEarly.scaleX.toFixed(3)}, sy=${landEarly.scaleY.toFixed(3)}`);
  assert.ok(landEarly.shadowBoost > 1.0);
  const landDone = computeLandingSquash(0.24, 0.24, 1.0);
  assert.equal(landDone.active, false);
  assert.equal(landDone.scaleX, 1);

  const gr = computeGroomMotion(1.1, 0.2);
  assert.ok(Number.isFinite(gr.tiltDeg) && gr.bobY <= 0);
  const pl = computePlayHopMotion(0.35, 0, 1);
  assert.ok(pl.hopY < 0, '장난치기 뜀 hopY < 0');

  const pondOn = computePondShimmer(1.0, 0.2, true);
  const pondOff = computePondShimmer(1.0, 0.2, false);
  assert.notEqual(pondOn.scaleX, 1);
  assert.deepEqual(pondOff, { scaleX: 1, scaleY: 1 });

  const paceA = pickNextRoamBehavior({ state: 'sit', lx: 665, ly: 842, speedMult: 1 }, () => 0.1);
  const paceB = pickNextRoamBehavior({ state: 'sit', lx: 665, ly: 842, speedMult: 1 }, () => 0.9);
  assert.notEqual(paceA.paceMult, paceB.paceMult, '행동별 다양한 속도 변화');

  const dashCat = createRoamCatState({ ...ROAM_CAT_SPECS[0], initState: 'walk', spawnX: 675, spawnY: 865 }, () => 0.5);
  dashCat.route = [{ lx: 1130, ly: 860 }];
  dashCat.dashCooldown = 0;
  stepRoamCatState(dashCat, 0.1, () => 0.05);
  assert.equal(dashCat.state, 'run', '산책 중 돌발 대시/우다다 버스트 진입');
  assert.ok(dashCat.dashRemaining > 0);
  const prevTrig = dashCat.landingTrigger;
  dashCat.dashRemaining = 0.05;
  stepRoamCatState(dashCat, 0.1, () => 0.5);
  assert.equal(dashCat.state, 'walk', '대시 종료 후 자연스럽게 걷기로 복귀');
  assert.ok(dashCat.landingTrigger > prevTrig, '대시 종료 시 착지 스쿼시 트리거');

  const catA = createRoamCatState({ ...ROAM_CAT_SPECS[0], initState: 'walk', spawnX: 700, spawnY: 860 }, () => 0.5);
  const catB = createRoamCatState({ ...ROAM_CAT_SPECS[2], initState: 'walk', spawnX: 810, spawnY: 865 }, () => 0.5);
  catA.pairCooldown = 0;
  catB.pairCooldown = 0;
  const playPairs = stepRoamCatPairs([catA, catB], 0.2, () => 0.05);
  assert.equal(playPairs, 1, '근거리 두 고양이 장난 페어 성사');
  assert.equal(catA.subAction, 'play');
  assert.equal(catB.subAction, 'play');
  assert.equal(catA.facing, -catB.facing, '장난 페어는 서로 마주봄');

  const catC = createRoamCatState({ ...ROAM_CAT_SPECS[0], initState: 'walk', spawnX: 660, spawnY: 860 }, () => 0.5);
  const catD = createRoamCatState({ ...ROAM_CAT_SPECS[2], initState: 'walk', spawnX: 920, spawnY: 865 }, () => 0.5);
  catC.pairCooldown = 0;
  catD.pairCooldown = 0;
  const chasePairs = stepRoamCatPairs([catC, catD], 0.2, () => 0.05);
  assert.equal(chasePairs, 1, '중거리 두 고양이 술래잡기 페어 성사');
  assert.ok((catC.subAction === 'chase' && catD.subAction === 'flee') || (catC.subAction === 'flee' && catD.subAction === 'chase'));
  assert.equal(catC.state, 'run');
  assert.equal(catD.state, 'run');

  // 카메라 접근 중인 고양이는 페어에 끌려가지 않음
  const catBusy = createRoamCatState({ ...ROAM_CAT_SPECS[0], initState: 'sitFace', spawnX: 835, spawnY: 1130 }, () => 0.5);
  const catNear = createRoamCatState({ ...ROAM_CAT_SPECS[2], initState: 'walk', spawnX: 900, spawnY: 1125 }, () => 0.5);
  catBusy.pairCooldown = 0;
  catNear.pairCooldown = 0;
  assert.equal(stepRoamCatPairs([catBusy, catNear], 0.2, () => 0.05), 0, '카메라 접근 중인 고양이는 페어 제외');

  const mRt = { move: 0, stride: 0, tilt: 0, dirTilt: 0, flipScale: 1, lastLandingTrigger: 0, landingElapsed: 1, landingStrength: 0, earCount: 0, earTimer: 0.01, earElapsed: 1 };
  catA.landingTrigger = 1;
  catA.landingStrength = 1.0;
  const mot = computeRoamCatMotion(catA, mRt, 0.02, 1.0);
  assert.equal(mot.landingActive, true, '착지 트리거 시 스쿼시 활성');
  assert.equal(mot.earActive, true, '정지 중 귀 쫑긋 활성');
});

test('정적 무결성: 버전 v138 · SW 프리캐시 · 비순환 의존성 · CDN/강제레이아웃/베일 금지', () => {
  const appJs = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const swJs = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const roamJs = fs.readFileSync(new URL('../js/roamCats.js', import.meta.url), 'utf8');
  const pixiWorldJs = fs.readFileSync(new URL('../js/pixiWorld.js', import.meta.url), 'utf8');

  const appVer = appJs.match(/const APP_VERSION = 'v(\d+)';/);
  const swVer = swJs.match(/const CACHE_NAME = 'nyang-magic-recipe-v(\d+)';/);
  assert.equal(appVer && Number(appVer[1]), 138, 'APP_VERSION === v138');
  assert.equal(swVer && Number(swVer[1]), 138, 'CACHE_NAME === v138');

  const assets = [...swJs.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter((a) => a && !a.endsWith('/'));
  assert.ok(assets.includes('js/roamCats.js'), 'sw.js 프리캐시에 js/roamCats.js 포함');
  for (const coat of ROAM_COATS) {
    for (const pose of ROAM_POSES) {
      assert.ok(assets.includes(`assets/roam/cat-${coat}-${pose}.svg`), `프리캐시 포함: cat-${coat}-${pose}.svg`);
    }
  }
  const usedPropKinds = new Set(ROAM_PROPS.map((p) => p.kind));
  for (const kind of usedPropKinds) {
    assert.ok(assets.includes(`assets/roam/prop-${kind}.svg`), `사용 소품 프리캐시 포함: prop-${kind}.svg`);
  }
  for (const unused of ['prop-path.svg', 'prop-lights.svg', 'prop-bridge.svg', 'prop-hammock.svg', 'prop-birdhouse.svg', 'prop-can.svg', 'village-meadow.svg']) {
    assert.equal(assets.includes(`assets/roam/${unused}`), false, `미사용 자산 프리캐시 제외: ${unused}`);
  }
  const missing = assets.filter((a) => !fs.existsSync(new URL(`../${a}`, import.meta.url)));
  assert.deepEqual(missing, [], '프리캐시 누락 파일 0건');
  assert.equal(new Set(assets).size, assets.length, '프리캐시 중복 0건');

  assert.ok(pixiWorldJs.includes("from './roamCats.js'"), 'pixiWorld.js 가 roamCats.js 통합');
  const codeOnly = roamJs.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal(/getBoundingClientRect/i.test(codeOnly), false, 'getBoundingClientRect 호출 금지');
  assert.equal(/https?:\/\/|jsdelivr|unpkg|cdnjs/i.test(codeOnly), false, '외부 CDN 금지');
  assert.equal(/pixi-cats-active|data-pixi-ready|visibility:\s*hidden/i.test(codeOnly), false, 'DOM 고양이 숨김 금지');

  const graph = new Map();
  for (const file of ['pixiWorld.js', 'roamCats.js', 'zones.js', 'catMotionMath.js']) {
    const src = fs.readFileSync(new URL(`../js/${file}`, import.meta.url), 'utf8');
    graph.set(file, [...src.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)].map((m) => m[1]));
  }
  const visiting = new Set();
  const visited = new Set();
  const hasCycle = (node) => {
    if (visiting.has(node)) return true;
    if (visited.has(node) || !graph.has(node)) return false;
    visiting.add(node);
    for (const dep of graph.get(node)) {
      if (hasCycle(dep)) return true;
    }
    visiting.delete(node);
    visited.add(node);
    return false;
  };
  for (const node of graph.keys()) {
    assert.equal(hasCycle(node), false, `비순환 그래프 유지: ${node}`);
  }
});
