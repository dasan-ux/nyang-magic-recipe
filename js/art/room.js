// 냥이네 마법의 레시피 - 수채화 애니메이션 3층 셰어하우스 씬 렌더러 (126종 가구 실시간 반영)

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

const FLOOR_BG = {
  kitchen: './assets/bg/kitchen.jpg',
  study: './assets/bg/study.jpg',
  terrace: './assets/bg/terrace.jpg'
};

// 방 바닥 위 고양이 자리 (% 좌표)
const FLOOR_SPOTS = {
  kitchen: [
    { left: 26, top: 78, size: 27 },
    { left: 74, top: 79, size: 27 },
    { left: 53, top: 86, size: 26 },
    { left: 16, top: 86, size: 25 },
    { left: 86, top: 85, size: 25 },
    { left: 37, top: 84, size: 24 },
    { left: 66, top: 85, size: 24 },
    { left: 49, top: 75, size: 22 }
  ],
  study: [
    { left: 32, top: 79, size: 27 },
    { left: 66, top: 80, size: 27 },
    { left: 50, top: 85, size: 26 }
  ],
  terrace: [
    { left: 38, top: 80, size: 27 },
    { left: 64, top: 81, size: 25 }
  ]
};

// 1) 러그·쿠션 SVG 렌더러
function renderRugDecor(item) {
  if (!item || item.id === 'rug_none') return '';
  const c = item.previewColor || '#FFE4EC';
  const id = item.id;

  let centerMotif = `<ellipse cx="100" cy="40" rx="58" ry="18" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="2" stroke-dasharray="5 4"/>`;
  if (id.includes('paw')) {
    centerMotif = `
      <ellipse cx="100" cy="43" rx="14" ry="10" fill="#FF9EB5" opacity="0.7"/>
      <circle cx="83" cy="34" r="5" fill="#FF9EB5" opacity="0.7"/>
      <circle cx="94" cy="29" r="5" fill="#FF9EB5" opacity="0.7"/>
      <circle cx="106" cy="29" r="5" fill="#FF9EB5" opacity="0.7"/>
      <circle cx="117" cy="34" r="5" fill="#FF9EB5" opacity="0.7"/>
    `;
  } else if (id.includes('flower') || id.includes('sunflower') || id.includes('sakura')) {
    centerMotif = `
      <circle cx="100" cy="40" r="14" fill="rgba(255,255,255,0.55)"/>
      <circle cx="100" cy="40" r="7" fill="#FFD166"/>
    `;
  } else if (id.includes('rainbow') || id.includes('cloud')) {
    centerMotif = `
      <path d="M55 48a45 20 0 0 1 90 0" fill="none" stroke="#FF9EB5" stroke-width="4" opacity="0.65"/>
      <path d="M63 48a37 16 0 0 1 74 0" fill="none" stroke="#FFE07D" stroke-width="4" opacity="0.65"/>
      <path d="M71 48a29 12 0 0 1 58 0" fill="none" stroke="#9EE0FF" stroke-width="4" opacity="0.65"/>
    `;
  } else if (id.includes('zodiac') || id.includes('moonlace')) {
    centerMotif = `
      <polygon points="100,26 104,35 114,36 106,42 109,51 100,46 91,51 94,42 86,36 96,35" fill="#FFE38A" opacity="0.8"/>
    `;
  }

  return `
    <div style="position:absolute;left:50%;top:84%;transform:translate(-50%,-50%);width:56%;pointer-events:none;z-index:1;">
      <svg viewBox="0 0 200 80" style="width:100%;height:auto;display:block;filter:drop-shadow(0 3px 6px rgba(70,45,30,0.16));">
        <ellipse cx="100" cy="42" rx="92" ry="31" fill="rgba(90,65,45,0.14)"/>
        <ellipse cx="100" cy="40" rx="90" ry="30" fill="${c}" stroke="rgba(160,125,95,0.45)" stroke-width="2.2"/>
        <ellipse cx="100" cy="40" rx="80" ry="25" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="1.6" stroke-dasharray="4 3"/>
        ${centerMotif}
      </svg>
    </div>
  `;
}

// 2) 캣타워·숨숨집 SVG 렌더러
function renderCatTowerDecor(item) {
  if (!item) return '';
  const c = item.previewColor || '#E6C29F';
  const id = item.id;

  // 기본 종이상자 집
  if (id === 'tower_box') {
    return `
      <div style="position:absolute;left:13%;top:66%;transform:translate(-50%,-50%);width:18%;pointer-events:none;z-index:1;">
        <svg viewBox="0 0 100 90" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 6px rgba(60,40,25,0.2));">
          <rect x="18" y="34" width="64" height="44" rx="5" fill="#DFB58C" stroke="#8C5D34" stroke-width="2.2"/>
          <polygon points="18,34 10,22 48,22 50,34" fill="#EBC7A2" stroke="#8C5D34" stroke-width="2"/>
          <polygon points="82,34 90,22 52,22 50,34" fill="#EBC7A2" stroke="#8C5D34" stroke-width="2"/>
          <path d="M36 78V55a14 14 0 0 1 28 0v23z" fill="#6E4728"/>
        </svg>
      </div>
    `;
  }

  // 다단 캣타워류 vs 둥근 숨숨집/침대류 구분
  const isTallTower = /wood|cloud|sakura|macaron|observatory|hammock|castle|palace|crystal/.test(id);

  if (isTallTower) {
    return `
      <div style="position:absolute;left:12.5%;top:60%;transform:translate(-50%,-50%);width:20%;pointer-events:none;z-index:1;">
        <svg viewBox="0 0 110 140" style="width:100%;height:auto;display:block;filter:drop-shadow(0 5px 8px rgba(60,40,25,0.22));">
          <rect x="14" y="122" width="82" height="11" rx="5" fill="${c}" stroke="#7D5A44" stroke-width="2"/>
          <rect x="30" y="68" width="11" height="55" rx="4" fill="#D9B48F" stroke="#7D5A44" stroke-width="1.8"/>
          <rect x="68" y="38" width="11" height="85" rx="4" fill="#D9B48F" stroke="#7D5A44" stroke-width="1.8"/>
          <rect x="16" y="64" width="44" height="10" rx="5" fill="${c}" stroke="#7D5A44" stroke-width="2"/>
          <rect x="44" y="88" width="46" height="34" rx="10" fill="${c}" stroke="#7D5A44" stroke-width="2"/>
          <circle cx="67" cy="106" r="10" fill="#5E4130"/>
          <ellipse cx="73" cy="34" rx="26" ry="9" fill="${c}" stroke="#7D5A44" stroke-width="2"/>
          <path d="M53 31c2-8 7-8 9 0M83 31c2-8 7-8 9 0" fill="${c}" stroke="#7D5A44" stroke-width="1.8"/>
        </svg>
      </div>
    `;
  }

  // 아늑한 돔형/쿠션형 숨숨집
  return `
    <div style="position:absolute;left:13%;top:65%;transform:translate(-50%,-50%);width:19%;pointer-events:none;z-index:1;">
      <svg viewBox="0 0 110 95" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 7px rgba(60,40,25,0.2));">
        <ellipse cx="55" cy="83" rx="44" ry="8" fill="rgba(60,40,25,0.16)"/>
        <path d="M16 78C16 40 32 22 55 22s39 18 39 56c0 5-5 7-11 7H27c-6 0-11-2-11-7z" fill="${c}" stroke="#7D5A44" stroke-width="2.2"/>
        <path d="M34 25c2-11 9-11 12 0M64 25c3-11 10-11 12 0" fill="${c}" stroke="#7D5A44" stroke-width="2"/>
        <ellipse cx="55" cy="64" rx="18" ry="16" fill="#5A3E2E"/>
        <ellipse cx="55" cy="77" rx="22" ry="6" fill="rgba(255,255,255,0.65)"/>
      </svg>
    </div>
  `;
}

// 3) 화분·조명 SVG 렌더러
function renderPlantDecor(item) {
  if (!item || item.id === 'plant_none') return '';
  const c = item.previewColor || '#CBE8CE';
  const id = item.id;
  const isLamp = /lamp|fairy|mushroom|projector|neoncat|candle|stained|lantern|chandelier|firefly|sungarland/.test(id);

  if (isLamp) {
    return `
      <div style="position:absolute;left:88%;top:61%;transform:translate(-50%,-50%);width:14%;pointer-events:none;z-index:1;">
        <svg viewBox="0 0 80 130" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 8px rgba(255,215,110,0.45));">
          <ellipse cx="40" cy="118" rx="18" ry="5" fill="#8C6244"/>
          <rect x="37" y="48" width="6" height="70" rx="3" fill="#A67B5B"/>
          <circle cx="40" cy="36" r="24" fill="${c}" opacity="0.45"/>
          <path d="M20 46h40l-7-24H27z" fill="${c}" stroke="#8C6244" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="40" cy="36" r="7" fill="#FFF8D6"/>
        </svg>
      </div>
    `;
  }

  return `
    <div style="position:absolute;left:88%;top:64%;transform:translate(-50%,-50%);width:14%;pointer-events:none;z-index:1;">
      <svg viewBox="0 0 80 110" style="width:100%;height:auto;display:block;filter:drop-shadow(0 4px 6px rgba(60,40,25,0.18));">
        <path d="M40 58c-14-14-24-28-10-36 10-6 10 14 10 36z" fill="#6BBF76" stroke="#3F7D49" stroke-width="1.6"/>
        <path d="M40 58c14-14 24-28 10-36-10-6-10 14-10 36z" fill="#7ED188" stroke="#3F7D49" stroke-width="1.6"/>
        <path d="M40 56V26" stroke="#3F7D49" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="40" cy="23" r="9" fill="${c}" stroke="#8C5A44" stroke-width="1.6"/>
        <circle cx="40" cy="23" r="3.5" fill="#FFE066"/>
        <polygon points="22,60 58,60 52,98 28,98" fill="#D98B66" stroke="#8C4E32" stroke-width="2" stroke-linejoin="round"/>
        <rect x="19" y="56" width="42" height="7" rx="3" fill="#E89E7A" stroke="#8C4E32" stroke-width="1.8"/>
      </svg>
    </div>
  `;
}

// 4) 창문·커튼 상단 장식 렌더러
function renderWindowDecor(item) {
  if (!item || item.id === 'win_basic') return '';
  const c = item.previewColor || '#FFD6E0';
  const v = item.visual || 'ribbon';

  let centerDeco = '';
  if (v === 'vine') {
    centerDeco = `
      <path d="M35 12Q150 38 265 12" fill="none" stroke="#5EA86E" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="80" cy="21" r="5" fill="${c}"/><circle cx="150" cy="25" r="6" fill="${c}"/><circle cx="220" cy="21" r="5" fill="${c}"/>
    `;
  } else if (v === 'stars') {
    centerDeco = `
      <path d="M40 10Q150 34 260 10" fill="none" stroke="#FFE07D" stroke-width="2" stroke-dasharray="3 4"/>
      <circle cx="95" cy="21" r="3.5" fill="#FFE680"/><circle cx="150" cy="24" r="4.5" fill="#FFE680"/><circle cx="205" cy="21" r="3.5" fill="#FFE680"/>
    `;
  } else if (v === 'sun') {
    centerDeco = `
      <polygon points="90,10 210,10 245,95 55,95" fill="rgba(255,244,195,0.22)"/>
    `;
  }

  return `
    <div style="position:absolute;left:50%;top:17%;transform:translate(-50%,-50%);width:86%;pointer-events:none;z-index:1;">
      <svg viewBox="0 0 300 100" style="width:100%;height:auto;display:block;">
        ${centerDeco}
        <rect x="8" y="4" width="284" height="6" rx="3" fill="#B5845A"/>
        <path d="M14 10h46c-4 32-16 56-36 74L14 76z" fill="${c}" opacity="0.88" stroke="rgba(140,100,80,0.45)" stroke-width="1.6"/>
        <path d="M286 10h-46c4 32 16 56 36 74l10-8z" fill="${c}" opacity="0.88" stroke="rgba(140,100,80,0.45)" stroke-width="1.6"/>
      </svg>
    </div>
  `;
}

// 5) 작은 소품 렌더러 (전 층 공통 반영)
function renderSmallPropDecor(item) {
  if (!item) return '';
  const id = item.id;
  const c = item.previewColor || '#FFE3C2';

  let imgSrc = './assets/items/gen_tea.png';
  if (id === 'prop_yarn' || id === 'prop_knitting') imgSrc = './assets/items/bakery_1.png';
  else if (item.visual === 'books' || id.includes('book') || id.includes('cake') || id.includes('cookie')) imgSrc = './assets/items/bakery_5.png';
  else if (item.visual === 'potion' || id.includes('crystal') || id.includes('music') || id.includes('snow') || id.includes('cauldron')) imgSrc = './assets/items/tea_5.png';
  else if (id.includes('taiyaki') || id.includes('piggy')) imgSrc = './assets/items/bakery_4.png';

  return `
    <div style="position:absolute;left:76%;top:72%;transform:translate(-50%,-50%);width:14%;pointer-events:none;z-index:1;">
      <div style="position:relative;width:100%;">
        <div style="position:absolute;bottom:-4%;left:10%;width:80%;height:26%;border-radius:50%;background:${c};border:1.5px solid rgba(140,100,70,0.45);box-shadow:0 3px 6px rgba(60,40,25,0.18);"></div>
        <img src="${imgSrc}" alt="${item.name}" style="position:relative;width:100%;height:auto;display:block;filter:drop-shadow(0 3px 5px rgba(60,40,25,0.22));" />
      </div>
    </div>
  `;
}

// 배치된 가구에 따라 방 안에 살아 움직이는 수채화 소품 & 분위기 레이어!
function renderEquippedDecorProps(equipped = {}, floorId) {
  let html = '';

  const wallItem = FURNITURE.find(f => f.id === equipped.wallpaper);
  const winItem = FURNITURE.find(f => f.id === equipped.window);
  const towerItem = FURNITURE.find(f => f.id === equipped.cattower);
  const rugItem = FURNITURE.find(f => f.id === equipped.rug);
  const plantItem = FURNITURE.find(f => f.id === equipped.plant);
  const propItem = FURNITURE.find(f => f.id === equipped.prop);

  // 1. 벽지·테마 색감 오버레이
  if (wallItem && wallItem.visual) {
    html += `<div class="room-tint-overlay" style="position:absolute;inset:0;background:${wallItem.visual};mix-blend-mode:multiply;pointer-events:none;z-index:1;"></div>`;
  }

  // 2. 창문·커튼 상단 장식
  html += renderWindowDecor(winItem);

  // 3. 바닥 러그·쿠션
  html += renderRugDecor(rugItem);

  // 4. 캣타워·숨숨집
  html += renderCatTowerDecor(towerItem);

  // 5. 화분·조명
  html += renderPlantDecor(plantItem);

  // 6. 작은 소품 (전 층 반영)
  html += renderSmallPropDecor(propItem);

  // 조명/화분 또는 창문 별빛 효과
  if (plantItem?.visual === 'lights' || winItem?.visual === 'stars') {
    html += `
      <div class="fairy-lights-layer" style="pointer-events:none;z-index:1;">
        <span class="fl-dot" style="left:16%;top:22%"></span>
        <span class="fl-dot delay" style="left:34%;top:26%"></span>
        <span class="fl-dot" style="left:52%;top:22%"></span>
        <span class="fl-dot delay" style="left:70%;top:26%"></span>
        <span class="fl-dot" style="left:86%;top:20%"></span>
      </div>
    `;
  }

  // 히든 전설 가구 착용 시 은은한 오로라 반짝임 추가!
  const hasHiddenEquipped = Object.values(equipped).some(id => id && id.startsWith('hidden_'));
  if (hasHiddenEquipped) {
    html += `<div class="room-legendary-aurora" aria-hidden="true" style="pointer-events:none;z-index:1;"></div>`;
  }

  return html;
}

export function renderRoomSVG(state, happyCatIds = new Set(), floorId = 'kitchen') {
  const period = getTimePeriod(state.settings.timeOverride);
  const bgUrl = FLOOR_BG[floorId] || FLOOR_BG.kitchen;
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

    return `
      <div class="room-cat-actor cat-interactive ${isHappy ? 'is-happy' : ''} ${isSleep ? 'is-sleep' : ''}"
           data-cat-id="${cat.id}"
           style="left:${pos.left}%; top:${pos.top}%; width:${pos.size * scaleBaby}%; z-index:${idx + 2};"
           title="${dispName} 쓰다듬기">
        <div class="room-cat-shadow"></div>
        <div class="room-cat-body">
          <img src="${getCatImgPath(cat.id)}" alt="${dispName}" class="room-cat-img" draggable="false" />
          ${renderCostumeOverlay(costume, cat.id)}
        </div>
        ${isHappy ? `<div class="cat-happy-hearts">💕</div>` : ''}
        ${!isHappy && care.cls === 'hungry' ? `<div class="cat-hungry-ping">🐟</div>` : ''}
        ${isSleep ? `<div class="cat-sleep-zzz">zZ</div>` : ''}
        <span class="room-cat-nametag">${dispName}</span>
      </div>
    `;
  }).join('');

  // 1층 부엌 중앙의 마법 가마솥 클릭 핫스팟 + 다락방 비밀 이스터에그 반짝이
  const cauldronHotspot = floorId === 'kitchen' ? `
    <button class="cauldron-hotspot" data-action="goto-tab" data-tab="merge" aria-label="마법 가마솥 열기 (머지 요리)">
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
      <img src="${bgUrl}" alt="냥이네 셰어하우스" class="anime-room-bg" draggable="false" />
      <div class="room-atmosphere-layer period-${period}"></div>
      ${renderEquippedDecorProps(state.equipped, floorId)}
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
