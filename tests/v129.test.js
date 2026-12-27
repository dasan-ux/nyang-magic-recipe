// 냥이네 마법의 레시피 v129 — 모션 깜빡임 제거 · 대표 고양이/빠른 배치 · 가족 그리드/의상 필터
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { computeWalkFrame, computeWalk4Frame, computeGallop, ACTOR_SCAN_INTERVAL_MS, refreshActorNodes, primeActorWalkFrame } from '../js/catMotion.js';
import { grantUnlockedZoneCats } from '../js/zones.js';
import { createInitialState, sanitizeLoadedState, getRepresentativeCatId } from '../js/storage.js';
import { getPreferredZoneId, pickRoamDest, PREFERRED_ZONE_BIAS } from '../js/worldCats.js';
import { renderCatsView } from '../js/views/catsView.js';

const css = fs.readFileSync(new URL('../css/styles.css', import.meta.url), 'utf8');
const appJs = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const swJs = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

test('v129 걷기 프레임: 2프레임·4프레임 모두 stride 위상으로 순환한다', () => {
  const two = [0, 0.25, 0.5, 0.75].map(f => computeWalkFrame(f * Math.PI * 2, 2));
  assert.deepEqual(two, [0, 0, 1, 1]);
  const four = [0, 0.25, 0.5, 0.75].map(f => computeWalkFrame(f * Math.PI * 2, 4));
  assert.deepEqual(four, [0, 1, 2, 3]);
  assert.equal(computeWalk4Frame(Math.PI), 2);
  // 음수 위상도 안전하게 감긴다
  assert.equal(computeWalkFrame(-Math.PI / 2, 4), 3);
});

test('v129 갤럽: 달리기에서만 큰 도약·신축이 나오고 걷기와 구분된다', () => {
  let maxArc = 0, maxStretch = 0;
  for (let i = 0; i < 64; i++) {
    const g = computeGallop((i / 64) * Math.PI * 2, 1.7);
    maxArc = Math.max(maxArc, -g.arcY);
    maxStretch = Math.max(maxStretch, g.scaleX - 1);
  }
  assert.ok(maxArc > 5.0 && maxArc <= 6.5, `도약 진폭 ${maxArc}`);
  assert.ok(maxStretch > 0.035, `신축 ${maxStretch}`);
  const still = computeGallop(1.2, 0);
  assert.equal(still.arcY, 0);
  assert.equal(still.scaleX, 1);
});

test('v129 성능: 액터 스캔 스로틀 + 포즈 async/배경 sync 디코딩 게이트', () => {
  assert.ok(ACTOR_SCAN_INTERVAL_MS >= 250);
  const catsJs = fs.readFileSync(new URL('../js/art/cats.js', import.meta.url), 'utf8');
  assert.ok(!catsJs.includes('decoding="sync"'), '포즈 이미지는 async 유지');
  const worldMapJs = fs.readFileSync(new URL('../js/views/worldMapView.js', import.meta.url), 'utf8');
  // 배경(존·마을·백드롭)은 async pop-in 방지를 위해 sync 게이트 유지, 마스코트 포즈는 async
  const bgLines = worldMapJs.split('\n').filter(l => /zone-bg-img|village-bg-img|world-backdrop-img/.test(l) && l.includes('<img'));
  assert.ok(bgLines.length >= 3, `배경 img ${bgLines.length}곳`);
  assert.ok(bgLines.every(l => l.includes('decoding="sync"')), '배경 img 전부 decoding=sync');
  assert.ok(worldMapJs.includes('class="pose-img"') && worldMapJs.includes('decoding="async"'), '마스코트 포즈는 async 유지');
});

test('v129 CSS: 걷기 프레임은 data-walk-frame이 고르고 들어오는 프레임이 먼저 불투명해진다', () => {
  assert.ok(css.includes('[data-walk-frame="0"] > .pose-walk-a'));
  assert.ok(css.includes(':not(.has-walk4)[data-walk-frame="1"] > .pose-walk-b'));
  // 프레임 주기(147ms)의 1/3 이하 crisp 전환 — 구 130ms+40ms 고스팅 제거
  assert.ok(css.includes('transition: opacity 40ms ease-out 0ms, transform 40ms ease-out 0ms'));
  assert.ok(!css.includes('transition: opacity 130ms'), '긴 나가는 프레임 전환 제거');
  assert.ok(!css.includes('transition: opacity 55ms'), '55ms 들어오는 프레임 전환 제거');
  assert.ok(css.includes('transform: scale(1.08)'), '나가는 프레임 스케일 보정');
  // data-walk-frame 없는 신규 액터: 구 CSS 타이머 차단 + 첫 프레임 정적 표시
  assert.ok(css.includes('.has-poses:not([data-walk-frame]) > .pose-walk-a'));
  const fallback = css.slice(css.indexOf(':not([data-walk-frame])'));
  assert.ok(fallback.slice(0, 900).includes('animation: none !important'), '속성 없는 액터 구 타이머 차단');
  assert.ok(css.includes('.rep-cat-ribbon'));
  assert.ok(css.includes('.family-grid'));
  assert.ok(css.includes('.quick-place-bar'));
});

test('v129 대표 고양이: 기본값·구세이브 병합·오염 id 폴백', () => {
  assert.equal(createInitialState().representativeCatId, 'mochi');
  assert.equal(sanitizeLoadedState({ ownedCats: ['mochi', 'oreo'], representativeCatId: 'oreo' }).representativeCatId, 'oreo');
  assert.equal(sanitizeLoadedState({ ownedCats: ['mochi', 'oreo'], representativeCatId: 'kong' }).representativeCatId, 'mochi');
  assert.equal(sanitizeLoadedState({}).representativeCatId, 'mochi');
  assert.equal(getRepresentativeCatId({ ownedCats: ['oreo'], representativeCatId: 'kong' }), 'oreo');
});

test('v129 빠른 배치: 선호 존 편향 70%, 잠긴 존·마을은 선호 없음', () => {
  const state = { unlockedZones: ['village', 'lab', 'tent'], catZones: { mochi: 'lab', oreo: 'arcade', kong: 'village' } };
  assert.equal(getPreferredZoneId(state, 'mochi'), 'lab');
  assert.equal(getPreferredZoneId(state, 'oreo'), null); // 잠긴 존
  assert.equal(getPreferredZoneId(state, 'kong'), null); // 마을 = 선호 없음
  assert.equal(PREFERRED_ZONE_BIAS, 0.7);
  assert.equal(pickRoamDest(['lab', 'tent'], 'lab', () => 0.1), 'lab');
  assert.equal(pickRoamDest(['lab', 'tent'], 'lab', () => 0.99), 'tent');
  assert.equal(pickRoamDest([], 'lab', () => 0.1), null);
});

test('v129 고양이 탭: 대표 스테이지·빠른 배치·가족 그리드·보유만 보기 렌더', () => {
  const state = createInitialState();
  state.ownedCats = ['mochi', 'oreo', 'kong'];
  state.representativeCatId = 'oreo';
  state.unlockedZones = ['village', 'lab'];
  state.catZones = { kong: 'lab' };
  const html = renderCatsView({ state, selectedStageCatId: 'kong', quickPlaceZone: 'lab', wardrobeOwnedOnly: false });
  assert.ok(html.includes('rep-stage'));
  assert.ok(html.includes('빠른 배치'));
  assert.ok(html.includes('family-grid-card'));
  assert.ok(html.includes('data-action="quick-place-cat"'));
  assert.ok(html.includes('data-action="set-representative-cat"'));
  assert.ok(html.includes('실험실 선호'));
  assert.ok(html.includes('대표 고양이'));
  // 빠른 배치 꺼짐이면 그리드 탭은 스테이지 선택
  const html2 = renderCatsView({ state });
  assert.ok(html2.includes('data-action="select-stage-cat"'));
  // 옷장 보유만 보기: 보유 의상만 남는다
  const html3 = renderCatsView({ state, selectedWardrobeCatId: 'mochi', wardrobeOwnedOnly: true });
  const tilesOwned = (html3.match(/costume-tile soup-costume-tile/g) || []).length;
  const html4 = renderCatsView({ state, selectedWardrobeCatId: 'mochi', wardrobeOwnedOnly: false });
  const tilesAll = (html4.match(/costume-tile soup-costume-tile/g) || []).length;
  assert.ok(tilesOwned < tilesAll, `보유만 ${tilesOwned} < 전체 ${tilesAll}`);
  assert.ok(html3.includes('보유만 보기'));
});

test('v129 버전: APP_VERSION·SW 캐시·패치노트 동기화', () => {
  assert.ok(appJs.includes("const APP_VERSION = 'v132'"));
  assert.ok(swJs.includes("nyang-magic-recipe-v132-gpu"));
  assert.ok(appJs.includes('대표 고양이'));
});

test('v129 P0-1/P0-3: innerHTML 교체 후 캐시 노드 재조회 + data-walk-frame 즉시 부여', () => {
  const node = (walk4 = false) => ({
    isConnected: true, dataset: {}, style: {},
    classList: { contains: (c) => walk4 && c === 'has-walk4' }
  });
  const oldBody = node(), oldShadow = node(), oldFlip = node(), oldTorso = node(true);
  const newBody = node(), newShadow = node(), newFlip = node(), newTorso = node(true);
  const fresh = {
    ':scope > .room-cat-body': newBody,
    ':scope > .room-cat-shadow': newShadow,
    '.room-cat-flip': newFlip,
    '.cat-3d-torso.has-poses': newTorso
  };
  const a = {
    el: {
      classList: { contains: (c) => c === 'state-walk' },
      querySelector: (sel) => fresh[sel] || null
    },
    body: oldBody, shadow: oldShadow, flip: oldFlip, torso4: oldTorso,
    hasPoses: true, walkFrames: 4, walk4Frame: 2, stride: Math.PI // 4프레임 중 2번
  };
  // rebuildActor가 innerHTML을 갈아끼운 상황: 옛 노드는 전부 문서에서 떨어진다
  for (const n of [oldBody, oldShadow, oldFlip, oldTorso]) n.isConnected = false;
  refreshActorNodes(a);
  assert.equal(a.body, newBody, 'body 캐시 교체');
  assert.equal(a.shadow, newShadow, 'shadow 캐시 교체');
  assert.equal(a.flip, newFlip, 'flip 캐시 교체');
  assert.equal(a.torso4, null, 'torso 캐시 무효화');
  assert.equal(a.hasPoses, undefined, 'hasPoses 재탐지 예약');
  // 같은 프레임(2)이어도 새 torso에는 속성이 없으므로 즉시 다시 붙어야 한다
  primeActorWalkFrame(a);
  assert.equal(a.torso4, newTorso);
  assert.equal(newTorso.dataset.walkFrame, '2', '스캔 즉시 data-walk-frame 부여');
  // 걷지 않으면 속성 제거
  a.el.classList.contains = () => false;
  primeActorWalkFrame(a);
  assert.equal(newTorso.dataset.walkFrame, undefined);
  // 연결된 캐시는 건드리지 않는다
  const keep = a.body;
  refreshActorNodes(a);
  assert.equal(a.body, keep);
});

test('v129 P1: 존 고양이 선호 해제를 grantUnlockedZoneCats가 되살리지 않는다', () => {
  const state = createInitialState();
  state.unlockedZones = ['village', 'lab'];
  assert.deepEqual(grantUnlockedZoneCats(state), ['podo']);
  assert.equal(state.catZones.podo, 'lab', '처음 맞이할 때만 선호 기본값');
  delete state.catZones.podo; // 빠른 배치로 선호 해제
  assert.deepEqual(grantUnlockedZoneCats(state), []);
  assert.equal(state.catZones.podo, undefined, '해제한 선호는 재설정되지 않음');
  // 세이브 로드 경로(sanitizeLoadedState -> grant)에서도 마찬가지
  const loaded = sanitizeLoadedState({
    ownedCats: ['mochi', 'podo'], unlockedZones: ['village', 'lab'], catZones: {}
  });
  assert.ok(loaded.ownedCats.includes('podo'));
  assert.equal(loaded.catZones.podo, undefined, '로드 시 선호 재설정 없음');
});

test('v129 P1: 빠른 배치 모드는 탭 이탈/홈 복귀 시 해제되고 종료 버튼이 있다', () => {
  assert.ok(appJs.includes("if (newTab !== 'cats') app.quickPlaceZone = null;"), 'switchTab 이탈 시 해제');
  assert.ok(appJs.includes('app.quickPlaceZone = null; // 홈 복귀'), 'goHomeScreen 해제');
  const state = createInitialState();
  state.ownedCats = ['mochi', 'oreo'];
  state.unlockedZones = ['village', 'lab'];
  const html = renderCatsView({ state, quickPlaceZone: 'lab' });
  assert.ok(html.includes('qpb-exit'), '빠른 배치 종료 버튼');
  assert.ok(html.includes('다른 탭으로 이동하면 빠른 배치 모드가 꺼져요'), '해제 안내 문구');
});

test('v129 P1: 의상 보유 필터 빈 상태 문구', () => {
  const state = createInitialState();
  state.ownedCats = ['mochi'];
  const html = renderCatsView({
    state, selectedWardrobeCatId: 'mochi', activeWardrobeCat: 'crown', wardrobeOwnedOnly: true
  });
  assert.ok(html.includes('wardrobe-empty'), '빈 상태 블록');
  assert.ok(html.includes('아직 보유한 의상이 없어요'), '빈 상태 문구');
  assert.ok(html.includes('보유만 보기」를 끄면'), '해제 방법 안내');
  assert.ok(css.includes('.wardrobe-empty'));
});
