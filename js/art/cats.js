// 냥이네 마법의 레시피 - 수채화 고양이 렌더러 & Kenney Pixepal 스타일 262종 코스튬/배지 아트워크 시스템

import { COSTUMES } from '../catalog.js';
// v120: 다프레임 걷기 — 어떤 고양이가 4프레임 사이클을 쓰는지는 js/data.js 가 단일 소스다 (v121: 마을 고양이 8종 전원).
import { CAT_WALK_CYCLES, CATS } from '../data.js';

// v131: alt 텍스트에 영문 id(kong·cloud·mochi…)가 노출되던 문제 — 한글 고양이 이름으로 통일
const CAT_KO_NAME = Object.fromEntries(CATS.map(c => [c.id, c.name]));
const ZONE_MASCOT_KO_NAME = { 'mascot-lab': '퐁실', 'mascot-camp': '탄탄', 'mascot-karaoke': '미니', 'mascot-arcade': '픽셀' };
export function getCatAltName(catId) {
  return CAT_KO_NAME[catId] || ZONE_MASCOT_KO_NAME[catId] || '고양이';
}

const STORY_INK = '#5A3E30';

// v93: 존 해금 고양이는 수채화 스프라이트를 SVG 래퍼로 싣는다 (텍스트 푸시 제약)
const ZONE_CAT_IMG = {
  podo: './assets/zones/cats/cat-podo.webp',
  soli: './assets/zones/cats/cat-soli.webp',
  melo: './assets/zones/cats/cat-melo.webp',
  soda: './assets/zones/cats/cat-soda.webp'
};

// v107: 기간 한정 산타냥 — 투명 RGBA 수채화 6포즈 (sit=santany.webp / wink·walk_a·walk_b·run·sleep)
const EVENT_CAT_IMG = { santany: './assets/christmas/santany.webp' };
export function getCatImgPath(catId) {
  return EVENT_CAT_IMG[catId] || ZONE_CAT_IMG[catId] || `./assets/cats/${catId}.webp`;
}
export const ZONE_CAT_IDS_ART = Object.keys(ZONE_CAT_IMG);
export const EVENT_CAT_IDS_ART = Object.keys(EVENT_CAT_IMG);
export function getPoseImgPath(catId, pose) {
  if (EVENT_CAT_IMG[catId]) {
    const p = ['sleep','wink','walk_a','walk_b','run'].includes(pose) ? pose : 'walk_a';
    return `./assets/christmas/poses/${catId}_${p}.webp`;
  }
  if (ZONE_CAT_IMG[catId]) {
    const p = ['sleep','wink','walk_a','walk_b','run'].includes(pose) ? pose : 'walk_a';
    return `./assets/zones/cats/poses/${catId}_${p}.webp`;
  }
  return `./assets/cats/poses/${catId}_${pose}.webp`;
}

// ===== 의상 262종 수채화 PNG (v65→v73) — COSTUMES(catalog.js) 262종 id ↔ assets/costumes/{id}.png 1:1 매핑 =====
export const COSTUME_PNG_MAP = {
  ribbon: './assets/costumes/ribbon.png',
  rib_lavender: './assets/costumes/rib_lavender.png',
  rib_mint: './assets/costumes/rib_mint.png',
  rib_velvet: './assets/costumes/rib_velvet.png',
  rib_gold: './assets/costumes/rib_gold.png',
  rib_sky: './assets/costumes/rib_sky.png',
  rib_cherry: './assets/costumes/rib_cherry.png',
  rib_star: './assets/costumes/rib_star.png',
  rib_berry: './assets/costumes/rib_berry.png',
  rib_heart: './assets/costumes/rib_heart.png',
  rib_butterfly: './assets/costumes/rib_butterfly.png',
  rib_pearl: './assets/costumes/rib_pearl.png',
  // v73 리본·핀 수채화 PNG 20종
  rib_plaid_red: './assets/costumes/rib_plaid_red.png',
  rib_daisy: './assets/costumes/rib_daisy.png',
  rib_clover: './assets/costumes/rib_clover.png',
  rib_moon: './assets/costumes/rib_moon.png',
  rib_gem: './assets/costumes/rib_gem.png',
  rib_lace_sky: './assets/costumes/rib_lace_sky.png',
  rib_berry_dot: './assets/costumes/rib_berry_dot.png',
  rib_sunflower: './assets/costumes/rib_sunflower.png',
  rib_peach: './assets/costumes/rib_peach.png',
  rib_leaf: './assets/costumes/rib_leaf.png',
  rib_shooting: './assets/costumes/rib_shooting.png',
  rib_bee: './assets/costumes/rib_bee.png',
  rib_latte: './assets/costumes/rib_latte.png',
  rib_candy: './assets/costumes/rib_candy.png',
  rib_fluff: './assets/costumes/rib_fluff.png',
  rib_mini_crown: './assets/costumes/rib_mini_crown.png',
  rib_hydrangea: './assets/costumes/rib_hydrangea.png',
  rib_rose: './assets/costumes/rib_rose.png',
  rib_royal: './assets/costumes/rib_royal.png',
  rib_aurora: './assets/costumes/rib_aurora.png',
  chef: './assets/costumes/chef.png',
  strawhat: './assets/costumes/strawhat.png',
  hat_beret_pink: './assets/costumes/hat_beret_pink.png',
  hat_beret_cocoa: './assets/costumes/hat_beret_cocoa.png',
  hat_beret_mint: './assets/costumes/hat_beret_mint.png',
  hat_beanie: './assets/costumes/hat_beanie.png',
  hat_sailor: './assets/costumes/hat_sailor.png',
  hat_detective: './assets/costumes/hat_detective.png',
  hat_acorn: './assets/costumes/hat_acorn.png',
  hat_bear: './assets/costumes/hat_bear.png',
  hat_bunny: './assets/costumes/hat_bunny.png',
  hat_cloud: './assets/costumes/hat_cloud.png',
  // v73 모자 수채화 PNG 20종
  hat_mushroom: './assets/costumes/hat_mushroom.png',
  hat_fox: './assets/costumes/hat_fox.png',
  hat_cat: './assets/costumes/hat_cat.png',
  hat_panda: './assets/costumes/hat_panda.png',
  hat_frog: './assets/costumes/hat_frog.png',
  hat_deer: './assets/costumes/hat_deer.png',
  hat_penguin: './assets/costumes/hat_penguin.png',
  hat_picnic: './assets/costumes/hat_picnic.png',
  hat_sakura: './assets/costumes/hat_sakura.png',
  hat_party: './assets/costumes/hat_party.png',
  hat_grad: './assets/costumes/hat_grad.png',
  hat_knight: './assets/costumes/hat_knight.png',
  hat_santa: './assets/costumes/hat_santa.png',
  hat_bamboo: './assets/costumes/hat_bamboo.png',
  hat_aviator: './assets/costumes/hat_aviator.png',
  hat_hood: './assets/costumes/hat_hood.png',
  hat_tulip: './assets/costumes/hat_tulip.png',
  hat_melon: './assets/costumes/hat_melon.png',
  hat_whale: './assets/costumes/hat_whale.png',
  hat_feather: './assets/costumes/hat_feather.png',
  wizard: './assets/costumes/wizard.png',
  mag_sakura: './assets/costumes/mag_sakura.png',
  mag_emerald: './assets/costumes/mag_emerald.png',
  mag_midnight: './assets/costumes/mag_midnight.png',
  mag_angel: './assets/costumes/mag_angel.png',
  mag_devil: './assets/costumes/mag_devil.png',
  mag_unicorn: './assets/costumes/mag_unicorn.png',
  mag_leaf: './assets/costumes/mag_leaf.png',
  mag_clover: './assets/costumes/mag_clover.png',
  mag_moon: './assets/costumes/mag_moon.png',
  mag_crystal: './assets/costumes/mag_crystal.png',
  mag_rainbow: './assets/costumes/mag_rainbow.png',
  // v73 마법 수채화 PNG 20종
  mag_galaxy: './assets/costumes/mag_galaxy.png',
  mag_sun: './assets/costumes/mag_sun.png',
  mag_thunder: './assets/costumes/mag_thunder.png',
  mag_dragon: './assets/costumes/mag_dragon.png',
  mag_phoenix: './assets/costumes/mag_phoenix.png',
  mag_cloud: './assets/costumes/mag_cloud.png',
  mag_ocean: './assets/costumes/mag_ocean.png',
  mag_snow: './assets/costumes/mag_snow.png',
  mag_star_halo: './assets/costumes/mag_star_halo.png',
  mag_wing: './assets/costumes/mag_wing.png',
  mag_rose: './assets/costumes/mag_rose.png',
  mag_aurora: './assets/costumes/mag_aurora.png',
  mag_clock: './assets/costumes/mag_clock.png',
  mag_fairy: './assets/costumes/mag_fairy.png',
  mag_heart: './assets/costumes/mag_heart.png',
  mag_bubble: './assets/costumes/mag_bubble.png',
  mag_fox: './assets/costumes/mag_fox.png',
  mag_mushroom: './assets/costumes/mag_mushroom.png',
  mag_meteor: './assets/costumes/mag_meteor.png',
  mag_celestial: './assets/costumes/mag_celestial.png',
  crown: './assets/costumes/crown.png',
  crn_rose: './assets/costumes/crn_rose.png',
  crn_pearl: './assets/costumes/crn_pearl.png',
  crn_ice: './assets/costumes/crn_ice.png',
  crn_ruby: './assets/costumes/crn_ruby.png',
  crn_sapphire: './assets/costumes/crn_sapphire.png',
  crn_emerald: './assets/costumes/crn_emerald.png',
  crn_sakura: './assets/costumes/crn_sakura.png',
  crn_star: './assets/costumes/crn_star.png',
  crn_cat: './assets/costumes/crn_cat.png',
  crn_lavender: './assets/costumes/crn_lavender.png',
  crn_diamond: './assets/costumes/crn_diamond.png',
  // v73 왕관 수채화 PNG 20종
  crn_sunflower: './assets/costumes/crn_sunflower.png',
  crn_moon: './assets/costumes/crn_moon.png',
  crn_ocean: './assets/costumes/crn_ocean.png',
  crn_butterfly: './assets/costumes/crn_butterfly.png',
  crn_cherry: './assets/costumes/crn_cherry.png',
  crn_peach: './assets/costumes/crn_peach.png',
  crn_forest: './assets/costumes/crn_forest.png',
  crn_snow: './assets/costumes/crn_snow.png',
  crn_fairy: './assets/costumes/crn_fairy.png',
  crn_amber: './assets/costumes/crn_amber.png',
  crn_royal_blue: './assets/costumes/crn_royal_blue.png',
  crn_phoenix: './assets/costumes/crn_phoenix.png',
  crn_galaxy: './assets/costumes/crn_galaxy.png',
  crn_bloom: './assets/costumes/crn_bloom.png',
  crn_dragon: './assets/costumes/crn_dragon.png',
  crn_rainbow: './assets/costumes/crn_rainbow.png',
  crn_platinum: './assets/costumes/crn_platinum.png',
  crn_celestial: './assets/costumes/crn_celestial.png',
  crn_aurora_tiara: './assets/costumes/crn_aurora_tiara.png',
  crn_morningstar: './assets/costumes/crn_morningstar.png',
  flower: './assets/costumes/flower.png',
  flw_sakura: './assets/costumes/flw_sakura.png',
  flw_sunflower: './assets/costumes/flw_sunflower.png',
  flw_lavender: './assets/costumes/flw_lavender.png',
  flw_rose: './assets/costumes/flw_rose.png',
  flw_hydrangea: './assets/costumes/flw_hydrangea.png',
  flw_camellia: './assets/costumes/flw_camellia.png',
  flw_canola: './assets/costumes/flw_canola.png',
  flw_autumn: './assets/costumes/flw_autumn.png',
  flw_berry: './assets/costumes/flw_berry.png',
  flw_babybreath: './assets/costumes/flw_babybreath.png',
  flw_gold: './assets/costumes/flw_gold.png',
  // v73 화관 수채화 PNG 20종
  flw_tulip: './assets/costumes/flw_tulip.png',
  flw_lily: './assets/costumes/flw_lily.png',
  flw_cosmos: './assets/costumes/flw_cosmos.png',
  flw_hibiscus: './assets/costumes/flw_hibiscus.png',
  flw_orchid: './assets/costumes/flw_orchid.png',
  flw_peony: './assets/costumes/flw_peony.png',
  flw_poppy: './assets/costumes/flw_poppy.png',
  flw_dahlia: './assets/costumes/flw_dahlia.png',
  flw_violet: './assets/costumes/flw_violet.png',
  flw_magnolia: './assets/costumes/flw_magnolia.png',
  flw_freesia: './assets/costumes/flw_freesia.png',
  flw_bluebell: './assets/costumes/flw_bluebell.png',
  flw_peachblossom: './assets/costumes/flw_peachblossom.png',
  flw_marigold: './assets/costumes/flw_marigold.png',
  flw_valley: './assets/costumes/flw_valley.png',
  flw_whitecamellia: './assets/costumes/flw_whitecamellia.png',
  flw_carnation: './assets/costumes/flw_carnation.png',
  flw_wildflower: './assets/costumes/flw_wildflower.png',
  flw_ice: './assets/costumes/flw_ice.png',
  flw_royal: './assets/costumes/flw_royal.png',
  glasses: './assets/costumes/glasses.png',
  gls_silver: './assets/costumes/gls_silver.png',
  gls_tortoise: './assets/costumes/gls_tortoise.png',
  gls_pink_heart: './assets/costumes/gls_pink_heart.png',
  gls_red_heart: './assets/costumes/gls_red_heart.png',
  gls_star: './assets/costumes/gls_star.png',
  gls_peach: './assets/costumes/gls_peach.png',
  gls_mint: './assets/costumes/gls_mint.png',
  gls_beach: './assets/costumes/gls_beach.png',
  gls_lavender: './assets/costumes/gls_lavender.png',
  gls_monocle: './assets/costumes/gls_monocle.png',
  gls_sky: './assets/costumes/gls_sky.png',
  // v73 안경 수채화 PNG 20종
  gls_round_rose: './assets/costumes/gls_round_rose.png',
  gls_red_round: './assets/costumes/gls_red_round.png',
  gls_sky_round: './assets/costumes/gls_sky_round.png',
  gls_square: './assets/costumes/gls_square.png',
  gls_halfmoon: './assets/costumes/gls_halfmoon.png',
  gls_flower_round: './assets/costumes/gls_flower_round.png',
  gls_cateye_black: './assets/costumes/gls_cateye_black.png',
  gls_butterfly: './assets/costumes/gls_butterfly.png',
  gls_leaf: './assets/costumes/gls_leaf.png',
  gls_cat_ear: './assets/costumes/gls_cat_ear.png',
  gls_oval_gold: './assets/costumes/gls_oval_gold.png',
  gls_snow: './assets/costumes/gls_snow.png',
  gls_ribbon: './assets/costumes/gls_ribbon.png',
  gls_sun: './assets/costumes/gls_sun.png',
  gls_bunny: './assets/costumes/gls_bunny.png',
  gls_panda: './assets/costumes/gls_panda.png',
  gls_gem: './assets/costumes/gls_gem.png',
  gls_sunset: './assets/costumes/gls_sunset.png',
  gls_crown: './assets/costumes/gls_crown.png',
  gls_crystal: './assets/costumes/gls_crystal.png',
  nck_scarf_red: './assets/costumes/nck_scarf_red.png',
  nck_scarf_cream: './assets/costumes/nck_scarf_cream.png',
  nck_scarf_mint: './assets/costumes/nck_scarf_mint.png',
  nck_scarf_lav: './assets/costumes/nck_scarf_lav.png',
  nck_bell_gold: './assets/costumes/nck_bell_gold.png',
  nck_bell_sky: './assets/costumes/nck_bell_sky.png',
  nck_pearl: './assets/costumes/nck_pearl.png',
  nck_bowtie: './assets/costumes/nck_bowtie.png',
  nck_bib_berry: './assets/costumes/nck_bib_berry.png',
  nck_cape_mint: './assets/costumes/nck_cape_mint.png',
  nck_pendant: './assets/costumes/nck_pendant.png',
  nck_royal_cape: './assets/costumes/nck_royal_cape.png',
  // v73 목도리 수채화 PNG 20종
  nck_scarf_pink: './assets/costumes/nck_scarf_pink.png',
  nck_scarf_sky: './assets/costumes/nck_scarf_sky.png',
  nck_scarf_yellow: './assets/costumes/nck_scarf_yellow.png',
  nck_bell_sakura: './assets/costumes/nck_bell_sakura.png',
  nck_bell_heart: './assets/costumes/nck_bell_heart.png',
  nck_scarf_fluff: './assets/costumes/nck_scarf_fluff.png',
  nck_pearl_rose: './assets/costumes/nck_pearl_rose.png',
  nck_bowtie_red: './assets/costumes/nck_bowtie_red.png',
  nck_scarf_plaid: './assets/costumes/nck_scarf_plaid.png',
  nck_bell_leaf: './assets/costumes/nck_bell_leaf.png',
  nck_bib_gingham: './assets/costumes/nck_bib_gingham.png',
  nck_bowtie_dot: './assets/costumes/nck_bowtie_dot.png',
  nck_pearl_black: './assets/costumes/nck_pearl_black.png',
  nck_bandana: './assets/costumes/nck_bandana.png',
  nck_cape_lace: './assets/costumes/nck_cape_lace.png',
  nck_pendant_moon: './assets/costumes/nck_pendant_moon.png',
  nck_cape_autumn: './assets/costumes/nck_cape_autumn.png',
  nck_pendant_heart: './assets/costumes/nck_pendant_heart.png',
  nck_cape_star: './assets/costumes/nck_cape_star.png',
  nck_cape_aurora: './assets/costumes/nck_cape_aurora.png',
  aura_stars: './assets/costumes/aura_stars.png',
  aura_hearts: './assets/costumes/aura_hearts.png',
  aura_sakura: './assets/costumes/aura_sakura.png',
  aura_bubbles: './assets/costumes/aura_bubbles.png',
  aura_notes: './assets/costumes/aura_notes.png',
  aura_snow: './assets/costumes/aura_snow.png',
  aura_butterflies: './assets/costumes/aura_butterflies.png',
  aura_clover: './assets/costumes/aura_clover.png',
  aura_sunbeam: './assets/costumes/aura_sunbeam.png',
  aura_moonlight: './assets/costumes/aura_moonlight.png',
  aura_rainbow: './assets/costumes/aura_rainbow.png',
  aura_royal_spark: './assets/costumes/aura_royal_spark.png',
  // v73 오라 수채화 PNG 20종
  aura_blossom: './assets/costumes/aura_blossom.png',
  aura_dew: './assets/costumes/aura_dew.png',
  aura_confetti: './assets/costumes/aura_confetti.png',
  aura_cloud: './assets/costumes/aura_cloud.png',
  aura_rain: './assets/costumes/aura_rain.png',
  aura_bells: './assets/costumes/aura_bells.png',
  aura_rosepetals: './assets/costumes/aura_rosepetals.png',
  aura_leaves: './assets/costumes/aura_leaves.png',
  aura_fireflies: './assets/costumes/aura_fireflies.png',
  aura_heart_bubbles: './assets/costumes/aura_heart_bubbles.png',
  aura_lanterns: './assets/costumes/aura_lanterns.png',
  aura_crystals: './assets/costumes/aura_crystals.png',
  aura_paws: './assets/costumes/aura_paws.png',
  aura_aurora: './assets/costumes/aura_aurora.png',
  aura_galaxy: './assets/costumes/aura_galaxy.png',
  aura_feathers: './assets/costumes/aura_feathers.png',
  aura_dandelion: './assets/costumes/aura_dandelion.png',
  aura_angel_halo: './assets/costumes/aura_angel_halo.png',
  aura_celestial: './assets/costumes/aura_celestial.png',
  aura_prism: './assets/costumes/aura_prism.png',
  hidden_aurora_crown: './assets/costumes/hidden_aurora_crown.png',
  hidden_crystal_wings: './assets/costumes/hidden_crystal_wings.png',
  hidden_galaxy_hat: './assets/costumes/hidden_galaxy_hat.png',
  hidden_sakura_halo: './assets/costumes/hidden_sakura_halo.png',
  hidden_star_cape: './assets/costumes/hidden_star_cape.png',
  hidden_rainbow_glasses: './assets/costumes/hidden_rainbow_glasses.png',
};

// v115: 옷장 목록 스와치 전용 192px WebP 썸네일 맵 — 고양이 실제 착용 렌더링은 원본 PNG 유지
// (생성: Python Pillow 192px max · quality 80 · assets/thumbs/costumes/{id}.webp, 약 94% 용량 절감)
export const COSTUME_THUMB_MAP = Object.fromEntries(
  Object.keys(COSTUME_PNG_MAP).map((id) => [id, `./assets/thumbs/costumes/${id}.webp`])
);

// 수채화 PNG를 기존 x·y·s·rot 앵커(0~100 프레임 기준)에 맞춰 배치하기 위한 슬롯별 박스
// w·h: 프레임 대비 박스 크기(% × s), px·py: 앵커가 박스의 어느 지점인지(%), dy: 앵커 아래로 미세 이동(× s), op: object-position
export const COSTUME_PNG_GEOM = {
  hat:     { w: 68, h: 44, px: 50, py: 100, dy: 3, op: 'center bottom' },
  ribbon:  { w: 64, h: 68, px: 50, py: 50,  dy: 0, op: 'center' },
  flower:  { w: 72, h: 68, px: 50, py: 56,  dy: 0, op: 'center' },
  glasses: { w: 78, h: 44, px: 50, py: 50,  dy: 0, op: 'center' },
  neck:    { w: 72, h: 80, px: 50, py: 50,  dy: 0, op: 'center' },
  aura:    { w: 92, h: 92, px: 50, py: 50,  dy: 0, op: 'center' }
};
// 슬롯 기본값에서 조금 조정이 필요한 아이템만
export const COSTUME_PNG_OVERRIDES = {
  nck_pearl: { dy: 8 }
};

// PNG 로드 실패 시 기존 SVG 폴백으로 되돌아가기 위한 기억(재렌더링 때 404 반복 방지)
const missingCostumePngs = new Set();
if (typeof window !== 'undefined') {
  window.__nyangMissingPng = window.__nyangMissingPng || missingCostumePngs;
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
  },
  // v93 존 고양이: 정면 스프라이트(머리 중앙 x≈48, 귀 끝 y≈8, 눈 y≈27, 목 y≈45) 기준 앵커
  podo: {
    hat:     { x: 48.0, y: 10.5, s: 0.44, rot: 0 },
    ribbon:  { x: 37.0, y: 11.0, s: 0.35, rot: -22 },
    flower:  { x: 48.0, y: 13.0, s: 0.47, rot: 0 },
    glasses: { x: 48.0, y: 27.0, s: 0.42, rot: 0 },
    neck:    { x: 48.0, y: 45.0, s: 0.50, rot: 0 },
    aura:    { x: 48.0, y: 34.0, s: 0.92, rot: 0 }
  },
  soli: {
    hat:     { x: 48.0, y: 10.5, s: 0.44, rot: 0 },
    ribbon:  { x: 59.0, y: 11.0, s: 0.35, rot: 22 },
    flower:  { x: 48.0, y: 13.0, s: 0.47, rot: 0 },
    glasses: { x: 48.0, y: 27.0, s: 0.42, rot: 0 },
    neck:    { x: 48.0, y: 45.0, s: 0.50, rot: 0 },
    aura:    { x: 48.0, y: 34.0, s: 0.92, rot: 0 }
  },
  melo: {
    hat:     { x: 48.0, y: 10.5, s: 0.44, rot: 0 },
    ribbon:  { x: 37.0, y: 11.0, s: 0.35, rot: -22 },
    flower:  { x: 48.0, y: 13.0, s: 0.47, rot: 0 },
    glasses: { x: 48.0, y: 27.0, s: 0.42, rot: 0 },
    neck:    { x: 48.0, y: 45.0, s: 0.50, rot: 0 },
    aura:    { x: 48.0, y: 34.0, s: 0.92, rot: 0 }
  },
  soda: {
    hat:     { x: 48.0, y: 10.5, s: 0.44, rot: 0 },
    ribbon:  { x: 59.0, y: 11.0, s: 0.35, rot: 22 },
    flower:  { x: 48.0, y: 13.0, s: 0.47, rot: 0 },
    glasses: { x: 48.0, y: 27.0, s: 0.42, rot: 0 },
    neck:    { x: 48.0, y: 45.0, s: 0.50, rot: 0 },
    aura:    { x: 48.0, y: 34.0, s: 0.92, rot: 0 }
  },
  santany: {
    hat:     { x: 48.0, y: 10.5, s: 0.44, rot: 0 },
    ribbon:  { x: 37.0, y: 11.0, s: 0.35, rot: -22 },
    flower:  { x: 48.0, y: 13.0, s: 0.47, rot: 0 },
    glasses: { x: 48.0, y: 27.0, s: 0.42, rot: 0 },
    neck:    { x: 48.0, y: 45.0, s: 0.50, rot: 0 },
    aura:    { x: 48.0, y: 34.0, s: 0.92, rot: 0 }
  }
};

// Kenney Pixepal 감성: 선명한 다크 픽셀 아웃라인(#3A2838) + 계단형 블록/베벨 하이라이트 + 흰색 픽셀 도트 광택
function renderCostumeShape(co, filterAttr = '') {
  const c1 = co.primary || '#FFC2D1';
  const c2 = co.secondary || '#FF8DA5';
  const c3 = co.accent || '#FFE699';
  const ink = typeof STORY_INK !== 'undefined' ? STORY_INK : '#5A3E30'; // ← 이 줄 추가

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

// (기존) 고양이별 정밀 앵커가 적용된 Pixepal 아케이드 코스튬 SVG — PNG가 없을 때의 폴백
function renderCostumeSvgOverlay(co, catId = 'mochi', anchorSet = null) {
  if (!co || co.shape === 'none') return '';

  const anchors = anchorSet || CAT_ANCHORS[catId] || CAT_ANCHORS.mochi;
  const a = anchors[co.slot] || anchors.hat;
  costumeSvgSeq = (costumeSvgSeq + 1) % 100000;
  const uid = `pxc_${catId}_${costumeSvgSeq}`;

  // Kenney Pixepal 오브젝트 특유의 바깥쪽 깔끔한 흰색 테두리(White Sticker Outline) + 하드 블록 그림자
  const defs = `
    <defs>
      <filter id="${uid}" x="-35%" y="-35%" width="170%" height="170%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="1.0" result="dilated"/>
        <feFlood flood-color="#FFFDF8" flood-opacity="0.92" result="cream"/>
        <feComposite in="cream" in2="dilated" operator="in" result="outline"/>
        <feDropShadow in="outline" dx="0" dy="1.6" stdDeviation="1.1" flood-color="${STORY_INK}" flood-opacity="0.24" result="shadowed"/>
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

// v65: 고양이별 x·y·s·rot 앵커에 수채화 PNG 의상을 그대로 얹는 오버레이 (출렁·걷기·달리기·낮잠 포즈 레이어 포함)
export function renderCostumeOverlay(costumeId, catId = 'mochi', anchorSet = null) {
  if (!costumeId || costumeId === 'none') return '';
  const co = COSTUMES.find(c => c.id === costumeId);
  if (!co || co.shape === 'none') return '';

  const pngPath = COSTUME_PNG_MAP[co.id];
  if (!pngPath || missingCostumePngs.has(pngPath)) {
    return renderCostumeSvgOverlay(co, catId, anchorSet);
  }

  const anchors = anchorSet || CAT_ANCHORS[catId] || CAT_ANCHORS.mochi;
  const a = anchors[co.slot] || anchors.hat;
  const g = { ...(COSTUME_PNG_GEOM[co.slot] || COSTUME_PNG_GEOM.hat), ...(COSTUME_PNG_OVERRIDES[co.id] || {}) };
  const w = (g.w * a.s).toFixed(2);
  const h = (g.h * a.s).toFixed(2);
  const y = (a.y + (g.dy || 0) * a.s).toFixed(2);
  // 오라 PNG는 고양이를 감싸는 프레임 그림이라 고양이 이미지 뒤에 깔아야 얼굴이 가려지지 않아요
  const behindClass = co.slot === 'aura' ? 'behind-cat' : '';
  const style = [
    `left:${a.x}%`,
    `top:${y}%`,
    `width:${w}%`,
    `height:${h}%`,
    `object-position:${g.op}`,
    `transform:translate(-${g.px}%, -${g.py}%) rotate(${a.rot}deg)`,
    `transform-origin:${g.px}% ${g.py}%`
  ].join(';');

  return `
    <div class="cat-costume-overlay costume-png-overlay ${behindClass}" aria-hidden="true">
      <img src="${pngPath}" alt="" class="costume-png" draggable="false" decoding="async" style="${style}"
           onerror="(window.__nyangMissingPng&&window.__nyangMissingPng.add('${pngPath}'));this.style.display='none';" />
    </div>
  `;
}

// 옷장 타일용 Pixepal 스타일 아이템 아이콘 배지 (시스템 이모지 대신 실제 Pixepal 코스튬 아트워크 표시!)
export function renderCostumePixelBadge(co) {
  if (!co || co.id === 'none') {
    return `
      <svg viewBox="-36 -36 72 72" class="pixepal-item-svg" aria-hidden="true">
          <rect x="-18" y="-14" width="36" height="28" rx="9" fill="#FFCB9A" stroke="${STORY_INK}" stroke-width="3"/>
          <polygon points="-16,-11 -18,-25 -5,-14" fill="#FFCB9A" stroke="${STORY_INK}" stroke-width="3" stroke-linejoin="round"/>
          <polygon points="16,-11 18,-25 5,-14" fill="#FFCB9A" stroke="${STORY_INK}" stroke-width="3" stroke-linejoin="round"/>
          <rect x="-9" y="-3" width="4" height="5" rx="1.5" fill="${STORY_INK}"/>
          <rect x="5" y="-3" width="4" height="5" rx="1.5" fill="${STORY_INK}"/>
          <rect x="-2.5" y="2" width="5" height="3.5" rx="1.5" fill="#FF85A1"/>
        </svg>
      `;
    }

  const pngPath = COSTUME_PNG_MAP[co.id];
  const thumbPath = COSTUME_THUMB_MAP[co.id] || pngPath;
  if (pngPath && !missingCostumePngs.has(pngPath)) {
    // v115: 옷장 스와치는 192px WebP 썸네일 우선 → 실패 시 원본 PNG 1회 폴백
    return `<img src="${thumbPath}" data-full-src="${pngPath}" alt="" class="costume-icon-png costume-thumb" loading="lazy" decoding="async" draggable="false"
                 onerror="if(this.dataset.fb!=='1'&&this.dataset.fullSrc){this.dataset.fb='1';this.src=this.dataset.fullSrc;}else{(window.__nyangMissingPng&&window.__nyangMissingPng.add('${pngPath}'));this.style.display='none';}" />`;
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
        <img src="${getCatImgPath(catId)}" alt="${getCatAltName(catId)}" class="anime-cat-img" draggable="false" />
        ${renderCostumeOverlay(costume, catId)}
      </div>
    </div>
  `;
}

// ===== 포즈 스프라이트 세트 (원본과 같은 화풍의 추가 포즈 이미지) =====
// 각 포즈 이미지는 448x448 정사각 프레임(투명 배경)이고, anchors는 프레임 기준(%) 코스튬 위치예요.
// 포즈 이미지가 없는 고양이는 기존 원본 일러스트 + 말랑 모션으로 자동 대체돼요.
function buildStandardPoseSet(catId) {
  return {
    wink: {
      src: `./assets/cats/poses/${catId}_wink.webp`,
      anchors: {
        hat:     { x: 54.0, y: 11.0, s: 0.45, rot: 0 },
        ribbon:  { x: 43.0, y: 12.0, s: 0.36, rot: -22 },
        flower:  { x: 54.0, y: 13.5, s: 0.47, rot: 0 },
        glasses: { x: 56.0, y: 29.0, s: 0.43, rot: 0 },
        neck:    { x: 56.0, y: 47.0, s: 0.50, rot: 0 },
        aura:    { x: 54.0, y: 34.0, s: 0.92, rot: 0 }
      }
    },
    walkA: {
      src: `./assets/cats/poses/${catId}_walk_a.webp`,
      anchors: {
        hat:     { x: 71.5, y: 28.0, s: 0.36, rot: 5 },
        ribbon:  { x: 60.0, y: 27.0, s: 0.30, rot: -22 },
        flower:  { x: 71.0, y: 29.5, s: 0.38, rot: 5 },
        glasses: { x: 77.0, y: 45.0, s: 0.35, rot: -3 },
        neck:    { x: 67.0, y: 59.0, s: 0.40, rot: 20 },
        aura:    { x: 55.0, y: 52.0, s: 0.90, rot: 0 }
      }
    },
    walkB: {
      src: `./assets/cats/poses/${catId}_walk_b.webp`,
      anchors: {
        hat:     { x: 72.0, y: 30.0, s: 0.36, rot: 5 },
        ribbon:  { x: 61.0, y: 29.0, s: 0.30, rot: -22 },
        flower:  { x: 71.5, y: 31.5, s: 0.38, rot: 5 },
        glasses: { x: 77.0, y: 45.0, s: 0.35, rot: -3 },
        neck:    { x: 67.0, y: 59.0, s: 0.40, rot: 20 },
        aura:    { x: 55.0, y: 52.0, s: 0.90, rot: 0 }
      }
    },
    run: {
      src: `./assets/cats/poses/${catId}_run.webp`,
      anchors: {
        hat:     { x: 74.5, y: 39.0, s: 0.33, rot: 6 },
        ribbon:  { x: 63.0, y: 43.0, s: 0.28, rot: -22 },
        flower:  { x: 75.0, y: 41.0, s: 0.34, rot: 6 },
        glasses: { x: 80.4, y: 54.0, s: 0.33, rot: -5 },
        neck:    { x: 72.0, y: 68.0, s: 0.38, rot: 20 },
        aura:    { x: 55.0, y: 60.0, s: 0.90, rot: 0 }
      }
    },
    sleep: {
      src: `./assets/cats/poses/${catId}_sleep.webp`,
      anchors: {
        hat:     { x: 23.6, y: 50.0, s: 0.45, rot: -30 },
        ribbon:  { x: 41.0, y: 44.0, s: 0.36, rot: -10 },
        flower:  { x: 24.0, y: 51.0, s: 0.47, rot: -30 },
        glasses: { x: 33.0, y: 69.0, s: 0.43, rot: -24 },
        neck:    { x: 52.0, y: 62.0, s: 0.45, rot: 65 },
        aura:    { x: 50.0, y: 52.0, s: 0.95, rot: 0 }
      }
    }
  };
}

const POSE_SETS = {
  mochi: buildStandardPoseSet('mochi'),
  oreo: buildStandardPoseSet('oreo'),
  kong: buildStandardPoseSet('kong'),
  cloud: buildStandardPoseSet('cloud'),
  latte: buildStandardPoseSet('latte'),
  snow: buildStandardPoseSet('snow'),
  bori: buildStandardPoseSet('bori'),
  peach: buildStandardPoseSet('peach')
};
// v120: 4프레임 걷기 → v121: 마을 고양이 8종 전원 — CAT_WALK_CYCLES 에 등록된 고양이 모두
// 중간 프레임 레이어(walkMidA = walk_mid_a, walkMidB = walk_mid_b)를 포즈 세트에 더한다.
// 순서: walkA → walkMidA → walkB → walkMidB (의상 앵커는 walkA/walkB 와 동일한 좌표계).
for (const catId of Object.keys(CAT_WALK_CYCLES)) {
  const set = POSE_SETS[catId];
  const frames = CAT_WALK_CYCLES[catId];
  if (!set || !Array.isArray(frames) || frames.length !== 4) continue;
  set.walkMidA = { src: `./assets/cats/poses/${catId}_${frames[1]}.webp`, anchors: set.walkA.anchors };
  set.walkMidB = { src: `./assets/cats/poses/${catId}_${frames[3]}.webp`, anchors: set.walkB.anchors };
  set.walkCycle = ['walkA', 'walkMidA', 'walkB', 'walkMidB'];
}
export const WALK4_CAT_IDS = Object.freeze(Object.keys(CAT_WALK_CYCLES).filter((id) => POSE_SETS[id] && POSE_SETS[id].walkMidA));
export function getCatPoseSet(catId) {
  return POSE_SETS[catId] || null;
}
// v95 존 고양이 포즈 (walk_a/walk_b 교차 걸음 + run 도약, sleep/wink 유지)
function buildZonePoseSet(catId) {
  const walkAnchors = {
    hat: { x: 70, y: 18, s: 0.36, rot: 4 }, ribbon: { x: 59, y: 17, s: 0.30, rot: -22 },
    flower: { x: 70, y: 20, s: 0.38, rot: 4 }, glasses: { x: 76, y: 36, s: 0.34, rot: 0 },
    neck: { x: 66, y: 52, s: 0.40, rot: -10 }, aura: { x: 50, y: 50, s: 0.92, rot: 0 } };
  return {
    wink: { src: getPoseImgPath(catId, 'wink'), anchors: {
      hat: { x: 50, y: 12, s: 0.44, rot: 0 }, ribbon: { x: 38, y: 13, s: 0.35, rot: -22 },
      flower: { x: 50, y: 15, s: 0.47, rot: 0 }, glasses: { x: 50, y: 30, s: 0.42, rot: 0 },
      neck: { x: 50, y: 50, s: 0.50, rot: 0 }, aura: { x: 50, y: 40, s: 0.92, rot: 0 } } },
    walkA: { src: getPoseImgPath(catId, 'walk_a'), anchors: walkAnchors },
    walkB: { src: getPoseImgPath(catId, 'walk_b'), anchors: walkAnchors },
    run: { src: getPoseImgPath(catId, 'run'), anchors: {
      hat: { x: 74, y: 30, s: 0.34, rot: 6 }, ribbon: { x: 63, y: 33, s: 0.28, rot: -22 },
      flower: { x: 74, y: 32, s: 0.36, rot: 6 }, glasses: { x: 80, y: 46, s: 0.33, rot: 0 },
      neck: { x: 70, y: 60, s: 0.38, rot: -10 }, aura: { x: 52, y: 56, s: 0.92, rot: 0 } } },
    sleep: { src: getPoseImgPath(catId, 'sleep'), anchors: {
      hat: { x: 34, y: 34, s: 0.42, rot: -18 }, ribbon: { x: 46, y: 32, s: 0.34, rot: -8 },
      flower: { x: 34, y: 36, s: 0.45, rot: -18 }, glasses: { x: 36, y: 52, s: 0.40, rot: -10 },
      neck: { x: 48, y: 62, s: 0.45, rot: 40 }, aura: { x: 50, y: 55, s: 0.95, rot: 0 } } }
  };
}
for (const id of ZONE_CAT_IDS_ART) POSE_SETS[id] = buildZonePoseSet(id);
for (const id of EVENT_CAT_IDS_ART) POSE_SETS[id] = buildZonePoseSet(id);

export const POSE_CAT_IDS = Object.keys(POSE_SETS);

// 포즈 이미지 경로 → 포즈 키 (sit 원본 이미지는 null → 앉은 자세 앵커 사용)
export function getPoseKeyFromSrc(src = '') {
  if (/_sleep\.(png|webp|svg)$/.test(src)) return 'sleep';
  if (/_wink\.(png|webp|svg)$/.test(src)) return 'wink';
  if (/_walk_mid_a\.(png|webp|svg)$/.test(src)) return 'walkMidA'; // v120 4프레임 / v121 8종 확장
  if (/_walk_mid_b\.(png|webp|svg)$/.test(src)) return 'walkMidB';
  if (/_walk(_a)?\.(png|webp|svg)$/.test(src)) return 'walkA';
  if (/_walk_b\.(png|webp|svg)$/.test(src)) return 'walkB';
  if (/_run\.(png|webp|svg)$/.test(src)) return 'run';
  return null;
}

// 현재 고양이의 포즈 이미지에 맞는 코스튬 앵커 세트 (포즈 세트가 없으면 null → 기본 앵커)
export function getCostumePoseAnchors(catId, poseSrc) {
  const key = getPoseKeyFromSrc(poseSrc);
  if (!key) return null;
  const pose = POSE_SETS[catId] && POSE_SETS[catId][key];
  return pose ? pose.anchors : null;
}

function renderPoseLayer(cls, pose, catId, costume, alt) {
  return `
    <div class="pose-layer ${cls}">
      <img src="${pose.src}" alt="${alt}" class="pose-img" draggable="false" decoding="sync" />
      ${renderCostumeOverlay(costume, catId, pose.anchors)}
    </div>
  `;
}

// 하우스 씬용 고양이 렌더러: 원본 수채화 일러스트 + (포즈 세트가 있는 고양이는) 윙크·걷기·달리기·낮잠 포즈 레이어
// 상태(.state-*)에 따라 CSS가 알맞은 포즈 레이어만 보여줘요.
export function render3DCatActorInner(catId, dispName, costume = 'none') {
  const set = POSE_SETS[catId];
  const sit = `
    <div class="pose-layer pose-sit">
      <img src="${getCatImgPath(catId)}" alt="${dispName}" class="room-cat-img" draggable="false" decoding="sync" />
      ${renderCostumeOverlay(costume, catId)}
    </div>
  `;
  if (!set) {
    return `<div class="cat-3d-torso">${sit}</div>`;
  }
  // v120: 4프레임 걷기 — 중간 프레임 레이어 2장을 끼워 넣고 has-walk4 클래스로 표시한다 (v121: 8종 전원).
  const walk4 = !!(set.walkMidA && set.walkMidB);
  return `
    <div class="cat-3d-torso has-poses${walk4 ? ' has-walk4' : ''}">
      ${sit}
      ${renderPoseLayer('pose-wink', set.wink, catId, costume, dispName)}
      ${renderPoseLayer('pose-walk-a', set.walkA, catId, costume, dispName)}
      ${walk4 ? renderPoseLayer('pose-walk-mid-a', set.walkMidA, catId, costume, dispName) : ''}
      ${renderPoseLayer('pose-walk-b', set.walkB, catId, costume, dispName)}
      ${walk4 ? renderPoseLayer('pose-walk-mid-b', set.walkMidB, catId, costume, dispName) : ''}
      ${renderPoseLayer('pose-run', set.run, catId, costume, dispName)}
      ${renderPoseLayer('pose-sleep', set.sleep, catId, costume, dispName)}
    </div>
  `;
}
