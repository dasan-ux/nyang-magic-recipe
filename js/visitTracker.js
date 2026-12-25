// 냥이네 마법의 레시피 v114 — 닉네임 기준 접속 로그 트래커
//
// - localStorage 에 무작위 deviceId(nyang_device_id_v1)를 한 번 만들어 재사용합니다 (지문 아님).
// - 앱 로드 1회 + 화면이 다시 보일 때(visibilitychange → visible) 30분 쿨다운/갱신 규칙으로 POST /api/visit 호출.
// - 실패해도 게임에는 어떤 영향도 주지 않습니다 (모두 조용히 삼킴).
// - 보내는 항목은 닉네임·deviceId 뿐입니다. 시각은 서버가 KST 로 기록하며 IP·위치·UA 는 보내지 않습니다.

import { sanitizeDisplayName, GUESTBOOK_NICK_STORAGE_KEY } from './storage.js';

export const DEVICE_ID_KEY = 'nyang_device_id_v1';
export const NICK_ONBOARDED_KEY = 'nyang_nick_onboarded_v1';
export const VISIT_LAST_SENT_KEY = 'nyang_visit_last_sent_v1';
export const VISIT_COOLDOWN_MS = 30 * 60 * 1000; // 30분
export const VISIT_ENDPOINT = '/api/visit';
export const DEFAULT_NICKNAME = '주인님';
export const MAX_NICKNAME_LEN = 12;

function resolveStorage(storage) {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function resolveFetch(fetchImpl) {
  if (typeof fetchImpl === 'function') return fetchImpl;
  try {
    if (typeof fetch === 'function') return fetch.bind(globalThis);
  } catch { /* ignore */ }
  return null;
}

function randomHex(random, len) {
  let out = '';
  for (let i = 0; i < len; i++) out += Math.floor(random() * 16).toString(16);
  return out;
}

// 무작위 UUID v4 형태의 기기 ID (crypto.randomUUID 우선, 없으면 Math.random 폴백)
export function generateDeviceId(random = Math.random, cryptoImpl = (typeof crypto !== 'undefined' ? crypto : null)) {
  try {
    if (cryptoImpl && typeof cryptoImpl.randomUUID === 'function') return cryptoImpl.randomUUID();
  } catch { /* ignore */ }
  const h = randomHex(random, 32);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export function isValidDeviceId(id) {
  return typeof id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(id);
}

export function getOrCreateDeviceId(storage = resolveStorage(), random = Math.random, cryptoImpl = undefined) {
  const store = resolveStorage(storage);
  try {
    const saved = store ? store.getItem(DEVICE_ID_KEY) : null;
    if (saved && isValidDeviceId(saved)) return saved;
  } catch { /* ignore */ }
  const id = generateDeviceId(random, cryptoImpl === undefined ? (typeof crypto !== 'undefined' ? crypto : null) : cryptoImpl);
  try { if (store) store.setItem(DEVICE_ID_KEY, id); } catch { /* ignore */ }
  return id;
}

// 접속 기록에 쓸 닉네임. 미설정·기본값('주인님')이면 '' → 서버가 손님-{deviceId 앞4자}로 채웁니다.
export function getVisitNickname(state) {
  const raw = sanitizeDisplayName(state?.settings?.nickname, MAX_NICKNAME_LEN);
  if (!raw || raw === DEFAULT_NICKNAME || raw === '엄마') return '';
  return raw;
}

// 실제로 기록될 닉네임 미리보기 (서버 규칙과 동일)
export function resolveVisitNickname(nickname, deviceId) {
  const cleaned = String(nickname ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ');
  const nick = sanitizeDisplayName(cleaned, MAX_NICKNAME_LEN);
  if (nick && nick !== DEFAULT_NICKNAME && nick !== '엄마') return nick;
  const short = String(deviceId || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 4) || '0000';
  return `손님-${short}`;
}

// 30분 쿨다운: 마지막 전송 후 30분이 지나야 다시 보냄. force=true 면 쿨다운 무시(앱 로드 1회·닉네임 변경 직후).
export function shouldSendVisit(lastSentAt, now = Date.now(), { force = false } = {}) {
  if (force) return true;
  const last = Number(lastSentAt);
  if (!Number.isFinite(last) || last <= 0) return true;
  if (now < last) return true; // 기기 시계가 뒤로 간 경우
  return (now - last) >= VISIT_COOLDOWN_MS;
}

export function buildVisitPayload(state, deviceId) {
  const nickname = resolveVisitNickname(getVisitNickname(state), deviceId);
  return { nickname, deviceId };
}

// 닉네임 온보딩(첫 실행 1회) 노출 여부: 아직 안내하지 않았고 + 닉네임이 기본값일 때만
export function shouldShowNicknameOnboarding(state, storage = resolveStorage()) {
  const store = resolveStorage(storage);
  try {
    if (store && store.getItem(NICK_ONBOARDED_KEY)) return false;
  } catch { /* ignore */ }
  return !getVisitNickname(state);
}

export function markNicknameOnboarded(storage = resolveStorage()) {
  const store = resolveStorage(storage);
  try { if (store) store.setItem(NICK_ONBOARDED_KEY, '1'); } catch { /* ignore */ }
  return true;
}

// 접속 기록 전송. 반환값 { ok, skipped?, configured?, status?, error? } — 절대 throw 하지 않음.
export async function sendVisit(state, {
  storage = resolveStorage(),
  fetchImpl = null,
  force = false,
  now = Date.now()
} = {}) {
  const store = resolveStorage(storage);
  const doFetch = resolveFetch(fetchImpl);
  if (!doFetch) return { ok: false, skipped: true, error: 'no_fetch' };

  let lastRaw = null;
  try { lastRaw = store ? store.getItem(VISIT_LAST_SENT_KEY) : null; } catch { /* ignore */ }
  if (!shouldSendVisit(lastRaw, now, { force })) {
    return { ok: false, skipped: true, cooldown: true };
  }

  const deviceId = getOrCreateDeviceId(store);
  const payload = buildVisitPayload(state, deviceId);

  // 같은 틱에서 중복 호출되지 않도록 먼저 시각을 기록
  try { if (store) store.setItem(VISIT_LAST_SENT_KEY, String(now)); } catch { /* ignore */ }

  try {
    const res = await doFetch(VISIT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true
    });
    let data = null;
    try { data = res && typeof res.json === 'function' ? await res.json() : null; } catch { data = null; }
    if (data && data.configured === false) return { ok: false, configured: false, status: res.status };
    return { ok: Boolean(res && res.ok), status: res ? res.status : 0, nickname: payload.nickname, deviceId };
  } catch {
    // 실패해도 게임에 전혀 영향 없음
    return { ok: false, error: 'network' };
  }
}

// 앱 시작 시 연결: 로드 1회(force) + 화면이 다시 보일 때 30분 쿨다운으로 갱신
export function initVisitTracker({ getState, storage = resolveStorage(), fetchImpl = null, now = () => Date.now(), doc = (typeof document !== 'undefined' ? document : null) } = {}) {
  const run = (opts = {}) => sendVisit(getState ? getState() : null, {
    storage,
    fetchImpl,
    now: typeof now === 'function' ? now() : now,
    ...opts
  });

  // 앱 로드 1회 — 같은 방문(30분 내)이면 시트에서 최근 활동만 갱신된다
  run({ force: true });

  const onVisibility = () => {
    try {
      if (doc && doc.visibilityState === 'visible') run({});
    } catch { /* ignore */ }
  };
  if (doc && typeof doc.addEventListener === 'function') {
    doc.addEventListener('visibilitychange', onVisibility);
  }
  return () => {
    if (doc && typeof doc.removeEventListener === 'function') {
      doc.removeEventListener('visibilitychange', onVisibility);
    }
  };
}

export { GUESTBOOK_NICK_STORAGE_KEY };
