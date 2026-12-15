// 냥이네 마법의 레시피 - 매일 바뀌는 중급 난이도 수채화 틀린그림 찾기 일일 퍼즐 생성기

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
  { img: './assets/cats/mochi.png', name: '모찌' },
  { img: './assets/cats/oreo.png', name: '오레오' },
  { img: './assets/cats/kong.png', name: '콩이' },
  { img: './assets/cats/cloud.png', name: '구름이' },
  { img: './assets/cats/latte.png', name: '라떼' },
  { img: './assets/cats/snow.png', name: '눈송이' },
  { img: './assets/cats/bori.png', name: '보리' },
  { img: './assets/cats/peach.png', name: '복숭아' }
];

// 비슷한 실루엣/색감 쌍 (중급 교체용)
const SIMILAR_PAIRS = [
  [
    { img: './assets/items/soup_1.png', name: '허브 잎' },
    { img: './assets/items/tea_1.png', name: '어린 찻잎' }
  ],
  [
    { img: './assets/items/bakery_2.png', name: '크루아상' },
    { img: './assets/items/bakery_3.png', name: '딸기 머핀' }
  ],
  [
    { img: './assets/items/tea_2.png', name: '캐모마일 티' },
    { img: './assets/items/tea_3.png', name: '레몬에이드' }
  ],
  [
    { img: './assets/items/soup_3.png', name: '송이버섯' },
    { img: './assets/items/soup_4.png', name: '꿀 단호박' }
  ],
  [
    { img: './assets/items/bakery_4.png', name: '딸기 케이크' },
    { img: './assets/items/bakery_5.png', name: '마카롱 타워' }
  ],
  [
    { img: './assets/items/tea_4.png', name: '딸기 밀크티' },
    { img: './assets/items/tea_5.png', name: '별빛 포션' }
  ],
  [
    { img: './assets/items/soup_5.png', name: '호박죽' },
    { img: './assets/items/soup_6.png', name: '황금 스프' }
  ],
  [
    { img: './assets/items/gen_tea.png', name: '찻주전자' },
    { img: './assets/items/gen_soup.png', name: '미니 가마솥' }
  ],
  [
    { img: './assets/items/bakery_1.png', name: '밀가루' },
    { img: './assets/items/gen_bakery.png', name: '빵 바구니' }
  ]
];

const PROP_POOL = [
  { img: './assets/items/soup_1.png', name: '새싹 허브' },
  { img: './assets/items/soup_2.png', name: '아기 당근' },
  { img: './assets/items/soup_3.png', name: '송이버섯' },
  { img: './assets/items/soup_4.png', name: '단호박' },
  { img: './assets/items/soup_5.png', name: '호박죽' },
  { img: './assets/items/soup_6.png', name: '황금 스프' },
  { img: './assets/items/bakery_1.png', name: '밀가루' },
  { img: './assets/items/bakery_2.png', name: '크루아상' },
  { img: './assets/items/bakery_3.png', name: '딸기 머핀' },
  { img: './assets/items/bakery_4.png', name: '케이크' },
  { img: './assets/items/bakery_5.png', name: '마카롱 타워' },
  { img: './assets/items/tea_1.png', name: '찻잎' },
  { img: './assets/items/tea_2.png', name: '꽃차' },
  { img: './assets/items/tea_3.png', name: '레몬에이드' },
  { img: './assets/items/tea_4.png', name: '밀크티' },
  { img: './assets/items/tea_5.png', name: '별빛 포션' },
  { img: './assets/items/gen_tea.png', name: '찻주전자' },
  { img: './assets/items/gen_bakery.png', name: '빵 바구니' },
  { img: './assets/items/gen_soup.png', name: '가마솥' }
];

// 배경별 정밀 슬롯 (380x215 기준): catSlots 2개 + propSlots 14개 (겹침 제로!)
const DIFF_SCENE_TEMPLATES = [
  {
    sceneId: 'diff_kitchen_day',
    title: '햇살 부엌의 마법 스프',
    bgImg: './assets/bg/kitchen.jpg',
    icon: './assets/items/gen_soup.png',
    themeColor: '#FFE8D8',
    catSlots: [
      { x: 96, y: 170, size: 54 },
      { x: 274, y: 172, size: 54 }
    ],
    propSlots: [
      { x: 46, y: 74, spot: '캣타워 위' },
      { x: 54, y: 126, spot: '캣타워 선반' },
      { x: 136, y: 112, spot: '왼쪽 창틀' },
      { x: 234, y: 112, spot: '오른쪽 창틀' },
      { x: 264, y: 34, spot: '다락방 선반' },
      { x: 312, y: 34, spot: '다락방 쿠션' },
      { x: 288, y: 84, spot: '작은 벽선반' },
      { x: 344, y: 72, spot: '오른쪽 위 선반' },
      { x: 346, y: 118, spot: '오른쪽 조리대' },
      { x: 288, y: 130, spot: '부엌 테이블' },
      { x: 188, y: 188, spot: '마루 러그' },
      { x: 236, y: 194, spot: '러그 가장자리' },
      { x: 334, y: 168, spot: '수납장 앞' },
      { x: 46, y: 186, spot: '왼쪽 바닥' }
    ]
  },
  {
    sceneId: 'diff_kitchen_sunset',
    title: '노을빛 다락방 디저트 파티',
    bgImg: './assets/bg/kitchen_sunset.jpg',
    icon: './assets/items/bakery_5.png',
    themeColor: '#FFE2E0',
    catSlots: [
      { x: 102, y: 172, size: 54 },
      { x: 266, y: 172, size: 54 }
    ],
    propSlots: [
      { x: 48, y: 76, spot: '캣타워 꼭대기' },
      { x: 52, y: 130, spot: '캣타워 옆' },
      { x: 142, y: 112, spot: '창틀 왼쪽' },
      { x: 228, y: 112, spot: '창틀 오른쪽' },
      { x: 256, y: 34, spot: '다락방 위' },
      { x: 308, y: 34, spot: '다락방 창가' },
      { x: 292, y: 86, spot: '양념 선반' },
      { x: 344, y: 70, spot: '상단 선반' },
      { x: 344, y: 120, spot: '조리대 끝' },
      { x: 286, y: 132, spot: '찻잔 테이블' },
      { x: 186, y: 190, spot: '가운데 러그' },
      { x: 238, y: 194, spot: '오른쪽 러그' },
      { x: 334, y: 174, spot: '오른쪽 바닥' },
      { x: 48, y: 188, spot: '나무 기둥 옆' }
    ]
  },
  {
    sceneId: 'diff_study_rain',
    title: '비 오는 날의 햇살 서재',
    bgImg: './assets/bg/study_rain.jpg',
    icon: './assets/items/tea_2.png',
    themeColor: '#DCEEFF',
    catSlots: [
      { x: 124, y: 176, size: 54 },
      { x: 274, y: 176, size: 54 }
    ],
    propSlots: [
      { x: 56, y: 58, spot: '왼쪽 책장 위' },
      { x: 64, y: 102, spot: '책장 중간 칸' },
      { x: 58, y: 148, spot: '책장 아래 칸' },
      { x: 128, y: 66, spot: '중앙 책장 위' },
      { x: 134, y: 116, spot: '액자 옆 선반' },
      { x: 192, y: 116, spot: '낮은 책장 위' },
      { x: 198, y: 154, spot: '낮은 책장 안' },
      { x: 256, y: 116, spot: '창틀 아래' },
      { x: 306, y: 126, spot: '책상 위' },
      { x: 348, y: 130, spot: '책상 모서리' },
      { x: 344, y: 52, spot: '화분 걸이 옆' },
      { x: 204, y: 192, spot: '러그 앞 바닥' },
      { x: 332, y: 188, spot: '쿠션 옆' },
      { x: 54, y: 192, spot: '화분 옆 바닥' }
    ]
  },
  {
    sceneId: 'diff_study_night',
    title: '달빛 서재의 비밀 레시피',
    bgImg: './assets/bg/study_night.jpg',
    icon: './assets/items/tea_5.png',
    themeColor: '#E8E0F8',
    catSlots: [
      { x: 128, y: 176, size: 54 },
      { x: 270, y: 178, size: 54 }
    ],
    propSlots: [
      { x: 54, y: 60, spot: '책장 꼭대기' },
      { x: 62, y: 106, spot: '책장 선반' },
      { x: 56, y: 152, spot: '책장 하단' },
      { x: 126, y: 68, spot: '코너 책장' },
      { x: 136, y: 118, spot: '사진틀 옆' },
      { x: 194, y: 114, spot: '화분 옆 선반' },
      { x: 200, y: 156, spot: '책장 속' },
      { x: 262, y: 114, spot: '창문 아래' },
      { x: 302, y: 124, spot: '레시피 책 옆' },
      { x: 346, y: 128, spot: '연필꽂이 옆' },
      { x: 342, y: 54, spot: '행잉 화분' },
      { x: 208, y: 192, spot: '마루 가운데' },
      { x: 334, y: 190, spot: '쿠션 모서리' },
      { x: 52, y: 192, spot: '왼쪽 구석' }
    ]
  },
  {
    sceneId: 'diff_terrace_day',
    title: '꽃피는 테라스 티타임',
    bgImg: './assets/bg/terrace.jpg',
    icon: './assets/items/gen_bakery.png',
    themeColor: '#E3F5E1',
    catSlots: [
      { x: 146, y: 176, size: 54 },
      { x: 292, y: 174, size: 54 }
    ],
    propSlots: [
      { x: 46, y: 124, spot: '왼쪽 꽃상자' },
      { x: 52, y: 178, spot: '튤립 화분 옆' },
      { x: 96, y: 110, spot: '망원경 옆' },
      { x: 154, y: 114, spot: '난간 화분' },
      { x: 196, y: 152, spot: '아치 기둥 앞' },
      { x: 244, y: 126, spot: '아치 중앙' },
      { x: 256, y: 64, spot: '장미 아치 위' },
      { x: 302, y: 128, spot: '오른쪽 난간' },
      { x: 344, y: 118, spot: '오른쪽 창가' },
      { x: 344, y: 162, spot: '오른쪽 화분 옆' },
      { x: 222, y: 192, spot: '꽃무늬 러그' },
      { x: 102, y: 192, spot: '왼쪽 나무 마루' },
      { x: 274, y: 196, spot: '러그 앞' },
      { x: 190, y: 62, spot: '기둥 위 덩굴' }
    ]
  },
  {
    sceneId: 'diff_terrace_night',
    title: '별빛 테라스의 밤 산책',
    bgImg: './assets/bg/terrace_night.jpg',
    icon: './assets/items/gen_tea.png',
    themeColor: '#E4DEF8',
    catSlots: [
      { x: 142, y: 176, size: 54 },
      { x: 288, y: 174, size: 54 }
    ],
    propSlots: [
      { x: 48, y: 126, spot: '왼쪽 난간' },
      { x: 56, y: 180, spot: '화분 앞' },
      { x: 98, y: 108, spot: '망원경 근처' },
      { x: 156, y: 116, spot: '가운데 난간' },
      { x: 194, y: 154, spot: '꽃화분 앞' },
      { x: 242, y: 128, spot: '정원 아치 아래' },
      { x: 254, y: 62, spot: '별빛 아치 위' },
      { x: 304, y: 130, spot: '안쪽 난간' },
      { x: 344, y: 120, spot: '벽면 화분' },
      { x: 342, y: 166, spot: '튤립 옆' },
      { x: 218, y: 192, spot: '러그 중앙' },
      { x: 98, y: 192, spot: '망원경 아래' },
      { x: 276, y: 196, spot: '러그 모서리' },
      { x: 188, y: 64, spot: '전구 줄 아래' }
    ]
  }
];

const DIFF_TIERS = [
  {
    tier: 1,
    diffLabel: '★☆☆ 보통',
    diffClass: 'tier-1',
    diffCount: 6,
    basePropCount: 7,
    hitRadius: 21,
    freeHints: 2,
    rewardStars: 13,
    rewardJelly: 140,
    rewardEnergy: 12,
    rewardHearts: 9,
    replayStars: 3,
    replayJelly: 38,
    replayEnergy: 6
  },
  {
    tier: 2,
    diffLabel: '★★☆ 중급',
    diffClass: 'tier-2',
    diffCount: 7,
    basePropCount: 8,
    hitRadius: 19,
    freeHints: 2,
    rewardStars: 18,
    rewardJelly: 200,
    rewardEnergy: 15,
    rewardHearts: 13,
    replayStars: 4,
    replayJelly: 48,
    replayEnergy: 7
  },
  {
    tier: 3,
    diffLabel: '★★★ 마스터',
    diffClass: 'tier-3',
    diffCount: 7,
    basePropCount: 9,
    hitRadius: 18,
    freeHints: 2,
    rewardStars: 24,
    rewardJelly: 270,
    rewardEnergy: 18,
    rewardHearts: 18,
    replayStars: 5,
    replayJelly: 65,
    replayEnergy: 8
  }
];

const diffCache = new Map();

// 오늘 날짜(YYYY-MM-DD)에 맞는 3개의 일일 틀린그림 스테이지 생성
export function getDailyDiffStages(dateKey = getTodayKey()) {
  if (diffCache.has(dateKey)) return diffCache.get(dateKey);

  const rng = createRng(`nyang-diff-${dateKey}`);
  const pickedScenes = shuffleWithRng(DIFF_SCENE_TEMPLATES, rng).slice(0, 3);

  const stages = pickedScenes.map((scene, idx) => {
    const cfg = DIFF_TIERS[idx];
    const cats = shuffleWithRng(CAT_POOL, rng);
    const props = shuffleWithRng(PROP_POOL, rng);
    const pairs = shuffleWithRng(SIMILAR_PAIRS, rng);
    const slots = shuffleWithRng(scene.propSlots, rng);

    const baseObjects = [];
    const diffs = [];

    // 고양이 2마리 중 1마리는 공통 배경, 1마리는 '좌우 방향 반전(flip)' 또는 '살짝 이동' 차이!
    const cat0 = cats[0];
    const cat1 = cats[1];
    baseObjects.push({
      img: cat0.img,
      x: scene.catSlots[0].x,
      y: scene.catSlots[0].y,
      size: scene.catSlots[0].size,
      flipX: rng() < 0.5
    });

    const catSlot1 = scene.catSlots[1];
    const catFlipTop = rng() < 0.5;
    diffs.push({
      id: 'd_cat_flip',
      kind: 'flip',
      label: `${cat1.name} 바라보는 방향`,
      x: catSlot1.x,
      y: catSlot1.y,
      r: cfg.hitRadius + 5,
      topObj: { img: cat1.img, size: catSlot1.size, flipX: catFlipTop },
      botObj: { img: cat1.img, size: catSlot1.size, flipX: !catFlipTop }
    });

    // 나머지 (diffCount - 1)개는 다양한 중급 패턴으로 정교하게 배분!
    const patterns = shuffleWithRng(
      ['hue', 'swap', 'tilt', 'vanish', 'shift', 'swap', 'hue', 'vanish'],
      rng
    );

    const remainingDiffs = cfg.diffCount - 1;
    let pairCursor = 0;
    let propCursor = 0;

    for (let i = 0; i < remainingDiffs; i++) {
      const slot = slots[i];
      const pat = patterns[i % patterns.length];
      const baseSize = idx === 2 ? 22 : (idx === 1 ? 24 : 26);

      if (pat === 'swap') {
        const pair = pairs[pairCursor % pairs.length];
        pairCursor++;
        diffs.push({
          id: `d_${i + 1}`,
          kind: 'swap',
          label: `${slot.spot} 소품 종류`,
          x: slot.x,
          y: slot.y,
          r: cfg.hitRadius,
          topObj: { img: pair[0].img, size: baseSize, rot: Math.round((rng() - 0.5) * 14) },
          botObj: { img: pair[1].img, size: baseSize, rot: Math.round((rng() - 0.5) * 14) }
        });
      } else if (pat === 'hue') {
        const pr = props[propCursor % props.length];
        propCursor++;
        const hueDeg = rng() < 0.5 ? 115 : -105;
        diffs.push({
          id: `d_${i + 1}`,
          kind: 'hue',
          label: `${slot.spot} ${pr.name} 색깔`,
          x: slot.x,
          y: slot.y,
          r: cfg.hitRadius,
          topObj: { img: pr.img, size: baseSize, rot: 0, hue: 0 },
          botObj: { img: pr.img, size: baseSize, rot: 0, hue: hueDeg }
        });
      } else if (pat === 'tilt') {
        const pr = props[propCursor % props.length];
        propCursor++;
        const baseRot = Math.round((rng() - 0.5) * 10);
        const diffRot = baseRot + (rng() < 0.5 ? 36 : -36);
        diffs.push({
          id: `d_${i + 1}`,
          kind: 'tilt',
          label: `${slot.spot} ${pr.name} 기울기`,
          x: slot.x,
          y: slot.y,
          r: cfg.hitRadius,
          topObj: { img: pr.img, size: baseSize, rot: baseRot },
          botObj: { img: pr.img, size: baseSize, rot: diffRot }
        });
      } else if (pat === 'shift') {
        const pr = props[propCursor % props.length];
        propCursor++;
        const dx = slot.x > 330 ? -12 : (slot.x < 55 ? 12 : (rng() < 0.5 ? 11 : -11));
        diffs.push({
          id: `d_${i + 1}`,
          kind: 'shift',
          label: `${slot.spot} ${pr.name} 위치`,
          x: slot.x + Math.round(dx / 2),
          y: slot.y,
          r: cfg.hitRadius + 2,
          topObj: { img: pr.img, size: baseSize - 1, dx: -Math.round(dx / 2), dy: 0 },
          botObj: { img: pr.img, size: baseSize - 1, dx: Math.round(dx / 2), dy: 0 }
        });
      } else {
        // vanish: 작은 소품 하나가 위 또는 아래에만 있음
        const pr = props[propCursor % props.length];
        propCursor++;
        const showOnTop = rng() < 0.5;
        const smallSize = baseSize - 3;
        diffs.push({
          id: `d_${i + 1}`,
          kind: 'vanish',
          label: `${slot.spot} 작은 ${pr.name}`,
          x: slot.x,
          y: slot.y,
          r: cfg.hitRadius,
          topObj: showOnTop ? { img: pr.img, size: smallSize, rot: Math.round((rng() - 0.5) * 18) } : null,
          botObj: showOnTop ? null : { img: pr.img, size: smallSize, rot: Math.round((rng() - 0.5) * 18) }
        });
      }
    }

    // 남은 슬롯에 공통 소품(baseObjects) 풍부하게 배치 → 진짜 중급 난이도!
    const baseCount = Math.min(cfg.basePropCount, slots.length - remainingDiffs);
    for (let j = 0; j < baseCount; j++) {
      const slot = slots[remainingDiffs + j];
      const pr = props[(propCursor + j) % props.length];
      baseObjects.push({
        img: pr.img,
        x: slot.x,
        y: slot.y,
        size: 22 + Math.round(rng() * 5),
        rot: Math.round((rng() - 0.5) * 16),
        flipX: rng() < 0.35
      });
    }

    return {
      id: `daily_diff_${dateKey}_${idx + 1}`,
      slotIndex: idx + 1,
      dateKey,
      title: scene.title,
      subtitle: `방향·색상·위치·소품 등 다른 곳 ${cfg.diffCount}곳 찾기`,
      themeColor: scene.themeColor,
      icon: scene.icon,
      bgImg: scene.bgImg,
      ...cfg,
      baseObjects,
      diffs
    };
  });

  diffCache.set(dateKey, stages);
  return stages;
}

export function getDiffStageById(stageId, dateKey = getTodayKey()) {
  return getDailyDiffStages(dateKey).find(s => s.id === stageId) || null;
}
