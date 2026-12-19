// Vercel Serverless Function: 매일 아침 "모찌의 오늘의 신문" — 오늘의 핫뉴스 5선
// - 네이버 뉴스 섹션(정치·경제·사회·국제·IT/과학) + 다음 뉴스 홈 최신 헤드라인을 병렬 수집 (4.5초 타임아웃)
// - 기사 발행 시각을 KST 기준으로 해석해 "어제 0시(KST) 이후" 기사만 엄격하게 사용 (오래된 기사 금지)
// - 네이버·다음에서 하나도 못 얻었을 때만 Google News Korea RSS로 폴백 (같은 날짜 필터 적용)
// - 제목 토큰/Jaccard 유사도 1차 중복 제거 + (GEMINI_API_KEY 있으면) 무료 최신 Flash 모델로
//   서로 겹치지 않는 주제 5개를 선정하고 1줄 요약을 작성
// - Gemini가 실패하거나 4초 예산을 넘기면 중복 제거된 상위 5개로 깔끔하게 폴백
// - KST 날짜 기준 30분 메모리 캐시로 반복 열람은 즉시 응답

const NAVER_SECTION_IDS = ['100', '101', '102', '104', '105'];
const NAVER_SECTION_URL = (id) => `https://news.naver.com/section/${id}`;
const DAUM_HOME_URL = 'https://news.daum.net/';
const RSS_TOP_URL = 'https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko';
const CACHE_TTL_MS = 30 * 60 * 1000;
const SOURCE_TIMEOUT_MS = 4500;
const RSS_TIMEOUT_MS = 4500;
const GEMINI_TOTAL_BUDGET_MS = 4000;
const DISCOVERY_TTL_MS = 10 * 60 * 1000;
const MAX_ITEMS = 5;
const MAX_GEMINI_CANDIDATES = 16;
const MAX_FUTURE_SKEW_MS = 20 * 60 * 1000;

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

// "55분 전" · "3시간 전" · "1일 전" · "2026.12.19. 23:10" 형태를 KST 절대 시각(ms)으로 변환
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

// ---------- 네이버 뉴스 섹션 HTML 파서 (UTF-8 SSR 페이지) ----------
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

// ---------- 다음 뉴스 홈 HTML 파서 (UTF-8) ----------
// v.daum.net/v/YYYYMMDDHHMMSSmmm 형식의 기사 ID에서 KST 발행 시각을 정확히 복원한다.
function parseDaumVId(idStr) {
  const s = String(idStr || '').replace(/\D/g, '');
  if (s.length < 12) return null;
  const y = Number(s.slice(0, 4));
  const mo = Number(s.slice(4, 6));
  const d = Number(s.slice(6, 8));
  const hh = Number(s.slice(8, 10));
  const mm = Number(s.slice(10, 12));
  const ss = Number(s.slice(12, 14) || 0);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || hh > 23 || mm > 59) return null;
  return Date.UTC(y, mo - 1, d, hh, mm, ss) - 9 * 3600 * 1000;
}

function safeDecodeUriComponent(s) {
  try { return decodeURIComponent(s); } catch { return s; }
}

function parseDaumHome(html, nowMs, cutoffMs) {
  const items = [];
  const anchorRe = /<a\b([^>]*?)\bhref="https:\/\/v\.daum\.net\/v\/(\d{12,17})"([^>]*)>([\s\S]*?)<\/a>/g;
  let m;
  while ((m = anchorRe.exec(String(html || ''))) !== null) {
    const attrs = `${m[1]} ${m[3]}`;
    const titleAttr = attrs.match(/data-title="([^"]*)"/);
    if (!titleAttr) continue;
    const idStr = m[2];
    const ts = parseDaumVId(idStr);
    if (ts === null || ts < cutoffMs || ts > nowMs + MAX_FUTURE_SKEW_MS) continue;
    const title = cleanText(safeDecodeUriComponent(titleAttr[1]));
    if (!title) continue;
    const inner = m[4] || '';
    const infos = [];
    const infoRe = /<span class="txt_info"[^>]*>([\s\S]*?)<\/span>/g;
    let im;
    while ((im = infoRe.exec(inner)) !== null) {
      const t = cleanText(im[1]);
      if (t) infos.push(t);
    }
    const ledeM = inner.match(/<p class="desc_txt">([\s\S]*?)<\/p>/);
    items.push({
      title,
      link: `https://v.daum.net/v/${idStr}`,
      source: infos[0] || '다음 뉴스',
      ts,
      provider: 'daum',
      lede: ledeM ? cleanText(ledeM[1]).slice(0, 160) : ''
    });
  }
  return items;
}

function interleaveByRank(lists) {
  const out = [];
  const maxLen = lists.reduce((mx, l) => Math.max(mx, l.length), 0);
  for (let i = 0; i < maxLen; i++) {
    for (const list of lists) {
      if (list[i]) out.push(list[i]);
    }
  }
  return out;
}

function parseGoogleNewsRss(xml, limit = 40) {
  const items = [];
  const chunks = String(xml || '').match(/<item>[\s\S]*?<\/item>/g) || [];
  for (const chunk of chunks) {
    const grab = (tag) => {
      const m = chunk.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return m ? decodeXmlEntities(m[1]) : '';
    };
    const title = grab('title');
    const link = grab('link');
    const pubDate = grab('pubDate');
    const source = grab('source');
    if (!title || !link) continue;
    items.push({ title, link, pubDate, source });
    if (items.length >= limit) break;
  }
  return items;
}

function cleanNewsTitle(title, source) {
  let t = String(title || '').trim();
  const suffix = source ? ` - ${source}` : '';
  if (suffix && t.endsWith(suffix)) t = t.slice(0, -suffix.length).trim();
  return t;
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

async function fetchTextWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'ko-KR,ko;q=0.9'
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function collectFreshCandidates(diag, startedAt, nowMs, cutoffMs, cutoffStr) {
  const log = (msg) => { if (Array.isArray(diag)) diag.push(msg); };
  const tasks = NAVER_SECTION_IDS.map(id =>
    fetchTextWithTimeout(NAVER_SECTION_URL(id), SOURCE_TIMEOUT_MS)
      .then(html => ({ kind: 'naver', id, html }))
      .catch(err => ({ kind: 'naver', id, error: String((err && err.message) || err).slice(0, 80) }))
  );
  tasks.push(
    fetchTextWithTimeout(DAUM_HOME_URL, SOURCE_TIMEOUT_MS)
      .then(html => ({ kind: 'daum', html }))
      .catch(err => ({ kind: 'daum', error: String((err && err.message) || err).slice(0, 80) }))
  );
  const results = await Promise.all(tasks);
  const lists = [];
  for (const r of results) {
    if (r.kind === 'naver') {
      if (r.error) { log(`naver_${r.id}_err:${r.error}`); continue; }
      const items = parseNaverSection(r.html, r.id, nowMs, cutoffMs, cutoffStr);
      log(`naver_${r.id}:n=${items.length}`);
      if (items.length) lists.push(items);
    } else {
      if (r.error) { log(`daum_err:${r.error}`); continue; }
      const items = parseDaumHome(r.html, nowMs, cutoffMs);
      log(`daum:n=${items.length}`);
      if (items.length) lists.push(items);
    }
  }
  log(`sources_ms:${Date.now() - startedAt}`);
  return interleaveByRank(lists);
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

function parsePicksJson(text, maxIndex) {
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
    : (Array.isArray(parsed.picks) ? parsed.picks : (Array.isArray(parsed.items) ? parsed.items : []));
  const out = [];
  for (const p of arr) {
    if (!p || typeof p !== 'object') continue;
    const idx = Number(p.index ?? p.id ?? p.i);
    const summary = String(p.summary ?? p.oneLine ?? p.line ?? '').replace(/\s+/g, ' ').trim().slice(0, 140);
    if (Number.isInteger(idx) && idx >= 1 && idx <= maxIndex) {
      out.push({ index: idx - 1, summary });
    }
  }
  return out;
}

async function summarizeWithGemini(apiKey, candidates, startedAt, preDiscovered, diag) {
  const remaining = () => GEMINI_TOTAL_BUDGET_MS - (Date.now() - startedAt);
  const log = (msg) => { if (Array.isArray(diag)) diag.push(msg); };
  if (!apiKey || remaining() < 900) { log('gemini_skipped_budget:' + remaining()); return null; }

  const models = [];
  if (cachedWorkingModel) models.push(cachedWorkingModel);
  const discovered = Array.isArray(preDiscovered) ? preDiscovered : [];
  for (const m of discovered) if (!models.includes(m)) models.push(m);
  if (models.length === 0) models.push('gemini-flash-lite-latest');
  log('models:' + models.join(','));

  const listLines = candidates.map((it, i) => {
    const when = it.ts ? `, ${formatKstShort(it.ts)}` : '';
    return `${i + 1}. ${cleanNewsTitle(it.title, it.source)} (${it.source || '출처 미상'}${when})`;
  });
  const prompt = [
    `한국 뉴스 편집자로서 아래 네이버·다음 뉴스 헤드라인(모두 어제 0시 이후 오늘의 최신 기사) 중 오늘의 가장 중요한 '서로 다른 주제' ${MAX_ITEMS}개를 골라라.`,
    `- 같은 사건·인물·이슈를 다룬 헤드라인은 한 주제로 묶고 그중 대표 하나만 고른다. ${MAX_ITEMS}개는 서로 겹치지 않아야 한다.`,
    `- 가능하면 정치·경제·사회·국제·IT/과학 등 분야를 고르게 섞어 ${MAX_ITEMS}개를 골라라.`,
    `- 각 픽마다 한국어 한 문장(35자 내외)의 1줄 요약을 쓴다. 헤드라인에 있는 사실만 쓰고 추측·과장하지 마라.`,
    `- 출력은 JSON 객체 하나만: {"picks":[{"index":<목록 번호>,"summary":"<1줄 요약>"}]} (정확히 ${MAX_ITEMS}개)`,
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
            temperature: 0.35,
            maxOutputTokens: 700,
            responseMimeType: 'application/json',
            // 4초 예산 안에 빨리 끝나도록 내부 추론(thinking) 시간을 끕니다 (Flash-Lite 계열은 추론 불필요)
            thinkingConfig: { thinkingBudget: 0 }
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
      const picks = parsePicksJson(text, candidates.length);
      log(`gemini_ok:${model}:${Date.now() - attemptStart}ms:picks=${picks.length}:len=${text.length}`);
      if (picks.length > 0) {
        cachedWorkingModel = model;
        return picks;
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

function toPublicItem(raw, summary) {
  const title = cleanNewsTitle(raw.title, raw.source);
  const ts = Number.isFinite(raw.ts) ? raw.ts : 0;
  return {
    title,
    summary: summary && summary !== title ? summary : title,
    source: raw.source || '',
    url: raw.link,
    pubDate: ts ? new Date(ts).toISOString() : '',
    provider: raw.provider || ''
  };
}

// 네이버 기사 페이지의 기사 정보 영역에서 정확한 발행 시각(data-date-time="YYYY-MM-DD HH:MM:SS" KST)을 읽어 보정한다.
// 섹션 목록의 상대 시각("1시간 전" 등)은 시간 단위로 뭉쳐져 있어 최종 5개 기사만 정확한 시각으로 다듬는다.
async function enrichExactPublishTimes(items) {
  await Promise.all(items.map(async (it) => {
    if (!it || it.provider !== 'naver' || !it.link) return;
    try {
      const html = await fetchTextWithTimeout(it.link, 1200);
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

  let merged = [];
  try {
    merged = await collectFreshCandidates(diag, startedAt, nowMs, cutoffMs, cutoffStr);
  } catch (err) {
    log(`sources_err:${Date.now() - startedAt}:${String((err && err.message) || err).slice(0, 120)}`);
  }

  // 같은 기사 링크 중복 제거 후 제목 기준 이슈 클러스터 중복 제거
  const seenLinks = new Set();
  merged = merged.filter(it => it.link && !seenLinks.has(it.link) && seenLinks.add(it.link));
  let deduped = dedupeByTitle(merged);
  log(`fresh_total:${merged.length}:deduped:${deduped.length}`);

  // 네이버·다음에서 하나도 못 얻었을 때만 Google News RSS로 폴백 (동일한 날짜 필터 적용)
  if (deduped.length === 0) {
    try {
      const xml = await fetchTextWithTimeout(RSS_TOP_URL, RSS_TIMEOUT_MS);
      const rssItems = parseGoogleNewsRss(xml, 40).map(it => {
        const parsed = Date.parse(it.pubDate);
        return {
          title: it.title,
          link: it.link,
          source: it.source,
          ts: Number.isFinite(parsed) ? parsed : null,
          provider: 'google'
        };
      }).filter(it => it.ts !== null && it.ts >= cutoffMs && it.ts <= nowMs + MAX_FUTURE_SKEW_MS);
      log(`rss_fallback_ms:${Date.now() - startedAt}:n=${rssItems.length}`);
      const seen = new Set();
      deduped = dedupeByTitle(rssItems.filter(it => !seen.has(it.link) && seen.add(it.link)));
    } catch (err) {
      log(`rss_err:${Date.now() - startedAt}:${String((err && err.message) || err).slice(0, 120)}`);
      return [];
    }
  }
  if (!deduped.length) return [];

  const candidates = deduped.slice(0, MAX_GEMINI_CANDIDATES);

  if (apiKey) {
    const preDiscovered = await discoveryPromise;
    const picks = await summarizeWithGemini(apiKey, candidates, startedAt, preDiscovered, diag);
    if (picks && picks.length > 0) {
      const pickedRaw = [];
      const usedIdx = new Set();
      const usedUrls = new Set();
      for (const p of picks) {
        if (usedIdx.has(p.index)) continue;
        const raw = candidates[p.index];
        if (!raw) continue;
        usedIdx.add(p.index);
        usedUrls.add(raw.link);
        pickedRaw.push({ raw, summary: p.summary });
        if (pickedRaw.length >= MAX_ITEMS) break;
      }
      // 5개가 덜 찼으면 중복 제거된 목록에서 겹치지 않는 항목으로 채움
      for (const raw of deduped) {
        if (pickedRaw.length >= MAX_ITEMS) break;
        if (usedUrls.has(raw.link)) continue;
        const tokens = normalizeTitleTokens(raw.title, raw.source);
        const dup = pickedRaw.some(ex => titleSimilarity(tokens, normalizeTitleTokens(ex.raw.title, ex.raw.source)) > 0);
        if (dup) continue;
        usedUrls.add(raw.link);
        pickedRaw.push({ raw, summary: '' });
      }
      if (pickedRaw.length > 0) {
        await enrichExactPublishTimes(pickedRaw.map(x => x.raw));
        const freshPicked = pickedRaw.filter(x => Number.isFinite(x.raw.ts) && x.raw.ts >= cutoffMs);
        if (freshPicked.length > 0) return freshPicked.slice(0, MAX_ITEMS).map(x => toPublicItem(x.raw, x.summary));
      }
    }
  }
  const fallbackRaws = deduped.slice(0, MAX_ITEMS);
  await enrichExactPublishTimes(fallbackRaws);
  return fallbackRaws
    .filter(raw => Number.isFinite(raw.ts) && raw.ts >= cutoffMs)
    .map(raw => toPublicItem(raw, ''));
}

module.exports = async function handler(req, res) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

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
