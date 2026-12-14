// 냥이네 마법의 레시피 - 수채화 애니메이션 숨은그림 찾기 4개 테마 스테이지

export const HIDDEN_STAGES = [
  {
    id: 'hidden_living',
    title: '햇살 가득 마법의 부엌',
    subtitle: '따뜻한 나무 부엌 곳곳에 숨은 7가지 보물',
    themeColor: '#FFE8D6',
    icon: './assets/items/soup_6.png',
    bgImg: './assets/bg/kitchen.jpg',
    rewardJelly: 110,
    rewardHearts: 12,
    replayJelly: 35,
    items: [
      { id: 'carrot', name: '아기 당근', img: './assets/items/soup_2.png', x: 74, y: 248, size: 32, rot: -16, r: 24 },
      { id: 'muffin', name: '딸기 머핀', img: './assets/items/bakery_3.png', x: 274, y: 170, size: 28, rot: 4, r: 24 },
      { id: 'shroom', name: '송이 버섯', img: './assets/items/soup_3.png', x: 114, y: 162, size: 26, rot: 10, r: 24 },
      { id: 'kitty', name: '숨은 아기냥', img: './assets/cats/peach.png', x: 256, y: 42, size: 34, rot: -5, r: 26 },
      { id: 'sprout', name: '새싹 허브', img: './assets/items/soup_1.png', x: 224, y: 156, size: 26, rot: -8, r: 24 },
      { id: 'potion', name: '별빛 포션', img: './assets/items/tea_5.png', x: 332, y: 108, size: 28, rot: 6, r: 24 },
      { id: 'croissant', name: '크루아상', img: './assets/items/bakery_2.png', x: 184, y: 274, size: 32, rot: -10, r: 24 }
    ]
  },
  {
    id: 'hidden_kitchen',
    title: '노을빛 베이킹 타임',
    subtitle: '노을이 스며든 부엌에 숨은 7가지 디저트·소품',
    themeColor: '#FFE4DC',
    icon: './assets/items/bakery_4.png',
    bgImg: './assets/bg/kitchen_sunset.jpg',
    rewardJelly: 150,
    rewardHearts: 16,
    replayJelly: 45,
    items: [
      { id: 'cake', name: '딸기 케이크', img: './assets/items/bakery_4.png', x: 294, y: 188, size: 30, rot: -4, r: 24 },
      { id: 'macaron', name: '마카롱 타워', img: './assets/items/bakery_5.png', x: 64, y: 184, size: 32, rot: 0, r: 25 },
      { id: 'teapot', name: '꽃 찻주전자', img: './assets/items/gen_tea.png', x: 146, y: 158, size: 30, rot: 5, r: 24 },
      { id: 'lemon', name: '레몬에이드', img: './assets/items/tea_3.png', x: 342, y: 224, size: 28, rot: -6, r: 24 },
      { id: 'pumpkin', name: '꿀 단호박', img: './assets/items/soup_4.png', x: 110, y: 246, size: 30, rot: 8, r: 24 },
      { id: 'flour', name: '밀가루 자루', img: './assets/items/bakery_1.png', x: 266, y: 242, size: 30, rot: -5, r: 24 },
      { id: 'oreo', name: '숨은 오레오', img: './assets/cats/oreo.png', x: 222, y: 38, size: 34, rot: 6, r: 26 }
    ]
  },
  {
    id: 'hidden_garden',
    title: '꽃피는 별빛 테라스',
    subtitle: '꽃덩굴 테라스 정원에 숨은 7가지 보물',
    themeColor: '#E2F4E6',
    icon: './assets/items/tea_2.png',
    bgImg: './assets/bg/terrace.jpg',
    rewardJelly: 200,
    rewardHearts: 20,
    replayJelly: 55,
    items: [
      { id: 'tealeaf', name: '향긋한 찻잎', img: './assets/items/tea_1.png', x: 152, y: 168, size: 28, rot: -14, r: 24 },
      { id: 'boba', name: '딸기 밀크티', img: './assets/items/tea_4.png', x: 298, y: 226, size: 30, rot: 4, r: 24 },
      { id: 'basket', name: '빵 바구니', img: './assets/items/gen_bakery.png', x: 196, y: 256, size: 32, rot: -3, r: 25 },
      { id: 'chamomile', name: '캐모마일 티', img: './assets/items/tea_2.png', x: 112, y: 212, size: 28, rot: 0, r: 24 },
      { id: 'cauldron', name: '미니 가마솥', img: './assets/items/gen_soup.png', x: 252, y: 198, size: 28, rot: 4, r: 24 },
      { id: 'soupbowl', name: '따끈 호박죽', img: './assets/items/soup_5.png', x: 52, y: 244, size: 30, rot: -5, r: 24 },
      { id: 'kong', name: '숨은 콩이', img: './assets/cats/kong.png', x: 242, y: 132, size: 34, rot: 5, r: 26 }
    ]
  },
  {
    id: 'hidden_study',
    title: '달빛 가득 밤의 서재',
    subtitle: '고요한 밤 독서실에 숨은 7가지 마법 소품',
    themeColor: '#E8E0F8',
    icon: './assets/items/tea_5.png',
    bgImg: './assets/bg/study_night.jpg',
    rewardJelly: 260,
    rewardHearts: 26,
    replayJelly: 70,
    items: [
      { id: 'potion', name: '별빛 포션', img: './assets/items/tea_5.png', x: 86, y: 124, size: 28, rot: -6, r: 24 },
      { id: 'goldpot', name: '황금 스프', img: './assets/items/soup_6.png', x: 204, y: 208, size: 30, rot: 4, r: 24 },
      { id: 'muffin', name: '딸기 머핀', img: './assets/items/bakery_3.png', x: 312, y: 174, size: 28, rot: -5, r: 24 },
      { id: 'shroom', name: '송이 버섯', img: './assets/items/soup_3.png', x: 46, y: 240, size: 28, rot: 12, r: 24 },
      { id: 'lemon', name: '레몬에이드', img: './assets/items/tea_3.png', x: 136, y: 162, size: 26, rot: 6, r: 24 },
      { id: 'croissant', name: '크루아상', img: './assets/items/bakery_2.png', x: 264, y: 256, size: 30, rot: -12, r: 24 },
      { id: 'cloud', name: '숨은 구름이', img: './assets/cats/cloud.png', x: 170, y: 78, size: 34, rot: 4, r: 26 }
    ]
  }
];
