// Vercel Serverless Function: 고양이 AI 공감 대화 (Gemini API)

function buildFallbackReply(text, catName, nickname) {
  const t = (text || '').trim();
  if (/힘들|피곤|지쳤|우울|슬프|짜증|화나|속상|눈물|스트레스/.test(t)) {
    return `${nickname}, 오늘 정말 마음이 많이 무거웠구나옹… 내가 옆에서 조용히 갸르릉거리며 기대어 줄게. 아무것도 안 해도 괜찮으니 잠깐 숨 좀 돌리자냥 🐾`;
  }
  if (/기쁘|좋았|행복|신나|성공|합격|최고|재밌|웃겼/.test(t)) {
    return `우와!! ${nickname}한테 좋은 일이 있었구나냥! 나도 덩달아 꼬리가 살랑살랑 신난다옹 ✨ 오늘 기분 좋은 일, 나랑 같이 실컷 축하하자!`;
  }
  if (/고민|어떡|모르겠|걱정|불안|결정/.test(t)) {
    return `${nickname}이(가) 그만큼 진심으로 생각하고 있다는 뜻이다옹. 당장 완벽한 답을 못 찾아도 괜찮아냥, 천천히 한 걸음씩 같이 고민해 보자 🐾`;
  }
  if (/배고|먹었|맛있|저녁|점심|야식|커피/.test(t)) {
    return `맛있는 얘기하니까 내 코가 킁킁거린다옹! ${nickname}도 오늘 맛있는 거 꼭 챙겨 먹고 기운 냈으면 좋겠다냥 🍲`;
  }
  if (/자야|졸려|잘자|굿나잇|마무리|끝/.test(t)) {
    return `오늘 하루도 정말 수고 많았어 ${nickname}! 복잡한 생각은 나한테 맡겨두고 포근하게 꿀잠 자라옹 🌙`;
  }
  return `${nickname}, 나한테 이렇게 이야기해 줘서 고맙다옹. "${t.slice(0, 18)}${t.length > 18 ? '…' : ''}" 얘기 들으면서 내가 귀 쫑긋 세우고 다 듣고 있었어냥 🐾 언제든 또 말 걸어줘!`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const {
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

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      reply: buildFallbackReply(trimmed, catName, nickname),
      mode: 'fallback'
    });
  }

  const systemPrompt = [
    `너는 힐링 게임 속 고양이 '${catName}'이야.`,
    `역할/특징: ${catTag}, 성격: ${catPersonality}.`,
    `사용자를 '${nickname}'(이)라고 부르며, 다정하고 자연스러운 반말에 가끔 '~옹', '~냥' 같은 고양이 말투를 과하지 않게 섞어줘.`,
    `사용자가 오늘 있었던 일, 고민, 아무 말이나 털어놓으면 기계적인 뻔한 위로 대신 사용자가 실제로 말한 단어와 상황을 구체적으로 짚어서 진심으로 공감·위로·호응해 줘.`,
    `답변은 한국어 2~4문장(약 80~160자)으로 따뜻하고 읽기 편하게 작성하고, 이모지는 1~2개만 자연스럽게 사용해.`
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

  try {
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.85,
          maxOutputTokens: 260
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API ${response.status}`);
    }

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!reply) {
      throw new Error('Empty reply');
    }

    return res.status(200).json({ reply, mode: 'ai' });
  } catch (err) {
    return res.status(200).json({
      reply: buildFallbackReply(trimmed, catName, nickname),
      mode: 'fallback'
    });
  }
};
