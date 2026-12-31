// ===== v137: ⚡ 완전 쾌적 최적화 — 모달/기능 시트 열림 중 티커 정지(setPixiUiPaused) · 평상시 파티클 절반(×0.5) ·
//   쾌적 모드(eco: setPixiQuality)에서 해상도 1 고정 + 글로우/빛줄기/수면 반사/보조 이미터 OFF + 날씨·부유 입자 절반 =====
// ===== v118: PixiJS WebGL 월드 환경·파티클 레이어 (1단계) =====
// ===== v129: 5단 GPU 레이어 아키텍처 + PixiJS v8 ParticleContainer 풀 + 배경 디테일 고도화 =====
// - 기존 DOM 월드/카메라(#worldViewport · #worldCanvas · worldCam)와 같은 좌표계로 동기화되는
//   투명 WebGL 캔버스를 #worldViewport 위(z-index 3, pointer-events: none)에 얹는다.
// - 클릭·드래그·고양이 쓰담·랜드마크 상호작용은 전부 기존 DOM 이 그대로 담당한다(캔버스는 이벤트를 받지 않음).
// - PixiJS 는 js/vendor/pixi.min.js(로컬 번들, sw.js 프리캐시)에서 한 번만 로드한다.
// - 로드 실패 · WebGL 미지원 · 컨텍스트 로스트 · prefers-reduced-motion: reduce 에서는
//   기존 DOM/CSS 연출로 무중단 폴백한다(빈 화면·콘솔 에러 없음).
// - 활성화된 동안에는 html.pixi-world-active 클래스로 CSS 중복 파티클(.world-weather-fx 의 입자)을 숨긴다.
// - 상태는 window.__nyangPixi 로 읽기 전용 노출: { active, backend, weather, particleCount, fps, paused, layers, particlePool, fxStats }
//
// v129 5단 GPU 레이어 (앞 → 뒤 렌더 순서: bgLayer → worldLayer → fxLayer → particleLayer → weather → DOM hudLayer):
//   1) bgLayer      — 원경 구름 그림자(far 0.12) · 햇살 빛줄기/부유 먼지(mid 0.25) · 별/반딧불(near 0.45). 필터 미적용
//   2) worldLayer   — 연못 수면 파문·바람 꽃잎/잎사귀·발자국·가마솥 김·모닥불 연기·빗물 파문·먼지(일반 혼합)
//   3) fxLayer      — 가마솥/모닥불/오락실 네온/랜턴 글로우 + 마법 스파클·불티·쓰담 반짝이·반딧불 (가산 혼합 발광 전용,
//                     고정 filterArea 로 경계 고정 — 무거운 풀스크린 필터는 쓰지 않는 초경량 가짜 블룸)
//   4) particleLayer— PixiJS v8 ParticleContainer + Particle 오브젝트 풀(GpuParticlePool) 2종(발광 add / 일반 soft).
//                     고정 boundsArea 로 매 프레임 bounds 재계산을 막는다
//   5) hudLayer     — 기존 HTML/CSS HUD·버튼·모달이 그대로 담당(DOM)
//
// 좌표계 메모:
//   월드 캔버스 4840x3220 · .world-scale 이 WORLD_RENDER_SCALE(0.84) 로 합성
//   화면 = (vw/2, vh/2) + (world - cam.x/y) * cam.scale  (applyWorldCamera 와 동일)
//   world/fx/particle 레이어 컨테이너: scale = cam.scale, position = (vw/2 - cam.x*cam.scale, vh/2 - cam.y*cam.scale) → 1:1 일치
//   패럴랙스 레이어: position = vw/2 - cam.x*cam.scale*k, scale = cam.scale*zoomK (k = 0.12 / 0.25 / 0.45)

import { getWeatherFxState, confineRoomWeatherFx } from './weatherSky.js';
import { normalizeGfxQuality, getGfxQuality, GFX_QUALITY_CHANGE_EVENT, GFX_QUALITY_ECO } from './perfQuality.js';
import { ZONES, VILLAGE_X, VILLAGE_Y, TOTAL_WORLD_WIDTH, TOTAL_WORLD_HEIGHT } from './zones.js';

export const PIXI_VENDOR_SRC = './js/vendor/pixi.min.js';
export const PIXI_MOUNT_ID = 'pixiWorldMount';
export const PIXI_ACTIVE_CLASS = 'pixi-world-active';
// v119: 비·눈·부유 입자를 가리는 셰어하우스 실내 영역 선택자 (일반 모드·꾸미기 분할 모드 모두 포함)
export const PIXI_CLIP_ROOM_SELECTOR = '.wm-room-wrap';
export const PIXI_CLIP_LAYERS = Object.freeze(['weather', 'mid', 'near', 'ripples']);
// v120: 창문 유리 안쪽 실측 비율 — 기본 창문 아트(assets/furniture/win_basic.webp 488x512)의 픽셀을 직접 측정했다.
// 좌·우 커튼 안쪽(가로 36%~64%)과 위 창틀·아래 창턱 안쪽(세로 17%~80%)만 비·눈이 내리는 유리 영역이다.
// #roomWeatherFx 의 비·눈 낙하 레이어는 창문 아이템 슬롯 박스가 아니라 실제 창문 그림(contain-fit) 안의 이 유리 영역으로 제한한다.
export const WINDOW_GLASS_INSET = Object.freeze({ left: 0.36, right: 0.36, top: 0.17, bottom: 0.20 });
// v120: 방 사각형 안에서 창문 그림 사각형의 유리 영역(뷰포트 px)을 계산한다. 값이 없거나 너무 작으면 null
export function computeWindowGlassBox(roomRect, windowRect, inset = WINDOW_GLASS_INSET) {
  if (!roomRect || !windowRect) return null;
  const rw = Number(roomRect.width) || 0, rh = Number(roomRect.height) || 0;
  const ww = Number(windowRect.width) || 0, wh = Number(windowRect.height) || 0;
  if (rw < 8 || rh < 8 || ww < 8 || wh < 8) return null;
  const ins = inset || WINDOW_GLASS_INSET;
  const x1 = Math.max(roomRect.left, windowRect.left + ww * ins.left);
  const y1 = Math.max(roomRect.top, windowRect.top + wh * ins.top);
  const x2 = Math.min(roomRect.left + rw, windowRect.left + ww * (1 - ins.right));
  const y2 = Math.min(roomRect.top + rh, windowRect.top + wh * (1 - ins.bottom));
  if (x2 - x1 < 6 || y2 - y1 < 6) return null;
  return { x1, y1, x2, y2, width: x2 - x1, height: y2 - y1 };
}
// 패럴랙스 계수: far(구름 그림자 0.12) · mid(빛줄기·부유 먼지 0.25) · near(가까운 보케·반딧불·별 0.45)
export const PIXI_PARALLAX = Object.freeze({ far: 0.12, mid: 0.25, near: 0.45, world: 1 });

// 월드 좌표(4840x3220) 기준 이미터 위치 — 마을 가마솥(village 900,945 → 2420,1925) / 캠핑장 모닥불(tent 930,1030 → 930,2010)
export const PIXI_EMITTERS = Object.freeze({
  cauldron: Object.freeze({ x: 2420, y: 1866 }),
  campfire: Object.freeze({ x: 930, y: 1976 })
});

// ===== v129: 5단 GPU 레이어 아키텍처 상수 =====
export const PIXI_LAYER_NAMES = Object.freeze(['bgLayer', 'worldLayer', 'fxLayer', 'particleLayer', 'hudLayer']);
export const PIXI_LAYER_KEYS = Object.freeze(['bg', 'world', 'fx', 'particle', 'hud']);
// particleLayer 의 ParticleContainer 가 매 프레임 계산하지 않도록 고정하는 월드 경계
// (v8 ParticleContainer.boundsArea — 지정 시 bounds 재계산을 건너뛴다)
export const PIXI_PARTICLE_BOUNDS = Object.freeze({ x: 0, y: 0, w: TOTAL_WORLD_WIDTH, h: TOTAL_WORLD_HEIGHT });
// fxLayer 에 고정으로 지정하는 filterArea (월드 좌표 경계 — 필터는 걸지 않고 경계만 고정)
export const PIXI_FX_FILTER_AREA = Object.freeze({ x: 0, y: 0, w: TOTAL_WORLD_WIDTH, h: TOTAL_WORLD_HEIGHT });
// PixiJS v8.24 ParticleContainer 의 동적 속성 — v8.24 에서 scale·anchor 는 `vertex` 버퍼에 들어가므로
// 위치(position)·크기(vertex)·색/알파(color)만 동적으로 올리고, 회전(rotation)은 쓰지 않는다(정적 버퍼 최소화)
export const PIXI_DYNAMIC_PROPERTIES = Object.freeze({ position: true, vertex: true, color: true, rotation: false });
// GPU 파티클 풀 기본 용량 — 소형 화면(≤480px)은 62%, iOS/Safari 는 72% 로 줄여 GPU 메모리 보호
export const PIXI_GPU_POOL = Object.freeze({
  glow: 300, soft: 160,
  glowSmall: 190, softSmall: 100,
  glowIOS: 216, softIOS: 116,
  glowIOSSmall: 140, softIOSSmall: 76
});
// 초경량 가짜 블룸용 발광 스프라이트 정의 (전부 가산(add) 혼합 — 월드 좌표)
//  · cauldron  : 가마솥 보라/금빛 마법 글로우 펄스
//  · campfire  : 모닥불 주황 글로우 일렁임(캠핑장 해금 시)
//  · arcadeNeon: 게임존 오픈 시 시안/마젠타/보라 네온 호흡
//  · lanterns  : 밤/노을 창호·랜턴 따뜻한 빛
const ARCADE_X = VILLAGE_X;
const ARCADE_Y = VILLAGE_Y + 1260 - 280; // 1960
export const PIXI_FX_GLOWS = Object.freeze({
  cauldron: Object.freeze([
    Object.freeze({ id: 'cauldron-aura', x: PIXI_EMITTERS.cauldron.x, y: PIXI_EMITTERS.cauldron.y - 24, size: 540, tint: 0xa77bff, alpha: 0.4, speed: 1.55, phase: 0 }),
    Object.freeze({ id: 'cauldron-core', x: PIXI_EMITTERS.cauldron.x, y: PIXI_EMITTERS.cauldron.y - 42, size: 240, tint: 0xffe08a, alpha: 0.46, speed: 2.3, phase: 1.3 })
  ]),
  campfire: Object.freeze([
    Object.freeze({ id: 'campfire-aura', x: PIXI_EMITTERS.campfire.x, y: PIXI_EMITTERS.campfire.y - 16, size: 430, tint: 0xff9440, alpha: 0.56, speed: 8.2, phase: 0 }),
    Object.freeze({ id: 'campfire-core', x: PIXI_EMITTERS.campfire.x, y: PIXI_EMITTERS.campfire.y - 26, size: 190, tint: 0xffe28a, alpha: 0.6, speed: 11.4, phase: 0.7 })
  ]),
  arcadeNeon: Object.freeze([
    // 게임존 배경 아트의 오락기 3대 위치(존 로컬 약 1150·1465·1610, 700)에 맞춘 네온 호흡
    Object.freeze({ id: 'neon-cyan', x: ARCADE_X + 1150, y: ARCADE_Y + 700, size: 310, tint: 0x62e8ff, alpha: 0.52, speed: 2.4, phase: 0 }),
    Object.freeze({ id: 'neon-magenta', x: ARCADE_X + 1465, y: ARCADE_Y + 695, size: 330, tint: 0xff6ad5, alpha: 0.52, speed: 2.4, phase: 2.1 }),
    Object.freeze({ id: 'neon-violet', x: ARCADE_X + 1610, y: ARCADE_Y + 685, size: 330, tint: 0xb98cff, alpha: 0.48, speed: 2.4, phase: 4.2 })
  ]),
  lanterns: Object.freeze([
    Object.freeze({ id: 'lamp-room-l', x: VILLAGE_X + 782, y: VILLAGE_Y + 494, size: 175, tint: 0xffc36a, alpha: 0.34, speed: 1.4, phase: 0.2 }),
    Object.freeze({ id: 'lamp-room-r', x: VILLAGE_X + 1018, y: VILLAGE_Y + 494, size: 175, tint: 0xffc36a, alpha: 0.34, speed: 1.4, phase: 1.9 }),
    Object.freeze({ id: 'lamp-cats', x: VILLAGE_X + 380, y: VILLAGE_Y + 562, size: 150, tint: 0xffcf7a, alpha: 0.28, speed: 1.7, phase: 0.9 }),
    Object.freeze({ id: 'lamp-arcade-l', x: VILLAGE_X + 1330, y: VILLAGE_Y + 566, size: 150, tint: 0xffcf7a, alpha: 0.28, speed: 1.6, phase: 2.6 }),
    Object.freeze({ id: 'lamp-arcade-r', x: VILLAGE_X + 1510, y: VILLAGE_Y + 566, size: 150, tint: 0xffcf7a, alpha: 0.28, speed: 1.6, phase: 3.8 }),
    Object.freeze({ id: 'lamp-guest', x: VILLAGE_X + 1410, y: VILLAGE_Y + 325, size: 125, tint: 0xffd08a, alpha: 0.26, speed: 2.0, phase: 1.1 }),
    Object.freeze({ id: 'lamp-path-l', x: VILLAGE_X + 560, y: VILLAGE_Y + 870, size: 130, tint: 0xffc36a, alpha: 0.24, speed: 1.9, phase: 0.4 }),
    Object.freeze({ id: 'lamp-path-r', x: VILLAGE_X + 1240, y: VILLAGE_Y + 870, size: 130, tint: 0xffc36a, alpha: 0.24, speed: 1.9, phase: 2.9 })
  ])
});
// v129: 실내 역마스크가 적용되는 새 연출까지 포함한 목록 (기존 PIXI_CLIP_LAYERS 는 v119 테스트 호환 위해 그대로 유지)
export const PIXI_CLIP_LAYERS_V129 = Object.freeze(['weather', 'mid', 'near', 'ripples', 'windPetals', 'pondGlints', 'fireflies', 'fx', 'particle']);
// 힐링 연못 — 마을 로컬 (300, 405) + VILLAGE_X/Y 오프셋, 타원 수면 rx·ry (월드 좌표)
export const POND = Object.freeze({ x: VILLAGE_X + 300, y: VILLAGE_Y + 405, rx: 116, ry: 86 });

// ===== v132: 그래픽 고도화 6종 — 발광·블룸 / 빛줄기 / 수면 반사 / 파티클 =====
// 실제 연못 물결(마을 배경 아트 실측: 물빛 픽셀 bbox x 150~640, y 460~625, 중심 393·548) — v129 의 POND(상수 호환)와 별개로
// 반사·파문·윤슬은 이 실제 수면 타원(POND_WATER) 위에만 그린다.
export const POND_WATER = Object.freeze({ x: VILLAGE_X + 393, y: VILLAGE_Y + 548, rx: 245, ry: 74 });
// 온천 족욕탕 통 물 표면(prop-footbath.webp 288×258 실측: 물 타원 중심 152·120, rx 95, ry 42 → 마을 로컬 140×125 배치 기준)
export const FOOTBATH_WATER = Object.freeze({ x: VILLAGE_X + 486, y: VILLAGE_Y + 319, rx: 45, ry: 20 });
// 마을 가로등(마을 로컬) — worldMapView 의 VILLAGE_LANTERN_GLOWS 와 같은 8곳(배경 아트의 랜턴 유리 실측 위치)
const V132_LAMPS = Object.freeze([[255, 252], [619, 165], [1169, 165], [1580, 246], [462, 566], [312, 675], [1492, 626], [662, 830]]);
// v132 발광·블룸: 가마솥 초광폭 보라 후광 · 셰어하우스 창문 4곳(지붕 다락창 3 + 1층 방 창문) · 회전목마 · 가로등 넓은 후광
//  (v129 PIXI_FX_GLOWS 는 그대로 두고 새 그룹만 추가 — cauldronGlows 2 유지)
const _winLocal = [[730, 226], [901, 232], [1077, 226], [900, 480]];
export const PIXI_GLOWS_V132 = Object.freeze({
  bloom: Object.freeze([
    Object.freeze({ id: 'cauldron-halo-wide', x: VILLAGE_X + 900, y: VILLAGE_Y + 921, size: 640, tint: 0x9d7bff, alpha: 0.16, speed: 1.05, phase: 0.5 }),
    Object.freeze({ id: 'cauldron-halo-mid', x: VILLAGE_X + 900, y: VILLAGE_Y + 912, size: 360, tint: 0xb58cff, alpha: 0.2, speed: 1.7, phase: 2.2 })
  ]),
  windows: Object.freeze(_winLocal.map(([x, y], i) => Object.freeze({
    id: i < 3 ? 'window-roof-' + (i + 1) : 'window-room', x: VILLAGE_X + x, y: VILLAGE_Y + y,
    size: i === 3 ? 250 : 170, tint: i === 3 ? 0xffe2a0 : 0xffd98a, alpha: i === 3 ? 0.24 : 0.3, speed: 1.15 + i * 0.17, phase: i * 1.3
  }))),
  carousel: Object.freeze([
    Object.freeze({ id: 'carousel-warm', x: VILLAGE_X + 1505, y: VILLAGE_Y + 356, size: 176, tint: 0xffd98a, alpha: 0.3, speed: 2.6, phase: 0.4 }),
    Object.freeze({ id: 'carousel-core', x: VILLAGE_X + 1505, y: VILLAGE_Y + 384, size: 92, tint: 0xffe9b8, alpha: 0.3, speed: 3.4, phase: 1.7 })
  ]),
  // 가로등 넓은 후광 — v129 lanterns 8개 자리 그대로 두 배 크기·낮은 알파로 블룸 확산
  lampHalos: Object.freeze(PIXI_FX_GLOWS.lanterns.map((l, i) => Object.freeze({
    id: 'halo-' + l.id, x: l.x, y: l.y, size: Math.round(l.size * 2.05), tint: l.tint, alpha: l.alpha * 0.42, speed: l.speed * 0.8, phase: l.phase + 0.6 + i * 0.2
  })))
});
// v132 빛줄기(안개 빛기둥): 가로등 8곳 아래로 내려꽂히는 옅은 빛기둥 + 마법 가마솥 위 보랏빛 기둥
const _pillarLamps = V132_LAMPS.map(([x, y], i) => Object.freeze({ id: 'lamp-pillar-' + (i + 1), lamp: true, x: VILLAGE_X + x, y: VILLAGE_Y + y + 4, w: i % 3 === 0 ? 96 : 78, h: i % 2 === 0 ? 205 : 172, tint: 0xffd9a0, alpha: 0.2, phase: i * 0.9 }));
export const PIXI_MIST_PILLARS = Object.freeze([
  ..._pillarLamps,
  Object.freeze({ id: 'cauldron-pillar', lamp: false, x: VILLAGE_X + 900, y: VILLAGE_Y + 918, w: 168, h: 290, tint: 0xb392ff, alpha: 0.24, phase: 1.1 })
]);
// v132 수면 반사: 연못·온천 물빛 반사선 스펙(개수·크기 범위) — 실제 배치는 buildScene 에서 시드 난수로 고정
export const V132_REFLECTION = Object.freeze({
  pondShimmer: 15, pondWide: 4, pondLampWarm: 4, pondDeckWarm: 3, footbathShimmer: 5, footbathWarm: 2
});
// v132 파티클: 가마솥 보랏빛 마법 김·거품, 온천 수증기, 반딧불 코어(개수)
export const V132_PARTICLES = Object.freeze({ magicSteam: 14, magicBubbles: 10, onsenSteam: 12 });
// 수면 반사 색 — 낮 하늘빛 · 아침 크림 · 노을 금빛 · 밤 달빛(푸른빛)
export function computeReflectionTint(mood = 'day', weather = 'clear') {
  const w = weather || 'clear';
  const m = mood || 'day';
  if (w === 'rain' || w === 'snow' || w === 'cloudy') return 0xdce9ff;
  if (w === 'night' || m === 'night') return 0x9cc4ff;
  if (w === 'sunset' || m === 'sunset') return 0xffc27a;
  if (m === 'morning') return 0xfff0c8;
  return 0xe6f6ff;
}
// 빛줄기 세기 — 가로등 기둥은 밤 1 · 노을 0.8 · 흐림/비/눈 0.42 · 아침 0.22 · 낮 0, 가마솥 기둥은 항상 1(날씨 off 제외)
export function computeMistPillarAlpha(pillar, mood = 'day', weather = 'clear', lanternF = 0) {
  if (!pillar) return 0;
  const base = pillar.lamp ? lanternF * 1.0 : 1;
  if (weather === 'off') return 0;
  return Math.max(0, Math.min(1, (pillar.alpha || 0) * base));
}
// 수면 반사 계수 — 비에는 잔물결로 약화, 눈·흐림은 조금만, 밤·노을은 또렷하게
export function computeReflectionFactor(mood = 'day', weather = 'clear') {
  const w = weather || 'clear';
  if (w === 'off') return 0;
  if (w === 'rain') return 0.45;
  if (w === 'snow' || w === 'cloudy') return 0.7;
  if (w === 'night' || w === 'sunset' || mood === 'night' || mood === 'sunset') return 1;
  return 0.9;
}
// 탭 복귀 시 dt 스파이크 방지 상한 (초)
export const PIXI_MAX_FRAME_DT = 0.05;

// ===== 순수 헬퍼 (테스트에서 바로 검증) =====

// ===== v122: iOS Safari GPU 메모리 보호 · 클립 rect 캐시 =====
// iOS(또는 Safari)는 WebGL 백버퍼 메모리 압박으로 탭이 튕길 수 있어 resolution 상한을 1.5 로 낮추고,
// 파티클 예산도 약 68% 로 캡한다. 일반 데스크톱·안드로이드 크롬은 기존 상한 2 를 그대로 유지한다.
export const PIXI_RESOLUTION_CAP_DEFAULT = 2;
export const PIXI_RESOLUTION_CAP_IOS = 1.5;
export const PIXI_PARTICLE_CAP_SMALL = 0.62;
export const PIXI_PARTICLE_CAP_IOS = 0.68;
// v133: 팬/줌 필레이트 최적화 — 모바일·소형 화면(터치·Android Mobile 포함)은 resolution 상한을 1.5 로 낮춘다
// (v132 대비 필셰이더 픽셀 44% 감소 → 헤드리스 실측 낮 18→28fps · 밤 10→23fps).
// 추가로 FPS 가 낮게 유지되면 tick 에서 adaptiveScale 을 0.17 씩 낮춰 해상도를 최소 1.0 까지 더 내린다.
export const PIXI_RESOLUTION_CAP_MOBILE = 1.5;
export const PIXI_ADAPTIVE_MIN_RES = 1;
export const PIXI_ADAPTIVE_STEP = 0.17;
export const PIXI_ADAPTIVE_LOW_FPS = 26;
export const PIXI_ADAPTIVE_HIGH_FPS = 50;
export const PIXI_ADAPTIVE_LOW_STREAK = 3;
export const PIXI_ADAPTIVE_HIGH_STREAK = 10;
// v133: 대형 가산 블룸(640·540·가로등 후광 등) 상한·모바일 축소 — 과도한 가산 오버드로 방지
export const PIXI_GLOW_SIZE_CAP = 560;
export const PIXI_GLOW_TRIM_THRESHOLD = 240;
export const PIXI_GLOW_TRIM_SMALL = 0.72;

// ===== v137: ⚡ 완전 쾌적 최적화 상수 =====
// 평상시(고화질) 파티클 기준 수 — v136 대비 절반 수준. (빈 느낌이 들지 않게 크기·알파를 살짝 보정한다)
export const V137_PARTICLES = Object.freeze({
  clouds: 3, rays: 2, motes: 20, fireflies: 9, stars: 13,
  rain: 52,
  snowBands: Object.freeze([15, 11, 6]),
  pondGlints: 8,
  puffs: 8, smoke: 6, ripples: 14, dust: 16, paws: 9, pondRings: 7, windPetals: 11,
  sparkles: 5, embers: 6, bursts: 14,
  magicSteam: 7, magicBubbles: 5, onsenSteam: 6
});
// v137: 쾌적 모드(eco) — 해상도 1 고정 · 날씨/부유 입자 추가 50% 감쇠 · 보조 이미터(김·거품·불티·꽃잎) OFF · 수면 파문 주기 완화
export const V137_ECO = Object.freeze({
  resolution: 1,
  groupScale: 0.5,
  rippleRateScale: 0.5,
  pondRingMult: 2.5
});

// v133: 가산 글로우 렌더 크기 — 560px 로 상한을 두고, 240px 이상 대형 글로우는 모바일 trim 배율을 곱한다
export function computeGlowRenderSize(size, trim = 1, cap = PIXI_GLOW_SIZE_CAP) {
  const n = Number(size);
  if (!Number.isFinite(n) || n <= 0) return 0;
  const t = (Number.isFinite(trim) && trim > 0) ? Math.min(1, trim) : 1;
  const c = (Number.isFinite(cap) && cap > 0) ? cap : PIXI_GLOW_SIZE_CAP;
  const capped = Math.min(n, c);
  return Math.round(n >= PIXI_GLOW_TRIM_THRESHOLD ? capped * t : capped);
}

// v133: 적응형 해상도 — 기본 resolution(baseRes) × adaptiveScale. 결과는 [1, baseRes] 로 클램프
export function computeAdaptiveResolution(baseRes, adaptiveScale = 1) {
  const base = Number(baseRes);
  if (!Number.isFinite(base) || base <= 0) return 1;
  const scale = (Number.isFinite(adaptiveScale) && adaptiveScale > 0) ? adaptiveScale : 1;
  const minRes = Math.min(base, PIXI_ADAPTIVE_MIN_RES);
  return Math.max(minRes, Math.min(base, +(base * scale).toFixed(3)));
}
// 클립 rect 캐시가 새로 읽은 횟수를 셀 때 쓰는 실제 DOM rect 읽기 횟수(프레임당 0회가 목표)

// UA · 플랫폼 · 터치 포인트로 기기 성능 프로필을 판별 (테스트에서 값을 주입할 수 있게 순수 함수)
export function detectPixiDevice({ ua = '', platform = '', maxTouchPoints = 0, small = false } = {}) {
  const u = String(ua || '');
  const p = String(platform || '');
  const touch = Number(maxTouchPoints) || 0;
  const isIOS = /iPad|iPhone|iPod/i.test(u) || (p === 'MacIntel' && touch > 1);
  const isSafari = /Safari/i.test(u) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/i.test(u);
  const iosLike = isIOS || isSafari;
  // v133: Android Mobile UA · 작은 화면도 1.5x 캡(터치 기기 필레이트 보호). 데스크톱은 2x 유지
  const isAndroidMobile = /Android/i.test(u) && /Mobile/i.test(u);
  const isMobileSmall = !!small || isAndroidMobile;
  return Object.freeze({
    isIOS,
    isSafari,
    isMobile: iosLike || isMobileSmall,
    small: !!small,
    resolutionCap: (iosLike || isMobileSmall) ? PIXI_RESOLUTION_CAP_MOBILE : PIXI_RESOLUTION_CAP_DEFAULT,
    particleScale: iosLike ? PIXI_PARTICLE_CAP_IOS : 1
  });
}

// 브라우저 환경(navigator)에서 기기 성능 프로필 읽기 (v133: 뷰포트가 작으면 small=true → 1.5x 캡)
export function readPixiDevice(env = {}) {
  const nav = env.navigator || (typeof navigator !== 'undefined' ? navigator : null);
  const ua = env.userAgent != null ? env.userAgent : (nav ? nav.userAgent : '');
  const platform = env.platform != null ? env.platform : (nav ? nav.platform : '');
  const maxTouchPoints = env.maxTouchPoints != null ? env.maxTouchPoints : (nav ? nav.maxTouchPoints : 0);
  const win = (typeof window !== 'undefined') ? window : null;
  const iw = env.innerWidth != null ? env.innerWidth : (win ? win.innerWidth : 0);
  const ih = env.innerHeight != null ? env.innerHeight : (win ? win.innerHeight : 0);
  const small = env.small != null ? !!env.small : ((iw > 0 && Math.min(iw, ih || iw) <= 480) || (iw > 0 && iw <= 640));
  return detectPixiDevice({ ua, platform, maxTouchPoints, small });
}

// DPR 은 성능 보호를 위해 cap(기본 2, iOS/Safari 1.5) 으로 클램프 (최소 1)
export function computePixiDpr(value, cap = PIXI_RESOLUTION_CAP_DEFAULT) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1) return 1;
  const c = (Number.isFinite(cap) && cap > 0) ? cap : PIXI_RESOLUTION_CAP_DEFAULT;
  return Math.min(n, c);
}

// 실제 렌더 resolution: DPR 클램프(≤cap) + 백버퍼 한 변이 4096px 를 넘지 않도록 한 번 더 제한
export function computePixiResolution(vw, vh, dpr, cap = PIXI_RESOLUTION_CAP_DEFAULT) {
  const base = computePixiDpr(dpr, cap);
  const maxSide = Math.max(1, Number(vw) || 1, Number(vh) || 1);
  const sideCap = 4096 / maxSide;
  return Math.max(0.5, Math.min(base, sideCap));
}

// 파티클 예산 배율 — 작은 화면(≤62%) · iOS/Safari(≤68%) 중 더 낮은 쪽을 쓴다
export function computePixiParticleScale({ small = false, isIOS = false, isSafari = false } = {}) {
  let s = 1;
  if (small) s = Math.min(s, PIXI_PARTICLE_CAP_SMALL);
  if (isIOS || isSafari) s = Math.min(s, PIXI_PARTICLE_CAP_IOS);
  return s;
}

export function computePixiParticleCount(base, profile = {}) {
  const n = Number(base);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.max(2, Math.round(n * computePixiParticleScale(profile)));
}

// v122: 클립 rect 캐시 키 — 카메라(x·y·scale) · 뷰포트(vw·vh) · DOM 변경 리비전이 바뀔 때만 달라진다.
// 값이 그대로면 프레임마다 getBoundingClientRect() 를 읽지 않는다(가만히 있을 때 0회/프레임).
export function computeClipCacheKey(cam, vw, vh, rev = 0) {
  const s = (cam && Number.isFinite(cam.scale) && cam.scale > 0) ? cam.scale : 1;
  const x = (cam && Number.isFinite(cam.x)) ? cam.x : 0;
  const y = (cam && Number.isFinite(cam.y)) ? cam.y : 0;
  return `${x.toFixed(2)},${y.toFixed(2)},${s.toFixed(4)}|${Math.round(Number(vw) || 0)}x${Math.round(Number(vh) || 0)}|${Number(rev) || 0}`;
}

// weatherSky.getWeatherFxState() → Pixi 레이어가 해석하는 단일 날씨 키
// clear | cloudy | rain | snow | sunset | night | off
export function resolvePixiWeather(fx) {
  if (!fx || fx.active === false) return 'off';
  const cond = fx.cond || 'clear';
  const mood = fx.mood || 'day';
  if (cond === 'rain') return 'rain';
  if (cond === 'snow') return 'snow';
  if (mood === 'night') return 'night';
  if (mood === 'sunset') return 'sunset';
  if (cond === 'cloudy') return 'cloudy';
  return 'clear';
}

// 시작 가능 여부 — 모션 최소화 선호 · PIXI 미로드 · WebGL 미지원이면 폴백
export function canStartPixi({ reducedMotion = false, hasPixi = false, hasWebGL = false } = {}) {
  return !reducedMotion && !!hasPixi && !!hasWebGL;
}

// 카메라 → 레이어 컨테이너 변환 (parallax=1, zoom=1 이면 월드 캔버스와 1:1)
export function computeLayerTransform(cam, vw, vh, parallax = 1, zoom = 1) {
  const s = (cam && Number.isFinite(cam.scale) && cam.scale > 0) ? cam.scale : 1;
  const cx = (cam && Number.isFinite(cam.x)) ? cam.x : 0;
  const cy = (cam && Number.isFinite(cam.y)) ? cam.y : 0;
  return {
    x: vw / 2 - cx * s * parallax,
    y: vh / 2 - cy * s * parallax,
    scale: s * zoom
  };
}

// 월드 좌표 → 화면 좌표 (applyWorldCamera 의 translate/scale 과 같은 식)
export function worldToScreen(wx, wy, cam, vw, vh) {
  const s = (cam && Number.isFinite(cam.scale) && cam.scale > 0) ? cam.scale : 1;
  const cx = (cam && Number.isFinite(cam.x)) ? cam.x : 0;
  const cy = (cam && Number.isFinite(cam.y)) ? cam.y : 0;
  return { x: vw / 2 + (wx - cx) * s, y: vh / 2 + (wy - cy) * s };
}

// ===== v119: 역마스크(실내 제외) 순수 헬퍼 =====
// 캔버스(뷰포트) 좌표계의 제외 사각형 목록을 뷰포트 안으로 잘라 정규화한다. 빈 사각형은 버린다.
export function clipRectsToViewport(rects, vw, vh) {
  const out = [];
  const W = Number(vw) || 0, H = Number(vh) || 0;
  if (!W || !H || !Array.isArray(rects)) return out;
  for (const r of rects) {
    if (!r) continue;
    const x = Number(r.x) || 0, y = Number(r.y) || 0;
    const w = Number(r.w) || 0, h = Number(r.h) || 0;
    if (w <= 0 || h <= 0) continue;
    const x1 = Math.max(0, x), y1 = Math.max(0, y);
    const x2 = Math.min(W, x + w), y2 = Math.min(H, y + h);
    if (x2 - x1 < 1 || y2 - y1 < 1) continue;
    out.push({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
  }
  return out;
}

// 점이 제외 사각형(실내) 안에 있는지 — mx·my 여백으로 입자 크기만큼 경계를 넓혀 판정
export function isPointInClipRects(x, y, rects, mx = 0, my = mx) {
  if (!Array.isArray(rects) || !rects.length) return false;
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (x >= r.x - mx && x <= r.x + r.w + mx && y >= r.y - my && y <= r.y + r.h + my) return true;
  }
  return false;
}

// 패럴랙스 레이어 로컬 좌표 → 캔버스(화면) 좌표
export function layerPointToScreen(layer, x, y) {
  if (!layer || !layer.c) return { x, y };
  const s = layer.c.scale ? (layer.c.scale.x || 1) : 1;
  return { x: layer.c.x + x * s, y: layer.c.y + y * s };
}

// ===== v129: 순수 헬퍼 (GPU 레이어·연못·글로우·ParticleContainer 풀) =====
// 연못 타원 안의 무작위 점(수면 파문·윤슬 위치). rand 는 0~1 난수 함수
export function computePondPoint(rand = Math.random, pond = POND, minR = 0, maxR = 0.82) {
  const r0 = Math.max(0, Math.min(1, Number(minR) || 0));
  const r1 = Math.max(r0, Math.min(1, Number(maxR) || 0.82));
  const rr = Math.sqrt(r0 * r0 + (Number(rand()) || 0) * (r1 * r1 - r0 * r0));
  const a = (Number(rand()) || 0) * Math.PI * 2;
  return { x: pond.x + Math.cos(a) * pond.rx * rr, y: pond.y + Math.sin(a) * pond.ry * rr };
}

// 글로우 펄스(가짜 블룸) — 사인파 호흡. alpha 는 0 이상으로 클램프
export function computeGlowPulse(t, glow) {
  const s = Math.sin((Number(t) || 0) * ((glow && glow.speed) || 1.5) + ((glow && glow.phase) || 0));
  const base = (glow && Number(glow.alpha)) || 0.3;
  return { alpha: Math.max(0, base * (0.62 + 0.38 * s)), scale: 0.94 + 0.08 * s };
}

// 연못 윤슬 반짝임 색 — 낮: 은빛/백색 · 노을: 금빛 · 밤: 달빛
export function computePondGlintTint(mood = 'day', weather = 'clear') {
  if (weather === 'rain' || weather === 'snow') return 0xdfe9ff;
  if (weather === 'night' || mood === 'night') return 0xbcd4ff;
  if (weather === 'sunset' || mood === 'sunset') return 0xffd27a;
  if (mood === 'morning') return 0xfff2cc;
  return 0xf2fbff;
}

// 밤/노을 창호·랜턴 발광 세기 — 밤 1, 노을 0.8, 흐림·비·눈 0.42, 아침 0.22, 맑은 낮 0
export function computeLanternFactor(mood = 'day', weather = 'clear') {
  const w = weather || 'clear';
  const m = mood || 'day';
  if (w === 'night' || m === 'night') return 1;
  if (w === 'sunset' || m === 'sunset') return 0.8;
  if (w === 'rain' || w === 'snow' || w === 'cloudy') return 0.42;
  if (m === 'morning') return 0.22;
  return 0;
}

// GPU 파티클 풀 용량 계산 — 소형 화면·iOS/Safari 에서 낮춘다
export function computeGpuPoolCapacities({ small = false, isIOS = false, isSafari = false } = {}) {
  const iosLike = !!(isIOS || isSafari);
  const glow = small ? (iosLike ? PIXI_GPU_POOL.glowIOSSmall : PIXI_GPU_POOL.glowSmall) : (iosLike ? PIXI_GPU_POOL.glowIOS : PIXI_GPU_POOL.glow);
  const soft = small ? (iosLike ? PIXI_GPU_POOL.softIOSSmall : PIXI_GPU_POOL.softSmall) : (iosLike ? PIXI_GPU_POOL.softIOS : PIXI_GPU_POOL.soft);
  return Object.freeze({ glow, soft, small, iosLike });
}

// 부모 레이어(월드 변환) 안에서 패럴랙스 자식(near 0.45/0.96 등)이 화면상 같은 위치에 오도록 하는 로컬 변환
// 화면 = parent.x + (local.x + p.x*local.scale) * parent.scale 이 direct 패럴랙스 변환과 같아진다
export function computeParallaxChildTransform(cam, vw, vh, panK, zoomK, parentPanK = 1, parentZoomK = 1) {
  const s = (cam && Number.isFinite(cam.scale) && cam.scale > 0) ? cam.scale : 1;
  const parent = computeLayerTransform(cam, vw, vh, parentPanK, parentZoomK);
  const child = computeLayerTransform(cam, vw, vh, panK, zoomK);
  const ps = s * (parentZoomK || 1);
  return { x: (child.x - parent.x) / ps, y: (child.y - parent.y) / ps, scale: (zoomK || 1) / (parentZoomK || 1) };
}

// v129: PixiJS v8 ParticleContainer + Particle 오브젝트 풀
//  - 풀을 미리 할당(capacity 고정)하고, 수명이 끝난 Particle 슬롯을 재사용한다(GC 스파이크 최소화).
//  - 모든 Particle 은 컨테이너에 한 번만 addParticle 되고, 죽은 슬롯은 alpha=0 으로 렌더에서 빠진다.
//  - v8.24 파티클 속성: texture · anchorX/anchorY · x/y · scaleX/scaleY · rotation · tint · alpha
//    (scale 은 `vertex` 버퍼에 들어가므로 dynamicProperties.vertex = true 여야 매 프레임 갱신된다)
//  - Pixi 미지원/구버전에서는 생성 시 Error → 호출부가 기존 Sprite 폴백을 유지한다.
export class GpuParticlePool {
  constructor({ PIXI, texture, parent = null, capacity = 256, blendMode = 'add', bounds = PIXI_PARTICLE_BOUNDS, label = 'gpuParticlePool' } = {}) {
    if (!PIXI || typeof PIXI.ParticleContainer !== 'function' || typeof PIXI.Particle !== 'function') {
      throw new Error('GpuParticlePool requires PixiJS v8 ParticleContainer/Particle');
    }
    this.PIXI = PIXI;
    this.label = label;
    this.blendMode = blendMode;
    this.texture = texture || null;
    this.texSize = Math.max(1, (texture && texture.width) || 128);
    this.capacity = Math.max(1, Math.round(Number(capacity) || 1));
    const container = new PIXI.ParticleContainer({ dynamicProperties: { ...PIXI_DYNAMIC_PROPERTIES }, roundPixels: false });
    container.label = label;
    container.eventMode = 'none';
    if (container.interactiveChildren !== undefined) container.interactiveChildren = false;
    container.blendMode = blendMode;
    this.boundsArea = null;
    if (bounds && typeof PIXI.Rectangle === 'function') {
      this.boundsArea = new PIXI.Rectangle(bounds.x, bounds.y, bounds.w, bounds.h);
      container.boundsArea = this.boundsArea;
    }
    if (texture) container.texture = texture;
    this.container = container;
    this.slots = [];
    this.particles = [];
    for (let i = 0; i < this.capacity; i++) {
      const p = new PIXI.Particle({
        texture: texture || null, anchorX: 0.5, anchorY: 0.5,
        x: 0, y: 0, scaleX: 0, scaleY: 0, rotation: 0, tint: 0xffffff, alpha: 0
      });
      container.addParticle(p);
      this.particles.push(p);
      this.slots.push({ p, alive: false, age: 0, life: 1, x: 0, y: 0, vx: 0, vy: 0, size: 10, grow: 0.6, alpha: 1, tint: 0xffffff, sway: 0, swf: 1, ph: 0, gravity: 0, drag: 0, twinkle: false, fadeIn: true });
    }
    this._cursor = 0;
    this.activeCount = 0;
    this.stats = { capacity: this.capacity, created: this.capacity, recycled: 0, totalEmitted: 0, dropped: 0, clipped: 0, updates: 0 };
    if (parent) parent.addChild(container);
  }

  // 빈 슬롯을 원형 커서로 찾는다 — 없으면 null(새로 할당하지 않고 drop)
  acquire() {
    for (let k = 0; k < this.capacity; k++) {
      const i = (this._cursor + k) % this.capacity;
      const s = this.slots[i];
      if (!s.alive) {
        this._cursor = (i + 1) % this.capacity;
        s.alive = true;
        s.age = 0;
        this.activeCount += 1;
        this.stats.recycled += 1;
        return s;
      }
    }
    return null;
  }

  // 파티클 1개 방출 — 성공하면 슬롯, 가득 차면 null
  emit(fields = {}) {
    const s = this.acquire();
    if (!s) { this.stats.dropped += 1; return null; }
    Object.assign(s, { vx: 0, vy: 0, size: 10, grow: 0.6, alpha: 0.9, tint: 0xffffff, sway: 0, swf: 1, ph: 0, gravity: 0, drag: 0, twinkle: false, fadeIn: true }, fields);
    s.age = 0;
    s.alive = true;
    s.life = Math.max(0.05, Number(s.life) || 1);
    const p = s.p;
    const sc = s.size / this.texSize;
    p.x = s.x; p.y = s.y; p.scaleX = sc; p.scaleY = sc;
    p.rotation = Number(s.rot) || 0;
    p.tint = s.tint;
    p.alpha = 0;
    this.stats.totalEmitted += 1;
    return s;
  }

  // 모든 활성 슬롯 갱신 · 수명 종료 시 반납(alpha=0). isClipped(sx, sy, r) 면 실내 등에서 숨김
  update(dt, opts = {}) {
    const d = Math.max(0, Math.min(PIXI_MAX_FRAME_DT, Number(dt) || 0));
    const isClipped = typeof opts.isClipped === 'function' ? opts.isClipped : null;
    const alphaScale = Number.isFinite(opts.alphaScale) ? opts.alphaScale : 1;
    let clipped = 0;
    for (let i = 0; i < this.capacity; i++) {
      const s = this.slots[i];
      if (!s.alive) continue;
      s.age += d;
      const k = s.age / s.life;
      if (k >= 1) {
        s.alive = false;
        s.p.alpha = 0;
        this.activeCount = Math.max(0, this.activeCount - 1);
        continue;
      }
      if (s.drag) { const dd = Math.exp(-s.drag * d); s.vx *= dd; s.vy *= dd; }
      if (s.gravity) s.vy += s.gravity * d;
      s.x += s.vx * d;
      s.y += s.vy * d;
      const sx = s.x + (s.sway ? Math.sin(s.age * s.swf + s.ph) * s.sway : 0);
      const sy = s.y;
      const size = s.size * (0.45 + (Number.isFinite(s.grow) ? s.grow : 0.6) * k);
      const sc = size / this.texSize;
      const p = s.p;
      p.x = sx; p.y = sy; p.scaleX = sc; p.scaleY = sc;
      let fade;
      if (s.fadeIn === false) fade = Math.pow(1 - k, 1.3);
      else fade = k < 0.14 ? k / 0.14 : Math.pow((1 - k) / 0.86, 1.05);
      let tw = 1;
      if (s.twinkle) tw = 0.55 + 0.45 * Math.sin(s.age * 10 + s.ph);
      let a = Math.max(0, Math.min(1, s.alpha * fade * tw * alphaScale));
      if (isClipped && a > 0 && isClipped(sx, sy, size * 0.5)) { a = 0; clipped += 1; }
      p.alpha = a;
    }
    this.stats.clipped = clipped;
    this.stats.updates += 1;
    return clipped;
  }

  clear() {
    for (const s of this.slots) {
      if (s.alive) { s.alive = false; s.p.alpha = 0; }
    }
    this.activeCount = 0;
    this.stats.clipped = 0;
  }

  snapshot() {
    const a = this.boundsArea;
    return Object.freeze({
      label: this.label,
      capacity: this.capacity,
      active: this.activeCount,
      free: this.capacity - this.activeCount,
      created: this.stats.created,
      recycled: this.stats.recycled,
      totalEmitted: this.stats.totalEmitted,
      dropped: this.stats.dropped,
      clipped: this.stats.clipped,
      blendMode: this.blendMode,
      isParticleContainer: true,
      boundsArea: a ? Object.freeze({ x: a.x, y: a.y, w: a.width, h: a.height }) : null
    });
  }

  destroy() {
    try { this.container.destroy({ children: true, texture: false }); } catch { /* ignore */ }
    this.slots = [];
    this.particles = [];
    this.activeCount = 0;
  }
}

// ===== 상태 (읽기 전용 노출) =====
const status = {
  active: false,
  backend: 'fallback',
  weather: 'off',
  particleCount: 0,
  fps: 0,
  paused: false,
  // v137: 모달·기능 시트가 열려 있는 동안 배경 렌더 일시정지(visibility 의 paused 와 별개)
  uiPaused: false
};

// v119: 실내 역마스크 상태 — window.__nyangClipMask 로 읽기 전용 노출
const clipStatus = {
  active: false,
  rectCount: 0,
  rects: [],
  clippedWeather: 0,
  clippedSoft: 0
};

const runtime = {
  started: null,
  opts: null,
  reason: '',
  app: null,
  canvas: null,
  PIXI: null,
  tex: null,
  layers: null,
  bounds: null,
  groups: null,
  scene: null,
  vis: null,
  mood: 'day',
  emittersOn: false,
  campfire: false,
  openZones: [],
  contextLost: false,
  small: false,
  vw: 0,
  vh: 0,
  dpr: 1,
  fpsFrames: 0,
  fpsTime: 0,
  countTimer: 0,
  scriptPromise: null,
  spawn: { steam: 0, spark: 0, smoke: 0, ember: 0, ripple: 0, magic: 0, petal: 0, pondRing: 0, magicSteam: 0, magicBubble: 0, onsenSteam: 0 },
  // v129: GPU 파티클 풀(glow=add / soft=normal) · 잔디/연못 잔디 통계
  gpu: { glow: null, soft: null },
  resumeGuard: false,
  // v122: rev(레이아웃 변경 리비전) · signature(마지막 캐시 키) · reads/skippedFrames(캐시 통계)
  clip: { active: false, rects: [], hits: 0, softHits: 0, rev: 0, signature: '', reads: 0, skippedFrames: 0, domReads: 0, observers: null },
  device: null,
  particleScale: 1,
  fxTrim: 1,
  adaptiveScale: 1,
  fpsLowStreak: 0,
  fpsHighStreak: 0,
  // v137: 그래픽 품질('high' | 'eco') — 쾌적 모드면 해상도 1 고정 · 보조 이펙트 OFF
  quality: 'high',
  handlers: {}
};

// v119: 외부 모듈(고양이 모션 등)을 같은 Pixi ticker 의 dt 로 구동하기 위한 콜백 목록
const tickListeners = new Set();
export function onPixiTick(fn) {
  if (typeof fn !== 'function') return () => {};
  tickListeners.add(fn);
  return () => tickListeners.delete(fn);
}

function snapshotParticlePool() {
  const g = runtime.gpu;
  if (!g || !g.glow) return Object.freeze({ glow: null, soft: null });
  return Object.freeze({ glow: g.glow.snapshot(), soft: g.soft ? g.soft.snapshot() : null });
}

function countAlive(pool) {
  if (!Array.isArray(pool)) return 0;
  let n = 0;
  for (const p of pool) if (p && p.alive) n += 1;
  return n;
}

function snapshotFxStats() {
  const S = runtime.scene;
  const L = runtime.layers;
  const G = runtime.gpu;
  const layerNames = L ? PIXI_LAYER_NAMES.filter((n) => !!L[n]) : [];
  if (!S) {
    return Object.freeze({ layerNames: Object.freeze(layerNames), glows: 0, pondRings: 0, pondGlints: 0, windPetals: 0, paws: 0, gpuGlow: 0, gpuSoft: 0, windowsGlows: 0, carouselGlows: 0, bloomGlows: 0, lampHaloGlows: 0, mistPillars: 0, pondShimmer: 0, footbathShimmer: 0, magicSteam: 0, magicBubbles: 0, onsenSteam: 0, fireflyCores: 0 });
  }
  const glows = S.glows || {};
  const visGlow = (k) => (glows[k] || []).filter((e) => e.sp && e.sp.visible && e.sp.alpha > 0).length;
  const glowCount = visGlow('cauldron') + visGlow('campfire') + visGlow('neon') + visGlow('lanterns') + visGlow('bloom') + visGlow('windows') + visGlow('carousel') + visGlow('lampHalos');
  let glints = 0;
  for (const g of (S.pondGlints || [])) if (g.sp && g.sp.visible && g.sp.alpha > 0) glints += 1;
  const reflVis = (kind) => (S.reflections || []).filter((r) => r.kind === kind && r.sp && r.sp.visible && r.sp.alpha > 0.02).length;
  return Object.freeze({
    layerNames: Object.freeze(layerNames),
    glows: glowCount,
    cauldronGlows: (glows.cauldron || []).filter((e) => e.sp && e.sp.visible).length,
    campfireGlows: (glows.campfire || []).filter((e) => e.sp && e.sp.visible).length,
    neonGlows: (glows.neon || []).filter((e) => e.sp && e.sp.visible).length,
    lanternGlows: (glows.lanterns || []).filter((e) => e.sp && e.sp.visible).length,
    pondRings: countAlive(S.pondRings),
    pondGlints: glints,
    windPetals: countAlive(S.windPetals),
    paws: countAlive(S.paws),
    gpuGlow: G && G.glow ? G.glow.activeCount : 0,
    gpuSoft: G && G.soft ? G.soft.activeCount : 0,
    // v132: 발광·빛줄기·수면 반사·파티클 통계
    windowsGlows: visGlow('windows'),
    carouselGlows: visGlow('carousel'),
    bloomGlows: visGlow('bloom'),
    lampHaloGlows: visGlow('lampHalos'),
    mistPillars: (S.pillars || []).filter((p) => p.sp && p.sp.visible && p.sp.alpha > 0.02).length,
    pondShimmer: reflVis('pondShimmer') + reflVis('pondWide') + reflVis('pondLampWarm') + reflVis('pondDeckWarm'),
    footbathShimmer: reflVis('footbath'),
    magicSteam: countAlive(S.magicSteam),
    magicBubbles: countAlive(S.magicBubbles),
    onsenSteam: countAlive(S.onsenSteam),
    fireflyCores: (S.fireflyCores || []).filter((c) => c && c.visible && c.alpha > 0.02).length
  });
}

function layerSummary() {
  const L = runtime.layers;
  const names = L ? PIXI_LAYER_NAMES.filter((n) => !!L[n]) : [];
  return Object.freeze({
    names: PIXI_LAYER_NAMES,
    active: Object.freeze(names),
    bg: !!(L && L.bgLayer),
    world: !!(L && L.worldLayer),
    fx: !!(L && L.fxLayer),
    particle: !!(L && L.particleLayer),
    hud: true
  });
}

function publishStatusGetter() {
  if (typeof window === 'undefined') return;
  try {
    const desc = Object.getOwnPropertyDescriptor(window, '__nyangPixi');
    if (desc && typeof desc.get === 'function' && desc.get.__v129) return;
    Object.defineProperty(window, '__nyangPixi', {
      configurable: true,
      enumerable: true,
      get() {
        return Object.freeze({
          active: status.active,
          backend: status.backend,
          weather: status.weather,
          particleCount: status.particleCount,
          fps: status.fps,
          paused: status.paused,
          uiPaused: status.uiPaused,
          tickerStarted: !!(runtime.app && runtime.app.ticker && runtime.app.ticker.started),
          quality: runtime.quality,
          layers: layerSummary(),
          particlePool: snapshotParticlePool(),
          fxStats: snapshotFxStats()
        });
      }
    });
  } catch { /* defineProperty 불가 환경은 무시 */ }
}
publishStatusGetter();

function publishClipGetter() {
  if (typeof window === 'undefined') return;
  try {
    const desc = Object.getOwnPropertyDescriptor(window, '__nyangClipMask');
    if (desc && typeof desc.get === 'function') return;
    Object.defineProperty(window, '__nyangClipMask', {
      configurable: true,
      enumerable: true,
      get() {
        return Object.freeze({
          active: clipStatus.active,
          rectCount: clipStatus.rectCount,
          rects: Object.freeze(clipStatus.rects.map((r) => Object.freeze({ ...r }))),
          clippedWeather: clipStatus.clippedWeather,
          clippedSoft: clipStatus.clippedSoft
        });
      }
    });
  } catch { /* ignore */ }
}
publishClipGetter();

// v119: 실내 역마스크 상태 읽기 전용 사본
export function getClipMaskStatus() {
  return Object.freeze({
    active: clipStatus.active,
    rectCount: clipStatus.rectCount,
    rects: clipStatus.rects.map((r) => ({ ...r })),
    clippedWeather: clipStatus.clippedWeather,
    clippedSoft: clipStatus.clippedSoft
  });
}

export function getPixiStatus() {
  return Object.freeze({
    active: status.active,
    backend: status.backend,
    weather: status.weather,
    particleCount: status.particleCount,
    fps: status.fps,
    paused: status.paused,
    uiPaused: status.uiPaused,
    tickerStarted: !!(runtime.app && runtime.app.ticker && runtime.app.ticker.started),
    quality: runtime.quality,
    layers: layerSummary(),
    particlePool: snapshotParticlePool(),
    fxStats: snapshotFxStats()
  });
}

// v129: GPU 파티클 풀·발광 통계 읽기 전용 스냅샷
export function getPixiFxStats() { return snapshotFxStats(); }
export function getPixiParticlePoolStats() { return snapshotParticlePool(); }

// v122: 클립 rect 캐시 통계 (읽기 전용) — 가만히 있을 때 reads 가 늘지 않으면 프레임마다 DOM rect 를 안 읽는 것
export function getPixiClipCacheStats() {
  const c = runtime.clip;
  return Object.freeze({
    reads: c.reads,
    skippedFrames: c.skippedFrames,
    domReads: c.domReads,
    rev: c.rev,
    signature: c.signature,
    cachedRectCount: c.rects.length
  });
}

// v122: 기기 성능 프로필 스냅샷 — 라이브 검증에서 iOS UA 의 resolution 1.5 클램프 · 파티클 캡 실측
export function getPixiPerfSnapshot() {
  const dev = runtime.device || readPixiDevice();
  let resolution = runtime.dpr;
  try {
    if (runtime.app && runtime.app.renderer && Number.isFinite(runtime.app.renderer.resolution)) resolution = runtime.app.renderer.resolution;
  } catch { /* ignore */ }
  return Object.freeze({
    resolution,
    resolutionCap: dev.resolutionCap,
    isIOS: dev.isIOS,
    isSafari: dev.isSafari,
    particleScale: runtime.particleScale,
    small: runtime.small,
    fxTrim: runtime.fxTrim,
    adaptiveScale: runtime.adaptiveScale,
    clip: getPixiClipCacheStats()
  });
}

// 테스트·점검용: 레이어 컨테이너의 현재 변환과 뷰포트 크기 스냅샷 (읽기 전용 사본)
export function getPixiLayerSnapshot() {
  const L = runtime.layers;
  if (!L) return null;
  const pick = (l) => (l && l.c ? { x: l.c.x, y: l.c.y, scale: l.c.scale.x } : null);
  const fa = runtime.layers && runtime.layers.fxLayer && runtime.layers.fxLayer.c ? runtime.layers.fxLayer.c.filterArea : null;
  return {
    far: pick(L.far),
    mid: pick(L.mid),
    near: pick(L.near),
    world: pick(L.world),
    weather: pick(L.weather),
    // v129: 5단 GPU 레이어 참조 (hudLayer 는 DOM)
    bgLayer: pick(L.bgLayer),
    worldLayer: pick(L.worldLayer),
    fxLayer: pick(L.fxLayer),
    particleLayer: pick(L.particleLayer),
    fxNear: pick(L.fxNear),
    hudLayer: L.hudLayer ? { dom: !!L.hudLayer.dom, label: L.hudLayer.label } : null,
    layerNames: [...PIXI_LAYER_NAMES],
    filterArea: fa ? { x: fa.x, y: fa.y, w: fa.width, h: fa.height } : null,
    particleBounds: L.particleLayer && L.particleLayer.c && L.particleLayer.c.children ? L.particleLayer.c.children.map((c) => (c.boundsArea ? { label: c.label, x: c.boundsArea.x, y: c.boundsArea.y, w: c.boundsArea.width, h: c.boundsArea.height } : null)).filter(Boolean) : [],
    vw: runtime.vw,
    vh: runtime.vh,
    bounds: runtime.bounds ? {
      far: runtime.bounds.far ? { ...runtime.bounds.far } : null,
      mid: runtime.bounds.mid ? { ...runtime.bounds.mid } : null,
      near: runtime.bounds.near ? { ...runtime.bounds.near } : null
    } : null
  };
}

// ===== 유틸 =====
function defaultViewport() {
  return { vw: (typeof window !== 'undefined' ? window.innerWidth : 1), vh: (typeof window !== 'undefined' ? window.innerHeight : 1) };
}

function normalizeViewport(vp) {
  const vw = Math.max(1, Math.round((vp && vp.vw) || (typeof window !== 'undefined' ? window.innerWidth : 1)));
  const vh = Math.max(1, Math.round((vp && vp.vh) || (typeof window !== 'undefined' ? window.innerHeight : 1)));
  return { vw, vh };
}

function makeRand(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  return c;
}

function buildTextures(PIXI) {
  // 부드러운 원형 광원(보케·먼지·구름 그림자·눈·연기·반딧불 공용)
  const soft = PIXI.Texture.from(makeCanvas(128, 128, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.32, 'rgba(255,255,255,0.74)');
    grd.addColorStop(0.68, 'rgba(255,255,255,0.22)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  }));
  // 햇살 빛줄기: 위가 밝고 아래로 사라지는 부드러운 빛기둥
  const ray = PIXI.Texture.from(makeCanvas(128, 512, (g, w, h) => {
    const gx = g.createLinearGradient(0, 0, w, 0);
    gx.addColorStop(0, 'rgba(255,255,255,0)');
    gx.addColorStop(0.3, 'rgba(255,255,255,0.22)');
    gx.addColorStop(0.5, 'rgba(255,255,255,0.92)');
    gx.addColorStop(0.7, 'rgba(255,255,255,0.22)');
    gx.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gx;
    g.fillRect(0, 0, w, h);
    const gy = g.createLinearGradient(0, 0, 0, h);
    gy.addColorStop(0, 'rgba(0,0,0,1)');
    gy.addColorStop(0.22, 'rgba(0,0,0,0.82)');
    gy.addColorStop(0.72, 'rgba(0,0,0,0.3)');
    gy.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = gy;
    g.fillRect(0, 0, w, h);
  }));
  // v132: 수직 안개 빛기둥 — 가로등 아래·가마솥 위 빛줄기. 위쪽은 부드럽게 시작해 아래로 사라지고 좌우는 가운데가 밝은 가우시안
  const pillar = PIXI.Texture.from(makeCanvas(128, 256, (g, w, h) => {
    const gx = g.createLinearGradient(0, 0, w, 0);
    gx.addColorStop(0, 'rgba(255,255,255,0)');
    gx.addColorStop(0.28, 'rgba(255,255,255,0.16)');
    gx.addColorStop(0.5, 'rgba(255,255,255,0.88)');
    gx.addColorStop(0.72, 'rgba(255,255,255,0.16)');
    gx.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gx;
    g.fillRect(0, 0, w, h);
    const gy = g.createLinearGradient(0, 0, 0, h);
    gy.addColorStop(0, 'rgba(0,0,0,0)');
    gy.addColorStop(0.08, 'rgba(0,0,0,0.92)');
    gy.addColorStop(0.3, 'rgba(0,0,0,0.58)');
    gy.addColorStop(0.68, 'rgba(0,0,0,0.2)');
    gy.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = gy;
    g.fillRect(0, 0, w, h);
  }));
  // 빗줄기 (세로 가는 선, 위아래 투명 페이드)
  const streak = PIXI.Texture.from(makeCanvas(8, 64, (g, w, h) => {
    const gy = g.createLinearGradient(0, 0, 0, h);
    gy.addColorStop(0, 'rgba(255,255,255,0)');
    gy.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    gy.addColorStop(0.7, 'rgba(255,255,255,0.95)');
    gy.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gy;
    g.fillRect(0, 0, w, h);
  }));
  // 지면 물결 파문(링)
  const ring = PIXI.Texture.from(makeCanvas(96, 96, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,0)');
    grd.addColorStop(0.64, 'rgba(255,255,255,0)');
    grd.addColorStop(0.76, 'rgba(255,255,255,0.85)');
    grd.addColorStop(0.89, 'rgba(255,255,255,0.26)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(cx, cy, w / 2, 0, Math.PI * 2);
    g.fill();
  }));
  // 반짝이(스파클) — 십자 광선
  const sparkle = PIXI.Texture.from(makeCanvas(64, 64, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,0.95)');
    grd.addColorStop(0.22, 'rgba(255,255,255,0.42)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    const cross = (x0, y0, x1, y1) => {
      const lg = g.createLinearGradient(x0, y0, x1, y1);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.5, 'rgba(255,255,255,0.92)');
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.strokeStyle = lg;
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    };
    cross(cx, 2, cx, h - 2);
    cross(2, cy, w - 2, cy);
  }));
  // 꽃잎(노을용 부드러운 타원)
  const petal = PIXI.Texture.from(makeCanvas(64, 64, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.55, 'rgba(255,255,255,0.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-0.55);
    g.scale(1, 0.6);
    g.translate(-w / 2, -h / 2);
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    g.restore();
  }));
  // v129: 고양이 발자국(질주 잔상) — 발바닥 패드 + 발가락 4개
  const paw = PIXI.Texture.from(makeCanvas(64, 64, (g, w, h) => {
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    g.ellipse(32, 41, 14, 11, 0, 0, Math.PI * 2);
    g.fill();
    for (const [tx, ty, r] of [[15, 27, 6.4], [26, 17, 6.8], [38, 17, 6.8], [49, 27, 6.4]]) {
      g.beginPath();
      g.ellipse(tx, ty, r * 0.82, r, 0, 0, Math.PI * 2);
      g.fill();
    }
  }));
  return { soft, ray, pillar, streak, ring, sparkle, petal, paw };
}

function mkSprite(PIXI, tex, parent, opts = {}) {
  const sp = new PIXI.Sprite(tex);
  sp.anchor.set(0.5);
  sp.visible = false;
  sp.alpha = 0;
  if (opts.blend) sp.blendMode = opts.blend;
  if (opts.tint != null) sp.tint = opts.tint;
  sp.eventMode = 'none';
  parent.addChild(sp);
  return sp;
}

function layerBounds(tr, vw, vh) {
  const sc = tr.scale || 1;
  const x0 = (0 - tr.x) / sc;
  const x1 = (vw - tr.x) / sc;
  const y0 = (0 - tr.y) / sc;
  const y1 = (vh - tr.y) / sc;
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
}

// ===== 레이어·파티클 구축 =====
function buildScene(PIXI, app, vw, vh) {
  const T = buildTextures(PIXI);
  runtime.tex = T;
  const stage = app.stage;
  stage.eventMode = 'none';
  if (stage.interactiveChildren !== undefined) stage.interactiveChildren = false;

  // v129: 5단 GPU 레이어 — 앞(위)에서 뒤(아래) 순서: bgLayer → worldLayer → fxLayer → particleLayer → weather → DOM hudLayer
  const mkRoot = (label) => {
    const c = new PIXI.Container();
    c.label = label;
    c.eventMode = 'none';
    if (c.interactiveChildren !== undefined) c.interactiveChildren = false;
    stage.addChild(c);
    return c;
  };
  const bgRoot = mkRoot('bgLayer');
  const worldC = mkRoot('worldLayer');
  const fxC = mkRoot('fxLayer');
  const particleC = mkRoot('particleLayer');
  const weatherC = mkRoot('weatherLayer');
  // fxLayer: 고정 filterArea(월드 경계). 무거운 필터는 걸지 않는다(초경량 가짜 블룸)
  try {
    if (typeof PIXI.Rectangle === 'function') {
      fxC.filterArea = new PIXI.Rectangle(PIXI_FX_FILTER_AREA.x, PIXI_FX_FILTER_AREA.y, PIXI_FX_FILTER_AREA.w, PIXI_FX_FILTER_AREA.h);
    }
  } catch { /* filterArea 미지원 버전은 경계만 생략 */ }

  const mkSub = (parent) => {
    const c = new PIXI.Container();
    c.eventMode = 'none';
    if (c.interactiveChildren !== undefined) c.interactiveChildren = false;
    parent.addChild(c);
    return c;
  };
  const farC = mkSub(bgRoot);
  const midC = mkSub(bgRoot);
  const nearC = mkSub(bgRoot);
  // fxLayer 내부 반딧불 서브컨테이너 — near 패럴랙스(0.45/0.96)를 fxLayer 월드 변환 기준 로컬 변환으로 환산해 구동
  const fxNearC = mkSub(fxC);

  const worldLayerObj = { c: worldC, panK: 1, zoomK: 1, role: 'world', label: 'worldLayer' };
  const fxLayerObj = { c: fxC, panK: 1, zoomK: 1, role: 'fx', label: 'fxLayer' };
  const particleLayerObj = { c: particleC, panK: 1, zoomK: 1, role: 'particle', label: 'particleLayer' };
  const layers = {
    // 5단 레이어
    bgLayer: { c: bgRoot, panK: 0, zoomK: 1, fixed: true, role: 'bg', label: 'bgLayer' },
    worldLayer: worldLayerObj,
    fxLayer: fxLayerObj,
    particleLayer: particleLayerObj,
    hudLayer: { c: null, dom: true, role: 'hud', label: 'hudLayer' },
    // 하위 호환(기존 far/mid/near/world/weather 이름) + 내부 변환용 서브
    far: { c: farC, panK: PIXI_PARALLAX.far, zoomK: 0.8 },
    mid: { c: midC, panK: PIXI_PARALLAX.mid, zoomK: 0.88 },
    near: { c: nearC, panK: PIXI_PARALLAX.near, zoomK: 0.96 },
    world: worldLayerObj,
    fx: fxLayerObj,
    particle: particleLayerObj,
    fxNear: { c: fxNearC, panK: PIXI_PARALLAX.near, zoomK: 0.96, local: true },
    weather: { c: weatherC, panK: 1, zoomK: 1, fixed: true }
  };
  runtime.layers = layers;

  const small = Math.min(vw, vh) <= 480 || (typeof window !== 'undefined' && window.innerWidth <= 640);
  runtime.small = small;
  // v122: 작은 화면(≤62%) · iOS/Safari(≤68%) 파티클 예산 캡 — 저사양·iOS GPU 메모리 보호
  const dev = runtime.device || readPixiDevice();
  const budget = { small, isIOS: dev.isIOS, isSafari: dev.isSafari };
  runtime.particleScale = computePixiParticleScale(budget);
  runtime.fxTrim = small ? PIXI_GLOW_TRIM_SMALL : 1;
  const cnt = (n) => computePixiParticleCount(n, budget);

  const rand = makeRand(11826);
  const rr = (a, b) => a + rand() * (b - a);

  const cam0 = runtime.opts.camera || { x: 2420, y: 1580, scale: 0.7 };
  const bFar = layerBounds(computeLayerTransform(cam0, vw, vh, PIXI_PARALLAX.far, 0.8), vw, vh);
  const bMid = layerBounds(computeLayerTransform(cam0, vw, vh, PIXI_PARALLAX.mid, 0.88), vw, vh);
  const bNear = layerBounds(computeLayerTransform(cam0, vw, vh, PIXI_PARALLAX.near, 0.96), vw, vh);
  runtime.bounds = { far: bFar, mid: bMid, near: bNear, world: null };

  const scene = {
    clouds: [], rays: [], motes: [], fireflies: [], fireflyCores: [], stars: [], rain: [], snow: [],
    puffs: [], smoke: [], embers: [], sparkles: [], ripples: [], dust: [], bursts: [],
    // v129: 배경 디테일 — 가짜 블룸 글로우 · 연못 파문/윤슬 · 바람 꽃잎 · 발자국
    glows: { cauldron: [], campfire: [], neon: [], lanterns: [], bloom: [], windows: [], carousel: [], lampHalos: [] },
    pondRings: [], pondGlints: [], windPetals: [], paws: [],
    // v132: 빛줄기 기등 · 수면 반사(연못·온천) · 마법 김/거품 · 온천 수증기
    pillars: [], reflections: [], magicSteam: [], magicBubbles: [], onsenSteam: []
  };
  runtime.scene = scene;

  // ---- bgLayer·far: 구름 그림자 (k=0.12) ----
  {
    const n = cnt(V137_PARTICLES.clouds);
    const sprites = [];
    for (let i = 0; i < n; i++) {
      const sp = mkSprite(PIXI, T.soft, farC, { tint: 0x3f5170 });
      const w = rr(520, 960), h = rr(260, 430);
      sp.width = w; sp.height = h;
      sprites.push(sp);
      scene.clouds.push({
        x: bFar.x0 + rand() * bFar.w, y: bFar.y0 + rand() * bFar.h,
        w, h, vx: rr(7, 18), vy: rr(-2.5, 2.5),
        alpha: rr(0.08, 0.14), phase: rand() * Math.PI * 2
      });
    }
    runtime.groups = runtime.groups || {};
    runtime.groups.clouds = { sprites, active: 0, boost: 1 };
  }

  // ---- bgLayer·mid: 햇살 빛줄기 (k=0.25) ----
  {
    const n = cnt(V137_PARTICLES.rays);
    const sprites = [];
    for (let i = 0; i < n; i++) {
      const sp = mkSprite(PIXI, T.ray, midC, { tint: 0xfff7dc, blend: 'add' });
      sprites.push(sp);
      scene.rays.push({
        fx: [0.16, 0.38, 0.58, 0.76][i % 4] + rr(-0.03, 0.03),
        fw: rr(0.075, 0.115), fh: rr(1.0, 1.28),
        rot: rr(-0.22, 0.22), alpha: rr(0.55, 0.8), phase: rand() * Math.PI * 2
      });
    }
    runtime.groups.rays = { sprites, active: 0, boost: 1 };
  }

  // ---- bgLayer·mid: 부유하는 먼지·꽃잎 보케 (k=0.25) ----
  {
    const n = cnt(V137_PARTICLES.motes);
    const sprites = [];
    const tints = [0xfff1c4, 0xffe4ae, 0xfff7de, 0xffd6c4];
    for (let i = 0; i < n; i++) {
      const tint = tints[i % tints.length];
      const sp = mkSprite(PIXI, i % 5 === 0 ? T.petal : T.soft, midC, { tint, blend: 'add' });
      // v137: 개수 절반 → 크기·알파를 살짝 키워 보케 밀도 유지
      const size = rr(8, 22);
      sp.width = size; sp.height = size;
      sprites.push(sp);
      scene.motes.push({
        x: bMid.x0 + rand() * bMid.w, y: bMid.y0 + rand() * bMid.h,
        size, tint, vx: rr(4, 13), vy: rr(-8, -2),
        sw: rr(5, 16), swf: rr(0.35, 1.1), phase: rand() * Math.PI * 2,
        alpha: rr(0.24, 0.56)
      });
    }
    runtime.groups.motes = { sprites, active: 0, boost: 1 };
  }

  // ---- fxLayer·fxNear: 반딧불 (k=0.45, 가산 혼합 발광) ----
  {
    const n = cnt(V137_PARTICLES.fireflies);
    const sprites = [];
    for (let i = 0; i < n; i++) {
      const sp = mkSprite(PIXI, T.soft, fxNearC, { tint: 0xfff59c, blend: 'add' });
      const size = rr(13, 24);
      sp.width = size; sp.height = size;
      sprites.push(sp);
      // v132: 반딧불 고도화 — 부드러운 후광(soft) 안에 밝은 점코어(soft 작은 알파) 하나를 더 둔다
      const core = mkSprite(PIXI, T.soft, fxNearC, { tint: 0xfffde6, blend: 'add' });
      const coreSize = size * 0.4;
      core.width = coreSize; core.height = coreSize;
      scene.fireflyCores.push(core);
      scene.fireflies.push({
        x: bNear.x0 + rand() * bNear.w, y: bNear.y0 + rand() * bNear.h,
        vx: rr(-9, 9), vy: rr(-6, 6),
        ph: rand() * Math.PI * 2, spd: rr(1.1, 2.6),
        alpha: rr(0.6, 0.98), size
      });
    }
    runtime.groups.fireflies = { sprites, active: 0, boost: 1 };
  }

  // ---- bgLayer·near: 밤하늘 별 반짝임 (k=0.45) ----
  {
    const n = cnt(V137_PARTICLES.stars);
    const sprites = [];
    for (let i = 0; i < n; i++) {
      const big = i % 5 === 0;
      const sp = mkSprite(PIXI, big ? T.sparkle : T.soft, nearC, { tint: 0xfffbe6, blend: 'add' });
      const size = big ? rr(15, 22) : rr(5, 10);
      sp.width = size; sp.height = size;
      sprites.push(sp);
      scene.stars.push({
        x: bNear.x0 + rand() * bNear.w, y: bNear.y0 + rand() * bNear.h * 0.55,
        ph: rand() * Math.PI * 2, spd: rr(0.7, 2.2), alpha: rr(0.4, 0.9), size
      });
    }
    runtime.groups.stars = { sprites, active: 0, boost: 1 };
  }

  // ---- weather(화면 고정): 비 ----
  {
    const n = cnt(V137_PARTICLES.rain);
    const sprites = [];
    for (let i = 0; i < n; i++) {
      const near = i % 4 === 0;
      const w = near ? rr(2.8, 3.8) : rr(1.6, 2.5);
      const len = near ? rr(36, 58) : rr(20, 36);
      const sp = mkSprite(PIXI, T.streak, weatherC, { tint: 0xdcecff });
      sp.width = w; sp.height = len;
      sprites.push(sp);
      const vy = near ? rr(1050, 1350) : rr(680, 1000);
      const vx = -vy * rr(0.12, 0.2);
      scene.rain.push({
        x: rr(-80, vw + 80), y: rr(-vh * 0.4, vh), vx, vy, len, w,
        rot: Math.atan2(vy, vx) - Math.PI / 2,
        alpha: near ? rr(0.48, 0.74) : rr(0.28, 0.48)
      });
    }
    runtime.groups.rain = { sprites, active: 0, boost: 1 };
  }

  // ---- weather(화면 고정): 다층 눈송이 ----
  {
    // v137: 다층 눈송이 64 → 32개(3층 15/11/6) — 크기·알파를 살짝 키워 눈밭 밀도 유지
    const bands = [
      { count: cnt(V137_PARTICLES.snowBands[0]), size: [3.4, 5.2], vy: [26, 46], sway: [6, 12], alpha: [0.46, 0.66], sparkle: 0 },
      { count: cnt(V137_PARTICLES.snowBands[1]), size: [5.6, 9], vy: [55, 88], sway: [14, 26], alpha: [0.64, 0.84], sparkle: 0.14 },
      { count: cnt(V137_PARTICLES.snowBands[2]), size: [10, 15.5], vy: [95, 140], sway: [28, 46], alpha: [0.76, 0.92], sparkle: 0.1 }
    ];
    const sprites = [];
    for (const band of bands) {
      for (let i = 0; i < band.count; i++) {
        const useSparkle = rand() < band.sparkle;
        const sp = mkSprite(PIXI, useSparkle ? T.sparkle : T.soft, weatherC, { tint: 0xf6fbff, blend: useSparkle ? 'add' : undefined });
        const size = rr(band.size[0], band.size[1]);
        sp.width = size; sp.height = size;
        sprites.push(sp);
        scene.snow.push({
          x: rr(0, vw), y: rr(-40, vh), size,
          vx: rr(-22, -8), vy: rr(band.vy[0], band.vy[1]),
          sway: rr(band.sway[0], band.sway[1]), swf: rr(0.5, 1.5), phase: rand() * Math.PI * 2,
          alpha: rr(band.alpha[0], band.alpha[1]), rot: rand() * Math.PI, vrot: rr(-0.6, 0.6), sparkle: useSparkle
        });
      }
    }
    runtime.groups.snow = { sprites, active: 0, boost: 1 };
  }

  // ---- worldLayer(k=1): 가마솥 김·모닥불 연기·빗방울 파문·먼지·발자국·연못 파문·바람 꽃잎 (일반 혼합) ----
  const mkPool = (tex, tint, n, opts = {}) => {
    const parent = opts.parent || worldC;
    const pool = [];
    for (let i = 0; i < n; i++) {
      pool.push({ sp: mkSprite(PIXI, T[tex], parent, { tint, blend: opts.blend }), alive: false });
    }
    return pool;
  };
  // v137: 보조 파티클 풀 절반 다이어트 (V137_PARTICLES)
  scene.puffs = mkPool('soft', 0xfff6ea, cnt(V137_PARTICLES.puffs));
  scene.smoke = mkPool('soft', 0xffe2c4, cnt(V137_PARTICLES.smoke));
  scene.ripples = mkPool('ring', 0xcfe6ff, cnt(V137_PARTICLES.ripples));
  // v119: 고양이 발밑 먼지 퍼프(수채화 크림톤)
  scene.dust = mkPool('soft', 0xfff1de, cnt(V137_PARTICLES.dust));
  // v129: 질주 발자국(따뜻한 크림) · 연못 수면 파문 · 바람 꽃잎/잎사귀
  scene.paws = mkPool('paw', 0xfff1dc, cnt(V137_PARTICLES.paws));
  scene.pondRings = mkPool('ring', 0xdff0ff, cnt(V137_PARTICLES.pondRings));
  scene.windPetals = mkPool('petal', 0xffc9d8, cnt(V137_PARTICLES.windPetals));

  // ---- fxLayer(k=1, 가산 혼합 발광 전용): 가마솥 스파클·모닥불 불티·쓰담 반짝이·연못 윤슬 ----
  const fxo = { parent: fxC, blend: 'add' };
  scene.sparkles = mkPool('sparkle', 0xffe9a8, cnt(V137_PARTICLES.sparkles), fxo);
  scene.embers = mkPool('soft', 0xffb050, cnt(V137_PARTICLES.embers), fxo);
  scene.bursts = mkPool('sparkle', 0xffdfe9, cnt(V137_PARTICLES.bursts), fxo);

  // v129: 초경량 가짜 블룸 글로우 스프라이트 (가마솥·모닥불·네온·랜턴)
  const addGlow = (group, def) => {
    const sp = mkSprite(PIXI, T.soft, fxC, { tint: def.tint, blend: 'add' });
    sp.width = def.size; sp.height = def.size;
    sp.x = def.x; sp.y = def.y;
    sp.visible = false; sp.alpha = 0;
    scene.glows[group].push({ sp, def });
  };
  for (const def of PIXI_FX_GLOWS.cauldron) addGlow('cauldron', def);
  for (const def of PIXI_FX_GLOWS.campfire) addGlow('campfire', def);
  for (const def of PIXI_FX_GLOWS.arcadeNeon) addGlow('neon', def);
  for (const def of PIXI_FX_GLOWS.lanterns) addGlow('lanterns', def);

  // v129: 연못 윤슬 반짝임 — 실제 수면(POND_WATER) 타원 안의 고정 위치에서 반짝(낮 은빛·노을 금빛·밤 달빛)
  // v137: 윤슬 스프라이트 16 → 8개(절반) · 크기는 살짝 키워 반짝임 밀도 유지
  const glintN = cnt(V137_PARTICLES.pondGlints);
  for (let i = 0; i < glintN; i++) {
    const pt = computePondPoint(rand, POND_WATER, 0.12, 0.88);
    const size = rr(10, 19);
    const sp = mkSprite(PIXI, T.sparkle, fxC, { tint: 0xf2fbff, blend: 'add' });
    sp.width = size; sp.height = size;
    sp.x = pt.x + rr(-5, 5); sp.y = pt.y + rr(-4, 4);
    sp.rotation = rr(0, 1.57);
    scene.pondGlints.push({ sp, x: sp.x, y: sp.y, size, phase: rr(0, 6.283), speed: rr(1.8, 4.4), drift: rr(3, 9), driftPh: rr(0, 6.283), aspect: 0.62 });
  }

  // ---- v132 1) 발광·블룸: 가마솥 보라 후광·셰어하우스 창문·회전목마·가로등 후광 (전부 fxC 가산 혼합) ----
  for (const def of PIXI_GLOWS_V132.bloom) addGlow('bloom', def);
  for (const def of PIXI_GLOWS_V132.windows) addGlow('windows', def);
  for (const def of PIXI_GLOWS_V132.carousel) addGlow('carousel', def);
  for (const def of PIXI_GLOWS_V132.lampHalos) addGlow('lampHalos', def);

  // ---- v132 2) 빛줄기: 가로등 아래·가마솥 위 옅은 안개 빛기둥 (위가 밝고 아래로 사라지는 수직 기둥) ----
  for (const def of PIXI_MIST_PILLARS) {
    const sp = mkSprite(PIXI, T.pillar, fxC, { tint: def.tint, blend: 'add' });
    sp.anchor.set(0.5, 0.06);
    sp.x = def.x; sp.y = def.y;
    sp.width = def.w; sp.height = def.h;
    sp.visible = false; sp.alpha = 0;
    scene.pillars.push({ sp, def });
  }

  // ---- v132 3) 수면 반사: 연못·온천 물빛이 잔잔하게 일렁이는 가로 반사선(가산 혼합) ----
  const addReflect = (kind, x, y, w, h, tint, alpha, opt = {}) => {
    const sp = mkSprite(PIXI, T.soft, fxC, { tint, blend: 'add' });
    sp.width = w; sp.height = h;
    sp.x = x; sp.y = y;
    sp.visible = false; sp.alpha = 0;
    scene.reflections.push({
      sp, kind, x, y, w, h, tint, baseTint: tint, alpha,
      phase: rr(0, 6.283), speed: rr(0.5, 1.25), drift: opt.drift != null ? opt.drift : rr(8, 22), driftPh: rr(0, 6.283),
      wobble: rr(0.08, 0.2), warm: !!opt.warm
    });
  };
  // 연못: 넓은 하늘빛 반사띠(은은한 큰 타원) + 잔물결 반사선
  // v133: 넓은 반사띠·따뜻한 램프 반사는 모바일에서 개수를 줄여 가산 오버드로를 낮춘다(최소 2개 유지)
  const wideN = Math.max(2, Math.round(V132_REFLECTION.pondWide * runtime.particleScale));
  for (let i = 0; i < wideN; i++) {
    const pt = computePondPoint(rand, POND_WATER, 0.05, 0.55);
    addReflect('pondWide', pt.x, pt.y, rr(130, 210), rr(26, 40), 0xe6f6ff, rr(0.12, 0.18), { drift: rr(6, 14) });
  }
  const pondShimmerN = Math.max(6, Math.round(V132_REFLECTION.pondShimmer * runtime.particleScale));
  for (let i = 0; i < pondShimmerN; i++) {
    const pt = computePondPoint(rand, POND_WATER, 0.08, 0.92);
    addReflect('pondShimmer', pt.x, pt.y, rr(30, 78), rr(4.5, 8.5), 0xe6f6ff, rr(0.28, 0.5));
  }
  // 연못가 가로등(마을 로컬 467,568) 불빛 반사 — 물 위로 노란 잔물결이 내려온다
  const lampWarmN = Math.max(2, Math.round(V132_REFLECTION.pondLampWarm * runtime.particleScale));
  for (let i = 0; i < lampWarmN; i++) {
    addReflect('pondLampWarm', VILLAGE_X + 467 + rr(-16, 16), VILLAGE_Y + 502 + i * 13 + rr(-3, 3), rr(26, 46), rr(4, 6.5), 0xffcf7a, rr(0.3, 0.46), { drift: rr(3, 8), warm: true });
  }
  // 연못 낚시 데크 손랜턴 반사
  const deckWarmN = Math.max(2, Math.round(V132_REFLECTION.pondDeckWarm * runtime.particleScale));
  for (let i = 0; i < deckWarmN; i++) {
    addReflect('pondDeckWarm', VILLAGE_X + 305 + rr(-10, 10), VILLAGE_Y + 470 + i * 11 + rr(-2, 2), rr(18, 32), rr(3.5, 5.5), 0xffd489, rr(0.32, 0.46), { drift: rr(2, 6), warm: true });
  }
  // 온천 족욕탕: 물 표면 반사선 + 오른쪽 손랜턴 따뜻한 반사
  const fbCount = Math.max(3, Math.round(V132_REFLECTION.footbathShimmer * runtime.particleScale));
  for (let i = 0; i < fbCount; i++) {
    const a = (i / fbCount) * 6.283 + rr(-0.4, 0.4), r = rr(0.15, 0.8);
    addReflect('footbath', FOOTBATH_WATER.x + Math.cos(a) * FOOTBATH_WATER.rx * r, FOOTBATH_WATER.y + Math.sin(a) * FOOTBATH_WATER.ry * r, rr(14, 26), rr(2.2, 3.6), 0xf2fbff, rr(0.34, 0.5), { drift: rr(2, 5) });
  }
  for (let i = 0; i < V132_REFLECTION.footbathWarm; i++) {
    addReflect('footbath', FOOTBATH_WATER.x + 22 + rr(-5, 5), FOOTBATH_WATER.y - 4 + i * 7, rr(10, 18), rr(2.2, 3.2), 0xffd98a, rr(0.34, 0.46), { drift: rr(1, 3), warm: true });
  }

  // ---- v132 4) 파티클 고도화: 가마솥 보랏빛 마법 김·거품(링이 톡 터짐) · 온천 수증기 ----
  // v137: 풀 크기 절반(V137_PARTICLES) — V132_PARTICLES 상수는 v132 테스트 호환 위해 그대로 둔다
  scene.magicSteam = mkPool('soft', 0xc7a3ff, cnt(V137_PARTICLES.magicSteam));
  scene.onsenSteam = mkPool('soft', 0xfff8ee, cnt(V137_PARTICLES.onsenSteam));
  scene.magicBubbles = mkPool('ring', 0xe2c8ff, cnt(V137_PARTICLES.magicBubbles), fxo);

  // ---- v129 particleLayer: PixiJS v8 ParticleContainer + Particle 오브젝트 풀 2종 ----
  //  · gpuGlow(add 가산 혼합): 가마솥 마법 불티·모닥불 불티·쓰담/하트 반짝이·질주 스파크
  //  · gpuSoft(normal 일반 혼합): 질주 먼지·스키드 퍼프
  try {
    const caps = computeGpuPoolCapacities(budget);
    const gGlow = new GpuParticlePool({ PIXI, texture: T.soft, parent: particleC, capacity: caps.glow, blendMode: 'add', label: 'gpuGlowPool' });
    const gSoft = new GpuParticlePool({ PIXI, texture: T.soft, parent: particleC, capacity: caps.soft, blendMode: 'normal', label: 'gpuSoftPool' });
    runtime.gpu = { glow: gGlow, soft: gSoft };
  } catch {
    // Pixi v8 ParticleContainer/Particle 미지원 시 기존 Sprite 풀 폴백만 사용
    runtime.gpu = { glow: null, soft: null };
  }

  readScene();
}
function readScene() {
  let raw = null;
  try { raw = runtime.opts && runtime.opts.getScene ? runtime.opts.getScene() : null; } catch { /* ignore */ }
  const unlocked = Array.isArray(raw && raw.unlockedZones) ? raw.unlockedZones : ['village'];
  runtime.campfire = unlocked.includes('tent');
  runtime.openZones = ZONES
    .filter((z) => z.id === 'village' || unlocked.includes(z.id))
    .map((z) => ({ id: z.id, x: z.x, y: z.y, w: z.width, h: z.height }));
}

// ===== 날씨별 가시성 전환 =====
function setGroup(name, factor) {
  const g = runtime.groups && runtime.groups[name];
  if (!g) return;
  const f = Math.max(0, factor || 0);
  g.boost = f > 1 ? f : (f >= 1 ? 1 : 0.45 + 0.55 * f);
  g.active = Math.min(g.sprites.length, Math.round(g.sprites.length * Math.min(1, f)));
  if (g.active === 0) {
    for (const sp of g.sprites) { sp.visible = false; sp.alpha = 0; }
  }
}

const WEATHER_VIS = {
  clear:  { clouds: 1.0,  rays: 1.0,  motes: 1.0,  fireflies: 0,    stars: 0,    rain: 0, snow: 0 },
  cloudy: { clouds: 1.5,  rays: 0.25, motes: 0.4,  fireflies: 0,    stars: 0,    rain: 0, snow: 0 },
  rain:   { clouds: 0.55, rays: 0,    motes: 0.25, fireflies: 0,    stars: 0,    rain: 1, snow: 0 },
  snow:   { clouds: 0.55, rays: 0.12, motes: 0.2,  fireflies: 0,    stars: 0,    rain: 0, snow: 1 },
  sunset: { clouds: 0.85, rays: 0.9,  motes: 0.85, fireflies: 0.35, stars: 0.12, rain: 0, snow: 0 },
  night:  { clouds: 0.4,  rays: 0,    motes: 0.18, fireflies: 1.0,  stars: 1.0,  rain: 0, snow: 0 },
  off:    { clouds: 0,    rays: 0,    motes: 0,    fireflies: 0,    stars: 0,    rain: 0, snow: 0 }
};

function resetDynamic() {
  const S = runtime.scene;
  if (!S) return;
  for (const key of ['puffs', 'smoke', 'embers', 'sparkles', 'ripples', 'dust', 'bursts', 'paws', 'pondRings', 'windPetals', 'magicSteam', 'magicBubbles', 'onsenSteam']) {
    for (const p of S[key]) { p.alive = false; p.sp.visible = false; p.sp.alpha = 0; }
  }
  if (runtime.gpu) {
    try { if (runtime.gpu.glow) runtime.gpu.glow.clear(); } catch { /* ignore */ }
    try { if (runtime.gpu.soft) runtime.gpu.soft.clear(); } catch { /* ignore */ }
  }
  for (const k of ['cauldron', 'campfire', 'neon', 'lanterns', 'bloom', 'windows', 'carousel', 'lampHalos']) {
    for (const e of (S.glows && S.glows[k] ? S.glows[k] : [])) { if (e.sp) { e.sp.visible = false; e.sp.alpha = 0; } }
  }
  for (const g of (S.pondGlints || [])) { if (g.sp) { g.sp.visible = false; g.sp.alpha = 0; } }
  for (const p of (S.pillars || [])) { if (p.sp) { p.sp.visible = false; p.sp.alpha = 0; } }
  for (const r of (S.reflections || [])) { if (r.sp) { r.sp.visible = false; r.sp.alpha = 0; } }
  for (const c of (S.fireflyCores || [])) { if (c) { c.visible = false; c.alpha = 0; } }
}

function applyWeather(w, fx) {
  status.weather = w;
  runtime.mood = (fx && fx.mood) || 'day';
  const G = runtime.groups;
  if (!G) return;
  const visBase = WEATHER_VIS[w] || WEATHER_VIS.off;
  // v137: 쾌적 모드(eco)에서는 날씨·부유 입자 수를 한 번 더 절반(V137_ECO.groupScale)으로 줄인다
  const ecoScale = runtime.quality === GFX_QUALITY_ECO ? V137_ECO.groupScale : 1;
  const vis = ecoScale === 1 ? visBase : Object.freeze({
    clouds: visBase.clouds * ecoScale, rays: visBase.rays * ecoScale, motes: visBase.motes * ecoScale,
    fireflies: visBase.fireflies * ecoScale, stars: visBase.stars * ecoScale,
    rain: visBase.rain * ecoScale, snow: visBase.snow * ecoScale
  });
  runtime.vis = vis;
  setGroup('clouds', vis.clouds);
  setGroup('rays', vis.rays);
  setGroup('motes', vis.motes);
  setGroup('fireflies', vis.fireflies);
  setGroup('stars', vis.stars);
  setGroup('rain', vis.rain);
  setGroup('snow', vis.snow);
  runtime.emittersOn = w !== 'off';

  // 시간대·날씨 색조
  const rayTint = w === 'sunset' ? 0xffbe82 : (runtime.mood === 'morning' ? 0xfff0c2 : 0xfff7dc);
  for (const sp of G.rays.sprites) sp.tint = rayTint;
  const S = runtime.scene;
  if (S) {
    for (let i = 0; i < S.motes.length; i++) {
      G.motes.sprites[i].tint = (w === 'sunset' && i % 2 === 0) ? 0xffc3d1 : S.motes[i].tint;
      G.motes.sprites[i].texture = (w === 'sunset' && i % 2 === 0) ? runtime.tex.petal : runtime.tex.soft;
    }
    // v129: 연못 윤슬·파문 색조 — 낮 은빛/백색 · 노을 금빛 · 밤 달빛
    const glintTint = computePondGlintTint(runtime.mood, w);
    for (const g of (S.pondGlints || [])) { if (g.sp) g.sp.tint = glintTint; }
    const ringTint = w === 'sunset' ? 0xffe1b0 : (w === 'night' || runtime.mood === 'night') ? 0xbcd4ff : 0xdff0ff;
    for (const p of (S.pondRings || [])) { if (p.sp) p.sp.tint = ringTint; }
    // v132: 수면 반사 색조 — 낮 하늘빛 · 노을 금빛 · 밤 푸른 달빛(따뜻한 램프 반사는 warm 색 유지)
    const reflTint = computeReflectionTint(runtime.mood, w);
    for (const r of (S.reflections || [])) { if (r.sp) r.sp.tint = r.warm ? r.baseTint : reflTint; }
    // 바람 꽃잎·잎사귀가 불가능한 날씨(비·눈·밤)면 즉시 숨김
    if (!isWindPetalWeather(w)) {
      for (const p of (S.windPetals || [])) { if (p.alive) { p.alive = false; p.sp.visible = false; p.sp.alpha = 0; } }
    }
  }
  if (w === 'off') resetDynamic();
  status.particleCount = computeParticleCount();
}

// v129: 바람에 날리는 꽃잎/잎사귀가 어울리는 날씨(맑음·약한 흐림·노을) — 비·눈·밤에는 띄우지 않는다
export function isWindPetalWeather(w) {
  return w === 'clear' || w === 'cloudy' || w === 'sunset';
}

function computeParticleCount() {
  const G = runtime.groups;
  const S = runtime.scene;
  if (!G || !S) return 0;
  let n = 0;
  n += G.motes.active + G.fireflies.active + G.stars.active + G.rain.active + G.snow.active;
  for (const key of ['puffs', 'smoke', 'embers', 'sparkles', 'ripples', 'dust', 'bursts', 'paws', 'pondRings', 'windPetals', 'magicSteam', 'magicBubbles', 'onsenSteam']) {
    for (const p of S[key]) if (p.alive) n += 1;
  }
  for (const g of (S.pondGlints || [])) if (g.sp && g.sp.visible && g.sp.alpha > 0) n += 1;
  for (const k of ['cauldron', 'campfire', 'neon', 'lanterns', 'bloom', 'windows', 'carousel', 'lampHalos']) {
    for (const e of (S.glows && S.glows[k] ? S.glows[k] : [])) if (e.sp && e.sp.visible && e.sp.alpha > 0.02) n += 1;
  }
  for (const p of (S.pillars || [])) if (p.sp && p.sp.visible && p.sp.alpha > 0.02) n += 1;
  for (const r of (S.reflections || [])) if (r.sp && r.sp.visible && r.sp.alpha > 0.02) n += 1;
  for (const c of (S.fireflyCores || [])) if (c && c.visible && c.alpha > 0.02) n += 1;
  const gpu = runtime.gpu;
  if (gpu) {
    if (gpu.glow) n += gpu.glow.activeCount;
    if (gpu.soft) n += gpu.soft.activeCount;
  }
  return n;
}

// ===== v119: 실내 역마스크 (셰어하우스 방 박스 DOM rect 를 스크린 공간에서 제외) =====
// 방 안쪽의 DOM 연출(#roomWeatherFx) 중 비·눈 낙하 레이어(.wfx-rain/.wfx-snow)는
// 방 전체가 아니라 실제 창문 아이템 박스 안으로만 떨어지도록 잘라 준다(창문 너머 날씨만 보이게).
// v131: 방 안쪽 DOM 연출(#roomWeatherFx)의 비·눈 낙하 레이어를 창문 유리 안쪽으로 제한한다.
// 실제 계산·적용은 weatherSky.confineRoomWeatherFx 가 맡는다(Pixi 비활성·폴백에서도 항상 동작).
function confineRoomWeatherToWindow(roomEl) {
  try {
    runtime.clip.domReads += 1;
    return confineRoomWeatherFx(roomEl);
  } catch { /* ignore */ }
}

function readClipRects(vw, vh) {
  const raw = [];
  if (typeof document === 'undefined') return [];
  let cvLeft = 0, cvTop = 0;
  try {
    if (runtime.canvas && runtime.canvas.getBoundingClientRect) {
      runtime.clip.domReads += 1;
      const cr = runtime.canvas.getBoundingClientRect();
      cvLeft = cr.left; cvTop = cr.top;
    }
    const nodes = document.querySelectorAll(PIXI_CLIP_ROOM_SELECTOR);
    for (const el of nodes) {
      if (!el.getBoundingClientRect) continue;
      runtime.clip.domReads += 1;
      const r = el.getBoundingClientRect();
      if (!r || r.width < 8 || r.height < 8) continue;
      raw.push({ x: r.left - cvLeft, y: r.top - cvTop, w: r.width, h: r.height });
      confineRoomWeatherToWindow(el);
    }
  } catch { /* ignore */ }
  return clipRectsToViewport(raw, vw, vh);
}

// v122: rect 캐시 — 마지막으로 읽은 키(카메라·뷰포트·DOM 리비전)가 그대로면 DOM 을 다시 읽지 않는다.
// force=true 이거나 키가 바뀔 때만 readClipRects() 로 실제 getBoundingClientRect 를 수행한다.
function refreshClipRects(vw, vh, cam, force = false) {
  const W = vw || runtime.vw, H = vh || runtime.vh;
  if (!W || !H) return [];
  const c = runtime.clip;
  const camNow = cam || (runtime.opts && runtime.opts.camera) || null;
  const key = computeClipCacheKey(camNow, W, H, c.rev);
  if (!force && key === c.signature) {
    c.skippedFrames += 1;
    return c.rects;
  }
  c.signature = key;
  c.reads += 1;
  const rects = readClipRects(W, H);
  c.rects = rects;
  c.active = !!(status.active && !runtime.contextLost);
  clipStatus.active = !!(c.active && rects.length > 0);
  clipStatus.rectCount = rects.length;
  clipStatus.rects = rects.map((r) => ({ x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.w.toFixed(1), h: +r.h.toFixed(1) }));
  return rects;
}

// v122: 레이아웃 변경(방 DOM 교체·크기/위치 변화·창 회전)을 dirty 리비전으로 받아 다음 프레임에만 다시 읽게 한다.
// 방 안쪽 고양이의 매 프레임 style 갱신까지 관찰하지 않도록, attributes 관찰은 방 엘리먼트 자신에게만 건다.
function invalidateClipRects() {
  runtime.clip.rev = (runtime.clip.rev || 0) + 1;
}

function syncClipObservers() {
  const obs = runtime.clip.observers;
  if (!obs || typeof document === 'undefined') return;
  const rooms = Array.from(document.querySelectorAll(PIXI_CLIP_ROOM_SELECTOR));
  const same = rooms.length === obs.rooms.length && rooms.every((el, i) => obs.rooms[i] === el);
  if (same) return;
  try { if (obs.resize) obs.resize.disconnect(); } catch { /* ignore */ }
  try { if (obs.mutation) obs.mutation.disconnect(); } catch { /* ignore */ }
  for (const el of rooms) {
    try { if (obs.resize) obs.resize.observe(el); } catch { /* ignore */ }
    try {
      if (obs.mutation) {
        obs.mutation.observe(el, { childList: true, subtree: true });
        obs.mutation.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
      }
    } catch { /* ignore */ }
  }
  obs.rooms = rooms;
  invalidateClipRects();
}

function setupClipObservers() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const c = runtime.clip;
  if (c.observers) return;
  const bump = () => {
    invalidateClipRects();
    // 방 입장·분할 모드 전환 애니메이션처럼 잠깐 움직였다가 멈추는 전환을 위해 한두 번만 더 확인한다
    try {
      setTimeout(() => { if (c.observers) invalidateClipRects(); }, 140);
      setTimeout(() => { if (c.observers) invalidateClipRects(); }, 460);
    } catch { /* ignore */ }
  };
  const obs = { rooms: [], resize: null, mutation: null, onResize: null };
  try { if (typeof ResizeObserver === 'function') obs.resize = new ResizeObserver(bump); } catch { /* ignore */ }
  try { if (typeof MutationObserver === 'function') obs.mutation = new MutationObserver(bump); } catch { /* ignore */ }
  obs.onResize = () => bump();
  try {
    window.addEventListener('resize', obs.onResize);
    window.addEventListener('orientationchange', obs.onResize);
  } catch { /* ignore */ }
  c.observers = obs;
  syncClipObservers();
}

function teardownClipObservers() {
  const obs = runtime.clip.observers;
  if (!obs) return;
  try { if (obs.resize) obs.resize.disconnect(); } catch { /* ignore */ }
  try { if (obs.mutation) obs.mutation.disconnect(); } catch { /* ignore */ }
  try {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', obs.onResize);
      window.removeEventListener('orientationchange', obs.onResize);
    }
  } catch { /* ignore */ }
  runtime.clip.observers = null;
}

function clearClipStatus() {
  runtime.clip.active = false;
  runtime.clip.rects = [];
  runtime.clip.hits = 0;
  runtime.clip.softHits = 0;
  clipStatus.active = false;
  clipStatus.rectCount = 0;
  clipStatus.rects = [];
  clipStatus.clippedWeather = 0;
  clipStatus.clippedSoft = 0;
  runtime.clip.signature = '';
  runtime.clip.rev = (runtime.clip.rev || 0) + 1;
}

// 테스트·검증용: 현재 보이는 비·눈/부유 입자 중 실내 제외 사각형 안에 남은 개수를 실측한다 (정상이면 inside 0)
export function probeClipExclusion() {
  const out = {
    active: status.active,
    rects: clipStatus.rects.map((r) => ({ ...r })),
    weather: { visible: 0, inside: 0, clipped: clipStatus.clippedWeather },
    soft: { visible: 0, inside: 0, clipped: clipStatus.clippedSoft }
  };
  const S = runtime.scene, G = runtime.groups, L = runtime.layers;
  if (!S || !G || !L || !runtime.clip.rects.length) return out;
  const C = runtime.clip.rects;
  for (const key of ['rain', 'snow']) {
    const g = G[key];
    if (!g) continue;
    for (const sp of g.sprites) {
      if (!sp.visible) continue;
      out.weather.visible += 1;
      if (isPointInClipRects(sp.x, sp.y, C)) out.weather.inside += 1;
    }
  }
  // v129: 반딧불은 fxLayer.fxNear 서브컨테이너(월드 변환 기준 로컬 패럴랙스)라 화면 좌표를 따로 환산한다
  for (const [key, ln] of [['motes', 'mid'], ['fireflies', 'fxNear'], ['stars', 'near']]) {
    const g = G[key];
    const Lc = L[ln] && L[ln].c;
    if (!g || !Lc) continue;
    const sc = Lc.scale ? (Lc.scale.x || 1) : 1;
    const fromFx = ln === 'fxNear' && L.fxLayer && L.fxLayer.c;
    const fsc = fromFx ? (L.fxLayer.c.scale.x || 1) : 1;
    for (const sp of g.sprites) {
      if (!sp.visible) continue;
      out.soft.visible += 1;
      const sx = fromFx ? L.fxLayer.c.x + (Lc.x + sp.x * sc) * fsc : Lc.x + sp.x * sc;
      const sy = fromFx ? L.fxLayer.c.y + (Lc.y + sp.y * sc) * fsc : Lc.y + sp.y * sc;
      if (isPointInClipRects(sx, sy, C)) out.soft.inside += 1;
    }
  }
  // v129: 바람 꽃잎도 실내 클립 확인 대상
  for (const p of (S.windPetals || [])) {
    if (!p.alive || !p.sp.visible) continue;
    const Lay = L.worldLayer && L.worldLayer.c;
    const sc = Lay ? (Lay.scale.x || 1) : 1;
    if (Lay && isPointInClipRects(Lay.x + p.sp.x * sc, Lay.y + p.sp.y * sc, C)) out.soft.inside += 1;
  }
  return out;
}

// ===== v119: 고양이 액션 파티클 API (월드 좌표) =====
// 산책 고양이 발밑에서 피어오르는 크림톤 먼지 퍼프. 성공 시 true
export function emitDust(worldX, worldY, dir = 1) {
  if (!status.active || runtime.contextLost || !runtime.emittersOn || !runtime.scene || !runtime.scene.dust) return false;
  const d = (Number.isFinite(dir) && dir !== 0) ? Math.sign(dir) : 1;
  const p = spawnFrom(runtime.scene.dust, {
    x: worldX, y: worldY,
    vx: -d * rr2(7, 24), vy: rr2(-22, -5),
    life: rr2(0.5, 0.85), size: rr2(10, 19),
    alpha: rr2(0.32, 0.54), sway: rr2(2, 6), swf: rr2(1.2, 2.4), ph: rand2() * 6.283, rot: rr2(-0.3, 0.3)
  });
  return !!p;
}

// 쓰다듬기/탭 반응: 하트·반짝이 소형 버스트. 생성된 개수 반환
export function emitSparkleBurst(worldX, worldY, opts = {}) {
  if (!status.active || runtime.contextLost || !runtime.emittersOn || !runtime.scene || !runtime.scene.bursts) return 0;
  const count = Math.max(1, Math.min(16, Math.round(opts.count || 9)));
  const base = rand2() * 6.283;
  let n = 0;
  for (let i = 0; i < count; i++) {
    const ang = base + (i / count) * 6.283 + rr2(-0.28, 0.28);
    const spd = rr2(30, 78);
    const p = spawnFrom(runtime.scene.bursts, {
      x: worldX + Math.cos(ang) * 6, y: worldY + Math.sin(ang) * 4,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 28,
      life: rr2(0.5, 0.95), size: rr2(9, 20),
      alpha: rr2(0.7, 1), sway: 0, swf: 1, ph: rand2() * 6.283, rot: rr2(-0.6, 0.6)
    });
    if (p) n += 1;
  }
  // v129: 같은 위치에 GPU 풀(add) 반짝이도 섞어 픽셀 버퍼 한 번에 그려지게 한다(있을 때만)
  try {
    const g = runtime.gpu && runtime.gpu.glow;
    if (g) {
      const gpuN = Math.min(8, Math.max(2, Math.round(count * 0.6)));
      for (let i = 0; i < gpuN; i++) {
        const ang = base + (i / gpuN) * 6.283 + rr2(-0.4, 0.4);
        const spd = rr2(26, 70);
        g.emit({
          x: worldX, y: worldY, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 24,
          life: rr2(0.5, 0.95), size: rr2(10, 20), grow: 0.35, alpha: rr2(0.65, 0.95),
          tint: opts.tint != null ? opts.tint : 0xffe4f0, twinkle: true, drag: 1.6, ph: rand2() * 6.283
        });
      }
    }
  } catch { /* GPU 풀 오류는 Sprite 폴백에 영향 없음 */ }
  return n;
}

// ===== v129: GPU 파티클 풀 기반 고속 이펙트 API (월드 좌표) =====
// 가마솥 마법 불티 · 모닥불 불티 — kind 'magic' | 'fire'. 방출 개수 반환
export function emitMagicEmber(worldX, worldY, opts = {}) {
  const g = runtime.gpu && runtime.gpu.glow;
  if (!status.active || runtime.contextLost || !runtime.emittersOn || !g) return 0;
  const kind = opts.kind === 'fire' ? 'fire' : 'magic';
  const n = Math.max(1, Math.min(6, Math.round(opts.count || (kind === 'fire' ? 2 : 1))));
  let made = 0;
  for (let i = 0; i < n; i++) {
    if (kind === 'fire') {
      const s = g.emit({
        x: worldX + rr2(-12, 12), y: worldY + rr2(-8, 10),
        vx: rr2(-16, 16), vy: rr2(-112, -62), life: rr2(0.8, 1.7),
        size: rr2(5, 11), grow: 0.35, alpha: rr2(0.7, 0.98), tint: rand2() < 0.5 ? 0xffb347 : 0xffd66b,
        sway: rr2(4, 12), swf: rr2(1.4, 2.8), ph: rand2() * 6.283, twinkle: true, drag: 0.5
      });
      if (s) made += 1;
    } else {
      const s = g.emit({
        x: worldX + rr2(-34, 34), y: worldY + rr2(-18, 8),
        vx: rr2(-16, 16), vy: rr2(-78, -42), life: rr2(1.1, 2.3),
        size: rr2(6, 14), grow: 0.4, alpha: rr2(0.62, 0.95), tint: rand2() < 0.55 ? 0xc79bff : 0xffe08a,
        sway: rr2(6, 16), swf: rr2(1.2, 2.6), ph: rand2() * 6.283, twinkle: true, drag: 0.4
      });
      if (s) made += 1;
    }
  }
  return made;
}

// 질주·급회전 먼지 퍼프 (일반 혼합 GPU soft 풀). 방출 개수 반환
export function emitDashPuff(worldX, worldY, dir = 1, opts = {}) {
  const g = runtime.gpu && runtime.gpu.soft;
  if (!status.active || runtime.contextLost || !runtime.emittersOn || !g) return 0;
  const d = (Number.isFinite(dir) && dir !== 0) ? Math.sign(dir) : 1;
  const n = Math.max(1, Math.min(6, Math.round(opts.count || 2)));
  let made = 0;
  for (let i = 0; i < n; i++) {
    const s = g.emit({
      x: worldX + rr2(-8, 8), y: worldY + rr2(-4, 4),
      vx: -d * rr2(14, 44), vy: rr2(-26, -6), life: rr2(0.45, 0.85),
      size: rr2(12, 22), grow: 1.35, alpha: rr2(0.3, 0.5), tint: opts.tint != null ? opts.tint : 0xfff1de,
      sway: rr2(2, 6), swf: rr2(1.2, 2.4), ph: rand2() * 6.283, drag: 1.2
    });
    if (s) made += 1;
  }
  return made;
}

// 급회전·스키드 먼지 버스트 (발밑에서 양옆으로). 방출 개수 반환
export function emitDashSkid(worldX, worldY, dir = 1) {
  const g = runtime.gpu && runtime.gpu.soft;
  if (!status.active || runtime.contextLost || !runtime.emittersOn || !g) return 0;
  const d = (Number.isFinite(dir) && dir !== 0) ? Math.sign(dir) : 1;
  let made = 0;
  for (let i = 0; i < 5; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const s = g.emit({
      x: worldX + rr2(-6, 6), y: worldY + rr2(-3, 3),
      vx: -d * rr2(18, 48) + side * rr2(8, 22), vy: rr2(-30, -8), life: rr2(0.4, 0.8),
      size: rr2(10, 20), grow: 1.4, alpha: rr2(0.34, 0.55), tint: 0xfff4e4,
      sway: rr2(2, 5), swf: rr2(1.5, 2.6), ph: rand2() * 6.283, drag: 1.6
    });
    if (s) made += 1;
  }
  return made;
}

// 하트 팝(고양이 만남·장난 마무리) — 분홍 가산 반짝이 상승. 방출 개수 반환
export function emitHeartPop(worldX, worldY) {
  const g = runtime.gpu && runtime.gpu.glow;
  if (!status.active || runtime.contextLost || !runtime.emittersOn || !g) return 0;
  let made = 0;
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI / 2 + rr2(-0.9, 0.9);
    const spd = rr2(22, 58);
    const s = g.emit({
      x: worldX + rr2(-10, 10), y: worldY - 40 + rr2(-8, 8),
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: rr2(0.7, 1.25),
      size: rr2(10, 20), grow: 0.25, alpha: rr2(0.7, 0.98),
      tint: i % 2 === 0 ? 0xff8fc7 : 0xffc2e0, sway: rr2(3, 8), swf: rr2(1.6, 3), ph: rand2() * 6.283,
      twinkle: true, drag: 0.9
    });
    if (s) made += 1;
  }
  return made;
}

// 질주 발자국 잔상 — 월드 레이어(paw 텍스처 스프라이트 풀)에 남긴다. 성공 시 true
export function emitPawTrail(worldX, worldY, dir = 1) {
  if (!status.active || runtime.contextLost || !runtime.emittersOn || !runtime.scene || !runtime.scene.paws) return false;
  const d = (Number.isFinite(dir) && dir !== 0) ? Math.sign(dir) : 1;
  const fields = {
    x: worldX - d * rr2(6, 14), y: worldY + rr2(-3, 5),
    vx: 0, vy: 0, life: rr2(1.0, 1.5), size: rr2(13, 18),
    alpha: rr2(0.42, 0.66), sway: 0, swf: 1, ph: 0, rot: rr2(-0.35, 0.35)
  };
  let p = spawnFrom(runtime.scene.paws, fields);
  if (!p) {
    // v137: 발자국 풀을 절반으로 줄여, 꽉 찼으면 가장 오래된 발자국을 재사용한다(발자국 끊김 0)
    let oldest = null;
    for (const q of runtime.scene.paws) if (q.alive && (!oldest || q.age > oldest.age)) oldest = q;
    if (oldest) {
      Object.assign(oldest, fields);
      oldest.alive = true; oldest.age = 0; oldest.sp.visible = true;
      p = oldest;
    }
  }
  return !!p;
}

// 고양이 감정 반짝이 — kind: 'heart' | 'sparkle' | 'magic' | 'paw'. 방출 개수 반환
export function emitCatEmoteSpark(worldX, worldY, kind = 'heart') {
  if (!status.active || runtime.contextLost || !runtime.emittersOn) return 0;
  if (kind === 'heart') {
    const h = emitHeartPop(worldX, worldY);
    const g = runtime.gpu && runtime.gpu.glow;
    let extra = 0;
    if (g) {
      for (let i = 0; i < 3; i++) {
        const s = g.emit({
          x: worldX + rr2(-14, 14), y: worldY - 36 + rr2(-10, 6), vx: rr2(-18, 18), vy: rr2(-36, -14),
          life: rr2(0.6, 1.1), size: rr2(8, 16), grow: 0.3, alpha: rr2(0.6, 0.9), tint: 0xffe4f0, twinkle: true, drag: 1.1
        });
        if (s) extra += 1;
      }
    }
    return h + extra;
  }
  if (kind === 'paw') return emitPawTrail(worldX, worldY, 1) ? 1 : 0;
  const tint = kind === 'magic' ? 0xc79bff : 0xfff0b8;
  const g = runtime.gpu && runtime.gpu.glow;
  if (!g) return 0;
  let made = 0;
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * 6.283 + rr2(-0.3, 0.3);
    const spd = rr2(24, 56);
    const s = g.emit({
      x: worldX + Math.cos(ang) * 5, y: worldY - 24 + Math.sin(ang) * 4,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 20, life: rr2(0.55, 1.0),
      size: rr2(9, 18), grow: 0.3, alpha: rr2(0.65, 0.95), tint, twinkle: true, drag: 1.4, ph: rand2() * 6.283
    });
    if (s) made += 1;
  }
  return made;
}

// ===== 프레임 갱신 =====
function wrap(p, b, mx, my) {
  for (let k = 0; k < 3; k++) {
    let moved = false;
    const minX = b.x0 - mx, maxX = b.x1 + mx;
    const minY = b.y0 - my, maxY = b.y1 + my;
    if (p.x < minX) { p.x += (maxX - minX); moved = true; }
    else if (p.x > maxX) { p.x -= (maxX - minX); moved = true; }
    if (p.y < minY) { p.y += (maxY - minY); moved = true; }
    else if (p.y > maxY) { p.y -= (maxY - minY); moved = true; }
    if (!moved) break;
  }
}

function spawnFrom(pool, fields) {
  for (const p of pool) {
    if (p.alive) continue;
    Object.assign(p, fields);
    p.alive = true;
    p.age = 0;
    p.sp.visible = true;
    return p;
  }
  return null;
}

function updateEffects(dt, t, cam, vw, vh) {
  const S = runtime.scene, G = runtime.groups, B = runtime.bounds;
  const vis = runtime.vis || WEATHER_VIS.off;
  if (!S || !G || !B) return;
  const s = cam.scale || 1;
  // v137: 쾌적 모드(eco) — 글로우/빛줄기/수면 반사/윤슬/보조 이미터 OFF · 수면 주기 완화
  const eco = runtime.quality === GFX_QUALITY_ECO;
  // v137: 평상시(고화질) 보조 이미터 spawn 주기 2배(≈ 절반 빈도) — 김·거품·불티·스파클·꽃잎·모닥불
  const spawnMul = eco ? V137_ECO.pondRingMult : 2;
  // v119: 실내 역마스크 — 스크린 공간 제외 사각형 (셰어하우스 방 박스)
  const C = runtime.clip.rects;
  const hasClip = !!(runtime.clip.active && C.length);
  let clipWeather = 0, clipSoft = 0;
  const Sp = runtime.spawn;

  // ---- far: 구름 그림자 ----
  for (let i = 0; i < S.clouds.length; i++) {
    const p = S.clouds[i], sp = G.clouds.sprites[i];
    if (i >= G.clouds.active) { sp.visible = false; continue; }
    sp.visible = true;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    wrap(p, B.far, 420, 240);
    sp.x = p.x; sp.y = p.y;
    sp.alpha = Math.min(0.9, p.alpha * G.clouds.boost);
  }

  // ---- mid: 빛줄기 (화면 위쪽에서 시작해 아래로 사라짐) ----
  {
    const b = B.mid;
    for (let i = 0; i < S.rays.length; i++) {
      const p = S.rays[i], sp = G.rays.sprites[i];
      if (i >= G.rays.active) { sp.visible = false; continue; }
      sp.visible = true;
      sp.x = b.x0 + p.fx * b.w + Math.sin(t * 0.22 + p.phase) * b.w * 0.02;
      sp.y = b.y0 - b.h * 0.06;
      sp.rotation = p.rot + Math.sin(t * 0.3 + p.phase) * 0.035;
      sp.width = b.w * p.fw;
      sp.height = b.h * p.fh;
      sp.alpha = Math.min(0.9, p.alpha * G.rays.boost * (0.7 + 0.3 * Math.sin(t * 0.42 + p.phase)));
    }
  }

  // ---- mid: 먼지·꽃잎 보케 ----
  {
    const b = B.mid;
    const Lm = runtime.layers.mid;
    for (let i = 0; i < S.motes.length; i++) {
      const p = S.motes[i], sp = G.motes.sprites[i];
      if (i >= G.motes.active) { sp.visible = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      wrap(p, b, 60, 60);
      const mx = p.x + Math.sin(t * p.swf + p.phase) * p.sw;
      const my = p.y + Math.cos(t * p.swf * 0.7 + p.phase) * p.sw * 0.5;
      if (hasClip) {
        const sc = layerPointToScreen(Lm, mx, my);
        if (isPointInClipRects(sc.x, sc.y, C, p.size * 0.5)) { sp.visible = false; clipSoft += 1; continue; }
      }
      sp.visible = true;
      sp.x = mx;
      sp.y = my;
      sp.rotation = Math.sin(t * p.swf * 0.5 + p.phase) * 0.5;
      sp.alpha = Math.min(0.85, p.alpha * G.motes.boost * (0.78 + 0.22 * Math.sin(t * p.swf * 1.3 + p.phase)));
    }
  }

  // ---- fxLayer·fxNear: 반딧불 (가산 혼합 발광 · near 패럴랙스) ----
  {
    const b = B.near;
    const Lfx = runtime.layers.fxLayer;
    const Lfn = runtime.layers.fxNear;
    const rootC = Lfx.c, subC = Lfn.c;
    const rootSc = rootC.scale ? (rootC.scale.x || 1) : 1;
    const subSc = subC.scale ? (subC.scale.x || 1) : 1;
    for (let i = 0; i < S.fireflies.length; i++) {
      const p = S.fireflies[i], sp = G.fireflies.sprites[i];
      // v132: 같은 자리의 반짝 코어(sparkle) — 후광 위에 또렷한 별빛 한 점
      const core = S.fireflyCores ? S.fireflyCores[i] : null;
      const hide = () => { sp.visible = false; if (core) { core.visible = false; core.alpha = 0; } };
      if (i >= G.fireflies.active) { hide(); continue; }
      // 살랑살랑 제자리 주변을 떠도는 유영
      p.x += (p.vx + Math.sin(t * 0.7 + p.ph) * 8) * dt;
      p.y += (p.vy + Math.cos(t * 0.6 + p.ph) * 6) * dt;
      wrap(p, b, 40, 40);
      if (hasClip) {
        const scx = rootC.x + (subC.x + p.x * subSc) * rootSc;
        const scy = rootC.y + (subC.y + p.y * subSc) * rootSc;
        if (isPointInClipRects(scx, scy, C, p.size * 0.5)) { hide(); clipSoft += 1; continue; }
      }
      sp.visible = true;
      sp.x = p.x;
      sp.y = p.y;
      // v129: 밤 반딧불 발광 강화 — 코어 알파를 살짝 끌어올리고 유영에 맞춰 살짝 커진다
      const pulse = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * p.spd + p.ph));
      sp.alpha = Math.min(1, p.alpha * G.fireflies.boost * pulse * 1.08);
      const fs = p.size * (0.9 + 0.22 * pulse);
      sp.width = fs; sp.height = fs;
      if (core) {
        // v132: 은은하게 깜빡이는 고도화 — 빠른 반짝임을 살짝 섞어 더 살아 있는 반딧불이
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * p.spd * 1.9 + p.ph * 1.7), 2.4);
        core.visible = true;
        core.x = p.x; core.y = p.y;
        core.rotation = t * 0.35 + p.ph;
        const cs = fs * (0.34 + 0.3 * tw);
        core.width = cs; core.height = cs;
        core.alpha = Math.min(1, p.alpha * G.fireflies.boost * (0.35 + 0.65 * pulse) * (0.5 + 0.5 * tw));
      }
    }
  }

  // ---- near: 별 반짝임 ----
  {
    const b = B.near;
    const Ln = runtime.layers.near;
    for (let i = 0; i < S.stars.length; i++) {
      const p = S.stars[i], sp = G.stars.sprites[i];
      if (i >= G.stars.active) { sp.visible = false; continue; }
      wrap(p, b, 30, 30);
      if (hasClip) {
        const sc = layerPointToScreen(Ln, p.x, p.y);
        if (isPointInClipRects(sc.x, sc.y, C, p.size * 0.5)) { sp.visible = false; clipSoft += 1; continue; }
      }
      sp.visible = true;
      sp.x = p.x;
      sp.y = p.y;
      sp.rotation = Math.sin(t * 0.4 + p.ph) * 0.5;
      const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * p.spd + p.ph), 1.6);
      sp.alpha = Math.min(1, p.alpha * G.stars.boost * tw);
    }
  }

  // ---- weather: 비 (실내 제외 사각형 안으로 들어오는 빗줄기는 숨김) ----
  if (G.rain.active > 0) {
    for (let i = 0; i < S.rain.length; i++) {
      const p = S.rain[i], sp = G.rain.sprites[i];
      if (i >= G.rain.active) { sp.visible = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y - p.len > vh + 20) {
        p.y = -rr2(40, 140);
        p.x = rr2(-60, vw + 160);
      }
      if (p.x < -90) p.x += vw + 180;
      sp.x = p.x; sp.y = p.y;
      sp.rotation = p.rot;
      if (hasClip && isPointInClipRects(p.x, p.y, C, p.w / 2 + 2, p.len * 0.42)) {
        sp.visible = false; clipWeather += 1; continue;
      }
      sp.visible = true;
      sp.alpha = p.alpha * G.rain.boost;
    }
  } else {
    for (const sp of G.rain.sprites) sp.visible = false;
  }

  // ---- weather: 눈 (다층 · 실내 제외) ----
  if (G.snow.active > 0) {
    for (let i = 0; i < S.snow.length; i++) {
      const p = S.snow[i], sp = G.snow.sprites[i];
      if (i >= G.snow.active) { sp.visible = false; continue; }
      p.y += p.vy * dt;
      p.x += p.vx * dt;
      if (p.y > vh + 26) { p.y = -26 - rr2(0, 60); p.x = rr2(0, vw); }
      if (p.x < -50) p.x += vw + 100;
      else if (p.x > vw + 50) p.x -= vw + 100;
      const sx = p.x + Math.sin(t * p.swf + p.phase) * p.sway;
      const sy = p.y;
      if (hasClip && isPointInClipRects(sx, sy, C, p.size * 0.5 + 1, p.size * 0.5 + 1)) {
        sp.visible = false; clipWeather += 1; continue;
      }
      sp.visible = true;
      sp.x = sx;
      sp.y = sy;
      if (p.sparkle) {
        sp.rotation += p.vrot * dt;
        sp.alpha = p.alpha * G.snow.boost * (0.55 + 0.45 * Math.sin(t * 2.2 + p.phase));
      } else {
        sp.alpha = p.alpha * G.snow.boost;
      }
    }
  } else {
    for (const sp of G.snow.sprites) sp.visible = false;
  }

  // ---- v129: fxLayer 글로우 (가마솥·모닥불·네온·랜턴) — 초경량 가짜 블룸(add) ----
  {
    const mood = runtime.mood;
    const on = runtime.emittersOn && !eco;
    const GL = S.glows;
    const campfireOn = runtime.campfire ? 1 : 0;
    const neonOn = runtime.openZones.some((z) => z.id === 'arcade') ? 1 : 0;
    const lanternF = computeLanternFactor(mood, status.weather);
    const flick = (spd, ph) => 0.8 + 0.13 * Math.sin(t * spd + ph) + 0.07 * Math.sin(t * spd * 2.37 + ph * 1.7);
    const apply = (e, alpha, scale) => {
      const sp = e.sp, def = e.def;
      if (!on || alpha <= 0.004) { sp.visible = false; sp.alpha = 0; return; }
      sp.visible = true;
      sp.alpha = Math.min(1, alpha);
      // v133: 560px 상한 + 모바일 대형 가산 글로우 0.72배 — 가장 무거운 필레이트를 깎는다
      const sz = computeGlowRenderSize(def.size, runtime.fxTrim) * (scale || 1);
      sp.width = sz; sp.height = sz;
    };
    for (const e of GL.cauldron) {
      const pulse = computeGlowPulse(t, e.def);
      apply(e, pulse.alpha, pulse.scale);
    }
    for (const e of GL.campfire) {
      if (!campfireOn) { apply(e, 0); continue; }
      const fl = flick(e.def.speed, e.def.phase);
      apply(e, e.def.alpha * fl, 0.96 + 0.07 * Math.sin(t * e.def.speed + e.def.phase));
    }
    for (const e of GL.neon) {
      if (!neonOn) { apply(e, 0); continue; }
      const wv = 0.5 + 0.5 * Math.sin(t * e.def.speed + e.def.phase);
      apply(e, e.def.alpha * (0.3 + 0.7 * wv * wv) * (mood === 'night' ? 1.14 : 1), 0.95 + 0.07 * wv);
    }
    for (const e of GL.lanterns) {
      if (lanternF <= 0.02) { apply(e, 0); continue; }
      apply(e, e.def.alpha * lanternF * (0.9 + 0.1 * Math.sin(t * e.def.speed + e.def.phase)), 1);
    }
    // v132 1) 발광·블룸 — 가마솥 보랏빛 후광(항상) · 셰어하우스 창문 4곳(밤·노을) · 회전목마 조명(약해도 항상) · 가로등 넓은 후광
    for (const e of GL.bloom) {
      const pulse = computeGlowPulse(t, e.def);
      apply(e, pulse.alpha, pulse.scale);
    }
    for (const e of GL.windows) {
      if (lanternF <= 0.02) { apply(e, 0); continue; }
      apply(e, e.def.alpha * lanternF * (0.9 + 0.1 * Math.sin(t * e.def.speed + e.def.phase)), 1);
    }
    for (const e of GL.carousel) {
      // 회전목마 전구 — 낮에는 은은(0.55), 밤·노을에는 또렷하게 반짝
      const wv = 0.5 + 0.5 * Math.sin(t * e.def.speed + e.def.phase);
      const f = 0.5 + 0.5 * lanternF;
      apply(e, e.def.alpha * (0.4 + 0.6 * wv * wv) * f, 0.95 + 0.06 * wv);
    }
    for (const e of GL.lampHalos) {
      if (lanternF <= 0.02) { apply(e, 0); continue; }
      apply(e, e.def.alpha * lanternF * (0.88 + 0.12 * Math.sin(t * e.def.speed + e.def.phase)), 0.98 + 0.04 * Math.sin(t * e.def.speed * 0.7 + e.def.phase));
    }
  }

  // ---- v132 2) 빛줄기: 가로등 아래·마법 가마솥 위 옅은 안개 빛기둥(add, 위가 밝고 아래로 사라짐) ----
  {
    const on = runtime.emittersOn && !eco;
    const lanternF = computeLanternFactor(runtime.mood, status.weather);
    for (const P of (S.pillars || [])) {
      const sp = P.sp, def = P.def;
      const a = on ? computeMistPillarAlpha(def, runtime.mood, status.weather, lanternF) : 0;
      if (a <= 0.004) { sp.visible = false; sp.alpha = 0; continue; }
      sp.visible = true;
      const sway = Math.sin(t * 0.42 + def.phase);
      const trim = runtime.fxTrim || 1;
      sp.x = def.x + sway * (def.lamp ? 3.5 : 6);
      sp.y = def.y;
      sp.height = def.h * trim * (0.96 + 0.05 * Math.sin(t * 0.5 + def.phase * 1.3));
      sp.width = def.w * trim * (0.97 + 0.04 * sway);
      sp.alpha = Math.min(1, a * (0.82 + 0.18 * Math.sin(t * 0.62 + def.phase)));
    }
  }

  // ---- v132 3) 수면 반사: 연못·온천 물결 위로 일렁이는 하늘빛·가로등·랜턴 불빛 반사선(add) ----
  {
    const on = runtime.emittersOn && !eco;
    const lanternF = computeLanternFactor(runtime.mood, status.weather);
    const reflF = computeReflectionFactor(runtime.mood, status.weather);
    for (const Rf of (S.reflections || [])) {
      const sp = Rf.sp;
      if (!on || reflF <= 0.01) { sp.visible = false; sp.alpha = 0; continue; }
      // 따뜻한 램프 반사는 밤·노을·어둑한 날씨에만(낮엔 0.12 정도의 약한 잔상)
      const warmF = Rf.warm ? Math.max(0.12, lanternF) : 1;
      const wv = 0.5 + 0.5 * Math.sin(t * Rf.speed + Rf.phase);
      const a = Rf.alpha * reflF * warmF * (0.35 + 0.65 * wv * wv);
      if (a < 0.02) { sp.visible = false; sp.alpha = 0; continue; }
      const sx = Rf.x + Math.sin(t * 0.31 + Rf.driftPh) * Rf.drift;
      const sy = Rf.y + Math.cos(t * 0.26 + Rf.driftPh * 1.3) * Rf.drift * 0.16;
      if (hasClip) {
        const sc = layerPointToScreen(runtime.layers.fxLayer, sx, sy);
        if (isPointInClipRects(sc.x, sc.y, C, Rf.w * 0.35)) { sp.visible = false; clipSoft += 1; continue; }
      }
      sp.visible = true;
      const trim = runtime.fxTrim || 1;
      sp.x = sx; sp.y = sy;
      sp.width = Rf.w * trim * (0.82 + 0.3 * wv);
      sp.height = Rf.h * trim * (0.85 + 0.3 * (1 - wv));
      sp.alpha = Math.min(0.9, a);
      sp.rotation = 0;
    }
  }

  // ---- v129: 힐링 연못 — 윤슬 반짝임(add) + 수면 파문(world) ----
  {
    const Lfx = runtime.layers.fxLayer;
    const Lw = runtime.layers.worldLayer;
    const on = runtime.emittersOn;
    let glintF = 1;
    if (status.weather === 'rain') glintF = 0.28;
    else if (status.weather === 'snow') glintF = 0.45;
    else if (status.weather === 'cloudy') glintF = 0.72;
    for (const g of S.pondGlints) {
      const sp = g.sp;
      if (!on || eco) { sp.visible = false; sp.alpha = 0; continue; }
      const tw = Math.pow(0.5 + 0.5 * Math.sin(t * g.speed + g.phase), 2.2);
      const a = (0.28 + 0.72 * tw) * glintF;
      if (a < 0.03) { sp.visible = false; sp.alpha = 0; continue; }
      const sx = g.x + Math.sin(t * 0.35 + g.driftPh) * g.drift;
      const sy = g.y + Math.cos(t * 0.28 + g.driftPh) * g.drift * 0.45;
      if (hasClip) {
        const sc = layerPointToScreen(Lfx, sx, sy);
        if (isPointInClipRects(sc.x, sc.y, C, g.size * 0.5)) { sp.visible = false; clipSoft += 1; continue; }
      }
      sp.visible = true;
      sp.x = sx; sp.y = sy;
      sp.alpha = Math.min(0.95, a);
      sp.rotation = 0.6 + Math.sin(t * 0.5 + g.phase) * 0.4;
      const sz = g.size * (0.75 + 0.45 * tw);
      sp.width = sz; sp.height = sz * (g.aspect || 1);
    }
    if (on && runtime.openZones.some((z) => z.id === 'village')) {
      Sp.pondRing -= dt;
      if (Sp.pondRing <= 0) {
        Sp.pondRing = (status.weather === 'rain' ? rr2(0.35, 0.65) : rr2(0.55, 0.95)) * (eco ? V137_ECO.pondRingMult : 1);
        const pt = computePondPoint(rand2, POND_WATER, 0.04, 0.78);
        let blocked = false;
        if (hasClip) {
          const sc = layerPointToScreen(Lw, pt.x, pt.y);
          if (isPointInClipRects(sc.x, sc.y, C)) blocked = true;
        }
        if (!blocked) {
          spawnFrom(S.pondRings, {
            x: pt.x, y: pt.y, vx: 0, vy: 0, life: rr2(2.1, 3.2),
            size: rr2(28, 46), alpha: rr2(0.4, 0.62), sway: 0, swf: 1, ph: rand2() * 6.283, rot: 0, aspect: 0.36
          });
        }
      }
    }
  }

  // ---- v129: 바람에 떠다니는 꽃잎·잎사귀 (낮·노을 맑을 때, worldLayer) ----
  if (isWindPetalWeather(status.weather)) {
    const Lw = runtime.layers.worldLayer;
    Sp.petal -= dt;
    if (Sp.petal <= 0) {
      Sp.petal = rr2(0.26, 0.55) * (runtime.small ? 1.5 : 1) * (eco ? V137_ECO.pondRingMult : 1.7);
      for (let k = 0; k < 2; k++) {
        let placed = null;
        for (let attempt = 0; attempt < 4 && !placed; attempt++) {
          const px = rr2(-0.05, 0.92) * vw;
          const py = rr2(0.12, 0.72) * vh;
          if (hasClip && isPointInClipRects(px, py, C, 24)) continue;
          const wx = cam.x + (px - vw / 2) / s;
          const wy = cam.y + (py - vh / 2) / s;
          if (runtime.openZones.some((z) => wx >= z.x && wx <= z.x + z.w && wy >= z.y && wy <= z.y + z.h)) placed = { wx, wy };
        }
        if (!placed) continue;
        const kind = rand2();
        const tint = kind < 0.46 ? 0xffc3d6 : kind < 0.72 ? 0xfff0d4 : 0x9fd47a;
        const pp = spawnFrom(S.windPetals, {
          x: placed.wx, y: placed.wy, vx: rr2(26, 50), vy: rr2(5, 16), life: rr2(4.5, 7.5),
          size: rr2(15, 25), alpha: rr2(0.62, 0.92), sway: rr2(14, 30), swf: rr2(1.1, 2.2), ph: rand2() * 6.283,
          rot: rand2() * 6.283, vrot: rr2(-1.4, 1.4), tint
        });
        if (pp && pp.sp) pp.sp.tint = tint;
      }
    }
    const lws = Lw.c.scale ? (Lw.c.scale.x || 1) : 1;
    for (const p of S.windPetals) {
      if (!p.alive) continue;
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) { p.alive = false; p.sp.visible = false; p.sp.alpha = 0; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot = (p.rot || 0) + (p.vrot || 0) * dt;
      const mx = p.x + Math.sin(p.age * p.swf + p.ph) * p.sway;
      const my = p.y + Math.cos(p.age * p.swf * 0.62 + p.ph) * p.sway * 0.4;
      const sp = p.sp;
      if (hasClip) {
        const sc = layerPointToScreen(Lw, mx, my);
        if (isPointInClipRects(sc.x, sc.y, C, p.size * 0.5)) { sp.visible = false; clipSoft += 1; continue; }
      }
      const scx = Lw.c.x + mx * lws, scy = Lw.c.y + my * lws;
      if (scx < -90 || scx > vw + 90 || scy < -90 || scy > vh + 90) { sp.visible = false; p.alive = false; continue; }
      sp.visible = true;
      sp.x = mx; sp.y = my; sp.rotation = p.rot;
      const size = p.size * (0.86 + 0.14 * Math.sin(p.age * 2 + p.ph));
      sp.width = size; sp.height = size;
      const fade = k < 0.1 ? k / 0.1 : (k > 0.82 ? (1 - k) / 0.18 : 1);
      sp.alpha = Math.max(0, Math.min(0.9, p.alpha * fade * (0.78 + 0.22 * Math.sin(p.age * 3.1 + p.ph))));
    }
  } else {
    for (const p of S.windPetals) if (p.alive) { p.alive = false; p.sp.visible = false; p.sp.alpha = 0; }
  }

  // ---- world: 동적 이미터 (가마솥 김·반짝이 / 모닥불 연기·불똥 / 빗물 파문) ----
  // v137: 쾌적 모드(eco)에서는 보조 이미터(김·거품·불티·스파클)를 OFF
  const emitters = runtime.emittersOn && !eco;

  // 가마솥 김
  if (emitters && B.world !== undefined) {
    // v132 4) 가마솥 보랏빛 마법 김(보라 톤 소프트) + 표면에서 톡톡 터지는 마법 거품(링)
    Sp.magicSteam -= dt;
    if (Sp.magicSteam <= 0) {
      Sp.magicSteam = rr2(0.26, 0.44) * spawnMul;
      const e = PIXI_EMITTERS.cauldron;
      spawnFrom(S.magicSteam, {
        x: e.x + rr2(-26, 26), y: e.y + rr2(-12, 6),
        vx: rr2(-7, 7), vy: rr2(-30, -18), life: rr2(2.6, 4.4),
        size: rr2(27, 46), alpha: rr2(0.2, 0.32), sway: rr2(6, 16), swf: rr2(0.6, 1.3), ph: rand2() * 6.283, rot: rr2(-0.3, 0.3)
      });
    }
    Sp.magicBubble -= dt;
    if (Sp.magicBubble <= 0) {
      Sp.magicBubble = rr2(0.16, 0.34) * spawnMul;
      const e = PIXI_EMITTERS.cauldron;
      spawnFrom(S.magicBubbles, {
        x: e.x + rr2(-34, 34), y: e.y + rr2(-6, 10),
        vx: rr2(-4, 4), vy: rr2(-16, -5), life: rr2(0.5, 1.05),
        size: rr2(9, 21), alpha: rr2(0.52, 0.84), sway: 0, swf: 1, ph: rand2() * 6.283, rot: rand2() * 3.14
      });
    }
    // v132 4) 온천 족욕탕 피어오르는 수증기 (물 표면 FOOTBATH_WATER)
    Sp.onsenSteam -= dt;
    if (Sp.onsenSteam <= 0) {
      Sp.onsenSteam = rr2(0.36, 0.58) * spawnMul;
      spawnFrom(S.onsenSteam, {
        x: FOOTBATH_WATER.x + rr2(-26, 26), y: FOOTBATH_WATER.y + rr2(-8, 6),
        vx: rr2(-6, 6), vy: rr2(-28, -17), life: rr2(2.4, 4.0),
        size: rr2(18, 34), alpha: rr2(0.18, 0.3), sway: rr2(6, 14), swf: rr2(0.6, 1.3), ph: rand2() * 6.283, rot: rr2(-0.3, 0.3)
      });
    }
    Sp.steam -= dt;
    if (Sp.steam <= 0) {
      Sp.steam = rr2(0.24, 0.4) * spawnMul;
      const e = PIXI_EMITTERS.cauldron;
      const size = rr2(46, 72);
      spawnFrom(S.puffs, {
        x: e.x + rr2(-22, 22), y: e.y + rr2(-8, 8),
        vx: rr2(-9, 9), vy: rr2(-42, -26), life: rr2(3.2, 5.4),
        size, alpha: rr2(0.26, 0.42), sway: rr2(8, 20), swf: rr2(0.6, 1.4), ph: rand2() * 6.283, rot: rr2(-0.4, 0.4)
      });
    }
    Sp.spark -= dt;
    if (Sp.spark <= 0) {
      Sp.spark = rr2(0.42, 0.95) * spawnMul;
      const e = PIXI_EMITTERS.cauldron;
      spawnFrom(S.sparkles, {
        x: e.x + rr2(-70, 70), y: e.y + rr2(-90, 10),
        vx: rr2(-5, 5), vy: rr2(-22, -8), life: rr2(0.9, 1.8),
        size: rr2(13, 23), alpha: rr2(0.62, 0.95), sway: 0, swf: 1, ph: rand2() * 6.283, rot: rr2(-0.3, 0.3)
      });
    }
    // v129: 가마솥 마법 스파크 — 보라/금빛 가산 혼합 불티를 GPU ParticleContainer 풀로 상승
    Sp.magic -= dt;
    if (Sp.magic <= 0) {
      Sp.magic = rr2(0.1, 0.22) * spawnMul;
      const e = PIXI_EMITTERS.cauldron;
      emitMagicEmber(e.x + rr2(-30, 30), e.y + rr2(-14, 8), { kind: 'magic', count: 2 });
    }
    // 모닥불 연기·불똥 (캠핑장 해금 시에만)
    if (runtime.campfire) {
      Sp.smoke -= dt;
      if (Sp.smoke <= 0) {
        Sp.smoke = rr2(0.26, 0.44) * spawnMul;
        const e = PIXI_EMITTERS.campfire;
        spawnFrom(S.smoke, {
          x: e.x + rr2(-16, 16), y: e.y + rr2(-6, 6),
          vx: rr2(-10, 10), vy: rr2(-52, -34), life: rr2(2.6, 4.4),
          size: rr2(36, 60), alpha: rr2(0.18, 0.3), sway: rr2(8, 18), swf: rr2(0.7, 1.5), ph: rand2() * 6.283, rot: rr2(-0.4, 0.4)
        });
      }
      Sp.ember -= dt;
      if (Sp.ember <= 0) {
        Sp.ember = rr2(0.12, 0.3) * spawnMul;
        const e = PIXI_EMITTERS.campfire;
        spawnFrom(S.embers, {
          x: e.x + rr2(-16, 16), y: e.y + rr2(-6, 10),
          vx: rr2(-16, 16), vy: rr2(-110, -60), life: rr2(0.9, 2.0),
          size: rr2(5, 10), alpha: rr2(0.65, 0.95), sway: rr2(4, 12), swf: rr2(1, 2.2), ph: rand2() * 6.283, rot: 0
        });
        // v129: 모닥불 불티 — GPU ParticleContainer 풀(가산)로도 상승
        emitMagicEmber(e.x + rr2(-10, 10), e.y + rr2(-4, 8), { kind: 'fire', count: 2 });
      }
    }
  }

  // 빗물 파문 (열린 존·마을 지면에만)
  if (vis.rain > 0 && runtime.openZones.length) {
    Sp.ripple -= dt;
    const rate = (runtime.small ? 9 : 15) * (eco ? V137_ECO.rippleRateScale : 1);
    let guard = 0;
    while (Sp.ripple <= 0 && guard++ < 4) {
      Sp.ripple += 1 / rate;
      let placed = null;
      for (let attempt = 0; attempt < 5 && !placed; attempt++) {
        const sx = rr2(0.03, 0.97) * vw;
        const sy = rr2(0.3, 0.97) * vh;
        if (hasClip && isPointInClipRects(sx, sy, C)) continue; // v119: 실내 바닥엔 빗물 파문 금지
        const wx = cam.x + (sx - vw / 2) / s;
        const wy = cam.y + (sy - vh / 2) / s;
        if (runtime.openZones.some((z) => wx >= z.x && wx <= z.x + z.w && wy >= z.y && wy <= z.y + z.h)) {
          placed = { wx, wy };
        }
      }
      if (placed) {
        spawnFrom(S.ripples, {
          x: placed.wx, y: placed.wy, vx: 0, vy: 0, life: rr2(0.8, 1.35),
          size: rr2(34, 74), alpha: rr2(0.32, 0.5), sway: 0, swf: 1, ph: rand2() * 6.283, rot: rr2(0, 3.14)
        });
      }
    }
  }

  // 동적 풀 공통 갱신
  updatePool(S.puffs, dt, { rise: true, grow: 1.5 });
  updatePool(S.sparkles, dt, { grow: 0.35, twinkle: true });
  updatePool(S.smoke, dt, { rise: true, grow: 1.7 });
  updatePool(S.embers, dt, { grow: 0.5, twinkle: true });
  updatePool(S.ripples, dt, { grow: 0.92, fadeIn: false });
  updatePool(S.dust, dt, { grow: 1.35 });
  updatePool(S.bursts, dt, { grow: 0.2, twinkle: true });
  updatePool(S.pondRings, dt, { grow: 1.9 });
  updatePool(S.paws, dt, { grow: 0.08, fadeIn: false });
  updatePool(S.magicSteam, dt, { rise: true, grow: 1.55 });
  updatePool(S.onsenSteam, dt, { rise: true, grow: 1.7 });
  updatePool(S.magicBubbles, dt, { grow: 1.35 });

  // ---- v129: PixiJS v8 ParticleContainer 풀 갱신 (실내 클립 시 alpha 0) ----
  const gpu = runtime.gpu;
  if (gpu) {
    const Lp = runtime.layers.particleLayer;
    const psc = Lp.c.scale ? (Lp.c.scale.x || 1) : 1;
    const clipFn = hasClip ? (wx, wy, r) => isPointInClipRects(Lp.c.x + wx * psc, Lp.c.y + wy * psc, C, r, r) : null;
    try { if (gpu.glow) gpu.glow.update(dt, { isClipped: clipFn }); } catch { /* ignore */ }
    try { if (gpu.soft) gpu.soft.update(dt, { isClipped: clipFn }); } catch { /* ignore */ }
  }

  runtime.clip.hits = clipWeather;
  runtime.clip.softHits = clipSoft;
}

let _rand2 = makeRand(77118);
function rand2() { return _rand2(); }
function rr2(a, b) { return a + _rand2() * (b - a); }

function updatePool(pool, dt, opt) {
  for (const p of pool) {
    if (!p.alive) continue;
    p.age += dt;
    const k = p.age / p.life;
    if (k >= 1) {
      p.alive = false;
      p.sp.visible = false;
      p.sp.alpha = 0;
      continue;
    }
    p.x += (p.vx || 0) * dt;
    p.y += (p.vy || 0) * dt;
    const sp = p.sp;
    sp.visible = true;
    const amp = p.sway || 0;
    sp.x = p.x + (amp ? Math.sin(p.age * p.swf + p.ph) * amp : 0);
    sp.y = p.y;
    const size = p.size * (0.42 + (opt.grow || 1) * k);
    sp.width = size;
    sp.height = size * (p.aspect || 1);
    sp.rotation = (p.rot || 0) + (opt.rise ? k * 0.5 : 0);
    let fade;
    if (opt.fadeIn === false) {
      fade = Math.pow(1 - k, 1.35);
    } else {
      fade = k < 0.16 ? k / 0.16 : Math.pow((1 - k) / 0.84, 1.05);
    }
    let tw = 1;
    if (opt.twinkle) tw = 0.55 + 0.45 * Math.sin(p.age * 9 + p.ph);
    sp.alpha = Math.max(0, Math.min(1, p.alpha * fade * tw));
  }
}

// ===== 레이어 배치 =====
function layoutLayer(L, cam, vw, vh) {
  if (!L || !L.c) return;
  if (L.fixed) {
    L.c.scale.set(1);
    L.c.x = 0;
    L.c.y = 0;
    return;
  }
  L.c.scale.set(cam.scale * L.zoomK);
  L.c.x = vw / 2 - cam.x * cam.scale * L.panK;
  L.c.y = vh / 2 - cam.y * cam.scale * L.panK;
}

// v129: 5단 레이어 배치 — bgLayer(far/mid/near) · worldLayer · fxLayer(+fxNear) · particleLayer · weather
function layoutAllLayers(cam, vw, vh) {
  const L = runtime.layers;
  if (!L) return;
  layoutLayer(L.bgLayer, cam, vw, vh);
  layoutLayer(L.far, cam, vw, vh);
  layoutLayer(L.mid, cam, vw, vh);
  layoutLayer(L.near, cam, vw, vh);
  layoutLayer(L.worldLayer, cam, vw, vh);
  layoutLayer(L.fxLayer, cam, vw, vh);
  layoutLayer(L.particleLayer, cam, vw, vh);
  layoutLayer(L.weather, cam, vw, vh);
  // fxNear: fxLayer(월드 변환) 안에서 near 패럴랙스(0.45/0.96)가 화면상 그대로 보이도록 로컬 변환 환산
  if (L.fxNear && L.fxLayer && L.fxNear.c) {
    const tr = computeParallaxChildTransform(cam, vw, vh, PIXI_PARALLAX.near, 0.96, 1, 1);
    L.fxNear.c.scale.set(tr.scale);
    L.fxNear.c.x = tr.x;
    L.fxNear.c.y = tr.y;
  }
  if (runtime.bounds) {
    runtime.bounds.far = boundsOf(L.far, vw, vh);
    runtime.bounds.mid = boundsOf(L.mid, vw, vh);
    runtime.bounds.near = boundsOf(L.near, vw, vh);
  }
}

function boundsOf(L, vw, vh) {
  return layerBounds({ x: L.c.x, y: L.c.y, scale: L.c.scale.x || 1 }, vw, vh);
}

// v133: 적응형 해상도 — 0.5초 FPS 창이 낮으면(3회 연속 <26fps) 해상도를 0.17 씩 낮추고(최소 1.0),
// 오래 안정적으로 높으면(10회 연속 ≥50fps) 한 단계 되돌린다. 순수 계산은 computeAdaptiveResolution.
function adaptPixiResolution(fps) {
  if (!(fps > 0) || status.paused) return;
  // v137: 쾌적 모드(eco)는 해상도를 1 로 고정 — 적응형 조정을 하지 않는다
  if (runtime.quality === GFX_QUALITY_ECO) { runtime.adaptiveScale = 1; return; }
  const dev = runtime.device || { resolutionCap: PIXI_RESOLUTION_CAP_DEFAULT };
  const base = computePixiResolution(runtime.vw || 1, runtime.vh || 1, (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1, dev.resolutionCap);
  if (!(base > PIXI_ADAPTIVE_MIN_RES + 0.01)) { runtime.adaptiveScale = 1; return; }
  if (fps < PIXI_ADAPTIVE_LOW_FPS) { runtime.fpsLowStreak += 1; runtime.fpsHighStreak = 0; }
  else if (fps >= PIXI_ADAPTIVE_HIGH_FPS) { runtime.fpsHighStreak += 1; runtime.fpsLowStreak = 0; }
  else { runtime.fpsLowStreak = 0; runtime.fpsHighStreak = 0; }
  if (runtime.fpsLowStreak >= PIXI_ADAPTIVE_LOW_STREAK && runtime.adaptiveScale > 0.66) {
    runtime.adaptiveScale = Math.max(0.66, +(runtime.adaptiveScale - PIXI_ADAPTIVE_STEP).toFixed(2));
    runtime.fpsLowStreak = 0; runtime.fpsHighStreak = 0;
  } else if (runtime.fpsHighStreak >= PIXI_ADAPTIVE_HIGH_STREAK && runtime.adaptiveScale < 1) {
    runtime.adaptiveScale = Math.min(1, +(runtime.adaptiveScale + PIXI_ADAPTIVE_STEP).toFixed(2));
    runtime.fpsLowStreak = 0; runtime.fpsHighStreak = 0;
  }
}

// ===== 메인 틱 =====
function tick(ticker) {
  if (!runtime.app || runtime.contextLost || status.uiPaused) return;
  const dtMs = Math.min(100, Math.max(0, Number(ticker && ticker.deltaMS) || 16.7));
  // v129: 탭 복귀·컨텍스트 복구 직후 첫 프레임은 dt 0, 이후에도 상한 0.05s 로 스파이크 클램프
  let dt = Math.min(PIXI_MAX_FRAME_DT, dtMs / 1000);
  if (runtime.resumeGuard) { runtime.resumeGuard = false; dt = 0; }
  const nowMs = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const t = nowMs / 1000;

  runtime.fpsFrames += 1;
  runtime.fpsTime += dtMs;
  if (runtime.fpsTime >= 500) {
    status.fps = Math.round((runtime.fpsFrames * 1000) / runtime.fpsTime);
    runtime.fpsFrames = 0;
    runtime.fpsTime = 0;
    adaptPixiResolution(status.fps);
  }

  const vp = normalizeViewport(runtime.opts.getViewport());
  const resCap = (runtime.device && runtime.device.resolutionCap) || PIXI_RESOLUTION_CAP_DEFAULT;
  // v137: 쾌적 모드(eco)는 해상도 1 고정(필레이트 대폭 절감)
  const ecoOn = runtime.quality === GFX_QUALITY_ECO;
  const baseDpr = ecoOn ? V137_ECO.resolution
    : computePixiResolution(vp.vw, vp.vh, window.devicePixelRatio || 1, resCap);
  const dpr = ecoOn ? V137_ECO.resolution : computeAdaptiveResolution(baseDpr, runtime.adaptiveScale);
  if (vp.vw !== runtime.vw || vp.vh !== runtime.vh || dpr !== runtime.dpr) {
    runtime.vw = vp.vw;
    runtime.vh = vp.vh;
    runtime.dpr = dpr;
    try {
      runtime.app.renderer.resolution = dpr;
      runtime.app.renderer.resize(vp.vw, vp.vh);
    } catch { /* resize 실패는 다음 틱에 재시도 */ }
    if (runtime.canvas) {
      runtime.canvas.style.width = vp.vw + 'px';
      runtime.canvas.style.height = vp.vh + 'px';
    }
  }
  const vw = runtime.vw, vh = runtime.vh;

  const cam = runtime.opts.camera || { x: 0, y: 0, scale: 1 };
  layoutAllLayers(cam, vw, vh);

  let fx = null;
  try { fx = getWeatherFxState(new Date()); } catch { /* ignore */ }
  const w = resolvePixiWeather(fx);
  const mood = (fx && fx.mood) || 'day';
  if (w !== status.weather) {
    readScene();
    applyWeather(w, fx);
  } else if (mood !== runtime.mood) {
    applyWeather(w, fx);
  }

  refreshClipRects(vw, vh, cam);
  updateEffects(dt, t, cam, vw, vh);
  clipStatus.clippedWeather = runtime.clip.hits;
  clipStatus.clippedSoft = runtime.clip.softHits;

  runtime.countTimer -= dtMs;
  if (runtime.countTimer <= 0) {
    runtime.countTimer = 180;
    status.particleCount = computeParticleCount();
  }

  // v119: 같은 ticker 의 dt 로 외부 모듈(고양이 절차적 모션 등)을 60fps 구동
  if (tickListeners.size) {
    for (const fn of tickListeners) {
      try { fn(dtMs, t); } catch { /* 개별 콜백 오류는 격리 */ }
    }
  }
}

// ===== 초기화 · 폴백 =====
function applyFallback(reason) {
  status.active = false;
  status.backend = 'fallback';
  status.weather = 'off';
  status.particleCount = 0;
  status.fps = 0;
  runtime.reason = reason;
  clearClipStatus();
  try { if (typeof document !== 'undefined') document.documentElement.classList.remove(PIXI_ACTIVE_CLASS); } catch { /* ignore */ }
  if (runtime.canvas) runtime.canvas.style.display = 'none';
  try { if (runtime.app && runtime.app.ticker) runtime.app.ticker.stop(); } catch { /* ignore */ }
  try { if (typeof console !== 'undefined') console.info('[nyangPixi] DOM fallback:', reason); } catch { /* ignore */ }
}

function isWebGLAvailable() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return false;
    try {
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    } catch { /* ignore */ }
    return true;
  } catch { return false; }
}

function loadPixiScript() {
  if (typeof window !== 'undefined' && window.PIXI && typeof window.PIXI.Application === 'function') return Promise.resolve();
  if (runtime.scriptPromise) return runtime.scriptPromise;
  runtime.scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-pixi-vendor="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('pixi script error')), { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = PIXI_VENDOR_SRC;
    s.async = true;
    s.dataset.pixiVendor = '1';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('pixi script load failed'));
    document.head.appendChild(s);
  });
  return runtime.scriptPromise;
}

function enterContextLost() {
  if (runtime.contextLost) return;
  runtime.contextLost = true;
  status.active = false;
  status.backend = 'fallback';
  status.paused = true;
  status.fps = 0;
  status.particleCount = 0;
  clearClipStatus();
  try { document.documentElement.classList.remove(PIXI_ACTIVE_CLASS); } catch { /* ignore */ }
  try { if (runtime.app && runtime.app.ticker) runtime.app.ticker.stop(); } catch { /* ignore */ }
  if (runtime.canvas) runtime.canvas.style.display = 'none';
  try { if (typeof console !== 'undefined') console.info('[nyangPixi] WebGL context lost — DOM weather fallback'); } catch { /* ignore */ }
}

function onContextRestored() {
  if (!runtime.contextLost || !runtime.app) return;
  runtime.contextLost = false;
  if (runtime.canvas) runtime.canvas.style.display = 'block';
  try { document.documentElement.classList.add(PIXI_ACTIVE_CLASS); } catch { /* ignore */ }
  status.active = true;
  status.backend = 'webgl';
  status.paused = !!(typeof document !== 'undefined' && document.hidden);
  runtime.lastTs = performance.now();
  runtime.resumeGuard = true;
  refreshClipRects(runtime.vw, runtime.vh, runtime.opts && runtime.opts.camera, true);
  applyTickerRunState();
}

// v137: 티커 구동 여부 한 곳에서 결정 — 탭 숨김(paused) 또는 모달·기능 시트 열림(uiPaused) 이면 정지
function applyTickerRunState() {
  if (status.backend !== 'webgl' || !runtime.app || runtime.contextLost) return;
  const shouldRun = !status.paused && !status.uiPaused;
  try {
    if (shouldRun) { runtime.app.ticker.start(); }
    else { runtime.app.ticker.stop(); }
  } catch { /* ignore */ }
  if (!shouldRun) {
    status.fps = 0;
    runtime.fpsFrames = 0;
    runtime.fpsTime = 0;
  }
}

// v137: 모달(#modalRoot)·기능 시트(#overlayRoot)가 열려 있는 동안 배경 Pixi 렌더 일시정지 — 닫으면 즉시 재개
export function setPixiUiPaused(paused) {
  const next = !!paused;
  if (status.uiPaused === next) return status.uiPaused;
  status.uiPaused = next;
  if (status.backend !== 'webgl' || !runtime.app || runtime.contextLost) return status.uiPaused;
  if (next) {
    applyTickerRunState();
  } else {
    // 닫히면 끊김 없는 첫 프레임을 위해 dt 스파이크 가드
    runtime.resumeGuard = true;
    applyTickerRunState();
  }
  return status.uiPaused;
}

export function isPixiUiPaused() { return !!status.uiPaused; }
export function getPixiQuality() { return runtime.quality || 'high'; }

// v137: 그래픽 품질 즉시 전환 — 'eco' 면 해상도 1 고정·보조 이펙트 OFF, 'high' 면 원래대로
export function setPixiQuality(quality) {
  const q = normalizeGfxQuality(quality);
  if (runtime.quality === q) return q;
  runtime.quality = q;
  if (q === GFX_QUALITY_ECO) runtime.adaptiveScale = 1;
  // 해상도·가시 그룹을 다음 틱에 즉시 다시 계산하도록 강제
  runtime.dpr = 0;
  runtime.resumeGuard = true;
  if (runtime.app && status.backend === 'webgl' && !runtime.contextLost && status.active) {
    let fx = null;
    try { fx = getWeatherFxState(new Date()); } catch { /* ignore */ }
    applyWeather(resolvePixiWeather(fx), fx);
  }
  return q;
}

function setPaused(paused) {
  const next = !!paused;
  if (status.backend !== 'webgl' || !runtime.app || runtime.contextLost) {
    status.paused = next;
    return;
  }
  if (next === status.paused) return;
  status.paused = next;
  if (next) {
    applyTickerRunState();
  } else {
    // v129: 탭 복귀 첫 프레임 dt 스파이크 방지
    runtime.resumeGuard = true;
    runtime.fpsFrames = 0;
    runtime.fpsTime = 0;
    // v137: 모달·기능 시트가 열려 있으면(uiPaused) 탭이 보여도 재개하지 않는다
    applyTickerRunState();
  }
}

async function startPixiApp(PIXI) {
  const opts = runtime.opts;
  const { vw, vh } = normalizeViewport(opts.getViewport());
  // v122: iOS/Safari 는 resolution 상한 1.5 (데스크톱·안드로이드 2 유지)
  runtime.device = readPixiDevice();
  runtime.adaptiveScale = 1;
  runtime.fpsLowStreak = 0;
  runtime.fpsHighStreak = 0;
  runtime.dpr = 0; // v133: 첫 tick 에서 resolution 을 확실히 적용
  // v137: 저장된 그래픽 품질 복원 — 쾌적 모드면 첫 프레임부터 해상도 1 고정
  runtime.quality = normalizeGfxQuality(getGfxQuality());
  const dpr = runtime.quality === GFX_QUALITY_ECO
    ? V137_ECO.resolution
    : computePixiResolution(vw, vh, window.devicePixelRatio || 1, runtime.device.resolutionCap);

  const app = new PIXI.Application();
  await app.init({
    width: vw,
    height: vh,
    backgroundAlpha: 0,
    antialias: false,
    autoDensity: false,
    resolution: dpr,
    preference: 'webgl',
    powerPreference: 'default',
    preserveDrawingBuffer: false,
    hello: false
  });

  runtime.PIXI = PIXI;
  runtime.app = app;
  runtime.vw = vw;
  runtime.vh = vh;
  runtime.dpr = dpr;

  const canvas = app.canvas;
  runtime.canvas = canvas;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.pixiEngine = 'webgl';
  canvas.style.display = 'block';
  canvas.style.pointerEvents = 'none';
  canvas.style.touchAction = 'none';
  canvas.style.width = vw + 'px';
  canvas.style.height = vh + 'px';

  app.stage.eventMode = 'none';
  buildScene(PIXI, app, vw, vh);
  readScene();

  // 컨텍스트 로스트 → DOM/CSS 폴백, 복구되면 재개
  runtime.handlers.contextLost = (ev) => {
    try { if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); } catch { /* ignore */ }
    enterContextLost();
  };
  runtime.handlers.contextRestored = () => onContextRestored();
  canvas.addEventListener('webglcontextlost', runtime.handlers.contextLost, false);
  canvas.addEventListener('webglcontextrestored', runtime.handlers.contextRestored, false);

  // 탭 비활성 시 티커 일시정지 (배터리·발열 절약)
  runtime.handlers.visibility = () => setPaused(!!document.hidden);
  document.addEventListener('visibilitychange', runtime.handlers.visibility);
  status.paused = !!document.hidden;

  status.active = true;
  status.backend = 'webgl';
  try { document.documentElement.classList.add(PIXI_ACTIVE_CLASS); } catch { /* ignore */ }
  // v122: 방 DOM·크기/위치 변경을 감지하는 클립 rect 캐시 옵저버
  setupClipObservers();

  // 첫 날씨 상태 즉시 반영
  let fx = null;
  try { fx = getWeatherFxState(new Date()); } catch { /* ignore */ }
  runtime.countTimer = 0;
  app.ticker.add(tick);
  // v137: 탭 숨김(paused)·모달/기능 시트 열림(uiPaused) 둘 다 아니면 티커 시작
  applyTickerRunState();
  // v137: 쾌적 모드↔고화질 즉시 전환 리스너 (설정 토글 → perfQuality.setGfxQuality → 이 이벤트)
  if (!runtime.handlers.quality) {
    runtime.handlers.quality = (ev) => {
      const q = ev && ev.detail && ev.detail.quality ? ev.detail.quality : getGfxQuality();
      setPixiQuality(q);
    };
    window.addEventListener(GFX_QUALITY_CHANGE_EVENT, runtime.handlers.quality);
  }
  attachPixiWorld();
  // 첫 프레임 전에 레이어 배치·날씨 반영 (v129: 5단 레이어 + fxNear 포함)
  const cam = opts.camera || { x: 0, y: 0, scale: 1 };
  runtime.bounds.world = {};
  layoutAllLayers(cam, vw, vh);
  applyWeather(resolvePixiWeather(fx), fx);
  syncClipObservers();
  refreshClipRects(vw, vh, cam, true);
}

export function initPixiWorld(options = {}) {
  publishStatusGetter();
  if (runtime.started) return runtime.started;
  runtime.opts = {
    camera: options.camera || null,
    getViewport: typeof options.getViewport === 'function' ? options.getViewport : defaultViewport,
    getScene: typeof options.getScene === 'function' ? options.getScene : (() => null)
  };
  runtime.started = (async () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      applyFallback('no-dom');
      return false;
    }
    let reduced = false;
    try { reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { /* ignore */ }
    if (!canStartPixi({ reducedMotion: reduced, hasPixi: true, hasWebGL: true })) {
      applyFallback('reduced-motion');
      return false;
    }
    try {
      await loadPixiScript();
    } catch {
      applyFallback('script-load-failed');
      return false;
    }
    const PIXI = window.PIXI;
    if (!PIXI || typeof PIXI.Application !== 'function') {
      applyFallback('pixi-missing');
      return false;
    }
    if (!isWebGLAvailable()) {
      applyFallback('no-webgl');
      return false;
    }
    try {
      await startPixiApp(PIXI);
      return !!status.active;
    } catch {
      applyFallback('init-failed');
      return false;
    }
  })();
  return runtime.started;
}

// renderWorld() 로 #worldViewport 가 다시 그려질 때마다 캔버스를 새 마운트로 옮긴다 (WebGL 컨텍스트 유지)
export function attachPixiWorld(root) {
  if (!runtime.canvas) return false;
  const scope = root && typeof root.querySelector === 'function' ? root : (typeof document !== 'undefined' ? document : null);
  const mount = (scope && scope.querySelector('#' + PIXI_MOUNT_ID)) || (typeof document !== 'undefined' ? document.getElementById(PIXI_MOUNT_ID) : null);
  if (!mount) return false;
  if (runtime.canvas.parentNode !== mount) mount.appendChild(runtime.canvas);
  // v119: renderWorld 로 방 DOM 이 새로 그려졌으므로 실내 제외 사각형을 즉시 갱신
  // v122: 새 DOM 에 맞춰 옵저버 대상을 다시 연결하고 리비전을 올린 뒤 한 번만 다시 읽는다
  invalidateClipRects();
  syncClipObservers();
  try { refreshClipRects(runtime.vw, runtime.vh, runtime.opts && runtime.opts.camera, true); } catch { /* ignore */ }
  return true;
}

// 존 해금 등으로 열린 존이 바뀌면 이미터(모닥불 등) 대상을 갱신
export function refreshPixiScene() {
  readScene();
  invalidateClipRects();
  try { refreshClipRects(runtime.vw, runtime.vh, runtime.opts && runtime.opts.camera, true); } catch { /* ignore */ }
  return runtime.openZones.map((z) => z.id);
}

export function destroyPixiWorld() {
  const app = runtime.app;
  teardownClipObservers();
  try { if (app && app.ticker) app.ticker.stop(); } catch { /* ignore */ }
  const canvas = runtime.canvas;
  if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
  if (canvas && runtime.handlers.contextLost) canvas.removeEventListener('webglcontextlost', runtime.handlers.contextLost);
  if (canvas && runtime.handlers.contextRestored) canvas.removeEventListener('webglcontextrestored', runtime.handlers.contextRestored);
  try { if (typeof document !== 'undefined' && runtime.handlers.visibility) document.removeEventListener('visibilitychange', runtime.handlers.visibility); } catch { /* ignore */ }
  try { if (typeof window !== 'undefined' && runtime.handlers.quality) window.removeEventListener(GFX_QUALITY_CHANGE_EVENT, runtime.handlers.quality); } catch { /* ignore */ }
  runtime.handlers.quality = null;
  try { if (app) app.ticker.remove(tick); } catch { /* ignore */ }
  // v129: GPU 파티클 풀과 캔버스 기반 텍스처까지 정리(누수 방지)
  try { if (runtime.gpu) { if (runtime.gpu.glow) runtime.gpu.glow.destroy(); if (runtime.gpu.soft) runtime.gpu.soft.destroy(); } } catch { /* ignore */ }
  runtime.gpu = { glow: null, soft: null };
  try {
    if (runtime.tex) {
      for (const k of Object.keys(runtime.tex)) {
        const t = runtime.tex[k];
        if (t && typeof t.destroy === 'function') t.destroy(true);
      }
    }
  } catch { /* ignore */ }
  runtime.tex = null;
  try { if (app) app.destroy(true, { children: true, texture: false }); } catch { /* ignore */ }
  runtime.app = null;
  runtime.canvas = null;
  runtime.layers = null;
  runtime.groups = null;
  runtime.scene = null;
  runtime.started = null;
  runtime.contextLost = false;
  runtime.resumeGuard = false;
  status.active = false;
  status.backend = 'fallback';
  status.weather = 'off';
  status.particleCount = 0;
  status.fps = 0;
  status.paused = false;
  status.uiPaused = false;
  clearClipStatus();
  try { if (typeof document !== 'undefined') document.documentElement.classList.remove(PIXI_ACTIVE_CLASS); } catch { /* ignore */ }
}
