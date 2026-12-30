// 냥이네 마법의 레시피 v127 — '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트
// -----------------------------------------------------------------------------
// OS 기본 이모지(📖 🧪 🔥 🎤 🏆 🥇 🎁 🔒 …)를 대체하는 단일 디자인 시스템.
// 규칙: 24×24 viewBox · 짙은 에스프레소 외곽선(#4A2E20 · 1.8px 둥근 캡/조인)
//        + 따뜻한 채움(크림 #FFF4DF · 골드 #F4BC4D · 코랄 #EF7D68 · 세이지 #8FB97A
//        · 스카이 #88C2E6 · 라벤더 #C2A6DC · 우드 #B88154)
// 모든 아이콘은 인라인 SVG(외부 이미지 요청 0 · mask-image 0)이며 aria-hidden.
// 사용법:
//   import { nicon, niconForEmoji, iconText } from './icons.js';
//   nicon('paw')            → <svg class="nyang-ico nyang-ico--paw" …>
//   niconForEmoji('🐾')      → 매핑된 커스텀 아이콘 SVG (없으면 원문 그대로)
//   iconText('🐾 +3,000')    → 문자열 안의 매핑 이모지를 SVG로 치환한 HTML

const INK = '#4A2E20';
const C = {
  cream: '#FFF4DF',
  gold: '#F4BC4D',
  coral: '#EF7D68',
  sage: '#8FB97A',
  sky: '#88C2E6',
  lav: '#C2A6DC',
  wood: '#B88154',
  woodLight: '#D9B48A',
  peach: '#FFD9A0',
  silver: '#C0CCD9',
  bronze: '#B86F3E',
  mint: '#9ED9C0',
  pink: '#F6A9A0',
  slate: '#5B5670',
  white: '#FFFFFF',
  // v128: 독/메달 대비·구분 폴리시 전용 색
  lavDark: '#9F7EC8',      // mic 그릴 선 — 크림 캡슐 위에서도 보이는 따뜻한 라벤더
  medalGold: '#F6C343',    // 1위 금 — 선명한 따뜻한 금색
  medalGoldHi: '#FFF0A8',  // 1위 금 하이라이트(별)
  medalSilver: '#C0CCD9',  // 2위 은 — 크림 카드 위에서도 뚜렷한 쿨 실버
  medalSilverHi: '#E8EFF5',// 2위 은 하이라이트(별)
  medalBronze: '#B86F3E',  // 3위 동 — 채도·명도차 뚜렷한 구리동
  medalBronzeHi: '#E0A073',// 3위 동 하이라이트(별)
  ribbonBlue: '#6BA7D6'    // 메달 리본 3종 공통 맑은 하늘/로열 블루
};

// ---- 공용 SVG 조각 (모두 같은 외곽선 규칙을 쓴다) ----
const P = (d, fill = 'none', w = 1.8, stroke = INK) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const L = (d, w = 1.8, color = INK) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const Ci = (cx, cy, r, fill = 'none', w = 1.8) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const El = (cx, cy, rx, ry, fill = 'none', w = 1.8) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const R = (x, y, w, h, rx = 2, fill = 'none', sw = 1.8) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (cx, cy, r, fill = INK) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const starPath = 'M12 2.6l2.75 5.75 6.25.85-4.55 4.4 1.1 6.2L12 16.9l-5.55 2.9 1.1-6.2L3 9.2l6.25-.85L12 2.6z';

// ---- 아이콘 정의 (name → inner SVG) ----
export const NYANG_ICONS = {
  // ===== 재화 · 상태 =====
  paw: [
    El(12, 15.6, 5.2, 4.3, C.peach),
    Ci(6.1, 10.1, 2.1, C.peach),
    Ci(9.7, 6.6, 2.1, C.peach),
    Ci(14.3, 6.6, 2.1, C.peach),
    Ci(17.9, 10.1, 2.1, C.peach),
    El(10.4, 14.2, 1.5, 1, C.cream, 0)
  ].join(''),
  star: [
    P(starPath, C.gold),
    P('M10.4 8.2l1.6 3.1', 'none', 1.4, C.cream)
  ].join(''),
  sparkle: [
    P('M10.6 2.9l1.85 4.85 4.85 1.85-4.85 1.85L10.6 16.3l-1.85-4.85L3.9 9.6l4.85-1.85L10.6 2.9z', C.gold),
    P('M18.4 13.8l.95 2.35 2.35.95-2.35.95-.95 2.35-.95-2.35-2.35-.95 2.35-.95.95-2.35z', C.cream)
  ].join(''),
  bolt: [
    P('M13.6 2.4L5.6 13.4h5.2L9.6 21.6l8-11.6h-5.2l1.2-7.6z', C.gold),
    P('M11.2 11.2l-.5 3.2', 'none', 1.4, C.cream)
  ].join(''),
  heart: [
    P('M12 20.4s-7.3-4.5-9-9C1.7 8 4 4.5 7.6 4.5c2 0 3.5 1 4.4 2.5.9-1.5 2.4-2.5 4.4-2.5 3.6 0 5.9 3.5 4.6 6.9-1.7 4.5-9 9-9 9z', C.coral),
    P('M7.2 7.7c.9-.5 1.9-.3 2.5.4', 'none', 1.4, C.cream)
  ].join(''),
  crown: [
    P('M3.4 17.6L2.7 7.8l4.9 3.8L12 5.4l4.4 6.2 4.9-3.8-.7 9.8H3.4z', C.gold),
    R(3.6, 16.4, 16.8, 3.6, 1.3, C.coral),
    dot(6.6, 18.2, 0.8, C.cream), dot(12, 18.2, 0.8, C.cream), dot(17.4, 18.2, 0.8, C.cream),
    dot(12, 8.4, 1.1, C.sky)
  ].join(''),
  calendar: [
    R(3.4, 5, 17.2, 15.2, 3, C.cream),
    P('M3.4 10.2V7.8a2.8 2.8 0 0 1 2.8-2.8h11.6a2.8 2.8 0 0 1 2.8 2.8v2.4H3.4z', C.coral),
    L('M8 3v4.2M16 3v4.2', 2.2),
    dot(8, 13.6, 1.1, C.wood), dot(12, 13.6, 1.1, C.gold), dot(16, 13.6, 1.1, C.wood),
    dot(8, 16.8, 1.1, C.wood), dot(12, 16.8, 1.1, C.sky)
  ].join(''),
  clock: [
    R(10, 2.4, 4, 2.2, 1, C.wood),
    Ci(12, 13.4, 8.2, C.cream),
    L('M12 8.6v4.8l3.2 2', 2.1),
    dot(12, 13.4, 1.1, C.coral)
  ].join(''),
  hourglass: [
    L('M6.6 3.2h10.8M6.6 20.8h10.8', 2.2),
    P('M8 3.2c0 4 4 5.6 4 8.8s-4 4.8-4 8.8h8c0-4-4-5.6-4-8.8s4-4.8 4-8.8H8z', C.cream),
    P('M9.4 17.8c.9-1.6 1.8-2.5 2.6-3.2.8.7 1.7 1.6 2.6 3.2H9.4z', C.gold),
    P('M10.2 5.4c.4 1 1 1.8 1.8 2.4.8-.6 1.4-1.4 1.8-2.4h-3.6z', C.gold)
  ].join(''),

  // ===== 날씨 =====
  sun: [
    Ci(12, 12, 4.6, C.gold),
    L('M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M18.6 5.4l-1.7 1.7M7.1 16.9l-1.7 1.7', 2.1)
  ].join(''),
  cloud: [
    P('M7 18.4a4.2 4.2 0 0 1-.6-8.35A5.6 5.6 0 0 1 17.1 9.4 4.6 4.6 0 0 1 17 18.4H7z', C.cream)
  ].join(''),
  'partly-cloudy': [
    Ci(9, 8.8, 3.3, C.gold),
    L('M9 2.9v1.5M3.1 8.8h1.5M4.8 4.6l1.1 1.1M13.2 4.6l-1.1 1.1', 1.8),
    P('M9.6 19.2a3.4 3.4 0 0 1-.4-6.8 4.5 4.5 0 0 1 8.6-1.1 3.8 3.8 0 0 1 1.1 7.9H9.6z', C.cream)
  ].join(''),
  rain: [
    P('M7 15.2a3.8 3.8 0 0 1-.5-7.55A5 5 0 0 1 16 7.2a4.2 4.2 0 0 1 1.2 8H7z', C.cream),
    L('M8.6 17.6l-1 3', 2, C.sky),
    L('M12.4 17.6l-1 3', 2, C.sky),
    L('M16.2 17.6l-1 3', 2, C.sky)
  ].join(''),
  snow: [
    P('M7 15.2a3.8 3.8 0 0 1-.5-7.55A5 5 0 0 1 16 7.2a4.2 4.2 0 0 1 1.2 8H7z', C.cream),
    L('M8.2 17.8v3M6.8 19.3h2.8M7.2 18.2l2 2.2M9.2 18.2l-2 2.2', 1.5, C.sky),
    L('M14.6 17.8v3M13.2 19.3h2.8M13.6 18.2l2 2.2M15.6 18.2l-2 2.2', 1.5, C.lav)
  ].join(''),
  storm: [
    P('M7 14.6a3.8 3.8 0 0 1-.5-7.55A5 5 0 0 1 16 6.6a4.2 4.2 0 0 1 1.2 8H7z', C.cream),
    P('M12.8 13.6l-2.8 4h2.2l-.8 3.4 3.4-4.6h-2.2l.2-2.8z', C.gold, 1.5)
  ].join(''),
  moon: [
    P('M15.4 3.2a8.6 8.6 0 1 0 5.3 11.8A7.2 7.2 0 0 1 15.4 3.2z', C.lav),
    P('M18.4 4.4l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7.7-1.7z', C.gold, 1.3)
  ].join(''),
  blossom: [
    Ci(12, 12, 2.4, C.gold),
    P('M12 9.4c-1.4-3 .2-5.4 0-6.6.9.5 2.6 2.8 1.4 5.8M14.6 12c3-1.4 5.4.2 6.6 0-.5.9-2.8 2.6-5.8 1.4M12 14.6c1.4 3-.2 5.4 0 6.6-.9-.5-2.6-2.8-1.4-5.8M9.4 12c-3 1.4-5.4-.2-6.6 0 .5-.9 2.8-2.6 5.8-1.4', C.pink, 1.6)
  ].join(''),
  wave: [
    P('M3 13.4c1.8-2.6 3.6-2.6 5.4 0s3.6 2.6 5.4 0 3.6-2.6 5.4 0l1.8 2.4c-1.8 2.6-3.6 2.6-5.4 0s-3.6-2.6-5.4 0-3.6 2.6-5.4 0L3 13.4z', C.sky),
    L('M4.4 8.2c1.4-1.8 2.8-1.8 4.2 0s2.8 1.8 4.2 0 2.8-1.8 4.2 0', 1.8, C.sky),
    dot(17.6, 5.2, 1.2, C.gold)
  ].join(''),
  leaf: [
    P('M19.4 3.6c-7.4-.6-13 1.6-14.2 7.4-.9 4.2 1.6 7.2 5 8 4.6 1 8.2-2.8 9.2-15.4z', C.coral),
    L('M5.4 19.6L15.8 9.2', 1.8),
    L('M12.8 12.2l-1.6-3.4M14.6 10.4l-3.4-1', 1.4)
  ].join(''),

  // ===== 존 · 내비 =====
  house: [
    P('M2.8 11.8L12 3.4l9.2 8.4H2.8z', C.coral),
    P('M5 11.2V19a1.8 1.8 0 0 0 1.8 1.8h10.4A1.8 1.8 0 0 0 19 19v-7.8', C.cream),
    P('M9.8 20.8v-5.2a2.2 2.2 0 0 1 4.4 0v5.2', C.wood),
    dot(15.6, 15.4, 1.1, C.sky)
  ].join(''),
  flask: [
    L('M9.4 2.8h5.2', 2.2),
    P('M10 2.8v5.6L5.4 16.6A2.4 2.4 0 0 0 7.6 20.2h8.8a2.4 2.4 0 0 0 2.2-3.6L14 8.4V2.8', C.cream),
    P('M7.8 14.4h8.4l2.2 2.9a1.8 1.8 0 0 1-1.5 2.9H7.1a1.8 1.8 0 0 1-1.5-2.9l2.2-2.9z', C.sage),
    dot(10.2, 16.6, 1, C.cream), dot(13.6, 17.6, 0.8, C.cream), dot(14.6, 15.6, 0.7, C.sky)
  ].join(''),
  tent: [
    P('M12 3.4L2.8 19.8h18.4L12 3.4z', C.sage),
    P('M12 11l-3.2 8.8h6.4L12 11z', C.cream),
    L('M12 3.4V1.4', 1.8),
    P('M12 1.4l3 1-3 1.2V1.4z', C.coral, 1.4)
  ].join(''),
  mic: [
    // v128: 캡슐을 크림으로 올려 어두운 독 배경에서도 4~5:1 대비 · 그릴 선은 따뜻한 라벤더
    R(9.2, 2.8, 5.6, 10.4, 2.8, C.cream),
    L('M9.6 6.2h4.8M9.6 9h4.8', 1.4, C.lavDark),
    dot(12, 3.9, 0.9, C.lavDark),
    // 크래들·스탠드는 크림 언더 스트로크 + 에스프레소 선 — 밝은 탭·어두운 독 양쪽에서 또렷
    L('M5.6 11.2a6.4 6.4 0 0 0 12.8 0M12 17.6v3.4M8.4 21h7.2', 3.8, C.cream),
    L('M5.6 11.2a6.4 6.4 0 0 0 12.8 0M12 17.6v3.4M8.4 21h7.2', 2.0)
  ].join(''),
  gamepad: [
    P('M7 8.2h10a4.5 4.5 0 0 1 4.4 5.6l-.7 2.6a2.6 2.6 0 0 1-4.6 1.2l-1.8-1.9H9.7l-1.8 1.9a2.6 2.6 0 0 1-4.6-1.2l-.7-2.6A4.5 4.5 0 0 1 7 8.2z', C.sky),
    L('M7.4 11.4v3.4M5.7 13.1h3.4', 2),
    dot(15.6, 11.8, 1.2, C.coral), dot(17.8, 13.8, 1.2, C.gold)
  ].join(''),
  joystick: [
    R(4.8, 15.4, 14.4, 5, 2.2, C.sky),
    L('M12 15.4V7.6', 2.6),
    Ci(12, 5.6, 2.8, C.coral),
    dot(7.6, 17.9, 1, C.cream), dot(16.4, 17.9, 1, C.cream)
  ].join(''),
  lock: [
    P('M8.4 10.6V7.8a3.6 3.6 0 0 1 7.2 0v2.8', 'none', 2.3),
    R(5, 10.4, 14, 10, 2.6, C.gold),
    dot(12, 14.4, 1.5, INK),
    L('M12 15.2v2.2', 1.9)
  ].join(''),
  unlock: [
    P('M8.4 10.4V7.8a3.6 3.6 0 0 1 6.9-1.4', 'none', 2.3),
    R(5, 10.4, 14, 10, 2.6, C.gold),
    dot(12, 14.4, 1.5, INK),
    L('M12 15.2v2.2', 1.9)
  ].join(''),

  // ===== 게시판 · 모달 · 탭 =====
  clipboard: [
    R(4.6, 4.4, 14.8, 16.6, 2.4, C.wood),
    R(6.6, 6.6, 10.8, 12.4, 1.3, C.cream),
    R(8.2, 2.6, 7.6, 3.6, 1.4, C.gold),
    L('M8.8 10.4h6.4M8.8 13.2h6.4M8.8 16h3.8', 1.6)
  ].join(''),
  target: [
    Ci(12, 12, 8.6, C.cream),
    Ci(12, 12, 5.6, C.coral),
    Ci(12, 12, 2.6, C.cream),
    dot(12, 12, 1.1, C.gold)
  ].join(''),
  trophy: [
    P('M7 3.6h10v5.2a5 5 0 0 1-10 0V3.6z', C.gold),
    P('M7 5.4H4.4a1 1 0 0 0-1 1c0 2.2 1.4 3.8 3.6 4.2M17 5.4h2.6a1 1 0 0 1 1 1c0 2.2-1.4 3.8-3.6 4.2', 'none', 1.8),
    L('M12 13.8v4', 2.2),
    R(7.6, 17.8, 8.8, 3.2, 1.2, C.wood),
    P('M12 5.6l.8 1.7 1.8.2-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.8-.2.8-1.7z', C.cream, 1.2)
  ].join(''),
  // v128: 1·2·3위 메달 — 리본 3종을 맑은 블루(#6BA7D6)로 통일하고,
  //       원판 전체를 금속색으로 채워(안쪽 크림 원 제거) 26px에서도 금·은·동이 0.5초에 구분되게.
  'medal-gold': [
    P('M7.6 2.4L12 8l4.4-5.6H7.6z', C.ribbonBlue),
    L('M9.7 3.7L12 6.7l2.3-3', 1.2, C.cream),
    Ci(12, 14.6, 6.6, C.medalGold),
    `<path d="M12 11.5l1.15 2.45 2.6.3-1.9 1.75.5 2.6L12 17.25 9.65 18.6l.5-2.6-1.9-1.75 2.6-.3L12 11.5z" fill="${C.medalGoldHi}" stroke="${INK}" stroke-width="1.05" stroke-linejoin="round"/>`
  ].join(''),
  'medal-silver': [
    P('M7.6 2.4L12 8l4.4-5.6H7.6z', C.ribbonBlue),
    L('M9.7 3.7L12 6.7l2.3-3', 1.2, C.cream),
    Ci(12, 14.6, 6.6, C.medalSilver),
    `<path d="M12 11.5l1.15 2.45 2.6.3-1.9 1.75.5 2.6L12 17.25 9.65 18.6l.5-2.6-1.9-1.75 2.6-.3L12 11.5z" fill="${C.medalSilverHi}" stroke="${INK}" stroke-width="1.05" stroke-linejoin="round"/>`
  ].join(''),
  'medal-bronze': [
    P('M7.6 2.4L12 8l4.4-5.6H7.6z', C.ribbonBlue),
    L('M9.7 3.7L12 6.7l2.3-3', 1.2, C.cream),
    Ci(12, 14.6, 6.6, C.medalBronze),
    `<path d="M12 11.5l1.15 2.45 2.6.3-1.9 1.75.5 2.6L12 17.25 9.65 18.6l.5-2.6-1.9-1.75 2.6-.3L12 11.5z" fill="${C.medalBronzeHi}" stroke="${INK}" stroke-width="1.05" stroke-linejoin="round"/>`
  ].join(''),
  'medal-ribbon': [
    P('M8.2 2.4L12 8.2l3.8-5.8H8.2z', C.lav),
    Ci(12, 14.8, 6.4, C.gold),
    Ci(12, 14.8, 3.7, C.cream),
    dot(12, 14.8, 1.5, C.coral)
  ].join(''),
  book: [
    R(3.4, 3.4, 17.2, 17.2, 2.8, C.coral),
    R(6.4, 6, 11.2, 12.2, 1.3, C.cream),
    L('M12 6v12.2', 1.5),
    L('M8.4 9.2h2.2M13.4 9.2h2.2M8.4 12h2.2M13.4 12h2.2', 1.4),
    P('M15.6 2.4v7l1.8-1.4 1.8 1.4V3.2', C.gold, 1.6)
  ].join(''),
  notebook: [
    R(5, 3, 14.4, 18, 2.6, C.sky),
    L('M8 3v18', 1.6),
    dot(6.4, 7, 0.6, C.cream), dot(6.4, 11, 0.6, C.cream), dot(6.4, 15, 0.6, C.cream),
    L('M11 8.4h5.4M11 11.8h5.4M11 15.2h3.2', 1.5),
    P('M15.8 2.4l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4z', C.gold, 1.1)
  ].join(''),
  ticket: [
    P('M3.4 8.4a2 2 0 0 1 2-2h13.2a2 2 0 0 1 2 2v1.5a2.2 2.2 0 0 0 0 4.2v1.5a2 2 0 0 1-2 2H5.4a2 2 0 0 1-2-2v-1.5a2.2 2.2 0 0 0 0-4.2V8.4z', C.gold),
    L('M14.6 7.4v1.4M14.6 11v1.6M14.6 14.4v1.4', 1.6),
    P('M7.6 11.8l1 1.1 1.9-2.2', 'none', 1.6)
  ].join(''),
  gear: [
    L('M12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3M5.4 5.4l2.1 2.1M16.5 16.5l2.1 2.1M18.6 5.4l-2.1 2.1M7.5 16.5l-2.1 2.1', 2.8),
    Ci(12, 12, 6.2, C.wood),
    Ci(12, 12, 2.6, C.cream)
  ].join(''),
  gift: [
    R(4, 10.2, 16, 9.4, 2, C.coral),
    R(3, 6.8, 18, 3.8, 1.4, C.gold),
    L('M12 6.8v12.8', 2.2),
    P('M12 6.8C10.6 4.2 8 3.2 6.8 4.6 5.6 6 8 7 12 6.8zM12 6.8c1.4-2.6 4-3.6 5.2-2.2 1.2 1.4-1.2 2.4-5.2 2.2z', C.gold)
  ].join(''),
  ribbon: [
    P('M12 12L4.4 7.2v9.6L12 12z', C.coral),
    P('M12 12l7.6-4.8v9.6L12 12z', C.coral),
    Ci(12, 12, 2.1, C.gold)
  ].join(''),
  tree: [
    P('M12 2.6L7 9.2h2.6L5.2 14.6h3L4.2 20.2h15.6l-4-5.6h3L14.4 9.2H17L12 2.6z', C.sage),
    R(10.4, 19.8, 3.2, 2.4, 0.8, C.wood),
    P('M12 2.6l.7 1.5 1.5.5-1.5.5-.7 1.5-.7-1.5-1.5-.5 1.5-.5.7-1.5z', C.gold, 1.1),
    dot(10, 13.4, 1, C.coral), dot(13.8, 16.4, 1, C.coral), dot(11.4, 17.8, 0.9, C.gold)
  ].join(''),
  'santa-hat': [
    P('M4.4 17.2c.6-6.6 4.8-11 11-11 2.6 0 4.4 1.4 4.2 3.6-2 .2-3.4 1.4-4 3.2l-1.4 4.2H4.4z', C.coral),
    R(3.8, 16.2, 12.4, 3.6, 1.7, C.cream),
    Ci(19.4, 8.6, 2.2, C.cream)
  ].join(''),
  hanger: [
    L('M12 4.4a2 2 0 1 1 2 2c-.8 0-1.4.4-1.6 1L12 9', 1.9),
    P('M12 9L3.4 16a1.4 1.4 0 0 0 .9 2.5h15.4a1.4 1.4 0 0 0 .9-2.5L12 9z', C.cream),
    Ci(12, 9, 1.3, C.coral)
  ].join(''),
  cat: [
    P('M5 9.4L4.4 3.6l4.2 2.6a8.6 8.6 0 0 1 6.8 0l4.2-2.6-.6 5.8a8 8 0 1 1-14 0z', C.cream),
    dot(9.2, 11.4, 1.1), dot(14.8, 11.4, 1.1),
    P('M11 14.2l1 1 1-1', 'none', 1.4),
    L('M5.8 13.4l-2.4-.4M18.2 13.4l2.4-.4', 1.3)
  ].join(''),
  pet: [
    P('M8.2 20.6V12l-2-3.4a1.3 1.3 0 0 1 2.2-1.4L10.8 10V4.8a1.4 1.4 0 0 1 2.8 0v4.6l.6-.8a1.3 1.3 0 0 1 2.3.8v1.2l.7-.6a1.3 1.3 0 0 1 2.2 1v5.2c0 2.6-1.8 4.4-4.4 4.4h-2.2a5 5 0 0 1-4.6-3z', C.cream),
    P('M12 6.2l.6 1.3 1.3.6-1.3.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6.6-1.3z', C.coral, 1.1)
  ].join(''),
  dice: [
    R(4, 4, 16, 16, 3.6, C.cream),
    dot(8.4, 8.4, 1.3, C.coral), dot(12, 12, 1.3, C.coral), dot(15.6, 15.6, 1.3, C.coral),
    dot(15.6, 8.4, 1.3, C.coral), dot(8.4, 15.6, 1.3, C.coral)
  ].join(''),
  sofa: [
    P('M5 11.4V8.8a2.4 2.4 0 0 1 2.4-2.4h9.2A2.4 2.4 0 0 1 19 8.8v2.6', C.coral),
    R(3.4, 11.2, 17.2, 6.4, 2.4, C.coral),
    R(5.6, 9, 5.2, 4.4, 1.4, C.cream),
    R(13.2, 9, 5.2, 4.4, 1.4, C.cream),
    L('M5.4 17.8v2M18.6 17.8v2', 2.2),
    dot(9.2, 14.2, 1.1, C.gold), dot(15, 14.2, 1.1, C.gold)
  ].join(''),
  fire: [
    P('M12 2.8c.8 3.2 4.8 5.2 4.8 10a4.8 4.8 0 0 1-9.6 0c0-1.8.8-3.2 1.8-4.2.2 1.4.8 2.4 1.8 3 0-3 .4-6.4 1.2-8.8z', C.coral),
    P('M12 12.6c.8 1.4 1.8 2.2 1.8 3.6a1.8 1.8 0 0 1-3.6 0c0-1.4 1-2.2 1.8-3.6z', C.gold, 1.4)
  ].join(''),
  fish: [
    P('M3.2 12c2.6-3.8 6-5.6 9.6-5.6 3.4 0 6 2 7.4 5.6-1.4 3.6-4 5.6-7.4 5.6-3.6 0-7-1.8-9.6-5.6z', C.sky),
    P('M3.2 12l-1.6-3.2v6.4L3.2 12z', C.sky),
    dot(15.2, 10.6, 1, INK),
    L('M10 10.6c1 .8 1 2 0 2.8', 1.4)
  ].join(''),
  stew: [
    P('M4.4 11.4h15.2v3.2a6.6 6.6 0 0 1-6.6 6.2h-2a6.6 6.6 0 0 1-6.6-6.2v-3.2z', C.wood),
    L('M2.8 11.4h18.4', 2.2),
    L('M9 7.6c0-1.4 1.4-1.8 1.4-3.2M13.6 7.6c0-1.4 1.4-1.8 1.4-3.2', 1.8),
    dot(9.4, 14.8, 0.9, C.cream), dot(14.6, 14.8, 0.9, C.gold)
  ].join(''),
  snack: [
    L('M12 21.2V9', 1.8),
    Ci(12, 16.2, 2.6, C.coral),
    Ci(12, 11.8, 2.6, C.cream),
    Ci(12, 7.4, 2.6, C.sage)
  ].join(''),
  tea: [
    P('M5 8.6h11v5a5.5 5.5 0 0 1-11 0v-5z', C.cream),
    P('M16 10h1.8a2.6 2.6 0 0 1 0 5.2H16', 'none', 2),
    L('M9 6.4c0-1.2 1-1.5 1-2.8M12.6 6.4c0-1.2 1-1.5 1-2.8', 1.6),
    L('M4.4 20h12.4', 2)
  ].join(''),
  scroll: [
    R(5.4, 4.8, 13.2, 14.8, 1.8, C.cream),
    P('M3.4 5a2 2 0 0 1 2-2h11.8a2 2 0 0 1 2 2v1.6H5.4V5z', C.wood),
    P('M3.4 19.4a2 2 0 0 0 2 2h11.8a2 2 0 0 0 2-2v-1.6H5.4v1.6z', C.wood),
    L('M8.2 9.2h7.6M8.2 12.2h7.6M8.2 15.2h4.6', 1.5)
  ].join(''),
  party: [
    P('M3.6 20.4l4.2-11 6.8 6.8-11 4.2z', C.gold),
    L('M9.4 13.2l1.4 1.4M7.4 15.4l1.4 1.4', 1.4),
    dot(15.4, 5.2, 1.2, C.coral), dot(19.4, 9.6, 1.2, C.sky), dot(14.2, 10.6, 1, C.lav),
    L('M18 4l1.6-1.6M20.6 7.4l1.4-2.4', 1.6, C.coral)
  ].join(''),
  crystal: [
    Ci(12, 10.4, 6.4, C.lav),
    P('M7.6 18h8.8l1.2 2.6H6.4L7.6 18z', C.wood),
    P('M10.6 7.4l.9 1.9 1.9.9-1.9.9-.9 1.9-.9-1.9-1.9-.9 1.9-.9.9-1.9z', C.cream, 1.1),
    dot(15.4, 12.8, 0.9, C.cream)
  ].join(''),
  lantern: [
    P('M9.4 2.8h5.2M12 2.8v1.4', 1.8),
    El(12, 10.6, 5.6, 6.4, C.coral),
    L('M12 4.4v12.4M8.4 5.6c-.8 3-.8 7 0 10M15.6 5.6c.8 3 .8 7 0 10', 1.3),
    R(9.2, 16.4, 5.6, 2.2, 0.8, C.gold),
    L('M12 18.6v2.6', 1.8)
  ].join(''),
  vinyl: [
    Ci(12, 12, 8.6, C.slate),
    Ci(12, 12, 4.6, C.cream),
    Ci(12, 12, 1.4, C.coral),
    L('M7.6 7.4c1-1.1 2.2-1.9 3.6-2.2', 1.4, C.cream)
  ].join(''),
  floppy: [
    R(4.4, 4.4, 15.2, 15.2, 2.2, C.sky),
    R(8, 4.4, 8, 5, 1, C.cream),
    R(7, 12.6, 10, 7, 1, C.cream),
    dot(12.6, 7, 0.8, INK)
  ].join(''),
  teddy: [
    Ci(7.4, 5.4, 2.2, C.peach), Ci(16.6, 5.4, 2.2, C.peach),
    Ci(12, 9.4, 5.2, C.peach),
    P('M8.2 14.2h7.6a3.4 3.4 0 0 1 3.4 3.4v.6a3 3 0 0 1-3 3H8.8a3 3 0 0 1-3-3v-.6a3.4 3.4 0 0 1 2.4-3.4z', C.peach),
    dot(10, 9.2, 0.8, INK), dot(14, 9.2, 0.8, INK),
    P('M10.6 11.2h2.8l-.6 1.2h-1.6l-.6-1.2z', C.coral, 1),
    P('M12 14.6l1.4-1.2h2.2l-1.2 2.4-2.4-1.2z', C.coral, 1.2)
  ].join(''),
  sign: [
    L('M12 11v10', 2.4),
    R(3.4, 3.6, 17.2, 7.6, 1.6, C.wood),
    L('M6.8 6h10.4M6.8 8.8h6.4', 1.5),
    L('M8.6 21h6.8', 2.2)
  ].join(''),
  acorn: [
    El(12, 14.4, 5.2, 6, C.wood),
    P('M6 10.6c1-2.6 3.2-4 6-4s5 1.4 6 4c-1.8.9-3.8 1.3-6 1.3s-4.2-.4-6-1.3z', C.gold),
    L('M12 6.6V4.2c0-.8 1.2-1 1.4-.2', 1.8)
  ].join(''),
  bubble: [
    Ci(8.6, 9, 3.6, C.cream),
    Ci(15.8, 13.2, 2.6, C.cream),
    Ci(11, 17.6, 1.9, C.cream),
    P('M7.2 7.6c.4-.8 1.2-1.4 2.2-1.5', 'none', 1.3, C.sky)
  ].join(''),
  guitar: [
    Ci(9.4, 14.4, 4.6, C.wood),
    Ci(9.4, 14.4, 1.6, C.cream, 1.4),
    L('M12.8 11L19 4.8', 2.6),
    P('M18 3.4l2.6 2.6-1.4 1.4-2.6-2.6L18 3.4z', C.coral, 1.4),
    L('M6.4 17.4l-1.6 1.6', 1.8)
  ].join(''),
  music: [
    P('M9.2 18V5.8l8-1.8v12.2', 'none', 2),
    Ci(7, 18.2, 2.4, C.coral),
    Ci(15, 16.4, 2.4, C.coral)
  ].join(''),
  // ===== 의상실 카테고리 탭 (v128: 라인 SVG → nyang-ico 통일) =====
  hat: [
    El(12, 16.6, 8.8, 2.9, C.gold),
    P('M6.8 16c0-5.2 2.2-8.4 5.2-8.4s5.2 3.2 5.2 8.4H6.8z', C.cream),
    L('M7.2 13.4h9.6', 1.8, C.coral)
  ].join(''),
  wand: [
    P('M3.4 20.6l9.2-9.2 1.8 1.8-9.2 9.2z', C.wood),
    P('M17.4 2.8l1.25 2.55 2.55 1.25-2.55 1.25L17.4 10.4l-1.25-2.55L13.6 6.6l2.55-1.25L17.4 2.8z', C.gold, 1.3),
    dot(19.4, 14.6, 1.1, C.coral), dot(14.6, 18.6, 0.9, C.sky)
  ].join(''),
  glasses: [
    Ci(7, 13.6, 3.6, C.cream),
    Ci(17, 13.6, 3.6, C.cream),
    L('M10.6 13.6h2.8M3.4 12.8L5.4 8.6M20.6 12.8L18.6 8.6', 1.9),
    L('M5.6 12.4c.4-.8 1-1.3 1.8-1.5M15.6 12.4c.4-.8 1-1.3 1.8-1.5', 1.2, C.sky)
  ].join(''),
  scarf: [
    P('M5 7.6c2.6 1.6 11.4 1.6 14 0l-1.2 4.8c-2.4 1.4-9.2 1.4-11.6 0L5 7.6z', C.coral),
    P('M14.2 12.6l.9 5.6 2.5-.6-.8-5.2z', C.coral),
    L('M8.4 9.4h7.2', 1.5, C.cream),
    L('M15.1 19.2l-.4 1.8M17.4 18.6l-.3 1.8', 1.5, C.cream)
  ].join(''),
  aura: [
    Ci(12, 12, 3.5, C.gold),
    L('M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.4 5.4l2.1 2.1M16.5 16.5l2.1 2.1M18.6 5.4l-2.1 2.1M7.5 16.5l-2.1 2.1', 2.1, C.lavDark),
    dot(12, 12, 1.1, C.cream)
  ].join(''),
  diamond: [
    P('M7.4 4.2h9.2l4 5.4L12 20.2 3.4 9.6l4-5.4z', C.sky),
    L('M3.7 9.6h16.6M12 20.2L9.4 9.6 12 4.2l2.6 5.4L12 20.2z', 1.5),
    P('M9.4 6.4l1.3-1.2', 'none', 1.4, C.cream)
  ].join(''),
  mute: [
    P('M4 9.4h3.4L12 5.6v12.8L7.4 14.6H4V9.4z', C.cream),
    L('M15.4 9.6l4.8 4.8M20.2 9.6l-4.8 4.8', 2)
  ].join(''),
  basket: [
    P('M4.2 10.6h15.6l-1.5 7.2a2 2 0 0 1-2 1.6H7.7a2 2 0 0 1-2-1.6l-1.5-7.2z', C.woodLight),
    P('M8.2 10.6a3.8 3.8 0 0 1 7.6 0', 'none', 2),
    L('M7.4 14.2h9.2M8.6 16.6h6.8', 1.4),
    P('M10 7.4l.6-1.6.6 1.6-.6 1.4-.6-1.4zM13.4 7.4l.6-1.6.6 1.6-.6 1.4-.6-1.4z', C.coral, 1.1)
  ].join(''),
  camera: [
    R(3.4, 7, 17.2, 12.4, 2.6, C.sky),
    R(8, 4.6, 6, 3, 1.2, C.sky),
    Ci(12, 13.2, 3.8, C.cream),
    Ci(12, 13.2, 1.7, C.lav)
  ].join(''),
  news: [
    R(3.6, 4.6, 14.4, 15.2, 1.8, C.cream),
    L('M6.6 8.2h8.4M6.6 11.2h8.4M6.6 14.2h4.8', 1.6),
    P('M18 7.6h2.2a.4.4 0 0 1 .4.4V17a1.8 1.8 0 0 1-1.8 1.8H5.4', 'none', 1.8)
  ].join(''),
  mail: [
    R(3.4, 5.6, 17.2, 12.8, 2.4, C.cream),
    L('M4 7.8l8 5.6 8-5.6', 1.9),
    P('M12 16.4l-2.4-1.7a1.3 1.3 0 0 1 .6-2.4c.7 0 1.3.4 1.8 1 .5-.6 1.1-1 1.8-1a1.3 1.3 0 0 1 .6 2.4L12 16.4z', C.coral, 1.2)
  ].join(''),
  pin: [
    P('M12 21s6.4-6.4 6.4-11.2a6.4 6.4 0 1 0-12.8 0C5.6 14.6 12 21 12 21z', C.coral),
    Ci(12, 9.8, 2.5, C.cream)
  ].join(''),
  check: [
    Ci(12, 12, 8.4, C.sage),
    L('M8 12.4l2.7 2.8 5.3-5.8', 2.3, C.cream)
  ].join(''),
  close: [
    P('M6.6 6.6l10.8 10.8M17.4 6.6L6.6 17.4', 'none', 2.2)
  ].join(''),
  search: [
    Ci(10.6, 10.6, 5.8, C.cream, 2),
    L('M15 15l4.6 4.6', 2.4)
  ].join(''),
  potion: [
    L('M9.4 2.8h5.2', 2.2),
    P('M10 2.8v5.6L5.4 16.6A2.4 2.4 0 0 0 7.6 20.2h8.8a2.4 2.4 0 0 0 2.2-3.6L14 8.4V2.8', C.cream),
    P('M7.8 14.4h8.4l2.2 2.9a1.8 1.8 0 0 1-1.5 2.9H7.1a1.8 1.8 0 0 1-1.5-2.9l2.2-2.9z', C.sky),
    P('M12 15.4l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4z', C.gold, 1.1)
  ].join(''),
  // ===== v131: 날씨 반응(우산) · HUD 퀵 버튼(망치·문) =====
  umbrella: [
    P('M2.8 12.2a9.2 9.2 0 0 1 18.4 0c-1.6 1-2.7-.4-3.7 0-1 .4-1.9 1.4-3.5.4-1.4-.8-2.5-.8-3.9 0-1.6 1-2.5 0-3.5-.4-1-.4-2.1 1-3.8 0z', C.coral),
    L('M12 3.2v9', 1.4),
    L('M12 12.2v6.4a2.3 2.3 0 0 0 4.6 0', 1.9),
    dot(12, 3.4, 1.1, C.gold)
  ].join(''),
  hammer: [
    P('M10.8 10.4l7.4 7.4-2.6 2.6-7.4-7.4 2.6-2.6z', C.woodLight),
    P('M4.4 3.6l6.2 6.2-2.8 2.8-6.2-6.2 2.8-2.8z', C.silver),
    L('M6.2 5.4l2.6 2.6', 1.4, C.white)
  ].join(''),
  door: [
    P('M5 20.4V10.8a7 7 0 0 1 14 0v9.6H5z', C.wood),
    R(8.2, 9.8, 7.6, 10.6, 1.6, C.woodLight),
    dot(14, 15.2, 1.05, C.gold),
    L('M2.8 20.4h18.4', 1.9)
  ].join('')
};

// ---- 이모지 → 커스텀 아이콘 매핑 (UI 크롬에서 쓰는 OS 이모지 전부) ----
export const EMOJI_ICON = {
  '🐾': 'paw', '★': 'star', '⭐': 'star', '🌟': 'sparkle', '✨': 'sparkle', '✦': 'sparkle', '✧': 'sparkle',
  '💫': 'sparkle', '⚡': 'bolt', '♥': 'heart', '💕': 'heart', '💖': 'heart', '💗': 'heart', '💛': 'heart', '💝': 'heart', '🧡': 'heart',
  '👑': 'crown', '📅': 'calendar', '🗓': 'calendar', '⏰': 'clock', '⏳': 'hourglass',
  '☀': 'sun', '☁': 'cloud', '⛅': 'partly-cloudy', '🌤': 'partly-cloudy', '🌦': 'rain', '🌧': 'rain',
  '❄': 'snow', '🌨': 'snow', '⛈': 'storm', '🌙': 'moon', '🌛': 'moon', '🌜': 'moon',
  '🏡': 'house', '🏠': 'house', '🧪': 'flask', '⚗': 'potion', '⛺': 'tent', '🏕': 'tent',
  '🎤': 'mic', '🎙': 'mic', '🎮': 'gamepad', '🕹': 'joystick',
  '🔒': 'lock', '🔐': 'lock', '🔓': 'unlock',
  '📋': 'clipboard', '🎯': 'target', '🏆': 'trophy',
  '🥇': 'medal-gold', '🥈': 'medal-silver', '🥉': 'medal-bronze', '🏅': 'medal-ribbon', '🎖': 'medal-ribbon',
  '📖': 'book', '📓': 'notebook', '📔': 'notebook', '🎫': 'ticket', '🎟': 'ticket',
  '⚙': 'gear', '🎁': 'gift', '🎀': 'ribbon', '🎄': 'tree', '🎅': 'santa-hat',
  '🐱': 'cat', '🐈': 'cat', '😺': 'cat', '😸': 'cat',
  '🎲': 'dice', '🎰': 'dice', '🔥': 'fire', '🐟': 'fish', '🐠': 'fish', '🍲': 'stew', '🍳': 'stew',
  '🍡': 'snack', '☕': 'tea', '📜': 'scroll', '🎪': 'party', '🎉': 'party', '🎊': 'party',
  '🔮': 'crystal', '🏮': 'lantern', '💿': 'vinyl', '💾': 'floppy', '🧸': 'teddy', '🪧': 'sign', '🌰': 'acorn',
  '🫧': 'bubble', '🎸': 'guitar', '🎵': 'music', '🎶': 'music', '♪': 'music', '♫': 'music', '♬': 'music',
  '📷': 'camera', '📸': 'camera', '📰': 'news', '💌': 'mail', '✉': 'mail', '📧': 'mail', '📮': 'mail',
  '📍': 'pin', '✓': 'check', '✔': 'check', '✅': 'check', '✕': 'close', '✖': 'close',
  '🔍': 'search', '🧚': 'sparkle', '👾': 'joystick', '💡': 'sparkle', '🎧': 'music', '🙌': 'pet',
  '🎨': 'sparkle', '😿': 'cat', '🛋': 'sofa', '🧰': 'gift', '🛍': 'gift', '💃': 'music', '🕺': 'music',
  '🎣': 'fish', '🌸': 'blossom', '🌊': 'wave', '🍁': 'leaf', '☂': 'rain', '🌂': 'rain',
  '🔇': 'mute', '🧺': 'basket',
  '👒': 'hat', '🧙': 'wand', '👓': 'glasses', '🧣': 'scarf', '💎': 'diamond'
};

// 매핑 키를 긴 순서(변형 선택자 포함)대로 정렬한 정규식용 목록
const EMOJI_KEYS = Object.keys(EMOJI_ICON).sort((a, b) => b.length - a.length);
const EMOJI_PATTERN = EMOJI_KEYS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
const EMOJI_RE = new RegExp(EMOJI_PATTERN, 'g');
const EMOJI_TEST_RE = new RegExp(EMOJI_PATTERN);
const VS16 = /\uFE0F/g;

function stripVs(emoji) {
  return String(emoji || '').replace(VS16, '');
}

/** 이모지 문자열(변형 선택자 포함)을 커스텀 아이콘 이름으로 */
export function iconNameForEmoji(emoji) {
  const raw = String(emoji ?? '').trim();
  if (!raw) return '';
  const direct = EMOJI_ICON[raw];
  if (direct) return direct;
  const noVs = stripVs(raw);
  if (EMOJI_ICON[noVs]) return EMOJI_ICON[noVs];
  return '';
}

/** 커스텀 아이콘 SVG (name 이 없으면 '') */
export function nicon(name, cls = '') {
  const inner = NYANG_ICONS[name];
  if (!inner) return '';
  return `<svg class="nyang-ico nyang-ico--${name}${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${inner}</svg>`;
}

/** 이모지면 커스텀 아이콘으로, 아니면 원문 그대로 반환 */
export function niconForEmoji(emoji, cls = '') {
  const name = iconNameForEmoji(emoji);
  if (!name) return String(emoji ?? '');
  return nicon(name, cls);
}

/** 문자열 안의 매핑된 이모지들을 인라인 SVG로 치환 (보상 텍스트·라벨 공용) */
export function iconText(text) {
  const raw = String(text ?? '');
  return raw.replace(EMOJI_RE, (m) => {
    const name = EMOJI_ICON[m] || EMOJI_ICON[stripVs(m)];
    return name ? nicon(name) : m;
  });
}

export function hasNicon(name) {
  return Object.prototype.hasOwnProperty.call(NYANG_ICONS, name);
}

/** 문자열에 매핑된 UI 이모지가 들어 있는지 (DOM 텍스트 노드 치환용) */
export function hasEmojiIconText(text) {
  return EMOJI_TEST_RE.test(String(text ?? ''));
}

/** HTML로 안전하게 이스케이프한 뒤 매핑 이모지만 SVG로 치환 (DOM 텍스트 노드용) */
export function iconTextHtml(text) {
  const safe = String(text ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return iconText(safe);
}

export function listNiconNames() {
  return Object.keys(NYANG_ICONS);
}

// 뷰 버전 — v127 커스텀 아이콘 세트 규격(테스트·문서용)
export const NICON_STYLE = {
  outline: INK,
  strokeWidth: 1.8,
  palette: {
    cream: C.cream, gold: C.gold, coral: C.coral, sage: C.sage, sky: C.sky, lavender: C.lav, wood: C.wood,
    lavenderDark: C.lavDark, medalGold: C.medalGold, medalGoldHi: C.medalGoldHi,
    medalSilver: C.medalSilver, medalSilverHi: C.medalSilverHi,
    medalBronze: C.medalBronze, medalBronzeHi: C.medalBronzeHi, ribbonBlue: C.ribbonBlue
  }
};
