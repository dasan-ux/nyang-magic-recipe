// Vercel Serverless Function: 8마리 고양이 성격별 만능 AI 챗봇 (Gemini API + 토큰 사용량 표시)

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

let cachedWorkingModel = null;

function buildFallbackReply(catId, nickname) {
  const persona = CAT_PERSONAS[catId] || CAT_PERSONAS.mochi;
  return persona.fallback(nickname);
}

async function discoverFlashModels(apiKey) {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    if (!res.ok) return [];
    const data = await res.json();
    const names = (data.models || [])
      .filter(m =>
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent') &&
        /gemini/i.test(m.name) &&
        /flash/i.test(m.name) &&
        !/tts|image|audio|embedding|live|robotics|computer-use|1\.5|2\.0|2\.5/i.test(m.name)
      )
      .map(m => m.name.replace(/^models\//, ''));

    names.sort((a, b) => {
      const aLite = /lite/i.test(a) ? 0 : 1;
      const bLite = /lite/i.test(b) ? 0 : 1;
      if (aLite !== bLite) return aLite - bLite;
      return b.localeCompare(a);
    });
    return names.slice(0, 3);
  } catch {
    return [];
  }
}

async function callGemini(apiKey, model, systemPrompt, contents) {
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.75,
          maxOutputTokens: 2048
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`${model} HTTP ${response.status}: ${errText.slice(0, 120)}`);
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

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const {
    catId = 'mochi',
    message = '',
    catName = '모찌',
    catPersonality = '다정한 요리사',
    catTag = '따뜻한 수셰프',
    nickname = '주인님',
    history = []
  } = req.body || {};

  const trimmed = String(message).trim();
  if (!trimmed) {
    return res.status(400).json({ error: '메시지가 비어 있어요.' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(200).json({
      reply: buildFallbackReply(catId, nickname),
      mode: 'fallback',
      reason: 'NO_GEMINI_API_KEY'
    });
  }

  const persona = CAT_PERSONAS[catId] || CAT_PERSONAS.mochi;
  const systemPrompt = [
    `너는 똑똑하고 유능한 만능 AI 비서이자 힐링 게임 속 고양이 '${catName}'이야.`,
    `캐릭터 특징: ${catTag}, 성격: ${catPersonality}.`,
    `말투: ${persona.style}`,
    `사용자를 '${nickname}'이라고 부르며 자연스러운 한국어 조사를 써(절대 '이(가)' 같은 표기 금지).`,
    `[답변 원칙]`,
    `1. 일상 수다, 고민 상담, 감정 토로에는 진심으로 공감하고 위로해 줘 (2~4문장).`,
    `2. 정보 질문, 추천(음식·브랜드·여행·책 등), 레시피, 번역, 글쓰기, 업무/학습 질문에는 캐릭터 흉내 때문에 내용을 얼버무리지 말고, 제미나이 AI처럼 정확하고 실용적으로 충분히 답해줘.`,
    `3. 여러 항목을 설명하거나 추천할 때는 줄바꿈과 번호(1. 2. 3.) 또는 불릿(-)을 사용해 모바일에서도 읽기 편하게 정리해 줘. 중요한 단어는 **강조**해도 좋아.`,
    `4. 고양이 말투(~옹, ~냥)는 문단 끝이나 인사말에 자연스럽게 섞되, 전문 정보나 번역문 자체는 정확하게 전달해.`
  ].join('\n');

  const contents = [];
  const recent = Array.isArray(history) ? history.slice(-12) : [];
  for (const h of recent) {
    if (!h || !h.text) continue;
    contents.push({
      role: h.role === 'cat' ? 'model' : 'user',
      parts: [{ text: String(h.text).slice(0, 1200) }]
    });
  }
  contents.push({
    role: 'user',
    parts: [{ text: trimmed.slice(0, 1200) }]
  });

  const candidates = [];
  if (cachedWorkingModel) candidates.push(cachedWorkingModel);
  const discovered = await discoverFlashModels(apiKey);
  for (const m of discovered) {
    if (!candidates.includes(m)) candidates.push(m);
  }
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

  return res.status(200).json({
    reply: buildFallbackReply(catId, nickname),
    mode: 'fallback',
    candidates,
    reason: errors.join(' | ')
  });
};
