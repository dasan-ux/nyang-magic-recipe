// 냥이네 마법의 레시피 v131 — 계절·테마 숲 스킨 (5종 팔레트)
//  · 기본 숲 / 벚꽃 분홍 / 가을 황금숲 / 비 오는 진녹 / 할로윈 보라·호박
//  · v134: 퀵 버튼처럼 좁은 아이콘 버튼 안에서는 short(최대 3자) 라벨을 쓴다 — 전체 이름은 title·토스트·설정 탭
//  · CSS 변수(--th-*) 로 색조·테두리·파티클 색을 갈아끼우고, 배경 색조·파티클(꽃잎/단풍/빗줄기/유령빛)을 함께 연동한다.
//  · 순수 로직 모듈 — DOM 없이 동작하고, 상태 저장(settings.villageTheme) + localStorage 미러로 유지된다.

export const VILLAGE_THEME_STORAGE_KEY = 'nyang_village_theme_v1';
export const DEFAULT_VILLAGE_THEME = 'forest';

export const VILLAGE_THEMES = Object.freeze([
  {
    id: 'forest', name: '기본 숲', short: '기본', icon: 'leaf', particle: 'firefly',
    desc: '초록 숲과 반딧불이의 포근한 기본 마을',
    // CSS 변수로 그대로 들어가는 팔레트 (따뜻한 갈색 잉크선은 모든 테마 공통)
    vars: {
      '--th-tint-top': 'rgba(255, 236, 186, 0.00)',
      '--th-tint-bottom': 'rgba(96, 132, 74, 0.00)',
      '--th-veil': 'rgba(255, 244, 220, 0.00)',
      '--th-bg-filter': 'saturate(1.02) brightness(1.01)',
      '--th-accent': '#7FA765',
      '--th-accent-soft': '#E7F0D4',
      '--th-dot': '#C6E58A',
      '--th-particle': '#FFF3B0'
    }
  },
  {
    id: 'cherry', name: '벚꽃 분홍', short: '벚꽃', icon: 'blossom', particle: 'petal',
    desc: '분홍 꽃잎이 흩날리는 봄날의 벚꽃 숲',
    vars: {
      '--th-tint-top': 'rgba(255, 184, 212, 0.42)',
      '--th-tint-bottom': 'rgba(255, 206, 224, 0.24)',
      '--th-veil': 'rgba(255, 226, 236, 0.20)',
      '--th-bg-filter': 'saturate(1.12) brightness(1.06) hue-rotate(-12deg) sepia(0.08)',
      '--th-accent': '#E88BA8',
      '--th-accent-soft': '#FFE3EC',
      '--th-dot': '#FFB6CE',
      '--th-particle': '#FFC2D6'
    }
  },
  {
    id: 'autumn', name: '가을 황금숲', short: '가을', icon: 'acorn', particle: 'leaf',
    desc: '주홍 단풍잎이 살랑이는 황금빛 가을 숲',
    vars: {
      '--th-tint-top': 'rgba(255, 170, 76, 0.40)',
      '--th-tint-bottom': 'rgba(206, 112, 44, 0.26)',
      '--th-veil': 'rgba(255, 206, 130, 0.16)',
      '--th-bg-filter': 'saturate(1.18) brightness(1.04) hue-rotate(-18deg) sepia(0.2)',
      '--th-accent': '#D98836',
      '--th-accent-soft': '#FFE8C2',
      '--th-dot': '#F2B552',
      '--th-particle': '#F08A3C'
    }
  },
  {
    id: 'rainy', name: '비 오는 진녹', short: '비', icon: 'rain', particle: 'rain',
    desc: '촉촉한 이끼 빛 진녹 숲에 내리는 가랑비',
    vars: {
      '--th-tint-top': 'rgba(62, 104, 86, 0.32)',
      '--th-tint-bottom': 'rgba(38, 74, 62, 0.26)',
      '--th-veil': 'rgba(86, 126, 112, 0.20)',
      '--th-bg-filter': 'saturate(0.92) brightness(0.9) hue-rotate(6deg)',
      '--th-accent': '#4E8A70',
      '--th-accent-soft': '#D6EBDF',
      '--th-dot': '#8FCBB0',
      '--th-particle': '#CFEFF7'
    }
  },
  {
    id: 'halloween', name: '할로윈 보라·호박', short: '할로윈', icon: 'crystal', particle: 'ghost',
    desc: '보랏빛 밤하늘과 호박등·유령 불빛의 할로윈 숲',
    vars: {
      '--th-tint-top': 'rgba(108, 70, 176, 0.44)',
      '--th-tint-bottom': 'rgba(58, 34, 110, 0.38)',
      '--th-veil': 'rgba(126, 92, 190, 0.22)',
      '--th-bg-filter': 'saturate(1.0) brightness(0.86) hue-rotate(20deg)',
      '--th-accent': '#8B5FC7',
      '--th-accent-soft': '#EADCFA',
      '--th-dot': '#FFA23A',
      '--th-particle': '#C7A2FF'
    }
  }
]);

const THEME_BY_ID = Object.fromEntries(VILLAGE_THEMES.map(t => [t.id, t]));

export function listVillageThemes() {
  return VILLAGE_THEMES.map(t => ({ ...t }));
}

export function getVillageTheme(id) {
  return THEME_BY_ID[id] || THEME_BY_ID[DEFAULT_VILLAGE_THEME];
}

export function isValidVillageTheme(id) {
  return Object.prototype.hasOwnProperty.call(THEME_BY_ID, id);
}

export function normalizeVillageTheme(raw) {
  return isValidVillageTheme(raw) ? raw : DEFAULT_VILLAGE_THEME;
}

// 다음 테마 id (순환) — 마을 퀵 버튼: 누를 때마다 기본 숲 → 벚꽃 → 가을 → 비 → 할로윈 → 기본
export function nextVillageThemeId(currentId) {
  const cur = normalizeVillageTheme(currentId);
  const i = VILLAGE_THEMES.findIndex(t => t.id === cur);
  return VILLAGE_THEMES[(i + 1) % VILLAGE_THEMES.length].id;
}

// 테마가 바뀌었을 때 바뀐 CSS 변수 목록 (테스트·검증용)
export function getVillageThemeVars(id) {
  return { ...getVillageTheme(id).vars };
}

// 테마별 파티클 시드 스펙 — 꽃잎/단풍/빗줄기/유령빛/반딧불이를 같은 좌표계로 생성
export function getVillageThemeParticles(id, count = 10) {
  const theme = getVillageTheme(id);
  const kind = theme.particle;
  const out = [];
  let seed = kind.length * 977 + theme.id.length * 131;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < count; i++) {
    const x = Math.round((4 + rand() * 92) * 10) / 10;
    const y = Math.round((6 + rand() * 70) * 10) / 10;
    const dur = Math.round((4.2 + rand() * 5.4) * 10) / 10;
    const delay = Math.round(-rand() * 8 * 10) / 10;
    const drift = Math.round((rand() * 2 - 1) * 90);
    const size = Math.round((0.8 + rand() * 0.7) * 100) / 100;
    out.push({ kind, x, y, dur, delay, drift, size });
  }
  return out;
}
