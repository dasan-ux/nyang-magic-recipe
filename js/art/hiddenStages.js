// 냥이네 마법의 레시피 - 매일 바뀌는 중급 난이도 수채화 숨은그림 찾기 일일 퍼즐 생성기

export function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayDisplayLabel() {
  const d = new Date();
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]})`;
}

export function getTimeUntilMidnightLabel() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((next - now) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  return `${h}시간 ${String(m).padStart(2, '0')}분`;
}

// 결정론적 날짜 시드 PRNG
export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(seedStr) {
  let a = hashString(seedStr) || 123456789;
  return function rng() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// 숨은그림 풀 (22종: 요리 소품 17 + 숨은 냥이 5)
const ITEM_POOL = [
  { key: 'soup_1', name: '새싹 허브', img: './assets/items/soup_1.png' },
  { key: 'soup_2', name: '아기 당근', img: './assets/items/soup_2.png' },
  { key: 'soup_3', name: '송이 버섯', img: './assets/items/soup_3.png' },
  { key: 'soup_4', name: '꿀 단호박', img: './assets/items/soup_4.png' },
  { key: 'soup_5', name: '따끈 호박죽', img: './assets/items/soup_5.png' },
  { key: 'soup_6', name: '황금 스프', img: './assets/items/soup_6.png' },
  { key: 'bakery_1', name: '밀가루 자루', img: './assets/items/bakery_1.png' },
  { key: 'bakery_2', name: '크루아상', img: './assets/items/bakery_2.png' },
  { key: 'bakery_3', name: '딸기 머핀', img: './assets/items/bakery_3.png' },
  { key: 'bakery_4', name: '딸기 케이크', img: './assets/items/bakery_4.png' },
  { key: 'bakery_5', name: '마카롱 타워', img: './assets/items/bakery_5.png' },
  { key: 'tea_1', name: '향긋한 찻잎', img: './assets/items/tea_1.png' },
  { key: 'tea_2', name: '캐모마일 티', img: './assets/items/tea_2.png' },
  { key: 'tea_3', name: '레몬에이드', img: './assets/items/tea_3.png' },
  { key: 'tea_4', name: '딸기 밀크티', img: './assets/items/tea_4.png' },
  { key: 'tea_5', name: '별빛 포션', img: './assets/items/tea_5.png' },
  { key: 'gen_tea', name: '꽃 찻주전자', img: './assets/items/gen_tea.png' },
  { key: 'gen_bakery', name: '빵 바구니', img: './assets/items/gen_bakery.png' },
  { key: 'gen_soup', name: '미니 가마솥', img: './assets/items/gen_soup.png' },
  { key: 'cat_peach', name: '숨은 복숭아', img: './assets/cats/peach.png', isCat: true },
  { key: 'cat_oreo', name: '숨은 오레오', img: './assets/cats/oreo.png', isCat: true },
  { key: 'cat_kong', name: '숨은 콩이', img: './assets/cats/kong.png', isCat: true },
  { key: 'cat_cloud', name: '숨은 구름이', img: './assets/cats/cloud.png', isCat: true },
  { key: 'cat_bori', name: '숨은 보리', img: './assets/cats/bori.png', isCat: true }
];

// 배경별 정밀 은신 스팟 (380x300 기준, 서로 겹치지 않는 19개 자연스러운 자리)
const SCENE_TEMPLATES = [
  {
    sceneId: 'kitchen_day',
    title: '햇살 가득 마법의 부엌',
    bgImg: './assets/bg/kitchen.jpg',
    icon: './assets/items/soup_6.png',
    themeColor: '#FFE8D6',
    spots: [
      { x: 46, y: 112 }, { x: 82, y: 136 }, { x: 44, y: 196 }, { x: 88, y: 214 },
      { x: 54, y: 266 }, { x: 126, y: 162 }, { x: 146, y: 248 }, { x: 184, y: 274 },
      { x: 224, y: 164 }, { x: 258, y: 40 }, { x: 306, y: 38 }, { x: 286, y: 120 },
      { x: 344, y: 102 }, { x: 346, y: 158 }, { x: 280, y: 184 }, { x: 334, y: 214 },
      { x: 264, y: 242 }, { x: 320, y: 266 }, { x: 162, y: 110 }
    ]
  },
  {
    sceneId: 'kitchen_sunset',
    title: '노을빛 다락방 베이커리',
    bgImg: './assets/bg/kitchen_sunset.jpg',
    icon: './assets/items/bakery_5.png',
    themeColor: '#FFE0D8',
    spots: [
      { x: 50, y: 110 }, { x: 86, y: 148 }, { x: 38, y: 204 }, { x: 96, y: 226 },
      { x: 64, y: 270 }, { x: 134, y: 166 }, { x: 152, y: 256 }, { x: 204, y: 278 },
      { x: 236, y: 164 }, { x: 236, y: 42 }, { x: 294, y: 40 }, { x: 294, y: 126 },
      { x: 350, y: 108 }, { x: 338, y: 164 }, { x: 276, y: 194 }, { x: 344, y: 222 },
      { x: 272, y: 248 }, { x: 312, y: 274 }, { x: 116, y: 98 }
    ]
  },
  {
    sceneId: 'study_day',
    title: '햇살 스며드는 레시피 서재',
    bgImg: './assets/bg/study.jpg',
    icon: './assets/items/tea_2.png',
    themeColor: '#E5F2E4',
    spots: [
      { x: 46, y: 92 }, { x: 76, y: 136 }, { x: 52, y: 184 }, { x: 78, y: 232 },
      { x: 114, y: 74 }, { x: 136, y: 128 }, { x: 122, y: 174 }, { x: 146, y: 218 },
      { x: 192, y: 158 }, { x: 214, y: 206 }, { x: 188, y: 246 }, { x: 256, y: 156 },
      { x: 294, y: 172 }, { x: 344, y: 178 }, { x: 344, y: 68 }, { x: 312, y: 232 },
      { x: 248, y: 266 }, { x: 144, y: 268 }, { x: 60, y: 272 }
    ]
  },
  {
    sceneId: 'study_rain',
    title: '빗소리 들리는 오후의 서재',
    bgImg: './assets/bg/study_rain.jpg',
    icon: './assets/items/tea_4.png',
    themeColor: '#DCECF9',
    spots: [
      { x: 48, y: 98 }, { x: 72, y: 146 }, { x: 48, y: 194 }, { x: 82, y: 236 },
      { x: 120, y: 76 }, { x: 140, y: 134 }, { x: 118, y: 182 }, { x: 152, y: 222 },
      { x: 196, y: 162 }, { x: 222, y: 210 }, { x: 184, y: 252 }, { x: 262, y: 154 },
      { x: 304, y: 176 }, { x: 348, y: 184 }, { x: 342, y: 72 }, { x: 320, y: 236 },
      { x: 254, y: 272 }, { x: 148, y: 274 }, { x: 52, y: 270 }
    ]
  },
  {
    sceneId: 'study_night',
    title: '달빛 가득한 밤의 도서관',
    bgImg: './assets/bg/study_night.jpg',
    icon: './assets/items/tea_5.png',
    themeColor: '#E8E0F8',
    spots: [
      { x: 50, y: 94 }, { x: 78, y: 140 }, { x: 46, y: 190 }, { x: 80, y: 238 },
      { x: 116, y: 78 }, { x: 138, y: 130 }, { x: 124, y: 178 }, { x: 148, y: 224 },
      { x: 190, y: 162 }, { x: 218, y: 212 }, { x: 192, y: 254 }, { x: 258, y: 158 },
      { x: 298, y: 174 }, { x: 346, y: 180 }, { x: 340, y: 66 }, { x: 316, y: 234 },
      { x: 244, y: 270 }, { x: 140, y: 272 }, { x: 58, y: 272 }
    ]
  },
  {
    sceneId: 'terrace_day',
    title: '꽃피는 햇살 테라스 정원',
    bgImg: './assets/bg/terrace.jpg',
    icon: './assets/items/gen_bakery.png',
    themeColor: '#E3F5E6',
    spots: [
      { x: 44, y: 176 }, { x: 44, y: 236 }, { x: 94, y: 256 }, { x: 144, y: 198 },
      { x: 158, y: 154 }, { x: 186, y: 216 }, { x: 156, y: 266 }, { x: 216, y: 256 },
      { x: 246, y: 184 }, { x: 264, y: 128 }, { x: 238, y: 74 }, { x: 296, y: 108 },
      { x: 304, y: 186 }, { x: 348, y: 164 }, { x: 346, y: 218 }, { x: 312, y: 256 },
      { x: 270, y: 274 }, { x: 96, y: 154 }, { x: 192, y: 118 }
    ]
  },
  {
    sceneId: 'terrace_night',
    title: '별빛이 내리는 밤 테라스',
    bgImg: './assets/bg/terrace_night.jpg',
    icon: './assets/items/gen_tea.png',
    themeColor: '#E3DFF8',
    spots: [
      { x: 46, y: 180 }, { x: 48, y: 240 }, { x: 98, y: 258 }, { x: 142, y: 202 },
      { x: 162, y: 156 }, { x: 190, y: 220 }, { x: 160, y: 268 }, { x: 220, y: 258 },
      { x: 248, y: 188 }, { x: 262, y: 132 }, { x: 242, y: 76 }, { x: 298, y: 112 },
      { x: 306, y: 190 }, { x: 346, y: 166 }, { x: 344, y: 222 }, { x: 314, y: 260 },
      { x: 272, y: 274 }, { x: 92, y: 156 }, { x: 196, y: 120 }
    ]
  }
];

const TIER_CONFIGS = [
  {
    tier: 1,
    diffLabel: '★☆☆ 보통',
    diffClass: 'tier-1',
    targetCount: 8,
    decoyCount: 6,
    minSize: 21,
    maxSize: 25,
    hitRadius: 20,
    opacity: 0.87,
    silhouetteChecklist: false,
    freeHints: 2,
    rewardStars: 12,
    rewardJelly: 130,
    rewardEnergy: 12,
    rewardHearts: 8,
    replayStars: 3,
    replayJelly: 35,
    replayEnergy: 6
  },
  {
    tier: 2,
    diffLabel: '★★☆ 중급',
    diffClass: 'tier-2',
    targetCount: 9,
    decoyCount: 8,
    minSize: 19,
    maxSize: 23,
    hitRadius: 18,
    opacity: 0.81,
    silhouetteChecklist: true,
    freeHints: 2,
    rewardStars: 16,
    rewardJelly: 180,
    rewardEnergy: 15,
    rewardHearts: 12,
    replayStars: 4,
    replayJelly: 45,
    replayEnergy: 7
  },
  {
    tier: 3,
    diffLabel: '★★★ 마스터',
    diffClass: 'tier-3',
    targetCount: 10,
    decoyCount: 9,
    minSize: 17,
    maxSize: 22,
    hitRadius: 17,
    opacity: 0.76,
    silhouetteChecklist: true,
    freeHints: 2,
    rewardStars: 22,
    rewardJelly: 250,
    rewardEnergy: 18,
    rewardHearts: 16,
    replayStars: 5,
    replayJelly: 60,
    replayEnergy: 8
  }
];

const cache = new Map();

// 오늘 날짜(YYYY-MM-DD)에 맞는 3개의 일일 숨은그림 스테이지 반환
export function getDailyHiddenStages(dateKey = getTodayKey()) {
  if (cache.has(dateKey)) return cache.get(dateKey);

  const rng = createRng(`nyang-hidden-${dateKey}`);
  const pickedScenes = shuffleWithRng(SCENE_TEMPLATES, rng).slice(0, 3);

  const stages = pickedScenes.map((scene, idx) => {
    const cfg = TIER_CONFIGS[idx];
    const shuffledSpots = shuffleWithRng(scene.spots, rng);
    const shuffledItems = shuffleWithRng(ITEM_POOL, rng);

    const targetMeta = shuffledItems.slice(0, cfg.targetCount);
    const decoyMeta = shuffledItems.slice(cfg.targetCount, cfg.targetCount + cfg.decoyCount);

    const items = targetMeta.map((it, i) => {
      const sp = shuffledSpots[i];
      const jitterX = Math.round((rng() - 0.5) * 10);
      const jitterY = Math.round((rng() - 0.5) * 8);
      const baseSize = cfg.minSize + Math.round(rng() * (cfg.maxSize - cfg.minSize));
      const size = it.isCat ? baseSize + 4 : baseSize;
      const rot = Math.round((rng() - 0.5) * 34);
      return {
        id: `${it.key}_${i}`,
        name: it.name,
        img: it.img,
        x: Math.max(24, Math.min(356, sp.x + jitterX)),
        y: Math.max(24, Math.min(278, sp.y + jitterY)),
        size,
        rot,
        r: cfg.hitRadius,
        opacity: Number((cfg.opacity + (rng() - 0.5) * 0.08).toFixed(2))
      };
    });

    const decoys = decoyMeta.map((it, i) => {
      const sp = shuffledSpots[cfg.targetCount + i];
      if (!sp) return null;
      const jitterX = Math.round((rng() - 0.5) * 8);
      const jitterY = Math.round((rng() - 0.5) * 6);
      const size = (cfg.minSize + Math.round(rng() * (cfg.maxSize - cfg.minSize))) + (it.isCat ? 4 : 0);
      const rot = Math.round((rng() - 0.5) * 30);
      return {
        img: it.img,
        x: Math.max(24, Math.min(356, sp.x + jitterX)),
        y: Math.max(24, Math.min(278, sp.y + jitterY)),
        size,
        rot,
        opacity: Number((cfg.opacity - 0.02).toFixed(2))
      };
    }).filter(Boolean);

    return {
      id: `daily_hidden_${dateKey}_${idx + 1}`,
      slotIndex: idx + 1,
      dateKey,
      title: scene.title,
      subtitle: `${cfg.silhouetteChecklist ? '실루엣 힌트 · ' : ''}숨은 보물 ${cfg.targetCount}개 (미끼 소품 주의!)`,
      themeColor: scene.themeColor,
      icon: scene.icon,
      bgImg: scene.bgImg,
      ...cfg,
      items,
      decoys
    };
  });

  cache.set(dateKey, stages);
  return stages;
}

// 기존 참조 호환용 getter
export function getHiddenStageById(stageId, dateKey = getTodayKey()) {
  return getDailyHiddenStages(dateKey).find(s => s.id === stageId) || null;
}
