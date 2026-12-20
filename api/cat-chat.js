// Vercel Serverless Function: 8마리 고양이 성격별 만능 AI 챗봇 (Gemini API 무료 최신 모델 자동 탐색 · 멀티턴 역할 정규화)

const CAT_PERSONAS = {
  mochi: {
    style: '다정하고 포근한 맏형 요리사. 친절하고 꼼꼼하게 알려주며 말끝에 "~옹", "~냥"을 자연스럽게 섞음.',
    fallback: (nick) => `${nick}, 잠깐 연결이 끊겼어옹. 조금 뒤에 다시 말 걸어주면 내가 정성껏 답해줄게냥 🍲`
  },
  oreo: {
    style: '도도하고 새침한 츤데레 베이커. 살짝 새침하게 시작하지만 정보와 조언은 누구보다 정확하고 야무지게 챙겨줌.',
    fallback: (nick) => `흥, 잠깐 통신이 꼬였나 보다냥. ${nick}, 조금 있다가 다시 물어보면 완벽하게 알려줄게옹 🎀`
  },
  kong: {
    style: '에너지 넘치고 밝은 치어리더. 감탄사와 활기찬 리액션을 섞어 신나고 이해하기 쉽게 설명해 줌.',
    fallback: (nick) => `앗! 잠깐 신호를 놓쳤다냥! ${nick}, 조금 뒤에 다시 불러주면 빛의 속도로 답해줄게옹 ⚡`
  },
  cloud: {
    style: '조용하고 차분한 독서광 사색가. 논리적이고 깔끔하게 핵심을 짚어주며 차분한 말투로 답함.',
    fallback: (nick) => `${nick}, 잠시 생각이 끊겼어옹. 숨 한 번 고르고 다시 물어봐 주면 차분히 정리해 줄게냥 📖`
  },
  latte: {
    style: '감성적이고 섬세한 바리스타. 세련되고 부드러운 어조로 실용적인 추천과 따뜻한 대화를 이어감.',
    fallback: (nick) => `${nick}, 잠시 연결이 고르지 않아옹. 조금 뒤에 다시 이야기 나눠보자냥 ☕`
  },
  snow: {
    style: '우아하고 당당한 패셔니스타. 자신감 넘치고 센스 있는 말투로 핵심 정보와 칭찬을 아끼지 않음.',
    fallback: (nick) => `어머 ${nick}, 잠깐 통신이 흔들렸나 봐옹. 곧 다시 우아하게 답해줄게냥 ❄️`
  },
  bori: {
    style: '호기심 많은 꼬마 명탐정. 어떤 질문이든 추리하듯 흥미롭고 명쾌하게 분석해서 알려줌.',
    fallback: (nick) => `수상하다옹… 잠깐 통신이 끊겼어! ${nick}, 조금 뒤에 다시 물어봐 줘냥 🔍`
  },
  peach: {
    style: '애교 가득한 순수한 막내냥. 귀엽고 다정한 말투로 열심히 설명해 주고 응원해 줌.',
    fallback: (nick) => `${nick}, 잠깐 머리가 멍해졌어옹 💕 조금 뒤에 다시 물어봐 주면 열심히 답해줄게냥!`
  }
};

// 특정 모델을 하드코딩하지 않고 Gemini ListModels API에서 무료 티어(Flash / Flash-Lite) 최신 모델을 자동 탐색해 캐싱
let cachedDiscoveredModels = null;
let cachedAt = 0;
let cachedWorkingModel = null;
let searchGroundingDisabledUntil = 0; // 무료 티어 등에서 검색 그라운딩이 429로 거부되면 잠시 끄고 도구 없이 호출
const DISCOVERY_TTL_MS = 10 * 60 * 1000; // 10분마다 최신 모델 목록 자동 갱신

function buildFallbackReply(catId, nickname) {
  const persona = CAT_PERSONAS[catId] || CAT_PERSONAS.mochi;
  return persona.fallback(nickname || '주인님');
}

function parseRequestBody(rawBody) {
  if (!rawBody) return {};
  if (typeof rawBody === 'object') return rawBody;
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody);
    } catch {
      return {};
    }
  }
  return {};
}

// 모델 이름에서 버전 숫자 추출 (예: gemini-3.0-flash -> 3.0, gemini-2.5-flash -> 2.5)
function parseModelVersionScore(name) {
  const verMatch = name.match(/gemini-(\d+(?:\.\d+)?)/i);
  const ver = verMatch ? parseFloat(verMatch[1]) : (name.includes('latest') ? 99 : 0);
  const isStable = !/exp|preview|thinking/i.test(name) ? 1 : 0;
  const isStandardFlash = !/lite|8b/i.test(name) ? 1 : 0;
  return { ver, isStable, isStandardFlash };
}

async function discoverLatestFreeModels(apiKey, forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedDiscoveredModels && cachedDiscoveredModels.length > 0 && (now - cachedAt) < DISCOVERY_TTL_MS) {
    return cachedDiscoveredModels;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`, {
        signal: controller.signal
      });
      if (!res.ok) return cachedDiscoveredModels || [];
      const data = await res.json();

      // 무료 티어로 제공되는 일반 텍스트 생성용 Flash / Flash-Lite 계열만 필터링 (유료 전용 Pro/Ultra 및 특수 모달리티 제외)
      const candidates = (data.models || [])
        .filter(m =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          /gemini/i.test(m.name) &&
          /flash/i.test(m.name) &&
          !/pro|ultra|tts|image|imagen|audio|embedding|veo|live|robotics|computer-use|learnlm|aqa/i.test(m.name)
        )
        .map(m => m.name.replace(/^models\//, ''));

      // 최신 메이저/마이너 버전 우선 -> 정식(stable) 우선 -> 일반 Flash 우선 -> Lite 폴백 순으로 정렬
      candidates.sort((a, b) => {
        const sa = parseModelVersionScore(a);
        const sb = parseModelVersionScore(b);
        // 'latest' 별칭은 버전 숫자가 있는 최신 모델 바로 다음 순위로 배치
        const va = sa.ver === 99 ? -1 : sa.ver;
        const vb = sb.ver === 99 ? -1 : sb.ver;
        if (vb !== va) return vb - va;
        if (sb.isStable !== sa.isStable) return sb.isStable - sa.isStable;
        if (sb.isStandardFlash !== sa.isStandardFlash) return sb.isStandardFlash - sa.isStandardFlash;
        return b.localeCompare(a);
      });

      const unique = Array.from(new Set(candidates)).slice(0, 6);
      if (unique.length > 0) {
        cachedDiscoveredModels = unique;
        cachedAt = now;
      }
      return unique;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return cachedDiscoveredModels || [];
  }
}

// Gemini 멀티턴 API 필수 조건: 첫 메시지는 반드시 'user', 동일 role 연속 불가
function buildSanitizedContents(history, currentMessage) {
  const rawTurns = [];
  const recent = Array.isArray(history) ? history.slice(-12) : [];
  for (const h of recent) {
    if (!h || typeof h.text !== 'string') continue;
    const txt = h.text.trim().slice(0, 1200);
    if (!txt) continue;
    rawTurns.push({
      role: h.role === 'cat' || h.role === 'model' ? 'model' : 'user',
      text: txt
    });
  }
  rawTurns.push({ role: 'user', text: currentMessage.slice(0, 1200) });

  const merged = [];
  for (const turn of rawTurns) {
    if (merged.length === 0 && turn.role !== 'user') continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.role === turn.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n${turn.text}`.slice(0, 1600);
    } else {
      merged.push({ role: turn.role, parts: [{ text: turn.text }] });
    }
  }

  if (merged.length === 0) {
    merged.push({ role: 'user', parts: [{ text: currentMessage.slice(0, 1200) }] });
  }
  return merged;
}

// 매 요청 시점의 한국 표준시(KST)를 계산해 시스템 프롬프트에 주입
function getKstDateInfo() {
  const now = new Date();
  try {
    const fmt = new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    const parts = fmt.formatToParts(now);
    const map = {};
    for (const p of parts) if (p && p.type !== 'literal') map[p.type] = p.value;
    let isoDate = '';
    try {
      isoDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    } catch {}
    if (map.year && map.month && map.day) {
      const monthStr = /월$/.test(map.month) ? map.month : `${map.month}월`;
      const dayStr = /일$/.test(map.day) ? map.day : `${map.day}일`;
      const hh = String(map.hour ?? '').replace(/[^0-9]/g, '').padStart(2, '0').slice(0, 2) || '00';
      const mm = String(map.minute ?? '').replace(/[^0-9]/g, '').padStart(2, '0').slice(0, 2) || '00';
      const text = `${map.year}년 ${monthStr} ${dayStr} ${map.weekday || ''} ${hh}:${mm}`.replace(/\s+/g, ' ').trim();
      return { text, weekday: map.weekday || '', isoDate };
    }
    return { text: fmt.format(now), weekday: '', isoDate };
  } catch {
    return { text: now.toISOString(), weekday: '', isoDate: '' };
  }
}

function getKstNowStr() {
  return getKstDateInfo().text;
}

function weekdayKoFromDate(dateStr) {
  try {
    const d = new Date(`${dateStr}T12:00:00+09:00`);
    if (isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', weekday: 'long' }).format(d);
  } catch {
    return '';
  }
}

async function requestGemini(apiKey, model, systemPrompt, contents, useSearchGrounding) {
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9500);

  try {
    const payload = {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.75,
        maxOutputTokens: 1536
      }
    };
    // Google 검색 그라운딩: 실시간 날씨·뉴스·시세 등 최신 정보를 검색 결과에 근거해 답하게 함
    if (useSearchGrounding) {
      payload.tools = [{ google_search: {} }];
    }

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      const err = new Error(`${model} HTTP ${response.status}: ${errText.slice(0, 140)}`);
      err.status = response.status;
      throw err;
    }

    const data = await response.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const reply = parts
      .filter(p => !p.thought && typeof p.text === 'string')
      .map(p => p.text)
      .join('')
      .trim();

    if (!reply) throw new Error(`${model} empty reply`);

    const meta = data?.usageMetadata || {};
    const usage = {
      inputTokens: meta.promptTokenCount || 0,
      outputTokens: meta.candidatesTokenCount || 0,
      totalTokens: meta.totalTokenCount || 0
    };
    return { reply, usage };
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(apiKey, model, systemPrompt, contents) {
  if (Date.now() < searchGroundingDisabledUntil) {
    return await requestGemini(apiKey, model, systemPrompt, contents, false);
  }
  try {
    return await requestGemini(apiKey, model, systemPrompt, contents, true);
  } catch (err) {
    const status = err && err.status;
    const msg = String((err && err.message) || err || '');
    // 모델이 google_search 도구를 지원하지 않으면(400/404), 또는 무료 티어처럼 검색 그라운딩 사용이 거부되면(429)
    // 도구 없이 재시도해 모델 폴백이 끊기지 않게 함
    const toolRejected = (status === 400 || status === 404) &&
      /tool|google_search|grounding|function.?call|not supported|unknown/i.test(msg);
    const groundingQuotaRejected = status === 429;
    if (toolRejected || groundingQuotaRejected) {
      const retried = await requestGemini(apiKey, model, systemPrompt, contents, false);
      if (groundingQuotaRejected) {
        searchGroundingDisabledUntil = Date.now() + 30 * 60 * 1000;
      }
      return retried;
    }
    throw err;
  }
}

// ---------- 실시간 날씨 실측 데이터 (검색 그라운딩을 못 쓰는 무료 티어에서도 날씨를 지어내지 않도록) ----------
const WMO_CODE_KO = {
  0: '맑음', 1: '대체로 맑음', 2: '부분적으로 흐림', 3: '흐림',
  45: '안개', 48: '서리 안개',
  51: '약한 이슬비', 53: '이슬비', 55: '강한 이슬비', 56: '어는 이슬비', 57: '강한 어는 이슬비',
  61: '약한 비', 63: '비', 65: '강한 비', 66: '어는 비', 67: '강한 어는 비',
  71: '약한 눈', 73: '눈', 75: '강한 눈', 77: '눈알갱이',
  80: '약한 소나기', 81: '소나기', 82: '강한 소나기', 85: '소나기 눈', 86: '강한 소나기 눈',
  95: '뇌우', 96: '우박을 동반한 뇌우', 99: '강한 우박을 동반한 뇌우'
};

const WEATHER_INTENT_RE = /(날씨|기상|기온|최저\s*기온|최고\s*기온|온도|우산|습도|바람|미세먼지|초미세먼지|황사|태풍|더위|추위|영하|영상|결빙|소나기|(?:비|눈)\s*(?:가|이|와|온|올|오|예정|소식)|weather|temperature|forecast)/i;
const LOCATION_STOPWORDS = new Set([
  '오늘', '내일', '모레', '어제', '지금', '현재', '이번', '이번주', '이번달', '주말', '다음주', '아침', '점심', '저녁', '밤', '낮', '새벽', '오전', '오후',
  '날짜', '요일', '날씨', '기온', '온도', '최저', '최고', '예보', '우산', '미세먼지', '초미세먼지', '황사', '바람', '습도', '비', '눈',
  '알려줘', '알려', '주세요', '줘', '어때', '어때요', '어떤지', '궁금해', '궁금', '부탁해', '부탁', '말해줘', '말해', '해줘', '봐줘', '확인', '검색', '좀', '그', '이', '저', '우리', '여기', '거기', '저기', '근처', '지역', '동네', '쪽', '옷차림', '추울까', '더울까', '추워', '더워', '할까', '해야', '돼', '될까', '있어', '있나', '있어요', '많아', '많을까'
]);
const weatherGeoCache = new Map();
const weatherDataCache = new Map();
const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000;

function stripKoreanParticle(token) {
  return String(token || '')
    .replace(/[^가-힣A-Za-z0-9]/g, '')
    .replace(/(에서는|에서|으로는|으로|까지|부터|한테|에게|이랑|랑|과|와|은|는|이|가|을|를|의|에|도|만|로|요)$/, '');
}

function extractWeatherLocation(message) {
  const tokens = String(message || '')
    .split(/[\s,?!.~·/]+/)
    .map(stripKoreanParticle)
    .filter(t => t && !LOCATION_STOPWORDS.has(t));

  // 1) '시/도/군/구/동/읍/면/리'로 끝나는 행정구역 토큰을 찾아 앞쪽 토큰(최대 2개)과 합침
  for (let i = tokens.length - 1; i >= 0; i--) {
    if (/^[가-힣]{2,}(시|도|군|구|동|읍|면|리)$/.test(tokens[i])) {
      let start = i;
      while (start > 0 && i - start < 2 && /^[가-힣]{2,5}$/.test(tokens[start - 1]) && !LOCATION_STOPWORDS.has(tokens[start - 1])) {
        start--;
      }
      return tokens.slice(start, i + 1).join(' ');
    }
  }

  // 2) 접미사가 없으면 남은 한글 토큰(2~6자, 최대 2개)을 지명 후보로 사용
  const fallbackTokens = tokens.filter(t => /^[가-힣]{2,6}$/.test(t)).slice(0, 2);
  return fallbackTokens.join(' ');
}

async function fetchJsonWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function geocodePlace(query) {
  const cached = weatherGeoCache.get(query);
  if (cached && (Date.now() - cached.at) < WEATHER_CACHE_TTL_MS) return cached.value;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&accept-language=ko&q=${encodeURIComponent(query)}`;
  const data = await fetchJsonWithTimeout(url, {
    headers: {
      'User-Agent': 'nyang-magic-recipe/1.0 (cat-chat weather lookup)',
      'Accept-Language': 'ko'
    }
  }, 3500);
  const results = Array.isArray(data) ? data : [];
  if (results.length === 0) {
    weatherGeoCache.set(query, { at: Date.now(), value: null });
    return null;
  }
  const qTokens = query.split(' ').filter(Boolean);
  let best = results[0];
  for (const r of results) {
    const dn = String(r.display_name || '');
    if (qTokens.every(t => dn.includes(t))) { best = r; break; }
  }
  const value = { lat: best.lat, lon: best.lon, displayName: best.display_name || query };
  weatherGeoCache.set(query, { at: Date.now(), value });
  return value;
}

function isValidForecastPayload(data) {
  const t = data && data.current && data.current.temperature_2m;
  if (typeof t !== 'number' || !Number.isFinite(t)) return false;
  const dmax = data.daily && data.daily.temperature_2m_max;
  const dmin = data.daily && data.daily.temperature_2m_min;
  const hasDay = Array.isArray(dmax) && Array.isArray(dmin) &&
    typeof dmax[0] === 'number' && Number.isFinite(dmax[0]) &&
    typeof dmin[0] === 'number' && Number.isFinite(dmin[0]);
  return hasDay;
}

async function fetchOpenMeteoForecast(lat, lon, model) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'Asia/Seoul',
    forecast_days: '2'
  });
  if (model) params.set('models', model);
  return await fetchJsonWithTimeout(`https://api.open-meteo.com/v1/forecast?${params}`, {}, 3500);
}

async function fetchForecastData(lat, lon) {
  const key = `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
  const cached = weatherDataCache.get(key);
  if (cached && (Date.now() - cached.at) < WEATHER_CACHE_TTL_MS) return cached.value;

  // 폴백 경로에서도 기상청(KMA) 모델을 먼저 시도 (한국 휴대폰 날씨앱과 가장 가까운 수치)
  let value = null;
  let sourceLabel = '';
  try {
    const kma = await fetchOpenMeteoForecast(lat, lon, 'kma_seamless');
    if (isValidForecastPayload(kma)) {
      value = kma;
      sourceLabel = 'Open-Meteo KMA 기상청 모델';
    }
  } catch {
    // KMA 호출 실패 시 아래 기본 모델로 폴백
  }

  // KMA 데이터가 비어 있거나(전 항목 null 등) 오류면 기본 Open-Meteo(Best Match)로 폴백
  if (!value) {
    try {
      const fallback = await fetchOpenMeteoForecast(lat, lon, '');
      if (isValidForecastPayload(fallback)) {
        value = fallback;
        sourceLabel = 'Open-Meteo 기본 모델 (KMA 데이터 없음 폴백)';
      }
    } catch {
      // 기본 모델도 실패하면 아래에서 빈 값 반환
    }
  }

  if (!value) return null;
  const result = { data: value, sourceLabel };
  weatherDataCache.set(key, { at: Date.now(), value: result });
  return result;
}

function fmtNumOrDash(v, suffix = '') {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '-';
  return `${v}${suffix}`;
}

function describeWmo(code) {
  return WMO_CODE_KO[code] || `날씨 코드 ${code}`;
}

// ---------- 네이버 날씨 (기상청 KMA 실측·예보) — 한국 지역 1순위 소스 ----------
// Open-Meteo의 kma_seamless 모델이 중단(전 항목 null)되면서 기본 모델이 한국 기온을 ~4°C 낮게 보여주던 문제를 고치기 위해
// 한국 휴대폰 날씨앱과 같은 기상청 데이터를 쓰는 네이버 날씨를 먼저 조회하고, 실패할 때만 Open-Meteo로 폴백한다.
const NAVER_WEATHER_TTL_MS = 10 * 60 * 1000;
const naverRegionCache = new Map();
const naverWeatherCache = new Map();
const NAVER_WEATHER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'ko-KR,ko;q=0.9',
  'Referer': 'https://weather.naver.com/'
};
const NAVER_WIND_KO = { N: '북', NE: '북동', E: '동', SE: '남동', S: '남', SW: '남서', W: '서', NW: '북서' };

async function fetchNaverText(url, accept, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { ...NAVER_WEATHER_HEADERS, Accept: accept }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function resolveNaverRegion(location) {
  const key = String(location || '').replace(/\s+/g, ' ').trim();
  if (!key) return null;
  const cached = naverRegionCache.get(key);
  if (cached && (Date.now() - cached.at) < NAVER_WEATHER_TTL_MS) return cached.value;
  try {
    const raw = await fetchNaverText(
      `https://weather.naver.com/search/api/searchRegion?keyword=${encodeURIComponent(key)}`,
      'application/json',
      2500
    );
    const data = JSON.parse(raw);
    const list = (Array.isArray(data && data.keywordSearchResultList) ? data.keywordSearchResultList : [])
      .filter(r => r && r.regionCode && (!r.regionType || r.regionType === 'DM'));
    if (list.length === 0) {
      // 해외 지역이거나 매칭 실패 — Open-Meteo 폴백에 맡긴다
      naverRegionCache.set(key, { at: Date.now(), value: null });
      return null;
    }
    const qTokens = key.split(' ').filter(Boolean);
    let best = list[0];
    let bestScore = -1;
    for (const r of list) {
      const hay = `${r.lareaName || ''} ${r.mareaName || ''} ${r.sareaName || ''} ${r.regionName || ''}`;
      let score = 0;
      for (const t of qTokens) if (hay.includes(t)) score++;
      if (r.sareaName && qTokens.includes(r.sareaName)) score += 2;
      if (score > bestScore) { bestScore = score; best = r; }
    }
    const regionName = `${best.lareaName || ''} ${best.regionName || ''}`.trim() || key;
    const value = { regionCode: best.regionCode, regionName };
    naverRegionCache.set(key, { at: Date.now(), value });
    return value;
  } catch {
    return null;
  }
}

// 페이지에 심어 둔 `var blockApiResult = {...};` JSON을 마커 뒤부터 중괄호 짝을 맞춰 잘라낸다
function extractEmbeddedJsonObject(text, marker) {
  const idx = String(text || '').indexOf(marker);
  if (idx < 0) return null;
  let i = idx + marker.length;
  while (i < text.length && text[i] !== '{') i++;
  if (i >= text.length) return null;
  const start = i;
  let depth = 0;
  let inStr = false;
  let escaped = false;
  for (; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') { inStr = true; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        try { return JSON.parse(text.slice(start, i + 1)); } catch { return null; }
      }
    }
  }
  return null;
}

async function fetchNaverWeather(regionCode) {
  const cached = naverWeatherCache.get(regionCode);
  if (cached && (Date.now() - cached.at) < NAVER_WEATHER_TTL_MS) return cached.value;
  const html = await fetchNaverText(
    `https://weather.naver.com/today/${encodeURIComponent(regionCode)}`,
    'text/html,application/xhtml+xml',
    4000
  );
  const parsed = extractEmbeddedJsonObject(html, 'var blockApiResult =');
  const choice = parsed && parsed.results && parsed.results.choiceResult;
  if (!choice) return null;
  const nowBlock = choice['nowSynthesisFcast~~1'] || {};
  const now = nowBlock.nowFcast;
  if (!now || typeof now.tmpr !== 'number' || !Number.isFinite(now.tmpr)) return null;
  const weekly = (choice['weeklyFcast~~1'] && choice['weeklyFcast~~1'].domesticWeeklyFcastList) || nowBlock.weeklyFcastList || [];
  const hourly = (choice['hourlyFcast~~1'] && choice['hourlyFcast~~1'].domesticHourlyFcastList) || [];
  const value = { now, weekly, hourly, air: nowBlock.airFcast || null };
  naverWeatherCache.set(regionCode, { at: Date.now(), value });
  return value;
}

function fmtNaverStamp(ymdt) {
  const s = String(ymdt || '').replace(/[^0-9]/g, '');
  if (s.length >= 12) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)} ${s.slice(8, 10)}:${s.slice(10, 12)}`;
  if (s.length >= 8) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
  return '';
}

function fmtTempC(v) {
  return (typeof v === 'number' && Number.isFinite(v)) ? `${v}°C` : '-';
}

function getKstNowCompact() {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    const map = {};
    for (const p of parts) if (p && p.type !== 'literal') map[p.type] = p.value;
    if (map.year && map.month && map.day && map.hour) {
      return { ymd: `${map.year}${map.month}${map.day}`, hour: map.hour };
    }
  } catch {}
  return { ymd: '', hour: '' };
}

async function buildNaverWeatherContext(location) {
  const region = await resolveNaverRegion(location);
  if (!region) return null;
  const w = await fetchNaverWeather(region.regionCode);
  if (!w) return null;
  const { now, weekly, hourly, air } = w;
  const lines = [];
  const areaName = [now.lareaNm, now.mareaNm, now.sareaNm].filter(Boolean).join(' ') || region.regionName;
  lines.push(`[실시간 날씨 데이터 (네이버 날씨 · 기상청 KMA 실측/예보)]`);
  lines.push(`- 질문에서 찾은 지역: ${location} (네이버 날씨 지역: ${areaName})`);
  const stamp = fmtNaverStamp(now.lastUdtYmdt);
  const windDir = NAVER_WIND_KO[now.windDrctn] || now.windDrctn || '-';
  const windSpd = (typeof now.windSpd === 'number' && Number.isFinite(now.windSpd)) ? ` ${now.windSpd} km/h` : '';
  lines.push(`- 현재${stamp ? `(${stamp} KST 기준)` : ''}: 기온 ${fmtTempC(now.tmpr)}, 체감 ${fmtTempC(now.stmpr)}, 하늘: ${now.wetrTxt || '-'}, 습도 ${(typeof now.humd === 'number' && Number.isFinite(now.humd)) ? `${now.humd}%` : '-'}, 바람: ${windDir}${windSpd}, 1시간 강수량: ${now.oneHourRainAmt != null ? `${now.oneHourRainAmt} mm` : '-'}`);
  for (let i = 0; i < Math.min(3, weekly.length); i++) {
    const d = weekly[i];
    const dayLabel = i === 0 ? '오늘' : i === 1 ? '내일' : '모레';
    const dateStr = fmtNaverStamp(d.aplYmd);
    const wd = d.dayString || (dateStr ? weekdayKoFromDate(dateStr) : '');
    const dateLabel = dateStr ? `${dateStr}${wd ? `, ${wd}` : ''}` : (wd || '');
    const amProb = (typeof d.amRainProb === 'number') ? `강수확률 ${d.amRainProb}%` : '강수확률 -';
    const pmProb = (typeof d.pmRainProb === 'number') ? `강수확률 ${d.pmRainProb}%` : '강수확률 -';
    lines.push(`- ${dayLabel}${dateLabel ? `(${dateLabel})` : ''}: 최저 ${fmtTempC(d.minTmpr)} / 최고 ${fmtTempC(d.maxTmpr)}, 오전 ${d.amWetrTxt || '-'}(${amProb}), 오후 ${d.pmWetrTxt || '-'}(${pmProb})`);
  }
  const kstNow = getKstNowCompact();
  const upcoming = kstNow.ymd
    ? hourly.filter(h => {
      const key = `${h.aplYmd}${String(h.aplTm || '').padStart(2, '0')}`;
      return key >= `${kstNow.ymd}${kstNow.hour}`;
    }).slice(0, 8)
    : hourly.slice(0, 8);
  if (upcoming.length) {
    const hourlyText = upcoming.map(h => {
      const prob = (h.rainProb && h.rainProb !== '-' && h.rainProb !== 0) ? ` 강수 ${h.rainProb}%` : '';
      return `${String(h.aplTm || '').padStart(2, '0')}시 ${h.wetrTxt || '-'} ${fmtTempC(h.tmpr)}(체감 ${fmtTempC(h.stmpr)})${prob}`;
    }).join(' → ');
    lines.push(`- 시간별 예보: ${hourlyText}`);
  }
  if (air && (typeof air.stationPM10 === 'number' || typeof air.stationPM25 === 'number')) {
    const airParts = [];
    if (typeof air.stationPM10 === 'number') airParts.push(`미세먼지(PM10) ${air.stationPM10}㎍/㎥ ${air.stationPM10Legend1 || ''}`.trim());
    if (typeof air.stationPM25 === 'number') airParts.push(`초미세먼지(PM2.5) ${air.stationPM25}㎍/㎥ ${air.stationPM25Legend1 || ''}`.trim());
    if (typeof air.stationO3 === 'number') airParts.push(`오존 ${air.stationO3}ppm ${air.stationO3Legend1 || ''}`.trim());
    lines.push(`- 대기질(${air.stationName || '측정소'}${air.aplTm ? `, ${air.aplTm}시 기준` : ''}): ${airParts.join(', ')}`);
  }
  return lines.join('\n');
}

async function buildWeatherContext(message) {
  const msg = String(message || '');
  if (!WEATHER_INTENT_RE.test(msg)) return '';
  const location = extractWeatherLocation(msg);
  if (!location) return '';

  // 1순위: 네이버 날씨 (기상청 KMA 실측·예보) — 한국 지역은 이 소스로 바로 답한다
  try {
    const naverContext = await buildNaverWeatherContext(location);
    if (naverContext) return naverContext;
  } catch {
    // 네이버 조회 실패 시 아래 Open-Meteo 폴백으로 넘어간다
  }

  // 2순위(폴백): Nominatim 지오코딩 + Open-Meteo (기상청 모델 → 기본 모델)
  try {
    const geo = await geocodePlace(location);
    if (!geo) return '';
    const forecast = await fetchForecastData(geo.lat, geo.lon);
    if (!forecast || !forecast.data) return '';
    const data = forecast.data;
    const cur = data && data.current;
    const daily = data && data.daily;
    if (!cur) return '';
    const lines = [];
    lines.push(`[실시간 날씨 데이터 (${forecast.sourceLabel} · Open-Meteo 실측 조회)]`);
    lines.push(`- 질문에서 찾은 지역: ${location} (좌표 기준: ${String(geo.displayName).slice(0, 90)})`);
    lines.push(`- 현재(${cur.time} KST): 기온 ${fmtNumOrDash(cur.temperature_2m, '°C')}, 체감 ${fmtNumOrDash(cur.apparent_temperature, '°C')}, 습도 ${fmtNumOrDash(cur.relative_humidity_2m, '%')}, 바람 ${fmtNumOrDash(cur.wind_speed_10m, ' km/h')}, 강수량 ${fmtNumOrDash(cur.precipitation, ' mm')}, 하늘: ${cur.weather_code != null ? describeWmo(cur.weather_code) : '-'}`);
    if (daily && Array.isArray(daily.time)) {
      for (let i = 0; i < Math.min(2, daily.time.length); i++) {
        const dayLabel = i === 0 ? '오늘' : '내일';
        const wd = weekdayKoFromDate(daily.time[i]);
        const dateLabel = wd ? `${daily.time[i]}, ${wd}` : `${daily.time[i]}`;
        const prob = daily.precipitation_probability_max?.[i];
        const sky = daily.weather_code?.[i] != null ? describeWmo(daily.weather_code[i]) : '-';
        const probTxt = (typeof prob === 'number' && Number.isFinite(prob)) ? `, 최대 강수확률 ${prob}%` : '';
        lines.push(`- ${dayLabel}(${dateLabel}): 최저 ${fmtNumOrDash(daily.temperature_2m_min?.[i], '°C')} / 최고 ${fmtNumOrDash(daily.temperature_2m_max?.[i], '°C')}, ${sky}${probTxt}`);
      }
    }
    return lines.join('\n');
  } catch {
    return '';
  }
}

// ---------- 실시간 환율 데이터 (무료 open.er-api.com · 3.5초 타임아웃 · 10분 캐시) ----------
const EXCHANGE_INTENT_RE = /(환율|환전|달러|엔화|유로|위안|원화|달러당|엔당|usd|jpy|eur|cny|krw|exchange\s*rate)/i;
const EXCHANGE_CACHE_TTL_MS = 10 * 60 * 1000;
let exchangeRateCache = { at: 0, value: null };

async function fetchExchangeRates() {
  if (exchangeRateCache.value && (Date.now() - exchangeRateCache.at) < EXCHANGE_CACHE_TTL_MS) {
    return exchangeRateCache.value;
  }
  const data = await fetchJsonWithTimeout('https://open.er-api.com/v6/latest/USD', {}, 3500);
  if (!data || data.result !== 'success' || !data.rates) throw new Error('exchange rate fetch failed');
  exchangeRateCache = { at: Date.now(), value: data };
  return data;
}

function formatRate(num) {
  if (typeof num !== 'number' || !Number.isFinite(num)) return '-';
  return num.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function buildExchangeContext(message) {
  const msg = String(message || '');
  if (!EXCHANGE_INTENT_RE.test(msg)) return '';
  try {
    const data = await fetchExchangeRates();
    const r = data.rates || {};
    const krw = Number(r.KRW);
    if (!Number.isFinite(krw) || krw <= 0) return '';
    const jpy = Number(r.JPY);
    const eur = Number(r.EUR);
    const cny = Number(r.CNY);
    const lines = [];
    lines.push(`[실시간 환율 데이터 (open.er-api.com 실측 조회)]`);
    lines.push(`- 조회 시각: ${getKstDateInfo().text} KST`);
    if (data.time_last_update_utc) lines.push(`- 기준 환율 고시 시각: ${data.time_last_update_utc} (UTC)`);
    lines.push(`- 1 USD(미국 달러) = ${formatRate(krw)} KRW`);
    if (Number.isFinite(jpy) && jpy > 0) lines.push(`- 100 JPY(일본 엔) = ${formatRate((krw / jpy) * 100)} KRW (1 JPY = ${formatRate(krw / jpy)} KRW)`);
    if (Number.isFinite(eur) && eur > 0) lines.push(`- 1 EUR(유로) = ${formatRate(krw / eur)} KRW`);
    if (Number.isFinite(cny) && cny > 0) lines.push(`- 1 CNY(중국 위안) = ${formatRate(krw / cny)} KRW`);
    lines.push(`- 출처: ${data.provider || 'ExchangeRate-API'} (기준 통화 ${data.base_code || 'USD'})`);
    return lines.join('\n');
  } catch {
    return '';
  }
}

// ---------- 실시간 뉴스 검색 (Google News Korea RSS · 3.5초 타임아웃 · 5분 캐시) ----------
const NEWS_INTENT_RE = /(뉴스|속보|이슈|사건|화제|트렌드|시사|정치|경제|증시|주가|스포츠|연예|헤드라인|인기\s*검색어|(?:요즘|최근|실시간)\s*(?:뉴스|이슈|속보|소식|상황|분위기|트렌드|어때|무슨|뭐가|뭐|근황|정리|알려)|무슨\s*일|근황)/i;
const NEWS_GENERIC_RE = /(주요\s*뉴스|오늘\s*(?:의\s*)?뉴스|실시간\s*뉴스|최신\s*뉴스|헤드라인|주요\s*이슈|오늘\s*이슈|무슨\s*일|근황|top\s*headlines)/i;
const NEWS_STOPWORDS = new Set([
  '오늘', '지금', '현재', '요즘', '최근', '실시간', '주요', '뉴스', '속보', '이슈', '사건', '화제', '트렌드', '시사',
  '알려줘', '알려', '알려주세요', '주세요', '해줘', '줘', '검색', '검색해줘', '보여줘', '어때', '어때요', '궁금해', '궁금',
  '무슨', '뭐', '뭐가', '뭔가', '어떤', '있는지', '있어', '정리', '정리해줘', '최신', '관련', '소식', '내용', '헤드라인',
  '그리고', '이랑', '랑', '좀', '한번', '대해', '관해', '알고싶어', '말해줘', '오늘의', '지금의', '대한', '대충', '간단히', '요약'
]);
const NEWS_CACHE_TTL_MS = 5 * 60 * 1000;
const newsRssCache = new Map();

async function fetchTextWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept': 'application/rss+xml,application/xml,text/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'ko-KR,ko;q=0.9'
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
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

function parseGoogleNewsRss(xml, limit = 8) {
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

function formatPubDateKst(pubDate) {
  try {
    const d = new Date(pubDate);
    if (isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
    }).format(d);
  } catch {
    return '';
  }
}

function extractNewsSearchQuery(message) {
  const msg = String(message || '').trim();
  if (!msg || NEWS_GENERIC_RE.test(msg)) return '';
  const tokens = msg
    .split(/[\s,?!.~·/'"()\[\]{}]+/)
    .map(t => t.replace(/[^가-힣A-Za-z0-9]/g, '').replace(/(은|는|이|가|을|를|의|에|에서|이랑|랑|과|와|도|만|으로|로)$/, ''))
    .filter(t => t.length >= 2 && !NEWS_STOPWORDS.has(t));
  return Array.from(new Set(tokens)).slice(0, 4).join(' ');
}

async function fetchGoogleNewsRss(query) {
  const url = query
    ? `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=ko&gl=KR&ceid=KR:ko`
    : 'https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko';
  const cached = newsRssCache.get(url);
  if (cached && (Date.now() - cached.at) < NEWS_CACHE_TTL_MS) return cached.value;
  const xml = await fetchTextWithTimeout(url, 3500);
  const items = parseGoogleNewsRss(xml, 8);
  if (items.length > 0) newsRssCache.set(url, { at: Date.now(), value: items });
  return items;
}

async function buildNewsContext(message) {
  const msg = String(message || '');
  if (!NEWS_INTENT_RE.test(msg)) return '';
  try {
    const query = extractNewsSearchQuery(msg);
    const items = await fetchGoogleNewsRss(query);
    if (!items.length) return '';
    const lines = [];
    lines.push(`[실시간 뉴스 검색 결과 (Google News RSS 실측 조회${query ? ` · 검색어: ${query}` : ' · 오늘의 주요 헤드라인'})]`);
    lines.push(`- 조회 시각: ${getKstDateInfo().text} KST`);
    items.slice(0, 6).forEach((it, i) => {
      const title = cleanNewsTitle(it.title, it.source);
      const src = it.source || '출처 미상';
      const when = formatPubDateKst(it.pubDate);
      lines.push(`${i + 1}. ${title} (${src}${when ? `, ${when}` : ''})`);
    });
    return lines.join('\n');
  } catch {
    return '';
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = parseRequestBody(req.body);
  const {
    catId = 'mochi',
    message = '',
    catName = '모찌',
    catPersonality = '다정한 요리사',
    catTag = '따뜻한 수셰프',
    nickname = '주인님',
    history = []
  } = body;

  const trimmed = String(message || '').trim();
  if (!trimmed) {
    return res.status(400).json({ error: '메시지가 비어 있어요.' });
  }

  const safeNick = String(nickname || '주인님').trim().slice(0, 20) || '주인님';
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(200).json({
      reply: buildFallbackReply(catId, safeNick),
      mode: 'fallback',
      reason: 'NO_GEMINI_API_KEY'
    });
  }

  const persona = CAT_PERSONAS[catId] || CAT_PERSONAS.mochi;
  const kstInfo = getKstDateInfo();
  const kstNowStr = kstInfo.text;
  // 날씨·환율·뉴스 실시간 데이터를 병렬로 조회 (각각 타임아웃·실패 시 빈 값 처리)
  const [weatherContext, exchangeContext, newsContext] = await Promise.all([
    buildWeatherContext(trimmed),
    buildExchangeContext(trimmed),
    buildNewsContext(trimmed)
  ]);
  const todayLabel = kstInfo.isoDate && kstInfo.weekday ? `${kstInfo.isoDate}(${kstInfo.weekday})` : '';
  const promptLines = [
    `현재 한국 시각(KST): ${kstNowStr}.${todayLabel ? ` 오늘은 ${todayLabel}이야.` : ''} 오늘 날짜와 요일은 반드시 이 시각을 기준으로 그대로 답해. 다른 날짜나 다른 요일로 바꿔 말하지 마.`,
    `너는 똑똑하고 유능한 만능 AI 비서이자 힐링 게임 속 고양이 '${String(catName || '모찌').slice(0, 24)}'이야.`,
    `캐릭터 특징: ${String(catTag || '').slice(0, 40)}, 성격: ${String(catPersonality || '').slice(0, 40)}.`,
    `말투: ${persona.style}`,
    `사용자를 '${safeNick}'이라고 부르며 자연스러운 한국어 조사를 써(절대 '이(가)' 같은 표기 금지).`
  ];
  if (weatherContext) {
    promptLines.push('', weatherContext, `위 [실시간 날씨 데이터]는 방금 조회한 실제 수치야. 날씨 질문에는 이 수치를 최우선 근거로 사용하고, 여기에 없는 기온·날짜·수치는 절대 지어내지 마. 답에는 '실시간 날씨 조회 기준'이라고 짧게 밝혀줘.`);
  }
  if (exchangeContext) {
    promptLines.push('', exchangeContext, `위 [실시간 환율 데이터]는 방금 조회한 실제 환율이야. 환율·환전·달러/엔화/유로/위안 질문에는 이 수치를 최우선 근거로 사용하고, 여기에 없는 수치는 절대 지어내지 마. 답에는 '실시간 환율 조회 기준'이라고 짧게 밝혀줘.`);
  }
  if (newsContext) {
    promptLines.push('', newsContext, `위 [실시간 뉴스 검색 결과]는 방금 조회한 Google News 실제 헤드라인이야. 뉴스·시사·실시간 이슈 질문에는 이 목록에 있는 내용만 근거로 정리하고, 목록에 없는 사건·인물·수치·날짜는 절대 지어내지 마. 답에는 '실시간 뉴스 검색 기준'이라고 짧게 밝혀줘.`);
  }
  promptLines.push(
    `[답변 원칙]`,
    `1. 일상 수다, 고민 상담, 감정 토로에는 진심으로 공감하고 위로해 줘 (2~4문장).`,
    `2. 정보 질문, 추천(음식·브랜드·여행·책 등), 레시피, 번역, 글쓰기, 업무/학습 질문에는 캐릭터 흉내 때문에 내용을 얼버무리지 말고, 제미나이 AI처럼 정확하고 실용적으로 충분히 답해줘.`,
    `3. 여러 항목을 설명하거나 추천할 때는 줄바꿈과 번호(1. 2. 3.) 또는 불릿(-)을 사용해 모바일에서도 읽기 편하게 정리해 줘. 중요한 단어는 **강조**해도 좋아.`,
    `4. 고양이 말투(~옹, ~냥)는 문단 끝이나 인사말에 자연스럽게 섞되, 전문 정보나 번역문 자체는 정확하게 전달해.`,
    `5. [실시간 정보·날짜 원칙] 오늘 날짜·요일·현재 시각은 맨 위의 '현재 한국 시각(KST)'만을 기준으로 삼아. 날씨 질문에는 위에 제공된 [실시간 날씨 데이터]가 있으면 반드시 그 수치를 그대로 근거로 답하고, 없으면 Google 검색 그라운딩 결과만 근거로 답해. 환율 질문에는 [실시간 환율 데이터]가 있으면 그 수치를 우선 근거로 답하고, 뉴스·시사 질문에는 [실시간 뉴스 검색 결과]가 있으면 그 헤드라인만 근거로 답해. 미세먼지, 뉴스, 주가·환율·시세, 영업시간, 행사·스포츠 결과처럼 실시간이거나 최신 정보가 필요한 질문에는 위에 제공된 실시간 데이터나 Google 검색 그라운딩 결과를 반드시 확인하고 그 결과에 나온 내용만 근거로 답해. 검색 결과나 제공된 데이터에서 확인되지 않은 온도·수치·날짜·요일·사실은 절대 지어내지 말고, 확인하지 못했으면 솔직하게 '실시간 정보를 확인하지 못했다'고 말해줘.`
  );
  const systemPrompt = promptLines.join('\n');

  const contents = buildSanitizedContents(history, trimmed);

  // API 키에서 현재 사용 가능한 무료 최신 모델들을 실시간 조회(10분 캐시)하여 최신순으로 시도
  const discovered = await discoverLatestFreeModels(apiKey);
  const candidates = [];
  if (cachedWorkingModel && discovered.includes(cachedWorkingModel)) {
    candidates.push(cachedWorkingModel);
  }
  for (const m of discovered) {
    if (!candidates.includes(m)) candidates.push(m);
  }
  // 만약 ListModels 네트워크 호출만 일시 실패했을 경우 최신 공식 별칭('gemini-flash-latest') 사용
  if (!candidates.includes('gemini-flash-latest')) {
    candidates.push('gemini-flash-latest');
  }

  const errors = [];
  for (const model of candidates) {
    try {
      const { reply, usage } = await callGemini(apiKey, model, systemPrompt, contents);
      cachedWorkingModel = model;
      return res.status(200).json({ reply, mode: 'ai', model, usage });
    } catch (err) {
      errors.push(`${model}: ${err.message || String(err)}`);
      if (cachedWorkingModel === model) cachedWorkingModel = null;
    }
  }

  // 캐시된 모델이 만료·할당량 초과된 경우 강제 재탐색 1회
  const refreshed = await discoverLatestFreeModels(apiKey, true);
  for (const model of refreshed) {
    if (candidates.includes(model)) continue;
    candidates.push(model);
    try {
      const { reply, usage } = await callGemini(apiKey, model, systemPrompt, contents);
      cachedWorkingModel = model;
      return res.status(200).json({ reply, mode: 'ai', model, usage });
    } catch (err) {
      errors.push(`${model}: ${err.message || String(err)}`);
    }
  }

  return res.status(200).json({
    reply: buildFallbackReply(catId, safeNick),
    mode: 'fallback',
    candidates,
    reason: errors.join(' | ')
  });
};
