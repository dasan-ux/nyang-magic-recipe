// 냥이네 마법의 레시피 - Pou 스타일 22종 고퀄리티 미니게임 카탈로그

export const ARCADE_CATEGORIES = [
  { id: 'all', label: '전체 22' },
  { id: 'jump', label: '점프·런' },
  { id: 'action', label: '액션' },
  { id: 'puzzle', label: '퍼즐' },
  { id: 'brain', label: '순발력' }
];

// 각 미니게임마다 직접 디자인한 깔끔한 벡터 엠블럼 SVG (viewBox 0 0 36 36)
export const ARCADE_GAMES = [
  // === 점프 · 런 (6종) ===
  {
    id: 'sky_jump',
    cat: 'jump',
    title: '스카이 점프',
    sub: '좌우 드래그로 구름 발판을 밟고 하늘 끝까지!',
    control: '좌우 드래그 / 터치',
    bg: '#E8F4FD',
    accent: '#4A90D9',
    svg: `<path d="M9 26c0-2.5 2-4.5 4.5-4.5.7 0 1.4.2 2 .5A5.5 5.5 0 0 1 26 23a3.5 3.5 0 0 1-.5 7H11a3 3 0 0 1-2-4z" fill="#fff"/><path d="M18 18V7m0 0l-4 4m4-4l4 4" stroke="#4A90D9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    scoreScale: 12
  },
  {
    id: 'water_hop',
    cat: 'jump',
    title: '워터 홉',
    sub: '왼쪽(1칸) · 오른쪽(2칸) 터치로 연잎 건너기',
    control: '좌: 1칸 점프 · 우: 2칸 점프',
    bg: '#E6F7F2',
    accent: '#2FA884',
    svg: `<ellipse cx="11" cy="24" rx="6" ry="3.5" fill="#52C49B"/><ellipse cx="25" cy="18" rx="6" ry="3.5" fill="#2FA884"/><path d="M11 20c3-7 10-8 14-4" stroke="#2FA884" stroke-width="2.4" fill="none" stroke-dasharray="2 3" stroke-linecap="round"/>`,
    scoreScale: 3
  },
  {
    id: 'cliff_dash',
    cat: 'jump',
    title: '절벽 질주',
    sub: '타이밍 맞춰 점프·2단 점프로 장애물 돌파!',
    control: '화면 터치 (2단 점프 가능)',
    bg: '#FFF1E6',
    accent: '#E67A45',
    svg: `<path d="M4 27h11v5H4zM22 23h10v9H22z" fill="#E67A45" opacity="0.85"/><circle cx="15" cy="14" r="4" fill="#F29F67"/><path d="M11 19c3-4 8-4 11 0" stroke="#E67A45" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    scoreScale: 10
  },
  {
    id: 'cloud_flap',
    cat: 'jump',
    title: '구름 날기',
    sub: '톡톡 터치로 날개짓하며 나무 기둥 사이 통과',
    control: '터치하여 상승',
    bg: '#EEF2FF',
    accent: '#6B7FD7',
    svg: `<rect x="23" y="4" width="6" height="10" rx="2" fill="#8FA0E8"/><rect x="23" y="22" width="6" height="10" rx="2" fill="#8FA0E8"/><circle cx="12" cy="18" r="5" fill="#6B7FD7"/><path d="M8 18l-3-2v4z" fill="#6B7FD7"/>`,
    scoreScale: 2
  },
  {
    id: 'free_fall',
    cat: 'jump',
    title: '스카이 낙하',
    sub: '먹구름을 피하고 별풍선을 모으며 하늘 다이빙',
    control: '좌우 드래그',
    bg: '#F3EEFD',
    accent: '#8765C9',
    svg: `<path d="M10 13a8 8 0 0 1 16 0H10z" fill="#8765C9"/><path d="M12 13l6 7 6-7" stroke="#8765C9" stroke-width="1.8" fill="none"/><circle cx="18" cy="24" r="3.5" fill="#B59AE6"/>`,
    scoreScale: 14
  },
  {
    id: 'hill_drive',
    cat: 'jump',
    title: '언덕 카트',
    sub: '출렁이는 언덕 위 카트 균형 잡고 코인 질주',
    control: '우측 홀드: 가속 · 좌측: 브레이크',
    bg: '#ECF7E8',
    accent: '#5CA64B',
    svg: `<path d="M4 26q8-8 15-2t13-5v9H4z" fill="#A3D995"/><rect x="10" y="15" width="13" height="6" rx="3" fill="#5CA64B"/><circle cx="13" cy="22" r="2.6" fill="#3B2F26"/><circle cx="20" cy="22" r="2.6" fill="#3B2F26"/>`,
    scoreScale: 15
  },

  // === 액션 (6종) ===
  {
    id: 'food_drop',
    cat: 'action',
    title: '먹보 냥이',
    sub: '하늘에서 떨어지는 간식만 쏙쏙 받아먹기!',
    control: '좌우 드래그',
    bg: '#FFF3E2',
    accent: '#E88B38',
    svg: `<circle cx="18" cy="11" r="4.5" fill="#FF9E6D"/><circle cx="12" cy="18" r="3.2" fill="#FFD166"/><path d="M9 25h18a7 7 0 0 1-18 0z" fill="#E88B38"/>`,
    scoreScale: 5
  },
  {
    id: 'garden_dash',
    cat: 'action',
    title: '3레인 산책',
    sub: '3개 길 중 안전한 레인으로 이동해 생선 줍기',
    control: '좌·중·우 터치 또는 스와이프',
    bg: '#E8F6EC',
    accent: '#469E65',
    svg: `<path d="M12 6v24M24 6v24" stroke="#A6D9B5" stroke-width="2" stroke-dasharray="3 3"/><circle cx="18" cy="24" r="4.5" fill="#469E65"/><circle cx="18" cy="11" r="3" fill="#F4B740"/>`,
    scoreScale: 8
  },
  {
    id: 'penalty_flick',
    cat: 'action',
    title: '슈팅 스타 골',
    sub: '골키퍼를 피해 공을 스윽 밀어 골인시키세요!',
    control: '공을 위로 스와이프 슛',
    bg: '#EAF6FF',
    accent: '#3988C4',
    svg: `<path d="M7 18V9h22v9" stroke="#3988C4" stroke-width="2.4" fill="none"/><circle cx="18" cy="24" r="5" fill="#3988C4"/><circle cx="18" cy="24" r="2.2" fill="#fff"/>`,
    scoreScale: 2
  },
  {
    id: 'snack_slice',
    cat: 'action',
    title: '간식 슬라이스',
    sub: '날아오르는 간식을 베고 폭탄은 피하세요!',
    control: '드래그로 슬라이스',
    bg: '#FFEFF2',
    accent: '#DF5A78',
    svg: `<path d="M7 27L29 9" stroke="#DF5A78" stroke-width="3" stroke-linecap="round"/><circle cx="15" cy="14" r="4" fill="#FFA6B8"/><circle cx="22" cy="22" r="4" fill="#FF7593"/>`,
    scoreScale: 6
  },
  {
    id: 'star_breaker',
    cat: 'action',
    title: '별빛 벽돌깨기',
    sub: '바를 움직여 별공을 튕기고 파스텔 블록 격파!',
    control: '좌우 드래그',
    bg: '#F4EEFF',
    accent: '#7E5CC4',
    svg: `<rect x="6" y="8" width="7" height="4" rx="1.5" fill="#B69EEB"/><rect x="14.5" y="8" width="7" height="4" rx="1.5" fill="#7E5CC4"/><rect x="23" y="8" width="7" height="4" rx="1.5" fill="#B69EEB"/><circle cx="18" cy="19" r="3" fill="#F4B740"/><rect x="11" y="26" width="14" height="3.5" rx="1.7" fill="#7E5CC4"/>`,
    scoreScale: 8
  },
  {
    id: 'yarn_snake',
    cat: 'action',
    title: '털실 꼬리잡기',
    sub: '털실을 모을수록 길어지는 꼬리! 부딪히지 마세요',
    control: '스와이프 또는 방향 버튼',
    bg: '#FFF0E8',
    accent: '#D96B43',
    svg: `<path d="M8 24h10a5 5 0 0 0 0-10h-4a5 5 0 0 1 0-6h12" stroke="#D96B43" stroke-width="3.6" stroke-linecap="round" fill="none"/><circle cx="27" cy="8" r="3" fill="#F4B740"/>`,
    scoreScale: 3
  },

  // === 퍼즐 (5종) ===
  {
    id: 'cake_stack',
    cat: 'puzzle',
    title: '케이크 타워',
    sub: '좌우로 움직이는 시트를 정확한 타이밍에 착착!',
    control: '화면 터치로 쌓기',
    bg: '#FFF0F5',
    accent: '#D95D85',
    svg: `<rect x="7" y="23" width="22" height="5" rx="2" fill="#F4A4BC"/><rect x="9" y="17" width="18" height="5" rx="2" fill="#E67A9C"/><rect x="12" y="11" width="12" height="5" rx="2" fill="#D95D85"/>`,
    scoreScale: 2
  },
  {
    id: 'jelly_popper',
    cat: 'puzzle',
    title: '젤리 팝',
    sub: '2개 이상 붙어있는 같은 색 젤리를 터치해 팡팡!',
    control: '연결된 블록 터치 (45초)',
    bg: '#FFF7E2',
    accent: '#D99429',
    svg: `<rect x="8" y="8" width="9" height="9" rx="2.5" fill="#F4B740"/><rect x="19" y="8" width="9" height="9" rx="2.5" fill="#FF8C69"/><rect x="8" y="19" width="9" height="9" rx="2.5" fill="#FF8C69"/><rect x="19" y="19" width="9" height="9" rx="2.5" fill="#52B788"/>`,
    scoreScale: 25
  },
  {
    id: 'match_tap',
    cat: 'puzzle',
    title: '컬러 3매치',
    sub: '이웃한 보석을 바꿔 3개 이상 맞추고 시간 충전!',
    control: '인접 블록 두 개 터치 교환',
    bg: '#EAF8F3',
    accent: '#349E7E',
    svg: `<circle cx="11" cy="18" r="4.5" fill="#349E7E"/><circle cx="18" cy="18" r="4.5" fill="#349E7E"/><circle cx="25" cy="18" r="4.5" fill="#F4B740"/><path d="M22 11q3-3 6 0" stroke="#349E7E" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    scoreScale: 20
  },
  {
    id: 'pastry_2048',
    cat: 'puzzle',
    title: '2048 디저트',
    sub: '밀어서 같은 숫자의 디저트 타일을 합치세요!',
    control: '상·하·좌·우 스와이프',
    bg: '#FFF4E6',
    accent: '#C97236',
    svg: `<rect x="6" y="6" width="24" height="24" rx="5" fill="#F7DEC6"/><text x="18" y="22" text-anchor="middle" font-size="11" font-weight="800" fill="#A65521">2048</text>`,
    scoreScale: 45
  },
  {
    id: 'connect_four',
    cat: 'puzzle',
    title: '냥이 사목 대결',
    sub: '고양이 AI와 번갈아 코인을 넣어 4줄 먼저 완성!',
    control: '원하는 세로줄 터치',
    bg: '#EEF4FC',
    accent: '#4A78B8',
    svg: `<rect x="6" y="7" width="24" height="22" rx="4" fill="#4A78B8"/><circle cx="12" cy="13" r="2.6" fill="#fff"/><circle cx="18" cy="13" r="2.6" fill="#F4B740"/><circle cx="24" cy="13" r="2.6" fill="#fff"/><circle cx="12" cy="21" r="2.6" fill="#F4B740"/><circle cx="18" cy="21" r="2.6" fill="#E86D52"/><circle cx="24" cy="21" r="2.6" fill="#F4B740"/>`,
    scoreScale: 2
  },

  // === 순발력 · 두뇌 (5종) ===
  {
    id: 'memory_flip',
    cat: 'brain',
    title: '기억력 카드',
    sub: '뒤집힌 그림 카드의 짝을 빠르게 모두 맞추세요',
    control: '카드 터치',
    bg: '#F3EEFC',
    accent: '#7D60BA',
    svg: `<rect x="7" y="8" width="11" height="16" rx="2.5" fill="#B8A2E8"/><rect x="16" y="11" width="12" height="16" rx="2.5" fill="#7D60BA" stroke="#fff" stroke-width="1.5"/><circle cx="22" cy="19" r="2.6" fill="#FFE07D"/>`,
    scoreScale: 4
  },
  {
    id: 'find_cup',
    cat: 'brain',
    title: '야바위 컵 찾기',
    sub: '냥이가 숨은 찻잔을 끝까지 눈으로 따라가세요!',
    control: '섞인 뒤 정답 컵 터치',
    bg: '#FFF2EA',
    accent: '#D66D4B',
    svg: `<path d="M6 24l2-9h6l2 9z" fill="#F2A488"/><path d="M20 24l2-9h6l2 9z" fill="#F2A488"/><path d="M12 22l2.5-11h7L24 22z" fill="#D66D4B"/>`,
    scoreScale: 2
  },
  {
    id: 'melody_simon',
    cat: 'brain',
    title: '오르골 멜로디',
    sub: '반짝이며 울리는 음계 순서를 기억해 따라 연주!',
    control: '순서대로 컬러 패드 터치',
    bg: '#EAF5FD',
    accent: '#4589C4',
    svg: `<path d="M14 23V10l11-2v13" stroke="#4589C4" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="11.5" cy="23" r="3" fill="#4589C4"/><circle cx="22.5" cy="21" r="3" fill="#4589C4"/>`,
    scoreScale: 2
  },
  {
    id: 'color_reflex',
    cat: 'brain',
    title: '색깔 순발력',
    sub: '글자에 속지 말고 지시한 색깔 버튼을 빠르게 탭!',
    control: '정답 색상 버튼 터치',
    bg: '#FFF6E3',
    accent: '#D48A28',
    svg: `<circle cx="13" cy="13" r="5" fill="#EF6C57"/><circle cx="23" cy="13" r="5" fill="#4A90D9"/><circle cx="13" cy="23" r="5" fill="#52B788"/><circle cx="23" cy="23" r="5" fill="#F4B740"/>`,
    scoreScale: 3
  },
  {
    id: 'mouse_tap',
    cat: 'brain',
    title: '장난감 쥐돌이',
    sub: '구멍에서 쏙 나오는 쥐돌이만 터치! 아기냥은 금지!',
    control: '쥐돌이 터치 (35초)',
    bg: '#ECF6EE',
    accent: '#4B9960',
    svg: `<ellipse cx="18" cy="25" rx="10" ry="3.5" fill="#B5D9BE"/><circle cx="18" cy="18" r="6" fill="#4B9960"/><circle cx="13.5" cy="13" r="2.6" fill="#4B9960"/><circle cx="22.5" cy="13" r="2.6" fill="#4B9960"/>`,
    scoreScale: 4
  }
];

// 매일 자정마다 바뀌는 '오늘의 2배 보너스 추천 게임 3종'
export function getTodayBonusGameIds(dateKey) {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h = h >>> 0;
  const n = ARCADE_GAMES.length;
  const picks = new Set();
  let step = 0;
  while (picks.size < 3) {
    const idx = (h + step * 7) % n;
    picks.add(ARCADE_GAMES[idx].id);
    step++;
  }
  return [...picks];
}

// 미니게임 점수 -> 정규화된 실력 등급(0~12) -> 젤리 & 별 & 에너지 보상 계산
export function calcArcadeRewards(gameId, rawScore, isBonusToday = false) {
  const g = ARCADE_GAMES.find(x => x.id === gameId) || ARCADE_GAMES[0];
  const units = Math.max(0, rawScore / (g.scoreScale || 5));
  if (rawScore <= 0) {
    return { jelly: 5, stars: 0, energy: 1, hearts: 1, grade: '도전' };
  }
  const mult = isBonusToday ? 2 : 1;
  const capped = Math.min(24, units);
  const jelly = Math.round((20 + capped * 11) * mult);
  const stars = Math.round((Math.min(14, 1 + Math.floor(capped * 0.65))) * mult);
  const energy = Math.min(15, 2 + Math.floor(capped * 0.5));
  const hearts = Math.min(12, 2 + Math.floor(capped * 0.4));
  const grade = capped >= 15 ? 'S' : (capped >= 9 ? 'A' : (capped >= 4 ? 'B' : 'C'));
  return { jelly, stars, energy, hearts, grade };
}
