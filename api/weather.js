// Vercel Serverless Function: 우측 하단 날짜·시간 위젯용 "오늘의 날씨 (오전/오후)"
// - 1순위: 네이버 날씨 (기상청 KMA 실측·예보) — api/cat-chat.js와 같은 스크래핑 방식
//   기본 지역: 경기도 부천시 소사구 범박동 (02194103)
// - 오전/오후 하늘은 domesticWeeklyFcastList[오늘]의 amWetrTxt / pmWetrTxt,
//   오전/오후 기온은 오늘 시간별 예보의 09시 / 15시 tmpr (없으면 최저/최고 기온으로 폴백)
// - 2순위(폴백): Open-Meteo (같은 좌표, 오늘 09시/15시)
// - 20분 메모리 캐시 (15~30분 범위)

const DEFAULT_REGION_CODE = '02194103';
const DEFAULT_LOCATION = '경기도 부천시 소사구 범박동';
const DEFAULT_LAT = 37.4819;
const DEFAULT_LON = 126.7861;

const CACHE_TTL_MS = 20 * 60 * 1000;
const FETCH_TIMEOUT_MS = 4000;

const NAVER_WEATHER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'ko-KR,ko;q=0.9',
  'Referer': 'https://weather.naver.com/'
};

let weatherCache = { key: '', at: 0, payload: null };

function round1(v) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : null;
}

function toInt(v) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null;
}

function numOrNull(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

// KST 기준 현재 연·월·일·시간
function getKstParts(now = new Date()) {
  const k = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const year = k.getUTCFullYear();
  const month = k.getUTCMonth() + 1;
  const day = k.getUTCDate();
  return {
    ymd: `${year}${pad2(month)}${pad2(day)}`,
    dateKey: `${year}-${pad2(month)}-${pad2(day)}`,
    weekday: ['일', '월', '화', '수', '목', '금', '토'][k.getUTCDay()],
    hour: k.getUTCHours(),
    minute: k.getUTCMinutes()
  };
}

function fmtDotYmd(ymd) {
  const s = String(ymd || '').replace(/[^0-9]/g, '');
  if (s.length < 8) return '';
  return `${s.slice(0, 4)}.${s.slice(4, 6)}.${s.slice(6, 8)}`;
}

function weekdayKoFromYmd(ymd) {
  const s = String(ymd || '').replace(/[^0-9]/g, '');
  if (s.length < 8) return '';
  const d = new Date(Date.UTC(Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, Number(s.slice(6, 8))));
  return ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()];
}

// 하늘 텍스트 → 날씨 이모지
function weatherIcon(sky, code) {
  const t = String(sky || '').replace(/\s+/g, '');
  const c = String(code == null ? '' : code);
  if (/뇌우|번개/.test(t)) return '⛈️';
  if (/소나기/.test(t)) return /눈/.test(t) ? '🌨️' : '🌦️';
  if (/진눈깨비/.test(t)) return '🌨️';
  if (/눈/.test(t)) return '❄️';
  if (/비/.test(t)) return /약한/.test(t) ? '🌦️' : '🌧️';
  if (/안개/.test(t)) return '🌫️';
  if (/황사|먼지/.test(t)) return '😷';
  if (/맑음/.test(t)) return '☀️';
  if (/구름조금|구름많음|구름/.test(t)) return t.includes('조금') ? '🌤️' : '⛅';
  if (/흐림/.test(t)) return '☁️';
  // 텍스트가 비어 있을 때 기상청/네이버 코드 폴백 (1 맑음 · 2 구름조금 · 3 구름많음 · 4 흐림 · 5~7 비·눈)
  if (c === '1') return '☀️';
  if (c === '2') return '🌤️';
  if (c === '3') return '⛅';
  if (c === '4') return '☁️';
  return '⛅';
}

async function fetchText(url, accept, timeoutMs = FETCH_TIMEOUT_MS) {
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

async function fetchJson(url, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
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

async function resolveNaverRegion(location) {
  const key = String(location || '').replace(/\s+/g, ' ').trim();
  if (!key) return null;
  try {
    const raw = await fetchText(
      `https://weather.naver.com/search/api/searchRegion?keyword=${encodeURIComponent(key)}`,
      'application/json',
      2500
    );
    const data = JSON.parse(raw);
    const list = (Array.isArray(data && data.keywordSearchResultList) ? data.keywordSearchResultList : [])
      .filter(r => r && r.regionCode && (!r.regionType || r.regionType === 'DM'));
    if (list.length === 0) return null;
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
    const regionName = [best.lareaName, best.mareaName, best.sareaName].filter(Boolean).join(' ') || `${best.lareaName || ''} ${best.regionName || ''}`.trim() || key;
    return { regionCode: best.regionCode, regionName };
  } catch {
    return null;
  }
}

async function fetchNaverWeather(regionCode) {
  const html = await fetchText(
    `https://weather.naver.com/today/${encodeURIComponent(regionCode)}`,
    'text/html,application/xhtml+xml',
    FETCH_TIMEOUT_MS
  );
  const parsed = extractEmbeddedJsonObject(html, 'var blockApiResult =');
  const choice = parsed && parsed.results && parsed.results.choiceResult;
  if (!choice) return null;
  const nowBlock = choice['nowSynthesisFcast~~1'] || {};
  const now = nowBlock.nowFcast;
  if (!now || typeof now.tmpr !== 'number' || !Number.isFinite(now.tmpr)) return null;
  const weekly = (choice['weeklyFcast~~1'] && choice['weeklyFcast~~1'].domesticWeeklyFcastList) || nowBlock.weeklyFcastList || [];
  const hourly = (choice['hourlyFcast~~1'] && choice['hourlyFcast~~1'].domesticHourlyFcastList) || [];
  return { now, weekly, hourly };
}

// 오늘 시간별 예보에서 target시(오전 9시 / 오후 3시)에 가장 가까운 기온을 고른다
function pickHourTemp(todayHourly, target, minH, maxH) {
  const candidates = todayHourly
    .map(h => ({ hour: Number(String(h.aplTm || '').padStart(2, '0')), temp: numOrNull(h.tmpr) }))
    .filter(x => Number.isFinite(x.hour) && x.temp != null);
  if (candidates.length === 0) return null;
  const exact = candidates.find(x => x.hour === target);
  if (exact) return exact.temp;
  const inRange = candidates.filter(x => x.hour >= minH && x.hour <= maxH);
  const pool = inRange.length ? inRange : candidates;
  pool.sort((a, b) => Math.abs(a.hour - target) - Math.abs(b.hour - target));
  return pool[0].temp;
}

async function buildNaverPayload(regionCode, fallbackLocation) {
  const w = await fetchNaverWeather(regionCode);
  if (!w || !w.now || !Array.isArray(w.weekly) || w.weekly.length === 0) return null;
  const { now, weekly, hourly } = w;
  const kst = getKstParts();
  const day = weekly.find(d => String(d.aplYmd) === kst.ymd) || weekly[0];
  const ymd = String(day.aplYmd || kst.ymd).replace(/[^0-9]/g, '');
  const todayHourly = (Array.isArray(hourly) ? hourly : []).filter(h => String(h.aplYmd) === ymd);

  const lowTemp = toInt(numOrNull(day.minTmpr));
  const highTemp = toInt(numOrNull(day.maxTmpr));
  const amHourTemp = pickHourTemp(todayHourly, 9, 6, 11);
  const pmHourTemp = pickHourTemp(todayHourly, 15, 12, 20);
  const amTemp = toInt(amHourTemp != null ? amHourTemp : numOrNull(day.minTmpr));
  const pmTemp = toInt(pmHourTemp != null ? pmHourTemp : numOrNull(day.maxTmpr));

  const amSky = String(day.amWetrTxt || '').trim();
  const pmSky = String(day.pmWetrTxt || '').trim();
  const amProb = numOrNull(day.amRainProb);
  const pmProb = numOrNull(day.pmRainProb);

  const location = [now.lareaNm, now.mareaNm, now.sareaNm].filter(Boolean).join(' ') || fallbackLocation || DEFAULT_LOCATION;
  const wd = day.dayString || weekdayKoFromYmd(ymd);
  const dateStr = `${fmtDotYmd(ymd)}${wd ? ` (${wd})` : ''}`;

  return {
    dateKey: kst.dateKey,
    dateStr,
    am: { sky: amSky || '-', icon: weatherIcon(amSky, day.amWetrCd), temp: amTemp, rainProb: amProb },
    pm: { sky: pmSky || '-', icon: weatherIcon(pmSky, day.pmWetrCd), temp: pmTemp, rainProb: pmProb },
    currentTemp: round1(now.tmpr),
    currentSky: now.wetrTxt || '',
    lowTemp,
    highTemp,
    location,
    source: 'naver-kma'
  };
}

// Open-Meteo 폴백 (네이버 날씨가 실패했을 때만)
function describeWmo(code) {
  const c = Number(code);
  if (c === 0) return { sky: '맑음', icon: '☀️' };
  if (c === 1) return { sky: '대체로 맑음', icon: '🌤️' };
  if (c === 2) return { sky: '구름조금', icon: '⛅' };
  if (c === 3) return { sky: '흐림', icon: '☁️' };
  if (c === 45 || c === 48) return { sky: '안개', icon: '🌫️' };
  if ([51, 53, 55].includes(c)) return { sky: '이슬비', icon: '🌦️' };
  if ([56, 57, 66, 67].includes(c)) return { sky: '어는 비', icon: '🌧️' };
  if (c === 61) return { sky: '약한 비', icon: '🌦️' };
  if ([63, 65].includes(c)) return { sky: '비', icon: '🌧️' };
  if ([71, 77].includes(c)) return { sky: '약한 눈', icon: '🌨️' };
  if ([73, 75].includes(c)) return { sky: '눈', icon: '❄️' };
  if ([80, 81].includes(c)) return { sky: '소나기', icon: '🌦️' };
  if (c === 82) return { sky: '강한 소나기', icon: '⛈️' };
  if ([85, 86].includes(c)) return { sky: '소나기 눈', icon: '🌨️' };
  if ([95, 96, 99].includes(c)) return { sky: '뇌우', icon: '⛈️' };
  return { sky: '구름많음', icon: '⛅' };
}

async function buildOpenMeteoPayload() {
  const params = new URLSearchParams({
    latitude: String(DEFAULT_LAT),
    longitude: String(DEFAULT_LON),
    current: 'temperature_2m,weather_code',
    hourly: 'temperature_2m,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    timezone: 'Asia/Seoul',
    forecast_days: '1'
  });
  const data = await fetchJson(`https://api.open-meteo.com/v1/forecast?${params}`, FETCH_TIMEOUT_MS);
  const cur = data && data.current;
  if (!cur || typeof cur.temperature_2m !== 'number') return null;
  const kst = getKstParts();
  const times = (data.hourly && Array.isArray(data.hourly.time)) ? data.hourly.time : [];
  const temps = (data.hourly && Array.isArray(data.hourly.temperature_2m)) ? data.hourly.temperature_2m : [];
  const codes = (data.hourly && Array.isArray(data.hourly.weather_code)) ? data.hourly.weather_code : [];
  const atHour = (h) => {
    const key = `${kst.dateKey}T${pad2(h)}:00`;
    const idx = times.indexOf(key);
    if (idx < 0) return null;
    return { temp: numOrNull(temps[idx]), code: codes[idx] };
  };
  const amH = atHour(9);
  const pmH = atHour(15);
  const dmax = numOrNull(data.daily && data.daily.temperature_2m_max && data.daily.temperature_2m_max[0]);
  const dmin = numOrNull(data.daily && data.daily.temperature_2m_min && data.daily.temperature_2m_min[0]);
  const dayCode = (data.daily && data.daily.weather_code && data.daily.weather_code[0] != null) ? data.daily.weather_code[0] : cur.weather_code;
  const amDesc = describeWmo(amH && amH.code != null ? amH.code : dayCode);
  const pmDesc = describeWmo(pmH && pmH.code != null ? pmH.code : dayCode);
  const curDesc = describeWmo(cur.weather_code);
  return {
    dateKey: kst.dateKey,
    dateStr: `${fmtDotYmd(kst.ymd)} (${kst.weekday})`,
    am: { sky: amDesc.sky, icon: amDesc.icon, temp: toInt(amH && amH.temp != null ? amH.temp : dmin), rainProb: null },
    pm: { sky: pmDesc.sky, icon: pmDesc.icon, temp: toInt(pmH && pmH.temp != null ? pmH.temp : dmax), rainProb: null },
    currentTemp: round1(cur.temperature_2m),
    currentSky: curDesc.sky,
    lowTemp: toInt(dmin),
    highTemp: toInt(dmax),
    location: DEFAULT_LOCATION,
    source: 'open-meteo'
  };
}

module.exports = async function handler(req, res) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const reqLocation = String((req.query && req.query.location) || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const cacheKey = reqLocation || DEFAULT_REGION_CODE;
  const now = Date.now();
  if (weatherCache.payload && weatherCache.key === cacheKey && (now - weatherCache.at) < CACHE_TTL_MS) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(weatherCache.payload);
  }

  let payload = null;
  try {
    const region = reqLocation ? await resolveNaverRegion(reqLocation) : { regionCode: DEFAULT_REGION_CODE, regionName: DEFAULT_LOCATION };
    if (region && region.regionCode) {
      try {
        payload = await buildNaverPayload(region.regionCode, region.regionName);
      } catch {
        // 네이버 날씨 실패 시 아래 Open-Meteo 폴백
      }
    }
  } catch {
    // 지역 검색 실패 시 아래 Open-Meteo 폴백
  }

  if (!payload) {
    try {
      payload = await buildOpenMeteoPayload();
    } catch {
      // 둘 다 실패하면 503
    }
  }

  res.setHeader('Cache-Control', 'no-store');
  if (!payload) return res.status(503).json({ error: 'weather_unavailable' });

  payload.updatedAt = new Date().toISOString();
  weatherCache = { key: cacheKey, at: Date.now(), payload };
  return res.status(200).json(payload);
};
