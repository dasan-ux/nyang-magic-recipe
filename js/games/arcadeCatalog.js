// 냥이네 마법의 레시피 - 미니게임 카탈로그 (21종 · 냥이 틀린그림찾기 spot_diff 포함)

export const ARCADE_CATEGORIES = [
  { id: 'all', label: '전체 21' },
  { id: 'jump', label: '점프·런' },
  { id: 'action', label: '액션' },
  { id: 'puzzle', label: '퍼즐' },
  { id: 'brain', label: '순발력' }
];

export const ARCADE_GAMES = [
  // === 점프 · 런 (3종) ===
  {
    id: 'sky_jump',
    cat: 'jump',
    title: '스카이 점프',
    sub: '좌우 드래그로 구름 발판을 밟고 하늘 끝까지!',
    control: '하단 슬라이드 조향 바',
    bg: '#E3F2FD',
    accent: '#4A90D9',
    svg: `<circle cx="27" cy="9" r="4" fill="#FFE07D"/><rect x="7" y="24" width="22" height="6" rx="3" fill="#BBDDF8"/><path d="M8 26c0-2.5 2-4.5 4.5-4.5.6 0 1.2.1 1.7.4a5.2 5.2 0 0 1 9.8.6 3.5 3.5 0 0 1-.5 6.5H10a2.5 2.5 0 0 1-2-3z" fill="#fff" stroke="#6AA9DC" stroke-width="1.2"/><path d="M18 18V7m0 0l-4 4m4-4l4 4" stroke="#3A80C9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    scoreScale: 45
  },
  {
    id: 'cloud_flap',
    cat: 'jump',
    title: '구름 날기',
    sub: '톡톡 터치로 날개짓하며 정원 기둥 사이 통과',
    control: '하단 날개짓 버튼',
    bg: '#EAF4FF',
    accent: '#549664',
    svg: `<rect x="23" y="3" width="7" height="9" rx="1.5" fill="#78C285" stroke="#3F7A4A" stroke-width="1.1"/><rect x="21.5" y="10" width="10" height="3.5" rx="1.5" fill="#95DB9F" stroke="#3F7A4A" stroke-width="1.1"/><rect x="23" y="24" width="7" height="9" rx="1.5" fill="#78C285" stroke="#3F7A4A" stroke-width="1.1"/><rect x="21.5" y="22.5" width="10" height="3.5" rx="1.5" fill="#95DB9F" stroke="#3F7A4A" stroke-width="1.1"/><circle cx="12.5" cy="18" r="5.2" fill="#FFB978" stroke="#8C5830" stroke-width="1.2"/><path d="M9 17c-4-4-6 1-2 3z" fill="#fff" stroke="#7D97B8" stroke-width="1.1"/>`,
    scoreScale: 40
  },
  {
    id: 'free_fall',
    cat: 'jump',
    title: '스카이 낙하',
    sub: '먹구름을 피하고 별풍선과 낙하 거리 점수를 모으세요!',
    control: '하단 슬라이드 조향 바',
    bg: '#F1ECFD',
    accent: '#8765C9',
    svg: `<path d="M11 14l4 8m10-8l-4 8" stroke="#7D6B5D" stroke-width="1.3"/><path d="M8 14a10 10 0 0 1 20 0H8z" fill="#FF7E6B" stroke="#B84637" stroke-width="1.2"/><path d="M14 14a4 10 0 0 1 8 0h-8z" fill="#FFF5E4"/><circle cx="18" cy="25" r="4.2" fill="#FFCA45" stroke="#C98316" stroke-width="1.1"/>`,
    scoreScale: 45
  },

  // === 액션 (6종) ===
  {
    id: 'cat_knead',
    cat: 'action',
    title: '냥이 꾹꾹이 리듬',
    sub: '입양한 냥이와 왼발·오른발 꾹꾹이로 리듬을 타고 하트를 모아요!',
    control: '하단 왼발/오른발 꾹꾹 버튼 (45초)',
    bg: '#FFF0F4',
    accent: '#E27A9B',
    svg: `<ellipse cx="14.5" cy="22.5" rx="7.2" ry="5.6" fill="#F584A2" stroke="#9E4460" stroke-width="1.2"/><ellipse cx="7.4" cy="16.4" rx="2.6" ry="3.3" fill="#F9A7BC" stroke="#9E4460" stroke-width="1"/><ellipse cx="12.2" cy="11.8" rx="2.6" ry="3.3" fill="#F9A7BC" stroke="#9E4460" stroke-width="1"/><ellipse cx="17.9" cy="11.8" rx="2.6" ry="3.3" fill="#F9A7BC" stroke="#9E4460" stroke-width="1"/><ellipse cx="22.7" cy="16.4" rx="2.6" ry="3.3" fill="#F9A7BC" stroke="#9E4460" stroke-width="1"/><circle cx="27" cy="27" r="3" fill="#9B7BE0" stroke="#5F4699" stroke-width="1"/><path d="M30 27V17.5l-4.4 1.4" fill="none" stroke="#5F4699" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
    scoreScale: 45
  },
  {
    id: 'food_drop',
    cat: 'action',
    title: '먹보 냥이',
    sub: '마법요리 레벨별 차등 점수로 간식을 바구니에 쏙쏙!',
    control: '하단 슬라이드 조향 바',
    bg: '#FFF2E0',
    accent: '#E88B38',
    svg: `<circle cx="13" cy="11" r="4.2" fill="#FF8FA3" stroke="#B84A62" stroke-width="1.1"/><circle cx="23" cy="15" r="3.6" fill="#FFCA45" stroke="#C98316" stroke-width="1.1"/><path d="M8 23h20l-2.5 7.5h-15z" fill="#D99B58" stroke="#8C5828" stroke-width="1.2"/><rect x="7" y="21.5" width="22" height="3" rx="1.5" fill="#F2BE7E" stroke="#8C5828" stroke-width="1.1"/>`,
    scoreScale: 45
  },
  {
    id: 'garden_dash',
    cat: 'action',
    title: '3레인 산책',
    sub: '달린 거리와 간식으로 점수 누적! 울타리는 피하세요',
    control: '하단 3레인 버튼 / 스와이프',
    bg: '#E6F5EA',
    accent: '#469E65',
    svg: `<rect x="7" y="4" width="22" height="28" rx="4" fill="#F7EFE2" stroke="#C7B299" stroke-width="1.2"/><path d="M14.3 6v24M21.7 6v24" stroke="#DFD0BC" stroke-width="1.5" stroke-dasharray="2.5 2.5"/><rect x="9" y="10" width="8" height="3.5" rx="1.5" fill="#F27D63" stroke="#9E3B26" stroke-width="1"/><circle cx="18" cy="25" r="4.2" fill="#469E65"/><circle cx="25" cy="15" r="3.2" fill="#FFCA45" stroke="#C98316" stroke-width="1"/>`,
    scoreScale: 45
  },
  {
    id: 'snack_slice',
    cat: 'action',
    title: '간식 슬라이스',
    sub: '등급별 간식을 베고 폭탄은 피하세요!',
    control: '하단 슬라이스 트랙패드',
    bg: '#FFEFF2',
    accent: '#DF5A78',
    svg: `<circle cx="14" cy="14" r="5" fill="#FF96AD" stroke="#B84B65" stroke-width="1.2"/><circle cx="23" cy="23" r="5" fill="#3B3E4A" stroke="#1E2028" stroke-width="1.2"/><path d="M25 18q3-3 5-1" stroke="#C99B5B" stroke-width="1.5" fill="none"/><circle cx="30" cy="17" r="1.8" fill="#FFCA3A"/><path d="M6 28L29 7" stroke="#DF5A78" stroke-width="3.4" stroke-linecap="round"/><path d="M7 27L29 7" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`,
    scoreScale: 45
  },
  {
    id: 'star_breaker',
    cat: 'action',
    title: '별빛 벽돌깨기',
    sub: '아이템과 10가지 스테이지 패턴으로 별빛 블록 격파!',
    control: '하단 슬라이드 조향 바',
    bg: '#EFEBFD',
    accent: '#7E5CC4',
    svg: `<rect x="5" y="7" width="8" height="4.8" rx="1.8" fill="#FF8BA7"/><rect x="14" y="7" width="8" height="4.8" rx="1.8" fill="#FFB940"/><rect x="23" y="7" width="8" height="4.8" rx="1.8" fill="#56C794"/><rect x="9.5" y="13.2" width="8" height="4.8" rx="1.8" fill="#69A6F5"/><rect x="18.5" y="13.2" width="8" height="4.8" rx="1.8" fill="#A682ED"/><circle cx="18" cy="22" r="3.2" fill="#FFCA45" stroke="#C98316" stroke-width="1"/><rect x="10" y="27" width="16" height="4" rx="2" fill="#8565D9" stroke="#53399E" stroke-width="1.1"/>`,
    scoreScale: 45
  },
  {
    id: 'yarn_snake',
    cat: 'action',
    title: '털실 꼬리잡기',
    sub: '털실을 모아 꼬리를 늘리고 고득점을 노리세요!',
    control: '하단 4방향 패드 / 스와이프',
    bg: '#FFF1E6',
    accent: '#D96B43',
    svg: `<path d="M9 25h9a4.5 4.5 0 0 0 0-9h-3a4.5 4.5 0 0 1 0-7h10" stroke="#E07A52" stroke-width="3.2" stroke-linecap="round" fill="none"/><circle cx="9" cy="25" r="3.5" fill="#F2AD3D" stroke="#B87716" stroke-width="1"/><circle cx="18" cy="25" r="3.5" fill="#F07B4F" stroke="#B84A24" stroke-width="1"/><circle cx="26" cy="9" r="4.5" fill="#FFCA45" stroke="#C98316" stroke-width="1.1"/>`,
    scoreScale: 40
  },

  // === 퍼즐 (5종) ===
  {
    id: 'cake_stack',
    cat: 'puzzle',
    title: '케이크 타워',
    sub: '퍼펙트 콤보로 생크림 케이크 타워를 높이 쌓으세요!',
    control: '하단 케이크 올리기 버튼',
    bg: '#FFF0F5',
    accent: '#D95D85',
    svg: `<rect x="5" y="28" width="26" height="2.6" rx="1.3" fill="#D9C3CC"/><rect x="7" y="22" width="22" height="6" rx="2" fill="#F69EB2" stroke="#C96D83" stroke-width="1"/><rect x="7.5" y="22" width="21" height="2.2" rx="1" fill="#fff"/><rect x="10" y="15.5" width="16" height="6.5" rx="2" fill="#F7C47E" stroke="#C78F46" stroke-width="1"/><rect x="10.5" y="15.5" width="15" height="2.2" rx="1" fill="#fff"/><path d="M18 8c-2 0-3 2.5 0 5.5 3-3 2-5.5 0-5.5z" fill="#E83F5B"/>`,
    scoreScale: 40
  },
  {
    id: 'jelly_popper',
    cat: 'puzzle',
    title: '젤리 팝',
    sub: '2개 이상 붙어있는 말랑 젤리를 터치해 팡팡!',
    control: '하단 조준 트랙패드 (45초)',
    bg: '#FFF6E2',
    accent: '#D99429',
    svg: `<rect x="7" y="7" width="10" height="10" rx="3" fill="#F7B733" stroke="#C28310" stroke-width="1"/><rect x="19" y="7" width="10" height="10" rx="3" fill="#FF7369" stroke="#C44137" stroke-width="1"/><rect x="7" y="19" width="10" height="10" rx="3" fill="#FF7369" stroke="#C44137" stroke-width="1"/><rect x="19" y="19" width="10" height="10" rx="3" fill="#45BF86" stroke="#248758" stroke-width="1"/><circle cx="10.5" cy="12" r="0.9" fill="#3A2820"/><circle cx="13.5" cy="12" r="0.9" fill="#3A2820"/><circle cx="22.5" cy="24" r="0.9" fill="#3A2820"/><circle cx="25.5" cy="24" r="0.9" fill="#3A2820"/>`,
    scoreScale: 45
  },
  {
    id: 'match_tap',
    cat: 'puzzle',
    title: '컬러 3매치',
    sub: '보석을 스와이프 교환해 3개 이상 맞추고 시간 충전!',
    control: '하단 보석 교환 트랙패드',
    bg: '#E8F7F1',
    accent: '#349E7E',
    svg: `<polygon points="11,12 16,18 11,24 6,18" fill="#4F95E6" stroke="#2A5E9E" stroke-width="1.1"/><polygon points="19,12 24,18 19,24 14,18" fill="#3FB888" stroke="#217856" stroke-width="1.1"/><circle cx="27.5" cy="18" r="4.5" fill="#FFB838" stroke="#C47B14" stroke-width="1.1"/><path d="M21 9q4-3 7 0" stroke="#2B8A6B" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    scoreScale: 40
  },
  {
    id: 'pastry_2048',
    cat: 'puzzle',
    title: '2048 디저트',
    sub: '부드럽게 밀어 같은 디저트 타일을 합치세요!',
    control: '하단 4방향 패드 / 스와이프',
    bg: '#FFF3E4',
    accent: '#C97236',
    svg: `<rect x="5" y="7" width="26" height="23" rx="5.5" fill="#D9A36C"/><rect x="5" y="5.5" width="26" height="23" rx="5.5" fill="#FFF5E8" stroke="#C48B54" stroke-width="1.3"/><text x="18" y="21" text-anchor="middle" font-size="10.5" font-weight="800" fill="#9E521C">2048</text>`,
    scoreScale: 60
  },
  {
    id: 'connect_four',
    cat: 'puzzle',
    title: '냥이 사목 대결',
    sub: '고양이 AI와 번갈아 금화를 넣어 4줄 먼저 완성!',
    control: '하단 1~7열 코인 드롭 버튼',
    bg: '#EAF2FC',
    accent: '#4A78B8',
    svg: `<rect x="6" y="7" width="24" height="22" rx="4" fill="#4676B8" stroke="#284A7A" stroke-width="1.2"/><circle cx="12" cy="13.5" r="2.7" fill="#DCE8F8"/><circle cx="18" cy="13.5" r="2.7" fill="#FFC43D"/><circle cx="24" cy="13.5" r="2.7" fill="#DCE8F8"/><circle cx="12" cy="21.5" r="2.7" fill="#FFC43D"/><circle cx="18" cy="21.5" r="2.7" fill="#F26659"/><circle cx="24" cy="21.5" r="2.7" fill="#FFC43D"/>`,
    scoreScale: 35
  },
  {
    id: 'nyang_doku',
    cat: 'puzzle',
    title: '냥도쿠',
    sub: '가로·세로·색상 구역마다 냥이 1마리! 서로 닿지 않게 배치하세요',
    control: '칸 터치 (빈칸 → X → 냥이)',
    bg: '#FFF4E6',
    accent: '#D97B48',
    svg: `<rect x="6" y="6" width="11" height="11" rx="2.5" fill="#FFB3BA" stroke="#472E22" stroke-width="1.2"/><rect x="19" y="6" width="11" height="11" rx="2.5" fill="#BAE1FF" stroke="#472E22" stroke-width="1.2"/><rect x="6" y="19" width="11" height="11" rx="2.5" fill="#BAFFC9" stroke="#472E22" stroke-width="1.2"/><rect x="19" y="19" width="11" height="11" rx="2.5" fill="#FFE699" stroke="#472E22" stroke-width="1.2"/><path d="M9 9l5 5M14 9l-5 5M22 22l5 5M27 22l-5 5" stroke="#8C5A3C" stroke-width="1.8" stroke-linecap="round"/><circle cx="24.5" cy="11.5" r="3.2" fill="#FF9E64" stroke="#472E22" stroke-width="1"/><circle cx="11.5" cy="24.5" r="3.2" fill="#FF9E64" stroke="#472E22" stroke-width="1"/>`,
    scoreScale: 15
  },

  // === 순발력 · 두뇌 (5종) ===
  {
    id: 'memory_flip',
    cat: 'brain',
    title: '기억력 카드',
    sub: '3초 미리보기 후 뒤집힌 레시피 카드 짝을 맞추세요',
    control: '하단 카드 선택 패드',
    bg: '#F2ECFC',
    accent: '#7D60BA',
    svg: `<rect x="7" y="7" width="12" height="17" rx="2.5" fill="#B8A2E8" stroke="#6E52AD" stroke-width="1.1"/><rect x="16" y="10" width="13" height="18" rx="2.5" fill="#8468C4" stroke="#fff" stroke-width="1.4"/><polygon points="22.5,15 24,18 27,18.4 24.7,20.5 25.3,23.5 22.5,22 19.7,23.5 20.3,20.5 18,18.4 21,18" fill="#FFE394"/>`,
    scoreScale: 35
  },
  {
    id: 'find_cup',
    cat: 'brain',
    title: '야바위 컵 찾기',
    sub: '냥이가 숨은 도자기 찻잔을 따라가며 연승 도전!',
    control: '하단 찻잔 번호 선택 버튼',
    bg: '#FFF1E8',
    accent: '#D66D4B',
    svg: `<path d="M5 25l2-9h6l2 9z" fill="#F09C80" stroke="#A65238" stroke-width="1"/><path d="M21 25l2-9h6l2 9z" fill="#F09C80" stroke="#A65238" stroke-width="1"/><path d="M12 23l2.5-11h7L24 23z" fill="#E07050" stroke="#8C371E" stroke-width="1.2"/><rect x="13.5" y="18" width="9" height="2" fill="#FFF4E8"/><circle cx="18" cy="10.5" r="2" fill="#FFD166"/>`,
    scoreScale: 40
  },
  {
    id: 'melody_simon',
    cat: 'brain',
    title: '오르골 멜로디',
    sub: '반짝이며 울리는 음계 순서를 기억해 따라 연주!',
    control: '하단 4음계 컬러 키패드',
    bg: '#FFF4E8',
    accent: '#B57845',
    svg: `<rect x="6" y="6" width="24" height="24" rx="6" fill="#C99B6D" stroke="#7D5430" stroke-width="1.2"/><rect x="9" y="9" width="8" height="8" rx="2.5" fill="#EB6379"/><rect x="19" y="9" width="8" height="8" rx="2.5" fill="#4C8FE0"/><rect x="9" y="19" width="8" height="8" rx="2.5" fill="#44B57E"/><rect x="19" y="19" width="8" height="8" rx="2.5" fill="#F2AD33"/><circle cx="18" cy="18" r="3.5" fill="#FFFDF7" stroke="#E6B85C" stroke-width="1.2"/>`,
    scoreScale: 35
  },
  {
    id: 'color_reflex',
    cat: 'brain',
    title: '색깔 순발력',
    sub: '글자에 속지 말고 지시한 색깔 버튼을 빠르게 탭!',
    control: '하단 4색 순발력 키패드',
    bg: '#FFF6E3',
    accent: '#D48A28',
    svg: `<rect x="6" y="6" width="24" height="24" rx="6" fill="#fff" stroke="#D9CEBE" stroke-width="1.3"/><rect x="9" y="9" width="8" height="8" rx="3" fill="#EB5769"/><rect x="19" y="9" width="8" height="8" rx="3" fill="#4A89DC"/><rect x="9" y="19" width="8" height="8" rx="3" fill="#43A872"/><rect x="19" y="19" width="8" height="8" rx="3" fill="#EBAA28"/>`,
    scoreScale: 35
  },
  {
    id: 'mouse_tap',
    cat: 'brain',
    title: '장난감 쥐돌이',
    sub: '잔디 굴에서 쏙 나오는 태엽 쥐돌이만 터치!',
    control: '하단 3×3 타격 키패드 (35초)',
    bg: '#EAF7EC',
    accent: '#4B9960',
    svg: `<ellipse cx="18" cy="26" rx="11" ry="4" fill="#523624"/><circle cx="13" cy="14" r="3.2" fill="#8C9BA8" stroke="#586673" stroke-width="1"/><circle cx="23" cy="14" r="3.2" fill="#8C9BA8" stroke="#586673" stroke-width="1"/><ellipse cx="18" cy="20" rx="6.8" ry="6.5" fill="#8C9BA8" stroke="#586673" stroke-width="1.1"/><circle cx="18" cy="20.5" r="1.5" fill="#F0657A"/><path d="M7 26a11 4 0 0 0 22 0" stroke="#72BF6A" stroke-width="2.2" fill="none"/>`,
    scoreScale: 40
  },
  {
    id: 'spot_diff',
    cat: 'brain',
    title: '냥이 틀린그림찾기',
    sub: '6가지 그림 속 다른 곳을 하·중·상 난이도로 찾아요!',
    control: '두 그림 터치 · 하단 난이도/힌트',
    bg: '#EAF7F1',
    accent: '#3E9E7E',
    svg: `<rect x="5" y="8" width="11" height="15" rx="2.6" fill="#FFF7E8" stroke="#7D5E47" stroke-width="1.2"/><rect x="19" y="8" width="11" height="15" rx="2.6" fill="#E4F6FF" stroke="#7D5E47" stroke-width="1.2"/><circle cx="10.5" cy="15.5" r="2.8" fill="#FF9EB5" stroke="#7D5E47" stroke-width="0.8"/><circle cx="24.5" cy="15.5" r="2.8" fill="#56C794" stroke="#7D5E47" stroke-width="0.8"/><path d="M6.8 11.5h7.4M20.8 11.5h7.4" stroke="#C9A37D" stroke-width="1.1" stroke-linecap="round"/><circle cx="21.5" cy="22.5" r="4.2" fill="#CDEBFF" stroke="#7D5E47" stroke-width="1.4"/><path d="M24.6 25.6l5.4 5.4" stroke="#7D5E47" stroke-width="2.8" stroke-linecap="round"/><path d="M15.5 24l1.2 2.4 2.5 1.1-2.5 1.1-1.2 2.4-1.2-2.4-2.5-1.1 2.5-1.1z" fill="#FFD166"/>`,
    scoreScale: 35
  }
];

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

export function calcArcadeRewards(gameId, rawScore, isBonusToday = false) {
  const g = ARCADE_GAMES.find(x => x.id === gameId) || ARCADE_GAMES[0];
  const units = Math.max(0, rawScore / (g.scoreScale || 40));
  if (rawScore <= 0) {
    return { jelly: 0, stars: 0, energy: 2, hearts: 0, grade: '도전' };
  }
  const mult = isBonusToday ? 2 : 1;
  const capped = Math.min(24, units);
  const energy = Math.round(Math.min(20, 4 + Math.floor(capped * 0.7)) * mult);
  const grade = capped >= 15 ? 'S' : (capped >= 9 ? 'A' : (capped >= 4 ? 'B' : 'C'));
  return { jelly: 0, stars: 0, energy, hearts: 0, grade };
}
