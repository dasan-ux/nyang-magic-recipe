// 냥이네 마법의 레시피 - 커스텀 인테리어 3층 셰어하우스 씬 렌더러 (126종 가구 풀 반영)

import { CATS, FURNITURE, getCatDisplayName, getCatCareStatus } from '../data.js';
import { getCatImgPath, renderCostumeOverlay } from './cats.js';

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

// 초기 기본 고양이 바닥 좌표 (% 좌표)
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

// ===== 1. 벽지 · 테마 전체 벽면 렌더링 =====
function renderWallpaperLayer(wallItem, floorId) {
  const id = wallItem?.id || 'wall_cream';
  const base = wallItem?.previewColor || '#FFF3E4';

  let patternSvg = '';
  if (id === 'wall_peach' || id === 'wall_sakura' || id === 'wall_rose') {
    patternSvg = `
      <defs>
        <pattern id="wpPat" width="44" height="44" patternUnits="userSpaceOnUse">
          <circle cx="12" cy="14" r="3" fill="#FFFFFF" opacity="0.55"/>
          <circle cx="16" cy="14" r="3" fill="#FFFFFF" opacity="0.55"/>
          <circle cx="14" cy="11" r="3" fill="#FFFFFF" opacity="0.55"/>
          <circle cx="14" cy="17" r="3" fill="#FFFFFF" opacity="0.55"/>
          <circle cx="14" cy="14" r="1.8" fill="#FFD166" opacity="0.85"/>
          <circle cx="34" cy="34" r="2.2" fill="rgba(255,255,255,0.45)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat)"/>
    `;
  } else if (id === 'wall_mint' || id === 'wall_vanilla' || id === 'wall_milktea') {
    patternSvg = `
      <defs>
        <pattern id="wpPat" width="28" height="28" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="14" height="28" fill="rgba(255,255,255,0.28)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat)"/>
    `;
  } else if (id === 'wall_strawberry' || id === 'wall_pistachio' || id === 'wall_coral') {
    patternSvg = `
      <defs>
        <pattern id="wpPat" width="32" height="32" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="16" height="32" fill="rgba(255,255,255,0.25)"/>
          <rect x="0" y="0" width="32" height="16" fill="rgba(255,255,255,0.25)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat)"/>
    `;
  } else if (id === 'wall_lavender' || id === 'wall_midnight' || id === 'wall_champagne' || id.includes('aurora')) {
    patternSvg = `
      <defs>
        <pattern id="wpPat" width="56" height="56" patternUnits="userSpaceOnUse">
          <polygon points="16,8 18,13 23,14 19,17 20,22 16,19 12,22 13,17 9,14 14,13" fill="#FFF2A6" opacity="0.7"/>
          <circle cx="42" cy="38" r="2" fill="#FFFFFF" opacity="0.65"/>
          <circle cx="10" cy="44" r="1.5" fill="#FFF2A6" opacity="0.6"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat)"/>
    `;
  } else if (id === 'wall_wood' || id === 'wall_forest') {
    patternSvg = `
      <defs>
        <pattern id="wpPat" width="60" height="24" patternUnits="userSpaceOnUse">
          <line x1="0" y1="23" x2="60" y2="23" stroke="rgba(120,82,48,0.14)" stroke-width="1.5"/>
          <line x1="30" y1="0" x2="30" y2="24" stroke="rgba(120,82,48,0.08)" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat)"/>
    `;
  } else if (id === 'wall_castle') {
    patternSvg = `
      <defs>
        <pattern id="wpPat" width="48" height="28" patternUnits="userSpaceOnUse">
          <rect x="2" y="2" width="20" height="10" rx="2" fill="rgba(255,255,255,0.24)"/>
          <rect x="26" y="2" width="20" height="10" rx="2" fill="rgba(255,255,255,0.16)"/>
          <rect x="14" y="16" width="20" height="10" rx="2" fill="rgba(255,255,255,0.22)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat)"/>
    `;
  } else if (id === 'wall_snow') {
    patternSvg = `
      <defs>
        <pattern id="wpPat" width="48" height="48" patternUnits="userSpaceOnUse">
          <circle cx="14" cy="14" r="2.6" fill="#FFFFFF" opacity="0.8"/>
          <circle cx="36" cy="30" r="2" fill="#FFFFFF" opacity="0.65"/>
          <circle cx="24" cy="42" r="1.5" fill="#FFFFFF" opacity="0.7"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat)"/>
    `;
  } else {
    patternSvg = `
      <defs>
        <pattern id="wpPat" width="36" height="36" patternUnits="userSpaceOnUse">
          <circle cx="18" cy="18" r="1.8" fill="rgba(255,255,255,0.5)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat)"/>
    `;
  }

  // 층별 바닥 색감 & 몰딩
  const floorPalette = floorId === 'terrace'
    ? { top: '#E9C89E', bot: '#D6AE7E', rail: '#C59A68', wainscot: 'rgba(255,252,246,0.52)' }
    : floorId === 'study'
      ? { top: '#DFB68C', bot: '#C7986A', rail: '#A8784C', wainscot: 'rgba(245,232,216,0.55)' }
      : { top: '#E8C49A', bot: '#D2A676', rail: '#B58556', wainscot: 'rgba(255,250,242,0.52)' };

  const atticBeams = floorId === 'study' ? `
    <svg viewBox="0 0 360 220" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">
      <polygon points="0,0 78,0 0,68" fill="#B58458" opacity="0.85"/>
      <polygon points="360,0 282,0 360,68" fill="#B58458" opacity="0.85"/>
      <rect x="0" y="0" width="360" height="9" fill="#9E6E44"/>
    </svg>
  ` : '';

  const terraceRail = floorId === 'terrace' ? `
    <div style="position:absolute;left:0;right:0;top:52%;height:13%;pointer-events:none;">
      <svg viewBox="0 0 360 44" preserveAspectRatio="none" style="width:100%;height:100%;display:block;">
        <rect x="0" y="4" width="360" height="5" fill="#FFFDF9" stroke="#C8B49E" stroke-width="1"/>
        <rect x="0" y="36" width="360" height="6" fill="#E8D8C5"/>
        ${Array.from({ length: 18 }, (_, i) => `<rect x="${10 + i * 20}" y="9" width="4" height="27" fill="#FFFDF9" stroke="#D5C4B0" stroke-width="0.8"/>`).join('')}
      </svg>
    </div>
  ` : '';

  return `
    <div class="custom-room-shell" style="position:absolute;inset:0;pointer-events:none;z-index:1;">
      <!-- 상단 벽면 -->
      <div style="position:absolute;left:0;right:0;top:0;height:65%;background:linear-gradient(180deg, ${base} 0%, #FFFDF9 135%);">
        <svg width="100%" height="100%" style="display:block;">${patternSvg}</svg>
        <!-- 허리벽 웨인스코팅 패널 -->
        <div style="position:absolute;left:0;right:0;bottom:0;height:24%;background:${floorPalette.wainscot};border-top:2.5px solid rgba(165,130,98,0.34);"></div>
        ${atticBeams}
        ${terraceRail}
      </div>

      <!-- 걸레받이 몰딩 경계선 -->
      <div style="position:absolute;left:0;right:0;top:64.5%;height:2%;background:${floorPalette.rail};box-shadow:0 2px 4px rgba(70,45,25,0.14);"></div>

      <!-- 하단 원목 마루 바닥 -->
      <div style="position:absolute;left:0;right:0;top:66%;bottom:0;background:linear-gradient(180deg, ${floorPalette.top} 0%, ${floorPalette.bot} 100%);">
        <svg viewBox="0 0 360 120" preserveAspectRatio="none" style="width:100%;height:100%;display:block;opacity:0.32;">
          <line x1="0" y1="24" x2="360" y2="24" stroke="#8C5A30" stroke-width="1.2"/>
          <line x1="0" y1="52" x2="360" y2="52" stroke="#8C5A30" stroke-width="1.3"/>
          <line x1="0" y1="84" x2="360" y2="84" stroke="#8C5A30" stroke-width="1.4"/>
          <line x1="90" y1="0" x2="62" y2="120" stroke="#8C5A30" stroke-width="1"/>
          <line x1="180" y1="0" x2="180" y2="120" stroke="#8C5A30" stroke-width="1"/>
          <line x1="270" y1="0" x2="298" y2="120" stroke="#8C5A30" stroke-width="1"/>
        </svg>
      </div>
    </div>
  `;
}

// ===== 2. 창문 · 커튼 (시간대별 하늘 창밖 뷰 + 커튼 스타일) =====
function renderWindowSection(winItem, period) {
  const id = winItem?.id || 'win_basic';
  const c = winItem?.previewColor || '#FFD6E0';
  const v = winItem?.visual || '';

  const skyGrad = period === 'night'
    ? ['#34467A', '#5E72B5']
    : period === 'sunset'
      ? ['#FF9E7D', '#FFE0A3']
      : period === 'morning'
        ? ['#9AD4FF', '#E6F6FF']
        : ['#8CCBFF', '#DCF2FF'];

  const skyDetails = period === 'night'
    ? `<circle cx="118" cy="30" r="8" fill="#FFF3B0"/><circle cx="121" cy="28" r="6.5" fill="${skyGrad[0]}"/><circle cx="52" cy="24" r="1.8" fill="#FFF"/><circle cx="82" cy="40" r="1.5" fill="#FFF"/><circle cx="102" cy="18" r="1.5" fill="#FFF"/>`
    : `<circle cx="116" cy="26" r="9" fill="#FFF3A6" opacity="0.9"/><path d="M36 44c0-5 4-9 9-9 1 0 2 .2 3 .6a10 10 0 0 1 18 1.4 6 6 0 0 1-1 11H40a4 4 0 0 1-4-4z" fill="#FFFFFF" opacity="0.85"/>`;

  const isArch = id === 'win_arch' || id === 'win_canopy' || id === 'hidden_furn_moon_window';
  const windowClip = isArch
    ? `<path d="M26 96V46a54 42 0 0 1 108 0v50z" fill="url(#winSky)"/>`
    : `<rect x="26" y="12" width="108" height="84" rx="6" fill="url(#winSky)"/>`;

  const windowMullions = isArch
    ? `<path d="M26 96V46a54 42 0 0 1 108 0v50z" fill="none" stroke="#B8865B" stroke-width="5"/><line x1="80" y1="6" x2="80" y2="96" stroke="#B8865B" stroke-width="3.2"/><line x1="26" y1="54" x2="134" y2="54" stroke="#B8865B" stroke-width="3.2"/>`
    : `<rect x="26" y="12" width="108" height="84" rx="6" fill="none" stroke="#B8865B" stroke-width="5"/><line x1="80" y1="12" x2="80" y2="96" stroke="#B8865B" stroke-width="3.2"/><line x1="26" y1="54" x2="134" y2="54" stroke="#B8865B" stroke-width="3.2"/>`;

  let extraWindowArt = '';
  if (id === 'win_stained') {
    extraWindowArt = `
      <polygon points="80,14 48,54 80,54" fill="rgba(255,158,185,0.42)"/>
      <polygon points="80,14 112,54 80,54" fill="rgba(158,224,255,0.42)"/>
      <polygon points="80,94 48,54 80,54" fill="rgba(255,228,140,0.42)"/>
      <polygon points="80,94 112,54 80,54" fill="rgba(182,238,198,0.42)"/>
    `;
  } else if (id === 'win_blind') {
    extraWindowArt = Array.from({ length: 7 }, (_, i) =>
      `<rect x="28" y="${15 + i * 7}" width="104" height="4" rx="1.5" fill="#EBD0AE" stroke="#B8865B" stroke-width="0.7"/>`
    ).join('');
  } else if (id === 'win_dreamcatcher') {
    extraWindowArt = `
      <line x1="80" y1="12" x2="80" y2="28" stroke="#9C7A54" stroke-width="1.5"/>
      <circle cx="80" cy="40" r="12" fill="none" stroke="#F7E6C4" stroke-width="2"/>
      <circle cx="80" cy="40" r="6" fill="none" stroke="#E5DEFA" stroke-width="1.2"/>
      <path d="M72 52l-3 14M80 52v17M88 52l3 14" stroke="#FFF4D8" stroke-width="2" stroke-linecap="round"/>
    `;
  } else if (id === 'win_raindrop') {
    extraWindowArt = `
      <circle cx="46" cy="32" r="2.2" fill="rgba(255,255,255,0.75)"/>
      <circle cx="62" cy="68" r="2.5" fill="rgba(255,255,255,0.75)"/>
      <circle cx="104" cy="44" r="2.2" fill="rgba(255,255,255,0.75)"/>
      <circle cx="115" cy="76" r="2.6" fill="rgba(255,255,255,0.75)"/>
    `;
  }

  let curtainsSvg = '';
  if (id !== 'win_basic' && id !== 'win_blind') {
    const valance = v === 'vine'
      ? `<path d="M16 12Q80 28 144 12" fill="none" stroke="#5CA86C" stroke-width="4" stroke-linecap="round"/>
         <circle cx="44" cy="17" r="4.5" fill="${c}"/><circle cx="80" cy="20" r="5.5" fill="${c}"/><circle cx="116" cy="17" r="4.5" fill="${c}"/>`
      : v === 'stars'
        ? `<path d="M16 10Q80 25 144 10" fill="none" stroke="#FFE07D" stroke-width="2" stroke-dasharray="3 3"/>
           <circle cx="52" cy="16" r="3" fill="#FFE680"/><circle cx="80" cy="18" r="4" fill="#FFE680"/><circle cx="108" cy="16" r="3" fill="#FFE680"/>`
        : `<path d="M16 10Q48 24 80 12Q112 24 144 10v8Q112 30 80 18Q48 30 16 18z" fill="${c}" stroke="rgba(130,95,75,0.38)" stroke-width="1.2"/>`;

    curtainsSvg = `
      <rect x="12" y="7" width="136" height="5" rx="2.5" fill="#9E6E44"/>
      <circle cx="11" cy="9.5" r="3.5" fill="#C99666"/>
      <circle cx="149" cy="9.5" r="3.5" fill="#C99666"/>
      <path d="M16 11h26c-2 30-8 54-16 86H13c2-30 3-58 3-86z" fill="${c}" stroke="rgba(130,95,75,0.4)" stroke-width="1.4"/>
      <path d="M144 11h-26c2 30 8 54 16 86h13c-2-30-3-58-3-86z" fill="${c}" stroke="rgba(130,95,75,0.4)" stroke-width="1.4"/>
      <circle cx="24" cy="60" r="3.5" fill="#FFF5D6" stroke="#B8865B" stroke-width="1"/>
      <circle cx="136" cy="60" r="3.5" fill="#FFF5D6" stroke="#B8865B" stroke-width="1"/>
      ${valance}
    `;
  }

  return `
    <div style="position:absolute;left:50%;top:31%;transform:translate(-50%,-50%);width:45%;pointer-events:none;z-index:2;">
      <svg viewBox="0 0 160 106" style="width:100%;height:auto;display:block;filter:drop-shadow(0 3px 6px rgba(70,45,25,0.12));">
        <defs>
          <linearGradient id="winSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${skyGrad[0]}"/>
            <stop offset="100%" stop-color="${skyGrad[1]}"/>
          </linearGradient>
        </defs>
        ${windowClip}
        ${skyDetails}
        ${extraWindowArt}
        ${windowMullions}
        <rect x="20" y="94" width="120" height="7" rx="3" fill="#C99666" stroke="#8C5D34" stroke-width="1.4"/>
        ${curtainsSvg}
      </svg>
    </div>
  `;
}

// ===== 3. 러그 · 쿠션 =====
function renderRugDecor(item) {
  if (!item || item.id === 'rug_none') return '';
  const c = item.previewColor || '#FFE4EC';
  const id = item.id;

  let centerMotif = `<ellipse cx="100" cy="40" rx="58" ry="18" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="2" stroke-dasharray="5 4"/>`;
  if (id.includes('paw')) {
    centerMotif = `
      <ellipse cx="100" cy="43" rx="14" ry="10" fill="#FF9EB5" opacity="0.78"/>
      <circle cx="83" cy="34" r="5" fill="#FF9EB5" opacity="0.78"/>
      <circle cx="94" cy="29" r="5" fill="#FF9EB5" opacity="0.78"/>
      <circle cx="106" cy="29" r="5" fill="#FF9EB5" opacity="0.78"/>
      <circle cx="117" cy="34" r="5" fill="#FF9EB5" opacity="0.78"/>
    `;
  } else if (id.includes('flower') || id.includes('sunflower') || id.includes('sakura')) {
    centerMotif = `
      <circle cx="100" cy="40" r="15" fill="rgba(255,255,255,0.68)"/>
      <circle cx="100" cy="40" r="7.5" fill="#FFD166"/>
    `;
  } else if (id.includes('rainbow') || id.includes('cloud')) {
    centerMotif = `
      <path d="M52 48a48 21 0 0 1 96 0" fill="none" stroke="#FF9EB5" stroke-width="4.5" opacity="0.75"/>
      <path d="M61 48a39 17 0 0 1 78 0" fill="none" stroke="#FFE07D" stroke-width="4.5" opacity="0.75"/>
      <path d="M70 48a30 13 0 0 1 60 0" fill="none" stroke="#9EE0FF" stroke-width="4.5" opacity="0.75"/>
    `;
  } else if (id.includes('zodiac') || id.includes('moonlace')) {
    centerMotif = `
      <polygon points="100,25 104,35 115,36 107,42 110,52 100,46 90,52 93,42 85,36 96,35" fill="#FFE38A" opacity="0.88"/>
    `;
  } else if (id.includes('picnic') || id.includes('quilt')) {
    centerMotif = `
      <line x1="40" y1="40" x2="160" y2="40" stroke="rgba(255,255,255,0.65)" stroke-width="3"/>
      <line x1="100" y1="16" x2="100" y2="64" stroke="rgba(255,255,255,0.65)" stroke-width="3"/>
    `;
  }

  return `
    <div style="position:absolute;left:50%;top:81%;transform:translate(-50%,-50%);width:62%;pointer-events:none;z-index:3;">
      <svg viewBox="0 0 200 80" style="width:100%;height:auto;display:block;filter:drop-shadow(0 2px 5px rgba(70,45,30,0.14));">
        <ellipse cx="100" cy="42" rx="92" ry="31" fill="rgba(90,65,45,0.12)"/>
        <ellipse cx="100" cy="40" rx="90" ry="30" fill="${c}" stroke="rgba(155,115,85,0.48)" stroke-width="2.2"/>
        <ellipse cx="100" cy="40" rx="81" ry="26" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="1.6" stroke-dasharray="4 3"/>
        ${centerMotif}
      </svg>
    </div>
  `;
}

// ===== 4. 캣타워 · 숨숨집 =====
function renderCatTowerDecor(item) {
  if (!item) return '';
  const c = item.previewColor || '#E6C29F';
  const id = item.id;

  if (id === 'tower_box') {
    return `
      <div style="position:absolute;left:15%;top:62%;transform:translate(-50%,-50%);width:20%;pointer-events:none;z-index:3;">
        <svg viewBox="0 0 100 90" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 6px rgba(60,40,25,0.18));">
          <rect x="16" y="34" width="68" height="44" rx="5" fill="#DFB58C" stroke="#8C5D34" stroke-width="2.2"/>
          <polygon points="16,34 8,22 48,22 50,34" fill="#EBC7A2" stroke="#8C5D34" stroke-width="2"/>
          <polygon points="84,34 92,22 52,22 50,34" fill="#EBC7A2" stroke="#8C5D34" stroke-width="2"/>
          <path d="M36 78V54a14 14 0 0 1 28 0v24z" fill="#6E4728"/>
        </svg>
      </div>
    `;
  }

  const isTallTower = /wood|cloud|sakura|macaron|observatory|hammock|castle|palace|crystal/.test(id);
  if (isTallTower) {
    return `
      <div style="position:absolute;left:15%;top:55%;transform:translate(-50%,-50%);width:22%;pointer-events:none;z-index:3;">
        <svg viewBox="0 0 110 145" style="width:100%;height:auto;display:block;filter:drop-shadow(0 5px 8px rgba(60,40,25,0.2));">
          <rect x="12" y="126" width="86" height="12" rx="5" fill="${c}" stroke="#7D5A44" stroke-width="2"/>
          <rect x="28" y="68" width="12" height="59" rx="4" fill="#D9B48F" stroke="#7D5A44" stroke-width="1.8"/>
          <rect x="68" y="38" width="12" height="89" rx="4" fill="#D9B48F" stroke="#7D5A44" stroke-width="1.8"/>
          <rect x="14" y="63" width="46" height="11" rx="5" fill="${c}" stroke="#7D5A44" stroke-width="2"/>
          <rect x="44" y="90" width="48" height="36" rx="10" fill="${c}" stroke="#7D5A44" stroke-width="2"/>
          <circle cx="68" cy="109" r="11" fill="#5E4130"/>
          <ellipse cx="74" cy="34" rx="27" ry="10" fill="${c}" stroke="#7D5A44" stroke-width="2"/>
          <path d="M53 31c2-9 7-9 9 0M85 31c2-9 7-9 9 0" fill="${c}" stroke="#7D5A44" stroke-width="1.8"/>
        </svg>
      </div>
    `;
  }

  return `
    <div style="position:absolute;left:15%;top:61%;transform:translate(-50%,-50%);width:21%;pointer-events:none;z-index:3;">
      <svg viewBox="0 0 110 95" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 7px rgba(60,40,25,0.18));">
        <ellipse cx="55" cy="83" rx="44" ry="8" fill="rgba(60,40,25,0.15)"/>
        <path d="M15 78C15 39 32 21 55 21s40 18 40 57c0 5-5 7-11 7H26c-6 0-11-2-11-7z" fill="${c}" stroke="#7D5A44" stroke-width="2.2"/>
        <path d="M33 24c2-11 9-11 12 0M65 24c3-11 10-11 12 0" fill="${c}" stroke="#7D5A44" stroke-width="2"/>
        <ellipse cx="55" cy="64" rx="18" ry="16" fill="#5A3E2E"/>
        <ellipse cx="55" cy="77" rx="22" ry="6" fill="rgba(255,255,255,0.72)"/>
      </svg>
    </div>
  `;
}

// ===== 5. 화분 · 조명 =====
function renderPlantDecor(item) {
  if (!item || item.id === 'plant_none') return '';
  const c = item.previewColor || '#CBE8CE';
  const id = item.id;
  const isLamp = /lamp|fairy|mushroom|projector|neoncat|candle|stained|lantern|chandelier|firefly|sungarland/.test(id);

  if (isLamp) {
    return `
      <div style="position:absolute;left:86%;top:56%;transform:translate(-50%,-50%);width:15%;pointer-events:none;z-index:3;">
        <svg viewBox="0 0 80 135" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 8px rgba(255,210,100,0.42));">
          <ellipse cx="40" cy="122" rx="19" ry="5.5" fill="#8C6244"/>
          <rect x="37" y="48" width="6" height="74" rx="3" fill="#A67B5B"/>
          <circle cx="40" cy="36" r="25" fill="${c}" opacity="0.5"/>
          <path d="M18 47h44l-8-25H26z" fill="${c}" stroke="#8C6244" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="40" cy="36" r="7.5" fill="#FFF9D8"/>
        </svg>
      </div>
    `;
  }

  return `
    <div style="position:absolute;left:86%;top:60%;transform:translate(-50%,-50%);width:15%;pointer-events:none;z-index:3;">
      <svg viewBox="0 0 80 112" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 6px rgba(60,40,25,0.16));">
        <path d="M40 58c-14-14-24-28-10-36 10-6 10 14 10 36z" fill="#6BBF76" stroke="#3F7D49" stroke-width="1.6"/>
        <path d="M40 58c14-14 24-28 10-36-10-6-10 14-10 36z" fill="#7ED188" stroke="#3F7D49" stroke-width="1.6"/>
        <path d="M40 56V26" stroke="#3F7D49" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="40" cy="23" r="9.5" fill="${c}" stroke="#8C5A44" stroke-width="1.6"/>
        <circle cx="40" cy="23" r="3.8" fill="#FFE066"/>
        <polygon points="21,60 59,60 53,100 27,100" fill="#D98B66" stroke="#8C4E32" stroke-width="2" stroke-linejoin="round"/>
        <rect x="18" y="56" width="44" height="7" rx="3" fill="#E89E7A" stroke="#8C4E32" stroke-width="1.8"/>
      </svg>
    </div>
  `;
}

// ===== 6. 원목 협탁 + 작은 소품 =====
function renderSmallPropDecor(item) {
  if (!item) return '';
  const id = item.id;
  const c = item.previewColor || '#FFE3C2';

  let propGraphic = '';
  if (id === 'prop_yarn' || id === 'prop_knitting') {
    propGraphic = `
      <path d="M22 44h36l-4 14H26z" fill="#D9A36C" stroke="#8C5D34" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="34" cy="40" r="9" fill="#FF9EB5" stroke="#B84B65" stroke-width="1.5"/>
      <circle cx="47" cy="41" r="8" fill="#FFE07D" stroke="#B88324" stroke-width="1.5"/>
      <path d="M27 42q8-6 14 0M41 42q6-5 12 0" stroke="#FFF" stroke-width="1.2" fill="none"/>
    `;
  } else if (id === 'prop_tea' || id === 'prop_coffee' || id === 'prop_cakestand') {
    propGraphic = `
      <ellipse cx="40" cy="55" rx="22" ry="5" fill="#FFFDF9" stroke="#B88E68" stroke-width="1.5"/>
      <path d="M27 41h16v8a8 8 0 0 1-16 0z" fill="${c}" stroke="#8C5D34" stroke-width="1.6"/>
      <path d="M43 43h4a3 3 0 0 1 0 6h-4" fill="none" stroke="#8C5D34" stroke-width="1.6"/>
      <circle cx="51" cy="51" r="5" fill="#F2B880" stroke="#8C5D34" stroke-width="1.4"/>
      <path d="M32 35c0-3 2-4 2-6M38 35c0-3 2-4 2-6" stroke="#B89B84" stroke-width="1.3" fill="none" stroke-linecap="round"/>
    `;
  } else if (id === 'prop_books' || id === 'prop_recipebook' || id === 'prop_easel' || id === 'prop_clock') {
    propGraphic = `
      <rect x="22" y="34" width="9" height="24" rx="2" fill="#FF9EB5" stroke="#8C4B5E" stroke-width="1.5"/>
      <rect x="31" y="31" width="9" height="27" rx="2" fill="#FFE07D" stroke="#9E7422" stroke-width="1.5"/>
      <rect x="40" y="35" width="9" height="23" rx="2" fill="#9EE0C2" stroke="#3D8264" stroke-width="1.5"/>
      <rect x="49" y="33" width="9" height="25" rx="2" fill="#B8D8FF" stroke="#4A6FA5" stroke-width="1.5"/>
    `;
  } else if (id === 'prop_musicbox' || id === 'prop_snowglobe' || id === 'prop_crystalball' || id === 'prop_jewelry') {
    propGraphic = `
      <rect x="27" y="49" width="26" height="9" rx="3" fill="#C99666" stroke="#7D5430" stroke-width="1.6"/>
      <circle cx="40" cy="37" r="13" fill="${c}" stroke="#8C6BB8" stroke-width="1.6"/>
      <polygon points="40,29 42,35 48,36 43,39 45,45 40,41 35,45 37,39 32,36 38,35" fill="#FFF5A6"/>
    `;
  } else if (id === 'prop_piggybank' || id === 'prop_cookiejar' || id === 'prop_diffuser' || id === 'prop_fountain') {
    propGraphic = `
      <ellipse cx="40" cy="45" rx="14" ry="13" fill="${c}" stroke="#8C5D34" stroke-width="1.7"/>
      <polygon points="28,36 31,27 36,34" fill="${c}" stroke="#8C5D34" stroke-width="1.5"/>
      <polygon points="52,36 49,27 44,34" fill="${c}" stroke="#8C5D34" stroke-width="1.5"/>
      <circle cx="36" cy="43" r="1.5" fill="#3B2F26"/><circle cx="44" cy="43" r="1.5" fill="#3B2F26"/>
      <ellipse cx="40" cy="47" rx="4" ry="2.5" fill="#FF9EB5"/>
    `;
  } else {
    propGraphic = `
      <rect x="25" y="42" width="30" height="16" rx="6" fill="${c}" stroke="#8C5D34" stroke-width="1.7"/>
      <circle cx="40" cy="36" r="8" fill="#FFE07D" stroke="#A6741E" stroke-width="1.5"/>
    `;
  }

  return `
    <div style="position:absolute;left:72%;top:66%;transform:translate(-50%,-50%);width:17%;pointer-events:none;z-index:3;">
      <svg viewBox="0 0 80 96" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 6px rgba(60,40,25,0.18));">
        <!-- 협탁 다리 & 상판 -->
        <rect x="20" y="61" width="5" height="27" rx="2" fill="#A67449"/>
        <rect x="55" y="61" width="5" height="27" rx="2" fill="#A67449"/>
        <ellipse cx="40" cy="60" rx="34" ry="8" fill="#DFB58C" stroke="#8C5D34" stroke-width="2"/>
        <!-- 테이블 위 소품 -->
        ${propGraphic}
      </svg>
    </div>
  `;
}

// ===== 7. 1층 중앙 마법 가마솥 일러스트 =====
function renderKitchenCauldronArt() {
  return `
    <div style="position:absolute;left:50%;top:57%;transform:translate(-50%,-50%);width:22%;pointer-events:none;z-index:3;">
      <svg viewBox="0 0 110 92" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 7px rgba(55,35,20,0.22));">
        <ellipse cx="55" cy="82" rx="36" ry="7" fill="rgba(55,35,20,0.18)"/>
        <!-- 가마솥 다리 -->
        <rect x="32" y="70" width="7" height="12" rx="3" fill="#463E4A"/>
        <rect x="71" y="70" width="7" height="12" rx="3" fill="#463E4A"/>
        <!-- 가마솥 본체 -->
        <path d="M22 42c0 22 14 34 33 34s33-12 33-34z" fill="#584E5E" stroke="#332C38" stroke-width="2.2"/>
        <!-- 마법 스프 수면 -->
        <ellipse cx="55" cy="41" rx="31" ry="9" fill="#FF9E7D" stroke="#332C38" stroke-width="2"/>
        <ellipse cx="55" cy="41" rx="24" ry="5.5" fill="#FFD68A"/>
        <!-- 솥 테두리 & 손잡이 -->
        <ellipse cx="55" cy="40" rx="33" ry="8.5" fill="none" stroke="#6E6275" stroke-width="3.5"/>
        <circle cx="20" cy="50" r="5" fill="none" stroke="#463E4A" stroke-width="2.5"/>
        <circle cx="90" cy="50" r="5" fill="none" stroke="#463E4A" stroke-width="2.5"/>
        <!-- 국자 -->
        <line x1="66" y1="40" x2="82" y2="18" stroke="#C99666" stroke-width="3.5" stroke-linecap="round"/>
      </svg>
    </div>
  `;
}

// 배치된 가구에 따라 방 전체를 꾸며주는 레이어
function renderEquippedDecorProps(equipped = {}, floorId, period) {
  const wallItem = FURNITURE.find(f => f.id === equipped.wallpaper);
  const winItem = FURNITURE.find(f => f.id === equipped.window);
  const towerItem = FURNITURE.find(f => f.id === equipped.cattower);
  const rugItem = FURNITURE.find(f => f.id === equipped.rug);
  const plantItem = FURNITURE.find(f => f.id === equipped.plant);
  const propItem = FURNITURE.find(f => f.id === equipped.prop);

  let html = '';
  html += renderWallpaperLayer(wallItem, floorId);
  html += renderWindowSection(winItem, period);
  html += renderRugDecor(rugItem);
  html += renderCatTowerDecor(towerItem);
  html += renderPlantDecor(plantItem);
  html += renderSmallPropDecor(propItem);

  if (floorId === 'kitchen') {
    html += renderKitchenCauldronArt();
  }

  // 조명/화분 또는 창문 별빛 효과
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

  // 히든 전설 가구 착용 시 은은한 오로라 반짝임 추가
  const hasHiddenEquipped = Object.values(equipped).some(id => id && id.startsWith('hidden_'));
  if (hasHiddenEquipped) {
    html += `<div class="room-legendary-aurora" aria-hidden="true" style="pointer-events:none;z-index:4;"></div>`;
  }

  return html;
}

export function renderRoomSVG(state, happyCatIds = new Set(), floorId = 'kitchen') {
  const period = getTimePeriod(state.settings.timeOverride);
  const unlockedFloors = state.unlockedFloors || ['kitchen'];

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
            <img src="${getCatImgPath(cat.id)}" alt="${dispName}" class="room-cat-img" draggable="false" />
            ${renderCostumeOverlay(costume, cat.id)}
          </div>
        </div>
        <div class="cat-emote-pop">${isHappy ? '💕' : (!isHappy && care.cls === 'hungry' ? '🐟' : (isSleep ? 'zZ' : ''))}</div>
        <span class="room-cat-nametag">${dispName}</span>
      </div>
    `;
  }).join('');

  // 1층 부엌 중앙의 마법 가마솥 클릭 핫스팟 + 비밀 이스터에그 반짝이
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
      ${renderEquippedDecorProps(state.equipped, floorId, period)}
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
