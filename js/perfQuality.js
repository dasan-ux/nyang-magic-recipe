// ===== v137: ⚡ 그래픽 품질 설정 (고화질 / 쾌적 모드) =====
// - 설정(기록 게시판 → 설정 탭)의 [고화질 | 쾌적 모드] 토글이 이 모듈을 부른다.
// - 고른 값은 localStorage(nyang_gfx_quality_v1)에 저장되고, 새로고침 후에도 유지된다(기본 high).
// - 즉시 반영(재로딩 없음):
//     · <html data-gfx-quality="high|eco"> + <body class="perf-eco"> → CSS 쾌적 규칙(body::after 종이 결 숨김·
//       장식 애니메이션/필터 완화·입자 추가 감쇠)이 바로 켜진다.
//     · window 이벤트 'nyang:gfx-quality-change' → pixiWorld.js 가 해상도 1 고정·파티클/글로우/빛줄기/수면 반사 감쇠.
// - 순수 모듈(DOM·localStorage 없이도 동작) — 테스트에서 normalize/read/apply 를 직접 검증할 수 있다.

export const GFX_QUALITY_STORAGE_KEY = 'nyang_gfx_quality_v1';
export const GFX_QUALITY_HIGH = 'high';
export const GFX_QUALITY_ECO = 'eco';
export const GFX_QUALITY_MODES = Object.freeze([GFX_QUALITY_HIGH, GFX_QUALITY_ECO]);
export const GFX_QUALITY_CHANGE_EVENT = 'nyang:gfx-quality-change';
// 쾌적 모드에서 한 단계 더 줄이는 파티클 배율(고화질은 v137 에서 이미 절반 수준)
export const GFX_QUALITY_ECO_PARTICLE_SCALE = 0.5;

export function normalizeGfxQuality(raw) {
  return raw === GFX_QUALITY_ECO ? GFX_QUALITY_ECO : GFX_QUALITY_HIGH;
}

export function isEcoGfxQuality(raw) {
  return normalizeGfxQuality(raw) === GFX_QUALITY_ECO;
}

export function nextGfxQuality(raw) {
  return normalizeGfxQuality(raw) === GFX_QUALITY_ECO ? GFX_QUALITY_HIGH : GFX_QUALITY_ECO;
}

// 저장된 값을 읽는다 — 없거나 깨졌으면 기본값 high
export function readStoredGfxQuality(storage) {
  try {
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return GFX_QUALITY_HIGH;
    return normalizeGfxQuality(store.getItem(GFX_QUALITY_STORAGE_KEY));
  } catch { return GFX_QUALITY_HIGH; }
}

// DOM 반영: html[data-gfx-quality] + body.perf-eco
export function applyGfxQualityDom(quality, doc) {
  const q = normalizeGfxQuality(quality);
  const d = doc || (typeof document !== 'undefined' ? document : null);
  if (d) {
    try {
      if (d.documentElement) d.documentElement.dataset.gfxQuality = q;
      if (d.body && d.body.classList) d.body.classList.toggle('perf-eco', q === GFX_QUALITY_ECO);
    } catch { /* DOM 이 아직 없어도 값은 진행 */ }
  }
  return q;
}

// 현재 적용 중인 품질(html dataset 우선, 없으면 저장값)
export function getGfxQuality(doc) {
  try {
    const d = doc || (typeof document !== 'undefined' ? document : null);
    const fromDom = d && d.documentElement ? d.documentElement.dataset.gfxQuality : null;
    if (fromDom) return normalizeGfxQuality(fromDom);
  } catch { /* ignore */ }
  return readStoredGfxQuality();
}

// 품질 변경 — 저장 + DOM 반영 + 변경 이벤트 발행(PixiJS 등이 즉시 반영)
export function setGfxQuality(quality, opts = {}) {
  const q = normalizeGfxQuality(quality);
  applyGfxQualityDom(q, opts.doc);
  if (opts.persist !== false) {
    try {
      const store = opts.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      if (store) store.setItem(GFX_QUALITY_STORAGE_KEY, q);
    } catch { /* 저장 실패해도 이번 세션에는 적용 */ }
  }
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent(GFX_QUALITY_CHANGE_EVENT, { detail: { quality: q } }));
    }
  } catch { /* ignore */ }
  return q;
}

// 앱 시작 시 1회 — 저장값 복원 + DOM 반영 (기본 high)
export function initGfxQuality(doc) {
  const q = readStoredGfxQuality();
  applyGfxQualityDom(q, doc);
  return q;
}
