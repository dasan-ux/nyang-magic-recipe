// Vercel Serverless Function: 냥이네 마을 공용 방명록 (GitHub Issues Comments API 저장소)
// - 저장소: dasan-ux/nyang-magic-recipe 의 전용 방명록 이슈(#1) 댓글을 읽고 씁니다.
// - GET  /api/guestbook : 최신 댓글을 방명록 항목으로 변환해 최신순으로 반환
// - POST /api/guestbook : GITHUB_TOKEN 이 설정돼 있을 때만 새 댓글을 등록
// - 토큰이 없어도 GET(읽기)은 공개 저장소 범위에서 동작하고, writable=false 로 알려 줍니다.

const REPO_OWNER = 'dasan-ux';
const REPO_NAME = 'nyang-magic-recipe';
const DEFAULT_ISSUE_NUMBER = 1;

const GITHUB_API = 'https://api.github.com';
const FETCH_TIMEOUT_MS = 8000;
const MAX_ENTRIES = 50;
const MEMORY_CACHE_TTL_MS = 8000;

const CAT_IDS = ['mochi', 'oreo', 'kong', 'cloud', 'latte', 'snow', 'bori', 'peach'];
const DEFAULT_NICKNAME = '익명 집사';
const MAX_NICKNAME_LEN = 12;
const MIN_MESSAGE_LEN = 2;
const MAX_MESSAGE_LEN = 200;

let memoryCache = null; // { at, entries }

function getIssueNumber() {
  const raw = (process.env.GUESTBOOK_ISSUE_NUMBER || '').trim();
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : DEFAULT_ISSUE_NUMBER;
}

function getToken() {
  return (process.env.GITHUB_TOKEN || '').trim();
}

function githubHeaders(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'nyang-magic-recipe-guestbook/1.0 (https://nyang-magic-recipe.vercel.app)'
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function parseRequestBody(rawBody) {
  if (!rawBody) return {};
  if (typeof rawBody === 'object') return rawBody;
  if (typeof rawBody === 'string') {
    try {
      const parsed = JSON.parse(rawBody);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

// HTML 태그·스크립트·제어문자 제거
function stripMarkup(input) {
  return String(input == null ? '' : input)
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]{2,}/g, ' ');
}

function cleanText(input, maxLen) {
  let s = stripMarkup(input)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (maxLen && s.length > maxLen) s = s.slice(0, maxLen).trim();
  return s;
}

// 댓글 본문 앞의 메타데이터 주석: <!--nyang-gb:{"nick":"...","cat":"mochi","ts":123}-->
const META_RE = /^\s*<!--\s*nyang-gb:(\{[\s\S]*?\})\s*-->\s*\n?/;

function parseComment(comment) {
  const raw = String((comment && comment.body) || '');
  const m = raw.match(META_RE);
  let meta = {};
  let messageRaw = raw;
  if (m) {
    try {
      const parsed = JSON.parse(m[1]);
      if (parsed && typeof parsed === 'object') meta = parsed;
    } catch {
      meta = {};
    }
    messageRaw = raw.slice(m[0].length);
  }

  const message = stripMarkup(messageRaw)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!message) return null;

  const fallbackNick = (comment && comment.user && comment.user.login) || DEFAULT_NICKNAME;
  const nickname = cleanText(meta.nick || fallbackNick, 16) || DEFAULT_NICKNAME;
  const catId = CAT_IDS.includes(meta.cat) ? meta.cat : null;

  const tsFromMeta = Number(meta.ts);
  const createdMs = Number.isFinite(tsFromMeta) && tsFromMeta > 0
    ? tsFromMeta
    : Date.parse((comment && comment.created_at) || '');
  const createdAt = Number.isFinite(createdMs) && createdMs > 0
    ? new Date(createdMs).toISOString()
    : ((comment && comment.created_at) || null);

  return {
    id: String((comment && comment.id) || `${createdAt || ''}-${nickname}`),
    nickname,
    catId,
    message: message.length > 400 ? `${message.slice(0, 400)}…` : message,
    createdAt,
    ts: Number.isFinite(createdMs) ? createdMs : 0
  };
}

function toPublicEntry(entry) {
  return {
    id: entry.id,
    nickname: entry.nickname,
    catId: entry.catId,
    message: entry.message,
    createdAt: entry.createdAt
  };
}

function sortNewestFirst(a, b) {
  return (b.ts || 0) - (a.ts || 0);
}

async function fetchWithTimeout(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function handleGet(req, res) {
  res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate=20');
  const writable = Boolean(getToken());

  if (memoryCache && (Date.now() - memoryCache.at) < MEMORY_CACHE_TTL_MS) {
    return res.status(200).json({ ok: true, entries: memoryCache.entries.map(toPublicEntry), writable });
  }

  const issueNumber = getIssueNumber();
  const url = `${GITHUB_API}/repos/${REPO_OWNER}/${REPO_NAME}/issues/${issueNumber}/comments?per_page=100&sort=created&direction=desc`;

  try {
    const ghRes = await fetchWithTimeout(url, {
      method: 'GET',
      headers: githubHeaders(getToken())
    });
    if (!ghRes.ok) {
      throw new Error(`GitHub HTTP ${ghRes.status}`);
    }
    const list = await ghRes.json();
    const entries = (Array.isArray(list) ? list : [])
      .map(parseComment)
      .filter(Boolean)
      .sort(sortNewestFirst)
      .slice(0, MAX_ENTRIES);

    memoryCache = { at: Date.now(), entries };
    return res.status(200).json({ ok: true, entries: entries.map(toPublicEntry), writable });
  } catch (err) {
    if (memoryCache) {
      return res.status(200).json({ ok: true, entries: memoryCache.entries.map(toPublicEntry), writable, stale: true });
    }
    return res.status(502).json({
      ok: false,
      code: 'upstream_error',
      entries: [],
      writable,
      message: '방명록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'
    });
  }
}

function validatePost(body) {
  const rawNick = body.nickname == null ? '' : String(body.nickname);
  let nickname = cleanText(rawNick, 40);
  // 줄바꿈은 닉네임에 넣지 않음
  nickname = nickname.replace(/\n+/g, ' ').trim();
  if (nickname.length > MAX_NICKNAME_LEN) nickname = nickname.slice(0, MAX_NICKNAME_LEN).trim();
  if (!nickname) nickname = DEFAULT_NICKNAME;

  const rawCat = body.catId == null ? '' : String(body.catId).trim();
  const catId = CAT_IDS.includes(rawCat) ? rawCat : null;

  const message = stripMarkup(body.message == null ? '' : String(body.message))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (message.length < MIN_MESSAGE_LEN) {
    return { error: { code: 'message_too_short', message: '방명록 메시지를 2자 이상 적어 주세요.' } };
  }
  if (message.length > MAX_MESSAGE_LEN) {
    return { error: { code: 'message_too_long', message: `방명록 메시지는 ${MAX_MESSAGE_LEN}자까지 남길 수 있어요.` } };
  }

  // 기본 스팸 방지: 링크 남발 · 같은 문자 반복 · 도배성 구두점
  const linkMatches = message.match(/(https?:\/\/|www\.)\S+/gi) || [];
  if (linkMatches.length > 1) {
    return { error: { code: 'spam_links', message: '링크는 한 개까지만 남길 수 있어요.' } };
  }
  if (/(.)\1{19,}/.test(message)) {
    return { error: { code: 'spam_repeat', message: '같은 글자를 너무 많이 반복했어요. 조금만 줄여서 남겨 주세요.' } };
  }
  if (/^[\s\W_]+$/.test(message) && !/[가-힣a-zA-Z0-9]/.test(message)) {
    return { error: { code: 'spam_no_text', message: '글자가 들어간 메시지를 남겨 주세요.' } };
  }

  return { value: { nickname, catId, message } };
}

function buildCommentBody({ nickname, catId, message }) {
  const meta = JSON.stringify({ nick: nickname, cat: catId || '', ts: Date.now() })
    .replace(/-->|<!--/g, (m) => (m === '-->' ? '- ->' : '<- -'));
  const safeMessage = message
    .replace(/-->/g, '–>')
    .replace(/<!--/g, '<!–');
  return `<!--nyang-gb:${meta}-->\n${safeMessage}`;
}

async function handlePost(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const token = getToken();
  if (!token) {
    return res.status(503).json({
      ok: false,
      code: 'token_not_configured',
      message: '방명록 쓰기 설정(GITHUB_TOKEN)이 아직 연결되지 않았어요.'
    });
  }

  const body = parseRequestBody(req.body);
  const { value, error } = validatePost(body);
  if (error) {
    return res.status(400).json({ ok: false, ...error });
  }

  const issueNumber = getIssueNumber();
  const url = `${GITHUB_API}/repos/${REPO_OWNER}/${REPO_NAME}/issues/${issueNumber}/comments`;

  try {
    const ghRes = await fetchWithTimeout(url, {
      method: 'POST',
      headers: { ...githubHeaders(token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: buildCommentBody(value) })
    });

    if (!ghRes.ok) {
      let detail = '';
      try {
        const errJson = await ghRes.json();
        detail = (errJson && errJson.message) || '';
      } catch { /* ignore */ }

      if (ghRes.status === 401) {
        return res.status(503).json({
          ok: false,
          code: 'token_invalid',
          message: '방명록 쓰기 설정(GITHUB_TOKEN)이 올바르지 않아요.'
        });
      }
      if (ghRes.status === 403 || ghRes.status === 429) {
        return res.status(429).json({
          ok: false,
          code: 'rate_limited',
          message: '방명록이 잠시 바빠요. 조금 뒤에 다시 남겨 주세요.'
        });
      }
      if (ghRes.status === 404) {
        return res.status(502).json({
          ok: false,
          code: 'issue_not_found',
          message: '방명록 저장소를 찾지 못했어요.'
        });
      }
      return res.status(502).json({
        ok: false,
        code: 'upstream_error',
        message: '방명록을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
        detail: detail.slice(0, 120)
      });
    }

    const created = await ghRes.json();
    const entry = parseComment(created) || {
      id: String(created && created.id),
      nickname: value.nickname,
      catId: value.catId,
      message: value.message,
      createdAt: (created && created.created_at) || new Date().toISOString()
    };

    memoryCache = null;
    return res.status(201).json({
      ok: true,
      entry: toPublicEntry({ ...entry, ts: entry.ts || Date.now() })
    });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      code: 'network_error',
      message: '방명록 저장소에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'
    });
  }
}

const { createRateLimiter, rejectIfRateLimited } = require('./_ratelimit');
const guestbookPostRateLimit = createRateLimiter({ limit: 5, windowMs: 60 * 1000 }); // IP당 분당 5회 (방명록 스팸 방지)

module.exports = async function handler(req, res) {
  if (req.method === 'GET' || req.method === 'HEAD') return handleGet(req, res);
  if (req.method === 'POST') {
    const retryBody = { ok: false, code: 'rate_limited', message: '방명록을 너무 자주 남기고 있어요. 잠시 후 다시 시도해 주세요.' };
    if (rejectIfRateLimited(guestbookPostRateLimit, req, res, retryBody)) return;
    return handlePost(req, res);
  }
  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ ok: false, code: 'method_not_allowed', message: 'Method not allowed' });
};
