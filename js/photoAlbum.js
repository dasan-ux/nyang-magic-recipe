// 냥이네 마법의 레시피 - v111 📖 포토카드 앨범(사진첩) & 오늘의 사진 추억 보상
//  · IndexedDB('nyang_photo_album_v1')에 포토카드 썸네일 + 메타데이터 저장 (불가 환경은 안전한 메모리 폴백)
//  · 월별 스크랩북 그룹화 · 최대 120장 상한(넘치면 오래된 사진부터 자동 정리)
//  · KST 1일 1회 「오늘의 추억 완성!」 보상: ★20 · 🐾1,000 · 함께 찍힌 냥이 호감도 +3 (v109 호감도 연동)
// 순수 로직 + 저장 어댑터 모듈 — DOM 직접 조작 없음.

import { getKstDateKey } from './limitedShop.js';
import { addAffection } from './cozyLife.js';

export const PHOTO_ALBUM_DB_NAME = 'nyang_photo_album_v1';
export const PHOTO_ALBUM_DB_VERSION = 1;
export const PHOTO_ALBUM_STORE = 'photos';
export const PHOTO_ALBUM_META_VERSION = 1;
export const PHOTO_ALBUM_MAX_PHOTOS = 120;
export const PHOTO_THUMB_MAX_SIDE = 360;
export const PHOTO_THUMB_QUALITY = 0.78;
export const PHOTO_FULL_QUALITY = 0.84;
export const PHOTO_CARD_W = 1080;
export const PHOTO_CARD_H = 1350;
// v113: 일일 별 공급 축소 — ★20→★5 · 🐾1,000→🐾300
export const PHOTO_MEMORY_REWARD = Object.freeze({ stars: 5, jelly: 300, affection: 3 });
export const PHOTO_FRAME_LABELS = Object.freeze({
  parchment: '양피지 클래식',
  sakura: '벚꽃 편지지',
  night: '밤하늘 별빛',
  // v112: 시즌 패스 Lv.10 시즌 한정 프레임
  starlight: '별빛 여정 액자'
});

function isDateKey(v) {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

// ===== state.photoAlbumMeta (v112 시즌 패스에서도 바로 집계 가능한 형태) =====
export function createDefaultPhotoAlbumMeta() {
  return { version: PHOTO_ALBUM_META_VERSION, totalPhotos: 0, lastRewardDateKey: '', rewardCount: 0 };
}

export function sanitizePhotoAlbumMeta(raw) {
  const base = createDefaultPhotoAlbumMeta();
  if (!raw || typeof raw !== 'object') return base;
  const total = Number(raw.totalPhotos);
  const rewards = Number(raw.rewardCount);
  return {
    version: PHOTO_ALBUM_META_VERSION,
    totalPhotos: Number.isFinite(total) ? Math.max(0, Math.min(9999, Math.floor(total))) : 0,
    lastRewardDateKey: isDateKey(raw.lastRewardDateKey) ? raw.lastRewardDateKey : '',
    rewardCount: Number.isFinite(rewards) ? Math.max(0, Math.min(99999, Math.floor(rewards))) : 0
  };
}

export function ensurePhotoAlbumMeta(state) {
  if (!state || typeof state !== 'object') return createDefaultPhotoAlbumMeta();
  state.photoAlbumMeta = sanitizePhotoAlbumMeta(state.photoAlbumMeta);
  return state.photoAlbumMeta;
}

export function getPhotoAlbumMeta(state) {
  return state && state.photoAlbumMeta ? sanitizePhotoAlbumMeta(state.photoAlbumMeta) : createDefaultPhotoAlbumMeta();
}

export function isPhotoMemoryRewardClaimed(state, dateKey = getKstDateKey()) {
  return getPhotoAlbumMeta(state).lastRewardDateKey === dateKey;
}

// ===== KST 날짜 · 월 =====
export function getPhotoDateKey(now = Date.now()) {
  return getKstDateKey(now);
}

export function getPhotoMonthKeyFromDateKey(dateKey = '') {
  return isDateKey(dateKey) ? dateKey.slice(0, 7) : '';
}

export function formatPhotoMonthLabel(monthKey = '') {
  const m = /^(\d{4})-(\d{2})$/.exec(String(monthKey || ''));
  if (!m) return String(monthKey || '');
  return `${m[1]}년 ${Number(m[2])}월`;
}

export function formatPhotoTimeLabel(createdAt = 0) {
  const t = Number(createdAt);
  if (!Number.isFinite(t) || t <= 0) return '';
  const k = new Date(t + 9 * 3600 * 1000);
  const hh = String(k.getUTCHours()).padStart(2, '0');
  const mm = String(k.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getPhotoRecordMonthKey(record) {
  if (!record) return '';
  if (typeof record.monthKey === 'string' && /^\d{4}-\d{2}$/.test(record.monthKey)) return record.monthKey;
  return getPhotoMonthKeyFromDateKey(record.dateKey || '');
}

// ===== 레코드 =====
export function createPhotoAlbumId(now = Date.now(), rand = Math.random()) {
  const r = Math.floor(Math.max(0, Math.min(0.999999, Number(rand) || 0)) * 1679616).toString(36).padStart(4, '0');
  return `photo_${Number(now) || Date.now()}_${r}`;
}

export function buildPhotoAlbumRecord(input = {}) {
  const createdAt = Number.isFinite(Number(input.createdAt)) ? Number(input.createdAt) : Date.now();
  const dateKey = isDateKey(input.dateKey) ? input.dateKey : getKstDateKey(createdAt);
  const monthKey = dateKey.slice(0, 7);
  const frame = PHOTO_FRAME_LABELS[input.frame] ? input.frame : 'parchment';
  const rawCatIds = Array.isArray(input.catIds) ? input.catIds : [];
  const catIds = [...new Set(rawCatIds.filter(id => typeof id === 'string' && id.trim()))].slice(0, 30);
  const memo = String(input.memo || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  const floorId = String(input.floorId || 'kitchen').replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'kitchen';
  return {
    id: typeof input.id === 'string' && input.id ? input.id.slice(0, 64) : createPhotoAlbumId(createdAt, input.rand),
    createdAt,
    dateKey,
    monthKey,
    floorId,
    floorName: String(input.floorName || '').slice(0, 24),
    frame,
    memo,
    catIds,
    catCount: catIds.length,
    weatherKey: String(input.weatherKey || '').slice(0, 16),
    weatherIcon: String(input.weatherIcon || '').slice(0, 8),
    weatherLabel: String(input.weatherLabel || '').slice(0, 24),
    thumb: typeof input.thumb === 'string' ? input.thumb : '',
    full: typeof input.full === 'string' ? input.full : '',
    width: PHOTO_CARD_W,
    height: PHOTO_CARD_H
  };
}

export function sortPhotosNewestFirst(records = []) {
  return [...(Array.isArray(records) ? records : [])]
    .filter(r => r && typeof r === 'object' && typeof r.id === 'string')
    .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
}

export function groupPhotosByMonth(records = []) {
  const map = new Map();
  for (const r of sortPhotosNewestFirst(records)) {
    const mk = getPhotoRecordMonthKey(r) || 'unknown';
    if (!map.has(mk)) map.set(mk, { monthKey: mk, label: formatPhotoMonthLabel(mk), items: [] });
    map.get(mk).items.push(r);
  }
  return [...map.values()].sort((a, b) => (a.monthKey < b.monthKey ? 1 : (a.monthKey > b.monthKey ? -1 : 0)));
}

export function filterPhotosByMonth(records = [], monthKey = 'all') {
  const sorted = sortPhotosNewestFirst(records);
  if (!monthKey || monthKey === 'all') return sorted;
  return sorted.filter(r => getPhotoRecordMonthKey(r) === monthKey);
}

// 최대 저장 장수 상한 — 최신순으로 limit장만 남기고 나머지는 오래된 것부터 정리 대상
export function enforcePhotoAlbumLimit(records = [], max = PHOTO_ALBUM_MAX_PHOTOS) {
  const n = Number(max);
  const limit = Math.max(1, Math.floor(Number.isFinite(n) ? n : PHOTO_ALBUM_MAX_PHOTOS));
  const sorted = sortPhotosNewestFirst(records);
  return { kept: sorted.slice(0, limit), removed: sorted.slice(limit) };
}

// ===== 오늘의 사진 추억 보상 (KST 1일 1회) =====
// 그날 첫 포토카드를 사진첩에 저장하면 ★20 · 🐾1,000 + 함께 찍힌 보유 고양이 호감도 +3
export function claimDailyPhotoMemoryReward(state, opts = {}) {
  if (!state) return { ok: false, reason: 'no-state' };
  const now = Number.isFinite(Number(opts.now)) ? Number(opts.now) : Date.now();
  const dateKey = isDateKey(opts.dateKey) ? opts.dateKey : getKstDateKey(now);
  const meta = ensurePhotoAlbumMeta(state);
  if (meta.lastRewardDateKey === dateKey) {
    return { ok: false, reason: 'already', dateKey };
  }
  const owned = Array.isArray(state.ownedCats) ? state.ownedCats : [];
  const rawCatIds = Array.isArray(opts.catIds) ? opts.catIds : [];
  const rewarded = [];
  const leveledUp = [];
  for (const catId of [...new Set(rawCatIds)]) {
    if (typeof catId !== 'string' || !owned.includes(catId)) continue;
    const before = state.catAffection && state.catAffection[catId];
    const res = addAffection(state, catId, PHOTO_MEMORY_REWARD.affection);
    if (!res) continue;
    rewarded.push({
      catId,
      gain: Math.max(0, (Number(state.catAffection?.[catId]) || 0) - (Number(before) || 0)),
      lv: res.lv,
      leveledUp: !!res.leveledUp
    });
    if (res.leveledUp) leveledUp.push(catId);
  }
  meta.lastRewardDateKey = dateKey;
  meta.rewardCount = Math.max(0, Math.floor(meta.rewardCount || 0)) + 1;
  state.stars = (Number(state.stars) || 0) + PHOTO_MEMORY_REWARD.stars;
  state.jelly = (Number(state.jelly) || 0) + PHOTO_MEMORY_REWARD.jelly;
  if (state.stats && typeof state.stats === 'object') {
    state.stats.totalJellyEarned = (Number(state.stats.totalJellyEarned) || 0) + PHOTO_MEMORY_REWARD.jelly;
  }
  return {
    ok: true,
    dateKey,
    stars: PHOTO_MEMORY_REWARD.stars,
    jelly: PHOTO_MEMORY_REWARD.jelly,
    affection: PHOTO_MEMORY_REWARD.affection,
    catIds: rewarded.map(r => r.catId),
    rewarded,
    leveledUp
  };
}

// ===== 저장 어댑터 (IndexedDB + 메모리 폴백) =====
// 테스트·사생활 모드처럼 IndexedDB를 못 쓰는 환경에서는 같은 API가 메모리 Map으로 동작한다.
export function createPhotoAlbumStore(options = {}) {
  const forceMemory = !!options.memoryOnly;
  const memory = new Map();
  let cache = new Map();
  let dbPromise = null;
  let degraded = false;

  function isMemoryMode() {
    return forceMemory || degraded || typeof indexedDB === 'undefined';
  }

  function openDb() {
    if (isMemoryMode()) return Promise.reject(new Error('photo-album-memory-mode'));
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        let req;
        try {
          req = indexedDB.open(PHOTO_ALBUM_DB_NAME, PHOTO_ALBUM_DB_VERSION);
        } catch (err) {
          reject(err);
          return;
        }
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(PHOTO_ALBUM_STORE)) {
            const os = db.createObjectStore(PHOTO_ALBUM_STORE, { keyPath: 'id' });
            os.createIndex('createdAt', 'createdAt', { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('photo-album-open-failed'));
        req.onblocked = () => reject(new Error('photo-album-open-blocked'));
      }).catch((err) => {
        dbPromise = null;
        degraded = true;
        throw err;
      });
    }
    return dbPromise;
  }

  function requestP(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('photo-album-request-failed'));
    });
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('photo-album-tx-failed'));
      tx.onabort = () => reject(tx.error || new Error('photo-album-tx-aborted'));
    });
  }

  function memoryList() {
    for (const [id, rec] of memory) cache.set(id, rec);
    return sortPhotosNewestFirst([...cache.values()]);
  }

  async function list() {
    if (!isMemoryMode()) {
      try {
        const db = await openDb();
        const tx = db.transaction(PHOTO_ALBUM_STORE, 'readonly');
        const all = await requestP(tx.objectStore(PHOTO_ALBUM_STORE).getAll());
        cache = new Map((Array.isArray(all) ? all : []).map(r => [r.id, r]));
        for (const [id, rec] of memory) if (!cache.has(id)) cache.set(id, rec);
        return sortPhotosNewestFirst([...cache.values()]);
      } catch (err) {
        // IndexedDB 오류 → 메모리 폴백 (기존 캐시는 유지)
      }
    }
    return memoryList();
  }

  async function get(id) {
    if (!id) return null;
    const all = await list();
    return all.find(r => r.id === id) || null;
  }

  async function remove(id) {
    if (!id) return false;
    memory.delete(id);
    cache.delete(id);
    if (isMemoryMode()) return true;
    try {
      const db = await openDb();
      const tx = db.transaction(PHOTO_ALBUM_STORE, 'readwrite');
      tx.objectStore(PHOTO_ALBUM_STORE).delete(id);
      await txDone(tx);
      return true;
    } catch (err) {
      degraded = true;
      return false;
    }
  }

  async function add(record, opts = {}) {
    const rec = record;
    const max = Math.max(1, Math.floor(Number(opts.max) || PHOTO_ALBUM_MAX_PHOTOS));
    let storedInIdb = false;
    if (!isMemoryMode()) {
      try {
        const db = await openDb();
        const tx = db.transaction(PHOTO_ALBUM_STORE, 'readwrite');
        tx.objectStore(PHOTO_ALBUM_STORE).put(rec);
        await txDone(tx);
        storedInIdb = true;
      } catch (err) {
        degraded = true;
      }
    }
    if (storedInIdb) {
      cache.set(rec.id, rec);
    } else {
      memory.set(rec.id, rec);
      cache.set(rec.id, rec);
    }
    const all = await list();
    const { removed } = enforcePhotoAlbumLimit(all, max);
    const removedIds = [];
    for (const old of removed) {
      if (old.id === rec.id) continue; // 방금 저장한 사진은 지우지 않는다
      const ok = await remove(old.id);
      if (ok) removedIds.push(old.id);
    }
    return { record: rec, removedIds, total: Math.max(0, all.length - removedIds.length) };
  }

  async function clear() {
    memory.clear();
    cache.clear();
    if (isMemoryMode()) return;
    try {
      const db = await openDb();
      const tx = db.transaction(PHOTO_ALBUM_STORE, 'readwrite');
      tx.objectStore(PHOTO_ALBUM_STORE).clear();
      await txDone(tx);
    } catch (err) {
      degraded = true;
    }
  }

  return {
    list,
    get,
    add,
    remove,
    clear,
    isMemoryMode,
    memoryOnly: (v) => { degraded = !!v; }
  };
}

// 앱 전역 기본 저장소 (IndexedDB → 실패 시 메모리 폴백)
export const photoAlbumStore = createPhotoAlbumStore();

export const photoAlbumList = () => photoAlbumStore.list();
export const photoAlbumGet = (id) => photoAlbumStore.get(id);
export const photoAlbumAdd = (record, opts) => photoAlbumStore.add(record, opts);
export const photoAlbumRemove = (id) => photoAlbumStore.remove(id);
export const photoAlbumClear = () => photoAlbumStore.clear();
export const isPhotoAlbumMemoryMode = () => photoAlbumStore.isMemoryMode();
