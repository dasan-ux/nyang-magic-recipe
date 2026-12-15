// 냥이네 마법의 레시피 - 수채화 애니메이션 3층 셰어하우스 씬 렌더러 (126종 가구 실시간 분위기 연동)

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
    morning: '☀️ 상쾌한 아침',
    afternoon: '🌤️ 포근한 오후',
    sunset: '🌇 노을빛 저녁',
    night: '🌙 반짝이는 밤'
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

// 배치된 가구에 따라 방 안에 살아 움직이는 수채화 소품 & 분위기 레이어!
function renderEquippedDecorProps(equipped = {}, floorId) {
  let html = '';

  const wallItem = FURNITURE.find(f => f.id === equipped.wallpaper);
  const winItem = FURNITURE.find(f => f.id === equipped.window);
  const plantItem = FURNITURE.find(f => f.id === equipped.plant);
  const propItem = FURNITURE.find(f => f.id === equipped.prop);

  // 벽지 테마에 따른 은은한 수채화 색감 필터 오버레이
  if (wallItem && wallItem.visual) {
    html += `<div class="room-tint-overlay" style="background:${wallItem.visual}"></div>`;
  }

  // 조명/화분 또는 창문 별빛 효과
  if (plantItem?.visual === 'lights' || winItem?.visual === 'stars') {
    html += `
      <div class="fairy-lights-layer">
        <span class="fl-dot" style="left:16%;top:22%"></span>
        <span class="fl-dot delay" style="left:34%;top:26%"></span>
        <span class="fl-dot" style="left:52%;top:22%"></span>
        <span class="fl-dot delay" style="left:70%;top:26%"></span>
        <span class="fl-dot" style="left:86%;top:20%"></span>
      </div>
    `;
  }

  // 소품 슬롯에 따라 실제 수채화 아이템 PNG를 테이블/공간에 배치!
  if (floorId === 'kitchen' && propItem && propItem.visual) {
    if (propItem.visual === 'tea') {
      html += `
        <img src="./assets/items/gen_tea.png" class="room-prop-img" style="left:70%;top:55%;width:12%;" alt="" />
        <img src="./assets/items/bakery_4.png" class="room-prop-img" style="left:80%;top:57%;width:10%;" alt="" />
      `;
    } else if (propItem.visual === 'books') {
      html += `
        <img src="./assets/items/bakery_5.png" class="room-prop-img" style="left:74%;top:53%;width:13%;" alt="" />
      `;
    } else if (propItem.visual === 'potion') {
      html += `
        <img src="./assets/items/tea_5.png" class="room-prop-img sparkle-float" style="left:75%;top:54%;width:12%;" alt="" />
      `;
    }
  }

  // 히든 전설 가구 착용 시 은은한 오로라 반짝임 추가!
  const hasHiddenEquipped = Object.values(equipped).some(id => id && id.startsWith('hidden_'));
  if (hasHiddenEquipped) {
    html += `<div class="room-legendary-aurora" aria-hidden="true"></div>`;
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
           style="left:${pos.left}%; top:${pos.top}%; width:${pos.size * scaleBaby}%; z-index:${idx + 1};"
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
      <span class="cauldron-label">🍲 마법요리</span>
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
