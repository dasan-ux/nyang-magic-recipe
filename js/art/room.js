// 냥이네 마법의 레시피 - 고양이와 스프 수채화 동화책 톤 1/2/3층 인테리어 & 액션 포즈 룸 렌더러

import { CATS, FURNITURE, getCatDisplayName, getCatCareStatus, getEquippedForFloor } from '../data.js';
import { renderCostumeOverlay, getCostumePoseAnchors } from './cats.js';
import { renderRoomWeatherFx } from '../weatherSky.js';

// 고양이와 스프 수채화 손그림 톤 공통 상수
const STORY_INK = '#5A3E30';
const SOFT_SHADOW = 'drop-shadow(0 5px 8px rgba(90, 62, 48, 0.22))';
const WARM_GLOW = 'drop-shadow(0 0 10px rgba(255, 224, 138, 0.55))';

// 1층 중앙 마법 가마솥 수채화 PNG 경로
export const CAULDRON_PNG = './assets/furniture/cauldron_main.png';

// 실제 catalog.js ID 기준 수채화 가구 PNG 매핑 테이블
// (해당 경로에 PNG 파일을 올리면 코드 수정 없이 자동 반영, 아직 없으면 기존 SVG 자동 유지)
export const FURNITURE_PNG_MAP = {
  // 창문 · 커튼
  win_basic:                  './assets/furniture/win_basic.png',
  win_lace:                   './assets/furniture/win_lace.png',
  win_arch:                   './assets/furniture/win_arch.png',
  win_flower:                 './assets/furniture/win_flower.png',
  win_chiffon:                './assets/furniture/win_chiffon.png',
  win_gingham:                './assets/furniture/win_gingham.png',
  win_starlight:              './assets/furniture/win_starlight.png',
  win_stained:                './assets/furniture/win_stained.png',
  win_sakura:                 './assets/furniture/win_sakura.png',
  win_french:                 './assets/furniture/win_french.png',
  win_velvet:                 './assets/furniture/win_velvet.png',
  win_blind:                  './assets/furniture/win_blind.png',
  win_ivy:                    './assets/furniture/win_ivy.png',
  win_dreamcatcher:           './assets/furniture/win_dreamcatcher.png',
  win_pompom:                 './assets/furniture/win_pompom.png',
  win_macrame:                './assets/furniture/win_macrame.png',
  win_sunflower:              './assets/furniture/win_sunflower.png',
  win_camellia:               './assets/furniture/win_camellia.png',
  win_raindrop:               './assets/furniture/win_raindrop.png',
  win_canopy:                 './assets/furniture/win_canopy.png',
  hidden_furn_moon_window:    './assets/furniture/hidden_furn_moon_window.png',
  // v73 창문 · 커튼 수채화 PNG 20종
  win_round:                  './assets/furniture/win_round.png',
  win_bay:                    './assets/furniture/win_bay.png',
  win_cross:                  './assets/furniture/win_cross.png',
  win_heart:                  './assets/furniture/win_heart.png',
  win_stripe:                 './assets/furniture/win_stripe.png',
  win_bamboo:                 './assets/furniture/win_bamboo.png',
  win_cloud:                  './assets/furniture/win_cloud.png',
  win_rainbow:                './assets/furniture/win_rainbow.png',
  win_frost:                  './assets/furniture/win_frost.png',
  win_seaside:                './assets/furniture/win_seaside.png',
  win_fairy:                  './assets/furniture/win_fairy.png',
  win_scallop:                './assets/furniture/win_scallop.png',
  win_herb:                   './assets/furniture/win_herb.png',
  win_tea:                    './assets/furniture/win_tea.png',
  win_butterfly:              './assets/furniture/win_butterfly.png',
  win_cat:                    './assets/furniture/win_cat.png',
  win_prism:                  './assets/furniture/win_prism.png',
  win_bird:                   './assets/furniture/win_bird.png',
  win_firefly:                './assets/furniture/win_firefly.png',
  win_wreath:                 './assets/furniture/win_wreath.png',

  // 캣타워 · 숨숨집
  tower_box:                  './assets/furniture/tower_box.png',
  tower_wood:                 './assets/furniture/tower_wood.png',
  tower_berry:                './assets/furniture/tower_berry.png',
  tower_cloud:                './assets/furniture/tower_cloud.png',
  tower_sakura:               './assets/furniture/tower_sakura.png',
  tower_cheese:               './assets/furniture/tower_cheese.png',
  tower_bread:                './assets/furniture/tower_bread.png',
  tower_donut:                './assets/furniture/tower_donut.png',
  tower_mushroom:             './assets/furniture/tower_mushroom.png',
  tower_macaron:              './assets/furniture/tower_macaron.png',
  tower_honey:                './assets/furniture/tower_honey.png',
  tower_melon:                './assets/furniture/tower_melon.png',
  tower_pumpkin:              './assets/furniture/tower_pumpkin.png',
  tower_observatory:          './assets/furniture/tower_observatory.png',
  tower_teacup:               './assets/furniture/tower_teacup.png',
  tower_tent:                 './assets/furniture/tower_tent.png',
  tower_hammock:              './assets/furniture/tower_hammock.png',
  tower_castle:               './assets/furniture/tower_castle.png',
  tower_shell:                './assets/furniture/tower_shell.png',
  tower_palace:               './assets/furniture/tower_palace.png',
  hidden_furn_crystal_tower:  './assets/furniture/hidden_furn_crystal_tower.png',
  // v73 캣타워 · 숨숨집 수채화 PNG 20종
  tower_icecream:             './assets/furniture/tower_icecream.png',
  tower_pudding:              './assets/furniture/tower_pudding.png',
  tower_cupcake:              './assets/furniture/tower_cupcake.png',
  tower_cookie:               './assets/furniture/tower_cookie.png',
  tower_teapot:               './assets/furniture/tower_teapot.png',
  tower_book:                 './assets/furniture/tower_book.png',
  tower_train:                './assets/furniture/tower_train.png',
  tower_carousel:             './assets/furniture/tower_carousel.png',
  tower_apple:                './assets/furniture/tower_apple.png',
  tower_igloo:                './assets/furniture/tower_igloo.png',
  tower_lantern:              './assets/furniture/tower_lantern.png',
  tower_gazebo:               './assets/furniture/tower_gazebo.png',
  tower_rainbow:              './assets/furniture/tower_rainbow.png',
  tower_cherry:               './assets/furniture/tower_cherry.png',
  tower_peach:                './assets/furniture/tower_peach.png',
  tower_circus:               './assets/furniture/tower_circus.png',
  tower_pinwheel:             './assets/furniture/tower_pinwheel.png',
  tower_letter:               './assets/furniture/tower_letter.png',
  tower_boat:                 './assets/furniture/tower_boat.png',
  tower_planet:               './assets/furniture/tower_planet.png',

  // 러그 · 쿠션
  rug_knit:                   './assets/furniture/rug_knit.png',
  rug_paw:                    './assets/furniture/rug_paw.png',
  rug_flower:                 './assets/furniture/rug_flower.png',
  rug_quilt:                  './assets/furniture/rug_quilt.png',
  rug_cloud:                  './assets/furniture/rug_cloud.png',
  rug_rainbow:                './assets/furniture/rug_rainbow.png',
  rug_picnic:                 './assets/furniture/rug_picnic.png',
  rug_bear:                   './assets/furniture/rug_bear.png',
  rug_sunflower:              './assets/furniture/rug_sunflower.png',
  rug_sakura:                 './assets/furniture/rug_sakura.png',
  rug_zodiac:                 './assets/furniture/rug_zodiac.png',
  rug_persian:                './assets/furniture/rug_persian.png',
  rug_lemon:                  './assets/furniture/rug_lemon.png',
  rug_croissant:              './assets/furniture/rug_croissant.png',
  rug_donut:                  './assets/furniture/rug_donut.png',
  rug_macaron:                './assets/furniture/rug_macaron.png',
  rug_velvet:                 './assets/furniture/rug_velvet.png',
  rug_cotton:                 './assets/furniture/rug_cotton.png',
  rug_moonlace:               './assets/furniture/rug_moonlace.png',
  hidden_furn_cloud_rug:      './assets/furniture/hidden_furn_cloud_rug.png',
  // v73 러그 · 쿠션 수채화 PNG 20종
  rug_clover:                 './assets/furniture/rug_clover.png',
  rug_peach:                  './assets/furniture/rug_peach.png',
  rug_heart:                  './assets/furniture/rug_heart.png',
  rug_cookie:                 './assets/furniture/rug_cookie.png',
  rug_watermelon:             './assets/furniture/rug_watermelon.png',
  rug_avocado:                './assets/furniture/rug_avocado.png',
  rug_bunny:                  './assets/furniture/rug_bunny.png',
  rug_cherry:                 './assets/furniture/rug_cherry.png',
  rug_fish:                   './assets/furniture/rug_fish.png',
  rug_fox:                    './assets/furniture/rug_fox.png',
  rug_maple:                  './assets/furniture/rug_maple.png',
  rug_acorn:                  './assets/furniture/rug_acorn.png',
  rug_pudding:                './assets/furniture/rug_pudding.png',
  rug_snowman:                './assets/furniture/rug_snowman.png',
  rug_tulip:                  './assets/furniture/rug_tulip.png',
  rug_sushi:                  './assets/furniture/rug_sushi.png',
  rug_sheep:                  './assets/furniture/rug_sheep.png',
  rug_penguin:                './assets/furniture/rug_penguin.png',
  rug_star:                   './assets/furniture/rug_star.png',
  rug_swan:                   './assets/furniture/rug_swan.png',

  // 화분 · 조명
  plant_tulip:                './assets/furniture/plant_tulip.png',
  plant_lamp:                 './assets/furniture/plant_lamp.png',
  plant_fairy:                './assets/furniture/plant_fairy.png',
  plant_monstera:             './assets/furniture/plant_monstera.png',
  plant_sakura:               './assets/furniture/plant_sakura.png',
  plant_cactus:               './assets/furniture/plant_cactus.png',
  plant_lavender:             './assets/furniture/plant_lavender.png',
  plant_sunflower:            './assets/furniture/plant_sunflower.png',
  plant_rose:                 './assets/furniture/plant_rose.png',
  plant_mushroom:             './assets/furniture/plant_mushroom.png',
  plant_projector:            './assets/furniture/plant_projector.png',
  plant_neoncat:              './assets/furniture/plant_neoncat.png',
  plant_candle:               './assets/furniture/plant_candle.png',
  plant_stained:              './assets/furniture/plant_stained.png',
  plant_lantern:              './assets/furniture/plant_lantern.png',
  plant_chandelier:           './assets/furniture/plant_chandelier.png',
  plant_firefly:              './assets/furniture/plant_firefly.png',
  plant_snowtree:             './assets/furniture/plant_snowtree.png',
  plant_sungarland:           './assets/furniture/plant_sungarland.png',
  hidden_furn_fairy_tree:     './assets/furniture/hidden_furn_fairy_tree.png',
  // v73 화분 · 조명 수채화 PNG 20종
  plant_herb:                 './assets/furniture/plant_herb.png',
  plant_clover:               './assets/furniture/plant_clover.png',
  plant_fern:                 './assets/furniture/plant_fern.png',
  plant_bamboo:               './assets/furniture/plant_bamboo.png',
  plant_lucky:                './assets/furniture/plant_lucky.png',
  plant_orchid:               './assets/furniture/plant_orchid.png',
  plant_peony:                './assets/furniture/plant_peony.png',
  plant_citrus:               './assets/furniture/plant_citrus.png',
  plant_strawberry:           './assets/furniture/plant_strawberry.png',
  plant_lily:                 './assets/furniture/plant_lily.png',
  plant_olive:                './assets/furniture/plant_olive.png',
  plant_bonsai:               './assets/furniture/plant_bonsai.png',
  plant_pine:                 './assets/furniture/plant_pine.png',
  plant_palm:                 './assets/furniture/plant_palm.png',
  plant_venus:                './assets/furniture/plant_venus.png',
  plant_jellylamp:            './assets/furniture/plant_jellylamp.png',
  plant_cloudlamp:            './assets/furniture/plant_cloudlamp.png',
  plant_starlamp:             './assets/furniture/plant_starlamp.png',
  plant_camper:               './assets/furniture/plant_camper.png',
  plant_aurora:               './assets/furniture/plant_aurora.png',

  // 작은 소품
  prop_yarn:                  './assets/furniture/prop_yarn.png',
  prop_tea:                   './assets/furniture/prop_tea.png',
  prop_books:                 './assets/furniture/prop_books.png',
  prop_musicbox:              './assets/furniture/prop_musicbox.png',
  prop_turntable:             './assets/furniture/prop_turntable.png',
  prop_easel:                 './assets/furniture/prop_easel.png',
  prop_coffee:                './assets/furniture/prop_coffee.png',
  prop_cookiejar:             './assets/furniture/prop_cookiejar.png',
  prop_piggybank:             './assets/furniture/prop_piggybank.png',
  prop_diffuser:              './assets/furniture/prop_diffuser.png',
  prop_knitting:              './assets/furniture/prop_knitting.png',
  prop_jewelry:               './assets/furniture/prop_jewelry.png',
  prop_fountain:              './assets/furniture/prop_fountain.png',
  prop_snowglobe:             './assets/furniture/prop_snowglobe.png',
  prop_clock:                 './assets/furniture/prop_clock.png',
  prop_taiyaki:               './assets/furniture/prop_taiyaki.png',
  prop_cakestand:             './assets/furniture/prop_cakestand.png',
  prop_telescope:             './assets/furniture/prop_telescope.png',
  prop_crystalball:           './assets/furniture/prop_crystalball.png',
  prop_recipebook:            './assets/furniture/prop_recipebook.png',
  hidden_furn_golden_cauldron: './assets/furniture/hidden_furn_golden_cauldron.png',
  // v73 작은 소품 수채화 PNG 20종
  prop_windchime:             './assets/furniture/prop_windchime.png',
  prop_watering:              './assets/furniture/prop_watering.png',
  prop_fishtank:              './assets/furniture/prop_fishtank.png',
  prop_globe:                 './assets/furniture/prop_globe.png',
  prop_radio:                 './assets/furniture/prop_radio.png',
  prop_camera:                './assets/furniture/prop_camera.png',
  prop_jam:                   './assets/furniture/prop_jam.png',
  prop_milktea:               './assets/furniture/prop_milktea.png',
  prop_flowerframe:           './assets/furniture/prop_flowerframe.png',
  prop_bakery:                './assets/furniture/prop_bakery.png',
  prop_pancake:               './assets/furniture/prop_pancake.png',
  prop_typewriter:            './assets/furniture/prop_typewriter.png',
  prop_gumball:               './assets/furniture/prop_gumball.png',
  prop_terrarium:             './assets/furniture/prop_terrarium.png',
  prop_telephone:             './assets/furniture/prop_telephone.png',
  prop_tarot:                 './assets/furniture/prop_tarot.png',
  prop_compass:               './assets/furniture/prop_compass.png',
  prop_catkey:                './assets/furniture/prop_catkey.png',
  prop_treasure:              './assets/furniture/prop_treasure.png',
  prop_potion:                './assets/furniture/prop_potion.png',
  // 벽지 · 테마 (v63 수채화 PNG 21종)
  wall_cream:                './assets/furniture/wall_cream.png',
  wall_peach:                './assets/furniture/wall_peach.png',
  wall_mint:                 './assets/furniture/wall_mint.png',
  wall_lavender:             './assets/furniture/wall_lavender.png',
  wall_strawberry:           './assets/furniture/wall_strawberry.png',
  wall_lemon:                './assets/furniture/wall_lemon.png',
  wall_sakura:               './assets/furniture/wall_sakura.png',
  wall_forest:               './assets/furniture/wall_forest.png',
  wall_sunset:               './assets/furniture/wall_sunset.png',
  wall_midnight:             './assets/furniture/wall_midnight.png',
  wall_vanilla:              './assets/furniture/wall_vanilla.png',
  wall_milktea:              './assets/furniture/wall_milktea.png',
  wall_pistachio:            './assets/furniture/wall_pistachio.png',
  wall_coral:                './assets/furniture/wall_coral.png',
  wall_snow:                 './assets/furniture/wall_snow.png',
  wall_rose:                 './assets/furniture/wall_rose.png',
  wall_wood:                 './assets/furniture/wall_wood.png',
  wall_castle:               './assets/furniture/wall_castle.png',
  wall_champagne:            './assets/furniture/wall_champagne.png',
  wall_aurora:               './assets/furniture/wall_aurora.png',
  hidden_furn_aurora_wall:    './assets/furniture/hidden_furn_aurora_wall.png',
  // v73 벽지 · 테마 수채화 PNG 20종
  wall_matcha:                './assets/furniture/wall_matcha.png',
  wall_cottoncandy:           './assets/furniture/wall_cottoncandy.png',
  wall_bluebell:              './assets/furniture/wall_bluebell.png',
  wall_apricot:               './assets/furniture/wall_apricot.png',
  wall_meadow:                './assets/furniture/wall_meadow.png',
  wall_cloudnine:             './assets/furniture/wall_cloudnine.png',
  wall_honey:                 './assets/furniture/wall_honey.png',
  wall_blueberry:             './assets/furniture/wall_blueberry.png',
  wall_clover:                './assets/furniture/wall_clover.png',
  wall_ocean:                 './assets/furniture/wall_ocean.png',
  wall_pearl:                 './assets/furniture/wall_pearl.png',
  wall_autumn:                './assets/furniture/wall_autumn.png',
  wall_knit:                  './assets/furniture/wall_knit.png',
  wall_sunroom:               './assets/furniture/wall_sunroom.png',
  wall_cafe:                  './assets/furniture/wall_cafe.png',
  wall_marble:                './assets/furniture/wall_marble.png',
  wall_starrydance:           './assets/furniture/wall_starrydance.png',
  wall_lullaby:               './assets/furniture/wall_lullaby.png',
  wall_cinnamon:              './assets/furniture/wall_cinnamon.png',
  wall_hydrangea:             './assets/furniture/wall_hydrangea.png',
};

// 아직 업로드되지 않은 PNG를 기억해 재렌더링 시 깜빡임/404 반복 방지
function getMissingPngSet() {
  if (typeof window === 'undefined') return new Set();
  if (!window.__nyangMissingFurn) window.__nyangMissingFurn = new Set();
  return window.__nyangMissingFurn;
}

// ===== v70: 방 가구 드래그 배치 — 카테고리별 기본 박스(중앙 기준 %)와 이동 가능 영역 =====
// zone 'wall'  : 벽면(위쪽 0~64%) 안에서만 이동 (창문·천장 가랜드)
// zone 'floor' : 바닥·방 내부 영역 안에서만 이동 (러그·캣타워·화분·소품)
export const FURN_BOXES = {
  window:         { left: 50, top: 30, w: 46, h: 40, zone: 'wall' },
  plant_garland:  { left: 50, top: 7,  w: 70, h: 10, zone: 'wall' },
  cattower_box:   { left: 16, top: 60, w: 22, h: 30, zone: 'floor' },
  cattower_tall:  { left: 16, top: 55, w: 24, h: 44, zone: 'floor' },
  rug:            { left: 50, top: 81, w: 62, h: 36, zone: 'floor' },
  plant_lamp:     { left: 86, top: 58, w: 17, h: 30, zone: 'floor' },
  plant:          { left: 86, top: 58, w: 17, h: 30, zone: 'floor' },
  prop:           { left: 72, top: 66, w: 18, h: 26, zone: 'floor' }
};

// v71: 꾸미기 아이템 크기 조절 범위 (0.65x ~ 1.45x)
export const FURN_SCALE_MIN = 0.65;
export const FURN_SCALE_MAX = 1.45;
export function clampFurnitureScale(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 1;
  return Math.round(Math.max(FURN_SCALE_MIN, Math.min(FURN_SCALE_MAX, n)) * 100) / 100;
}

// v72: 꾸미기 아이템 회전 조절 범위 (-180° ~ 180°) · 0 근처 ±4°는 수평으로 스냅
export const FURN_ROTATE_MAX = 180;
export function clampFurnitureRotate(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  let a = ((n + 180) % 360 + 360) % 360 - 180;
  if (a <= -180) a = 180;
  if (Math.abs(a) < 4) a = 0;
  return Math.round(a * 10) / 10;
}

// 가구 박스가 방 밖으로 사라지지 않도록 중앙 좌표(left, top %)를 안전 범위로 clamp
export function clampFurniturePos(boxKey, left, top, scale = 1) {
  const box = FURN_BOXES[boxKey];
  if (!box) return { left: 50, top: 50 };
  const sc = clampFurnitureScale(scale);
  const halfW = (box.w * sc) / 2;
  const halfH = (box.h * sc) / 2;
  const xMin = halfW + 1;
  const xMax = 99 - halfW;
  let yMin, yMax;
  if (box.zone === 'wall') {
    yMin = halfH + 0.5;
    yMax = 64 - halfH;
  } else {
    yMin = Math.max(50, halfH + 1);
    yMax = 99 - halfH;
  }
  const l = (typeof left === 'number' && Number.isFinite(left)) ? left : box.left;
  const tp = (typeof top === 'number' && Number.isFinite(top)) ? top : box.top;
  return {
    left: Math.round(Math.max(xMin, Math.min(xMax, l)) * 10) / 10,
    top: Math.round(Math.max(yMin, Math.min(yMax, tp)) * 10) / 10
  };
}

function resolveFurniturePos(boxKey, placement) {
  const box = FURN_BOXES[boxKey];
  const scale = clampFurnitureScale(placement?.scale);
  const rotate = clampFurnitureRotate(placement?.rotate);
  if (!placement || typeof placement.left !== 'number' || typeof placement.top !== 'number'
      || !Number.isFinite(placement.left) || !Number.isFinite(placement.top)) {
    return { left: box.left, top: box.top, scale, rotate };
  }
  const p = clampFurniturePos(boxKey, placement.left, placement.top, scale);
  return { left: p.left, top: p.top, scale, rotate };
}

// 공통 가구 레이어 렌더러 (수채화 PNG 우선 -> 미등록/미업로드 시 SVG 자동 Fallback)
// v70: 저장된 좌표(placement)로 위치를 옮기고, 꾸미기 모드(editMode)에서는 포인터 드래그 대상이 된다.
function renderFurnitureLayerWithPng(pngSrc, altText, boxKey, zIndex, fallbackSvgHtml, dragCtx = null) {
  const missing = getMissingPngSet();
  const canTryPng = Boolean(pngSrc && !missing.has(pngSrc));
  const box = FURN_BOXES[boxKey];
  const pos = resolveFurniturePos(boxKey, dragCtx?.placement);
  const editMode = Boolean(dragCtx?.editMode);
  const cat = dragCtx?.category || '';
  const selected = Boolean(editMode && dragCtx?.selected);
  const scale = clampFurnitureScale(pos.scale);
  const rotate = clampFurnitureRotate(pos.rotate);

  // posStyle은 방 무대 기준 % 슬롯 박스(width + height) — 크롭된 PNG의 가로·세로 비율이 달라도
  // 슬롯 안에 비율을 유지한 채(contain) 가운데 정렬되어 벽·바닥 경계를 넘지 않게 함 (v62)
  // v71: 저장된 크기(scale 0.65~1.45)를 중앙 기준으로 함께 적용
  // v72: 저장된 회전(rotate -180°~180°)도 중앙 기준으로 함께 적용
  const posStyle = `left:${pos.left}%;top:${pos.top}%;transform:translate(-50%,-50%) scale(${scale}) rotate(${rotate}deg);width:${box.w}%;height:${box.h}%`;
  const outerAttrs = `class="room-furn-item${editMode ? ' is-draggable' : ''}${selected ? ' is-selected' : ''}" data-furn-cat="${cat}" data-furn-box="${boxKey}" data-furn-scale="${scale}" data-furn-rotate="${rotate}"${editMode ? ` title="${altText} — 드래그 이동 · 휠/핸들 크기 · Shift+휠·핸들·두 손가락 회전"` : ''}`;

  if (!canTryPng) {
    return `
      <div ${outerAttrs} style="position:absolute;${posStyle};display:flex;align-items:center;justify-content:center;z-index:${zIndex};">
        <div style="width:100%;max-height:100%;display:flex;align-items:center;justify-content:center;pointer-events:none;">${fallbackSvgHtml}</div>
      </div>
    `;
  }

  return `
    <div ${outerAttrs} style="position:absolute;${posStyle};display:flex;align-items:center;justify-content:center;z-index:${zIndex};">
      <img src="${pngSrc}" alt="${altText}" class="room-furn-png" draggable="false"
           style="max-width:100%;max-height:100%;width:auto;height:auto;display:block;filter:${SOFT_SHADOW};pointer-events:none;"
           onerror="window.__nyangMissingFurn&&window.__nyangMissingFurn.add('${pngSrc}');this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';" />
      <div class="room-furn-svg-fallback" style="display:none;max-width:100%;max-height:100%;align-items:center;justify-content:center;pointer-events:none;">
        ${fallbackSvgHtml}
      </div>
    </div>
  `;
}

export function getTimePeriod(override = 'auto') {
  if (override && override !== 'auto') return override;
  // v78: KST(UTC+9) 기준 — 아침 06~10 / 낮 10~17 / 노을 17~19 / 밤 19~06
  const h = (new Date().getUTCHours() + 9) % 24;
  if (h >= 6 && h < 10) return 'morning';
  if (h >= 10 && h < 17) return 'afternoon';
  if (h >= 17 && h < 19) return 'sunset';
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

// ===== 1. 벽지 · 테마 (따뜻한 동화책 파스텔 벽지 & 원목 마루) =====
function renderWallpaperLayer(wallItem, floorId) {
  const id = wallItem?.id || 'wall_cream';
  const base = wallItem?.previewColor || '#FFF3E4';

  // v63: 벽지 수채화 PNG (등록된 벽지 PNG를 벽 레이어에 깔고, 없으면 기존 패턴 SVG 폴백)
  const wallPng = FURNITURE_PNG_MAP[id];
  const wallPngMissing = Boolean(wallPng) && getMissingPngSet().has(wallPng);
  const showWallPng = Boolean(wallPng) && !wallPngMissing;

  let patternSvg = '';
  if (id === 'wall_peach' || id === 'wall_sakura' || id === 'wall_rose' || id === 'wall_coral') {
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="36" height="36" patternUnits="userSpaceOnUse">
          <circle cx="14" cy="10" r="2.4" fill="#FFFFFF" opacity="0.85"/>
          <circle cx="10" cy="14" r="2.4" fill="#FFFFFF" opacity="0.85"/>
          <circle cx="18" cy="14" r="2.4" fill="#FFFFFF" opacity="0.85"/>
          <circle cx="14" cy="18" r="2.4" fill="#FFFFFF" opacity="0.85"/>
          <circle cx="14" cy="14" r="2.2" fill="#FFD166"/>
          <circle cx="30" cy="28" r="2" fill="#FFFFFF" opacity="0.72"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  } else if (id === 'wall_mint' || id === 'wall_vanilla' || id === 'wall_milktea' || id === 'wall_lemon') {
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="12" height="24" fill="rgba(255,255,255,0.45)"/>
          <rect x="11" y="0" width="1.5" height="24" fill="rgba(95,67,52,0.06)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  } else if (id === 'wall_strawberry' || id === 'wall_pistachio') {
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="12" height="12" fill="rgba(255,255,255,0.46)"/>
          <rect x="12" y="12" width="12" height="12" fill="rgba(255,255,255,0.46)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  } else if (id === 'wall_lavender' || id === 'wall_midnight' || id === 'wall_champagne' || id.includes('aurora')) {
    const isDarkNight = id === 'wall_midnight';
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="44" height="44" patternUnits="userSpaceOnUse">
          <path d="M14 8 L15.5 12.5 L20 14 L15.5 15.5 L14 20 L12.5 15.5 L8 14 L12.5 12.5 Z" fill="#FFE680"/>
          <circle cx="34" cy="32" r="2.2" fill="#FFFFFF" opacity="0.88"/>
          <circle cx="10" cy="35" r="1.5" fill="#FFE680" opacity="0.8"/>
        </pattern>
      </defs>
      ${isDarkNight ? `<rect width="100%" height="100%" fill="rgba(55,68,125,0.32)"/>` : ''}
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  } else if (id === 'wall_wood' || id === 'wall_forest' || id === 'wall_castle') {
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="48" height="24" patternUnits="userSpaceOnUse">
          <rect x="2" y="2" width="20" height="9" rx="3" fill="rgba(255,255,255,0.34)" stroke="rgba(95,67,52,0.14)" stroke-width="1.2"/>
          <rect x="26" y="2" width="20" height="9" rx="3" fill="rgba(255,255,255,0.24)" stroke="rgba(95,67,52,0.14)" stroke-width="1.2"/>
          <rect x="14" y="13" width="20" height="9" rx="3" fill="rgba(255,255,255,0.30)" stroke="rgba(95,67,52,0.14)" stroke-width="1.2"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  } else if (id === 'wall_snow') {
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="38" height="38" patternUnits="userSpaceOnUse">
          <circle cx="12" cy="12" r="2.6" fill="#FFFFFF"/>
          <circle cx="29" cy="26" r="2.2" fill="#FFFFFF" opacity="0.9"/>
          <circle cx="20" cy="33" r="1.8" fill="#A6DAFF"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  } else {
    patternSvg = `
      <defs>
        <pattern id="wpPat_${id}" width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="14" cy="14" r="1.8" fill="rgba(165,125,90,0.22)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wpPat_${id})"/>
    `;
  }

  const floorPalette = floorId === 'terrace'
    ? { top: '#EAD0AE', bot: '#D4AC7E', rail: '#B8895C', wainscot: 'rgba(255,252,246,0.55)' }
    : floorId === 'study'
      ? { top: '#DFBA92', bot: '#C5986B', rail: '#A1744B', wainscot: 'rgba(248,236,220,0.58)' }
      : { top: '#E8C79F', bot: '#D2A677', rail: '#B38356', wainscot: 'rgba(255,249,240,0.55)' };

  // PNG 벽지는 그림 색감이 살아 있도록 종이 햇살/하부 화이트 월패널 오버레이를 옅게
  const paperGlow = showWallPng
    ? 'radial-gradient(circle at 50% 24%, rgba(255,253,245,0.22) 0%, rgba(255,244,228,0.03) 58%, rgba(120,82,58,0.12) 100%)'
    : 'radial-gradient(circle at 50% 24%, rgba(255,253,245,0.45) 0%, rgba(255,244,228,0.08) 58%, rgba(120,82,58,0.12) 100%)';
  const wainscotBg = showWallPng
    ? floorPalette.wainscot.replace(/rgba\(([^)]+),([\d.]+)\)/, (m, rgb, a) => `rgba(${rgb},${(parseFloat(a) * 0.5).toFixed(2)})`)
    : floorPalette.wainscot;
  const wallPngHtml = showWallPng ? `
        <img src="${wallPng}" alt="${wallItem?.name || '벽지'}" class="wallpaper-png" draggable="false"
             style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 42%;display:block;"
             onerror="window.__nyangMissingFurn&&window.__nyangMissingFurn.add('${wallPng}');this.style.display='none';" />
  ` : '';

  let floorArchDecor = '';
  if (floorId === 'kitchen') {
    floorArchDecor = `
      <svg viewBox="0 0 360 160" preserveAspectRatio="none" style="position:absolute;left:0;right:0;top:0;height:46%;width:100%;pointer-events:none;">
        <rect x="14" y="42" width="66" height="7" rx="3" fill="#D49E6E" stroke="${STORY_INK}" stroke-width="1.6"/>
        <rect x="16" y="43.5" width="62" height="2" fill="#F7D9B9"/>
        <rect x="21" y="26" width="12" height="16" rx="4" fill="#F9A8B8" stroke="${STORY_INK}" stroke-width="1.5"/>
        <rect x="23" y="29" width="3" height="6" rx="1.5" fill="#FFFFFF" opacity="0.8"/>
        <rect x="37" y="28" width="11" height="14" rx="4" fill="#FFE082" stroke="${STORY_INK}" stroke-width="1.5"/>
        <rect x="52" y="24" width="13" height="18" rx="4" fill="#9EDBB6" stroke="${STORY_INK}" stroke-width="1.5"/>
        <rect x="284" y="22" width="60" height="5" rx="2.5" fill="#B5855A" stroke="${STORY_INK}" stroke-width="1.5"/>
        <line x1="300" y1="27" x2="300" y2="38" stroke="${STORY_INK}" stroke-width="1.8"/>
        <rect x="292" y="37" width="16" height="14" rx="6" fill="#F4A07B" stroke="${STORY_INK}" stroke-width="1.6"/>
        <line x1="326" y1="27" x2="326" y2="41" stroke="${STORY_INK}" stroke-width="1.8"/>
        <rect x="320" y="41" width="12" height="7" rx="3.5" fill="#FFE082" stroke="${STORY_INK}" stroke-width="1.5"/>
      </svg>
    `;
  } else if (floorId === 'study') {
    floorArchDecor = `
      <svg viewBox="0 0 360 160" preserveAspectRatio="none" style="position:absolute;left:0;right:0;top:0;height:46%;width:100%;pointer-events:none;">
        <polygon points="0,0 74,0 0,62" fill="#B8885C" stroke="${STORY_INK}" stroke-width="1.6"/>
        <polygon points="360,0 286,0 360,62" fill="#B8885C" stroke="${STORY_INK}" stroke-width="1.6"/>
        <rect x="0" y="0" width="360" height="9" fill="#9E7149" stroke="${STORY_INK}" stroke-width="1.5"/>
        <rect x="16" y="66" width="64" height="6" rx="2.5" fill="#C7966B" stroke="${STORY_INK}" stroke-width="1.5"/>
        <rect x="21" y="47" width="9" height="19" rx="2.5" fill="#F69BB0" stroke="${STORY_INK}" stroke-width="1.4"/>
        <rect x="31" y="50" width="9" height="16" rx="2.5" fill="#95C0F5" stroke="${STORY_INK}" stroke-width="1.4"/>
        <rect x="41" y="46" width="9" height="20" rx="2.5" fill="#FFE082" stroke="${STORY_INK}" stroke-width="1.4"/>
        <rect x="51" y="51" width="9" height="15" rx="2.5" fill="#8FD6B2" stroke="${STORY_INK}" stroke-width="1.4"/>
        <circle cx="316" cy="52" r="15" fill="#FFFDF8" stroke="${STORY_INK}" stroke-width="2"/>
        <line x1="316" y1="52" x2="316" y2="43" stroke="${STORY_INK}" stroke-width="2" stroke-linecap="round"/>
        <line x1="316" y1="52" x2="324" y2="52" stroke="#E07A5F" stroke-width="1.8" stroke-linecap="round"/>
      </svg>
    `;
  } else if (floorId === 'terrace') {
    floorArchDecor = `
      <svg viewBox="0 0 360 220" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">
        ${Array.from({ length: 12 }, (_, i) => `
          <rect x="${i * 30}" y="0" width="30" height="18" rx="6" fill="${i % 2 === 0 ? '#FFA8BA' : '#FFFDF9'}" stroke="${STORY_INK}" stroke-width="1.4"/>
        `).join('')}
        <rect x="0" y="114" width="360" height="6" fill="#FFFDF9" stroke="${STORY_INK}" stroke-width="1.4"/>
        <rect x="0" y="140" width="360" height="6" fill="#ECE0D1" stroke="${STORY_INK}" stroke-width="1.2"/>
        ${Array.from({ length: 18 }, (_, i) => `<rect x="${10 + i * 20}" y="120" width="5" height="20" fill="#FFFDF9" stroke="${STORY_INK}" stroke-width="1.1"/>`).join('')}
      </svg>
    `;
  }

  return `
    <div class="custom-room-shell" style="position:absolute;inset:0;pointer-events:none;z-index:1;">
      <div style="position:absolute;left:0;right:0;top:0;height:65%;background-color:${base};">
        <svg width="100%" height="100%" style="display:block;">${patternSvg}</svg>
        ${wallPngHtml}
        <!-- 수채화 종이 햇살 & 가장자리 번짐 효과 -->
        <div style="position:absolute;inset:0;background:${paperGlow};"></div>
        <div style="position:absolute;left:0;right:0;bottom:0;height:21%;background:${wainscotBg};border-top:2.2px solid rgba(90,62,48,0.42);box-shadow:inset 0 2px 0 rgba(255,255,255,0.6);"></div>
        ${floorArchDecor}
      </div>

      <div style="position:absolute;left:0;right:0;top:64.5%;height:2.4%;background:${floorPalette.rail};border-top:1.8px solid ${STORY_INK};border-bottom:1.8px solid ${STORY_INK};box-shadow:0 3px 6px rgba(90,62,48,0.14);"></div>

      <div style="position:absolute;left:0;right:0;top:66.8%;bottom:0;background:linear-gradient(180deg, ${floorPalette.top} 0%, ${floorPalette.bot} 100%);">
        <svg viewBox="0 0 360 120" preserveAspectRatio="none" style="width:100%;height:100%;display:block;opacity:0.34;">
          <line x1="0" y1="26" x2="360" y2="26" stroke="${STORY_INK}" stroke-width="1.5"/>
          <line x1="0" y1="56" x2="360" y2="56" stroke="${STORY_INK}" stroke-width="1.6"/>
          <line x1="0" y1="88" x2="360" y2="88" stroke="${STORY_INK}" stroke-width="1.7"/>
          <line x1="90" y1="0" x2="64" y2="120" stroke="${STORY_INK}" stroke-width="1.3"/>
          <line x1="180" y1="0" x2="180" y2="120" stroke="${STORY_INK}" stroke-width="1.3"/>
          <line x1="270" y1="0" x2="296" y2="120" stroke="${STORY_INK}" stroke-width="1.3"/>
        </svg>
        <!-- 바닥 가장자리 부드러운 음영 -->
        <div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 35%, rgba(255,250,240,0.22) 0%, rgba(90,62,48,0.14) 100%);"></div>
      </div>
    </div>
  `;
}

// ===== 2. 창문 · 커튼 (수채화 PNG 우선 + 동화책 SVG Fallback) =====
function renderWindowSection(winItem, period, floorId, dragCtx = null) {
  const id = winItem?.id || 'win_basic';
  const c = winItem?.previewColor || '#FFD6E0';
  const v = winItem?.visual || '';
  const uid = `${floorId}_${id}`;

  const skyGrad = period === 'night'
    ? ['#334173', '#566BA8']
    : period === 'sunset'
      ? ['#F59C7E', '#FFE5B2']
      : period === 'morning'
        ? ['#8FD1FA', '#E5F7FF']
        : ['#7ECBF7', '#D6F0FF'];

  const skyDetails = period === 'night'
    ? `
      <circle cx="114" cy="28" r="8.5" fill="#FFF0A6"/>
      <circle cx="118" cy="25" r="7" fill="${skyGrad[0]}"/>
      <circle cx="48" cy="24" r="2" fill="#FFFFFF"/>
      <circle cx="71" cy="37" r="1.6" fill="#FFF0A6"/>
      <circle cx="93" cy="20" r="1.6" fill="#FFFFFF"/>
    `
    : `
      <circle cx="113" cy="27" r="9.5" fill="#FFE680" stroke="${STORY_INK}" stroke-width="1.4"/>
      <ellipse cx="51" cy="43" rx="15" ry="6" fill="#FFFFFF" opacity="0.92"/>
      <circle cx="47" cy="39" r="6" fill="#FFFFFF" opacity="0.92"/>
      <circle cx="56" cy="40" r="5" fill="#FFFFFF" opacity="0.92"/>
    `;

  const isArch = id === 'win_arch' || id === 'win_canopy' || id === 'hidden_furn_moon_window';
  const windowClip = isArch
    ? `<path d="M26 94V46a54 40 0 0 1 108 0v48z" fill="url(#winSky_${uid})" stroke="${STORY_INK}" stroke-width="2.1"/>`
    : `<rect x="26" y="12" width="108" height="82" rx="8" fill="url(#winSky_${uid})" stroke="${STORY_INK}" stroke-width="2.1"/>`;

  const windowMullions = `
    <rect x="77.5" y="${isArch ? 8 : 12}" width="5" height="${isArch ? 86 : 82}" fill="#D6A679" stroke="${STORY_INK}" stroke-width="1.4"/>
    <rect x="26" y="51.5" width="108" height="5" fill="#D6A679" stroke="${STORY_INK}" stroke-width="1.4"/>
    ${isArch
      ? `<path d="M26 94V46a54 40 0 0 1 108 0v48z" fill="none" stroke="#D6A679" stroke-width="5"/><path d="M26 94V46a54 40 0 0 1 108 0v48z" fill="none" stroke="${STORY_INK}" stroke-width="1.8"/>`
      : `<rect x="26" y="12" width="108" height="82" rx="8" fill="none" stroke="#D6A679" stroke-width="5"/><rect x="26" y="12" width="108" height="82" rx="8" fill="none" stroke="${STORY_INK}" stroke-width="1.8"/>`}
  `;

  let extraWindowArt = '';
  if (id === 'win_stained') {
    extraWindowArt = `
      <rect x="29" y="15" width="48" height="36" fill="rgba(255,155,185,0.38)"/>
      <rect x="83" y="15" width="48" height="36" fill="rgba(145,215,255,0.38)"/>
      <rect x="29" y="57" width="48" height="34" fill="rgba(255,226,130,0.38)"/>
      <rect x="83" y="57" width="48" height="34" fill="rgba(168,236,192,0.38)"/>
    `;
  } else if (id === 'win_blind') {
    extraWindowArt = Array.from({ length: 6 }, (_, i) =>
      `<rect x="29" y="${16 + i * 8}" width="102" height="5" rx="2" fill="#F2D9BC" stroke="${STORY_INK}" stroke-width="1.1"/>`
    ).join('');
  } else if (id === 'win_dreamcatcher') {
    extraWindowArt = `
      <line x1="80" y1="14" x2="80" y2="28" stroke="${STORY_INK}" stroke-width="1.6"/>
      <circle cx="80" cy="39" r="11" fill="none" stroke="#FFF4C2" stroke-width="2.6"/>
      <circle cx="80" cy="39" r="11" fill="none" stroke="${STORY_INK}" stroke-width="1.2"/>
    `;
  } else if (id === 'win_raindrop') {
    extraWindowArt = `
      <ellipse cx="45" cy="31" rx="1.6" ry="3.6" fill="#FFFFFF" opacity="0.85"/>
      <ellipse cx="63" cy="67" rx="1.6" ry="3.6" fill="#FFFFFF" opacity="0.85"/>
      <ellipse cx="105" cy="41" rx="1.6" ry="3.6" fill="#FFFFFF" opacity="0.85"/>
      <ellipse cx="116" cy="73" rx="1.6" ry="3.6" fill="#FFFFFF" opacity="0.85"/>
    `;
  }

  let curtainsSvg = '';
  if (id !== 'win_basic' && id !== 'win_blind') {
    const valance = v === 'vine'
      ? `
        <path d="M18 14 Q80 24 142 14" fill="none" stroke="#75BD82" stroke-width="5" stroke-linecap="round"/>
        <circle cx="44" cy="17" r="4.8" fill="${c}" stroke="${STORY_INK}" stroke-width="1.4"/>
        <circle cx="80" cy="19" r="5.2" fill="${c}" stroke="${STORY_INK}" stroke-width="1.4"/>
        <circle cx="116" cy="17" r="4.8" fill="${c}" stroke="${STORY_INK}" stroke-width="1.4"/>
      `
      : v === 'stars'
        ? `
          <circle cx="51" cy="17" r="3.6" fill="#FFE680" stroke="${STORY_INK}" stroke-width="1.3"/>
          <circle cx="80" cy="19" r="4" fill="#FFE680" stroke="${STORY_INK}" stroke-width="1.3"/>
          <circle cx="109" cy="17" r="3.6" fill="#FFE680" stroke="${STORY_INK}" stroke-width="1.3"/>
        `
        : `<path d="M16 12 Q80 24 144 12 L144 20 Q80 30 16 20 Z" fill="${c}" stroke="${STORY_INK}" stroke-width="1.6"/>`;

    curtainsSvg = `
      <rect x="10" y="6" width="140" height="6" rx="3" fill="#C7966B" stroke="${STORY_INK}" stroke-width="1.6"/>
      <path d="M16 12 L42 12 Q38 56 30 95 L13 95 Q15 54 16 12 Z" fill="${c}" stroke="${STORY_INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M144 12 L118 12 Q122 56 130 95 L147 95 Q145 54 144 12 Z" fill="${c}" stroke="${STORY_INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="20" y="18" width="4.5" height="28" rx="2.2" fill="#FFFFFF" opacity="0.5"/>
      <rect x="135.5" y="18" width="4.5" height="28" rx="2.2" fill="#FFFFFF" opacity="0.5"/>
      <rect x="15" y="57" width="16" height="6" rx="3" fill="#FFE699" stroke="${STORY_INK}" stroke-width="1.4"/>
      <rect x="129" y="57" width="16" height="6" rx="3" fill="#FFE699" stroke="${STORY_INK}" stroke-width="1.4"/>
      ${valance}
    `;
  }

  const fallbackSvg = `
    <svg viewBox="0 0 160 106" style="width:100%;height:auto;max-height:100%;display:block;filter:${SOFT_SHADOW};">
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
      <rect x="18" y="92" width="124" height="9" rx="4" fill="#E6C29F" stroke="${STORY_INK}" stroke-width="1.8"/>
      <rect x="21" y="94" width="118" height="2.5" rx="1" fill="#FFF5E6"/>
      ${curtainsSvg}
    </svg>
  `;

  return renderFurnitureLayerWithPng(
    FURNITURE_PNG_MAP[id],
    winItem?.name || '창문',
    'window',
    2,
    fallbackSvg,
    dragCtx
  );
}

// ===== 3. 러그 · 쿠션 (펠트 수채화 질감) =====
function renderRugDecor(item, dragCtx = null) {
  if (!item || item.id === 'rug_none') return '';
  const c = item.previewColor || '#FFE4EC';
  const id = item.id;

  let centerMotif = `<ellipse cx="100" cy="40" rx="60" ry="17" fill="none" stroke="rgba(255,253,245,0.88)" stroke-width="2.2" stroke-dasharray="6 4" stroke-linecap="round"/>`;
  if (id.includes('paw')) {
    centerMotif = `
      <ellipse cx="100" cy="44" rx="14" ry="9" fill="#FF9EB5" stroke="${STORY_INK}" stroke-width="1.8"/>
      <circle cx="83" cy="34" r="4.6" fill="#FF9EB5" stroke="${STORY_INK}" stroke-width="1.6"/>
      <circle cx="94" cy="29" r="4.6" fill="#FF9EB5" stroke="${STORY_INK}" stroke-width="1.6"/>
      <circle cx="106" cy="29" r="4.6" fill="#FF9EB5" stroke="${STORY_INK}" stroke-width="1.6"/>
      <circle cx="117" cy="34" r="4.6" fill="#FF9EB5" stroke="${STORY_INK}" stroke-width="1.6"/>
    `;
  } else if (id.includes('flower') || id.includes('sunflower') || id.includes('sakura')) {
    centerMotif = `
      <circle cx="100" cy="40" r="15" fill="#FFFDF8" opacity="0.92" stroke="${STORY_INK}" stroke-width="1.8"/>
      <circle cx="100" cy="40" r="7" fill="#FFD166" stroke="${STORY_INK}" stroke-width="1.6"/>
    `;
  } else if (id.includes('rainbow') || id.includes('cloud')) {
    centerMotif = `
      <path d="M55 48a45 20 0 0 1 90 0" fill="none" stroke="#FFA3B8" stroke-width="5" stroke-linecap="round"/>
      <path d="M63 48a37 16 0 0 1 74 0" fill="none" stroke="#FFE28A" stroke-width="5" stroke-linecap="round"/>
      <path d="M71 48a29 12 0 0 1 58 0" fill="none" stroke="#A6E2FF" stroke-width="5" stroke-linecap="round"/>
    `;
  } else if (id.includes('zodiac') || id.includes('moonlace')) {
    centerMotif = `
      <polygon points="100,23 105,34 117,35 108,42 111,53 100,47 89,53 92,42 83,35 95,34"
               fill="#FFE68A" stroke="${STORY_INK}" stroke-width="1.8" stroke-linejoin="round"/>
    `;
  } else if (id.includes('picnic') || id.includes('quilt')) {
    centerMotif = `
      <rect x="34" y="37" width="132" height="6" rx="3" fill="rgba(255,253,245,0.75)"/>
      <rect x="96" y="16" width="8" height="48" rx="4" fill="rgba(255,253,245,0.75)"/>
    `;
  }

  const fallbackSvg = `
    <svg viewBox="0 0 200 80" style="width:100%;height:auto;max-height:100%;display:block;">
      <ellipse cx="100" cy="46" rx="91" ry="29" fill="rgba(90,62,48,0.18)"/>
      <ellipse cx="100" cy="40" rx="89" ry="28" fill="${c}" stroke="${STORY_INK}" stroke-width="2.5"/>
      <ellipse cx="100" cy="39" rx="81" ry="23" fill="none" stroke="rgba(255,253,245,0.85)" stroke-width="2" stroke-dasharray="6 4" stroke-linecap="round"/>
      ${centerMotif}
    </svg>
  `;

  return renderFurnitureLayerWithPng(
    FURNITURE_PNG_MAP[id],
    item.name,
    'rug',
    3,
    fallbackSvg,
    dragCtx
  );
}

// ===== 4. 캣타워 · 숨숨집 (원목·쿠션 수채화 질감) =====
function renderCatTowerDecor(item, dragCtx = null) {
  if (!item) return '';
  const c = item.previewColor || '#E6C29F';
  const id = item.id;

  if (id === 'tower_box') {
    const fallbackSvg = `
      <svg viewBox="0 0 100 94" style="width:100%;height:auto;max-height:100%;display:block;filter:${SOFT_SHADOW};">
        <ellipse cx="50" cy="83" rx="38" ry="7" fill="rgba(90,62,48,0.18)"/>
        <rect x="15" y="34" width="70" height="46" rx="7" fill="#E5BE96" stroke="${STORY_INK}" stroke-width="2.5"/>
        <rect x="19" y="38" width="62" height="4.5" rx="2" fill="#FFF2DF"/>
        <polygon points="15,34 8,22 48,22 50,34" fill="#F0CFAF" stroke="${STORY_INK}" stroke-width="2.3" stroke-linejoin="round"/>
        <polygon points="85,34 92,22 52,22 50,34" fill="#F0CFAF" stroke="${STORY_INK}" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M35 80 V58 a15 15 0 0 1 30 0 V80 Z" fill="${STORY_INK}"/>
      </svg>
    `;
    return renderFurnitureLayerWithPng(
      FURNITURE_PNG_MAP[id],
      item.name,
      'cattower_box',
      3,
      fallbackSvg,
      dragCtx
    );
  }

  const isTallTower = /wood|cloud|sakura|macaron|observatory|hammock|castle|palace|crystal/.test(id);
  if (isTallTower) {
    const fallbackSvg = `
      <svg viewBox="0 0 110 148" style="width:100%;height:auto;max-height:100%;display:block;filter:${SOFT_SHADOW};">
        <ellipse cx="55" cy="138" rx="46" ry="7" fill="rgba(90,62,48,0.18)"/>
        <rect x="10" y="124" width="90" height="14" rx="7" fill="${c}" stroke="${STORY_INK}" stroke-width="2.5"/>
        <rect x="27" y="68" width="13" height="58" rx="4" fill="#E3BC94" stroke="${STORY_INK}" stroke-width="2.2"/>
        <rect x="68" y="38" width="13" height="88" rx="4" fill="#E3BC94" stroke="${STORY_INK}" stroke-width="2.2"/>
        <rect x="12" y="62" width="48" height="12" rx="6" fill="${c}" stroke="${STORY_INK}" stroke-width="2.4"/>
        <rect x="17" y="64.5" width="38" height="3.5" rx="1.8" fill="rgba(255,253,245,0.8)"/>
        <rect x="43" y="88" width="50" height="38" rx="13" fill="${c}" stroke="${STORY_INK}" stroke-width="2.5"/>
        <circle cx="68" cy="109" r="11" fill="${STORY_INK}"/>
        <path d="M51 28 Q56 13 64 26" fill="${c}" stroke="${STORY_INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M97 28 Q92 13 84 26" fill="${c}" stroke="${STORY_INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="47" y="24" width="54" height="16" rx="8" fill="${c}" stroke="${STORY_INK}" stroke-width="2.5"/>
        <rect x="53" y="27" width="42" height="3.8" rx="1.9" fill="rgba(255,253,245,0.82)"/>
      </svg>
    `;
    return renderFurnitureLayerWithPng(
      FURNITURE_PNG_MAP[id],
      item.name,
      'cattower_tall',
      3,
      fallbackSvg,
      dragCtx
    );
  }

  const fallbackSvg = `
    <svg viewBox="0 0 110 98" style="width:100%;height:auto;max-height:100%;display:block;filter:${SOFT_SHADOW};">
      <ellipse cx="55" cy="87" rx="42" ry="7.5" fill="rgba(90,62,48,0.18)"/>
      <path d="M24 30 Q30 11 44 25" fill="${c}" stroke="${STORY_INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M86 30 Q80 11 66 25" fill="${c}" stroke="${STORY_INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M16 78 C16 38 32 22 55 22 C78 22 94 38 94 78 C94 83 88 85 82 85 H28 C22 85 16 83 16 78 Z" fill="${c}" stroke="${STORY_INK}" stroke-width="2.6"/>
      <path d="M28 38 Q55 28 82 38" fill="none" stroke="rgba(255,253,245,0.65)" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="55" cy="64" rx="18" ry="15" fill="${STORY_INK}"/>
      <ellipse cx="55" cy="77" rx="22" ry="5.5" fill="#FFFDF9" stroke="${STORY_INK}" stroke-width="1.8"/>
    </svg>
  `;
  return renderFurnitureLayerWithPng(
    FURNITURE_PNG_MAP[id],
    item.name,
    'cattower_box',
    3,
    fallbackSvg,
    dragCtx
  );
}

// ===== 5. 화분 · 조명 (따뜻한 버터 글로우 & 테라코타 질감) =====
function renderPlantDecor(item, dragCtx = null) {
  if (!item || item.id === 'plant_none') return '';
  const c = item.previewColor || '#CBE8CE';
  const id = item.id;
  const isLamp = /lamp|fairy|mushroom|projector|neoncat|candle|stained|lantern|chandelier|firefly|sungarland/.test(id);

  if (isLamp) {
    const fallbackSvg = `
      <svg viewBox="0 0 80 138" style="width:100%;height:auto;max-height:100%;display:block;filter:${WARM_GLOW};">
        <ellipse cx="40" cy="126" rx="22" ry="6.5" fill="rgba(90,62,48,0.18)"/>
        <ellipse cx="40" cy="122" rx="20" ry="6" fill="#C4956B" stroke="${STORY_INK}" stroke-width="2.2"/>
        <rect x="37" y="48" width="6" height="72" rx="3" fill="#E3BC94" stroke="${STORY_INK}" stroke-width="2.1"/>
        <circle cx="40" cy="37" r="28" fill="#FFE699" opacity="0.34"/>
        <polygon points="15,50 65,50 56,21 24,21" fill="${c}" stroke="${STORY_INK}" stroke-width="2.4" stroke-linejoin="round"/>
        <rect x="27" y="25" width="16" height="4" rx="2" fill="#FFFDF8" opacity="0.82"/>
        <circle cx="40" cy="52" r="5.5" fill="#FFF2B2" stroke="${STORY_INK}" stroke-width="1.8"/>
      </svg>
    `;
    // 천장 가랜드(sungarland)는 벽면 위쪽 영역, 나머지 조명은 바닥 쪽 영역에서 이동
    const lampBoxKey = id === 'plant_sungarland' ? 'plant_garland' : 'plant_lamp';
    return renderFurnitureLayerWithPng(
      FURNITURE_PNG_MAP[id],
      item.name,
      lampBoxKey,
      3,
      fallbackSvg,
      dragCtx
    );
  }

  const fallbackSvg = `
    <svg viewBox="0 0 80 116" style="width:100%;height:auto;max-height:100%;display:block;filter:${SOFT_SHADOW};">
      <ellipse cx="40" cy="105" rx="22" ry="6" fill="rgba(90,62,48,0.18)"/>
      <path d="M40 58 C24 44 16 28 29 22 C39 18 40 36 40 58 Z" fill="#78C984" stroke="${STORY_INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M40 58 C56 44 64 28 51 22 C41 18 40 36 40 58 Z" fill="#8DD998" stroke="${STORY_INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M40 56 V24" stroke="${STORY_INK}" stroke-width="2.3" stroke-linecap="round"/>
      <circle cx="40" cy="21" r="10.5" fill="${c}" stroke="${STORY_INK}" stroke-width="2.3"/>
      <circle cx="40" cy="21" r="4.2" fill="#FFE07D" stroke="${STORY_INK}" stroke-width="1.6"/>
      <polygon points="21,60 59,60 53,102 27,102" fill="#E39772" stroke="${STORY_INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="17" y="55" width="46" height="9" rx="4.5" fill="#F2AE8C" stroke="${STORY_INK}" stroke-width="2.3"/>
      <rect x="21" y="57.5" width="38" height="2.5" rx="1.2" fill="#FFE8D6"/>
    </svg>
  `;
  return renderFurnitureLayerWithPng(
    FURNITURE_PNG_MAP[id],
    item.name,
    'plant',
    3,
    fallbackSvg,
    dragCtx
  );
}

// ===== 6. 원목 협탁 + 작은 소품 (수채화 PNG 우선 + 동화책 SVG Fallback) =====
function renderSmallPropDecor(item, dragCtx = null) {
  if (!item) return '';
  const id = item.id;
  const c = item.previewColor || '#FFE3C2';

  let propGraphic = '';
  if (id === 'prop_yarn' || id === 'prop_knitting') {
    propGraphic = `
      <circle cx="32" cy="39" r="9" fill="#FF9EB5" stroke="${STORY_INK}" stroke-width="1.7"/>
      <circle cx="47" cy="40" r="8.5" fill="#FFE082" stroke="${STORY_INK}" stroke-width="1.7"/>
      <polygon points="20,44 60,44 55,58 25,58" fill="#E3AB76" stroke="${STORY_INK}" stroke-width="1.9" stroke-linejoin="round"/>
    `;
  } else if (id === 'prop_tea' || id === 'prop_coffee' || id === 'prop_cakestand') {
    propGraphic = `
      <rect x="18" y="52" width="44" height="6" rx="3" fill="#FFFDF9" stroke="${STORY_INK}" stroke-width="1.6"/>
      <rect x="25" y="37" width="18" height="16" rx="5" fill="${c}" stroke="${STORY_INK}" stroke-width="1.7"/>
      <path d="M43 41 a4 4 0 0 1 0 8" fill="none" stroke="${STORY_INK}" stroke-width="1.7"/>
      <ellipse cx="52" cy="49" rx="5.5" ry="4" fill="#F4B876" stroke="${STORY_INK}" stroke-width="1.5"/>
    `;
  } else if (id === 'prop_books' || id === 'prop_recipebook' || id === 'prop_easel' || id === 'prop_clock') {
    propGraphic = `
      <rect x="21" y="33" width="9" height="24" rx="2.5" fill="#F99BB0" stroke="${STORY_INK}" stroke-width="1.6"/>
      <rect x="30" y="30" width="9" height="27" rx="2.5" fill="#FFE082" stroke="${STORY_INK}" stroke-width="1.6"/>
      <rect x="39" y="34" width="9" height="23" rx="2.5" fill="#8CD6B0" stroke="${STORY_INK}" stroke-width="1.6"/>
      <rect x="48" y="32" width="9" height="25" rx="2.5" fill="#95C0F5" stroke="${STORY_INK}" stroke-width="1.6"/>
    `;
  } else if (id === 'prop_musicbox' || id === 'prop_snowglobe' || id === 'prop_crystalball' || id === 'prop_jewelry') {
    propGraphic = `
      <rect x="25" y="48" width="30" height="10" rx="3.5" fill="#D49E6E" stroke="${STORY_INK}" stroke-width="1.8"/>
      <circle cx="40" cy="37" r="13.5" fill="${c}" stroke="${STORY_INK}" stroke-width="1.9"/>
      <ellipse cx="35" cy="31" rx="4" ry="2.2" transform="rotate(-25 35 31)" fill="#FFFFFF" opacity="0.82"/>
      <circle cx="40" cy="38" r="3.5" fill="#FFE680" stroke="${STORY_INK}" stroke-width="1.2"/>
    `;
  } else {
    propGraphic = `
      <path d="M27 34 L30 24 L37 32 Z" fill="${c}" stroke="${STORY_INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M53 34 L50 24 L43 32 Z" fill="${c}" stroke="${STORY_INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <rect x="25" y="31" width="30" height="26" rx="11" fill="${c}" stroke="${STORY_INK}" stroke-width="1.9"/>
      <circle cx="35" cy="42" r="2" fill="${STORY_INK}"/>
      <circle cx="45" cy="42" r="2" fill="${STORY_INK}"/>
      <ellipse cx="40" cy="46.5" rx="3" ry="2" fill="#FF9EB5"/>
    `;
  }

  const fallbackSvg = `
    <svg viewBox="0 0 80 96" style="width:100%;height:auto;max-height:100%;display:block;filter:${SOFT_SHADOW};">
      <rect x="19" y="62" width="7" height="26" rx="3" fill="#C4956B" stroke="${STORY_INK}" stroke-width="1.7"/>
      <rect x="54" y="62" width="7" height="26" rx="3" fill="#C4956B" stroke="${STORY_INK}" stroke-width="1.7"/>
      <rect x="9" y="55" width="62" height="11" rx="5" fill="#ECC8A4" stroke="${STORY_INK}" stroke-width="1.9"/>
      <rect x="13" y="57" width="54" height="2.5" rx="1" fill="#FFF6EA"/>
      ${propGraphic}
    </svg>
  `;

  return renderFurnitureLayerWithPng(
    FURNITURE_PNG_MAP[id],
    item.name,
    'prop',
    3,
    fallbackSvg,
    dragCtx
  );
}

// 인테리어 상점 카드 스와치용 아이콘 (수채화 PNG 우선 + 동화책 미니 SVG Fallback)
export function renderFurniturePixelBadge(item) {
  if (!item) return '';
  const c = item.previewColor || '#FFE4DC';
  const cat = item.category;
  const id = item.id || '';

  let fallbackBadge = '';

  if (cat === 'wallpaper') {
    fallbackBadge = `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <rect x="5" y="4" width="38" height="32" rx="7" fill="${c}" stroke="${STORY_INK}" stroke-width="2"/>
        <rect x="8" y="7" width="32" height="4" rx="2" fill="rgba(255,255,255,0.65)"/>
        <circle cx="15" cy="17" r="2.6" fill="#FFFFFF" opacity="0.9"/>
        <circle cx="31" cy="18" r="2.6" fill="#FFD166"/>
        <circle cx="23" cy="23" r="2.6" fill="#FFFFFF" opacity="0.9"/>
        <rect x="6" y="28" width="36" height="7" rx="3" fill="#E6C29F" stroke="${STORY_INK}" stroke-width="1.6"/>
      </svg>
    `;
  } else if (cat === 'window') {
    fallbackBadge = `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <rect x="8" y="5" width="32" height="29" rx="5" fill="#8FD1FA" stroke="${STORY_INK}" stroke-width="2"/>
        <circle cx="31" cy="13" r="3.8" fill="#FFE680"/>
        <rect x="22.5" y="5" width="3" height="29" fill="#D6A679" stroke="${STORY_INK}" stroke-width="1.2"/>
        <rect x="8" y="18.5" width="32" height="3" fill="#D6A679" stroke="${STORY_INK}" stroke-width="1.2"/>
        ${id !== 'win_basic' ? `
          <polygon points="8,5 17,5 14,34 8,34" fill="${c}" stroke="${STORY_INK}" stroke-width="1.6"/>
          <polygon points="40,5 31,5 34,34 40,34" fill="${c}" stroke="${STORY_INK}" stroke-width="1.6"/>
        ` : ''}
        <rect x="6" y="32" width="36" height="5" rx="2.5" fill="#E6C29F" stroke="${STORY_INK}" stroke-width="1.8"/>
      </svg>
    `;
  } else if (cat === 'cattower') {
    const isTall = /wood|cloud|sakura|macaron|observatory|hammock|castle|palace|crystal/.test(id);
    fallbackBadge = isTall ? `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <rect x="8" y="32" width="32" height="5" rx="2.5" fill="${c}" stroke="${STORY_INK}" stroke-width="1.8"/>
        <rect x="14" y="18" width="5" height="15" rx="1.5" fill="#E3BC94" stroke="${STORY_INK}" stroke-width="1.6"/>
        <rect x="29" y="11" width="5" height="22" rx="1.5" fill="#E3BC94" stroke="${STORY_INK}" stroke-width="1.6"/>
        <rect x="9" y="16" width="16" height="5" rx="2.5" fill="${c}" stroke="${STORY_INK}" stroke-width="1.8"/>
        <rect x="22" y="7" width="18" height="6" rx="3" fill="${c}" stroke="${STORY_INK}" stroke-width="1.8"/>
      </svg>
    ` : `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <polygon points="13,14 15,6 22,12" fill="${c}" stroke="${STORY_INK}" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="35,14 33,6 26,12" fill="${c}" stroke="${STORY_INK}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="10" y="11" width="28" height="25" rx="10" fill="${c}" stroke="${STORY_INK}" stroke-width="2"/>
        <rect x="18" y="21" width="12" height="14" rx="6" fill="${STORY_INK}"/>
      </svg>
    `;
  } else if (cat === 'rug') {
    fallbackBadge = `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <ellipse cx="24" cy="22" rx="19" ry="9" fill="rgba(95,67,52,0.14)"/>
        <ellipse cx="24" cy="20" rx="19" ry="9" fill="${c}" stroke="${STORY_INK}" stroke-width="2"/>
        <ellipse cx="24" cy="20" rx="12" ry="4.5" fill="rgba(255,255,255,0.65)"/>
      </svg>
    `;
  } else if (cat === 'plant') {
    const isLamp = /lamp|fairy|mushroom|projector|neoncat|candle|stained|lantern|chandelier|firefly|sungarland/.test(id);
    fallbackBadge = isLamp ? `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <rect x="16" y="33" width="16" height="4" rx="2" fill="#C4956B" stroke="${STORY_INK}" stroke-width="1.6"/>
        <rect x="22" y="18" width="4" height="16" fill="#E3BC94" stroke="${STORY_INK}" stroke-width="1.6"/>
        <polygon points="12,19 36,19 31,6 17,6" fill="${c}" stroke="${STORY_INK}" stroke-width="1.9" stroke-linejoin="round"/>
        <circle cx="24" cy="21" r="3" fill="#FFE680" stroke="${STORY_INK}" stroke-width="1.3"/>
      </svg>
    ` : `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <ellipse cx="18" cy="17" rx="5.5" ry="3.5" transform="rotate(-20 18 17)" fill="#78C984" stroke="${STORY_INK}" stroke-width="1.6"/>
        <ellipse cx="30" cy="17" rx="5.5" ry="3.5" transform="rotate(20 30 17)" fill="#8DD998" stroke="${STORY_INK}" stroke-width="1.6"/>
        <circle cx="24" cy="11" r="6" fill="${c}" stroke="${STORY_INK}" stroke-width="1.8"/>
        <polygon points="15,21 33,21 30,36 18,36" fill="#E39772" stroke="${STORY_INK}" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>
    `;
  } else {
    fallbackBadge = `
      <svg viewBox="0 0 48 40" class="pixepal-furn-svg" aria-hidden="true">
        <rect x="8" y="27" width="32" height="6" rx="3" fill="#E6C29F" stroke="${STORY_INK}" stroke-width="1.8"/>
        <rect x="14" y="10" width="20" height="17" rx="7" fill="${c}" stroke="${STORY_INK}" stroke-width="1.9"/>
        <rect x="18" y="13" width="7" height="3" rx="1.5" fill="#FFFFFF" opacity="0.85"/>
        <circle cx="24.5" cy="20.5" r="2.6" fill="#FFE082" stroke="${STORY_INK}" stroke-width="1.3"/>
      </svg>
    `;
  }

  const pngSrc = FURNITURE_PNG_MAP[id];
  const missing = getMissingPngSet();
  if (!pngSrc || missing.has(pngSrc)) return fallbackBadge;

  return `
    <img src="${pngSrc}" alt="${item.name}" class="pixepal-furn-svg" draggable="false" loading="lazy" decoding="async"
         style="width:100%;height:100%;object-fit:contain;display:block;"
         onerror="window.__nyangMissingFurn&&window.__nyangMissingFurn.add('${pngSrc}');this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='block';" />
    <span style="display:none;width:100%;height:100%;">${fallbackBadge}</span>
  `;
}

// 해당 층의 배치 가구만 읽어 렌더링
function renderEquippedDecorProps(equipped = {}, floorId, period, options = {}) {
  const wallItem = FURNITURE.find(f => f.id === equipped.wallpaper);
  const winItem = FURNITURE.find(f => f.id === equipped.window);
  const towerItem = FURNITURE.find(f => f.id === equipped.cattower);
  const rugItem = FURNITURE.find(f => f.id === equipped.rug);
  const plantItem = FURNITURE.find(f => f.id === equipped.plant);
  const propItem = FURNITURE.find(f => f.id === equipped.prop);

  // v70: 층별 드래그 저장 좌표(placements)와 꾸미기 편집 모드 전달
  // v71: 선택된 아이템(selectedCat)에 하이라이트 표시
  const placements = options.placements || {};
  const editMode = Boolean(options.editMode);
  const selectedCat = options.selectedCat || null;
  const dragCtxFor = (category) => ({ category, placement: placements[category], editMode, selected: category === selectedCat });

  let html = '';
  html += renderWallpaperLayer(wallItem, floorId);
  html += renderWindowSection(winItem, period, floorId, dragCtxFor('window'));
  html += renderRugDecor(rugItem, dragCtxFor('rug'));
  html += renderCatTowerDecor(towerItem, dragCtxFor('cattower'));
  html += renderPlantDecor(plantItem, dragCtxFor('plant'));
  html += renderSmallPropDecor(propItem, dragCtxFor('prop'));

  // 방(마을) 안쪽 가마솥은 월드맵/하단 가마솥과 중복되므로 렌더하지 않음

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

// 고양이 상태 & 걸음 프레임에 맞는 액션 포즈 이미지 경로 선택
function getCatPoseImgPath(catId, { isHappy = false, isSleep = false, motionState = 'idle', walkToggle = false } = {}) {
  const baseSrc = `./assets/cats/${catId}.png`;
  if (isSleep || motionState === 'sleep') {
    return `./assets/cats/poses/${catId}_sleep.png`;
  }
  if (isHappy || motionState === 'nuzzle' || motionState === 'wink') {
    return `./assets/cats/poses/${catId}_wink.png`;
  }
  if (motionState === 'run' || motionState === 'jump') {
    return `./assets/cats/poses/${catId}_run.png`;
  }
  if (motionState === 'walk') {
    const step = walkToggle ? 'walk_b' : 'walk_a';
    return `./assets/cats/poses/${catId}_${step}.png`;
  }
  return baseSrc;
}

export function renderRoomSVG(state, happyCatIds = new Set(), floorId = 'kitchen', options = {}) {
  const period = getTimePeriod(state.settings?.timeOverride);
  const unlockedFloors = state.unlockedFloors || ['kitchen'];
  const floorEquipped = getEquippedForFloor(state, floorId);
  const walkToggle = Math.floor(Date.now() / 260) % 2 === 1;
  // v70: 꾸미기 모드(editMode)에서 방 안 가구를 드래그로 옮길 수 있고, 층별 저장 좌표를 반영
  const editMode = Boolean(options.editMode);
  const placements = (state.furniturePlacements && state.furniturePlacements[floorId]) || {};

  const catsToDraw = (state.ownedCats || [])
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
    const fallbackSrc = `./assets/cats/${cat.id}.png`;
    const poseSrc = getCatPoseImgPath(cat.id, { isHappy, isSleep, motionState, walkToggle });

    return `
      <div class="room-cat-actor cat-interactive state-${motionState} ${isHappy ? 'is-happy' : ''} ${isSleep ? 'is-sleep' : ''}"
           data-cat-id="${cat.id}" data-costume="${costume}" data-pose-src="${poseSrc}"
           style="left:${pos.left}%; top:${pos.top}%; width:${pos.size * scaleBaby}%; z-index:${Math.round(pos.top)};"
           title="${dispName} 쓰다듬기">
        <div class="room-cat-shadow"></div>
        <div class="room-cat-body">
          <div class="room-cat-flip">
            <div class="cat-3d-torso">
              <img src="${poseSrc}" alt="${dispName}" class="room-cat-img" draggable="false"
                   onerror="this.onerror=null;this.src='${fallbackSrc}';" />
              ${renderCostumeOverlay(costume, cat.id, getCostumePoseAnchors(cat.id, poseSrc))}
            </div>
          </div>
        </div>
        <div class="cat-emote-pop">${isHappy ? '💕' : (!isHappy && care.cls === 'hungry' ? '🐟' : (isSleep ? 'zZ' : ''))}</div>
        <span class="room-cat-nametag">${dispName}</span>
      </div>
    `;
  }).join('');

  const secretEggHtml = floorId === 'kitchen' ? `
    <button type="button" class="secret-easter-egg" data-action="trigger-secret-cat" title="반짝이는 무언가가 숨어있어요!" aria-label="비밀 반짝이">
      <span>✦</span>
    </button>
  ` : '';

  return `
    <div class="anime-room-stage period-${period}${editMode ? ' room-edit-mode' : ''}" id="roomSvg">
      ${renderEquippedDecorProps(floorEquipped, floorId, period, { placements, editMode, selectedCat: options.selectedCat || null })}
      <div class="room-atmosphere-layer period-${period}"></div>
      <div class="sunmotes-layer">
        <span class="mote m1"></span>
        <span class="mote m2"></span>
        <span class="mote m3"></span>
        <span class="mote m4"></span>
      </div>
      ${renderRoomWeatherFx()}
      ${secretEggHtml}
      <div class="room-cats-layer">
        ${catsHtml}
      </div>
    </div>
  `;
}
