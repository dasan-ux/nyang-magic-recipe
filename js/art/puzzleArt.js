// 냥이네 마법의 레시피 - 수채화 그림책 전용 숨은그림 28종 + 틀린그림 환경 디테일 SVG 일러스트 라이브러리

const INK = '#5E4333';

// ===== 1. 숨은그림찾기 전용 28종 수채화 오브젝트 (각각 고유 일러스트 + 수수께끼 힌트) =====
// 모든 svg는 viewBox="-20 -20 40 40" 기준
export const HIDDEN_ILLUSTRATIONS = [
  {
    key: 'key', name: '황금 열쇠', riddle: '잠긴 보물함을 여는 반짝이는 것',
    svg: `<g stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
      <circle cx="-8" cy="0" r="6.5" fill="#FFE07D"/><circle cx="-8" cy="0" r="2.6" fill="#FFF8DC"/>
      <path d="M-1.5 0 L14 0 M9 0 L9 5.5 M13 0 L13 4.5" fill="none" stroke="#E5AA2C" stroke-width="3.2"/>
      <path d="M-1.5 0 L14 0 M9 0 L9 5.5 M13 0 L13 4.5" fill="none" stroke="${INK}" stroke-width="1.5"/>
    </g>`
  },
  {
    key: 'scissors', name: '재봉 가위', riddle: '실이나 종이를 싹둑 자르는 친구',
    svg: `<g stroke="${INK}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-2 0 L13 -7 L11 -2 L-1 2 Z" fill="#D8E2EC"/>
      <path d="M-2 0 L13 7 L11 2 L-1 -2 Z" fill="#C4D2E0"/>
      <circle cx="-9" cy="-5.5" r="4.5" fill="none" stroke="#FF8FA3" stroke-width="2.6"/>
      <circle cx="-9" cy="5.5" r="4.5" fill="none" stroke="#FF8FA3" stroke-width="2.6"/>
      <circle cx="0" cy="0" r="1.6" fill="#FFE07D"/>
    </g>`
  },
  {
    key: 'letter', name: '비밀 편지', riddle: '하트 도장이 찍힌 따뜻한 소식',
    svg: `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
      <rect x="-13" y="-9" width="26" height="18" rx="2.5" fill="#FFF8EC"/>
      <path d="M-13 -8 L0 2 L13 -8" fill="none"/>
      <path d="M0 4.5 C-4 1 -4.5 -2.5 -2 -2.8 C-0.5 -3 0 -1 0 -1 C0 -1 0.5 -3 2 -2.8 C4.5 -2.5 4 1 0 4.5 Z" fill="#FF758F" stroke="none"/>
    </g>`
  },
  {
    key: 'watch', name: '회중시계', riddle: '똑딱똑딱 시간을 알려주는 동그라미',
    svg: `<g stroke="${INK}" stroke-width="1.6">
      <circle cx="0" cy="-13" r="3" fill="none" stroke="#D9A438" stroke-width="2"/>
      <circle cx="0" cy="1" r="11" fill="#FFE699"/><circle cx="0" cy="1" r="8.2" fill="#FFFDF7"/>
      <path d="M0 1 L0 -4.5 M0 1 L4.5 2.5" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
      <circle cx="0" cy="1" r="1.4" fill="#E06D53" stroke="none"/>
    </g>`
  },
  {
    key: 'bell', name: '황금 방울', riddle: '흔들면 딸랑딸랑 맑은 소리가 나요',
    svg: `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
      <path d="M-10 7 Q-10 -9 0 -10 Q10 -9 10 7 Z" fill="#FFE07D"/>
      <ellipse cx="0" cy="7" rx="11" ry="3.2" fill="#E6AD38"/>
      <circle cx="0" cy="10" r="2.8" fill="#D48B22"/>
      <path d="M-4 -4 Q-2 -7 2 -6" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>
    </g>`
  },
  {
    key: 'candle', name: '미니 양초', riddle: '어두운 밤을 따스하게 밝히는 불꽃',
    svg: `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
      <path d="M0 -14 C4 -9 4 -5 0 -4 C-4 -5 -4 -9 0 -14 Z" fill="#FFBE55"/>
      <path d="M0 -10 C1.8 -8 1.8 -5.5 0 -5 C-1.8 -5.5 -1.8 -8 0 -10 Z" fill="#FFF4A8" stroke="none"/>
      <rect x="-6" y="-3" width="12" height="15" rx="2" fill="#FFF5E6"/>
      <path d="M-6 0 Q-3 4 0 0 Q3 3 6 0" fill="#FFD6E0" stroke="none"/>
      <ellipse cx="0" cy="12" rx="9" ry="2.6" fill="#E6BE8A"/>
    </g>`
  },
  {
    key: 'quill', name: '깃털 펜', riddle: '일기장에 이야기를 적는 하얀 깃털',
    svg: `<g stroke="${INK}" stroke-width="1.5" stroke-linejoin="round">
      <path d="M-10 12 C-8 2 -2 -10 11 -13 C11 -2 3 6 -6 9 Z" fill="#FFF3E0"/>
      <path d="M-11 13 L9 -11" fill="none" stroke="#C99668" stroke-width="1.6"/>
      <path d="M3 -5 L7 -2 M-1 -1 L3 2" fill="none" stroke="${INK}" stroke-width="1.1"/>
    </g>`
  },
  {
    key: 'compass', name: '나침반', riddle: '동서남북 방향을 가리키는 탐험 도구',
    svg: `<g stroke="${INK}" stroke-width="1.6">
      <circle cx="0" cy="0" r="11.5" fill="#E8C088"/><circle cx="0" cy="0" r="8.5" fill="#FFFDF7"/>
      <polygon points="0,-7 2.6,0 0,7 -2.6,0" fill="#D95D6F" stroke="none"/>
      <polygon points="0,0 2.6,0 0,7 -2.6,0" fill="#5D84C4" stroke="none"/>
      <circle cx="0" cy="0" r="1.7" fill="#FFE07D"/>
    </g>`
  },
  {
    key: 'butterfly', name: '파랑 나비', riddle: '나풀나풀 꽃 주변을 날아다니는 봄 손님',
    svg: `<g stroke="${INK}" stroke-width="1.5" stroke-linejoin="round">
      <ellipse cx="-7" cy="-4" rx="7.5" ry="5.5" transform="rotate(-22 -7 -4)" fill="#A8D8FF"/>
      <ellipse cx="7" cy="-4" rx="7.5" ry="5.5" transform="rotate(22 7 -4)" fill="#A8D8FF"/>
      <ellipse cx="-5.5" cy="4.5" rx="5.2" ry="4.2" fill="#D2ECFF"/>
      <ellipse cx="5.5" cy="4.5" rx="5.2" ry="4.2" fill="#D2ECFF"/>
      <rect x="-1.6" y="-8" width="3.2" height="16" rx="1.6" fill="#6E5544"/>
    </g>`
  },
  {
    key: 'ladybug', name: '무당벌레', riddle: '빨간 등에 까만 점이 콕콕 박힌 꼬마 벌레',
    svg: `<g stroke="${INK}" stroke-width="1.6">
      <circle cx="0" cy="-8" r="4.5" fill="#4A3B35"/>
      <ellipse cx="0" cy="2" rx="9" ry="10" fill="#FF6B7A"/>
      <line x1="0" y1="-7" x2="0" y2="12"/>
      <circle cx="-4" cy="-1" r="1.8" fill="#4A3B35" stroke="none"/>
      <circle cx="4" cy="-1" r="1.8" fill="#4A3B35" stroke="none"/>
      <circle cx="-3.5" cy="6" r="1.6" fill="#4A3B35" stroke="none"/>
      <circle cx="3.5" cy="6" r="1.6" fill="#4A3B35" stroke="none"/>
    </g>`
  },
  {
    key: 'snail', name: '느림보 달팽이', riddle: '집을 등에 업고 천천히 기어가는 친구',
    svg: `<g stroke="${INK}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-12 8 Q0 10 12 7 Q13 3 9 3 Q4 3 2 5 L-11 5 Z" fill="#FFE0B8"/>
      <circle cx="-2" cy="-1" r="7.8" fill="#E6A972"/>
      <path d="M-2 -1 C1 -1 2 2 -1 3 C-5 4 -6 -2 -2 -4 C3 -6 5 1 2 4" fill="none" stroke="${INK}" stroke-width="1.4"/>
      <line x1="9" y1="3" x2="11" y2="-3"/><line x1="11" y1="4" x2="14" y2="-1"/>
    </g>`
  },
  {
    key: 'shell', name: '분홍 소라', riddle: '귀에 대면 파도 소리가 들릴 것 같은 껍질',
    svg: `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
      <path d="M0 10 C-12 6 -14 -6 -4 -10 C0 -12 4 -12 8 -8 C14 -2 10 8 0 10 Z" fill="#FFD0DF"/>
      <path d="M0 9 L-7 -5 M0 9 L0 -9 M0 9 L7 -4" fill="none" stroke="#E08AA5" stroke-width="1.4"/>
    </g>`
  },
  {
    key: 'clover', name: '네잎클로버', riddle: '찾으면 오늘 하루 행운이 찾아온대요',
    svg: `<g stroke="${INK}" stroke-width="1.5" stroke-linejoin="round">
      <path d="M0 2 Q2 10 6 13" fill="none" stroke="#4D9457" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="-5.5" cy="-5" r="5" fill="#82D68B"/><circle cx="5.5" cy="-5" r="5" fill="#82D68B"/>
      <circle cx="-5.5" cy="4.5" r="5" fill="#6EC478"/><circle cx="5.5" cy="4.5" r="5" fill="#6EC478"/>
      <circle cx="0" cy="0" r="2.2" fill="#FFF3A1" stroke="none"/>
    </g>`
  },
  {
    key: 'mushroom', name: '점박이 버섯', riddle: '빨간 우산에 하얀 물방울이 박힌 숲속 친구',
    svg: `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
      <path d="M-4.5 2 L-5.5 11 Q0 13 5.5 11 L4.5 2 Z" fill="#FFF3DF"/>
      <path d="M-12 2 C-12 -11 12 -11 12 2 Z" fill="#FF7C70"/>
      <circle cx="-5" cy="-3.5" r="2.1" fill="#FFF8EE" stroke="none"/>
      <circle cx="4" cy="-5" r="2.4" fill="#FFF8EE" stroke="none"/>
      <circle cx="6.5" cy="-0.5" r="1.5" fill="#FFF8EE" stroke="none"/>
    </g>`
  },
  {
    key: 'fishbone', name: '생선 뼈다귀', riddle: '고양이가 맛있게 먹고 남긴 앙증맞은 흔적',
    svg: `<g stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-12 0 L-6 -5 L-6 5 Z" fill="#FFF8EE"/>
      <line x1="-6" y1="0" x2="9" y2="0" stroke-width="2"/>
      <line x1="-2" y1="-5" x2="-2" y2="5"/><line x1="2.5" y1="-5.5" x2="2.5" y2="5.5"/><line x1="6.5" y1="-4" x2="6.5" y2="4"/>
      <polygon points="9,0 14,-5 14,5" fill="#FFF8EE"/>
    </g>`
  },
  {
    key: 'yarn', name: '털실 뭉치', riddle: '고양이가 앞발로 굴리며 노는 동그란 실',
    svg: `<g stroke="${INK}" stroke-width="1.6">
      <circle cx="0" cy="0" r="10.5" fill="#FFB5C8"/>
      <path d="M-8 -5 Q0 -1 8 -6 M-9 1 Q0 5 9 0 M-6 7 Q2 3 8 6 M-3 -9 Q4 0 -3 9" fill="none" stroke="#E07592" stroke-width="1.4"/>
      <path d="M9 5 Q14 9 11 13" fill="none" stroke="#FF8DA5" stroke-width="2" stroke-linecap="round"/>
    </g>`
  },
  {
    key: 'paperplane', name: '종이비행기', riddle: '하얀 종이를 접어 휙 날리는 장난감',
    svg: `<g stroke="${INK}" stroke-width="1.5" stroke-linejoin="round">
      <polygon points="-13,2 13,-9 3,10 -2,4" fill="#FFFDF9"/>
      <polygon points="-2,4 13,-9 0,10" fill="#DFECF8"/>
      <line x1="-2" y1="4" x2="13" y2="-9"/>
    </g>`
  },
  {
    key: 'spool', name: '민트 실패', riddle: '예쁜 옷을 꿰매는 실이 감긴 나무 기둥',
    svg: `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
      <rect x="-7" y="-8" width="14" height="16" rx="1.5" fill="#9EE0C0"/>
      <path d="M-7 -4 L7 -4 M-7 0 L7 0 M-7 4 L7 4" stroke="#5AA682" stroke-width="1.3"/>
      <rect x="-10" y="-11" width="20" height="3.8" rx="1.5" fill="#E3B98A"/>
      <rect x="-10" y="7.2" width="20" height="3.8" rx="1.5" fill="#E3B98A"/>
    </g>`
  },
  {
    key: 'gem', name: '보라 수정', riddle: '영롱한 보랏빛으로 반짝이는 마법 보석',
    svg: `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
      <polygon points="0,-13 9,-3 5,11 -5,11 -9,-3" fill="#C9A8FF"/>
      <polygon points="0,-13 4,-3 0,11 -4,-3" fill="#E5D4FF" stroke="none"/>
      <line x1="-9" y1="-3" x2="9" y2="-3" stroke="#9B72DC"/>
    </g>`
  },
  {
    key: 'moon', name: '초승달 참', riddle: '밤하늘에 걸리는 노란 눈썹 모양 장식',
    svg: `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
      <path d="M4 -12 A11.5 11.5 0 1 0 4 11 A8.5 8.5 0 1 1 4 -12 Z" fill="#FFE680"/>
      <circle cx="8" cy="-1" r="2.2" fill="#FFF8CC" stroke="none"/>
    </g>`
  },
  {
    key: 'starcandy', name: '별사탕', riddle: '입안에서 달콤하게 녹는 뾰족한 사탕',
    svg: `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
      <polygon points="0,-12 3.5,-4 12,-3 5.5,2.5 7.5,11 0,6.5 -7.5,11 -5.5,2.5 -12,-3 -3.5,-4" fill="#FFD68A"/>
      <circle cx="-1.5" cy="-2" r="2" fill="#FFFDF5" stroke="none"/>
    </g>`
  },
  {
    key: 'paw', name: '발바닥 도장', riddle: '말랑말랑 핑크빛 고양이 발자국',
    svg: `<g stroke="${INK}" stroke-width="1.5">
      <ellipse cx="0" cy="4.5" rx="7" ry="5.5" fill="#FFA8BC"/>
      <circle cx="-7.5" cy="-3" r="3" fill="#FFA8BC"/>
      <circle cx="-2.6" cy="-7" r="3" fill="#FFA8BC"/>
      <circle cx="2.6" cy="-7" r="3" fill="#FFA8BC"/>
      <circle cx="7.5" cy="-3" r="3" fill="#FFA8BC"/>
    </g>`
  },
  {
    key: 'crown', name: '꼬마 왕관', riddle: '왕자님과 공주님이 머리에 쓰는 황금 장식',
    svg: `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
      <polygon points="-10,7 -12,-6 -4,0 0,-9 4,0 12,-6 10,7" fill="#FFE37A"/>
      <circle cx="0" cy="2" r="2.2" fill="#FF6B8B" stroke="none"/>
    </g>`
  },
  {
    key: 'glasses', name: '미니 안경', riddle: '글씨가 잘 보이게 도와주는 동그란 두 알',
    svg: `<g stroke="${INK}" stroke-width="1.7" fill="rgba(220,242,255,0.5)">
      <circle cx="-7" cy="0" r="5.6"/><circle cx="7" cy="0" r="5.6"/>
      <line x1="-1.4" y1="0" x2="1.4" y2="0"/>
    </g>`
  },
  {
    key: 'ribbon', name: '체리 리본', riddle: '선물 상자 위에 예쁘게 묶는 매듭',
    svg: `<g stroke="${INK}" stroke-width="1.5" stroke-linejoin="round">
      <ellipse cx="-7" cy="0" rx="6.5" ry="4.5" transform="rotate(-14 -7 0)" fill="#FF92AA"/>
      <ellipse cx="7" cy="0" rx="6.5" ry="4.5" transform="rotate(14 7 0)" fill="#FF92AA"/>
      <circle cx="0" cy="0" r="3.2" fill="#FFE0E8"/>
    </g>`
  },
  {
    key: 'acorn', name: '다람쥐 도토리', riddle: '모자를 꾹 눌러쓴 가을 숲속 열매',
    svg: `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
      <path d="M-7 -1 C-7 8 -2 12 0 13 C2 12 7 8 7 -1 Z" fill="#D99B66"/>
      <path d="M-9 -1 C-9 -9 9 -9 9 -1 Z" fill="#8C5936"/>
      <line x1="0" y1="-8" x2="1.5" y2="-13" stroke-width="2" stroke-linecap="round"/>
    </g>`
  },
  {
    key: 'cupcake', name: '미니 컵케이크', riddle: '하얀 크림 위에 체리가 톡 올라간 간식',
    svg: `<g stroke="${INK}" stroke-width="1.5" stroke-linejoin="round">
      <polygon points="-8,1 8,1 6,11 -6,11" fill="#F2C696"/>
      <path d="M-9 1 C-10 -7 -4 -10 0 -10 C4 -10 10 -7 9 1 Z" fill="#FFD6E4"/>
      <circle cx="0" cy="-10.5" r="2.8" fill="#FF5C77"/>
    </g>`
  },
  {
    key: 'minicat', name: '숨은 꼬마냥', riddle: '귀를 쫑긋 세우고 숨어있는 작은 고양이',
    svg: `<g stroke="${INK}" stroke-width="1.5" stroke-linejoin="round">
      <polygon points="-9,-4 -10,-13 -2,-8" fill="#FFCF9E"/>
      <polygon points="9,-4 10,-13 2,-8" fill="#FFCF9E"/>
      <ellipse cx="0" cy="1" rx="10.5" ry="8.8" fill="#FFE0BC"/>
      <circle cx="-3.6" cy="0" r="1.4" fill="${INK}" stroke="none"/>
      <circle cx="3.6" cy="0" r="1.4" fill="${INK}" stroke="none"/>
      <path d="M-2.2 3.2 Q0 5 2.2 3.2" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>
    </g>`
  }
];

export function renderHiddenIconSvg(svgBody, className = 'chip-svg-icon') {
  return `<svg viewBox="-20 -20 40 40" class="${className}" aria-hidden="true">${svgBody}</svg>`;
}

// ===== 2. 틀린그림찾기 전용 환경 디테일 렌더러 (시계·액자·전구·화분·찻잔·쿠션·창밖·책·고양이 표정 등!) =====
// variant: 0 (기본/위 그림) vs 1 (변형/아래 그림)
export function renderDiffFeatureSvg(feature, variant = 0) {
  const { type, x, y, s = 1, p = {} } = feature;
  const v = variant ? 1 : 0;
  let inner = '';

  switch (type) {
    case 'clock': {
      // 시계 바늘 시간 차이!
      const hAng = v === 0 ? (p.h0 ?? 90) : (p.h1 ?? 225);
      const mAng = v === 0 ? (p.m0 ?? 0) : (p.m1 ?? 140);
      inner = `
        <circle cx="0" cy="0" r="14" fill="#D9A878" stroke="${INK}" stroke-width="1.8"/>
        <circle cx="0" cy="0" r="10.8" fill="#FFFDF6" stroke="${INK}" stroke-width="1.2"/>
        <circle cx="0" cy="-8" r="1" fill="${INK}"/><circle cx="8" cy="0" r="1" fill="${INK}"/>
        <circle cx="0" cy="8" r="1" fill="${INK}"/><circle cx="-8" cy="0" r="1" fill="${INK}"/>
        <line x1="0" y1="0" x2="0" y2="-5.5" stroke="${INK}" stroke-width="2" stroke-linecap="round" transform="rotate(${hAng})"/>
        <line x1="0" y1="0" x2="0" y2="-8" stroke="#D96852" stroke-width="1.5" stroke-linecap="round" transform="rotate(${mAng})"/>
        <circle cx="0" cy="0" r="1.6" fill="${INK}"/>
      `;
      break;
    }
    case 'frame': {
      // 벽 액자 속 그림 차이 (물고기 vs 하트 / 달 vs 별)
      const motif = v === 0 ? (p.m0 || 'heart') : (p.m1 || 'star');
      const bg = p.bg || '#FFF5E8';
      let art = '';
      if (motif === 'heart') art = `<path d="M0 5 C-6 0 -7 -5 -3 -5.5 C-1 -5.8 0 -3 0 -3 C0 -3 1 -5.8 3 -5.5 C7 -5 6 0 0 5 Z" fill="#FF84A0"/>`;
      else if (motif === 'star') art = `<polygon points="0,-6.5 2,-2 7,-1.5 3.2,1.6 4.4,6.2 0,3.8 -4.4,6.2 -3.2,1.6 -7,-1.5 -2,-2" fill="#F2B838"/>`;
      else if (motif === 'moon') art = `<path d="M2 -6 A6 6 0 1 0 2 6 A4.2 4.2 0 1 1 2 -6 Z" fill="#F2C044"/>`;
      else art = `<ellipse cx="0" cy="1.5" rx="4.5" ry="3.5" fill="#FF9EB5"/><circle cx="-4" cy="-3" r="1.6" fill="#FF9EB5"/><circle cx="0" cy="-4.5" r="1.6" fill="#FF9EB5"/><circle cx="4" cy="-3" r="1.6" fill="#FF9EB5"/>`;
      inner = `
        <rect x="-13" y="-11" width="26" height="22" rx="2.5" fill="#C99668" stroke="${INK}" stroke-width="1.7"/>
        <rect x="-9.5" y="-7.5" width="19" height="15" rx="1" fill="${bg}" stroke="${INK}" stroke-width="1"/>
        ${art}
      `;
      break;
    }
    case 'bulb': {
      // 꼬마 전구 색깔 / 꺼짐 차이
      const col = v === 0 ? (p.c0 || '#FFF08A') : (p.c1 || '#FFA8C4');
      const off = v === 1 && p.turnOff;
      inner = `
        <line x1="0" y1="-12" x2="0" y2="-5" stroke="${INK}" stroke-width="1.4"/>
        <rect x="-3" y="-6" width="6" height="3.5" rx="1" fill="#8C6E58"/>
        <circle cx="0" cy="2" r="6.5" fill="${off ? '#DDD5CC' : col}" stroke="${INK}" stroke-width="1.5"/>
        ${off ? '' : `<circle cx="0" cy="2" r="10.5" fill="${col}" opacity="0.28"/>`}
      `;
      break;
    }
    case 'flowerpot': {
      // 화분 꽃 색깔 또는 꽃송이 개수 차이!
      const col = v === 0 ? (p.c0 || '#FF94AE') : (p.c1 || '#FFE066');
      const extraBloom = p.mode === 'count' ? v === 1 : true;
      inner = `
        <polygon points="-8,2 8,2 6,13 -6,13" fill="#D98B62" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
        <rect x="-9.5" y="-1" width="19" height="4" rx="1.5" fill="#E39C74" stroke="${INK}" stroke-width="1.4"/>
        <path d="M0 -1 L0 -10 M-1 -2 Q-7 -6 -7 -10 M1 -2 Q7 -6 7 -10" fill="none" stroke="#5EA668" stroke-width="2" stroke-linecap="round"/>
        <circle cx="-7" cy="-11" r="3.6" fill="${col}" stroke="${INK}" stroke-width="1.2"/>
        <circle cx="0" cy="-12" r="4" fill="${p.mode === 'count' ? (p.c0 || '#FF94AE') : col}" stroke="${INK}" stroke-width="1.2"/>
        ${extraBloom ? `<circle cx="7" cy="-11" r="3.6" fill="${col}" stroke="${INK}" stroke-width="1.2"/>` : ''}
      `;
      break;
    }
    case 'mug': {
      // 찻잔 손잡이 방향 반전 / 김(steam) 사라짐 / 색상 변화
      const flip = p.mode === 'flip' && v === 1;
      const noSteam = p.mode === 'steam' && v === 1;
      const col = p.mode === 'color' && v === 1 ? (p.c1 || '#A8DFC0') : (p.c0 || '#FFD4E0');
      inner = `
        <g ${flip ? 'transform="scale(-1,1)"' : ''}>
          ${noSteam ? '' : `<path d="M-3 -9 Q-5 -13 -2 -16 M3 -9 Q1 -13 4 -16" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.88"/>`}
          <path d="M7 -3 C13 -3 13 5 7 5" fill="none" stroke="${INK}" stroke-width="2.2"/>
          <path d="M-8 -6 L8 -6 L7 8 Q0 11 -7 8 Z" fill="${col}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
          <ellipse cx="0" cy="-6" rx="8" ry="2.2" fill="#C48F65" stroke="${INK}" stroke-width="1.3"/>
        </g>
      `;
      break;
    }
    case 'cushion': {
      // 쿠션 중앙 자수 무늬(별 vs 하트 vs 단추 없음) 또는 색깔 차이
      const col = p.mode === 'color' && v === 1 ? (p.c1 || '#CBE8F8') : (p.c0 || '#FFE0EA');
      const hasMark = !(p.mode === 'mark' && v === 1);
      inner = `
        <rect x="-13" y="-10" width="26" height="20" rx="7" fill="${col}" stroke="${INK}" stroke-width="1.7"/>
        ${hasMark
          ? (v === 1 && p.mode === 'swap'
              ? `<circle cx="0" cy="0" r="4.2" fill="#FFE07D" stroke="${INK}" stroke-width="1.3"/>`
              : `<polygon points="0,-5.5 1.8,-1.5 6,-1 2.8,1.8 3.6,5.8 0,3.6 -3.6,5.8 -2.8,1.8 -6,-1 -1.8,-1.5" fill="#FFFDF5" stroke="${INK}" stroke-width="1.2"/>`)
          : ''
        }
      `;
      break;
    }
    case 'books': {
      // 책 더미 띠 무늬/색상 차이
      const topCol = v === 0 ? (p.c0 || '#9CC8EB') : (p.c1 || '#F6A8BE');
      inner = `
        <rect x="-13" y="2" width="26" height="7" rx="1.8" fill="#E8C698" stroke="${INK}" stroke-width="1.5"/>
        <rect x="-11" y="-5" width="22" height="7" rx="1.8" fill="#A8DCB8" stroke="${INK}" stroke-width="1.5"/>
        <rect x="-12" y="-12" width="24" height="7" rx="1.8" fill="${topCol}" stroke="${INK}" stroke-width="1.5"/>
        <line x1="-6" y1="-12" x2="-6" y2="-5" stroke="#FFF8E8" stroke-width="2"/>
      `;
      break;
    }
    case 'jar': {
      // 유리병 뚜껑 색깔 / 내용물 차이
      const lidCol = v === 0 ? (p.c0 || '#FF8FA3') : (p.c1 || '#76C494');
      inner = `
        <rect x="-7.5" y="-5" width="15" height="16" rx="4" fill="rgba(255,252,245,0.88)" stroke="${INK}" stroke-width="1.6"/>
        <rect x="-5.5" y="1" width="11" height="8" rx="2" fill="${p.fill || '#FFD480'}" stroke="none"/>
        <rect x="-6.5" y="-10" width="13" height="5" rx="1.8" fill="${lidCol}" stroke="${INK}" stroke-width="1.5"/>
      `;
      break;
    }
    case 'skybird': {
      // 창밖 새 / 나비 / 구름 위치나 유무 차이
      if (p.mode === 'vanish' && v === 1) return '';
      const flip = p.mode === 'flip' && v === 1;
      const col = v === 0 ? (p.c0 || '#FFE680') : (p.c1 || '#FF9EB5');
      inner = `
        <g ${flip ? 'transform="scale(-1,1)"' : ''}>
          <ellipse cx="0" cy="1" rx="8" ry="5.5" fill="${col}" stroke="${INK}" stroke-width="1.4"/>
          <polygon points="7,0 12,-2 9,3" fill="#F29B44" stroke="${INK}" stroke-width="1.2"/>
          <path d="M-2 1 Q-5 -5 -9 -2" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
          <circle cx="4" cy="-0.5" r="1.2" fill="${INK}"/>
        </g>
      `;
      break;
    }
    case 'candle_prop': {
      // 촛불 불꽃 켜짐/꺼짐 차이
      const lit = v === 0;
      inner = `
        ${lit ? `<path d="M0 -13 C3.5 -8.5 3.5 -5 0 -4 C-3.5 -5 -3.5 -8.5 0 -13 Z" fill="#FFBE44" stroke="${INK}" stroke-width="1.2"/>` : `<line x1="0" y1="-4" x2="0" y2="-8" stroke="${INK}" stroke-width="1.5"/>`}
        <rect x="-5" y="-4" width="10" height="13" rx="2" fill="#FFF7EB" stroke="${INK}" stroke-width="1.5"/>
        <ellipse cx="0" cy="9" rx="8" ry="2.4" fill="#D9A86C" stroke="${INK}" stroke-width="1.4"/>
      `;
      break;
    }
    case 'critter': {
      // 작은 숨은 소품(무당벌레/나비/리본/별) 하나가 위 또는 아래에만!
      if ((p.showOnTop && v === 1) || (!p.showOnTop && v === 0)) return '';
      const ill = HIDDEN_ILLUSTRATIONS.find(it => it.key === (p.key || 'butterfly')) || HIDDEN_ILLUSTRATIONS[8];
      inner = ill.svg;
      break;
    }
    case 'cat_badge': {
      // 고양이 옆/머리에 달린 작은 리본이나 별핀 색깔/유무 차이!
      if (p.mode === 'vanish' && v === 1) return '';
      const col = v === 0 ? (p.c0 || '#FF8CA5') : (p.c1 || '#8CC8FF');
      inner = `
        <ellipse cx="-6" cy="0" rx="6" ry="3.8" transform="rotate(-14 -6 0)" fill="${col}" stroke="${INK}" stroke-width="1.4"/>
        <ellipse cx="6" cy="0" rx="6" ry="3.8" transform="rotate(14 6 0)" fill="${col}" stroke="${INK}" stroke-width="1.4"/>
        <circle cx="0" cy="0" r="2.8" fill="#FFF7E0" stroke="${INK}" stroke-width="1.3"/>
      `;
      break;
    }
    default:
      return '';
  }

  return `
    <g transform="translate(${x}, ${y}) scale(${s})" filter="url(#diffShadow)">
      ${inner}
    </g>
  `;
}
