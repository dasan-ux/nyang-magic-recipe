/**
 * 냥이네 마법의 레시피 — 접속 로그·오락실 랭킹 Google Sheets 웹훅 (v123)
 * ---------------------------------------------------------------------------
 * Vercel 서버리스 함수(api/visit.js · api/admin/visits.js · api/arcade-ranking.js)가 POST 로 호출합니다.
 *
 * 요청 본문(JSON)  { token, action, ... }
 *   - action: 'visit'  { nickname, deviceId, visitedAt }  → 접속 기록(같은 기기 30분 이내는 같은 방문으로 최근 활동만 갱신)
 *   - action: 'list'   { range: 'today'|'7d'|'30d'|'all', nickname? } → 닉네임별 요약 + 최근 접속 목록
 *   - action: 'delete' { nickname } → 해당 닉네임 기록 삭제
 *   - action: 'arcade_submit'  { gameId, deviceId, nickname, score } → 오락실 미니게임 최고 기록(같은 gameId+deviceId 는 높을 때만 갱신)
 *   - action: 'arcade_ranking' { gameId, deviceId? } → 해당 미니게임 점수 내림차순 TOP 10 (+ 내 순위 myRank)
 * 응답(JSON) { ok: true, ... } 또는 { ok: false, code }
 *
 * 설정 (Apps Script 편집기 → 프로젝트 설정 → 스크립트 속성)
 *   - SHEET_WEBHOOK_TOKEN : 시트 URL 을 아는 사람이 아무나 쓰지 못하도록 공유 토큰(필수)
 *   - SPREADSHEET_ID      : (선택) 비워 두면 첫 요청 때 새 스프레드시트를 만들어 자동 저장합니다.
 *
 * 주의
 *   - 토큰·시트 ID 를 이 파일에 하드코딩하지 마세요(스크립트 속성에서 읽습니다).
 *   - IP·위치·UA 는 저장하지 않습니다. 저장 항목: 닉네임 · 무작위 기기ID · 접속 시각 · 최근 활동.
 *   - 모든 쓰기/읽기는 LockService 로 직렬화합니다.
 */

var SHEET_LOG = '접속로그';
var SHEET_SUMMARY = '닉네임요약';
var SHEET_ARCADE = '오락실랭킹';
var LOG_HEADERS = ['방문ID', '닉네임', '기기ID', '방문 시각(KST)', '최근 활동(KST)', '기기 방문 횟수'];
var SUMMARY_HEADERS = ['닉네임', '첫 접속', '최근 접속', '오늘 횟수', '누적 횟수', '기기 수', '온라인'];
var ARCADE_HEADERS = ['gameId', 'deviceId', 'nickname', 'score', 'updatedAt'];

var TZ = 'Asia/Seoul';
var MERGE_WINDOW_MS = 30 * 60 * 1000;   // 같은 기기 30분 이내 재접속 = 같은 방문(최근 활동 갱신)
var ONLINE_WINDOW_MS = 2 * 60 * 1000;   // 최근 활동 2분 이내 = 온라인
var MAX_NICK_LEN = 12;
var MAX_LIST_VISITS = 300;
var DEFAULT_NICKNAME = '주인님';
var ARCADE_TOP_N = 10;
var ARCADE_MAX_SCORE = 10000000;        // 비정상 점수 상한
var ARCADE_GAME_ID_RE = /^[a-z][a-z0-9_]{1,31}$/;
var ARCADE_PLAYER_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

// ===== HTTP 진입점 =====

function doGet() {
  return jsonOut_({ ok: true, service: 'nyang-visit-log', version: 'v123' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = parseBody_(e);
    var props = PropertiesService.getScriptProperties();
    var expected = String(props.getProperty('SHEET_WEBHOOK_TOKEN') || '');
    if (!expected || !timingSafeEq_(String(body.token || ''), expected)) {
      return jsonOut_({ ok: false, code: 'unauthorized' });
    }
    if (!lock.tryLock(15000)) {
      return jsonOut_({ ok: false, code: 'busy' });
    }
    var ss = getSpreadsheet_();
    var action = String(body.action || '');
    if (action === 'visit') return jsonOut_(handleVisit_(ss, body));
    if (action === 'list') return jsonOut_(handleList_(ss, body));
    if (action === 'delete') return jsonOut_(handleDelete_(ss, body));
    if (action === 'arcade_submit') return jsonOut_(handleArcadeSubmit_(ss, body));
    if (action === 'arcade_ranking') return jsonOut_(handleArcadeRanking_(ss, body));
    return jsonOut_({ ok: false, code: 'unknown_action' });
  } catch (err) {
    return jsonOut_({ ok: false, code: 'server_error', message: String((err && err.message) || err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

// ===== 시트 준비 =====

function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = String(props.getProperty('SPREADSHEET_ID') || '').trim();
  var ss = null;
  if (id) {
    try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('냥이네 마법의 레시피 — 접속 로그');
    props.setProperty('SPREADSHEET_ID', ss.getId());
  }
  ensureSheets_(ss);
  return ss;
}

function ensureSheets_(ss) {
  if (!ss.getSheetByName(SHEET_LOG)) {
    var log = ss.insertSheet(SHEET_LOG);
    log.appendRow(LOG_HEADERS);
    log.setFrozenRows(1);
  }
  if (!ss.getSheetByName(SHEET_SUMMARY)) {
    var sum = ss.insertSheet(SHEET_SUMMARY);
    sum.appendRow(SUMMARY_HEADERS);
    sum.setFrozenRows(1);
  }
  if (!ss.getSheetByName(SHEET_ARCADE)) {
    var arc = ss.insertSheet(SHEET_ARCADE);
    arc.appendRow(ARCADE_HEADERS);
    arc.setFrozenRows(1);
  }
  // 새 스프레드시트의 기본 빈 시트 정리
  var leftovers = ['Sheet1', '시트1'];
  for (var i = 0; i < leftovers.length; i++) {
    var def = ss.getSheetByName(leftovers[i]);
    if (def && def.getLastRow() === 0 && ss.getSheets().length > 3) {
      try { ss.deleteSheet(def); } catch (e) {}
    }
  }
  return ss;
}

// ===== action: visit =====

function handleVisit_(ss, body) {
  var deviceId = String(body.deviceId || '').trim().slice(0, 64);
  if (!deviceId) return { ok: false, code: 'bad_device_id' };
  var nickname = cleanNick_(body.nickname, deviceId);
  var nowMs = toMs_(body.visitedAt) || Date.now();
  var log = ss.getSheetByName(SHEET_LOG);
  var rows = readLogRows_(ss);
  var prev = findLatestByDevice_(rows, deviceId);

  if (prev && (nowMs - prev.lastSeen) < MERGE_WINDOW_MS) {
    // 같은 방문(30분 이내): 최근 활동만 갱신, 닉네임이 바뀌었으면 최신 닉네임으로 반영
    var lastSeen = Math.max(nowMs, prev.lastSeen);
    log.getRange(prev.rowIndex, 2).setValue(nickname);
    log.getRange(prev.rowIndex, 5).setValue(new Date(lastSeen));
    rebuildSummary_(ss);
    return {
      ok: true, merged: true, visitId: prev.visitId, nickname: nickname, visitNo: prev.visitNo,
      firstSeen: toIsoKst_(prev.firstSeen), lastSeen: toIsoKst_(lastSeen)
    };
  }

  // 30분 초과 또는 새 기기 → 새 방문 행
  var visitNo = (prev ? prev.visitNo : 0) + 1;
  var visitId = Utilities.getUuid();
  log.appendRow([visitId, nickname, deviceId, new Date(nowMs), new Date(nowMs), visitNo]);
  rebuildSummary_(ss);
  return {
    ok: true, merged: false, visitId: visitId, nickname: nickname, visitNo: visitNo,
    firstSeen: toIsoKst_(nowMs), lastSeen: toIsoKst_(nowMs)
  };
}

// ===== action: list =====

function handleList_(ss, body) {
  var rows = readLogRows_(ss);
  var nowMs = Date.now();
  var range = normalizeRange_(body.range);
  var q = String(body.nickname == null ? '' : body.nickname).trim().slice(0, MAX_NICK_LEN).toLowerCase();
  var start = rangeStartMs_(range, nowMs);
  var todayStart = rangeStartMs_('today', nowMs);
  var todayKey = dayKeyKst_(nowMs);

  var filtered = [];
  var allNicks = {};
  var todayNicks = {};
  var todayVisits = 0;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    allNicks[r.nickname] = true;
    if (r.lastSeen >= todayStart) {
      todayVisits += 1;
      todayNicks[r.nickname] = true;
    }
    if (r.lastSeen < start) continue;
    if (q && r.nickname.toLowerCase().indexOf(q) < 0) continue;
    filtered.push(r);
  }

  var byNick = {};
  for (var j = 0; j < filtered.length; j++) {
    var row = filtered[j];
    var s = byNick[row.nickname];
    if (!s) {
      s = byNick[row.nickname] = {
        nickname: row.nickname, firstSeen: row.firstSeen, lastSeen: row.lastSeen,
        todayCount: 0, totalCount: 0, devices: {}, online: false
      };
    }
    if (row.firstSeen < s.firstSeen) s.firstSeen = row.firstSeen;
    if (row.lastSeen > s.lastSeen) s.lastSeen = row.lastSeen;
    s.totalCount += 1;
    if (dayKeyKst_(row.firstSeen) === todayKey) s.todayCount += 1;
    s.devices[row.deviceId] = true;
  }

  var summary = [];
  for (var nick in byNick) {
    var it = byNick[nick];
    summary.push({
      nickname: it.nickname,
      firstSeen: toIsoKst_(it.firstSeen),
      lastSeen: toIsoKst_(it.lastSeen),
      todayCount: it.todayCount,
      totalCount: it.totalCount,
      deviceCount: Object.keys(it.devices).length,
      online: isOnline_(it.lastSeen, nowMs)
    });
  }
  summary.sort(function (a, b) { return Date.parse(b.lastSeen) - Date.parse(a.lastSeen); });

  var visits = filtered.slice().sort(function (a, b) { return b.lastSeen - a.lastSeen; })
    .slice(0, MAX_LIST_VISITS)
    .map(function (v) {
      return {
        visitId: v.visitId,
        nickname: v.nickname,
        deviceShort: String(v.deviceId).replace(/[^A-Za-z0-9]/g, '').slice(0, 8),
        firstSeen: toIsoKst_(v.firstSeen),
        lastSeen: toIsoKst_(v.lastSeen),
        visitNo: v.visitNo,
        returning: v.visitNo > 1,
        online: isOnline_(v.lastSeen, nowMs)
      };
    });

  return {
    ok: true,
    range: range,
    nickname: q,
    summary: summary,
    visits: visits,
    totals: {
      todayVisitors: Object.keys(todayNicks).length,
      todayVisits: todayVisits,
      uniqueNicknamesAll: Object.keys(allNicks).length,
      uniqueNicknamesInRange: summary.length,
      visitsInRange: filtered.length
    },
    generatedAt: toIsoKst_(nowMs)
  };
}

// ===== action: delete =====

function handleDelete_(ss, body) {
  var nickname = sanitizeNick_(body.nickname);
  if (!nickname) return { ok: false, code: 'bad_nickname' };
  var log = ss.getSheetByName(SHEET_LOG);
  var rows = readLogRows_(ss);
  var targets = [];
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].nickname === nickname) targets.push(rows[i].rowIndex);
  }
  // 아래 행부터 삭제해 행 번호가 밀리지 않게 한다
  targets.sort(function (a, b) { return b - a; });
  for (var j = 0; j < targets.length; j++) log.deleteRow(targets[j]);
  rebuildSummary_(ss);
  return { ok: true, nickname: nickname, deleted: targets.length };
}

// ===== action: arcade_submit (v123) =====
// 같은 (gameId, deviceId) 조합은 기존 점수보다 높을 때만 최고 기록으로 덮어쓰고,
// 닉네임은 최신값으로 동기화한다. updatedAt 은 그 최고 기록을 세운 시각(서버 시각)이다.
function handleArcadeSubmit_(ss, body) {
  var gameId = String(body.gameId || '').trim();
  if (!ARCADE_GAME_ID_RE.test(gameId)) return { ok: false, code: 'bad_game_id' };
  var deviceId = String(body.deviceId || '').trim();
  if (!ARCADE_PLAYER_ID_RE.test(deviceId)) return { ok: false, code: 'bad_device_id' };
  var score = Number(body.score);
  if (!isFinite(score) || Math.floor(score) !== score || score <= 0 || score > ARCADE_MAX_SCORE) {
    return { ok: false, code: 'bad_score' };
  }
  var nickname = cleanNick_(body.nickname, deviceId);
  var nowMs = Date.now();
  var sheet = ss.getSheetByName(SHEET_ARCADE);
  if (!sheet) return { ok: false, code: 'no_sheet' };
  var rows = readArcadeRows_(ss);
  var prev = null;
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].gameId === gameId && rows[i].deviceId === deviceId) { prev = rows[i]; break; }
  }
  var updated = false;
  var created = false;
  var best = score;
  if (prev) {
    if (score > prev.score) {
      sheet.getRange(prev.rowIndex, 3).setValue(nickname);
      sheet.getRange(prev.rowIndex, 4).setValue(score);
      sheet.getRange(prev.rowIndex, 5).setValue(new Date(nowMs));
      best = score;
      updated = true;
    } else {
      best = prev.score;
      if (nickname !== prev.nickname) sheet.getRange(prev.rowIndex, 3).setValue(nickname);
    }
  } else {
    sheet.appendRow([gameId, deviceId, nickname, score, new Date(nowMs)]);
    created = true;
  }
  var board = buildArcadeBoard_(readArcadeRows_(ss), gameId, deviceId);
  return {
    ok: true, gameId: gameId, created: created, updated: updated,
    best: best, rank: board.myRank, total: board.total
  };
}

// ===== action: arcade_ranking (v123) =====
// 해당 gameId 의 점수 내림차순 TOP 10 과, 요청 기기의 순위(myRank)를 돌려준다.
// 다른 사람의 deviceId 는 응답에 넣지 않고 isMe 불리언만 내려준다.
function handleArcadeRanking_(ss, body) {
  var gameId = String(body.gameId || '').trim();
  if (!ARCADE_GAME_ID_RE.test(gameId)) return { ok: false, code: 'bad_game_id' };
  var deviceId = String(body.deviceId || '').trim();
  if (deviceId && !ARCADE_PLAYER_ID_RE.test(deviceId)) return { ok: false, code: 'bad_device_id' };
  var board = buildArcadeBoard_(readArcadeRows_(ss), gameId, deviceId);
  return {
    ok: true, gameId: gameId,
    rankings: board.top, myRank: board.myRank, total: board.total,
    generatedAt: toIsoKst_(Date.now())
  };
}

function buildArcadeBoard_(rows, gameId, deviceId) {
  var list = [];
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].gameId === gameId) list.push(rows[i]);
  }
  list.sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    if (a.updatedAt !== b.updatedAt) return a.updatedAt - b.updatedAt;
    if (a.nickname !== b.nickname) return a.nickname < b.nickname ? -1 : 1;
    return 0;
  });
  var top = [];
  var myRank = 0;
  for (var j = 0; j < list.length; j++) {
    var r = list[j];
    var isMe = Boolean(deviceId) && r.deviceId === deviceId;
    if (isMe) myRank = j + 1;
    if (j < ARCADE_TOP_N) {
      top.push({
        rank: j + 1,
        nickname: r.nickname,
        score: r.score,
        updatedAt: toIsoKst_(r.updatedAt),
        isMe: isMe
      });
    }
  }
  return { top: top, myRank: myRank, total: list.length };
}

function readArcadeRows_(ss) {
  var sheet = ss.getSheetByName(SHEET_ARCADE);
  if (!sheet) return [];
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var values = sheet.getRange(2, 1, last - 1, ARCADE_HEADERS.length).getValues();
  var rows = [];
  for (var i = 0; i < values.length; i++) {
    var v = values[i];
    var gameId = String(v[0] || '').trim();
    var deviceId = String(v[1] || '').trim();
    if (!gameId || !deviceId) continue;
    var score = Number(v[3]);
    if (!isFinite(score) || score <= 0) continue;
    var updatedAt = toMs_(v[4]);
    if (!updatedAt) continue;
    rows.push({
      rowIndex: i + 2,
      gameId: gameId,
      deviceId: deviceId,
      nickname: String(v[2] || ''),
      score: Math.floor(score),
      updatedAt: updatedAt
    });
  }
  return rows;
}

// ===== 닉네임요약 탭 갱신 =====

function rebuildSummary_(ss) {
  var sum = ss.getSheetByName(SHEET_SUMMARY);
  if (!sum) return;
  var rows = readLogRows_(ss);
  var nowMs = Date.now();
  var todayKey = dayKeyKst_(nowMs);
  var byNick = {};
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var s = byNick[r.nickname];
    if (!s) {
      s = byNick[r.nickname] = { firstSeen: r.firstSeen, lastSeen: r.lastSeen, todayCount: 0, totalCount: 0, devices: {} };
    }
    if (r.firstSeen < s.firstSeen) s.firstSeen = r.firstSeen;
    if (r.lastSeen > s.lastSeen) s.lastSeen = r.lastSeen;
    s.totalCount += 1;
    if (dayKeyKst_(r.firstSeen) === todayKey) s.todayCount += 1;
    s.devices[r.deviceId] = true;
  }
  var list = [];
  for (var nick in byNick) {
    var it = byNick[nick];
    list.push({
      nickname: nick, firstSeen: it.firstSeen, lastSeen: it.lastSeen,
      todayCount: it.todayCount, totalCount: it.totalCount,
      deviceCount: Object.keys(it.devices).length, online: isOnline_(it.lastSeen, nowMs)
    });
  }
  list.sort(function (a, b) { return b.lastSeen - a.lastSeen; });

  var lastRow = sum.getLastRow();
  if (lastRow > 1) sum.getRange(2, 1, lastRow - 1, SUMMARY_HEADERS.length).clearContent();
  if (list.length) {
    var out = list.map(function (x) {
      return [x.nickname, new Date(x.firstSeen), new Date(x.lastSeen), x.todayCount, x.totalCount, x.deviceCount, x.online ? '온라인' : ''];
    });
    sum.getRange(2, 1, out.length, SUMMARY_HEADERS.length).setValues(out);
  }
}

// ===== 유틸 =====

function parseBody_(e) {
  try {
    if (e && e.postData && e.postData.contents) {
      var parsed = JSON.parse(e.postData.contents);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (err) {}
  return {};
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function timingSafeEq_(a, b) {
  a = String(a); b = String(b);
  var diff = a.length ^ b.length;
  var len = Math.max(a.length, b.length);
  for (var i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function sanitizeNick_(raw) {
  return String(raw == null ? '' : raw)
    .replace(/[<>&"'`]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, MAX_NICK_LEN);
}

function cleanNick_(raw, deviceId) {
  var nick = sanitizeNick_(raw);
  if (!nick || nick === DEFAULT_NICKNAME || nick === '엄마') {
    var short = String(deviceId || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 4) || '0000';
    nick = '손님-' + short;
  }
  return nick;
}

function normalizeRange_(range) {
  var r = String(range || '').trim();
  return (r === 'today' || r === '7d' || r === '30d' || r === 'all') ? r : 'today';
}

function toMs_(v) {
  if (!v) return 0;
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'number') return v;
  var t = Date.parse(String(v));
  return isNaN(t) ? 0 : t;
}

function toIsoKst_(ms) {
  return Utilities.formatDate(new Date(ms), TZ, "yyyy-MM-dd'T'HH:mm:ssXXX");
}

function dayKeyKst_(ms) {
  return Utilities.formatDate(new Date(ms), TZ, 'yyyy-MM-dd');
}

function isOnline_(lastSeenMs, nowMs) {
  return (nowMs - lastSeenMs) <= ONLINE_WINDOW_MS && nowMs >= lastSeenMs - ONLINE_WINDOW_MS;
}

function kstMidnightMs_(ms) {
  var key = dayKeyKst_(ms);
  var p = key.split('-');
  // KST 자정 = UTC 전날 15:00
  return Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2])) - 9 * 3600 * 1000;
}

function rangeStartMs_(range, nowMs) {
  if (range === 'all') return 0;
  var days = range === '7d' ? 7 : (range === '30d' ? 30 : 1);
  return kstMidnightMs_(nowMs) - (days - 1) * 24 * 3600 * 1000;
}

function readLogRows_(ss) {
  var log = ss.getSheetByName(SHEET_LOG);
  if (!log) return [];
  var last = log.getLastRow();
  if (last < 2) return [];
  var values = log.getRange(2, 1, last - 1, LOG_HEADERS.length).getValues();
  var rows = [];
  for (var i = 0; i < values.length; i++) {
    var v = values[i];
    var visitId = String(v[0] || '');
    if (!visitId) continue;
    var first = toMs_(v[3]);
    var lastSeen = toMs_(v[4]);
    if (!first || !lastSeen) continue;
    rows.push({
      rowIndex: i + 2,
      visitId: visitId,
      nickname: String(v[1] || ''),
      deviceId: String(v[2] || ''),
      firstSeen: first,
      lastSeen: lastSeen,
      visitNo: Number(v[5]) || 1
    });
  }
  return rows;
}

function findLatestByDevice_(rows, deviceId) {
  var found = null;
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].deviceId !== deviceId) continue;
    if (!found || rows[i].lastSeen >= found.lastSeen) found = rows[i];
  }
  return found;
}
