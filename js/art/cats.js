// 냥이네 마법의 레시피 - 수채화 애니메이션 고양이 렌더러 (고양이별 맞춤 코스튬 앵커 시스템)

export function getCatImgPath(catId) {
  return `./assets/cats/${catId}.png`;
}

// 8마리 고양이 각각의 실제 머리 중심(x), 정수리/눈 높이(y), 비율(s), 머리 기울기(rot) 정밀 앵커
// 모든 좌표는 1:1 정사각형 고양이 PNG 기준 0~100 단위
export const CAT_ANCHORS = {
  mochi: {
    hat:     { x: 54.5, y: 12.6, s: 0.44, rot: -4 },
    ribbon:  { x: 42.5, y: 12.2, s: 0.36, rot: -22 },
    flower:  { x: 54.5, y: 14.8, s: 0.47, rot: -4 },
    glasses: { x: 56.0, y: 28.5, s: 0.43, rot: -4 }
  },
  oreo: {
    hat:     { x: 42.2, y: 12.6, s: 0.41, rot: 5 },
    ribbon:  { x: 52.8, y: 12.5, s: 0.34, rot: 22 },
    flower:  { x: 41.8, y: 14.6, s: 0.44, rot: 5 },
    glasses: { x: 40.2, y: 26.8, s: 0.38, rot: 5 }
  },
  kong: {
    hat:     { x: 49.4, y: 7.4,  s: 0.44, rot: 8 },
    ribbon:  { x: 37.8, y: 8.6,  s: 0.36, rot: -15 },
    flower:  { x: 48.5, y: 10.6, s: 0.47, rot: 8 },
    glasses: { x: 46.2, y: 23.2, s: 0.41, rot: 8 }
  },
  cloud: {
    hat:     { x: 48.0, y: 11.6, s: 0.40, rot: 0 },
    ribbon:  { x: 58.2, y: 11.4, s: 0.33, rot: 22 },
    flower:  { x: 48.0, y: 14.0, s: 0.43, rot: 0 },
    glasses: { x: 48.0, y: 26.0, s: 0.39, rot: 0 }
  },
  latte: {
    hat:     { x: 45.4, y: 12.2, s: 0.42, rot: 0 },
    ribbon:  { x: 34.4, y: 11.4, s: 0.35, rot: -22 },
    flower:  { x: 45.4, y: 14.6, s: 0.45, rot: 0 },
    glasses: { x: 45.4, y: 29.5, s: 0.44, rot: 0 }
  },
  snow: {
    hat:     { x: 43.5, y: 9.8,  s: 0.46, rot: 0 },
    ribbon:  { x: 55.6, y: 10.4, s: 0.37, rot: 22 },
    flower:  { x: 43.5, y: 13.2, s: 0.50, rot: 0 },
    glasses: { x: 43.5, y: 29.0, s: 0.45, rot: 0 }
  },
  bori: {
    hat:     { x: 44.6, y: 12.6, s: 0.43, rot: 3 },
    ribbon:  { x: 56.2, y: 12.6, s: 0.35, rot: 22 },
    flower:  { x: 44.6, y: 14.8, s: 0.46, rot: 3 },
    glasses: { x: 43.6, y: 28.5, s: 0.42, rot: 3 }
  },
  peach: {
    hat:     { x: 56.2, y: 9.8,  s: 0.46, rot: 0 },
    ribbon:  { x: 44.2, y: 10.4, s: 0.37, rot: -22 },
    flower:  { x: 56.2, y: 13.2, s: 0.50, rot: 0 },
    glasses: { x: 56.2, y: 29.0, s: 0.45, rot: 0 }
  }
};

function getCostumeSlot(costumeId) {
  if (costumeId === 'ribbon') return 'ribbon';
  if (costumeId === 'flower') return 'flower';
  if (costumeId === 'glasses') return 'glasses';
  return 'hat';
}

// 고양이별 정밀 앵커가 적용된 수채화풍 코스튬 SVG (100x100 통합 좌표계)
export function renderCostumeOverlay(costumeId, catId = 'mochi') {
  if (!costumeId || costumeId === 'none') return '';

  const anchors = CAT_ANCHORS[catId] || CAT_ANCHORS.mochi;
  const slot = getCostumeSlot(costumeId);
  const a = anchors[slot];
  const uid = `${catId}_${costumeId}`;

  const defs = `
    <defs>
      <filter id="sh_${uid}" x="-35%" y="-35%" width="170%" height="170%">
        <feDropShadow dx="0" dy="2.2" stdDeviation="1.8" flood-color="#5B4232" flood-opacity="0.28"/>
      </filter>
      <linearGradient id="chef_${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#F5EAD9"/>
      </linearGradient>
      <linearGradient id="pink_${uid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFD0DC"/><stop offset="100%" stop-color="#FF8DA5"/>
      </linearGradient>
      <linearGradient id="straw_${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FDF0BE"/><stop offset="100%" stop-color="#E3B96A"/>
      </linearGradient>
      <linearGradient id="wiz_${uid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#B09BE8"/><stop offset="100%" stop-color="#69549C"/>
      </linearGradient>
      <linearGradient id="crown_${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFF2A1"/><stop offset="100%" stop-color="#E5AA2C"/>
      </linearGradient>
    </defs>
  `;

  // 모든 코스튬 원점 (0, 0)은 착용 기준점:
  // hat: 모자 밑단 중앙 (정수리에 자연스럽게 얹힘)
  // ribbon: 리본 매듭 중심 (귀 옆/위쪽에 톡 얹힘)
  // flower: 화관 중앙 (이마 곡선에 맞게 감쌈)
  // glasses: 안경 브릿지 중심 (두 눈 사이 정중앙)
  let shape = '';

  if (costumeId === 'ribbon') {
    shape = `
      <g filter="url(#sh_${uid})">
        <path d="M-4 3 L-13 18 L-6 15 L-2 20 L0 5 Z" fill="#FF9EB5" stroke="#6B4F3E" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M4 3 L13 18 L6 15 L2 20 L0 5 Z" fill="#FF9EB5" stroke="#6B4F3E" stroke-width="2.2" stroke-linejoin="round"/>
        <ellipse cx="-15" cy="-1" rx="14" ry="9" transform="rotate(-14 -15 -1)" fill="url(#pink_${uid})" stroke="#6B4F3E" stroke-width="2.4"/>
        <ellipse cx="15" cy="-1" rx="14" ry="9" transform="rotate(14 15 -1)" fill="url(#pink_${uid})" stroke="#6B4F3E" stroke-width="2.4"/>
        <path d="M-12 -1 Q-7 -3 -4 -1" fill="none" stroke="#FFF4F7" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
        <path d="M12 -1 Q7 -3 4 -1" fill="none" stroke="#FFF4F7" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
        <circle cx="0" cy="0" r="6.5" fill="#FFE6EE" stroke="#6B4F3E" stroke-width="2.2"/>
        <circle cx="-1.5" cy="-1.5" r="2" fill="#FFFFFF" opacity="0.8"/>
      </g>
    `;
  } else if (costumeId === 'chef') {
    shape = `
      <g filter="url(#sh_${uid})">
        <path d="M-21 4 L-21 -8 C-34 -11 -33 -32 -15 -31 C-11 -44 11 -44 15 -31 C33 -32 34 -11 21 -8 L21 4 Z"
              fill="url(#chef_${uid})" stroke="#6B4F3E" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M-12 -28 Q-12 -16 -9 -9" fill="none" stroke="#E7D8C7" stroke-width="2" stroke-linecap="round"/>
        <path d="M12 -28 Q12 -16 9 -9" fill="none" stroke="#E7D8C7" stroke-width="2" stroke-linecap="round"/>
        <path d="M-21 -3 Q0 3 21 -3 L21 6 Q0 12 -21 6 Z" fill="#FFF3E0" stroke="#6B4F3E" stroke-width="2.3" stroke-linejoin="round"/>
        <circle cx="0" cy="3" r="3" fill="#FF8FA3"/>
      </g>
    `;
  } else if (costumeId === 'strawhat') {
    shape = `
      <g filter="url(#sh_${uid})">
        <ellipse cx="0" cy="2" rx="39" ry="10.5" fill="url(#straw_${uid})" stroke="#6B4F3E" stroke-width="2.4"/>
        <path d="M-22 1 Q-20 -22 0 -22 Q20 -22 22 1 Z" fill="url(#straw_${uid})" stroke="#6B4F3E" stroke-width="2.4"/>
        <path d="M-22 -2 Q0 5 22 -2" fill="none" stroke="#FF8FA3" stroke-width="5.2" stroke-linecap="round"/>
        <g transform="translate(16, -2)">
          <circle r="5.5" fill="#FFFDF9" stroke="#6B4F3E" stroke-width="1.8"/>
          <circle r="2.3" fill="#FFE066"/>
        </g>
      </g>
    `;
  } else if (costumeId === 'flower') {
    shape = `
      <g filter="url(#sh_${uid})">
        <path d="M-32 7 Q0 -8 32 7" fill="none" stroke="#6FB678" stroke-width="5.2" stroke-linecap="round"/>
        <ellipse cx="-26" cy="2" rx="6" ry="3.2" transform="rotate(-24 -26 2)" fill="#96D49D" stroke="#5A8E61" stroke-width="1.4"/>
        <ellipse cx="26" cy="2" rx="6" ry="3.2" transform="rotate(24 26 2)" fill="#96D49D" stroke="#5A8E61" stroke-width="1.4"/>
        <g transform="translate(-19, 1)">
          <circle r="7.2" fill="#FFFDF9" stroke="#6B4F3E" stroke-width="1.9"/>
          <circle r="3" fill="#FFE066"/>
        </g>
        <g transform="translate(0, -4)">
          <circle r="8.6" fill="#FFB8C9" stroke="#6B4F3E" stroke-width="1.9"/>
          <circle r="3.4" fill="#FFE066"/>
        </g>
        <g transform="translate(19, 1)">
          <circle r="7.2" fill="#FFFDF9" stroke="#6B4F3E" stroke-width="1.9"/>
          <circle r="3" fill="#FFE066"/>
        </g>
      </g>
    `;
  } else if (costumeId === 'glasses') {
    shape = `
      <g filter="url(#sh_${uid})">
        <path d="M-36 -3 L-30 -2" stroke="#C6892E" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M30 -2 L36 -3" stroke="#C6892E" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="-19" cy="0" r="12.5" fill="rgba(255,252,244,0.28)" stroke="#C6892E" stroke-width="3"/>
        <circle cx="19" cy="0" r="12.5" fill="rgba(255,252,244,0.28)" stroke="#C6892E" stroke-width="3"/>
        <path d="M-6.5 -1 Q0 -4.5 6.5 -1" fill="none" stroke="#C6892E" stroke-width="3" stroke-linecap="round"/>
        <path d="M-25 -5 Q-22 -8 -18 -7" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
        <path d="M13 -5 Q16 -8 20 -7" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
      </g>
    `;
  } else if (costumeId === 'wizard') {
    shape = `
      <g filter="url(#sh_${uid})">
        <ellipse cx="0" cy="3" rx="36" ry="9" fill="url(#wiz_${uid})" stroke="#584336" stroke-width="2.4"/>
        <path d="M-21 1 L-4 -39 L12 -14 L21 1 Z" fill="url(#wiz_${uid})" stroke="#584336" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M-19 -2 Q0 4 19 -2" fill="none" stroke="#FFE066" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M-4 -20 L-2.5 -15.5 L2 -14 L-2.5 -12.5 L-4 -8 L-5.5 -12.5 L-10 -14 L-5.5 -15.5 Z" fill="#FFF3A6"/>
        <circle cx="8" cy="-8" r="2.6" fill="#FFF3A6"/>
      </g>
    `;
  } else if (costumeId === 'crown') {
    shape = `
      <g filter="url(#sh_${uid})">
        <path d="M-19 5 L-24 -18 L-9 -7 L0 -24 L9 -7 L24 -18 L19 5 Q0 10 -19 5 Z"
              fill="url(#crown_${uid})" stroke="#6B4F3E" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="0" cy="-24" r="3.6" fill="#FF758F" stroke="#6B4F3E" stroke-width="1.5"/>
        <circle cx="-13" cy="-2" r="2.5" fill="#9EE6CF"/>
        <circle cx="0" cy="-1" r="3.5" fill="#FF758F"/>
        <circle cx="13" cy="-2" r="2.5" fill="#9EE6CF"/>
      </g>
    `;
  }

  return `
    <svg viewBox="0 0 100 100" class="cat-costume-overlay" aria-hidden="true">
      ${defs}
      <g transform="translate(${a.x}, ${a.y}) rotate(${a.rot}) scale(${a.s})">
        ${shape}
      </g>
    </svg>
  `;
}

// 카드 / 주문서 / 옷장 프리뷰 / 아바타용 통합 렌더러
export function renderCatSVG(catId, options = {}) {
  const { mood = 'idle', costume = 'none', sizeClass = '' } = options;
  return `
    <div class="anime-cat-avatar ${mood === 'happy' ? 'is-happy' : ''} ${sizeClass}">
      <div class="cat-sprite-frame">
        <img src="${getCatImgPath(catId)}" alt="${catId}" class="anime-cat-img" draggable="false" />
        ${renderCostumeOverlay(costume, catId)}
      </div>
    </div>
  `;
}
