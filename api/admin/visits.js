// Vercel Serverless Function: 관리자 접속 로그 조회·삭제 (v114)
//
// GET    /api/admin/visits?range=today|7d|30d|all&nickname=&format=csv&type=summary|visits
// DELETE /api/admin/visits?nickname=
//
// - 모든 요청은 서명 세션 쿠키 nyang_admin 검증을 통과해야 합니다.
// - 데이터는 Google Apps Script(Sheets) 웹훅(list / delete)을 통해 읽고 지웁니다.
// - 관리자 설정 또는 시트 웹훅이 아직 없어도 화면이 깨지지 않게 안내용 JSON 을 돌려줍니다.

const auth = require('../_adminAuth');

const VALID_RANGES = ['today', '7d', '30d', 'all'];
const WEBHOOK_TIMEOUT_MS = 9000;
const MAX_NICKNAME_LEN = 12;

function getWebhookConfig() {
  const url = (process.env.SHEET_WEBHOOK_URL || '').trim();
  const token = (process.env.SHEET_WEBHOOK_TOKEN || '').trim();
  return { url, token, configured: Boolean(url && token) };
}

function normalizeRange(raw) {
  const r = String(raw || '').trim();
  return VALID_RANGES.includes(r) ? r : 'today';
}

function sanitizeNickname(raw) {
  return String(raw == null ? '' : raw)
    .replace(/[<>&"'`]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, MAX_NICKNAME_LEN);
}

function csvCell(value) {
  const s = String(value == null ? '' : value);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function toCsv(rows) {
  // 엑셀에서 한글이 깨지지 않게 UTF-8 BOM
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

function summaryToCsv(summary) {
  const rows = [['닉네임', '첫 접속', '최근 접속', '오늘 횟수', '누적 횟수', '기기 수', '온라인']];
  (summary || []).forEach((s) => {
    rows.push([
      s.nickname, s.firstSeen, s.lastSeen,
      Number(s.todayCount) || 0, Number(s.totalCount) || 0, Number(s.deviceCount) || 0,
      s.online ? '온라인' : ''
    ]);
  });
  return toCsv(rows);
}

function visitsToCsv(visits) {
  const rows = [['접속 시각', '닉네임', '구분', '최근 활동', '기기(앞 8자)', '방문 번호']];
  (visits || []).forEach((v) => {
    const kind = v.returning ? '재방문' : '첫 방문';
    rows.push([
      v.firstSeen, v.nickname, v.online ? `${kind} (접속 중)` : kind,
      v.lastSeen, v.deviceShort || '', Number(v.visitNo) || 1
    ]);
  });
  return toCsv(rows);
}

async function fetchWithTimeout(url, options, timeoutMs = WEBHOOK_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

async function callWebhook(cfg, payload) {
  const upstream = await fetchWithTimeout(cfg.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: cfg.token, ...payload })
  });
  if (!upstream.ok) throw new Error(`webhook HTTP ${upstream.status}`);
  const data = await upstream.json();
  if (!data || data.ok === false) {
    const err = new Error(`webhook rejected: ${(data && data.code) || 'unknown'}`);
    err.code = (data && data.code) || 'upstream_rejected';
    throw err;
  }
  return data;
}

function normalizeListData(data, range, nickname) {
  const summary = Array.isArray(data.summary) ? data.summary : [];
  const visits = Array.isArray(data.visits) ? data.visits : [];
  const totals = (data.totals && typeof data.totals === 'object') ? data.totals : {};
  return {
    ok: true,
    configured: true,
    range,
    nickname,
    summary: summary.map((s) => ({
      nickname: String(s.nickname || ''),
      firstSeen: s.firstSeen || null,
      lastSeen: s.lastSeen || null,
      todayCount: Number(s.todayCount) || 0,
      totalCount: Number(s.totalCount) || 0,
      deviceCount: Number(s.deviceCount) || 0,
      online: Boolean(s.online)
    })),
    visits: visits.map((v) => ({
      visitId: String(v.visitId || ''),
      nickname: String(v.nickname || ''),
      deviceShort: String(v.deviceShort || ''),
      firstSeen: v.firstSeen || null,
      lastSeen: v.lastSeen || null,
      visitNo: Number(v.visitNo) || 1,
      returning: Boolean(v.returning),
      online: Boolean(v.online)
    })),
    totals: {
      todayVisitors: Number(totals.todayVisitors) || 0,
      todayVisits: Number(totals.todayVisits) || 0,
      uniqueNicknamesAll: Number(totals.uniqueNicknamesAll) || 0,
      uniqueNicknamesInRange: Number(totals.uniqueNicknamesInRange) || summary.length,
      visitsInRange: Number(totals.visitsInRange) || visits.length
    },
    generatedAt: data.generatedAt || null
  };
}

async function handleGet(req, res, query, cfg) {
  const range = normalizeRange(query.range);
  const nickname = sanitizeNickname(query.nickname);
  const format = String(query.format || '').toLowerCase();
  const type = String(query.type || 'summary').toLowerCase() === 'visits' ? 'visits' : 'summary';

  if (!cfg.configured) {
    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="nyang-visits-empty.csv"');
      return res.status(200).send('\uFEFF닉네임,첫 접속,최근 접속,오늘 횟수,누적 횟수,기기 수,온라인\r\n');
    }
    return res.status(200).json({
      ok: true,
      configured: false,
      range,
      nickname,
      summary: [],
      visits: [],
      totals: { todayVisitors: 0, todayVisits: 0, uniqueNicknamesAll: 0, uniqueNicknamesInRange: 0, visitsInRange: 0 },
      message: '접속 로그 시트가 아직 연결되지 않았습니다. SHEET_WEBHOOK_URL·SHEET_WEBHOOK_TOKEN 환경변수를 설정해 주세요.'
    });
  }

  try {
    const data = await callWebhook(cfg, { action: 'list', range, nickname });
    const result = normalizeListData(data, range, nickname);

    if (format === 'csv') {
      const csv = type === 'visits' ? visitsToCsv(result.visits) : summaryToCsv(result.summary);
      const stamp = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="nyang-visits-${range}-${type}-${stamp}.csv"`);
      return res.status(200).send(csv);
    }
    return res.status(200).json(result);
  } catch (err) {
    if (err && err.code === 'unauthorized') {
      return res.status(502).json({
        ok: false, configured: true, code: 'webhook_unauthorized',
        message: '시트 웹훅 토큰이 맞지 않아요. SHEET_WEBHOOK_TOKEN 값을 확인해 주세요.'
      });
    }
    return res.status(502).json({
      ok: false, configured: true, code: 'upstream_error',
      message: '접속 로그 시트를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'
    });
  }
}

async function handleDelete(req, res, query, cfg) {
  const nickname = sanitizeNickname(query.nickname);
  if (!nickname) {
    return res.status(400).json({ ok: false, error: '삭제할 닉네임을 지정해 주세요.', code: 'nickname_required' });
  }
  if (!cfg.configured) {
    return res.status(200).json({
      ok: false, configured: false, deleted: 0,
      message: '접속 로그 시트가 아직 연결되지 않았습니다.'
    });
  }
  try {
    const data = await callWebhook(cfg, { action: 'delete', nickname });
    return res.status(200).json({ ok: true, nickname, deleted: Number(data.deleted) || 0 });
  } catch (err) {
    if (err && err.code === 'unauthorized') {
      return res.status(502).json({ ok: false, code: 'webhook_unauthorized', message: '시트 웹훅 토큰이 맞지 않아요.' });
    }
    return res.status(502).json({ ok: false, code: 'upstream_error', message: '기록을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.' });
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const config = auth.getAdminConfig();
  if (!config.configured) {
    return res.status(503).json({ ok: false, configured: false, error: auth.NOT_CONFIGURED_MESSAGE, code: 'admin_not_configured' });
  }

  const session = auth.readSession(req, config);
  if (!session) {
    return res.status(401).json({ ok: false, error: '로그인이 필요합니다.', code: 'unauthorized' });
  }

  const query = (req && req.query) || {};
  const cfg = getWebhookConfig();

  if (req.method === 'GET') return handleGet(req, res, query, cfg);
  if (req.method === 'DELETE') return handleDelete(req, res, query, cfg);

  res.setHeader('Allow', 'GET, DELETE');
  return res.status(405).json({ ok: false, error: 'Method not allowed' });
};

module.exports.__test = { summaryToCsv, visitsToCsv, normalizeRange, sanitizeNickname, normalizeListData };
