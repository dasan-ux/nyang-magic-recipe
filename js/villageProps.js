// 냥이네 마법의 레시피 v131 — 마을 필드 미니 휴식·놀이 소품 8종
//  · 파스텔 수채화 + 따뜻한 갈색 손그림 잉크선(assets/world/props/prop-*.webp, 투명 RGBA WebP)
//  · 마을 빈자리에 기존 건물·게시판·우편함·가마솥과 겹치지 않게 오밀조밀 배치
//  · 탭하면 짧은 말풍선 + 반짝 이펙트 + 소소한 젤리 보상(쿨타임 5분) → 마을 고양이들이 근처로 놀러 온다

export const PROP_COOLDOWN_MS = 5 * 60 * 1000;
export const PROP_STATE_KEY = 'villagePropCooldowns';

// 좌표는 마을 로컬(1800×1260) 기준. lure 는 고양이가 놀러 올 수 있는 산책 가능 지점.
export const VILLAGE_PROPS = Object.freeze([
  {
    id: 'hammock', name: '해먹 쉼터', img: 'assets/world/props/prop-hammock.webp',
    x: 1512, y: 846, w: 134, h: 95, z: 11, lure: { x: 1500, y: 895 },
    reward: 6, line: '살랑살랑~ 해먹에서 한숨 돌려요!', fx: 'sparkle'
  },
  {
    id: 'busking', name: '통나무 버스킹', img: 'assets/world/props/prop-busking.webp',
    x: 1285, y: 350, w: 170, h: 148, z: 11, lure: { x: 1285, y: 470 },
    reward: 8, line: '딩가딩가~ 통나무 무대 노래가 울려요!', fx: 'music'
  },
  {
    id: 'fishing', name: '연못 낚시 데크', img: 'assets/world/props/prop-fishing.webp',
    x: 320, y: 420, w: 130, h: 130, z: 11, lure: { x: 440, y: 470 },
    reward: 5, line: '첨벙! 연못가 낚시 데크가 반짝여요.', fx: 'sparkle'
  },
  {
    id: 'strawberry', name: '딸기밭', img: 'assets/world/props/prop-strawberry.webp',
    x: 250, y: 850, w: 130, h: 87, z: 11, lure: { x: 250, y: 800 },
    reward: 5, line: '탐스러운 딸기가 주렁주렁 열렸어요!', fx: 'heart'
  },
  {
    // v132: 크리스마스 트리(XMAS_SPOT 602~750, 785~993)와 겹치던 자리에서 왼쪽 아래 빈 잔디(딸기밭 아래·게시판 왼쪽)로 이동
    id: 'picnic', name: '피크닉 돗자리', img: 'assets/world/props/prop-picnic.webp',
    x: 250, y: 1000, w: 150, h: 92, z: 11, lure: { x: 250, y: 930 },
    reward: 7, line: '냠냠~ 돗자리 위 피크닉이 준비됐어요!', fx: 'heart'
  },
  {
    // v132: 하단 원목 요리 선반에 이름표가 걸리지 않게 9px 위로 + 이름표를 소품 위쪽에 띄운다
    id: 'beanbag', name: '빈백 커피 쉼터', img: 'assets/world/props/prop-beanbag.webp',
    x: 1125, y: 866, w: 130, h: 102, z: 11, lure: { x: 1125, y: 905 }, labelPos: 'top',
    reward: 6, line: '호로록~ 빈백에 푹 빠져 커피 한 모금!', fx: 'sparkle'
  },
  {
    id: 'carousel', name: '작은 회전목마', img: 'assets/world/props/prop-carousel.webp',
    x: 1505, y: 390, w: 130, h: 168, z: 11, lure: { x: 1560, y: 480 },
    reward: 8, line: '빙글빙글~ 작은 회전목마가 돌아가요!', fx: 'music'
  },
  {
    id: 'footbath', name: '온천 족욕탕', img: 'assets/world/props/prop-footbath.webp',
    x: 480, y: 330, w: 140, h: 125, z: 11, lure: { x: 470, y: 450 },
    reward: 6, line: '아~ 온천 족욕탕에 발 담그니 따뜻해요!', fx: 'sparkle'
  }
]);

const PROP_BY_ID = Object.fromEntries(VILLAGE_PROPS.map(p => [p.id, p]));

export function getVillageProp(id) {
  return PROP_BY_ID[id] || null;
}

export function listVillageProps() {
  return VILLAGE_PROPS.map(p => ({ ...p, lure: { ...p.lure } }));
}

export function createDefaultVillagePropCooldowns() {
  return {};
}

export function sanitizeVillagePropCooldowns(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const p of VILLAGE_PROPS) {
    const t = Number(raw[p.id]);
    if (Number.isFinite(t) && t > 0) out[p.id] = Math.round(t);
  }
  return out;
}

export function getPropCooldownRemainingMs(state, propId, now = Date.now()) {
  const last = Number(state && state[PROP_STATE_KEY] && state[PROP_STATE_KEY][propId]) || 0;
  if (!last) return 0;
  return Math.max(0, last + PROP_COOLDOWN_MS - now);
}

export function formatPropCooldown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// 소품 탭 보상 수령 — 쿨타임이 끝났으면 젤리 지급 + 쿨타임 시작
export function claimVillageProp(state, propId, now = Date.now()) {
  const prop = getVillageProp(propId);
  if (!state || !prop) return { ok: false, reason: 'unknown' };
  const remain = getPropCooldownRemainingMs(state, propId, now);
  if (remain > 0) return { ok: false, reason: 'cooldown', remainingMs: remain, prop };
  if (!state[PROP_STATE_KEY] || typeof state[PROP_STATE_KEY] !== 'object') state[PROP_STATE_KEY] = {};
  state[PROP_STATE_KEY][propId] = now;
  const reward = prop.reward;
  state.jelly = (Number(state.jelly) || 0) + reward;
  if (state.stats) state.stats.totalJellyEarned = (Number(state.stats.totalJellyEarned) || 0) + reward;
  return { ok: true, reason: 'ok', prop, reward };
}
