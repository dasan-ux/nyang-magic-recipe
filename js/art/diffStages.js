// 냥이네 마법의 레시피 - 수채화 애니메이션 틀린그림 찾기 5개 테마 스테이지 (100% 정확한 5곳 차이)

export const DIFF_STAGES = [
  {
    id: 'diff_cafe',
    title: '햇살 부엌의 마법 스프',
    subtitle: '두 수채화 그림에서 다른 곳 5개를 찾아보세요!',
    themeColor: '#FFE8D8',
    icon: './assets/items/gen_soup.png',
    bgImg: './assets/bg/kitchen.jpg',
    rewardJelly: 120,
    rewardHearts: 14,
    replayJelly: 40,
    // 공통 소품 (위/아래 동일)
    baseObjects: [
      { img: './assets/cats/mochi.png', x: 96, y: 166, size: 70 },
      { img: './assets/items/bakery_1.png', x: 298, y: 158, size: 34 }
    ],
    // 5곳의 정확한 차이점! (topObj: 위 그림, botObj: 아래 그림 — null이면 사라짐!)
    diffs: [
      {
        id: 'd1', label: '창가 옆 찻주전자', x: 236, y: 108, r: 26,
        topObj: { img: './assets/items/gen_tea.png', size: 34 },
        botObj: null
      },
      {
        id: 'd2', label: '오른쪽 고양이 친구', x: 268, y: 170, r: 30,
        topObj: { img: './assets/cats/oreo.png', size: 64 },
        botObj: { img: './assets/cats/kong.png', size: 64 }
      },
      {
        id: 'd3', label: '선반 위 디저트', x: 332, y: 72, r: 26,
        topObj: { img: './assets/items/bakery_3.png', size: 30 },
        botObj: { img: './assets/items/tea_5.png', size: 30 }
      },
      {
        id: 'd4', label: '캣타워 위 단호박', x: 52, y: 112, r: 26,
        topObj: { img: './assets/items/soup_4.png', size: 30 },
        botObj: null
      },
      {
        id: 'd5', label: '러그 위 간식', x: 186, y: 190, r: 26,
        topObj: { img: './assets/items/bakery_2.png', size: 34 },
        botObj: { img: './assets/items/soup_5.png', size: 34 }
      }
    ]
  },
  {
    id: 'diff_rain',
    title: '비 오는 날의 햇살 서재',
    subtitle: '빗소리 들리는 독서실에서 5곳 찾기',
    themeColor: '#DCEEFF',
    icon: './assets/items/tea_2.png',
    bgImg: './assets/bg/study_rain.jpg',
    rewardJelly: 160,
    rewardHearts: 18,
    replayJelly: 48,
    baseObjects: [
      { img: './assets/cats/cloud.png', x: 132, y: 172, size: 68 }
    ],
    diffs: [
      {
        id: 'd1', label: '책상 위 따뜻한 음료', x: 318, y: 122, r: 26,
        topObj: { img: './assets/items/tea_2.png', size: 32 },
        botObj: { img: './assets/items/tea_4.png', size: 32 }
      },
      {
        id: 'd2', label: '책장 위 송이버섯', x: 64, y: 66, r: 26,
        topObj: { img: './assets/items/soup_3.png', size: 28 },
        botObj: null
      },
      {
        id: 'd3', label: '쿠션 위 아기 고양이', x: 274, y: 174, r: 30,
        topObj: { img: './assets/cats/snow.png', size: 62 },
        botObj: { img: './assets/cats/latte.png', size: 62 }
      },
      {
        id: 'd4', label: '창틀 옆 마법 포션', x: 196, y: 118, r: 26,
        topObj: { img: './assets/items/tea_5.png', size: 30 },
        botObj: { img: './assets/items/soup_1.png', size: 30 }
      },
      {
        id: 'd5', label: '바닥 위 딸기 케이크', x: 204, y: 190, r: 26,
        topObj: null,
        botObj: { img: './assets/items/bakery_4.png', size: 34 }
      }
    ]
  },
  {
    id: 'diff_picnic',
    title: '꽃피는 테라스 티타임',
    subtitle: '꽃향기 가득한 테라스에서 5곳 찾기',
    themeColor: '#E3F5E1',
    icon: './assets/items/gen_bakery.png',
    bgImg: './assets/bg/terrace.jpg',
    rewardJelly: 210,
    rewardHearts: 22,
    replayJelly: 55,
    baseObjects: [
      { img: './assets/cats/kong.png', x: 138, y: 170, size: 68 }
    ],
    diffs: [
      {
        id: 'd1', label: '테라스 러그 위 마카롱', x: 238, y: 184, r: 28,
        topObj: { img: './assets/items/bakery_5.png', size: 40 },
        botObj: { img: './assets/items/gen_bakery.png', size: 40 }
      },
      {
        id: 'd2', label: '난간 위 레몬에이드', x: 158, y: 112, r: 26,
        topObj: { img: './assets/items/tea_3.png', size: 30 },
        botObj: null
      },
      {
        id: 'd3', label: '오른쪽 고양이 친구', x: 312, y: 168, r: 30,
        topObj: { img: './assets/cats/bori.png', size: 64 },
        botObj: { img: './assets/cats/peach.png', size: 60 }
      },
      {
        id: 'd4', label: '왼쪽 화분 옆 당근', x: 54, y: 168, r: 26,
        topObj: { img: './assets/items/soup_2.png', size: 32 },
        botObj: { img: './assets/items/tea_1.png', size: 32 }
      },
      {
        id: 'd5', label: '아치 아래 황금 스프', x: 238, y: 132, r: 26,
        topObj: null,
        botObj: { img: './assets/items/soup_6.png', size: 34 }
      }
    ]
  },
  {
    id: 'diff_winter',
    title: '노을빛 다락방 디저트 파티',
    subtitle: '노을 지는 포근한 부엌에서 5곳 찾기',
    themeColor: '#FFE4E4',
    icon: './assets/items/bakery_5.png',
    bgImg: './assets/bg/kitchen_sunset.jpg',
    rewardJelly: 260,
    rewardHearts: 26,
    replayJelly: 65,
    baseObjects: [
      { img: './assets/cats/latte.png', x: 274, y: 168, size: 68 }
    ],
    diffs: [
      {
        id: 'd1', label: '왼쪽 고양이 친구', x: 96, y: 170, r: 30,
        topObj: { img: './assets/cats/snow.png', size: 64 },
        botObj: { img: './assets/cats/mochi.png', size: 64 }
      },
      {
        id: 'd2', label: '다락 위 숨은 소품', x: 254, y: 38, r: 26,
        topObj: { img: './assets/items/tea_5.png', size: 28 },
        botObj: null
      },
      {
        id: 'd3', label: '조리대 위 빵 바구니', x: 326, y: 122, r: 26,
        topObj: { img: './assets/items/gen_bakery.png', size: 36 },
        botObj: { img: './assets/items/bakery_4.png', size: 34 }
      },
      {
        id: 'd4', label: '러그 위 마법 스프', x: 188, y: 188, r: 28,
        topObj: { img: './assets/items/soup_5.png', size: 36 },
        botObj: { img: './assets/items/soup_6.png', size: 36 }
      },
      {
        id: 'd5', label: '창틀 위 딸기 밀크티', x: 152, y: 112, r: 26,
        topObj: null,
        botObj: { img: './assets/items/tea_4.png', size: 30 }
      }
    ]
  },
  {
    id: 'diff_camp',
    title: '별빛 테라스의 밤 산책',
    subtitle: '반짝이는 밤 테라스에서 5곳 찾기',
    themeColor: '#E4DEF8',
    icon: './assets/items/tea_5.png',
    bgImg: './assets/bg/terrace_night.jpg',
    rewardJelly: 320,
    rewardHearts: 32,
    replayJelly: 75,
    baseObjects: [
      { img: './assets/cats/peach.png', x: 146, y: 174, size: 62 }
    ],
    diffs: [
      {
        id: 'd1', label: '오른쪽 밤산책 고양이', x: 274, y: 170, r: 30,
        topObj: { img: './assets/cats/oreo.png', size: 66 },
        botObj: { img: './assets/cats/cloud.png', size: 66 }
      },
      {
        id: 'd2', label: '망원경 옆 마법 포션', x: 76, y: 156, r: 26,
        topObj: { img: './assets/items/tea_5.png', size: 34 },
        botObj: { img: './assets/items/gen_soup.png', size: 34 }
      },
      {
        id: 'd3', label: '아치 아래 찻주전자', x: 238, y: 124, r: 26,
        topObj: { img: './assets/items/gen_tea.png', size: 34 },
        botObj: null
      },
      {
        id: 'd4', label: '러그 중앙 딸기 머핀', x: 212, y: 190, r: 26,
        topObj: { img: './assets/items/bakery_3.png', size: 32 },
        botObj: { img: './assets/items/bakery_5.png', size: 34 }
      },
      {
        id: 'd5', label: '오른쪽 난간 위 호박', x: 334, y: 128, r: 26,
        topObj: null,
        botObj: { img: './assets/items/soup_4.png', size: 30 }
      }
    ]
  }
];
