// Vercel Serverless Function: 주인 활동 내역 기반 고양이 맞춤 AI 일기장 생성기
// - 특정 모델 하드코딩 없이 Gemini ListModels API에서 무료 티어 최신 Flash 모델을 자동 탐색·캐싱
// - 주인이 실제로 앱에서 한 활동(마법요리 조합·배달, 오락실 게임명·점수·신기록, 입혀준 의상, 배치한 가구, 간식, 쓰다듬기, 대화 주제)을 고양이 시점의 생생한 일기로 작성

const CAT_DIARY_PERSONAS = {
  mochi: {
    role: '다정하고 든든한 맏형 수셰프 치즈냥',
    tone: '따뜻하고 정성스러운 요리사 말투. 말끝에 "~옹", "~냥"을 자연스럽게 붙이며 가마솥과 스프 비유를 좋아함.',
    defaultMood: '🍲'
  },
  oreo: {
    role: '새침하지만 속 깊은 츤데레 파티시에 턱시도냥',
    tone: '살짝 도도하고 완벽주의적인 새침데기 말투("~다옹!", "흥, 특별히 적어두는 거다냥"). 하지만 주인을 은근히 엄청 챙김.',
    defaultMood: '🎀'
  },
  kong: {
    role: '활기차고 호들갑스러운 행운의 삼색냥',
    tone: '텐션 높고 발랄한 막내 같은 응원단장 말투! 느낌표와 귀여운 리액션이 가득함.',
    defaultMood: '⚡'
  },
  cloud: {
    role: '차분하고 감성적인 2층 독서실 사색가 러시안블루',
    tone: '조용하고 시적인 에세이 같은 차분한 말투("~했다냥", "~인 것 같다옹"). 잔잔한 위로와 관찰력이 돋보임.',
    defaultMood: '📖'
  },
  latte: {
    role: '섬세하고 로맨틱한 바리스타 크림 샴냥',
    tone: '향긋한 커피·디저트 감성이 묻어나는 부드럽고 다정한 말투.',
    defaultMood: '☕'
  },
  snow: {
    role: '우아하고 자존감 넘치는 패셔니스타 페르시안',
    tone: '품위 있고 당당한 공주/왕자님 말투("어머~", "~라옹✨"). 패션과 인테리어 변화를 누구보다 예리하게 관찰함.',
    defaultMood: '❄️'
  },
  bori: {
    role: '호기심 가득한 테라스 꼬마 명탐정 고등어냥',
    tone: '관찰 일지나 사건 수첩처럼 흥미진진하게 주인의 활약상을 추리·기록하는 말투("오늘의 단서 발견이다옹!").',
    defaultMood: '🔍'
  },
  peach: {
    role: '애교 만점 사랑둥이 막내 아기 칼리코냥',
    tone: '순수하고 애교 넘치는 아기 고양이 말투("헤헤", "주인님 최고다옹💕"). 작은 일에도 온몸으로 감동함.',
    defaultMood: '🍑'
  }
};

let cachedDiscoveredModels = null;
let cachedAt = 0;
let cachedWorkingModel = null;
const DISCOVERY_TTL_MS = 10 * 60 * 1000;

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

// 오프라인이거나 API 한도 초과 시에도 주인의 실제 활동 데이터를 조합해 매번 새로운 일기를 만들어주는 스마트 폴백 작성기
function buildActivityFallbackDiary(payload) {
  const catId = payload.catId || 'mochi';
  const persona = CAT_DIARY_PERSONAS[catId] || CAT_DIARY_PERSONAS.mochi;
  const nick = payload.nickname || '주인님';
  const catName = payload.catName || '모찌';
  const snap = payload.snapshot || {};
  const recentLogs = Array.isArray(snap.recentLogs) ? snap.recentLogs : [];

  const sentences = [];
  let title = `${catName}의 반짝이는 하루 기록`;
  let mood = persona.defaultMood;

  if (snap.costumeName && snap.costumeName !== '기본 털코트') {
    sentences.push(`오늘 ${nick}이 골라준 '${snap.costumeName}' 차림으로 방 안을 우다다 뛰어다녔더니 발걸음까지 구름처럼 가벼웠다옹!`);
    title = `'${snap.costumeName}' 입고 신난 날`;
    mood = '🎀';
  }

  if (snap.lastArcade) {
    sentences.push(`오락실에서 '${snap.lastArcade}' 한 판을 멋지게 해내는 ${nick} 옆에서 꼬리를 살랑거리며 열심히 응원했다냥.`);
    if (title.includes('반짝이는 하루')) title = `오락실 응원과 두근두근 기록`;
    mood = '🎮';
  } else if ((snap.todayArcadePlays || 0) > 0) {
    sentences.push(`오늘 오락실 미니게임을 ${snap.todayArcadePlays}번이나 즐기는 모습을 보면서 내 앞발도 덩달아 들썩거렸다옹!`);
    mood = '🎮';
  }

  if (snap.latestRecipe || (snap.todayMerges || 0) > 0) {
    const recipeTxt = snap.latestRecipe ? `'${snap.latestRecipe}' 향기가` : `마법 재료를 ${snap.todayMerges}번이나 합치는 고소한 냄새가`;
    sentences.push(`부엌에서 ${recipeTxt} 솔솔 퍼져서 코끝이 내내 행복했다냥.`);
    if (snap.todayOrders > 0) {
      sentences.push(`주문 배달도 ${snap.todayOrders}건이나 척척 완성하는 ${nick}은 역시 우리 셰어하우스 최고의 마법 셰프다옹!`);
    }
  }

  if (snap.decorHighlight) {
    sentences.push(`참, 방에 놓인 '${snap.decorHighlight}' 덕분에 우리 집 분위기가 한층 더 아늑해져서 식빵 굽기 딱 좋았다옹.`);
  }

  if (recentLogs.length > 0 && sentences.length < 2) {
    sentences.push(`방금 있었던 일(${recentLogs[0]})도 내 비밀 수첩에 소중하게 적어두었다냥!`);
  }

  if ((snap.todaySnacks || 0) > 0 || (snap.todayPets || 0) > 0) {
    sentences.push(`따뜻한 손길로 쓰다듬어 주고 간식까지 챙겨준 ${nick}, 오늘 하루도 정말 고생 많았고 내일도 나랑 신나게 놀자옹 💕`);
  } else {
    sentences.push(`바쁜 시간 속에서도 우리를 보러 와준 ${nick}에게 행운의 윙크를 백 번쯤 보내주고 싶은 밤이다옹 ✨`);
  }

  return {
    title: title.slice(0, 26),
    mood,
    text: sentences.slice(0, 4).join(' '),
    tags: Array.isArray(snap.tags) && snap.tags.length ? snap.tags.slice(0, 4) : ['오늘의 일상']
  };
}

function extractDiaryJson(rawText, fallback) {
  if (!rawText || typeof rawText !== 'string') return null;
  const cleaned = rawText
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      if (parsed && typeof parsed.text === 'string' && parsed.text.trim().length >= 20) {
        return {
          title: (typeof parsed.title === 'string' && parsed.title.trim()) ? parsed.title.trim().slice(0, 28) : fallback.title,
          mood: (typeof parsed.mood === 'string' && parsed.mood.trim()) ? parsed.mood.trim().slice(0, 4) : fallback.mood,
          text: parsed.text.trim().slice(0, 500)
        };
      }
    } catch {
      // JSON 파싱 실패 시 줄 단위 텍스트로 복구 시도
    }
  }
  if (cleaned.length >= 24 && !cleaned.startsWith('{')) {
    return {
      title: fallback.title,
      mood: fallback.mood,
      text: cleaned.slice(0, 500)
    };
  }
  return null;
}

async function callGeminiDiary(apiKey, model, systemPrompt, userPrompt) {
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9500);

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.88,
          maxOutputTokens: 480,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return { ok: false, status: response.status, errText };
    }

    const data = await response.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts.map(p => p.text || '').join('').trim();
    if (!text) return { ok: false, status: 204, errText: 'empty' };
    return { ok: true, text };
  } catch (err) {
    return { ok: false, status: 0, errText: String(err?.message || err) };
  } finally {
    clearTimeout(timer);
  }
}

const { createRateLimiter, rejectIfRateLimited } = require('./_ratelimit');
const diaryRateLimit = createRateLimiter({ limit: 10, windowMs: 60 * 1000 }); // IP당 분당 10회 (Gemini 쿼터 보호)

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (rejectIfRateLimited(diaryRateLimit, req, res)) return;

  const body = parseRequestBody(req.body);
  const catId = body.catId || 'mochi';
  const catName = body.catName || '모찌';
  const catBreed = body.catBreed || '고양이';
  const nickname = body.nickname || '주인님';
  const snapshot = body.snapshot || {};
  const prevTitles = Array.isArray(body.prevTitles) ? body.prevTitles.slice(0, 8) : [];

  const persona = CAT_DIARY_PERSONAS[catId] || CAT_DIARY_PERSONAS.mochi;
  const fallback = buildActivityFallbackDiary({ catId, catName, nickname, snapshot });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({ ...fallback, mode: 'local-activity' });
  }

  const systemPrompt = `너는 힐링 고양이 하우스 게임 '냥이네 마법의 레시피'에 사는 고양이 '${catName}'(${catBreed}, ${persona.role})야.
말투 특징: ${persona.tone}

[임무]
주인('${nickname}')이 오늘과 최근에 앱 안에서 실제로 활동한 내역을 바탕으로, '${catName}'가 몰래 쓴 비밀 그림일기 1편을 작성해 줘!

[작성 규칙]
1. 반드시 아래 JSON 형식으로만 응답해:
   {"title": "일기 제목 (18자 이내, 감성적이고 재치 있게)", "mood": "이모지 1개", "text": "일기 본문 (3~4문장, 130~240자 내외)"}
2. 뻔하거나 매번 똑같은 인사말을 절대 쓰지 말고, 제공된 [주인의 실제 앱 활동 내역] 중 구체적인 요소(합친 마법요리/배달, 플레이한 오락실 미니게임 이름과 점수, 입혀준 코스튬 이름, 방에 배치한 가구, 먹여준 간식, 쓰다듬기 횟수, 나눈 대화 주제 등)를 최소 2~3가지 자연스럽게 녹여내서 진짜 지켜본 것처럼 생생하게 써줘.
3. 이전 일기 제목들(${prevTitles.length ? prevTitles.join(', ') : '없음'})과 제목이나 표현이 겹치지 않게 새로운 에피소드처럼 작성해.
4. 마지막 문장은 육아와 일상으로 수고한 '${nickname}'에게 고양이만의 귀엽고 다정한 응원이나 애교(윙크, 꾹꾹이, 우다다 등)로 마무리해.`;

  const userPrompt = `[고양이 현재 상태]
- 이름: ${catName} (친밀도 Lv.${snapshot.catLevel || 1}, 컨디션: ${snapshot.careStatus || '행복함'})
- 지금 입고 있는 의상: ${snapshot.costumeName || '기본 털코트'}
- 지내는 방(${snapshot.floorName || '1층 부엌'}) 인테리어: ${snapshot.decorSummary || '아늑한 기본 가구'}

[주인('${nickname}')의 실제 앱 활동 내역]
- 오늘 활동 요약: 요리 재료 합치기 ${snapshot.todayMerges || 0}회, 주문 배달 ${snapshot.todayOrders || 0}건, 오락실 플레이 ${snapshot.todayArcadePlays || 0}판, 쓰다듬기 ${snapshot.todayPets || 0}회, 간식 주기 ${snapshot.todaySnacks || 0}회
- 최근 시간순 활동 로그:
${Array.isArray(snapshot.recentLogs) && snapshot.recentLogs.length ? snapshot.recentLogs.map((l, i) => `  ${i + 1}. ${l}`).join('\n') : '  - 하우스에 놀러 와서 고양이들과 눈맞춤하며 쉬는 중'}
- 최고 오락실 기록 하이라이트: ${snapshot.bestArcadeSummary || '아직 기록 전'}
- 최근 발견한 마법 레시피: ${snapshot.latestRecipe || '따끈한 스프 재료'}
- 최근 고양이와 나눈 일반 대화 키워드: ${snapshot.recentChatHint || '일상 안부 인사'}

위 실제 활동을 바탕으로 '${catName}' 시점의 오늘 일기를 JSON으로 작성해 줘.`;

  try {
    let models = await discoverLatestFreeModels(apiKey, false);
    if (models.length === 0) {
      models = await discoverLatestFreeModels(apiKey, true);
    }

    const orderedModels = cachedWorkingModel && models.includes(cachedWorkingModel)
      ? [cachedWorkingModel, ...models.filter(m => m !== cachedWorkingModel)]
      : models;

    for (const model of orderedModels) {
      const result = await callGeminiDiary(apiKey, model, systemPrompt, userPrompt);
      if (result.ok) {
        const parsed = extractDiaryJson(result.text, fallback);
        if (parsed) {
          cachedWorkingModel = model;
          return res.status(200).json({
            ...parsed,
            tags: fallback.tags,
            mode: 'ai',
            model
          });
        }
      }
      if (result.status === 404 && cachedWorkingModel === model) {
        cachedWorkingModel = null;
      }
    }

    return res.status(200).json({ ...fallback, mode: 'local-activity' });
  } catch (error) {
    console.error('Gemini Diary API Error:', error);
    return res.status(200).json({ ...fallback, mode: 'local-activity' });
  }
}
