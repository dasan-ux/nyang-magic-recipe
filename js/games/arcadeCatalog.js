// 냥이네 마법의 레시피 - Pou 스타일 22종 미니게임 카탈로그 (다층 캐주얼 일러스트 엠블럼 업그레이드)

export const ARCADE_CATEGORIES = [
  { id: 'all', label: '전체 22' },
  { id: 'jump', label: '점프·런' },
  { id: 'action', label: '액션' },
  { id: 'puzzle', label: '퍼즐' },
  { id: 'brain', label: '순발력' }
];

// 각 미니게임별 다층 음영·하이라이트가 살아있는 2D 캐주얼 게임 엠블럼 (viewBox 0 0 36 36)
export const ARCADE_GAMES = [
  // === 점프 · 런 (6종) ===
  {
    id: 'sky_jump',
    cat: 'jump',
    title: '스카이 점프',
    sub: '좌우 드래그로 구름 발판을 밟고 하늘 끝까지!',
    control: '좌우 드래그 / 터치',
    bg: '#E3F2FD',
    accent: '#4A90D9',
    svg: `<circle cx="27" cy="9" r="4" fill="#FFE07D"/><rect x="7" y="24" width="22" height="6" rx="3" fill="#BBDDF8"/><path d="M8 26c0-2.5 2-4.5 4.5-4.5.6 0 1.2.1 1.7.4a5.2 5.2 0 0 1 9.8.6 3.5 3.5 0 0 1-.5 6.5H10a2.5 2.5 0 0 1-2-3z" fill="#fff" stroke="#6AA9DC" stroke-width="1.2"/><path d="M18 18V7m0 0l-4 4m4-4l4 4" stroke="#3A80C9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    scoreScale: 12
  },
  {
    id: 'water_hop',
    cat: 'jump',
    title: '워터 홉',
    sub: '왼쪽(1칸) · 오른쪽(2칸) 터치로 연잎 건너기',
    control: '좌: 1칸 점프 · 우: 2칸 점프',
    bg: '#E2F6F0',
    accent: '#2FA884',
    svg: `<ellipse cx="11" cy="25" rx="7.5" ry="4" fill="none" stroke="#9EE0CA" stroke-width="1.2"/><path d="M11 24l5-2a6.5 3.8 0 1 1-1.5-1.8z" fill="#49BD90" stroke="#267D5C" stroke-width="1.1"/><path d="M25 18l5-2a6.5 3.8 0 1 1-1.5-1.8z" fill="#35A379" stroke="#267D5C" stroke-width="1.1"/><circle cx="22" cy="15" r="2.3" fill="#FF9EB5"/><path d="M11 19c3-7 10-8 14-4" stroke="#2A8F6C" stroke-width="2.2" fill="none" stroke-dasharray="2.2 2.8" stroke-linecap="round"/>`,
    scoreScale: 3
  },
  {
    id: 'cliff_dash',
    cat: 'jump',
    title: '절벽 질주',
    sub: '타이밍 맞춰 점프·2단 점프로 장애물 돌파!',
    control: '화면 터치 (2단 점프 가능)',
    bg: '#FFF0E3',
    accent: '#E67A45',
    svg: `<rect x="4" y="25" width="11" height="7" rx="2" fill="#C48B5C"/><rect x="3.5" y="23" width="12" height="4" rx="2" fill="#76C268"/><rect x="21" y="22" width="11" height="10" rx="2" fill="#C48B5C"/><rect x="20.5" y="20" width="12" height="4" rx="2" fill="#76C268"/><circle cx="18" cy="11" r="4.5" fill="#FFCA45" stroke="#D18B17" stroke-width="1.2"/><path d="M9 20c3-5 10-5 13-2" stroke="#E06D3B" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    scoreScale: 10
  },
  {
    id: 'cloud_flap',
    cat: 'jump',
    title: '구름 날기',
    sub: '톡톡 터치로 날개짓하며 정원 기둥 사이 통과',
    control: '터치하여 상승',
    bg: '#EAF4FF',
    accent: '#549664',
    svg: `<rect x="23" y="3" width="7" height="9" rx="1.5" fill="#78C285" stroke="#3F7A4A" stroke-width="1.1"/><rect x="21.5" y="10" width="10" height="3.5" rx="1.5" fill="#95DB9F" stroke="#3F7A4A" stroke-width="1.1"/><rect x="23" y="24" width="7" height="9" rx="1.5" fill="#78C285" stroke="#3F7A4A" stroke-width="1.1"/><rect x="21.5" y="22.5" width="10" height="3.5" rx="1.5" fill="#95DB9F" stroke="#3F7A4A" stroke-width="1.1"/><circle cx="12.5" cy="18" r="5.2" fill="#FFB978" stroke="#8C5830" stroke-width="1.2"/><path d="M9 17c-4-4-6 1-2 3z" fill="#fff" stroke="#7D97B8" stroke-width="1.1"/>`,
    scoreScale: 2
  },
  {
    id: 'free_fall',
    cat: 'jump',
    title: '스카이 낙하',
    sub: '먹구름을 피하고 별풍선을 모으며 하늘 다이빙',
    control: '좌우 드래그',
    bg: '#F1ECFD',
    accent: '#8765C9',
    svg: `<path d="M11 14l4 8m10-8l-4 8" stroke="#7D6B5D" stroke-width="1.3"/><path d="M8 14a10 10 0 0 1 20 0H8z" fill="#FF7E6B" stroke="#B84637" stroke-width="1.2"/><path d="M14 14a4 10 0 0 1 8 0h-8z" fill="#FFF5E4"/><circle cx="18" cy="25" r="4.2" fill="#FFCA45" stroke="#C98316" stroke-width="1.1"/>`,
    scoreScale: 14
  },
  {
    id: 'hill_drive',
    cat: 'jump',
    title: '언덕 카트',
    sub: '출렁이는 언덕 위 카트 균형 잡고 코인 질주',
    control: '우측 홀드: 가속 · 좌측: 브레이크',
    bg: '#E9F7E6',
    accent: '#5CA64B',
    svg: `<path d="M3 27q8-7 15-2t15-4v11H3z" fill="#C28D62"/><path d="M3 27q8-7 15-2t15-4" stroke="#72BF64" stroke-width="3.2" fill="none" stroke-linecap="round"/><rect x="9" y="15" width="15" height="6.5" rx="3" fill="#E86348" stroke="#8A301E" stroke-width="1.2"/><circle cx="12.5" cy="22.5" r="3" fill="#332C28"/><circle cx="12.5" cy="22.5" r="1.3" fill="#F5E6D3"/><circle cx="20.5" cy="22.5" r="3" fill="#332C28"/><circle cx="20.5" cy="22.5" r="1.3" fill="#F5E6D3"/>`,
    scoreScale: 15
  },

  // === 액션 (6종) ===
  {
    id: 'food_drop',
    cat: 'action',
    title: '먹보 냥이',
    sub: '하늘에서 떨어지는 간식을 바구니에 쏙쏙!',
    control: '좌우 드래그',
    bg: '#FFF2E0',
    accent: '#E88B38',
    svg: `<circle cx="13" cy="11" r="4.2" fill="#FF8FA3" stroke="#B84A62" stroke-width="1.1"/><circle cx="23" cy="15" r="3.6" fill="#FFCA45" stroke="#C98316" stroke-width="1.1"/><path d="M8 23h20l-2.5 7.5h-15z" fill="#D99B58" stroke="#8C5828" stroke-width="1.2"/><rect x="7" y="21.5" width="22" height="3" rx="1.5" fill="#F2BE7E" stroke="#8C5828" stroke-width="1.1"/>`,
    scoreScale: 5
  },
  {
    id: 'garden_dash',
    cat: 'action',
    title: '3레인 산책',
    sub: '꽃밭 산책로에서 울타리를 피해 간식 줍기',
    control: '좌·중·우 터치 또는 스와이프',
    bg: '#E6F5EA',
    accent: '#469E65',
    svg: `<rect x="7" y="4" width="22" height="28" rx="4" fill="#F7EFE2" stroke="#C7B299" stroke-width="1.2"/><path d="M14.3 6v24M21.7 6v24" stroke="#DFD0BC" stroke-width="1.5" stroke-dasharray="2.5 2.5"/><rect x="9" y="10" width="8" height="3.5" rx="1.5" fill="#F27D63" stroke="#9E3B26" stroke-width="1"/><circle cx="18" cy="25" r="4.2" fill="#469E65"/><circle cx="25" cy="15" r="3.2" fill="#FFCA45" stroke="#C98316" stroke-width="1"/>`,
    scoreScale: 8
  },
  {
    id: 'penalty_flick',
    cat: 'action',
    title: '슈팅 스타 골',
    sub: '골키퍼를 피해 축구공을 밀어 골인시키세요!',
    control: '공을 위로 스와이프 슛',
    bg: '#E6F5EC',
    accent: '#3988C4',
    svg: `<path d="M7 18V8h22v10" stroke="#4A7EB5" stroke-width="2.4" fill="none" stroke-linejoin="round"/><path d="M12 8v10M18 8v10M24 8v10M7 13h22" stroke="#B2CBE6" stroke-width="1"/><circle cx="18" cy="24.5" r="6" fill="#fff" stroke="#2B333E" stroke-width="1.4"/><polygon points="18,21.5 20.8,23.5 19.7,26.8 16.3,26.8 15.2,23.5" fill="#2F3947"/>`,
    scoreScale: 2
  },
  {
    id: 'snack_slice',
    cat: 'action',
    title: '간식 슬라이스',
    sub: '날아오르는 간식을 베고 심지 폭탄은 피하세요!',
    control: '드래그로 슬라이스',
    bg: '#FFEFF2',
    accent: '#DF5A78',
    svg: `<circle cx="14" cy="14" r="5" fill="#FF96AD" stroke="#B84B65" stroke-width="1.2"/><circle cx="23" cy="23" r="5" fill="#3B3E4A" stroke="#1E2028" stroke-width="1.2"/><path d="M25 18q3-3 5-1" stroke="#C99B5B" stroke-width="1.5" fill="none"/><circle cx="30" cy="17" r="1.8" fill="#FFCA3A"/><path d="M6 28L29 7" stroke="#DF5A78" stroke-width="3.4" stroke-linecap="round"/><path d="M7 27L29 7" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`,
    scoreScale: 6
  },
  {
    id: 'star_breaker',
    cat: 'action',
    title: '별빛 벽돌깨기',
    sub: '마법 패들로 별공을 튕겨 크리스탈 블록 격파!',
    control: '좌우 드래그',
    bg: '#EFEBFD',
    accent: '#7E5CC4',
    svg: `<rect x="5" y="7" width="8" height="4.8" rx="1.8" fill="#FF8BA7"/><rect x="14" y="7" width="8" height="4.8" rx="1.8" fill="#FFB940"/><rect x="23" y="7" width="8" height="4.8" rx="1.8" fill="#56C794"/><rect x="9.5" y="13.2" width="8" height="4.8" rx="1.8" fill="#69A6F5"/><rect x="18.5" y="13.2" width="8" height="4.8" rx="1.8" fill="#A682ED"/><circle cx="18" cy="22" r="3.2" fill="#FFCA45" stroke="#C98316" stroke-width="1"/><rect x="10" y="27" width="16" height="4" rx="2" fill="#8565D9" stroke="#53399E" stroke-width="1.1"/>`,
    scoreScale: 8
  },
  {
    id: 'yarn_snake',
    cat: 'action',
    title: '털실 꼬리잡기',
    sub: '털실을 모을수록 길어지는 꼬리! 부딪히지 마세요',
    control: '스와이프 또는 방향 버튼',
    bg: '#FFF1E6',
    accent: '#D96B43',
    svg: `<path d="M9 25h9a4.5 4.5 0 0 0 0-9h-3a4.5 4.5 0 0 1 0-7h10" stroke="#E07A52" stroke-width="3.2" stroke-linecap="round" fill="none"/><circle cx="9" cy="25" r="3.5" fill="#F2AD3D" stroke="#B87716" stroke-width="1"/><circle cx="18" cy="25" r="3.5" fill="#F07B4F" stroke="#B84A24" stroke-width="1"/><circle cx="26" cy="9" r="4.5" fill="#FFCA45" stroke="#C98316" stroke-width="1.1"/>`,
    scoreScale: 3
  },

  // === 퍼즐 (5종) ===
  {
    id: 'cake_stack',
    cat: 'puzzle',
    title: '케이크 타워',
    sub: '생크림 케이크 시트를 정확한 타이밍에 착착!',
    control: '화면 터치로 쌓기',
    bg: '#FFF0F5',
    accent: '#D95D85',
    svg: `<rect x="5" y="28" width="26" height="2.6" rx="1.3" fill="#D9C3CC"/><rect x="7" y="22" width="22" height="6" rx="2" fill="#F69EB2" stroke="#C96D83" stroke-width="1"/><rect x="7.5" y="22" width="21" height="2.2" rx="1" fill="#fff"/><rect x="10" y="15.5" width="16" height="6.5" rx="2" fill="#F7C47E" stroke="#C78F46" stroke-width="1"/><rect x="10.5" y="15.5" width="15" height="2.2" rx="1" fill="#fff"/><path d="M18 8c-2 0-3 2.5 0 5.5 3-3 2-5.5 0-5.5z" fill="#E83F5B"/>`,
    scoreScale: 2
  },
  {
    id: 'jelly_popper',
    cat: 'puzzle',
    title: '젤리 팝',
    sub: '2개 이상 붙어있는 말랑 젤리를 터치해 팡팡!',
    control: '연결된 젤리 터치 (45초)',
    bg: '#FFF6E2',
    accent: '#D99429',
    svg: `<rect x="7" y="7" width="10" height="10" rx="3" fill="#F7B733" stroke="#C28310" stroke-width="1"/><rect x="19" y="7" width="10" height="10" rx="3" fill="#FF7369" stroke="#C44137" stroke-width="1"/><rect x="7" y="19" width="10" height="10" rx="3" fill="#FF7369" stroke="#C44137" stroke-width="1"/><rect x="19" y="19" width="10" height="10" rx="3" fill="#45BF86" stroke="#248758" stroke-width="1"/><circle cx="10.5" cy="12" r="0.9" fill="#3A2820"/><circle cx="13.5" cy="12" r="0.9" fill="#3A2820"/><circle cx="22.5" cy="24" r="0.9" fill="#3A2820"/><circle cx="25.5" cy="24" r="0.9" fill="#3A2820"/>`,
    scoreScale: 25
  },
  {
    id: 'match_tap',
    cat: 'puzzle',
    title: '컬러 3매치',
    sub: '이웃한 보석을 바꿔 3개 이상 맞추고 시간 충전!',
    control: '인접 보석 두 개 터치 교환',
    bg: '#E8F7F1',
    accent: '#349E7E',
    svg: `<polygon points="11,12 16,18 11,24 6,18" fill="#4F95E6" stroke="#2A5E9E" stroke-width="1.1"/><polygon points="19,12 24,18 19,24 14,18" fill="#3FB888" stroke="#217856" stroke-width="1.1"/><circle cx="27.5" cy="18" r="4.5" fill="#FFB838" stroke="#C47B14" stroke-width="1.1"/><path d="M21 9q4-3 7 0" stroke="#2B8A6B" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    scoreScale: 20
  },
  {
    id: 'pastry_2048',
    cat: 'puzzle',
    title: '2048 디저트',
    sub: '밀어서 같은 디저트 일러스트 타일을 합치세요!',
    control: '상·하·좌·우 스와이프',
    bg: '#FFF3E4',
    accent: '#C97236',
    svg: `<rect x="5" y="7" width="26" height="23" rx="5.5" fill="#D9A36C"/><rect x="5" y="5.5" width="26" height="23" rx="5.5" fill="#FFF5E8" stroke="#C48B54" stroke-width="1.3"/><text x="18" y="21" text-anchor="middle" font-size="10.5" font-weight="800" fill="#9E521C">2048</text>`,
    scoreScale: 45
  },
  {
    id: 'connect_four',
    cat: 'puzzle',
    title: '냥이 사목 대결',
    sub: '고양이 AI와 번갈아 금화를 넣어 4줄 먼저 완성!',
    control: '원하는 세로줄 터치',
    bg: '#EAF2FC',
    accent: '#4A78B8',
    svg: `<rect x="6" y="7" width="24" height="22" rx="4" fill="#4676B8" stroke="#284A7A" stroke-width="1.2"/><circle cx="12" cy="13.5" r="2.7" fill="#DCE8F8"/><circle cx="18" cy="13.5" r="2.7" fill="#FFC43D"/><circle cx="24" cy="13.5" r="2.7" fill="#DCE8F8"/><circle cx="12" cy="21.5" r="2.7" fill="#FFC43D"/><circle cx="18" cy="21.5" r="2.7" fill="#F26659"/><circle cx="24" cy="21.5" r="2.7" fill="#FFC43D"/>`,
    scoreScale: 2
  },

  // === 순발력 · 두뇌 (5종) ===
  {
    id: 'memory_flip',
    cat: 'brain',
    title: '기억력 카드',
    sub: '뒤집힌 레시피 일러스트 카드의 짝을 맞추세요',
    control: '카드 터치',
    bg: '#F2ECFC',
    accent: '#7D60BA',
    svg: `<rect x="7" y="7" width="12" height="17" rx="2.5" fill="#B8A2E8" stroke="#6E52AD" stroke-width="1.1"/><rect x="16" y="10" width="13" height="18" rx="2.5" fill="#8468C4" stroke="#fff" stroke-width="1.4"/><polygon points="22.5,15 24,18 27,18.4 24.7,20.5 25.3,23.5 22.5,22 19.7,23.5 20.3,20.5 18,18.4 21,18" fill="#FFE394"/>`,
    scoreScale: 4
  },
  {
    id: 'find_cup',
    cat: 'brain',
    title: '야바위 컵 찾기',
    sub: '냥이가 숨은 도자기 찻잔을 눈으로 따라가세요!',
    control: '섞인 뒤 정답 찻잔 터치',
    bg: '#FFF1E8',
    accent: '#D66D4B',
    svg: `<path d="M5 25l2-9h6l2 9z" fill="#F09C80" stroke="#A65238" stroke-width="1"/><path d="M21 25l2-9h6l2 9z" fill="#F09C80" stroke="#A65238" stroke-width="1"/><path d="M12 23l2.5-11h7L24 23z" fill="#E07050" stroke="#8C371E" stroke-width="1.2"/><rect x="13.5" y="18" width="9" height="2" fill="#FFF4E8"/><circle cx="18" cy="10.5" r="2" fill="#FFD166"/>`,
    scoreScale: 2
  },
  {
    id: 'melody_simon',
    cat: 'brain',
    title: '오르골 멜로디',
    sub: '반짝이며 울리는 음계 순서를 기억해 따라 연주!',
    control: '순서대로 뮤직 패드 터치',
    bg: '#FFF4E8',
    accent: '#B57845',
    svg: `<rect x="6" y="6" width="24" height="24" rx="6" fill="#C99B6D" stroke="#7D5430" stroke-width="1.2"/><rect x="9" y="9" width="8" height="8" rx="2.5" fill="#EB6379"/><rect x="19" y="9" width="8" height="8" rx="2.5" fill="#4C8FE0"/><rect x="9" y="19" width="8" height="8" rx="2.5" fill="#44B57E"/><rect x="19" y="19" width="8" height="8" rx="2.5" fill="#F2AD33"/><circle cx="18" cy="18" r="3.5" fill="#FFFDF7" stroke="#E6B85C" stroke-width="1.2"/>`,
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
    svg: `<rect x="6" y="6" width="24" height="24" rx="6" fill="#fff" stroke="#D9CEBE" stroke-width="1.3"/><rect x="9" y="9" width="8" height="8" rx="3" fill="#EB5769"/><rect x="19" y="9" width="8" height="8" rx="3" fill="#4A89DC"/><rect x="9" y="19" width="8" height="8" rx="3" fill="#43A872"/><rect x="19" y="19" width="8" height="8" rx="3" fill="#EBAA28"/>`,
    scoreScale: 3
  },
  {
    id: 'mouse_tap',
    cat: 'brain',
    title: '장난감 쥐돌이',
    sub: '잔디 굴에서 쏙 나오는 태엽 쥐돌이만 터치!',
    control: '쥐돌이 터치 (35초)',
    bg: '#EAF7EC',
    accent: '#4B9960',
    svg: `<ellipse cx="18" cy="26" rx="11" ry="4" fill="#523624"/><circle cx="13" cy="14" r="3.2" fill="#8C9BA8" stroke="#586673" stroke-width="1"/><circle cx="23" cy="14" r="3.2" fill="#8C9BA8" stroke="#586673" stroke-width="1"/><ellipse cx="18" cy="20" rx="6.8" ry="6.5" fill="#8C9BA8" stroke="#586673" stroke-width="1.1"/><circle cx="18" cy="20.5" r="1.5" fill="#F0657A"/><path d="M7 26a11 4 0 0 0 22 0" stroke="#72BF6A" stroke-width="2.2" fill="none"/>`,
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

// 미니게임 점수 -> 정규화된 실력 등급 -> 젤리 & 별 & 에너지 보상 계산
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
