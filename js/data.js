// 냥이네 마법의 레시피 - 게임 마스터 데이터 (고도화 밸런스 & 일일 퀘스트 · 단계별 업적)

export const CATS = [
  {
    id: 'mochi',
    name: '모찌',
    breed: '치즈 태비',
    tag: '따뜻한 수셰프',
    personality: '다정한 요리사',
    magicTitle: '따끈 스프 마법',
    magicDesc: '스프 재료 생성 시 15% 확률로 Lv.2 바로 등장',
    magicType: 'soup_boost',
    cost: 0,
    jellyPerSec: 0.8,
    heartPerPet: 1,
    color: '#FFCB9A',
    accent: '#E08B52',
    floor: 'kitchen',
    spot: { x: 112, y: 274 },
    favSnack: '바삭 멸치 붕어빵',
    quotes: [
      '오늘도 정말 수고했어 냥 💛',
      '보글보글 마법 스프 끓이는 중이야~',
      '잠깐 숨 돌려도 괜찮아 냥!',
      '꾹꾹이 마사지 해줄게!',
      '엄마 웃는 얼굴이 제일 예뻐 냥'
    ],
    diaries: [
      { lv: 1, title: '마법 가마솥의 첫날', text: '보글보글 맛있는 냄새가 퍼지는 셰어하우스 부엌에 자리 잡았다 냥. 엄마가 머리를 쓰다듬어 줄 때 제일 따뜻했다.' },
      { lv: 3, title: '비밀 레시피 연구', text: '단호박 두 개를 톡 합쳤더니 반짝이는 황금빛 향기가 났다 냥! 엄마 피로가 싹 풀리는 스프를 꼭 만들어야지.' },
      { lv: 5, title: '우리 집 작은 수호천사', text: '바쁜 하루 중에 잠깐이라도 나를 보러 와줘서 고마워 냥. 나는 언제나 가마솥 옆에서 기다리고 있을게.' }
    ]
  },
  {
    id: 'oreo',
    name: '오레오',
    breed: '턱시도 냥',
    tag: '깔끔한 파티시에',
    personality: '외향적인 깔끔쟁이',
    magicTitle: '달콤 오븐 마법',
    magicDesc: '베이커리 재료 생성 시 18% 확률로 Lv.2 바로 등장',
    magicType: 'bakery_boost',
    cost: 380,
    jellyPerSec: 1.8,
    heartPerPet: 2,
    color: '#4E4643',
    accent: '#FFFDF9',
    floor: 'kitchen',
    spot: { x: 266, y: 272 },
    favSnack: '따뜻한 캣밀크',
    quotes: [
      '갓 구운 크루아상 냄새 어때 냥? 🥐',
      '하얀 앞발 반짝반짝 닦았어!',
      '오늘 하루도 100점 만점이야 냥',
      '조용한 티타임, 나랑 함께하자 ☕',
      '엄마가 최고야, 진심이야 냥!'
    ],
    diaries: [
      { lv: 1, title: '나비넥타이 파티시에', text: '턱시도를 단정하게 차려입고 셰어하우스에 입주했다 냥. 여기선 광고 소리도 안 나고 너무 평화롭다.' },
      { lv: 3, title: '완벽한 반죽 비율', text: '모찌 형아가 스프를 끓이는 동안 나는 옆에서 머핀을 구웠다. 엄마가 맛있게 웃어주셔서 꼬리가 저절로 올라갔다.' },
      { lv: 5, title: '오후의 티 파티', text: '힘들 땐 언제든 나한테 기대 냥. 내가 조용히 갸르릉 노래를 불러줄게.' }
    ]
  },
  {
    id: 'kong',
    name: '콩이',
    breed: '삼색 냥',
    tag: '행운의 티마스터',
    personality: '애교 만점 복덩이',
    magicTitle: '에너지 충전 마법',
    magicDesc: '아이템 머지 시 16% 확률로 에너지 ⚡+2 회복',
    magicType: 'energy_refund',
    cost: 950,
    jellyPerSec: 3.4,
    heartPerPet: 2,
    color: '#FFF8F0',
    accent: '#F29F67',
    floor: 'kitchen',
    spot: { x: 188, y: 306 },
    favSnack: '특제 연어 츄르',
    quotes: [
      '엄마 옆이 제일 포근해 냥 💕',
      '내가 소망 별을 잔뜩 물어왔어 ⭐',
      '볼따구 콕콕 눌러봐 냥~',
      '아이들이랑 놀다 힘들면 여기로 와!',
      '방글방글 웃는 날이 될 거야 🌸'
    ],
    diaries: [
      { lv: 1, title: '행운의 삼색이', text: '삼색 고양이는 복을 부른대 냥! 엄마랑 두 아이에게 매일 작은 행복이 찾아오게 빌었어.' },
      { lv: 3, title: '털실 뭉치 대소동', text: '분홍 털실을 굴리다가 내 몸에 칭칭 감겨버렸다 냥... 그래도 엄마가 풀어주며 웃어서 다행이야.' },
      { lv: 5, title: '가장 포근한 무릎', text: '하루 끝자락에 셰어하우스 불빛을 켜면, 우리 가족의 따뜻한 온기가 느껴져 냥.' }
    ]
  },
  {
    id: 'cloud',
    name: '구름이',
    breed: '러시안블루',
    tag: '조용한 독서광',
    personality: '차분한 사색가',
    magicTitle: '티타임 향기 마법',
    magicDesc: '티타임 재료 생성 시 18% 확률로 Lv.2 바로 등장',
    magicType: 'tea_boost',
    cost: 2200,
    requireFloor: 'study',
    jellyPerSec: 6.0,
    heartPerPet: 3,
    color: '#A7B5C4',
    accent: '#7F91A3',
    floor: 'study',
    spot: { x: 120, y: 266 },
    favSnack: '따뜻한 캣밀크',
    quotes: [
      '천천히 쉬어가도 괜찮아 냥 ☁️',
      '레시피 책을 읽고 있었어 📖',
      '창밖 하늘 한번 쳐다볼래?',
      '마음이 복잡할 땐 내 털을 만져봐',
      '엄마는 이미 충분히 잘하고 있어 🌙'
    ],
    diaries: [
      { lv: 1, title: '2층 독서실의 발견', text: '햇빛이 드는 책장 옆이 내 지정석이야 냥. 조용히 레시피 책을 넘기는 시간이 제일 좋아.' },
      { lv: 3, title: '비 오는 날의 갸르릉', text: '빗소리를 들으며 식빵을 구웠다. 아무것도 하지 않고 멍하니 있어도 좋은 시간이야 냥.' },
      { lv: 5, title: '마음의 쉼표', text: '누군가를 돌보느라 정작 자신을 잊지 말아요 냥. 여기선 오직 엄마가 주인공이야.' }
    ]
  },
  {
    id: 'latte',
    name: '라떼',
    breed: '크림 샴냥',
    tag: '달콤한 바리스타',
    personality: '섬세한 미식가',
    magicTitle: '소망 별 보너스',
    magicDesc: '주문 배달 시 소망 별 ⭐ 보상 +20% 추가',
    magicType: 'star_bonus',
    cost: 4200,
    requireFloor: 'study',
    jellyPerSec: 9.5,
    heartPerPet: 4,
    color: '#F6E8D7',
    accent: '#8C6A54',
    floor: 'study',
    spot: { x: 248, y: 274 },
    favSnack: '특제 연어 츄르',
    quotes: [
      '바닐라 라떼처럼 달콤한 휴식 🍮',
      '달달한 디저트 하나 어때 냥?',
      '파란 눈으로 엄마만 보고 있어!',
      '오늘의 피로는 내가 다 가져갈게',
      '포근한 쿠션 위가 최고지 냥~'
    ],
    diaries: [
      { lv: 1, title: '커피 향기 나는 냥이', text: '내 귀랑 발끝이 꼭 에스프레소 거품 같대 냥. 엄마한테 달콤한 휴식을 선물하고 싶어.' },
      { lv: 3, title: '창가 일광욕', text: '오후 3시 햇살이 딱 내 자리에 들어와. 눈이 스르르 감기는 이 순간이 천국이야 냥.' },
      { lv: 5, title: '언제나 열려 있는 카페', text: '아이가 낮잠 자는 잠깐의 시간, 라떼네 캣카페는 언제나 엄마를 위해 열려 있어 냥.' }
    ]
  },
  {
    id: 'snow',
    name: '눈송이',
    breed: '화이트 페르시안',
    tag: '솜사탕 패셔니스타',
    personality: '우아한 멋쟁이',
    magicTitle: '반짝 젤리 보너스',
    magicDesc: '주문 배달 시 발바닥 젤리 🐾 보상 +25% 추가',
    magicType: 'jelly_bonus',
    cost: 7500,
    requireFloor: 'study',
    jellyPerSec: 15.0,
    heartPerPet: 5,
    color: '#FFFFFF',
    accent: '#FFD4DC',
    floor: 'study',
    spot: { x: 185, y: 308 },
    favSnack: '따뜻한 캣밀크',
    quotes: [
      '복실복실 내 털에 얼굴 묻어봐 ❄️',
      '새 모자나 리본 씌워줄래 냥? 🎀',
      '공주님 대접 해줄게, 이리 와~',
      '오늘은 맛있는 거 먹기로 약속!',
      '하얗고 포근한 꿈만 꾸길 바래 냥'
    ],
    diaries: [
      { lv: 1, title: '솜사탕이 아니야 냥!', text: '자꾸 친구들이 나를 푹신한 쿠션으로 착각하고 기대 냥. 그래도 따뜻하니까 봐줄게!' },
      { lv: 3, title: '분홍 리본의 날', text: '엄마가 골라준 예쁜 모자를 쓰고 거울을 봤어 냥. 우리 셰어하우스 최고 멋쟁이지?' },
      { lv: 5, title: '작은 동화 속 나라', text: '우리 집이 점점 예쁜 동화책 속처럼 변하고 있어 냥. 모두 엄마의 정성 덕분이야.' }
    ]
  },
  {
    id: 'bori',
    name: '보리',
    breed: '고등어 태비',
    tag: '정원 탐험가',
    personality: '호기심 많은 나비사냥꾼',
    magicTitle: '더블 머지 행운',
    magicDesc: '머지할 때마다 보너스 발바닥 젤리 🐾+6 획득',
    magicType: 'merge_jelly',
    cost: 12000,
    requireFloor: 'terrace',
    jellyPerSec: 23.0,
    heartPerPet: 6,
    color: '#C7C9CE',
    accent: '#6E7480',
    floor: 'terrace',
    spot: { x: 118, y: 272 },
    favSnack: '바삭 멸치 붕어빵',
    quotes: [
      '숨은그림 찾기 같이 할래 냥? 🔍',
      '테라스에 나비가 날아왔어! 🦋',
      '우리 엄마 눈썰미가 최고야 ✨',
      '화분에 물 주고 오는 길이야 🌷',
      '오늘도 멋진 발견을 해보자 냥!'
    ],
    diaries: [
      { lv: 1, title: '꼬마 명탐정 등장', text: '테라스 구석구석 숨겨진 보물을 찾는 게 내 특기야 냥. 엄마랑 같이 찾으면 더 재밌겠지?' },
      { lv: 3, title: '틀린그림의 비밀', text: '두 그림을 꼼꼼히 비교하면 작은 차이가 쏙쏙 보여 냥. 엄마가 찾는 모습이 제일 멋져!' },
      { lv: 5, title: '보물보다 소중한 시간', text: '사실 내가 찾은 제일 큰 보물은 함께 보내는 이 소소한 순간이야 냥.' }
    ]
  },
  {
    id: 'peach',
    name: '복숭아',
    breed: '크림 칼리코 아기냥',
    tag: '별빛 막내요정',
    personality: '사랑둥이 막내',
    magicTitle: '별빛 에너지 샘',
    magicDesc: '에너지 최대치 +20 증가 & 자동 회복 속도 향상',
    magicType: 'max_energy',
    cost: 20000,
    requireFloor: 'terrace',
    jellyPerSec: 36.0,
    heartPerPet: 8,
    color: '#FFE5EC',
    accent: '#FFA8B8',
    floor: 'terrace',
    spot: { x: 248, y: 280 },
    favSnack: '특제 연어 츄르',
    quotes: [
      '삐약! 엄마 사랑해 냥! 🍑',
      '별빛 테라스에서 소원 빌었어 ⭐',
      '안아줘 안아줘~ 포근해 💕',
      '형아 누나들이 나 엄청 예뻐해줘!',
      '엄마가 제일 좋아! 우주만큼 냥! 🌟'
    ],
    diaries: [
      { lv: 1, title: '아장아장 첫 걸음', text: '셰어하우스 막내로 왔어 냥! 아직 발바닥 젤리가 핑크빛 말랑말랑해.' },
      { lv: 3, title: '다 같이 낮잠 시간', text: '모찌 형아 배 위에 올라가서 쿨쿨 잤어 냥. 모두가 함께 있어서 외롭지 않아!' },
      { lv: 5, title: '영원한 냥이네 가족', text: '여덟 마리 모두가 엄마를 응원해 냥! 오늘도 내일도, 행복만 가득하길!' }
    ]
  }
];

// 고양이 코스튬(옷장) 아이템 — 착용 시 소소한 수익 보너스!
export const COSTUMES = [
  { id: 'none', name: '기본 모습', icon: '🐱', costType: 'jelly', cost: 0, bonusPct: 0, desc: '자연스러운 그대로의 모습' },
  { id: 'ribbon', name: '핑크 리본', icon: '🎀', costType: 'jelly', cost: 320, bonusPct: 5, desc: '귀 옆에 살포시 얹는 파스텔 리본 (수익 +5%)' },
  { id: 'chef', name: '꼬마 셰프 모자', icon: '👨‍🍳', costType: 'stars', cost: 40, bonusPct: 8, desc: '마법 스프를 끓이는 하얀 셰프 모자 (수익 +8%)' },
  { id: 'strawhat', name: '햇살 밀짚모자', icon: '👒', costType: 'jelly', cost: 850, bonusPct: 10, desc: '꽃 장식이 달린 포근한 밀짚모자 (수익 +10%)' },
  { id: 'flower', name: '데이지 화관', icon: '🌸', costType: 'stars', cost: 75, bonusPct: 12, desc: '봄꽃을 엮어 만든 아기자기 화관 (수익 +12%)' },
  { id: 'glasses', name: '동글 학자 안경', icon: '👓', costType: 'jelly', cost: 1450, bonusPct: 14, desc: '똑똑해 보이는 동그란 금테 안경 (수익 +14%)' },
  { id: 'wizard', name: '별빛 마법사 모자', icon: '🧙', costType: 'stars', cost: 120, bonusPct: 18, desc: '반짝이는 별이 수놓인 꼬깔 마법 모자 (수익 +18%)' },
  { id: 'crown', name: '황금 미니 왕관', icon: '👑', costType: 'stars', cost: 180, bonusPct: 22, desc: '우리 집 주인공을 위한 반짝 왕관 (수익 +22%)' }
];

// 셰어하우스 3개 층 확장 시스템 (소망 별 ⭐로 해금!)
export const HOUSE_FLOORS = [
  {
    id: 'kitchen',
    name: '1층 · 마법의 부엌',
    shortName: '1층 부엌',
    icon: '🍲',
    unlockStars: 0,
    desc: '보글보글 마법 가마솥과 따뜻한 다락방 거실',
    cats: ['mochi', 'oreo', 'kong']
  },
  {
    id: 'study',
    name: '2층 · 햇살 독서실',
    shortName: '2층 독서실',
    icon: '📚',
    unlockStars: 90,
    desc: '포근한 레시피 책장과 햇살 창가 휴식 공간 (구름이·라떼·눈송이 입양 해금!)',
    cats: ['cloud', 'latte', 'snow']
  },
  {
    id: 'terrace',
    name: '3층 · 별빛 꽃 테라스',
    shortName: '3층 테라스',
    icon: '🌸',
    unlockStars: 240,
    desc: '꽃덩굴과 반짝 별빛 아래 나비가 날아드는 정원 (보리·복숭아 입양 해금!)',
    cats: ['bori', 'peach']
  }
];

// 마법의 레시피 머지 체인 (3계열 × 5~6단계)
export const MERGE_CHAINS = {
  soup: {
    id: 'soup',
    name: '마법 스프',
    generatorName: '마법 가마솥',
    generatorIcon: '🫖',
    tint: '#FFE8D6',
    accent: '#D96B38',
    items: [
      { level: 1, id: 'soup_1', name: '새싹 허브', icon: '🌱', desc: '향긋한 숲속 어린 잎사귀' },
      { level: 2, id: 'soup_2', name: '아기 당근', icon: '🥕', desc: '아삭아삭 달콤한 미니 당근' },
      { level: 3, id: 'soup_3', name: '송이 버섯', icon: '🍄', desc: '숲속 이슬 먹고 자란 통통 버섯' },
      { level: 4, id: 'soup_4', name: '달콤 단호박', icon: '🎃', desc: '포슬포슬 노란 꿀단호박' },
      { level: 5, id: 'soup_5', name: '따끈 호박죽', icon: '🥣', desc: '부드럽게 끓여낸 엄마표 호박죽' },
      { level: 6, id: 'soup_6', name: '마법의 황금 스프', icon: '🍲', desc: '한 숟갈에 피로가 녹는 전설의 스프 ✨' }
    ]
  },
  bakery: {
    id: 'bakery',
    name: '달콤 베이커리',
    generatorName: '오븐 바구니',
    generatorIcon: '🧺',
    tint: '#FFE6EE',
    accent: '#D45274',
    items: [
      { level: 1, id: 'bakery_1', name: '고소한 밀가루', icon: '🌾', desc: '보송보송 갓 빻은 황금 밀' },
      { level: 2, id: 'bakery_2', name: '버터 크루아상', icon: '🥐', desc: '바삭하고 고소한 초승달 빵' },
      { level: 3, id: 'bakery_3', name: '딸기 머핀', icon: '🧁', desc: '핑크 생크림이 올라간 머핀' },
      { level: 4, id: 'bakery_4', name: '생크림 케이크', icon: '🍰', desc: '달콤한 딸기 한 조각 케이크' },
      { level: 5, id: 'bakery_5', name: '냥이 마카롱 타워', icon: '🎂', desc: '파스텔 마카롱이 쌓인 꿈의 디저트 ✨' }
    ]
  },
  tea: {
    id: 'tea',
    name: '힐링 티타임',
    generatorName: '찻잎 주전자',
    generatorIcon: '🍵',
    tint: '#E2F4E9',
    accent: '#3F8459',
    items: [
      { level: 1, id: 'tea_1', name: '향긋한 찻잎', icon: '🍃', desc: '아침 햇살 머금은 어린 찻잎' },
      { level: 2, id: 'tea_2', name: '캐모마일 티', icon: '🫖', desc: '마음이 차분해지는 따뜻한 꽃차' },
      { level: 3, id: 'tea_3', name: '꿀 레몬에이드', icon: '🍋', desc: '상큼달콤 비타민 충전 한 잔' },
      { level: 4, id: 'tea_4', name: '딸기 밀크티', icon: '🧋', desc: '부드러운 우유와 딸기 과육 듬뿍' },
      { level: 5, id: 'tea_5', name: '별빛 매직 포션', icon: '✨', desc: '소원이 이루어지는 반짝이는 차 🪄' }
    ]
  }
};

export function getMergeItemMeta(itemId) {
  for (const chain of Object.values(MERGE_CHAINS)) {
    const found = chain.items.find(it => it.id === itemId);
    if (found) return { ...found, chainId: chain.id, chainName: chain.name, tint: chain.tint, accent: chain.accent, maxLevel: chain.items.length };
  }
  return null;
}

export const FURNITURE_CATEGORIES = [
  { id: 'wallpaper', label: '벽지·바닥', icon: '🎨' },
  { id: 'window', label: '창문·커튼', icon: '🪟' },
  { id: 'cattower', label: '캣타워·집', icon: '🏠' },
  { id: 'rug', label: '러그·쿠션', icon: '🧶' },
  { id: 'plant', label: '화분·조명', icon: '🌷' },
  { id: 'prop', label: '작은 소품', icon: '☕' }
];

export const FURNITURE = [
  // Wallpaper
  { id: 'wall_cream', category: 'wallpaper', name: '크림 버터 다락방', desc: '포근하고 아늑한 기본 크림 톤 벽지', cost: 0, jellyPerSec: 0, previewColor: '#FFF3E4' },
  { id: 'wall_peach', category: 'wallpaper', name: '복숭아 꽃무늬 벽지', desc: '잔잔한 살구빛 도트와 작은 꽃무늬', cost: 320, jellyPerSec: 0.9, previewColor: '#FFE4DC' },
  { id: 'wall_mint', category: 'wallpaper', name: '세이지 민트 코티지', desc: '산뜻하고 편안한 파스텔 민트 스트라이프', cost: 1100, jellyPerSec: 2.4, previewColor: '#E1F2E8' },
  { id: 'wall_lavender', category: 'wallpaper', name: '라벤더 별빛 벽지', desc: '몽글몽글 꿈꾸는 듯한 연보라 별 패턴', cost: 2800, jellyPerSec: 5.2, previewColor: '#ECE4F8' },

  // Window
  { id: 'win_basic', category: 'window', name: '원목 격자 창문', desc: '햇살이 스며드는 따뜻한 나무 창문', cost: 0, jellyPerSec: 0, previewColor: '#E4C3A2' },
  { id: 'win_lace', category: 'window', name: '레이스 리본 커튼', desc: '살랑살랑 흔들리는 핑크 리본 레이스', cost: 420, jellyPerSec: 1.2, previewColor: '#FFD6E0' },
  { id: 'win_arch', category: 'window', name: '동화 아치형 창문', desc: '그림책 속 다락방 같은 둥근 아치 창', cost: 1450, jellyPerSec: 3.1, previewColor: '#FCE3B4' },
  { id: 'win_flower', category: 'window', name: '꽃덩굴 온실 창문', desc: '창틀에 작은 꽃과 잎이 감긴 정원 창', cost: 3400, jellyPerSec: 6.4, previewColor: '#CBE8D0' },

  // Cat tower
  { id: 'tower_box', category: 'cattower', name: '포근한 종이상자 집', desc: '고양이들이 제일 사랑하는 택배 상자', cost: 0, jellyPerSec: 0, previewColor: '#E6C29F' },
  { id: 'tower_wood', category: 'cattower', name: '원목 미니 캣타워', desc: '스크래처와 푹신한 해먹이 달린 캣타워', cost: 560, jellyPerSec: 1.5, previewColor: '#DFB68C' },
  { id: 'tower_berry', category: 'cattower', name: '딸기 크림 숨숨집', desc: '달콤한 딸기 모양의 폭신한 패브릭 집', cost: 1850, jellyPerSec: 3.8, previewColor: '#FFB7C5' },
  { id: 'tower_cloud', category: 'cattower', name: '구름 2단 캣타워', desc: '하늘 구름 발판과 별 장식이 달린 타워', cost: 4200, jellyPerSec: 7.8, previewColor: '#D8ECFF' },

  // Rug
  { id: 'rug_none', category: 'rug', name: '원목 마루 그대로', desc: '따뜻한 결이 살아있는 기본 마루 바닥', cost: 0, jellyPerSec: 0, previewColor: '#E9C9A6' },
  { id: 'rug_knit', category: 'rug', name: '손뜨개 동그란 러그', desc: '한 땀 한 땀 정성스레 뜬 크림 러그', cost: 280, jellyPerSec: 0.8, previewColor: '#FFF0D6' },
  { id: 'rug_paw', category: 'rug', name: '발바닥 폭신 러그', desc: '핑크 젤리가 포인트인 극세사 러그', cost: 980, jellyPerSec: 2.2, previewColor: '#FFDCE5' },
  { id: 'rug_flower', category: 'rug', name: '데이지 꽃밭 러그', desc: '방 안에 작은 봄을 데려오는 꽃 러그', cost: 2500, jellyPerSec: 4.8, previewColor: '#FFF5B8' },

  // Plant & Lamp
  { id: 'plant_none', category: 'plant', name: '깔끔한 코너', desc: '여백의 미가 있는 심플한 공간', cost: 0, jellyPerSec: 0, previewColor: '#F3E5D8' },
  { id: 'plant_tulip', category: 'plant', name: '노란 튤립 화분', desc: '보기만 해도 기분 좋아지는 봉오리 화분', cost: 480, jellyPerSec: 1.3, previewColor: '#FFE58A' },
  { id: 'plant_lamp', category: 'plant', name: '달빛 스탠드 조명', desc: '밤에도 은은하게 방을 밝혀주는 무드등', cost: 1550, jellyPerSec: 3.3, previewColor: '#FFF1B8' },
  { id: 'plant_fairy', category: 'plant', name: '반짝이 전구 & 화분', desc: '초록 잎사귀와 따뜻한 꼬마전구 장식', cost: 3800, jellyPerSec: 7.2, previewColor: '#C5E6C7' },

  // Props
  { id: 'prop_yarn', category: 'prop', name: '분홍 털실 바구니', desc: '고양이들이 굴리고 노는 뜨개 바구니', cost: 0, jellyPerSec: 0, previewColor: '#FFC4D6' },
  { id: 'prop_tea', category: 'prop', name: '엄마의 티타임 트레이', desc: '따뜻한 허브티와 갓 구운 쿠키 한 접시', cost: 680, jellyPerSec: 1.8, previewColor: '#FFE3C2' },
  { id: 'prop_books', category: 'prop', name: '미니 그림책 책장', desc: '파스텔 동화책과 곰인형이 놓인 선반', cost: 2100, jellyPerSec: 4.2, previewColor: '#D4E4F7' },
  { id: 'prop_musicbox', category: 'prop', name: '회전목마 오르골', desc: '잔잔한 자장가가 들릴 듯한 예쁜 오르골', cost: 4800, jellyPerSec: 9.0, previewColor: '#F6D8F4' }
];

export const SNACKS = [
  { id: 'snack_milk', name: '따뜻한 캣밀크', icon: '🥛', cost: 75, exp: 20, hearts: 6, desc: '모든 고양이 친밀도 +20, 하트 +6' },
  { id: 'snack_fish', name: '바삭 멸치 붕어빵', icon: '🐟', cost: 190, exp: 52, hearts: 15, desc: '모든 고양이 친밀도 +52, 하트 +15' },
  { id: 'snack_churu', name: '특제 연어 츄르', icon: '🍤', cost: 420, exp: 120, hearts: 36, desc: '모든 고양이 친밀도 +120, 하트 +36' }
];

// 매일 자정 리셋되는 일일 퀘스트 6종!
export const DAILY_QUESTS = [
  {
    id: 'dq_merge',
    icon: '🍲',
    title: '마법 재료 20번 합성하기',
    desc: '마법요리 보드에서 같은 재료를 합쳐보세요',
    target: 20,
    getVal: s => s.daily?.merges || 0,
    rewardStars: 8,
    rewardJelly: 120,
    rewardEnergy: 6
  },
  {
    id: 'dq_orders',
    icon: '📦',
    title: '고양이 주문 4건 배달하기',
    desc: '손님 냥이들이 기다리는 요리를 완성해요',
    target: 4,
    getVal: s => s.daily?.orders || 0,
    rewardStars: 12,
    rewardJelly: 180,
    rewardEnergy: 8
  },
  {
    id: 'dq_hidden',
    icon: '🔍',
    title: '오늘의 숨은그림 1판 클리어',
    desc: '매일 바뀌는 숨은그림 퍼즐에 도전해요',
    target: 1,
    getVal: s => (s.daily?.completedHidden || []).length,
    rewardStars: 10,
    rewardJelly: 140,
    rewardEnergy: 12
  },
  {
    id: 'dq_diff',
    icon: '👀',
    title: '오늘의 틀린그림 1판 클리어',
    desc: '매의 눈으로 미묘한 차이를 찾아내요',
    target: 1,
    getVal: s => (s.daily?.completedDiff || []).length,
    rewardStars: 10,
    rewardJelly: 140,
    rewardEnergy: 12
  },
  {
    id: 'dq_care',
    icon: '💕',
    title: '고양이 교감 12회 (쓰담·간식)',
    desc: '냥이들을 쓰다듬거나 간식을 선물해요',
    target: 12,
    getVal: s => (s.daily?.pets || 0) + (s.daily?.snacks || 0) * 3,
    rewardStars: 7,
    rewardJelly: 130,
    rewardEnergy: 5
  },
  {
    id: 'dq_puzzle_master',
    icon: '🌟',
    title: '오늘의 그림찾기 총 3판 클리어',
    desc: '숨은그림·틀린그림 합쳐서 3스테이지 정복!',
    target: 3,
    getVal: s => (s.daily?.completedHidden || []).length + (s.daily?.completedDiff || []).length,
    rewardStars: 16,
    rewardJelly: 240,
    rewardEnergy: 15
  }
];

// 일일 퀘스트 완료 개수별 보물상자 마일스톤 (2 / 4 / 6)
export const DAILY_MILESTONES = [
  { id: 'ms_2', need: 2, icon: '🎁', label: '작은 선물', rewardStars: 8, rewardJelly: 150, rewardEnergy: 10, rewardHearts: 6 },
  { id: 'ms_4', need: 4, icon: '🎀', label: '반짝 상자', rewardStars: 16, rewardJelly: 320, rewardEnergy: 15, rewardHearts: 12 },
  { id: 'ms_6', need: 6, icon: '👑', label: '황금 보물', rewardStars: 32, rewardJelly: 650, rewardEnergy: 25, rewardHearts: 25 }
];

// 단계별 장기 업적 (진행도 바 + 브론즈/실버/골드 티어!)
export const ACHIEVEMENTS = [
  // 머지 시리즈
  { id: 'ach_merge_30', tier: 'bronze', title: '마법 요리 입문', desc: '재료 30번 머지(합성)하기', target: 30, getVal: s => s.stats.totalMerges || 0, rewardJelly: 140, rewardStars: 10, rewardHearts: 8 },
  { id: 'ach_merge_120', tier: 'silver', title: '손맛의 달인 셰프', desc: '재료 120번 머지(합성)하기', target: 120, getVal: s => s.stats.totalMerges || 0, rewardJelly: 420, rewardStars: 24, rewardHearts: 20 },
  { id: 'ach_merge_350', tier: 'gold', title: '전설의 가마솥 마스터', desc: '재료 350번 머지(합성)하기', target: 350, getVal: s => s.stats.totalMerges || 0, rewardJelly: 1100, rewardStars: 55, rewardHearts: 45 },

  // 주문 배달 시리즈
  { id: 'ach_order_10', tier: 'bronze', title: '단골 손님 맞이', desc: '고양이 주문 10번 배달하기', target: 10, getVal: s => s.stats.ordersCompleted || 0, rewardJelly: 220, rewardStars: 14, rewardHearts: 12 },
  { id: 'ach_order_35', tier: 'silver', title: '소문난 마법 식당', desc: '고양이 주문 35번 배달하기', target: 35, getVal: s => s.stats.ordersCompleted || 0, rewardJelly: 680, rewardStars: 32, rewardHearts: 30 },
  { id: 'ach_order_100', tier: 'gold', title: '미슐랭 냥이 레스토랑', desc: '고양이 주문 100번 배달하기', target: 100, getVal: s => s.stats.ordersCompleted || 0, rewardJelly: 1800, rewardStars: 70, rewardHearts: 65 },

  // 그림찾기 시리즈
  { id: 'ach_hidden_3', tier: 'bronze', title: '숨바꼭질 수습 탐정', desc: '숨은그림 찾기 3회 클리어', target: 3, getVal: s => s.stats.hiddenClearedCount || 0, rewardJelly: 180, rewardStars: 14, rewardHearts: 12 },
  { id: 'ach_hidden_12', tier: 'silver', title: '보물찾기 베테랑', desc: '숨은그림 찾기 12회 클리어', target: 12, getVal: s => s.stats.hiddenClearedCount || 0, rewardJelly: 620, rewardStars: 36, rewardHearts: 35 },
  { id: 'ach_diff_3', tier: 'bronze', title: '매의 눈 입문', desc: '틀린그림 찾기 3회 클리어', target: 3, getVal: s => s.stats.diffClearedCount || 0, rewardJelly: 180, rewardStars: 14, rewardHearts: 12 },
  { id: 'ach_diff_12', tier: 'silver', title: '꼼꼼함의 끝판왕', desc: '틀린그림 찾기 12회 클리어', target: 12, getVal: s => s.stats.diffClearedCount || 0, rewardJelly: 650, rewardStars: 38, rewardHearts: 38 },
  { id: 'ach_perfect_5', tier: 'gold', title: '퍼펙트 명탐정', desc: '오답 3회 이하 퍼펙트 클리어 5회', target: 5, getVal: s => s.stats.perfectPuzzleCount || 0, rewardJelly: 780, rewardStars: 45, rewardHearts: 40 },

  // 하우스 & 가족 & 꾸미기
  { id: 'ach_floor_2', tier: 'silver', title: '2층 독서실 오픈', desc: '셰어하우스 2층 해금하기', target: 1, getVal: s => (s.unlockedFloors || []).includes('study') ? 1 : 0, rewardJelly: 480, rewardStars: 15, rewardHearts: 25 },
  { id: 'ach_floor_3', tier: 'gold', title: '3층 별빛 테라스', desc: '셰어하우스 3층 해금하기', target: 1, getVal: s => (s.unlockedFloors || []).includes('terrace') ? 1 : 0, rewardJelly: 1200, rewardStars: 30, rewardHearts: 50 },
  { id: 'ach_pet_40', tier: 'bronze', title: '다정한 손길', desc: '고양이 40번 쓰다듬기', target: 40, getVal: s => s.stats.totalPets || 0, rewardJelly: 160, rewardStars: 10, rewardHearts: 16 },
  { id: 'ach_pet_200', tier: 'silver', title: '프로 집사의 품격', desc: '고양이 200번 쓰다듬기', target: 200, getVal: s => s.stats.totalPets || 0, rewardJelly: 650, rewardStars: 28, rewardHearts: 45 },
  { id: 'ach_costume_3', tier: 'bronze', title: '귀여운 코디네이터', desc: '고양이 코스튬 3종 모으기', target: 3, getVal: s => Math.max(0, (s.ownedCostumes || []).filter(c => c !== 'none').length), rewardJelly: 320, rewardStars: 18, rewardHearts: 20 },
  { id: 'ach_costume_all', tier: 'gold', title: '냥이 패션쇼 디렉터', desc: '모든 코스튬(7종) 수집하기', target: 7, getVal: s => Math.max(0, (s.ownedCostumes || []).filter(c => c !== 'none').length), rewardJelly: 1600, rewardStars: 60, rewardHearts: 60 },
  { id: 'ach_cats_4', tier: 'silver', title: '북적북적 셰어하우스', desc: '고양이 4마리 가족 되기', target: 4, getVal: s => s.ownedCats.length, rewardJelly: 550, rewardStars: 26, rewardHearts: 30 },
  { id: 'ach_cats_8', tier: 'gold', title: '완벽한 냥이네 가족', desc: '모든 고양이(8마리) 만나기', target: 8, getVal: s => s.ownedCats.length, rewardJelly: 2600, rewardStars: 85, rewardHearts: 100 },
  { id: 'ach_recipes_all', tier: 'gold', title: '마법 레시피 백과사전', desc: '모든 요리 레시피(16종) 발견하기', target: 16, getVal: s => (s.discoveredRecipes || []).length, rewardJelly: 1500, rewardStars: 65, rewardHearts: 60 },
  { id: 'ach_streak_3', tier: 'silver', title: '꾸준한 힐링 루틴', desc: '일일 퀘스트 올클리어 3회 달성', target: 3, getVal: s => s.stats.dailyAllClearCount || 0, rewardJelly: 700, rewardStars: 40, rewardHearts: 40 }
].map(a => ({ ...a, check: s => a.getVal(s) >= a.target }));

export function getChefRank(state) {
  const score =
    (state.ownedCats?.length || 1) * 18 +
    ((state.unlockedFloors?.length || 1) - 1) * 35 +
    (state.stats?.ordersCompleted || 0) * 3 +
    ((state.stats?.hiddenClearedCount || 0) + (state.stats?.diffClearedCount || 0)) * 5 +
    (state.discoveredRecipes?.length || 0) * 4 +
    (state.ownedFurniture?.length || 0) * 3;

  const ranks = [
    { lv: 1, min: 0, title: '초보 냥집사' },
    { lv: 2, min: 45, title: '수습 스프셰프' },
    { lv: 3, min: 110, title: '다정한 파티시에' },
    { lv: 4, min: 200, title: '마법 레시피 연구가' },
    { lv: 5, min: 320, title: '셰어하우스 매니저' },
    { lv: 6, min: 480, title: '별빛 가마솥 장인' },
    { lv: 7, min: 680, title: '전설의 힐링 마스터' }
  ];
  let cur = ranks[0];
  for (const r of ranks) {
    if (score >= r.min) cur = r;
  }
  return cur;
}

export function getMaxEnergy(state) {
  return state.ownedCats.includes('peach') ? 70 : 50;
}

export function getExpForLevel(lv) {
  return Math.floor(45 * Math.pow(1.48, lv - 1));
}

export function getCatLevelInfo(exp = 0) {
  let lv = 1;
  let remaining = exp;
  while (lv < 10) {
    const needed = getExpForLevel(lv);
    if (remaining >= needed) {
      remaining -= needed;
      lv++;
    } else {
      return { lv, current: remaining, needed, pct: Math.min(100, Math.round((remaining / needed) * 100)) };
    }
  }
  return { lv: 10, current: 1, needed: 1, pct: 100 };
}

export function getCatEffectiveRate(cat, state) {
  const { lv } = getCatLevelInfo(state.catExp?.[cat.id] || 0);
  const costumeId = state.catCostumes?.[cat.id] || 'none';
  const costume = COSTUMES.find(c => c.id === costumeId);
  const costumeMult = 1 + ((costume?.bonusPct || 0) / 100);
  return Number((cat.jellyPerSec * (1 + (lv - 1) * 0.14) * costumeMult).toFixed(1));
}

export function getIncomePerSec(state) {
  let total = 0;
  for (const catId of state.ownedCats) {
    const cat = CATS.find(c => c.id === catId);
    if (cat) total += getCatEffectiveRate(cat, state);
  }
  for (const furnId of Object.values(state.equipped || {})) {
    const f = FURNITURE.find(item => item.id === furnId);
    if (f) total += f.jellyPerSec;
  }
  const extraFloors = Math.max(0, (state.unlockedFloors?.length || 1) - 1);
  total += extraFloors * 3.0;
  return Number(total.toFixed(1));
}

export function formatNum(n) {
  const num = Math.floor(n);
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 10000) return (num / 1000).toFixed(1) + 'K';
  return num.toLocaleString('ko-KR');
}
