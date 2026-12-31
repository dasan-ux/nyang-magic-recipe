// 냥이네 마법의 레시피 - 맵 확장 존 시스템 (v97: 4방향 존을 마을 쪽으로 280px 겹쳐 배치, 전체 4840x3220)
// 마을(1800x1260)을 중앙에 두고 실험실=동쪽, 캠핑장=서쪽, 노래방=북쪽, 게임존=남쪽에 배치한다.
// v97: 존이 마을과 가장자리에서 280px 겹쳐 들어와 빈 모서리(북서·북동·남서·남동)를 크게 줄였다.
// 겹친 구간에서는 마을 지형이 부드럽게 페더링되어 존 배경 위로 녹아내린다.
// 이 모듈은 DOM에 의존하지 않는 순수 데이터·로직만 담아 node:test로 단위 테스트할 수 있다.
// 아트·이름·문구는 모두 이 프로젝트를 위해 새로 만든 오리지널이다. 존 배경은 assets/zones/*.webp 수채화 이미지.

export const ZONE_WORLD_HEIGHT = 1260;
export const VILLAGE_WIDTH = 1800;
export const ZONE_WIDTH = 1800; // v92: 마을(1800x1260)과 같은 크기
export const ZONE_HEIGHT = 1260;
// v97: 사방의 존이 마을 쪽으로 겹쳐 들어오는 폭. 존의 콘텐츠(안내판·시설·마스코트)는 겹친 안쪽을 비워 둔다.
export const ZONE_OVERLAP = 280;
// 마을의 월드 좌표 오프셋 (서쪽·북쪽 존이 들어갈 자리에서 겹침만큼 당긴다)
export const VILLAGE_X = ZONE_WIDTH - ZONE_OVERLAP;        // 1520
export const VILLAGE_Y = ZONE_HEIGHT - ZONE_OVERLAP;       // 980
export const TOTAL_WORLD_WIDTH = VILLAGE_X + VILLAGE_WIDTH + VILLAGE_X;      // 4840
export const TOTAL_WORLD_HEIGHT = VILLAGE_Y + ZONE_WORLD_HEIGHT + VILLAGE_Y;  // 3220
// v98: 월드 캔버스의 논리 좌표(4840x3220)는 그대로 두고, 바깥 래퍼(.world-scale)가 이 비율로 합성한다.
// 실제로 GPU에 올라가는 월드 레이어 크기가 가로·세로 모두 4096px 이하가 되어 모바일 GPU 타일 한계를 넘지 않는다.
export const WORLD_RENDER_SCALE = 0.84;
export const WORLD_RENDER_WIDTH = TOTAL_WORLD_WIDTH * WORLD_RENDER_SCALE;    // 4065.6 (≤ 4096)
export const WORLD_RENDER_HEIGHT = TOTAL_WORLD_HEIGHT * WORLD_RENDER_SCALE;  // 2704.8 (≤ 4096)
// 다음 잠긴 존을 카메라가 미리 보여줄 수 있는 폭(px) — 안개 너머 해금 카드가 보이는 정도
export const ZONE_PREVIEW_WIDTH = 560;
// v125: '고양이와 스프' 감성 — 월드 전체(4840x3220)를 덮는 하나의 연속 풍경 배경.
// 마을·4개 존은 유기적 알파로 이 위에 녹아들어, 전체보기에서도 '네모난 섬'이나 직선 테두리가 보이지 않는다.
// 실제 파일은 2420x1610(0.5배) RGBA WebP — 알파 채널에 노이즈 유기 페더를 구워 월드 바깥과 뷰포트 하늘·초원으로 부드럽게 이어진다.
export const WORLD_BACKDROP = {
  img: 'assets/world/world-backdrop.webp',
  width: TOTAL_WORLD_WIDTH,
  height: TOTAL_WORLD_HEIGHT
};
// v97: 북서·북동·남서·남동의 빈 모서리(안개 숲 타일) 영역. 각 타일은 VILLAGE_X x VILLAGE_Y 크기다.
// v124: 네 모서리가 미러 복제가 아닌 저마다 다른 수채화 풍경 타일을 가진다(각 1280x854 RGBA WebP, 알파 페더 베이크).
// v125: 화면에는 더 이상 개별 타일을 그리지 않고 WORLD_BACKDROP 이 모서리 풍경까지 한 그림으로 담는다.
//       (좌표·해금 판정 호환용으로 정의는 남겨 둔다)
export const WORLD_CORNERS = [
  { id: 'nw', x: 0, y: 0, width: VILLAGE_X, height: VILLAGE_Y, img: 'assets/world/corner-nw.webp' },
  { id: 'ne', x: TOTAL_WORLD_WIDTH - VILLAGE_X, y: 0, width: VILLAGE_X, height: VILLAGE_Y, img: 'assets/world/corner-ne.webp' },
  { id: 'sw', x: 0, y: TOTAL_WORLD_HEIGHT - VILLAGE_Y, width: VILLAGE_X, height: VILLAGE_Y, img: 'assets/world/corner-sw.webp' },
  { id: 'se', x: TOTAL_WORLD_WIDTH - VILLAGE_X, y: TOTAL_WORLD_HEIGHT - VILLAGE_Y, width: VILLAGE_X, height: VILLAGE_Y, img: 'assets/world/corner-se.webp' }
];
// v97: 카메라 중심이 빈 모서리(활성 존 밖)에 들어가지 않도록 활성 존 영역의 합집합으로 당긴다.
// (존들은 서로 겹치거나 맞닿아 있어 합집합이 이어진 십자 모양이 되고, 빈 모서리만 잘린다)

// 존 정의: x/width는 월드 좌표. 시설 슬롯 3개(각 기본/고급 2종 택1), 꾸미기 슬롯 2개(벽/바닥).
// 해금 비용은 기존 재화(젤리+별) 재사용. 층 해금(study 별90 / terrace 별240)과
// 후반 고양이 수익(마리당 최대 22/s + 가구 CPS)을 감안해 단계마다 약 2.5~3배씩 올렸다.
export const ZONES = [
  {
    id: 'village',
    name: '냥이 마을',
    shortName: '마을',
    icon: '🏡',
    desc: '셰어하우스와 가마솥 광장이 있는 우리 마을',
    x: VILLAGE_X,
    y: VILLAGE_Y,
    width: VILLAGE_WIDTH,
    height: ZONE_WORLD_HEIGHT,
    dir: 'center',
    unlockCost: { jelly: 0, stars: 0 },
    theme: { sky: '#BEE3F8', ground: '#96C976', deep: '#5EA457', accent: '#E08B52' },
    mascot: null,
    facilities: [],
    decor: []
  },
  {
    id: 'lab',
    name: '반짝 실험실',
    shortName: '실험실',
    icon: '🧪',
    desc: '보글보글 실험으로 새 레시피 힌트를 찾는 연구 존',
    x: VILLAGE_X + VILLAGE_WIDTH - ZONE_OVERLAP,
    y: VILLAGE_Y,
    width: ZONE_WIDTH,
    height: ZONE_HEIGHT,
    dir: 'east',
    tabIcon: 'assets/zones/icons/flask.webp',
    unlockCost: { jelly: 2000, stars: 12 },
    theme: { sky: '#D9F2EE', ground: '#BFE3D8', deep: '#3E8E7E', accent: '#2BB3A3' },
    bg: 'assets/zones/zone-lab.webp',
    mascot: { name: '비커', img: 'assets/zones/cats/cat-lab.webp', body: '#F4FBF8', fur: '#BFE8DC', stripe: '#7FC8B8', accent: '#2BB3A3', mark: '🧪' },
    mascotLane: { x1: 500, x2: 1160, y1: 965, y2: 1015 },
    facilities: [
      {
        id: 'flask', name: '실험 플라스크', icon: '🧪', img: 'assets/zones/icons/flask.webp',
        place: { x: 880, y: 1055, w: 150 },
        options: [
          { id: 'lab_flask_basic', name: '보글 플라스크', icon: '🧪', img: 'assets/zones/icons/flask.webp', art: 'assets/zones/icons/flask.webp', costJelly: 1500, jellyPerSec: 1.6, desc: '가끔 반짝이는 거품이 올라와요' },
          { id: 'lab_flask_pro', name: '무지개 플라스크', icon: '⚗️', img: 'assets/zones/icons/rainbow-flask.webp', art: 'assets/zones/icons/rainbow-flask.webp', costJelly: 5200, jellyPerSec: 4.6, desc: '거품 색이 일곱 가지로 변해요' }
        ]
      },
      {
        id: 'herb', name: '허브 온실', icon: '🌿', img: 'assets/zones/icons/herb-pot.webp',
        place: { x: 1320, y: 1005, w: 175 },
        options: [
          { id: 'lab_herb_basic', name: '캣닢 화분 선반', icon: '🌿', img: 'assets/zones/icons/herb-pot.webp', art: 'assets/zones/icons/herb-pot.webp', costJelly: 2200, jellyPerSec: 2.2, desc: '싱그러운 캣닢 향이 솔솔' },
          { id: 'lab_herb_pro', name: '달빛 허브 온실', icon: '🪴', img: 'assets/zones/icons/moon-flower.webp', art: 'assets/zones/icons/moon-flower.webp', costJelly: 7400, jellyPerSec: 6.2, desc: '밤에만 피는 꽃이 있어요' }
        ]
      },
      {
        id: 'machine', name: '연구 기기', icon: '🔬', img: 'assets/zones/icons/microscope.webp',
        place: { x: 1480, y: 1015, w: 170 },
        options: [
          { id: 'lab_machine_basic', name: '돋보기 현미경', icon: '🔬', img: 'assets/zones/icons/microscope.webp', art: 'assets/zones/icons/microscope.webp', costJelly: 3200, jellyPerSec: 3.0, desc: '젤리 결정 구조를 관찰해요' },
          { id: 'lab_machine_pro', name: '젤리 분석기', icon: '🧬', img: 'assets/zones/icons/crystal-ball.webp', art: 'assets/zones/items/lab_machine_pro.webp', costJelly: 9800, jellyPerSec: 8.4, desc: '맛의 비밀을 수치로 보여줘요' }
        ]
      }
    ],
    decor: [
      {
        id: 'wall', kind: 'wall', name: '벽 장식', icon: '🖼️',
        place: { x: 912, y: 722, w: 158, anchor: 'center' },
        options: [
          { id: 'lab_wall_basic', name: '원소표 포스터', icon: '🧾', img: 'assets/zones/icons/crystal-ball.webp', art: 'assets/zones/items/lab_wall_basic.webp', costStars: 12, jellyPerSec: 0.3 },
          { id: 'lab_wall_pro', name: '빛나는 분자 모형', icon: '✨', img: 'assets/zones/icons/rainbow-flask.webp', art: 'assets/zones/items/lab_wall_pro.webp', costStars: 30, jellyPerSec: 0.8 }
        ]
      },
      {
        id: 'floor', kind: 'floor', name: '바닥 장식', icon: '🧶',
        place: { x: 570, y: 1040, w: 400, anchor: 'center', z: 2 },
        options: [
          { id: 'lab_floor_basic', name: '민트 체크 러그', icon: '🟩', img: 'assets/zones/icons/herb-pot.webp', art: 'assets/zones/items/lab_floor_basic.webp', costJelly: 900, jellyPerSec: 0.2 },
          { id: 'lab_floor_pro', name: '거품 무늬 카펫', icon: '🫧', img: 'assets/zones/icons/moon-flower.webp', art: 'assets/zones/items/lab_floor_pro.webp', artScale: 0.84, costJelly: 2600, jellyPerSec: 0.6 }
        ]
      }
    ]
  },
  {
    id: 'tent',
    name: '모닥불 캠핑장',
    shortName: '캠핑장',
    icon: '🏕️',
    desc: '텐트와 모닥불 곁에서 쉬어 가는 힐링 존',
    x: 0,
    y: VILLAGE_Y,
    width: ZONE_WIDTH,
    height: ZONE_HEIGHT,
    dir: 'west',
    tabIcon: 'assets/zones/icons/campfire.webp',
    unlockCost: { jelly: 8000, stars: 30 },
    theme: { sky: '#FDEBD2', ground: '#A9C98A', deep: '#6B8F4E', accent: '#E8833A' },
    bg: 'assets/zones/zone-camp.webp',
    mascot: { name: '모닥이', img: 'assets/zones/cats/cat-camp.webp', body: '#FFF1DE', fur: '#F2B879', stripe: '#D97F35', accent: '#E8833A', mark: '🔥' },
    // v107: 모닥불(자리 x=930, 바닥 y=1030 · z=1030) 앞·옆 반원 자리로 산책로를 옮긴다 —
    //       모닥이의 발 y(≥1040)가 모닥불 z(1030)보다 항상 커서 불꽃·돌링에 가려지지 않는다.
    mascotLane: { x1: 600, x2: 1230, y1: 1040, y2: 1096 },
    facilities: [
      {
        id: 'tent', name: '캠핑 텐트', icon: '⛺', img: 'assets/zones/icons/tent.webp',
        place: { x: 640, y: 905, w: 320 },
        options: [
          { id: 'tent_tent_basic', name: '포근한 삼각 텐트', icon: '⛺', img: 'assets/zones/icons/tent.webp', art: 'assets/zones/icons/tent.webp', costJelly: 5200, jellyPerSec: 4.4, desc: '낮잠 자기에 딱 좋은 그늘' },
          { id: 'tent_tent_pro', name: '별빛 돔 텐트', icon: '🏕️', img: 'assets/zones/icons/tent.webp', art: 'assets/zones/items/tent_tent_pro.webp', costJelly: 16500, jellyPerSec: 12.0, desc: '천장에서 별이 보여요' }
        ]
      },
      {
        id: 'fire', name: '모닥불 자리', icon: '🔥', img: 'assets/zones/icons/campfire.webp',
        place: { x: 930, y: 1030, w: 195 },
        options: [
          { id: 'tent_fire_basic', name: '돌 모닥불', icon: '🔥', img: 'assets/zones/icons/campfire.webp', art: 'assets/zones/icons/campfire.webp', costJelly: 6800, jellyPerSec: 5.6, desc: '마시멜로 굽기 좋은 불꽃' },
          { id: 'tent_fire_pro', name: '무지개 캠프파이어', icon: '🌈', img: 'assets/zones/icons/campfire.webp', art: 'assets/zones/items/tent_fire_pro.webp', costJelly: 21000, jellyPerSec: 15.2, desc: '불꽃 색이 노래에 맞춰 변해요' }
        ]
      },
      {
        id: 'hammock', name: '쉼터', icon: '🌳', img: 'assets/zones/icons/hammock.webp',
        place: { x: 385, y: 810, w: 300 },
        options: [
          { id: 'tent_hammock_basic', name: '나무 해먹', icon: '🌳', img: 'assets/zones/icons/hammock.webp', art: 'assets/zones/icons/hammock.webp', costJelly: 8600, jellyPerSec: 7.0, desc: '바람에 살랑살랑 흔들려요' },
          { id: 'tent_hammock_pro', name: '구름 해먹 그네', icon: '☁️', img: 'assets/zones/icons/hammock.webp', art: 'assets/zones/items/tent_hammock_pro.webp', costJelly: 27000, jellyPerSec: 19.0, desc: '구름 위에 누운 기분이에요' }
        ]
      }
    ],
    decor: [
      {
        id: 'wall', kind: 'wall', name: '벽 장식', icon: '🏮',
        place: { x: 945, y: 540, w: 900, anchor: 'center' },
        options: [
          { id: 'tent_wall_basic', name: '종이 랜턴 줄', icon: '🏮', img: 'assets/zones/icons/string-lights.webp', art: 'assets/zones/items/tent_wall_basic.webp', costStars: 24, jellyPerSec: 0.7 },
          { id: 'tent_wall_pro', name: '반딧불 유리병 가랜드', icon: '🫙', img: 'assets/zones/icons/string-lights.webp', art: 'assets/zones/items/tent_wall_pro.webp', costStars: 55, jellyPerSec: 1.6 }
        ]
      },
      {
        id: 'floor', kind: 'floor', name: '바닥 장식', icon: '🪵',
        place: { x: 1210, y: 1010, w: 380, anchor: 'center', z: 2 },
        options: [
          { id: 'tent_floor_basic', name: '통나무 의자 세트', icon: '🪵', img: 'assets/zones/icons/signpost.webp', art: 'assets/zones/items/tent_floor_basic.webp', costJelly: 3400, jellyPerSec: 0.5 },
          { id: 'tent_floor_pro', name: '체크 피크닉 매트', icon: '🧺', img: 'assets/zones/icons/hammock.webp', art: 'assets/zones/items/tent_floor_pro.webp', costJelly: 9200, jellyPerSec: 1.3 }
        ]
      }
    ]
  },
  {
    id: 'karaoke',
    name: '냥냥 노래방',
    shortName: '노래방',
    icon: '🎤',
    desc: '마이크 잡고 신나게 노래하는 무대 존',
    x: VILLAGE_X,
    y: 0,
    width: ZONE_WIDTH,
    height: ZONE_HEIGHT,
    dir: 'north',
    tabIcon: 'assets/zones/icons/mic.webp',
    unlockCost: { jelly: 25000, stars: 70 },
    theme: { sky: '#F3E2F7', ground: '#D9B8E6', deep: '#8E5EA8', accent: '#E05A9C' },
    bg: 'assets/zones/zone-karaoke.webp',
    mascot: { name: '에코', img: 'assets/zones/cats/cat-karaoke.webp', body: '#FFF0F7', fur: '#F4B8D4', stripe: '#DE7FAE', accent: '#E05A9C', mark: '🎤' },
    // v126: 노래방 모바일 프레이밍(간판을 배너 아래에 두고 확대)에서도 에코가 하단 독 위로 보이도록
    //       무대 데크 앞쪽(로컬 y 840~890)에서 산책한다. zBase -90으로 무대 소품(z 890) 앞에 선다.
    mascotLane: { x1: 560, x2: 1220, y1: 836, y2: 884 },
    facilities: [
      {
        id: 'stage', name: '노래 무대', icon: '🎤', img: 'assets/zones/icons/mic.webp',
        place: { x: 665, y: 890, w: 250 },
        options: [
          { id: 'karaoke_stage_basic', name: '작은 원형 무대', icon: '🎤', img: 'assets/zones/icons/mic.webp', art: 'assets/zones/items/karaoke_stage_basic.webp', costJelly: 15000, jellyPerSec: 11.0, desc: '마이크 하나면 준비 완료' },
          { id: 'karaoke_stage_pro', name: '미러볼 콘서트 무대', icon: '🪩', img: 'assets/zones/icons/disco-ball.webp', art: 'assets/zones/icons/disco-ball.webp', place: { x: 890, y: 478, w: 160, anchor: 'center', z: 700 }, costJelly: 46000, jellyPerSec: 30.0, desc: '조명이 박자에 맞춰 반짝여요' }
        ]
      },
      {
        id: 'speaker', name: '음향 기기', icon: '🔊', img: 'assets/zones/icons/speaker.webp',
        place: { x: 1405, y: 965, w: 195 },
        options: [
          { id: 'karaoke_speaker_basic', name: '둥둥 스피커', icon: '🔊', img: 'assets/zones/icons/speaker.webp', art: 'assets/zones/icons/speaker.webp', costJelly: 19000, jellyPerSec: 14.0, desc: '저음이 발바닥까지 울려요' },
          { id: 'karaoke_speaker_pro', name: '서라운드 사운드 타워', icon: '🎛️', img: 'assets/zones/icons/speaker.webp', art: 'assets/zones/items/karaoke_speaker_pro.webp', costJelly: 58000, jellyPerSec: 38.0, desc: '마을 끝까지 노랫소리가 퍼져요' }
        ]
      },
      {
        // v134: y 1010 → 960 — 겹침(980~) 밖으로 (부스 아래 30px이 마을 상단 페더로 비치지 않게)
        id: 'booth', name: '녹음 부스', icon: '🎧', img: 'assets/zones/icons/disco-ball.webp',
        place: { x: 350, y: 960, w: 225 },
        options: [
          { id: 'karaoke_booth_basic', name: '헤드폰 부스', icon: '🎧', img: 'assets/zones/icons/mic.webp', art: 'assets/zones/items/karaoke_booth_basic.webp', costJelly: 24000, jellyPerSec: 17.5, desc: '내 노래를 바로 들어볼 수 있어요' },
          { id: 'karaoke_booth_pro', name: '골든 레코드 부스', icon: '💿', img: 'assets/zones/icons/disco-ball.webp', art: 'assets/zones/items/karaoke_booth_pro.webp', costJelly: 72000, jellyPerSec: 47.0, desc: '명곡 앨범이 탄생하는 곳' }
        ]
      }
    ],
    decor: [
      {
        id: 'wall', kind: 'wall', name: '벽 장식', icon: '🎵',
        place: { x: 895, y: 650, w: 250, anchor: 'center' },
        options: [
          { id: 'karaoke_wall_basic', name: '음표 네온사인', icon: '🎵', img: 'assets/zones/icons/disco-ball.webp', art: 'assets/zones/items/karaoke_wall_basic.webp', costStars: 45, jellyPerSec: 1.5 },
          { id: 'karaoke_wall_pro', name: '무지개 오선지 벽화', icon: '🌈', img: 'assets/zones/icons/mic.webp', art: 'assets/zones/items/karaoke_wall_pro.webp', artScale: 1.28, costStars: 95, jellyPerSec: 3.4 }
        ]
      },
      {
        // v134: y 1012 → 795 — 무대 데크 위로 올렸다. 예전 좌표는 북쪽 존↔마을 280px 겹침(980~1260) 안이라
        //       마을 위 지붕 너머 하늘(마을 배경 상단 페더)에 3×3 파스텔 LED 타일이 둥둥 떠 보였다
        id: 'floor', kind: 'floor', name: '바닥 장식', icon: '💃',
        place: { x: 895, y: 795, w: 220, anchor: 'center', z: 2 },
        options: [
          { id: 'karaoke_floor_basic', name: '반짝 댄스 플로어', icon: '✨', img: 'assets/zones/icons/speaker.webp', art: 'assets/zones/items/karaoke_floor_basic.webp', costJelly: 9800, jellyPerSec: 1.1 },
          { id: 'karaoke_floor_pro', name: '무지개 LED 타일', icon: '🟪', img: 'assets/zones/icons/disco-ball.webp', art: 'assets/zones/items/karaoke_floor_pro.webp', artScale: 0.92, costJelly: 26000, jellyPerSec: 2.8 }
        ]
      }
    ]
  },
  {
    id: 'arcade',
    name: '레트로 게임존',
    shortName: '게임존',
    icon: '🕹️',
    desc: '반짝이는 게임기가 줄지어 선 오락 존',
    x: VILLAGE_X,
    y: VILLAGE_Y + ZONE_WORLD_HEIGHT - ZONE_OVERLAP,
    width: ZONE_WIDTH,
    height: ZONE_HEIGHT,
    dir: 'south',
    tabIcon: 'assets/zones/icons/arcade-cabinet.webp',
    unlockCost: { jelly: 70000, stars: 140 },
    theme: { sky: '#DCE9FB', ground: '#A9BEE0', deep: '#4A5E9E', accent: '#F2B134' },
    bg: 'assets/zones/zone-arcade.webp',
    mascot: { name: '픽셀', img: 'assets/zones/cats/cat-arcade.webp', body: '#EEF3FE', fur: '#B9C9EC', stripe: '#7E97D4', accent: '#4A5E9E', mark: '🕹️' },
    mascotLane: { x1: 980, x2: 1430, y1: 900, y2: 1005 },
    facilities: [
      {
        id: 'cabinet', name: '게임기', icon: '🕹️', img: 'assets/zones/icons/arcade-cabinet.webp',
        place: { x: 350, y: 1035, w: 215 },
        options: [
          { id: 'arcade_cabinet_basic', name: '레트로 오락기', icon: '🕹️', img: 'assets/zones/icons/arcade-cabinet.webp', art: 'assets/zones/icons/arcade-cabinet.webp', costJelly: 40000, jellyPerSec: 28.0, desc: '동전 넣는 소리가 경쾌해요' },
          { id: 'arcade_cabinet_pro', name: '네온 아케이드 캐비닛', icon: '👾', img: 'assets/zones/icons/arcade-cabinet.webp', art: 'assets/zones/items/arcade_cabinet_pro.webp', costJelly: 120000, jellyPerSec: 76.0, desc: '화면 속 모험이 살아 움직여요' }
        ]
      },
      {
        id: 'claw', name: '뽑기 기계', icon: '🧸', img: 'assets/zones/icons/claw-machine.webp',
        place: { x: 590, y: 1030, w: 215 },
        options: [
          { id: 'arcade_claw_basic', name: '인형 뽑기 기계', icon: '🧸', img: 'assets/zones/icons/claw-machine.webp', art: 'assets/zones/icons/claw-machine.webp', costJelly: 50000, jellyPerSec: 35.0, desc: '젤리 인형이 가득 들어 있어요' },
          { id: 'arcade_claw_pro', name: '황금 집게 크레인', icon: '🏗️', img: 'assets/zones/icons/claw-machine.webp', art: 'assets/zones/items/arcade_claw_pro.webp', costJelly: 150000, jellyPerSec: 95.0, desc: '집게 힘이 남달라요' }
        ]
      },
      {
        id: 'racing', name: '레이싱 코너', icon: '🏎️', img: 'assets/zones/icons/star-neon.webp',
        place: { x: 850, y: 1040, w: 250 },
        options: [
          { id: 'arcade_racing_basic', name: '미니 레이싱 시트', icon: '🏎️', img: 'assets/zones/icons/star-neon.webp', art: 'assets/zones/items/arcade_racing_basic.webp', costJelly: 62000, jellyPerSec: 43.0, desc: '핸들을 돌리면 의자가 기울어요' },
          { id: 'arcade_racing_pro', name: 'VR 레이싱 캡슐', icon: '🥽', img: 'assets/zones/icons/paw-neon.webp', art: 'assets/zones/items/arcade_racing_pro.webp', costJelly: 185000, jellyPerSec: 118.0, desc: '구름 위를 달리는 기분이에요' }
        ]
      }
    ],
    decor: [
      {
        id: 'wall', kind: 'wall', name: '벽 장식', icon: '👾',
        place: { x: 470, y: 640, w: 240, anchor: 'center' },
        options: [
          { id: 'arcade_wall_basic', name: '픽셀 아트 액자', icon: '🖼️', img: 'assets/zones/icons/star-neon.webp', art: 'assets/zones/items/arcade_wall_basic.webp', costStars: 80, jellyPerSec: 3.2 },
          { id: 'arcade_wall_pro', name: '홀로그램 랭킹 보드', icon: '🏆', img: 'assets/zones/icons/paw-neon.webp', art: 'assets/zones/items/arcade_wall_pro.webp', costStars: 160, jellyPerSec: 7.0 }
        ]
      },
      {
        id: 'floor', kind: 'floor', name: '바닥 장식', icon: '🟦',
        place: { x: 1120, y: 1020, w: 360, anchor: 'center', z: 2 },
        options: [
          { id: 'arcade_floor_basic', name: '격자 네온 카펫', icon: '🟦', img: 'assets/zones/icons/string-lights.webp', art: 'assets/zones/items/arcade_floor_basic.webp', costJelly: 26000, jellyPerSec: 2.4 },
          { id: 'arcade_floor_pro', name: '우주 무늬 러그', icon: '🌌', img: 'assets/zones/icons/signpost.webp', art: 'assets/zones/items/arcade_floor_pro.webp', artScale: 0.76, costJelly: 68000, jellyPerSec: 6.0 }
        ]
      }
    ]
  }
];

export const ZONE_IDS = ZONES.map(z => z.id);

export function getZoneById(zoneId) {
  return ZONES.find(z => z.id === zoneId) || null;
}

export function getZoneIndex(zoneId) {
  return ZONES.findIndex(z => z.id === zoneId);
}

export function isZoneUnlocked(state, zoneId) {
  if (zoneId === 'village') return true;
  const unlocked = Array.isArray(state?.unlockedZones) ? state.unlockedZones : ['village'];
  return unlocked.includes(zoneId);
}

// 순서상 다음에 열 수 있는 잠긴 존 (없으면 null)
export function getNextLockedZone(state) {
  for (const zone of ZONES) {
    if (!isZoneUnlocked(state, zone.id)) return zone;
  }
  return null;
}

// 해금 가능 여부 판정: { ok, reason: 'ok'|'unknown'|'already'|'order'|'cost', missingJelly, missingStars, prevZoneId }
export function canUnlockZone(state, zoneId) {
  const zone = getZoneById(zoneId);
  if (!zone) return { ok: false, reason: 'unknown', missingJelly: 0, missingStars: 0, prevZoneId: null };
  if (isZoneUnlocked(state, zoneId)) {
    return { ok: false, reason: 'already', missingJelly: 0, missingStars: 0, prevZoneId: null };
  }
  const idx = getZoneIndex(zoneId);
  const prev = idx > 0 ? ZONES[idx - 1] : null;
  if (prev && !isZoneUnlocked(state, prev.id)) {
    return { ok: false, reason: 'order', missingJelly: 0, missingStars: 0, prevZoneId: prev.id };
  }
  const missingJelly = Math.max(0, zone.unlockCost.jelly - Math.floor(state?.jelly || 0));
  const missingStars = Math.max(0, zone.unlockCost.stars - Math.floor(state?.stars || 0));
  if (missingJelly > 0 || missingStars > 0) {
    return { ok: false, reason: 'cost', missingJelly, missingStars, prevZoneId: prev?.id || null };
  }
  return { ok: true, reason: 'ok', missingJelly: 0, missingStars: 0, prevZoneId: prev?.id || null };
}

export function getZoneRect(zone) {
  return { minX: zone.x, minY: zone.y, maxX: zone.x + zone.width, maxY: zone.y + zone.height };
}

// 다음 잠긴 존 중 마을과 맞닿은 쪽에서 미리보기 폭만큼만 카메라가 들어갈 수 있는 영역.
// v97: 존이 마을과 ZONE_OVERLAP만큼 겹치므로, 보이는 경계(겹침 바깥)에서부터 미리보기 폭을 센다.
export function getZonePreviewRect(zone) {
  const r = getZoneRect(zone);
  const p = ZONE_PREVIEW_WIDTH;
  if (zone.dir === 'east') { const minX = r.minX + ZONE_OVERLAP; return { ...r, minX, maxX: minX + p }; }
  if (zone.dir === 'west') { const maxX = r.maxX - ZONE_OVERLAP; return { ...r, minX: maxX - p, maxX }; }
  if (zone.dir === 'north') { const maxY = r.maxY - ZONE_OVERLAP; return { ...r, minY: maxY - p, maxY }; }
  if (zone.dir === 'south') { const minY = r.minY + ZONE_OVERLAP; return { ...r, minX: r.minX, maxY: minY + p, minY }; }
  return r;
}

// v97: 카메라 중심을 '지금 보이는 존 영역(오픈 존 + 다음 잠긴 존 미리보기)' 합집합 안으로 제한한다.
// 빈 모서리(북서·북동·남서·남동)에는 카메라 중심이 들어가지 못하므로, 안개 숲이 화면 한가운데 크게 드러나지 않는다.
// 합집합을 이루는 사각형들은 서로 겹치거나 맞닿아 있어(인셋을 주지 않아) 사이에 빈틈이 생기지 않는다.
export function clampCameraCenterToZones(x, y, state) {
  const rects = [];
  const next = getNextLockedZone(state);
  for (const zone of ZONES) {
    let r = null;
    if (isZoneUnlocked(state, zone.id)) r = getZoneRect(zone);
    else if (next && zone.id === next.id) r = getZonePreviewRect(zone);
    if (r) rects.push(r);
  }
  if (!rects.length) return { x, y };
  let best = null;
  let bestDist = Infinity;
  for (const r of rects) {
    const cx = Math.max(r.minX, Math.min(r.maxX, x));
    const cy = Math.max(r.minY, Math.min(r.maxY, y));
    const d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
    if (d === 0) return { x, y };   // 이미 활성 존 안
    if (d < bestDist) { bestDist = d; best = { x: cx, y: cy }; }
  }
  return best || { x, y };
}

// 카메라 이동 가능 영역: 마을 + 오픈된 존 + 다음 잠긴 존 미리보기의 합집합 경계
// (v97: 실제 카메라 중심은 clampCameraCenterToZones로 빈 모서리 진입만 추가로 막는다)
export function getCameraBounds(state) {
  let bounds = getZoneRect(ZONES[0]);
  const next = getNextLockedZone(state);
  for (const zone of ZONES) {
    let r = null;
    if (isZoneUnlocked(state, zone.id)) r = getZoneRect(zone);
    else if (next && zone.id === next.id) r = getZonePreviewRect(zone);
    if (!r) continue;
    bounds = {
      minX: Math.min(bounds.minX, r.minX), minY: Math.min(bounds.minY, r.minY),
      maxX: Math.max(bounds.maxX, r.maxX), maxY: Math.max(bounds.maxY, r.maxY)
    };
  }
  return bounds;
}

// (구 API 호환) 카메라 영역의 가로 폭
export function getCameraWorldWidth(state) {
  const b = getCameraBounds(state);
  return b.maxX - b.minX;
}

export function findZoneFacilityOption(zoneId, slotId, itemId) {
  const zone = getZoneById(zoneId);
  const slot = zone?.facilities.find(s => s.id === slotId);
  return slot?.options.find(o => o.id === itemId) || null;
}

export function findZoneDecorOption(zoneId, slotId, itemId) {
  const zone = getZoneById(zoneId);
  const slot = zone?.decor.find(s => s.id === slotId);
  return slot?.options.find(o => o.id === itemId) || null;
}

// 존 시설·꾸미기에서 오는 초당 젤리 합계 (열린 존의 장착 아이템만)
export function getZoneIncomePerSec(state) {
  let total = 0;
  for (const zone of ZONES) {
    if (zone.id === 'village' || !isZoneUnlocked(state, zone.id)) continue;
    const items = state?.zoneItems?.[zone.id] || {};
    for (const slot of zone.facilities) {
      const opt = slot.options.find(o => o.id === items[slot.id]);
      if (opt) total += opt.jellyPerSec;
    }
    const decor = state?.zoneDecor?.[zone.id] || {};
    for (const slot of zone.decor) {
      const opt = slot.options.find(o => o.id === decor[slot.id]);
      if (opt) total += opt.jellyPerSec;
    }
  }
  return Number(total.toFixed(1));
}

// v93: 존을 열어야만 만날 수 있는 신규 고양이 (존별 1마리, 마스코트와 별개 수집 고양이)
export const ZONE_CAT_IDS = { lab: 'podo', tent: 'soli', karaoke: 'melo', arcade: 'soda' };

// 열린 존의 신규 고양이를 가족으로 맞이한다. 이미 보유 중이면 건드리지 않는다.
// 반환: 이번에 새로 맞이한 고양이 id 목록
export function grantUnlockedZoneCats(state) {
  if (!state || typeof state !== 'object') return [];
  if (!Array.isArray(state.ownedCats)) state.ownedCats = [];
  if (!state.catExp || typeof state.catExp !== 'object') state.catExp = {};
  if (!state.catCostumes || typeof state.catCostumes !== 'object') state.catCostumes = {};
  if (!state.catCare || typeof state.catCare !== 'object') state.catCare = {};
  if (!state.catZones || typeof state.catZones !== 'object') state.catZones = {};
  const granted = [];
  if (Object.keys(ZONE_CAT_IDS).some(z => isZoneUnlocked(state, z))) {
    if (!Array.isArray(state.unlockedFloors)) state.unlockedFloors = ['kitchen'];
    if (!state.unlockedFloors.includes('lounge')) state.unlockedFloors.push('lounge');
  }
  for (const [zoneId, catId] of Object.entries(ZONE_CAT_IDS)) {
    if (!isZoneUnlocked(state, zoneId)) continue;
    if (!state.ownedCats.includes(catId)) {
      state.ownedCats.push(catId);
      granted.push(catId);
    }
    if (typeof state.catExp[catId] !== 'number') state.catExp[catId] = 0;
    if (!state.catCostumes[catId]) state.catCostumes[catId] = 'none';
    if (!state.catCare[catId]) state.catCare[catId] = { lastFedAt: Date.now(), lastPetAt: Date.now() };
    if (!state.catZones[catId]) state.catZones[catId] = zoneId;
  }
  return granted;
}

// v106: 통합 자유 산책 — 고양이는 더 이상 존별로 따로 배치되지 않고,
// 중앙 마을 + 지금 열린 모든 존을 하나의 산책 구역으로 자유롭게 오간다.
// (기존 저장 데이터의 catZones는 지우지 않고 그대로 보존·정제만 한다)
export function getRoamZoneIds(state) {
  const ids = ['village'];
  for (const zone of ZONES) {
    if (zone.id !== 'village' && isZoneUnlocked(state, zone.id)) ids.push(zone.id);
  }
  return ids;
}

export function getRoamAreaCount(state) {
  return getRoamZoneIds(state).length;
}

// v106: 마을 네 모서리(십자·ㄱ자 교차점)의 .seam-mist를 유지할지 판정한다.
// 모서리에 맞닿은 두 존이 모두 열렸으면 그 교차점은 내부 경계이므로 안개를 걷고,
// 두 존 중 하나라도 잠겨 있으면(월드 바깥 모서리로 이어지는 자리) 안개를 유지한다.
export const SEAM_CORNER_ZONES = {
  nw: ['tent', 'karaoke'], ne: ['lab', 'karaoke'], sw: ['tent', 'arcade'], se: ['lab', 'arcade']
};
export function getSeamMistCorners(state) {
  const out = [];
  for (const [id, adj] of Object.entries(SEAM_CORNER_ZONES)) {
    if (!adj.every(zid => isZoneUnlocked(state, zid))) out.push(id);
  }
  return out;
}

// (v84~v105 호환 API) 배치 지정이 있고 그 존이 열려 있으면 해당 존, 아니면 마을.
// v106부터는 산책 위치 제한에 쓰지 않고, 예전 저장 데이터 호환용으로만 남겨 둔다.
export function getCatZoneId(state, catId) {
  const zoneId = state?.catZones?.[catId];
  if (zoneId && zoneId !== 'village' && getZoneById(zoneId) && isZoneUnlocked(state, zoneId)) {
    return zoneId;
  }
  return 'village';
}

export function createDefaultZoneState() {
  return {
    unlockedZones: ['village'],
    zoneItems: {},
    zoneDecor: {},
    zoneOwnedItems: {},
    zoneOwnedDecor: {},
    catZones: {}
  };
}

// 세이브에서 읽은 존 데이터 정제 (화이트리스트). validCatIds(Set)가 주어지면 고양이 배치도 검증한다.
// - unlockedZones: 마을 항상 포함, 순서가 끊긴 뒤쪽 존은 버린다(순서 해금 규칙 유지)
// - zoneItems/zoneDecor/owned: 열린 존의 유효 슬롯·아이템만, 장착 아이템은 보유 목록에도 포함
// - catZones: 유효 고양이 + 열린 존(마을 제외)만
export function sanitizeZoneState(raw, validCatIds = null) {
  const out = createDefaultZoneState();
  if (!raw || typeof raw !== 'object') return out;

  const rawUnlocked = new Set(Array.isArray(raw.unlockedZones) ? raw.unlockedZones : []);
  const unlocked = ['village'];
  for (let i = 1; i < ZONES.length; i++) {
    if (!rawUnlocked.has(ZONES[i].id)) break;
    unlocked.push(ZONES[i].id);
  }
  out.unlockedZones = unlocked;
  const unlockedSet = new Set(unlocked);

  const sanitizeSlots = (rawMap, slotsOf) => {
    const result = {};
    if (!rawMap || typeof rawMap !== 'object') return result;
    for (const zone of ZONES) {
      if (zone.id === 'village' || !unlockedSet.has(zone.id)) continue;
      const src = rawMap[zone.id];
      if (!src || typeof src !== 'object') continue;
      const slots = {};
      for (const slot of slotsOf(zone)) {
        if (slot.options.some(o => o.id === src[slot.id])) slots[slot.id] = src[slot.id];
      }
      if (Object.keys(slots).length) result[zone.id] = slots;
    }
    return result;
  };

  out.zoneItems = sanitizeSlots(raw.zoneItems, z => z.facilities);
  out.zoneDecor = sanitizeSlots(raw.zoneDecor, z => z.decor);

  const sanitizeOwned = (rawMap, slotsOf, equippedMap) => {
    const result = {};
    for (const zone of ZONES) {
      if (zone.id === 'village' || !unlockedSet.has(zone.id)) continue;
      const validIds = new Set(slotsOf(zone).flatMap(s => s.options.map(o => o.id)));
      const owned = new Set();
      const src = rawMap && typeof rawMap === 'object' ? rawMap[zone.id] : null;
      if (Array.isArray(src)) {
        for (const id of src) if (validIds.has(id)) owned.add(id);
      }
      for (const itemId of Object.values(equippedMap[zone.id] || {})) owned.add(itemId);
      if (owned.size) result[zone.id] = [...owned];
    }
    return result;
  };

  out.zoneOwnedItems = sanitizeOwned(raw.zoneOwnedItems, z => z.facilities, out.zoneItems);
  out.zoneOwnedDecor = sanitizeOwned(raw.zoneOwnedDecor, z => z.decor, out.zoneDecor);

  if (raw.catZones && typeof raw.catZones === 'object') {
    for (const [catId, zoneId] of Object.entries(raw.catZones)) {
      if (validCatIds && !validCatIds.has(catId)) continue;
      if (typeof zoneId !== 'string' || zoneId === 'village') continue;
      if (!unlockedSet.has(zoneId)) continue;
      out.catZones[catId] = zoneId;
    }
  }
  return out;
}
