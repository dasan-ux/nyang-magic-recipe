// 인메모리 IP 레이트리밋 헬퍼 (외부 의존성·스토어 없음)
//
// 한계: Vercel 서버리스 인스턴스별 메모리라 인스턴스가 여러 개면 한도가
// 인스턴스 수만큼 늘어날 수 있고, 콜드 스타트 시 카운터가 초기화된다.
// 그래도 단일 IP의 무차별 호출로 Gemini 쿼터가 소모되는 것은 막아준다.
// 더 강한 보장이 필요하면 Upstash 등 외부 스토어 기반 제한으로 교체할 것.
// 파일명이 '_'로 시작하므로 Vercel 라우트로 노출되지 않는다.

const MAX_TRACKED_IPS = 5000; // 메모리 폭주 방지 상한

function clientIp(req) {
  const headers = (req && req.headers) || {};
  const forwarded = headers['x-forwarded-for'];
  if (forwarded) {
    const first = String(Array.isArray(forwarded) ? forwarded[0] : forwarded)
      .split(',')[0]
      .trim();
    if (first) return first;
  }
  if (headers['x-real-ip']) return String(headers['x-real-ip']).trim();
  if (req && req.socket && req.socket.remoteAddress) return req.socket.remoteAddress;
  return 'unknown';
}

// 슬라이딩 윈도우 방식: 최근 windowMs 안에 limit회까지 허용.
// 반환값: 허용이면 null, 초과면 Retry-After(초, 최소 1).
function createRateLimiter({ limit, windowMs }) {
  const hits = new Map(); // ip -> 타임스탬프 배열(오름차순)

  return function check(req, now = Date.now()) {
    const ip = clientIp(req);
    const cutoff = now - windowMs;
    let stamps = hits.get(ip);
    if (!stamps) {
      if (hits.size >= MAX_TRACKED_IPS) {
        // 오래된 항목부터 정리 (Map은 삽입 순서 유지)
        for (const key of hits.keys()) {
          hits.delete(key);
          if (hits.size < MAX_TRACKED_IPS) break;
        }
      }
      stamps = [];
      hits.set(ip, stamps);
    }
    while (stamps.length && stamps[0] <= cutoff) stamps.shift();
    if (stamps.length >= limit) {
      const retryAfterSec = Math.max(1, Math.ceil((stamps[0] + windowMs - now) / 1000));
      return retryAfterSec;
    }
    stamps.push(now);
    return null;
  };
}

// 초과 시 429 JSON 응답을 보내고 true, 허용이면 false를 반환.
// body를 주면 그 형식으로, 없으면 기본 { error } 형식으로 응답한다.
function rejectIfRateLimited(check, req, res, body) {
  const retryAfterSec = check(req);
  if (retryAfterSec == null) return false;
  res.setHeader('Retry-After', String(retryAfterSec));
  res.status(429).json(
    body || {
      error: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
      code: 'rate_limited',
      retryAfterSec
    }
  );
  return true;
}

module.exports = { createRateLimiter, rejectIfRateLimited, clientIp };
