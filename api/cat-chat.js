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
function getKstNowStr() {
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
    if (map.year && map.month && map.day) {
      const hh = String(map.hour ?? '').replace(/[^0-9]/g, '').padStart(2, '0').slice(0, 2) || '00';
      const mm = String(map.minute ?? '').replace(/[^0-9]/g, '').padStart(2, '0').slice(0, 2) || '00';
      return `${map.year}년 ${map.month} ${map.day}일 ${map.weekday || ''} ${hh}:${mm}`.trim();
    }
    return fmt.format(now);
  } catch {
    return now.toISOString();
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
  try {
    return await requestGemini(apiKey, model, systemPrompt, contents, true);
  } catch (err) {
    // 모델이 google_search 도구를 지원하지 않아 400/404를 반환하면 도구 없이 재시도해 모델 폴백이 끊기지 않게 함
    const msg = String(err && err.message || err || '');
    const toolsProblem = err && (err.status === 400 || err.status === 404) &&
      /tool|google_search|grounding|function.?call|not supported|unknown/i.test(msg);
    if (toolsProblem) {
      return await requestGemini(apiKey, model, systemPrompt, contents, false);
    }
    throw err;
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
  const kstNowStr = getKstNowStr();
  const systemPrompt = [
    `[현재 한국 시각(KST)] ${kstNowStr}. 오늘 날짜와 요일은 반드시 이 시각을 기준으로 답해. 절대 다른 날짜나 요일로 추측하지 마.`,
    `너는 똑똑하고 유능한 만능 AI 비서이자 힐링 게임 속 고양이 '${String(catName || '모찌').slice(0, 24)}'이야.`,
    `캐릭터 특징: ${String(catTag || '').slice(0, 40)}, 성격: ${String(catPersonality || '').slice(0, 40)}.`,
    `말투: ${persona.style}`,
    `사용자를 '${safeNick}'이라고 부르며 자연스러운 한국어 조사를 써(절대 '이(가)' 같은 표기 금지).`,
    `[답변 원칙]`,
    `1. 일상 수다, 고민 상담, 감정 토로에는 진심으로 공감하고 위로해 줘 (2~4문장).`,
    `2. 정보 질문, 추천(음식·브랜드·여행·책 등), 레시피, 번역, 글쓰기, 업무/학습 질문에는 캐릭터 흉내 때문에 내용을 얼버무리지 말고, 제미나이 AI처럼 정확하고 실용적으로 충분히 답해줘.`,
    `3. 여러 항목을 설명하거나 추천할 때는 줄바꿈과 번호(1. 2. 3.) 또는 불릿(-)을 사용해 모바일에서도 읽기 편하게 정리해 줘. 중요한 단어는 **강조**해도 좋아.`,
    `4. 고양이 말투(~옹, ~냥)는 문단 끝이나 인사말에 자연스럽게 섞되, 전문 정보나 번역문 자체는 정확하게 전달해.`,
    `5. [실시간 정보·날짜 원칙] 오늘 날짜·요일·현재 시각은 맨 위의 '현재 한국 시각(KST)'만을 기준으로 삼아. 날씨, 미세먼지, 뉴스, 주가·환율·시세, 영업시간, 행사·스포츠 결과처럼 실시간이거나 최신 정보가 필요한 질문에는 Google 검색 그라운딩 결과를 반드시 확인하고 그 결과에 나온 내용만 근거로 답해. 검색 결과에서 확인되지 않은 온도·수치·날짜·요일·사실은 절대 지어내지 말고, 확인하지 못했으면 솔직하게 '검색 결과에서 확인되지 않았다'고 말해줘. 날씨를 답할 때는 검색 결과에 나온 지역명·날짜·기온·날씨 상태를 그대로 전달하고, 검색 결과를 활용한 답에는 '검색 결과 기준'이라고 짧게 밝혀줘.`
  ].join('\n');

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
