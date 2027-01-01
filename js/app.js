// 냥이네 마법의 레시피 - 메인 앱 컨트롤러 (v9 · 2D 자유 탐색 월드맵 + 오버레이 시트 + Phase 4 통합)

import {
  CATS, COSTUMES, HOUSE_FLOORS, FURNITURE, SNACKS, ACHIEVEMENTS,
  MERGE_CHAINS, HIDDEN_REWARD_POOL, FAMILY_COUPONS,
  getMergeItemMeta, getMaxEnergy, getIncomePerSec, getChefRank,
  getTodayGuest, getCatDisplayName,
  getCostumeInventoryInfo, getOrderComboMult, getCatLevelInfo, getCatCareStatus,
  getEquippedForFloor, formatNum,
  getItemPrice, canAffordItem, formatPriceLabel, rarityBadgeHtml
} from './data.js';
import {
  loadState, saveState, exportSaveCode, importSaveCode, formatDuration,
  generateOrder, ensureDailyState, getEnergyRecoverIntervalSec, computeOfflineProgress,
  applyOfflineReward, getDisplayNickname, syncGuestbookNickname, readGuestbookNickname, sanitizeDisplayName
} from './storage.js';
// v114: 닉네임 기준 접속 로그 트래커 (앱 로드 1회 + visible 복귀 시 30분 쿨다운 · 실패해도 조용히 무시)
import {
  initVisitTracker, sendVisit, shouldShowNicknameOnboarding, markNicknameOnboarded, getVisitNickname,
  NICK_ONBOARDED_KEY as VISIT_NICK_ONBOARDED_KEY, MAX_NICKNAME_LEN as VISIT_NICKNAME_MAX_LEN
} from './visitTracker.js';
import {
  getDailyLimitedOffers, getKstDateKey, getMsUntilKstMidnight, formatHms,
  isLimitedBoughtToday, markLimitedBought
} from './limitedShop.js';
import {
  ensureDailyBoardState, trackDailyEvent,
  claimAttendance as claimDailyBoardAttendance,
  claimQuest as claimDailyBoardQuest,
  claimAllClear as claimDailyBoardAllClear,
  claimAllToday, getDailyHiddenProgress, getTodayTaskSummary,
  BOARD_QUESTS, HIDDEN_BOX_REWARD
} from './dailyBoard.js';
import { audio } from './audio.js';
import { renderCatSVG, renderCostumeOverlay, getCostumePoseAnchors, renderCostumePixelBadge, getCatImgPath, POSE_CAT_IDS, getPoseImgPath } from './art/cats.js';
import { FLOOR_SPOTS, FURN_BOXES, getTimePeriod, clampFurniturePos, clampFurnitureScale, clampFurnitureRotate, renderFurniturePixelBadge } from './art/room.js';
import { getTodayKey, getTodayDisplayLabel } from './art/hiddenStages.js';
import { icon } from './art/icons.js';
import { ARCADE_GAMES, getTodayBonusGameIds, calcArcadeRewards } from './games/arcadeCatalog.js';
import { startArcadeGame, stopArcadeGame, finishArcadeGame, getArcadeSession } from './games/arcadeEngine.js';
// v140: 미니게임 자동 저장 · 이어하기 슬롯
import { readArcadeResume, writeArcadeResume, clearArcadeResume } from './games/arcadeResume.js';
import {
  renderWorldMap, renderWorldDrawer, renderZonePanelModal, renderChristmasModal,
  isDayPeriod, WORLD_WIDTH, WORLD_HEIGHT, WORLD_LANDMARKS
} from './views/worldMapView.js';
import {
  getZoneById, isZoneUnlocked, getNextLockedZone, canUnlockZone,
  getCameraBounds, clampCameraCenterToZones, ZONE_OVERLAP, ZONE_PREVIEW_WIDTH, VILLAGE_X, VILLAGE_Y, WORLD_RENDER_SCALE,
  findZoneFacilityOption, findZoneDecorOption, grantUnlockedZoneCats, ZONE_CAT_IDS
} from './zones.js';
// v99: 존 DLC 1단계 — 4개 존 전용 활동·보상 루프 + 활성 버프
import {
  ensureZoneDlcState, ensureZoneDlcDaily, pruneExpiredBuffs, getActiveBuffs,
  getStarGainMultiplier, craftPotion, usePotion, canFish, resolveFishing,
  cookCampSnack, feedCampSnack, finishKaraoke, pullGacha,
  renderZoneActivityModal, renderActiveBuffChipsInner, getZoneActivityChipBadge,
  buffValueLabel, formatBuffRemaining,
  KARAOKE_NOTE_TIMES, KARAOKE_DURATION_MS, KARAOKE_PERFECT_MS, KARAOKE_GOOD_MS, FISHING_WINDOW_MS
} from './zoneActivities.js';
// v100: 존 DLC 2단계 — 존 한정 수집품 도감 · 영구 보너스
import {
  renderZoneCodexModal, getCodexUnseenIds, markCodexSeen
} from './zoneCodex.js';
// v101: 존 DLC 3단계 — 돌발 방문·깜짝 이벤트 알림 배지
import {
  tickZoneEvents, claimZoneEvent, getActiveZoneEvent, getActiveZoneEventForZone,
  renderZoneEventModal, renderZoneEventChip, renderVillageEventBanner, formatEventRemaining
} from './zoneEvents.js';
// v102: 존 DLC 4단계 — 마스코트 스토리·전용 퀘스트
import {
  ZONE_QUEST_ORDER, claimZoneQuest, renderZoneQuestModal, syncZoneQuestReady,
  getZoneQuestsSummary, getZoneQuestZoneSummary
} from './zoneQuests.js';
import { renderMergeView, canFulfillOrder } from './views/mergeView.js';
import { renderCatsView } from './views/catsView.js';
import { renderMinigameView, arcadePauseOverlayHtml } from './views/minigameView.js';
// v123: 오락실 미니게임 TOP 10 랭킹 (Google 시트 웹훅 · 게임 종료 시 백그라운드 자동 제출)
import { submitArcadeScore, fetchArcadeRanking, pickDefaultRankingGameId, getRankingNickname } from './arcadeRanking.js';
import { renderArcadeRankingModal } from './views/arcadeRankingView.js';
import { renderAlbumView, getReadyMissionCounts } from './views/albumView.js';
import {
  PHOTO_CARD_FRAMES, PHOTO_CARD_MEMO_MAX,
  renderRoomPhotoCard, renderPhotoCardModal, isPhotoShareSupported, getPhotoCardFileName
} from './photoCard.js';
// v111: 포토카드 앨범(사진첩) & 오늘의 사진 추억 보상
import {
  photoAlbumList, photoAlbumAdd, photoAlbumRemove,
  buildPhotoAlbumRecord, claimDailyPhotoMemoryReward,
  PHOTO_ALBUM_MAX_PHOTOS, PHOTO_THUMB_MAX_SIDE, PHOTO_THUMB_QUALITY, PHOTO_FULL_QUALITY,
  PHOTO_MEMORY_REWARD, getPhotoDateKey
} from './photoAlbum.js';
import { renderPhotoAlbumModal, renderPhotoViewerModal } from './views/photoAlbumView.js';
// v112: ✨ 시즌 패스「계절 별빛 여정」— 포인트 누적 · 보상 수령 · 시즌 전환
import {
  ensureSeasonPassState, addSeasonPoints, syncSeasonPassFromState,
  claimSeasonTierReward, claimAllSeasonRewards,
  getSeasonDescriptor, SEASON_POINTS,
  getUnlockedSeasonFrameIds, isSeasonFrameUnlocked
} from './seasonPass.js';
import { renderSeasonPassModal, summarizeSeasonClaimResult } from './views/seasonPassView.js';
import { initWeatherSkyFx, setWeatherSnapshot, cycleWeatherPreview, syncWeatherFxDom, confineRoomWeatherFx, getWeatherFxState, resolveWeatherWidgetIcon } from './weatherSky.js';
// v118: PixiJS WebGL 월드 환경 레이어 (1단계) — 실패·미지원 시 기존 DOM/CSS 연출로 폴백
import { initPixiWorld, attachPixiWorld, refreshPixiScene, setPixiUiPaused } from './pixiWorld.js';
// v137: ⚡ 그래픽 품질(고화질 / 쾌적 모드) 설정 — localStorage 저장 · 즉시 전환
import { initGfxQuality, setGfxQuality, GFX_QUALITY_ECO } from './perfQuality.js';
// v119: 고양이 액터 60fps 절차적 모션 (Pixi ticker 연동 · 폴백 시 rAF) + 쓰다듬기 젤리 바운스
import { initCatMotion, bounceCat, bounceAllCats } from './catMotion.js';
import { mountWorldCats, syncWorldCatsPaused, stepWorldCats, stepZoneMascots, reactWorldCat, lureCatsToPoint } from './worldCats.js';
// v131: 계절·테마 숲 스킨(5종) · 마을 필드 미니 소품 8종 · 하단 원목 요리 선반
import { getVillageTheme, nextVillageThemeId, normalizeVillageTheme, isValidVillageTheme, VILLAGE_THEME_STORAGE_KEY } from './villageTheme.js';
import { claimVillageProp, getPropCooldownRemainingMs, formatPropCooldown, getVillageProp, VILLAGE_PROPS } from './villageProps.js';
import { autoProduceDish, addDishToShelf, sellDishAt, sellAllDishes, renderDishShelf, getDishShelfTotal, ensureDishShelf, isDish, DISH_SHELF_MAX } from './dishShelf.js';
import { upgradeChristmasTree, CHRISTMAS_CAT_ID } from './christmas.js';
// v109: 힐링 ASMR · 취향 간식 · 하트 호감도 · 오늘의 부탁 · 오늘의 날씨 보너스 · 날씨 손님
import {
  loadAsmrPref, saveAsmrPref, sanitizeAsmrMode, getAsmrModeMeta,
  getCurrentAsmrRecommendation, getLiveWeatherInput, getCurrentWeatherBonus, getWeatherJellyMultiplier,
  ensureDailyFavRequest, completeDailyFavRequest,
  ensureWeatherGuestState, claimWeatherGuest,
  addAffection, addAffectionToOwned, absorbHearts, getAffectionInfo, getAffectionLevel,
  applySnackRewards, getSnackRewardForCat, isFavSnack, getFavLines
} from './cozyLife.js';
import { renderWeatherGuideModal } from './views/cozyView.js';
// v110: 마법 시설 레벨업 (가마솥·셰어하우스·오락실·4개 존 대표 시설)
import {
  upgradeFacility, getFacilityEffectLines, getFacilitySoupLv2Chance, getFacilityArcadeRewardMultiplier,
  canUpgradeFacility, FACILITY_IDS, FACILITY_DEFS
} from './facilityUpgrade.js';
import { renderFacilityUpgradeModal } from './views/facilityView.js';
// v125: '고양이와 스프' 감성 공용 UI 크롬 — 리본형 타이틀 배너
import { ribbonTitle } from './viewChrome.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon, niconForEmoji, iconText, hasNicon, hasEmojiIconText, iconTextHtml } from './icons.js';

// ===== 앱 버전 · 패치 노트 (새 버전 배포 시 APP_VERSION과 sw.js CACHE_NAME을 함께 올려요) =====
const APP_VERSION = 'v140';
const APP_VERSION_STORAGE_KEY = 'nyang_seen_version';
const SW_RELOAD_GUARD_KEY = 'nyang_sw_reload_guard_v1';
const SW_RELOAD_GUARD_MS = 15000;
const NEWS_DATE_STORAGE_KEY = 'nyang_last_news_date';
const GUESTBOOK_NICK_KEY = 'nyang_guestbook_nick_v1';
const GUESTBOOK_CAT_KEY = 'nyang_guestbook_cat_v1';
const PHOTO_FRAME_KEY = 'nyang_photo_frame_v1';
const PHOTO_MEMO_KEY = 'nyang_photo_memo_v1';
const PATCH_NOTES = [
  { icon: '⏸️', text: '미니게임을 하다가 화면을 끄거나 뒤로가기를 눌러도 진행 상황이 그대로 남아요! 플레이 화면 위 ⏸ 버튼을 누르면 언제든 멈춰서 [계속하기 · 처음부터 · 목록으로 나가기] 를 고를 수 있고, 1.5초마다 그리고 화면이 꺼지거나 뒤로가기·새로고침·앱 종료 순간에 진행 상황을 자동 저장해요. 오락실에 들어가면 이어하기 배너가 떠서 그 판을 그대로 이어서 할 수 있어요.' }
];

const { state: initialState, offlineReward: initialOffline } = loadState();

const TAB_ORDER = ['room', 'merge', 'cats', 'minigame', 'album'];

// v115: 오버레이 헤더 아이콘도 이모지 대신 라인 SVG(icon())로 통일
const OVERLAY_META = {
  merge:    { ico: 'pot', title: '마법의 가마솥', sub: '5×5 머지 요리 & 주문 배달' },
  cats:     { ico: 'ribbon', title: '냥이 의상실 & 쉼터', sub: '가족 입양 · 옷장 · AI 일기장' },
  minigame: { ico: 'gamepad', title: '냥이 오락실', sub: '미니게임 & 에너지 충전' },
  album:    { ico: 'mission', title: '기록 게시판', sub: '오늘의 할 일 · 업적 · 도감 · 설정' }
};
// v127: 오버레이 리본 타이틀 아이콘 — '고양이와 스프' 감성 커스텀 컬러 아이콘 세트
const OVERLAY_RIBBON_ICON = { merge: 'potion', cats: 'hanger', minigame: 'gamepad', album: 'clipboard' };

// 층별 가구 행동 슬롯(Hotspot) 좌표 — 고양이와 스프 스타일 관찰 행동용
const ROOM_FURNITURE_HOTSPOTS = {
  kitchen: [
    { id: 'cauldron', x: 50, y: 69, action: 'cook',  doneEmote: '🍲', minMs: 2600, maxMs: 4200 },
    { id: 'cattower', x: 20, y: 74, action: 'sleep', doneEmote: 'zZ', minMs: 3200, maxMs: 5000 },
    { id: 'rug',      x: 50, y: 84, action: 'sit',   doneEmote: '💕', minMs: 2400, maxMs: 3800 },
    { id: 'prop',     x: 74, y: 76, action: 'play',  doneEmote: '✨', minMs: 2400, maxMs: 3800 }
  ],
  study: [
    { id: 'cattower', x: 22, y: 75, action: 'sleep', doneEmote: 'zZ', minMs: 3200, maxMs: 5000 },
    { id: 'rug',      x: 50, y: 84, action: 'sit',   doneEmote: '💕', minMs: 2400, maxMs: 3800 },
    { id: 'prop',     x: 72, y: 77, action: 'play',  doneEmote: '✨', minMs: 2400, maxMs: 3800 }
  ],
  terrace: [
    { id: 'cattower', x: 24, y: 75, action: 'sleep', doneEmote: 'zZ', minMs: 3000, maxMs: 4600 },
    { id: 'rug',      x: 52, y: 84, action: 'sit',   doneEmote: '💕', minMs: 2400, maxMs: 3800 },
    { id: 'plant',    x: 80, y: 76, action: 'play',  doneEmote: '✨', minMs: 2400, maxMs: 3800 }
  ]
};

const app = {
  state: initialState,
  activeTab: 'room',         // 'room'(월드맵) | 'merge' | 'cats' | 'minigame' | 'album'
  activeFloor: 'kitchen',    // 'kitchen' | 'study' | 'terrace'
  showDecorPanel: false,
  activeDecorCat: 'wallpaper',
  decorSplitEnter: false,    // 방꾸미기 분할 열림 직후 1회 입장 애니메이션 플래그
  houseRestoreAnim: false,   // 방꾸미기 닫힘 직후 1회 지붕 복귀 애니메이션 플래그
  activeWardrobeCat: 'all',
  selectedFurnCat: null,     // v71~v72: 꾸미기 모드에서 선택(터치)한 방 아이템(카테고리)
  previewFurnId: null,
  previewCostumeId: null,
  chatCatId: 'mochi',
  chatSending: false,
  chatSecretMode: false,
  secretChats: {},
  // 오락실 상태
  activeArcadeId: null,
  arcadeCatFilter: 'all',
  arcadeLastGameId: null,    // v123: 마지막으로 플레이한 미니게임 (랭킹 모달 기본 선택)
  arcadeRankingReq: 0,       // v123: 랭킹 조회 요청 번호 (늦게 온 이전 응답 무시)
  // v140: 미니게임 일시정지 · 자동 저장 · 이어하기
  arcadeOverlay: null,           // { mode: 'pause'|'back'|'resume', reason, score, savedAt } — 캔버스 위 오버레이
  arcadeRestoreNext: false,      // 다음 마운트에서 저장된 판을 복원할지
  arcadeSaveTimer: null,         // 1.5초 주기 자동 저장 인터벌
  arcadeHistoryPushed: false,    // 뒤로가기 가드용 history 엔트리를 넣어 두었는지
  arcadeHistorySkipPop: false,   // 우리가 history.back() 으로 뺀 popstate 는 무시
  arcadeModalPaused: false,      // v140: 랭킹 모달을 보느라 잠시 멈춰 둔 상태
  // 미션·도감 탭 상태
  albumSubTab: 'daily',      // 'daily' | 'achievements' | 'stamps' | 'settings'
  dailyBoardStampFx: null,   // v80: 방금 찍은 출석 도장 팝 애니메이션 { day, at }
  selectedDiaryCatId: null,
  diaryGeneratingCatId: null,
  selectedWardrobeCatId: null,
  showSnacks: false,
  snackTargetCatId: 'all',    // v109: 간식 모달에서 선택한 고양이('all' | catId)
  asmrMode: 'off',            // v109: 힐링 ASMR 모드(audio.asmrMode와 동기화 · localStorage 저장)
  lastCozyWeatherSig: '',     // v109: 날씨 보너스/추천 변화 감지용
  geoEnabled: true,          // 설정의 위치 정보 토글 표시 상태 (localStorage nyang_geo_enabled_v1 기준)
  geoSettingMessage: '',     // 위치 정보를 켰을 때 권한이 막혀 있으면 설정 안에 보여 주는 안내 문구
  happyCats: new Set(),
  happyTimers: {},
  catPetCooldowns: {},
  catMotion: {},             // 고양이 실시간 위치·상태·방향·애교·가구 관찰 맵
  speechBubble: null,
  speechTimer: null,
  allPetCooldown: 0,
  // 머지 보드 UI 상태
  selectedCell: null,
  lastMergedCell: null,
  lastMergeBurst: null,
  mergeMagicNote: null,
  magicNoteTimer: null,
  mergeSubTab: 'merge',       // v134: 가마솥 모달 하위 탭 ('merge' 요리 합치기 | 'shelf' 요리 선반)
  autoCooking: false,
  autoCookTimer: null,
  dragInfo: null,
  justDragged: false,
  modal: null,
  toastTimer: null,
  hiddenAt: null,
  todayNews: null,            // 오늘의 신문 캐시 { dateKey, updatedAt, items }
  pendingStartupModals: [],   // 앱 시작 직후 순서대로 띄울 모달 큐 ('patch' → 'news')
  dailyNewsChecking: false,
  // v60 마을 방명록 상태
  guestbook: {
    prefsLoaded: false,
    loading: false,
    loaded: false,
    entries: [],
    writable: true,
    error: '',
    submitting: false,
    catId: '',
    nickname: '',
    message: ''
  },
  // v77 방 스냅샷 & 포토카드 저장 상태 (프레임·메모는 localStorage 에 기억)
  photoCard: {
    frame: 'parchment',
    memo: '',
    dataUrl: '',
    fileName: '',
    meta: null,
    canvas: null,
    saved: false,
    loading: false,
    error: '',
    seq: 0
  },
  // v111 포토카드 사진첩(IndexedDB) 목록·월별 필터·크게 보기 상태
  photoAlbum: {
    items: [],
    loading: false,
    error: '',
    monthFilter: 'all',
    viewerId: '',
    confirmDelete: false,
    seq: 0
  },
  // v99 존 DLC 전용 활동 UI 임시 상태 (모달 안에서만 살아 있고 닫으면 정리)
  zoneActivity: createZaUi(),
  // v112 시즌 패스 방금 받은 단계 강조 { tier, at }
  seasonPassFx: null,
  // v100 존 수집 도감 탭 · 새로 발견한 수집품(NEW 강조용)
  zoneCodexTab: 'all',
  zoneCodexFresh: [],
  // v101 돌발 깜짝 이벤트 참여 결과 (모달 결과 화면용, 닫으면 비운다)
  zoneEventResult: null,
  // v102 마스코트 스토리 퀘스트 모달 탭 · 방금 받은 보상 결과
  zoneQuestTab: 'lab',
  zoneQuestResult: null
};

function createZaUi() {
  return {
    result: null,        // { zoneId, tone, icon, title, sub, potionId?, canUse? }
    fishStartAt: 0,      // 낚시 타이밍 미니게임 시작 시각(ms)
    fishTimer: null,
    karaoke: null,       // 진행 중인 공연 { startAt, notes, score, combo, maxCombo }
    karaokeTimer: null,
    karaokeResult: null, // 직전 공연 결과
    gacha: null          // 직전 뽑기 결과 { results, free, count, hasLegend }
  };
}

loadPhotoCardPrefs();

audio.setEnabled(app.state.settings.sound);
audio.setTheme(app.state.settings.soundTheme || 'cozy');
// v109: 저장된 힐링 ASMR 상태 복원 — 브라우저 autoplay 정책에 따라 첫 사용자 제스처 뒤 재생
app.asmrMode = loadAsmrPref();
audio.asmrMode = app.asmrMode;

function resumeStoredAsmrAfterGesture() {
  if (!app.state?.settings?.sound) return;
  const mode = sanitizeAsmrMode(app.asmrMode);
  if (mode !== 'off' && !audio.asmrPlaying) audio.startAsmr(mode);
}
document.addEventListener('pointerdown', resumeStoredAsmrAfterGesture, { once: true, capture: true });
document.addEventListener('keydown', resumeStoredAsmrAfterGesture, { once: true, capture: true });

const mainEl = document.getElementById('mainContent');
const worldRoot = document.getElementById('worldRoot');
const worldDrawerRoot = document.getElementById('worldDrawerRoot');
const overlayRoot = document.getElementById('overlayRoot');
const jellyNumEl = document.getElementById('headerJelly');
const starNumEl = document.getElementById('headerStars');
const energyNumEl = document.getElementById('headerEnergy');
const rateNumEl = document.getElementById('headerRate');
const headerQuestBadge = document.getElementById('headerQuestBadge');
const headerSoundIcon = document.getElementById('headerSoundIcon');
const modalRoot = document.getElementById('modalRoot');
const toastEl = document.getElementById('toastBox');

// v122: 카메라 팬/드래그 판정 임계값 — 모바일 손가락 터치는 11px(작은 탭이 드래그로 씹히지 않게), PC 마우스는 6px
const WORLD_TOUCH_DRAG_SLOP = 11;
const WORLD_MOUSE_DRAG_SLOP = 6;

// ===== 2D 자유 탐색 월드맵 카메라 엔진 (드래그 · 관성 · 핀치 줌 · 마우스 휠) =====
const worldCam = {
  x: VILLAGE_X + WORLD_LANDMARKS.room.x,
  y: VILLAGE_Y + WORLD_LANDMARKS.room.y,
  scale: 0.82,
  minScale: 0.05,   // v104: 실제 최소 배율은 카메라 영역에 맞춘 전체보기 배율(getEffectiveMinScale)로 정해진다
  maxScale: 1.50,
  vx: 0,
  vy: 0,
  targetX: null,
  targetY: null,
  targetScale: null,
  initialized: false,
  isDragging: false,
  lastClickBlockedUntil: 0
};

function getViewportSize() {
  const vw = worldRoot?.clientWidth || mainEl?.clientWidth || window.innerWidth || 390;
  const vh = worldRoot?.clientHeight || mainEl?.clientHeight || window.innerHeight || 700;
  return { vw, vh };
}

function getDefaultCamScale() {
  const { vw, vh } = getViewportSize();
  // 넓은 화면에서도 세로로 하우스와 하단 마을 라벨이 함께 보이도록 높이 비율도 함께 본다
  return Math.max(0.62, Math.min(0.98, (vw - 20) / 560, vh / 900));
}

// 마을 중앙 기본 시야 Y: 16:9 데스크톱에서 하단 랜드마크 설명 라벨이 화면 아래로 잘리지 않게 맞춘다
const ROOM_BOTTOM_LABEL_Y = VILLAGE_Y + 1060;
function getRoomHomeY() {
  const { vh } = getViewportSize();
  const scale = getDefaultCamScale();
  const halfH = vh / (2 * scale);
  return Math.max(VILLAGE_Y + WORLD_LANDMARKS.room.y, ROOM_BOTTOM_LABEL_Y + 18 / scale - halfH);
}

// v104: 전체보기(마을+4개 존 전체가 한눈에) 배율 — 카메라 영역을 화면 안에 contain
function getFitAllScale() {
  const { vw, vh } = getViewportSize();
  const b = getCameraBounds(app.state);
  const bw = Math.max(1, b.maxX - b.minX);
  const bh = Math.max(1, b.maxY - b.minY);
  return Math.min(vw / bw, vh / bh) * 0.985;
}

// v104: 지금 상태에서 내릴 수 있는 가장 작은 배율 (열린 마을·존 전체가 화면에 들어오는 배율)
function getEffectiveMinScale() {
  return Math.min(0.85, Math.max(worldCam.minScale, Math.min(worldCam.maxScale * 0.5, getFitAllScale())));
}

// v104: 모바일 상단 헤더·이벤트 배너 / 하단 독에 월드가 가리지 않도록 카메라 여유(px)
function getTopSafePx() {
  const { vw } = getViewportSize();
  return vw <= 640 ? 56 : 66;
}
function getBottomSafePx() {
  const { vw } = getViewportSize();
  return vw <= 640 ? 58 : 64;
}

function clampWorldCamera() {
  const { vw, vh } = getViewportSize();
  // v87: 마을 중앙 + 4방향 존. 카메라 영역은 오픈 존 + 다음 잠긴 존 미리보기의 합집합 경계
  const b = getCameraBounds(app.state);
  const boundsW = b.maxX - b.minX;
  const boundsH = b.maxY - b.minY;
  // v104: 모바일도 전체보기 배율까지 세밀하게 축소할 수 있다 (기존 0.44 / 0.42 하한 제거)
  const effMin = getEffectiveMinScale();
  worldCam.scale = Math.max(effMin, Math.min(worldCam.maxScale, worldCam.scale));

  const halfW = vw / (2 * worldCam.scale);
  const halfH = vh / (2 * worldCam.scale);

  if (halfW * 2 >= boundsW) {
    worldCam.x = (b.minX + b.maxX) / 2;
  } else {
    worldCam.x = Math.max(b.minX + halfW, Math.min(b.maxX - halfW, worldCam.x));
  }

  if (halfH * 2 >= boundsH) {
    worldCam.y = (b.minY + b.maxY) / 2;
  } else {
    // v104: 모바일 상단 헤더/배너·하단 독에 가리지 않도록 세계 위·아래로 살짝 더 보여 줄 수 있게 한다
    const minCenterY = b.minY + halfH - getTopSafePx() / worldCam.scale;
    const maxCenterY = b.maxY - halfH + getBottomSafePx() / worldCam.scale;
    worldCam.y = Math.max(minCenterY, Math.min(Math.max(minCenterY, maxCenterY), worldCam.y));
  }

  // v97: 빈 모서리(북서·북동·남서·남동) 쪽으로는 카메라 중심이 들어가지 못하게 활성 존 안쪽으로 당긴다
  const c = clampCameraCenterToZones(worldCam.x, worldCam.y, app.state);
  worldCam.x = c.x;
  worldCam.y = c.y;
}

function applyWorldCamera() {
  const canvasEl = document.getElementById('worldCanvas');
  if (!canvasEl) return;
  if (!worldCam.initialized) {
    worldCam.scale = getDefaultCamScale();
    worldCam.x = VILLAGE_X + WORLD_LANDMARKS.room.x;
    worldCam.y = getRoomHomeY();
    worldCam.initialized = true;
  }
  clampWorldCamera();
  const { vw, vh } = getViewportSize();
  const tx = vw / 2 - worldCam.x * worldCam.scale;
  const ty = vh / 2 - worldCam.y * worldCam.scale;
  // v98: .world-scale 래퍼가 WORLD_RENDER_SCALE만큼 축소 합성하므로, 카메라 이동·배율을 같은 비율로 되돌려 넣는다
  // (화면 좌표 = WORLD_RENDER_SCALE * (tx/scale + world * s/scale) = tx + (world - cam.x) * s)
  const inv = 1 / WORLD_RENDER_SCALE;
  canvasEl.style.transformOrigin = '0 0';
  // v133: translate3d 로 GPU 합성 레이어 승격(팬/줌 시 repaint 없이 transform 만 갱신)
  canvasEl.style.transform = `translate3d(${(tx * inv).toFixed(2)}px, ${(ty * inv).toFixed(2)}px, 0) scale(${(worldCam.scale * inv).toFixed(5)})`;
  // v126: 잠긴 존 카드 역스케일 — 최소 배율에서도 본문 글자가 11 CSS px 이상 읽히도록
  // (월드 좌표 0.62배 기준 → 카드가 화면에서 가로 217px 안팎으로 유지, 과확대 상한 4.5배)
  // + 카드가 화면 밖으로 잘리지 않게 화면 안으로 밀어 넣는다(--lock-shift-x / --lock-shift-y).
  const lockScale = Math.max(1, Math.min(4.5, 0.62 / Math.max(0.05, worldCam.scale)));
  let lockShiftX = 0;
  let lockShiftY = 0;
  const nextLocked = getNextLockedZone(app.state);
  if (nextLocked && lockScale > 1.001) {
    const dist = ZONE_PREVIEW_WIDTH;
    const cx = nextLocked.dir === 'east' ? nextLocked.x + dist
      : nextLocked.dir === 'west' ? nextLocked.x + nextLocked.width - dist
      : nextLocked.x + nextLocked.width / 2;
    const cy = nextLocked.dir === 'north' ? nextLocked.y + nextLocked.height - dist
      : nextLocked.dir === 'south' ? nextLocked.y + dist
      : nextLocked.y + nextLocked.height / 2;
    const sx = vw / 2 + (cx - worldCam.x) * worldCam.scale;
    const sy = vh / 2 + (cy - worldCam.y) * worldCam.scale;
    const halfW = 175 * lockScale * worldCam.scale;
    const halfH = 150 * lockScale * worldCam.scale;
    const mx = 10;
    const topSafe = 78;
    const bottomSafe = 84;
    if (sx - halfW < mx) lockShiftX = (mx - (sx - halfW)) / worldCam.scale;
    else if (sx + halfW > vw - mx) lockShiftX = ((vw - mx) - (sx + halfW)) / worldCam.scale;
    if (sy - halfH < topSafe) lockShiftY = (topSafe - (sy - halfH)) / worldCam.scale;
    else if (sy + halfH > vh - bottomSafe) lockShiftY = ((vh - bottomSafe) - (sy + halfH)) / worldCam.scale;
  }
  const lockKey = lockScale.toFixed(3) + '|' + lockShiftX.toFixed(1) + '|' + lockShiftY.toFixed(1);
  if (canvasEl.dataset.lockScale !== lockKey) {
    canvasEl.dataset.lockScale = lockKey;
    canvasEl.style.setProperty('--lock-card-scale', lockScale.toFixed(3));
    canvasEl.style.setProperty('--lock-shift-x', lockShiftX.toFixed(1) + 'px');
    canvasEl.style.setProperty('--lock-shift-y', lockShiftY.toFixed(1) + 'px');
  }
}

function focusWorldLandmark(key, customOffsetY = 0) {
  const lm = WORLD_LANDMARKS[key] || WORLD_LANDMARKS.room;
  const isRoom = !WORLD_LANDMARKS[key] || key === 'room';
  worldCam.vx = 0;
  worldCam.vy = 0;
  worldCam.targetX = VILLAGE_X + lm.x;
  worldCam.targetY = (isRoom ? getRoomHomeY() : VILLAGE_Y + lm.y) + customOffsetY;
  worldCam.targetScale = key === 'room' ? getDefaultCamScale() : Math.min(1.06, Math.max(getDefaultCamScale(), lm.scale));
}

// v84: 존 바로가기 — 해당 존 중앙으로 카메라 이동 (잠긴 다음 존은 미리보기 위치까지)
function focusZone(zoneId) {
  const zone = getZoneById(zoneId);
  if (!zone) return;
  if (zoneId === 'village') {
    focusWorldLandmark('room');
    return;
  }
  worldCam.vx = 0;
  worldCam.vy = 0;
  const unlocked = isZoneUnlocked(app.state, zoneId);
  const { vw, vh } = getViewportSize();
  if (unlocked) {
    worldCam.targetX = zone.x + zone.width / 2;
    if (vw >= 900) {
      // v104: PC에서는 존 전체(원목 간판·비치 아이템·마스코트 포함)가 상단 배너·하단 독 사이에 들어오는 배율로 포커스
      const usableH = Math.max(360, vh - 150);
      const zoneFit = Math.min(vw / zone.width, usableH / zone.height) * 0.97;
      worldCam.targetScale = Math.min(0.92, Math.max(0.46, zoneFit));
      worldCam.targetY = zone.y + zone.height / 2 - 66;
    } else {
      // v104: 모바일에서도 존 원목 간판이 상단 헤더·이벤트 배너 아래로 보이도록 시야를 맞춘다
      worldCam.targetScale = Math.min(0.92, Math.max(getDefaultCamScale(), 0.66));
      // v126: 북쪽 존(노래방)은 아래로 마을 지붕이 비치지 않게 조금 더 당기고,
      //        서쪽 존(캠핑장)은 모닥이 이름표가 하단 독 위로 올라오도록 살짝 넓게 잡는다.
      if (zone.dir === 'north') worldCam.targetScale = Math.min(0.92, Math.max(worldCam.targetScale, 0.78));
      else if (zone.dir === 'west') worldCam.targetScale = Math.min(0.92, Math.min(worldCam.targetScale, 0.60));
      const signScreenY = vh >= 700 ? 128 : 112;
      worldCam.targetY = zone.y + 120 + (vh / 2 - signScreenY) / worldCam.targetScale;
    }
  } else {
    // 잠긴 존은 마을과 맞닿은 쪽 해금 카드가 보이는 미리보기 지점을 비춘다 (v97: 겹침 보정)
    const cx = zone.x + zone.width / 2;
    const cy = zone.y + zone.height / 2;
    const cardDist = ZONE_OVERLAP + 280;
    if (zone.dir === 'east') { worldCam.targetX = zone.x + cardDist; worldCam.targetY = cy; }
    else if (zone.dir === 'west') { worldCam.targetX = zone.x + zone.width - cardDist; worldCam.targetY = cy; }
    else if (zone.dir === 'north') { worldCam.targetX = cx; worldCam.targetY = zone.y + zone.height - cardDist; }
    else { worldCam.targetX = cx; worldCam.targetY = zone.y + cardDist; }
    worldCam.targetScale = Math.min(0.92, Math.max(getDefaultCamScale(), 0.66));
  }
}

// v109: v108에서 확대/축소 바가 사라져 호출자가 핀치·마우스 휠 두 곳뿐 — anchor(손가락·커서 위치) 기준 줌만 남긴다
function zoomWorldBy(factor, anchorClientX, anchorClientY) {
  if (!worldRoot || anchorClientX === null || anchorClientY === null || anchorClientX === undefined || anchorClientY === undefined) return;
  const { vw, vh } = getViewportSize();
  const prevScale = worldCam.scale;
  worldCam.targetX = null;
  worldCam.targetY = null;
  worldCam.targetScale = null;
  worldCam.vx = 0;
  worldCam.vy = 0;

  const rect = worldRoot.getBoundingClientRect();
  const sx = anchorClientX - rect.left;
  const sy = anchorClientY - rect.top;
  const worldBeforeX = worldCam.x + (sx - vw / 2) / prevScale;
  const worldBeforeY = worldCam.y + (sy - vh / 2) / prevScale;

  worldCam.scale = prevScale * factor;
  clampWorldCamera();

  worldCam.x = worldBeforeX - (sx - vw / 2) / worldCam.scale;
  worldCam.y = worldBeforeY - (sy - vh / 2) / worldCam.scale;
  applyWorldCamera();
}

function stepWorldCamera(dt) {
  if (worldCam.isDragging) return;
  let dirty = false;

  if (worldCam.targetX !== null || worldCam.targetY !== null || worldCam.targetScale !== null) {
    const ease = 1 - Math.exp(-10 * dt);
    if (worldCam.targetX !== null) {
      const dx = worldCam.targetX - worldCam.x;
      worldCam.x += dx * ease;
      if (Math.abs(dx) < 0.6) { worldCam.x = worldCam.targetX; worldCam.targetX = null; }
      dirty = true;
    }
    if (worldCam.targetY !== null) {
      const dy = worldCam.targetY - worldCam.y;
      worldCam.y += dy * ease;
      if (Math.abs(dy) < 0.6) { worldCam.y = worldCam.targetY; worldCam.targetY = null; }
      dirty = true;
    }
    if (worldCam.targetScale !== null) {
      const ds = worldCam.targetScale - worldCam.scale;
      worldCam.scale += ds * ease;
      if (Math.abs(ds) < 0.002) { worldCam.scale = worldCam.targetScale; worldCam.targetScale = null; }
      dirty = true;
    }
  } else if (Math.abs(worldCam.vx) > 6 || Math.abs(worldCam.vy) > 6) {
    worldCam.x += worldCam.vx * dt;
    worldCam.y += worldCam.vy * dt;
    const friction = Math.exp(-7.5 * dt);
    worldCam.vx *= friction;
    worldCam.vy *= friction;
    if (Math.abs(worldCam.vx) <= 6) worldCam.vx = 0;
    if (Math.abs(worldCam.vy) <= 6) worldCam.vy = 0;
    dirty = true;
  }

  if (dirty) applyWorldCamera();
}

function bindWorldCameraGestures() {
  if (!worldRoot) return;

  let touchState = null;
  let mouseState = null;

  const canInteractMap = () => app.activeTab === 'room' && !app.modal && !app.showDecorPanel && !app.showSnacks;

  // 모바일 터치 드래그 & 두 손가락 핀치 줌
  worldRoot.addEventListener('touchstart', (e) => {
    if (!canInteractMap()) return;
    if (e.target.closest('input, textarea')) return;

    worldCam.targetX = null;
    worldCam.targetY = null;
    worldCam.targetScale = null;
    worldCam.vx = 0;
    worldCam.vy = 0;

    if (e.touches.length === 1) {
      const t = e.touches[0];
      touchState = {
        mode: 'pan',
        startX: t.clientX,
        startY: t.clientY,
        lastX: t.clientX,
        lastY: t.clientY,
        lastTs: performance.now(),
        moved: false
      };
      worldCam.isDragging = true;
    } else if (e.touches.length === 2) {
      const [t1, t2] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1;
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;
      touchState = {
        mode: 'pinch',
        lastDist: dist,
        lastMidX: midX,
        lastMidY: midY,
        moved: true
      };
      worldCam.isDragging = true;
      worldCam.lastClickBlockedUntil = Date.now() + 260;
    }
  }, { passive: true });

  worldRoot.addEventListener('touchmove', (e) => {
    if (!touchState || !canInteractMap()) return;

    if (touchState.mode === 'pan' && e.touches.length === 1) {
      const t = e.touches[0];
      const dx = t.clientX - touchState.lastX;
      const dy = t.clientY - touchState.lastY;
      const totalDist = Math.hypot(t.clientX - touchState.startX, t.clientY - touchState.startY);

      if (totalDist > WORLD_TOUCH_DRAG_SLOP) touchState.moved = true;
      if (touchState.moved) {
        if (e.cancelable) e.preventDefault();
        const now = performance.now();
        const dtSec = Math.max(0.008, (now - touchState.lastTs) / 1000);
        const worldDx = -dx / worldCam.scale;
        const worldDy = -dy / worldCam.scale;

        worldCam.x += worldDx;
        worldCam.y += worldDy;
        worldCam.vx = Math.max(-1800, Math.min(1800, worldDx / dtSec));
        worldCam.vy = Math.max(-1800, Math.min(1800, worldDy / dtSec));
        touchState.lastTs = now;
        applyWorldCamera();
      }
      touchState.lastX = t.clientX;
      touchState.lastY = t.clientY;
    } else if (e.touches.length === 2) {
      if (e.cancelable) e.preventDefault();
      const [t1, t2] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1;
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;

      if (touchState.mode !== 'pinch') {
        touchState = { mode: 'pinch', lastDist: dist, lastMidX: midX, lastMidY: midY, moved: true };
        return;
      }

      const panDx = midX - touchState.lastMidX;
      const panDy = midY - touchState.lastMidY;
      worldCam.x -= panDx / worldCam.scale;
      worldCam.y -= panDy / worldCam.scale;

      const factor = dist / (touchState.lastDist || dist);
      zoomWorldBy(factor, midX, midY);

      touchState.lastDist = dist;
      touchState.lastMidX = midX;
      touchState.lastMidY = midY;
      worldCam.lastClickBlockedUntil = Date.now() + 260;
    }
  }, { passive: false });

  const endTouch = (e) => {
    if (!touchState) return;
    if (touchState.moved) {
      worldCam.lastClickBlockedUntil = Date.now() + 220;
    }
    if (e.touches && e.touches.length === 1) {
      const t = e.touches[0];
      touchState = {
        mode: 'pan',
        startX: t.clientX,
        startY: t.clientY,
        lastX: t.clientX,
        lastY: t.clientY,
        lastTs: performance.now(),
        moved: true
      };
      worldCam.vx = 0;
      worldCam.vy = 0;
      return;
    }
    touchState = null;
    worldCam.isDragging = false;
  };
  worldRoot.addEventListener('touchend', endTouch, { passive: true });
  worldRoot.addEventListener('touchcancel', endTouch, { passive: true });

  // PC 마우스 드래그 & 휠 줌
  worldRoot.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || !canInteractMap()) return;
    if (e.target.closest('input, textarea')) return;
    worldCam.targetX = null;
    worldCam.targetY = null;
    worldCam.targetScale = null;
    worldCam.vx = 0;
    worldCam.vy = 0;
    mouseState = {
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTs: performance.now(),
      moved: false
    };
    worldCam.isDragging = true;
  });

  window.addEventListener('mousemove', (e) => {
    if (!mouseState) return;
    const dx = e.clientX - mouseState.lastX;
    const dy = e.clientY - mouseState.lastY;
    if (Math.hypot(e.clientX - mouseState.startX, e.clientY - mouseState.startY) > WORLD_MOUSE_DRAG_SLOP) {
      mouseState.moved = true;
    }
    if (mouseState.moved) {
      const now = performance.now();
      const dtSec = Math.max(0.008, (now - mouseState.lastTs) / 1000);
      const worldDx = -dx / worldCam.scale;
      const worldDy = -dy / worldCam.scale;
      worldCam.x += worldDx;
      worldCam.y += worldDy;
      worldCam.vx = Math.max(-1600, Math.min(1600, worldDx / dtSec));
      worldCam.vy = Math.max(-1600, Math.min(1600, worldDy / dtSec));
      mouseState.lastTs = now;
      applyWorldCamera();
    }
    mouseState.lastX = e.clientX;
    mouseState.lastY = e.clientY;
  });

  window.addEventListener('mouseup', () => {
    if (!mouseState) return;
    if (mouseState.moved) {
      worldCam.lastClickBlockedUntil = Date.now() + 180;
    }
    mouseState = null;
    worldCam.isDragging = false;
  });

  worldRoot.addEventListener('wheel', (e) => {
    if (!canInteractMap()) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    zoomWorldBy(factor, e.clientX, e.clientY);
  }, { passive: false });

  window.addEventListener('resize', () => {
    applyWorldCamera();
    if (app.showDecorPanel || app.showSnacks) fitRoomSplitLayout();
  });
}

// ===== v70: 꾸미기 모드 방 가구 드래그 배치 =====
let furnDrag = null;

function getFurniturePlacementsForFloor(floorId = app.activeFloor) {
  if (!app.state.furniturePlacements || typeof app.state.furniturePlacements !== 'object') {
    app.state.furniturePlacements = { kitchen: {}, study: {}, terrace: {}, lounge: {} };
  }
  if (!app.state.furniturePlacements[floorId] || typeof app.state.furniturePlacements[floorId] !== 'object') {
    app.state.furniturePlacements[floorId] = {};
  }
  return app.state.furniturePlacements[floorId];
}

function bindFurnitureDrag() {
  if (!worldRoot) return;

  worldRoot.addEventListener('pointerdown', (e) => {
    if (app.activeTab !== 'room' || !app.showDecorPanel) return;
    // v72: 터치(한 손가락 이동 · 두 손가락 크기/회전)는 touch 이벤트 핸들러에서 처리
    if (e.pointerType === 'touch') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const el = e.target && e.target.closest ? e.target.closest('.room-furn-item.is-draggable') : null;
    if (!el) return;
    const stage = el.closest('#roomSvg');
    if (!stage) return;

    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const curLeft = parseFloat(el.style.left);
    const curTop = parseFloat(el.style.top);
    furnDrag = {
      el,
      pointerId: e.pointerId,
      rect,
      cat: el.dataset.furnCat || '',
      boxKey: el.dataset.furnBox || '',
      scale: clampFurnitureScale(el.dataset.furnScale),
      startX: e.clientX,
      startY: e.clientY,
      origLeft: Number.isFinite(curLeft) ? curLeft : 50,
      origTop: Number.isFinite(curTop) ? curTop : 50,
      moved: false
    };
    selectFurnitureItem(furnDrag.cat);
    el.classList.add('is-dragging');
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* 구형 브라우저 무시 */ }
    e.preventDefault();
    e.stopPropagation();
  }, { passive: false });

  window.addEventListener('pointermove', (e) => {
    if (!furnDrag) return;
    if (furnDrag.pointerId !== undefined && e.pointerId !== furnDrag.pointerId) return;
    const dx = e.clientX - furnDrag.startX;
    const dy = e.clientY - furnDrag.startY;
    if (!furnDrag.moved && Math.hypot(dx, dy) < 3) return;
    furnDrag.moved = true;
    const leftPct = furnDrag.origLeft + (dx / furnDrag.rect.width) * 100;
    const topPct = furnDrag.origTop + (dy / furnDrag.rect.height) * 100;
    const next = clampFurniturePos(furnDrag.boxKey, leftPct, topPct, furnDrag.scale);
    furnDrag.el.style.left = `${next.left}%`;
    furnDrag.el.style.top = `${next.top}%`;
    updateFurnitureGizmoGeometry();
  }, { passive: true });

  const finishFurnDrag = (e) => {
    if (!furnDrag) return;
    if (e && furnDrag.pointerId !== undefined && e.pointerId !== furnDrag.pointerId) return;
    const d = furnDrag;
    furnDrag = null;
    d.el.classList.remove('is-dragging');
    try { d.el.releasePointerCapture(d.pointerId); } catch (err) { /* 무시 */ }
    if (!d.moved) return;
    saveFurniturePlacement(d.el);
  };
  window.addEventListener('pointerup', finishFurnDrag);
  window.addEventListener('pointercancel', finishFurnDrag);
}

// ===== v71~v72: 꾸미기 아이템 선택 & 두 손가락 크기·회전 조절 =====
let furnTouch = null;

function readFurnitureTransform(el) {
  const left = parseFloat(el.style.left);
  const top = parseFloat(el.style.top);
  return {
    left: Number.isFinite(left) ? left : 50,
    top: Number.isFinite(top) ? top : 50,
    scale: clampFurnitureScale(el.dataset.furnScale),
    rotate: clampFurnitureRotate(el.dataset.furnRotate)
  };
}

function applyFurnitureTransform(el, scale, rotate) {
  const boxKey = el.dataset.furnBox || '';
  const cur = readFurnitureTransform(el);
  const nextScale = clampFurnitureScale(scale);
  const nextRotate = clampFurnitureRotate(rotate);
  const p = clampFurniturePos(boxKey, cur.left, cur.top, nextScale);
  el.style.left = `${p.left}%`;
  el.style.top = `${p.top}%`;
  el.style.transform = `translate(-50%,-50%) scale(${nextScale}) rotate(${nextRotate}deg)`;
  el.dataset.furnScale = String(nextScale);
  el.dataset.furnRotate = String(nextRotate);
  updateFurnitureGizmoGeometry();
  return { left: p.left, top: p.top, scale: nextScale, rotate: nextRotate };
}

function saveFurniturePlacement(el, opts = {}) {
  const cat = el?.dataset.furnCat || '';
  if (!cat) return;
  const cur = readFurnitureTransform(el);
  const pos = getFurniturePlacementsForFloor(app.activeFloor);
  pos[cat] = {
    left: Math.round(cur.left * 10) / 10,
    top: Math.round(cur.top * 10) / 10,
    scale: clampFurnitureScale(cur.scale),
    rotate: clampFurnitureRotate(cur.rotate)
  };
  // v76: 꾸미기 배치·변경(드래그·핸들·휠·핀치) 1회 → 일일 퀘스트 진행도
  trackDailyEvent(app.state, 'decor_or_shop', 1, { noSave: true });
  saveState(app.state);
  // v75: 휠·핸들 조절처럼 연속으로 이어지는 조작은 팝 플래시·오클릭 차단 없이 조용히 저장
  if (opts.quiet) {
    updateFurnitureGizmoGeometry();
    return;
  }
  worldCam.lastClickBlockedUntil = Date.now() + 260;
  el.classList.add('just-moved');
  setTimeout(() => { el && el.classList.remove('just-moved'); }, 280);
  updateFurnitureGizmoGeometry();
}

function selectFurnitureItem(cat) {
  const next = cat || null;
  if (app.selectedFurnCat === next) {
    syncFurnitureGizmo();
    return;
  }
  app.selectedFurnCat = next;
  if (worldRoot) {
    worldRoot.querySelectorAll('.room-furn-item').forEach(el => {
      el.classList.toggle('is-selected', Boolean(next) && el.dataset.furnCat === next);
    });
  }
  syncFurnitureGizmo();
}

function getPinchGeometry(touches) {
  const t1 = touches[0];
  const t2 = touches[1];
  const dx = t2.clientX - t1.clientX;
  const dy = t2.clientY - t1.clientY;
  return {
    dist: Math.hypot(dx, dy) || 1,
    angle: Math.atan2(dy, dx) * 180 / Math.PI,
    midX: (t1.clientX + t2.clientX) / 2,
    midY: (t1.clientY + t2.clientY) / 2
  };
}

function normalizeAngleDelta(deg) {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  if (a <= -180) a = 180;
  return a;
}

function findPinchTargetEl(touches, stage, geo, preferredEl) {
  if (preferredEl && preferredEl.isConnected) return preferredEl;
  for (const t of touches) {
    const hit = t.target && t.target.closest ? t.target.closest('.room-furn-item.is-draggable') : null;
    if (hit && stage.contains(hit)) return hit;
  }
  const items = Array.from(stage.querySelectorAll('.room-furn-item.is-draggable'));
  if (!items.length) return null;
  const selected = items.find(el => el.dataset.furnCat === app.selectedFurnCat);
  if (selected) return selected;
  let best = null;
  let bestDist = Infinity;
  for (const el of items) {
    const r = el.getBoundingClientRect();
    const d = Math.hypot((r.left + r.right) / 2 - geo.midX, (r.top + r.bottom) / 2 - geo.midY);
    if (d < bestDist) { bestDist = d; best = el; }
  }
  return best;
}

function finishFurnitureTouch() {
  const d = furnTouch;
  furnTouch = null;
  if (!d || !d.el) return;
  d.el.classList.remove('is-dragging', 'is-pinching');
  if (d.mode === 'drag' && !d.moved) return;
  saveFurniturePlacement(d.el);
}

function bindFurnitureTouchGestures() {
  if (!worldRoot) return;

  worldRoot.addEventListener('touchstart', (e) => {
    if (app.activeTab !== 'room' || !app.showDecorPanel) return;
    const stage = e.target && e.target.closest ? e.target.closest('#roomSvg') : null;
    if (!stage) return;

    // 두 손가락: 핀치(크기) + 비틀기(회전)
    if (e.touches.length >= 2) {
      const touches = [e.touches[0], e.touches[1]];
      const geo = getPinchGeometry(touches);
      // 한 손가락 드래그 중이었다면 그 아이템을 이어서 두 손가락으로 조절
      const preferred = furnTouch && furnTouch.el ? furnTouch.el : null;
      const targetEl = findPinchTargetEl(touches, stage, geo, preferred);
      if (!targetEl) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (furnTouch && furnTouch.el) furnTouch.el.classList.remove('is-dragging');
      const cur = readFurnitureTransform(targetEl);
      furnTouch = {
        mode: 'pinch',
        el: targetEl,
        cat: targetEl.dataset.furnCat || '',
        lastDist: geo.dist || 1,
        lastAngle: geo.angle,
        scale: cur.scale,
        rotate: cur.rotate
      };
      selectFurnitureItem(furnTouch.cat);
      targetEl.classList.add('is-pinching');
      if (e.cancelable) e.preventDefault();
      return;
    }

    // 한 손가락: 기존과 같은 드래그 이동
    if (e.touches.length === 1 && !furnTouch) {
      const t = e.touches[0];
      const el = t.target && t.target.closest ? t.target.closest('.room-furn-item.is-draggable') : null;
      if (!el || !stage.contains(el)) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const cur = readFurnitureTransform(el);
      furnTouch = {
        mode: 'drag',
        el,
        touchId: t.identifier,
        cat: el.dataset.furnCat || '',
        boxKey: el.dataset.furnBox || '',
        rect,
        startX: t.clientX,
        startY: t.clientY,
        origLeft: cur.left,
        origTop: cur.top,
        scale: cur.scale,
        moved: false
      };
      selectFurnitureItem(furnTouch.cat);
      el.classList.add('is-dragging');
      if (e.cancelable) e.preventDefault();
    }
  }, { passive: false });

  worldRoot.addEventListener('touchmove', (e) => {
    if (!furnTouch) return;
    if (app.activeTab !== 'room' || !app.showDecorPanel) { finishFurnitureTouch(); return; }

    if (furnTouch.mode === 'pinch') {
      if (e.touches.length < 2) return;
      if (e.cancelable) e.preventDefault();
      const geo = getPinchGeometry([e.touches[0], e.touches[1]]);
      const distRatio = geo.dist / (furnTouch.lastDist || geo.dist || 1);
      const angleDelta = normalizeAngleDelta(geo.angle - furnTouch.lastAngle);
      furnTouch.lastDist = geo.dist || 1;
      furnTouch.lastAngle = geo.angle;
      // 두 손가락 거리 비율만큼 크기, 비튼 각도만큼 회전 (실시간 반영)
      const applied = applyFurnitureTransform(
        furnTouch.el,
        furnTouch.scale * distRatio,
        furnTouch.rotate + angleDelta
      );
      furnTouch.scale = applied.scale;
      furnTouch.rotate = applied.rotate;
      return;
    }

    if (e.touches.length !== 1) return;
    let t = e.touches[0];
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === furnTouch.touchId) { t = e.touches[i]; break; }
    }
    const dx = t.clientX - furnTouch.startX;
    const dy = t.clientY - furnTouch.startY;
    if (!furnTouch.moved && Math.hypot(dx, dy) < 3) return;
    furnTouch.moved = true;
    if (e.cancelable) e.preventDefault();
    const leftPct = furnTouch.origLeft + (dx / furnTouch.rect.width) * 100;
    const topPct = furnTouch.origTop + (dy / furnTouch.rect.height) * 100;
    const next = clampFurniturePos(furnTouch.boxKey, leftPct, topPct, furnTouch.scale);
    furnTouch.el.style.left = `${next.left}%`;
    furnTouch.el.style.top = `${next.top}%`;
    updateFurnitureGizmoGeometry();
  }, { passive: false });

  worldRoot.addEventListener('touchend', () => { finishFurnitureTouch(); }, { passive: true });
  worldRoot.addEventListener('touchcancel', () => { finishFurnitureTouch(); }, { passive: true });
}

// ===== v75: PC 마우스 휠 크기·회전 & 선택 가구 크기/회전 핸들 기즈모 =====
const FURN_WHEEL_SCALE_STEP = 0.06;
const FURN_WHEEL_ROTATE_STEP = 6;
let furnGizmoDrag = null;
let furnTipTimer = null;

function getSelectedFurnitureEl() {
  if (!worldRoot || !app.showDecorPanel) return null;
  const stage = worldRoot.querySelector('#roomSvg');
  if (!stage) return null;
  const selected = stage.querySelector('.room-furn-item.is-draggable.is-selected');
  if (selected) return selected;
  if (app.selectedFurnCat) {
    const byCat = stage.querySelector(`.room-furn-item.is-draggable[data-furn-cat="${app.selectedFurnCat}"]`);
    if (byCat) return byCat;
  }
  return null;
}

function positionFurnitureTip(tip, el) {
  const stage = el.closest('#roomSvg');
  if (!stage || !tip) return;
  const sr = stage.getBoundingClientRect();
  const er = el.getBoundingClientRect();
  if (sr.width <= 0 || sr.height <= 0) return;
  const cxPct = ((er.left + er.right) / 2 - sr.left) / sr.width * 100;
  const topPct = (er.top - sr.top) / sr.height * 100;
  tip.style.left = `${Math.max(10, Math.min(90, cxPct))}%`;
  tip.style.top = `${Math.max(12, Math.min(96, topPct))}%`;
}

function showFurnitureTooltip(el, text) {
  const stage = el && el.closest('#roomSvg');
  if (!stage) return;
  let tip = stage.querySelector('#furnEditTip');
  if (!tip) {
    tip = document.createElement('div');
    tip.id = 'furnEditTip';
    tip.className = 'furn-edit-tip';
    tip.setAttribute('aria-hidden', 'true');
    stage.appendChild(tip);
  }
  tip.textContent = text;
  positionFurnitureTip(tip, el);
  tip.classList.add('show');
  clearTimeout(furnTipTimer);
  furnTipTimer = setTimeout(() => {
    tip.classList.remove('show');
  }, 900);
}

function updateFurnitureGizmoGeometry() {
  if (!worldRoot) return;
  const gizmo = worldRoot.querySelector('#furnEditGizmo');
  if (!gizmo) return;
  const el = getSelectedFurnitureEl();
  if (!el) { gizmo.remove(); return; }
  const box = FURN_BOXES[el.dataset.furnBox || ''];
  if (!box) { gizmo.remove(); return; }
  const left = parseFloat(el.style.left);
  const top = parseFloat(el.style.top);
  const scale = clampFurnitureScale(el.dataset.furnScale);
  const rotate = clampFurnitureRotate(el.dataset.furnRotate);
  gizmo.style.left = `${Number.isFinite(left) ? left : 50}%`;
  gizmo.style.top = `${Number.isFinite(top) ? top : 50}%`;
  gizmo.style.width = `${box.w * scale}%`;
  gizmo.style.height = `${box.h * scale}%`;
  gizmo.style.transform = `translate(-50%,-50%) rotate(${rotate}deg)`;
  const counterRot = `rotate(${-rotate}deg)`;
  const rotBtn = gizmo.querySelector('.furn-handle-rotate');
  const sclBtn = gizmo.querySelector('.furn-handle-scale');
  if (rotBtn) rotBtn.style.transform = counterRot;
  if (sclBtn) sclBtn.style.transform = counterRot;
  // v75: 방 무대 가장자리에 닿은 가구는 핸들이 잘리지 않도록 박스 안쪽으로 살짝 들인다
  const stage = el.closest('#roomSvg');
  if (stage && rotBtn && sclBtn) {
    const sr = stage.getBoundingClientRect();
    const halfW = (box.w * scale) / 2;
    const halfH = (box.h * scale) / 2;
    const overY = sr.height > 0 ? (14 / sr.height) * 100 : 0;
    const overX = sr.width > 0 ? (14 / sr.width) * 100 : 0;
    rotBtn.classList.toggle('is-inside-top', (top - halfH) - overY < 0);
    sclBtn.classList.toggle('is-inside-bottom', (top + halfH) + overY > 100);
    sclBtn.classList.toggle('is-inside-right', (left + halfW) + overX > 100);
  }
  const tip = worldRoot.querySelector('#furnEditTip');
  if (tip && tip.classList.contains('show')) positionFurnitureTip(tip, el);
}

function syncFurnitureGizmo() {
  if (!worldRoot) return;
  const stage = worldRoot.querySelector('#roomSvg');
  let gizmo = worldRoot.querySelector('#furnEditGizmo');
  const el = getSelectedFurnitureEl();
  if (!stage || !el) {
    if (gizmo) gizmo.remove();
    const staleTip = worldRoot.querySelector('#furnEditTip');
    if (staleTip) staleTip.remove();
    return;
  }
  if (gizmo && gizmo.parentElement !== stage) { gizmo.remove(); gizmo = null; }
  if (!gizmo) {
    gizmo = document.createElement('div');
    gizmo.id = 'furnEditGizmo';
    gizmo.className = 'furn-edit-gizmo';
    gizmo.setAttribute('aria-hidden', 'true');
    gizmo.innerHTML = `
      <button type="button" class="furn-handle furn-handle-rotate" data-furn-handle="rotate" aria-label="드래그해서 회전" title="드래그해서 회전 (Shift+휠)">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.5 4.5V9H16"/></svg>
      </button>
      <button type="button" class="furn-handle furn-handle-scale" data-furn-handle="scale" aria-label="드래그해서 크기 조절" title="드래그해서 크기 조절 (휠)">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19L19 5"/><path d="M12 5h7v7"/><path d="M12 19H5v-7"/></svg>
      </button>
    `;
    stage.appendChild(gizmo);
  }
  updateFurnitureGizmoGeometry();
}

function bindFurniturePcControls() {
  if (!worldRoot) return;

  // 1) 선택 가구 핸들 드래그 (마우스·터치 포인터) — 부모 가구 이동 드래그와 충돌하지 않게 전파를 막는다
  worldRoot.addEventListener('pointerdown', (e) => {
    if (app.activeTab !== 'room' || !app.showDecorPanel) return;
    const handle = e.target && e.target.closest ? e.target.closest('.furn-handle') : null;
    if (!handle) return;
    const el = getSelectedFurnitureEl();
    const stage = el && el.closest('#roomSvg');
    if (!el || !stage) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cur = readFurnitureTransform(el);
    const centerX = rect.left + (cur.left / 100) * rect.width;
    const centerY = rect.top + (cur.top / 100) * rect.height;
    furnGizmoDrag = {
      mode: handle.dataset.furnHandle === 'rotate' ? 'rotate' : 'scale',
      handle,
      el,
      pointerId: e.pointerId,
      centerX,
      centerY,
      startDist: Math.max(10, Math.hypot(e.clientX - centerX, e.clientY - centerY)),
      startAngle: Math.atan2(e.clientY - centerY, e.clientX - centerX) * 180 / Math.PI,
      startScale: cur.scale,
      startRotate: cur.rotate
    };
    el.classList.add('is-transforming');
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    try { handle.setPointerCapture(e.pointerId); } catch (err) { /* 구형 브라우저 무시 */ }
  }, { passive: false });

  window.addEventListener('pointermove', (e) => {
    if (!furnGizmoDrag) return;
    if (furnGizmoDrag.pointerId !== undefined && e.pointerId !== furnGizmoDrag.pointerId) return;
    const d = furnGizmoDrag;
    if (d.mode === 'scale') {
      const dist = Math.hypot(e.clientX - d.centerX, e.clientY - d.centerY);
      const ratio = dist / d.startDist;
      const applied = applyFurnitureTransform(d.el, d.startScale * ratio, d.startRotate);
      showFurnitureTooltip(d.el, `${applied.scale.toFixed(2)}×`);
    } else {
      const angle = Math.atan2(e.clientY - d.centerY, e.clientX - d.centerX) * 180 / Math.PI;
      const delta = normalizeAngleDelta(angle - d.startAngle);
      const applied = applyFurnitureTransform(d.el, d.startScale, d.startRotate + delta);
      showFurnitureTooltip(d.el, `${Math.round(applied.rotate)}°`);
    }
  }, { passive: true });

  const finishFurnitureGizmoDrag = (e) => {
    if (!furnGizmoDrag) return;
    if (e && furnGizmoDrag.pointerId !== undefined && e.pointerId !== furnGizmoDrag.pointerId) return;
    const d = furnGizmoDrag;
    furnGizmoDrag = null;
    d.el.classList.remove('is-transforming');
    try { d.handle.releasePointerCapture(d.pointerId); } catch (err) { /* 무시 */ }
    saveFurniturePlacement(d.el, { quiet: true });
  };
  window.addEventListener('pointerup', finishFurnitureGizmoDrag);
  window.addEventListener('pointercancel', finishFurnitureGizmoDrag);

  // 2) 꾸미기 모드 가구 위 마우스 휠: 크기(기본) · 회전(Shift/Alt+휠)
  worldRoot.addEventListener('wheel', (e) => {
    if (app.activeTab !== 'room' || !app.showDecorPanel) return;
    const el = e.target && e.target.closest ? e.target.closest('#roomSvg .room-furn-item.is-draggable') : null;
    if (!el) return;
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
    if (!e.deltaY) return;
    if (el.dataset.furnCat !== app.selectedFurnCat) selectFurnitureItem(el.dataset.furnCat);
    const cur = readFurnitureTransform(el);
    const dir = e.deltaY < 0 ? 1 : -1;
    if (e.shiftKey || e.altKey) {
      const applied = applyFurnitureTransform(el, cur.scale, cur.rotate + dir * FURN_WHEEL_ROTATE_STEP);
      showFurnitureTooltip(el, `${Math.round(applied.rotate)}°`);
    } else {
      const applied = applyFurnitureTransform(el, cur.scale + dir * FURN_WHEEL_SCALE_STEP, cur.rotate);
      showFurnitureTooltip(el, `${applied.scale.toFixed(2)}×`);
    }
    saveFurniturePlacement(el, { quiet: true });
  }, { passive: false });
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2400);
}

function showMagicNote(msg) {
  app.mergeMagicNote = msg;
  clearTimeout(app.magicNoteTimer);
  app.magicNoteTimer = setTimeout(() => {
    app.mergeMagicNote = null;
    if (app.activeTab === 'merge') updateMergeDOM();
  }, 2400);
}

function openRewardModal({ hero = '✦', title, desc, stars = 0, jelly = 0, energy = 0, hearts = 0, badge = '', btnText = '확인', thenOpen = '' }) {
  app.modal = {
    type: 'reward',
    hero,
    title,
    desc,
    stars,
    jelly,
    energy,
    hearts,
    badge,
    btnText,
    thenOpen
  };
}

// ===== 새 패치 안내 · 모찌의 오늘의 신문 · 서비스워커 업데이트 배너 =====
function safeLocalGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function safeLocalSet(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 기사 발행 시각을 KST 기준으로 읽기 쉽게 표시 (오늘·어제 HH:MM, 그 밖에는 날짜+시각)
function formatNewsTime(pubDate) {
  const d = new Date(pubDate);
  if (isNaN(d.getTime())) return '';
  const kstDayKey = (dt) => {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(dt);
    } catch {
      return new Date(dt.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    }
  };
  const now = new Date();
  const dayKey = kstDayKey(d);
  const todayKey = kstDayKey(now);
  const yesterdayKey = kstDayKey(new Date(now.getTime() - 24 * 60 * 60 * 1000));
  let hhmm = '';
  try {
    hhmm = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  } catch {
    hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  if (dayKey === todayKey) return `오늘 ${hhmm}`;
  if (dayKey === yesterdayKey) return `어제 ${hhmm}`;
  try {
    const md = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' }).format(d);
    return `${md} ${hhmm}`;
  } catch {
    return `${d.getMonth() + 1}월 ${d.getDate()}일 ${hhmm}`;
  }
}

// 앱 시작 직후 모달 큐: 휴식 보상 등 다른 모달이 떠 있으면 닫힌 뒤에 순서대로 이어서 보여줌
function queueStartupModal(type) {
  if (!Array.isArray(app.pendingStartupModals)) app.pendingStartupModals = [];
  if (!app.pendingStartupModals.includes(type)) app.pendingStartupModals.push(type);
}

function showNextStartupModal() {
  if (app.modal) return;
  const queue = Array.isArray(app.pendingStartupModals) ? app.pendingStartupModals : [];
  while (queue.length > 0) {
    const next = queue.shift();
    if (next === 'patch') {
      safeLocalSet(APP_VERSION_STORAGE_KEY, APP_VERSION);
      app.modal = { type: 'patch' };
      renderModal();
      return;
    }
    if (next === 'nick-onboard') {
      // v114: 첫 실행 1회 닉네임 안내 — 이미 닉네임이 있으면 조용히 넘어가고 다시 묻지 않는다
      if (!shouldShowNicknameOnboarding(app.state)) {
        markNicknameOnboarded();
        continue;
      }
      app.modal = { type: 'nick-onboard' };
      renderModal();
      return;
    }
    if (next === 'geo-notice') {
      // 이미 답했거나(dismissed 포함) 위치 권한이 이미 결정됐으면 건너뜀
      if (safeLocalGet(GEO_NOTICE_STORAGE_KEY)) continue;
      app.modal = { type: 'geo-notice' };
      renderModal();
      return;
    }
  }
}

function enqueuePatchNoticeIfNeeded() {
  const seen = safeLocalGet(APP_VERSION_STORAGE_KEY);
  if (seen !== APP_VERSION) queueStartupModal('patch');
}

// v114: 첫 실행 1회 닉네임 온보딩 — nyang_nick_onboarded_v1 이 없고 닉네임이 기본 '주인님'이면 예약
function enqueueNicknameOnboardingIfNeeded() {
  if (shouldShowNicknameOnboarding(app.state)) queueStartupModal('nick-onboard');
}

async function fetchDailyNews() {
  const res = await fetch('/api/daily-news', { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data || !Array.isArray(data.items) || data.items.length === 0) throw new Error('empty daily news');
  return data;
}

// 00시(KST)가 지나 새 날이 되었고 아직 오늘의 신문을 읽지 않았다면 백그라운드에서 받아와 모달 예약
async function maybeAutoShowDailyNews() {
  if (app.dailyNewsChecking) return;
  const todayKey = getTodayKey();
  if (safeLocalGet(NEWS_DATE_STORAGE_KEY) === todayKey) return;
  if (app.todayNews && app.todayNews.dateKey === todayKey) return;
  app.dailyNewsChecking = true;
  try {
    const data = await fetchDailyNews();
    app.todayNews = { ...data, dateKey: data.dateKey || todayKey };
    // v113: 시작 시 신문 모달을 자동으로 띄우지 않는다 — 미리 받아 두고 짧은 토스트 + 「오늘의 할 일」 바로가기로만 안내
    safeLocalSet(NEWS_DATE_STORAGE_KEY, todayKey);
    if (!app.modal) showToast('📰 모찌의 오늘의 신문이 도착했어요 — 기록 게시판 「오늘의 신문」에서 볼 수 있어요.');
  } catch {
    // 오프라인 등으로 실패하면 날짜를 저장하지 않아 다음 실행 때 다시 시도
  } finally {
    app.dailyNewsChecking = false;
  }
}

// 오늘의 신문 바로 열기 (헤더 📰 버튼 · 게시판 '오늘 뉴스' · 모달 새로고침)
async function openDailyNewsModal({ forceRefresh = false } = {}) {
  const todayKey = getTodayKey();
  if (!forceRefresh && app.todayNews && Array.isArray(app.todayNews.items) && app.todayNews.items.length > 0 && (app.todayNews.dateKey || todayKey) === todayKey) {
    app.pendingStartupModals = (app.pendingStartupModals || []).filter(t => t !== 'news');
    app.modal = { type: 'daily-news', data: app.todayNews };
    renderModal();
    safeLocalSet(NEWS_DATE_STORAGE_KEY, todayKey);
    return;
  }
  app.modal = { type: 'daily-news', loading: true };
  renderModal();
  try {
    const data = await fetchDailyNews();
    app.todayNews = { ...data, dateKey: data.dateKey || todayKey };
    app.pendingStartupModals = (app.pendingStartupModals || []).filter(t => t !== 'news');
    safeLocalSet(NEWS_DATE_STORAGE_KEY, todayKey);
    if (app.modal && app.modal.type === 'daily-news') {
      app.modal = { type: 'daily-news', data: app.todayNews };
      renderModal();
    }
  } catch {
    if (app.modal && app.modal.type === 'daily-news') {
      app.modal = null;
      renderModal();
    }
    showToast('오늘의 신문을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
}

// v131: 서비스워커 구버전 캐시 고착 해결 — 새 워커가 제어권을 가져오면(controllerchange) 한 번만 안전하게 자동 새로고침
function readSwReloadGuard() {
  try { return Number(sessionStorage.getItem(SW_RELOAD_GUARD_KEY)) || 0; } catch { return 0; }
}
function markSwReloadGuard() {
  try { sessionStorage.setItem(SW_RELOAD_GUARD_KEY, String(Date.now())); } catch { /* ignore */ }
}
let swReloading = false;
function reloadOnceForUpdate() {
  if (swReloading) return false;
  const last = readSwReloadGuard();
  if (last && Date.now() - last < SW_RELOAD_GUARD_MS) return false; // 무한 루프 방지 가드
  swReloading = true;
  markSwReloadGuard();
  try { window.location.reload(); } catch { /* ignore */ }
  return true;
}

// v131: 구버전 캐시 즉시 정리 — 현재 앱 버전의 캐시만 남기고 nyang-magic-recipe-* 구 캐시를 지운다
function cleanupOldSwCaches() {
  try {
    if (typeof caches === 'undefined' || !caches.keys) return;
    const keep = `nyang-magic-recipe-${APP_VERSION}`;
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k.startsWith('nyang-magic-recipe-') && k !== keep).map((k) => caches.delete(k))
    )).catch(() => {});
  } catch { /* ignore */ }
}

function showSwUpdateBanner() {
  const banner = document.getElementById('swUpdateBanner');
  if (!banner || !banner.hidden) return;
  banner.hidden = false;
  requestAnimationFrame(() => banner.classList.add('show'));
}
function hideSwUpdateBanner() {
  const banner = document.getElementById('swUpdateBanner');
  if (!banner) return;
  banner.classList.remove('show');
  banner.hidden = true;
}

// 배너 클릭: 대기 중인 새 워커에 SKIP_WAITING을 보내고, 안 오면 700ms 뒤 직접 새로고침
function reloadForUpdate() {
  const hardReload = () => {
    swReloading = true;
    markSwReloadGuard();
    try { window.location.reload(); } catch { /* ignore */ }
  };
  try {
    const sw = navigator.serviceWorker;
    if (sw && sw.getRegistration) {
      sw.getRegistration().then((reg) => {
        if (reg && reg.waiting) { try { reg.waiting.postMessage({ type: 'SKIP_WAITING' }); } catch { /* ignore */ } }
        setTimeout(hardReload, 700);
      }).catch(hardReload);
      return;
    }
  } catch { /* ignore */ }
  hardReload();
}

// 탭을 이미 열어둔 상태에서 새 버전이 배포되면 "눌러서 새로고침" 배너 표시 + 자동 새로고침(가드)
function initServiceWorkerUpdates() {
  cleanupOldSwCaches();
  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // 최초 설치 때는 배너를 띄우지 않고, 기존 워커가 새 워커로 교체될 때만
    if (!hadController) return;
    // v131: 새 워커가 제어권을 가져오면 한 번만 자동 새로고침(가드로 무한 루프 방지). 이미 새로고침했으면 배너만 정리.
    if (reloadOnceForUpdate()) return;
    hideSwUpdateBanner();
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
      if (reg.waiting) showSwUpdateBanner();
      reg.update().catch(() => {});
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            // 새 워커가 설치되면 바로 교체를 요청 → controllerchange → 자동 새로고침
            try { installing.postMessage({ type: 'SKIP_WAITING' }); } catch { /* ignore */ }
            showSwUpdateBanner();
          }
        });
      });
      // 백그라운드에 오래 떠 있던 PWA가 다시 보일 때 새 배포가 있는지 확인
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) reg.update().catch(() => {});
      });
    }).catch(() => {});
  });
}

// ===== 하단 메뉴 독 안 날짜·시간(KST) + 현재 날씨(GPS 위치 기준) 위젯 =====
const WEATHER_WIDGET_CACHE_KEY = 'nyang_weather_widget_v4'; // v61: 현재 기온·현재 기상상태 아이콘 하나 표시 → 이전(오전/오후) 캐시를 즉시 새로 받도록 키 갱신
const WEATHER_WIDGET_TTL_MS = 20 * 60 * 1000;
const WEATHER_WIDGET_RETRY_MS = 2 * 60 * 1000;
const WEATHER_GEO_TIMEOUT_MS = 6000;
const WEATHER_GEO_MAX_AGE_MS = 600000;
const GEO_NOTICE_STORAGE_KEY = 'nyang_geo_notice_v1'; // 'allow' | 'skip' | 'dismissed'
const GEO_ENABLED_STORAGE_KEY = 'nyang_geo_enabled_v1'; // 'on' | 'off' (v59 설정의 위치 정보 토글)
const KOR_WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
let weatherWidgetFetching = false;
let weatherWidgetForceQueued = false;
let weatherWidgetQueuedCoordsPromise = null;
let weatherWidgetLoadedAt = 0;
let weatherWidgetDayKey = '';

function pad2(n) {
  return String(n).padStart(2, '0');
}

// KST(UTC+9) 기준 현재 연·월·일·요일·시·분
function getKstNowParts(now = new Date()) {
  const k = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const year = k.getUTCFullYear();
  const month = k.getUTCMonth() + 1;
  const day = k.getUTCDate();
  return {
    year, month, day,
    weekday: k.getUTCDay(),
    hour: k.getUTCHours(),
    minute: k.getUTCMinutes(),
    dateKey: `${year}-${pad2(month)}-${pad2(day)}`
  };
}

// 2026.12.20 (일) 10:15 / 좁은 화면(≤520px)에서는 연도 생략: 12.20 (일) 10:15
function renderDateTimeWidgetClock() {
  const dateEl = document.getElementById('dtwDate');
  if (!dateEl) return;
  const c = getKstNowParts();
  const compact = typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 520px)').matches;
  const ymd = compact ? `${pad2(c.month)}.${pad2(c.day)}` : `${c.year}.${pad2(c.month)}.${pad2(c.day)}`;
  dateEl.textContent = `${ymd} (${KOR_WEEKDAYS[c.weekday]}) ${pad2(c.hour)}:${pad2(c.minute)}`;
}

// v126: 온도 데이터가 없을 때 '–°'처럼 도 기호만 남기지 않는다 → 빈 문자열(요소 숨김)
function formatWeatherWidgetTemp(v) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '';
  return `${Math.round(v)}°`;
}

function setWeatherWidgetTemp(text) {
  const tempEl = document.getElementById('dtwTemp');
  if (!tempEl) return;
  tempEl.textContent = text || '';
  tempEl.hidden = !text;
  tempEl.classList.toggle('is-empty', !text);
}

// v109: 날씨 보너스·ASMR 추천 서명 — 바뀔 때만 마을 상단 칩·헤더 수익률을 가볍게 갱신
function getCozyWeatherSig() {
  const bonus = getCurrentWeatherBonus();
  const rec = getCurrentAsmrRecommendation();
  return `${bonus.key}|${rec.mode}`;
}

function syncCozyWeatherUi(force = false) {
  const sig = getCozyWeatherSig();
  const changed = sig !== app.lastCozyWeatherSig;
  if (!force && !changed) return changed;
  app.lastCozyWeatherSig = sig;
  updateHeaderOnly();
  const rateEl = document.querySelector('.wm-house-landmark .rate-badge');
  if (rateEl) rateEl.innerHTML = `${nicon('paw')} +${getIncomePerSec(app.state)}/s`;
  if (app.modal && app.modal.type === 'weather-guide') renderModal();
  return changed;
}

// 현재 기온·현재 기상상태 아이콘 하나만 표시 (v61 — 오전/오후 나눠 표시하던 것 제거)
// v127: OS 이모지 대신 커스텀 일러스트 아이콘 세트(js/icons.js)로 날씨 아이콘을 그린다
function setWeatherIconEl(iconEl, iconStr) {
  if (!iconEl) return;
  // v131: KST 밤(18:00~06:00)의 맑음은 달 아이콘(nyang-ico--moon)으로
  const html = niconForEmoji(resolveWeatherWidgetIcon(iconStr) || '⛅');
  if (html && html.startsWith('<svg')) iconEl.innerHTML = html;
  else iconEl.textContent = iconStr || '';
}

// v127: index.html의 [data-nicon] 자리(상단 HUD·하단 독 내비 등)에 커스텀 아이콘을 채운다
function hydrateStaticNicons(root = document) {
  root.querySelectorAll('[data-nicon]').forEach((el) => {
    if (el.dataset.niconDone === '1') return;
    const name = el.dataset.nicon;
    const html = hasNicon(name) ? nicon(name, el.dataset.niconCls || '') : '';
    if (html) { el.innerHTML = html; el.dataset.niconDone = '1'; }
  });
}

// v127: UI 크롬 텍스트 노드에 남은 OS 이모지(매핑된 것만)를 커스텀 아이콘 SVG로 제자리 치환.
// 고양이 대사·일기 본문·방명록 글·토스트처럼 콘텐츠 텍스트는 건드리지 않는다.
const ICONIFY_SKIP_SELECTOR = '.chat-bubble, .speech-bubble, .diary-text, .diary-entry p, .gb-msg, .gb-entry-text, .toast-box, textarea, input, select, option, script, style, svg, .no-iconify, [data-no-iconify]';
function iconifyEmojiInDom(root) {
  if (!root || typeof document.createTreeWalker !== 'function') return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !hasEmojiIconText(node.nodeValue)) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (parent.closest && parent.closest(ICONIFY_SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const tpl = document.createElement('template');
    tpl.innerHTML = iconTextHtml(node.nodeValue);
    node.parentNode.replaceChild(tpl.content, node);
  }
}

// v127: 시간대를 바꿀 때 낮↔황혼 배경이 opacity로 부드럽게 교차하도록 페이드인 애니메이션을 건다
function fadeWorldPeriodBackgrounds() {
  if (!worldRoot) return;
  const els = worldRoot.querySelectorAll('.world-backdrop-img, .village-bg-img, .zone-bg-img');
  els.forEach((el) => {
    el.classList.remove('is-period-fade');
    void el.offsetWidth;
    el.classList.add('is-period-fade');
  });
  clearTimeout(fadeWorldPeriodBackgrounds._timer);
  fadeWorldPeriodBackgrounds._timer = setTimeout(() => {
    els.forEach((el) => el.classList.remove('is-period-fade'));
  }, 800);
}

function applyWeatherWidgetData(data) {
  if (!data) return;
  const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  const curTemp = (typeof data.currentTemp === 'number' && Number.isFinite(data.currentTemp))
    ? data.currentTemp
    : (data.am && typeof data.am.temp === 'number' ? data.am.temp : null);
  const curIcon = data.currentIcon || (data.am && data.am.icon) || '⛅';
  const curSky = typeof data.currentSky === 'string' ? data.currentSky.trim() : '';
  app.weatherWidgetRawIcon = curIcon; // v131: 밤낮 전환 시에도 원래 하늘 아이콘을 기억해 달/해를 다시 고른다
  setText('dtwLoc', data.locationShort || data.location || '');
  setWeatherIconEl(document.getElementById('dtwIcon'), curIcon);
  setWeatherWidgetTemp(formatWeatherWidgetTemp(curTemp));
  const wrap = document.getElementById('dtwWeather');
  if (wrap) {
    wrap.setAttribute('aria-label', `현재 날씨 ${data.location ? `${data.location} ` : ''}${curSky ? `${curSky} ` : ''}${formatWeatherWidgetTemp(curTemp)}`.replace(/\s+/g, ' ').trim());
  }
  // v78: 실시간 하늘 상태를 방·마을 날씨 연출(weatherSky.js)에도 바로 반영
  setWeatherSnapshot(data);
  // v109: 오늘의 날씨 보너스·ASMR 추천 칩과 수익률도 바로 반영
  syncCozyWeatherUi();
}

function setWeatherWidgetUnavailable() {
  const iconEl = document.getElementById('dtwIcon');
  setWeatherWidgetTemp('');
  setWeatherIconEl(iconEl, '⛅');
}

// GPS 좌표 조회 — 권한 거부·미지원·시간 초과면 null(서버 기본 지역으로 폴백)
function requestWeatherGeolocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    let settled = false;
    let guard = null;
    const finish = (v) => {
      if (settled) return;
      settled = true;
      if (guard) clearTimeout(guard);
      resolve(v);
    };
    // getCurrentPosition의 timeout 외에 안전장치(권한 팝업 대기 등으로 멈추지 않게)
    guard = setTimeout(() => finish(null), WEATHER_GEO_TIMEOUT_MS + 1500);
    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos && pos.coords ? pos.coords.latitude : NaN;
          const lon = pos && pos.coords ? pos.coords.longitude : NaN;
          finish((typeof lat === 'number' && typeof lon === 'number' && Number.isFinite(lat) && Number.isFinite(lon)) ? { lat, lon } : null);
        },
        () => finish(null),
        { enableHighAccuracy: false, timeout: WEATHER_GEO_TIMEOUT_MS, maximumAge: WEATHER_GEO_MAX_AGE_MS }
      );
    } catch {
      finish(null);
    }
  });
}

// 설정에서 위치 정보를 켠 직후: 위치 요청 결과에 따라 안내 문구·토스트를 보여 준다
// (권한이 이미 거부되어 있으면 브라우저 팝업 없이 소사동으로 두고 사이트 설정에서 허용하라고 안내)
function finishGeoEnabledRequest(coordsPromise) {
  coordsPromise.then(async (coords) => {
    if (coords) {
      app.geoSettingMessage = '';
      showToast('현재 위치의 오늘 날씨로 바꿨어요.');
      if (app.activeTab === 'album' && app.albumSubTab === 'settings') renderOverlay();
      return;
    }
    const perm = await queryGeolocationPermissionState();
    if (perm === 'denied' || perm === 'prompt') {
      app.geoSettingMessage = '브라우저 사이트 설정에서 위치 권한을 허용해야 현재 동네 날씨가 보여요. 지금은 소사동 기준으로 보여 드려요.';
      showToast('위치 권한이 꺼져 있어요. 브라우저 사이트 설정에서 위치를 허용해 주세요.');
      if (app.activeTab === 'album' && app.albumSubTab === 'settings') renderOverlay();
    }
  });
}

// 현재 위치 권한 상태 조회 ('granted' | 'prompt' | 'denied' | 'unknown')
function queryGeolocationPermissionState() {
  return new Promise((resolve) => {
    try {
      if (!navigator.permissions || !navigator.permissions.query) return resolve('unknown');
      navigator.permissions.query({ name: 'geolocation' })
        .then((status) => resolve(status && status.state ? status.state : 'unknown'))
        .catch(() => resolve('unknown'));
    } catch {
      resolve('unknown');
    }
  });
}

// 설정의 위치 정보 토글 상태: 명시적으로 저장한 값이 있으면 그대로, 없으면(v59 이전 사용자)
// 위치 안내에서 건너뜀/닫기를 골랐다면 꺼짐으로 본다 (처음 방문은 켜짐이 기본)
function isGeoEnabled() {
  const v = safeLocalGet(GEO_ENABLED_STORAGE_KEY);
  if (v === 'off') return false;
  if (v === 'on') return true;
  const notice = safeLocalGet(GEO_NOTICE_STORAGE_KEY);
  return !(notice === 'skip' || notice === 'dismissed');
}

// 캐시된 날씨(GPS 좌표 포함)를 비운다 — 위치 정보를 끌 때 즉시 삭제
function clearWeatherWidgetCache() {
  try { localStorage.removeItem(WEATHER_WIDGET_CACHE_KEY); } catch {}
}

// 브라우저 위치 권한 팝업을 띄우기 전에 앱 안내 팝업을 먼저 보여주는 게이트
// - 설정에서 위치 정보를 끔: 아무것도 묻지 않고 기본 지역(소사동) 사용
// - 이미 허용(granted): 바로 GPS 조회
// - 이미 거부(denied): 말 없이 기본 지역(소사동) 사용
// - 아직 결정 전(prompt): 한 번도 안내/답변하지 않았으면 앱 안내 팝업을 예약하고 이번엔 기본 지역 사용
async function resolveWeatherGeolocation() {
  if (!isGeoEnabled()) return null;
  if (!navigator.geolocation) return null;
  const perm = await queryGeolocationPermissionState();
  if (perm === 'granted') return await requestWeatherGeolocation();
  if (perm === 'denied') return null;

  const answer = safeLocalGet(GEO_NOTICE_STORAGE_KEY);
  if (answer === 'allow') return await requestWeatherGeolocation();
  if (answer === 'skip' || answer === 'dismissed') return null;

  // 처음 방문: 앱 안내 팝업을 먼저 띄우고, 사용자가 고르기 전에는 소사동으로 표시
  queueStartupModal('geo-notice');
  showNextStartupModal();
  return null;
}

async function loadWeatherWidget({ force = false, coordsPromise = null } = {}) {
  const todayKey = getKstNowParts().dateKey;
  let cached = null;
  try {
    const raw = safeLocalGet(WEATHER_WIDGET_CACHE_KEY);
    if (raw) cached = JSON.parse(raw);
  } catch { cached = null; }

  // 위치 정보가 꺼져 있으면 이전에 GPS 좌표로 받아 둔 캐시는 쓰지 않고 지운다
  if (cached && !isGeoEnabled() && cached.coords) {
    cached = null;
    clearWeatherWidgetCache();
  }

  if (cached && cached.data) {
    applyWeatherWidgetData(cached.data);
    if (!weatherWidgetLoadedAt) weatherWidgetLoadedAt = cached.at || 0;
  }

  const cacheFresh = cached && cached.data && cached.dayKey === todayKey && (Date.now() - (cached.at || 0)) < WEATHER_WIDGET_TTL_MS;
  if (cacheFresh && !force) {
    weatherWidgetDayKey = todayKey;
    return;
  }
  if (weatherWidgetFetching) {
    if (force) {
      weatherWidgetForceQueued = true;
      if (coordsPromise) weatherWidgetQueuedCoordsPromise = coordsPromise;
    }
    return;
  }

  weatherWidgetFetching = true;
  try {
    // 1) GPS 좌표(권한 허용 시)를 먼저 받아 내 위치 기준 날씨를 요청, 2) 실패하면 좌표 없이 기본 지역(소사동) 요청
    const coords = coordsPromise ? await coordsPromise : await resolveWeatherGeolocation();
    const url = coords
      ? `/api/weather?lat=${coords.lat.toFixed(4)}&lon=${coords.lon.toFixed(4)}`
      : '/api/weather';
    const res = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || typeof data.currentTemp !== 'number' || !Number.isFinite(data.currentTemp)) throw new Error('invalid weather payload');
    applyWeatherWidgetData(data);
    weatherWidgetLoadedAt = Date.now();
    weatherWidgetDayKey = todayKey;
    safeLocalSet(WEATHER_WIDGET_CACHE_KEY, JSON.stringify({ at: weatherWidgetLoadedAt, dayKey: todayKey, coords, data }));
  } catch {
    // 실패하면 캐시가 있을 때는 캐시를 유지하고, 없으면 2분 뒤 다시 시도
    if (!cached || !cached.data) setWeatherWidgetUnavailable();
    weatherWidgetDayKey = todayKey;
    weatherWidgetLoadedAt = Date.now() - WEATHER_WIDGET_TTL_MS + WEATHER_WIDGET_RETRY_MS;
  } finally {
    weatherWidgetFetching = false;
    if (weatherWidgetForceQueued) {
      weatherWidgetForceQueued = false;
      const nextCoordsPromise = weatherWidgetQueuedCoordsPromise;
      weatherWidgetQueuedCoordsPromise = null;
      loadWeatherWidget({ force: true, coordsPromise: nextCoordsPromise });
    }
  }
}

function initDateTimeWeatherWidget() {
  if (!document.getElementById('worldDateTimeWidget')) return;
  renderDateTimeWidgetClock();
  loadWeatherWidget();

  // 위치 권한을 나중에라도 허용하면 바로 내 위치 날씨로 다시 조회
  try {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' }).then((status) => {
        status.onchange = () => {
          if (status.state === 'granted' && isGeoEnabled()) loadWeatherWidget({ force: true });
        };
      }).catch(() => {});
    }
  } catch {}

  // 30초마다 KST 시계 갱신 + 캐시가 오래됐거나 날짜가 바뀌면 날씨 다시 조회
  setInterval(() => {
    renderDateTimeWidgetClock();
    if (app.weatherWidgetRawIcon) setWeatherIconEl(document.getElementById('dtwIcon'), app.weatherWidgetRawIcon); // v131: 밤이 되면 맑음 아이콘 → 달
    syncWeatherFxDom(); // v78: KST 시간대가 바뀌면(아침·낮·노을·밤) 방·마을 연출도 따라 전환
    syncCozyWeatherUi(); // v109: 시간대·날씨가 바뀌면 날씨 보너스·ASMR 추천 칩도 전환
    const todayKey = getKstNowParts().dateKey;
    const dayChanged = weatherWidgetDayKey && weatherWidgetDayKey !== todayKey;
    if (dayChanged || (Date.now() - weatherWidgetLoadedAt) >= WEATHER_WIDGET_TTL_MS) {
      loadWeatherWidget({ force: dayChanged });
    }
  }, 30 * 1000);

  // 폰 화면을 다시 켰을 때 날씨가 오래됐으면 새로 조회
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    renderDateTimeWidgetClock();
    const todayKey = getKstNowParts().dateKey;
    const dayChanged = weatherWidgetDayKey && weatherWidgetDayKey !== todayKey;
    if (dayChanged || (Date.now() - weatherWidgetLoadedAt) >= WEATHER_WIDGET_TTL_MS) {
      loadWeatherWidget({ force: dayChanged });
    }
  });
}

// Phase 4: 고양이 친밀도 경험치 지급 + 레벨업 시 최대 에너지 영구 +2 연동
function grantCatExp(catIds, amount, opts = {}) {
  const list = Array.isArray(catIds) ? catIds : [catIds];
  if (!list.length || !amount) return { leveledUpCats: [], energyGain: 0 };

  if (!app.state.catExp) app.state.catExp = {};
  const leveledUpCats = [];
  let totalLevelUps = 0;

  for (const catId of list) {
    const prevExp = app.state.catExp[catId] || 0;
    const prevLv = getCatLevelInfo(prevExp).lv;
    const nextExp = prevExp + amount;
    app.state.catExp[catId] = nextExp;
    const nextLv = getCatLevelInfo(nextExp).lv;

    if (nextLv > prevLv) {
      const diff = nextLv - prevLv;
      totalLevelUps += diff;
      leveledUpCats.push({
        catId,
        name: getCatDisplayName(catId, app.state),
        lv: nextLv,
        diff
      });
    }
  }

  const energyGain = totalLevelUps * 2;
  if (energyGain > 0) {
    const maxE = getMaxEnergy(app.state);
    app.state.energy = Math.min(maxE, (app.state.energy || 0) + energyGain);
    if (!opts.silent) {
      audio.fanfare();
      const first = leveledUpCats[0];
      const msg = leveledUpCats.length === 1
        ? `🎉 ${first.name} 친밀도 Lv.${first.lv} 달성! 최대 에너지 영구 +${energyGain} (⚡${maxE})`
        : `🎉 고양이 ${leveledUpCats.length}마리 친밀도 레벨업! 최대 에너지 영구 +${energyGain} (⚡${maxE})`;
      showToast(msg);
    }
  }
  return { leveledUpCats, energyGain };
}

// ===== 고양이 자유 이동 · 가구 관찰 · 우다다 달리기 · 애교 AI 컨트롤러 =====
function ensureCatMotion(catId, idx = 0, floorId = 'kitchen') {
  const key = `${floorId}_${catId}`;
  if (!app.catMotion[key]) {
    const spots = FLOOR_SPOTS[floorId] || FLOOR_SPOTS.kitchen;
    const base = spots[idx % spots.length];
    app.catMotion[key] = {
      x: base.left,
      y: base.top,
      tx: base.left,
      ty: base.top,
      facing: idx % 2 === 0 ? 1 : -1,
      state: 'idle',
      until: performance.now() + 900 + idx * 450,
      emote: '',
      hotspot: null,
      phase: 'free' // 'free' | 'heading_spot' | 'at_spot'
    };
  }
  return app.catMotion[key];
}

function pickAvailableHotspot(floorId, catsOnFloor, selfCatId) {
  const spots = ROOM_FURNITURE_HOTSPOTS[floorId] || ROOM_FURNITURE_HOTSPOTS.kitchen;
  if (!spots.length) return null;

  const busyIds = new Set();
  catsOnFloor.forEach((other) => {
    if (other.id === selfCatId) return;
    const om = app.catMotion[`${floorId}_${other.id}`];
    if (om && om.hotspot && om.phase !== 'free') {
      busyIds.add(om.hotspot.id);
    }
  });

  const freeSpots = spots.filter(s => !busyIds.has(s.id));
  const pool = freeSpots.length ? freeSpots : spots;
  return pool[Math.floor(Math.random() * pool.length)];
}

function triggerCatAffection(catId, mode = 'jump', durationMs = 1800) {
  const key = `${app.activeFloor}_${catId}`;
  const m = app.catMotion[key];
  if (!m) return;
  m.phase = 'free';
  m.hotspot = null;
  m.state = mode;
  m.until = performance.now() + durationMs;
  const emoteMap = {
    wink: '😉💕',
    nuzzle: '🐾',
    roll: '🎶',
    jump: '✨'
  };
  m.emote = emoteMap[mode] || '💕';
  syncSingleCatDOM(catId, m);
}

// ===== 주인 활동 내역 실시간 기록 & AI 맞춤 고양이 일기장 생성기 =====
function logUserActivity(kind, text, extra = {}) {
  if (!text) return;
  if (!Array.isArray(app.state.recentActivities)) app.state.recentActivities = [];
  const now = Date.now();
  const prev = app.state.recentActivities[0];
  if (prev && prev.text === text && (now - (prev.at || 0)) < 45000) {
    prev.at = now;
    return;
  }
  app.state.recentActivities.unshift({
    kind,
    text: String(text).slice(0, 120),
    catId: extra.catId || null,
    tag: extra.tag || '',
    at: now,
    dateKey: getTodayKey()
  });
  if (app.state.recentActivities.length > 26) {
    app.state.recentActivities.length = 26;
  }
  // v112: 존 활동 1회당 시즌 포인트 +10 (하루 최대 5회 · 깜짝 이벤트는 별도 적립)
  if (kind === 'zone') addSeasonPoints(app.state, SEASON_POINTS.zoneActivity, 'zoneActivity', { now, maxPerDay: 5 });
}

function buildActivitySnapshotForCat(catId) {
  const cat = CATS.find(c => c.id === catId) || CATS[0];
  const dispName = getCatDisplayName(cat, app.state);
  const lvInfo = getCatLevelInfo(app.state.catExp?.[cat.id] || 0);
  const care = getCatCareStatus(cat.id, app.state);
  const costumeId = app.state.catCostumes?.[cat.id] || 'none';
  const costumeObj = COSTUMES.find(c => c.id === costumeId);
  const costumeName = (!costumeObj || costumeObj.id === 'none') ? '기본 털코트' : costumeObj.name;

  const floorObj = HOUSE_FLOORS.find(f => f.id === cat.floor) || HOUSE_FLOORS[0];
  const eq = getEquippedForFloor(app.state, cat.floor || 'kitchen');
  const decorNames = Object.values(eq || {})
    .map(fid => FURNITURE.find(f => f.id === fid))
    .filter(f => f && !/none|basic|cream|vanilla|mint|box/.test(f.id))
    .map(f => f.name);
  const decorHighlight = decorNames[0] || '';

  const acts = Array.isArray(app.state.recentActivities) ? app.state.recentActivities : [];
  const recentLogs = acts.slice(0, 8).map(a => a.text);
  const lastArcadeAct = acts.find(a => a.kind === 'arcade');

  const hsEntries = Object.entries(app.state.arcadeHighScores || {})
    .filter(([, sc]) => sc > 0)
    .sort((a, b) => b[1] - a[1]);
  let bestArcadeSummary = '';
  if (hsEntries.length > 0) {
    const [gid, sc] = hsEntries[0];
    const g = ARCADE_GAMES.find(item => item.id === gid);
    bestArcadeSummary = `${g ? g.title : gid} ${formatNum(sc)}점`;
  }

  const recipes = (app.state.discoveredRecipes || [])
    .map(rid => getMergeItemMeta(rid))
    .filter(Boolean)
    .sort((a, b) => b.level - a.level);
  const latestRecipe = recipes[0] ? `${recipes[0].name}(Lv.${recipes[0].level})` : '';

  const publicChats = (app.state.catChats && Array.isArray(app.state.catChats[cat.id]))
    ? app.state.catChats[cat.id]
    : [];
  const lastUserMsg = [...publicChats].reverse().find(m => m && m.role === 'user' && m.text);
  const recentChatHint = lastUserMsg ? lastUserMsg.text.slice(0, 48) : '';

  const tags = [];
  if ((app.state.daily?.merges || 0) > 0 || (app.state.daily?.orders || 0) > 0) tags.push('🍲 마법요리');
  if ((app.state.daily?.arcadePlays || 0) > 0 || lastArcadeAct) tags.push('🎮 오락실');
  if (costumeName !== '기본 털코트') tags.push(`🎀 ${costumeName}`);
  if (decorHighlight) tags.push(`🏠 ${decorHighlight}`);
  if ((app.state.daily?.snacks || 0) > 0 || (app.state.daily?.pets || 0) > 0) tags.push('💕 돌봄·간식');
  if (recentChatHint) tags.push('💬 수다');
  if (tags.length === 0) tags.push('🐾 하우스 일상');

  return {
    catName: dispName,
    catLevel: lvInfo.lv,
    careStatus: care.cls === 'great' ? '컨디션 최상' : (care.cls === 'normal' ? '평온함' : '간식 생각나는 중'),
    costumeName,
    floorName: floorObj.shortName || floorObj.name,
    decorSummary: decorNames.length ? decorNames.slice(0, 3).join(', ') : '포근한 다락방 가구',
    decorHighlight,
    todayMerges: app.state.daily?.merges || 0,
    todayOrders: app.state.daily?.orders || 0,
    todayArcadePlays: app.state.daily?.arcadePlays || 0,
    todayPets: app.state.daily?.pets || 0,
    todaySnacks: app.state.daily?.snacks || 0,
    recentLogs,
    lastArcade: lastArcadeAct ? lastArcadeAct.tag || lastArcadeAct.text : bestArcadeSummary,
    bestArcadeSummary,
    latestRecipe,
    recentChatHint,
    tags: tags.slice(0, 4)
  };
}

function buildClientFallbackDiary(cat, dispName, nickname, snap) {
  const parts = [];
  let title = `${dispName}가 몰래 적은 오늘 기록`;
  let mood = '🐾';

  if (snap.costumeName && snap.costumeName !== '기본 털코트') {
    parts.push(`오늘 ${nickname}이 입혀준 '${snap.costumeName}' 차림으로 방을 엎드려 우다다 달렸더니 친구들이 다 부러워했다옹!`);
    title = `'${snap.costumeName}' 뽐낸 하루`;
    mood = '🎀';
  }
  if (snap.lastArcade) {
    parts.push(`오락실에서 '${snap.lastArcade}' 플레이할 때는 나도 옆에서 앞발을 흔들며 열심히 응원했다냥.`);
    mood = '🎮';
  }
  if (snap.todayMerges > 0 || snap.todayOrders > 0) {
    parts.push(`부엌에서 재료를 ${snap.todayMerges}번 합치고 주문 ${snap.todayOrders}건을 척척 배달하는 ${nickname} 모습이 정말 멋졌다옹!`);
    if (mood === '🐾') mood = '🍲';
  }
  if (snap.decorHighlight) {
    parts.push(`우리 방에 놓인 '${snap.decorHighlight}' 옆에서 낮잠도 솔솔 자고 기분이 최고였다냥.`);
  }
  parts.push(`언제나 다정하게 돌봐주는 ${nickname}, 오늘도 수고 많았어! 내가 행운의 윙크 😉💕 보내줄게옹!`);

  return {
    title: title.slice(0, 26),
    mood,
    text: parts.slice(0, 4).join(' '),
    tags: snap.tags,
    mode: 'local-activity'
  };
}

async function generateAiCatDiary(catId, opts = {}) {
  if (app.diaryGeneratingCatId) return;
  const cat = CATS.find(c => c.id === catId);
  if (!cat || !app.state.ownedCats.includes(catId)) return;

  const dispName = getCatDisplayName(cat, app.state);
  const rawNick = app.state.settings.nickname;
  const nickname = (!rawNick || rawNick === '엄마') ? '주인님' : rawNick;
  const snapshot = buildActivitySnapshotForCat(catId);

  if (!app.state.catDiaries) app.state.catDiaries = {};
  if (!Array.isArray(app.state.catDiaries[catId])) app.state.catDiaries[catId] = [];
  const prevTitles = app.state.catDiaries[catId].slice(0, 8).map(d => d.title);

  app.diaryGeneratingCatId = catId;
  if (app.activeTab === 'cats') renderOverlay();

  let entryData = null;
  try {
    const res = await fetch('/api/cat-diary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        catId,
        catName: dispName,
        catBreed: cat.breed,
        nickname,
        snapshot,
        prevTitles
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data.text === 'string' && data.text.trim()) {
        entryData = {
          title: data.title || `${dispName}의 오늘 일기`,
          mood: data.mood || '🐾',
          text: data.text.trim(),
          tags: Array.isArray(data.tags) && data.tags.length ? data.tags : snapshot.tags,
          mode: data.mode || 'ai'
        };
      }
    }
  } catch {
    // 네트워크/오프라인 환경에서는 활동 스냅샷 기반 로컬 일기로 즉시 생성
  }

  if (!entryData) {
    entryData = buildClientFallbackDiary(cat, dispName, nickname, snapshot);
  }

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const newDiary = {
    id: `diary_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    dateKey: getTodayKey(),
    timeLabel: `${now.getMonth() + 1}월 ${now.getDate()}일 ${hh}:${mm}`,
    title: entryData.title,
    mood: entryData.mood,
    text: entryData.text,
    tags: entryData.tags || snapshot.tags,
    mode: entryData.mode
  };

  app.state.catDiaries[catId].unshift(newDiary);
  if (app.state.catDiaries[catId].length > 15) {
    app.state.catDiaries[catId].length = 15;
  }
  app.diaryGeneratingCatId = null;
  saveState(app.state);

  if (!opts.silent) {
    audio.chime();
    showToast(`📖 ${dispName}가 주인님의 활동을 보고 새 일기를 썼어요!`);
  }
  if (app.activeTab === 'cats') renderOverlay();
}

function callNearestCatTo(xPct, yPct) {
  if (app.activeTab !== 'room') return;
  const unlockedFloors = app.state.unlockedFloors || ['kitchen'];
  const catsOnFloor = app.state.ownedCats
    .map(id => CATS.find(c => c.id === id))
    .filter(Boolean)
    .filter(cat => app.activeFloor === 'kitchen'
      ? (cat.floor === 'kitchen' || !unlockedFloors.includes(cat.floor))
      : cat.floor === app.activeFloor);

  if (!catsOnFloor.length) return;
  const clampedX = Math.max(15, Math.min(85, xPct));
  const clampedY = Math.max(73, Math.min(91, yPct));

  let nearest = null;
  let bestDist = Infinity;
  catsOnFloor.forEach((cat, idx) => {
    const m = ensureCatMotion(cat.id, idx, app.activeFloor);
    const d = Math.hypot(m.x - clampedX, m.y - clampedY);
    if (d < bestDist) {
      bestDist = d;
      nearest = { cat, m };
    }
  });

  if (nearest) {
    const { cat, m } = nearest;
    m.phase = 'free';
    m.hotspot = null;
    m.tx = clampedX;
    m.ty = clampedY;
    m.facing = clampedX >= m.x ? 1 : -1;
    m.state = 'run';
    m.emote = '💕';
    m.until = performance.now() + 4500;
    audio.pop();
    spawnParticle('🐾 이리와!', clampedX, clampedY - 4);
    syncSingleCatDOM(cat.id, m);
  }
}

function getCatPoseSrcByMotion(catId, m, isHappy) {
  const baseSrc = getCatImgPath(catId);
  if (!m || !POSE_CAT_IDS.includes(catId)) return baseSrc;

  if (m.state === 'sleep') {
    return getPoseImgPath(catId, 'sleep');
  }
  if (isHappy || m.state === 'wink' || m.state === 'nuzzle' || m.state === 'roll') {
    return getPoseImgPath(catId, 'wink');
  }
  if (m.state === 'run' || m.state === 'jump') {
    return getPoseImgPath(catId, 'run');
  }
  if (m.state === 'walk') {
    const step = Math.floor(performance.now() / 250) % 2 === 1 ? 'walk_b' : 'walk_a';
    return getPoseImgPath(catId, step);
  }
  return baseSrc;
}

function resolveCatActionPoseSrc(catId, m, isHappy) {
  const baseSrc = getCatImgPath(catId);
  if (!m || !POSE_CAT_IDS.includes(catId)) return baseSrc;

  if (m.state === 'sleep') {
    return getPoseImgPath(catId, 'sleep');
  }
  if (isHappy || m.state === 'wink' || m.state === 'nuzzle' || m.state === 'roll') {
    return getPoseImgPath(catId, 'wink');
  }
  if (m.state === 'run' || m.state === 'jump') {
    return getPoseImgPath(catId, 'run');
  }
  if (m.state === 'walk') {
    const step = Math.floor(performance.now() / 240) % 2 === 1 ? 'walk_b' : 'walk_a';
    return getPoseImgPath(catId, step);
  }
  return baseSrc;
}

// v97: 방 안 고양이도 포즈 레이어(5장)를 미리 올려 두고 상태 클래스로만 전환한다.
// (예전에는 걷기 한 걸음마다 img.src를 갈아끼워 매 프레임 재요청·디코드 깜빡임이 있었다)
const roomCatElCache = new Map();
function getRoomCatEl(catId) {
  let el = roomCatElCache.get(catId);
  if (el && el.isConnected) return el;
  el = document.querySelector(`#roomSvg .room-cat-actor[data-cat-id="${catId}"]`);
  if (el) roomCatElCache.set(catId, el);
  return el;
}

function syncSingleCatDOM(catId, m) {
  const el = getRoomCatEl(catId);
  if (!el) return;
  const left = `${m.x.toFixed(2)}%`;
  const top = `${m.y.toFixed(2)}%`;
  if (el.style.left !== left) el.style.left = left;
  if (el.style.top !== top) el.style.top = top;
  const zi = `${Math.round(m.y)}`;
  if (el.style.zIndex !== zi) el.style.zIndex = zi;

  const states = ['state-idle', 'state-walk', 'state-run', 'state-jump', 'state-wink', 'state-nuzzle', 'state-roll', 'state-sleep', 'state-groom', 'state-stretch', 'state-loaf', 'state-knead', 'state-spin', 'state-pounce', 'state-yawn'];
  const targetCls = `state-${m.state}`;
  if (!el.classList.contains(targetCls)) {
    el.classList.remove(...states);
    el.classList.add(targetCls);
  }
  // v130: 실내 고양이도 data-cat-mood 로 catMotion 의 새 액션·조명 곡선을 받는다
  if (el.dataset.catMood !== m.state) el.dataset.catMood = m.state;

  const flipEl = el.querySelector('.room-cat-flip');
  if (flipEl) {
    flipEl.classList.toggle('face-left', m.facing < 0);
  }

  const emoteEl = el.querySelector('.cat-emote-pop');
  const emoteText = m.emote || '';
  if (emoteEl && emoteEl.textContent !== emoteText) {
    emoteEl.textContent = emoteText;
  }
}

// v97: 포즈·배경 이미지를 미리 decode() 해 두어 처음 상태가 바뀔 때도 빈 프레임이 보이지 않게 한다
export function predecodeImages(root) {
  if (!root) return;
  root.querySelectorAll('img.pose-img, img.room-cat-img, img.zone-bg-img, img.zone-mascot-img, img.village-bg-img, img.world-backdrop-img').forEach((img) => {
    const run = () => { if (typeof img.decode === 'function') img.decode().catch(() => {}); };
    if (img.complete) run();
    else img.addEventListener('load', run, { once: true });
  });
}

function syncAllCatsDOM() {
  const unlockedFloors = app.state.unlockedFloors || ['kitchen'];
  const catsOnFloor = app.state.ownedCats
    .map(id => CATS.find(c => c.id === id))
    .filter(Boolean)
    .filter(cat => app.activeFloor === 'kitchen'
      ? (cat.floor === 'kitchen' || !unlockedFloors.includes(cat.floor))
      : cat.floor === app.activeFloor);

  catsOnFloor.forEach((cat, idx) => {
    const m = ensureCatMotion(cat.id, idx, app.activeFloor);
    syncSingleCatDOM(cat.id, m);
  });
}

let lastAnimTs = performance.now();
function runCatMotionLoop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastAnimTs) / 1000));
  lastAnimTs = now;

  if (document.hidden || app.activeTab !== 'room' || app.modal) {
    requestAnimationFrame(runCatMotionLoop);
    return;
  }

  stepWorldCamera(dt);

  const period = getTimePeriod(app.state.settings.timeOverride);
  stepWorldCats(dt, now, app, period);
  stepZoneMascots(dt, now, app, period);
  const unlockedFloors = app.state.unlockedFloors || ['kitchen'];
  const catsOnFloor = app.state.ownedCats
    .map(id => CATS.find(c => c.id === id))
    .filter(Boolean)
    .filter(cat => app.activeFloor === 'kitchen'
      ? (cat.floor === 'kitchen' || !unlockedFloors.includes(cat.floor))
      : cat.floor === app.activeFloor);

  catsOnFloor.forEach((cat, idx) => {
    const m = ensureCatMotion(cat.id, idx, app.activeFloor);
    const isHappy = app.happyCats.has(cat.id);

    if (isHappy) {
      if (m.state !== 'wink' && m.state !== 'jump') {
        m.state = 'jump';
        m.emote = '💕';
      }
      syncSingleCatDOM(cat.id, m);
      return;
    }

    if (m.state === 'walk' || m.state === 'run') {
      const dx = m.tx - m.x;
      const dy = m.ty - m.y;
      const dist = Math.hypot(dx, dy);
      const speed = m.state === 'run' ? 21.5 : 8.6;

      if (dist < 1.1 || now >= m.until) {
        m.x = dist < 1.1 ? m.tx : m.x;
        m.y = dist < 1.1 ? m.ty : m.y;

        if (m.phase === 'heading_spot' && m.hotspot) {
          const spot = m.hotspot;
          m.phase = 'at_spot';
          if (spot.action === 'sleep') {
            m.state = 'sleep';
            m.emote = 'zZ';
          } else if (spot.action === 'cook') {
            m.state = 'nuzzle';
            m.emote = '🍲';
          } else if (spot.action === 'play') {
            m.state = 'wink';
            m.emote = '✨';
          } else {
            m.state = 'nuzzle';
            m.emote = '💕';
          }
          m.until = now + spot.minMs + Math.random() * (spot.maxMs - spot.minMs);
          syncSingleCatDOM(cat.id, m);
          return;
        }

        m.phase = 'free';
        m.hotspot = null;
        const rollPick = Math.random();
        if (rollPick < 0.42) {
          m.state = 'wink';
          m.emote = '😉💕';
        } else if (rollPick < 0.72) {
          m.state = 'nuzzle';
          m.emote = '🐾';
        } else if (rollPick < 0.88) {
          m.state = 'roll';
          m.emote = '🎶';
        } else {
          m.state = 'jump';
          m.emote = '♪';
        }
        m.until = now + 1500 + Math.random() * 900;
      } else {
        m.x += (dx / dist) * speed * dt;
        m.y += (dy / dist) * speed * dt;
        if (Math.abs(dx) > 0.2) m.facing = dx >= 0 ? 1 : -1;
      }
    } else if (now >= m.until) {
      if (m.phase === 'at_spot' && m.hotspot) {
        const doneEmote = m.hotspot.doneEmote || '💕';
        m.phase = 'free';
        m.hotspot = null;
        m.state = 'wink';
        m.emote = doneEmote;
        m.until = now + 1100;
        syncSingleCatDOM(cat.id, m);
        return;
      }

      // v70: 낮잠에서 막 깬 고양이는 한 번 기지개(stretch)나 하품(yawn)을 켜고 일어난다 (v130: 하품 추가)
      if (m.state === 'sleep' && Math.random() < 0.55) {
        m.phase = 'free';
        m.hotspot = null;
        const wakeYawn = Math.random() < 0.45;
        m.state = wakeYawn ? 'yawn' : 'stretch';
        m.emote = '🥱';
        m.until = now + 2500 + Math.random() * 1000;
        syncSingleCatDOM(cat.id, m);
        return;
      }

      const r = Math.random();
      if (r < 0.34) {
        const spot = pickAvailableHotspot(app.activeFloor, catsOnFloor, cat.id);
        if (spot) {
          m.phase = 'heading_spot';
          m.hotspot = spot;
          m.tx = spot.x + (Math.random() - 0.5) * 6;
          m.ty = spot.y + (Math.random() - 0.5) * 4;
          m.facing = m.tx >= m.x ? 1 : -1;
          m.state = 'walk';
          m.emote = spot.doneEmote;
          m.until = now + 5600;
        }
      } else if (period === 'night' && r < 0.50) {
        m.phase = 'free';
        m.hotspot = null;
        m.state = 'sleep';
        m.emote = 'zZ';
        m.until = now + 4200 + Math.random() * 3000;
      } else if (r < 0.62) {
        m.phase = 'free';
        m.hotspot = null;
        m.tx = 15 + Math.random() * 70;
        m.ty = 73 + Math.random() * 17;
        m.facing = m.tx >= m.x ? 1 : -1;
        m.state = 'walk';
        m.emote = '';
        m.until = now + 5200;
      } else if (r < 0.72) {
        m.phase = 'free';
        m.hotspot = null;
        const farX = m.x < 50 ? (58 + Math.random() * 27) : (15 + Math.random() * 27);
        m.tx = farX;
        m.ty = 73 + Math.random() * 17;
        m.facing = m.tx >= m.x ? 1 : -1;
        m.state = 'run';
        m.emote = '💨';
        m.until = now + 3400;
      } else if (r < 0.755) {
        m.phase = 'free';
        m.hotspot = null;
        m.state = 'wink';
        m.emote = '😉';
        m.until = now + 1800 + Math.random() * 900;
      } else if (r < 0.795) {
        m.phase = 'free';
        m.hotspot = null;
        m.state = 'nuzzle';
        m.emote = '💕';
        m.until = now + 1700 + Math.random() * 900;
      } else if (r < 0.83) {
        // v70: 그루밍 — 몸을 살짝 웅크리고 앞발로 톡톡 세수하기
        m.phase = 'free';
        m.hotspot = null;
        m.state = 'groom';
        m.emote = '🐾';
        m.until = now + 2300 + Math.random() * 1100;
      } else if (r < 0.86) {
        // v70: 기지개·하품하기 — 앞으로 몸을 길게 늘였다가 돌아오기
        m.phase = 'free';
        m.hotspot = null;
        m.state = 'stretch';
        m.emote = '🥱';
        m.until = now + 2500 + Math.random() * 1000;
      } else if (r < 0.90) {
        // v130: 꾹꾹이 — 앞발로 폭신폭신 눌러 주기
        m.phase = 'free';
        m.hotspot = null;
        m.state = 'knead';
        m.emote = '💕';
        m.until = now + 2000 + Math.random() * 900;
      } else if (r < 0.93) {
        // v130: 꼬리 잡기 빙글 — 제자리에서 통통 튀며 한 바퀴
        m.phase = 'free';
        m.hotspot = null;
        m.state = 'spin';
        m.emote = '🌀';
        m.until = now + 1500 + Math.random() * 600;
      } else if (r < 0.96) {
        // v130: 나비 쫓기 폴짝 — 웅크렸다가 포물선 점프 후 착지
        m.phase = 'free';
        m.hotspot = null;
        m.state = 'pounce';
        m.emote = '🐾';
        m.until = now + 1500 + Math.random() * 400;
      } else if (r < 0.98) {
        // v70/v130: 살랑 배 보이기·구르기
        m.phase = 'free';
        m.hotspot = null;
        m.state = 'roll';
        m.emote = '🎶';
        m.until = now + 2000 + Math.random() * 800;
      } else if (r < 0.995) {
        // v130: 꾸벅하품 — 천천히 부풀었다 작아지며 Zzz
        m.phase = 'free';
        m.hotspot = null;
        m.state = 'yawn';
        m.emote = 'zZ';
        m.until = now + 2400 + Math.random() * 900;
      } else {
        m.phase = 'free';
        m.hotspot = null;
        m.state = 'idle';
        m.emote = '';
        m.until = now + 1100 + Math.random() * 1200;
      }
    }

    syncSingleCatDOM(cat.id, m);
  });

  requestAnimationFrame(runCatMotionLoop);
}
requestAnimationFrame(runCatMotionLoop);

function updateHeaderOnly() {
  jellyNumEl.textContent = formatNum(app.state.jelly);
  starNumEl.textContent = formatNum(app.state.stars || 0);
  energyNumEl.textContent = `${app.state.energy || 0}`;
  energyNumEl.title = `최대 에너지 ${getMaxEnergy(app.state)}`;
  const rank = getChefRank(app.state);
  rateNumEl.textContent = `Lv.${rank.lv} · +${getIncomePerSec(app.state)}/s`;
  if (headerSoundIcon) {
    headerSoundIcon.innerHTML = app.state.settings.sound ? icon('soundOn') : icon('soundOff');
  }

  const missionCounts = getReadyMissionCounts(app.state);
  if (headerQuestBadge) {
    headerQuestBadge.textContent = missionCounts.totalReady;
    headerQuestBadge.style.display = missionCounts.totalReady > 0 ? 'inline-flex' : 'none';
  }
  // v131: 좌측 퀵 보상·선물 배지 — 받을 보상 개수 / 날씨 손님 선물 가능 점
  const hudDailyBadge = document.getElementById('hudDailyBadge');
  if (hudDailyBadge) {
    hudDailyBadge.textContent = String(missionCounts.totalReady || 0);
    hudDailyBadge.hidden = !(missionCounts.totalReady > 0);
  }
  const hudGiftBadge = document.getElementById('hudGiftBadge');
  if (hudGiftBadge) hudGiftBadge.hidden = !!app.state.weatherGuest?.claimed;

  // 가마솥/게시판 알림 배지는 마을 랜드마크의 has-alert 알약이 대신 표시한다 (v88)
}

// ===== v131: 마을 계절 테마 · 필드 소품 · 하단 원목 요리 선반 · HUD 도우미 =====
function updateVillageThemeHud() {
  const t = getVillageTheme(app.state.settings && app.state.settings.villageTheme);
  document.documentElement.dataset.villageTheme = t.id;
  const lbl = document.getElementById('vhqThemeLbl');
  // v134: 좁은 아이콘 버튼 안에는 3자 이내 짧은 이름만 — 전체 테마 이름은 title·aria-label·토스트·설정 탭에
  if (lbl) lbl.textContent = t.short || t.name;
  const themeBtn = document.querySelector('.vhq-theme');
  if (themeBtn) {
    themeBtn.title = `마을 계절 테마 바꾸기 — ${t.name}`;
    themeBtn.setAttribute('aria-label', `마을 계절 테마 바꾸기 — ${t.name}`);
  }
  const ico = document.getElementById('vhqThemeIco');
  if (ico) {
    const html = nicon(t.icon);
    if (html) { ico.innerHTML = html; ico.dataset.nicon = t.icon; ico.dataset.niconDone = '1'; }
  }
}

function applyVillageTheme(themeId, opts = {}) {
  const id = normalizeVillageTheme(themeId);
  app.state.settings.villageTheme = id;
  safeLocalSet(VILLAGE_THEME_STORAGE_KEY, id);
  updateVillageThemeHud();
  if (opts.save !== false) saveState(app.state);
  if (opts.render !== false) renderWorld();
  return getVillageTheme(id);
}

// v134: 가마솥 랜드마크 위의 작은 '판매할 요리 n접시' 점 배지 — 선반이 비면 조용히 사라진다
function updateDishBadgeDom() {
  const n = (app.state.dishShelf && app.state.dishShelf.items) ? app.state.dishShelf.items.length : 0;
  const badge = document.getElementById('wmDishBadge');
  if (badge) {
    badge.hidden = n <= 0;
    const num = badge.querySelector('.wm-dish-dot-n');
    if (num) num.textContent = String(n);
    const label = `선반에 판매할 요리 ${n}접시`;
    badge.setAttribute('aria-label', label);
    badge.title = label;
  }
  const cnt = document.querySelector('.merge-subtab .mst-count');
  if (cnt) cnt.textContent = String(n);
}

function renderDishShelfDom() {
  // v134: 원목 요리 선반은 마법의 가마솥 모달 안 「요리 선반」 탭으로 이동 — 열려 있으면 그 자리만 갱신
  const slot = document.getElementById('mergeDishShelfSlot');
  if (slot) {
    slot.innerHTML = renderDishShelf(app.state);
    if (typeof iconifyEmojiInDom === 'function') iconifyEmojiInDom(slot);
  }
  updateDishBadgeDom();
}

function updateVillagePropCooldownsDom() {
  if (!worldRoot) return;
  const now = Date.now();
  VILLAGE_PROPS.forEach((p) => {
    const btn = worldRoot.querySelector(`.wm-village-prop[data-prop="${p.id}"]`);
    if (!btn) return;
    const remain = getPropCooldownRemainingMs(app.state, p.id, now);
    const cd = btn.querySelector('.wm-village-prop-cd');
    btn.classList.toggle('is-cooling', remain > 0);
    if (cd) {
      cd.hidden = remain <= 0;
      cd.textContent = remain > 0 ? formatPropCooldown(remain) : '';
    }
  });
}

function renderNav() {
  // v88: 하단 탭바는 마을+4개 존 하나의 그룹. 잠금/다음 존/활성 상태를 동기화한다.
  const next = getNextLockedZone(app.state);
  const focused = app.focusedZoneId || 'village';
  const activeEvent = getActiveZoneEvent(app.state);
  document.querySelectorAll('#bottomNavDock .zone-dock-btn').forEach(btn => {
    const zoneId = btn.dataset.zone;
    const unlocked = isZoneUnlocked(app.state, zoneId);
    const isNext = !!(next && next.id === zoneId);
    btn.classList.toggle('active', app.activeTab === 'room' && focused === zoneId);
    btn.classList.toggle('is-next', isNext);
    btn.classList.toggle('is-far-locked', !unlocked && !isNext);
    btn.disabled = !unlocked && !isNext;
    const lock = btn.querySelector('.zone-tab-lock');
    if (lock) lock.hidden = unlocked;
    const evBadge = btn.querySelector('[data-zone-event-badge]');
    if (evBadge) evBadge.hidden = !(activeEvent && activeEvent.zoneId === zoneId);
  });
}

function renderRewardPills(m) {
  const pills = [];
  if (m.stars > 0) pills.push(`<span class="reward-big star">${nicon('star')} +${formatNum(m.stars)}</span>`);
  if (m.jelly > 0) pills.push(`<span class="reward-big">${nicon('paw')} +${formatNum(m.jelly)}</span>`);
  if (m.energy > 0) pills.push(`<span class="reward-big mint">${nicon('bolt')} +${formatNum(m.energy)}</span>`);
  if (m.hearts > 0) pills.push(`<span class="reward-big pink">${nicon('heart')} +${formatNum(m.hearts)}</span>`);
  if (pills.length === 0) return '';
  return `<div class="reward-pill-row">${pills.join('')}</div>`;
}

async function sendCatChatMessage() {
  if (app.chatSending) return;
  const input = document.getElementById('catChatInput');
  const text = (input?.value || '').trim();
  if (!text) return;

  const catId = app.state.ownedCats.includes(app.chatCatId)
    ? app.chatCatId
    : (app.state.ownedCats[0] || 'mochi');
  const cat = CATS.find(c => c.id === catId) || CATS[0];
  const dispName = getCatDisplayName(cat, app.state);
  const rawNick = app.state.settings.nickname;
  const nickname = (!rawNick || rawNick === '엄마') ? '주인님' : rawNick;

  const isSecret = !!app.chatSecretMode;
  const store = isSecret
    ? app.secretChats
    : (app.state.catChats || (app.state.catChats = {}));
  if (!Array.isArray(store[catId])) store[catId] = [];

  const historySnapshot = store[catId].slice(-12);
  store[catId].push({ role: 'user', text, at: Date.now() });
  if (store[catId].length > 30) {
    store[catId] = store[catId].slice(-30);
  }

  app.chatSending = true;
  audio.pop();
  if (!isSecret) saveState(app.state);
  renderModal();
  scrollCatChatBottom();

  try {
    const res = await fetch('/api/cat-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        catId,
        message: text,
        catName: dispName,
        catPersonality: cat.personality,
        catTag: cat.tag,
        nickname,
        history: historySnapshot
      })
    });
    const data = await res.json();
    const reply = data?.reply || `${nickname}, 이야기 들려줘서 고맙다옹 🐾`;

    store[catId].push({ role: 'cat', text: reply, at: Date.now() });
    const expRes = grantCatExp(catId, 3);
    if (!app.state.catCare) app.state.catCare = {};
    app.state.catCare[catId] = { ...(app.state.catCare[catId] || {}), lastPetAt: Date.now() };
    if (!isSecret) {
      logUserActivity('chat', `${dispName}와 다정한 대화("${text.slice(0, 24)}${text.length > 24 ? '…' : ''}")를 나눔`, { catId });
    }
    if (!expRes.energyGain) audio.chime();
    saveState(app.state);
  } catch (e) {
    store[catId].push({
      role: 'cat',
      text: `${nickname}, 지금 살짝 멍때렸어옹… 그래도 네 이야기 옆에서 다 듣고 있다냥 🐾`,
      at: Date.now()
    });
    if (!isSecret) saveState(app.state);
  } finally {
    app.chatSending = false;
    if (app.modal && app.modal.type === 'cat-chat') {
      renderModal();
      scrollCatChatBottom();
    }
  }
}

function scrollCatChatBottom() {
  setTimeout(() => {
    const box = document.getElementById('catChatMessages');
    if (box) box.scrollTop = box.scrollHeight;
  }, 30);
}

// ===== v130: 공용 스크롤 보존 헬퍼 =====
// 모든 메뉴·모달은 innerHTML 재렌더 시 스크롤 컨테이너가 새로 만들어져 scrollTop 이 0 으로 돌아간다.
// 재렌더 직전에 내부의 모든 스크롤 가능 컨테이너(세로 scrollTop · 가로 scrollLeft) 위치를 키와 함께
// 스냅샷해 두고, 같은 탭/모달 문맥이면 재렌더 직후 즉시 복원한다. (탭 전환·새 화면 열기는 문맥이 달라져 자동으로 맨 위부터)
const SCROLL_ROOT_IGNORE_CLASS_RE = /^(is-|just-|active$|open$|selected$|pop$|show$|delivering|spawning|has-|typing$)/;
function scrollElKey(el, root) {
  if (el.dataset && el.dataset.scrollKey) return 'k:' + el.dataset.scrollKey;
  if (el.id) return '#' + el.id;
  const parts = [];
  let cur = el;
  while (cur && cur !== root && cur.nodeType === 1) {
    let part = cur.tagName.toLowerCase();
    const cls = [...cur.classList].filter((c) => !SCROLL_ROOT_IGNORE_CLASS_RE.test(c)).sort();
    if (cls.length) part += '.' + cls.join('.');
    const parent = cur.parentElement;
    if (parent && parent !== root) {
      let idx = 0, count = 0;
      const key = cls.join('.');
      for (const sib of parent.children) {
        if (sib.tagName !== cur.tagName) continue;
        const sc = [...sib.classList].filter((c) => !SCROLL_ROOT_IGNORE_CLASS_RE.test(c)).sort().join('.');
        if (sc !== key) continue;
        count += 1;
        if (sib === cur) idx = count;
      }
      if (count > 1) part += `:nth(${idx})`;
    }
    parts.unshift(part);
    cur = cur.parentElement;
  }
  return parts.join('>');
}
function captureScrollSnapshot(root) {
  const items = [];
  if (!root || typeof root.querySelectorAll !== 'function') return items;
  const els = [root, ...root.querySelectorAll('*')];
  for (const el of els) {
    if (!el || el.nodeType !== 1) continue;
    const top = el.scrollTop || 0;
    const left = el.scrollLeft || 0;
    if (top > 0.5 || left > 0.5) items.push({ key: scrollElKey(el, root), top, left });
  }
  return items;
}
function restoreScrollSnapshot(root, snap) {
  if (!root || !snap || !snap.length || typeof root.querySelectorAll !== 'function') return 0;
  const map = new Map();
  const els = [root, ...root.querySelectorAll('*')];
  for (const el of els) {
    if (!el || el.nodeType !== 1) continue;
    const k = scrollElKey(el, root);
    if (!map.has(k)) map.set(k, el);
  }
  let restored = 0;
  for (const it of snap) {
    const el = map.get(it.key);
    if (!el) continue;
    if (it.top > 0.5) el.scrollTop = it.top;
    if (it.left > 0.5) el.scrollLeft = it.left;
    restored += 1;
  }
  return restored;
}
function overlayScrollContextKey() {
  return [app.activeTab, app.albumSubTab || '', app.activeWardrobeCat || '', app.activeArcadeId || ''].join('|');
}
function modalScrollContextKey() {
  const m = app.modal;
  if (!m) return '';
  // 탭/화면 전환처럼 문맥 자체가 바뀌는 값만 넣는다 (ASMR 토글·고양이 선택 같은 액션 버튼은 같은 문맥으로 스크롤 유지)
  return [
    m.type, m.zoneId || '', m.catId || '', m.gameId || '', m.itemId || '',
    app.zoneCodexTab || '', app.zoneQuestTab || '',
    (app.photoAlbum && app.photoAlbum.monthFilter) || '', (app.photoAlbum && app.photoAlbum.viewerId) || '',
    app.chatCatId || ''
  ].join('|');
}
let lastOverlayScrollCtx = null;
let lastModalScrollCtx = null;

function renderModal() {
  const prevCtx = lastModalScrollCtx;
  const snap = captureScrollSnapshot(modalRoot);
  renderModalInner();
  // v127: 모달 안에 남은 UI 이모지(히어로·배지·보상 문구 등)를 커스텀 아이콘으로 치환
  iconifyEmojiInDom(modalRoot);
  markScrollablePanels();
  // v130: 같은 모달 문맥이면 실행 전 스크롤 위치를 그대로 유지
  const nextCtx = modalScrollContextKey();
  if (prevCtx !== null && prevCtx !== '' && prevCtx === nextCtx) restoreScrollSnapshot(modalRoot, snap);
  lastModalScrollCtx = nextCtx;
}

function renderModalInner() {
  if (!app.modal) {
    modalRoot.innerHTML = '';
    modalRoot.classList.remove('open');
    return;
  }
  modalRoot.classList.add('open');
  const m = app.modal;
  const rawNick = app.state.settings.nickname;
  const nickname = (!rawNick || rawNick === '엄마') ? '주인님' : rawNick;

  if (m.type === 'cat-chat') {
    const ownedIds = app.state.ownedCats?.length ? app.state.ownedCats : ['mochi'];
    const curId = ownedIds.includes(app.chatCatId) ? app.chatCatId : ownedIds[0];
    const curCat = CATS.find(c => c.id === curId) || CATS[0];
    const curName = getCatDisplayName(curCat, app.state);
    const isSecret = !!app.chatSecretMode;
    const logs = isSecret
      ? (app.secretChats[curId] || [])
      : ((app.state.catChats && app.state.catChats[curId]) || []);

    const greetings = {
      mochi: `안녕 ${nickname}! 오늘 하루 어땠어? 따뜻한 스프 한 그릇처럼 포근하게 다 들어줄게옹 🍲`,
      oreo: `흥, ${nickname} 왔냐옹? 마침 한가하니까 오늘 있었던 일 특별히 들어줄게냥 🎀`,
      kong: `${nickname}!! 기다렸다냥! 오늘 신나는 일이나 답답한 일 있었어? 다 말해봐옹 ⚡`,
      cloud: `어서 와 ${nickname}. 바쁜 하루였지? 잠깐 쉬어가면서 편하게 이야기 들려줘옹 📖`,
      latte: `환영해 ${nickname} ☕ 오늘 마음은 어떤 맛이야? 카페에 앉은 것처럼 편하게 털어놔냥.`,
      snow: `어머 ${nickname}, 오늘도 수고 많았지? 이 우아한 내가 이야기 다 들어줄게옹 ❄️`,
      bori: `${nickname}! 오늘 무슨 흥미진진한 사건이 있었어? 명탐정한테 다 보고해 봐옹 🔍`,
      peach: `${nickname}!! 보고 싶었어옹 💕 오늘 있었던 일 나한테 다 들려줘, 응응?`
    };
    const firstGreeting = isSecret
      ? `🔒 비밀 대화 모드야 ${nickname}! 지금 나누는 이야기는 창을 닫으면 기기에도 남지 않고 사라져옹.`
      : (greetings[curId] || `안녕 ${nickname}! 오늘 하루 어땠어? 편하게 들려줘옹 🐾`);

    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop cat-chat-modal ${isSecret ? 'is-secret' : ''}">
          <div class="chat-modal-head">
            <div class="chat-head-cat">
              <div class="chat-head-avatar">${renderCatSVG(curCat.id, { mood: 'happy', costume: app.state.catCostumes?.[curCat.id] || 'none' })}</div>
              <div class="chat-head-text">
                <strong>${curName}</strong>
                <div class="chat-head-sub">${curCat.personality} · ${curCat.tag}</div>
              </div>
            </div>
            <div class="chat-head-actions">
              <button type="button" class="chat-secret-btn ${isSecret ? 'active' : ''}" data-action="toggle-chat-secret" title="기기에 저장되지 않는 비밀 대화">
                ${isSecret ? '🔒 비밀 ON' : '🔓 비밀'}
              </button>
              ${logs.length > 0 ? `<button type="button" class="chat-clear-btn" data-action="clear-cat-chat" data-cat-id="${curId}" title="대화 비우기">비우기</button>` : ''}
              <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${icon('close')}</button>
            </div>
          </div>

          <div class="chat-cat-selector">
            ${ownedIds.map(id => {
              const c = CATS.find(x => x.id === id);
              if (!c) return '';
              const n = getCatDisplayName(c, app.state);
              return `<button type="button" class="chat-cat-pill ${id === curId ? 'active' : ''}" data-action="select-chat-cat" data-cat-id="${id}">${n}</button>`;
            }).join('')}
          </div>

          <div class="chat-messages" id="catChatMessages">
            ${logs.length === 0
              ? `<div class="chat-bubble cat">${firstGreeting}</div>`
              : logs.map(msg => `<div class="chat-bubble ${msg.role === 'user' ? 'user' : 'cat'}">${String(msg.text).trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</div>`).join('')}
            ${app.chatSending ? `<div class="chat-bubble cat typing">${curName}가 곰곰이 생각하는 중… 🐾</div>` : ''}
          </div>

          <div class="chat-input-row">
            <input type="text" id="catChatInput" class="chat-input" maxlength="1000"
                   placeholder="${isSecret ? '비밀 대화 중 (닫으면 자동 삭제)...' : `${curName}에게 무엇이든 물어보거나 말해봐요...`}"
                   ${app.chatSending ? 'disabled' : ''} />
            <button type="button" class="mini-btn adopt chat-send-btn" data-action="send-cat-chat" ${app.chatSending ? 'disabled' : ''}>보내기</button>
          </div>

          <div class="chat-privacy-note ${isSecret ? 'secret' : ''}">
            ${isSecret
              ? '🔒 비밀 대화: 창을 닫으면 기기에서 즉시 삭제돼요 · 민감한 개인정보 입력 주의'
              : '※ 대화는 기기에만 저장돼요 · 비밀번호·계좌번호 등 민감한 정보는 입력하지 마세요'}
          </div>
        </div>
      </div>
    `;
    scrollCatChatBottom();
    return;
  }

  if (m.type === 'offline') {
    // v113: 오프라인 보상은 자동 지급 + 토스트로 바뀌었다 (모달 미사용 · 구 세이브 호환용 빈 화면)
    modalRoot.innerHTML = '';
  } else if (m.type === 'reward') {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop">
          ${m.badge ? `<div class="modal-top-badge">${m.badge}</div>` : ''}
          <div class="modal-hero">${m.hero || '✦'}</div>
          <h3>${m.title}</h3>
          <p class="modal-desc">${m.desc}</p>
          ${renderRewardPills(m)}
          <button type="button" class="modal-primary-btn" data-action="close-modal">${m.btnText || '확인'}</button>
        </div>
      </div>
    `;
  } else if (m.type === 'arcade-result') {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop">
          ${m.badge ? `<div class="modal-top-badge">${m.badge}</div>` : ''}
          <div class="arcade-grade-badge grade-${m.grade}">${m.grade}</div>
          <div class="arcade-score-big">${formatNum(m.score)}점</div>
          <h3>${m.title}</h3>
          <p class="modal-desc">${m.desc}</p>
          ${renderRewardPills(m)}
          ${renderArcadeRankInfo(m)}
          <div class="modal-btn-row">
            <button type="button" class="mini-btn outline" data-action="exit-arcade">오락실 목록</button>
            <button type="button" class="mini-btn adopt" data-action="restart-arcade">한 판 더!</button>
          </div>
          <button type="button" class="ar-open-from-result" data-action="open-arcade-ranking" data-game-id="${m.gameId}">🏆 TOP 10 랭킹 보기</button>
        </div>
      </div>
    `;
  } else if (m.type === 'arcade-ranking') {
    modalRoot.innerHTML = renderArcadeRankingModal(m, {
      localBest: app.state.arcadeHighScores?.[m.gameId] || 0,
      nicknameUnset: !getRankingNickname(app.state)
    });
  } else if (m.type === 'rename-cat') {
    const cat = CATS.find(c => c.id === m.catId);
    const curName = getCatDisplayName(m.catId, app.state);
    const costume = app.state.catCostumes?.[m.catId] || 'none';
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop">
          <div class="rename-cat-avatar">${renderCatSVG(m.catId, { mood: 'happy', costume })}</div>
          <h3>고양이 이름 변경</h3>
          <p class="modal-desc">기본 이름: ${cat?.name || ''}</p>
          <input type="text" id="renameCatInput" class="rename-input" maxlength="8" value="${curName}" placeholder="새 이름 (최대 8자)" />
          <div class="modal-btn-row">
            <button type="button" class="mini-btn outline" data-action="reset-cat-name" data-cat-id="${m.catId}">기본 이름</button>
            <button type="button" class="mini-btn adopt" data-action="confirm-rename-cat" data-cat-id="${m.catId}">저장하기</button>
          </div>
        </div>
      </div>
    `;
  } else if (m.type === 'restore') {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop">
          <h3>백업 코드로 복원</h3>
          <p class="modal-desc">복사해 둔 <code>NYANG1:...</code> 세이브 코드를 붙여넣어 주세요.</p>
          <textarea id="restoreCodeInput" class="restore-textarea" rows="4" placeholder="NYANG1:..."></textarea>
          <div class="modal-btn-row">
            <button type="button" class="mini-btn outline" data-action="close-modal">취소</button>
            <button type="button" class="mini-btn adopt" data-action="confirm-restore">복원하기</button>
          </div>
        </div>
      </div>
    `;
  } else if (m.type === 'patch') {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop patch-modal">
          <div class="modal-top-badge">새 패치 안내</div>
          <div class="modal-hero">✨</div>
          <h3>새 패치 안내 (${APP_VERSION})</h3>
          <ul class="patch-notes-list">
            ${PATCH_NOTES.map(n => `<li><span class="pn-ico">${n.icon}</span><span class="pn-txt">${escapeHtml(n.text)}</span></li>`).join('')}
          </ul>
          ${(() => {
            const b = app.state.economyRebalanced;
            if (!b || !b.changed) return '';
            return `<div class="patch-migrate-note">💾 이 세이브의 재화를 새 밸런스로 1회 조정했어요<br />
              🐾 ${formatNum(b.jellyBefore)} → <strong>${formatNum(b.jellyAfter)}</strong> · ★ ${formatNum(b.starsBefore)} → <strong>${formatNum(b.starsAfter)}</strong>${b.heartsBefore ? ` · ♥ ${formatNum(b.heartsBefore)} → 호감도` : ''}<br />
              <small>고양이·가구·의상·존·시설 레벨은 그대로 유지돼요.</small></div>`;
          })()}
          <button type="button" class="modal-primary-btn" data-action="close-modal">좋아요, 확인!</button>
        </div>
      </div>
    `;
  } else if (m.type === 'daily-news') {
    if (m.loading || !m.data) {
      modalRoot.innerHTML = `
        <div class="modal-backdrop" data-modal-backdrop="true">
          <div class="modal-card modal-pop news-modal">
            <div class="modal-top-badge">고양이 아침 신문</div>
            <div class="modal-hero">📰</div>
            <h3>모찌의 오늘의 신문</h3>
            <p class="modal-desc">정치·경제·사회·스포츠·연예 오늘의 이슈 5선을 배달하는 중이에요… 🐾</p>
          </div>
        </div>
      `;
    } else {
      const items = Array.isArray(m.data.items) ? m.data.items.slice(0, 5) : [];
      modalRoot.innerHTML = `
        <div class="modal-backdrop" data-modal-backdrop="true">
          <div class="modal-card modal-pop news-modal">
            <div class="news-modal-head">
              <div class="modal-top-badge">고양이 아침 신문</div>
              <div class="news-modal-hero">📰</div>
              <h3>모찌의 오늘의 신문</h3>
              <div class="news-modal-date">${getTodayDisplayLabel()} · 섹션별 오늘의 이슈 ${items.length}선</div>
            </div>
            <div class="news-list">
              ${items.map((it, idx) => {
                const title = escapeHtml(it.title || '');
                const summary = escapeHtml(it.summary || '');
                const source = escapeHtml(it.source || '');
                const section = escapeHtml(it.section || '');
                const rawUrl = String(it.url || '');
                const safeUrl = /^https?:\/\//i.test(rawUrl) ? escapeHtml(rawUrl) : '#';
                const when = formatNewsTime(it.pubDate);
                return `
                  <a class="news-item" href="${safeUrl}" target="_blank" rel="noopener noreferrer">
                    <span class="news-rank">${idx + 1}</span>
                    <span class="news-body">
                      <strong class="news-title">${title}</strong>
                      ${summary && summary !== title ? `<span class="news-summary">${summary}</span>` : ''}
                      <span class="news-meta">${section ? `<span class="news-sec">${section}</span>` : ''}${source}${when ? ` · ${when}` : ''}</span>
                    </span>
                    <span class="news-open" aria-hidden="true">↗</span>
                  </a>`;
              }).join('')}
            </div>
            <div class="news-foot">네이버 뉴스 최신 헤드라인 기준 · 기사를 누르면 원문이 새 창으로 열려요</div>
            <div class="modal-btn-row">
              <button type="button" class="mini-btn outline" data-action="refresh-daily-news">새로고침</button>
              <button type="button" class="modal-primary-btn" data-action="close-modal">확인</button>
            </div>
          </div>
        </div>
      `;
    }
  } else if (m.type === 'nick-onboard') {
    // v114: 첫 실행 1회 닉네임 온보딩 (건너뛰기 가능 · 저장 시 방명록 닉네임 동기화 + 즉시 접속 기록)
    const nickValue = escapeHtml(getVisitNickname(app.state) || '');
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop nick-onboard-modal">
          <div class="modal-top-badge">닉네임 설정</div>
          <div class="modal-hero">🐾</div>
          <h3>고양이들이 뭐라고 불러 줄까요?</h3>
          <p class="modal-desc nick-onboard-desc">
            나중에 설정에서 바꿀 수 있고, 지금 건너뛰어도 괜찮아요.
          </p>
          <input type="text" id="nickOnboardInput" class="text-input nick-onboard-input" maxlength="${VISIT_NICKNAME_MAX_LEN}" value="${nickValue}" placeholder="예: 주인님" autocomplete="nickname" aria-label="닉네임" />
          <div class="nick-onboard-actions">
            <button type="button" class="modal-primary-btn" data-action="save-nick-onboard">이 이름으로 할게요</button>
            <button type="button" class="geo-skip-btn nick-onboard-skip" data-action="skip-nick-onboard">건너뛰기</button>
          </div>
        </div>
      </div>
    `;
  } else if (m.type === 'geo-notice') {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop="true">
        <div class="modal-card modal-pop geo-notice-modal">
          <div class="modal-top-badge">위치 정보 안내</div>
          <div class="modal-hero">📍</div>
          <h3>오늘의 날씨에만 위치를 쓸까요?</h3>
          <p class="modal-desc geo-notice-desc">
            위치 정보는 화면의 오늘의 날씨를 표시하는 데에만 사용돼요.<br />
            (서버에 저장하거나 다른 곳에 쓰지 않아요)
          </p>
          <div class="geo-notice-actions">
            <button type="button" class="modal-primary-btn geo-allow-btn" data-action="geo-notice-allow">위치 허용하기</button>
            <button type="button" class="geo-skip-btn" data-action="geo-notice-skip">괜찮아요 (소사동으로 보기)</button>
          </div>
        </div>
      </div>
    `;
  } else if (m.type === 'limited-shop') {
    modalRoot.innerHTML = renderLimitedShopModal();
  } else if (m.type === 'guestbook') {
    modalRoot.innerHTML = renderGuestbookModal(m);
  } else if (m.type === 'zone-panel') {
    modalRoot.innerHTML = renderZonePanelModal(app.state, m.zoneId);
  } else if (m.type === 'christmas') {
    modalRoot.innerHTML = renderChristmasModal(app.state);
  } else if (m.type === 'zone-activity') {
    modalRoot.innerHTML = renderZoneActivityModal(app.state, m, app.zoneActivity, { now: Date.now(), maxEnergy: getMaxEnergy(app.state) });
  } else if (m.type === 'zone-codex') {
    modalRoot.innerHTML = renderZoneCodexModal(app.state, { tab: app.zoneCodexTab, freshIds: app.zoneCodexFresh }, { now: Date.now() });
  } else if (m.type === 'zone-event') {
    modalRoot.innerHTML = renderZoneEventModal(app.state, m, { now: Date.now(), result: app.zoneEventResult });
  } else if (m.type === 'zone-quest') {
    modalRoot.innerHTML = renderZoneQuestModal(app.state, { zoneId: app.zoneQuestTab }, { now: Date.now(), result: app.zoneQuestResult });
  } else if (m.type === 'photo-card') {
    modalRoot.innerHTML = renderPhotoCardModal({
      frame: app.photoCard.frame,
      memo: app.photoCard.memo,
      dataUrl: app.photoCard.dataUrl,
      canShare: isPhotoShareSupported(),
      floorName: (HOUSE_FLOORS.find(f => f.id === app.activeFloor) || HOUSE_FLOORS[0]).shortName,
      albumCount: app.state.photoAlbumMeta?.totalPhotos || 0,
      saved: !!app.photoCard.saved,
      unlockedFrames: getUnlockedSeasonFrameIds(app.state)
    });
  } else if (m.type === 'photo-album') {
    modalRoot.innerHTML = renderPhotoAlbumModal(app.state, {
      items: app.photoAlbum.items,
      loading: app.photoAlbum.loading,
      error: app.photoAlbum.error,
      monthFilter: app.photoAlbum.monthFilter
    });
  } else if (m.type === 'photo-viewer') {
    const viewerId = app.photoAlbum.viewerId;
    const idx = app.photoAlbum.items.findIndex(x => x.id === viewerId);
    const item = idx >= 0 ? app.photoAlbum.items[idx] : null;
    if (item) {
      modalRoot.innerHTML = renderPhotoViewerModal(app.state, item, {
        confirmDelete: app.photoAlbum.confirmDelete,
        canShare: isPhotoShareSupported(),
        index: idx,
        total: app.photoAlbum.items.length
      });
    } else {
      app.modal = { type: 'photo-album' };
      modalRoot.innerHTML = renderPhotoAlbumModal(app.state, {
        items: app.photoAlbum.items,
        loading: app.photoAlbum.loading,
        error: app.photoAlbum.error,
        monthFilter: app.photoAlbum.monthFilter
      });
    }
  } else if (m.type === 'weather-guide') {
    modalRoot.innerHTML = renderWeatherGuideModal(app.state, { asmrMode: app.asmrMode });
  } else if (m.type === 'facility-upgrade') {
    modalRoot.innerHTML = renderFacilityUpgradeModal(app.state, { justUpgraded: app.facilityJustUpgraded });
    if (m.focusId) {
      const fid = m.focusId;
      delete m.focusId;
      setTimeout(() => {
        const el = document.querySelector(`[data-facility-card="${fid}"]`);
        if (el) el.scrollIntoView({ block: 'center' });
      }, 60);
    }
  } else if (m.type === 'season-pass') {
    const fx = app.seasonPassFx;
    modalRoot.innerHTML = renderSeasonPassModal(app.state, {
      fxTier: (fx && Date.now() - (fx.at || 0) < 1600) ? fx.tier : 0
    });
  }
  // v126: 가로 스크롤 탭(오락실 랭킹 게임 칩 · 존 도감 탭) — 선택된 탭을 가운데로 정렬
  const activeScrollTab = modalRoot.querySelector('.zc-tabs .zc-tab.active, .ar-game-pills .ar-pill.active');
  if (activeScrollTab && typeof activeScrollTab.scrollIntoView === 'function') {
    activeScrollTab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' });
  }
  markScrollablePanels();
}

// v126: 스크롤이 실제로 넘칠 때만 모달 하단 페이드(::after)를 보여 준다 (.is-scrollable)
function markScrollablePanels() {
  const check = (el, bodySel) => {
    if (!el) return;
    let scrollable = el.scrollHeight > el.clientHeight + 2;
    const body = el.querySelector(bodySel);
    if (body) scrollable = scrollable || body.scrollHeight > body.clientHeight + 2;
    el.classList.toggle('is-scrollable', scrollable);
  };
  const sheet = overlayRoot ? overlayRoot.querySelector('.overlay-sheet') : null;
  if (sheet) check(sheet, '.overlay-sheet-body');
  if (modalRoot) {
    modalRoot.querySelectorAll('.modal-card').forEach(card => check(card, '.zc-body, .za-body, .zeum-body, .zqm-body, .ar-body, .fu-scroll, .pa-body, .zone-panel-body, .news-list'));
  }
}

// ===== v77 방 스냅샷 · 포토카드 저장 =====
function loadPhotoCardPrefs() {
  const savedFrame = safeLocalGet(PHOTO_FRAME_KEY);
  const savedMemo = safeLocalGet(PHOTO_MEMO_KEY);
  const frameDef = PHOTO_CARD_FRAMES.find(f => f.id === savedFrame);
  // v112: 시즌 한정 프레임은 시즌 패스 보상으로 해금했을 때만 유지
  const frameAllowed = !!frameDef && (!frameDef.season || isSeasonFrameUnlocked(app.state, frameDef.id));
  app.photoCard.frame = frameAllowed ? savedFrame : 'parchment';
  app.photoCard.memo = String(savedMemo || '').slice(0, PHOTO_CARD_MEMO_MAX);
}

function setPhotoCardLoadingUi(loading, failed = false) {
  const img = document.getElementById('photoCardPreview');
  const overlay = document.getElementById('photoPreviewLoading');
  if (!img || !overlay) return;
  if (loading) {
    if (!app.photoCard.dataUrl) {
      img.hidden = true;
      overlay.hidden = false;
    }
    return;
  }
  if (failed) {
    overlay.hidden = false;
    overlay.classList.add('is-error');
    overlay.innerHTML = '<span class="ppl-ico">😿</span><span>포토카드를 그리지 못했어요. 잠시 후 다시 열어 주세요.</span>';
    return;
  }
  overlay.hidden = true;
  overlay.classList.remove('is-error');
  if (img.getAttribute('src') !== app.photoCard.dataUrl) img.src = app.photoCard.dataUrl;
  img.hidden = false;
  img.dataset.ready = '1';
  img.dataset.frame = app.photoCard.frame;
  img.dataset.photoMeta = JSON.stringify(app.photoCard.meta || {});
}

let photoCardRefreshTimer = null;
function schedulePhotoCardRefresh(delay = 160) {
  clearTimeout(photoCardRefreshTimer);
  photoCardRefreshTimer = setTimeout(() => { refreshPhotoCard(); }, delay);
}

async function refreshPhotoCard() {
  if (!app.modal || app.modal.type !== 'photo-card') return;
  clearTimeout(photoCardRefreshTimer);
  const seq = ++app.photoCard.seq;
  app.photoCard.loading = true;
  setPhotoCardLoadingUi(true);
  try {
    const res = await renderRoomPhotoCard(app.state, app.activeFloor, {
      frame: app.photoCard.frame,
      memo: app.photoCard.memo
    });
    if (seq !== app.photoCard.seq) return;
    if (!app.modal || app.modal.type !== 'photo-card') return;
    app.photoCard.dataUrl = res.dataUrl;
    app.photoCard.fileName = res.meta.fileName;
    app.photoCard.meta = res.meta;
    app.photoCard.canvas = res.canvas;
    app.photoCard.saved = false;
    app.photoCard.loading = false;
    app.photoCard.error = '';
    setPhotoCardLoadingUi(false);
  } catch (err) {
    if (seq !== app.photoCard.seq) return;
    app.photoCard.loading = false;
    app.photoCard.error = String((err && err.message) || err);
    setPhotoCardLoadingUi(false, true);
  }
}

function downloadPhotoCardPng() {
  if (!app.photoCard.dataUrl) return false;
  const fileName = app.photoCard.fileName || getPhotoCardFileName(app.activeFloor);
  const a = document.createElement('a');
  a.href = app.photoCard.dataUrl;
  a.download = fileName;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}

async function sharePhotoCard() {
  if (!app.photoCard.dataUrl) return;
  try {
    const blob = await (await fetch(app.photoCard.dataUrl)).blob();
    const fileName = app.photoCard.fileName || getPhotoCardFileName(app.activeFloor);
    const file = new File([blob], fileName, { type: 'image/png' });
    const title = '냥이네 쉐어하우스 포토카드';
    const text = app.photoCard.memo || '오늘의 아늑한 방 스냅샷';
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title, text });
      audio.pop();
    } else if (typeof navigator.share === 'function') {
      await navigator.share({ title, text });
      audio.pop();
    }
  } catch (err) {
    if (!err || err.name !== 'AbortError') {
      showToast('공유를 완료하지 못했어요. PNG 저장을 이용해 주세요.');
    }
  }
}

// ===== v111 포토카드 사진첩(앨범) · 오늘의 사진 추억 보상 =====
function makeScaledJpegDataUrl(sourceCanvas, maxSide, quality) {
  const sw = sourceCanvas.width || 1;
  const sh = sourceCanvas.height || 1;
  const sc = Math.min(1, maxSide / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * sc));
  const h = Math.max(1, Math.round(sh * sc));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFBF3';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sourceCanvas, 0, 0, w, h);
  return c.toDataURL('image/jpeg', quality);
}

function loadDataUrlImage(src) {
  return new Promise((resolve) => {
    if (!src || typeof Image === 'undefined') { resolve(null); return; }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function openPhotoAlbum() {
  const seq = ++app.photoAlbum.seq;
  app.photoAlbum.loading = true;
  app.photoAlbum.error = '';
  app.photoAlbum.viewerId = '';
  app.photoAlbum.confirmDelete = false;
  app.modal = { type: 'photo-album' };
  renderModal();
  try {
    const items = await photoAlbumList();
    if (seq !== app.photoAlbum.seq) return;
    app.photoAlbum.items = items;
    app.photoAlbum.loading = false;
    app.photoAlbum.error = '';
    // 사진 수를 state.photoAlbumMeta.totalPhotos 와 동기화 (기기 저장소 기준)
    if (!app.state.photoAlbumMeta) app.state.photoAlbumMeta = { version: 1, totalPhotos: 0, lastRewardDateKey: '', rewardCount: 0 };
    if (app.state.photoAlbumMeta.totalPhotos !== items.length) {
      app.state.photoAlbumMeta.totalPhotos = items.length;
      saveState(app.state);
    }
    if (app.photoAlbum.monthFilter !== 'all' && !items.some(it => it.monthKey === app.photoAlbum.monthFilter)) {
      app.photoAlbum.monthFilter = 'all';
    }
    if (app.modal && app.modal.type === 'photo-album') renderModal();
  } catch (err) {
    if (seq !== app.photoAlbum.seq) return;
    app.photoAlbum.loading = false;
    app.photoAlbum.error = '사진첩 저장소를 열지 못했어요. 잠시 후 다시 시도해 주세요.';
    if (app.modal && app.modal.type === 'photo-album') renderModal();
  }
}

let photoAlbumSaving = false;
async function saveCurrentPhotoToAlbum() {
  if (photoAlbumSaving || app.photoCard.saved) return;
  if (!app.photoCard.canvas || !app.photoCard.dataUrl || app.photoCard.loading) {
    showToast('포토카드를 그리는 중이에요. 잠시 후 다시 눌러 주세요.');
    return;
  }
  photoAlbumSaving = true;
  try {
    const canvas = app.photoCard.canvas;
    const meta = app.photoCard.meta || {};
    const now = Date.now();
    const dateKey = getPhotoDateKey(now);
    const bonus = getCurrentWeatherBonus();
    const thumb = makeScaledJpegDataUrl(canvas, PHOTO_THUMB_MAX_SIDE, PHOTO_THUMB_QUALITY);
    const full = makeScaledJpegDataUrl(canvas, 1350, PHOTO_FULL_QUALITY);
    const record = buildPhotoAlbumRecord({
      createdAt: now,
      dateKey,
      floorId: app.activeFloor,
      floorName: meta.floorShortName || meta.floorName || '',
      frame: app.photoCard.frame,
      memo: app.photoCard.memo,
      catIds: Array.isArray(meta.catIds) ? meta.catIds : [],
      weatherKey: bonus.key,
      weatherIcon: bonus.icon,
      weatherLabel: `${bonus.icon} ${bonus.name}`,
      thumb,
      full
    });
    const res = await photoAlbumAdd(record, { max: PHOTO_ALBUM_MAX_PHOTOS });
    const total = res.total;
    app.photoCard.saved = true;
    if (!app.state.photoAlbumMeta) app.state.photoAlbumMeta = { version: 1, totalPhotos: 0, lastRewardDateKey: '', rewardCount: 0 };
    app.state.photoAlbumMeta.totalPhotos = total;
    const reward = claimDailyPhotoMemoryReward(app.state, { dateKey, catIds: record.catIds, now });
    app.state.photoAlbumMeta.totalPhotos = total;
    // v112: 오늘의 사진 추억 완성 → 시즌 포인트 +25
    const seasonPhoto = syncSeasonPassFromState(app.state, now);
    saveState(app.state);
    logUserActivity('photo', reward.ok
      ? `포토카드 사진첩에 저장 · 오늘의 추억 완성! (★${reward.stars} · 🐾${formatNum(reward.jelly)})`
      : `포토카드 사진첩에 저장 (총 ${total}장)`);
    if (reward.ok) {
      audio.fanfare();
      const catTxt = reward.catIds.length
        ? ` 함께 찍힌 냥이 ${reward.catIds.length}마리 호감도 +${reward.affection}${reward.leveledUp.length ? ' · 호감도 레벨업!' : ''}`
        : '';
      openRewardModal({
        hero: '📷',
        badge: '오늘의 사진 추억',
        title: '오늘의 추억 완성!',
        desc: `사진첩에 오늘의 첫 추억을 차곡차곡 넣었어요.${catTxt}${seasonGainSuffix(seasonPhoto)}`,
        stars: reward.stars,
        jelly: reward.jelly,
        btnText: '사진첩 보기',
        thenOpen: 'photo-album'
      });
      render();
    } else {
      audio.chime();
      showToast(`📖 사진첩에 저장했어요! (총 ${total}장)`);
      renderModal();
    }
  } catch (err) {
    console.warn('사진첩 저장 실패:', err);
    audio.miss();
    showToast('사진첩에 저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
  } finally {
    photoAlbumSaving = false;
  }
}

async function downloadPhotoAlbumItem(item) {
  const src = item && (item.full || item.thumb);
  if (!src) return false;
  const img = await loadDataUrlImage(src);
  if (!img) return false;
  const c = document.createElement('canvas');
  c.width = item.width || 1080;
  c.height = item.height || 1350;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFBF3';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = `nyang-photo-${item.floorId || 'room'}-${item.dateKey || 'album'}-${String(item.id).slice(-4)}.png`;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}

async function sharePhotoAlbumItem(item) {
  const src = item && (item.full || item.thumb);
  if (!src) return;
  try {
    const blob = await (await fetch(src)).blob();
    const file = new File([blob], `nyang-photo-${item.dateKey || 'album'}.png`, { type: 'image/png' });
    const title = '냥이네 쉐어하우스 추억 포토카드';
    const text = item.memo || '오늘의 아늑한 방 스냅샷';
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title, text });
      audio.pop();
    } else if (typeof navigator.share === 'function') {
      await navigator.share({ title, text });
      audio.pop();
    } else {
      showToast('이 브라우저에서는 공유를 쓸 수 없어요. PNG 다시 저장을 이용해 주세요.');
    }
  } catch (err) {
    if (!err || err.name !== 'AbortError') {
      showToast('공유를 완료하지 못했어요. PNG 다시 저장을 이용해 주세요.');
    }
  }
}

async function deletePhotoAlbumItem(id) {
  if (!id) return;
  try {
    await photoAlbumRemove(id);
    app.photoAlbum.items = app.photoAlbum.items.filter(x => x.id !== id);
    if (!app.state.photoAlbumMeta) app.state.photoAlbumMeta = { version: 1, totalPhotos: 0, lastRewardDateKey: '', rewardCount: 0 };
    app.state.photoAlbumMeta.totalPhotos = app.photoAlbum.items.length;
    saveState(app.state);
    app.photoAlbum.viewerId = '';
    app.photoAlbum.confirmDelete = false;
    if (app.photoAlbum.monthFilter !== 'all' && !app.photoAlbum.items.some(x => x.monthKey === app.photoAlbum.monthFilter)) {
      app.photoAlbum.monthFilter = 'all';
    }
    app.modal = { type: 'photo-album' };
    audio.pop();
    showToast('🗑️ 추억 사진을 삭제했어요.');
    renderModal();
  } catch (err) {
    console.warn('사진첩 삭제 실패:', err);
    showToast('사진을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
}

// ===== v74 오늘의 한정 상점 (한국 시간 자정 일일 로테이션 · -15% · 오늘 1회 구매) =====
function renderLimitedShopModal() {
  const dateKey = getKstDateKey();
  const offers = getDailyLimitedOffers(dateKey);
  const countdown = formatHms(getMsUntilKstMidnight());

  const cardsHtml = offers.map(offer => {
    const item = offer.item;
    const isFurniture = offer.kind === 'furniture';
    const owned = isFurniture
      ? app.state.ownedFurniture.includes(item.id)
      : getCostumeInventoryInfo(item.id, app.state).owned > 0;
    const boughtToday = isLimitedBoughtToday(app.state, item.id, dateKey);
    const affordable = canAffordItem(offer, app.state);
    const oldPrice = formatPriceLabel(item);
    const newPrice = formatPriceLabel(offer);
    const subText = isFurniture
      ? (item.jellyPerSec > 0 ? `배치 시 +${(item.jellyPerSec * 0.65).toFixed(1)}/s` : '기본 테마')
      : (item.bonusPct > 0 ? `수익 보너스 +${item.bonusPct}%` : '기본 모습');

    let stateHtml = '';
    if (owned) {
      stateHtml = `<button type="button" class="ls-buy-btn done" disabled>보유 완료</button>`;
    } else if (boughtToday) {
      stateHtml = `<button type="button" class="ls-buy-btn done" disabled>오늘 구매 완료</button>`;
    } else {
      stateHtml = `<button type="button" class="ls-buy-btn ${affordable ? '' : 'disabled'}"
              data-action="buy-limited" data-kind="${offer.kind}" data-item-id="${item.id}">${newPrice}</button>`;
    }

    return `
      <div class="ls-card ${owned ? 'is-owned' : ''} ${item.isHidden ? 'is-legendary' : ''}" data-kind="${offer.kind}" data-item-id="${item.id}">
        <div class="ls-thumb-wrap">
          <div class="ls-thumb">${isFurniture ? renderFurniturePixelBadge(item) : renderCostumePixelBadge(item)}</div>
          <span class="ls-discount-badge">-${offer.discountPct}%</span>
          ${rarityBadgeHtml(item.rarity)}
        </div>
        <div class="ls-name">${item.name}</div>
        <div class="ls-sub"><span class="ls-kind">${isFurniture ? '방 가구' : '고양이 의상'}</span> ${subText}</div>
        <div class="ls-prices">
          <span class="ls-price-old">${oldPrice}</span>
          <span class="ls-price-new">${newPrice}</span>
        </div>
        <div class="ls-once-tag">오늘 1회 구매</div>
        ${stateHtml}
      </div>
    `;
  }).join('');

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card modal-pop limited-shop-modal">
        <div class="ls-head">
          <div class="modal-top-badge">✨ 오늘의 한정 상점</div>
          <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${icon('close')}</button>
        </div>
        <h3>오늘만 이 가격, -15%</h3>
        <div class="ls-countdown-row">
          <span>한국 시간 자정에 새로 열려요 · 남은 시간</span>
          <strong class="ls-countdown" id="limitedCountdown">${countdown}</strong>
        </div>
        <div class="ls-grid">${cardsHtml}</div>
        <div class="ls-foot-note">레어 · 에픽 · 전설 아이템이 매일 4종씩 새로 골라져요 · 오늘 1회 구매</div>
      </div>
    </div>
  `;
}

function updateLimitedShopCountdown() {
  if (!app.modal || app.modal.type !== 'limited-shop') return;
  const el = document.getElementById('limitedCountdown');
  const msLeft = getMsUntilKstMidnight();
  if (el) el.textContent = formatHms(msLeft);
  // 자정을 넘기면 새 날짜의 4종으로 다시 그린다
  if (msLeft <= 1000) renderModal();
}

// 미션 게시판(오늘의 할 일 탭)을 다시 그리되 스크롤 위치는 그대로 유지
function rerenderAlbumKeepScroll() {
  if (app.activeTab !== 'album') return;
  const body = document.getElementById('overlayScrollBody');
  const top = body ? body.scrollTop : 0;
  renderOverlay();
  const next = document.getElementById('overlayScrollBody');
  if (next) next.scrollTop = top;
}

// 보드 보상 수령 뒤: 헤더·하단 배지 + 미션 게시판(또는 보드 모달) 즉시 갱신
function refreshAfterBoardClaim() {
  updateHeaderOnly();
  rerenderAlbumKeepScroll();
}

// ===== v113: 오늘의 히든 전설 상자 수령 (받을 것 모두 받기 · 개별 열기 공용) =====
function claimDailyHiddenBox(opts = {}) {
  const hp = getDailyHiddenProgress(app.state);
  if (!hp.ready) return null;
  app.state.daily.hiddenClaimed = true;
  if (!Array.isArray(app.state.unlockedHiddenItems)) app.state.unlockedHiddenItems = [];
  if (!app.state.costumeCounts) app.state.costumeCounts = {};
  const nextHidden = HIDDEN_REWARD_POOL.find(h => !app.state.unlockedHiddenItems.includes(h.id));
  let out = null;
  if (nextHidden) {
    app.state.unlockedHiddenItems.push(nextHidden.id);
    if (nextHidden.kind === 'costume') {
      if (!app.state.ownedCostumes.includes(nextHidden.id)) app.state.ownedCostumes.push(nextHidden.id);
      app.state.costumeCounts[nextHidden.id] = (app.state.costumeCounts[nextHidden.id] || 0) + 1;
    } else {
      if (!app.state.ownedFurniture.includes(nextHidden.id)) app.state.ownedFurniture.push(nextHidden.id);
    }
    const stars = Math.round(HIDDEN_BOX_REWARD.stars * getStarGainMultiplier(app.state));
    app.state.stars += stars;
    app.state.jelly += HIDDEN_BOX_REWARD.jelly;
    absorbHearts(app.state, 20); // v113: 하트 20 → 호감도 XP
    app.state.stats.totalJellyEarned += HIDDEN_BOX_REWARD.jelly;
    out = {
      hero: nextHidden.icon, item: nextHidden,
      badge: `히든 전설 획득 (${app.state.unlockedHiddenItems.length}/${HIDDEN_REWARD_POOL.length})`,
      title: nextHidden.name,
      desc: `[${nextHidden.sub}] 아이템이 보관함에 추가되었어요!`,
      stars, jelly: HIDDEN_BOX_REWARD.jelly, energy: 0, hearts: 20
    };
  } else {
    const hiddenCostumePool = HIDDEN_REWARD_POOL.filter(h => h.kind === 'costume');
    const bonusItem = hiddenCostumePool[Math.floor(Math.random() * hiddenCostumePool.length)];
    app.state.costumeCounts[bonusItem.id] = (app.state.costumeCounts[bonusItem.id] || 1) + 1;
    const stars = Math.round(10 * getStarGainMultiplier(app.state));
    const jelly = 400;
    app.state.stars += stars;
    app.state.jelly += jelly;
    app.state.energy = Math.min(getMaxEnergy(app.state) + 30, app.state.energy + 30);
    absorbHearts(app.state, 35);
    app.state.stats.totalJellyEarned += jelly;
    out = {
      hero: bonusItem.icon, item: bonusItem,
      badge: `히든 코스튬 +1 추가 획득 (보유 ×${app.state.costumeCounts[bonusItem.id]})`,
      title: `${bonusItem.name} ×1 추가!`,
      desc: `이제 여러 고양이에게 '${bonusItem.name}'을(를) 동시에 입혀줄 수 있어요!`,
      stars, jelly, energy: 30, hearts: 35
    };
  }
  saveState(app.state);
  if (!opts.silent) {
    openRewardModal({ ...out, btnText: '확인' });
  }
  return out;
}

// ===== v112: ✨ 시즌 패스 적립 도우미 =====
function seasonAward(source, amount = null, opts = {}) {
  const pts = amount != null ? amount : (SEASON_POINTS[source] || 0);
  return addSeasonPoints(app.state, pts, source, { now: Date.now(), ...opts });
}

function seasonSyncPoints(now = Date.now()) {
  return syncSeasonPassFromState(app.state, now);
}

// 토스트/모달 문구에 붙일 " · ✨ 시즌 +Npt" (적립이 없으면 빈 문자열)
function seasonGainSuffix(res) {
  return res && res.ok && res.added > 0 ? ` · ✨ 시즌 +${res.added}pt` : '';
}

function updateDailyBoardCountdown() {
  const el = document.getElementById('dailyBoardCountdown');
  if (!el) return;
  const msLeft = getMsUntilKstMidnight();
  el.textContent = formatHms(msLeft);
  // 자정을 넘기면 새 날짜의 출석·퀘스트로 다시 그린다
  if (msLeft <= 1000) {
    ensureDailyBoardState(app.state);
    updateHeaderOnly();
    rerenderAlbumKeepScroll();
  }
}

// ===== v60 마을 방명록 (GitHub Issues Comments API) =====
function loadGuestbookPrefs() {
  const gb = app.guestbook;
  if (gb.prefsLoaded) return;
  gb.prefsLoaded = true;
  // v113: 닉네임 통일 기반 — 방명록 닉네임이 없으면 state.settings.nickname 을 그대로 쓴다
  gb.nickname = readGuestbookNickname(app.state);
  const savedCat = safeLocalGet(GUESTBOOK_CAT_KEY) || '';
  gb.catId = CATS.some(c => c.id === savedCat) ? savedCat : '';
}

function formatGuestbookTime(iso) {
  const t = Date.parse(iso || '');
  if (!Number.isFinite(t)) return '';
  const diff = Math.max(0, Date.now() - t);
  const min = Math.floor(diff / 60000);
  if (min < 1) return '방금 전';
  if (min < 60) return `${min}분 전`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}시간 전`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}일 전`;
  try {
    const d = new Date(t);
    const parts = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(d);
    const get = (type) => (parts.find(p => p.type === type) || {}).value || '';
    const nowParts = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric' }).formatToParts(new Date());
    const nowYear = (nowParts.find(p => p.type === 'year') || {}).value || '';
    const y = get('year');
    return y === nowYear ? `${get('month')}월 ${get('day')}일` : `${y}.${get('month')}.${get('day')}`;
  } catch {
    return new Date(t).toLocaleDateString('ko-KR');
  }
}

function renderGuestbookModal() {
  const gb = app.guestbook;
  const entries = Array.isArray(gb.entries) ? gb.entries : [];
  const writable = gb.writable !== false;
  const nickname = gb.nickname || '';
  const message = gb.message || '';
  const selectedCat = CATS.some(c => c.id === gb.catId) ? gb.catId : '';

  let entriesHtml = '';
  if (gb.loading && entries.length === 0) {
    entriesHtml = `<div class="gb-status">💌 방명록을 가져오는 중이에요…</div>`;
  } else if (gb.error && entries.length === 0) {
    entriesHtml = `<div class="gb-status">${escapeHtml(gb.error)}</div>`;
  } else if (entries.length === 0) {
    entriesHtml = `<div class="gb-status">아직 남긴 방명록이 없어요.<br />첫 번째 한 줄을 남겨 보세요! 🐾</div>`;
  } else {
    entriesHtml = entries.map(e => {
      const cat = CATS.find(c => c.id === e.catId);
      const avatar = cat
        ? `<div class="gb-avatar">${renderCatSVG(cat.id, { mood: 'happy', costume: 'none' })}</div>`
        : `<div class="gb-avatar" aria-hidden="true">🐾</div>`;
      return `
        <div class="gb-entry">
          ${avatar}
          <div class="gb-entry-body">
            <div class="gb-entry-head">
              <span class="gb-nick">${escapeHtml(e.nickname || '익명 집사')}</span>
              <span class="gb-time">${escapeHtml(formatGuestbookTime(e.createdAt))}</span>
            </div>
            <div class="gb-msg">${escapeHtml(e.message || '')}</div>
          </div>
        </div>`;
    }).join('');
  }

  const noticeHtml = writable ? '' : `
    <div class="gb-notice">
      🔒 지금은 읽기 전용이에요. 새 글을 남기려면 관리자가 Vercel 프로젝트의 환경 변수에
      <code>GITHUB_TOKEN</code>을 연결해야 해요. (기존 방명록은 그대로 볼 수 있어요)
    </div>`;

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card modal-pop guestbook-modal">
        <div class="gb-hero">
          <button type="button" class="gb-close-btn" data-action="close-modal" aria-label="닫기">${icon('close')}</button>
          <div class="gb-hero-title">💌 마을 방명록</div>
          <div class="gb-hero-sub">냥이네 마을을 다녀간 이웃들의 한마디</div>
        </div>
        <div class="gb-body">
          <div class="gb-list" id="guestbookList">
            ${entriesHtml}
          </div>
          <div class="gb-compose ${writable ? '' : 'is-locked'}">
            ${noticeHtml}
            <div class="gb-compose-top">
              <input type="text" id="guestbookNick" class="gb-nick-input" maxlength="12"
                     placeholder="닉네임 (최대 12자)" value="${escapeHtml(nickname)}" ${writable ? '' : 'disabled'} />
            </div>
            <div class="gb-cats" role="group" aria-label="고양이 아이콘 선택">
              <span class="gb-cats-label">아이콘</span>
              ${CATS.map(c => `
                <button type="button" class="gb-cat-btn ${selectedCat === c.id ? 'active' : ''}"
                        data-action="select-guestbook-cat" data-cat-id="${c.id}" title="${escapeHtml(c.name)}"
                        ${writable ? '' : 'disabled'} aria-label="${escapeHtml(c.name)} 아이콘 선택">
                  ${renderCatSVG(c.id, { mood: 'happy', costume: 'none' })}
                </button>`).join('')}
            </div>
            <textarea id="guestbookMessage" class="gb-msg-input" maxlength="200" rows="2"
                      placeholder="따뜻한 한 줄 남겨 주세요 (2~200자)" ${writable ? '' : 'disabled'}>${escapeHtml(message)}</textarea>
            <div class="gb-compose-foot">
              <span class="gb-count" id="guestbookCount">${message.length}/200</span>
              <button type="button" class="gb-refresh-btn" data-action="refresh-guestbook">새로고침</button>
              <button type="button" class="gb-submit-btn" data-action="submit-guestbook" ${(!writable || gb.submitting) ? 'disabled' : ''}>
                ${gb.submitting ? '남기는 중…' : '남기기'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function openGuestbookModal({ forceRefresh = false } = {}) {
  const gb = app.guestbook;
  loadGuestbookPrefs();
  if (!app.modal || app.modal.type !== 'guestbook') {
    gb.error = '';
  }
  app.modal = { type: 'guestbook' };

  const needFetch = forceRefresh || !gb.loaded;
  if (needFetch) {
    gb.loading = true;
    gb.error = '';
    renderModal();
    try {
      const res = await fetch('/api/guestbook', { headers: { Accept: 'application/json' } });
      let data = null;
      try { data = await res.json(); } catch { data = null; }
      if (data && typeof data === 'object') {
        gb.entries = Array.isArray(data.entries) ? data.entries : [];
        if (typeof data.writable === 'boolean') gb.writable = data.writable;
        if (data.ok === false) gb.error = data.message || '방명록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
        gb.loaded = data.ok !== false || gb.entries.length > 0;
      } else {
        gb.error = `방명록을 불러오지 못했어요. (HTTP ${res.status})`;
      }
    } catch {
      gb.error = '방명록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.';
    } finally {
      gb.loading = false;
      if (app.modal && app.modal.type === 'guestbook') renderModal();
    }
  } else {
    renderModal();
  }
}

async function submitGuestbookEntry() {
  const gb = app.guestbook;
  if (gb.submitting) return;
  if (gb.writable === false) {
    showToast('지금은 읽기 전용이에요. GITHUB_TOKEN 설정이 필요해요.');
    return;
  }
  const nickEl = document.getElementById('guestbookNick');
  const msgEl = document.getElementById('guestbookMessage');
  if (nickEl) gb.nickname = String(nickEl.value || '').trim().slice(0, 12);
  if (msgEl) gb.message = String(msgEl.value || '').trim();
  const nickname = gb.nickname || '';
  const message = gb.message || '';

  if (message.length < 2) {
    showToast('방명록 메시지를 2자 이상 적어 주세요.');
    return;
  }
  if (message.length > 200) {
    showToast('방명록 메시지는 200자까지 남길 수 있어요.');
    return;
  }

  gb.submitting = true;
  renderModal();
  try {
    const res = await fetch('/api/guestbook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ nickname, catId: gb.catId || null, message })
    });
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    gb.submitting = false;
    if (res.ok && data && data.ok) {
      if (data.entry) {
        gb.entries = [data.entry, ...gb.entries.filter(e => String(e.id) !== String(data.entry.id))].slice(0, 50);
        gb.loaded = true;
      }
      gb.message = '';
      if (nickname) safeLocalSet(GUESTBOOK_NICK_KEY, nickname);
      if (gb.catId) safeLocalSet(GUESTBOOK_CAT_KEY, gb.catId);
      audio.fanfare();
      showToast('💌 방명록에 한 줄 남겼어요!');
      if (app.modal && app.modal.type === 'guestbook') renderModal();
      const listEl = document.getElementById('guestbookList');
      if (listEl) listEl.scrollTop = 0;
    } else {
      if (data && data.code === 'token_not_configured') {
        gb.writable = false;
      }
      showToast((data && data.message) || '남기지 못했어요. 잠시 후 다시 시도해 주세요.');
      if (app.modal && app.modal.type === 'guestbook') renderModal();
    }
  } catch {
    gb.submitting = false;
    showToast('방명록을 남기지 못했어요. 인터넷 연결을 확인해 주세요.');
    if (app.modal && app.modal.type === 'guestbook') renderModal();
  }
}

function checkFamilyCoupons() {
  if (!Array.isArray(app.state.unlockedCoupons)) app.state.unlockedCoupons = [];
  const totalPlays = (app.state.stats.arcadePlays || 0)
    + (app.state.stats.hiddenClearedCount || 0)
    + (app.state.stats.diffClearedCount || 0);
  const rules = [
    { count: 3, id: 'coupon_free_1h' },
    { count: 7, id: 'coupon_dish_bed' },
    { count: 15, id: 'coupon_coffee_chicken' }
  ];
  for (const r of rules) {
    if (totalPlays >= r.count && !app.state.unlockedCoupons.includes(r.id)) {
      app.state.unlockedCoupons.push(r.id);
      const cp = FAMILY_COUPONS.find(c => c.id === r.id);
      if (cp) return cp;
    }
  }
  return null;
}

// v123: 오락실 결과 모달에 표시할 랭킹 반영 한 줄
function renderArcadeRankInfo(m) {
  if (!m || !m.rankInfo) return '';
  const info = m.rankInfo;
  if (info.ok && info.rank > 0) {
    return `<div class="ar-result-rank">🏆 오락실 랭킹 <b>${info.rank}위</b> / ${info.total}명</div>`;
  }
  if (info.fallback) return '<div class="ar-result-rank is-muted">🏆 랭킹은 지금 준비 중이에요</div>';
  return '';
}

// v123: 오락실 TOP 10 랭킹 모달 열기 (로딩 상태를 먼저 보여 주고 GET /api/arcade-ranking)
function openArcadeRanking(gameId) {
  const gid = ARCADE_GAMES.some(g => g.id === gameId) ? gameId : pickDefaultRankingGameId(app.state, app.arcadeLastGameId);
  // v140: 플레이 중 랭킹만 살짝 볼 때는 게임을 멈춰 두고(모달을 닫으면 그 자리에서 계속)
  if (isArcadeRunActive()) {
    const sess = getArcadeSession();
    if (sess && !sess.isPaused()) {
      sess.pause();
      app.arcadeModalPaused = true;
    }
  }
  app.modal = {
    type: 'arcade-ranking',
    gameId: gid,
    status: 'loading',
    rankings: [],
    myRank: 0,
    total: 0,
    code: ''
  };
  renderModal();
  centerActiveArcadeRankPill();
  loadArcadeRanking(gid);
}

async function loadArcadeRanking(gameId) {
  if (!app.modal || app.modal.type !== 'arcade-ranking') return;
  const reqId = (app.arcadeRankingReq || 0) + 1;
  app.arcadeRankingReq = reqId;
  app.modal.gameId = gameId;
  app.modal.status = 'loading';
  app.modal.rankings = [];
  app.modal.myRank = 0;
  app.modal.total = 0;
  app.modal.code = '';
  renderModal();
  centerActiveArcadeRankPill();
  const res = await fetchArcadeRanking(gameId);
  if (!app.modal || app.modal.type !== 'arcade-ranking' || app.arcadeRankingReq !== reqId) return;
  app.modal.status = res.ok ? 'ready' : 'fallback';
  app.modal.rankings = res.rankings || [];
  app.modal.myRank = res.myRank || 0;
  app.modal.total = res.total || 0;
  app.modal.code = res.code || '';
  renderModal();
  centerActiveArcadeRankPill();
}

// 랭킹 모달의 게임 선택 칩 줄에서 현재 게임이 가운데 오게 한다
function centerActiveArcadeRankPill() {
  try {
    const row = modalRoot.querySelector('.ar-game-pills');
    const pill = row && row.querySelector('.ar-pill.active');
    if (!row || !pill) return;
    // offsetLeft 는 백드롭(고정 위치) 기준이라 PC 처럼 백드롭이 가운데 정렬되면 어긋난다 → 화면 좌표 차이로 계산
    const r = row.getBoundingClientRect();
    const p = pill.getBoundingClientRect();
    const delta = (p.left - r.left) - (row.clientWidth - p.width) / 2;
    row.scrollLeft = Math.max(0, row.scrollLeft + delta);
  } catch { /* ignore */ }
}

function handleArcadeGameOver(gameId, { score, reason }) {
  // v140: 정상 종료(게임오버·클리어·정산) → 자동 저장 슬롯을 깨끗이 삭제하고 가드도 해제
  stopArcadeAutosave();
  clearArcadeResume();
  app.arcadeOverlay = null;
  app.arcadeRestoreNext = false;
  popArcadeHistoryGuard();
  syncArcadePauseUI();
  const game = ARCADE_GAMES.find(g => g.id === gameId) || ARCADE_GAMES[0];
  const dateKey = app.state.daily?.dateKey || getTodayKey();
  const isBonus = getTodayBonusGameIds(dateKey).includes(gameId);
  const rewards = calcArcadeRewards(gameId, score, isBonus);
  // v110: 냥이 오락실 강화 → 미니게임 보상(에너지·젤리) +8%/Lv
  const arcadeFacMult = getFacilityArcadeRewardMultiplier(app.state);
  if (arcadeFacMult !== 1) rewards.energy = Math.max(0, Math.round(rewards.energy * arcadeFacMult));

  if (!app.state.arcadeHighScores) app.state.arcadeHighScores = {};
  const prevBest = app.state.arcadeHighScores[gameId] || 0;
  const isNewBest = score > prevBest && score > 0;
  if (isNewBest) {
    app.state.arcadeHighScores[gameId] = score;
  }

  // v123: 유효 점수(> 0)는 오락실 TOP 10 랭킹에 백그라운드로 자동 제출 (최고 기록은 서버가 판정 · 실패해도 게임 진행·보상에 영향 없음)
  app.arcadeLastGameId = gameId;
  if (score > 0) {
    submitArcadeScore(app.state, gameId, score).then((res) => {
      if (!app.modal || app.modal.type !== 'arcade-result' || app.modal.gameId !== gameId) return;
      app.modal.rankInfo = {
        ok: Boolean(res && res.ok),
        rank: (res && res.rank) || 0,
        total: (res && res.total) || 0,
        best: (res && res.best) || score,
        fallback: Boolean(res && res.fallback)
      };
      renderModal();
    }).catch(() => {});
  }

  app.state.daily.arcadePlays = (app.state.daily.arcadePlays || 0) + 1;
  if (!Array.isArray(app.state.daily.arcadeUnique)) app.state.daily.arcadeUnique = [];
  if (!app.state.daily.arcadeUnique.includes(gameId)) {
    app.state.daily.arcadeUnique.push(gameId);
  }
  // v76: 오락실 미니게임 1판 완료 → 일일 퀘스트 진행도
  trackDailyEvent(app.state, 'play_arcade', 1, { noSave: true });
  app.state.stats.arcadePlays = (app.state.stats.arcadePlays || 0) + 1;
  if (rewards.grade === 'S') {
    app.state.stats.arcadeSGrades = (app.state.stats.arcadeSGrades || 0) + 1;
  }

  const extraRecordEnergy = isNewBest && prevBest > 0 ? 5 : 0;
  const totalEnergy = rewards.energy + extraRecordEnergy;

  app.state.energy = Math.min(getMaxEnergy(app.state) + 40, app.state.energy + totalEnergy);

  const ownedIds = app.state.ownedCats?.length ? app.state.ownedCats : ['mochi'];
  const playerCatId = ownedIds.includes(app.state.arcadeSelectedCat) ? app.state.arcadeSelectedCat : ownedIds[0];
  const playerName = getCatDisplayName(playerCatId, app.state);
  grantCatExp(playerCatId, 6);
  if (!app.state.catCare) app.state.catCare = {};
  app.state.catCare[playerCatId] = { ...(app.state.catCare[playerCatId] || {}), lastPetAt: Date.now() };

  logUserActivity(
    'arcade',
    `${playerName}와 오락실 '${game.title}' 플레이 (${formatNum(score)}점 · ${rewards.grade}등급${isNewBest ? ' · 신기록!' : ''})`,
    { catId: playerCatId, tag: `${game.title} ${formatNum(score)}점(${rewards.grade})` }
  );

  const newCoupon = checkFamilyCoupons();
  saveState(app.state);
  updateHeaderOnly();

  if (newCoupon) {
    audio.fanfare();
    openRewardModal({
      hero: newCoupon.icon,
      badge: `깜짝 응원 티켓 획득! (${newCoupon.triggerLabel})`,
      title: newCoupon.title,
      desc: `${newCoupon.desc} (${game.title} ${formatNum(score)}점 보상도 함께 지급되었어요!)`,
      stars: 0, jelly: 0, energy: totalEnergy, hearts: 0,
      btnText: '고마워!'
    });
    renderModal();
    return;
  }

  if (rewards.grade === 'S' || isNewBest) audio.fanfare();
  else audio.chime();

  const badgeParts = [];
  if (isNewBest) badgeParts.push('신기록 달성!');
  if (isBonus) badgeParts.push('오늘의 2× 보너스');
  if (!badgeParts.length) badgeParts.push(`최고 기록 ${formatNum(Math.max(prevBest, score))}점`);

  app.modal = {
    type: 'arcade-result',
    gameId,
    grade: rewards.grade,
    score,
    badge: badgeParts.join(' · '),
    title: `${game.title} 완료`,
    desc: reason || '즐거운 한 판이었어요! 획득한 보상을 확인하세요.',
    stars: 0, jelly: 0, energy: totalEnergy, hearts: 0
  };
  renderModal();
}

// ===== v140: 미니게임 일시정지 · 자동 저장 · 이어하기 =====
function getArcadePlayerCatId() {
  const ownedIds = app.state.ownedCats?.length ? app.state.ownedCats : ['mochi'];
  return ownedIds.includes(app.state.arcadeSelectedCat) ? app.state.arcadeSelectedCat : ownedIds[0];
}

function stopArcadeAutosave() {
  if (app.arcadeSaveTimer) {
    clearInterval(app.arcadeSaveTimer);
    app.arcadeSaveTimer = null;
  }
}

// 진행 중 1.5초마다 자동 저장 (일시정지·결과 모달 중에는 저장하지 않는다)
function startArcadeAutosave() {
  stopArcadeAutosave();
  app.arcadeSaveTimer = setInterval(() => {
    if (app.activeTab !== 'minigame' || !app.activeArcadeId) return;
    if (app.arcadeOverlay) return;
    if (app.modal && app.modal.type === 'arcade-result') return;
    saveArcadeProgress('auto');
  }, 1500);
}

// 현재 판을 직렬화 가능한 스냅샷으로 localStorage 슬롯에 저장한다
function saveArcadeProgress(reason = 'auto') {
  if (app.activeTab !== 'minigame' || !app.activeArcadeId) return null;
  if (app.modal && app.modal.type === 'arcade-result') return null;
  const sess = getArcadeSession();
  if (!sess || sess.isEnded()) return null;
  const snap = sess.snapshot();
  if (!snap) return null;
  // 막 시작한 0점 판은 저장하지 않는다 (이어하기 배너가 쓸데없이 뜨지 않게)
  if ((snap.score || 0) <= 0 && (snap.elapsed || 0) < 2) return null;
  return writeArcadeResume({
    gameId: app.activeArcadeId,
    catId: getArcadePlayerCatId(),
    score: snap.score,
    elapsed: snap.elapsed,
    savedAt: Date.now(),
    reason,
    checkpoint: !!snap.checkpoint,
    state: snap.gameState || null
  });
}

// 오버레이 돔을 현재 상태에 맞춰 바로 반영한다 (render() 를 부르지 않아 게임이 리셋되지 않음)
function syncArcadePauseUI() {
  const ov = app.arcadeOverlay;
  const layer = document.getElementById('arcadePauseLayer');
  document.body.classList.toggle('arc-paused', !!ov && app.activeTab === 'minigame' && !!app.activeArcadeId);
  if (!layer) return;
  if (!ov) {
    layer.hidden = true;
    layer.innerHTML = '';
    return;
  }
  const game = ARCADE_GAMES.find(g => g.id === app.activeArcadeId);
  layer.innerHTML = arcadePauseOverlayHtml(ov, { gameTitle: game ? game.title : '' });
  layer.hidden = false;
}

// 지금 "살아 있는 미니게임 판"이 돌고 있는지 (결과 모달·종료된 판은 가드 대상이 아니다)
function isArcadeRunActive() {
  if (app.activeTab !== 'minigame' || !app.activeArcadeId) return false;
  if (app.modal && app.modal.type === 'arcade-result') return false;
  const sess = getArcadeSession();
  return !!(sess && !sess.isEnded());
}

// 일시정지 진입: 지금 판을 저장 → 엔진 정지 → 오버레이 표시
//   mode: 'pause'(⏸ 수동 · 화면 꺼짐) | 'back'(뒤로가기 · 닫기 가드)
function enterArcadePause(mode = 'pause', reason = mode) {
  if (!isArcadeRunActive()) return false;
  const sess = getArcadeSession();
  const rec = saveArcadeProgress(reason);
  const score = sess ? sess.getScore() : (rec ? rec.score : 0);
  if (sess) sess.pause();
  app.arcadeOverlay = { mode, reason, score, savedAt: rec ? rec.savedAt : Date.now(), saved: !!rec };
  syncArcadePauseUI();
  return true;
}

function resumeArcadeFromPause() {
  const sess = getArcadeSession();
  if (sess) sess.resume();
  app.arcadeOverlay = null;
  syncArcadePauseUI();
}

// 일시정지 오버레이에서 목록으로 나가기 (keepSave=true 면 저장 유지)
function leaveArcadeToList(keepSave) {
  if (keepSave) saveArcadeProgress('exit');
  else clearArcadeResume();
  stopArcadeAutosave();
  app.arcadeOverlay = null;
  app.arcadeRestoreNext = false;
  app.activeArcadeId = null;
  stopArcadeGame();
  popArcadeHistoryGuard();
  render();
}

// 뒤로가기 가드용 history 엔트리 (게임 진입마다 1개)
function pushArcadeHistoryGuard(gameId) {
  if (app.arcadeHistoryPushed) return;
  try {
    const prev = history.state && typeof history.state === 'object' ? history.state : {};
    history.pushState({ ...prev, nyangArcade: gameId }, '', location.href);
    app.arcadeHistoryPushed = true;
  } catch (e) { /* ignore */ }
}

function popArcadeHistoryGuard() {
  if (!app.arcadeHistoryPushed) return;
  app.arcadeHistoryPushed = false;
  try {
    if (history.state && history.state.nyangArcade) {
      app.arcadeHistorySkipPop = true;
      history.back();
    }
  } catch (e) { /* ignore */ }
}

function mountArcadeIfNeeded() {
  if (app.activeTab !== 'minigame' || !app.activeArcadeId) {
    document.body.classList.remove('is-playing-arcade', 'arc-paused'); // ← 추가 1: 게임 나가면 원복
    stopArcadeAutosave();
    app.arcadeOverlay = null;
    stopArcadeGame();
    return;
  }
  document.body.classList.add('is-playing-arcade'); // ← 추가 2: 게임 중 집중 모드 ON
  document.getElementById('bottomNavDock')?.classList.remove('is-visible'); document.body.classList.remove('dock-visible'); // ← 추가 3: 떠 있던 하단 메뉴 즉시 숨김
  if (app.modal && app.modal.type === 'arcade-result') {
    syncArcadePauseUI();
    return;
  }
  const canvas = document.getElementById('arcadeCanvas');
  const controlEl = document.getElementById('arcadeControlDeck');
  if (!canvas) return;
  const ownedIds = app.state.ownedCats?.length ? app.state.ownedCats : ['mochi'];
  const playerCatId = ownedIds.includes(app.state.arcadeSelectedCat) ? app.state.arcadeSelectedCat : ownedIds[0];
  const gameId = app.activeArcadeId;

  // v140: 저장된 판이 있고 이어하기로 들어왔으면 스냅샷을 넘겨 그대로 복원한다
  const savedRec = readArcadeResume();
  const wantRestore = app.arcadeRestoreNext || (app.arcadeOverlay && app.arcadeOverlay.mode === 'resume');
  const restoreRec = (savedRec && savedRec.gameId === gameId && wantRestore) ? savedRec : null;
  app.arcadeRestoreNext = false;
  app.arcadeModalPaused = false;
  if (app.arcadeOverlay && app.arcadeOverlay.mode === 'resume' && !restoreRec) {
    // 저장이 만료·소실된 경우 — 빈 이어하기 창을 띄우지 않고 새 판으로 바로 시작
    app.arcadeOverlay = null;
  }

  startArcadeGame({
    canvas,
    controlEl,
    gameId,
    catId: playerCatId,
    restore: restoreRec ? { score: restoreRec.score, state: restoreRec.state } : null,
    onScore(val) {
      const el = document.getElementById('arcadeLiveScore');
      if (el) el.textContent = formatNum(val);
      const lvEl = document.getElementById('arcadeLiveLv');
      if (lvEl) {
        const lv = val < 300 ? 1 : (val < 600 ? 2 : (val < 900 ? 3 : 4));
        lvEl.textContent = `LV.${lv}`;
      }
    },
    onGameOver(res) {
      handleArcadeGameOver(gameId, res);
    }
  });

  // 이어하기 선택 창: 복원된 판을 멈춘 채로 띄워 두고 [이어하기] / [새로 시작] 을 고르게 한다
  if (app.arcadeOverlay && app.arcadeOverlay.mode === 'resume') {
    const sess = getArcadeSession();
    if (sess) sess.pause();
    app.arcadeOverlay.score = restoreRec ? restoreRec.score : 0;
  }
  syncArcadePauseUI();
  startArcadeAutosave();
}

function switchTab(newTab, extra = {}) {
  if (!TAB_ORDER.includes(newTab)) return;

  if (newTab !== 'minigame' && app.activeArcadeId) {
    stopArcadeAutosave();
    stopArcadeGame();
    app.activeArcadeId = null;
    app.arcadeOverlay = null;
    popArcadeHistoryGuard();
  }
  if (newTab !== 'merge' && app.autoCooking) {
    stopAutoCooking();
  }

  // 이미 마을에 있는데 '마을' 퀵 버튼을 또 누르면 중앙 하우스로 부드럽게 복귀
  if (newTab === 'room' && app.activeTab === 'room') {
    const hadPanel = app.showDecorPanel || app.showSnacks;
    app.showSnacks = false;
    app.showDecorPanel = false;
    app.decorSplitEnter = false;
    app.houseRestoreAnim = hadPanel;
    app.previewFurnId = null;
    focusWorldLandmark('room');
    render();
    return;
  }

  // 건물 오버레이를 열 때 배경 카메라도 해당 건물 앞으로 부드럽게 이동
  if (newTab !== 'room' && WORLD_LANDMARKS[newTab]) {
    focusWorldLandmark(newTab);
  }

  app.activeTab = newTab;
  app.selectedCell = null;
  if (newTab === 'merge') app.mergeSubTab = 'merge'; // v134: 가마솥을 열면 항상 '요리 합치기' 탭부터
  app.previewFurnId = null;
  app.previewCostumeId = null;
  if (newTab !== 'room') {
    app.showSnacks = false;
    app.showDecorPanel = false;
    app.decorSplitEnter = false;
    app.houseRestoreAnim = false;
  }
  if (extra.albumSubTab) app.albumSubTab = extra.albumSubTab;

  render();
  const scrollBody = document.getElementById('overlayScrollBody');
  if (scrollBody) scrollBody.scrollTop = 0;
}

// v81: 좌상단 '마법의 레시피' 로고 → 어느 화면에서든 열린 모달·오버레이·분할 패널을 모두 닫고
// 마을 초기 화면(기본 카메라 중앙)으로 즉시 복귀한다.
function goHomeScreen() {
  // 열려 있는 모달은 기존 닫기 규칙(비밀 대화 삭제·오프라인 보상 수령 등)을 따르되,
  // 시작 대기 중인 패치·신문 모달을 다시 띄우지 않고 조용히 닫는다.
  if (app.modal) {
    const prevType = app.modal.type;
    if (prevType === 'cat-chat') app.secretChats = {};
    if (prevType === 'daily-news') {
      app.pendingStartupModals = (app.pendingStartupModals || []).filter(t => t !== 'news');
    }
    if (prevType === 'geo-notice' && !safeLocalGet(GEO_NOTICE_STORAGE_KEY)) {
      safeLocalSet(GEO_NOTICE_STORAGE_KEY, 'dismissed');
      safeLocalSet(GEO_ENABLED_STORAGE_KEY, 'off');
    }
    if (prevType === 'zone-activity') {
      clearZoneActivityTimers();
      app.zoneActivity = createZaUi();
    }
    if (prevType === 'zone-codex') app.zoneCodexFresh = [];
    if (prevType === 'zone-event') app.zoneEventResult = null;
    if (prevType === 'zone-quest') app.zoneQuestResult = null;
    app.modal = null;
  }

  // 오락실 게임 플레이 중이면 루프·타이머·입력 리스너를 기존 정리 함수로 안전하게 해제
  stopArcadeAutosave();
  stopArcadeGame();
  app.activeArcadeId = null;
  app.arcadeOverlay = null;
  app.arcadeRestoreNext = false;
  document.body.classList.remove('arc-paused');
  popArcadeHistoryGuard();
  if (app.autoCooking) stopAutoCooking();

  app.activeTab = 'room';
  app.focusedZoneId = 'village';
  app.showSnacks = false;
  app.showDecorPanel = false;
  app.decorSplitEnter = false;
  app.houseRestoreAnim = false;
  app.previewFurnId = null;
  app.previewCostumeId = null;
  app.selectedCell = null;
  app.selectedFurnCat = null;
  app.selectedWardrobeCatId = null;
  app.selectedDiaryCatId = null;
  app.speechBubble = null;
  clearTimeout(app.speechTimer);

  // 카메라를 마을 초기 화면(중앙 셰어하우스, 기본 배율)으로 즉시 이동
  worldCam.vx = 0;
  worldCam.vy = 0;
  worldCam.targetX = null;
  worldCam.targetY = null;
  worldCam.targetScale = null;
  worldCam.isDragging = false;
  worldCam.x = VILLAGE_X + WORLD_LANDMARKS.room.x;
  worldCam.y = getRoomHomeY();
  worldCam.scale = getDefaultCamScale();
  worldCam.initialized = true;

  render();
  applyWorldCamera();
}

// v59 방꾸미기·간식 상하 분할: 상단 분할 영역 높이에 맞춰 방 카드 너비를 계산하고
// 같은 값을 CSS 변수(--room-split-width)로 아래 패널에도 적용해 좌우 너비를 정확히 맞춘다.
// (방 바닥·가구와 패널이 겹치지 않으면서 두 카드의 좌우 끝선이 일치)
function fitRoomSplitLayout() {
  const top = document.getElementById('decorSplitTop');
  const card = top && top.querySelector('.wm-house-landmark.is-split');
  if (!top || !card) return;
  const cs = getComputedStyle(top);
  const availH = top.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
  const availW = top.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  if (availH <= 0 || availW <= 0) return;
  // v81 C안: 카드 테두리(3×2=6) + 상하 패딩(8+10=18) + 층 탭(35) = 59px, 방 비율 16:11 (좌우 여백 26px)
  const EXTRA = 6 + 18 + 35;
  const byHeight = 26 + Math.max(0, availH - EXTRA) * (16 / 11);
  const maxWidth = Math.min(520, availW);
  // v91 모바일: 방 카드를 아래 패널과 같은 화면 너비로 맞춘다(높이 기준 축소로
  // 좁은 기둥이 되고 층 탭이 잘리던 문제). 방 비율은 CSS에서 16:10으로 넓혀 높이를 흡수.
  const isMobile = window.innerWidth <= 520;
  const width = isMobile ? maxWidth : Math.max(120, Math.min(maxWidth, byHeight));
  const w = Math.floor(width);
  document.body.style.setProperty('--room-split-width', `${w}px`);
  card.style.width = `${w}px`;

  // v81 C안: 위 방 카드 하단 ~ 아래 패널 상단 사이 틈에 놓는 나무 사다리 위치를 실측값으로 맞춘다
  // (입장 애니메이션 transform에 영향받지 않도록 레이아웃 박스 기준 offset 값으로 계산)
  const topRect = top.getBoundingClientRect();
  const cardBottom = topRect.top + card.offsetTop + card.offsetHeight;
  const splitBottom = topRect.bottom;
  if (card.offsetHeight > 0 && splitBottom > cardBottom) {
    document.documentElement.style.setProperty('--split-card-bottom', `${cardBottom.toFixed(1)}px`);
    document.documentElement.style.setProperty('--split-drawer-top', `${splitBottom.toFixed(1)}px`);
  }
}

let lastRenderedDecorCat = null;

function renderWorld() {
  if (!worldRoot) return;

  // 꾸미기 목록 스크롤·카테고리 탭 위치를 재렌더링 뒤에도 유지 (카테고리를 바꿀 때는 목록 맨 위부터)
  const prevGrid = worldDrawerRoot?.querySelector('.decor-grid');
  const prevPills = worldDrawerRoot?.querySelector('.cat-pills-scroll');
  const prevGridScroll = prevGrid ? prevGrid.scrollTop : 0;
  const prevPillsScroll = prevPills ? prevPills.scrollLeft : 0;
  const sameCat = lastRenderedDecorCat === app.activeDecorCat;

  worldRoot.innerHTML = renderWorldMap(app);
  // v127: 월드 크롬(존 간판 보조문구·칩·잠금 카드 등)에 남은 UI 이모지를 커스텀 아이콘으로 치환
  iconifyEmojiInDom(worldRoot);
  // v118: 다시 그려진 뷰포트의 #pixiWorldMount 로 Pixi 캔버스를 옮겨 붙인다 (WebGL 컨텍스트 유지)
  attachPixiWorld(worldRoot);
  mountWorldCats(worldRoot, app);
  if (worldDrawerRoot) {
    worldDrawerRoot.innerHTML = renderWorldDrawer(app);
    iconifyEmojiInDom(worldDrawerRoot);
    worldDrawerRoot.classList.toggle('open', !!(app.showSnacks || app.showDecorPanel));
  }
  if (app.showDecorPanel || app.showSnacks) fitRoomSplitLayout();
  if (sameCat && prevGridScroll) {
    const nextGrid = worldDrawerRoot?.querySelector('.decor-grid');
    if (nextGrid) nextGrid.scrollTop = prevGridScroll;
  }
  if (sameCat && prevPillsScroll) {
    const nextPills = worldDrawerRoot?.querySelector('.cat-pills-scroll');
    if (nextPills) nextPills.scrollLeft = prevPillsScroll;
  }
  lastRenderedDecorCat = app.activeDecorCat;
  // 입장·복귀 애니메이션 플래그는 한 번만 쓰고 소모
  app.decorSplitEnter = false;
  app.houseRestoreAnim = false;
  applyWorldCamera();
  refreshPixiScene(); // v118: 열린 존(모닥불 이미터 등) 변경을 Pixi 레이어에 반영
  confineRoomWeatherFx(worldRoot); // v131: 방 안 비·눈 레이어를 항상 창문 유리 안쪽으로 제한 (Pixi 폴백에서도)
  updateVillagePropCooldownsDom();
  syncAllCatsDOM();
  predecodeImages(worldRoot);
  syncFurnitureGizmo();
  syncHudTopLayout(); // v139: 배너가 새로 그려진 뒤 4버튼 줄 위치를 배너 바로 아래로 맞춘다
}

// 말풍선 표시 시간이 끝나면 월드맵 전체를 다시 그리지 않고 말풍선 요소만 제자리에서 제거한다
// (하우스·고양이 DOM과 카메라가 그대로 유지되어 화면 깜빡임이 없음)
function hideSpeechBubble() {
  app.speechBubble = null;
  const bubbleEl = worldRoot?.querySelector('.speech-bubble');
  if (bubbleEl) bubbleEl.remove();
}

function renderOverlay() {
  if (!overlayRoot) return;
  // v131: 마을 하단 독·요리 선반·퀵 HUD는 마을 화면(room 탭)에서만 보인다 — 오버레이 패널(가마솥·의상실·오락실·기록)이 열리면 숨긴다
  document.body.classList.toggle('overlay-panel-open', app.activeTab !== 'room');
  // v130: 같은 탭/하위탭 문맥이면 재렌더 전 스크롤 위치를 그대로 복원한다
  const prevCtx = lastOverlayScrollCtx;
  const snap = captureScrollSnapshot(overlayRoot);
  // v130: 마법의 가마솥 패널을 열면 하단 메뉴탭을 숨기고(on) 확보된 공간만큼 시트를 확장한다
  document.body.classList.toggle('panel-merge-open', app.activeTab === 'merge');
  if (app.activeTab === 'merge') {
    const dockEl = document.getElementById('bottomNavDock');
    if (dockEl) dockEl.classList.remove('is-visible');
    document.body.classList.remove('dock-visible');
  }
  if (app.activeTab === 'room') {
    overlayRoot.innerHTML = '';
    overlayRoot.classList.remove('open', 'panel-is-merge');
    overlayRoot.setAttribute('aria-hidden', 'true');
    lastOverlayScrollCtx = overlayScrollContextKey();
    return;
  }

  let bodyHtml = '';
  if (app.activeTab === 'merge') bodyHtml = renderMergeView(app);
  else if (app.activeTab === 'cats') bodyHtml = renderCatsView(app);
  else if (app.activeTab === 'minigame') bodyHtml = renderMinigameView(app);
  else if (app.activeTab === 'album') bodyHtml = renderAlbumView(app);

  const meta = OVERLAY_META[app.activeTab] || { ico: 'decor', title: '마법의 레시피', sub: '' };

  overlayRoot.innerHTML = `
    <div class="overlay-backdrop" data-overlay-backdrop="true"></div>
    <div class="overlay-sheet panel-${app.activeTab}">
      <div class="overlay-sheet-head">
        <div class="osh-title">
          ${ribbonTitle(meta.title, { icon: nicon(OVERLAY_RIBBON_ICON[app.activeTab] || 'sparkle'), cls: 'v125-ribbon-sheet' })}
          <small class="osh-sub">${meta.sub}</small>
        </div>
        <button type="button" class="overlay-close-btn" data-action="close-overlay" aria-label="마을로 돌아가기">
          <span>마을</span>
          ${icon('close')}
        </button>
      </div>
      <div class="overlay-sheet-body" id="overlayScrollBody">
        ${bodyHtml}
      </div>
    </div>
  `;
  overlayRoot.classList.toggle('panel-is-merge', app.activeTab === 'merge');
  overlayRoot.classList.add('open');
  overlayRoot.setAttribute('aria-hidden', 'false');
  iconifyEmojiInDom(overlayRoot);
  markScrollablePanels();
  const nextCtx = overlayScrollContextKey();
  if (prevCtx !== null && prevCtx === nextCtx) restoreScrollSnapshot(overlayRoot, snap);
  lastOverlayScrollCtx = nextCtx;
}

// ===== v137: ⚡ 모달·기능 시트가 열려 있는 동안 배경 월드(PixiJS·DOM 날씨·테마 입자) 일시정지 =====
//  · #modalRoot(모달) 또는 #overlayRoot(기능 시트)가 열려 있으면 body.ui-perf-paused + Pixi 티커 정지
//  · 닫히면 즉시 끊김 없이 재개(마지막 상태 그대로 이어서)
let lastPerfPaused = null;
function isBackdropPerfPaused() {
  if (app.modal) return true;
  if (overlayRoot && overlayRoot.classList.contains('open')) return true;
  if (modalRoot && modalRoot.classList.contains('open')) return true;
  if (document.querySelector('.modal-backdrop')) return true;
  return false;
}
function syncWorldPerfPause() {
  const paused = isBackdropPerfPaused();
  if (paused === lastPerfPaused) return paused;
  lastPerfPaused = paused;
  document.body.classList.toggle('ui-perf-paused', paused);
  try { setPixiUiPaused(paused); } catch { /* ignore */ }
  return paused;
}
// 모달/시트 DOM 이 render() 를 거치지 않고 바뀌는 경로(직접 innerHTML 등)도 즉시 잡도록 옵저버
try {
  const perfObs = new MutationObserver(() => { syncWorldPerfPause(); });
  [modalRoot, overlayRoot].forEach((el) => { if (el) perfObs.observe(el, { attributes: true, attributeFilter: ['class'], childList: true, subtree: false }); });
} catch { /* ignore */ }

// ===== v139: 상단 레이아웃 동기화 — 깜짝 이벤트 배너를 헤더 바로 아래로, 4버튼 줄(좌 2·우 2)은 그 배너 바로 아래로 =====
//  · --v139-hud-bottom : 헤더(position:fixed)의 실제 아래 끝(px) — .wm-top-chips(깜짝 이벤트 배너)의 top 기준
//  · --v139-banner-space : 배너가 실제로 보일 때만 (배너 높이 + 4px). 없으면 0 → 4버튼 줄은 헤더 바로 아래
//  · rAF 루프 안에서 측정하지 않는다 — 렌더·이벤트 배너 변경·리사이즈·폰트 로드 같은 레이아웃 변경 시점에만 1회
let hudTopSyncRaf = 0;
function syncHudTopLayout() {
  hudTopSyncRaf = 0;
  const header = document.querySelector('.app-header.world-header');
  const root = document.documentElement;
  if (!header || !root) return;
  try {
    const hb = header.getBoundingClientRect().bottom;
    if (hb > 0) root.style.setProperty('--v139-hud-bottom', (Math.round(hb * 10) / 10) + 'px');
    const chips = document.getElementById('wmTopChips');
    let bh = 0;
    if (chips) {
      const cs = getComputedStyle(chips);
      if (cs.display !== 'none' && cs.visibility !== 'hidden') bh = chips.getBoundingClientRect().height;
    }
    const space = bh > 0.5 ? Math.round((bh + 4) * 10) / 10 : 0;
    root.style.setProperty('--v139-banner-space', space + 'px');
  } catch { /* ignore */ }
}
function scheduleHudTopLayout() {
  if (hudTopSyncRaf) return;
  if (typeof requestAnimationFrame === 'function') hudTopSyncRaf = requestAnimationFrame(syncHudTopLayout);
  else setTimeout(syncHudTopLayout, 0);
}
try {
  window.addEventListener('resize', scheduleHudTopLayout, { passive: true });
  window.addEventListener('orientationchange', scheduleHudTopLayout, { passive: true });
  window.addEventListener('load', () => { syncHudTopLayout(); setTimeout(syncHudTopLayout, 400); }, { once: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => syncHudTopLayout()).catch(() => {});
  const hudTopHeaderEl = document.querySelector('.app-header.world-header');
  if (hudTopHeaderEl && typeof ResizeObserver === 'function') new ResizeObserver(scheduleHudTopLayout).observe(hudTopHeaderEl);
} catch { /* ignore */ }

function render() {
  ensureDailyState(app.state);
  ensureDailyBoardState(app.state);
  // v109: 오늘의 부탁·날씨 손님은 KST 자정 기준으로 하루 1회
  ensureDailyFavRequest(app.state, getKstDateKey(), CATS, SNACKS);
  ensureWeatherGuestState(app.state, getKstDateKey());
  // v112: 시즌 패스 자동 전환 (KST 기준)
  ensureSeasonPassState(app.state);
  updateHeaderOnly();
  renderNav();

  stopArcadeGame();

  // 방꾸미기·간식 분할 모드(지붕 접힘 + 상단 방 / 하단 패널)는 마을 탭에서만
  const roomSplitOpen = !!(app.activeTab === 'room' && (app.showDecorPanel || app.showSnacks));
  document.body.classList.toggle('room-split-open', roomSplitOpen);
  document.body.classList.toggle('decor-open', roomSplitOpen);

  // 설정 탭의 위치 정보 토글 표시용 상태
  app.geoEnabled = isGeoEnabled();

  // 날짜·시간·날씨 위젯은 상단 게시판 버튼 옆에 상시 표시 (v88)

  // 월드맵은 항상 배경에 살아있게 유지 (마을 화면이거나 최초 마운트 시 갱신)
  if (app.activeTab === 'room' || !worldRoot?.firstElementChild) {
    renderWorld();
  }

  renderOverlay();
  renderModal();
  mountArcadeIfNeeded();
  syncWorldCatsPaused(app);
  syncWorldPerfPause(); // v137: 모달·기능 시트 열림/닫힘에 맞춰 배경 렌더 일시정지·재개
  // v131: 하단 원목 요리 선반 · 테마 HUD
  renderDishShelfDom();
  updateVillageThemeHud();
}

// v98: 마을 산책 고양이 쓰다듬기 뒤 — 월드맵을 통째로 다시 그리지 않고 바뀐 값만 제자리 갱신
function refreshWorldAfterPet() {
  updateHeaderOnly();
  renderNav();
  const rateEl = document.querySelector('.wm-house-landmark .rate-badge');
  if (rateEl) rateEl.innerHTML = `${nicon('paw')} +${getIncomePerSec(app.state)}/s`;
  const progEl = document.querySelector('.wm-board-mini-prog');
  if (progEl) progEl.textContent = `${getTodayTaskSummary(app.state).doneQuests}/${BOARD_QUESTS.length}`;
  const boardSpot = document.querySelector('.wm-board-spot');
  if (boardSpot) {
    const missionCounts = getReadyMissionCounts(app.state);
    const hiddenProg = getDailyHiddenProgress(app.state);
    const need = missionCounts.totalReady > 0 || hiddenProg.ready;
    boardSpot.classList.toggle('has-alert', need);
    let dot = boardSpot.querySelector('.wm-alert-dot');
    if (need && !dot) {
      dot = document.createElement('span');
      dot.className = 'wm-alert-dot rose';
      boardSpot.prepend(dot);
    }
    if (!need && dot) dot.remove();
    const iconEl = boardSpot.querySelector('.wm-bldg-icon');
    if (iconEl) iconEl.textContent = hiddenProg.ready ? '🎁' : '📮';
  }
  syncWorldCatsPaused(app);
}

function spawnParticle(text, xPct, yPct) {
  const layer = document.getElementById('particleLayer');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'float-particle';
  el.textContent = text;
  el.style.left = `${xPct}%`;
  el.style.top = `${yPct}%`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

// ===== 마법의 레시피 머지 로직 =====
function recordRecipe(itemId) {
  if (!app.state.discoveredRecipes) app.state.discoveredRecipes = [];
  if (!app.state.discoveredRecipes.includes(itemId)) {
    app.state.discoveredRecipes.push(itemId);
    const meta = getMergeItemMeta(itemId);
    if (meta) {
      // v99: 행운 별빛 포션(별 획득 +50%) 반영
      const recipeStars = Math.round(3 * getStarGainMultiplier(app.state));
      app.state.stars += recipeStars;
      showToast(`새 레시피 발견! '${meta.name}' (★+${recipeStars})`);
      logUserActivity('recipe', `새로운 마법 레시피 '${meta.name}(Lv.${meta.level})' 최초 발견!`);
    }
  }
}

function spawnMergeItem(chainId, opts = {}) {
  const chain = MERGE_CHAINS[chainId];
  if (!chain) return -1;
  if (app.state.energy < 1) {
    if (!opts.silent) {
      audio.miss();
      showToast('에너지가 부족해요! 오락실 미니게임이나 일일 미션으로 바로 충전할 수 있어요.');
    }
    return -1;
  }

  const emptyIndices = [];
  app.state.mergeBoard.forEach((v, i) => { if (!v) emptyIndices.push(i); });
  if (emptyIndices.length === 0) {
    if (!opts.silent) {
      audio.miss();
      showToast('보드가 가득 찼어요! 같은 재료를 합치거나 [자동 합치기]를 눌러보세요.');
    }
    return -1;
  }

  app.state.energy -= 1;
  const targetIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];

  let spawnLv = 1;
  // v110: 마법의 가마솥 강화 → Lv.2 재료 등장 확률 상승 (기본 15% + 레벨당 +1%p)
  if (chainId === 'soup' && app.state.ownedCats.includes('mochi') && Math.random() < getFacilitySoupLv2Chance(app.state)) {
    spawnLv = 2;
    showMagicNote('모찌의 스프 마법 발동 · Lv.2 아기 당근 등장!');
  } else if (chainId === 'bakery' && app.state.ownedCats.includes('oreo') && Math.random() < 0.18) {
    spawnLv = 2;
    showMagicNote('오레오의 오븐 마법 발동 · Lv.2 크루아상 등장!');
  } else if (chainId === 'tea' && app.state.ownedCats.includes('cloud') && Math.random() < 0.18) {
    spawnLv = 2;
    showMagicNote('구름이의 티타임 마법 발동 · Lv.2 캐모마일 티 등장!');
  }

  const newItemId = `${chainId}_${spawnLv}`;
  app.state.mergeBoard[targetIdx] = newItemId;
  app.lastMergedCell = targetIdx;
  app.selectedCell = null;
  recordRecipe(newItemId);
  audio.soupBubble();
  saveState(app.state);
  if (!opts.skipRender) updateMergeDOM();
  return targetIdx;
}

function updateMergeDOM() {
  updateHeaderOnly();
  if (app.activeTab !== 'merge') return;
  const scroller = document.getElementById('overlayScrollBody') || mainEl;
  const scrollBefore = scroller.scrollTop;
  const existing = document.getElementById('mergeViewRoot');
  if (existing) {
    const wrap = document.createElement('div');
    wrap.innerHTML = renderMergeView(app).trim();
    const nextEl = wrap.firstElementChild;
    if (nextEl) {
      existing.replaceWith(nextEl);
      scroller.scrollTop = scrollBefore;
      return;
    }
  }
  renderOverlay();
  const nextScroller = document.getElementById('overlayScrollBody') || mainEl;
  nextScroller.scrollTop = scrollBefore;
}

function playMergeFlyEffect(fromEl, toEl, itemId, durationMs = 250) {
  return new Promise((resolve) => {
    const root = document.getElementById('mergeViewRoot');
    if (!root || !fromEl || !toEl) {
      resolve();
      return;
    }
    const rootRect = root.getBoundingClientRect();
    const r1 = fromEl.getBoundingClientRect();
    const r2 = toEl.getBoundingClientRect();
    if (!r1.width || !r2.width) {
      resolve();
      return;
    }

    const sx = r1.left - rootRect.left + r1.width / 2;
    const sy = r1.top - rootRect.top + r1.height / 2;
    const ex = r2.left - rootRect.left + r2.width / 2;
    const ey = r2.top - rootRect.top + r2.height / 2;

    const ghost = document.createElement('img');
    ghost.src = `./assets/items/${itemId}.png`;
    ghost.className = 'merge-fly-ghost';
    ghost.style.left = `${sx}px`;
    ghost.style.top = `${sy}px`;
    ghost.style.setProperty('--fly-dur', `${durationMs}ms`);
    root.appendChild(ghost);

    fromEl.classList.add('auto-pulse-src');

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        ghost.style.transform = `translate(calc(-50% + ${ex - sx}px), calc(-50% + ${ey - sy}px)) scale(1.12)`;
      });
    });

    setTimeout(() => {
      fromEl.classList.remove('auto-pulse-src');
      ghost.remove();
      resolve();
    }, durationMs);
  });
}

// Phase 4: 머지 합체 시 광원 링 & 보너스 버블 팝업 연출
function spawnMergeBurstEffect(cellIdx, drops = [], isMaxLevel = false) {
  const root = document.getElementById('mergeViewRoot');
  const cellEl = root?.querySelector(`.merge-cell[data-cell-idx="${cellIdx}"]`);
  if (!root || !cellEl) return;

  const rootRect = root.getBoundingClientRect();
  const r = cellEl.getBoundingClientRect();
  if (!r.width) return;

  const cx = r.left - rootRect.left + r.width / 2;
  const cy = r.top - rootRect.top + r.height / 2;

  const ring = document.createElement('div');
  ring.className = `merge-burst-ring ${isMaxLevel ? 'is-max' : ''}`;
  ring.style.left = `${cx}px`;
  ring.style.top = `${cy}px`;
  root.appendChild(ring);
  setTimeout(() => ring.remove(), 580);

  if (!drops.length) return;
  const pill = document.createElement('div');
  pill.className = `merge-drop-pill ${isMaxLevel ? 'is-max' : ''}`;
  pill.textContent = drops.join(' ');
  pill.style.left = `${cx}px`;
  pill.style.top = `${cy - 10}px`;
  root.appendChild(pill);
  setTimeout(() => pill.remove(), 950);
}

function tryMergeOrMove(fromIdx, toIdx, opts = {}) {
  if (fromIdx === toIdx) {
    app.selectedCell = null;
    app.lastMergedCell = null;
    if (!opts.skipRender) updateMergeDOM();
    return false;
  }
  const board = app.state.mergeBoard;
  const fromItem = board[fromIdx];
  const toItem = board[toIdx];
  if (!fromItem) return false;

  if (!toItem) {
    board[toIdx] = fromItem;
    board[fromIdx] = null;
    app.selectedCell = null;
    app.lastMergedCell = toIdx;
    audio.pop();
    saveState(app.state);
    if (!opts.skipRender) updateMergeDOM();
    return true;
  }

  if (fromItem === toItem) {
    const meta = getMergeItemMeta(fromItem);
    if (meta && meta.level < meta.maxLevel) {
      const nextLv = meta.level + 1;
      const upgradedId = `${meta.chainId}_${nextLv}`;
      const isMaxLevel = nextLv >= meta.maxLevel;
      board[toIdx] = upgradedId;
      board[fromIdx] = null;
      app.selectedCell = null;
      app.lastMergedCell = toIdx;
      app.state.stats.totalMerges = (app.state.stats.totalMerges || 0) + 1;
      app.state.daily.merges = (app.state.daily.merges || 0) + 1;
      // v76: 가마솥 레시피 합성 성공 → 일일 퀘스트 진행도
      trackDailyEvent(app.state, 'merge_or_snack', 1, { noSave: true });

      const drops = [];
      const maxE = getMaxEnergy(app.state);

      // v131: 완성 요리가 나오면 마을 하단 원목 요리 선반에 한 접시 올라간다
      if (isDish(upgradedId) && addDishToShelf(app.state, upgradedId, Date.now())) {
        drops.push('🍽️선반+1');
        renderDishShelfDom();
      }

      if (app.state.ownedCats.includes('kong') && Math.random() < 0.16) {
        app.state.energy = Math.min(maxE, app.state.energy + 2);
        drops.push('⚡+2');
        showMagicNote('콩이의 응원 마법 발동 · 에너지 +2 회복!');
      }
      if (app.state.ownedCats.includes('bori')) {
        app.state.jelly += 6;
        app.state.stats.totalJellyEarned += 6;
        drops.push('🐾+6');
      }

      if (isMaxLevel) {
        // v113: 하트 → 호감도 XP 흡수
        absorbHearts(app.state, 2);
        app.state.energy = Math.min(maxE + 15, app.state.energy + 2);
        app.state.jelly += 30;
        app.state.stats.totalJellyEarned += 30;
        drops.push('✨완성!', '♥호감도+2', '⚡+2', '🐾+30');
        const nextMeta = getMergeItemMeta(upgradedId);
        showMagicNote(`✨ 최고 등급 '${nextMeta?.name || '요리'}' 완성 보너스! 호감도+2 · ⚡+2 · 🐾+30`);
      } else {
        const heartChance = nextLv >= 4 ? 0.30 : 0.18;
        if (nextLv >= 2 && Math.random() < heartChance) {
          const gainedH = nextLv >= 4 ? 2 : 1;
          absorbHearts(app.state, gainedH);
          drops.push(`♥호감도+${gainedH}`);
        }
        if (nextLv >= 3 && Math.random() < 0.20) {
          app.state.energy = Math.min(maxE, app.state.energy + 1);
          drops.push('⚡+1');
        }
        if (nextLv >= 4 && Math.random() < 0.35) {
          const gainedJ = 12 + nextLv * 3;
          app.state.jelly += gainedJ;
          app.state.stats.totalJellyEarned += gainedJ;
          drops.push(`🐾+${gainedJ}`);
        }
      }

      app.lastMergeBurst = { cellIdx: toIdx, level: nextLv, drops, isMaxLevel, at: Date.now() };
      if (isMaxLevel) audio.fanfare();
      else audio.found();
      recordRecipe(upgradedId);
      saveState(app.state);
      if (!opts.skipRender) {
        updateMergeDOM();
        spawnMergeBurstEffect(toIdx, drops, isMaxLevel);
      }
      return true;
    } else {
      audio.pop();
      if (!opts.silent) showToast('최고 등급 요리예요! 상단 주문서에 배달해 보세요.');
      app.selectedCell = toIdx;
      app.lastMergedCell = null;
      if (!opts.skipRender) updateMergeDOM();
      return false;
    }
  }

  audio.pop();
  app.selectedCell = toIdx;
  app.lastMergedCell = null;
  if (!opts.skipRender) updateMergeDOM();
  return false;
}

function stopAutoCooking(reasonMsg = '') {
  app.autoCooking = false;
  if (app.autoCookTimer) {
    clearTimeout(app.autoCookTimer);
    app.autoCookTimer = null;
  }
  if (reasonMsg) showToast(reasonMsg);
  if (app.activeTab === 'merge') updateMergeDOM();
}

function planNextAutoCookAction() {
  const board = app.state.mergeBoard;
  const orders = app.state.orders || [];

  const readyOrder = orders.find(o => canFulfillOrder(board, o));
  if (readyOrder) {
    return { type: 'deliver', order: readyOrder };
  }

  const exactNeededCounts = {};
  const missingReqs = [];
  const tempBoard = [...board];

  for (const ord of orders) {
    for (const reqId of ord.reqs) {
      exactNeededCounts[reqId] = (exactNeededCounts[reqId] || 0) + 1;
      const foundIdx = tempBoard.indexOf(reqId);
      if (foundIdx !== -1) {
        tempBoard[foundIdx] = null;
      } else {
        const meta = getMergeItemMeta(reqId);
        if (meta) missingReqs.push(meta);
      }
    }
  }

  const protectedIndices = new Set();
  const protectQuota = { ...exactNeededCounts };
  board.forEach((itemId, idx) => {
    if (itemId && protectQuota[itemId] > 0) {
      protectedIndices.add(idx);
      protectQuota[itemId]--;
    }
  });

  const maxNeededLvByChain = {};
  for (const m of missingReqs) {
    maxNeededLvByChain[m.chainId] = Math.max(maxNeededLvByChain[m.chainId] || 0, m.level);
  }

  const findPair = (onlyHelpfulForOrders) => {
    const seen = {};
    for (let i = 0; i < board.length; i++) {
      if (protectedIndices.has(i)) continue;
      const item = board[i];
      if (!item) continue;
      const meta = getMergeItemMeta(item);
      if (!meta || meta.level >= meta.maxLevel) continue;
      if (onlyHelpfulForOrders) {
        const targetLv = maxNeededLvByChain[meta.chainId] || 0;
        if (meta.level >= targetLv) continue;
      }
      if (seen[item] !== undefined) {
        return { fromIdx: seen[item], toIdx: i, itemId: item };
      }
      seen[item] = i;
    }
    return null;
  };

  const priorityPair = findPair(true);
  if (priorityPair) {
    return { type: 'merge', ...priorityPair };
  }

  const emptyCount = board.filter(c => !c).length;
  const anyPair = findPair(false);
  if (anyPair && (emptyCount <= 4 || app.state.energy < 1 || missingReqs.length === 0)) {
    return { type: 'merge', ...anyPair };
  }

  if (missingReqs.length > 0 && app.state.energy >= 1) {
    if (emptyCount === 0) {
      if (anyPair) return { type: 'merge', ...anyPair };
      let sellIdx = -1;
      let minLv = 99;
      board.forEach((itemId, idx) => {
        if (!itemId || protectedIndices.has(idx)) return;
        const m = getMergeItemMeta(itemId);
        const isChainUnneeded = !maxNeededLvByChain[m?.chainId];
        const scoreLv = (m?.level || 1) + (isChainUnneeded ? 0 : 10);
        if (scoreLv < minLv) {
          minLv = scoreLv;
          sellIdx = idx;
        }
      });
      if (sellIdx !== -1) return { type: 'sell', cellIdx: sellIdx };
    } else {
      missingReqs.sort((a, b) => a.level - b.level);
      return { type: 'spawn', chainId: missingReqs[0].chainId };
    }
  }

  if (anyPair) {
    return { type: 'merge', ...anyPair };
  }

  return { type: 'stop', reason: app.state.energy < 1 ? '에너지를 모두 사용해 자동 요리를 마쳤어요!' : '합치거나 만들 재료가 없어 자동 요리를 멈췄어요.' };
}

async function stepAutoCook() {
  if (!app.autoCooking || app.activeTab !== 'merge' || app.modal) {
    stopAutoCooking();
    return;
  }

  const plan = planNextAutoCookAction();

  if (plan.type === 'stop') {
    stopAutoCooking(plan.reason);
    return;
  }

  if (plan.type === 'deliver') {
    const orderCard = document.querySelector(`.order-card[data-order-id="${plan.order.id}"]`);
    const tempBoard = [...app.state.mergeBoard];
    const flyPromises = [];
    for (const reqId of plan.order.reqs) {
      const idx = tempBoard.indexOf(reqId);
      if (idx !== -1) {
        tempBoard[idx] = null;
        const cellEl = document.querySelector(`.merge-cell[data-cell-idx="${idx}"]`);
        if (cellEl && orderCard) {
          flyPromises.push(playMergeFlyEffect(cellEl, orderCard, reqId, 280));
        }
      }
    }
    if (orderCard) orderCard.classList.add('delivering-glow');
    await Promise.all(flyPromises);
    if (!app.autoCooking) return;
    deliverOrder(plan.order.id, { fromAuto: true });
    app.autoCookTimer = setTimeout(stepAutoCook, 340);
    return;
  }

  if (plan.type === 'merge') {
    const fromEl = document.querySelector(`.merge-cell[data-cell-idx="${plan.fromIdx}"]`);
    const toEl = document.querySelector(`.merge-cell[data-cell-idx="${plan.toIdx}"]`);
    await playMergeFlyEffect(fromEl, toEl, plan.itemId, 230);
    if (!app.autoCooking) return;
    tryMergeOrMove(plan.fromIdx, plan.toIdx, { silent: true });
    app.autoCookTimer = setTimeout(stepAutoCook, 170);
    return;
  }

  if (plan.type === 'spawn') {
    const genBtn = document.querySelector(`.gen-btn[data-gen-chain="${plan.chainId}"]`);
    const targetIdx = spawnMergeItem(plan.chainId, { silent: true, skipRender: true });
    if (targetIdx === -1) {
      stopAutoCooking('에너지가 부족해 자동 요리를 멈췄어요!');
      return;
    }
    const spawnedId = app.state.mergeBoard[targetIdx];
    updateMergeDOM();
    const targetCell = document.querySelector(`.merge-cell[data-cell-idx="${targetIdx}"]`);
    if (genBtn && targetCell && spawnedId) {
      targetCell.classList.add('spawning-hide');
      await playMergeFlyEffect(genBtn, targetCell, spawnedId, 210);
      targetCell.classList.remove('spawning-hide');
      targetCell.classList.add('just-merged');
    }
    if (!app.autoCooking) return;
    app.autoCookTimer = setTimeout(stepAutoCook, 150);
    return;
  }

  if (plan.type === 'sell') {
    sellMergeCell(plan.cellIdx, { silent: true });
    app.autoCookTimer = setTimeout(stepAutoCook, 180);
  }
}

function toggleAutoCooking() {
  if (app.autoCooking) {
    audio.pop();
    stopAutoCooking('자동 합치기를 멈췄어요.');
    return;
  }
  app.autoCooking = true;
  app.selectedCell = null;
  audio.chime();
  updateMergeDOM();
  stepAutoCook();
}

function deliverOrder(orderId, opts = {}) {
  const idx = app.state.orders.findIndex(o => o.id === orderId);
  if (idx === -1) return;
  const order = app.state.orders[idx];
  if (!canFulfillOrder(app.state.mergeBoard, order)) return;

  for (const reqId of order.reqs) {
    const pos = app.state.mergeBoard.indexOf(reqId);
    if (pos !== -1) app.state.mergeBoard[pos] = null;
  }

  const starMult = app.state.ownedCats.includes('latte') ? 1.2 : 1.0;
  const nextCombo = Math.min(4, (app.state.orderCombo || 0) + 1);
  app.state.orderCombo = nextCombo;
  const comboMult = getOrderComboMult(nextCombo);

  // v99: 행운 별빛 포션(별 획득 +50%) 반영
  const gainedStars = Math.round(order.rewardStars * starMult * comboMult * getStarGainMultiplier(app.state));

  app.state.stars += gainedStars;
  app.state.stats.ordersCompleted = (app.state.stats.ordersCompleted || 0) + 1;
  app.state.daily.orders = (app.state.daily.orders || 0) + 1;

  const reqNames = order.reqs.map(rid => getMergeItemMeta(rid)?.name || rid).join(' + ');
  const orderCatName = getCatDisplayName(order.catId, app.state);
  logUserActivity('order', `${orderCatName}에게 '${reqNames}' 주문 배달 완료 (${nextCombo}콤보 · ★+${gainedStars})`, { catId: order.catId });

  app.state.orders[idx] = generateOrder(app.state, idx + 1);
  app.selectedCell = null;
  app.lastMergedCell = null;
  audio.fanfare();
  showToast(`배달 완료!${nextCombo >= 2 ? ` (${nextCombo}콤보)` : ''} ★+${gainedStars}`);
  saveState(app.state);
  if (opts.fromAuto || app.activeTab === 'merge') updateMergeDOM();
  else render();
}

function sellMergeCell(cellIdx, opts = {}) {
  const item = app.state.mergeBoard[cellIdx];
  if (!item) return;
  const meta = getMergeItemMeta(item);
  const price = meta ? Math.round(5 * Math.pow(1.9, meta.level - 1)) : 5;
  app.state.mergeBoard[cellIdx] = null;
  app.state.jelly += price;
  app.state.stats.totalJellyEarned += price;
  if (!opts.silent) app.state.orderCombo = 0;
  app.selectedCell = null;
  app.lastMergedCell = null;
  audio.chime();
  if (!opts.silent) showToast(`비우기 완료 · 젤리 +${price}`);
  saveState(app.state);
  updateMergeDOM();
}

// ===== 고양이 쓰다듬기 & 간식 =====
function petCat(catId, fromRoom = true, posPct = null, opts = {}) {
  const cat = CATS.find(c => c.id === catId);
  if (!cat) return;

  audio.pet();
  const now = Date.now();
  const dispName = getCatDisplayName(cat, app.state);
  if (!app.state.catCare) app.state.catCare = {};
  app.state.catCare[catId] = { ...(app.state.catCare[catId] || {}), lastPetAt: now };

  const readyForReward = !app.catPetCooldowns[catId] || now >= app.catPetCooldowns[catId];

  let gainedHeart = 0;
  let gainedExp = 1;
  if (readyForReward) {
    app.catPetCooldowns[catId] = now + 6000;
    gainedHeart = cat.heartPerPet;
    gainedExp = 4;
    // v113: 하트 재화 → 그 고양이의 호감도 XP로 흡수
    addAffection(app.state, catId, gainedHeart);
    app.state.stats.totalPets += 1;
    app.state.daily.pets = (app.state.daily.pets || 0) + 1;
  }
  const expRes = grantCatExp(catId, gainedExp);
  // v109: 쓰다듬기 → 하트 호감도 XP (쿨다운 중엔 +1, 보상 시 +2)
  const affRes = addAffection(app.state, catId, readyForReward ? 2 : 1);

  // v76: 고양이 쓰다듬기 1회 → 일일 퀘스트 진행도
  trackDailyEvent(app.state, 'pet_cat', 1, { noSave: true });

  app.happyCats.add(catId);
  triggerCatAffection(catId, 'wink', 1700);
  clearTimeout(app.happyTimers[catId]);
  app.happyTimers[catId] = setTimeout(() => {
    app.happyCats.delete(catId);
    triggerCatAffection(catId, 'nuzzle', 1400);
  }, 1600);
  if (readyForReward) {
    logUserActivity('pet', `${dispName}를 다정하게 쓰다듬어 줌`, { catId });
  }

  if (fromRoom) {
    const liveM = app.catMotion[`${app.activeFloor}_${catId}`];
    const xPct = liveM ? liveM.x : (posPct ? posPct.xPct : 50);
    const yPct = liveM ? liveM.y : (posPct ? posPct.yPct : 76);
    const quote = cat.quotes[Math.floor(Math.random() * cat.quotes.length)];
    app.speechBubble = { name: dispName, text: quote, xPct, yPct };
    clearTimeout(app.speechTimer);
    app.speechTimer = setTimeout(() => {
      hideSpeechBubble();
    }, 3200);
    render();
    spawnParticle(
      expRes.energyGain > 0
        ? `Lv.UP! ⚡+${expRes.energyGain}`
        : (affRes.leveledUp ? `♥ 호감도 Lv.${affRes.lv}` : (readyForReward ? `호감도 +${2 + gainedHeart}` : '갸르릉 ♪')),
      xPct,
      yPct - 10
    );
  } else {
    if (expRes.energyGain === 0 && !opts.silent) {
      const quote = cat.quotes[Math.floor(Math.random() * cat.quotes.length)];
      showToast(`${dispName}: "${quote}"`);
    }
    // v98: 마을 고양이 쓰다듬기는 월드 DOM 전체를 다시 그리지 않고 숫자·배지만 제자리 갱신
    // (innerHTML 재생성은 배경 <img> 를 전부 다시 꽂아 탭할 때마다 화면이 깜빡였다)
    refreshWorldAfterPet();
  }
  // v119: 탭/쓰다듬기 순간 쫀득한 젤리 바운스 (실내·마을 고양이 모두, 렌더 뒤 요소 기준으로 발동)
  bounceCat(catId);
  saveState(app.state);
}

function petAllCats() {
  if (app.allPetCooldown > 0) return;
  audio.chime();
  const now = Date.now();
  if (!app.state.catCare) app.state.catCare = {};
  let totalH = 0;
  app.state.ownedCats.forEach(catId => {
    const cat = CATS.find(c => c.id === catId);
    if (!cat) return;
    totalH += cat.heartPerPet;
    app.state.catCare[catId] = { ...(app.state.catCare[catId] || {}), lastPetAt: now };
    app.state.stats.totalPets += 1;
    app.state.daily.pets = (app.state.daily.pets || 0) + 1;
    app.happyCats.add(catId);
    triggerCatAffection(catId, 'jump', 2200);
  });
  absorbHearts(app.state, totalH); // v113: 하트 → 보유 고양이 호감도 XP
  const expRes = grantCatExp(app.state.ownedCats, 5);
  // v109: 모두 쓰담 → 보유 고양이 하트 호감도 +2
  addAffectionToOwned(app.state, 2);
  app.allPetCooldown = 12;
  // v76: 모두 쓰담 → 쓰다듬은 고양이 수만큼 일일 퀘스트 진행도
  trackDailyEvent(app.state, 'pet_cat', app.state.ownedCats.length, { noSave: true });
  logUserActivity('pet', `셰어하우스 고양이 가족 모두를 쓰다듬어 줌 (호감도 +${totalH})`);

  app.speechBubble = { name: '셰어하우스 냥이들', text: '다 같이 갸르릉~ 컨디션 최고다옹!', xPct: 50, yPct: 68 };
  clearTimeout(app.speechTimer);
  app.speechTimer = setTimeout(() => {
    hideSpeechBubble();
    app.happyCats.clear();
  }, 2400);

  render();
  bounceAllCats(); // v119: 모두 쓰담 → 실내 고양이 전원 젤리 바운스
  spawnParticle(
    expRes.energyGain > 0 ? `모두 쓰담 호감도+${totalH} · 최대⚡+${expRes.energyGain}` : `모두 쓰담 호감도+${totalH}`,
    50,
    56
  );
  saveState(app.state);
}

function giveSnack(snackId) {
  const sn = SNACKS.find(s => s.id === snackId);
  if (!sn) return;
  if (app.state.jelly < sn.cost) {
    audio.miss();
    showToast('발바닥 젤리가 조금 부족해요.');
    return;
  }
  audio.chime();
  const now = Date.now();
  const focusCatId = app.snackTargetCatId || 'all';
  const dateKey = getKstDateKey();
  if (!app.state.catCare) app.state.catCare = {};
  app.state.jelly -= sn.cost;
  // v113: 하트는 소비처가 없어 호감도 XP로 흡수 — 간식 호감도는 applySnackRewards 가 그대로 지급
  app.state.stats.snacksGiven += 1;
  app.state.daily.snacks = (app.state.daily.snacks || 0) + 1;
  // v76: 고양이 간식 주기 1회 → 일일 퀘스트 진행도
  trackDailyEvent(app.state, 'merge_or_snack', 1, { noSave: true });

  // v109: 보유 고양이 모두에게 간식 지급(기존 호환) + 취향 간식 고양이는 EXP ×1.5 · 호감도 ×2
  ensureDailyFavRequest(app.state, dateKey, CATS, SNACKS);
  const prevLv = {};
  app.state.ownedCats.forEach(id => { prevLv[id] = getCatLevelInfo(app.state.catExp?.[id] || 0).lv; });
  const snackRes = applySnackRewards(app.state, sn, CATS);
  const leveledUpCats = [];
  app.state.ownedCats.forEach(id => {
    const lv = getCatLevelInfo(app.state.catExp?.[id] || 0).lv;
    if (lv > prevLv[id]) leveledUpCats.push({ catId: id, name: getCatDisplayName(id, app.state), lv, diff: lv - prevLv[id] });
  });
  const totalLevelUps = leveledUpCats.reduce((n, c) => n + c.diff, 0);
  const energyGain = totalLevelUps * 2;
  const maxE = getMaxEnergy(app.state);
  if (energyGain > 0) app.state.energy = Math.min(maxE, (app.state.energy || 0) + energyGain);

  const favCats = snackRes.favCats;
  const favNames = favCats.map(id => getCatDisplayName(id, app.state));
  const focusCat = focusCatId !== 'all' ? CATS.find(c => c.id === focusCatId) : null;
  const focusIsFav = !!(focusCat && favCats.includes(focusCat.id));

  app.state.ownedCats.forEach(id => {
    app.state.catCare[id] = { lastFedAt: now, lastPetAt: now };
    app.happyCats.add(id);
    triggerCatAffection(id, 'wink', 2200);
  });

  // v109: 오늘의 부탁 완료 판정 (부탁한 간식을 주면 자동 완료 — 별·젤리·호감도 대폭 상승 + 답례 한마디)
  let favDone = null;
  let seasonFav = null;
  const favReq = app.state.dailyFavRequest;
  if (favReq && !favReq.completed && favReq.snackName === sn.name) {
    const reqCat = CATS.find(c => c.id === favReq.catId) || null;
    const done = completeDailyFavRequest(app.state, sn, dateKey, {
      starMult: getStarGainMultiplier(app.state),
      jellyMult: getWeatherJellyMultiplier(),
      now
    });
    if (done.ok) {
      favDone = { ...done, cat: reqCat, lines: getFavLines(reqCat) };
      // v112: 오늘의 부탁 완료 → 시즌 포인트 +30
      seasonFav = seasonSyncPoints(now);
    }
  }

  logUserActivity('snack', `${favCats.length ? `${favNames.join('·')} 취향 간식! ` : ''}고양이들에게 맛있는 '${sn.name}' 간식을 챙겨줌${favDone ? ' · 오늘의 부탁 완료!' : ''}`);
  app.showSnacks = false;
  app.snackTargetCatId = 'all';

  // 말풍선: 오늘의 부탁 완료 > 선택 고양이 취향 > 취향 고양이 > 기본
  if (favDone) {
    app.speechBubble = { name: getCatDisplayName(favDone.catId, app.state), text: favDone.lines.thanks, xPct: 50, yPct: 68 };
  } else if (focusIsFav) {
    const favQuote = focusCat.quotes[Math.floor(Math.random() * focusCat.quotes.length)];
    app.speechBubble = { name: getCatDisplayName(focusCat, app.state), text: `'${sn.name}' 내가 제일 좋아하는 간식이다옹! ♥ ${favQuote}`, xPct: 50, yPct: 68 };
  } else if (favCats.length) {
    app.speechBubble = { name: favNames.join('·'), text: `'${sn.name}' 우리 취향 간식이다옹! ♥ 최고다냥!`, xPct: 50, yPct: 68 };
  } else {
    app.speechBubble = { name: '냥이들', text: `${sn.name} 최고다옹! 수익 ×1.4 컨디션 발동!`, xPct: 50, yPct: 68 };
  }
  clearTimeout(app.speechTimer);
  app.speechTimer = setTimeout(() => {
    hideSpeechBubble();
    app.happyCats.clear();
  }, 2600);

  if (favDone) {
    audio.fanfare();
    openRewardModal({
      hero: '💌',
      badge: '오늘의 부탁 완료',
      title: `${getCatDisplayName(favDone.catId, app.state)}의 부탁을 들어줬어요!`,
      desc: `“${favDone.lines.thanks}” · 하트 호감도 +${favDone.affection}${seasonGainSuffix(seasonFav)}`,
      stars: favDone.stars,
      jelly: favDone.jelly,
      btnText: '기쁘다옹!'
    });
  } else if (energyGain > 0) {
    audio.fanfare();
    const first = leveledUpCats[0];
    const msg = leveledUpCats.length === 1
      ? `🎉 ${first.name} 친밀도 Lv.${first.lv} 달성! 최대 에너지 영구 +${energyGain} (⚡${maxE})`
      : `🎉 고양이 ${leveledUpCats.length}마리 친밀도 레벨업! 최대 에너지 영구 +${energyGain} (⚡${maxE})`;
    showToast(msg);
  } else {
    showToast(`포만감 100% 회복 · EXP +${sn.exp}${favCats.length ? ` · ♥ 취향(${favNames.join('·')}) EXP ×1.5` : ''} · 호감도 +${sn.hearts}`);
  }
  if (favCats.length) spawnParticle('♥ 취향 간식!', 50, 56);
  saveState(app.state);
  render();
}

// ===== 모바일 스크롤 방해 없는 드래그 & 탭 머지 포인터 지원 =====
document.addEventListener('pointerdown', (e) => {
  const cell = e.target.closest('.merge-cell');
  if (!cell) return;
  const idx = Number(cell.dataset.cellIdx);
  if (!app.state.mergeBoard[idx]) return;
  app.dragInfo = { fromIdx: idx, x: e.clientX, y: e.clientY, wasSelected: app.selectedCell === idx };
});

document.addEventListener('pointercancel', () => {
  app.dragInfo = null;
});

document.addEventListener('pointerup', (e) => {
  if (!app.dragInfo) return;
  const { fromIdx, x, y, wasSelected } = app.dragInfo;
  app.dragInfo = null;
  const dx = e.clientX - x;
  const dy = e.clientY - y;
  const dist = Math.hypot(dx, dy);

  if (dist >= 18 && (wasSelected || Math.abs(dx) >= Math.abs(dy) * 0.75)) {
    const targetEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('.merge-cell');
    if (targetEl) {
      const toIdx = Number(targetEl.dataset.cellIdx);
      if (toIdx !== fromIdx) {
        app.justDragged = true;
        setTimeout(() => { app.justDragged = false; }, 120);
        tryMergeOrMove(fromIdx, toIdx);
      }
    }
  }
});

// ===== 모달 닫기 헬퍼 =====
function closeActiveModal() {
  if (!app.modal) return;
  const thenOpen = app.modal.thenOpen || '';
  if (app.modal.type === 'cat-chat') {
    app.secretChats = {};
  }
  const prevType = app.modal.type;
  if (prevType === 'daily-news') {
    app.pendingStartupModals = (app.pendingStartupModals || []).filter(t => t !== 'news');
  }
  if (prevType === 'geo-notice' && !safeLocalGet(GEO_NOTICE_STORAGE_KEY)) {
    // 버튼 선택 없이 닫힘(배경 터치·Esc) → 다시 묻지 않도록 건너뜀으로 기록하고 위치 정보는 꺼짐으로 둔다
    safeLocalSet(GEO_NOTICE_STORAGE_KEY, 'dismissed');
    safeLocalSet(GEO_ENABLED_STORAGE_KEY, 'off');
  }
  if (prevType === 'nick-onboard' && !safeLocalGet(VISIT_NICK_ONBOARDED_KEY)) {
    // 버튼 없이 닫힘(배경 터치·Esc)도 건너뛰기로 보고 다시 묻지 않는다
    markNicknameOnboarded();
  }
  if (prevType === 'zone-activity') {
    // v99: 진행 중인 낚시·공연 타이머와 임시 결과를 정리 (보상은 이미 반영된 것만 유지)
    clearZoneActivityTimers();
    app.zoneActivity = createZaUi();
  }
  if (prevType === 'zone-codex') {
    // v100: 존 활동 모달에서 도감을 열었으면 닫을 때 그 모달로 되돌아간다
    const ret = app.modal && app.modal.returnTo;
    app.zoneCodexFresh = [];
    if (ret && ret.type === 'zone-activity') {
      app.modal = ret;
      renderModal();
      return;
    }
  }
  if (prevType === 'zone-event') app.zoneEventResult = null;
  if (prevType === 'zone-quest') {
    // v102: 존 활동 모달에서 퀘스트를 열었으면 닫을 때 그 모달로 되돌아간다
    const ret = app.modal && app.modal.returnTo;
    app.zoneQuestResult = null;
    if (ret && ret.type === 'zone-activity') {
      app.modal = ret;
      renderModal();
      return;
    }
  }
  app.modal = null;
  if (prevType === 'arcade-result') {
    stopArcadeGame();
    app.activeArcadeId = null;
  } else if (app.activeTab === 'minigame' && app.activeArcadeId) {
    // v140: 플레이 중 연 랭킹 모달만 닫은 것 — 게임을 유지하고 멈춰 둔 루프를 그 자리에서 다시 돌린다
    if (isArcadeRunActive()) {
      renderModal();
      if (app.arcadeModalPaused) {
        app.arcadeModalPaused = false;
        const sess = getArcadeSession();
        if (sess && !app.arcadeOverlay) sess.resume();
      } else if (app.arcadeOverlay) {
        syncArcadePauseUI();
      }
      return;
    }
    stopArcadeGame();
    app.activeArcadeId = null;
  }
  render();
  showNextStartupModal();
  // v111: 오늘의 추억 보상 모달을 닫으면 사진첩을 바로 열어 준다
  if (thenOpen === 'photo-album') openPhotoAlbum();
  // v112: 시즌 보상 '모두 받기' 결과 모달을 닫으면 시즌 패스를 다시 열어 준다
  else if (thenOpen === 'season-pass') { app.modal = { type: 'season-pass' }; renderModal(); }
}

// ===== v100: 새 수집품 도감 등록 알림 =====
function announceNewCodex(newCodex) {
  if (!Array.isArray(newCodex) || !newCodex.length) return;
  const names = newCodex.map(i => `${i.icon} ${i.name}`).join(', ');
  showToast(`📖 도감 신규 등록! ${names}`);
}

// ===== v99: 존 DLC 전용 활동 도우미 (낚시 타이밍 · 노래방 리듬 탭 · 마을 버프 칩 제자리 갱신) =====
function clearZoneActivityTimers() {
  if (!app.zoneActivity) return;
  clearTimeout(app.zoneActivity.fishTimer);
  clearTimeout(app.zoneActivity.karaokeTimer);
  app.zoneActivity.fishTimer = null;
  app.zoneActivity.karaokeTimer = null;
  app.zoneActivity.fishStartAt = 0;
  app.zoneActivity.karaoke = null;
}

// 낚시: 1.5초 동안 마커가 0→100%→0%로 핑퐁. 가운데 반짝 구역(±)에 가까울수록 희귀 확률 UP
function finishFishingTap(auto) {
  const start = app.zoneActivity.fishStartAt;
  if (!start) return;
  clearTimeout(app.zoneActivity.fishTimer);
  app.zoneActivity.fishTimer = null;
  const elapsed = Math.max(0, Math.min(FISHING_WINDOW_MS, Date.now() - start));
  const t = elapsed / FISHING_WINDOW_MS;
  const pos = t <= 0.5 ? t * 2 : (1 - t) * 2;
  const accuracy = Math.max(0, 1 - Math.abs(pos - 0.5) * 2);
  app.zoneActivity.fishStartAt = 0;
  const res = resolveFishing(app.state, accuracy, Date.now());
  if (!res.ok) {
    audio.miss();
    showToast(res.reason === 'energy' ? '마법 에너지가 부족해요!' : '지금은 낚시할 수 없어요!');
    renderModal();
    return;
  }
  const st = ensureZoneDlcState(app.state).stats.tent;
  const tier = auto
    ? '낚싯대를 늦게 당겼어요. '
    : res.bigBonus ? '빅 찬스 성공! ' : accuracy >= 0.4 ? '좋은 타이밍! ' : '아쉬운 타이밍이었지만… ';
  if (res.fish.id === 'fish_gold') audio.fanfare(); else audio.chime();
  announceNewCodex(res.newCodex);
  app.zoneActivity.result = {
    zoneId: 'tent', tone: 'good', icon: res.fish.icon,
    title: `${res.fish.name}를 낚았어요!`,
    sub: `${tier}${res.fish.desc} · 누적 낚시 ${st.fished}회 · 보유 ×${res.count}`,
    codexNew: res.newCodex
  };
  logUserActivity('zone', `캠핑장 호수에서 '${res.fish.name}'을 낚았어요!`);
  saveState(app.state);
  updateHeaderOnly();
  syncZoneActivityChipsDOM();
  renderModal();
}

// 노래방: 7초 공연 시작 — 전체 innerHTML 재렌더 없이 CSS 진행바만 움직이고 판정은 DOM만 제자리 갱신
function startKaraokePerformance() {
  clearTimeout(app.zoneActivity.karaokeTimer);
  const notes = KARAOKE_NOTE_TIMES.map(() => ({ hit: false, miss: false, judge: '' }));
  app.zoneActivity.karaoke = { startAt: Date.now(), notes, score: 0, combo: 0, maxCombo: 0 };
  app.zoneActivity.karaokeResult = null;
  app.zoneActivity.result = null;
  renderModal();
  app.zoneActivity.karaokeTimer = setTimeout(() => finishKaraokePerformance(), KARAOKE_DURATION_MS + 60);
}

function handleKaraokeTap() {
  const perf = app.zoneActivity.karaoke;
  if (!perf) return;
  const elapsed = Date.now() - perf.startAt;
  if (elapsed < 0 || elapsed > KARAOKE_DURATION_MS + 120) return;
  let bestIdx = -1;
  let bestDelta = Infinity;
  KARAOKE_NOTE_TIMES.forEach((t, i) => {
    const st = perf.notes[i];
    if (st.hit || st.miss) return;
    const delta = Math.abs(elapsed - t * KARAOKE_DURATION_MS);
    if (delta < bestDelta) { bestDelta = delta; bestIdx = i; }
  });
  if (bestIdx < 0) return;
  const judgeEl = document.getElementById('zaKJudge');
  if (bestDelta > KARAOKE_GOOD_MS) {
    if (judgeEl) {
      judgeEl.textContent = elapsed < KARAOKE_NOTE_TIMES[bestIdx] * KARAOKE_DURATION_MS ? '조금 더 기다려요~' : '아쉬워요!';
      judgeEl.className = 'za-k-judge miss';
    }
    return;
  }
  const st = perf.notes[bestIdx];
  const perfect = bestDelta <= KARAOKE_PERFECT_MS;
  st.hit = true;
  st.judge = perfect ? 'perfect' : 'good';
  perf.score += perfect ? 2 : 1;
  perf.combo += 1;
  perf.maxCombo = Math.max(perf.maxCombo, perf.combo);
  const noteEl = document.querySelector(`.za-k-note[data-note-idx="${bestIdx}"]`);
  if (noteEl) {
    noteEl.classList.add('is-hit', st.judge);
    noteEl.textContent = perfect ? '★' : '♪';
  }
  const scoreEl = document.getElementById('zaKScore');
  if (scoreEl) scoreEl.textContent = String(perf.score);
  const comboEl = document.getElementById('zaKCombo');
  if (comboEl) comboEl.textContent = String(perf.combo);
  if (judgeEl) {
    judgeEl.textContent = perfect ? 'PERFECT! ✨' : 'GOOD! 🎵';
    judgeEl.className = `za-k-judge ${st.judge}`;
  }
  if (perfect) audio.chime(); else audio.pop();
}

function finishKaraokePerformance() {
  clearTimeout(app.zoneActivity.karaokeTimer);
  app.zoneActivity.karaokeTimer = null;
  const perf = app.zoneActivity.karaoke;
  if (!perf) return;
  perf.notes.forEach(st => { if (!st.hit) st.miss = true; });
  app.zoneActivity.karaoke = null;
  const res = finishKaraoke(app.state, perf.score, Date.now());
  if (!res.ok) {
    audio.miss();
    showToast(res.reason === 'cooldown' ? `목이 쉬었어요! ${Math.ceil(res.remainMs / 1000)}초 후 다시 불러요.` : '공연을 마무리하지 못했어요.');
    renderModal();
    return;
  }
  if (res.grade.grade === 'S' || res.grade.grade === 'A') audio.fanfare(); else audio.chime();
  announceNewCodex(res.newCodex);
  app.zoneActivity.karaokeResult = { ...res, maxCombo: perf.maxCombo, score: perf.score };
  logUserActivity('zone', `노래방 응원 미니공연 ${res.grade.grade}등급 (${perf.score}점) · ★+${res.starsGained} · 전체 수익 +${Math.round((res.grade.buffMult - 1) * 100)}%`);
  saveState(app.state);
  updateHeaderOnly();
  syncVillageBuffUI();
  syncZoneActivityChipsDOM();
  renderModal();
}

function updateVillageRateBadge() {
  const rateEl = document.querySelector('.wm-house-landmark .rate-badge');
  if (rateEl) rateEl.innerHTML = `${nicon('paw')} +${getIncomePerSec(app.state)}/s`;
}

// 메인 마을 셰어하우스의 활성 버프 칩을 월드 전체 재렌더 없이 제자리에서 맞춘다
function syncVillageBuffUI() {
  const roof = document.querySelector('.wm-house-landmark .wm-house-roof');
  if (!roof) return;
  const buffs = getActiveBuffs(app.state);
  let box = document.getElementById('wmBuffChips');
  if (!buffs.length) {
    if (box) box.remove();
    updateVillageRateBadge();
    return;
  }
  if (!box) {
    box = document.createElement('div');
    box.id = 'wmBuffChips';
    box.className = 'wm-buff-chips';
    roof.appendChild(box);
  }
  const sig = buffs.map(b => `${b.id}:${b.mult}:${b.endsAt}`).join('|');
  if (box.dataset.sig !== sig) {
    box.innerHTML = renderActiveBuffChipsInner(app.state);
    iconifyEmojiInDom(box);
    box.dataset.sig = sig;
  }
  updateVillageRateBadge();
}

// v104: 존 원목 간판의 `!` 배지 — 존 활동(조제/낚시/공연/뽑기 가능) 또는 마스코트 퀘스트 보상 대기 시에만 표시
function syncZoneSignBadges(now = Date.now()) {
  document.querySelectorAll('.zone-sign[data-zone]').forEach(btn => {
    const zoneId = btn.dataset.zone;
    const badgeEl = btn.querySelector('[data-zone-sign-badge]');
    if (!badgeEl) return;
    const ab = getZoneActivityChipBadge(app.state, zoneId, now);
    const qs = getZoneQuestZoneSummary(app.state, zoneId);
    const show = !!((ab && ab.tone !== 'wait') || (qs && qs.readyCount > 0));
    if (badgeEl.hidden === show) badgeEl.hidden = !show;
  });
}

// 각 존 활동 칩의 동적 배지(조제 가능/낚시 가능/공연 가능/무료 1회/쿨타임 초)를 제자리 갱신
function syncZoneActivityChipsDOM() {
  const now = Date.now();
  syncZoneSignBadges(now);
  document.querySelectorAll('.zone-activity-chip').forEach(chipBtn => {
    const zoneId = chipBtn.dataset.zone;
    const badge = getZoneActivityChipBadge(app.state, zoneId, now);
    const el = chipBtn.querySelector('[data-za-chip-badge]');
    if (!el || !badge) return;
    if (el.textContent !== badge.text) el.textContent = badge.text;
    el.classList.toggle('ready', badge.tone === 'ready');
    el.classList.toggle('free', badge.tone === 'free');
    el.classList.toggle('wait', badge.tone === 'wait');
  });
}

// 1초 틱: 일일 무료 리셋·만료 버프 정리·버프 카운트다운·쿨타임 버튼 갱신 (월드 innerHTML 재렌더 없음)
function syncZoneDlcTick() {
  const now = Date.now();
  let stateChanged = false;
  if (ensureZoneDlcDaily(app.state, now)) stateChanged = true;
  if (pruneExpiredBuffs(app.state, now) > 0) stateChanged = true;
  if (syncZoneQuestReady(app.state)) stateChanged = true;

  document.querySelectorAll('[data-buff-ends]').forEach(el => {
    const ends = Number(el.dataset.buffEnds) || 0;
    const timeEl = el.querySelector('[data-buff-time]');
    if (timeEl) timeEl.textContent = formatBuffRemaining(ends - now);
  });

  syncZoneActivityChipsDOM();
  syncZoneQuestUI(now);
  if (stateChanged) {
    syncVillageBuffUI();
    if (app.modal && app.modal.type === 'zone-activity' && !app.zoneActivity.karaoke && !app.zoneActivity.fishStartAt) renderModal();
  } else {
    updateVillageRateBadge();
  }

  let needRerender = false;
  document.querySelectorAll('[data-za-cd-until]').forEach(el => {
    const until = Number(el.dataset.zaCdUntil) || 0;
    const remain = until - now;
    if (remain > 0) {
      el.textContent = `${el.dataset.zaCdPrefix || '잠시 후'} ${Math.ceil(remain / 1000)}${el.dataset.zaCdSuffix || 's'}`;
    } else {
      needRerender = true;
    }
  });
  if (needRerender && app.modal && app.modal.type === 'zone-activity' && !app.zoneActivity.karaoke && !app.zoneActivity.fishStartAt) {
    renderModal();
  }
}

// ===== v102: 마스코트 스토리 퀘스트 — 마스코트/버튼 배지·진행도 제자리 동기화 =====
function syncZoneQuestUI() {
  document.querySelectorAll('[data-mascot-quest-badge]').forEach(el => {
    const zoneId = el.dataset.mascotQuestBadge;
    const zs = getZoneQuestZoneSummary(app.state, zoneId);
    el.hidden = !(zs && zs.readyCount > 0);
  });
  document.querySelectorAll('.zone-mascot[data-mascot-zone]').forEach(el => {
    const zs = getZoneQuestZoneSummary(app.state, el.dataset.mascotZone);
    el.classList.toggle('has-quest-ready', !!(zs && zs.readyCount > 0));
  });
  syncZoneSignBadges();
  document.querySelectorAll('.za-quest-btn').forEach(btn => {
    const zs = getZoneQuestZoneSummary(app.state, btn.dataset.zone);
    if (!zs) return;
    const hasReady = zs.readyCount > 0;
    let badge = btn.querySelector('[data-zone-quest-badge]');
    if (hasReady && !badge) {
      btn.insertAdjacentHTML('beforeend', '<span class="za-quest-badge" data-zone-quest-badge>!</span>');
    } else if (!hasReady && badge) {
      badge.remove();
    }
    btn.classList.toggle('has-ready', hasReady);
    const prog = btn.querySelector('.za-quest-btn-prog');
    if (prog) {
      if (zs.cleared) prog.innerHTML = nicon('check');
      else prog.textContent = `${zs.claimedCount}/${zs.total}`;
    }
  });
}

// ===== v101: 돌발 깜짝 이벤트 — 배지·칩·안내 칩을 월드 재렌더 없이 제자리 동기화 =====
function syncZoneEventCountdowns(now) {
  document.querySelectorAll('[data-event-ends]').forEach(el => {
    const ends = Number(el.dataset.eventEnds) || 0;
    const text = formatEventRemaining(ends - now);
    if (el.textContent !== text) el.textContent = text;
  });
}

function syncZoneEventUI(now = Date.now()) {
  const active = getActiveZoneEvent(app.state, now);
  const activeZoneId = active ? active.zoneId : null;

  // 1) 하단 독 존 탭 `!` 배지
  document.querySelectorAll('#bottomNavDock .zone-dock-btn').forEach(btn => {
    const badge = btn.querySelector('[data-zone-event-badge]');
    if (badge) badge.hidden = !(activeZoneId && btn.dataset.zone === activeZoneId);
  });

  // 2) 존 안 `✨ 이벤트 참여` 칩 — 끝난/바뀐 이벤트 칩은 제거하고 활성 존에 없으면 제자리 삽입
  document.querySelectorAll('.zone-event-chip').forEach(chip => {
    if (!active || chip.dataset.zone !== activeZoneId || chip.dataset.eventId !== active.id) chip.remove();
  });
  if (active) {
    const strip = document.querySelector(`.zone-strip.zone-${activeZoneId}`);
    if (strip && !strip.querySelector('.zone-event-chip')) {
      strip.insertAdjacentHTML('beforeend', renderZoneEventChip(app.state, activeZoneId, now));
    }
  }

  // 3) 메인 마을 1줄 안내 칩
  const slot = document.getElementById('wmEventBannerSlot');
  if (slot) {
    const sig = active ? active.id : '';
    if (slot.dataset.sig !== sig) {
      slot.innerHTML = renderVillageEventBanner(app.state, now);
      slot.dataset.sig = sig;
      // v139: 배너가 나타나거나 사라지면 4버튼 줄 위치를 배너 바로 아래(또는 헤더 바로 아래)로 다시 맞춘다
      syncHudTopLayout();
    }
  }
  syncZoneEventCountdowns(now);
}

function syncZoneEventTick() {
  const now = Date.now();
  const res = tickZoneEvents(app.state, now);
  if (res.changed) {
    saveState(app.state);
    syncZoneEventUI(now);
    if (app.modal && app.modal.type === 'zone-event' && !app.zoneEventResult) renderModal();
  } else {
    syncZoneEventCountdowns(now);
  }
}

// ===== 글로벌 클릭 이벤트 위임 =====
document.addEventListener('click', (e) => {
  if (app.state.settings.sound && !audio.bgmPlaying) {
    audio.startBgm();
  }

  // 월드맵 드래그/핀치 직후 발생하는 오클릭 방지
  if (e.target.closest('#worldRoot') && Date.now() < worldCam.lastClickBlockedUntil) {
    return;
  }

  if (e.target && e.target.dataset && e.target.dataset.modalBackdrop === 'true') {
    audio.pop();
    closeActiveModal();
    return;
  }

  if (e.target && e.target.dataset && e.target.dataset.overlayBackdrop === 'true') {
    // v140: 미니게임 플레이 중 배경을 누르면 바로 닫지 않고 자동 저장 + 일시정지 오버레이
    if (isArcadeRunActive()) {
      enterArcadePause('back', 'back');
      return;
    }
    audio.pop();
    switchTab('room');
    return;
  }

  const btn = e.target.closest('[data-action]');
  if (btn) {
    const action = btn.dataset.action;

    switch (action) {
      case 'open-world-panel':
        audio.pop();
        switchTab(btn.dataset.panel || 'merge');
        return;

      case 'pet-world-cat': {
        // v79: 마을 배경을 산책하는 고양이를 톡 누르면 기존 쓰다듬기 규칙(6초 쿨다운) 그대로 반응
        const worldCatId = btn.dataset.worldCat;
        const worldCat = CATS.find(c => c.id === worldCatId);
        if (!worldCat || !app.state.ownedCats.includes(worldCatId)) return;
        const petNow = Date.now();
        const petReady = !app.catPetCooldowns[worldCatId] || petNow >= app.catPetCooldowns[worldCatId];
        const jellyBonus = petReady ? 1 : 0;
        if (jellyBonus) app.state.jelly += jellyBonus;
        petCat(worldCatId, false, null, { silent: true });
        const worldQuote = worldCat.quotes[Math.floor(Math.random() * worldCat.quotes.length)];
        reactWorldCat(worldCatId, worldQuote, {
          name: getCatDisplayName(worldCat, app.state),
          jellyBonus
        });
        return;
      }

      case 'close-overlay':
        // v140: 미니게임 플레이 중 닫기(×) → 바로 리셋·이탈하지 않고 자동 저장 + 일시정지 오버레이
        if (isArcadeRunActive()) {
          enterArcadePause('back', 'back');
          return;
        }
        audio.pop();
        switchTab('room');
        return;

      case 'go-home':
        // v81: 좌상단 로고 클릭 → 어느 화면에서든 마을 초기 화면으로 즉시 복귀
        audio.pop();
        goHomeScreen();
        return;

      case 'world-reset-cam':
        audio.pop();
        focusWorldLandmark('room');
        return;

      case 'open-cat-chat':
        audio.pop();
        app.modal = { type: 'cat-chat' };
        renderModal();
        setTimeout(() => document.getElementById('catChatInput')?.focus(), 80);
        return;

      case 'open-photo-card':
        audio.pop();
        app.photoCard.dataUrl = '';
        app.photoCard.fileName = '';
        app.photoCard.meta = null;
        app.photoCard.canvas = null;
        app.photoCard.saved = false;
        app.modal = { type: 'photo-card' };
        renderModal();
        refreshPhotoCard();
        return;

      // ===== v111: 포토카드 사진첩(앨범) · 추억 보상 =====
      case 'open-photo-album':
        audio.pop();
        openPhotoAlbum();
        return;

      case 'photo-save-album':
        saveCurrentPhotoToAlbum();
        return;

      case 'filter-photo-month': {
        audio.pop();
        app.photoAlbum.monthFilter = btn.dataset.month || 'all';
        renderModal();
        return;
      }

      case 'open-photo-viewer': {
        const pid = btn.dataset.photoId || '';
        if (!app.photoAlbum.items.some(x => x.id === pid)) return;
        audio.pop();
        app.photoAlbum.viewerId = pid;
        app.photoAlbum.confirmDelete = false;
        app.modal = { type: 'photo-viewer' };
        renderModal();
        return;
      }

      case 'photo-viewer-back':
        audio.pop();
        app.photoAlbum.viewerId = '';
        app.photoAlbum.confirmDelete = false;
        app.modal = { type: 'photo-album' };
        renderModal();
        return;

      case 'photo-viewer-delete':
        audio.pop();
        app.photoAlbum.confirmDelete = true;
        renderModal();
        return;

      case 'photo-viewer-delete-cancel':
        audio.pop();
        app.photoAlbum.confirmDelete = false;
        renderModal();
        return;

      case 'photo-viewer-delete-confirm':
        deletePhotoAlbumItem(btn.dataset.photoId || app.photoAlbum.viewerId);
        return;

      case 'photo-viewer-download': {
        const item = app.photoAlbum.items.find(x => x.id === app.photoAlbum.viewerId);
        if (item) {
          downloadPhotoAlbumItem(item).then(ok => {
            if (ok) { audio.chime(); showToast('📸 사진을 PNG로 다시 저장했어요!'); }
            else showToast('사진을 저장하지 못했어요.');
          });
        }
        return;
      }

      case 'photo-viewer-share': {
        const item = app.photoAlbum.items.find(x => x.id === app.photoAlbum.viewerId);
        if (item) sharePhotoAlbumItem(item);
        return;
      }

      case 'cycle-weather-fx': {
        // v78: 시간 배지 클릭 → 날씨 연출 미리보기 순환 (자동·맑음·흐림·비·눈·노을·밤·끔)
        audio.pop();
        const next = cycleWeatherPreview();
        showToast(next.toast);
        return;
      }

      case 'select-photo-frame': {
        const frameId = btn.dataset.frame || '';
        const frameDef = PHOTO_CARD_FRAMES.find(f => f.id === frameId);
        if (!frameDef) return;
        // v112: 시즌 한정 액자는 시즌 패스 Lv.10 보상으로 해금했을 때만 선택 가능
        if (frameDef.season && !isSeasonFrameUnlocked(app.state, frameId)) {
          audio.miss();
          showToast('🔒 시즌 패스 Lv.10 보상을 받으면 쓸 수 있는 시즌 액자예요!');
          return;
        }
        audio.pop();
        app.photoCard.frame = frameId;
        safeLocalSet(PHOTO_FRAME_KEY, frameId);
        document.querySelectorAll('.photo-frame-pill').forEach(b => {
          const on = b.dataset.frame === frameId;
          b.classList.toggle('active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        const card = document.querySelector('.photo-card-modal');
        if (card) card.dataset.photoFrame = frameId;
        refreshPhotoCard();
        return;
      }

      case 'photo-download': {
        if (downloadPhotoCardPng()) {
          audio.chime();
          showToast('📸 포토카드 PNG를 저장했어요!');
        }
        return;
      }

      case 'photo-share':
        sharePhotoCard();
        return;

      case 'select-chat-cat':
        audio.pop();
        app.chatCatId = btn.dataset.catId;
        renderModal();
        return;

      case 'send-cat-chat':
        sendCatChatMessage();
        return;

      case 'toggle-chat-secret':
        audio.pop();
        app.chatSecretMode = !app.chatSecretMode;
        if (!app.chatSecretMode) app.secretChats = {};
        showToast(app.chatSecretMode
          ? '🔒 비밀 대화 ON · 창을 닫으면 대화가 사라져요'
          : '일반 대화 모드로 돌아왔어요');
        renderModal();
        return;

      case 'clear-cat-chat': {
        const cid = btn.dataset.catId;
        if (app.chatSecretMode) {
          if (app.secretChats[cid]) app.secretChats[cid] = [];
        } else if (app.state.catChats && app.state.catChats[cid]) {
          app.state.catChats[cid] = [];
          saveState(app.state);
        }
        audio.pop();
        renderModal();
        return;
      }

      case 'preview-furn': {
        const id = btn.dataset.furnId;
        audio.pop();
        app.previewFurnId = app.previewFurnId === id ? null : id;
        render();
        return;
      }

      case 'open-limited-shop':
        audio.pop();
        // v76: 오늘의 한정 상점 열기 1회 → 일일 퀘스트 진행도
        trackDailyEvent(app.state, 'decor_or_shop', 1);
        app.modal = { type: 'limited-shop' };
        renderModal();
        return;

      case 'buy-limited': {
        const kind = btn.dataset.kind;
        const itemId = btn.dataset.itemId;
        const dateKey = getKstDateKey();
        const offer = getDailyLimitedOffers(dateKey).find(o => o.kind === kind && o.item.id === itemId);
        if (!offer) {
          audio.miss();
          showToast('오늘의 한정 상품이 바뀌었어요. 다시 열어 주세요!');
          renderModal();
          return;
        }
        const item = offer.item;
        const isFurniture = kind === 'furniture';
        const owned = isFurniture
          ? app.state.ownedFurniture.includes(item.id)
          : getCostumeInventoryInfo(item.id, app.state).owned > 0;
        if (owned) {
          audio.miss();
          showToast('이미 보유한 아이템이에요!');
          renderModal();
          return;
        }
        if (isLimitedBoughtToday(app.state, item.id, dateKey)) {
          audio.miss();
          showToast('오늘은 이미 구매했어요. 내일 새 한정 상품을 기다려 주세요!');
          renderModal();
          return;
        }
        const price = getItemPrice(offer);
        const curJelly = app.state.jelly || 0;
        const curStars = app.state.stars || 0;
        if (curJelly < price.jelly || curStars < price.stars) {
          audio.miss();
          const lacks = [];
          if (curJelly < price.jelly) lacks.push(`발바닥 젤리 ${formatNum(price.jelly - curJelly)}개`);
          if (curStars < price.stars) lacks.push(`소망 별 ${formatNum(price.stars - curStars)}개`);
          showToast(`${lacks.join(' · ')} 더 필요해요!`);
          return;
        }
        audio.fanfare();
        app.state.jelly -= price.jelly;
        app.state.stars -= price.stars;
        if (isFurniture) {
          if (!app.state.ownedFurniture.includes(item.id)) app.state.ownedFurniture.push(item.id);
          if (!app.state.equippedByFloor) app.state.equippedByFloor = { kitchen: { ...app.state.equipped }, study: {}, terrace: {} };
          if (!app.state.equippedByFloor[app.activeFloor]) app.state.equippedByFloor[app.activeFloor] = {};
          app.state.equippedByFloor[app.activeFloor][item.category] = item.id;
          if (app.activeFloor === 'kitchen') app.state.equipped[item.category] = item.id;
          logUserActivity('decor', `한정 상점에서 '${item.name}'을(를) -${offer.discountPct}%에 구매해 배치했어요!`);
        } else {
          if (!app.state.costumeCounts) app.state.costumeCounts = {};
          app.state.costumeCounts[item.id] = (app.state.costumeCounts[item.id] || 0) + 1;
          if (!app.state.ownedCostumes.includes(item.id)) app.state.ownedCostumes.push(item.id);
          logUserActivity('costume', `한정 상점에서 '${item.name}' 의상을 -${offer.discountPct}%에 구매했어요!`);
        }
        markLimitedBought(app.state, item.id, dateKey);
        // v76: 한정 상점 구매(배치·착용 변경) → 일일 퀘스트 진행도
        trackDailyEvent(app.state, 'decor_or_shop', 1, { noSave: true });
        saveState(app.state);
        showToast(`'${item.name}' 한정 구매 완료! (-${offer.discountPct}%)`);
        app.previewCostumeId = null;
        app.previewFurnId = null;
        render();
        return;
      }

      case 'cancel-preview-furn':
        audio.pop();
        app.previewFurnId = null;
        render();
        return;

      case 'preview-costume': {
        const id = btn.dataset.costumeId;
        audio.pop();
        app.previewCostumeId = app.previewCostumeId === id ? null : id;
        render();
        return;
      }

      case 'cancel-preview-costume':
        audio.pop();
        app.previewCostumeId = null;
        render();
        return;

      // ===== v99: 존 DLC 전용 활동 (실험실 물약 · 캠핑 낚시/요리 · 노래방 공연 · 게임존 뽑기) =====
      case 'open-zone-activity': {
        const zone = getZoneById(btn.dataset.zone);
        if (!zone || zone.id === 'village') return;
        if (!isZoneUnlocked(app.state, zone.id)) {
          audio.miss();
          showToast('먼저 이 존을 열어야 해요!');
          return;
        }
        clearZoneActivityTimers();
        app.zoneActivity = createZaUi();
        ensureZoneDlcDaily(app.state);
        audio.pop();
        app.modal = { type: 'zone-activity', zoneId: zone.id };
        renderModal();
        return;
      }

      case 'za-dismiss-result':
        audio.pop();
        app.zoneActivity.result = null;
        renderModal();
        return;

      // ===== v101: 돌발 방문·깜짝 이벤트 알림 배지 =====
      case 'zone-event-banner': {
        const ev = getActiveZoneEvent(app.state, Date.now());
        if (!ev) {
          audio.miss();
          showToast('깜짝 이벤트가 이미 끝났어요!');
          syncZoneEventUI();
          return;
        }
        audio.pop();
        app.focusedZoneId = ev.zoneId;
        if (app.activeTab !== 'room') switchTab('room');
        focusZone(ev.zoneId);
        renderNav();
        showToast(`✨ ${ev.template.title} · '✨ 이벤트 참여' 버튼을 눌러 보세요!`);
        return;
      }

      case 'open-zone-event': {
        const zoneId = btn.dataset.zone;
        const ev = getActiveZoneEventForZone(app.state, zoneId, Date.now());
        if (!ev) {
          audio.miss();
          showToast('이벤트가 이미 끝났어요!');
          syncZoneEventUI();
          return;
        }
        audio.pop();
        app.zoneEventResult = null;
        app.modal = { type: 'zone-event', zoneId, eventId: ev.id };
        renderModal();
        return;
      }

      case 'claim-zone-event': {
        const res = claimZoneEvent(app.state, btn.dataset.eventId || (app.modal && app.modal.eventId), Date.now(), { maxEnergy: getMaxEnergy(app.state) });
        if (!res.ok) {
          audio.miss();
          if (res.reason === 'expired' || res.reason === 'none' || res.reason === 'mismatch') showToast('이벤트가 이미 끝났어요!');
          else if (res.reason === 'claimed') showToast('이미 참여한 이벤트예요!');
          else showToast('지금은 참여할 수 없어요.');
          syncZoneEventUI();
          renderModal();
          return;
        }
        if (res.buffActive || res.newCodex.length) audio.fanfare(); else audio.chime();
        const sres = seasonAward('zoneEvent', null, { maxPerDay: 3 });
        announceNewCodex(res.newCodex);
        if (!res.newCodex.length) showToast(`✨ ${res.template.title} 참여 완료!${seasonGainSuffix(sres)}`);
        app.zoneEventResult = res;
        logUserActivity('zone', `돌발 깜짝 이벤트 '${res.template.title}'에 참여했어요!`);
        saveState(app.state);
        updateHeaderOnly();
        syncVillageBuffUI();
        syncZoneEventUI();
        renderModal();
        return;
      }

      // ===== v100: 존 수집 도감 (4개 존 한정 수집품 20종 · 영구 보너스) =====
      case 'open-zone-codex': {
        audio.pop();
        const freshIds = getCodexUnseenIds(app.state);
        if (freshIds.length) {
          markCodexSeen(app.state);
          saveState(app.state);
        }
        app.zoneCodexFresh = freshIds;
        const wantTab = btn.dataset.tab;
        app.zoneCodexTab = ['all', 'lab', 'tent', 'karaoke', 'arcade'].includes(wantTab) ? wantTab : 'all';
        const prevZoneModal = app.modal && app.modal.type === 'zone-activity' ? app.modal : null;
        app.modal = { type: 'zone-codex', returnTo: prevZoneModal };
        renderModal();
        return;
      }

      case 'zone-codex-tab': {
        audio.pop();
        const wantTab = btn.dataset.tab;
        app.zoneCodexTab = ['all', 'lab', 'tent', 'karaoke', 'arcade'].includes(wantTab) ? wantTab : 'all';
        renderModal();
        return;
      }

      case 'za-craft-potion': {
        const res = craftPotion(app.state, btn.dataset.potionId, Date.now());
        if (!res.ok) {
          audio.miss();
          if (res.reason === 'cooldown') showToast(`아직 조제 중이에요! ${Math.ceil(res.remainMs / 1000)}초 후 다시 만들 수 있어요.`);
          else if (res.reason === 'cap') showToast('보관함이 가득 찼어요! 먼저 사용해 주세요.');
          else if (res.reason === 'cost') showToast(`${res.missingJelly ? `🐾 ${formatNum(res.missingJelly)}개 ` : ''}${res.missingStars ? `★ ${res.missingStars}개 ` : ''}더 필요해요!`);
          return;
        }
        audio.chime();
        announceNewCodex(res.newCodex);
        const active = res.potion.buffId && getActiveBuffs(app.state).some(b => b.id === res.potion.buffId);
        const energyFull = res.potion.kind === 'energy' && (app.state.energy || 0) >= getMaxEnergy(app.state);
        app.zoneActivity.result = {
          zoneId: 'lab', tone: 'good', icon: res.potion.icon,
          title: `${res.potion.name} 완성!`,
          sub: energyFull
            ? '보관했어요. 에너지가 가득 차서 지금은 바로 쓸 수 없어요.'
            : active ? '보관했어요. 같은 효과가 이미 켜져 있어요.' : '보관함에 담았어요. 지금 바로 사용할 수 있어요.',
          potionId: res.potion.id,
          canUse: !active && !energyFull,
          codexNew: res.newCodex
        };
        logUserActivity('zone', `실험실에서 '${res.potion.name}'을 조제했어요!`);
        saveState(app.state);
        updateHeaderOnly();
        syncZoneActivityChipsDOM();
        renderModal();
        return;
      }

      case 'za-use-potion': {
        const res = usePotion(app.state, btn.dataset.potionId, Date.now(), { maxEnergy: getMaxEnergy(app.state) });
        if (!res.ok) {
          audio.miss();
          if (res.reason === 'empty') showToast('보관 중인 물약이 없어요. 먼저 조제해 주세요.');
          else if (res.reason === 'energy_full') showToast('마법 에너지가 이미 가득 차 있어요!');
          else if (res.reason === 'active') showToast('같은 물약 효과가 이미 켜져 있어요!');
          renderModal();
          return;
        }
        audio.fanfare();
        app.zoneActivity.result = res.buff
          ? { zoneId: 'lab', tone: 'buff', icon: res.potion.icon, title: `${res.potion.name} 효과 발동!`, sub: `${res.potion.short} · 메인 마을 활성 버프 칩에서 남은 시간을 볼 수 있어요.` }
          : { zoneId: 'lab', tone: 'good', icon: res.potion.icon, title: `${res.potion.name} 사용!`, sub: `마법 에너지 +${res.energyGained} 회복!` };
        logUserActivity('zone', `'${res.potion.name}'을 사용했어요!`);
        saveState(app.state);
        updateHeaderOnly();
        syncVillageBuffUI();
        syncZoneActivityChipsDOM();
        renderModal();
        return;
      }

      case 'za-fish-start': {
        const check = canFish(app.state, Date.now());
        if (!check.ok) {
          audio.miss();
          showToast(check.reason === 'energy' ? '마법 에너지가 부족해요 (⚡2 필요)' : `물고기가 쉬는 중이에요! ${Math.ceil(check.remainMs / 1000)}초 후 다시 던져 주세요.`);
          return;
        }
        ensureZoneDlcState(app.state);
        audio.pop();
        clearTimeout(app.zoneActivity.fishTimer);
        app.zoneActivity.fishStartAt = Date.now();
        app.zoneActivity.result = null;
        renderModal();
        app.zoneActivity.fishTimer = setTimeout(() => {
          if (app.modal && app.modal.type === 'zone-activity' && app.zoneActivity.fishStartAt) {
            finishFishingTap(true);
          }
        }, FISHING_WINDOW_MS + 120);
        return;
      }

      case 'za-fish-tap': {
        if (!app.zoneActivity.fishStartAt) return;
        finishFishingTap(false);
        return;
      }

      case 'za-cook-snack': {
        const res = cookCampSnack(app.state, btn.dataset.snackId, Date.now());
        if (!res.ok) {
          audio.miss();
          showToast(`재료가 부족해요! ${res.missingText || ''}`);
          return;
        }
        audio.chime();
        announceNewCodex(res.newCodex);
        app.zoneActivity.result = {
          zoneId: 'tent', tone: 'good', icon: res.snack.icon,
          title: `${res.snack.name} 조리 완료!`,
          sub: '보관한 간식에 담았어요. 냠냠 주기로 고양이에게 선물하세요.',
          codexNew: res.newCodex
        };
        logUserActivity('zone', `모닥불 캠핑장에서 '${res.snack.name}'을 조리했어요!`);
        saveState(app.state);
        updateHeaderOnly();
        renderModal();
        return;
      }

      case 'za-feed-snack': {
        const res = feedCampSnack(app.state, btn.dataset.snackId, Date.now());
        if (!res.ok) {
          audio.miss();
          showToast('보관 중인 간식이 없어요. 먼저 조리해 주세요.');
          renderModal();
          return;
        }
        audio.fanfare();
        const now = Date.now();
        // 기존 '간식 챙겨주기'와 같은 고양이 반응 + 친밀도(EXP)
        if (!app.state.catCare) app.state.catCare = {};
        app.state.ownedCats.forEach(id => {
          app.state.catCare[id] = { lastFedAt: now, lastPetAt: now };
          app.happyCats.add(id);
          triggerCatAffection(id, 'wink', 2200);
        });
        grantCatExp(app.state.ownedCats, res.exp);
        app.state.stats.snacksGiven = (app.state.stats.snacksGiven || 0) + 1;
        app.state.daily.snacks = (app.state.daily.snacks || 0) + 1;
        trackDailyEvent(app.state, 'merge_or_snack', 1, { noSave: true });
        clearTimeout(app.speechTimer);
        app.speechTimer = setTimeout(() => { app.happyCats.clear(); }, 2400);
        app.zoneActivity.result = {
          zoneId: 'tent', tone: 'buff', icon: res.snack.icon,
          title: `냥이들이 ${res.snack.name} 간식을 맛있게 먹었어요!`,
          sub: `♥ +${res.hearts} · ★ +${formatNum(res.starsGained)} · 🐾 +${formatNum(res.jelly)}${res.buff ? ` · ${buffValueLabel({ ...res.buff, mult: res.snack.buffMult })} ${Math.round(res.buff.durationSec / 60)}분` : ''}`
        };
        logUserActivity('zone', `캠핑장 특별 간식 '${res.snack.name}'을 고양이들에게 챙겨줬어요!`);
        saveState(app.state);
        updateHeaderOnly();
        syncVillageBuffUI();
        renderModal();
        return;
      }

      case 'za-karaoke-start': {
        const now = Date.now();
        const z = ensureZoneDlcState(app.state);
        const remain = Math.max(0, (z.cooldowns.karaokeUntil || 0) - now);
        if (remain > 0) {
          audio.miss();
          showToast(`목이 쉬었어요! ${Math.ceil(remain / 1000)}초 후 다시 불러요.`);
          return;
        }
        audio.pop();
        startKaraokePerformance();
        return;
      }

      case 'za-karaoke-tap':
        handleKaraokeTap();
        return;

      case 'za-gacha-pull': {
        const count = Number(btn.dataset.count) === 5 ? 5 : 1;
        const free = btn.dataset.free === '1';
        const res = pullGacha(app.state, count, { free, now: Date.now(), maxEnergy: getMaxEnergy(app.state) });
        if (!res.ok) {
          audio.miss();
          if (res.reason === 'daily') showToast('오늘의 무료 뽑기는 이미 사용했어요! 내일 다시 열려요.');
          else if (res.reason === 'cost') showToast(`발바닥 젤리가 ${formatNum(res.missingJelly)}개 더 필요해요!`);
          else showToast('지금은 뽑을 수 없어요.');
          return;
        }
        const hasLegend = res.results.some(r => r.rarity === 'legend');
        if (hasLegend) audio.fanfare(); else audio.chime();
        announceNewCodex(res.newCodex);
        app.zoneActivity.gacha = { count: res.results.length, free: res.free, results: res.results, hasLegend, newCodex: res.newCodex };
        logUserActivity('zone', `게임존 캡슐 뽑기 ${res.results.length}회${res.free ? ' (무료)' : ''}: ${res.results.map(r => `${r.name}${r.type === 'jelly' || r.type === 'stars' || r.type === 'energy' ? ` ${r.amount}` : ''}`).join(', ')}`);
        saveState(app.state);
        updateHeaderOnly();
        syncVillageBuffUI();
        syncZoneActivityChipsDOM();
        renderModal();
        return;
      }

      // ===== v102: 마스코트 스토리·전용 퀘스트 =====
      case 'open-zone-quest': {
        const wantZone = btn.dataset.zone || '';
        const zone = getZoneById(wantZone);
        let targetZone = zone && zone.id !== 'village' ? zone.id : '';
        if (targetZone && !isZoneUnlocked(app.state, targetZone)) {
          audio.miss();
          showToast('먼저 이 존을 열어야 해요!');
          return;
        }
        if (!targetZone) {
          // 게시판 요약 배너에서 열면: 보상 받을 준비가 된 마스코트 → 진행 중인 마스코트 순
          const summary = getZoneQuestsSummary(app.state);
          const unlocked = ZONE_QUEST_ORDER.filter(zid => isZoneUnlocked(app.state, zid));
          targetZone = unlocked.find(zid => summary.zones[zid].readyCount > 0)
            || unlocked.find(zid => !summary.zones[zid].cleared)
            || unlocked[0] || 'lab';
        }
        audio.pop();
        const prevActivity = app.modal && app.modal.type === 'zone-activity' ? app.modal : null;
        app.zoneQuestTab = targetZone;
        app.zoneQuestResult = null;
        app.modal = { type: 'zone-quest', zoneId: targetZone, returnTo: prevActivity };
        renderModal();
        return;
      }

      case 'zone-quest-tab': {
        const zid = btn.dataset.zone;
        if (!ZONE_QUEST_ORDER.includes(zid) || !isZoneUnlocked(app.state, zid)) return;
        audio.pop();
        app.zoneQuestTab = zid;
        app.zoneQuestResult = null;
        renderModal();
        return;
      }

      case 'claim-zone-quest': {
        const res = claimZoneQuest(app.state, btn.dataset.questId, Date.now(), { maxEnergy: getMaxEnergy(app.state) });
        if (!res.ok) {
          audio.miss();
          if (res.reason === 'claimed') showToast('이미 보상을 받은 퀘스트예요!');
          else if (res.reason === 'locked') showToast('이전 화를 먼저 완료해 주세요!');
          else if (res.reason === 'locked_zone') showToast('먼저 이 존을 열어야 해요!');
          else if (res.reason === 'not_ready') showToast(`아직 조건을 채우지 못했어요 (${res.progress}/${res.total})`);
          else showToast('지금은 보상을 받을 수 없어요.');
          renderModal();
          return;
        }
        if (res.title || res.newCodex.length) audio.fanfare(); else audio.chime();
        announceNewCodex(res.newCodex);
        if (res.title) showToast(`🏅 영구 칭호 「${res.title.name}」 획득! 전체 수익 +${res.title.cpsPct}%`);
        else showToast(`📜 ${res.quest.episode}화 「${res.quest.title}」 완료!`);
        app.zoneQuestResult = res;
        logUserActivity('zone', `마스코트 퀘스트 ${res.quest.episode}화 '${res.quest.title}' 보상을 받았어요!`);
        saveState(app.state);
        updateHeaderOnly();
        syncVillageBuffUI();
        syncZoneQuestUI();
        renderModal();
        return;
      }

      case 'zone-quest-dismiss-result':
        audio.pop();
        app.zoneQuestResult = null;
        renderModal();
        return;

      // ===== v110: 마법 시설 강화 =====
      case 'open-facility-upgrade': {
        audio.pop();
        app.modal = { type: 'facility-upgrade', focusId: btn.dataset.facilityId || '' };
        renderModal();
        return;
      }

      case 'upgrade-facility': {
        const fid = btn.dataset.facilityId;
        const res = upgradeFacility(app.state, fid);
        if (!res.ok) {
          audio.miss();
          if (res.reason === 'locked') showToast(`🔒 ${res.def.zoneName}을(를) 먼저 열어야 강화할 수 있어요.`);
          else if (res.reason === 'max') showToast(`${res.def.name}은(는) 이미 최대 레벨이에요!`);
          else if (res.reason === 'cost') showToast(`젤리가 ${formatNum(res.missing || 0)}개 더 필요해요.`);
          else showToast('지금은 강화할 수 없어요.');
          return;
        }
        audio.fanfare();
        app.facilityJustUpgraded = { id: fid, level: res.level, at: Date.now() };
        // v112: 시설 강화 투자 1회당 시즌 포인트 +15
        const sres = seasonSyncPoints();
        saveState(app.state);
        const lines = getFacilityEffectLines(fid, res.level, app.state);
        showToast(`⚒️ ${res.def.name} Lv.${res.level} 달성! ${lines.join(' · ')}${seasonGainSuffix(sres)}`);
        spawnParticle(`⚒️ Lv.${res.level}!`, 50, 46);
        logUserActivity('facility', `${res.def.name} Lv.${res.level} 강화! (${lines.join(' · ')})`);
        render();
        return;
      }

      case 'close-modal':
        audio.pop();
        closeActiveModal();
        return;

      case 'open-daily-news':
        audio.pop();
        openDailyNewsModal();
        return;

      case 'refresh-daily-news':
        audio.pop();
        openDailyNewsModal({ forceRefresh: true });
        return;

      case 'open-guestbook':
        audio.pop();
        openGuestbookModal();
        return;

      case 'refresh-guestbook':
        audio.pop();
        openGuestbookModal({ forceRefresh: true });
        return;

      case 'submit-guestbook':
        submitGuestbookEntry();
        return;

      case 'select-guestbook-cat': {
        const cid = btn.dataset.catId || '';
        const gb = app.guestbook;
        gb.catId = gb.catId === cid ? '' : cid;
        if (gb.catId) safeLocalSet(GUESTBOOK_CAT_KEY, gb.catId);
        const nickEl = document.getElementById('guestbookNick');
        const msgEl = document.getElementById('guestbookMessage');
        if (nickEl) gb.nickname = String(nickEl.value || '').slice(0, 12);
        if (msgEl) gb.message = String(msgEl.value || '').slice(0, 200);
        audio.pop();
        renderModal();
        return;
      }

      case 'geo-notice-allow': {
        audio.pop();
        safeLocalSet(GEO_NOTICE_STORAGE_KEY, 'allow');
        safeLocalSet(GEO_ENABLED_STORAGE_KEY, 'on');
        app.geoSettingMessage = '';
        // 사용자가 누른 이 순간 바로 브라우저 위치 권한 팝업을 띄우도록 제스처 안에서 요청
        const coordsPromise = requestWeatherGeolocation();
        closeActiveModal();
        loadWeatherWidget({ force: true, coordsPromise });
        return;
      }

      case 'geo-notice-skip': {
        audio.pop();
        safeLocalSet(GEO_NOTICE_STORAGE_KEY, 'skip');
        safeLocalSet(GEO_ENABLED_STORAGE_KEY, 'off');
        closeActiveModal();
        loadWeatherWidget({ force: true });
        return;
      }

      // ===== v114: 첫 실행 1회 닉네임 온보딩 =====
      case 'save-nick-onboard': {
        const input = document.getElementById('nickOnboardInput');
        const val = sanitizeDisplayName(input?.value || '', VISIT_NICKNAME_MAX_LEN);
        if (!val) {
          showToast('닉네임을 1~12자로 입력해 주세요.');
          input?.focus();
          return;
        }
        audio.chime();
        app.state.settings.nickname = val;
        syncGuestbookNickname(app.state);
        app.guestbook.nickname = getDisplayNickname(app.state);
        saveState(app.state);
        markNicknameOnboarded();
        closeActiveModal();
        showToast(`반가워요, ${val}님! 고양이들이 이제 그렇게 불러줄게요 🐾`);
        // 저장 즉시 새 닉네임으로 접속 기록
        sendVisit(app.state, { force: true });
        return;
      }

      case 'skip-nick-onboard': {
        audio.pop();
        markNicknameOnboarded();
        closeActiveModal();
        showToast('괜찮아요! 설정에서 언제든 닉네임을 정할 수 있어요.');
        return;
      }

      case 'reload-for-update':
        // v131: 새 워커에 SKIP_WAITING 요청 후 안전하게 새로고침 (타임아웃 방지)
        reloadForUpdate();
        return;

      case 'open-daily-quests':
        audio.pop();
        switchTab('album', { albumSubTab: 'daily' });
        return;

      // ===== v109: 오늘의 부탁 · 날씨 보너스 · 힐링 ASMR =====
      case 'open-fav-request': {
        audio.pop();
        const catId = btn.dataset.catId || app.state.dailyFavRequest?.catId || 'all';
        app.snackTargetCatId = (app.state.ownedCats || []).includes(catId) ? catId : 'all';
        if (app.modal) app.modal = null;
        app.showDecorPanel = false;
        app.showSnacks = true;
        app.decorSplitEnter = true;
        render();
        showToast('오늘의 부탁 간식을 간식 모달에서 골라 주세요 ♥');
        return;
      }

      case 'select-snack-cat': {
        const catId = btn.dataset.catId || 'all';
        app.snackTargetCatId = catId === 'all' || (app.state.ownedCats || []).includes(catId) ? catId : 'all';
        audio.pop();
        render();
        return;
      }

      case 'open-weather-guide': {
        audio.pop();
        app.modal = { type: 'weather-guide' };
        renderModal();
        return;
      }

      case 'claim-weather-guest': {
        const dateKey = getKstDateKey();
        const res = claimWeatherGuest(app.state, getLiveWeatherInput(), dateKey, Date.now(), {
          starMult: getStarGainMultiplier(app.state),
          jellyMult: getWeatherJellyMultiplier()
        });
        if (!res.ok) {
          audio.miss();
          showToast(res.reason === 'already' ? '오늘의 날씨 손님은 이미 만났어요! 내일 자정에 새 손님이 와요.' : '지금은 날씨 손님을 만날 수 없어요.');
          renderModal();
          return;
        }
        audio.fanfare();
        logUserActivity('guest', `오늘의 날씨 손님 '${res.guest.title}'에게 선물을 받음`);
        // v112: 날씨 손님 수령 → 시즌 포인트 +20
        const sres = seasonSyncPoints();
        saveState(app.state);
        openRewardModal({
          hero: res.guest.icon,
          badge: '오늘의 날씨 손님',
          title: `${res.guest.title}의 선물!`,
          desc: `${res.guest.thanks}${seasonGainSuffix(sres)}`,
          stars: res.stars,
          jelly: res.jelly,
          hearts: res.heartsAbsorbed || 0,
          btnText: '고마워요!'
        });
        render();
        return;
      }

      // ===== v112: ✨ 시즌 패스「계절 별빛 여정」 =====
      case 'open-season-pass': {
        audio.pop();
        const sres = seasonSyncPoints();
        if (sres.added > 0) saveState(app.state);
        app.modal = { type: 'season-pass' };
        renderModal();
        return;
      }

      case 'claim-season-tier': {
        const tier = Number(btn.dataset.tier);
        const res = claimSeasonTierReward(app.state, tier, Date.now());
        if (!res.ok) {
          audio.miss();
          showToast(res.reason === 'claimed' ? '이미 받은 시즌 보상이에요!' : '아직 이 단계에 도달하지 못했어요.');
          renderModal();
          return;
        }
        audio.fanfare();
        app.seasonPassFx = { tier: res.tier, at: Date.now() };
        saveState(app.state);
        renderModal();
        const sum = summarizeSeasonClaimResult(res);
        showToast(`✨ Lv.${res.tier} 시즌 보상 수령!${sum ? ` ${sum}` : ''}`);
        return;
      }

      case 'claim-season-all': {
        const res = claimAllSeasonRewards(app.state, Date.now());
        if (!res.ok) {
          audio.miss();
          showToast('지금 받을 수 있는 시즌 보상이 없어요.');
          renderModal();
          return;
        }
        audio.fanfare();
        const season = getSeasonDescriptor();
        app.seasonPassFx = { tier: res.claimedTiers[res.claimedTiers.length - 1], at: Date.now() };
        saveState(app.state);
        const sum = summarizeSeasonClaimResult(res);
        openRewardModal({
          hero: '✨',
          badge: `✨ 시즌 패스 · ${season.shortName}`,
          title: `시즌 보상 ${res.count}개 모두 받기!`,
          desc: `Lv.${res.claimedTiers.join(', Lv.')} 보상을 한 번에 받았어요.${sum ? ` ${sum}` : ''}`,
          stars: res.stars,
          jelly: res.jelly,
          energy: res.energy,
          hearts: res.hearts,
          btnText: '시즌 패스로 돌아가기',
          thenOpen: 'season-pass'
        });
        render();
        return;
      }

      case 'set-asmr': {
        const nextMode = sanitizeAsmrMode(btn.dataset.mode);
        app.asmrMode = nextMode;
        saveAsmrPref(nextMode);
        if (nextMode === 'off') {
          audio.asmrMode = 'off';
          audio.stopAsmr();
          audio.pop();
        } else if (app.state.settings.sound) {
          audio.startAsmr(nextMode);
          if (audio.asmrMode !== nextMode) audio.asmrMode = nextMode;
        } else {
          audio.asmrMode = nextMode;
        }
        const meta = getAsmrModeMeta(nextMode);
        showToast(nextMode === 'off' ? '힐링 ASMR을 꺼음어요.' : `${meta.icon} ${meta.label} ASMR을 켰어요 — ${meta.desc}`);
        render();
        return;
      }

      case 'claim-board-attendance': {
        const res = claimDailyBoardAttendance(app.state);
        if (!res.ok) {
          audio.miss();
          showToast(res.reason === 'already' ? '오늘은 이미 출석 도장을 찍었어요! 내일 다시 만나요 🐾' : '지금은 출석 도장을 받을 수 없어요.');
          refreshAfterBoardClaim();
          return;
        }
        audio.fanfare();
        app.dailyBoardStampFx = { day: res.day, at: Date.now() };
        const sres = seasonAward('attendance', null, { maxPerDay: 1 });
        if (sres.ok) saveState(app.state);
        refreshAfterBoardClaim();
        showToast((res.weekComplete
          ? `🎉 ${res.day}일차 출석 도장! 7일 완주 축하! ★+${res.stars} · 젤리 +${formatNum(res.jelly)}`
          : `🐾 ${res.day}일차 출석 도장! ★+${res.stars} · 젤리 +${formatNum(res.jelly)}`) + seasonGainSuffix(sres));
        return;
      }

      case 'claim-board-quest': {
        const res = claimDailyBoardQuest(app.state, btn.dataset.questId);
        if (!res.ok) {
          audio.miss();
          showToast(res.reason === 'claimed' ? '이미 받은 퀘스트예요!' : '아직 완료하지 않은 퀘스트예요!');
          refreshAfterBoardClaim();
          return;
        }
        audio.fanfare();
        const sres = seasonAward('boardQuest', null, { maxPerDay: 4 });
        if (sres.ok) saveState(app.state);
        refreshAfterBoardClaim();
        showToast(`${res.quest.icon} '${res.quest.short}' 완료! ★+${res.stars} · 젤리 +${formatNum(res.jelly)}${res.allQuestsDone ? ' · 올클리어 보너스도 받아보세요!' : ''}${seasonGainSuffix(sres)}`);
        return;
      }

      case 'claim-board-allclear': {
        const res = claimDailyBoardAllClear(app.state);
        if (!res.ok) {
          audio.miss();
          showToast(res.reason === 'claimed' ? '오늘의 올클리어 보너스는 이미 받았어요!' : '일일 퀘스트 4개를 모두 받으면 열려요!');
          refreshAfterBoardClaim();
          return;
        }
        audio.fanfare();
        const sres = seasonAward('boardAllClear', null, { maxPerDay: 1 });
        if (sres.ok) saveState(app.state);
        refreshAfterBoardClaim();
        showToast(`🎉 올클리어 보너스! ★+${res.stars} · 젤리 +${formatNum(res.jelly)}${seasonGainSuffix(sres)}`);
        return;
      }

      case 'select-floor':
        audio.pop();
        app.activeFloor = btn.dataset.floor;
        app.previewFurnId = null;
        app.selectedFurnCat = null;
        furnGizmoDrag = null;
        render();
        return;

      case 'focus-zone': {
        const zone = getZoneById(btn.dataset.zone);
        if (!zone) return;
        const next = getNextLockedZone(app.state);
        if (!isZoneUnlocked(app.state, zone.id) && (!next || next.id !== zone.id)) {
          audio.miss();
          showToast('앞 존을 먼저 열어야 해요!');
          return;
        }
        audio.pop();
        app.focusedZoneId = zone.id;
        if (app.modal && app.modal.type === 'zone-panel') {
          app.modal = null;
          renderModal();
        }
        if (app.activeTab !== 'room') switchTab('room');
        focusZone(zone.id);
        renderNav();
        return;
      }

      case 'unlock-zone': {
        const zone = getZoneById(btn.dataset.zone);
        if (!zone) return;
        const check = canUnlockZone(app.state, zone.id);
        if (!check.ok) {
          audio.miss();
          if (check.reason === 'order') {
            const prev = getZoneById(check.prevZoneId);
            showToast(`'${prev ? prev.name : ''}'을(를) 먼저 열어야 해요!`);
          } else if (check.reason === 'cost') {
            const lacks = [];
            if (check.missingJelly > 0) lacks.push(`발바닥 젤리 ${formatNum(check.missingJelly)}개`);
            if (check.missingStars > 0) lacks.push(`소망 별 ${formatNum(check.missingStars)}개`);
            showToast(`${lacks.join(' · ')} 더 필요해요!`);
          }
          return;
        }
        audio.fanfare();
        app.state.jelly -= zone.unlockCost.jelly;
        app.state.stars -= zone.unlockCost.stars;
        if (!Array.isArray(app.state.unlockedZones)) app.state.unlockedZones = ['village'];
        app.state.unlockedZones.push(zone.id);
        const grantedCats = grantUnlockedZoneCats(app.state)
          .map(id => CATS.find(c => c.id === id)).filter(Boolean);
        logUserActivity('zone', `새 존 '${zone.name}' 확장 오픈!`);
        // v101: 첫 존이 열리면 다음 1초를 기다리지 않고 바로 깜짝 이벤트 1건을 연다
        const evTick = tickZoneEvents(app.state, Date.now());
        saveState(app.state);
        if (evTick.spawned) app.zoneEventResult = null;
        openRewardModal({
          hero: zone.icon,
          badge: '맵 확장 완료',
          title: `${zone.name} 오픈!`,
          desc: `${zone.desc} 마스코트 ${zone.mascot ? zone.mascot.name : ''}가 기다리고 있어요.${grantedCats.length ? ` 새 가족 ${grantedCats.map(c => c.name).join('·')}도 셰어하우스에 합류했어요!` : ''} 시설을 지어 수익을 늘려 보세요!`,
          btnText: '새 존 둘러보기'
        });
        app.focusedZoneId = zone.id;
        render();
        focusZone(zone.id);
        return;
      }

      case 'open-zone-panel': {
        const zone = getZoneById(btn.dataset.zone);
        if (!zone || zone.id === 'village') return;
        if (!isZoneUnlocked(app.state, zone.id)) {
          audio.miss();
          showToast('먼저 이 존을 열어야 해요!');
          focusZone(zone.id);
          return;
        }
        audio.pop();
        app.modal = { type: 'zone-panel', zoneId: zone.id };
        renderModal();
        return;
      }

      case 'open-christmas': {
        audio.pop();
        app.modal = { type: 'christmas' };
        renderModal();
        return;
      }

      case 'christmas-upgrade-tree': {
        const res = upgradeChristmasTree(app.state);
        if (!res.ok) {
          audio.miss();
          showToast(res.reason === 'max' ? '트리가 이미 완성됐어요!' : `젤리가 ${formatNum(res.cost - Math.floor(app.state.jelly || 0))}개 더 필요해요.`);
          return;
        }
        audio.fanfare();
        const sres = seasonAward('christmasTree', null, { maxPerDay: 5 });
        saveState(app.state);
        showToast((res.stage >= 3 ? '🎄 트리 완성! 산타냥이 찾아왔어요!' : '🎄 트리가 더 반짝여요!') + seasonGainSuffix(sres));
        render();
        renderModal();
        return;
      }

      case 'christmas-meet-santa': {
        if (app.state.ownedCats.includes(CHRISTMAS_CAT_ID)) return;
        if (!app.state.christmas || app.state.christmas.treeStage < 3) {
          audio.miss();
          showToast('먼저 트리를 완성해 주세요!');
          return;
        }
        audio.fanfare();
        app.state.ownedCats.push(CHRISTMAS_CAT_ID);
        app.state.catExp[CHRISTMAS_CAT_ID] = 0;
        app.state.catCostumes[CHRISTMAS_CAT_ID] = 'none';
        if (!app.state.catCare) app.state.catCare = {};
        app.state.catCare[CHRISTMAS_CAT_ID] = { lastFedAt: Date.now(), lastPetAt: Date.now() };
        app.state.christmas.metSanta = true;
        const sres = seasonAward('christmasSanta', null, { once: true });
        if (!(app.state.unlockedFloors || []).includes('lounge')) app.state.unlockedFloors = [...(app.state.unlockedFloors || []), 'lounge'];
        logUserActivity('adopt', "크리스마스 기간 한정 고양이 '산타냥' 맞이!", { catId: CHRISTMAS_CAT_ID });
        saveState(app.state);
        openRewardModal({
          hero: '🎅',
          badge: '크리스마스 기간 한정',
          title: '산타냥이 가족이 됐어요!',
          desc: `선물 상자를 안은 산타냥이 셰어하우스 4층 존 라운지에 자리 잡았어요. 메리 크리스마스! 🎁${seasonGainSuffix(sres)}`,
          btnText: '반갑게 맞이하기'
        });
        render();
        return;
      }

      case 'buy-zone-item':
      case 'buy-zone-decor': {
        const isFacility = action === 'buy-zone-item';
        const zone = getZoneById(btn.dataset.zone);
        const slotId = btn.dataset.slot;
        const itemId = btn.dataset.item;
        if (!zone || !isZoneUnlocked(app.state, zone.id)) return;
        const opt = isFacility
          ? findZoneFacilityOption(zone.id, slotId, itemId)
          : findZoneDecorOption(zone.id, slotId, itemId);
        if (!opt) return;
        const equippedMap = isFacility ? 'zoneItems' : 'zoneDecor';
        const ownedMap = isFacility ? 'zoneOwnedItems' : 'zoneOwnedDecor';
        if (!app.state[equippedMap] || typeof app.state[equippedMap] !== 'object') app.state[equippedMap] = {};
        if (!app.state[ownedMap] || typeof app.state[ownedMap] !== 'object') app.state[ownedMap] = {};
        if (!app.state[equippedMap][zone.id]) app.state[equippedMap][zone.id] = {};
        if (!Array.isArray(app.state[ownedMap][zone.id])) app.state[ownedMap][zone.id] = [];
        if (app.state[equippedMap][zone.id][slotId] === itemId) return;
        const alreadyOwned = app.state[ownedMap][zone.id].includes(itemId);
        if (!alreadyOwned) {
          const costJelly = opt.costJelly || 0;
          const costStars = opt.costStars || 0;
          if ((app.state.jelly || 0) < costJelly || (app.state.stars || 0) < costStars) {
            audio.miss();
            const lacks = [];
            if ((app.state.jelly || 0) < costJelly) lacks.push(`발바닥 젤리 ${formatNum(costJelly - app.state.jelly)}개`);
            if ((app.state.stars || 0) < costStars) lacks.push(`소망 별 ${formatNum(costStars - app.state.stars)}개`);
            showToast(`${lacks.join(' · ')} 더 필요해요!`);
            return;
          }
          app.state.jelly -= costJelly;
          app.state.stars -= costStars;
          app.state[ownedMap][zone.id].push(itemId);
        }
        audio.chime();
        app.state[equippedMap][zone.id][slotId] = itemId;
        logUserActivity('zone', `'${zone.name}'에 '${opt.name}' ${alreadyOwned ? '배치' : '구매·배치'} 완료!`);
        saveState(app.state);
        showToast(`'${opt.name}' 배치 완료! (+${opt.jellyPerSec}/s)`);
        render();
        return;
      }

      case 'assign-cat-zone': {
        const catId = btn.dataset.catId;
        const zoneId = btn.dataset.zone;
        if (!app.state.ownedCats.includes(catId)) return;
        if (zoneId !== 'village' && !isZoneUnlocked(app.state, zoneId)) {
          audio.miss();
          showToast('열린 존에만 배치할 수 있어요!');
          return;
        }
        audio.pop();
        if (!app.state.catZones || typeof app.state.catZones !== 'object') app.state.catZones = {};
        if (zoneId === 'village') delete app.state.catZones[catId];
        else app.state.catZones[catId] = zoneId;
        const cat = CATS.find(c => c.id === catId);
        const zone = getZoneById(zoneId);
        saveState(app.state);
        showToast(`${cat ? getCatDisplayName(cat, app.state) : '고양이'} 산책 존: ${zone ? zone.name : '냥이 마을'}`);
        render();
        return;
      }

      case 'unlock-floor': {
        const floor = HOUSE_FLOORS.find(f => f.id === btn.dataset.floor);
        if (!floor || (app.state.unlockedFloors || []).includes(floor.id)) return;
        if (floor.id === 'lounge') { audio.miss(); showToast('첫 존을 열면 4층 존 라운지가 자동으로 열려요!'); return; }
        if (app.state.stars < floor.unlockStars) {
          audio.miss();
          showToast(`소망 별이 ${floor.unlockStars - app.state.stars}개 더 필요해요!`);
          return;
        }
        audio.fanfare();
        app.state.stars -= floor.unlockStars;
        app.state.unlockedFloors.push(floor.id);
        logUserActivity('floor', `셰어하우스 '${floor.name}' 확장 오픈!`);
        saveState(app.state);
        openRewardModal({
          hero: floor.icon,
          badge: '셰어하우스 확장 완료',
          title: `${floor.name} 오픈!`,
          desc: `${floor.desc} 이제 새로운 고양이 가족을 맞이할 수 있어요.`,
          btnText: '새 공간 둘러보기'
        });
        render();
        return;
      }

      case 'spawn-item':
        spawnMergeItem(btn.dataset.chain);
        return;

      case 'auto-merge':
        toggleAutoCooking();
        return;

      case 'deliver-order':
        deliverOrder(btn.dataset.orderId);
        return;

      case 'sell-merge-cell':
        sellMergeCell(Number(btn.dataset.cellIdx));
        return;

      // v134: 가마솥 모달 하위 탭 — 요리 합치기 ↔ 요리 선반(최대 8접시 · 접시 탭 판매 · 모두 판매)
      case 'set-merge-tab': {
        audio.pop();
        app.mergeSubTab = btn.dataset.tab === 'shelf' ? 'shelf' : 'merge';
        updateMergeDOM();
        const sc = document.getElementById('overlayScrollBody');
        if (sc) sc.scrollTop = 0;
        return;
      }

      case 'pet-all':
        petAllCats();
        return;

      case 'toggle-snacks':
        audio.pop();
        app.showSnacks = !app.showSnacks;
        if (app.showSnacks) {
          app.showDecorPanel = false;
          app.selectedFurnCat = null;
          app.decorSplitEnter = true;
        } else {
          app.houseRestoreAnim = true;
        }
        render();
        return;

      case 'toggle-decor':
        audio.pop();
        app.showDecorPanel = !app.showDecorPanel;
        if (app.showDecorPanel) {
          app.showSnacks = false;
          app.selectedFurnCat = null;
          app.decorSplitEnter = true;
        } else {
          app.previewFurnId = null;
          app.selectedFurnCat = null;
          app.houseRestoreAnim = true;
        }
        render();
        return;

      case 'toggle-geo': {
        audio.pop();
        const nextGeoOn = !isGeoEnabled();
        safeLocalSet(GEO_ENABLED_STORAGE_KEY, nextGeoOn ? 'on' : 'off');
        if (nextGeoOn) {
          app.geoSettingMessage = '';
          // 이전에 위치 안내에서 건너뛰었어도 설정에서 직접 켰으니 권한을 다시 요청
          safeLocalSet(GEO_NOTICE_STORAGE_KEY, 'allow');
          // 사용자가 누른 이 순간 바로 브라우저 위치 권한 팝업을 띄우도록 제스처 안에서 요청
          const coordsPromise = requestWeatherGeolocation();
          loadWeatherWidget({ force: true, coordsPromise });
          finishGeoEnabledRequest(coordsPromise);
          showToast('위치 정보를 켰어요.');
        } else {
          app.geoSettingMessage = '';
          clearWeatherWidgetCache();
          loadWeatherWidget({ force: true, coordsPromise: Promise.resolve(null) });
          showToast('위치 정보를 껐어요. 오늘의 날씨는 소사동 기준으로 보여 드려요.');
        }
        render();
        return;
      }

      case 'give-snack':
        giveSnack(btn.dataset.snackId);
        return;

      case 'goto-tab':
        audio.pop();
        switchTab(btn.dataset.tab);
        return;

      case 'select-wardrobe-cat':
        audio.pop();
        app.activeWardrobeCat = btn.dataset.wcat || 'all';
        render();
        return;

      case 'deliver-daily-guest': {
        const dateKey = app.state.daily?.dateKey || getTodayKey();
        const guest = getTodayGuest(dateKey);
        if (app.state.daily.guestClaimed) return;
        const pos = (app.state.mergeBoard || []).indexOf(guest.item);
        if (pos === -1) {
          audio.miss();
          showToast(`마법요리 보드에 '${guest.itemName}'이(가) 필요해요!`);
          return;
        }
        app.state.mergeBoard[pos] = null;
        app.state.daily.guestClaimed = true;
        const guestStars = Math.round(guest.rewardStars * getStarGainMultiplier(app.state));
        // v109: 비 오는 날 젤리 보상 +15% · 손님 고양이 하트 호감도 +4
        const guestJelly = Math.round(guest.rewardJelly * getWeatherJellyMultiplier());
        app.state.stars += guestStars;
        app.state.jelly += guestJelly;
        absorbHearts(app.state, 5); // v113: 하트 → 호감도 XP
        app.state.stats.totalJellyEarned += guestJelly;
        addAffection(app.state, guest.catId, 4);
        seasonAward('dailyGuest', null, { maxPerDay: 1 });
        logUserActivity('guest', `오늘의 손님에게 '${guest.itemName}' 선물 완료!`);
        audio.fanfare();
        saveState(app.state);
        openRewardModal({
          hero: '💌',
          badge: '오늘의 손님 감사 선물',
          title: `${guest.itemName} 선물 완료!`,
          desc: '오늘의 손님 고양이가 행복해하며 보답 선물을 남겼어요.',
          stars: guestStars,
          jelly: guestJelly,
          hearts: 5,
          btnText: '확인'
        });
        render();
        return;
      }

      case 'trigger-secret-cat': {
        if (!Array.isArray(app.state.unlockedCoupons)) app.state.unlockedCoupons = [];
        const cp = FAMILY_COUPONS.find(c => c.id === 'coupon_secret_cat');
        const isFirst = !app.state.unlockedCoupons.includes('coupon_secret_cat');
        const secretStars = isFirst ? Math.round(15 * getStarGainMultiplier(app.state)) : 0;
        if (isFirst) {
          app.state.unlockedCoupons.push('coupon_secret_cat');
          app.state.stars += secretStars;
          app.state.jelly += 300;
          saveState(app.state);
        }
        audio.fanfare();
        openRewardModal({
          hero: cp?.icon || '💝',
          badge: isFirst ? '비밀 이스터에그 발견!' : '언제나 간직하는 응원 티켓',
          title: cp?.title || '비밀의 반짝이 티켓',
          desc: cp?.desc || '마을에 숨겨진 반짝이를 찾았어요! 언제나 행운이 가득하길 바랄게요.',
          stars: secretStars,
          jelly: isFirst ? 300 : 0,
          btnText: '고마워!'
        });
        render();
        return;
      }

      case 'hidden-item-hint':
        audio.pop();
        showToast('오늘 오락실 미니게임 4종 플레이 + 일일 미션 6개 완료 시 열리는 전설 아이템이에요!');
        return;

      case 'claim-daily-hidden': {
        const hp = getDailyHiddenProgress(app.state);
        if (!hp.ready) {
          audio.miss();
          showToast('오늘 오락실 게임 4종 플레이와 오늘의 할 일 4개를 모두 달성하면 열 수 있어요!');
          return;
        }
        audio.fanfare();
        const hidden = claimDailyHiddenBox();
        if (hidden) seasonAward('dailyHidden', null, { maxPerDay: 1 });
        saveState(app.state);
        render();
        return;
      }

      case 'claim-all-today': {
        // v113: [받을 것 모두 받기] — 출석 + 완료 과제 + 올클리어 (+ 히든 상자)를 한 번에 정산
        const dateKey = getKstDateKey();
        const res = claimAllToday(app.state, dateKey);
        const sresList = [];
        if (res.attendance) sresList.push(seasonAward('attendance', null, { maxPerDay: 1 }));
        for (let i = 0; i < res.quests.length; i++) sresList.push(seasonAward('boardQuest', null, { maxPerDay: 4 }));
        if (res.allClear) sresList.push(seasonAward('boardAllClear', null, { maxPerDay: 1 }));
        let hidden = null;
        if (getDailyHiddenProgress(app.state, dateKey).ready) {
          hidden = claimDailyHiddenBox({ silent: true });
          if (hidden) sresList.push(seasonAward('dailyHidden', null, { maxPerDay: 1 }));
        }
        if (!res.ok && !hidden) {
          audio.miss();
          showToast('지금 바로 받을 수 있는 보상이 없어요. 오늘의 할 일을 완료해 보세요!');
          return;
        }
        audio.fanfare();
        saveState(app.state);
        const seasonAdded = sresList.reduce((n, r) => n + (r && r.ok ? r.added : 0), 0);
        const stars = res.stars + (hidden ? hidden.stars : 0);
        const jelly = res.jelly + (hidden ? hidden.jelly : 0);
        const energy = hidden ? hidden.energy : 0;
        const hearts = hidden ? hidden.hearts : 0;
        const count = res.count + (hidden ? 1 : 0);
        const parts = [];
        if (res.attendance) parts.push(`🐾 ${res.attendance.day}일차 출석`);
        if (res.quests.length) parts.push(`과제 ${res.quests.length}개`);
        if (res.allClear) parts.push('올클리어');
        if (hidden) parts.push(`히든 전설 '${hidden.title}'`);
        openRewardModal({
          hero: '🎁',
          badge: '오늘의 할 일 · 모두 받기',
          title: `오늘의 보상 ${count}개를 한 번에 받았어요!`,
          desc: `${parts.join(' · ')}${seasonAdded > 0 ? ` · ✨ 시즌 +${seasonAdded}pt` : ''}`,
          stars, jelly, energy, hearts,
          btnText: '확인'
        });
        render();
        return;
      }

      case 'start-arcade': {
        audio.pop();
        const gid = btn.dataset.gameId;
        app.activeArcadeId = gid;
        app.arcadeLastGameId = gid;
        app.modal = null;
        // v140: 저장된 판이 있으면 [이어하기 / 새로 시작] 선택 창을 띄운다 (복원된 판을 멈춘 채로)
        const savedRun = readArcadeResume();
        if (savedRun && savedRun.gameId === gid) {
          app.arcadeRestoreNext = true;
          app.arcadeOverlay = { mode: 'resume', reason: 'resume', score: savedRun.score, savedAt: savedRun.savedAt, saved: true };
        } else {
          app.arcadeRestoreNext = false;
          app.arcadeOverlay = null;
        }
        pushArcadeHistoryGuard(gid);
        render();
        const sb = document.getElementById('overlayScrollBody');
        if (sb) sb.scrollTop = 0;
        return;
      }

      case 'random-arcade': {
        audio.chime();
        const pick = ARCADE_GAMES[Math.floor(Math.random() * ARCADE_GAMES.length)];
        app.activeArcadeId = pick.id;
        app.arcadeLastGameId = pick.id;
        app.modal = null;
        const savedRun = readArcadeResume();
        if (savedRun && savedRun.gameId === pick.id) {
          app.arcadeRestoreNext = true;
          app.arcadeOverlay = { mode: 'resume', reason: 'resume', score: savedRun.score, savedAt: savedRun.savedAt, saved: true };
        } else {
          app.arcadeRestoreNext = false;
          app.arcadeOverlay = null;
        }
        pushArcadeHistoryGuard(pick.id);
        render();
        const sb = document.getElementById('overlayScrollBody');
        if (sb) sb.scrollTop = 0;
        return;
      }

      // v140: 저장된 판 이어하기 (로비 배너 · 랭킹 등에서 바로 진입)
      case 'resume-arcade-saved': {
        const savedRun = readArcadeResume();
        if (!savedRun) {
          render();
          return;
        }
        audio.pop();
        app.activeArcadeId = savedRun.gameId;
        app.arcadeLastGameId = savedRun.gameId;
        app.modal = null;
        app.arcadeRestoreNext = true;
        app.arcadeOverlay = null;
        pushArcadeHistoryGuard(savedRun.gameId);
        render();
        const sb = document.getElementById('overlayScrollBody');
        if (sb) sb.scrollTop = 0;
        return;
      }

      case 'discard-arcade-save': {
        audio.pop();
        clearArcadeResume();
        showToast('저장된 판을 지웠어요');
        render();
        return;
      }

      // v140: ⏸ 일시정지 버튼 → 자동 저장 + 일시정지 오버레이
      case 'pause-arcade': {
        if (isArcadeRunActive() && !app.arcadeOverlay) {
          audio.pop();
          enterArcadePause('pause', 'pause');
        }
        return;
      }

      case 'resume-arcade': {
        if (!app.arcadeOverlay) return;
        audio.pop();
        resumeArcadeFromPause();
        return;
      }

      case 'pause-exit-arcade': {
        audio.pop();
        leaveArcadeToList(true);
        return;
      }

      case 'pause-discard-exit': {
        audio.pop();
        leaveArcadeToList(false);
        return;
      }

      case 'open-arcade-ranking': {
        audio.pop();
        const gid = pickDefaultRankingGameId(app.state, btn.dataset.gameId || app.arcadeLastGameId);
        openArcadeRanking(gid);
        return;
      }

      case 'select-arcade-rank-game': {
        const gid = btn.dataset.gameId || '';
        if (!app.modal || app.modal.type !== 'arcade-ranking' || !ARCADE_GAMES.some(g => g.id === gid)) return;
        audio.pop();
        loadArcadeRanking(gid);
        return;
      }

      case 'reload-arcade-ranking': {
        if (!app.modal || app.modal.type !== 'arcade-ranking') return;
        audio.pop();
        loadArcadeRanking(app.modal.gameId);
        return;
      }

      case 'exit-arcade': {
        // v140: 플레이 중 [오락실] 버튼 = 닫기 가드 — 바로 리셋하지 않고 자동 저장 + 일시정지 오버레이
        if (isArcadeRunActive()) {
          enterArcadePause('back', 'back');
          return;
        }
        audio.pop();
        stopArcadeAutosave();
        app.arcadeOverlay = null;
        stopArcadeGame();
        app.activeArcadeId = null;
        app.modal = null;
        popArcadeHistoryGuard();
        render();
        return;
      }

      case 'restart-arcade': {
        audio.pop();
        clearArcadeResume(); // v140: 처음부터 = 저장된 판도 지우고 새 판
        stopArcadeAutosave();
        app.arcadeOverlay = null;
        app.arcadeRestoreNext = false;
        stopArcadeGame();
        app.modal = null;
        render();
        return;
      }

      case 'finish-arcade':
        audio.pop();
        finishArcadeGame('게임을 마치고 현재 점수를 정산했어요!');
        return;

      case 'select-arcade-cat':
        audio.pop();
        app.arcadeCatFilter = btn.dataset.acat || 'all';
        render();
        return;

      case 'cycle-arcade-player-cat': {
        const owned = app.state.ownedCats?.length ? app.state.ownedCats : ['mochi'];
        if (owned.length <= 1) {
          audio.pop();
          showToast('새 고양이를 입양하면 출전 캐릭터를 바꿀 수 있어요!');
          return;
        }
        const curIdx = Math.max(0, owned.indexOf(app.state.arcadeSelectedCat));
        const nextId = owned[(curIdx + 1) % owned.length];
        app.state.arcadeSelectedCat = nextId;
        audio.pop();
        saveState(app.state);
        showToast(`출전 고양이: ${getCatDisplayName(nextId, app.state)}`);
        render();
        return;
      }

      case 'open-rename-cat':
        audio.pop();
        app.modal = { type: 'rename-cat', catId: btn.dataset.catId };
        renderModal();
        setTimeout(() => {
          const inp = document.getElementById('renameCatInput');
          if (inp) { inp.focus(); inp.select(); }
        }, 60);
        return;

      case 'confirm-rename-cat': {
        const catId = btn.dataset.catId;
        const inp = document.getElementById('renameCatInput');
        const val = (inp?.value || '').replace(/[<>&"'`]/g, '').trim().slice(0, 8);
        if (!val) {
          audio.miss();
          showToast('이름을 1자 이상 입력해 주세요!');
          return;
        }
        if (!app.state.catNames) app.state.catNames = {};
        app.state.catNames[catId] = val;
        app.modal = null;
        audio.chime();
        saveState(app.state);
        showToast(`고양이 이름을 '${val}'(으)로 변경했어요!`);
        render();
        return;
      }

      case 'reset-cat-name': {
        const catId = btn.dataset.catId;
        const cat = CATS.find(c => c.id === catId);
        if (app.state.catNames) delete app.state.catNames[catId];
        app.modal = null;
        audio.pop();
        saveState(app.state);
        showToast(`기본 이름 '${cat?.name || ''}'(으)로 되돌렸어요.`);
        render();
        return;
      }

      case 'pet-cat-card':
        petCat(btn.dataset.catId, false);
        return;

      case 'toggle-wardrobe':
        audio.pop();
        app.selectedWardrobeCatId = app.selectedWardrobeCatId === btn.dataset.catId ? null : btn.dataset.catId;
        app.selectedDiaryCatId = null;
        app.previewCostumeId = null;
        render();
        return;

      case 'toggle-diary': {
        audio.pop();
        const cid = btn.dataset.catId;
        const willOpen = app.selectedDiaryCatId !== cid;
        app.selectedDiaryCatId = willOpen ? cid : null;
        app.selectedWardrobeCatId = null;
        render();
        if (willOpen && cid && !app.diaryGeneratingCatId) {
          const list = app.state.catDiaries?.[cid] || [];
          const todayKey = getTodayKey();
          const hasToday = list.some(d => d && d.dateKey === todayKey);
          const hasAnyActivity = (app.state.recentActivities?.length || 0) > 0
            || (app.state.daily?.merges || 0) > 0
            || (app.state.daily?.arcadePlays || 0) > 0
            || (app.state.daily?.pets || 0) > 0;
          if (!hasToday && (list.length === 0 || hasAnyActivity)) {
            generateAiCatDiary(cid, { silent: false });
          }
        }
        return;
      }

      case 'generate-cat-diary': {
        const cid = btn.dataset.catId;
        if (!cid) return;
        audio.pop();
        generateAiCatDiary(cid, { silent: false });
        return;
      }

      case 'delete-cat-diary': {
        const cid = btn.dataset.catId;
        const did = btn.dataset.diaryId;
        if (cid && did && Array.isArray(app.state.catDiaries?.[cid])) {
          app.state.catDiaries[cid] = app.state.catDiaries[cid].filter(d => d.id !== did);
          audio.pop();
          saveState(app.state);
          render();
        }
        return;
      }

      case 'buy-costume':
      case 'buy-costume-extra': {
        const co = COSTUMES.find(c => c.id === btn.dataset.costumeId);
        const catId = btn.dataset.catId;
        if (!co || co.isHidden) return;
        // v74: 젤리 + 별 동시 소모 — 두 재화가 모두 충분해야 구매
        const price = getItemPrice(co);
        const curJelly = app.state.jelly || 0;
        const curStars = app.state.stars || 0;
        if (curJelly < price.jelly || curStars < price.stars) {
          audio.miss();
          const lacks = [];
          if (curJelly < price.jelly) lacks.push(`발바닥 젤리 ${formatNum(price.jelly - curJelly)}개`);
          if (curStars < price.stars) lacks.push(`소망 별 ${formatNum(price.stars - curStars)}개`);
          showToast(`${lacks.join(' · ')} 더 필요해요!`);
          return;
        }
        audio.fanfare();
        app.state.jelly -= price.jelly;
        app.state.stars -= price.stars;
        if (!app.state.costumeCounts) app.state.costumeCounts = {};
        app.state.costumeCounts[co.id] = (app.state.costumeCounts[co.id] || 0) + 1;
        if (!app.state.ownedCostumes.includes(co.id)) app.state.ownedCostumes.push(co.id);
        if (app.state.catCostumes[catId] !== co.id) {
          app.state.catCostumes[catId] = co.id;
        }
        logUserActivity('costume', `${getCatDisplayName(catId, app.state)}에게 '${co.name}' 의상을 선물해 입혀줌`, { catId });
        saveState(app.state);
        showToast(`'${co.name}' 구매 완료 (보유 ×${app.state.costumeCounts[co.id]})`);
        app.previewCostumeId = null;
        render();
        return;
      }

      case 'equip-costume': {
        const co = COSTUMES.find(c => c.id === btn.dataset.costumeId);
        const catId = btn.dataset.catId;
        if (!co) return;
        if (co.id !== 'none' && app.state.catCostumes[catId] !== co.id) {
          const inv = getCostumeInventoryInfo(co.id, app.state);
          if (inv.free <= 0) {
            audio.miss();
            showToast(`보유 수량(${inv.owned}개)을 모두 착용 중이에요! 교체하거나 추가 구매해 주세요.`);
            return;
          }
        }
        audio.pop();
        app.state.catCostumes[catId] = co.id;
        if (co.id !== 'none') {
          logUserActivity('costume', `${getCatDisplayName(catId, app.state)}에게 '${co.name}' 의상을 입혀줌`, { catId });
        }
        saveState(app.state);
        showToast(`'${co.name}' 착용 완료!`);
        app.previewCostumeId = null;
        render();
        return;
      }

      case 'swap-costume': {
        const co = COSTUMES.find(c => c.id === btn.dataset.costumeId);
        const catId = btn.dataset.catId;
        const fromCatId = btn.dataset.fromCat;
        if (!co || !fromCatId) return;
        const inv = getCostumeInventoryInfo(co.id, app.state);
        if (inv.owned <= 0) return;
        app.state.catCostumes[fromCatId] = 'none';
        app.state.catCostumes[catId] = co.id;
        audio.pop();
        saveState(app.state);
        const fromName = getCatDisplayName(fromCatId, app.state);
        const toName = getCatDisplayName(catId, app.state);
        showToast(`'${co.name}' ${fromName} → ${toName} 교체 완료`);
        app.previewCostumeId = null;
        render();
        return;
      }

      case 'adopt-cat': {
        const cat = CATS.find(c => c.id === btn.dataset.catId);
        if (!cat || app.state.ownedCats.includes(cat.id)) return;
        if (cat.eventId) {
          audio.miss();
          showToast('마을 크리스마스 트리를 완성하면 산타냥을 만날 수 있어요!');
          return;
        }
        if (cat.zoneId && !isZoneUnlocked(app.state, cat.zoneId)) {
          audio.miss();
          const zone = getZoneById(cat.zoneId);
          showToast(`'${zone ? zone.name : ''}'을(를) 열면 ${cat.name}를 만날 수 있어요!`);
          return;
        }
        if (cat.requireFloor && !(app.state.unlockedFloors || []).includes(cat.requireFloor)) {
          audio.miss();
          showToast('먼저 해당 층을 소망 별로 확장해 주세요!');
          return;
        }
        if (app.state.jelly < cat.cost) {
          audio.miss();
          showToast(`발바닥 젤리가 ${formatNum(cat.cost - app.state.jelly)}개 더 필요해요.`);
          return;
        }
        audio.fanfare();
        app.state.jelly -= cat.cost;
        app.state.ownedCats.push(cat.id);
        app.state.catExp[cat.id] = 0;
        app.state.catCostumes[cat.id] = 'none';
        if (!app.state.catCare) app.state.catCare = {};
        app.state.catCare[cat.id] = { lastFedAt: Date.now(), lastPetAt: Date.now() };
        logUserActivity('adopt', `새 고양이 가족 '${cat.name}(${cat.breed})' 입양!`, { catId: cat.id });
        saveState(app.state);
        openRewardModal({
          hero: '🐱',
          badge: `${cat.magicTitle} 활성화`,
          title: `${cat.name} 입양 완료!`,
          desc: `${cat.breed} '${cat.name}'이(가) 새 가족이 되었어요! (${cat.magicDesc})`,
          btnText: '반갑게 맞이하기'
        });
        render();
        return;
      }

      case 'select-decor-cat':
        audio.pop();
        app.activeDecorCat = btn.dataset.cat;
        render();
        return;

      case 'buy-furn': {
        const item = FURNITURE.find(f => f.id === btn.dataset.furnId);
        if (!item || app.state.ownedFurniture.includes(item.id)) return;
        // v74: 젤리 + 별 동시 소모 — 두 재화가 모두 충분해야 구매
        const price = getItemPrice(item);
        const curJelly = app.state.jelly || 0;
        const curStars = app.state.stars || 0;
        if (curJelly < price.jelly || curStars < price.stars) {
          audio.miss();
          const lacks = [];
          if (curJelly < price.jelly) lacks.push(`발바닥 젤리 ${formatNum(price.jelly - curJelly)}개`);
          if (curStars < price.stars) lacks.push(`소망 별 ${formatNum(price.stars - curStars)}개`);
          showToast(`${lacks.join(' · ')} 더 필요해요!`);
          return;
        }
        audio.chime();
        app.state.jelly -= price.jelly;
        app.state.stars -= price.stars;
        app.state.ownedFurniture.push(item.id);
        if (!app.state.equippedByFloor) app.state.equippedByFloor = { kitchen: { ...app.state.equipped }, study: {}, terrace: {} };
        if (!app.state.equippedByFloor[app.activeFloor]) app.state.equippedByFloor[app.activeFloor] = {};
        app.state.equippedByFloor[app.activeFloor][item.category] = item.id;
        if (app.activeFloor === 'kitchen') app.state.equipped[item.category] = item.id;
        logUserActivity('decor', `방에 새 인테리어 '${item.name}' 구매 및 배치 완료!`);
        // v76: 가구 구매·배치 → 일일 퀘스트 진행도
        trackDailyEvent(app.state, 'decor_or_shop', 1, { noSave: true });
        saveState(app.state);
        showToast(`'${item.name}' 구매 및 배치 완료!`);
        app.previewFurnId = null;
        render();
        return;
      }

      case 'equip-furn': {
        const item = FURNITURE.find(f => f.id === btn.dataset.furnId);
        if (!item || !app.state.ownedFurniture.includes(item.id)) return;
        audio.pop();
        if (!app.state.equippedByFloor) app.state.equippedByFloor = { kitchen: { ...app.state.equipped }, study: {}, terrace: {} };
        if (!app.state.equippedByFloor[app.activeFloor]) app.state.equippedByFloor[app.activeFloor] = {};
        app.state.equippedByFloor[app.activeFloor][item.category] = item.id;
        if (app.activeFloor === 'kitchen') app.state.equipped[item.category] = item.id;
        if (!/none/.test(item.id)) {
          logUserActivity('decor', `방 인테리어를 '${item.name}'(으)로 꾸밈`);
        }
        // v76: 꾸미기 배치 변경 → 일일 퀘스트 진행도
        trackDailyEvent(app.state, 'decor_or_shop', 1, { noSave: true });
        saveState(app.state);
        showToast(`'${item.name}' 배치 완료!`);
        app.previewFurnId = null;
        render();
        return;
      }

      case 'reset-furn-positions': {
        audio.pop();
        const floorId = app.activeFloor;
        const cur = app.state.furniturePlacements && app.state.furniturePlacements[floorId];
        const hadCustom = Boolean(cur && Object.keys(cur).length > 0);
        if (app.state.furniturePlacements) delete app.state.furniturePlacements[floorId];
        furnDrag = null;
        furnTouch = null;
        furnGizmoDrag = null;
        app.selectedFurnCat = null;
        saveState(app.state);
        showToast(hadCustom ? '이 층의 가구 위치·크기·회전을 기본값으로 되돌렸어요.' : '이미 기본 위치에 있어요.');
        render();
        return;
      }

      case 'set-album-tab':
        audio.pop();
        app.albumSubTab = btn.dataset.tab;
        render();
        return;

      case 'claim-ach': {
        const ach = ACHIEVEMENTS.find(a => a.id === btn.dataset.achId);
        if (!ach || app.state.claimedAchievements.includes(ach.id) || !ach.check(app.state)) return;
        audio.fanfare();
        app.state.claimedAchievements.push(ach.id);
        app.state.jelly += ach.rewardJelly;
        const achStars = Math.round((ach.rewardStars || 10) * getStarGainMultiplier(app.state));
        app.state.stars += achStars;
        absorbHearts(app.state, ach.rewardHearts);
        app.state.stats.totalJellyEarned += ach.rewardJelly;
        saveState(app.state);
        openRewardModal({
          hero: '🏆',
          badge: '마스터 업적 달성',
          title: ach.title,
          desc: `${ach.desc} 목표를 달성했어요!`,
          stars: achStars,
          jelly: ach.rewardJelly,
          hearts: ach.rewardHearts,
          btnText: '확인'
        });
        render();
        return;
      }

      case 'toggle-sound':
        app.state.settings.sound = !app.state.settings.sound;
        audio.setEnabled(app.state.settings.sound);
        if (app.state.settings.sound) audio.pop();
        saveState(app.state);
        render();
        return;

      // ===== v137: ⚡ 그래픽 품질 — 고화질 ↔ 쾌적 모드 (즉시 전환 · localStorage 저장) =====
      case 'set-gfx-quality': {
        const nextQ = setGfxQuality(btn.dataset.quality || 'high');
        if (nextQ === GFX_QUALITY_ECO) {
          audio.pop();
          showToast('쾌적 모드를 켰어요 — 종이 결·발광·수면 반사를 끄고 해상도를 낮춰 화면 전환을 가볍게 해요.');
        } else {
          audio.chime();
          showToast('고화질 모드로 바꿨어요 — 모든 연출을 다시 켰어요.');
        }
        if (app.activeTab === 'album') renderOverlay();
        return;
      }

      case 'set-sound-theme': {
        const theme = btn.dataset.soundTheme || 'cozy';
        app.state.settings.soundTheme = theme;
        audio.setTheme(theme);
        if (app.state.settings.sound) audio.chime();
        saveState(app.state);
        const labelMap = { cozy: '포근한 느낌', dynamic: '역동적인 느낌', lively: '활기찬 느낌' };
        showToast(`사운드를 '${labelMap[theme]}'으로 변경했어요!`);
        render();
        return;
      }

      case 'set-time':
        audio.pop();
        app.state.settings.timeOverride = btn.dataset.time;
        saveState(app.state);
        showToast('마을 시간대 분위기를 변경했어요.');
        renderWorld();
        fadeWorldPeriodBackgrounds();
        if (app.activeTab !== 'room') renderOverlay();
        return;

      // ===== v131: 계절·테마 숲 스킨 · 필드 미니 소품 · 원목 요리 선반 · 시설 일괄 강화 =====
      case 'set-village-theme': {
        audio.chime();
        const t = applyVillageTheme(btn.dataset.villageTheme || 'forest');
        showToast(`마을 테마를 '${t.name}'(으)로 바꿨어요. ${t.desc}`);
        if (app.activeTab === 'album') renderOverlay();
        return;
      }

      case 'cycle-village-theme': {
        audio.pop();
        const nextId = nextVillageThemeId(app.state.settings && app.state.settings.villageTheme);
        const t = applyVillageTheme(nextId);
        showToast(`🍃 마을 테마: '${t.name}' — ${t.desc}`);
        return;
      }

      case 'tap-village-prop': {
        const propId = btn.dataset.prop || '';
        const res = claimVillageProp(app.state, propId, Date.now());
        if (!res.ok) {
          audio.miss();
          if (res.reason === 'cooldown') showToast(`아직 ${formatPropCooldown(res.remainingMs)} 뒤에 다시 놀 수 있어요.`);
          return;
        }
        audio.chime();
        const p = res.prop;
        showToast(`${p.line} 🐾+${res.reward}`);
        // 마을 고양이들이 소품 근처로 놀러 온다
        const lured = lureCatsToPoint(VILLAGE_X + p.lure.x, VILLAGE_Y + p.lure.y, { count: 2 });
        btn.classList.add('is-tapped');
        setTimeout(() => btn.classList.remove('is-tapped'), 520);
        updateVillagePropCooldownsDom();
        saveState(app.state);
        updateHeaderOnly();
        logUserActivity('village', `마을 소품 '${p.name}'에서 한숨 돌렸어요 (고양이 ${lured}마리 불러옴 · 🐾+${res.reward})`);
        return;
      }

      case 'sell-dish': {
        const res = sellDishAt(app.state, Number(btn.dataset.dishIdx));
        if (!res.ok) return;
        audio.chime();
        showToast(`🍽️ ${res.name} 판매! 🐾 +${formatNum(res.price)}`);
        saveState(app.state);
        updateHeaderOnly();
        renderDishShelfDom();
        return;
      }

      case 'sell-all-dishes': {
        const res = sellAllDishes(app.state);
        if (!res.ok) {
          audio.miss();
          showToast('선반에 판매할 요리가 없어요.');
          return;
        }
        audio.fanfare();
        showToast(`🍽️ 요리 ${res.count}접시 모두 판매! 🐾 +${formatNum(res.total)}`);
        spawnParticle(`🐾+${formatNum(res.total)}`, 50, 78);
        saveState(app.state);
        updateHeaderOnly();
        renderDishShelfDom();
        return;
      }

      case 'bulk-upgrade-facilities': {
        let count = 0, spent = 0;
        const names = [];
        for (const fid of FACILITY_IDS) {
          if (!canUpgradeFacility(app.state, fid).ok) continue;
          const r = upgradeFacility(app.state, fid);
          if (r.ok) {
            count += 1;
            spent += r.cost;
            names.push(`${r.def.shortName} Lv.${r.level}`);
          }
        }
        if (!count) {
          audio.miss();
          showToast('지금 한 번에 강화할 수 있는 시설이 없어요. (젤리 부족 또는 최고 레벨)');
          return;
        }
        audio.fanfare();
        app.facilityJustUpgraded = { id: 'bulk', level: count, at: Date.now() };
        const sres = seasonSyncPoints();
        saveState(app.state);
        showToast(`⚒️ 시설 ${count}개 일괄 강화! ${names.join(' · ')} (🐾 ${formatNum(spent)} 사용)${seasonGainSuffix(sres)}`);
        logUserActivity('facility', `시설 일괄 강화 ${count}개 (${names.join(', ')})`);
        render();
        return;
      }

      case 'save-nickname': {
        const input = document.getElementById('nicknameInput');
        const val = sanitizeDisplayName(input?.value || '', VISIT_NICKNAME_MAX_LEN);
        if (!val) return;
        audio.chime();
        app.state.settings.nickname = val;
        // v113: 닉네임 통일 기반 — 방명록 닉네임(nyang_guestbook_nick_v1)도 같은 값으로 동기화
        syncGuestbookNickname(app.state);
        app.guestbook.nickname = getDisplayNickname(app.state);
        saveState(app.state);
        // v114: 변경한 닉네임을 접속 기록에 바로 반영 (쿨다운 무시하고 즉시 전송)
        markNicknameOnboarded();
        sendVisit(app.state, { force: true });
        showToast(`이제 고양이들이 '${val}'(이)라고 불러줄게요!`);
        render();
        return;
      }

      case 'copy-backup': {
        const code = exportSaveCode(app.state);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(() => {
            audio.chime();
            showToast('백업 코드가 클립보드에 복사되었어요!');
          }).catch(() => {
            window.prompt('아래 백업 코드를 복사해 메모장에 보관해 주세요:', code);
          });
        } else {
          window.prompt('아래 백업 코드를 복사해 메모장에 보관해 주세요:', code);
        }
        return;
      }

      case 'open-restore':
        audio.pop();
        app.modal = { type: 'restore' };
        renderModal();
        return;

      case 'confirm-restore': {
        const ta = document.getElementById('restoreCodeInput');
        const restored = importSaveCode(ta?.value || '');
        if (!restored) {
          audio.miss();
          showToast('올바른 NYANG1: 백업 코드를 입력해 주세요.');
          return;
        }
        audio.fanfare();
        app.state = restored;
        ensureDailyFavRequest(app.state, getKstDateKey(), CATS, SNACKS);
        ensureWeatherGuestState(app.state, getKstDateKey());
        app.activeFloor = 'kitchen';
        app.catMotion = {};
        app.previewFurnId = null;
        app.previewCostumeId = null;
        app.selectedWardrobeCatId = null;
        app.selectedDiaryCatId = null;
        audio.setEnabled(app.state.settings.sound);
        audio.setTheme(app.state.settings.soundTheme || 'cozy');
        app.modal = null;
        showToast('게임 데이터를 성공적으로 복원했어요!');
        render();
        return;
      }
    }
  }

  const mergeCell = e.target.closest('.merge-cell');
  if (mergeCell) {
    if (app.justDragged) return;
    if (app.autoCooking) {
      stopAutoCooking('수동 조작으로 전환했어요.');
    }
    const idx = Number(mergeCell.dataset.cellIdx);
    if (app.selectedCell === null) {
      if (app.state.mergeBoard[idx]) {
        audio.pop();
        app.selectedCell = idx;
        app.lastMergedCell = null;
        updateMergeDOM();
      }
    } else {
      tryMergeOrMove(app.selectedCell, idx);
    }
    return;
  }

  const catSprite = e.target.closest('.cat-interactive');
  if (catSprite && catSprite.dataset.catId) {
    const xPct = parseFloat(catSprite.style.left) || 50;
    const yPct = parseFloat(catSprite.style.top) || 76;
    petCat(catSprite.dataset.catId, true, { xPct, yPct });
    return;
  }

  const roomStage = e.target.closest('#roomSvg');
  if (roomStage && !e.target.closest('button') && !app.showDecorPanel) {
    const rect = roomStage.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    if (yPct >= 66) {
      callNearestCatTo(xPct, yPct);
    }
    return;
  }

  // v75: 꾸미기 모드에서 가구·핸들 바깥의 빈 배경을 클릭하면 선택(핸들)을 해제
  if (roomStage && app.showDecorPanel && app.selectedFurnCat) {
    const onFurnitureOrGizmo = e.target.closest && e.target.closest('.room-furn-item, #furnEditGizmo');
    if (!onFurnitureOrGizmo) selectFurnitureItem(null);
  }

  const navBtn = e.target.closest('.nav-btn');
  if (navBtn) {
    audio.pop();
    switchTab(navBtn.dataset.tab);
    return;
  }
});

// ===== 방치형 1초 틱 루프 =====
let tickCount = 0;
setInterval(() => {
  updateLimitedShopCountdown();
  updateDailyBoardCountdown();
  syncZoneDlcTick();
  syncZoneEventTick();
  const rate = getIncomePerSec(app.state);
  app.state.jelly += rate;
  app.state.stats.totalJellyEarned += rate;

  tickCount++;
  const recoverInterval = getEnergyRecoverIntervalSec(app.state);
  const maxE = getMaxEnergy(app.state);
  if (tickCount % recoverInterval === 0 && app.state.energy < maxE) {
    app.state.energy += 1;
    const ep = document.querySelector('.energy-pill strong');
    if (ep) ep.textContent = `${app.state.energy}/${maxE}`;
  }

  if (tickCount % 30 === 0 && !app.activeArcadeId && !app.modal) {
    const dailyRolled = ensureDailyState(app.state);
    const boardRolled = ensureDailyBoardState(app.state);
    // v109: 오늘의 부탁·날씨 손님도 KST 자정에 갱신
    const v109Key = getKstDateKey();
    const favRolled = app.state.dailyFavRequest?.dateKey !== v109Key;
    const guestRolled = app.state.weatherGuest?.dateKey !== v109Key;
    ensureDailyFavRequest(app.state, v109Key, CATS, SNACKS);
    ensureWeatherGuestState(app.state, v109Key);
    // v112: 시즌 패스도 KST 기준으로 자동 전환
    const prevSeasonId = app.state.seasonPass?.seasonId || '';
    ensureSeasonPassState(app.state);
    const seasonRolled = (app.state.seasonPass?.seasonId || '') !== prevSeasonId;
    if (dailyRolled || boardRolled || favRolled || guestRolled || seasonRolled) {
      saveState(app.state);
      showToast(seasonRolled
        ? '✨ 새로운 시즌 패스가 시작되었어요! 오늘의 부탁과 날씨 손님, 미션도 새로 갱신됐어요.'
        : '새로운 하루가 시작되었어요! 오늘의 부탁과 날씨 손님, 미션이 갱신되었어요.');
      render();
      maybeAutoShowDailyNews();
      return;
    }
  }

  updateHeaderOnly();

  // v131: 원목 요리 선반 자동 생산(45초마다 한 접시) · 필드 소품 쿨타임 표시 갱신
  const autoDish = autoProduceDish(app.state, Date.now());
  if (autoDish) renderDishShelfDom();
  updateVillagePropCooldownsDom();

  if (app.allPetCooldown > 0) {
    app.allPetCooldown -= 1;
    const petBtn = document.querySelector('[data-action="pet-all"] .act-txt');
    if (petBtn) petBtn.textContent = app.allPetCooldown > 0 ? `${app.allPetCooldown}s` : '쓰담';
    const btnEl = document.querySelector('[data-action="pet-all"]');
    if (btnEl) btnEl.classList.toggle('cooldown', app.allPetCooldown > 0);
  }

  if (tickCount % 10 === 0) {
    saveState(app.state);
  }
}, 1000);

// 백그라운드 전환 / 복귀 시 자동 저장 & 오프라인 보상
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    app.hiddenAt = Date.now();
    saveState(app.state);
  } else if (app.hiddenAt) {
    app.hiddenAt = null;
    const rolledOver = ensureDailyState(app.state);
    ensureDailyBoardState(app.state);
    ensureDailyFavRequest(app.state, getKstDateKey(), CATS, SNACKS);
    ensureWeatherGuestState(app.state, getKstDateKey());
    ensureSeasonPassState(app.state);
    syncSeasonPassFromState(app.state, Date.now());
    const offline = computeOfflineProgress(app.state, Date.now());
    if (offline) {
      const applied = applyOfflineReward(app.state, offline);
      if (applied.jelly > 0 || applied.affection > 0) {
        showToast(`🧺 쉬는 동안 고양이들이 모은 🐾+${formatNum(applied.jelly)}${applied.affection > 0 ? ` · 호감도 +${applied.affection}` : ''} (자동 지급)`);
      }
    }
    saveState(app.state);
    if (rolledOver && !app.activeArcadeId && !app.modal) {
      render();
    } else {
      updateHeaderOnly();
    }
    maybeAutoShowDailyNews();
  }
});

window.addEventListener('beforeunload', () => saveState(app.state));

// ===== v140: 미니게임을 플레이 중에 화면을 끄거나 앱을 전환해도 진행 상황을 저장하고 멈춘다 =====
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return; // 다시 켜졌을 때: 자동 일시정지 상태(계속하기 대기) 그대로 — 리셋 없음
  if (!app.arcadeOverlay && isArcadeRunActive()) {
    enterArcadePause('pause', 'hidden');
  }
});

// 페이지가 덮어지거나 새로고침될 때 마지막 상태를 한 번 더 저장 (화면은 그대로)
window.addEventListener('pagehide', () => {
  if (isArcadeRunActive()) {
    saveArcadeProgress('pagehide');
  }
});

// 브라우저 · 안드로이드 하드웨어 뒤로가기: 바로 나가지 않고 자동 저장 + 일시정지 오버레이
window.addEventListener('popstate', () => {
  if (app.arcadeHistorySkipPop) {
    app.arcadeHistorySkipPop = false;
    return;
  }
  if (isArcadeRunActive()) {
    app.arcadeHistoryPushed = false; // 방금 pop 으로 빠졌으니 다시 깔아 둔다
    pushArcadeHistoryGuard(app.activeArcadeId);
    enterArcadePause('back', 'back');
  }
});

// v113: 기존 세이브 재화 조정(economyVersion)이 일어났으면 첫 로드에서 바로 저장해 1회성 플래그를 확정한다
if (initialState.economyVersion && initialState.economyRebalanced && initialState.economyRebalanced.changed) {
  saveState(initialState);
}
// v113: 휴식 보상은 시작 모달 대신 자동 지급 + 짧은 토스트로 안내
if (initialOffline) {
  const applied = applyOfflineReward(app.state, initialOffline);
  saveState(app.state);
  if (applied.jelly > 0 || applied.affection > 0) {
    showToast(`🧺 쉬는 동안 고양이들이 모은 🐾+${formatNum(applied.jelly)}${applied.affection > 0 ? ` · 호감도 +${applied.affection}` : ''} (자동 지급)`);
  }
}

// v127: 낮(아침·오후)이면 낮 전용 연속 월드 배경·마을 배경을 미리 불러 첫 화면부터 색온도가 통일되게 한다
// (index.html 정적 preload는 황혼 자산용이라 낮에는 사용되지 않으므로 낮 자산을 앞당겨 요청)
function preloadPeriodDayAssets() {
  try {
    if (!isDayPeriod(getTimePeriod(app.state.settings && app.state.settings.timeOverride))) return;
    for (const href of ['./assets/world/world-backdrop-day.webp', './assets/world/village-bg-day.webp']) {
      if (document.querySelector(`link[rel="preload"][href="${href}"]`)) continue;
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = href;
      link.fetchPriority = 'high';
      document.head.appendChild(link);
    }
  } catch { /* 프리로드는 성능 힌트일 뿐이라 실패해도 무방 */ }
}

// 새 버전 첫 실행 시 패치 안내 → (필요하면) 첫 실행 닉네임 안내 → 오늘의 신문 순서로 이어서 표시
enqueuePatchNoticeIfNeeded();
enqueueNicknameOnboardingIfNeeded();

// v131: 마을 계절·테마 숲 스킨 복원 (localStorage 우선 · 없으면 세이브 설정) + 요리 선반 초기화
(function initVillageThemeState() {
  try {
    const stored = safeLocalGet(VILLAGE_THEME_STORAGE_KEY);
    if (isValidVillageTheme(stored)) app.state.settings.villageTheme = stored;
    else safeLocalSet(VILLAGE_THEME_STORAGE_KEY, normalizeVillageTheme(app.state.settings.villageTheme));
  } catch { /* ignore */ }
  document.documentElement.dataset.villageTheme = normalizeVillageTheme(app.state.settings.villageTheme);
  ensureDishShelf(app.state, Date.now());
})();

// v131: 창 크기·폰트 로드가 바뀌면 방 창문 유리박스도 다시 계산해 실내 비·눈 침투 0건 유지
window.addEventListener('resize', () => {
  requestAnimationFrame(() => { try { confineRoomWeatherFx(worldRoot); } catch { /* ignore */ } });
});
try {
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => confineRoomWeatherFx(worldRoot)).catch(() => {});
} catch { /* ignore */ }

bindWorldCameraGestures();
bindFurnitureDrag();
bindFurnitureTouchGestures();
bindFurniturePcControls();
initGfxQuality(); // v137: 저장된 그래픽 품질(고화질/쾌적 모드) 복원 — body.perf-eco · html[data-gfx-quality]
initWeatherSkyFx(); // v78: 캐시된 실시간 날씨로 첫 렌더부터 연출 적용
hydrateStaticNicons(); // v127: 상단 HUD·하단 독 내비의 커스텀 아이콘을 채운다
preloadPeriodDayAssets(); // v127: 낮 시간대엔 낮 배경 자산을 앞당겨 요청
// v101: 첫 접속 시 해금 존에 즉시 깜짝 이벤트 1건 오픈 (30분 이상 방치 후에도 최대 1건)
if (tickZoneEvents(app.state, Date.now()).changed) saveState(app.state);
// v112: v109~v111 연동(오늘의 부탁·날씨 손님·시설 강화·사진 추억)으로 쌓인 시즌 포인트 동기화
if (syncSeasonPassFromState(app.state, Date.now()).added > 0) saveState(app.state);
render();
// v118: PixiJS WebGL 월드 환경·파티클 레이어 시작 — 비동기 로드이고, 실패·WebGL 미지원·모션 최소화 시 기존 DOM/CSS 연출 그대로 유지
initPixiWorld({
  camera: worldCam,
  getViewport: getViewportSize,
  getScene: () => ({ unlockedZones: app.state.unlockedZones || ['village'] })
});
// v119: 고양이 60fps 절차적 모션 — Pixi ticker 에 얹어 구동(폴백 시 rAF), reduced-motion 이면 정적 유지
initCatMotion();
initDateTimeWeatherWidget();

showNextStartupModal();
maybeAutoShowDailyNews();
initServiceWorkerUpdates();
// v114: 접속 로그 — 앱 로드 1회 기록 + 화면 복귀 시 30분 쿨다운 갱신 (실패해도 게임에 영향 없음)
initVisitTracker({ getState: () => app.state });

document.addEventListener('input', (e) => {
  const el = e.target;
  if (!el || !el.id) return;
  if (el.id === 'guestbookNick') {
    app.guestbook.nickname = String(el.value || '').slice(0, 12);
  } else if (el.id === 'guestbookMessage') {
    app.guestbook.message = String(el.value || '').slice(0, 200);
    const counter = document.getElementById('guestbookCount');
    if (counter) counter.textContent = `${app.guestbook.message.length}/200`;
  } else if (el.id === 'photoMemoInput') {
    app.photoCard.memo = String(el.value || '').slice(0, PHOTO_CARD_MEMO_MAX);
    safeLocalSet(PHOTO_MEMO_KEY, app.photoCard.memo);
    const counter = document.getElementById('photoMemoCount');
    if (counter) counter.textContent = `${app.photoCard.memo.length}/${PHOTO_CARD_MEMO_MAX}`;
    schedulePhotoCardRefresh(180);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && document.activeElement?.id === 'catChatInput') {
    e.preventDefault();
    sendCatChatMessage();
  }
  if (e.key === 'Enter' && document.activeElement?.id === 'photoMemoInput') {
    e.preventDefault();
    document.activeElement.blur();
    refreshPhotoCard();
  }
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && document.activeElement?.id === 'guestbookMessage') {
    e.preventDefault();
    submitGuestbookEntry();
  }
  if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.dataset?.action === 'go-home') {
    e.preventDefault();
    document.activeElement.click();
  } else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement && document.activeElement.tagName !== 'BUTTON' && document.activeElement.dataset?.action) {
    // v109: div role=button(날씨 위젯 등)도 키보드로 열 수 있게
    e.preventDefault();
    document.activeElement.click();
  }
  if (e.key === 'Escape') {
    if (app.modal) {
      closeActiveModal();
    } else if (app.activeTab !== 'room') {
      switchTab('room');
    }
  }
});

// ===== v134: 유휴(Idle) 제니 모드 — 4초 무입력이면 HUD·헤더·배너·퀵·하단 독이 스르륵 사라지고, 만지면 바로 돌아온다 =====
//  · PC(마우스·휠·키보드)·모바일(터치) 모두: 입력이 IDLE_HIDE_MS 동안 없으면 body.hud-idle + 독 is-visible 해제
//  · 모달·오버레이 패널(가마솥·의상실·오락실·기록)·꾸미기/간식 드로어·수다·오락실 게임 중에는 절대 숨기지 않는다
//  · 어떤 입력이든 lastActivity 를 갱신하고 즉시 메뉴를 되살린 뒤 다시 유휴 타이머를 시작한다
const HUD_IDLE_MS = 4000;
(() => {
  const dockEl = document.getElementById('bottomNavDock');
  const body = document.body;
  let lastActivity = performance.now();
  let hudIdle = false;

  function isChromeLockedOpen() {
    if (app.modal) return true;                                   // 패치노트·뉴스·수다·포토카드 등 모든 모달
    if (document.querySelector('.modal-backdrop')) return true;
    if (app.activeTab !== 'room') return true;                   // 가마솥·의상실·오락실·기록 오버레이 패널
    if (app.showDecorPanel || app.showSnacks) return true;       // 꾸미기·간식 하프 드로어
    if (body.classList.contains('panel-merge-open')) return true;
    if (body.classList.contains('room-split-open')) return true;
    if (body.classList.contains('is-playing-arcade')) return true;
    if (overlayRoot && overlayRoot.classList.contains('open')) return true;
    return false;
  }

  function setHudIdle(on) {
    if (on === hudIdle) return;
    hudIdle = on;
    body.classList.toggle('hud-idle', on);
    if (dockEl) dockEl.classList.toggle('is-visible', !on);
    body.classList.toggle('dock-visible', !on);
  }

  function markActivity() {
    lastActivity = performance.now();
    if (hudIdle) setHudIdle(false);
  }

  function tickIdle() {
    if (isChromeLockedOpen()) {
      // 모달·드로어가 열려 있는 동안에는 유휴 숨김을 멈추고 항상 메뉴를 보여 준다
      lastActivity = performance.now();
      if (hudIdle) setHudIdle(false);
      if (dockEl && !dockEl.classList.contains('is-visible') && app.activeTab === 'room') dockEl.classList.add('is-visible');
      return;
    }
    const shouldIdle = performance.now() - lastActivity >= HUD_IDLE_MS;
    if (shouldIdle !== hudIdle) setHudIdle(shouldIdle);
    // 첫 진입·모달 닫힘 직후에는 독이 보이도록
    if (!hudIdle && dockEl && !dockEl.classList.contains('is-visible')) {
      dockEl.classList.add('is-visible');
      body.classList.add('dock-visible');
    }
  }

  for (const evt of ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'wheel', 'keydown', 'mousedown', 'click']) {
    window.addEventListener(evt, markActivity, { passive: true });
  }
  // 스크롤·포커스도 활동으로 본다 (캡처 단계)
  window.addEventListener('scroll', markActivity, { passive: true, capture: true });
  window.addEventListener('focusin', markActivity, true);

  // 첫 진입: 메뉴가 보인 상태에서 시작해 4초 뒤 유휴 모드로
  setHudIdle(false);
  if (dockEl) { dockEl.classList.add('is-visible'); body.classList.add('dock-visible'); }
  lastActivity = performance.now();
  setInterval(tickIdle, 200);
})();
