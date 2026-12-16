// 냥이네 마법의 레시피 - Kenney Pixepal 스타일 1/2/3층 인테리어 & 126종 가구 픽셀-블록 아트워크 렌더러

import { CATS, FURNITURE, getCatDisplayName, getCatCareStatus, getEquippedForFloor } from '../data.js';
import { render3DCatActorInner } from './cats.js';

const PIXEL_INK = '#3A2838';

export function getTimePeriod(override = 'auto') {
  if (override && override !== 'auto') return override;
  const h = new Date().getHours();
  if (h >= 6 && h < 11) return 'morning';
  if (h >= 11 && h < 17) return 'afternoon';
  if (h >= 17 && h < 20) return 'sunset';
  return 'night';
}

export function getTimeLabel(period) {
  const map = {
    morning: '상쾌한 아침',
    afternoon: '포근한 오후',
    sunset: '노을빛 저녁',
    night: '반짝이는 밤'
  };
  return map[period] || map.afternoon;
}

export const FLOOR_SPOTS = {
  kitchen: [
    { left: 28, top: 79, size: 25 },
    { left: 72, top: 80, size: 25 },
    { left: 50, top: 86, size: 25 },
    { left: 18, top: 86, size: 24 },
    { left: 82, top: 85, size: 24 },
    { left: 39, top: 83, size: 23 },
    { left: 62, top: 84, size: 23 },
    { left: 50, top: 75, size: 22 }
  ],
  study: [
    { left: 32, top: 80, size: 25 },
    { left: 68, top: 81, size: 25 },
    { left: 50, top: 86, size: 24 }
  ],
  terrace: [
    { left: 36, top: 80, size: 25 },
    { left: 64, top: 81, size: 24 }
  ]
};

// ===== 1. 벽지 · 테마 (Kenney Pixepal 타일셋 패턴 & 청키 블록 몰딩) =====
function renderWallpaperLayer(wallItem, floorId) {
  const id = wallItem?.id || 'wall_cream';
  const base = wallItem?.previewColor || '#FFF3E4';

  let patternSvg = '';
  if (id === 'wall_peach' || id === 'wall_sakura' || id === 'wall_rose' || id === 'wall_coral') {
    // Pixepal 십자 픽셀 꽃 타일
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="36" height="36" patternUnits="userSpaceOnUse">
          <rect x="12" y="6" width="4" height="4" fill="#FFFFFF" opacity="0.85"/>
          <rect x="8" y="10" width="4" height="4" fill="#FFFFFF" opacity="0.85"/>
          <rect x="16" y="10" width="4" height="4" fill="#FFFFFF" opacity="0.85"/>
          <rect x="12" y="14" width="4" height="4" fill="#FFFFFF" opacity="0.85"/>
          <rect x="12" y="10" width="4" height="4" fill="#FFCA45"/>
          <rect x="28" y="26" width="4" height="4" fill="#FFFFFF" opacity="0.72"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  } else if (id === 'wall_mint' || id === 'wall_vanilla' || id === 'wall_milktea' || id === 'wall_lemon') {
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="12" height="24" fill="rgba(255,255,255,0.46)"/>
          <rect x="11" y="0" width="2" height="24" fill="rgba(58,40,56,0.08)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  } else if (id === 'wall_strawberry' || id === 'wall_pistachio') {
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="12" height="12" fill="rgba(255,255,255,0.48)"/>
          <rect x="12" y="12" width="12" height="12" fill="rgba(255,255,255,0.48)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  } else if (id === 'wall_lavender' || id === 'wall_midnight' || id === 'wall_champagne' || id.includes('aurora')) {
    const isDarkNight = id === 'wall_midnight';
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="44" height="44" patternUnits="userSpaceOnUse">
          <rect x="12" y="8" width="4" height="12" fill="#FFE066"/>
          <rect x="8" y="12" width="12" height="4" fill="#FFE066"/>
          <rect x="32" y="30" width="5" height="5" fill="#FFFFFF" opacity="0.88"/>
          <rect x="8" y="34" width="3" height="3" fill="#FFE066" opacity="0.8"/>
        </pattern>
      </defs>
      ${isDarkNight ? `<rect width="100%" height="100%" fill="rgba(50,64,122,0.34)"/>` : ''}
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  } else if (id === 'wall_wood' || id === 'wall_forest' || id === 'wall_castle') {
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="48" height="24" patternUnits="userSpaceOnUse">
          <rect x="2" y="2" width="20" height="9" rx="2" fill="rgba(255,255,255,0.38)" stroke="rgba(58,40,56,0.16)" stroke-width="1.4"/>
          <rect x="26" y="2" width="20" height="9" rx="2" fill="rgba(255,255,255,0.26)" stroke="rgba(58,40,56,0.16)" stroke-width="1.4"/>
          <rect x="14" y="13" width="20" height="9" rx="2" fill="rgba(255,255,255,0.34)" stroke="rgba(58,40,56,0.16)" stroke-width="1.4"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  } else if (id === 'wall_snow') {
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="38" height="38" patternUnits="userSpaceOnUse">
          <rect x="10" y="10" width="5" height="5" fill="#FFFFFF"/>
          <rect x="27" y="24" width="4" height="4" fill="#FFFFFF" opacity="0.9"/>
          <rect x="18" y="31" width="4" height="4" fill="#9ED4FF"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  } else {
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="28" height="28" patternUnits="userSpaceOnUse">
          <rect x="12" y="12" width="4" height="4" rx="1" fill="rgba(165,125,90,0.24)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  }

  const floorPalette = floorId === 'terrace'
    ? { top: '#E8C59B', bot: '#CE9F6E', rail: '#AD7B4C', wainscot: 'rgba(255,252,246,0.52)' }
    : floorId === 'study'
      ? { top: '#DCB286', bot: '#BF8E5E', rail: '#96653B', wainscot: 'rgba(245,230,210,0.55)' }
      : { top: '#E6C094', bot: '#CC9B68', rail: '#A87546', wainscot: 'rgba(255,248,238,0.52)' };

  let floorArchDecor = '';
  if (floorId === 'kitchen') {
    floorArchDecor = `
      <svg viewBox="0 0 360 160" preserveAspectRatio="none" style="position:absolute;left:0;right:0;top:0;height:46%;width:100%;pointer-events:none;">
        <rect x="14" y="42" width="66" height="7" rx="2" fill="#C98E5B" stroke="${PIXEL_INK}" stroke-width="2"/>
        <rect x="16" y="43.5" width="62" height="2" fill="#F2CBA4"/>
        <rect x="21" y="26" width="12" height="16" rx="2.5" fill="#FF8DA5" stroke="${PIXEL_INK}" stroke-width="1.8"/>
        <rect x="23" y="29" width="3" height="6" fill="#FFFFFF" opacity="0.8"/>
        <rect x="37" y="28" width="11" height="14" rx="2.5" fill="#FFCA45" stroke="${PIXEL_INK}" stroke-width="1.8"/>
        <rect x="52" y="24" width="13" height="18" rx="2.5" fill="#6CD49B" stroke="${PIXEL_INK}" stroke-width="1.8"/>
        <rect x="284" y="22" width="60" height="5" rx="2" fill="#9E6E44" stroke="${PIXEL_INK}" stroke-width="1.8"/>
        <line x1="300" y1="27" x2="300" y2="38" stroke="${PIXEL_INK}" stroke-width="2.2"/>
        <rect x="292" y="37" width="16" height="14" rx="5" fill="#F08A5D" stroke="${PIXEL_INK}" stroke-width="2"/>
        <line x1="326" y1="27" x2="326" y2="41" stroke="${PIXEL_INK}" stroke-width="2.2"/>
        <rect x="320" y="41" width="12" height="7" rx="3" fill="#FFCA45" stroke="${PIXEL_INK}" stroke-width="1.8"/>
      </svg>
    `;
  } else if (floorId === 'study') {
    floorArchDecor = `
      <svg viewBox="0 0 360 160" preserveAspectRatio="none" style="position:absolute;left:0;right:0;top:0;height:46%;width:100%;pointer-events:none;">
        <polygon points="0,0 74,0 0,62" fill="#A8764A" stroke="${PIXEL_INK}" stroke-width="2"/>
        <polygon points="360,0 286,0 360,62" fill="#A8764A" stroke="${PIXEL_INK}" stroke-width="2"/>
        <rect x="0" y="0" width="360" height="9" fill="#8C5E36" stroke="${PIXEL_INK}" stroke-width="1.8"/>
        <rect x="16" y="66" width="64" height="6" rx="2" fill="#B58254" stroke="${PIXEL_INK}" stroke-width="1.8"/>
        <rect x="21" y="47" width="9" height="19" rx="1.5" fill="#FF7B93" stroke="${PIXEL_INK}" stroke-width="1.6"/>
        <rect x="31" y="50" width="9" height="16" rx="1.5" fill="#69A6F5" stroke="${PIXEL_INK}" stroke-width="1.6"/>
        <rect x="41" y="46" width="9" height="20" rx="1.5" fill="#FFCA45" stroke="${PIXEL_INK}" stroke-width="1.6"/>
        <rect x="51" y="51" width="9" height="15" rx="1.5" fill="#56C794" stroke="${PIXEL_INK}" stroke-width="1.6"/>
        <rect x="301" y="37" width="30" height="30" rx="8" fill="#FFFDF8" stroke="${PIXEL_INK}" stroke-width="2.4"/>
        <line x1="316" y1="52" x2="316" y2="43" stroke="${PIXEL_INK}" stroke-width="2.4" stroke-linecap="square"/>
        <line x1="316" y1="52" x2="324" y2="52" stroke="#DF6347" stroke-width="2.2" stroke-linecap="square"/>
      </svg>
    `;
  } else if (floorId === 'terrace') {
    floorArchDecor = `
      <svg viewBox="0 0 360 220" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">
        ${Array.from({ length: 12 }, (_, i) => `
          <rect x="${i * 30}" y="0" width="30" height="18" rx="4" fill="${i % 2 === 0 ? '#FF8DA5' : '#FFFDF9'}" stroke="${PIXEL_INK}" stroke-width="1.6"/>
        `).join('')}
        <rect x="0" y="114" width="360" height="6" fill="#FFFDF9" stroke="${PIXEL_INK}" stroke-width="1.6"/>
        <rect x="0" y="140" width="360" height="6" fill="#E6D5C3" stroke="${PIXEL_INK}" stroke-width="1.4"/>
        ${Array.from({ length: 18 }, (_, i) => `<rect x="${10 + i * 20}" y="120" width="5" height="20" fill="#FFFDF9" stroke="${PIXEL_INK}" stroke-width="1.2"/>`).join('')}
      </svg>
    `;
  }

  return `
    <div class="custom-room-shell" style="position:absolute;inset:0;pointer-events:none;z-index:1;">
      <div style="position:absolute;left:0;right:0;top:0;height:65%;background-color:${base};">
        <svg width="100%" height="100%" style="display:block;">${patternSvg}</svg>
        <div style="position:absolute;left:0;right:0;bottom:0;height:21%;background:${floorPalette.wainscot};border-top:2.5px solid ${PIXEL_INK};"></div>
        ${floorArchDecor}
      </div>

      <div style="position:absolute;left:0;right:0;top:64.5%;height:2.4%;background:${floorPalette.rail};border-top:2px solid ${PIXEL_INK};border-bottom:2px solid ${PIXEL_INK};"></div>

      <div style="position:absolute;left:0;right:0;top:66.8%;bottom:0;background:linear-gradient(180deg, ${floorPalette.top} 0%, ${floorPalette.bot} 100%);">
        <svg viewBox="0 0 360 120" preserveAspectRatio="none" style="width:100%;height:100%;display:block;opacity:0.42;">
          <line x1="0" y1="26" x2="360" y2="26" stroke="${PIXEL_INK}" stroke-width="1.6"/>
          <line x1="0" y1="56" x2="360" y2="56" stroke="${PIXEL_INK}" stroke-width="1.7"/>
          <line x1="0" y1="88" x2="360" y2="88" stroke="${PIXEL_INK}" stroke-width="1.8"/>
          <line x1="90" y1="0" x2="64" y2="120" stroke="${PIXEL_INK}" stroke-width="1.4"/>
          <line x1="180" y1="0" x2="180" y2="120" stroke="${PIXEL_INK}" stroke-width="1.4"/>
          <line x1="270" y1="0" x2="296" y2="120" stroke="${PIXEL_INK}" stroke-width="1.4"/>
        </svg>
      </div>
    </div>
  `;
}

// ===== 2. 창문 · 커튼 (Pixepal 사각 태양/달 & 블록 구름 창문) =====
function renderWindowSection(winItem, period, floorId) {
  const id = winItem?.id || 'win_basic';
  const c = winItem?.previewColor || '#FFD6E0';
  const v = winItem?.visual || '';
  const uid = `${floorId}_${id}`;

  const skyGrad = period === 'night'
    ? ['#283666', '#4A5F9E']
    : period === 'sunset'
      ? ['#F28B6D', '#FFE0A3']
      : period === 'morning'
        ? ['#7FC8F8', '#DFF4FF']
        : ['#6EC1F5', '#CBEBFF'];

  // Pixepal 오락실 스카이 점프와 동일한 픽셀 태양/초승달 & 블록 구름
  const skyDetails = period === 'night'
    ? `
      <rect x="106" y="20" width="16" height="16" fill="#FFE98A"/>
      <rect x="112" y="18" width="12" height="12" fill="${skyGrad[0]}"/>
      <rect x="46" y="22" width="4" height="4" fill="#FFFFFF"/>
      <rect x="70" y="36" width="3" height="3" fill="#FFE98A"/>
      <rect x="92" y="18" width="3" height="3" fill="#FFFFFF"/>
    `
    : `
      <rect x="104" y="18" width="18" height="18" rx="2" fill="#FFE066" stroke="${PIXEL_INK}" stroke-width="1.8"/>
      <rect x="36" y="38" width="30" height="11" rx="4" fill="#FFFFFF" stroke="${PIXEL_INK}" stroke-width="1.6"/>
      <rect x="43" y="33" width="16" height="10" rx="3" fill="#FFFFFF"/>
    `;

  const isArch = id === 'win_arch' || id === 'win_canopy' || id === 'hidden_furn_moon_window';
  const windowClip = isArch
    ? `<path d="M26 94V46a54 40 0 0 1 108 0v48z" fill="url(#winSky_${uid})" stroke="${PIXEL_INK}" stroke-width="2.6"/>`
    : `<rect x="26" y="12" width="108" height="82" rx="6" fill="url(#winSky_${uid})" stroke="${PIXEL_INK}" stroke-width="2.6"/>`;

  const windowMullions = `
    <rect x="77.5" y="${isArch ? 8 : 12}" width="5" height="${isArch ? 86 : 82}" fill="#C99666" stroke="${PIXEL_INK}" stroke-width="1.8"/>
    <rect x="26" y="51.5" width="108" height="5" fill="#C99666" stroke="${PIXEL_INK}" stroke-width="1.8"/>
    ${isArch
      ? `<path d="M26 94V46a54 40 0 0 1 108 0v48z" fill="none" stroke="#C99666" stroke-width="5"/><path d="M26 94V46a54 40 0 0 1 108 0v48z" fill="none" stroke="${PIXEL_INK}" stroke-width="2.2"/>`
      : `<rect x="26" y="12" width="108" height="82" rx="6" fill="none" stroke="#C99666" stroke-width="5"/><rect x="26" y="12" width="108" height="82" rx="6" fill="none" stroke="${PIXEL_INK}" stroke-width="2.2"/>`}
  `;

  let extraWindowArt = '';
  if (id === 'win_stained') {
    extraWindowArt = `
      <rect x="29" y="15" width="48" height="36" fill="rgba(255,145,175,0.42)"/>
      <rect x="83" y="15" width="48" height="36" fill="rgba(135,210,255,0.42)"/>
      <rect x="29" y="57" width="48" height="34" fill="rgba(255,222,120,0.42)"/>
      <rect x="83" y="57" width="48" height="34" fill="rgba(162,235,188,0.42)"/>
    `;
  } else if (id === 'win_blind') {
    extraWindowArt = Array.from({ length: 6 }, (_, i) =>
      `<rect x="29" y="${16 + i * 8}" width="102" height="5" rx="1.5" fill="#F0D4B2" stroke="${PIXEL_INK}" stroke-width="1.3"/>`
    ).join('');
  } else if (id === 'win_dreamcatcher') {
    extraWindowArt = `
      <line x1="80" y1="14" x2="80" y2="28" stroke="${PIXEL_INK}" stroke-width="2"/>
      <rect x="69" y="28" width="22" height="22" rx="7" fill="none" stroke="#FFF4C2" stroke-width="3"/>
      <rect x="69" y="28" width="22" height="22" rx="7" fill="none" stroke="${PIXEL_INK}" stroke-width="1.5"/>
    `;
  } else if (id === 'win_raindrop') {
    extraWindowArt = `
      <rect x="44" y="28" width="3" height="7" rx="1.5" fill="#FFFFFF" opacity="0.85"/>
      <rect x="62" y="64" width="3" height="7" rx="1.5" fill="#FFFFFF" opacity="0.85"/>
      <rect x="104" y="38" width="3" height="7" rx="1.5" fill="#FFFFFF" opacity="0.85"/>
      <rect x="115" y="70" width="3" height="7" rx="1.5" fill="#FFFFFF" opacity="0.85"/>
    `;
  }

  let curtainsSvg = '';
  if (id !== 'win_basic' && id !== 'win_blind') {
    const valance = v === 'vine'
      ? `
        <rect x="18" y="9" width="124" height="8" rx="4" fill="#63B874" stroke="${PIXEL_INK}" stroke-width="2"/>
        <rect x="40" y="11" width="9" height="9" rx="2.5" fill="${c}" stroke="${PIXEL_INK}" stroke-width="1.8"/>
        <rect x="75.5" y="11" width="9" height="9" rx="2.5" fill="${c}" stroke="${PIXEL_INK}" stroke-width="1.8"/>
        <rect x="111" y="11" width="9" height="9" rx="2.5" fill="${c}" stroke="${PIXEL_INK}" stroke-width="1.8"/>
      `
      : v === 'stars'
        ? `
          <rect x="48" y="13" width="7" height="7" rx="1.5" fill="#FFE066" stroke="${PIXEL_INK}" stroke-width="1.6"/>
          <rect x="76.5" y="15" width="7" height="7" rx="1.5" fill="#FFE066" stroke="${PIXEL_INK}" stroke-width="1.6"/>
          <rect x="105" y="13" width="7" height="7" rx="1.5" fill="#FFE066" stroke="${PIXEL_INK}" stroke-width="1.6"/>
        `
        : `<rect x="16" y="10" width="128" height="10" rx="4" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2"/>`;

    curtainsSvg = `
      <rect x="10" y="6" width="140" height="6" rx="3" fill="#B58254" stroke="${PIXEL_INK}" stroke-width="2"/>
      <polygon points="16,12 41,12 31,95 13,95" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <polygon points="144,12 119,12 129,95 147,95" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="19" y="16" width="5" height="28" rx="2" fill="#FFFFFF" opacity="0.55"/>
      <rect x="136" y="16" width="5" height="28" rx="2" fill="#FFFFFF" opacity="0.55"/>
      <rect x="15" y="57" width="16" height="6" rx="2.5" fill="#FFE699" stroke="${PIXEL_INK}" stroke-width="1.8"/>
      <rect x="129" y="57" width="16" height="6" rx="2.5" fill="#FFE699" stroke="${PIXEL_INK}" stroke-width="1.8"/>
      ${valance}
    `;
  }

  return `
    <div style="position:absolute;left:50%;top:31%;transform:translate(-50%,-50%);width:45%;pointer-events:none;z-index:2;">
      <svg viewBox="0 0 160 106" style="width:100%;height:auto;display:block;filter:drop-shadow(0 3px 0 rgba(58,40,56,0.22));">
        <defs>
          <linearGradient id="winSky_${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${skyGrad[0]}"/>
            <stop offset="100%" stop-color="${skyGrad[1]}"/>
          </linearGradient>
        </defs>
        ${windowClip}
        ${skyDetails}
        ${extraWindowArt}
        ${windowMullions}
        <rect x="18" y="92" width="124" height="9" rx="3.5" fill="#DFB58C" stroke="${PIXEL_INK}" stroke-width="2.2"/>
        <rect x="21" y="94" width="118" height="2.5" fill="#FFF3E2"/>
        ${curtainsSvg}
      </svg>
    </div>
  `;
}

// ===== 3. 러그 · 쿠션 (Pixepal 청키 라운드 블록 매트) =====
function renderRugDecor(item) {
  if (!item || item.id === 'rug_none') return '';
  const c = item.previewColor || '#FFE4EC';
  const id = item.id;

  let centerMotif = `<rect x="44" y="25" width="112" height="30" rx="14" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-dasharray="6 4"/>`;
  if (id.includes('paw')) {
    centerMotif = `
      <rect x="87" y="36" width="26" height="16" rx="7" fill="#FF85A1" stroke="${PIXEL_INK}" stroke-width="1.8"/>
      <rect x="78" y="26" width="8" height="8" rx="3" fill="#FF85A1" stroke="${PIXEL_INK}" stroke-width="1.6"/>
      <rect x="90" y="22" width="8" height="8" rx="3" fill="#FF85A1" stroke="${PIXEL_INK}" stroke-width="1.6"/>
      <rect x="102" y="22" width="8" height="8" rx="3" fill="#FF85A1" stroke="${PIXEL_INK}" stroke-width="1.6"/>
      <rect x="114" y="26" width="8" height="8" rx="3" fill="#FF85A1" stroke="${PIXEL_INK}" stroke-width="1.6"/>
    `;
  } else if (id.includes('flower') || id.includes('sunflower') || id.includes('sakura')) {
    centerMotif = `
      <rect x="84" y="26" width="32" height="28" rx="9" fill="#FFFFFF" stroke="${PIXEL_INK}" stroke-width="1.8"/>
      <rect x="93" y="34" width="14" height="12" rx="4" fill="#FFCA45" stroke="${PIXEL_INK}" stroke-width="1.6"/>
    `;
  } else if (id.includes('rainbow') || id.includes('cloud')) {
    centerMotif = `
      <rect x="52" y="28" width="96" height="8" rx="4" fill="#FF9EB5"/>
      <rect x="58" y="36" width="84" height="8" rx="4" fill="#FFE07D"/>
      <rect x="64" y="44" width="72" height="8" rx="4" fill="#9EE0FF"/>
    `;
  } else if (id.includes('zodiac') || id.includes('moonlace')) {
    centerMotif = `
      <polygon points="100,23 105,34 117,35 108,42 111,53 100,47 89,53 92,42 83,35 95,34"
               fill="#FFE38A" stroke="${PIXEL_INK}" stroke-width="1.8" stroke-linejoin="round"/>
    `;
  } else if (id.includes('picnic') || id.includes('quilt')) {
    centerMotif = `
      <rect x="36" y="37" width="128" height="6" fill="rgba(255,255,255,0.72)"/>
      <rect x="96" y="17" width="8" height="46" fill="rgba(255,255,255,0.72)"/>
    `;
  }

  return `
    <div style="position:absolute;left:50%;top:81%;transform:translate(-50%,-50%);width:62%;pointer-events:none;z-index:3;">
      <svg viewBox="0 0 200 80" style="width:100%;height:auto;display:block;">
        <rect x="12" y="18" width="176" height="52" rx="24" fill="rgba(58,40,56,0.22)"/>
        <rect x="12" y="13" width="176" height="52" rx="24" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.6"/>
        <rect x="22" y="18" width="156" height="5" rx="2.5" fill="rgba(255,255,255,0.65)"/>
        ${centerMotif}
      </svg>
    </div>
  `;
}

// ===== 4. 캣타워 · 숨숨집 (Pixepal 베벨 플랫폼 & 귀여운 도트 귀 하우스) =====
function renderCatTowerDecor(item) {
  if (!item) return '';
  const c = item.previewColor || '#E6C29F';
  const id = item.id;

  if (id === 'tower_box') {
    return `
      <div style="position:absolute;left:15%;top:62%;transform:translate(-50%,-50%);width:20%;pointer-events:none;z-index:3;">
        <svg viewBox="0 0 100 90" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 0 rgba(58,40,56,0.22));">
          <rect x="15" y="34" width="70" height="46" rx="5" fill="#DFB58C" stroke="${PIXEL_INK}" stroke-width="2.6"/>
          <rect x="18" y="37" width="64" height="4" fill="#F7DEC1"/>
          <polygon points="15,34 7,21 48,21 50,34" fill="#EBC7A2" stroke="${PIXEL_INK}" stroke-width="2.4" stroke-linejoin="round"/>
          <polygon points="85,34 93,21 52,21 50,34" fill="#EBC7A2" stroke="${PIXEL_INK}" stroke-width="2.4" stroke-linejoin="round"/>
          <rect x="35" y="51" width="30" height="29" rx="10" fill="${PIXEL_INK}"/>
          <rect x="41" y="61" width="4" height="4" fill="#FFE066"/>
          <rect x="55" y="61" width="4" height="4" fill="#FFE066"/>
        </svg>
      </div>
    `;
  }

  const isTallTower = /wood|cloud|sakura|macaron|observatory|hammock|castle|palace|crystal/.test(id);
  if (isTallTower) {
    return `
      <div style="position:absolute;left:15%;top:55%;transform:translate(-50%,-50%);width:22%;pointer-events:none;z-index:3;">
        <svg viewBox="0 0 110 145" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 0 rgba(58,40,56,0.24));">
          <rect x="10" y="125" width="90" height="13" rx="5" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.6"/>
          <rect x="27" y="68" width="13" height="58" rx="3" fill="#DFB58C" stroke="${PIXEL_INK}" stroke-width="2.4"/>
          <rect x="68" y="38" width="13" height="88" rx="3" fill="#DFB58C" stroke="${PIXEL_INK}" stroke-width="2.4"/>
          <rect x="12" y="62" width="48" height="12" rx="5" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.6"/>
          <rect x="16" y="64.5" width="40" height="3" fill="rgba(255,255,255,0.7)"/>
          <rect x="43" y="88" width="50" height="38" rx="9" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.6"/>
          <rect x="56" y="99" width="24" height="22" rx="8" fill="${PIXEL_INK}"/>
          <polygon points="51,28 55,15 64,26" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.4" stroke-linejoin="round"/>
          <polygon points="97,28 93,15 84,26" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.4" stroke-linejoin="round"/>
          <rect x="47" y="24" width="54" height="16" rx="7" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.6"/>
          <rect x="52" y="27" width="44" height="3.5" fill="rgba(255,255,255,0.75)"/>
        </svg>
      </div>
    `;
  }

  return `
    <div style="position:absolute;left:15%;top:61%;transform:translate(-50%,-50%);width:21%;pointer-events:none;z-index:3;">
      <svg viewBox="0 0 110 95" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 0 rgba(58,40,56,0.24));">
        <polygon points="24,30 29,12 44,25" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="86,30 81,12 66,25" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="15" y="22" width="80" height="62" rx="22" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.8"/>
        <rect x="29" y="27" width="32" height="5" rx="2.5" fill="rgba(255,255,255,0.75)"/>
        <rect x="36" y="48" width="38" height="31" rx="12" fill="${PIXEL_INK}"/>
        <rect x="33" y="73" width="44" height="8" rx="4" fill="#FFFFFF" stroke="${PIXEL_INK}" stroke-width="2"/>
      </svg>
    </div>
  `;
}

// ===== 5. 화분 · 조명 (Pixepal 픽셀 화분 & 램프) =====
function renderPlantDecor(item) {
  if (!item || item.id === 'plant_none') return '';
  const c = item.previewColor || '#CBE8CE';
  const id = item.id;
  const isLamp = /lamp|fairy|mushroom|projector|neoncat|candle|stained|lantern|chandelier|firefly|sungarland/.test(id);

  if (isLamp) {
    return `
      <div style="position:absolute;left:86%;top:56%;transform:translate(-50%,-50%);width:15%;pointer-events:none;z-index:3;">
        <svg viewBox="0 0 80 135" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 0 rgba(58,40,56,0.22));">
          <rect x="20" y="117" width="40" height="10" rx="4" fill="#B58254" stroke="${PIXEL_INK}" stroke-width="2.4"/>
          <rect x="36" y="48" width="8" height="70" fill="#DFB58C" stroke="${PIXEL_INK}" stroke-width="2.4"/>
          <polygon points="15,50 65,50 56,21 24,21" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.6" stroke-linejoin="round"/>
          <rect x="27" y="25" width="16" height="4" rx="2" fill="#FFFFFF" opacity="0.8"/>
          <rect x="33" y="50" width="14" height="7" rx="3" fill="#FFE680" stroke="${PIXEL_INK}" stroke-width="2"/>
        </svg>
      </div>
    `;
  }

  return `
    <div style="position:absolute;left:86%;top:60%;transform:translate(-50%,-50%);width:15%;pointer-events:none;z-index:3;">
      <svg viewBox="0 0 80 112" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 0 rgba(58,40,56,0.22));">
        <rect x="18" y="34" width="18" height="13" rx="5" transform="rotate(-20 27 40)" fill="#58C472" stroke="${PIXEL_INK}" stroke-width="2.3"/>
        <rect x="44" y="34" width="18" height="13" rx="5" transform="rotate(20 53 40)" fill="#6FD987" stroke="${PIXEL_INK}" stroke-width="2.3"/>
        <rect x="37" y="26" width="6" height="32" fill="#449E5B" stroke="${PIXEL_INK}" stroke-width="2"/>
        <rect x="27" y="11" width="26" height="24" rx="7" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.6"/>
        <rect x="35" y="18" width="10" height="10" rx="3" fill="#FFCA45" stroke="${PIXEL_INK}" stroke-width="1.8"/>
        <polygon points="21,60 59,60 53,101 27,101" fill="#E58A5E" stroke="${PIXEL_INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="17" y="55" width="46" height="9" rx="3.5" fill="#F4A47C" stroke="${PIXEL_INK}" stroke-width="2.4"/>
        <rect x="21" y="57" width="20" height="2.5" fill="#FFD1BA"/>
      </svg>
    </div>
  `;
}

// ===== 6. 원목 협탁 + 작은 소품 (Pixepal 도트 소품) =====
function renderSmallPropDecor(item) {
  if (!item) return '';
  const id = item.id;
  const c = item.previewColor || '#FFE3C2';

  let propGraphic = '';
  if (id === 'prop_yarn' || id === 'prop_knitting') {
    propGraphic = `
      <rect x="24" y="31" width="17" height="17" rx="6" fill="#FF85A1" stroke="${PIXEL_INK}" stroke-width="2.2"/>
      <rect x="39" y="33" width="16" height="15" rx="6" fill="#FFCA45" stroke="${PIXEL_INK}" stroke-width="2.2"/>
      <polygon points="20,44 60,44 55,58 25,58" fill="#DF9E63" stroke="${PIXEL_INK}" stroke-width="2.4" stroke-linejoin="round"/>
    `;
  } else if (id === 'prop_tea' || id === 'prop_coffee' || id === 'prop_cakestand') {
    propGraphic = `
      <rect x="18" y="52" width="44" height="6" rx="3" fill="#FFFDF9" stroke="${PIXEL_INK}" stroke-width="2"/>
      <rect x="25" y="37" width="18" height="16" rx="4" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.2"/>
      <rect x="43" y="41" width="6" height="8" rx="2" fill="none" stroke="${PIXEL_INK}" stroke-width="2.2"/>
      <rect x="47" y="45" width="10" height="8" rx="3" fill="#F2AD5F" stroke="${PIXEL_INK}" stroke-width="2"/>
    `;
  } else if (id === 'prop_books' || id === 'prop_recipebook' || id === 'prop_easel' || id === 'prop_clock') {
    propGraphic = `
      <rect x="21" y="33" width="9" height="24" rx="2" fill="#FF7B93" stroke="${PIXEL_INK}" stroke-width="2"/>
      <rect x="30" y="30" width="9" height="27" rx="2" fill="#FFCA45" stroke="${PIXEL_INK}" stroke-width="2"/>
      <rect x="39" y="34" width="9" height="23" rx="2" fill="#56C794" stroke="${PIXEL_INK}" stroke-width="2"/>
      <rect x="48" y="32" width="9" height="25" rx="2" fill="#69A6F5" stroke="${PIXEL_INK}" stroke-width="2"/>
    `;
  } else if (id === 'prop_musicbox' || id === 'prop_snowglobe' || id === 'prop_crystalball' || id === 'prop_jewelry') {
    propGraphic = `
      <rect x="25" y="48" width="30" height="10" rx="3" fill="#C98E5B" stroke="${PIXEL_INK}" stroke-width="2.2"/>
      <rect x="26" y="24" width="28" height="26" rx="10" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.4"/>
      <rect x="31" y="28" width="8" height="4" rx="1.5" fill="#FFFFFF" opacity="0.85"/>
      <rect x="37" y="34" width="6" height="6" fill="#FFE066" stroke="${PIXEL_INK}" stroke-width="1.5"/>
    `;
  } else {
    propGraphic = `
      <polygon points="27,34 30,24 37,32" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <polygon points="53,34 50,24 43,32" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="25" y="31" width="30" height="26" rx="9" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.4"/>
      <rect x="33" y="40" width="4" height="4" fill="${PIXEL_INK}"/>
      <rect x="43" y="40" width="4" height="4" fill="${PIXEL_INK}"/>
      <rect x="37" y="45" width="6" height="4" rx="1.5" fill="#FF85A1"/>
    `;
  }

  return `
    <div style="position:absolute;left:72%;top:66%;transform:translate(-50%,-50%);width:17%;pointer-events:none;z-index:3;">
      <svg viewBox="0 0 80 96" style="width:100%;height:auto;display:block;filter:drop-shadow(0 3px 0 rgba(58,40,56,0.22));">
        <rect x="19" y="62" width="7" height="26" rx="2" fill="#B58254" stroke="${PIXEL_INK}" stroke-width="2.2"/>
        <rect x="54" y="62" width="7" height="26" rx="2" fill="#B58254" stroke="${PIXEL_INK}" stroke-width="2.2"/>
        <rect x="9" y="55" width="62" height="11" rx="4.5" fill="#E6BE94" stroke="${PIXEL_INK}" stroke-width="2.4"/>
        <rect x="13" y="57" width="54" height="2.5" fill="#FFF4E4"/>
        ${propGraphic}
      </svg>
    </div>
  `;
}

// ===== 7. 1층 중앙 마법 가마솥 (Pixepal 아케이드 가마솥) =====
function renderKitchenCauldronArt() {
  return `
    <div style="position:absolute;left:50%;top:57%;transform:translate(-50%,-50%);width:22%;pointer-events:none;z-index:3;">
      <svg viewBox="0 0 110 92" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 0 rgba(58,40,56,0.26));">
        <rect x="30" y="70" width="9" height="13" rx="3" fill="#4A3D52" stroke="${PIXEL_INK}" stroke-width="2.2"/>
        <rect x="71" y="70" width="9" height="13" rx="3" fill="#4A3D52" stroke="${PIXEL_INK}" stroke-width="2.2"/>
        <rect x="21" y="38" width="68" height="39" rx="17" fill="#5D5068" stroke="${PIXEL_INK}" stroke-width="2.8"/>
        <rect x="28" y="48" width="10" height="5" rx="2" fill="#8A7B96"/>
        <line x1="68" y1="38" x2="84" y2="17" stroke="#D99B63" stroke-width="5" stroke-linecap="round"/>
        <line x1="68" y1="38" x2="84" y2="17" stroke="${PIXEL_INK}" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="18" y="33" width="74" height="12" rx="5" fill="#736480" stroke="${PIXEL_INK}" stroke-width="2.6"/>
        <rect x="24" y="36" width="62" height="6" rx="3" fill="#FFCA45"/>
        <rect x="34" y="35" width="7" height="5" rx="2" fill="#FFF5C2"/>
        <rect x="56" y="34" width="9" height="6" rx="2.5" fill="#FFF5C2"/>
      </svg>
    </div>
  `;
}

// 인테리어 상점 카드 스와치용 Pixepal 가구 미니 배지 (126종 모든 가구를 픽셀-블록 아이콘으로 표현!)
export function renderFurniturePixelBadge(item) {
  if (!item) return '';
  const c = item.previewColor || '#FFE4DC';
  const cat = item.category;
  const id = item.id || '';

  if (cat === 'wallpaper') {
    return `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <rect x="5" y="4" width="38" height="32" rx="6" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.6"/>
        <rect x="8" y="7" width="32" height="4" rx="1.5" fill="rgba(255,255,255,0.65)"/>
        <rect x="13" y="14" width="5" height="5" rx="1" fill="#FFFFFF" opacity="0.9"/>
        <rect x="29" y="16" width="5" height="5" rx="1" fill="#FFCA45"/>
        <rect x="21" y="21" width="5" height="5" rx="1" fill="#FFFFFF" opacity="0.9"/>
        <rect x="6" y="28" width="36" height="7" rx="2" fill="#DFB58C" stroke="${PIXEL_INK}" stroke-width="2"/>
      </svg>
    `;
  }

  if (cat === 'window') {
    return `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <rect x="8" y="5" width="32" height="29" rx="4" fill="#7EC8F8" stroke="${PIXEL_INK}" stroke-width="2.6"/>
        <rect x="28" y="9" width="7" height="7" rx="1.5" fill="#FFE066"/>
        <rect x="22.5" y="5" width="3" height="29" fill="#C99666" stroke="${PIXEL_INK}" stroke-width="1.4"/>
        <rect x="8" y="18.5" width="32" height="3" fill="#C99666" stroke="${PIXEL_INK}" stroke-width="1.4"/>
        ${id !== 'win_basic' ? `
          <polygon points="8,5 17,5 14,34 8,34" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2"/>
          <polygon points="40,5 31,5 34,34 40,34" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2"/>
        ` : ''}
        <rect x="6" y="32" width="36" height="5" rx="2" fill="#DFB58C" stroke="${PIXEL_INK}" stroke-width="2.2"/>
      </svg>
    `;
  }

  if (cat === 'cattower') {
    const isTall = /wood|cloud|sakura|macaron|observatory|hammock|castle|palace|crystal/.test(id);
    return isTall ? `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <rect x="8" y="32" width="32" height="5" rx="2" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.2"/>
        <rect x="14" y="18" width="5" height="15" fill="#DFB58C" stroke="${PIXEL_INK}" stroke-width="2"/>
        <rect x="29" y="11" width="5" height="22" fill="#DFB58C" stroke="${PIXEL_INK}" stroke-width="2"/>
        <rect x="9" y="16" width="16" height="5" rx="2" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.2"/>
        <rect x="22" y="7" width="18" height="6" rx="2.5" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.2"/>
      </svg>
    ` : `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <polygon points="13,14 15,6 22,12" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="35,14 33,6 26,12" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="10" y="11" width="28" height="25" rx="9" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.5"/>
        <rect x="18" y="21" width="12" height="14" rx="5" fill="${PIXEL_INK}"/>
      </svg>
    `;
  }

  if (cat === 'rug') {
    return `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <rect x="5" y="13" width="38" height="18" rx="9" fill="rgba(58,40,56,0.2)"/>
        <rect x="5" y="11" width="38" height="18" rx="9" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.5"/>
        <rect x="12" y="16" width="24" height="8" rx="4" fill="rgba(255,255,255,0.65)"/>
      </svg>
    `;
  }

  if (cat === 'plant') {
    const isLamp = /lamp|fairy|mushroom|projector|neoncat|candle|stained|lantern|chandelier|firefly|sungarland/.test(id);
    return isLamp ? `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <rect x="16" y="33" width="16" height="4" rx="2" fill="#B58254" stroke="${PIXEL_INK}" stroke-width="2"/>
        <rect x="22" y="18" width="4" height="16" fill="#DFB58C" stroke="${PIXEL_INK}" stroke-width="2"/>
        <polygon points="12,19 36,19 31,6 17,6" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.4" stroke-linejoin="round"/>
        <rect x="20" y="19" width="8" height="4" rx="1.5" fill="#FFE066" stroke="${PIXEL_INK}" stroke-width="1.6"/>
      </svg>
    ` : `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <rect x="14" y="14" width="9" height="6" rx="2.5" fill="#58C472" stroke="${PIXEL_INK}" stroke-width="2"/>
        <rect x="25" y="14" width="9" height="6" rx="2.5" fill="#6FD987" stroke="${PIXEL_INK}" stroke-width="2"/>
        <rect x="18" y="5" width="12" height="11" rx="4" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.3"/>
        <polygon points="15,21 33,21 30,36 18,36" fill="#E58A5E" stroke="${PIXEL_INK}" stroke-width="2.3" stroke-linejoin="round"/>
      </svg>
    `;
  }

  // prop (작은 소품)
  return `
    <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
      <rect x="8" y="27" width="32" height="6" rx="2.5" fill="#DFB58C" stroke="${PIXEL_INK}" stroke-width="2.2"/>
      <rect x="14" y="10" width="20" height="17" rx="6" fill="${c}" stroke="${PIXEL_INK}" stroke-width="2.4"/>
      <rect x="18" y="13" width="7" height="3" rx="1" fill="#FFFFFF" opacity="0.85"/>
      <rect x="22" y="18" width="5" height="5" rx="1.5" fill="#FFCA45" stroke="${PIXEL_INK}" stroke-width="1.5"/>
    </svg>
  `;
}

// 해당 층의 배치 가구만 읽어 렌더링
function renderEquippedDecorProps(equipped = {}, floorId, period) {
  const wallItem = FURNITURE.find(f => f.id === equipped.wallpaper);
  const winItem = FURNITURE.find(f => f.id === equipped.window);
  const towerItem = FURNITURE.find(f => f.id === equipped.cattower);
  const rugItem = FURNITURE.find(f => f.id === equipped.rug);
  const plantItem = FURNITURE.find(f => f.id === equipped.plant);
  const propItem = FURNITURE.find(f => f.id === equipped.prop);

  let html = '';
  html += renderWallpaperLayer(wallItem, floorId);
  html += renderWindowSection(winItem, period, floorId);
  html += renderRugDecor(rugItem);
  html += renderCatTowerDecor(towerItem);
  html += renderPlantDecor(plantItem);
  html += renderSmallPropDecor(propItem);

  if (floorId === 'kitchen') {
    html += renderKitchenCauldronArt();
  }

  if (plantItem?.visual === 'lights' || winItem?.visual === 'stars') {
    html += `
      <div class="fairy-lights-layer" style="pointer-events:none;z-index:4;">
        <span class="fl-dot" style="left:16%;top:16%"></span>
        <span class="fl-dot delay" style="left:33%;top:20%"></span>
        <span class="fl-dot" style="left:67%;top:20%"></span>
        <span class="fl-dot delay" style="left:84%;top:16%"></span>
      </div>
    `;
  }

  const hasHiddenEquipped = Object.values(equipped).some(id => id && id.startsWith('hidden_'));
  if (hasHiddenEquipped) {
    html += `<div class="room-legendary-aurora" aria-hidden="true" style="pointer-events:none;z-index:4;"></div>`;
  }

  return html;
}

export function renderRoomSVG(state, happyCatIds = new Set(), floorId = 'kitchen') {
  const period = getTimePeriod(state.settings.timeOverride);
  const unlockedFloors = state.unlockedFloors || ['kitchen'];
  const floorEquipped = getEquippedForFloor(state, floorId);

  const catsToDraw = state.ownedCats
    .map(id => CATS.find(c => c.id === id))
    .filter(Boolean)
    .filter(cat => {
      if (floorId === 'kitchen') {
        return cat.floor === 'kitchen' || !unlockedFloors.includes(cat.floor);
      }
      return cat.floor === floorId;
    });

  const spots = FLOOR_SPOTS[floorId] || FLOOR_SPOTS.kitchen;

  const catsHtml = catsToDraw.map((cat, idx) => {
    const pos = spots[idx % spots.length];
    const isHappy = happyCatIds.has(cat.id);
    const isSleep = period === 'night' && !isHappy && idx % 2 === 1;
    const costume = (state.catCostumes && state.catCostumes[cat.id]) || 'none';
    const scaleBaby = cat.id === 'peach' ? 0.86 : 1;
    const dispName = getCatDisplayName(cat, state);
    const care = getCatCareStatus(cat.id, state);
    const motionState = isHappy ? 'jump' : (isSleep ? 'sleep' : 'idle');

    return `
      <div class="room-cat-actor cat-interactive state-${motionState} ${isHappy ? 'is-happy' : ''} ${isSleep ? 'is-sleep' : ''}"
           data-cat-id="${cat.id}"
           style="left:${pos.left}%; top:${pos.top}%; width:${pos.size * scaleBaby}%; z-index:${Math.round(pos.top)};"
           title="${dispName} 쓰다듬기">
        <div class="room-cat-shadow"></div>
        <div class="room-cat-body">
          <div class="room-cat-flip">
            ${render3DCatActorInner(cat.id, dispName, costume)}
          </div>
        </div>
        <div class="cat-emote-pop">${isHappy ? '💕' : (!isHappy && care.cls === 'hungry' ? '🐟' : (isSleep ? 'zZ' : ''))}</div>
        <span class="room-cat-nametag">${dispName}</span>
      </div>
    `;
  }).join('');

  const cauldronHotspot = floorId === 'kitchen' ? `
    <button type="button" class="cauldron-hotspot" data-action="goto-tab" data-tab="merge" aria-label="마법 가마솥 열기 (머지 요리)">
      <span class="cauldron-spark s1">✦</span>
      <span class="cauldron-spark s2">✨</span>
      <span class="cauldron-spark s3">✦</span>
      <span class="cauldron-label">마법요리</span>
    </button>
    <button type="button" class="secret-easter-egg" data-action="trigger-secret-cat" title="반짝이는 무언가가 숨어있어요!" aria-label="비밀 반짝이">
      <span>✦</span>
    </button>
  ` : '';

  return `
    <div class="anime-room-stage period-${period}" id="roomSvg">
      ${renderEquippedDecorProps(floorEquipped, floorId, period)}
      <div class="room-atmosphere-layer period-${period}"></div>
      <div class="sunmotes-layer">
        <span class="mote m1"></span>
        <span class="mote m2"></span>
        <span class="mote m3"></span>
        <span class="mote m4"></span>
      </div>
      ${cauldronHotspot}
      <div class="room-cats-layer">
        ${catsHtml}
      </div>
    </div>
  `;
}
