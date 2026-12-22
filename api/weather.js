// Vercel Serverless Function: 하단 메뉴 독 날짜·시간 위젯용 "현재 날씨" (v61 — 현재 기온·현재 기상상태 아이콘 하나만 사용)
// - 1순위: 네이버 날씨 (기상청 KMA 실측) — api/cat-chat.js와 같은 스크래핑 방식
//   * ?lat=<lat>&lon=<lon> (GPS) 이 오면 Nominatim 역지오코딩으로 한국 행정구역(시·구·동)을 얻어
//     resolveNaverRegion(...)으로 그 위치의 네이버 지역코드를 찾아 실제 GPS 위치의 기상청 날씨를 가져온다
//   * lat/lon이 없거나 GPS 권한이 거부되면 기본 지역: 경기도 부천시 소사동 (02192106)
// - nowFcast의 현재 기온(tmpr)·하늘(wetrTxt/wetrCd → currentIcon)을 그대로 현재 날씨로 내려준다.
//   (위젯이 오전/오후를 나눠 보여주던 am/pm 필드는 예전 호출부와의 호환을 위해 함께 남겨 둔다)
// - 2순위(폴백): Open-Meteo (GPS 좌표 그대로, 또는 기본 좌표) — 역지오코딩/네이버 조회 실패·해외 좌표 포함
// - 20분 메모리 캐시 (15~30분 범위)

const DEFAULT_REGION_CODE = '02192106';
const DEFAULT_LOCATION = '경기도 부천시 소사동';
const DEFAULT_LOCATION_SHORT = '소사동';
const DEFAULT_LAT = 37.4862;
const DEFAULT_LON = 126.7953;

const CACHE_TTL_MS = 20 * 60 * 1000;
const FETCH_TIMEOUT_MS = 4000;
const GEOCODE_TIMEOUT_MS = 2500;
const GEOCODE_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;

const NAVER_WEATHER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'ko-KR,ko;q=0.9',
  'Referer': 'https://weather.naver.com/'
};

// OpenStreetMap Nominatim 정책: 앱을 식별할 수 있는 User-Agent 필요
const GEOCODE_HEADERS = {
  'User-Agent': 'nyang-magic-recipe/1.0 (https://nyang-magic-recipe.vercel.app)',
  'Accept-Language': 'ko-KR,ko;q=0.9',
  'Accept': 'application/json'
};

let weatherCache = new Map();   // cacheKey -> { at, payload }
let geocodeCache = new Map();   // "lat,lon" -> { at, value }

function round1(v) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : null;
}

function round4(v) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10000) / 10000 : null;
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

async function fetchJson(url, timeoutMs = FETCH_TIMEOUT_MS, headers = null) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', ...(headers || {}) }
    });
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
    if (bestScore <= 0) return null;
    const regionName = [best.lareaName, best.mareaName, best.sareaName].filter(Boolean).join(' ') || `${best.lareaName || ''} ${best.regionName || ''}`.trim() || key;
    return { regionCode: best.regionCode, regionName };
  } catch {
    return null;
  }
}

// Nominatim address(한국어) → 행정구역 토큰. 예) 강남구 역삼1동, 경기도 부천시 소사구 심곡본동
function adminInfoFromAddress(address) {
  const addr = address && typeof address === 'object' ? address : {};
  const pick = (...keys) => {
    for (const k of keys) {
      const v = addr[k];
      if (typeof v === 'string' && v.trim()) return v.trim();
    }
    return '';
  };
  const province = pick('province', 'state', 'region');
  const city = pick('city', 'municipality');
  const district = pick('county', 'city_district', 'district', 'borough');
  const dong = pick('suburb', 'quarter', 'neighbourhood', 'village', 'town', 'hamlet');
  const tokens = [];
  for (const t of [province, city, district, dong]) {
    if (t && !tokens.includes(t)) tokens.push(t);
  }
  // 가장 세부 지명: 동/읍/면 → 없으면 구/시
  const shortName = dong || district || city || province || '';
  return { province, city, district, dong, tokens, shortName };
}

async function reverseGeocode(lat, lon) {
  const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
  const now = Date.now();
  const hit = geocodeCache.get(key);
  if (hit && (now - hit.at) < GEOCODE_CACHE_TTL_MS) return hit.value;

  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: String(lat),
    lon: String(lon),
    zoom: '14',
    addressdetails: '1',
    'accept-language': 'ko'
  });
  let data;
  try {
    data = await fetchJson(`https://nominatim.openstreetmap.org/reverse?${params}`, GEOCODE_TIMEOUT_MS, GEOCODE_HEADERS);
  } catch {
    return null; // 실패는 캐시하지 않음
  }
  if (!data || data.error) return null;

  const address = (data && data.address) || {};
  const admin = adminInfoFromAddress(address);
  const value = {
    countryCode: String(address.country_code || '').toLowerCase(),
    name: String(data.name || ''),
    displayName: String(data.display_name || ''),
    ...admin
  };
  if (geocodeCache.size >= MAX_CACHE_ENTRIES) geocodeCache.delete(geocodeCache.keys().next().value);
  geocodeCache.set(key, { at: now, value });
  return value;
}

// 역지오코딩된 한국 행정구역으로 네이버 지역코드 찾기 (가장 구체적인 주소부터 순서대로 시도)
async function resolveNaverRegionByCoords(geo) {
  if (!geo) return null;
  const district = geo.district && geo.district !== geo.dong ? geo.district : '';
  const candidates = [];
  const push = (parts) => {
    const q = parts.filter(Boolean).join(' ').trim();
    if (q && !candidates.includes(q)) candidates.push(q);
  };
  push(geo.tokens);                       // 예: 경기도 부천시 소사구 심곡본동 / 서울특별시 강남구 역삼1동
  push([geo.city, district, geo.dong]);   // 예: 부천시 소사구 심곡본동
  push([district, geo.dong]);             // 예: 강남구 역삼1동
  push([geo.dong]);                       // 예: 역삼1동
  push([geo.city, district || geo.district]);

  for (const q of candidates.slice(0, 3)) {
    const region = await resolveNaverRegion(q);
    if (region && region.regionCode) return region;
  }
  return null;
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

async function buildNaverPayload(regionCode, fallbackLocation, fallbackShort) {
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
  const locationShort = [now.sareaNm, now.mareaNm, now.lareaNm].find(v => typeof v === 'string' && v.trim()) || fallbackShort || DEFAULT_LOCATION_SHORT;
  const wd = day.dayString || weekdayKoFromYmd(ymd);
  const dateStr = `${fmtDotYmd(ymd)}${wd ? ` (${wd})` : ''}`;

  const currentSky = String(now.wetrTxt || '').trim();
  return {
    dateKey: kst.dateKey,
    dateStr,
    am: { sky: amSky || '-', icon: weatherIcon(amSky, day.amWetrCd), temp: amTemp, rainProb: amProb },
    pm: { sky: pmSky || '-', icon: weatherIcon(pmSky, day.pmWetrCd), temp: pmTemp, rainProb: pmProb },
    currentTemp: round1(now.tmpr),
    currentSky,
    currentIcon: weatherIcon(currentSky, now.wetrCd),
    lowTemp,
    highTemp,
    location,
    locationShort: String(locationShort).trim(),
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

// coords: { lat, lon, location, locationShort } — 없으면 기본 좌표(소사동)
async function buildOpenMeteoPayload(coords) {
  const custom = !!(coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lon));
  const lat = custom ? coords.lat : DEFAULT_LAT;
  const lon = custom ? coords.lon : DEFAULT_LON;
  const location = (coords && coords.location) || (custom ? '현재 위치' : DEFAULT_LOCATION);
  const locationShort = (coords && coords.locationShort) || (custom ? '현재 위치' : DEFAULT_LOCATION_SHORT);

  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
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
    currentIcon: curDesc.icon,
    lowTemp: toInt(dmin),
    highTemp: toInt(dmax),
    location,
    locationShort: String(locationShort).trim(),
    source: 'open-meteo'
  };
}

const { createRateLimiter, rejectIfRateLimited } = require('./_ratelimit');
const weatherRateLimit = createRateLimiter({ limit: 60, windowMs: 60 * 1000 }); // IP당 분당 60회 (읽기 전용·캐시됨)

module.exports = async function handler(req, res) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (rejectIfRateLimited(weatherRateLimit, req, res)) return;

  const q = (req && req.query) || {};
  const latRaw = numOrNull(q.lat);
  const lonRaw = numOrNull(q.lon);
  const hasCoords = latRaw != null && lonRaw != null
    && Math.abs(latRaw) <= 90 && Math.abs(lonRaw) <= 180;

  const reqLocation = String(q.location || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const cacheKey = hasCoords
    ? `geo:${latRaw.toFixed(2)},${lonRaw.toFixed(2)}`
    : (reqLocation ? `loc:${reqLocation}` : `default:${DEFAULT_REGION_CODE}`);

  const now = Date.now();
  const cached = weatherCache.get(cacheKey);
  // v61: currentIcon이 없는 이전 캐시는 버리고 새 형식으로 다시 채운다
  if (cached && cached.payload && cached.payload.currentIcon && (now - cached.at) < CACHE_TTL_MS) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(cached.payload);
  }

  let payload = null;

  if (hasCoords) {
    let geo = null;
    try { geo = await reverseGeocode(latRaw, lonRaw); } catch { geo = null; }

    // 한국이면 역지오코딩한 행정구역으로 네이버 날씨(기상청 KMA) 조회
    if (geo && geo.countryCode === 'kr') {
      try {
        const region = await resolveNaverRegionByCoords(geo);
        if (region && region.regionCode) {
          try {
            payload = await buildNaverPayload(region.regionCode, region.regionName, geo.shortName);
          } catch {
            // 네이버 날씨 실패 시 아래 Open-Meteo 폴백
          }
        }
      } catch {
        // 지역 검색 실패 시 아래 Open-Meteo 폴백
      }
    }

    // 역지오코딩·네이버 조회 실패 또는 해외 좌표 → 요청 좌표 그대로 Open-Meteo
    if (!payload) {
      try {
        payload = await buildOpenMeteoPayload({
          lat: latRaw,
          lon: lonRaw,
          location: geo ? (geo.tokens.join(' ') || geo.displayName) : '',
          locationShort: geo ? geo.shortName : ''
        });
      } catch {
        // 아래 503
      }
    }
  } else {
    // 기본 지역(소사동) 또는 ?location= 지정 지역
    try {
      const region = reqLocation ? await resolveNaverRegion(reqLocation) : { regionCode: DEFAULT_REGION_CODE, regionName: DEFAULT_LOCATION };
      if (region && region.regionCode) {
        try {
          payload = await buildNaverPayload(region.regionCode, region.regionName, reqLocation ? undefined : DEFAULT_LOCATION_SHORT);
          // 기본 지역은 네이버 표기(경기도 부천시 원미구 소사동) 대신 요청한 표기로 맞춘다
          if (payload && !reqLocation) {
            payload.location = DEFAULT_LOCATION;
            payload.locationShort = DEFAULT_LOCATION_SHORT;
          }
        } catch {
          // 네이버 날씨 실패 시 아래 Open-Meteo 폴백
        }
      }
    } catch {
      // 지역 검색 실패 시 아래 Open-Meteo 폴백
    }

    if (!payload) {
      try {
        payload = await buildOpenMeteoPayload(null);
      } catch {
        // 둘 다 실패하면 503
      }
    }
  }

  res.setHeader('Cache-Control', 'no-store');
  if (!payload) return res.status(503).json({ error: 'weather_unavailable' });

  if (hasCoords) payload.coords = { lat: round4(latRaw), lon: round4(lonRaw) };
  payload.updatedAt = new Date().toISOString();
  if (weatherCache.size >= MAX_CACHE_ENTRIES) weatherCache.delete(weatherCache.keys().next().value);
  weatherCache.set(cacheKey, { at: Date.now(), payload });
  return res.status(200).json(payload);
};
