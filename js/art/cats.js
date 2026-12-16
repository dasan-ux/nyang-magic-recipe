// 냥이네 마법의 레시피 - 수채화 고양이 렌더러 & Kenney Pixepal 스타일 102종 코스튬/배지 아트워크 시스템

import { COSTUMES } from '../catalog.js';

const PIXEL_INK = '#3A2838';

export function getCatImgPath(catId) {
  return `./assets/cats/${catId}.png`;
}

// 8마리 고양이 각각의 실제 머리·귀·눈·목·오라 정밀 앵커 (1:1 정사각형 0~100 기준)
export const CAT_ANCHORS = {
  mochi: {
    hat:     { x: 54.5, y: 12.6, s: 0.44, rot: -4 },
    ribbon:  { x: 42.5, y: 12.2, s: 0.36, rot: -22 },
    flower:  { x: 54.5, y: 14.8, s: 0.47, rot: -4 },
    glasses: { x: 56.0, y: 28.5, s: 0.43, rot: -4 },
    neck:    { x: 54.0, y: 49.0, s: 0.50, rot: -3 },
    aura:    { x: 54.0, y: 34.0, s: 0.92, rot: 0 }
  },
  oreo: {
    hat:     { x: 42.2, y: 12.6, s: 0.41, rot: 5 },
    ribbon:  { x: 52.8, y: 12.5, s: 0.34, rot: 22 },
    flower:  { x: 41.8, y: 14.6, s: 0.44, rot: 5 },
    glasses: { x: 40.2, y: 26.8, s: 0.38, rot: 5 },
    neck:    { x: 40.5, y: 45.5, s: 0.46, rot: 4 },
    aura:    { x: 44.0, y: 34.0, s: 0.90, rot: 0 }
  },
  kong: {
    hat:     { x: 49.4, y: 7.4,  s: 0.44, rot: 8 },
    ribbon:  { x: 37.8, y: 8.6,  s: 0.36, rot: -15 },
    flower:  { x: 48.5, y: 10.6, s: 0.47, rot: 8 },
    glasses: { x: 46.2, y: 23.2, s: 0.41, rot: 8 },
    neck:    { x: 45.5, y: 40.5, s: 0.48, rot: 6 },
    aura:    { x: 48.0, y: 32.0, s: 0.92, rot: 0 }
  },
  cloud: {
    hat:     { x: 48.0, y: 11.6, s: 0.40, rot: 0 },
    ribbon:  { x: 58.2, y: 11.4, s: 0.33, rot: 22 },
    flower:  { x: 48.0, y: 14.0, s: 0.43, rot: 0 },
    glasses: { x: 48.0, y: 26.0, s: 0.39, rot: 0 },
    neck:    { x: 48.0, y: 42.5, s: 0.45, rot: 0 },
    aura:    { x: 48.0, y: 33.0, s: 0.90, rot: 0 }
  },
  latte: {
    hat:     { x: 45.4, y: 12.2, s: 0.42, rot: 0 },
    ribbon:  { x: 34.4, y: 11.4, s: 0.35, rot: -22 },
    flower:  { x: 45.4, y: 14.6, s: 0.45, rot: 0 },
    glasses: { x: 45.4, y: 29.5, s: 0.44, rot: 0 },
    neck:    { x: 45.5, y: 46.0, s: 0.48, rot: 0 },
    aura:    { x: 46.0, y: 34.0, s: 0.92, rot: 0 }
  },
  snow: {
    hat:     { x: 43.5, y: 9.8,  s: 0.46, rot: 0 },
    ribbon:  { x: 55.6, y: 10.4, s: 0.37, rot: 22 },
    flower:  { x: 43.5, y: 13.2, s: 0.50, rot: 0 },
    glasses: { x: 43.5, y: 29.0, s: 0.45, rot: 0 },
    neck:    { x: 43.5, y: 46.5, s: 0.52, rot: 0 },
    aura:    { x: 44.0, y: 34.0, s: 0.94, rot: 0 }
  },
  bori: {
    hat:     { x: 44.6, y: 12.6, s: 0.43, rot: 3 },
    ribbon:  { x: 56.2, y: 12.6, s: 0.35, rot: 22 },
    flower:  { x: 44.6, y: 14.8, s: 0.46, rot: 3 },
    glasses: { x: 43.6, y: 28.5, s: 0.42, rot: 3 },
    neck:    { x: 44.0, y: 48.5, s: 0.49, rot: 2 },
    aura:    { x: 45.0, y: 34.0, s: 0.92, rot: 0 }
  },
  peach: {
    hat:     { x: 56.2, y: 9.8,  s: 0.46, rot: 0 },
    ribbon:  { x: 44.2, y: 10.4, s: 0.37, rot: -22 },
    flower:  { x: 56.2, y: 13.2, s: 0.50, rot: 0 },
    glasses: { x: 56.2, y: 29.0, s: 0.45, rot: 0 },
    neck:    { x: 56.2, y: 46.0, s: 0.52, rot: 0 },
    aura:    { x: 56.0, y: 34.0, s: 0.94, rot: 0 }
  }
};

// Kenney Pixepal 감성: 선명한 다크 픽셀 아웃라인(#3A2838) + 계단형 블록/베벨 하이라이트 + 흰색 픽셀 도트 광택
function renderCostumeShape(co, filterAttr = '') {
  const c1 = co.primary || '#FFC2D1';
  const c2 = co.secondary || '#FF8DA5';
  const c3 = co.accent || '#FFE699';
  const ink = PIXEL_INK;

  switch (co.shape) {
    // ===== 1. 리본 · 머리핀 (Pixepal 청키 블록 리본 & 도트 핀) =====
    case 'bow':
    case 'bow_dot':
    case 'bow_pearl':
      return `
        <g ${filterAttr} shape-rendering="geometricPrecision">
          <polygon points="-4,4 -14,19 -7,16 -2,21 0,6" fill="${c2}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
          <polygon points="4,4 14,19 7,16 2,21 0,6" fill="${c2}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
          <rect x="-26" y="-11" width="21" height="19" rx="5" transform="rotate(-10 -15 0)" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="5" y="-11" width="21" height="19" rx="5" transform="rotate(10 15 0)" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="-22" y="-8" width="9" height="4" rx="1.5" transform="rotate(-10 -15 0)" fill="#FFFFFF" opacity="0.72"/>
          <rect x="9" y="-8" width="9" height="4" rx="1.5" transform="rotate(10 15 0)" fill="#FFFFFF" opacity="0.72"/>
          ${co.shape === 'bow_dot' ? `
            <rect x="-20" y="-1" width="4" height="4" fill="${c3}"/>
            <rect x="-13" y="2" width="4" height="4" fill="${c3}"/>
            <rect x="16" y="-1" width="4" height="4" fill="${c3}"/>
            <rect x="9" y="2" width="4" height="4" fill="${c3}"/>
          ` : ''}
          <rect x="-7" y="-7" width="14" height="14" rx="4" fill="${c3}" stroke="${ink}" stroke-width="2.8"/>
          ${co.shape === 'bow_pearl'
            ? `<rect x="-3.5" y="-3.5" width="7" height="7" rx="2" fill="#FFFFFF" stroke="${ink}" stroke-width="1.4"/>`
            : `<rect x="-4" y="-4" width="4" height="4" fill="#FFFFFF" opacity="0.85"/>`}
        </g>
      `;

    case 'pin_cherry':
      return `
        <g ${filterAttr}>
          <path d="M-10 4 L-4 -12 L3 -14 L10 4" fill="none" stroke="${c2}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>
          <polygon points="3,-14 14,-19 16,-12 6,-9" fill="${c2}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
          <rect x="-18" y="-1" width="15" height="15" rx="5" fill="${c1}" stroke="${ink}" stroke-width="2.6"/>
          <rect x="3" y="0" width="15" height="15" rx="5" fill="${c1}" stroke="${ink}" stroke-width="2.6"/>
          <rect x="-15" y="2" width="4" height="4" fill="#FFFFFF" opacity="0.88"/>
          <rect x="6" y="3" width="4" height="4" fill="#FFFFFF" opacity="0.88"/>
        </g>
      `;

    case 'pin_star':
      return `
        <g ${filterAttr}>
          <polygon points="0,-17 5,-6 17,-5 8,3 11,15 0,9 -11,15 -8,3 -17,-5 -5,-6"
                   fill="${c1}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
          <rect x="-4" y="-6" width="5" height="5" fill="#FFFFFF" opacity="0.82"/>
          <rect x="-2" y="1" width="4" height="4" fill="${c2}" opacity="0.65"/>
        </g>
      `;

    case 'pin_berry':
      return `
        <g ${filterAttr}>
          <polygon points="-13,-6 13,-6 15,4 7,15 -7,15 -15,4" fill="${c1}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
          <polygon points="-11,-7 -4,-13 0,-9 4,-13 11,-7 5,-3 -5,-3" fill="${c2}" stroke="${ink}" stroke-width="2.3" stroke-linejoin="round"/>
          <rect x="-6" y="0" width="3" height="3" fill="${c3}"/>
          <rect x="3" y="1" width="3" height="3" fill="${c3}"/>
          <rect x="-2" y="7" width="3" height="3" fill="${c3}"/>
          <rect x="-10" y="-2" width="3" height="5" fill="#FFFFFF" opacity="0.7"/>
        </g>
      `;

    case 'pin_heart':
      return `
        <g ${filterAttr}>
          <polygon points="0,14 -15,1 -15,-9 -9,-14 -2,-14 0,-9 2,-14 9,-14 15,-9 15,1"
                   fill="${c1}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
          <rect x="-10" y="-10" width="5" height="4" fill="#FFFFFF" opacity="0.85"/>
        </g>
      `;

    case 'pin_butterfly':
      return `
        <g ${filterAttr}>
          <rect x="-22" y="-13" width="18" height="13" rx="4" transform="rotate(-12 -13 -6)" fill="${c1}" stroke="${ink}" stroke-width="2.5"/>
          <rect x="4" y="-13" width="18" height="13" rx="4" transform="rotate(12 13 -6)" fill="${c1}" stroke="${ink}" stroke-width="2.5"/>
          <rect x="-16" y="0" width="13" height="11" rx="4" fill="${c2}" stroke="${ink}" stroke-width="2.4"/>
          <rect x="3" y="0" width="13" height="11" rx="4" fill="${c2}" stroke="${ink}" stroke-width="2.4"/>
          <rect x="-18" y="-9" width="5" height="3" fill="#FFFFFF" opacity="0.75"/>
          <rect x="13" y="-9" width="5" height="3" fill="#FFFFFF" opacity="0.75"/>
          <rect x="-3" y="-12" width="6" height="23" rx="3" fill="${c3}" stroke="${ink}" stroke-width="2.3"/>
        </g>
      `;

    // ===== 2. 모자 · 베레모 (Pixepal 계단형 블록 모자) =====
    case 'chef':
      return `
        <g ${filterAttr}>
          <rect x="-27" y="-28" width="16" height="18" rx="6" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="11" y="-28" width="16" height="18" rx="6" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="-16" y="-38" width="32" height="26" rx="8" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="-11" y="-34" width="12" height="4" rx="2" fill="#FFFFFF" opacity="0.85"/>
          <rect x="-21" y="-10" width="42" height="14" rx="4" fill="${c2}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="-4" y="-6" width="8" height="6" rx="2" fill="${c3}" stroke="${ink}" stroke-width="1.8"/>
        </g>
      `;

    case 'straw':
      return `
        <g ${filterAttr}>
          <rect x="-38" y="-2" width="76" height="10" rx="5" fill="${c2}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="-23" y="-21" width="46" height="22" rx="7" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="-17" y="-17" width="16" height="4" rx="2" fill="#FFFFFF" opacity="0.72"/>
          <rect x="-23" y="-6" width="46" height="7" fill="${c3}" stroke="${ink}" stroke-width="2.3"/>
          <rect x="11" y="-9" width="11" height="11" rx="3" fill="#FFFFFF" stroke="${ink}" stroke-width="2.2"/>
          <rect x="14.5" y="-5.5" width="4" height="4" fill="#FFE066"/>
        </g>
      `;

    case 'beret':
      return `
        <g ${filterAttr}>
          <rect x="-2" y="-29" width="6" height="7" rx="2" fill="${c2}" stroke="${ink}" stroke-width="2.2"/>
          <rect x="-29" y="-22" width="58" height="22" rx="10" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="-21" y="-18" width="18" height="4" rx="2" fill="#FFFFFF" opacity="0.72"/>
          <rect x="-22" y="-4" width="44" height="8" rx="3" fill="${c2}" stroke="${ink}" stroke-width="2.5"/>
          <rect x="11" y="-15" width="5" height="5" rx="1" fill="${c3}"/>
        </g>
      `;

    case 'beanie':
      return `
        <g ${filterAttr}>
          <rect x="-8" y="-35" width="16" height="13" rx="5" fill="${c3}" stroke="${ink}" stroke-width="2.6"/>
          <rect x="-23" y="-23" width="46" height="24" rx="10" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="-15" y="-19" width="14" height="4" rx="2" fill="#FFFFFF" opacity="0.68"/>
          <rect x="-26" y="-5" width="52" height="11" rx="4" fill="${c2}" stroke="${ink}" stroke-width="2.8"/>
          <line x1="-12" y1="-4" x2="-12" y2="5" stroke="${ink}" stroke-width="2.2"/>
          <line x1="0" y1="-4" x2="0" y2="5" stroke="${ink}" stroke-width="2.2"/>
          <line x1="12" y1="-4" x2="12" y2="5" stroke="${ink}" stroke-width="2.2"/>
        </g>
      `;

    case 'sailor':
      return `
        <g ${filterAttr}>
          <polygon points="-26,3 -22,-19 22,-19 26,3" fill="${c1}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
          <rect x="-17" y="-15" width="16" height="3.5" fill="#FFFFFF" opacity="0.8"/>
          <rect x="-26" y="-4" width="52" height="8" rx="3" fill="${c2}" stroke="${ink}" stroke-width="2.6"/>
          <rect x="-4.5" y="-14" width="9" height="9" rx="2.5" fill="${c3}" stroke="${ink}" stroke-width="2.1"/>
        </g>
      `;

    case 'detective':
      return `
        <g ${filterAttr}>
          <rect x="-34" y="-3" width="68" height="8" rx="4" fill="${c2}" stroke="${ink}" stroke-width="2.6"/>
          <rect x="-22" y="-22" width="44" height="22" rx="9" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <line x1="-18" y1="-11" x2="18" y2="-11" stroke="${c3}" stroke-width="2.2" opacity="0.6"/>
          <line x1="0" y1="-21" x2="0" y2="-1" stroke="${c3}" stroke-width="2.2" opacity="0.6"/>
          <rect x="-4" y="-26" width="8" height="5" rx="2" fill="${c2}" stroke="${ink}" stroke-width="2"/>
        </g>
      `;

    case 'acorn':
      return `
        <g ${filterAttr}>
          <rect x="-2.5" y="-34" width="5" height="11" rx="2" fill="${c2}" stroke="${ink}" stroke-width="2.2"/>
          <polygon points="3,-30 15,-33 14,-25 4,-24" fill="${c3}" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round"/>
          <rect x="-25" y="-23" width="50" height="25" rx="10" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="-27" y="-5" width="54" height="9" rx="4" fill="${c2}" stroke="${ink}" stroke-width="2.6"/>
          <rect x="-16" y="-18" width="12" height="4" rx="1.5" fill="#FFFFFF" opacity="0.6"/>
        </g>
      `;

    case 'animal_bear':
      return `
        <g ${filterAttr}>
          <rect x="-27" y="-29" width="16" height="16" rx="6" fill="${c1}" stroke="${ink}" stroke-width="2.7"/>
          <rect x="-23" y="-25" width="8" height="8" rx="3" fill="${c3}"/>
          <rect x="11" y="-29" width="16" height="16" rx="6" fill="${c1}" stroke="${ink}" stroke-width="2.7"/>
          <rect x="15" y="-25" width="8" height="8" rx="3" fill="${c3}"/>
          <rect x="-24" y="-18" width="48" height="23" rx="10" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="-14" y="-14" width="14" height="4" rx="2" fill="#FFFFFF" opacity="0.65"/>
        </g>
      `;

    case 'animal_bunny':
      return `
        <g ${filterAttr}>
          <rect x="-19" y="-43" width="12" height="30" rx="6" transform="rotate(-8 -13 -28)" fill="${c1}" stroke="${ink}" stroke-width="2.6"/>
          <rect x="-16" y="-38" width="6" height="20" rx="3" transform="rotate(-8 -13 -28)" fill="${c3}"/>
          <rect x="7" y="-43" width="12" height="30" rx="6" transform="rotate(8 13 -28)" fill="${c1}" stroke="${ink}" stroke-width="2.6"/>
          <rect x="10" y="-38" width="6" height="20" rx="3" transform="rotate(8 13 -28)" fill="${c3}"/>
          <rect x="-24" y="-14" width="48" height="19" rx="8" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="-14" y="-10" width="12" height="3.5" rx="1.5" fill="#FFFFFF" opacity="0.75"/>
        </g>
      `;

    // ===== 3. 마법 · 판타지 =====
    case 'wizard':
      return `
        <g ${filterAttr}>
          <rect x="-36" y="-1" width="72" height="9" rx="4.5" fill="${c2}" stroke="${ink}" stroke-width="2.8"/>
          <polygon points="-21,0 -5,-39 9,-34 6,-22 21,0" fill="${c1}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
          <rect x="-21" y="-5" width="42" height="6" rx="2" fill="${c3}" stroke="${ink}" stroke-width="2.2"/>
          <rect x="-5" y="-19" width="6" height="6" fill="${c3}" stroke="${ink}" stroke-width="1.6"/>
          <rect x="5" y="-11" width="4" height="4" fill="#FFFFFF" opacity="0.85"/>
        </g>
      `;

    case 'halo':
      return `
        <g ${filterAttr}>
          <rect x="-23" y="-26" width="46" height="12" rx="6" fill="none" stroke="${ink}" stroke-width="6.8"/>
          <rect x="-23" y="-26" width="46" height="12" rx="6" fill="none" stroke="${c1}" stroke-width="3.6"/>
          <rect x="-15" y="-27" width="10" height="2.5" fill="#FFFFFF"/>
        </g>
      `;

    case 'horns':
      return `
        <g ${filterAttr}>
          <polygon points="-22,3 -29,-11 -24,-24 -14,-19 -10,3" fill="${c1}" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
          <polygon points="22,3 29,-11 24,-24 14,-19 10,3" fill="${c1}" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
          <rect x="-24" y="-16" width="4" height="4" fill="${c3}" opacity="0.85"/>
          <rect x="20" y="-16" width="4" height="4" fill="${c3}" opacity="0.85"/>
        </g>
      `;

    case 'unicorn':
      return `
        <g ${filterAttr}>
          <polygon points="0,-39 -10,2 10,2" fill="${c1}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
          <line x1="-6" y1="-10" x2="6" y2="-14" stroke="${ink}" stroke-width="2.2"/>
          <line x1="-4" y1="-21" x2="4" y2="-25" stroke="${ink}" stroke-width="2.2"/>
          <rect x="-16" y="-3" width="10" height="10" rx="3" fill="${c2}" stroke="${ink}" stroke-width="2.2"/>
          <rect x="6" y="-3" width="10" height="10" rx="3" fill="${c2}" stroke="${ink}" stroke-width="2.2"/>
          <rect x="-5" y="-2" width="10" height="10" rx="3" fill="${c3}" stroke="${ink}" stroke-width="2.2"/>
        </g>
      `;

    case 'sprout':
      return `
        <g ${filterAttr}>
          <rect x="-2" y="-22" width="4" height="25" rx="2" fill="${c2}" stroke="${ink}" stroke-width="2.2"/>
          <rect x="-21" y="-28" width="19" height="11" rx="5" transform="rotate(-18 -11 -22)" fill="${c1}" stroke="${ink}" stroke-width="2.5"/>
          <rect x="2" y="-28" width="19" height="11" rx="5" transform="rotate(18 11 -22)" fill="${c1}" stroke="${ink}" stroke-width="2.5"/>
          <rect x="-15" y="-26" width="6" height="2.5" transform="rotate(-18 -11 -22)" fill="#FFFFFF" opacity="0.8"/>
        </g>
      `;

    case 'crescent':
      return `
        <g ${filterAttr}>
          <path d="M7 -32 A15 15 0 1 0 7 -2 A10.5 10.5 0 1 1 7 -32 Z" fill="${c1}" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
          <rect x="8" y="-19" width="5" height="5" fill="${c3}" stroke="${ink}" stroke-width="1.6"/>
        </g>
      `;

    case 'crystal':
      return `
        <g ${filterAttr}>
          <rect x="-28" y="-2" width="56" height="6" rx="3" fill="${c2}" stroke="${ink}" stroke-width="2.3"/>
          <polygon points="0,-21 10,-5 0,8 -10,-5" fill="${c1}" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
          <polygon points="0,-16 4,-5 0,2 -4,-5" fill="#FFFFFF" opacity="0.78"/>
        </g>
      `;

    case 'rainbow':
      return `
        <g ${filterAttr}>
          <path d="M-27 4 A27 23 0 0 1 27 4" fill="none" stroke="${ink}" stroke-width="17" stroke-linecap="square"/>
          <path d="M-27 4 A27 23 0 0 1 27 4" fill="none" stroke="${c1}" stroke-width="12"/>
          <path d="M-21 4 A21 18 0 0 1 21 4" fill="none" stroke="${c2}" stroke-width="7"/>
          <path d="M-16 4 A16 13 0 0 1 16 4" fill="none" stroke="${c3}" stroke-width="3.5"/>
          <rect x="-33" y="-2" width="13" height="10" rx="4" fill="#FFFFFF" stroke="${ink}" stroke-width="2.4"/>
          <rect x="20" y="-2" width="13" height="10" rx="4" fill="#FFFFFF" stroke="${ink}" stroke-width="2.4"/>
        </g>
      `;

    // ===== 4. 왕관 · 티아라 (Pixepal 아케이드 킹 크라운) =====
    case 'crown':
      return `
        <g ${filterAttr}>
          <polygon points="-20,6 -25,-19 -10,-7 0,-25 10,-7 25,-19 20,6"
                   fill="${c1}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
          <rect x="-20" y="0" width="40" height="7" rx="2" fill="${c2}" stroke="${ink}" stroke-width="2.4"/>
          <rect x="-4" y="-12" width="8" height="8" rx="2" fill="${c3}" stroke="${ink}" stroke-width="2"/>
          <rect x="-15" y="-9" width="5" height="5" rx="1" fill="#FFFFFF" stroke="${ink}" stroke-width="1.5"/>
          <rect x="10" y="-9" width="5" height="5" rx="1" fill="#FFFFFF" stroke="${ink}" stroke-width="1.5"/>
        </g>
      `;

    case 'tiara':
      return `
        <g ${filterAttr}>
          <polygon points="-26,6 -19,-13 -9,-4 0,-25 9,-4 19,-13 26,6"
                   fill="${c1}" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
          <rect x="-4.5" y="-13" width="9" height="9" rx="2.5" fill="${c3}" stroke="${ink}" stroke-width="2"/>
          <rect x="-17" y="-5" width="5" height="5" rx="1.5" fill="${c2}" stroke="${ink}" stroke-width="1.5"/>
          <rect x="12" y="-5" width="5" height="5" rx="1.5" fill="${c2}" stroke="${ink}" stroke-width="1.5"/>
        </g>
      `;

    // ===== 5. 화관 (Pixepal 블록 플라워 화관) =====
    case 'flower':
      return `
        <g ${filterAttr}>
          <rect x="-32" y="-2" width="64" height="8" rx="4" fill="${c3}" stroke="${ink}" stroke-width="2.5"/>
          <g transform="translate(-19, 1)">
            <rect x="-7.5" y="-7.5" width="15" height="15" rx="4.5" fill="${c1}" stroke="${ink}" stroke-width="2.4"/>
            <rect x="-3" y="-3" width="6" height="6" rx="1.5" fill="#FFE066" stroke="${ink}" stroke-width="1.4"/>
          </g>
          <g transform="translate(0, -3)">
            <rect x="-9" y="-9" width="18" height="18" rx="5" fill="${c2}" stroke="${ink}" stroke-width="2.6"/>
            <rect x="-3.5" y="-3.5" width="7" height="7" rx="2" fill="#FFE066" stroke="${ink}" stroke-width="1.5"/>
          </g>
          <g transform="translate(19, 1)">
            <rect x="-7.5" y="-7.5" width="15" height="15" rx="4.5" fill="${c1}" stroke="${ink}" stroke-width="2.4"/>
            <rect x="-3" y="-3" width="6" height="6" rx="1.5" fill="#FFE066" stroke="${ink}" stroke-width="1.4"/>
          </g>
        </g>
      `;

    // ===== 6. 안경 · 선글라스 (Pixepal 도트 프레임 안경) =====
    case 'round':
      return `
        <g ${filterAttr}>
          <line x1="-36" y1="-2" x2="-30" y2="-2" stroke="${ink}" stroke-width="3.6" stroke-linecap="square"/>
          <line x1="30" y1="-2" x2="36" y2="-2" stroke="${ink}" stroke-width="3.6" stroke-linecap="square"/>
          <rect x="-31" y="-12" width="24" height="22" rx="7" fill="${c2}" stroke="${ink}" stroke-width="3.2"/>
          <rect x="-29" y="-10" width="20" height="18" rx="5" fill="none" stroke="${c1}" stroke-width="2"/>
          <rect x="7" y="-12" width="24" height="22" rx="7" fill="${c2}" stroke="${ink}" stroke-width="3.2"/>
          <rect x="9" y="-10" width="20" height="18" rx="5" fill="none" stroke="${c1}" stroke-width="2"/>
          <rect x="-7" y="-4" width="14" height="4" fill="${ink}"/>
          <rect x="-26" y="-7" width="6" height="3" fill="#FFFFFF" opacity="0.85"/>
          <rect x="12" y="-7" width="6" height="3" fill="#FFFFFF" opacity="0.85"/>
        </g>
      `;

    case 'heart':
      return `
        <g ${filterAttr}>
          <polygon points="-19,11 -32,0 -32,-9 -26,-13 -21,-13 -19,-9 -17,-13 -12,-13 -6,-9 -6,0"
                   fill="${c2}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
          <polygon points="19,11 6,0 6,-9 12,-13 17,-13 19,-9 21,-13 26,-13 32,-9 32,0"
                   fill="${c2}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
          <rect x="-6" y="-4" width="12" height="4" fill="${c1}" stroke="${ink}" stroke-width="1.8"/>
          <rect x="-27" y="-8" width="5" height="3" fill="#FFFFFF" opacity="0.85"/>
          <rect x="11" y="-8" width="5" height="3" fill="#FFFFFF" opacity="0.85"/>
        </g>
      `;

    case 'star':
      return `
        <g ${filterAttr}>
          <polygon points="-19,-14 -15,-4 -5,-3 -13,3 -11,13 -19,8 -27,13 -25,3 -33,-3 -23,-4"
                   fill="${c2}" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
          <polygon points="19,-14 23,-4 33,-3 25,3 27,13 19,8 11,13 13,3 5,-3 15,-4"
                   fill="${c2}" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
          <rect x="-6" y="-3" width="12" height="4" fill="${c1}" stroke="${ink}" stroke-width="1.8"/>
        </g>
      `;

    case 'sunglass':
      return `
        <g ${filterAttr}>
          <rect x="-35" y="-9" width="70" height="5" rx="2" fill="${ink}"/>
          <rect x="-33" y="-8" width="26" height="17" rx="3" fill="${ink}"/>
          <rect x="-31" y="-6" width="22" height="13" rx="2" fill="${c1}"/>
          <rect x="7" y="-8" width="26" height="17" rx="3" fill="${ink}"/>
          <rect x="9" y="-6" width="22" height="13" rx="2" fill="${c1}"/>
          <rect x="-28" y="-4" width="8" height="3" fill="#FFFFFF" opacity="0.85"/>
          <rect x="-28" y="1" width="4" height="3" fill="#FFFFFF" opacity="0.85"/>
          <rect x="12" y="-4" width="8" height="3" fill="#FFFFFF" opacity="0.85"/>
          <rect x="12" y="1" width="4" height="3" fill="#FFFFFF" opacity="0.85"/>
        </g>
      `;

    case 'monocle':
      return `
        <g ${filterAttr}>
          <rect x="7" y="-12" width="24" height="24" rx="7" fill="${c2}" stroke="${ink}" stroke-width="3.2"/>
          <rect x="9" y="-10" width="20" height="20" rx="5" fill="none" stroke="${c1}" stroke-width="2"/>
          <path d="M31 4 L34 14 L29 24" fill="none" stroke="${c1}" stroke-width="2.6" stroke-dasharray="3 2"/>
          <rect x="12" y="-7" width="6" height="3" fill="#FFFFFF" opacity="0.85"/>
        </g>
      `;

    // ===== 7. 목도리 · 스카프 · 목걸이 =====
    case 'scarf':
      return `
        <g ${filterAttr}>
          <rect x="6" y="4" width="13" height="23" rx="3" transform="rotate(-8 12 15)" fill="${c2}" stroke="${ink}" stroke-width="2.6"/>
          <rect x="-29" y="-6" width="58" height="16" rx="6" fill="${c1}" stroke="${ink}" stroke-width="2.8"/>
          <rect x="-18" y="-5" width="7" height="14" fill="${c3}" opacity="0.8"/>
          <rect x="-3" y="-5" width="7" height="14" fill="${c3}" opacity="0.8"/>
          <rect x="12" y="-5" width="7" height="14" fill="${c3}" opacity="0.8"/>
          <rect x="-29" y="-6" width="58" height="16" rx="6" fill="none" stroke="${ink}" stroke-width="2.8"/>
        </g>
      `;

    case 'bell':
      return `
        <g ${filterAttr}>
          <rect x="-27" y="-4" width="54" height="8" rx="4" fill="${c1}" stroke="${ink}" stroke-width="2.6"/>
          <rect x="-9" y="0" width="18" height="17" rx="6" fill="${c2}" stroke="${ink}" stroke-width="2.7"/>
          <line x1="-6" y1="10" x2="6" y2="10" stroke="${ink}" stroke-width="2.2"/>
          <rect x="-2" y="9" width="4" height="5" fill="${ink}"/>
          <rect x="-5" y="3" width="4" height="3" fill="#FFFFFF" opacity="0.85"/>
        </g>
      `;

    case 'pearl':
      return `
        <g ${filterAttr}>
          ${[-22, -13, -4, 5, 14, 23].map(px => {
            const py = Math.round(Math.cos((px / 24) * 1.3) * 7) - 1;
            return `<rect x="${px - 4.5}" y="${py - 4.5}" width="9" height="9" rx="3" fill="${c1}" stroke="${ink}" stroke-width="2.2"/>`;
          }).join('')}
        </g>
      `;

    case 'bowtie':
      return `
        <g ${filterAttr}>
          <rect x="-25" y="-2" width="50" height="6" rx="3" fill="${c2}" stroke="${ink}" stroke-width="2.3"/>
          <polygon points="-2,4 -19,-6 -19,14" fill="${c1}" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
          <polygon points="2,4 19,-6 19,14" fill="${c1}" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
          <rect x="-5" y="-1" width="10" height="10" rx="3" fill="${c3}" stroke="${ink}" stroke-width="2.5"/>
        </g>
      `;

    case 'cape':
      return `
        <g ${filterAttr}>
          <polygon points="-30,-5 30,-5 37,18 16,25 0,20 -16,25 -37,18"
                   fill="${c1}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
          <line x1="-29" y1="14" x2="29" y2="14" stroke="${c3}" stroke-width="3.2" stroke-dasharray="5 4"/>
          <rect x="-5" y="-2" width="10" height="10" rx="3" fill="${c3}" stroke="${ink}" stroke-width="2.3"/>
        </g>
      `;

    // ===== 8. 특수 오라 · 날개 (Pixepal 도트 파티클 오라) =====
    case 'aura_stars':
      return `
        <g class="costume-aura-anim" ${filterAttr}>
          <rect x="-36" y="-20" width="8" height="8" rx="1.5" fill="${c1}" stroke="${ink}" stroke-width="2"/>
          <rect x="28" y="-15" width="8" height="8" rx="1.5" fill="${c2}" stroke="${ink}" stroke-width="2"/>
          <rect x="-38" y="11" width="6" height="6" fill="${c3}" stroke="${ink}" stroke-width="1.8"/>
          <rect x="31" y="14" width="7" height="7" fill="${c1}" stroke="${ink}" stroke-width="1.8"/>
          <rect x="-3" y="-35" width="6" height="6" fill="${c2}" stroke="${ink}" stroke-width="1.8"/>
        </g>
      `;

    case 'aura_hearts':
      return `
        <g class="costume-aura-anim" ${filterAttr}>
          <polygon points="-31,-11 -37,-17 -37,-22 -33,-24 -31,-21 -29,-24 -25,-22 -25,-17" fill="${c1}" stroke="${ink}" stroke-width="1.8"/>
          <polygon points="31,-7 25,-13 25,-18 29,-20 31,-17 33,-20 37,-18 37,-13" fill="${c2}" stroke="${ink}" stroke-width="1.8"/>
          <rect x="-36" y="11" width="6" height="6" rx="1.5" fill="${c1}" stroke="${ink}" stroke-width="1.8"/>
          <rect x="30" y="13" width="6" height="6" rx="1.5" fill="${c3}" stroke="${ink}" stroke-width="1.8"/>
        </g>
      `;

    case 'aura_petals':
      return `
        <g class="costume-aura-anim" ${filterAttr}>
          <rect x="-37" y="-19" width="9" height="6" rx="2" transform="rotate(-30 -32 -16)" fill="${c1}" stroke="${ink}" stroke-width="1.8"/>
          <rect x="28" y="-15" width="9" height="6" rx="2" transform="rotate(25 32 -12)" fill="${c2}" stroke="${ink}" stroke-width="1.8"/>
          <rect x="-39" y="11" width="8" height="5" rx="2" transform="rotate(20 -35 14)" fill="${c2}" stroke="${ink}" stroke-width="1.8"/>
          <rect x="30" y="13" width="8" height="5" rx="2" transform="rotate(-25 34 16)" fill="${c1}" stroke="${ink}" stroke-width="1.8"/>
        </g>
      `;

    case 'aura_bubbles':
      return `
        <g class="costume-aura-anim" ${filterAttr}>
          <rect x="-38" y="-20" width="11" height="11" rx="4" fill="${c1}" fill-opacity="0.72" stroke="${ink}" stroke-width="2"/>
          <rect x="28" y="-14" width="10" height="10" rx="3.5" fill="${c2}" fill-opacity="0.72" stroke="${ink}" stroke-width="2"/>
          <rect x="-39" y="11" width="8" height="8" rx="3" fill="${c2}" fill-opacity="0.75" stroke="${ink}" stroke-width="1.8"/>
          <rect x="29" y="11" width="11" height="11" rx="4" fill="${c1}" fill-opacity="0.72" stroke="${ink}" stroke-width="2"/>
        </g>
      `;

    case 'aura_notes':
      return `
        <g class="costume-aura-anim" ${filterAttr} font-size="13" font-weight="900" text-anchor="middle">
          <text x="-32" y="-11" fill="${c1}" stroke="${ink}" stroke-width="0.9">♪</text>
          <text x="33" y="-5" fill="${c2}" stroke="${ink}" stroke-width="0.9">♫</text>
          <text x="-34" y="18" fill="${c3}" stroke="${ink}" stroke-width="0.9">♪</text>
          <text x="34" y="20" fill="${c1}" stroke="${ink}" stroke-width="0.9">♬</text>
        </g>
      `;

    case 'aura_snow':
      return `
        <g class="costume-aura-anim" ${filterAttr}>
          <rect x="-36" y="-18" width="8" height="8" rx="2" fill="${c1}" stroke="${ink}" stroke-width="1.8"/>
          <rect x="29" y="-14" width="8" height="8" rx="2" fill="${c2}" stroke="${ink}" stroke-width="1.8"/>
          <rect x="-37" y="12" width="6" height="6" fill="#FFFFFF" stroke="${ink}" stroke-width="1.7"/>
          <rect x="31" y="14" width="6" height="6" fill="#FFFFFF" stroke="${ink}" stroke-width="1.7"/>
        </g>
      `;

    case 'aura_butterflies':
      return `
        <g class="costume-aura-anim" ${filterAttr}>
          <g transform="translate(-32,-15)">
            <rect x="-7" y="-5" width="6" height="7" rx="2" fill="${c1}" stroke="${ink}" stroke-width="1.8"/>
            <rect x="1" y="-5" width="6" height="7" rx="2" fill="${c1}" stroke="${ink}" stroke-width="1.8"/>
          </g>
          <g transform="translate(33,-9)">
            <rect x="-7" y="-5" width="6" height="7" rx="2" fill="${c2}" stroke="${ink}" stroke-width="1.8"/>
            <rect x="1" y="-5" width="6" height="7" rx="2" fill="${c2}" stroke="${ink}" stroke-width="1.8"/>
          </g>
          <rect x="31" y="13" width="5" height="5" fill="${c3}" stroke="${ink}" stroke-width="1.6"/>
        </g>
      `;

    case 'aura_halo':
      return `
        <g class="costume-aura-anim" ${filterAttr}>
          <rect x="-37" y="-37" width="74" height="74" rx="22" fill="none" stroke="${c1}" stroke-width="3.6" stroke-dasharray="7 5"/>
          <rect x="-37" y="-19" width="6" height="6" fill="${c3}" stroke="${ink}" stroke-width="1.7"/>
          <rect x="31" y="-19" width="6" height="6" fill="${c2}" stroke="${ink}" stroke-width="1.7"/>
        </g>
      `;

    case 'aura_wings':
      return `
        <g class="costume-aura-anim" ${filterAttr}>
          <polygon points="-16,8 -44,-14 -46,6 -33,16 -43,25 -33,35 -17,22"
                   fill="${c1}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
          <polygon points="16,8 44,-14 46,6 33,16 43,25 33,35 17,22"
                   fill="${c2}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
          <rect x="-38" y="-3" width="6" height="6" fill="#FFFFFF" opacity="0.8"/>
          <rect x="32" y="-3" width="6" height="6" fill="#FFFFFF" opacity="0.8"/>
        </g>
      `;

    default:
      return '';
  }
}

let costumeSvgSeq = 0;

// 고양이별 정밀 앵커가 적용된 Pixepal 아케이드 코스튬 SVG (흰색 스티커 외곽 림 + 픽셀 드롭섀도우)
export function renderCostumeOverlay(costumeId, catId = 'mochi') {
  if (!costumeId || costumeId === 'none') return '';
  const co = COSTUMES.find(c => c.id === costumeId);
  if (!co || co.shape === 'none') return '';

  const anchors = CAT_ANCHORS[catId] || CAT_ANCHORS.mochi;
  const a = anchors[co.slot] || anchors.hat;
  costumeSvgSeq = (costumeSvgSeq + 1) % 100000;
  const uid = `pxc_${catId}_${costumeSvgSeq}`;

  // Kenney Pixepal 오브젝트 특유의 바깥쪽 깔끔한 흰색 테두리(White Sticker Outline) + 하드 블록 그림자
  const defs = `
    <defs>
      <filter id="${uid}" x="-35%" y="-35%" width="170%" height="170%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="1.15" result="dilated"/>
        <feFlood flood-color="#FFFFFF" flood-opacity="0.95" result="white"/>
        <feComposite in="white" in2="dilated" operator="in" result="outline"/>
        <feDropShadow in="outline" dx="0" dy="1.8" stdDeviation="0.4" flood-color="${PIXEL_INK}" flood-opacity="0.32" result="shadowed"/>
        <feMerge>
          <feMergeNode in="shadowed"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
  `;

  const shape = renderCostumeShape(co, `filter="url(#${uid})"`);
  const behindClass = co.shape === 'aura_wings' ? 'behind-cat' : '';

  return `
    <svg viewBox="0 0 100 100" class="cat-costume-overlay ${behindClass}" aria-hidden="true">
      ${defs}
      <g transform="translate(${a.x}, ${a.y}) rotate(${a.rot}) scale(${a.s})">
        ${shape}
      </g>
    </svg>
  `;
}

// 옷장 타일용 Pixepal 스타일 아이템 아이콘 배지 (시스템 이모지 대신 실제 Pixepal 코스튬 아트워크 표시!)
export function renderCostumePixelBadge(co) {
  if (!co || co.id === 'none') {
    return `
      <svg viewBox="-36 -36 72 72" class="pixepal-item-svg" aria-hidden="true">
        <rect x="-18" y="-14" width="36" height="28" rx="9" fill="#FFCB9A" stroke="${PIXEL_INK}" stroke-width="3"/>
        <polygon points="-16,-11 -18,-25 -5,-14" fill="#FFCB9A" stroke="${PIXEL_INK}" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="16,-11 18,-25 5,-14" fill="#FFCB9A" stroke="${PIXEL_INK}" stroke-width="3" stroke-linejoin="round"/>
        <rect x="-9" y="-3" width="4" height="5" rx="1.5" fill="${PIXEL_INK}"/>
        <rect x="5" y="-3" width="4" height="5" rx="1.5" fill="${PIXEL_INK}"/>
        <rect x="-2.5" y="2" width="5" height="3.5" rx="1.5" fill="#FF85A1"/>
      </svg>
    `;
  }

  const isTall = /chef|wizard|animal_bunny|unicorn|acorn|beanie/.test(co.shape);
  const viewBox = isTall ? '-44 -48 88 68' : '-44 -38 88 70';
  return `
    <svg viewBox="${viewBox}" class="pixepal-item-svg" aria-hidden="true">
      ${renderCostumeShape(co)}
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

// 하우스 씬 전용: 8마리 품종별 관절형(Articulated) 멀티 포즈 라이브 캐릭터 리그
// - 앉기/애교/윙크/점프/식빵낮잠 포즈(.cat-pose-sit) + 엎드려 네 발로 걷기/전력 우다다 달리기 포즈(.cat-pose-quad)
// - 귀·꼬리·앞발·뒷다리·머리·눈꺼풀(깜빡임/윙크/초승달눈/꿀잠눈) 독립 관절 애니메이션 지원!
const CAT_RIG_STYLES = {
  mochi: {
    fur: '#FFC98E', furDark: '#E69955', belly: '#FFF6E8', earIn: '#FFA4B0',
    iris: '#8B4F24', nose: '#FF8598', cheek: '#FF9BAE', pattern: 'tabby', stripe: '#D98038', fluffy: false
  },
  oreo: {
    fur: '#433D44', furDark: '#2C272E', belly: '#FFFDF9', earIn: '#F3A4B2',
    iris: '#E2A83B', nose: '#FF90A4', cheek: '#FFA3B8', pattern: 'tuxedo', stripe: '#252026', fluffy: false
  },
  kong: {
    fur: '#FFF8EE', furDark: '#EEDEC8', belly: '#FFFFFF', earIn: '#FFA5B2',
    iris: '#7A9E47', nose: '#FF869C', cheek: '#FF9EB2', pattern: 'calico', patchA: '#F19A56', patchB: '#4D433F', fluffy: false
  },
  cloud: {
    fur: '#A6B5C6', furDark: '#8294A8', belly: '#DAE3EC', earIn: '#DFA2B2',
    iris: '#57B69B', nose: '#7D6A78', cheek: '#F4A6BA', pattern: 'solid', stripe: '#7E8FA2', fluffy: false
  },
  latte: {
    fur: '#F6E7D4', furDark: '#DFC9AE', belly: '#FFF9F0', earIn: '#D29B8A',
    iris: '#55A6E8', nose: '#6E4F44', cheek: '#FFA6B6', pattern: 'siamese', point: '#7E5B47', fluffy: false
  },
  snow: {
    fur: '#FFFFFF', furDark: '#E5ECF4', belly: '#FFFFFF', earIn: '#FFB6C8',
    iris: '#69B6F5', nose: '#FF8FAB', cheek: '#FFACC2', pattern: 'fluffy', stripe: '#DCE4EE', fluffy: true
  },
  bori: {
    fur: '#C4C8D0', furDark: '#999FA9', belly: '#F5F7FA', earIn: '#EFA6B4',
    iris: '#76A84C', nose: '#E07D8E', cheek: '#FFA2B5', pattern: 'tabby', stripe: '#676E7A', fluffy: false
  },
  peach: {
    fur: '#FFE7EE', furDark: '#F6C6D4', belly: '#FFF9FB', earIn: '#FF9CB5',
    iris: '#9C6ADE', nose: '#FF7D9C', cheek: '#FF98B4', pattern: 'peach_calico', patchA: '#FFB185', patchB: '#F497B6', fluffy: true
  }
};

// 관절 리그 내부(머리/목/몸통)에 직접 부착되어 고양이 고개 갸웃·달리기 동작을 함께 따라가는 인라인 코스튬 렌더러
function renderInlineRigCostume(costumeId, catId, pose = 'sit', placement = 'head') {
  if (!costumeId || costumeId === 'none') return '';
  const co = COSTUMES.find(c => c.id === costumeId);
  if (!co || co.shape === 'none') return '';

  const isBodySlot = co.slot === 'neck' || co.slot === 'aura';
  if (placement === 'body' && !isBodySlot) return '';
  if (placement === 'head' && isBodySlot) return '';

  costumeSvgSeq = (costumeSvgSeq + 1) % 100000;
  const uid = `rigc_${catId}_${pose}_${costumeSvgSeq}`;
  const defs = `
    <defs>
      <filter id="${uid}" x="-35%" y="-35%" width="170%" height="170%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="1.1" result="dilated"/>
        <feFlood flood-color="#FFFFFF" flood-opacity="0.94" result="white"/>
        <feComposite in="white" in2="dilated" operator="in" result="outline"/>
        <feMerge>
          <feMergeNode in="outline"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
  `;
  const shape = renderCostumeShape(co, `filter="url(#${uid})"`);

  // 포즈별 슬롯 장착 좌표 (앉은 포즈 vs 엎드려 달리는 네발 포즈)
  const SIT_SLOT_MAP = {
    hat:     { x: 60, y: 20, s: 0.48, rot: 0 },
    ribbon:  { x: 45, y: 21, s: 0.39, rot: -20 },
    flower:  { x: 60, y: 22.5, s: 0.50, rot: 0 },
    glasses: { x: 60, y: 40.5, s: 0.47, rot: 0 },
    neck:    { x: 60, y: 58.5, s: 0.53, rot: 0 },
    aura:    { x: 60, y: 52, s: 0.96, rot: 0 }
  };
  const QUAD_SLOT_MAP = {
    hat:     { x: 84, y: 31, s: 0.44, rot: 8 },
    ribbon:  { x: 73, y: 32, s: 0.36, rot: -12 },
    flower:  { x: 84, y: 33.5, s: 0.46, rot: 8 },
    glasses: { x: 87, y: 49, s: 0.42, rot: 5 },
    neck:    { x: 75, y: 63, s: 0.46, rot: 14 },
    aura:    { x: 60, y: 58, s: 0.92, rot: 0 }
  };

  const map = pose === 'quad' ? QUAD_SLOT_MAP : SIT_SLOT_MAP;
  const a = map[co.slot] || map.hat;
  return `
    <g class="rig-costume-group slot-${co.slot}">
      ${defs}
      <g transform="translate(${a.x}, ${a.y}) rotate(${a.rot}) scale(${a.s})">
        ${shape}
      </g>
    </g>
  `;
}

// 하우스 씬용 관절형 라이브 고양이 렌더러 (앉기·윙크·꾹꾹이·발흔들기 + 엎드려 손발 움직이며 달리기!)
export function render3DCatActorInner(catId, dispName, costume = 'none') {
  const st = CAT_RIG_STYLES[catId] || CAT_RIG_STYLES.mochi;
  const ink = PIXEL_INK;
  costumeSvgSeq = (costumeSvgSeq + 1) % 100000;
  const gid = `catg_${catId}_${costumeSvgSeq}`;

  const coObj = COSTUMES.find(c => c.id === costume);
  const isWings = coObj?.shape === 'aura_wings';

  const sitBodyCostume = renderInlineRigCostume(costume, catId, 'sit', 'body');
  const sitHeadCostume = renderInlineRigCostume(costume, catId, 'sit', 'head');
  const quadBodyCostume = renderInlineRigCostume(costume, catId, 'quad', 'body');
  const quadHeadCostume = renderInlineRigCostume(costume, catId, 'quad', 'head');

  // 품종별 앉은 몸통 무늬
  let sitTorsoMarkings = '';
  let sitHeadMarkings = '';
  let quadTorsoMarkings = '';
  let quadHeadMarkings = '';

  if (st.pattern === 'tabby') {
    sitTorsoMarkings = `
      <path d="M40 67 Q46 65 49 68" stroke="${st.stripe}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M39 75 Q45 73 48 76" stroke="${st.stripe}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M80 67 Q74 65 71 68" stroke="${st.stripe}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M81 75 Q75 73 72 76" stroke="${st.stripe}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    `;
    sitHeadMarkings = `
      <path d="M56 23 L58 29 M60 22 L60 30 M64 23 L62 29" stroke="${st.stripe}" stroke-width="2.3" stroke-linecap="round"/>
      <path d="M38 41 L43 42 M39 45 L44 45 M82 41 L77 42 M81 45 L76 45" stroke="${st.stripe}" stroke-width="2" stroke-linecap="round"/>
    `;
    quadTorsoMarkings = `
      <path d="M44 50 Q45 58 43 63" stroke="${st.stripe}" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M53 49 Q54 57 52 63" stroke="${st.stripe}" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M62 50 Q63 58 61 63" stroke="${st.stripe}" stroke-width="3" stroke-linecap="round" fill="none"/>
    `;
    quadHeadMarkings = `
      <path d="M81 34 L82 40 M85 34 L85 40 M89 35 L88 40" stroke="${st.stripe}" stroke-width="2.2" stroke-linecap="round"/>
    `;
  } else if (st.pattern === 'tuxedo') {
    sitHeadMarkings = `
      <path d="M60 39 L48 52 Q60 56 72 52 Z" fill="#FFFDF9"/>
    `;
    quadHeadMarkings = `
      <path d="M86 49 L77 58 Q87 61 95 56 Z" fill="#FFFDF9"/>
    `;
  } else if (st.pattern === 'calico' || st.pattern === 'peach_calico') {
    sitTorsoMarkings = `
      <ellipse cx="44" cy="70" rx="7" ry="9" fill="${st.patchA}" opacity="0.92"/>
      <ellipse cx="76" cy="75" rx="6.5" ry="8" fill="${st.patchB}" opacity="0.88"/>
    `;
    sitHeadMarkings = `
      <path d="M37 33 Q45 20 55 24 Q51 34 40 38 Z" fill="${st.patchA}"/>
      <path d="M83 34 Q76 21 67 24 Q72 34 80 38 Z" fill="${st.patchB}"/>
    `;
    quadTorsoMarkings = `
      <ellipse cx="44" cy="55" rx="8" ry="6.5" fill="${st.patchA}" opacity="0.92"/>
      <ellipse cx="61" cy="54" rx="6.5" ry="5.5" fill="${st.patchB}" opacity="0.88"/>
    `;
    quadHeadMarkings = `
      <path d="M72 41 Q78 31 86 34 Q82 42 74 45 Z" fill="${st.patchA}"/>
      <path d="M95 41 Q91 32 85 34 Q89 41 94 44 Z" fill="${st.patchB}"/>
    `;
  } else if (st.pattern === 'siamese') {
    sitHeadMarkings = `
      <ellipse cx="60" cy="43" rx="12.5" ry="8.5" fill="${st.point}" opacity="0.78"/>
    `;
    quadHeadMarkings = `
      <ellipse cx="88" cy="51" rx="10" ry="7.5" fill="${st.point}" opacity="0.78"/>
    `;
  }

  const earFill = st.pattern === 'siamese' ? st.point : st.fur;
  const tailFill = st.pattern === 'siamese' ? st.point : (st.pattern === 'calico' ? st.patchB : st.furDark);
  const sockFill = st.pattern === 'tuxedo' ? '#FFFDF9' : (st.pattern === 'siamese' ? st.point : st.fur);
  const pawTipFill = st.pattern === 'tuxedo' || st.pattern === 'calico' ? '#FFFFFF' : st.belly;

  return `
    <div class="cat-3d-torso live-rig-wrap" aria-label="${dispName}">
      <svg viewBox="0 0 120 112" class="live-cat-svg breed-${catId}" overflow="visible">
        <defs>
          <linearGradient id="${gid}_fur" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${st.fur}"/>
            <stop offset="100%" stop-color="${st.furDark}"/>
          </linearGradient>
        </defs>

        <!-- ==================== [포즈 A] 정면 앉기 · 윙크 · 발흔들기 · 꾹꾹이 · 점프 · 낮잠 ==================== -->
        <g class="cat-pose-sit">
          ${isWings ? sitBodyCostume : ''}

          <!-- 살랑거리는 꼬리 (독립 관절) -->
          <g class="rig-tail">
            <path d="M76 86 C96 85, 103 68, 95 58 C90 53, 84 60, 88 67 C91 73, 84 80, 74 81"
                  fill="${tailFill}" stroke="${ink}" stroke-width="${st.fluffy ? 3.4 : 2.8}" stroke-linecap="round" stroke-linejoin="round"/>
            ${st.fluffy ? `<circle cx="94" cy="61" r="6" fill="${st.fur}" stroke="${ink}" stroke-width="2.4"/>` : ''}
          </g>

          <!-- 말랑하게 숨쉬는 몸통 & 뒷발 -->
          <g class="rig-body">
            <!-- 뒷발 쿠션 -->
            <ellipse cx="43" cy="91" rx="9" ry="5.5" fill="${sockFill}" stroke="${ink}" stroke-width="2.6"/>
            <ellipse cx="77" cy="91" rx="9" ry="5.5" fill="${sockFill}" stroke="${ink}" stroke-width="2.6"/>
            <!-- 메인 몸통 -->
            <path d="M41 56 C35 68, 36 92, 47 94 L73 94 C84 92, 85 68, 79 56 Z"
                  fill="url(#${gid}_fur)" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
            ${sitTorsoMarkings}
            <!-- 포근한 배 털 -->
            <ellipse cx="60" cy="76" rx="${st.fluffy ? 14.5 : 12.5}" ry="14.5" fill="${st.belly}"/>
            ${st.fluffy ? `<path d="M47 60 Q53 66 60 62 Q67 66 73 60" fill="${st.belly}" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>` : ''}
          </g>

          ${!isWings ? sitBodyCostume : ''}

          <!-- 왼쪽 앞발 (꾹꾹이 & 만세 관절) -->
          <g class="rig-paw-l">
            <rect x="44" y="75" width="11" height="20" rx="5.5" fill="${sockFill}" stroke="${ink}" stroke-width="2.6"/>
            <ellipse cx="49.5" cy="92.5" rx="5.5" ry="3.6" fill="${pawTipFill}"/>
            <line x1="47.8" y1="92" x2="47.8" y2="94.8" stroke="${ink}" stroke-width="1.4" stroke-linecap="round"/>
            <line x1="51.2" y1="92" x2="51.2" y2="94.8" stroke="${ink}" stroke-width="1.4" stroke-linecap="round"/>
          </g>

          <!-- 오른쪽 앞발 (윙크할 때 손 흔들기 '안녕~' & 꾹꾹이 관절!) -->
          <g class="rig-paw-r">
            <rect x="65" y="75" width="11" height="20" rx="5.5" fill="${sockFill}" stroke="${ink}" stroke-width="2.6"/>
            <ellipse cx="70.5" cy="92.5" rx="5.5" ry="3.6" fill="${pawTipFill}"/>
            <!-- 손 흔들 때 보이는 핑크 발바닥 젤리 -->
            <circle cx="70.5" cy="81.5" r="2.3" class="paw-pad-bean" fill="#FF94AE"/>
            <line x1="68.8" y1="92" x2="68.8" y2="94.8" stroke="${ink}" stroke-width="1.4" stroke-linecap="round"/>
            <line x1="72.2" y1="92" x2="72.2" y2="94.8" stroke="${ink}" stroke-width="1.4" stroke-linecap="round"/>
          </g>

          <!-- 고개 갸웃 & 끄덕이는 머리 그룹 -->
          <g class="rig-head">
            <!-- 쫑긋거리는 왼쪽 귀 -->
            <g class="rig-ear-l">
              <path d="M37 33 L32 12 L52 22 Z" fill="${earFill}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
              <polygon points="38,29 35.5,16.5 48,23" fill="${st.earIn}"/>
            </g>
            <!-- 쫑긋거리는 오른쪽 귀 -->
            <g class="rig-ear-r">
              <path d="M83 33 L88 12 L68 22 Z" fill="${earFill}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
              <polygon points="82,29 84.5,16.5 72,23" fill="${st.earIn}"/>
            </g>

            <!-- 폭신한 볼살 얼굴형 -->
            ${st.fluffy ? `
              <circle cx="36" cy="43" r="7" fill="${st.fur}" stroke="${ink}" stroke-width="2.4"/>
              <circle cx="84" cy="43" r="7" fill="${st.fur}" stroke="${ink}" stroke-width="2.4"/>
            ` : ''}
            <rect x="35" y="21" width="50" height="37" rx="18.5" fill="url(#${gid}_fur)" stroke="${ink}" stroke-width="2.8"/>
            ${sitHeadMarkings}

            <!-- 발그레 볼터치 -->
            <ellipse cx="43.5" cy="45.5" rx="4.6" ry="2.8" class="rig-blush" fill="${st.cheek}" opacity="0.58"/>
            <ellipse cx="76.5" cy="45.5" rx="4.6" ry="2.8" class="rig-blush" fill="${st.cheek}" opacity="0.58"/>

            <!-- [표정 1] 평소 반짝이는 눈 (자연스러운 자동 눈 깜빡임 포함) -->
            <g class="eyes-normal">
              <g class="eye-blink-wrap">
                <ellipse cx="48.5" cy="39.5" rx="4.6" ry="5.1" fill="${ink}"/>
                <ellipse cx="48.5" cy="40.2" rx="3.4" ry="3.7" fill="${st.iris}"/>
                <ellipse cx="48.5" cy="39.7" rx="2.1" ry="2.5" fill="${ink}"/>
                <circle cx="46.9" cy="37.6" r="1.5" fill="#FFFFFF"/>
                <circle cx="50.1" cy="41.4" r="0.8" fill="#FFFFFF"/>

                <ellipse cx="71.5" cy="39.5" rx="4.6" ry="5.1" fill="${ink}"/>
                <ellipse cx="71.5" cy="40.2" rx="3.4" ry="3.7" fill="${st.iris}"/>
                <ellipse cx="71.5" cy="39.7" rx="2.1" ry="2.5" fill="${ink}"/>
                <circle cx="69.9" cy="37.6" r="1.5" fill="#FFFFFF"/>
                <circle cx="73.1" cy="41.4" r="0.8" fill="#FFFFFF"/>
              </g>
            </g>

            <!-- [표정 2] 심쿵 윙크 표정 (한쪽 눈 찡긋 😉 + 반대쪽 별빛 눈!) -->
            <g class="eyes-wink">
              <ellipse cx="48.5" cy="39.5" rx="4.8" ry="5.3" fill="${ink}"/>
              <ellipse cx="48.5" cy="40.2" rx="3.6" ry="3.9" fill="${st.iris}"/>
              <ellipse cx="48.5" cy="39.6" rx="2.1" ry="2.5" fill="${ink}"/>
              <circle cx="46.8" cy="37.4" r="1.7" fill="#FFFFFF"/>
              <circle cx="50.2" cy="41.4" r="0.9" fill="#FFFFFF"/>
              <!-- 찡긋 감은 오른쪽 윙크 눈 -->
              <path d="M66.5 37.2 L73.5 40.2 L66.5 43.2" fill="none" stroke="${ink}" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M73.5 39.2 L76.2 37.6" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round"/>
            </g>

            <!-- [표정 3] 행복 초승달 눈 (점프 · 꾹꾹이 · 간식) -->
            <g class="eyes-happy">
              <path d="M44 41.2 Q48.5 35.2 53 41.2" fill="none" stroke="${ink}" stroke-width="2.9" stroke-linecap="round"/>
              <path d="M67 41.2 Q71.5 35.2 76 41.2" fill="none" stroke="${ink}" stroke-width="2.9" stroke-linecap="round"/>
            </g>

            <!-- [표정 4] 새근새근 꿀잠 눈 -->
            <g class="eyes-sleep">
              <path d="M44.2 39.8 Q48.5 43.8 52.8 39.8" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M67.2 39.8 Q71.5 43.8 75.8 39.8" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>
            </g>

            <!-- 코와 귀엽게 움직이는 ㅅ(ω) 입 -->
            <ellipse cx="60" cy="44" rx="2.3" ry="1.7" fill="${st.nose}"/>
            <path d="M55.2 46.8 Q57.6 49.6 60 46.6 Q62.4 49.6 64.8 46.8" class="mouth-normal" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round"/>
            <path d="M57.2 47.4 Q60 52.2 62.8 47.4 Z" class="mouth-happy-open" fill="#FF7B96" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>

            <!-- 수염 -->
            <g stroke="${ink}" stroke-width="1.6" stroke-linecap="round" opacity="0.72">
              <line x1="36" y1="43" x2="28" y2="41.5"/>
              <line x1="36" y1="46.5" x2="28.5" y2="47.5"/>
              <line x1="84" y1="43" x2="92" y2="41.5"/>
              <line x1="84" y1="46.5" x2="91.5" y2="47.5"/>
            </g>

            <!-- 머리에 착 달라붙어 함께 움직이는 모자/리본/화관/안경 코스튬 -->
            ${sitHeadCostume}
          </g>
        </g>

        <!-- ==================== [포즈 B] 엎드려 네 발로 아장아장 걷기 & 우다다 전력 질주! (기본 우측 +X 방향) ==================== -->
        <g class="cat-pose-quad">
          <!-- 우다다 달릴 때 발뒤꿈치에서 톡톡 튀는 먼지 구름 -->
          <g class="q-dust">
            <circle cx="15" cy="91" r="4.5" fill="#FFFDF8" stroke="${ink}" stroke-width="1.8" opacity="0.85"/>
            <circle cx="8" cy="87" r="3.2" fill="#FFFDF8" stroke="${ink}" stroke-width="1.6" opacity="0.7"/>
          </g>

          ${isWings ? quadBodyCostume : ''}

          <!-- 바람에 휘날리는 꼬리 -->
          <g class="q-tail">
            <path d="M31 59 C16 55, 9 43, 15 35 C19 30, 25 36, 21 43 C18 48, 23 53, 33 55"
                  fill="${tailFill}" stroke="${ink}" stroke-width="${st.fluffy ? 3.4 : 2.8}" stroke-linecap="round" stroke-linejoin="round"/>
          </g>

          <!-- 안쪽(뒤편) 뒷다리 & 앞다리 -->
          <g class="q-leg q-leg-bl">
            <rect x="33" y="69" width="9.5" height="22" rx="4.7" fill="${st.furDark}" stroke="${ink}" stroke-width="2.5"/>
            <ellipse cx="38.5" cy="90" rx="5.2" ry="3.2" fill="${pawTipFill}" stroke="${ink}" stroke-width="2"/>
          </g>
          <g class="q-leg q-leg-fl">
            <rect x="65" y="69" width="9.5" height="22" rx="4.7" fill="${st.furDark}" stroke="${ink}" stroke-width="2.5"/>
            <ellipse cx="70.5" cy="90" rx="5.2" ry="3.2" fill="${pawTipFill}" stroke="${ink}" stroke-width="2"/>
          </g>

          <!-- 엎드려 역동적으로 뻗는 수평 몸통 -->
          <g class="q-torso">
            <rect x="28" y="48" width="52" height="27" rx="13.5" fill="url(#${gid}_fur)" stroke="${ink}" stroke-width="2.8"/>
            ${quadTorsoMarkings}
            <path d="M36 72 Q54 76 72 71" fill="none" stroke="${st.belly}" stroke-width="5" stroke-linecap="round"/>
          </g>

          ${!isWings ? quadBodyCostume : ''}

          <!-- 바깥쪽(앞편) 뒷다리 & 앞다리 (교차 스트라이드!) -->
          <g class="q-leg q-leg-br">
            <rect x="38" y="70" width="10" height="23" rx="5" fill="${sockFill}" stroke="${ink}" stroke-width="2.6"/>
            <ellipse cx="44" cy="91.5" rx="5.5" ry="3.3" fill="${pawTipFill}" stroke="${ink}" stroke-width="2.1"/>
          </g>
          <g class="q-leg q-leg-fr">
            <rect x="71" y="70" width="10" height="23" rx="5" fill="${sockFill}" stroke="${ink}" stroke-width="2.6"/>
            <ellipse cx="77" cy="91.5" rx="5.5" ry="3.3" fill="${pawTipFill}" stroke="${ink}" stroke-width="2.1"/>
          </g>

          <!-- 앞으로 숙여 달리는 머리 -->
          <g class="q-head">
            <g class="q-ear-back">
              <path d="M75 38 L68 20 L85 31 Z" fill="${earFill}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
              <polygon points="75,35 71,24 82,31" fill="${st.earIn}"/>
            </g>
            <g class="q-ear-front">
              <path d="M93 38 L99 20 L84 30 Z" fill="${earFill}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
              <polygon points="92,35 96,24 86,30" fill="${st.earIn}"/>
            </g>

            <rect x="67" y="31" width="38" height="31" rx="15.5" fill="url(#${gid}_fur)" stroke="${ink}" stroke-width="2.8"/>
            ${quadHeadMarkings}

            <!-- 달릴 때의 생기 넘치는 옆모습 눈 & 볼터치 -->
            <ellipse cx="81" cy="53" rx="3.8" ry="2.3" fill="${st.cheek}" opacity="0.62"/>
            <ellipse cx="97.5" cy="52.5" rx="3" ry="2.1" fill="${st.cheek}" opacity="0.55"/>

            <g class="q-eyes-open">
              <ellipse cx="83.5" cy="47.5" rx="3.8" ry="4.4" fill="${ink}"/>
              <ellipse cx="84" cy="48" rx="2.7" ry="3.1" fill="${st.iris}"/>
              <ellipse cx="84.3" cy="47.6" rx="1.6" ry="2.1" fill="${ink}"/>
              <circle cx="82.8" cy="45.9" r="1.3" fill="#FFFFFF"/>

              <ellipse cx="97.5" cy="47.2" rx="3.2" ry="3.9" fill="${ink}"/>
              <ellipse cx="97.8" cy="47.8" rx="2.2" ry="2.7" fill="${st.iris}"/>
              <ellipse cx="98.1" cy="47.4" rx="1.3" ry="1.8" fill="${ink}"/>
              <circle cx="96.9" cy="45.8" r="1.1" fill="#FFFFFF"/>
            </g>

            <!-- 코 · 신난 입 · 수염 -->
            <ellipse cx="92" cy="51.2" rx="2" ry="1.5" fill="${st.nose}"/>
            <path d="M88.5 53.6 Q90.5 56 92.2 53.5 Q94 55.8 95.6 53.5" fill="none" stroke="${ink}" stroke-width="1.9" stroke-linecap="round"/>
            <g stroke="${ink}" stroke-width="1.5" stroke-linecap="round" opacity="0.7">
              <line x1="74" y1="51" x2="66" y2="50"/>
              <line x1="74" y1="54" x2="67" y2="55.5"/>
              <line x1="102" y1="50.5" x2="108" y2="49"/>
            </g>

            <!-- 달리는 머리에도 자연스럽게 씌워진 코스튬 -->
            ${quadHeadCostume}
          </g>
        </g>
      </svg>
    </div>
  `;
}
