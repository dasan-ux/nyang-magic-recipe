// 냥이네 마법의 레시피 - v140: 오락실 미니게임 자동 저장 · 이어하기 슬롯 (localStorage)
//   화면 꺼짐 · 뒤로가기 · 새로고침 · 앱 강제 종료 뒤에도 진행하던 판을 이어서 할 수 있도록
//   직렬화 가능한 스냅샷(게임 ID · 점수 · 전체 상태 · 저장 시각)을 한 슬롯에 보관한다.

export const ARCADE_RESUME_KEY = 'nyang_arcade_resume_v1';
export const ARCADE_RESUME_VERSION = 1;
export const ARCADE_RESUME_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7일 지난 판은 자동 정리

function getStore(storage) {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch (e) {
    return null;
  }
}

export function isValidArcadeResume(rec) {
  if (!rec || typeof rec !== 'object') return false;
  if (rec.v !== ARCADE_RESUME_VERSION) return false;
  if (typeof rec.gameId !== 'string' || !rec.gameId) return false;
  if (!Number.isFinite(rec.score) || rec.score < 0) return false;
  if (!Number.isFinite(rec.savedAt) || rec.savedAt <= 0) return false;
  if (rec.state !== null && rec.state !== undefined && typeof rec.state !== 'object') return false;
  return true;
}

export function readArcadeResume(now = Date.now(), storage = null) {
  const store = getStore(storage);
  if (!store) return null;
  let raw = null;
  try {
    raw = store.getItem(ARCADE_RESUME_KEY);
  } catch (e) {
    return null;
  }
  if (!raw) return null;
  let rec = null;
  try {
    rec = JSON.parse(raw);
  } catch (e) {
    clearArcadeResume(storage);
    return null;
  }
  if (!isValidArcadeResume(rec)) {
    clearArcadeResume(storage);
    return null;
  }
  // 오래된 판 · 시계가 거꾸로 간 저장은 버린다
  if (now - rec.savedAt > ARCADE_RESUME_TTL_MS || rec.savedAt > now + 5 * 60 * 1000) {
    clearArcadeResume(storage);
    return null;
  }
  return rec;
}

export function writeArcadeResume(record, storage = null) {
  const store = getStore(storage);
  if (!store || !record || !record.gameId) return null;
  const rec = {
    v: ARCADE_RESUME_VERSION,
    gameId: String(record.gameId),
    catId: record.catId ? String(record.catId) : '',
    score: Math.max(0, Math.floor(Number(record.score) || 0)),
    savedAt: Number.isFinite(Number(record.savedAt)) && Number(record.savedAt) > 0 ? Number(record.savedAt) : Date.now(),
    elapsed: Math.max(0, Number(record.elapsed) || 0),
    reason: String(record.reason || 'auto'),
    checkpoint: Boolean(record.checkpoint),
    state: record.state && typeof record.state === 'object' ? record.state : null
  };
  if (!isValidArcadeResume(rec)) return null;
  try {
    store.setItem(ARCADE_RESUME_KEY, JSON.stringify(rec));
  } catch (e) {
    return null;
  }
  return rec;
}

export function clearArcadeResume(storage = null) {
  const store = getStore(storage);
  if (!store) return;
  try {
    store.removeItem(ARCADE_RESUME_KEY);
  } catch (e) { /* ignore */ }
}

// "방금 전" · "3분 전" · "2시간 전" · "1일 전"
export function formatResumeAge(savedAt, now = Date.now()) {
  const diff = Math.max(0, now - (Number(savedAt) || 0));
  const min = Math.floor(diff / 60000);
  if (min < 1) return '방금 전';
  if (min < 60) return `${min}분 전`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}시간 전`;
  const day = Math.floor(hr / 24);
  return `${day}일 전`;
}

// 저장 시각을 한국 시간(KST) HH:MM 으로
export function formatResumeClock(savedAt) {
  const t = Number(savedAt) || 0;
  if (!t) return '';
  const d = new Date(t + 9 * 3600 * 1000);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}
