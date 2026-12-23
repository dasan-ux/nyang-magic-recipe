// 냥이네 마법의 레시피 - 매일 바뀌는 정통 일러스트 틀린그림 찾기 (시계·액자·전구·화분·찻잔·쿠션·창밖·책·고양이 디테일!)

import { getTodayKey, createRng } from './hiddenStages.js';

function shuffleWithRng(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const CAT_POOL = [
  { img: './assets/cats/mochi.webp', name: '모찌' },
  { img: './assets/cats/oreo.webp', name: '오레오' },
  { img: './assets/cats/kong.webp', name: '콩이' },
  { img: './assets/cats/cloud.webp', name: '구름이' },
  { img: './assets/cats/latte.webp', name: '라떼' },
  { img: './assets/cats/snow.webp', name: '눈송이' },
  { img: './assets/cats/bori.webp', name: '보리' },
  { img: './assets/cats/peach.webp', name: '복숭아' }
];

// 각 배경의 실제 건축 구조(벽면·창밖·선반·테이블·러그·전구)에 자연스럽게 붙는 정통 환경 슬롯!
const DIFF_SCENES = [
  {
    sceneId: 'diff_kitchen_day',
    title: '햇살 부엌의 비밀',
    bgImg: './assets/bg/kitchen.jpg',
    icon: '🕰️',
    themeColor: '#FFE8D8',
    catSlots: [
      { x: 102, y: 174, size: 52 },
      { x: 274, y: 174, size: 52 }
    ],
    features: [
      { id: 'f_clock', type: 'clock', x: 76, y: 60, s: 0.85, label: '벽시계 바늘 시간', p: { h0: 60, m0: 0, h1: 210, m1: 145 } },
      { id: 'f_frame', type: 'frame', x: 302, y: 58, s: 0.82, label: '벽 액자 속 그림', p: { m0: 'heart', m1: 'star' } },
      { id: 'f_bulb', type: 'bulb', x: 186, y: 36, s: 0.85, label: '천장 전구 불빛', p: { c0: '#FFF08A', c1: '#FFA8C4', turnOff: true } },
      { id: 'f_sky', type: 'skybird', x: 162, y: 84, s: 0.82, label: '창밖 파랑새 방향', p: { mode: 'flip', c0: '#A8D8FF', c1: '#A8D8FF' } },
      { id: 'f_pot', type: 'flowerpot', x: 226, y: 106, s: 0.78, label: '창틀 화분 꽃 색깔', p: { c0: '#FF94AE', c1: '#FFE066' } },
      { id: 'f_mug', type: 'mug', x: 286, y: 124, s: 0.80, label: '찻잔 손잡이 방향', p: { mode: 'flip', c0: '#FFD4E0' } },
      { id: 'f_jar', type: 'jar', x: 344, y: 82, s: 0.82, label: '선반 유리병 뚜껑', p: { c0: '#FF8FA3', c1: '#76C494', fill: '#FFE08A' } },
      { id: 'f_candle', type: 'candle_prop', x: 138, y: 108, s: 0.82, label: '창가 촛불 불꽃', p: {} },
      { id: 'f_cushion', type: 'cushion', x: 194, y: 190, s: 0.84, label: '러그 쿠션 무늬', p: { mode: 'mark', c0: '#FFE4EC' } },
      { id: 'f_books', type: 'books', x: 334, y: 164, s: 0.78, label: '책 더미 맨 위 색깔', p: { c0: '#9CC8EB', c1: '#F6A8BE' } },
      { id: 'f_crit1', type: 'critter', x: 46, y: 130, s: 0.65, label: '캣타워 옆 작은 소품', p: { key: 'ladybug', showOnTop: true } },
      { id: 'f_crit2', type: 'critter', x: 256, y: 34, s: 0.65, label: '다락 위 숨은 소품', p: { key: 'paperplane', showOnTop: false } },
      { id: 'f_crit3', type: 'critter', x: 52, y: 188, s: 0.68, label: '바닥 위 털실 뭉치', p: { key: 'yarn', showOnTop: true } }
    ]
  },
  {
    sceneId: 'diff_kitchen_sunset',
    title: '노을빛 다락방 오후',
    bgImg: './assets/bg/kitchen_sunset.jpg',
    icon: '🕯️',
    themeColor: '#FFE2E0',
    catSlots: [
      { x: 104, y: 174, size: 52 },
      { x: 266, y: 174, size: 52 }
    ],
    features: [
      { id: 'f_clock', type: 'clock', x: 84, y: 62, s: 0.84, label: '벽시계 시간 변화', p: { h0: 30, m0: 120, h1: 180, m1: 260 } },
      { id: 'f_frame', type: 'frame', x: 298, y: 58, s: 0.80, label: '액자 속 달·발바닥', p: { m0: 'moon', m1: 'paw' } },
      { id: 'f_bulb', type: 'bulb', x: 204, y: 34, s: 0.85, label: '다락 조명 색깔', p: { c0: '#FFF08A', c1: '#A8E4FF' } },
      { id: 'f_sky', type: 'skybird', x: 214, y: 82, s: 0.80, label: '창밖 작은 새', p: { mode: 'vanish', c0: '#FFE48A' } },
      { id: 'f_pot', type: 'flowerpot', x: 140, y: 108, s: 0.78, label: '창틀 화분 꽃송이 수', p: { mode: 'count', c0: '#FFA0B8', c1: '#FFA0B8' } },
      { id: 'f_mug', type: 'mug', x: 290, y: 126, s: 0.80, label: '따뜻한 찻잔 김', p: { mode: 'steam', c0: '#D8F2E2' } },
      { id: 'f_jar', type: 'jar', x: 346, y: 84, s: 0.80, label: '양념병 뚜껑 색', p: { c0: '#9CC8F0', c1: '#FF9EB5', fill: '#FFB8C8' } },
      { id: 'f_candle', type: 'candle_prop', x: 230, y: 108, s: 0.80, label: '창틀 양초 불꽃', p: {} },
      { id: 'f_cushion', type: 'cushion', x: 188, y: 192, s: 0.84, label: '러그 쿠션 색깔', p: { mode: 'color', c0: '#FFE2CC', c1: '#D8ECFF' } },
      { id: 'f_books', type: 'books', x: 336, y: 168, s: 0.78, label: '요리책 색깔 변화', p: { c0: '#FFE08A', c1: '#B8A8F0' } },
      { id: 'f_crit1', type: 'critter', x: 46, y: 128, s: 0.65, label: '캣타워 위 나비', p: { key: 'butterfly', showOnTop: false } },
      { id: 'f_crit2', type: 'critter', x: 254, y: 36, s: 0.66, label: '다락방 비밀 편지', p: { key: 'letter', showOnTop: true } },
      { id: 'f_crit3', type: 'critter', x: 52, y: 190, s: 0.65, label: '구석 생선 뼈다귀', p: { key: 'fishbone', showOnTop: false } }
    ]
  },
  {
    sceneId: 'diff_study_rain',
    title: '비 오는 날의 서재',
    bgImg: './assets/bg/study_rain.jpg',
    icon: '🖼️',
    themeColor: '#DCEEFF',
    catSlots: [
      { x: 126, y: 176, size: 52 },
      { x: 274, y: 176, size: 52 }
    ],
    features: [
      { id: 'f_clock', type: 'clock', x: 172, y: 44, s: 0.84, label: '서재 벽시계 시간', p: { h0: 120, m0: 30, h1: 280, m1: 190 } },
      { id: 'f_frame', type: 'frame', x: 128, y: 112, s: 0.78, label: '책장 액자 그림', p: { m0: 'star', m1: 'heart' } },
      { id: 'f_bulb', type: 'bulb', x: 338, y: 46, s: 0.82, label: '창가 꼬마 전구', p: { c0: '#FFF090', c1: '#FFB8D4', turnOff: true } },
      { id: 'f_sky', type: 'skybird', x: 266, y: 74, s: 0.82, label: '창밖 노랑새 방향', p: { mode: 'flip', c0: '#FFE47A', c1: '#FFE47A' } },
      { id: 'f_pot', type: 'flowerpot', x: 194, y: 110, s: 0.78, label: '낮은 책장 화분 꽃', p: { c0: '#A8D8FF', c1: '#FF9EB5' } },
      { id: 'f_mug', type: 'mug', x: 344, y: 124, s: 0.78, label: '책상 찻잔 색깔', p: { mode: 'color', c0: '#FFE0EB', c1: '#A8E2C2' } },
      { id: 'f_jar', type: 'jar', x: 56, y: 98, s: 0.78, label: '책장 유리병 뚜껑', p: { c0: '#FFE07A', c1: '#B898F0', fill: '#C8F0D2' } },
      { id: 'f_candle', type: 'candle_prop', x: 298, y: 122, s: 0.78, label: '책상 양초 불꽃', p: {} },
      { id: 'f_cushion', type: 'cushion', x: 204, y: 192, s: 0.84, label: '러그 쿠션 자수', p: { mode: 'swap', c0: '#E8E0FA' } },
      { id: 'f_books', type: 'books', x: 58, y: 146, s: 0.78, label: '책장 아래 책 색깔', p: { c0: '#FFAEBE', c1: '#9CD4B4' } },
      { id: 'f_crit1', type: 'critter', x: 56, y: 54, s: 0.65, label: '책장 위 황금 열쇠', p: { key: 'key', showOnTop: true } },
      { id: 'f_crit2', type: 'critter', x: 336, y: 190, s: 0.65, label: '쿠션 옆 종이비행기', p: { key: 'paperplane', showOnTop: false } },
      { id: 'f_crit3', type: 'critter', x: 200, y: 152, s: 0.64, label: '책장 칸 작은 종', p: { key: 'bell', showOnTop: true } }
    ]
  },
  {
    sceneId: 'diff_study_night',
    title: '달빛 도서관의 밤',
    bgImg: './assets/bg/study_night.jpg',
    icon: '🌙',
    themeColor: '#E8E0F8',
    catSlots: [
      { x: 128, y: 176, size: 52 },
      { x: 270, y: 178, size: 52 }
    ],
    features: [
      { id: 'f_clock', type: 'clock', x: 174, y: 46, s: 0.84, label: '밤 서재 시계 바늘', p: { h0: 0, m0: 90, h1: 150, m1: 240 } },
      { id: 'f_frame', type: 'frame', x: 132, y: 114, s: 0.78, label: '벽 액자 문양', p: { m0: 'moon', m1: 'star' } },
      { id: 'f_bulb', type: 'bulb', x: 336, y: 48, s: 0.84, label: '무드 전구 불빛', p: { c0: '#FFE97D', c1: '#C4B0FF' } },
      { id: 'f_sky', type: 'skybird', x: 268, y: 72, s: 0.80, label: '창밖 밤새 유무', p: { mode: 'vanish', c0: '#E2E8FF' } },
      { id: 'f_pot', type: 'flowerpot', x: 196, y: 110, s: 0.78, label: '화분 꽃송이 개수', p: { mode: 'count', c0: '#FFE08A', c1: '#FFE08A' } },
      { id: 'f_mug', type: 'mug', x: 344, y: 124, s: 0.78, label: '야식 찻잔 손잡이', p: { mode: 'flip', c0: '#D8C8F8' } },
      { id: 'f_jar', type: 'jar', x: 58, y: 100, s: 0.78, label: '포션 병 뚜껑 색', p: { c0: '#8CE0B4', c1: '#FF98B0', fill: '#D5B8FF' } },
      { id: 'f_candle', type: 'candle_prop', x: 300, y: 122, s: 0.78, label: '독서 촛불 불꽃', p: {} },
      { id: 'f_cushion', type: 'cushion', x: 204, y: 192, s: 0.84, label: '방석 별 자수 유무', p: { mode: 'mark', c0: '#FFF0CE' } },
      { id: 'f_books', type: 'books', x: 60, y: 148, s: 0.78, label: '마법책 색깔 변화', p: { c0: '#A8C8F4', c1: '#FFB8A0' } },
      { id: 'f_crit1', type: 'critter', x: 54, y: 56, s: 0.66, label: '책장 꼭대기 수정', p: { key: 'gem', showOnTop: false } },
      { id: 'f_crit2', type: 'critter', x: 334, y: 190, s: 0.66, label: '구석 회중시계', p: { key: 'watch', showOnTop: true } },
      { id: 'f_crit3', type: 'critter', x: 198, y: 152, s: 0.64, label: '서랍 앞 깃털 펜', p: { key: 'quill', showOnTop: false } }
    ]
  },
  {
    sceneId: 'diff_terrace_day',
    title: '꽃피는 정원 테라스',
    bgImg: './assets/bg/terrace.jpg',
    icon: '🦋',
    themeColor: '#E3F5E1',
    catSlots: [
      { x: 146, y: 176, size: 52 },
      { x: 292, y: 174, size: 52 }
    ],
    features: [
      { id: 'f_bulb', type: 'bulb', x: 186, y: 52, s: 0.84, label: '테라스 전구 색깔', p: { c0: '#FFF08A', c1: '#FF9EB5', turnOff: true } },
      { id: 'f_bulb2', type: 'bulb', x: 256, y: 56, s: 0.84, label: '아치 위 전구 불빛', p: { c0: '#FFF08A', c1: '#A8E4FF' } },
      { id: 'f_sky', type: 'skybird', x: 102, y: 68, s: 0.84, label: '하늘 노랑새 방향', p: { mode: 'flip', c0: '#FFE47A', c1: '#FFE47A' } },
      { id: 'f_pot1', type: 'flowerpot', x: 50, y: 122, s: 0.80, label: '난간 화분 꽃 색깔', p: { c0: '#FF8EA8', c1: '#B598F5' } },
      { id: 'f_pot2', type: 'flowerpot', x: 342, y: 118, s: 0.80, label: '오른쪽 화분 꽃송이', p: { mode: 'count', c0: '#FFE066', c1: '#FFE066' } },
      { id: 'f_mug', type: 'mug', x: 242, y: 132, s: 0.78, label: '테라스 찻잔 김', p: { mode: 'steam', c0: '#FFE4C4' } },
      { id: 'f_cushion', type: 'cushion', x: 218, y: 192, s: 0.84, label: '꽃러그 쿠션 색깔', p: { mode: 'color', c0: '#FFD8E6', c1: '#C8F0D4' } },
      { id: 'f_candle', type: 'candle_prop', x: 156, y: 116, s: 0.78, label: '난간 촛불 불꽃', p: {} },
      { id: 'f_jar', type: 'jar', x: 304, y: 130, s: 0.78, label: '꿀 유리병 뚜껑', p: { c0: '#FF94A8', c1: '#74C494', fill: '#FFE27A' } },
      { id: 'f_books', type: 'books', x: 56, y: 182, s: 0.78, label: '화분 옆 책 색깔', p: { c0: '#B8D8F8', c1: '#FFB8C8' } },
      { id: 'f_crit1', type: 'critter', x: 246, y: 92, s: 0.68, label: '장미 아치 파랑 나비', p: { key: 'butterfly', showOnTop: true } },
      { id: 'f_crit2', type: 'critter', x: 196, y: 154, s: 0.66, label: '화분 앞 느림보 달팽이', p: { key: 'snail', showOnTop: false } },
      { id: 'f_crit3', type: 'critter', x: 96, y: 192, s: 0.66, label: '나무 바닥 네잎클로버', p: { key: 'clover', showOnTop: true } }
    ]
  },
  {
    sceneId: 'diff_terrace_night',
    title: '별빛 테라스 산책',
    bgImg: './assets/bg/terrace_night.jpg',
    icon: '✨',
    themeColor: '#E4DEF8',
    catSlots: [
      { x: 142, y: 176, size: 52 },
      { x: 288, y: 174, size: 52 }
    ],
    features: [
      { id: 'f_bulb', type: 'bulb', x: 188, y: 54, s: 0.84, label: '별빛 전구 꺼짐', p: { c0: '#FFF08A', c1: '#FFF08A', turnOff: true } },
      { id: 'f_bulb2', type: 'bulb', x: 254, y: 58, s: 0.84, label: '아치 조명 색깔', p: { c0: '#FFF08A', c1: '#FFA8D2' } },
      { id: 'f_sky', type: 'skybird', x: 100, y: 70, s: 0.82, label: '밤하늘 작은 새', p: { mode: 'vanish', c0: '#D8E8FF' } },
      { id: 'f_pot1', type: 'flowerpot', x: 52, y: 124, s: 0.80, label: '난간 튤립 색깔', p: { c0: '#FF98B0', c1: '#A8E6CF' } },
      { id: 'f_pot2', type: 'flowerpot', x: 342, y: 120, s: 0.80, label: '오른쪽 꽃송이 수', p: { mode: 'count', c0: '#FFD6E5', c1: '#FFD6E5' } },
      { id: 'f_mug', type: 'mug', x: 242, y: 132, s: 0.78, label: '밤차 머그컵 색깔', p: { mode: 'color', c0: '#D8C8FA', c1: '#FFE29C' } },
      { id: 'f_cushion', type: 'cushion', x: 218, y: 192, s: 0.84, label: '러그 쿠션 중앙 무늬', p: { mode: 'swap', c0: '#E4DCFA' } },
      { id: 'f_candle', type: 'candle_prop', x: 156, y: 118, s: 0.78, label: '테라스 양초 불꽃', p: {} },
      { id: 'f_jar', type: 'jar', x: 304, y: 130, s: 0.78, label: '별사탕 병 뚜껑', p: { c0: '#FFE082', c1: '#9AC8F8', fill: '#FFF4B8' } },
      { id: 'f_books', type: 'books', x: 58, y: 184, s: 0.78, label: '별자리 책 색깔', p: { c0: '#D4B8F8', c1: '#FFE090' } },
      { id: 'f_crit1', type: 'critter', x: 244, y: 90, s: 0.68, label: '아치 속 초승달 참', p: { key: 'moon', showOnTop: false } },
      { id: 'f_crit2', type: 'critter', x: 194, y: 154, s: 0.66, label: '화분 옆 점박이 버섯', p: { key: 'mushroom', showOnTop: true } },
      { id: 'f_crit3', type: 'critter', x: 98, y: 192, s: 0.66, label: '바닥 별사탕 조각', p: { key: 'starcandy', showOnTop: false } }
    ]
  }
];

const DIFF_TIERS = [
  {
    tier: 1,
    diffLabel: '★☆☆ 보통',
    diffClass: 'tier-1',
    diffCount: 6,
    hitRadius: 21,
    freeHints: 2,
    maxLives: 5,
    rewardStars: 15,
    rewardJelly: 170,
    rewardEnergy: 12,
    rewardHearts: 9,
    replayStars: 3,
    replayJelly: 42,
    replayEnergy: 6
  },
  {
    tier: 2,
    diffLabel: '★★☆ 중급',
    diffClass: 'tier-2',
    diffCount: 7,
    hitRadius: 19,
    freeHints: 2,
    maxLives: 5,
    rewardStars: 22,
    rewardJelly: 250,
    rewardEnergy: 15,
    rewardHearts: 14,
    replayStars: 5,
    replayJelly: 58,
    replayEnergy: 7
  },
  {
    tier: 3,
    diffLabel: '★★★ 마스터',
    diffClass: 'tier-3',
    diffCount: 8,
    hitRadius: 18,
    freeHints: 2,
    maxLives: 5,
    rewardStars: 30,
    rewardJelly: 340,
    rewardEnergy: 18,
    rewardHearts: 20,
    replayStars: 6,
    replayJelly: 80,
    replayEnergy: 8
  }
];

const diffCache = new Map();

export function getDailyDiffStages(dateKey = getTodayKey()) {
  if (diffCache.has(dateKey)) return diffCache.get(dateKey);

  const rng = createRng(`nyang-diff-v2-${dateKey}`);
  const pickedScenes = shuffleWithRng(DIFF_SCENES, rng).slice(0, 3);

  const stages = pickedScenes.map((scene, idx) => {
    const cfg = DIFF_TIERS[idx];
    const cats = shuffleWithRng(CAT_POOL, rng);
    const shuffledFeatures = shuffleWithRng(scene.features, rng);

    const baseCats = [];
    const diffCats = [];

    // 고양이 2마리 중 1마리는 공통, 1마리는 방향 반전 OR 리본 색깔 변화!
    baseCats.push({
      img: cats[0].img,
      x: scene.catSlots[0].x,
      y: scene.catSlots[0].y,
      size: scene.catSlots[0].size,
      flipX: rng() < 0.5
    });

    const cat1Slot = scene.catSlots[1];
    const catDiffIsFlip = rng() < 0.55;
    const catFlipTop = rng() < 0.5;
    const diffs = [];

    if (catDiffIsFlip) {
      diffCats.push({
        id: 'd_cat_flip',
        label: `${cats[1].name} 바라보는 방향`,
        x: cat1Slot.x,
        y: cat1Slot.y,
        r: cfg.hitRadius + 5,
        topObj: { img: cats[1].img, size: cat1Slot.size, flipX: catFlipTop },
        botObj: { img: cats[1].img, size: cat1Slot.size, flipX: !catFlipTop }
      });
      diffs.push({ id: 'd_cat_flip', label: `${cats[1].name} 바라보는 방향`, x: cat1Slot.x, y: cat1Slot.y, r: cfg.hitRadius + 5 });
    } else {
      baseCats.push({
        img: cats[1].img,
        x: cat1Slot.x,
        y: cat1Slot.y,
        size: cat1Slot.size,
        flipX: catFlipTop
      });
      // 고양이 머리 위 리본 색깔 차이!
      const badgeFeat = {
        id: 'd_cat_bow',
        type: 'cat_badge',
        x: cat1Slot.x,
        y: cat1Slot.y - 20,
        s: 0.9,
        label: `${cats[1].name} 머리 리본 색깔`,
        p: { c0: '#FF8CA5', c1: '#7EC4FF' }
      };
      shuffledFeatures.unshift(badgeFeat);
    }

    const needFeatureDiffs = cfg.diffCount - diffs.length;
    const diffFeatureIds = new Set();
    const activeFeatures = [];

    shuffledFeatures.forEach((feat, fIdx) => {
      const isDiff = fIdx < needFeatureDiffs;
      activeFeatures.push({ ...feat, isDiff });
      if (isDiff) {
        diffFeatureIds.add(feat.id);
        diffs.push({
          id: feat.id,
          label: feat.label,
          x: feat.x,
          y: feat.y,
          r: cfg.hitRadius
        });
      }
    });

    return {
      id: `daily_diff_${dateKey}_${idx + 1}`,
      slotIndex: idx + 1,
      dateKey,
      title: scene.title,
      subtitle: `시계·액자·전구·화분 등 ${diffs.length}곳 찾기`,
      themeColor: scene.themeColor,
      icon: scene.icon,
      bgImg: scene.bgImg,
      ...cfg,
      baseCats,
      diffCats,
      features: activeFeatures,
      diffs
    };
  });

  diffCache.set(dateKey, stages);
  return stages;
}

export function getDiffStageById(stageId, dateKey = getTodayKey()) {
  return getDailyDiffStages(dateKey).find(s => s.id === stageId) || null;
}
