// 냥이네 마법의 레시피 - 수채화 애니메이션 고양이 렌더러 (투명 PNG + 수채화 코스튬)

export function getCatImgPath(catId) {
  return `./assets/cats/${catId}.png`;
}

// 고양이 머리 위 수채화풍 코스튬 오버레이 SVG
export function renderCostumeOverlay(costumeId) {
  if (!costumeId || costumeId === 'none') return '';

  const defs = `
    <defs>
      <filter id="softSh" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="2" stdDeviation="1.8" flood-color="#5B4636" flood-opacity="0.22"/>
      </filter>
      <linearGradient id="chefG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#F6EDE2"/>
      </linearGradient>
      <linearGradient id="pinkG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFC2D1"/><stop offset="100%" stop-color="#FF8FA3"/>
      </linearGradient>
      <linearGradient id="strawG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FCE7A8"/><stop offset="100%" stop-color="#E5BE70"/>
      </linearGradient>
      <linearGradient id="wizG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#A693DE"/><stop offset="100%" stop-color="#6E5B9E"/>
      </linearGradient>
      <linearGradient id="crownG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFF099"/><stop offset="100%" stop-color="#E8B238"/>
      </linearGradient>
    </defs>
  `;

  let body = '';
  let posClass = 'costume-hat';

  if (costumeId === 'ribbon') {
    body = `
      <g filter="url(#softSh)" transform="translate(50, 32)">
        <ellipse cx="-14" cy="0" rx="13" ry="8" transform="rotate(-14 -14 0)" fill="url(#pinkG)" stroke="#6B4F3E" stroke-width="2.2"/>
        <ellipse cx="14" cy="0" rx="13" ry="8" transform="rotate(14 14 0)" fill="url(#pinkG)" stroke="#6B4F3E" stroke-width="2.2"/>
        <circle cx="0" cy="0" r="6" fill="#FFE5EC" stroke="#6B4F3E" stroke-width="2"/>
      </g>
    `;
  } else if (costumeId === 'chef') {
    body = `
      <g filter="url(#softSh)" transform="translate(50, 34)">
        <path d="M-20 12 L-20 -2 C-30 -4 -30 -22 -14 -21 C-10 -32 10 -32 14 -21 C30 -22 30 -4 20 -2 L20 12 Z"
              fill="url(#chefG)" stroke="#6B4F3E" stroke-width="2.4" stroke-linejoin="round"/>
        <rect x="-20" y="6" width="40" height="8" rx="3" fill="#FFF3E0" stroke="#6B4F3E" stroke-width="2"/>
        <circle cx="0" cy="10" r="2.5" fill="#FF8FA3"/>
      </g>
    `;
  } else if (costumeId === 'strawhat') {
    body = `
      <g filter="url(#softSh)" transform="translate(50, 35)">
        <ellipse cx="0" cy="4" rx="36" ry="9" fill="url(#strawG)" stroke="#6B4F3E" stroke-width="2.2"/>
        <path d="M-20 3 Q-18 -18 0 -18 Q18 -18 20 3 Z" fill="url(#strawG)" stroke="#6B4F3E" stroke-width="2.2"/>
        <path d="M-20 0 Q0 6 20 0" fill="none" stroke="#FF8FA3" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="15" cy="-1" r="4.5" fill="#FFFDF9" stroke="#6B4F3E" stroke-width="1.5"/>
        <circle cx="15" cy="-1" r="2" fill="#FFE066"/>
      </g>
    `;
  } else if (costumeId === 'flower') {
    body = `
      <g filter="url(#softSh)" transform="translate(50, 36)">
        <path d="M-28 4 Q0 -10 28 4" fill="none" stroke="#75BA7E" stroke-width="4.5" stroke-linecap="round"/>
        <g transform="translate(-18, -1)"><circle r="6.5" fill="#FFFDF9" stroke="#6B4F3E" stroke-width="1.6"/><circle r="2.8" fill="#FFE066"/></g>
        <g transform="translate(0, -6)"><circle r="7.5" fill="#FFB3C6" stroke="#6B4F3E" stroke-width="1.6"/><circle r="3" fill="#FFE066"/></g>
        <g transform="translate(18, -1)"><circle r="6.5" fill="#FFFDF9" stroke="#6B4F3E" stroke-width="1.6"/><circle r="2.8" fill="#FFE066"/></g>
      </g>
    `;
  } else if (costumeId === 'glasses') {
    posClass = 'costume-glasses';
    body = `
      <g filter="url(#softSh)" transform="translate(50, 34)">
        <circle cx="-16" cy="0" r="11" fill="rgba(255,250,240,0.22)" stroke="#C98E34" stroke-width="2.6"/>
        <circle cx="16" cy="0" r="11" fill="rgba(255,250,240,0.22)" stroke="#C98E34" stroke-width="2.6"/>
        <line x1="-5" y1="0" x2="5" y2="0" stroke="#C98E34" stroke-width="2.6"/>
      </g>
    `;
  } else if (costumeId === 'wizard') {
    body = `
      <g filter="url(#softSh)" transform="translate(50, 36)">
        <ellipse cx="0" cy="6" rx="34" ry="8" fill="url(#wizG)" stroke="#5B4636" stroke-width="2.2"/>
        <path d="M-20 4 L-4 -32 L20 4 Z" fill="url(#wizG)" stroke="#5B4636" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M-17 1 Q0 6 17 1" fill="none" stroke="#FFE066" stroke-width="3.6"/>
        <circle cx="-3" cy="-14" r="3.4" fill="#FFF3A6"/>
        <circle cx="7" cy="-5" r="2.2" fill="#FFF3A6"/>
      </g>
    `;
  } else if (costumeId === 'crown') {
    body = `
      <g filter="url(#softSh)" transform="translate(50, 34)">
        <polygon points="-18,10 -22,-12 -7,-2 0,-18 7,-2 22,-12 18,10"
                 fill="url(#crownG)" stroke="#6B4F3E" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="0" cy="-18" r="3.2" fill="#FF758F" stroke="#6B4F3E" stroke-width="1.2"/>
        <circle cx="0" cy="2" r="3.2" fill="#FF758F"/>
      </g>
    `;
  }

  return `<svg viewBox="0 0 100 54" class="cat-costume-svg ${posClass}" aria-hidden="true">${defs}${body}</svg>`;
}

// 카드 / 주문서 / 아바타용 HTML 렌더러 (기존 renderCatSVG 인터페이스 호환!)
export function renderCatSVG(catId, options = {}) {
  const { mood = 'idle', costume = 'none' } = options;
  return `
    <div class="anime-cat-avatar ${mood === 'happy' ? 'is-happy' : ''}">
      <img src="${getCatImgPath(catId)}" alt="${catId}" class="anime-cat-img" draggable="false" />
      ${renderCostumeOverlay(costume)}
    </div>
  `;
}
