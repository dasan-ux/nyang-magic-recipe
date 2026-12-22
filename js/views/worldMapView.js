// 냥이네 마법의 레시피 - 2D 자유 탐색 동화 숲 월드맵 뷰 (1800 x 1260)

import {
  CATS, SNACKS, HOUSE_FLOORS, FURNITURE_CATEGORIES, FURNITURE,
  DAILY_QUESTS, getIncomePerSec, getDailyHiddenProgress,
  getTodayGuest, getCatDisplayName, getEquippedForFloor, formatNum,
  canAffordItem, formatPriceLabel, rarityBadgeHtml
} from '../data.js';
import { getTodayKey } from '../art/hiddenStages.js';
import { renderCatSVG } from '../art/cats.js';
import { renderRoomSVG, renderFurniturePixelBadge, FURNITURE_PNG_MAP, getTimePeriod, getTimeLabel } from '../art/room.js';
import { icon } from '../art/icons.js';
import { canFulfillOrder } from './mergeView.js';
import { getReadyMissionCounts } from './albumView.js';
import { renderWorldWeatherFx, renderWeatherBadge } from '../weatherSky.js';
import {
  ZONES, getZoneById, isZoneUnlocked, getNextLockedZone, canUnlockZone,
  getCameraWorldWidth, getZoneIncomePerSec, getCatZoneId
} from '../zones.js';

export const WORLD_WIDTH = 1800;
export const WORLD_HEIGHT = 1260;

// 랜드마크별 카메라 포커스 좌표
export const WORLD_LANDMARKS = {
  room:     { x: 900,  y: 590, scale: 0.90 },
  merge:    { x: 900,  y: 940, scale: 1.02 },
  cats:     { x: 380,  y: 650, scale: 0.96 },
  minigame: { x: 1420, y: 650, scale: 0.96 },
  album:    { x: 470,  y: 960, scale: 0.96 },
  guest:    { x: 1410, y: 395, scale: 0.98 }   // v80: 오락실 위로 이동한 손님 벤치
};

function renderWorldTerrainSVG(period) {
  const isNight = period === 'night';
  const isSunset = period === 'sunset';

  const skyTop = isNight ? '#1F2544' : (isSunset ? '#F7A97E' : (period === 'morning' ? '#CBE9FF' : '#BEE3F8'));
  const skyBot = isNight ? '#3A3F6E' : (isSunset ? '#FFE0B5' : '#FFF7E6');
  const grassA = isNight ? '#355447' : (isSunset ? '#7E9F5E' : '#96C976');
  const grassB = isNight ? '#284137' : (isSunset ? '#688B4E' : '#7DB961');
  const hillBack = isNight ? '#2F4649' : (isSunset ? '#98AD75' : '#A9D68A');
  const pathColor = isNight ? '#9C8D79' : '#EFE0C6';
  const pathEdge = isNight ? '#6F6354' : '#D5BF9D';

  const starsMarkup = isNight ? `
    <g fill="#FFF7C2" opacity="0.85">
      <circle cx="180" cy="70" r="2.8"/><circle cx="340" cy="115" r="2.2"/><circle cx="540" cy="60" r="3.1"/>
      <circle cx="760" cy="95" r="2.4"/><circle cx="1060" cy="65" r="3"/><circle cx="1290" cy="105" r="2.2"/>
      <circle cx="1510" cy="72" r="2.9"/><circle cx="1680" cy="120" r="2.4"/>
      <circle cx="1590" cy="135" r="28" fill="#FFF3B0" opacity="0.92"/>
      <circle cx="1604" cy="126" r="24" fill="${skyTop}"/>
    </g>
  ` : `
    <g fill="#FFFFFF" opacity="${isSunset ? '0.62' : '0.82'}">
      <ellipse cx="260" cy="95" rx="74" ry="26"/><ellipse cx="305" cy="88" rx="46" ry="22"/>
      <ellipse cx="1480" cy="108" rx="84" ry="28"/><ellipse cx="1430" cy="96" rx="52" ry="22"/>
      <ellipse cx="890" cy="72" rx="64" ry="20"/>
    </g>
  `;

  // 숲 가장자리 동화풍 나무들
  const trees = [
    [130, 340, 1.15], [240, 290, 0.95], [380, 255, 0.85], [540, 230, 0.8],
    [1260, 235, 0.82], [1420, 260, 0.92], [1565, 300, 1.05], [1685, 360, 1.15],
    [115, 630, 1.1], [165, 890, 1.05], [235, 1100, 1.12],
    [1680, 620, 1.08], [1645, 900, 1.04], [1565, 1110, 1.15],
    [720, 1175, 0.92], [1085, 1170, 0.95]
  ];

  const treesMarkup = trees.map(([tx, ty, sc]) => `
    <g transform="translate(${tx}, ${ty}) scale(${sc})">
      <ellipse cx="0" cy="48" rx="34" ry="11" fill="rgba(40,55,35,0.18)"/>
      <rect x="-8" y="8" width="16" height="42" rx="6" fill="${isNight ? '#5C4638' : '#8C6245'}"/>
      <circle cx="0" cy="-12" r="36" fill="${isNight ? '#2B5344' : '#5EA457'}"/>
      <circle cx="-18" cy="2" r="24" fill="${isNight ? '#336150' : '#6EB763'}"/>
      <circle cx="20" cy="0" r="25" fill="${isNight ? '#26493C' : '#53944C'}"/>
      <circle cx="-8" cy="-22" r="16" fill="${isNight ? '#447A64' : '#8AD078'}" opacity="0.65"/>
    </g>
  `).join('');

  return `
    <svg class="world-terrain-svg" viewBox="0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="wmSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${skyTop}"/>
          <stop offset="100%" stop-color="${skyBot}"/>
        </linearGradient>
        <radialGradient id="wmMeadow" cx="50%" cy="54%" r="62%">
          <stop offset="0%" stop-color="${grassA}"/>
          <stop offset="100%" stop-color="${grassB}"/>
        </radialGradient>
        <radialGradient id="wmPond" cx="42%" cy="40%" r="60%">
          <stop offset="0%" stop-color="${isNight ? '#4D7EA8' : '#9CE2F8'}"/>
          <stop offset="100%" stop-color="${isNight ? '#2C4F72' : '#5AB4DC'}"/>
        </radialGradient>
      </defs>

      <!-- 하늘 & 먼 언덕 -->
      <rect x="0" y="0" width="${WORLD_WIDTH}" height="340" fill="url(#wmSky)"/>
      ${starsMarkup}
      <path d="M0 295 Q360 190 760 250 T1460 235 T1800 280 L1800 1260 L0 1260 Z" fill="${hillBack}"/>
      <path d="M0 355 Q420 275 900 305 T1800 345 L1800 1260 L0 1260 Z" fill="url(#wmMeadow)"/>

      <!-- 앞마당 중앙 광장 & 구불구불 마을 산책로 -->
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M900 725 L900 950 M900 845 C720 845 550 760 390 695 M900 845 C1080 845 1250 760 1410 695 M900 945 C740 975 610 1005 480 990 M900 945 C1060 975 1190 1005 1320 990"
              stroke="${pathEdge}" stroke-width="58"/>
        <path d="M900 725 L900 950 M900 845 C720 845 550 760 390 695 M900 845 C1080 845 1250 760 1410 695 M900 945 C740 975 610 1005 480 990 M900 945 C1060 975 1190 1005 1320 990"
              stroke="${pathColor}" stroke-width="46"/>
      </g>

      <!-- 중앙 가마솥 돌광장 -->
      <ellipse cx="900" cy="955" rx="145" ry="74" fill="${pathEdge}"/>
      <ellipse cx="900" cy="952" rx="135" ry="66" fill="${pathColor}" stroke="#FFF9EE" stroke-width="3" stroke-dasharray="10 8"/>

      <!-- 좌측 상단 작은 힐링 연못 -->
      <g transform="translate(300, 405)">
        <ellipse cx="0" cy="4" rx="108" ry="48" fill="${pathEdge}" opacity="0.55"/>
        <ellipse cx="0" cy="0" rx="100" ry="42" fill="url(#wmPond)"/>
        <ellipse cx="-26" cy="-10" rx="26" ry="8" fill="#FFFFFF" opacity="0.32"/>
        <circle cx="48" cy="12" r="12" fill="#6BBF76"/>
        <circle cx="52" cy="10" r="4" fill="#FFB3C6"/>
      </g>

      <!-- 꽃밭 포인트 -->
      <g opacity="0.9">
        <circle cx="595" cy="725" r="6" fill="#FFD166"/><circle cx="612" cy="738" r="5" fill="#FF9EB5"/><circle cx="585" cy="744" r="5" fill="#FFF"/>
        <circle cx="1205" cy="728" r="6" fill="#FF9EB5"/><circle cx="1225" cy="742" r="5" fill="#FFD166"/><circle cx="1192" cy="746" r="5" fill="#FFF"/>
        <circle cx="670" cy="1045" r="6" fill="#FFB3C6"/><circle cx="692" cy="1056" r="5" fill="#FFF"/>
        <circle cx="1118" cy="1048" r="6" fill="#FFE07D"/><circle cx="1138" cy="1038" r="5" fill="#FF9EB5"/>
      </g>

      <!-- 숲속 나무들 -->
      ${treesMarkup}
    </svg>
  `;
}


// ===== v84: 맵 확장 존 스트립 렌더 =====
// 존 배경은 CSS 그라데이션 + 인라인 SVG 오리지널 테마 아트만 사용한다 (외부 이미지 없음).
const ZONE_SLOT_POS = [
  { x: 215, y: 790 }, { x: 600, y: 850 }, { x: 985, y: 790 }
];

function renderZoneArtSvg(zone) {
  const t = zone.theme;
  const gid = `zoneSky-${zone.id}`;
  let motif = '';
  if (zone.id === 'lab') {
    motif = `
      <g opacity="0.95">
        <path d="M180 560 L235 380 L290 560 Z" fill="#FFFFFF" opacity="0.55"/>
        <path d="M196 500 L274 500 L290 560 L180 560 Z" fill="${t.accent}" opacity="0.75"/>
        <rect x="222" y="330" width="26" height="70" rx="8" fill="#FFFFFF" opacity="0.7"/>
        <circle cx="228" cy="525" r="10" fill="#FFFFFF" opacity="0.8"/><circle cx="252" cy="540" r="7" fill="#FFFFFF" opacity="0.8"/>
        <circle cx="960" cy="430" r="95" fill="#FFFFFF" opacity="0.45"/>
        <circle cx="960" cy="455" r="72" fill="${t.accent}" opacity="0.55"/>
        <rect x="944" y="300" width="32" height="55" rx="9" fill="#FFFFFF" opacity="0.7"/>
        <circle cx="930" cy="470" r="12" fill="#FFFFFF" opacity="0.85"/><circle cx="985" cy="440" r="9" fill="#FFFFFF" opacity="0.85"/>
        <g fill="#FFFFFF" opacity="0.75">
          <circle cx="430" cy="300" r="14"/><circle cx="520" cy="240" r="10"/><circle cx="700" cy="290" r="16"/>
          <circle cx="790" cy="220" r="9"/><circle cx="600" cy="360" r="11"/>
        </g>
        <rect x="120" y="610" width="960" height="18" rx="9" fill="${t.deep}" opacity="0.5"/>
      </g>`;
  } else if (zone.id === 'tent') {
    motif = `
      <g>
        <path d="M120 620 L300 380 L480 620 Z" fill="#E8833A"/>
        <path d="M300 380 L480 620 L360 620 Z" fill="#D96F27"/>
        <path d="M255 620 L300 500 L345 620 Z" fill="#7A4A21"/>
        <path d="M760 620 L920 420 L1080 620 Z" fill="#5E9E6E"/>
        <path d="M920 420 L1080 620 L975 620 Z" fill="#4C8759"/>
        <path d="M880 620 L920 520 L960 620 Z" fill="#33513B"/>
        <g fill="#4C8759">
          <path d="M90 640 L140 470 L190 640 Z"/><path d="M1010 640 L1065 450 L1120 640 Z"/>
          <path d="M540 600 L580 470 L620 600 Z" opacity="0.8"/>
        </g>
        <g>
          <ellipse cx="600" cy="700" rx="90" ry="24" fill="#8C6245"/>
          <path d="M600 560 C645 625 640 680 600 700 C560 680 555 625 600 560Z" fill="#F2994A"/>
          <path d="M600 610 C628 652 624 688 600 700 C576 688 572 652 600 610Z" fill="#F7C948"/>
        </g>
      </g>`;
  } else if (zone.id === 'karaoke') {
    motif = `
      <g>
        <path d="M240 180 L430 640 L560 640 L420 180Z" fill="#FFFFFF" opacity="0.28"/>
        <path d="M960 180 L770 640 L640 640 L780 180Z" fill="#FFFFFF" opacity="0.28"/>
        <ellipse cx="600" cy="660" rx="360" ry="58" fill="${t.deep}"/>
        <ellipse cx="600" cy="646" rx="330" ry="48" fill="${t.accent}" opacity="0.85"/>
        <circle cx="600" cy="250" r="62" fill="#E9D8F5"/>
        <g fill="#FFFFFF" opacity="0.85">
          <rect x="552" y="205" width="20" height="20" rx="4"/><rect x="592" y="205" width="20" height="20" rx="4"/><rect x="632" y="205" width="20" height="20" rx="4"/>
          <rect x="552" y="245" width="20" height="20" rx="4"/><rect x="632" y="245" width="20" height="20" rx="4"/>
          <rect x="592" y="285" width="20" height="20" rx="4"/>
        </g>
        <g fill="${t.deep}" opacity="0.8">
          <ellipse cx="250" cy="430" rx="20" ry="15"/><rect x="266" y="340" width="8" height="92" rx="4"/>
          <path d="M266 340 Q320 355 312 405 Q300 368 266 362Z"/>
          <ellipse cx="950" cy="470" rx="20" ry="15"/><rect x="966" y="380" width="8" height="92" rx="4"/>
          <path d="M966 380 Q1020 395 1012 445 Q1000 408 966 402Z"/>
        </g>
      </g>`;
  } else if (zone.id === 'arcade') {
    const cab = (x, color) => `
      <g transform="translate(${x},360)">
        <rect x="-85" y="0" width="170" height="280" rx="22" fill="${t.deep}"/>
        <rect x="-62" y="28" width="124" height="104" rx="14" fill="#16213E"/>
        <rect x="-62" y="28" width="124" height="104" rx="14" fill="${color}" opacity="0.55"/>
        <circle cx="-30" cy="185" r="17" fill="${color}"/><circle cx="28" cy="185" r="17" fill="#F7C948"/>
        <rect x="-52" y="222" width="104" height="18" rx="9" fill="#FFFFFF" opacity="0.75"/>
      </g>`;
    motif = `
      ${cab(240, '#2BB3A3')}${cab(600, '#E05A9C')}${cab(960, '#F2B134')}
      <g fill="#FFFFFF" opacity="0.8">
        <rect x="120" y="220" width="22" height="22" rx="4"/><rect x="420" y="180" width="18" height="18" rx="4"/>
        <rect x="760" y="230" width="22" height="22" rx="4"/><rect x="1050" y="190" width="18" height="18" rx="4"/>
      </g>`;
  }
  return `
    <svg class="zone-art-svg" viewBox="0 0 1200 1260" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${t.sky}"/>
          <stop offset="46%" stop-color="${t.sky}"/>
          <stop offset="47%" stop-color="${t.ground}"/>
          <stop offset="100%" stop-color="${t.ground}"/>
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="1200" height="1260" fill="url(#${gid})"/>
      <path d="M0 700 Q300 640 600 690 T1200 680 L1200 1260 L0 1260Z" fill="${t.deep}" opacity="0.16"/>
      <path d="M0 980 Q360 920 720 965 T1200 950 L1200 1260 L0 1260Z" fill="${t.deep}" opacity="0.14"/>
      ${motif}
    </svg>`;
}

// 존 전용 마스코트 고양이 (오리지널 SVG 캐릭터, CSS 애니메이션으로 존 안을 오간다)
function renderZoneMascotSvg(zone) {
  const m = zone.mascot;
  if (!m) return '';
  return `
    <div class="zone-mascot" aria-hidden="true">
      <svg viewBox="0 0 120 110" class="zone-mascot-svg">
        <ellipse cx="60" cy="100" rx="34" ry="8" fill="rgba(40,40,60,0.18)"/>
        <path d="M88 78 Q112 70 106 44" fill="none" stroke="${m.accent}" stroke-width="10" stroke-linecap="round"/>
        <ellipse cx="58" cy="76" rx="34" ry="26" fill="${m.body}"/>
        <circle cx="52" cy="42" r="27" fill="${m.body}"/>
        <path d="M30 28 L24 6 L46 18Z" fill="${m.body}"/>
        <path d="M74 28 L80 6 L58 18Z" fill="${m.body}"/>
        <path d="M32 24 L29 13 L41 19Z" fill="${m.accent}" opacity="0.65"/>
        <path d="M72 24 L75 13 L63 19Z" fill="${m.accent}" opacity="0.65"/>
        <circle cx="43" cy="42" r="3.4" fill="#33302E"/>
        <circle cx="62" cy="42" r="3.4" fill="#33302E"/>
        <path d="M49 51 Q52 55 56 51" fill="none" stroke="#33302E" stroke-width="2.4" stroke-linecap="round"/>
        <ellipse cx="35" cy="50" rx="6" ry="4" fill="${m.accent}" opacity="0.45"/>
        <ellipse cx="70" cy="50" rx="6" ry="4" fill="${m.accent}" opacity="0.45"/>
        <rect x="38" y="62" width="30" height="10" rx="5" fill="${m.accent}"/>
      </svg>
      <span class="zone-mascot-name">${m.mark} ${m.name}</span>
    </div>`;
}

function renderZoneStrip(state, zone) {
  const unlocked = isZoneUnlocked(state, zone.id);
  const items = state.zoneItems?.[zone.id] || {};
  const decor = state.zoneDecor?.[zone.id] || {};

  const facilityHtml = zone.facilities.map((slot, i) => {
    const pos = ZONE_SLOT_POS[i];
    const equipped = slot.options.find(o => o.id === items[slot.id]);
    return `
      <button type="button" class="zone-slot ${equipped ? 'is-filled' : 'is-empty'}"
              style="left:${pos.x}px; top:${pos.y}px;"
              data-action="open-zone-panel" data-zone="${zone.id}"
              aria-label="${zone.name} ${slot.name} ${equipped ? equipped.name : '비어 있음'}">
        <span class="zone-slot-ico">${equipped ? equipped.icon : '＋'}</span>
        <span class="zone-slot-label">${equipped ? equipped.name : slot.name}</span>
        ${equipped ? `<span class="zone-slot-rate">+${equipped.jellyPerSec}/s</span>` : '<span class="zone-slot-rate muted">시설 짓기</span>'}
      </button>`;
  }).join('');

  const decorHtml = zone.decor.map(slot => {
    const equipped = slot.options.find(o => o.id === decor[slot.id]);
    if (!equipped) return '';
    return `<div class="zone-decor zone-decor-${slot.kind}" title="${equipped.name}"><span>${equipped.icon}</span><small>${equipped.name}</small></div>`;
  }).join('');

  let lockHtml = '';
  if (!unlocked) {
    const check = canUnlockZone(state, zone.id);
    const afford = check.ok;
    lockHtml = `
      <div class="zone-lock-overlay">
        <div class="zone-lock-card">
          <div class="zone-lock-ico">${icon('lock')}</div>
          <h3>${zone.icon} ${zone.name}</h3>
          <p>${zone.desc}</p>
          <p class="zone-lock-cost">🐾 ${formatNum(zone.unlockCost.jelly)} · ★ ${formatNum(zone.unlockCost.stars)}</p>
          <button type="button" class="modal-primary-btn zone-unlock-btn ${afford ? '' : 'disabled'}"
                  data-action="unlock-zone" data-zone="${zone.id}">
            ${afford ? '존 열기' : `🐾 ${formatNum(check.missingJelly)} · ★ ${formatNum(check.missingStars)} 더 필요`}
          </button>
        </div>
      </div>`;
  }

  return `
    <section class="zone-strip zone-${zone.id} ${unlocked ? 'is-unlocked' : 'is-locked'}"
             style="left:${zone.x}px; top:0; width:${zone.width}px; height:${WORLD_HEIGHT}px;"
             aria-label="${zone.name}">
      ${renderZoneArtSvg(zone)}
      ${unlocked ? `
        <button type="button" class="zone-sign" data-action="open-zone-panel" data-zone="${zone.id}"
                aria-label="${zone.name} 관리 열기">
          <strong>${zone.icon} ${zone.name}</strong>
          <small>시설·꾸미기·고양이 배치 · +${getZoneIncomePerSec({ ...state, unlockedZones: [zone.id] })}/s</small>
        </button>
        ${decorHtml}
        ${facilityHtml}
        ${renderZoneMascotSvg(zone)}
      ` : lockHtml}
    </section>`;
}

// 오픈된 존 + 다음 잠긴 존(미리보기)까지만 렌더한다
export function renderZoneStrips(state) {
  const next = getNextLockedZone(state);
  return ZONES
    .filter(z => z.id !== 'village' && (isZoneUnlocked(state, z.id) || (next && z.id === next.id)))
    .map(z => renderZoneStrip(state, z))
    .join('');
}

// 존 바로가기 미니 탭 (뷰포트 고정)
export function renderZoneTabs(state) {
  const next = getNextLockedZone(state);
  return `
    <nav class="zone-tabs" aria-label="존 바로가기">
      ${ZONES.map(zone => {
        const unlocked = isZoneUnlocked(state, zone.id);
        const isNext = next && zone.id === next.id;
        const reachable = unlocked || isNext;
        return `
          <button type="button" class="zone-tab ${unlocked ? 'is-unlocked' : (isNext ? 'is-next' : 'is-far-locked')}"
                  data-action="focus-zone" data-zone="${zone.id}" ${reachable ? '' : 'disabled'}
                  aria-label="${zone.name}${unlocked ? '으로 이동' : (isNext ? ' 미리보기' : ' 잠김')}">
            <span>${zone.icon}</span><span>${zone.shortName}</span>${unlocked ? '' : '<span class="zone-tab-lock">🔒</span>'}
          </button>`;
      }).join('')}
    </nav>`;
}

// 존 관리 패널 (모달): 시설 구매/교체 · 꾸미기 · 고양이 배치
export function renderZonePanelModal(state, zoneId) {
  const zone = getZoneById(zoneId);
  if (!zone || zone.id === 'village' || !isZoneUnlocked(state, zone.id)) return '';
  const items = state.zoneItems?.[zone.id] || {};
  const decor = state.zoneDecor?.[zone.id] || {};
  const ownedItems = state.zoneOwnedItems?.[zone.id] || [];
  const ownedDecor = state.zoneOwnedDecor?.[zone.id] || [];

  const optionCard = (kind, slot, opt, equippedId, ownedIds) => {
    const isEquipped = equippedId === opt.id;
    const isOwned = ownedIds.includes(opt.id);
    const costJelly = opt.costJelly || 0;
    const costStars = opt.costStars || 0;
    const afford = (state.jelly || 0) >= costJelly && (state.stars || 0) >= costStars;
    const price = [
      costJelly ? `🐾 ${formatNum(costJelly)}` : '',
      costStars ? `★ ${formatNum(costStars)}` : ''
    ].filter(Boolean).join(' · ');
    const action = kind === 'facility' ? 'buy-zone-item' : 'buy-zone-decor';
    let btn;
    if (isEquipped) btn = '<button type="button" class="decor-btn equipped" disabled>배치중</button>';
    else if (isOwned) btn = `<button type="button" class="decor-btn equip" data-action="${action}" data-zone="${zone.id}" data-slot="${slot.id}" data-item="${opt.id}">배치</button>`;
    else btn = `<button type="button" class="decor-btn buy ${afford ? '' : 'disabled'}" data-action="${action}" data-zone="${zone.id}" data-slot="${slot.id}" data-item="${opt.id}">${price}</button>`;
    return `
      <div class="zone-opt-card ${isEquipped ? 'is-equipped' : ''}">
        <div class="zone-opt-ico">${opt.icon}</div>
        <div class="zone-opt-body">
          <div class="zone-opt-name">${opt.name}</div>
          <div class="zone-opt-desc">${opt.desc || ''} <strong>+${opt.jellyPerSec}/s</strong></div>
        </div>
        ${btn}
      </div>`;
  };

  const ownedCats = (state.ownedCats || []).map(id => CATS.find(c => c.id === id)).filter(Boolean);

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card modal-pop zone-panel-modal">
        <div class="zone-panel-head">
          <div>
            <h3>${zone.icon} ${zone.name}</h3>
            <p>${zone.desc} · 마스코트 ${zone.mascot ? `${zone.mascot.mark} ${zone.mascot.name}` : ''}</p>
          </div>
          <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${icon('close')}</button>
        </div>
        <div class="zone-panel-body">
          <h4>🏗️ 시설 (슬롯마다 2종 중 택1 · 보유한 시설은 무료로 교체)</h4>
          ${zone.facilities.map(slot => `
            <div class="zone-slot-group">
              <div class="zone-slot-group-name">${slot.icon} ${slot.name}</div>
              ${slot.options.map(opt => optionCard('facility', slot, opt, items[slot.id], ownedItems)).join('')}
            </div>`).join('')}
          <h4>🎨 꾸미기 (벽·바닥 장식)</h4>
          ${zone.decor.map(slot => `
            <div class="zone-slot-group">
              <div class="zone-slot-group-name">${slot.icon} ${slot.name}</div>
              ${slot.options.map(opt => optionCard('decor', slot, opt, decor[slot.id], ownedDecor)).join('')}
            </div>`).join('')}
          <h4>🐾 고양이 배치 (이 존에서 산책해요)</h4>
          <div class="zone-cat-list">
            ${ownedCats.map(cat => {
              const curZoneId = getCatZoneId(state, cat.id);
              const here = curZoneId === zone.id;
              const curZone = getZoneById(curZoneId);
              return `
                <div class="zone-cat-row">
                  <span class="zone-cat-name">${getCatDisplayName(cat, state)}</span>
                  <span class="zone-cat-where">${curZone ? curZone.shortName : '마을'}에서 산책 중</span>
                  ${here
                    ? `<button type="button" class="mini-btn outline" data-action="assign-cat-zone" data-cat-id="${cat.id}" data-zone="village">마을로</button>`
                    : `<button type="button" class="mini-btn adopt" data-action="assign-cat-zone" data-cat-id="${cat.id}" data-zone="${zone.id}">여기로 배치</button>`}
                </div>`;
            }).join('')}
          </div>
        </div>
        <div class="modal-btn-row">
          <button type="button" class="mini-btn outline" data-action="focus-zone" data-zone="${zone.id}">존으로 이동</button>
          <button type="button" class="modal-primary-btn" data-action="close-modal">닫기</button>
        </div>
      </div>
    </div>`;
}

// 하우스 꾸미기 · 간식 반투명 하프 드로어 (월드맵 하단에 겹쳐 떠서 방 미리보기가 실시간으로 보임!)
// v81 C안: 꾸미기·간식 분할 모드에서 위 방 카드와 아래 패널 사이 틈을 잇는 따뜻한 오크 원목 사다리
// (둥근 나무 기둥 2개 + 가로 발판 + 은은한 하이라이트/그림자 + 덩굴·작은 나뭇잎 포인트, pointer-events: none)
function renderSplitLadderSvg(side) {
  const id = side === 'left' ? 'l' : 'r';
  return `
    <svg class="split-ladder split-ladder-${side}" viewBox="0 0 48 46" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ladderRail-${id}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#8E5C36"/>
          <stop offset="0.32" stop-color="#C8915C"/>
          <stop offset="0.58" stop-color="#E4B885"/>
          <stop offset="0.82" stop-color="#B77E4B"/>
          <stop offset="1" stop-color="#7E4E2C"/>
        </linearGradient>
        <linearGradient id="ladderRung-${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#EBC08C"/>
          <stop offset="0.5" stop-color="#D29A62"/>
          <stop offset="1" stop-color="#9A653A"/>
        </linearGradient>
      </defs>
      <rect x="7" y="-3" width="9" height="52" rx="4.5" fill="url(#ladderRail-${id})"/>
      <rect x="32" y="-3" width="9" height="52" rx="4.5" fill="url(#ladderRail-${id})"/>
      <rect x="9.4" y="-2" width="1.8" height="50" rx="0.9" fill="#F8E3C2" opacity="0.55"/>
      <rect x="34.4" y="-2" width="1.8" height="50" rx="0.9" fill="#F8E3C2" opacity="0.55"/>
      <g fill="url(#ladderRung-${id})">
        <rect x="4" y="5" width="40" height="6.4" rx="3.2"/>
        <rect x="4" y="16" width="40" height="6.4" rx="3.2"/>
        <rect x="4" y="27" width="40" height="6.4" rx="3.2"/>
        <rect x="4" y="38" width="40" height="6.4" rx="3.2"/>
      </g>
      <g fill="#FFEBCB" opacity="0.55">
        <rect x="8" y="6.1" width="32" height="1.5" rx="0.75"/>
        <rect x="8" y="17.1" width="32" height="1.5" rx="0.75"/>
        <rect x="8" y="28.1" width="32" height="1.5" rx="0.75"/>
        <rect x="8" y="39.1" width="32" height="1.5" rx="0.75"/>
      </g>
      <path d="M13.5 8 C 9 12, 16 16, 11.5 21 C 8.5 24, 13 28, 11 31" fill="none" stroke="#7E9F62" stroke-width="1.5" stroke-linecap="round" opacity="0.9"/>
      <path d="M35.5 26 C 39 30, 33 34, 37.5 39" fill="none" stroke="#7E9F62" stroke-width="1.4" stroke-linecap="round" opacity="0.85"/>
      <g opacity="0.95">
        <ellipse cx="8.6" cy="11.4" rx="3.4" ry="1.8" fill="#9DBE7C" transform="rotate(-32 8.6 11.4)"/>
        <ellipse cx="15.8" cy="14.2" rx="3.1" ry="1.6" fill="#B4D292" transform="rotate(28 15.8 14.2)"/>
        <ellipse cx="8.3" cy="23.4" rx="3.0" ry="1.6" fill="#A9C98A" transform="rotate(-26 8.3 23.4)"/>
        <ellipse cx="39.6" cy="31.3" rx="3.2" ry="1.7" fill="#9DBE7C" transform="rotate(30 39.6 31.3)"/>
        <ellipse cx="34.4" cy="35.8" rx="2.8" ry="1.5" fill="#B4D292" transform="rotate(-24 34.4 35.8)"/>
        <circle cx="40.5" cy="12.5" r="1.4" fill="#D7A6B8" opacity="0.8"/>
        <circle cx="7.5" cy="35.5" r="1.2" fill="#E7C27A" opacity="0.85"/>
      </g>
    </svg>
  `;
}

export function renderWorldDrawer(ctx) {
  const {
    state, activeFloor, showSnacks, showDecorPanel, activeDecorCat, previewFurnId
  } = ctx;

  if (!showSnacks && !showDecorPanel) return '';

  const currentFloorObj = HOUSE_FLOORS.find(f => f.id === activeFloor) || HOUSE_FLOORS[0];
  const floorEquipped = getEquippedForFloor(state, activeFloor);

  if (showSnacks) {
    return `
      <div class="world-drawer-sheet snack-drawer card">
        <div class="snack-drawer-header">
          <span>${icon('fish')} 간식 챙겨주기 <small>포만감 100% 회복</small></span>
          <button type="button" class="icon-close-btn" data-action="toggle-snacks" aria-label="닫기">${icon('close')}</button>
        </div>
        <div class="snack-grid">
          ${SNACKS.map(sn => {
            const canAfford = state.jelly >= sn.cost;
            return `
              <button type="button" class="snack-card ${canAfford ? '' : 'disabled'}" data-action="give-snack" data-snack-id="${sn.id}">
                <div class="snack-emoji">${sn.icon}</div>
                <div class="snack-name">${sn.name}</div>
                <div class="snack-desc">EXP +${sn.exp} · ♥+${sn.hearts}</div>
                <div class="snack-cost">${icon('paw')} ${formatNum(sn.cost)}</div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  const catItems = FURNITURE.filter(f => f.category === activeDecorCat);
  const ownedInCat = catItems.filter(f => state.ownedFurniture.includes(f.id)).length;

  return `
    <div class="world-drawer-sheet decor-inline-panel card">
      <div class="snack-drawer-header">
        <span>${icon('decor')} <strong>${currentFloorObj.shortName}</strong> 인테리어 <small>${state.ownedFurniture.length}/${FURNITURE.length}</small></span>
        <div class="drawer-head-right">
          <button type="button" class="mini-btn outline reset-pos-btn" data-action="reset-furn-positions" title="이 층의 가구 위치·크기·회전을 기본값으로 되돌리기">↺ 위치 초기화</button>
          ${previewFurnId ? `<button type="button" class="mini-btn outline" data-action="cancel-preview-furn">미리보기 끄기</button>` : ''}
          <button type="button" class="icon-close-btn" data-action="toggle-decor" aria-label="닫기">${icon('close')}</button>
        </div>
      </div>
      <div class="cat-pills-scroll" role="tablist">
        <button type="button" class="cat-pill ls-entry-pill" data-action="open-limited-shop">✨ 오늘의 한정</button>
        ${FURNITURE_CATEGORIES.map(c => `
          <button type="button" class="cat-pill ${activeDecorCat === c.id ? 'active' : ''}" data-action="select-decor-cat" data-cat="${c.id}">
            ${c.label}
          </button>
        `).join('')}
      </div>
      <div class="decor-cat-summary">
        <span>${currentFloorObj.shortName} 전용 배치 · 보유 ${ownedInCat}/${catItems.length}종 · <strong class="cps-rule">배치 100% · 보관 20%</strong> CPS · 이동 · 핸들/휠 크기 · Shift+휠·두 손가락 회전</span>
      </div>
      <div class="decor-grid">
        ${catItems.map(item => {
          const isOwned = state.ownedFurniture.includes(item.id);
          const isEquipped = floorEquipped[item.category] === item.id;
          const isPreviewing = previewFurnId === item.id;
          const isHiddenLocked = item.isHidden && !isOwned;
          const canBuy = !isHiddenLocked && canAffordItem(item, state);
          const priceLabel = formatPriceLabel(item);
          const hasStars = (item.starCost || 0) > 0;

          let btnHtml = '';
          if (isEquipped) btnHtml = `<button type="button" class="decor-btn equipped" disabled>배치중</button>`;
          else if (isOwned) btnHtml = `<button type="button" class="decor-btn equip" data-action="equip-furn" data-furn-id="${item.id}">배치</button>`;
          else if (isHiddenLocked) btnHtml = `<button type="button" class="decor-btn hidden-lock" data-action="hidden-item-hint">히든 전설</button>`;
          else btnHtml = `<button type="button" class="decor-btn buy ${canBuy ? '' : 'disabled'} ${hasStars ? 'has-stars' : ''}" data-action="buy-furn" data-furn-id="${item.id}">${priceLabel}</button>`;

          // v62~v63: 수채화 PNG가 있는 가구·벽지(21종)는 꾸미기 목록 썸네일도 수채화 그림으로 표시 (잠긴 히든 ???는 기존 이모지 유지)
          const showPngThumb = Boolean(FURNITURE_PNG_MAP[item.id]) && !isHiddenLocked;
          const swatchStyle = showPngThumb
            ? 'background:linear-gradient(180deg,#FFFDF9 0%,#F5E8D4 100%);padding:2px'
            : `background:${item.previewColor}`;

          return `
            <div class="decor-card compact ${isEquipped ? 'is-equipped' : ''} ${isPreviewing ? 'is-previewing' : ''} ${item.isHidden ? 'is-legendary' : ''}">
              <button type="button" class="decor-swatch big ${showPngThumb ? 'soup-swatch' : ''}" style="${swatchStyle}"
                      data-action="${isHiddenLocked ? 'hidden-item-hint' : 'preview-furn'}" data-furn-id="${item.id}" title="미리보기">
                ${showPngThumb ? renderFurniturePixelBadge(item) : `<span class="decor-swatch-icon">${item.icon || '✦'}</span>`}
                ${rarityBadgeHtml(item.rarity)}
                ${isPreviewing ? '<span class="preview-mini-tag">미리보기</span>' : ''}
              </button>
              <div class="decor-body">
                <div class="decor-name">${isHiddenLocked ? '???' : item.name}</div>
                <div class="decor-bonus">${item.jellyPerSec > 0 ? `+${(item.jellyPerSec * 0.65).toFixed(1)}/s` : '기본 테마'}</div>
              </div>
              <div class="decor-foot">${btnHtml}</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

// 메인 2D 자유 탐색 월드맵 렌더러
export function renderWorldMap(ctx) {
  const {
    state, activeFloor, happyCats, speechBubble,
    allPetCooldown, showSnacks, showDecorPanel, previewFurnId,
    decorSplitEnter, houseRestoreAnim, selectedFurnCat
  } = ctx;

  const period = getTimePeriod(state.settings.timeOverride);
  const income = getIncomePerSec(state);
  const rawNick = state.settings.nickname;
  const nickname = (!rawNick || rawNick === '엄마') ? '주인님' : rawNick;

  const unlockedFloors = state.unlockedFloors || ['kitchen'];
  const currentFloorObj = HOUSE_FLOORS.find(f => f.id === activeFloor) || HOUSE_FLOORS[0];
  const isFloorUnlocked = unlockedFloors.includes(currentFloorObj.id);
  const floorEquipped = getEquippedForFloor(state, activeFloor);

  // 가구 미리보기 상태 반영
  const previewFurnObj = previewFurnId ? FURNITURE.find(f => f.id === previewFurnId) : null;
  const roomRenderState = previewFurnObj ? {
    ...state,
    equipped: { ...(state.equipped || {}), [previewFurnObj.category]: previewFurnObj.id },
    equippedByFloor: {
      ...(state.equippedByFloor || {}),
      [activeFloor]: { ...floorEquipped, [previewFurnObj.category]: previewFurnObj.id }
    }
  } : state;

  // 각 구역 실시간 알림 수치
  const readyOrdersCount = (state.orders || []).filter(o => canFulfillOrder(state.mergeBoard, o)).length;
  const missionCounts = getReadyMissionCounts(state);
  const dailyDoneCount = DAILY_QUESTS.filter(q => q.getVal(state) >= q.target).length;
  const hiddenProg = getDailyHiddenProgress(state);

  // 오늘의 손님 벤치 데이터
  const dateKey = state.daily?.dateKey || getTodayKey();
  const guest = getTodayGuest(dateKey);
  const guestCat = CATS.find(c => c.id === guest.catId) || CATS[0];
  const guestName = getCatDisplayName(guestCat, state);
  const guestDone = !!state.daily?.guestClaimed;
  const hasGuestItem = (state.mergeBoard || []).includes(guest.item);

  // 말풍선 & 잠금 오버레이
  const bubbleHtml = speechBubble ? `
    <div class="speech-bubble" style="left:${Math.min(78, Math.max(22, speechBubble.xPct))}%; top:${Math.max(12, speechBubble.yPct - 24)}%;">
      <span class="speech-name">${speechBubble.name}</span>
      <span>${speechBubble.text.replace(/주인님/g, nickname)}</span>
    </div>
  ` : '';

  const lockedOverlayHtml = !isFloorUnlocked ? `
    <div class="floor-unlock-overlay">
      <div class="floor-unlock-card">
        <div class="floor-unlock-ico">${icon('lock')}</div>
        <h3>${currentFloorObj.name}</h3>
        <div class="floor-unlock-bonus">초당 젤리 +2.0/s · 새 고양이 해금</div>
        <button type="button" class="modal-primary-btn ${state.stars >= currentFloorObj.unlockStars ? '' : 'disabled'}"
                data-action="unlock-floor" data-floor="${currentFloorObj.id}">
          ${icon('star')} ${currentFloorObj.unlockStars} 확장하기
        </button>
      </div>
    </div>
  ` : '';

  // v59: 방꾸미기·간식 챙겨주기 패널이 열려 있으면 지붕·퀵바를 접고
  // 하우스를 월드 캔버스 밖 상단 고정 분할 영역으로 꺼내 방 전체가 가려지지 않고
  // 화면을 줌아웃·이동해도 아래 패널과 나란히 보이게 한다
  const splitPanel = !!(showDecorPanel || showSnacks);
  const houseLandmarkHtml = `
        <section class="wm-house-landmark ${splitPanel ? 'is-split' : ''} ${splitPanel && decorSplitEnter ? 'decor-split-enter' : ''} ${!splitPanel && houseRestoreAnim ? 'decor-house-restore' : ''}"${splitPanel ? '' : ' style="left:900px; top:515px;"'}>
          ${splitPanel ? '' : `
          <div class="wm-house-roof">
            <div class="wm-roof-sign">🏡 냥이네 셰어하우스</div>
            <div class="wm-house-status-row">
              ${renderWeatherBadge(getTimeLabel(period))}
              <span class="pill-badge rate-badge">${icon('paw')} +${income}/s</span>
              <span class="pill-badge heart-badge">${icon('heart')} ${formatNum(state.hearts || 0)}</span>
            </div>
          </div>`}

          <div class="wm-floor-tabs">
            ${HOUSE_FLOORS.map(f => {
              const unlocked = unlockedFloors.includes(f.id);
              const isActive = activeFloor === f.id;
              return `
                <button type="button" class="floor-tab ${isActive ? 'active' : ''} ${unlocked ? '' : 'locked'}"
                        data-action="select-floor" data-floor="${f.id}">
                  <span class="ft-label">${f.shortName}</span>
                  ${unlocked ? '' : `<span class="floor-lock-star">${icon('lock')}${f.unlockStars}</span>`}
                </button>
              `;
            }).join('')}
          </div>

          <div class="wm-house-frame">
            <div class="room-canvas-wrap wm-room-wrap" id="roomCanvasWrap">
              ${renderRoomSVG(roomRenderState, happyCats, activeFloor, { editMode: showDecorPanel && isFloorUnlocked, selectedCat: showDecorPanel ? (selectedFurnCat || null) : null })}
              ${bubbleHtml}
              ${lockedOverlayHtml}
              ${previewFurnObj ? `
                <div class="wm-preview-banner">
                  ${rarityBadgeHtml(previewFurnObj.rarity)}
                  <span>✨ '${previewFurnObj.name}' 미리보기 중</span>
                  <button type="button" data-action="cancel-preview-furn">취소</button>
                </div>
              ` : ''}
              <div class="particle-layer" id="particleLayer"></div>
            </div>
            ${isFloorUnlocked ? `<button type="button" class="wm-photo-btn" data-action="open-photo-card"
                    aria-label="방 스냅샷 포토카드" title="📸 방 스냅샷 · 포토카드로 저장">📸</button>` : ''}
          </div>

          ${splitPanel ? '' : `
          <div class="wm-house-quickbar">
            <button type="button" class="wm-qbtn tone-rose ${allPetCooldown > 0 ? 'cooldown' : ''}" data-action="pet-all">
              <span>${icon('heart')}</span>
              <span class="act-txt">${allPetCooldown > 0 ? `${allPetCooldown}s` : '쓰담'}</span>
            </button>
            <button type="button" class="wm-qbtn tone-amber ${showSnacks ? 'active' : ''}" data-action="toggle-snacks">
              <span>${icon('fish')}</span>
              <span>간식</span>
            </button>
            <button type="button" class="wm-qbtn tone-violet ${showDecorPanel ? 'active' : ''}" data-action="toggle-decor">
              <span>${icon('decor')}</span>
              <span>꾸미기</span>
            </button>
            <button type="button" class="wm-qbtn tone-sky" data-action="open-cat-chat">
              <span>💬</span>
              <span>수다</span>
            </button>
          </div>`}
        </section>
  `;

  return `
    <div class="world-viewport period-${period}" id="worldViewport">
      <div class="world-canvas" id="worldCanvas" style="width:${getCameraWorldWidth(state)}px; height:${WORLD_HEIGHT}px;">
        ${renderWorldTerrainSVG(period)}
        ${renderZoneStrips(state)}

        <!-- v79: 마을 전체 배경을 자유롭게 산책하는 수집 고양이들 레이어 (renderWorld에서 영속 레이어를 이 자리에 붙임) -->
        <div class="world-cats-mount" id="worldCatsMount"></div>

        <!-- 1) 중앙 구역: 3층 냥이 셰어하우스 (살아 움직이는 메인 무대) -->
        ${splitPanel ? '' : houseLandmarkHtml}

        <!-- 2) 앞마당 중앙: 마법의 가마솥 광장 (머지 요리) -->
        <button type="button" class="wm-landmark wm-cauldron-spot ${readyOrdersCount > 0 ? 'has-alert' : ''}"
                style="left:900px; top:945px;"
                data-action="open-world-panel" data-panel="merge" aria-label="마법의 가마솥 요리 열기">
          ${readyOrdersCount > 0 ? `<span class="wm-alert-pill mint">배달 가능 ${readyOrdersCount}</span>` : ''}
          <div class="wm-spot-art cauldron-art">
            <span class="wm-spark s1">✦</span>
            <span class="wm-spark s2">✨</span>
            <img src="./assets/furniture/cauldron_main.png" alt="마법의 가마솥" class="wm-cauldron-img" draggable="false"
                 onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
            <span class="wm-emoji-fallback" style="display:none;">🍲</span>
          </div>
          <div class="wm-spot-label">
            <strong>마법의 가마솥</strong>
            <small>5×5 머지 요리 · 주문 배달</small>
          </div>
        </button>

        <!-- 3) 좌측 꽃정원: 냥이 의상실 & 가족 쉼터 -->
        <button type="button" class="wm-landmark wm-boutique-spot"
                style="left:365px; top:645px;"
                data-action="open-world-panel" data-panel="cats" aria-label="냥이 의상실 및 가족 쉼터 열기">
          <div class="wm-spot-building boutique-bldg">
            <div class="wm-awning pink"></div>
            <div class="wm-bldg-icon">🎀</div>
          </div>
          <div class="wm-spot-label">
            <strong>냥이 의상실</strong>
            <small>가족 ${state.ownedCats.length}/${CATS.length} · 옷장 · 일기장</small>
          </div>
        </button>

        <!-- 4) 우측 숲속: 냥이 오락실 텐트 -->
        <button type="button" class="wm-landmark wm-arcade-spot"
                style="left:1435px; top:645px;"
                data-action="open-world-panel" data-panel="minigame" aria-label="냥이 오락실 텐트 열기">
          <span class="wm-alert-pill amber">2× 보너스</span>
          <div class="wm-spot-building arcade-bldg">
            <div class="wm-tent-top"></div>
            <div class="wm-bldg-icon">🕹️</div>
            <div class="wm-arcade-lights"><span>✦</span><span>★</span><span>✦</span></div>
          </div>
          <div class="wm-spot-label">
            <strong>냥이 오락실</strong>
            <small>미니게임 · 에너지 충전</small>
          </div>
        </button>

        <!-- 5) 앞마당 좌측 입구: 우체통 & 미션 게시판 -->
        <button type="button" class="wm-landmark wm-board-spot ${missionCounts.totalReady > 0 || hiddenProg.ready ? 'has-alert' : ''}"
                style="left:470px; top:970px;"
                data-action="open-world-panel" data-panel="album" aria-label="미션 게시판 및 도감 열기">
          ${(missionCounts.totalReady > 0 || hiddenProg.ready)
            ? `<span class="wm-alert-pill rose">보상 ${Math.max(1, missionCounts.totalReady)}</span>`
            : ''}
          <div class="wm-spot-building board-bldg">
            <div class="wm-bldg-icon">${hiddenProg.ready ? '🎁' : '📮'}</div>
            <div class="wm-board-mini-prog">${dailyDoneCount}/${DAILY_QUESTS.length}</div>
          </div>
          <div class="wm-spot-label">
            <strong>미션 게시판</strong>
            <small>출석·미션 · 업적 · 도감 · 설정</small>
          </div>
        </button>

        <!-- 6) v80: 냥이 오락실 위 잔디/길가로 이동한 오늘의 손님 벤치 -->
        <button type="button" class="wm-landmark wm-guest-spot ${!guestDone && hasGuestItem ? 'has-alert' : ''} ${guestDone ? 'is-done' : ''}"
                style="left:1410px; top:390px;"
                data-action="${guestDone ? 'open-world-panel' : (hasGuestItem ? 'deliver-daily-guest' : 'open-world-panel')}"
                data-panel="merge" aria-label="오늘의 손님 벤치">
          ${!guestDone && hasGuestItem ? `<span class="wm-alert-pill mint">선물 가능!</span>` : ''}
          <div class="wm-guest-bubble">
            <img src="./assets/items/${guest.item}.png" alt="${guest.itemName}" class="wm-guest-item-img" draggable="false" />
            <span>${guestDone ? '고마워요! ✓' : guest.itemName}</span>
          </div>
          <div class="wm-guest-bench">
            <div class="wm-guest-cat">
              ${renderCatSVG(guestCat.id, { mood: guestDone || hasGuestItem ? 'happy' : 'idle', costume: state.catCostumes?.[guestCat.id] || 'none' })}
            </div>
            <div class="wm-bench-wood"></div>
          </div>
          <div class="wm-spot-label">
            <strong>손님 · ${guestName}</strong>
            <small>${guestDone ? '오늘의 선물 완료' : `★+${guest.rewardStars} · 🐾+${guest.rewardJelly}`}</small>
          </div>
        </button>

        <!-- 7) v80: 구 손님 벤치 자리로 이동한 마을 방명록 (공용) -->
        <button type="button" class="wm-landmark wm-guestbook-spot"
                style="left:1330px; top:970px;"
                data-action="open-guestbook" aria-label="마을 방명록 열기">
          <div class="wm-spot-building guestbook-bldg"></div>
          <div class="wm-spot-label">
            <strong>💌 방명록</strong>
            <small>마을 이웃에게 한 줄</small>
          </div>
        </button>

        <!-- 8) 숲속 구석 비밀 이스터에그 반짝이 -->
        <button type="button" class="wm-secret-star" style="left:1540px; top:325px;"
                data-action="trigger-secret-cat" title="숲속에 반짝이는 무언가가 있어요!" aria-label="숲속 비밀 반짝이">
          <span>✦</span>
        </button>
      </div>
      ${splitPanel ? '' : renderZoneTabs(state)}
      ${renderWorldWeatherFx()}
      ${splitPanel ? `<div class="split-ladder-layer" id="splitLadderLayer" aria-hidden="true">${renderSplitLadderSvg('left')}${renderSplitLadderSvg('right')}</div>` : ''}
      ${splitPanel ? `<div class="decor-split-top" id="decorSplitTop">${houseLandmarkHtml}</div>` : ''}
    </div>
  `;
}
