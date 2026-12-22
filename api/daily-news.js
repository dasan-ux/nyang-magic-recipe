// Vercel Serverless Function: 매일 아침 "모찌의 오늘의 신문" — 섹션별 오늘의 이슈 5선 (네이버 뉴스 전용)
// - 네이버 뉴스만 사용한다 (다른 언론사 포털·RSS 폴백 없음)
// - 5개 섹션에서 각각 1건씩 고른다:
//     정치(100) · 경제(101) · 사회(102)  → news.naver.com/section/{id} (UTF-8 SSR)
//     스포츠(107) · 연예(106)            → news.naver.com/main/list.naver?mode=LSD&mid=sec&sid1={id} (EUC-KR SSR)
// - 기사 발행 시각을 KST 기준으로 해석해 "어제 0시(KST) 이후" 기사만 엄격하게 사용 (오래된 기사 금지)
// - 섹션마다 맨 앞(가장 최신·주요) 기사를 1건 고르고, 제목이 겹치는 같은 이슈는 건너뛴다
// - (GEMINI_API_KEY 있으면) 고른 5건에 한국어 1줄 요약을 붙인다. 실패/시간 초과 시 기사 요약문(lede) 또는 제목을 그대로 사용
// - KST 날짜 기준 30분 메모리 캐시로 반복 열람은 즉시 응답

const NEWS_SECTIONS = [
  { key: 'politics',  label: '정치',   sid: '100', kind: 'section' },
  { key: 'economy',   label: '경제',   sid: '101', kind: 'section' },
  { key: 'society',   label: '사회',   sid: '102', kind: 'section' },
  { key: 'sports',    label: '스포츠', sid: '107', kind: 'list' },
  { key: 'entertain', label: '연예',   sid: '106', kind: 'list' }
];
const NAVER_SECTION_URL = (id) => `https://news.naver.com/section/${id}`;
const NAVER_LIST_URL = (sid) => `https://news.naver.com/main/list.naver?mode=LSD&mid=sec&sid1=${sid}`;
const CACHE_TTL_MS = 30 * 60 * 1000;
const SOURCE_TIMEOUT_MS = 4500;
const GEMINI_TOTAL_BUDGET_MS = 4000;
const DISCOVERY_TTL_MS = 10 * 60 * 1000;
const MAX_ITEMS = 5;
const MAX_FUTURE_SKEW_MS = 20 * 60 * 1000;
const MAX_SUMMARY_LEN = 105;

let newsCache = { dateKey: '', at: 0, payload: null };
let cachedDiscoveredModels = null;
let cachedDiscoveryAt = 0;
let cachedWorkingModel = null;

const TITLE_STOPWORDS = new Set([
  '오늘', '내일', '어제', '이번', '지난', '올해', '내년', '최초', '최대', '역대', '단독', '속보', '영상', '사진', '종합',
  '인터뷰', '업데이트', '현장', '르포', '분석', '전망', '논란', '확산', '가능성', '상황', '문제', '해결', '진행', '계속',
  '관련', '대응', '발표', '공개', '확인', '조사', '우리', '세계', '미국', '중국', '일본', '대통령', '정부', '국회', '여당', '야당',
  '민주', '민주당', '국민의힘', '기자', '뉴스', '대한', '위해', '때문', '이후', '이전', '가운데', '밝혀', '주장', '강조'
]);

function getKstDateKey(now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(now);
  } catch {
    const kst = new Date(now.getTime() + 9 * 3600 * 1000);
    return kst.toISOString().slice(0, 10);
  }
}

// KST 기준 'dayOffset'일 전 0시(자정)의 UTC 밀리초. dayOffset=-1 → 어제 0시 KST
function getKstMidnightMs(nowMs, dayOffset = 0) {
  const kst = new Date(nowMs + 9 * 3600 * 1000);
  return Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + dayOffset, 0, 0, 0) - 9 * 3600 * 1000;
}

function getKstDateStr(ms) {
  const kst = new Date(ms + 9 * 3600 * 1000);
  return kst.toISOString().slice(0, 10);
}

function formatKstShort(ms) {
  try {
    return new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
    }).format(new Date(ms));
  } catch {
    return getKstDateStr(ms);
  }
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/g, '&')
    .trim();
}

function stripTags(str) {
  return String(str || '').replace(/<[^>]*>/g, ' ');
}

function cleanText(str) {
  return decodeXmlEntities(stripTags(str)).replace(/\s+/g, ' ').trim();
}

// "55분 전" · "3시간 전" · "1일 전" · "2026.12.19. 23:10" · "2026-12-20 09:05" 형태를 KST 절대 시각(ms)으로 변환
function parseKstTimeLabel(rawText, nowMs) {
  const text = cleanText(rawText);
  if (!text) return null;
  if (/방금|초\s*전/.test(text)) return nowMs;
  let m = text.match(/(\d+)\s*분\s*전/);
  if (m) return nowMs - Number(m[1]) * 60 * 1000;
  m = text.match(/(\d+)\s*시간\s*전/);
  if (m) return nowMs - Number(m[1]) * 3600 * 1000;
  m = text.match(/(\d+)\s*일\s*전/);
  if (m) return nowMs - Number(m[1]) * 86400 * 1000;
  m = text.match(/(\d{4})[.\-/]\s*(\d{1,2})[.\-/]\s*(\d{1,2})\.?(?:\s*(오전|오후)?\s*(\d{1,2})[:시](\d{1,2})?)?/);
  if (m) {
    let hh = m[5] ? Number(m[5]) : 0;
    const mm = m[6] ? Number(m[6]) : 0;
    if (m[4] === '오후' && hh < 12) hh += 12;
    if (m[4] === '오전' && hh === 12) hh = 0;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), hh, mm) - 9 * 3600 * 1000;
  }
  return null;
}

function extractDateStrFromUrl(chunk) {
  const s = String(chunk || '');
  const m = s.match(/\/image\/origin\/[^"'\s?]*?(\d{4})\/(\d{2})\/(\d{2})\//);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  const m2 = s.match(/\/(\d{4})\/(\d{2})\/(\d{2})\/[^"'\s]*?\.(?:jpe?g|png)/i);
  return m2 ? `${m2[1]}-${m2[2]}-${m2[3]}` : '';
}

// ---------- 네이버 뉴스 섹션 HTML 파서 (정치·경제·사회 · UTF-8 SSR 페이지) ----------
// <li class="sa_item ..."> 안의 sa_text_strong(제목)·sa_text_press(언론사)·sa_text_datetime(발행시각)을 읽는다.
// 섹션 상단 헤드라인 카드(_SECTION_HEADLINE)는 발행 시각이 없어 신선도 검증이 불가능하므로 건너뛴다.
function parseNaverSection(html, sectionId, nowMs, cutoffMs, cutoffStr) {
  const items = [];
  const chunks = String(html || '').split(/<li class="sa_item/).slice(1);
  for (const chunk of chunks) {
    const tM = chunk.match(/<strong class="sa_text_strong">([\s\S]*?)<\/strong>/);
    const lM = chunk.match(/href="(https:\/\/n\.news\.naver\.com\/(?:mnews\/)?article\/\d+\/\d+)/);
    const dM = chunk.match(/<div class="sa_text_datetime[^"]*">([\s\S]*?)<\/div>/);
    if (!tM || !lM || !dM) continue;
    const dtText = cleanText(dM[1]);
    if (!dtText) continue;
    let ts = parseKstTimeLabel(dtText, nowMs);
    if (ts === null) continue;
    // "N일 전" 표기는 반올림 폭이 커서 오래된 기사가 섞일 수 있으므로 썸네일 날짜로 한 번 더 확인
    if (/\d+\s*일\s*전/.test(dtText)) {
      const thumbDate = extractDateStrFromUrl(chunk);
      if (!thumbDate || thumbDate < cutoffStr) continue;
    }
    // 엄격한 신선도 필터: 어제 0시(KST) 이전 기사는 무조건 탈락
    if (ts < cutoffMs || ts > nowMs + MAX_FUTURE_SKEW_MS) continue;
    const pM = chunk.match(/<div class="sa_text_press">([\s\S]*?)<\/div>/);
    const ledeM = chunk.match(/<div class="sa_text_lede">([\s\S]*?)<\/div>/);
    items.push({
      title: cleanText(tM[1]),
      link: lM[1],
      source: pM ? cleanText(pM[1]) : '네이버 뉴스',
      ts,
      provider: 'naver',
      lede: ledeM ? cleanText(ledeM[1]).slice(0, 160) : ''
    });
  }
  return items;
}

// ---------- 네이버 뉴스 언론사별 속보 목록 파서 (스포츠 sid1=107 · 연예 sid1=106 · EUC-KR SSR 페이지) ----------
// <li> 블록 안의 제목 링크(n.news.naver.com/mnews/article/...), <span class="writing">(언론사),
// <span class="date">(1분전·3시간전 등), <span class="lede">(요약문)을 읽는다.
// 맨 위 <ul class="type06_headline">(주요 기사 10건) → 아래 <ul class="type06">(최신 10건) 순서 그대로 담는다.
function parseNaverListPage(html, nowMs, cutoffMs, cutoffStr) {
  const items = [];
  const chunks = String(html || '').split(/<li[ >]/i).slice(1);
  for (const chunk of chunks) {
    // 사진 기사는 썸네일 링크(텍스트 없음) → 제목 링크 순서라, 글자가 있는 첫 링크를 제목으로 쓴다
    const anchorRe = /<a\b[^>]*href="(https:\/\/n\.news\.naver\.com\/mnews\/article\/\d+\/\d+[^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
    let link = '';
    let title = '';
    let am;
    while ((am = anchorRe.exec(chunk)) !== null) {
      const t = cleanText(am[2]);
      if (t) { link = am[1]; title = t; break; }
    }
    if (!link || !title) continue;
    const dtM = chunk.match(/<span class="date[^"]*">([\s\S]*?)<\/span>/);
    const dtText = dtM ? cleanText(dtM[1]) : '';
    if (!dtText) continue;
    const ts = parseKstTimeLabel(dtText, nowMs);
    if (ts === null) continue;
    if (/\d+\s*일\s*전/.test(dtText)) {
      const thumbDate = extractDateStrFromUrl(chunk);
      if (!thumbDate || thumbDate < cutoffStr) continue;
    }
    if (ts < cutoffMs || ts > nowMs + MAX_FUTURE_SKEW_MS) continue;
    const pressM = chunk.match(/<span class="writing">([\s\S]*?)<\/span>/);
    const ledeM = chunk.match(/<span class="lede">([\s\S]*?)<\/span>/);
    items.push({
      title,
      link,
      source: pressM ? cleanText(pressM[1]) : '네이버 뉴스',
      ts,
      provider: 'naver',
      lede: ledeM ? cleanText(ledeM[1]).slice(0, 160) : ''
    });
  }
  return items;
}

function cleanNewsTitle(title, source) {
  let t = String(title || '').trim();
  const suffix = source ? ` - ${source}` : '';
  if (suffix && t.endsWith(suffix)) t = t.slice(0, -suffix.length).trim();
  return t;
}

function clipSummary(text, maxLen = MAX_SUMMARY_LEN) {
  const t = cleanText(text).replace(/^[\[【][^\]】]*[\]】]\s*/, '').trim();
  if (!t) return '';
  const flat = t.replace(/\s*…+\s*$/, '').trim();
  if (flat.length <= maxLen) return /…$/.test(t) ? `${flat}…` : flat;
  return `${flat.slice(0, maxLen).trimEnd()}…`;
}

function normalizeTitleTokens(title, source) {
  return cleanNewsTitle(title, source)
    .replace(/\[[^\]]*\]|\([^)]*\)|<[^>]*>/g, ' ')
    .replace(/[^가-힣A-Za-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map(t => t.replace(/(은|는|이|가|을|를|의|에|에서|으로|로|와|과|도|만|까지|부터)$/, ''))
    .filter(t => t.length >= 2 && !TITLE_STOPWORDS.has(t) && !/^(이다|였다|한다|했다|된다|있었다|없다|않다)$/.test(t));
}

function titleSimilarity(tokensA, tokensB) {
  if (!tokensA.length || !tokensB.length) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let inter = 0;
  for (const t of setA) if (setB.has(t)) inter++;
  const union = setA.size + setB.size - inter;
  const jaccard = union > 0 ? inter / union : 0;
  const minSize = Math.min(setA.size, setB.size);
  const overlapOfSmaller = minSize > 0 ? inter / minSize : 0;
  // Jaccard 0.24 이상이거나, 토큰 2개 이상이 짧은 제목의 35% 이상과 겹치면 같은 이슈로 간주
  if (jaccard >= 0.24) return jaccard;
  if (inter >= 2 && overlapOfSmaller >= 0.35) return overlapOfSmaller;
  return 0;
}

function dedupeByTitle(items) {
  // 같은 이슈가 여러 기사로 쏟아지는 키워드(예: '탄핵' 4건)를 파악하기 위해 토큰 문서빈도 계산
  const tokenized = items.map(item => normalizeTitleTokens(item.title, item.source));
  const df = new Map();
  for (const tokens of tokenized) {
    for (const t of new Set(tokens)) df.set(t, (df.get(t) || 0) + 1);
  }

  const kept = [];
  const keptTokens = [];
  const seen = new Set();
  for (let i = 0; i < items.length; i++) {
    const tokens = tokenized[i];
    const key = tokens.join(' ');
    if (!key || seen.has(key)) continue;
    let duplicate = false;
    for (const prev of keptTokens) {
      if (titleSimilarity(tokens, prev) > 0) { duplicate = true; break; }
      // 여러 기사에서 반복 등장하는 핵심 키워드(df>=3)를 공유하면 같은 이슈 클러스터로 간주
      const prevSet = new Set(prev);
      const hotShared = tokens.some(t => prevSet.has(t) && (df.get(t) || 0) >= 3);
      if (hotShared) { duplicate = true; break; }
    }
    if (duplicate) continue;
    seen.add(key);
    kept.push(items[i]);
    keptTokens.push(tokens);
  }
  return kept;
}

// EUC-KR 페이지 디코딩 (Node 내장 TextDecoder full-icu 사용)
function decodeEucKr(buffer) {
  const bytes = new Uint8Array(buffer);
  try {
    return new TextDecoder('euc-kr').decode(bytes);
  } catch {
    try {
      return new TextDecoder('windows-949').decode(bytes);
    } catch {
      return new TextDecoder('utf-8').decode(bytes);
    }
  }
}

async function fetchNaverHtml(url, timeoutMs, eucKr = false) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'ko-KR,ko;q=0.9',
        'Referer': 'https://news.naver.com/'
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (eucKr) return decodeEucKr(await res.arrayBuffer());
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

// 네이버 뉴스 5개 섹션을 병렬로 받아 섹션별 신선한 기사 목록을 만든다
async function collectFreshBySection(diag, nowMs, cutoffMs, cutoffStr) {
  const log = (msg) => { if (Array.isArray(diag)) diag.push(msg); };
  const tasks = NEWS_SECTIONS.map(sec => {
    const isList = sec.kind === 'list';
    const url = isList ? NAVER_LIST_URL(sec.sid) : NAVER_SECTION_URL(sec.sid);
    return fetchNaverHtml(url, SOURCE_TIMEOUT_MS, isList)
      .then(html => ({ sec, html }))
      .catch(err => ({ sec, error: String((err && err.message) || err).slice(0, 80) }));
  });
  const results = await Promise.all(tasks);
  const bySection = {};
  for (const r of results) {
    const key = r.sec.key;
    if (r.error) { log(`naver_${key}_err:${r.error}`); continue; }
    const items = r.sec.kind === 'list'
      ? parseNaverListPage(r.html, nowMs, cutoffMs, cutoffStr)
      : parseNaverSection(r.html, r.sec.sid, nowMs, cutoffMs, cutoffStr);
    log(`naver_${key}:n=${items.length}`);
    if (items.length) bySection[key] = items;
  }
  return bySection;
}

function parseModelVersionScore(name) {
  const verMatch = name.match(/gemini-(\d+(?:\.\d+)?)/i);
  const ver = verMatch ? parseFloat(verMatch[1]) : (name.includes('latest') ? 99 : 0);
  const isStable = !/exp|preview|thinking/i.test(name) ? 1 : 0;
  const isLite = /lite|8b/i.test(name) ? 1 : 0;
  return { ver, isStable, isLite };
}

async function discoverFreeModels(apiKey, timeoutMs = 1800) {
  const now = Date.now();
  if (cachedDiscoveredModels && cachedDiscoveredModels.length > 0 && (now - cachedDiscoveryAt) < DISCOVERY_TTL_MS) {
    return cachedDiscoveredModels;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`, {
      signal: controller.signal
    });
    if (!res.ok) return cachedDiscoveredModels || [];
    const data = await res.json();
    const candidates = (data.models || [])
      .filter(m =>
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent') &&
        /gemini/i.test(m.name) &&
        /flash/i.test(m.name) &&
        !/pro|ultra|tts|image|imagen|audio|embedding|veo|live|robotics|computer-use|learnlm|aqa/i.test(m.name)
      )
      .map(m => m.name.replace(/^models\//, ''));

    candidates.sort((a, b) => {
      const sa = parseModelVersionScore(a);
      const sb = parseModelVersionScore(b);
      // 4초 예산 안에 빨리 끝나는 Lite 모델을 최우선으로, 그다음 최신 버전 우선
      if (sb.isLite !== sa.isLite) return sb.isLite - sa.isLite;
      const va = sa.ver === 99 ? -1 : sa.ver;
      const vb = sb.ver === 99 ? -1 : sb.ver;
      if (vb !== va) return vb - va;
      if (sb.isStable !== sa.isStable) return sb.isStable - sa.isStable;
      return a.localeCompare(b);
    });

    const unique = Array.from(new Set(candidates)).slice(0, 5);
    if (unique.length > 0) {
      cachedDiscoveredModels = unique;
      cachedDiscoveryAt = now;
    }
    return unique;
  } catch {
    return cachedDiscoveredModels || [];
  } finally {
    clearTimeout(timer);
  }
}

function parseSummariesJson(text, maxIndex) {
  let cleaned = String(text || '').trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  let parsed = null;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const m = cleaned.match(/[\[{][\s\S]*[\]}]/);
    if (m) { try { parsed = JSON.parse(m[0]); } catch {} }
  }
  if (!parsed) return [];
  const arr = Array.isArray(parsed)
    ? parsed
    : (Array.isArray(parsed.summaries) ? parsed.summaries : (Array.isArray(parsed.picks) ? parsed.picks : (Array.isArray(parsed.items) ? parsed.items : [])));
  const out = [];
  for (const p of arr) {
    if (!p || typeof p !== 'object') continue;
    const idx = Number(p.index ?? p.id ?? p.i);
    const summary = String(p.summary ?? p.oneLine ?? p.line ?? '').replace(/\s+/g, ' ').trim().slice(0, 140);
    if (Number.isInteger(idx) && idx >= 1 && idx <= maxIndex && summary) {
      out.push({ index: idx - 1, summary });
    }
  }
  return out;
}

// 고른 5건(섹션별 1건)에 한국어 1줄 요약을 붙인다 — 실패하면 null(호출부에서 lede/제목 폴백)
async function summarizeWithGemini(apiKey, picks, startedAt, preDiscovered, diag) {
  const remaining = () => GEMINI_TOTAL_BUDGET_MS - (Date.now() - startedAt);
  const log = (msg) => { if (Array.isArray(diag)) diag.push(msg); };
  if (!apiKey || remaining() < 900) { log('gemini_skipped_budget:' + remaining()); return null; }

  const models = [];
  if (cachedWorkingModel) models.push(cachedWorkingModel);
  const discovered = Array.isArray(preDiscovered) ? preDiscovered : [];
  for (const m of discovered) if (!models.includes(m)) models.push(m);
  if (models.length === 0) models.push('gemini-flash-lite-latest');
  log('models:' + models.join(','));

  const listLines = picks.map((p, i) => {
    const raw = p.raw;
    const when = raw.ts ? `, ${formatKstShort(raw.ts)}` : '';
    const lede = raw.lede ? ` — ${clipSummary(raw.lede, 120)}` : '';
    return `${i + 1}. [${p.section}] ${cleanNewsTitle(raw.title, raw.source)} (${raw.source || '출처 미상'}${when})${lede}`;
  });
  const prompt = [
    `한국 뉴스 편집자로서 아래 5건(정치·경제·사회·스포츠·연예 각 1건, 모두 어제 0시 이후 오늘의 최신 기사)의 헤드라인마다 한국어 1줄 요약을 쓴다.`,
    `- 각 요약은 35자 내외의 한 문장으로, 헤드라인과 요약문에 있는 사실만 쓰고 추측·과장하지 마라.`,
    `- 출력은 JSON 객체 하나만: {"summaries":[{"index":<목록 번호>,"summary":"<1줄 요약>"}]} (정확히 ${picks.length}개)`,
    '',
    ...listLines
  ].join('\n');

  const attemptModels = models.slice(0, 5);
  for (let attemptIdx = 0; attemptIdx < attemptModels.length; attemptIdx++) {
    const model = attemptModels[attemptIdx];
    const left = remaining();
    if (left < 600) { log('budget_exhausted:' + left); break; }
    const controller = new AbortController();
    // 첫 후보(Lite 모델)에 4초 예산을 최대한 몰아주고, 빠른 실패(429/503 등) 시에만 다음 후보 시도
    const capMs = attemptIdx === 0 ? 3600 : 1500;
    const timeoutMs = Math.max(600, Math.min(capMs, left - 200));
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const attemptStart = Date.now();
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 600,
            responseMimeType: 'application/json'
          }
        })
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        const err = new Error(`${model} HTTP ${res.status}: ${errText.slice(0, 120)}`);
        err.status = res.status;
        throw err;
      }
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const text = parts
        .filter(p => !p.thought && typeof p.text === 'string')
        .map(p => p.text)
        .join('')
        .trim();
      const summaries = parseSummariesJson(text, picks.length);
      log(`gemini_ok:${model}:${Date.now() - attemptStart}ms:summaries=${summaries.length}:len=${text.length}`);
      if (summaries.length > 0) {
        cachedWorkingModel = model;
        return summaries;
      }
      log('gemini_unparsed:' + text.slice(0, 120));
    } catch (err) {
      log(`gemini_err:${model}:${Date.now() - attemptStart}ms:${String((err && err.message) || err).slice(0, 160)}`);
      if (cachedWorkingModel === model) cachedWorkingModel = null;
      // 다음 후보 모델로 재시도
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

function toPublicItem(raw, summary, section) {
  const title = cleanNewsTitle(raw.title, raw.source);
  const ts = Number.isFinite(raw.ts) ? raw.ts : 0;
  const ledeSummary = raw.lede ? clipSummary(raw.lede) : '';
  const finalSummary = (summary && summary !== title)
    ? summary
    : (ledeSummary && ledeSummary !== title ? ledeSummary : title);
  return {
    title,
    summary: finalSummary,
    source: raw.source || '',
    url: raw.link,
    pubDate: ts ? new Date(ts).toISOString() : '',
    provider: 'naver',
    section: section || ''
  };
}

// 네이버 기사 페이지의 기사 정보 영역에서 정확한 발행 시각(data-date-time="YYYY-MM-DD HH:MM:SS" KST)을 읽어 보정한다.
// 섹션 목록의 상대 시각("1시간 전" 등)은 시간 단위로 뭉쳐져 있어 최종 5개 기사만 정확한 시각으로 다듬는다.
async function enrichExactPublishTimes(items) {
  await Promise.all(items.map(async (it) => {
    if (!it || it.provider !== 'naver' || !it.link) return;
    try {
      const html = await fetchNaverHtml(it.link, 1200, false);
      const m = String(html || '').match(/data-date-time="(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})"/);
      if (!m) return;
      const ts = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6])) - 9 * 3600 * 1000;
      if (Number.isFinite(ts)) it.ts = ts;
    } catch {
      // 보정 실패 시 목록의 시각을 그대로 사용
    }
  }));
}

async function buildDailyNews(diag) {
  const startedAt = Date.now();
  const log = (msg) => { if (Array.isArray(diag)) diag.push(msg); };
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const nowMs = Date.now();
  const cutoffMs = getKstMidnightMs(nowMs, -1);
  const cutoffStr = getKstDateStr(cutoffMs);
  log(`fresh_window:${getKstDateStr(cutoffMs)}00:00~${getKstDateStr(nowMs)} KST`);

  // 소스 수집과 Gemini 모델 탐색을 병렬로 시작해 4초 예산을 아낌
  const discoveryPromise = apiKey
    ? discoverFreeModels(apiKey, 1800).then(list => { log(`discovery_ms:${Date.now() - startedAt}:n=${list.length}`); return list; }, () => [])
    : Promise.resolve([]);

  let bySection = {};
  try {
    bySection = await collectFreshBySection(diag, nowMs, cutoffMs, cutoffStr);
  } catch (err) {
    log(`sources_err:${Date.now() - startedAt}:${String((err && err.message) || err).slice(0, 120)}`);
  }
  log(`sources_ms:${Date.now() - startedAt}`);

  // 섹션마다 제목 기준 같은 이슈 중복을 제거하고, 맨 앞(가장 최신·주요) 기사 1건씩 고른다
  const sectionLists = NEWS_SECTIONS
    .map(sec => ({ sec, items: dedupeByTitle((bySection[sec.key] || []).filter(it => it && it.link)) }))
    .filter(x => x.items.length > 0);
  const totalFresh = sectionLists.reduce((n, x) => n + x.items.length, 0);
  log(`fresh_total:${totalFresh}`);

  const picked = [];
  const usedLinks = new Set();
  const pickedTokens = [];
  for (const { sec, items } of sectionLists) {
    const first = items.find(it => !usedLinks.has(it.link));
    if (!first) continue;
    picked.push({ raw: first, section: sec.label });
    usedLinks.add(first.link);
    pickedTokens.push(normalizeTitleTokens(first.title, first.source));
  }
  // 일부 섹션이 비었으면 다른 섹션의 다음 기사(겹치지 않는 이슈)로 5건을 채운다
  if (picked.length < MAX_ITEMS) {
    for (const { sec, items } of sectionLists) {
      for (const it of items) {
        if (picked.length >= MAX_ITEMS) break;
        if (usedLinks.has(it.link)) continue;
        const tokens = normalizeTitleTokens(it.title, it.source);
        const dup = pickedTokens.some(prev => titleSimilarity(tokens, prev) > 0);
        if (dup) continue;
        picked.push({ raw: it, section: sec.label });
        usedLinks.add(it.link);
        pickedTokens.push(tokens);
      }
    }
  }
  if (picked.length === 0) return [];

  const finalPicks = picked.slice(0, MAX_ITEMS);
  log(`picked:${finalPicks.map(p => `${p.section}`).join(',')}`);

  await enrichExactPublishTimes(finalPicks.map(p => p.raw));

  let summaryByIndex = new Map();
  if (apiKey) {
    try {
      const preDiscovered = await discoveryPromise;
      const summaries = await summarizeWithGemini(apiKey, finalPicks, startedAt, preDiscovered, diag);
      if (Array.isArray(summaries)) {
        summaryByIndex = new Map(summaries.map(s => [s.index, s.summary]));
      }
    } catch {
      // 요약 실패 시 lede/제목 폴백
    }
  }

  return finalPicks.map((p, i) => toPublicItem(p.raw, summaryByIndex.get(i) || '', p.section));
}

const { createRateLimiter, rejectIfRateLimited } = require('./_ratelimit');
const newsRateLimit = createRateLimiter({ limit: 60, windowMs: 60 * 1000 }); // IP당 분당 60회 (읽기 전용·캐시됨)

module.exports = async function handler(req, res) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (rejectIfRateLimited(newsRateLimit, req, res)) return;

  const dateKey = getKstDateKey();
  const wantDebug = !!(req.query && req.query.debug);
  if (newsCache.payload && newsCache.dateKey === dateKey && (Date.now() - newsCache.at) < CACHE_TTL_MS) {
    res.setHeader('Cache-Control', 'no-store');
    const cachedBody = wantDebug ? { ...newsCache.payload, debug: newsCache.diag || [] } : newsCache.payload;
    return res.status(200).json(cachedBody);
  }

  const diag = [];
  const items = await buildDailyNews(diag);
  const payload = {
    dateKey,
    updatedAt: new Date().toISOString(),
    items: items.slice(0, MAX_ITEMS)
  };
  if (payload.items.length > 0) {
    newsCache = { dateKey, at: Date.now(), payload, diag };
  }
  res.setHeader('Cache-Control', 'no-store');
  const body = wantDebug ? { ...payload, debug: diag } : payload;
  return res.status(200).json(body);
};
