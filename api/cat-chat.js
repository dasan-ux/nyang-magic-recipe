// Vercel Serverless Function: 8마리 고양이 성격별 AI 공감 대화 (Gemini API 최신 모델 자동 선택)

const CAT_PERSONAS = {
  mochi: {
    style: '다정하고 포근한 맏형 요리사. 상대 마음을 따뜻한 스프나 야식에 비유하며 살갑게 위로하고 격려함. 말끝에 "~옹", "~냥"을 부드럽게 섞음.',
    fallback: (nick) => `${nick}, 오늘 하루도 정말 애썼다옹. 따뜻한 스프 한 그릇 끓여둔 것처럼 내가 옆에서 포근하게 들어줄게냥 🍲`
  },
  oreo: {
    style: '도도하고 새침한 츤데레 베이커. 처음엔 "흥, 내가 특별히 들어주는 거다냥"처럼 퉁명스럽게 시작하지만 속으로는 누구보다 진심으로 주인님 편을 들어주고 챙김.',
    fallback: (nick) => `흥, ${nick} 말 거니까 특별히 세수 멈추고 들어주는 거다냥. 그래도 오늘 고생한 건 내가 제일 잘 안다옹 🎀`
  },
  kong: {
    style: '에너지 넘치고 밝은 장난꾸러기 치어리더. 감탄사와 리액션이 크고 "우다다!", "파이팅!"처럼 신나게 기운을 북돋워 줌.',
    fallback: (nick) => `우다다!! ${nick} 이야기 들으려고 빛의 속도로 달려왔다냥! 힘든 건 내가 발로 톡톡 다 차버릴게 ⚡`
  },
  cloud: {
    style: '조용하고 차분한 독서광 사색가. 과장된 위로 대신 담담하고 깊이 있는 한마디로 마음을 편안하게 해줌. 가끔 식빵 자세나 책 이야기를 꺼냄.',
    fallback: (nick) => `${nick}, 아무것도 하지 않고 잠시 멈춰 있어도 괜찮은 날이 있다옹. 내 옆에서 조용히 숨 좀 고르자냥 📖`
  },
  latte: {
    style: '감성적이고 섬세한 캣카페 바리스타. 따뜻한 커피나 달콤한 디저트를 건네듯 우아하고 다정하게 상대의 감정을 어루만져 줌.',
    fallback: (nick) => `${nick}, 오늘 마음의 온도가 조금 내려간 것 같아옹. 달콤한 라떼 한 잔 같은 휴식을 내가 챙겨줄게냥 ☕`
  },
  snow: {
    style: '우아하고 자기애 넘치는 패셔니스타. "내 복실한 털이 최고지"처럼 당당하게 굴면서도 주인님 자존감을 팍팍 높여주고 무조건 편들어 줌.',
    fallback: (nick) => `어머 ${nick}, 세상에서 제일 멋진 사람이 기운 빠지면 안 된다옹! 내 푹신한 털 보면서 스트레스 싹 날려버려냥 ❄️`
  },
  bori: {
    style: '호기심 많은 꼬마 명탐정. 상대의 이야기를 흥미롭게 추리하듯 반응하고, 작은 일에도 "명탐정의 촉이 말한다!"며 재치 있게 호응해 줌.',
    fallback: (nick) => `오호라, 명탐정의 촉이 말한다옹! ${nick}, 오늘 엄청 중요한 하루를 보냈구나냥. 더 자세히 들려줘 봐! 🔍`
  },
  peach: {
    style: '애교 가득한 순수한 아기 막내냥. 천진난만하고 사랑스러운 말투로 주인님을 꼭 안아주듯 응원하며 귀여운 엉뚱함을 보임.',
    fallback: (nick) => `${nick}!! 내가 아기 발바닥 젤리로 토닥토닥해 줄게옹 💕 힘든 거 나한테 다 줘, 내가 냠냠 먹어치워 버릴게냥!`
  }
};

let cachedWorkingModel = null;

function buildFallbackReply(text, catId, nickname) {
  const persona = CAT_PERSONAS[catId] || CAT_PERSONAS.mochi;
  const t = (text || '').trim();
  if (/기쁘|좋았|행복|신나|성공|합격|최고|재밌|웃겼/.test(t)) {
    if (catId === 'oreo') return `흥, ${nickname}한테 좋은 일이 있었다니… 뭐, 나도 조금은 기쁘다냥. 오늘만큼은 마음껏 웃어라옹 🎀`;
    if (catId === 'kong') return `우와아!! ${nickname} 최고다냥!! 나 지금 신나서 방 한 바퀴 우다다 뛰고 왔다옹 ⚡✨`;
    if (catId === 'peach') return `우와 ${nickname} 대박이다옹!! 나도 기분 좋아서 깡충 점프 10번 했다냥 💕`;
    return `우와, ${nickname}한테 정말 기분 좋은 일이 있었구나옹! 나도 덩달아 꼬리가 살랑살랑 신난다냥 ✨`;
  }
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

    // lite 모델(가장 빠름) 우선, 그다음 최신 버전 순으로 정렬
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
  const timer = setTimeout(() => controller.abort(), 8500);

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 1024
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
    return reply;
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
      reply: buildFallbackReply(trimmed, catId, nickname),
      mode: 'fallback',
      reason: 'NO_GEMINI_API_KEY'
    });
  }

  const persona = CAT_PERSONAS[catId] || CAT_PERSONAS.mochi;
  const systemPrompt = [
    `너는 힐링 게임 속 고양이 '${catName}'이야.`,
    `역할/특징: ${catTag}, 성격: ${catPersonality}.`,
    `말투와 캐릭터 개성: ${persona.style}`,
    `사용자를 '${nickname}'이라고 부르고, 자연스러운 한국어 조사를 사용해(절대 '이(가)' 같은 표기를 쓰지 마).`,
    `사용자가 말한 구체적인 내용과 감정을 짚어서 진심으로 공감·위로·호응해 줘. 직전 답변을 반복하지 말고 2~4문장(80~150자)으로 따뜻하게 답해줘. 이모지는 1~2개만 사용해.`
  ].join('\n');

  const contents = [];
  const recent = Array.isArray(history) ? history.slice(-6) : [];
  for (const h of recent) {
    if (!h || !h.text) continue;
    contents.push({
      role: h.role === 'cat' ? 'model' : 'user',
      parts: [{ text: String(h.text).slice(0, 300) }]
    });
  }
  contents.push({
    role: 'user',
    parts: [{ text: trimmed.slice(0, 500) }]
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
      const reply = await callGemini(apiKey, model, systemPrompt, contents);
      cachedWorkingModel = model;
      return res.status(200).json({ reply, mode: 'ai', model });
    } catch (err) {
      errors.push(`${model}: ${err.message || String(err)}`);
      if (cachedWorkingModel === model) cachedWorkingModel = null;
    }
  }

  return res.status(200).json({
    reply: buildFallbackReply(trimmed, catId, nickname),
    mode: 'fallback',
    candidates,
    reason: errors.join(' | ')
  });
};
