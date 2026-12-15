// 냥이네 마법의 레시피 - 수채화 고양이 렌더러 & 100+ 코스튬 고양이별 정밀 앵커 시스템

import { COSTUMES } from '../catalog.js';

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

function renderCostumeShape(co, uid) {
  const c1 = co.primary || '#FFC2D1';
  const c2 = co.secondary || '#FF8DA5';
  const c3 = co.accent || '#FFE699';
  const sh = `filter="url(#sh_${uid})"`;
  const grad = `url(#g_${uid})`;
  const ink = '#65493A';

  switch (co.shape) {
    // ===== 리본 · 머리핀 =====
    case 'bow':
    case 'bow_dot':
    case 'bow_pearl':
      return `
        <g ${sh}>
          <path d="M-4 3 L-13 18 L-6 15 L-2 20 L0 5 Z" fill="${c2}" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round"/>
          <path d="M4 3 L13 18 L6 15 L2 20 L0 5 Z" fill="${c2}" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round"/>
          <ellipse cx="-15" cy="-1" rx="14" ry="9" transform="rotate(-14 -15 -1)" fill="${grad}" stroke="${ink}" stroke-width="2.3"/>
          <ellipse cx="15" cy="-1" rx="14" ry="9" transform="rotate(14 15 -1)" fill="${grad}" stroke="${ink}" stroke-width="2.3"/>
          ${co.shape === 'bow_dot' ? `
            <circle cx="-18" cy="-3" r="2.2" fill="${c3}" opacity="0.9"/>
            <circle cx="-11" cy="2" r="2" fill="${c3}" opacity="0.9"/>
            <circle cx="18" cy="-3" r="2.2" fill="${c3}" opacity="0.9"/>
            <circle cx="11" cy="2" r="2" fill="${c3}" opacity="0.9"/>
          ` : ''}
          <circle cx="0" cy="0" r="6.5" fill="${c3}" stroke="${ink}" stroke-width="2.1"/>
          ${co.shape === 'bow_pearl' ? `<circle cx="0" cy="0" r="3.2" fill="#FFFFFF" stroke="#D5C2B4" stroke-width="1"/>` : `<circle cx="-1.5" cy="-1.5" r="2" fill="#FFFFFF" opacity="0.8"/>`}
        </g>
      `;
    case 'pin_cherry':
      return `
        <g ${sh}>
          <path d="M-9 6 Q-2 -14 3 -14 Q10 -12 10 6" fill="none" stroke="${c2}" stroke-width="2.8" stroke-linecap="round"/>
          <ellipse cx="7" cy="-14" rx="7" ry="3.5" transform="rotate(-22 7 -14)" fill="${c2}" stroke="${ink}" stroke-width="1.6"/>
          <circle cx="-10" cy="6" r="8" fill="${c1}" stroke="${ink}" stroke-width="2.2"/>
          <circle cx="10" cy="7" r="8" fill="${c1}" stroke="${ink}" stroke-width="2.2"/>
          <circle cx="-12.5" cy="3.5" r="2.2" fill="#FFFFFF" opacity="0.75"/>
          <circle cx="7.5" cy="4.5" r="2.2" fill="#FFFFFF" opacity="0.75"/>
        </g>
      `;
    case 'pin_star':
      return `
        <g ${sh}>
          <polygon points="0,-16 4.8,-5 16,-4 7,3.5 10,15 0,9 -10,15 -7,3.5 -16,-4 -4.8,-5"
                   fill="${grad}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
          <circle cx="-2" cy="-3" r="2.4" fill="#FFFFFF" opacity="0.8"/>
        </g>
      `;
    case 'pin_berry':
      return `
        <g ${sh}>
          <path d="M0 15 C-13 10 -14 -8 0 -10 C14 -8 13 10 0 15 Z" fill="${c1}" stroke="${ink}" stroke-width="2.2"/>
          <path d="M-9 -9 Q0 -4 9 -9 Q4 -15 0 -12 Q-4 -15 -9 -9 Z" fill="${c2}" stroke="${ink}" stroke-width="1.8"/>
          <circle cx="-4" cy="-1" r="1.4" fill="${c3}"/><circle cx="4" cy="0" r="1.4" fill="${c3}"/><circle cx="0" cy="6" r="1.4" fill="${c3}"/>
        </g>
      `;
    case 'pin_heart':
      return `
        <g ${sh}>
          <path d="M0 13 C-16 2 -18 -13 -7 -14 C-2 -14 0 -8 0 -8 C0 -8 2 -14 7 -14 C18 -13 16 2 0 13 Z"
                fill="${grad}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
          <circle cx="-6" cy="-7" r="2.4" fill="#FFFFFF" opacity="0.75"/>
        </g>
      `;
    case 'pin_butterfly':
      return `
        <g ${sh}>
          <ellipse cx="-11" cy="-5" rx="11" ry="8" transform="rotate(-18 -11 -5)" fill="${c1}" stroke="${ink}" stroke-width="2"/>
          <ellipse cx="11" cy="-5" rx="11" ry="8" transform="rotate(18 11 -5)" fill="${c1}" stroke="${ink}" stroke-width="2"/>
          <ellipse cx="-8" cy="6" rx="7" ry="6" fill="${c2}" stroke="${ink}" stroke-width="1.8"/>
          <ellipse cx="8" cy="6" rx="7" ry="6" fill="${c2}" stroke="${ink}" stroke-width="1.8"/>
          <rect x="-2" y="-11" width="4" height="20" rx="2" fill="${c3}" stroke="${ink}" stroke-width="1.6"/>
        </g>
      `;

    // ===== 모자 · 베레모 =====
    case 'chef':
      return `
        <g ${sh}>
          <path d="M-21 4 L-21 -8 C-34 -11 -33 -32 -15 -31 C-11 -44 11 -44 15 -31 C33 -32 34 -11 21 -8 L21 4 Z"
                fill="${grad}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M-21 -3 Q0 3 21 -3 L21 6 Q0 12 -21 6 Z" fill="${c2}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
          <circle cx="0" cy="3" r="3" fill="${c3}"/>
        </g>
      `;
    case 'straw':
      return `
        <g ${sh}>
          <ellipse cx="0" cy="2" rx="39" ry="10.5" fill="${grad}" stroke="${ink}" stroke-width="2.3"/>
          <path d="M-22 1 Q-20 -22 0 -22 Q20 -22 22 1 Z" fill="${grad}" stroke="${ink}" stroke-width="2.3"/>
          <path d="M-22 -2 Q0 5 22 -2" fill="none" stroke="${c3}" stroke-width="5.2" stroke-linecap="round"/>
          <circle cx="16" cy="-2" r="5.2" fill="#FFFDF9" stroke="${ink}" stroke-width="1.8"/>
          <circle cx="16" cy="-2" r="2.2" fill="#FFE066"/>
        </g>
      `;
    case 'beret':
      return `
        <g ${sh}>
          <path d="M0 -24 Q2 -30 6 -28" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>
          <ellipse cx="0" cy="-10" rx="30" ry="14" fill="${grad}" stroke="${ink}" stroke-width="2.4"/>
          <path d="M-22 0 Q0 7 22 0" fill="none" stroke="${c2}" stroke-width="5" stroke-linecap="round"/>
          <circle cx="-12" cy="-14" r="3" fill="${c3}" opacity="0.7"/>
        </g>
      `;
    case 'beanie':
      return `
        <g ${sh}>
          <circle cx="0" cy="-28" r="8" fill="${c3}" stroke="${ink}" stroke-width="2.2"/>
          <path d="M-24 2 C-24 -26 24 -26 24 2 Z" fill="${grad}" stroke="${ink}" stroke-width="2.4"/>
          <rect x="-26" y="-4" width="52" height="10" rx="5" fill="${c2}" stroke="${ink}" stroke-width="2.2"/>
          <path d="M-12 -2 L-12 5 M0 -2 L0 5 M12 -2 L12 5" stroke="${c3}" stroke-width="2" opacity="0.65"/>
        </g>
      `;
    case 'sailor':
      return `
        <g ${sh}>
          <path d="M-26 2 L-22 -18 Q0 -25 22 -18 L26 2 Z" fill="${c1}" stroke="${ink}" stroke-width="2.3" stroke-linejoin="round"/>
          <path d="M-25 1 Q0 7 25 1 L25 -5 Q0 1 -25 -5 Z" fill="${c2}" stroke="${ink}" stroke-width="2"/>
          <circle cx="0" cy="-11" r="4.5" fill="${c3}" stroke="${ink}" stroke-width="1.5"/>
        </g>
      `;
    case 'detective':
      return `
        <g ${sh}>
          <ellipse cx="0" cy="1" rx="34" ry="8" fill="${c2}" stroke="${ink}" stroke-width="2.2"/>
          <path d="M-22 0 C-20 -24 20 -24 22 0 Z" fill="${grad}" stroke="${ink}" stroke-width="2.3"/>
          <path d="M-16 -12 L16 -12 M0 -18 L0 0" stroke="${c3}" stroke-width="1.6" opacity="0.45"/>
          <circle cx="0" cy="-19" r="3" fill="${c3}"/>
        </g>
      `;
    case 'acorn':
      return `
        <g ${sh}>
          <path d="M0 -24 L2 -33" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
          <ellipse cx="9" cy="-28" rx="6" ry="3.2" transform="rotate(-20 9 -28)" fill="${c3}" stroke="${ink}" stroke-width="1.5"/>
          <path d="M-26 2 C-24 -26 24 -26 26 2 Q0 9 -26 2 Z" fill="${grad}" stroke="${ink}" stroke-width="2.4"/>
          <path d="M-18 -10 L18 -10 M-12 -18 L12 -18" stroke="${c2}" stroke-width="1.8" opacity="0.5"/>
        </g>
      `;
    case 'animal_bear':
      return `
        <g ${sh}>
          <circle cx="-18" cy="-19" r="10" fill="${c1}" stroke="${ink}" stroke-width="2.3"/>
          <circle cx="-18" cy="-19" r="5" fill="${c3}"/>
          <circle cx="18" cy="-19" r="10" fill="${c1}" stroke="${ink}" stroke-width="2.3"/>
          <circle cx="18" cy="-19" r="5" fill="${c3}"/>
          <path d="M-25 4 C-23 -18 23 -18 25 4 Q0 10 -25 4 Z" fill="${grad}" stroke="${ink}" stroke-width="2.3"/>
        </g>
      `;
    case 'animal_bunny':
      return `
        <g ${sh}>
          <ellipse cx="-12" cy="-28" rx="7" ry="18" transform="rotate(-12 -12 -28)" fill="${c1}" stroke="${ink}" stroke-width="2.2"/>
          <ellipse cx="-12" cy="-27" rx="3.5" ry="12" transform="rotate(-12 -12 -27)" fill="${c3}"/>
          <ellipse cx="12" cy="-28" rx="7" ry="18" transform="rotate(12 12 -28)" fill="${c1}" stroke="${ink}" stroke-width="2.2"/>
          <ellipse cx="12" cy="-27" rx="3.5" ry="12" transform="rotate(12 12 -27)" fill="${c3}"/>
          <path d="M-24 3 Q0 -10 24 3 Q0 10 -24 3 Z" fill="${c2}" stroke="${ink}" stroke-width="2.2"/>
        </g>
      `;

    // ===== 마법 · 판타지 =====
    case 'wizard':
      return `
        <g ${sh}>
          <ellipse cx="0" cy="3" rx="36" ry="9" fill="${grad}" stroke="${ink}" stroke-width="2.4"/>
          <path d="M-21 1 L-4 -39 L12 -14 L21 1 Z" fill="${grad}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M-19 -2 Q0 4 19 -2" fill="none" stroke="${c3}" stroke-width="4.2" stroke-linecap="round"/>
          <path d="M-4 -20 L-2.5 -15.5 L2 -14 L-2.5 -12.5 L-4 -8 L-5.5 -12.5 L-10 -14 L-5.5 -15.5 Z" fill="${c3}"/>
          <circle cx="8" cy="-8" r="2.6" fill="${c3}"/>
        </g>
      `;
    case 'halo':
      return `
        <g ${sh}>
          <ellipse cx="0" cy="-20" rx="22" ry="6.5" fill="none" stroke="${c2}" stroke-width="5.5"/>
          <ellipse cx="0" cy="-20" rx="22" ry="6.5" fill="none" stroke="${c1}" stroke-width="2.8"/>
          <circle cx="-18" cy="-22" r="2.2" fill="${c3}"/>
        </g>
      `;
    case 'horns':
      return `
        <g ${sh}>
          <path d="M-22 2 C-30 -10 -26 -24 -16 -24 C-18 -14 -14 -4 -8 2 Z" fill="${grad}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M22 2 C30 -10 26 -24 16 -24 C18 -14 14 -4 8 2 Z" fill="${grad}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
        </g>
      `;
    case 'unicorn':
      return `
        <g ${sh}>
          <polygon points="0,-38 -9,2 9,2" fill="${grad}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M-6 -10 L6 -14 M-4 -20 L4 -24" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
          <circle cx="-11" cy="2" r="5" fill="${c1}" stroke="${ink}" stroke-width="1.6"/>
          <circle cx="11" cy="2" r="5" fill="${c2}" stroke="${ink}" stroke-width="1.6"/>
          <circle cx="0" cy="4" r="5.5" fill="${c3}" stroke="${ink}" stroke-width="1.6"/>
        </g>
      `;
    case 'sprout':
      return `
        <g ${sh}>
          <path d="M0 4 Q0 -14 0 -22" fill="none" stroke="${c2}" stroke-width="3.6" stroke-linecap="round"/>
          <ellipse cx="-11" cy="-22" rx="11" ry="6" transform="rotate(-24 -11 -22)" fill="${c1}" stroke="${ink}" stroke-width="2"/>
          <ellipse cx="11" cy="-22" rx="11" ry="6" transform="rotate(24 11 -22)" fill="${c1}" stroke="${ink}" stroke-width="2"/>
          <circle cx="0" cy="-23" r="3" fill="${c3}"/>
        </g>
      `;
    case 'crescent':
      return `
        <g ${sh}>
          <path d="M6 -32 A15 15 0 1 0 6 -2 A11 11 0 1 1 6 -32 Z" fill="${grad}" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round"/>
          <circle cx="10" cy="-16" r="3" fill="${c3}"/>
        </g>
      `;
    case 'crystal':
      return `
        <g ${sh}>
          <path d="M-28 4 Q0 -6 28 4" fill="none" stroke="${c2}" stroke-width="3.4" stroke-linecap="round"/>
          <polygon points="0,-19 8,-4 0,6 -8,-4" fill="${grad}" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round"/>
          <polygon points="0,-14 3,-5 0,1 -3,-5" fill="${c3}" opacity="0.7"/>
        </g>
      `;
    case 'rainbow':
      return `
        <g ${sh}>
          <path d="M-28 4 A28 24 0 0 1 28 4" fill="none" stroke="${c1}" stroke-width="5.5" stroke-linecap="round"/>
          <path d="M-22 4 A22 19 0 0 1 22 4" fill="none" stroke="${c2}" stroke-width="5" stroke-linecap="round"/>
          <path d="M-16 4 A16 14 0 0 1 16 4" fill="none" stroke="${c3}" stroke-width="4.5" stroke-linecap="round"/>
          <circle cx="-26" cy="4" r="6" fill="#FFFFFF" stroke="${ink}" stroke-width="1.6"/>
          <circle cx="26" cy="4" r="6" fill="#FFFFFF" stroke="${ink}" stroke-width="1.6"/>
        </g>
      `;

    // ===== 왕관 · 티아라 =====
    case 'crown':
      return `
        <g ${sh}>
          <path d="M-19 5 L-24 -18 L-9 -7 L0 -24 L9 -7 L24 -18 L19 5 Q0 10 -19 5 Z"
                fill="${grad}" stroke="${ink}" stroke-width="2.3" stroke-linejoin="round"/>
          <circle cx="0" cy="-24" r="3.6" fill="${c3}" stroke="${ink}" stroke-width="1.5"/>
          <circle cx="-13" cy="-2" r="2.6" fill="#FFFFFF" opacity="0.85"/>
          <circle cx="0" cy="-1" r="3.6" fill="${c3}"/>
          <circle cx="13" cy="-2" r="2.6" fill="#FFFFFF" opacity="0.85"/>
        </g>
      `;
    case 'tiara':
      return `
        <g ${sh}>
          <path d="M-26 5 Q-18 -14 -8 -4 Q0 -26 8 -4 Q18 -14 26 5 Q0 10 -26 5 Z"
                fill="${grad}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
          <circle cx="0" cy="-11" r="4" fill="${c3}" stroke="${ink}" stroke-width="1.5"/>
          <circle cx="-14" cy="-3" r="2.5" fill="${c3}"/>
          <circle cx="14" cy="-3" r="2.5" fill="${c3}"/>
        </g>
      `;

    // ===== 화관 =====
    case 'flower':
      return `
        <g ${sh}>
          <path d="M-32 7 Q0 -8 32 7" fill="none" stroke="${c3}" stroke-width="5" stroke-linecap="round"/>
          <ellipse cx="-26" cy="2" rx="6" ry="3.2" transform="rotate(-24 -26 2)" fill="${c3}" stroke="${ink}" stroke-width="1.3"/>
          <ellipse cx="26" cy="2" rx="6" ry="3.2" transform="rotate(24 26 2)" fill="${c3}" stroke="${ink}" stroke-width="1.3"/>
          <g transform="translate(-19, 1)"><circle r="7.2" fill="${c1}" stroke="${ink}" stroke-width="1.8"/><circle r="2.8" fill="#FFE066"/></g>
          <g transform="translate(0, -4)"><circle r="8.6" fill="${c2}" stroke="${ink}" stroke-width="1.8"/><circle r="3.3" fill="#FFE066"/></g>
          <g transform="translate(19, 1)"><circle r="7.2" fill="${c1}" stroke="${ink}" stroke-width="1.8"/><circle r="2.8" fill="#FFE066"/></g>
        </g>
      `;

    // ===== 안경 · 선글라스 =====
    case 'round':
      return `
        <g ${sh}>
          <path d="M-36 -3 L-30 -2 M30 -2 L36 -3" stroke="${c1}" stroke-width="2.8" stroke-linecap="round"/>
          <circle cx="-19" cy="0" r="12.5" fill="${c2}" stroke="${c1}" stroke-width="3"/>
          <circle cx="19" cy="0" r="12.5" fill="${c2}" stroke="${c1}" stroke-width="3"/>
          <path d="M-6.5 -1 Q0 -4.5 6.5 -1" fill="none" stroke="${c1}" stroke-width="3" stroke-linecap="round"/>
          <path d="M-25 -5 Q-22 -8 -18 -7 M13 -5 Q16 -8 20 -7" fill="none" stroke="${c3}" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
        </g>
      `;
    case 'heart':
      return `
        <g ${sh}>
          <path d="M-19 10 C-32 1 -33 -11 -24 -12 C-20 -12 -19 -7 -19 -7 C-19 -7 -18 -12 -14 -12 C-5 -11 -6 1 -19 10 Z"
                fill="${c2}" stroke="${c1}" stroke-width="2.8"/>
          <path d="M19 10 C6 1 5 -11 14 -12 C18 -12 19 -7 19 -7 C19 -7 20 -12 24 -12 C33 -11 32 1 19 10 Z"
                fill="${c2}" stroke="${c1}" stroke-width="2.8"/>
          <line x1="-7" y1="-2" x2="7" y2="-2" stroke="${c1}" stroke-width="2.8"/>
        </g>
      `;
    case 'star':
      return `
        <g ${sh}>
          <polygon points="-19,-13 -15,-4 -6,-3 -13,3 -11,12 -19,7 -27,12 -25,3 -32,-3 -23,-4"
                   fill="${c2}" stroke="${c1}" stroke-width="2.5" stroke-linejoin="round"/>
          <polygon points="19,-13 23,-4 32,-3 25,3 27,12 19,7 11,12 13,3 6,-3 15,-4"
                   fill="${c2}" stroke="${c1}" stroke-width="2.5" stroke-linejoin="round"/>
          <line x1="-6" y1="-1" x2="6" y2="-1" stroke="${c1}" stroke-width="2.8"/>
        </g>
      `;
    case 'sunglass':
      return `
        <g ${sh}>
          <path d="M-34 -7 L-6 -7 L-9 9 Q-20 12 -31 6 Z" fill="${c2}" stroke="${c1}" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M6 -7 L34 -7 L31 6 Q20 12 9 9 Z" fill="${c2}" stroke="${c1}" stroke-width="2.8" stroke-linejoin="round"/>
          <line x1="-6" y1="-5" x2="6" y2="-5" stroke="${c1}" stroke-width="3"/>
          <path d="M-27 -3 L-21 4 M13 -3 L19 4" stroke="${c3}" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>
        </g>
      `;
    case 'monocle':
      return `
        <g ${sh}>
          <circle cx="19" cy="0" r="13" fill="${c2}" stroke="${c1}" stroke-width="3.2"/>
          <path d="M31 4 Q35 16 28 24" fill="none" stroke="${c1}" stroke-width="2" stroke-dasharray="3 2"/>
          <path d="M13 -5 Q16 -8 20 -7" fill="none" stroke="${c3}" stroke-width="2" stroke-linecap="round"/>
        </g>
      `;

    // ===== 목도리 · 스카프 · 목걸이 =====
    case 'scarf':
      return `
        <g ${sh}>
          <path d="M10 4 L18 28 L6 26 L2 6 Z" fill="${c2}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M-30 -6 Q0 8 30 -6 L28 8 Q0 20 -28 8 Z" fill="${grad}" stroke="${ink}" stroke-width="2.3" stroke-linejoin="round"/>
          <path d="M-16 2 L-16 11 M0 6 L0 14 M16 2 L16 11" stroke="${c3}" stroke-width="2.4" opacity="0.75"/>
        </g>
      `;
    case 'bell':
      return `
        <g ${sh}>
          <path d="M-28 -5 Q0 10 28 -5" fill="none" stroke="${c1}" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M-28 -5 Q0 10 28 -5" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" opacity="0.35"/>
          <circle cx="0" cy="8" r="8.5" fill="${c2}" stroke="${ink}" stroke-width="2.2"/>
          <line x1="-5" y1="10" x2="5" y2="10" stroke="${ink}" stroke-width="1.8"/>
          <circle cx="0" cy="10" r="2" fill="${ink}"/>
          <circle cx="-2.5" cy="5" r="2" fill="#FFFFFF" opacity="0.75"/>
        </g>
      `;
    case 'pearl':
      return `
        <g ${sh}>
          ${[-22, -13, -4, 4, 13, 22].map((px, i) => {
            const py = Math.round(Math.cos((px / 24) * 1.3) * 8) - 2;
            return `<circle cx="${px}" cy="${py}" r="4.6" fill="${c1}" stroke="${ink}" stroke-width="1.6"/>`;
          }).join('')}
        </g>
      `;
    case 'bowtie':
      return `
        <g ${sh}>
          <path d="M-26 -4 Q0 8 26 -4" fill="none" stroke="${c2}" stroke-width="4.5" stroke-linecap="round"/>
          <polygon points="-2,4 -18,-5 -18,13" fill="${grad}" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round"/>
          <polygon points="2,4 18,-5 18,13" fill="${grad}" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round"/>
          <circle cx="0" cy="4" r="4.5" fill="${c3}" stroke="${ink}" stroke-width="2"/>
        </g>
      `;
    case 'cape':
      return `
        <g ${sh}>
          <path d="M-30 -6 Q0 6 30 -6 L36 16 Q18 28 0 22 Q-18 28 -36 16 Z" fill="${grad}" stroke="${ink}" stroke-width="2.3" stroke-linejoin="round"/>
          <path d="M-32 12 Q-16 23 0 18 Q16 23 32 12" fill="none" stroke="${c3}" stroke-width="3" stroke-dasharray="5 3"/>
          <circle cx="0" cy="4" r="4.5" fill="${c3}" stroke="${ink}" stroke-width="1.7"/>
        </g>
      `;

    // ===== 특수 오라 · 날개 =====
    case 'aura_stars':
      return `
        <g class="costume-aura-anim">
          <path d="M-32 -22 L-30 -16 L-24 -14 L-30 -12 L-32 -6 L-34 -12 L-40 -14 L-34 -16 Z" fill="${c1}" stroke="${ink}" stroke-width="0.9"/>
          <path d="M32 -16 L34 -11 L39 -9 L34 -7 L32 -2 L30 -7 L25 -9 L30 -11 Z" fill="${c2}" stroke="${ink}" stroke-width="0.9"/>
          <circle cx="-34" cy="14" r="3" fill="${c3}"/>
          <circle cx="34" cy="18" r="3.4" fill="${c1}"/>
          <circle cx="0" cy="-32" r="2.6" fill="${c2}"/>
        </g>
      `;
    case 'aura_hearts':
      return `
        <g class="costume-aura-anim">
          <path d="M-30 -12 C-36 -17 -37 -23 -32 -23 C-30 -23 -30 -20 -30 -20 C-30 -20 -30 -23 -28 -23 C-23 -23 -24 -17 -30 -12 Z" fill="${c1}"/>
          <path d="M31 -8 C25 -13 24 -19 29 -19 C31 -19 31 -16 31 -16 C31 -16 31 -19 33 -19 C38 -19 37 -13 31 -8 Z" fill="${c2}"/>
          <path d="M-33 14 C-37 10 -38 6 -34 6 C-33 6 -33 8 -33 8 C-33 8 -33 6 -32 6 C-28 6 -29 10 -33 14 Z" fill="${c1}"/>
          <circle cx="33" cy="16" r="2.6" fill="${c3}"/>
        </g>
      `;
    case 'aura_petals':
      return `
        <g class="costume-aura-anim">
          <ellipse cx="-32" cy="-16" rx="5.5" ry="3.2" transform="rotate(-35 -32 -16)" fill="${c1}" stroke="${ink}" stroke-width="0.8"/>
          <ellipse cx="32" cy="-12" rx="5.5" ry="3.2" transform="rotate(28 32 -12)" fill="${c2}" stroke="${ink}" stroke-width="0.8"/>
          <ellipse cx="-35" cy="14" rx="5" ry="3" transform="rotate(22 -35 14)" fill="${c2}" stroke="${ink}" stroke-width="0.8"/>
          <ellipse cx="34" cy="16" rx="5" ry="3" transform="rotate(-30 34 16)" fill="${c1}" stroke="${ink}" stroke-width="0.8"/>
          <circle cx="0" cy="-31" r="2.5" fill="${c3}"/>
        </g>
      `;
    case 'aura_bubbles':
      return `
        <g class="costume-aura-anim">
          <circle cx="-32" cy="-14" r="6" fill="${c1}" fill-opacity="0.45" stroke="#FFFFFF" stroke-width="1.4"/>
          <circle cx="33" cy="-8" r="5" fill="${c2}" fill-opacity="0.45" stroke="#FFFFFF" stroke-width="1.4"/>
          <circle cx="-35" cy="14" r="4" fill="${c2}" fill-opacity="0.5" stroke="#FFFFFF" stroke-width="1.2"/>
          <circle cx="34" cy="16" r="6.5" fill="${c1}" fill-opacity="0.45" stroke="#FFFFFF" stroke-width="1.4"/>
        </g>
      `;
    case 'aura_notes':
      return `
        <g class="costume-aura-anim" font-size="12" font-weight="700" text-anchor="middle">
          <text x="-32" y="-12" fill="${c1}">♪</text>
          <text x="33" y="-6" fill="${c2}">♫</text>
          <text x="-34" y="18" fill="${c3}">♪</text>
          <text x="34" y="20" fill="${c1}">♬</text>
        </g>
      `;
    case 'aura_snow':
      return `
        <g class="costume-aura-anim" stroke="${c2}" stroke-width="1.6" stroke-linecap="round">
          <g transform="translate(-32,-14)"><line x1="-5" y1="0" x2="5" y2="0"/><line x1="0" y1="-5" x2="0" y2="5"/><line x1="-3.5" y1="-3.5" x2="3.5" y2="3.5"/><line x1="3.5" y1="-3.5" x2="-3.5" y2="3.5"/></g>
          <g transform="translate(33,-10)"><line x1="-5" y1="0" x2="5" y2="0"/><line x1="0" y1="-5" x2="0" y2="5"/><line x1="-3.5" y1="-3.5" x2="3.5" y2="3.5"/><line x1="3.5" y1="-3.5" x2="-3.5" y2="3.5"/></g>
          <circle cx="-34" cy="15" r="2.8" fill="${c1}" stroke="none"/>
          <circle cx="34" cy="17" r="3" fill="${c1}" stroke="none"/>
        </g>
      `;
    case 'aura_butterflies':
      return `
        <g class="costume-aura-anim">
          <g transform="translate(-32,-16) scale(0.55)">
            <ellipse cx="-7" cy="-3" rx="8" ry="5" fill="${c1}" stroke="${ink}" stroke-width="1.4"/>
            <ellipse cx="7" cy="-3" rx="8" ry="5" fill="${c1}" stroke="${ink}" stroke-width="1.4"/>
          </g>
          <g transform="translate(33,-10) scale(0.55)">
            <ellipse cx="-7" cy="-3" rx="8" ry="5" fill="${c2}" stroke="${ink}" stroke-width="1.4"/>
            <ellipse cx="7" cy="-3" rx="8" ry="5" fill="${c2}" stroke="${ink}" stroke-width="1.4"/>
          </g>
          <circle cx="34" cy="16" r="2.6" fill="${c3}"/>
        </g>
      `;
    case 'aura_halo':
      return `
        <g class="costume-aura-anim">
          <circle cx="0" cy="0" r="38" fill="none" stroke="${c1}" stroke-width="3" stroke-dasharray="6 5" opacity="0.72"/>
          <circle cx="-34" cy="-16" r="3" fill="${c3}"/>
          <circle cx="34" cy="-16" r="3" fill="${c2}"/>
        </g>
      `;
    case 'aura_wings':
      return `
        <g class="costume-aura-anim" ${sh}>
          <path d="M-16 8 C-46 -18 -54 8 -34 20 C-48 26 -38 40 -18 24 Z" fill="${c1}" fill-opacity="0.82" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M16 8 C46 -18 54 8 34 20 C48 26 38 40 18 24 Z" fill="${c2}" fill-opacity="0.82" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
          <circle cx="-34" cy="4" r="2.6" fill="${c3}"/>
          <circle cx="34" cy="4" r="2.6" fill="${c3}"/>
        </g>
      `;
    default:
      return '';
  }
}

// 고양이별 정밀 앵커가 적용된 수채화풍 코스튬 SVG (100x100 통합 좌표계)
export function renderCostumeOverlay(costumeId, catId = 'mochi') {
  if (!costumeId || costumeId === 'none') return '';
  const co = COSTUMES.find(c => c.id === costumeId);
  if (!co || co.shape === 'none') return '';

  const anchors = CAT_ANCHORS[catId] || CAT_ANCHORS.mochi;
  const a = anchors[co.slot] || anchors.hat;
  const uid = `${catId}_${costumeId}`;

  const defs = `
    <defs>
      <filter id="sh_${uid}" x="-35%" y="-35%" width="170%" height="170%">
        <feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#5B4232" flood-opacity="0.26"/>
      </filter>
      <linearGradient id="g_${uid}" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="${co.primary || '#FFF'}"/>
        <stop offset="100%" stop-color="${co.secondary || '#EEE'}"/>
      </linearGradient>
    </defs>
  `;

  const shape = renderCostumeShape(co, uid);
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

const CAT_PALETTE = {
  mochi: { fur: '#FFCB9A', dark: '#E29054', paw: '#FFF6EB', pad: '#FFA4B6' },
  oreo:  { fur: '#4E4643', dark: '#2E2826', paw: '#FFFFFF', pad: '#FFA4B6' },
  kong:  { fur: '#FFF5E8', dark: '#E89B62', paw: '#FFFFFF', pad: '#FFA4B6' },
  cloud: { fur: '#A7B5C4', dark: '#7C8D9E', paw: '#CBD6E2', pad: '#F4A6B8' },
  latte: { fur: '#F6E8D7', dark: '#8C6A54', paw: '#7E5E49', pad: '#E89AB0' },
  snow:  { fur: '#FFFFFF', dark: '#E2D8D5', paw: '#FFFFFF', pad: '#FFACC0' },
  bori:  { fur: '#C2C6CC', dark: '#6E7480', paw: '#EEF1F5', pad: '#F4A4B6' },
  peach: { fur: '#FFE5EC', dark: '#F2A4B8', paw: '#FFF8FA', pad: '#FF98B0' }
};

// 하우스 씬용 입체 관절 고양이 파츠 (살랑이는 입체 꼬리 + 교차 움직임 앞발·뒷발 + 입체 광택)
export function render3DCatActorInner(catId, dispName, costume = 'none') {
  const pal = CAT_PALETTE[catId] || CAT_PALETTE.mochi;
  return `
    <!-- 뒤 레이어: 입체적으로 살랑이는 꼬리 -->
    <svg viewBox="0 0 100 100" class="cat-3d-tail-svg" aria-hidden="true">
      <path d="M72 72 C92 68, 96 44, 83 38 C76 35, 74 44, 81 48 C87 52, 82 63, 70 64 Z"
            fill="${pal.fur}" stroke="#5F4334" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="83" cy="40" r="3.6" fill="${pal.dark}" opacity="0.75"/>
    </svg>

    <!-- 본체 + 입체 스페큘러 볼륨 광택 + 코스튬 -->
    <div class="cat-3d-torso">
      <img src="${getCatImgPath(catId)}" alt="${dispName}" class="room-cat-img" draggable="false" />
      <div class="cat-3d-rimlight"></div>
      ${renderCostumeOverlay(costume, catId)}
    </div>

    <!-- 앞 레이어: 교차로 움직이는 입체 앞발·뒷발 (핑크 젤리 패드) -->
    <svg viewBox="0 0 100 100" class="cat-3d-paws-svg" aria-hidden="true">
      <!-- 왼쪽 뒷발 -->
      <g class="paw-back-l">
        <ellipse cx="30" cy="88" rx="7.5" ry="5" fill="${pal.dark}" stroke="#5F4334" stroke-width="1.8"/>
      </g>
      <!-- 오른쪽 뒷발 -->
      <g class="paw-back-r">
        <ellipse cx="70" cy="88" rx="7.5" ry="5" fill="${pal.dark}" stroke="#5F4334" stroke-width="1.8"/>
      </g>
      <!-- 왼쪽 앞발 (꾹꾹이·손 흔들기·걷기) -->
      <g class="paw-front-l">
        <ellipse cx="38" cy="89" rx="7.2" ry="5.6" fill="${pal.paw}" stroke="#5F4334" stroke-width="1.9"/>
        <circle cx="38" cy="89.5" r="2.2" fill="${pal.pad}"/>
        <circle cx="35.3" cy="86.8" r="1.1" fill="${pal.pad}"/>
        <circle cx="38" cy="86.2" r="1.1" fill="${pal.pad}"/>
        <circle cx="40.7" cy="86.8" r="1.1" fill="${pal.pad}"/>
      </g>
      <!-- 오른쪽 앞발 -->
      <g class="paw-front-r">
        <ellipse cx="62" cy="89" rx="7.2" ry="5.6" fill="${pal.paw}" stroke="#5F4334" stroke-width="1.9"/>
        <circle cx="62" cy="89.5" r="2.2" fill="${pal.pad}"/>
        <circle cx="59.3" cy="86.8" r="1.1" fill="${pal.pad}"/>
        <circle cx="62" cy="86.2" r="1.1" fill="${pal.pad}"/>
        <circle cx="64.7" cy="86.8" r="1.1" fill="${pal.pad}"/>
      </g>
    </svg>
  `;
}

