// 냥이네 마법의 레시피 - 매일 바뀌는 3가지 모드 수채화 숨은그림 찾기 (그림책 · 실루엣 · 수수께끼)

import { HIDDEN_ILLUSTRATIONS } from './puzzleArt.js';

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

// 배경별 정밀 은신 스팟 (380x300 기준, 서로 겹치지 않는 21개 자연스러운 자리)
const SCENE_TEMPLATES = [
  {
    sceneId: 'kitchen_day',
    title: '햇살 다락방 부엌',
    bgImg: './assets/bg/kitchen.jpg',
    icon: '🔑',
    themeColor: '#FFE8D6',
    spots: [
      { x: 42, y: 112 }, { x: 84, y: 138 }, { x: 42, y: 198 }, { x: 92, y: 218 },
      { x: 52, y: 268 }, { x: 128, y: 164 }, { x: 146, y: 248 }, { x: 188, y: 274 },
      { x: 228, y: 164 }, { x: 256, y: 38 }, { x: 308, y: 36 }, { x: 286, y: 118 },
      { x: 344, y: 98 }, { x: 348, y: 158 }, { x: 280, y: 186 }, { x: 334, y: 214 },
      { x: 264, y: 244 }, { x: 322, y: 268 }, { x: 162, y: 108 }, { x: 112, y: 48 },
      { x: 212, y: 78 }
    ]
  },
  {
    sceneId: 'kitchen_sunset',
    title: '노을빛 비밀 다락방',
    bgImg: './assets/bg/kitchen_sunset.jpg',
    icon: '✉️',
    themeColor: '#FFE0D8',
    spots: [
      { x: 48, y: 110 }, { x: 86, y: 148 }, { x: 38, y: 204 }, { x: 96, y: 226 },
      { x: 64, y: 270 }, { x: 134, y: 166 }, { x: 152, y: 256 }, { x: 204, y: 278 },
      { x: 236, y: 164 }, { x: 236, y: 42 }, { x: 294, y: 40 }, { x: 294, y: 126 },
      { x: 350, y: 108 }, { x: 338, y: 164 }, { x: 276, y: 194 }, { x: 344, y: 222 },
      { x: 272, y: 248 }, { x: 312, y: 274 }, { x: 116, y: 98 }, { x: 176, y: 52 },
      { x: 330, y: 54 }
    ]
  },
  {
    sceneId: 'study_day',
    title: '햇살 스며드는 서재',
    bgImg: './assets/bg/study.jpg',
    icon: '🧭',
    themeColor: '#E5F2E4',
    spots: [
      { x: 44, y: 92 }, { x: 76, y: 136 }, { x: 50, y: 184 }, { x: 78, y: 232 },
      { x: 114, y: 72 }, { x: 136, y: 128 }, { x: 122, y: 174 }, { x: 146, y: 218 },
      { x: 192, y: 158 }, { x: 214, y: 206 }, { x: 188, y: 248 }, { x: 256, y: 156 },
      { x: 294, y: 172 }, { x: 344, y: 178 }, { x: 344, y: 66 }, { x: 312, y: 232 },
      { x: 248, y: 266 }, { x: 144, y: 268 }, { x: 58, y: 272 }, { x: 264, y: 84 },
      { x: 188, y: 64 }
    ]
  },
  {
    sceneId: 'study_rain',
    title: '빗소리 들리는 서재',
    bgImg: './assets/bg/study_rain.jpg',
    icon: '🕰️',
    themeColor: '#DCECF9',
    spots: [
      { x: 48, y: 98 }, { x: 72, y: 146 }, { x: 48, y: 194 }, { x: 82, y: 236 },
      { x: 120, y: 76 }, { x: 140, y: 134 }, { x: 118, y: 182 }, { x: 152, y: 222 },
      { x: 196, y: 162 }, { x: 222, y: 210 }, { x: 184, y: 252 }, { x: 262, y: 154 },
      { x: 304, y: 176 }, { x: 348, y: 184 }, { x: 342, y: 72 }, { x: 320, y: 236 },
      { x: 254, y: 272 }, { x: 148, y: 274 }, { x: 52, y: 270 }, { x: 248, y: 92 },
      { x: 186, y: 58 }
    ]
  },
  {
    sceneId: 'study_night',
    title: '달빛 밤의 도서관',
    bgImg: './assets/bg/study_night.jpg',
    icon: '🕯️',
    themeColor: '#E8E0F8',
    spots: [
      { x: 50, y: 94 }, { x: 78, y: 140 }, { x: 46, y: 190 }, { x: 80, y: 238 },
      { x: 116, y: 78 }, { x: 138, y: 130 }, { x: 124, y: 178 }, { x: 148, y: 224 },
      { x: 190, y: 162 }, { x: 218, y: 212 }, { x: 192, y: 254 }, { x: 258, y: 158 },
      { x: 298, y: 174 }, { x: 346, y: 180 }, { x: 340, y: 66 }, { x: 316, y: 234 },
      { x: 244, y: 270 }, { x: 140, y: 272 }, { x: 58, y: 272 }, { x: 266, y: 82 },
      { x: 182, y: 62 }
    ]
  },
  {
    sceneId: 'terrace_day',
    title: '꽃피는 햇살 테라스',
    bgImg: './assets/bg/terrace.jpg',
    icon: '🦋',
    themeColor: '#E3F5E6',
    spots: [
      { x: 44, y: 176 }, { x: 44, y: 236 }, { x: 94, y: 256 }, { x: 144, y: 198 },
      { x: 158, y: 154 }, { x: 186, y: 216 }, { x: 156, y: 266 }, { x: 216, y: 256 },
      { x: 246, y: 184 }, { x: 264, y: 128 }, { x: 238, y: 74 }, { x: 296, y: 108 },
      { x: 304, y: 186 }, { x: 348, y: 164 }, { x: 346, y: 218 }, { x: 312, y: 256 },
      { x: 270, y: 274 }, { x: 96, y: 154 }, { x: 192, y: 118 }, { x: 108, y: 86 },
      { x: 332, y: 74 }
    ]
  },
  {
    sceneId: 'terrace_night',
    title: '별빛이 내리는 테라스',
    bgImg: './assets/bg/terrace_night.jpg',
    icon: '🌙',
    themeColor: '#E3DFF8',
    spots: [
      { x: 46, y: 180 }, { x: 48, y: 240 }, { x: 98, y: 258 }, { x: 142, y: 202 },
      { x: 162, y: 156 }, { x: 190, y: 220 }, { x: 160, y: 268 }, { x: 220, y: 258 },
      { x: 248, y: 188 }, { x: 262, y: 132 }, { x: 242, y: 76 }, { x: 298, y: 112 },
      { x: 306, y: 190 }, { x: 346, y: 166 }, { x: 344, y: 222 }, { x: 314, y: 260 },
      { x: 272, y: 274 }, { x: 92, y: 156 }, { x: 196, y: 120 }, { x: 112, y: 90 },
      { x: 336, y: 78 }
    ]
  }
];

const TIER_CONFIGS = [
  {
    tier: 1,
    mode: 'picture',
    modeLabel: '그림책 탐색',
    diffLabel: '★☆☆ 보통',
    diffClass: 'tier-1',
    targetCount: 8,
    decoyCount: 8,
    minScale: 0.64,
    maxScale: 0.78,
    hitRadius: 19,
    opacity: 0.90,
    freeHints: 2,
    maxLives: 5,
    rewardStars: 14,
    rewardJelly: 160,
    rewardEnergy: 12,
    rewardHearts: 8,
    replayStars: 3,
    replayJelly: 40,
    replayEnergy: 6
  },
  {
    tier: 2,
    mode: 'silhouette',
    modeLabel: '그림자 실루엣',
    diffLabel: '★★☆ 중급',
    diffClass: 'tier-2',
    targetCount: 9,
    decoyCount: 9,
    minScale: 0.56,
    maxScale: 0.68,
    hitRadius: 17,
    opacity: 0.84,
    freeHints: 2,
    maxLives: 5,
    rewardStars: 20,
    rewardJelly: 230,
    rewardEnergy: 15,
    rewardHearts: 12,
    replayStars: 4,
    replayJelly: 55,
    replayEnergy: 7
  },
  {
    tier: 3,
    mode: 'riddle',
    modeLabel: '수수께끼 미스터리',
    diffLabel: '★★★ 마스터',
    diffClass: 'tier-3',
    targetCount: 10,
    decoyCount: 10,
    minScale: 0.50,
    maxScale: 0.62,
    hitRadius: 16,
    opacity: 0.78,
    freeHints: 2,
    maxLives: 5,
    rewardStars: 28,
    rewardJelly: 320,
    rewardEnergy: 18,
    rewardHearts: 18,
    replayStars: 6,
    replayJelly: 75,
    replayEnergy: 8
  }
];

const cache = new Map();

export function getDailyHiddenStages(dateKey = getTodayKey()) {
  if (cache.has(dateKey)) return cache.get(dateKey);

  const rng = createRng(`nyang-hidden-v2-${dateKey}`);
  const pickedScenes = shuffleWithRng(SCENE_TEMPLATES, rng).slice(0, 3);

  const stages = pickedScenes.map((scene, idx) => {
    const cfg = TIER_CONFIGS[idx];
    const shuffledSpots = shuffleWithRng(scene.spots, rng);
    const shuffledItems = shuffleWithRng(HIDDEN_ILLUSTRATIONS, rng);

    const targetMeta = shuffledItems.slice(0, cfg.targetCount);
    const decoyMeta = shuffledItems.slice(cfg.targetCount, cfg.targetCount + cfg.decoyCount);

    const items = targetMeta.map((it, i) => {
      const sp = shuffledSpots[i];
      const jitterX = Math.round((rng() - 0.5) * 10);
      const jitterY = Math.round((rng() - 0.5) * 8);
      const scale = Number((cfg.minScale + rng() * (cfg.maxScale - cfg.minScale)).toFixed(2));
      const rot = Math.round((rng() - 0.5) * 44);
      return {
        id: `${it.key}_${i}`,
        key: it.key,
        name: it.name,
        riddle: it.riddle,
        svg: it.svg,
        x: Math.max(22, Math.min(358, sp.x + jitterX)),
        y: Math.max(22, Math.min(280, sp.y + jitterY)),
        scale,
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
      const scale = Number((cfg.minScale + rng() * (cfg.maxScale - cfg.minScale)).toFixed(2));
      const rot = Math.round((rng() - 0.5) * 40);
      return {
        svg: it.svg,
        x: Math.max(22, Math.min(358, sp.x + jitterX)),
        y: Math.max(22, Math.min(280, sp.y + jitterY)),
        scale,
        rot,
        opacity: Number((cfg.opacity - 0.02).toFixed(2))
      };
    }).filter(Boolean);

    return {
      id: `daily_hidden_${dateKey}_${idx + 1}`,
      slotIndex: idx + 1,
      dateKey,
      title: scene.title,
      subtitle: `${cfg.modeLabel} · ${cfg.targetCount}개`,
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

export function getHiddenStageById(stageId, dateKey = getTodayKey()) {
  return getDailyHiddenStages(dateKey).find(s => s.id === stageId) || null;
}
