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
  ZONES, VILLAGE_X, VILLAGE_Y, TOTAL_WORLD_WIDTH, TOTAL_WORLD_HEIGHT, WORLD_CORNERS, WORLD_RENDER_SCALE,
  getZoneById, isZoneUnlocked, getNextLockedZone, canUnlockZone,
  getZoneIncomePerSec, getSeamMistCorners
} from '../zones.js';
import { isChristmasEventActive, getTreeStageInfo, getNextTreeCost, canMeetSanta, CHRISTMAS_PERIOD_LABEL, TREE_MAX_STAGE, CHRISTMAS_CAT_ID, XMAS_SPOT, XMAS_SPOT_SIZE } from '../christmas.js';
// v112: 크리스마스 트리 모달 안의 ✨ 겨울 별빛 시즌 패스 연결 버튼
import { renderChristmasSeasonPassButton } from './seasonPassView.js';
export { XMAS_SPOT, XMAS_SPOT_SIZE };
// v99: 존 전용 활동 버튼 칩 + 메인 마을 활성 버프 칩
import { renderActiveBuffChips, ZONE_ACTIVITY_INFO, getZoneActivityChipBadge } from '../zoneActivities.js';
// v101: 돌발 방문·깜짝 이벤트 — 존 안 참여 칩 + 메인 마을 1줄 안내 칩
import { renderZoneEventChip, renderVillageEventBanner, getActiveZoneEvent, getActiveZoneEventForZone } from '../zoneEvents.js';
// v102: 마스코트 스토리 퀘스트 — 마스코트 클릭 진입 + 보상 대기 `!` 배지
import { renderZoneQuestMascotBadge, getZoneQuestZoneSummary } from '../zoneQuests.js';
// v109: 마을 상단 날씨 보너스·오늘의 부탁·날씨 손님 칩 + 취향 간식 간식 모달
import { renderWorldCozyBar, renderSnackPicker } from './cozyView.js';
// v110: 마법 시설 강화 — 마을 입구 랜드마크 + 존 메뉴 타일
import { getTotalFacilityUpgrades, getTotalFacilityLevels } from '../facilityUpgrade.js';
import { renderZoneFacilityTile } from './facilityView.js';

// 수채화 아이콘 이미지 (없으면 이모지 폴백)
function zoneIconHtml(img, emoji, cls = 'zone-ico-img') {
  return img ? `<img class="${cls}" src="./${img}" alt="" draggable="false" loading="lazy" />` : `<span>${emoji}</span>`;
}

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


// ===== v84: 맵 확장 존 스트립 렌더 =====

// 존 배경: 마을과 같은 크기(1800x1260)·같은 동화 수채화 톤의 와이드 이미지.
// v98: CSS mask-image / mask-composite를 전면 제거하고, 부드러운 알파 페더(네 변·둥근 모서리)를
// 이미지 파일 자체(RGBA WebP)에 구워 두어 어떤 브라우저·기기에서도 똑같이 녹아든다.
// v106: 열린 존(is-unlocked)은 마을과 맞닿은 한 변의 페더를 없앤 '-open' 배경을 써서,
// 마을 배경의 페더가 그 위로 부드럽게 크로스패이드되게 한다(양쪽이 같이 투명해져 생기는
// 크림빛 안개 띠·고양이 가림 제거). 잠긴 존·월드 외곽은 기존 페더 배경을 그대로 쓴다.
const ZONE_OPEN_BG = {
  lab: 'assets/zones/zone-lab-open.webp',
  tent: 'assets/zones/zone-camp-open.webp',
  karaoke: 'assets/zones/zone-karaoke-open.webp',
  arcade: 'assets/zones/zone-arcade-open.webp'
};
function renderZoneBg(zone, unlocked = false) {
  if (!zone.bg) return '';
  const src = unlocked && ZONE_OPEN_BG[zone.id] ? ZONE_OPEN_BG[zone.id] : zone.bg;
  // 배경은 주소 그대로의 RGBA WebP를 즉시(eager) 불러오고, 마운트 뒤 JS가 미리 decode()한다
  return `<img class="zone-bg-img" src="./${src}" alt="" draggable="false" loading="eager" decoding="sync" fetchpriority="high" />`;
}

// v96: 존 마스코트 포즈 이미지 경로 (기존 고양이와 같은 pose-layer 세트)
// 캠핑장 존 id는 'tent'지만 마스코트 아트는 camp 계열이라 파일명이 mascot-camp_* 다.
const ZONE_MASCOT_FILE_KEY = { lab: 'lab', tent: 'camp', karaoke: 'karaoke', arcade: 'arcade' };
export function getZoneMascotPoseSrc(zoneId, pose) {
  const key = ZONE_MASCOT_FILE_KEY[zoneId] || zoneId;
  return `./assets/zones/cats/poses/mascot-${key}_${pose}.webp`;
}

// v104: 존 마스코트도 마을 산책 고양이(8종)와 똑같은 모션 파이프라인을 쓴다.
// room-cat-actor + 5포즈 opacity 레이어(앉기·윙크·걷기A·걷기B·달리기·낮잠) 구조 그대로,
// 움직임은 worldCats.js stepZoneMascots가 같은 상태 머신으로 구동한다(CSS 좌우 슬라이드/찢어지는 반전 제거).
function renderZoneMascotSvg(state, zone) {
  const m = zone.mascot;
  if (!m) return '';
  const poseLayer = (cls, pose) => `
          <div class="pose-layer pose-${cls}"><img class="pose-img" src="${getZoneMascotPoseSrc(zone.id, pose)}" alt="" draggable="false" decoding="sync" /></div>`;
  return `
    <button type="button" class="room-cat-actor world-cat-actor zone-mascot state-idle" data-mascot-zone="${zone.id}" data-action="open-zone-quest" data-zone="${zone.id}" aria-label="${m.mark} ${m.name} 마스코트 스토리 열기">
      ${renderZoneQuestMascotBadge(state, zone.id)}
      <div class="room-cat-shadow"></div>
      <div class="room-cat-body">
        <div class="room-cat-flip">
          <div class="cat-3d-torso has-poses">
            <div class="pose-layer pose-sit"><img class="room-cat-img zone-mascot-img" src="./${m.img}" alt="" draggable="false" decoding="sync" /></div>
            ${poseLayer('wink', 'wink')}
            ${poseLayer('walk-a', 'walk_a')}
            ${poseLayer('walk-b', 'walk_b')}
            ${poseLayer('run', 'run')}
            ${poseLayer('sleep', 'sleep')}
          </div>
        </div>
      </div>
      <span class="cat-emote-pop"></span>
      <span class="zone-mascot-name">${m.mark} ${m.name}</span>
    </button>`;
}

// v104: 비치한 시설·꾸미기 아이템을 흰색/점선 버튼 대신 실제 배경 위 물건으로 그린다.
// 자리는 zones.js의 slot.place(존 로컬 1800x1260 좌표), 그림은 option.art(투명 RGBA WebP).
function renderZonePlacedItem(slot, opt) {
  if (!opt || !slot || !slot.place) return '';
  // v105: 옵션별 예외 배치(opt.place)를 슬롯 기본 배치 위에 덮어쓴다 (예: 미러볼은 무대 지붕 중앙에 매달림)
  const place = opt.place ? { ...slot.place, ...opt.place } : slot.place;
  const art = opt.art || opt.img;
  const w = Math.round((place.w || 180) * (opt.artScale || 1));
  const center = place.anchor === 'center';
  const z = place.z != null ? place.z : Math.round(place.y);
  return `
      <div class="zone-placed zone-placed-${slot.kind || 'facility'}${center ? ' is-center' : ''}"
           data-placed-slot="${slot.id}" data-placed-item="${opt.id}"
           style="left:${place.x}px; top:${place.y}px; width:${w}px; z-index:${z};">
        <img class="zone-placed-img" src="./${art}" alt="${opt.name}" draggable="false" decoding="sync" />
      </div>`;
}

function renderZoneStrip(state, zone, renderNow = Date.now(), renderedRects = []) {
  const unlocked = isZoneUnlocked(state, zone.id);
  const items = state.zoneItems?.[zone.id] || {};
  const decor = state.zoneDecor?.[zone.id] || {};

  // v104: 슬롯별 '시설 짓기' 흰 점선 버튼 대신, 비치된 아이템만 배경 위 물건으로 놓는다
  const placedHtml = [
    ...zone.facilities.map(slot => renderZonePlacedItem(slot, slot.options.find(o => o.id === items[slot.id]))),
    ...zone.decor.map(slot => renderZonePlacedItem(slot, slot.options.find(o => o.id === decor[slot.id])))
  ].join('');

  // v104: 구역 제목(원목 간판) 하나가 존 메뉴 입구. 활동/퀘스트 알림이 있으면 `!` 배지를 단다
  const actBadge = unlocked ? getZoneActivityChipBadge(state, zone.id, renderNow) : null;
  const qSum = unlocked ? getZoneQuestZoneSummary(state, zone.id) : null;
  const signAlert = unlocked && (((actBadge && actBadge.tone !== 'wait')) || (qSum && qSum.readyCount > 0));
  const signSub = unlocked
    ? `${actBadge && actBadge.tone !== 'wait' ? actBadge.text + ' · ' : ''}메뉴 · +${getZoneIncomePerSec({ ...state, unlockedZones: [zone.id] })}/s`
    : '';

  let lockHtml = '';
  if (!unlocked) {
    const check = canUnlockZone(state, zone.id);
    const afford = check.ok;
    lockHtml = `
      <div class="zone-lock-overlay">
        ${renderZoneFog()}
        <div class="zone-lock-card dir-${zone.dir}">
          <div class="zone-lock-ico">${icon('lock')}</div>
          <h3>${zoneIconHtml(zone.tabIcon, zone.icon, 'zone-title-ico')} ${zone.name}</h3>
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
    <section class="zone-strip zone-${zone.id} dir-${zone.dir} ${unlocked ? 'is-unlocked' : 'is-locked'}"
             style="left:${zone.x}px; top:${zone.y}px; width:${zone.width}px; height:${zone.height}px;"
             aria-label="${zone.name}">
      ${renderZoneBg(zone, unlocked)}
      ${unlocked ? renderExposedMistRims(zone, renderedRects) : ''}
      ${unlocked ? `
        <button type="button" class="zone-sign" data-action="open-zone-panel" data-zone="${zone.id}"
                aria-label="${zone.name} 기능 메뉴 열기">
          <span class="zone-sign-nail nl" aria-hidden="true"></span>
          <span class="zone-sign-nail nr" aria-hidden="true"></span>
          <strong>${zoneIconHtml(zone.tabIcon, zone.icon, 'zone-title-ico')} ${zone.name}</strong>
          <small>${signSub}</small>
          <span class="zone-sign-badge" data-zone-sign-badge${signAlert ? '' : ' hidden'} aria-hidden="true">!</span>
        </button>
        ${renderZoneEventChip(state, zone.id, renderNow)}
        ${placedHtml}
        ${renderZoneMascotSvg(state, zone)}
      ` : lockHtml}
    </section>`;
}

// ===== v103: 미오픈 존 안개 경계 마감 =====
// v98에서 존 배경 알파 페더를 이미지에 구워 두었지만, 잠긴 존의 4변·모서리와 렌더된 마을/존의
// 바깥 외곽 변은 알파가 0으로 떨어지며 그 아래 캔버스 크림(#F3EFE1)이 직선 띠로 비쳤다
// (특히 PC 넓은 화면·최소 배율에서 절단면처럼 보임). CSS mask 없이 radial-gradient 다중
// 구름·안개 은행을 네 변·모서리에 겹쳐, 경계가 수채화 안개 속으로 자연스럽게 녹아들게 감싼다.
// 잠긴 존에는 4변+4모서리 안개 층(.zone-fog)이 깔리고, 존을 열면 그 층이 사라져 안개가 걷힌다.
// 열린 존·마을은 다른 렌더 사각형(마을/오픈 존/잠긴 미리보기)에 덮이지 않은 외곽 변에만
// 같은 안개 은행을 둔다(.zone-mist-rims, .village-mist-layer).
const MIST_CORNER_IDS = ['nw', 'ne', 'sw', 'se'];

function renderZoneFog() {
  return `
    <div class="zone-fog" aria-hidden="true">
      <div class="mist-edge mist-n" style="left:0;width:100%;"></div>
      <div class="mist-edge mist-s" style="left:0;width:100%;"></div>
      <div class="mist-edge mist-w" style="top:0;height:100%;"></div>
      <div class="mist-edge mist-e" style="top:0;height:100%;"></div>
      ${MIST_CORNER_IDS.map(c => `<div class="mist-corner mist-${c}"></div>`).join('')}
    </div>`;
}

// 실제로 월드에 그려지는 사각형(마을 + 오픈 존 + 다음 잠긴 존 미리보기)
function getRenderedRects(state) {
  const next = getNextLockedZone(state);
  const rects = [];
  for (const z of ZONES) {
    const shown = z.id === 'village' || isZoneUnlocked(state, z.id) || (next && z.id === next.id);
    if (!shown) continue;
    rects.push({ id: z.id, x: z.x, y: z.y, w: z.width, h: z.height });
  }
  return rects;
}

// 사각형의 한 변 중 다른 렌더 사각형에 덮이지 않은 구간(월드 외곽·안 그려진 존과 맞닿은 곳)
function getUncoveredSegments(rect, side, others) {
  const horizontal = side === 'n' || side === 's';
  const a = horizontal ? rect.x : rect.y;
  const b = horizontal ? rect.x + rect.w : rect.y + rect.h;
  const covers = [];
  for (const o of others) {
    let crosses = false;
    if (side === 'n') crosses = o.y < rect.y && o.y + o.h > rect.y;
    else if (side === 's') crosses = o.y < rect.y + rect.h && o.y + o.h > rect.y + rect.h;
    else if (side === 'w') crosses = o.x < rect.x && o.x + o.w > rect.x;
    else crosses = o.x < rect.x + rect.w && o.x + o.w > rect.x + rect.w;
    if (!crosses) continue;
    const oa = horizontal ? o.x : o.y;
    const ob = horizontal ? o.x + o.w : o.y + o.h;
    const lo = Math.max(a, oa);
    const hi = Math.min(b, ob);
    if (hi - lo > 1) covers.push([lo, hi]);
  }
  covers.sort((p, q) => p[0] - q[0]);
  const out = [];
  let cur = a;
  for (const [lo, hi] of covers) {
    if (lo - cur > 1) out.push([cur, Math.min(lo, b)]);
    if (hi > cur) cur = hi;
  }
  if (b - cur > 1) out.push([cur, b]);
  return out;
}

function renderExposedMist(rect, others) {
  const parts = [];
  for (const side of ['n', 's', 'w', 'e']) {
    const horizontal = side === 'n' || side === 's';
    const start = horizontal ? rect.x : rect.y;
    const end = horizontal ? rect.x + rect.w : rect.y + rect.h;
    for (const [lo, hi] of getUncoveredSegments(rect, side, others)) {
      // 월드 바깥 모서리(사각형의 끝)에 닿은 변은 안개가 모서리를 살짝 넘어 이어지게 60px 연장
      const padLo = lo - start < 2 ? 60 : 0;
      const padHi = end - hi < 2 ? 60 : 0;
      const len = (hi - lo) + padLo + padHi;
      if (len < 24) continue;
      const offset = lo - start - padLo;
      if (horizontal) {
        parts.push(`<div class="mist-edge mist-${side}" style="left:${Math.round(offset)}px;width:${Math.round(len)}px;"></div>`);
      } else {
        parts.push(`<div class="mist-edge mist-${side}" style="top:${Math.round(offset)}px;height:${Math.round(len)}px;"></div>`);
      }
    }
  }
  return parts.join('');
}

function renderExposedMistRims(zone, renderedRects) {
  const rect = { id: zone.id, x: zone.x, y: zone.y, w: zone.width, h: zone.height };
  const others = renderedRects.filter(r => r.id !== zone.id);
  const inner = renderExposedMist(rect, others);
  return inner ? `<div class="zone-mist-rims" aria-hidden="true">${inner}</div>` : '';
}

// 마을(중앙) 바깥 외곽 변 안개: 고양이(z10)·존 스트립(z5) 위, 마을 레이어(z12) 아래(z11)
function renderVillageMistLayer(renderedRects) {
  const v = renderedRects.find(r => r.id === 'village');
  if (!v) return '';
  const others = renderedRects.filter(r => r.id !== 'village');
  const inner = renderExposedMist(v, others);
  if (!inner) return '';
  return `<div class="village-mist-layer" style="left:${v.x}px; top:${v.y}px; width:${v.w}px; height:${v.h}px;" aria-hidden="true">${inner}</div>`;
}

// v97: 북서·북동·남서·남동 빈 모서리는 수채화 '구름 바다 · 안개 숲' 한 장(assets/world/corner-mist.webp)을
// 네 모서리에 미러 배치해 채운다. 그림 안의 숲 능선이 안쪽 모서리(마을·존 쪽)를 향하고, 가장자리는
// 알파 채널 자체에 베이크된 둥근 페더로 투명해져 월드 바탕의 안개 톤과 이음매 없이 이어진다.
// v98: CSS 배경·마스크 대신 개별 <img>로 그리고, 마을 네 모서리(십자·ㄱ자 교차점)에 정적 안개 구름을 겹친다.
// v106: 마을과 열린 존이 맞닿은 내부 경계에는 안개를 걷어 낸다 — 모서리 양쪽 존이 모두 열렸을 때는
// 그 교차점의 .seam-mist를 그리지 않고(잠긴 존이 하나라도 있으면 유지), 월드 바깥 모서리 타일은 항상 둔다.
function renderCornerFog(state) {
  const tiles = WORLD_CORNERS.map(c => `
    <div class="corner-scene corner-${c.id}" style="left:${c.x}px; top:${c.y}px; width:${c.width}px; height:${c.height}px;" aria-hidden="true">
      <img class="corner-mist-img" src="./assets/world/corner-mist.webp" alt="" draggable="false" loading="eager" decoding="sync" fetchpriority="high" />
    </div>`).join('');
  const keep = new Set(getSeamMistCorners(state));
  const seams = [
    ['nw', VILLAGE_X, VILLAGE_Y],
    ['ne', VILLAGE_X + WORLD_WIDTH, VILLAGE_Y],
    ['sw', VILLAGE_X, VILLAGE_Y + WORLD_HEIGHT],
    ['se', VILLAGE_X + WORLD_WIDTH, VILLAGE_Y + WORLD_HEIGHT]
  ]
    .filter(([id]) => keep.has(id))
    .map(([id, x, y]) => `<div class="seam-mist seam-${id}" style="left:${x}px; top:${y}px;" aria-hidden="true"></div>`).join('');
  return tiles + seams;
}

// 오픈된 존 + 다음 잠긴 존(미리보기)까지만 렌더한다
export function renderZoneStrips(state, renderNow = Date.now(), renderedRects = []) {
  const next = getNextLockedZone(state);
  return ZONES
    .filter(z => z.id !== 'village' && (isZoneUnlocked(state, z.id) || (next && z.id === next.id)))
    .map(z => renderZoneStrip(state, z, renderNow, renderedRects))
    .join('');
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
        <div class="zone-opt-ico">${zoneIconHtml(opt.art || opt.img, opt.icon, 'zone-opt-img')}</div>
        <div class="zone-opt-body">
          <div class="zone-opt-name">${opt.name}</div>
          <div class="zone-opt-desc">${opt.desc || ''} <strong>+${opt.jellyPerSec}/s</strong></div>
        </div>
        ${btn}
      </div>`;
  };

  // v104: 구역 제목(간판)을 누르면 열리는 존 기능 메뉴 — 활동·도감·퀘스트·이벤트·시설·꾸미기를 한곳에 모은다
  const panelNow = Date.now();
  const actInfo = ZONE_ACTIVITY_INFO[zone.id];
  const actBadge = getZoneActivityChipBadge(state, zone.id, panelNow);
  const activeEv = getActiveZoneEventForZone(state, zone.id, panelNow);
  const qSum = getZoneQuestZoneSummary(state, zone.id);
  const menuHtml = `
        <div class="zp-menu" role="group" aria-label="${zone.name} 기능 메뉴">
          ${actInfo ? `
          <button type="button" class="zp-tile zp-tile-main" data-action="open-zone-activity" data-zone="${zone.id}">
            <span class="zp-tile-ico" aria-hidden="true">${actInfo.icon}</span>
            <span class="zp-tile-text"><strong>${actInfo.chipLabel}</strong><small>${actInfo.chipSub}</small></span>
            ${actBadge ? `<span class="zp-tile-badge ${actBadge.tone}">${actBadge.text}</span>` : ''}
          </button>` : ''}
          ${renderZoneFacilityTile(state, zone.id)}
          <button type="button" class="zp-tile" data-action="open-zone-codex" data-tab="${zone.id}">
            <span class="zp-tile-ico" aria-hidden="true">📖</span>
            <span class="zp-tile-text"><strong>수집 도감</strong><small>${zone.shortName} 한정 수집품</small></span>
          </button>
          <button type="button" class="zp-tile" data-action="open-zone-quest" data-zone="${zone.id}">
            <span class="zp-tile-ico" aria-hidden="true">📜</span>
            <span class="zp-tile-text"><strong>마스코트 스토리</strong><small>${qSum ? `${qSum.claimedCount}/${qSum.total} 완료${qSum.readyCount ? ` · 보상 ${qSum.readyCount}` : ''}` : '3화 퀘스트'}</small></span>
            ${qSum && qSum.readyCount > 0 ? '<span class="zp-tile-badge ready">!</span>' : ''}
          </button>
          ${activeEv ? `
          <button type="button" class="zp-tile zp-tile-event" data-action="open-zone-event" data-zone="${zone.id}" data-event-id="${activeEv.id}">
            <span class="zp-tile-ico" aria-hidden="true">${activeEv.template.icon}</span>
            <span class="zp-tile-text"><strong>${activeEv.template.title}</strong><small>깜짝 이벤트 참여</small></span>
          </button>` : ''}
        </div>`;

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card modal-pop zone-panel-modal">
        <div class="zone-panel-head">
          <div>
            <h3>${zoneIconHtml(zone.tabIcon, zone.icon, 'zone-title-ico')} ${zone.name}</h3>
            <p>${zone.desc} · 마스코트 ${zone.mascot ? `${zone.mascot.mark} ${zone.mascot.name}` : ''}</p>
          </div>
          <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${icon('close')}</button>
        </div>
        <div class="zone-panel-body">
          ${menuHtml}
          <h4>🏗️ 시설 (슬롯마다 2종 중 택1 · 보유한 시설은 무료로 교체)</h4>
          ${zone.facilities.map(slot => `
            <div class="zone-slot-group">
              <div class="zone-slot-group-name">${zoneIconHtml(slot.img, slot.icon, 'zone-group-ico')} ${slot.name}</div>
              ${slot.options.map(opt => optionCard('facility', slot, opt, items[slot.id], ownedItems)).join('')}
            </div>`).join('')}
          <h4>🎨 꾸미기 (벽·바닥 장식)</h4>
          ${zone.decor.map(slot => `
            <div class="zone-slot-group">
              <div class="zone-slot-group-name">${zoneIconHtml(slot.img, slot.icon, 'zone-group-ico')} ${slot.name}</div>
              ${slot.options.map(opt => optionCard('decor', slot, opt, decor[slot.id], ownedDecor)).join('')}
            </div>`).join('')}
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
    state, activeFloor, showSnacks, showDecorPanel, activeDecorCat, previewFurnId, snackTargetCatId
  } = ctx;

  if (!showSnacks && !showDecorPanel) return '';

  const currentFloorObj = HOUSE_FLOORS.find(f => f.id === activeFloor) || HOUSE_FLOORS[0];
  const floorEquipped = getEquippedForFloor(state, activeFloor);

  if (showSnacks) {
    return `
      <div class="world-drawer-sheet snack-drawer card">
        <div class="snack-drawer-header">
          <span>${icon('fish')} 간식 챙겨주기 <small>포만감 100% 회복 · 취향 간식 EXP ×1.5</small></span>
          <button type="button" class="icon-close-btn" data-action="toggle-snacks" aria-label="닫기">${icon('close')}</button>
        </div>
        ${renderSnackPicker(state, snackTargetCatId || 'all')}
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

// v108: 우측 확대/축소 바 제거 — 모바일은 핀치, PC는 마우스 휠로 조절한다.

// 크리스마스 이벤트 모달 — 트리 장식 단계 올리기 + 산타냥 만나기
export function renderChristmasModal(state) {
  const info = getTreeStageInfo(state);
  const cost = getNextTreeCost(state);
  const owned = (state.ownedCats || []).includes(CHRISTMAS_CAT_ID);
  const meet = canMeetSanta(state);
  const jelly = Math.floor(state.jelly || 0);
  return `
  <div class="modal-backdrop" data-modal-backdrop="true">
    <div class="modal-card modal-pop christmas-modal" role="dialog" aria-label="크리스마스 이벤트">
      <button type="button" class="icon-close-btn xmas-close" data-action="close-modal" aria-label="닫기">✕</button>
      <div class="xmas-badge">🎄 기간 한정 · ${CHRISTMAS_PERIOD_LABEL}</div>
      <h3>마을 크리스마스 트리 키우기</h3>
      <div class="xmas-tree-wrap stage-${info.stage}">
        <img src="${info.img}" alt="${info.name}" class="xmas-tree-img" draggable="false" decoding="sync" />
        ${info.stage >= TREE_MAX_STAGE ? `<img src="./assets/christmas/poses/santany_wink.webp" alt="산타냥" class="xmas-tree-santa" draggable="false" decoding="sync" />` : ''}
      </div>
      <div class="xmas-stage-name">${info.name} <small>(${info.stage + 1}/${TREE_MAX_STAGE + 1}단계)</small></div>
      <p class="modal-desc xmas-desc">${info.desc}</p>
      <div class="xmas-progress" aria-label="트리 성장 단계">${[0,1,2,3].map(i => `<span class="${i <= info.stage ? 'on' : ''}"></span>`).join('')}</div>
      ${cost !== null ? `
        <button type="button" class="modal-primary-btn xmas-btn ${jelly >= cost ? '' : 'disabled'}" data-action="christmas-upgrade-tree">
          🐾 젤리 ${formatNum(cost)}개로 장식하기 <small class="xmas-btn-sub">(보유 ${formatNum(jelly)})</small>
        </button>` : ''}
      ${meet ? `
        <div class="xmas-santa">
          <img src="./assets/christmas/santany.webp" alt="산타냥" class="xmas-santa-img" draggable="false" decoding="sync" />
          <div class="xmas-santa-body">
            <p>선물 상자를 안은 <strong>산타냥</strong>이 찾아왔어요!</p>
            <button type="button" class="modal-primary-btn xmas-btn santa" data-action="christmas-meet-santa">🎁 산타냥 맞이하기</button>
          </div>
        </div>` : ''}
      ${owned ? '<p class="xmas-owned">🎅 산타냥이 셰어하우스 가족이 됐어요. 4층 존 라운지와 마을 산책에서 만나요!</p>' : (cost !== null ? '<p class="xmas-hint">트리를 완성하면 기간 한정 고양이 산타냥을 만날 수 있어요.</p>' : '')}
      ${renderChristmasSeasonPassButton(state)}
    </div>
  </div>`;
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
            ${renderActiveBuffChips(state)}
          </div>`}

          <div class="wm-floor-tabs">
            ${HOUSE_FLOORS.map(f => {
              const unlocked = unlockedFloors.includes(f.id);
              const isActive = activeFloor === f.id;
              return `
                <button type="button" class="floor-tab ${isActive ? 'active' : ''} ${unlocked ? '' : 'locked'}"
                        data-action="select-floor" data-floor="${f.id}">
                  <span class="ft-label">${f.shortName}</span>
                  ${unlocked ? '' : `<span class="floor-lock-star"${f.id === 'lounge' ? ' title="첫 존을 열면 자동으로 열려요"' : ''}>${icon('lock')}${f.id === 'lounge' ? '' : f.unlockStars}</span>`}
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

  const eventNow = Date.now();
  const activeEvent = getActiveZoneEvent(state, eventNow);
  const renderedRects = getRenderedRects(state);
  const facTotalUp = getTotalFacilityUpgrades(state);
  const facTotalLv = getTotalFacilityLevels(state);

  return `
    <div class="world-viewport period-${period}" id="worldViewport">
      <!-- v109: 상단 컴팩트 칩 묶음 — 돌발 이벤트 1줄 안내 + 날씨 보너스 · 오늘의 부탁 · 날씨 손님 -->
      <div class="wm-top-chips" id="wmTopChips">
        <div class="wm-event-banner-slot" id="wmEventBannerSlot" data-sig="${activeEvent ? activeEvent.id : ''}">${renderVillageEventBanner(state, eventNow)}</div>
        <div class="wm-cozy-bar-slot" id="wmCozyBarSlot">${renderWorldCozyBar(state, ctx)}</div>
      </div>
      <!-- v98: 월드 캔버스는 4840x3220 그대로 두되, 이 래퍼가 0.84배로 합성해 실제 렌더 크기를 4096px 이하로 묶는다 -->
      <div class="world-scale" id="worldScale" style="transform:scale(${WORLD_RENDER_SCALE});">
      <div class="world-canvas" id="worldCanvas" style="width:${TOTAL_WORLD_WIDTH}px; height:${TOTAL_WORLD_HEIGHT}px;">
        ${renderCornerFog(state)}
        ${renderZoneStrips(state, eventNow, renderedRects)}
        ${renderVillageMistLayer(renderedRects)}
        <!-- v106: 마을 배경은 산책 고양이(z10) 아래·존 배경(z5) 위(z9)에 따로 둔다(고양이가 배경에 가려지지 않게) -->
        <div class="village-bg-layer" style="left:${VILLAGE_X}px; top:${VILLAGE_Y}px; width:${WORLD_WIDTH}px; height:${WORLD_HEIGHT}px;" aria-hidden="true">
          <img class="village-bg-img" src="./assets/world/village-bg.webp" alt="" draggable="false" loading="eager" decoding="sync" fetchpriority="high" />
        </div>
        <div class="village-layer" style="left:${VILLAGE_X}px; top:${VILLAGE_Y}px; width:${WORLD_WIDTH}px; height:${WORLD_HEIGHT}px;">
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
            <img src="./assets/furniture/cauldron_main.webp" alt="마법의 가마솥" class="wm-cauldron-img" draggable="false"
                 onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
            <span class="wm-emoji-fallback" style="display:none;">🍲</span>
          </div>
          <div class="wm-spot-label">
            <strong>마법의 가마솥</strong>
            <small>5×5 머지 요리 · 주문 배달</small>
          </div>
        </button>

        <!-- 2-2) v110: 마법 시설 강화 입구 (가마솥과 방명록 사이 빈 잔디) — v111: 수채화 공방 아트로 마감 -->
        <button type="button" class="wm-landmark wm-facility-spot"
                data-action="open-facility-upgrade" aria-label="마법 시설 강화 열기">
          <div class="wm-spot-building facility-bldg">
            ${facTotalUp > 0 ? `<span class="wm-facility-lv" title="총 시설 레벨 ${facTotalLv} · 강화 ${facTotalUp}회">강화 ${facTotalUp}회</span>` : ''}
          </div>
          <div class="wm-spot-label">
            <strong>시설 강화</strong>
            <small>가마솥 · 쉼터 · 존 시설</small>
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


        ${isChristmasEventActive() ? (() => { const ti = getTreeStageInfo(state); const meetNow = canMeetSanta(state); return `
        <button type="button" class="wm-landmark wm-xmas-spot stage-${ti.stage}"
                style="left:${XMAS_SPOT.x}px; top:${XMAS_SPOT.y}px;"
                data-action="open-christmas" aria-label="크리스마스 트리 이벤트 열기">
          <span class="wm-xmas-pill ${meetNow ? 'rose' : 'amber'}">${meetNow ? '🎅 산타냥 도착!' : '🎄 기간 한정'}</span>
          <div class="wm-xmas-art">
            <img src="${ti.img}" alt="${ti.name}" class="wm-xmas-tree-img" draggable="false" decoding="sync" />
            ${ti.stage >= TREE_MAX_STAGE ? `<img src="./assets/christmas/santany.webp" alt="산타냥" class="wm-xmas-cat-img" draggable="false" decoding="sync" />` : ''}
          </div>
          <div class="wm-spot-label">
            <strong>크리스마스 트리</strong>
            <small>눌러서 장식하기</small>
          </div>
        </button>`; })() : ''}

        <!-- 8) 숲속 구석 비밀 이스터에그 반짝이 -->
        <button type="button" class="wm-secret-star" style="left:1540px; top:325px;"
                data-action="trigger-secret-cat" title="숲속에 반짝이는 무언가가 있어요!" aria-label="숲속 비밀 반짝이">
          <span>✦</span>
        </button>
        </div>
        <div class="world-cats-mount" id="worldCatsMount"></div>
      </div>
      </div>
      ${renderWorldWeatherFx()}
      ${splitPanel ? `<div class="split-ladder-layer" id="splitLadderLayer" aria-hidden="true">${renderSplitLadderSvg('left')}${renderSplitLadderSvg('right')}</div>` : ''}
      ${splitPanel ? `<div class="decor-split-top" id="decorSplitTop">${houseLandmarkHtml}</div>` : ''}
    </div>
  `;
}
