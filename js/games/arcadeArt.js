// 냥이네 마법의 레시피 - 20종 미니게임 통합 Pou · 미니게임천국 스타일 2D 일러스트 렌더러 (v2)

import { roundRect, drawStarShape } from './arcadeEngine.js';

const INK = '#472E22';

// 1. 입체 토이 베벨 버튼 / 블록 (접지 그림자 + 3D 두께 + 그라데이션 + 젤리 광택)
export function drawBevelBox(
  ctx, x, y, w, h, r,
  mainCol, darkCol,
  lightCol = 'rgba(255,255,255,0.52)',
  borderCol = INK
) {
  ctx.save();
  // 부드러운 바닥 접지 그림자
  roundRect(ctx, x + 0.5, y + 4.5, w, h, r, 'rgba(65, 38, 22, 0.16)');
  // 하단 3D 입체 두께
  roundRect(ctx, x, y + 3, w, h, r, darkCol, borderCol || INK, 1.8);
  // 메인 바디
  roundRect(ctx, x, y, w, h, r, mainCol, borderCol || INK, 1.8);

  // 하단 은은한 음영 림
  if (w > 10 && h > 10) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, Math.max(2, r - 1.5));
    ctx.clip();

    ctx.fillStyle = 'rgba(45, 25, 15, 0.10)';
    ctx.fillRect(x, y + h - Math.max(4, h * 0.2), w, Math.max(4, h * 0.2));

    // 상단 글래스 젤리 광택 바
    ctx.fillStyle = lightCol;
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 2.2, Math.max(4, w - 6), Math.min(8.5, h * 0.34), Math.max(2, r - 2));
    ctx.fill();

    // 좌상단 반짝 스페큘러 점
    if (w >= 18 && h >= 14) {
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.beginPath();
      ctx.ellipse(x + 7.5, y + 5.2, 2.4, 1.3, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

// 2. 몽글몽글 카툰 다층 구름 (일체형 외곽선 + 펄럭이는 천사 날개 + 반짝 눈 표정)
export function drawFluffyCloud(ctx, cx, cy, w, h = 22, opts = {}) {
  const {
    fill = '#FFFFFF',
    shade = '#D4E7FA',
    stroke = INK,
    face = false,
    wings = false
  } = opts;
  const rx = w / 2;
  const ry = h / 2;
  const t = performance.now() * 0.008;

  ctx.save();
  ctx.translate(cx, cy);

  // 이동 구름용 실시간 펄럭이는 천사 날개
  if (wings) {
    const flap = Math.sin(t * 2.2) * 0.28;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.translate(rx - 3, -1);
      ctx.rotate(-0.15 + flap);
      ctx.fillStyle = '#FFF9E8';
      ctx.strokeStyle = stroke || INK;
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(13, -14, 17, -4);
      ctx.quadraticCurveTo(15, 1, 10, 2);
      ctx.quadraticCurveTo(12, 6, 4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 날개 안쪽 깃털 라인
      ctx.fillStyle = '#FFE4A8';
      ctx.beginPath();
      ctx.ellipse(7, -1, 4.5, 2.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 구름 실루엣 패스 헬퍼
  const tracePuffs = (dy = 0) => {
    ctx.beginPath();
    ctx.roundRect(-rx, -ry + 3 + dy, w, h - 3, ry);
    ctx.moveTo(-rx * 0.44 + ry * 0.82, -ry + 3 + dy);
    ctx.arc(-rx * 0.44, -ry + 3 + dy, ry * 0.82, 0, Math.PI * 2);
    ctx.moveTo(ry * 1.04, -ry + 1 + dy);
    ctx.arc(0, -ry + 1 + dy, ry * 1.04, 0, Math.PI * 2);
    ctx.moveTo(rx * 0.44 + ry * 0.8, -ry + 3 + dy);
    ctx.arc(rx * 0.44, -ry + 3 + dy, ry * 0.8, 0, Math.PI * 2);
  };

  // 발판용 바닥 드롭 그림자
  if (stroke) {
    ctx.fillStyle = 'rgba(55, 78, 112, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, ry + 3.5, rx * 0.86, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 일체형 굵은 외곽선 (뒤에 먼저 그려 구름 봉우리가 자연스럽게 합쳐짐)
    ctx.save();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3.6;
    ctx.lineJoin = 'round';
    tracePuffs(1);
    ctx.stroke();
    ctx.restore();
  }

  // 하단 음영 레이어
  ctx.fillStyle = shade;
  tracePuffs(2.2);
  ctx.fill();

  // 밝은 메인 구름 본체
  ctx.fillStyle = fill;
  tracePuffs(0);
  ctx.fill();

  // 상단 뽀송 하이라이트
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-rx * 0.25, -ry + 1, rx * 0.26, ry * 0.26, -0.15, 0, Math.PI * 2);
  ctx.ellipse(rx * 0.22, -ry + 2, rx * 0.16, ry * 0.2, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // 귀여운 표정 & 볼터치 (Pou / 미니게임천국 감성)
  if (face && w >= 42) {
    ctx.fillStyle = 'rgba(255, 132, 162, 0.52)';
    ctx.beginPath();
    ctx.ellipse(-9.5, 2.5, 3.6, 2.1, 0, 0, Math.PI * 2);
    ctx.ellipse(9.5, 2.5, 3.6, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // 반짝 눈
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-5.5, 0.5, 1.9, 0, Math.PI * 2);
    ctx.arc(5.5, 0.5, 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6.1, -0.2, 0.75, 0, Math.PI * 2);
    ctx.arc(4.9, -0.2, 0.75, 0, Math.PI * 2);
    ctx.fill();

    // 작은 미소
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 1.2, 2.4, 0.18, Math.PI - 0.18);
    ctx.stroke();
  }

  ctx.restore();
}

// 3. 고탄력 스프링 쿠션 (금속 코일 + 젤리 레드 캡 + 상승 화살표)
export function drawSpringPad(ctx, cx, topY) {
  ctx.save();
  ctx.translate(cx, topY);

  // 바닥 고정 플레이트
  roundRect(ctx, -9, -2, 18, 4, 2, '#99A9BD', INK, 1.4);

  // 이중 입체 금속 코일
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.lineTo(6, -5.5);
  ctx.lineTo(-6, -8.5);
  ctx.lineTo(6, -11.5);
  ctx.stroke();

  ctx.strokeStyle = '#DCE6F2';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 빨간 탄성 젤리 쿠션 캡
  drawBevelBox(ctx, -12, -18, 24, 8, 4, '#FF6B57', '#C23828', 'rgba(255,255,255,0.6)', INK);

  // 캡 중앙 작은 화살표 마크
  ctx.strokeStyle = '#FFF5CC';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-3.2, -13);
  ctx.lineTo(0, -15.5);
  ctx.lineTo(3.2, -13);
  ctx.stroke();

  ctx.restore();
}

// 4. 먹구름 + 반짝이는 번개 일러스트 (스카이 낙하 · 장애물 공용)
export function drawStormCloud(ctx, cx, cy, w = 60) {
  const rx = w / 2;
  const flash = 0.8 + Math.sin(performance.now() * 0.018) * 0.2;

  ctx.save();
  ctx.translate(cx, cy);

  // 번개 발광 후광
  ctx.fillStyle = `rgba(255, 220, 80, ${(0.28 * flash).toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(0, 17, 13, 0, Math.PI * 2);
  ctx.fill();

  // 번개 볼트
  ctx.fillStyle = '#FFE047';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(2, 6);
  ctx.lineTo(-6, 18);
  ctx.lineTo(-0.5, 18);
  ctx.lineTo(-4, 29);
  ctx.lineTo(8, 15);
  ctx.lineTo(2.5, 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const traceStorm = (dy = 0) => {
    ctx.beginPath();
    ctx.roundRect(-rx, -9 + dy, w, 17, 8.5);
    ctx.moveTo(-rx * 0.42 + 10.5, -8 + dy);
    ctx.arc(-rx * 0.42, -8 + dy, 10.5, 0, Math.PI * 2);
    ctx.moveTo(2 + 13, -11 + dy);
    ctx.arc(2, -11 + dy, 13, 0, Math.PI * 2);
    ctx.moveTo(rx * 0.44 + 10, -7 + dy);
    ctx.arc(rx * 0.44, -7 + dy, 10, 0, Math.PI * 2);
  };

  // 일체형 짙은 외곽선
  ctx.strokeStyle = '#2B2538';
  ctx.lineWidth = 3.8;
  traceStorm(1);
  ctx.stroke();

  // 어두운 하부 그림자
  ctx.fillStyle = '#47435C';
  traceStorm(2);
  ctx.fill();

  // 메인 먹구름 본체
  ctx.fillStyle = '#656080';
  traceStorm(0);
  ctx.fill();

  // 상단 보랏빛 림 하이라이트
  ctx.fillStyle = 'rgba(210, 204, 240, 0.25)';
  ctx.beginPath();
  ctx.ellipse(-4, -14, 9, 3.5, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // 번쩍이는 찌푸린 눈
  ctx.fillStyle = '#FFE46B';
  ctx.beginPath();
  ctx.arc(-7, -2.5, 2.4, 0, Math.PI * 2);
  ctx.arc(7, -2.5, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2B2538';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, -6.5); ctx.lineTo(-4, -4);
  ctx.moveTo(11, -6.5); ctx.lineTo(4, -4);
  ctx.stroke();

  ctx.restore();
}

// 5. 연잎 & 입체 연꽃 & 물결 파문
export function drawLilyPad(ctx, cx, cy, rx = 24, ry = 11.5, hasFlower = false, isCurrent = false) {
  const pulse = Math.sin(performance.now() * 0.005) * 1.6;
  ctx.save();
  ctx.translate(cx, cy);

  // 물결 파문 링
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 2, rx + 5 + pulse, ry + 3 + pulse * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 수면 그림자
  ctx.fillStyle = 'rgba(15, 68, 82, 0.26)';
  ctx.beginPath();
  ctx.ellipse(0, 5, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // V자 홈 연잎 본체 (그라데이션 + 짙은 외곽선)
  const lg = ctx.createRadialGradient(-rx * 0.2, -ry * 0.2, 2, 0, 0, rx);
  lg.addColorStop(0, isCurrent ? '#5CE0A4' : '#74E8B2');
  lg.addColorStop(1, isCurrent ? '#2E966B' : '#3EB380');
  ctx.fillStyle = lg;
  ctx.strokeStyle = '#1E5E44';
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0.28, Math.PI * 1.94);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 잎맥 & 이슬 하이라이트
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1.2;
  for (const ang of [-2.3, -1.5, -0.7, 0.9, 1.8, 2.6]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * (rx * 0.72), Math.sin(ang) * (ry * 0.72));
    ctx.stroke();
  }

  // 분홍 연꽃 장식
  if (hasFlower) {
    ctx.save();
    ctx.translate(-rx * 0.4, -ry * 0.42);
    for (const a of [-0.55, 0, 0.55]) {
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = a === 0 ? '#FF8FAB' : '#FFB8CA';
      ctx.strokeStyle = '#9E3E59';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, -4.5, 3.4, 5.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.arc(0, -2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// 6. 광택 골드 스타 코인 (살짝 둥실 + 반짝임 광선)
export function drawShinyCoin(ctx, cx, cy, r = 11) {
  const t = performance.now() * 0.005;
  const bob = Math.sin(t + cx * 0.05) * 2;
  const glint = (Math.sin(t * 1.4 + cx) + 1) * 0.5;

  ctx.save();
  ctx.translate(cx, cy + bob);

  // 은은한 골드 후광
  ctx.fillStyle = `rgba(255, 214, 70, ${(0.18 + glint * 0.16).toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2);
  ctx.fill();

  // 바닥 입체 두께
  ctx.fillStyle = '#BA720E';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 2.2, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 메인 메탈릭 금화
  const cg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  cg.addColorStop(0, '#FFF2A6');
  cg.addColorStop(0.55, '#FFCA42');
  cg.addColorStop(1, '#E09216');
  ctx.fillStyle = cg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 안쪽 엠보싱 링
  ctx.strokeStyle = '#FFF5C2';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // 중앙 양각 별
  drawStarShape(ctx, 0, 0.5, r * 0.52, '#D47F0E');
  drawStarShape(ctx, 0, -0.3, r * 0.44, '#FFF1A8');

  // 좌상단 광택 점
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(-r * 0.36, -r * 0.36, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// 7. 통통한 구운 생선 / 연어 간식 (코코아 외곽선 + 젤리 광택)
export function drawPlumpFish(ctx, cx, cy, r = 14, mainCol = '#FF8A5B', bellyCol = '#FFE0CC') {
  ctx.save();
  ctx.translate(cx, cy);

  // 꼬리지느러미
  ctx.fillStyle = mainCol;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(r * 0.5, 0);
  ctx.quadraticCurveTo(r * 1.24, -r * 0.68, r * 1.2, -r * 0.12);
  ctx.quadraticCurveTo(r * 1.24, r * 0.68, r * 0.5, 0);
  ctx.fill();
  ctx.stroke();

  // 등지느러미
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.5, r * 0.35, r * 0.2, -0.2, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  // 통통한 몸통
  ctx.fillStyle = mainCol;
  ctx.beginPath();
  ctx.ellipse(-1, 0, r * 0.88, r * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 배 부분 밝은 음영
  ctx.fillStyle = bellyCol;
  ctx.beginPath();
  ctx.ellipse(-1, r * 0.18, r * 0.62, r * 0.24, 0, 0, Math.PI);
  ctx.fill();

  // 상단 젤리 광택
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(-2, -r * 0.26, r * 0.44, r * 0.14, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // 아가미 선
  ctx.strokeStyle = 'rgba(71, 46, 34, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-r * 0.16, 0, r * 0.32, -0.8, 0.8);
  ctx.stroke();

  // 반짝이는 눈 + 볼터치
  ctx.fillStyle = 'rgba(255, 110, 140, 0.42)';
  ctx.beginPath();
  ctx.arc(-r * 0.38, r * 0.12, r * 0.13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-r * 0.46, -r * 0.1, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.5, -r * 0.15, r * 0.06, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// 8. 심지 불꽃이 튀는 카툰 입체 폭탄 (위험 오라 + 메탈릭 하이라이트)
export function drawCartoonBomb(ctx, cx, cy, r = 16, time = 0) {
  const pulse = 1 + Math.sin(time * 20) * 0.28;
  ctx.save();
  ctx.translate(cx, cy);

  // 은은한 붉은 위험 오라
  ctx.fillStyle = `rgba(255, 78, 86, ${(0.12 + Math.abs(Math.sin(time * 10)) * 0.12).toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.32, 0, Math.PI * 2);
  ctx.fill();

  // 심지 줄
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -r + 1);
  ctx.quadraticCurveTo(8, -r - 9, 14, -r - 5);
  ctx.stroke();

  ctx.strokeStyle = '#E0B982';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 심지 끝 다층 스파크 불꽃
  drawStarShape(ctx, 14.5, -r - 5, 6.8 * pulse, '#FF8833');
  drawStarShape(ctx, 14.5, -r - 5, 4.6 * pulse, '#FFE047');
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(14.5, -r - 5, 2, 0, Math.PI * 2);
  ctx.fill();

  // 폭탄 꼭지 캡
  roundRect(ctx, -5, -r - 3, 10, 5.5, 2.2, '#7D8594', '#1E2028', 1.7);

  // 메탈릭 구체 본체
  const g = ctx.createRadialGradient(-r * 0.34, -r * 0.34, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#6F7585');
  g.addColorStop(0.65, '#333642');
  g.addColorStop(1, '#1B1D26');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 좌상단 광택 캡슐
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.38, -r * 0.38, r * 0.26, r * 0.14, -0.7, 0, Math.PI * 2);
  ctx.fill();

  // 선명한 위험 X 마크
  ctx.strokeStyle = '#FF6E75';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4.8, -3.5); ctx.lineTo(4.8, 5.8);
  ctx.moveTo(4.8, -3.5); ctx.lineTo(-4.8, 5.8);
  ctx.stroke();

  ctx.restore();
}

// 9. 실결이 감긴 입체 털실 뭉치
export function drawYarnBall(ctx, cx, cy, r = 9, mainCol = '#F07B4F', hiCol = '#FFD1BA', darkCol = '#9E3E1E') {
  ctx.save();
  ctx.translate(cx, cy);

  // 바닥 그림자
  ctx.fillStyle = 'rgba(71, 46, 34, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.85, r * 0.82, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // 구체 베이스
  const yg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  yg.addColorStop(0, hiCol);
  yg.addColorStop(0.55, mainCol);
  yg.addColorStop(1, darkCol);
  ctx.fillStyle = yg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 감긴 실결 무늬 (안쪽 클리핑)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
  ctx.clip();

  ctx.strokeStyle = 'rgba(255,255,255,0.48)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-r * 0.35, -r * 0.1, r * 0.8, -0.5, 1.9);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(71, 46, 34, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(r * 0.35, r * 0.25, r * 0.78, 2.2, 4.4);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

// 10. 푸딩/구미 3D 말랑 젤리 블록 (Pou 젤리 스타일: 코코아 외곽선 + 탱글 광택 + 표정)
export function drawGummyJelly(ctx, x, y, sz, mainCol, darkCol, hiCol, faceType = 0) {
  ctx.save();
  // 바닥 접지 그림자
  roundRect(ctx, x + 0.5, y + 4, sz, sz - 1, 12, 'rgba(65, 38, 22, 0.15)');
  // 하단 젤리 두께
  roundRect(ctx, x, y + 2.5, sz, sz - 1, 12, darkCol, INK, 1.7);
  // 메인 말랑 본체
  roundRect(ctx, x, y, sz, sz - 1, 12, mainCol, INK, 1.7);

  // 상단 탱글 광택 빈 + 작은 하이라이트 점
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.beginPath();
  ctx.ellipse(x + sz * 0.34, y + 6.2, sz * 0.23, 3.2, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(x + sz * 0.68, y + 5.8, 1.6, 0, Math.PI * 2);
  ctx.fill();

  const cx = x + sz / 2;
  const cy = y + sz / 2 + 2;

  // 볼터치
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx - 8.5, cy + 2.2, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 8.5, cy + 2.2, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // 귀여운 표정 4종
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  if (faceType === 0) {
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 1, 1.9, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy - 1, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - 5.6, cy - 1.6, 0.7, 0, Math.PI * 2);
    ctx.arc(cx + 4.4, cy - 1.6, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy + 0.8, 2.8, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (faceType === 1) {
    ctx.beginPath();
    ctx.arc(cx - 5, cy, 2.5, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 5, cy, 2.5, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 1.5, 2.2, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (faceType === 2) {
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 1, 1.9, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy - 1, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hiCol;
    ctx.beginPath();
    ctx.arc(cx, cy + 2.4, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    drawStarShape(ctx, cx - 5, cy - 1, 2.9, '#FFFFFF', INK);
    drawStarShape(ctx, cx + 5, cy - 1, 2.9, '#FFFFFF', INK);
    ctx.beginPath();
    ctx.arc(cx, cy + 1.4, 2.5, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  ctx.restore();
}

// 11. 다면 커팅 크리스탈 보석 5종 (선명한 카툰 외곽선 + 스파클 광택)
export function drawFacetedGem(ctx, cx, cy, type) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = 'round';

  if (type === 0) {
    // 루비 하트 보석
    ctx.fillStyle = '#B82E4B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 15.5);
    ctx.bezierCurveTo(-18, 4, -18, -12, -8, -13);
    ctx.bezierCurveTo(-3, -13, 0, -8, 0, -8);
    ctx.bezierCurveTo(0, -8, 3, -13, 8, -13);
    ctx.bezierCurveTo(18, -12, 18, 4, 0, 15.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FF6684';
    ctx.beginPath();
    ctx.moveTo(0, 11.5);
    ctx.bezierCurveTo(-14, 2.5, -14, -9.5, -6.5, -10.5);
    ctx.bezierCurveTo(-2.5, -10.5, 0, -6.2, 0, -6.2);
    ctx.bezierCurveTo(0, -6.2, 2.5, -10.5, 6.5, -10.5);
    ctx.bezierCurveTo(14, -9.5, 14, 2.5, 0, 11.5);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.beginPath();
    ctx.ellipse(-6, -6, 3.8, 2.1, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 1) {
    // 앰버 스타 크리스탈
    drawStarShape(ctx, 0, 1.5, 16.5, '#C47B14', INK);
    drawStarShape(ctx, 0, 0, 15, '#FFC238', INK);
    drawStarShape(ctx, 0, -0.5, 8.8, '#FFF0A8');
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-3.5, -4, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (type === 2) {
    // 에메랄드 쿠션 보석
    roundRect(ctx, -13.5, -11.5, 27, 26, 7.5, '#1D7352', INK, 1.8);
    roundRect(ctx, -13, -13.5, 26, 25, 7.5, '#3EC28F', INK, 1.8);
    roundRect(ctx, -8, -8.5, 16, 15, 4.5, '#86F0C5');
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.beginPath(); ctx.ellipse(-5.5, -6.8, 3, 1.6, -0.4, 0, Math.PI * 2); ctx.fill();
  } else if (type === 3) {
    // 사파이어 다이아몬드 보석
    const poly = (r, col, dy = 0, stroke = null) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -r + dy);
      ctx.lineTo(r * 0.92, dy);
      ctx.lineTo(0, r + dy);
      ctx.lineTo(-r * 0.92, dy);
      ctx.closePath();
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    };
    poly(16, '#265999', 1.6, INK);
    poly(15, '#559DF2', 0, INK);
    poly(8.5, '#AED4FF', -0.6);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-3, -6, 2.2, 0, Math.PI * 2); ctx.fill();
  } else {
    // 아메지스트 육각 크리스탈
    const hex = (rx, ry, col, dy = 0, stroke = null) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -ry + dy);
      ctx.lineTo(rx, -ry * 0.45 + dy);
      ctx.lineTo(rx, ry * 0.45 + dy);
      ctx.lineTo(0, ry + dy);
      ctx.lineTo(-rx, ry * 0.45 + dy);
      ctx.lineTo(-rx, -ry * 0.45 + dy);
      ctx.closePath();
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    };
    hex(13.2, 15.2, '#593794', 1.6, INK);
    hex(12.5, 14.5, '#9B73ED', 0, INK);
    hex(7.2, 8.6, '#D6C2FF', -0.6);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-3.5, -6, 2.2, 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();
}

// 12. 파스텔 다층 패럴랙스 들판 배경 (햇살 후광 + 구름 + 겹산 + 동글 나무)
export function drawMeadowBackdrop(ctx, CW, CH, horizonY, scrollX = 0, skyTop = '#BBE3FF', skyBot = '#F7FCFF') {
  const g = ctx.createLinearGradient(0, 0, 0, horizonY);
  g.addColorStop(0, skyTop);
  g.addColorStop(1, skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CW, CH);

  // 따뜻한 햇님 & 은은한 후광
  ctx.fillStyle = 'rgba(255, 236, 160, 0.28)';
  ctx.beginPath();
  ctx.arc(CW - 48, 48, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFE480';
  ctx.beginPath();
  ctx.arc(CW - 48, 48, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(CW - 53, 42, 6, 0, Math.PI * 2);
  ctx.fill();

  // 패럴랙스 원경 구름 (배경이므로 외곽선 없이 부드럽게)
  const cOff = (scrollX * 0.14) % (CW + 140);
  ctx.globalAlpha = 0.85;
  drawFluffyCloud(ctx, CW - cOff + 40, 56, 66, 21, { stroke: null, shade: 'rgba(180,212,242,0.45)' });
  drawFluffyCloud(ctx, ((CW * 1.55 - cOff) % (CW + 140)) - 30, 96, 52, 17, { stroke: null, shade: 'rgba(180,212,242,0.4)' });
  ctx.globalAlpha = 1;

  // 먼 산 능선 (연한 민트그린)
  ctx.fillStyle = '#C2E3CA';
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let x = 0; x <= CW; x += 16) {
    const y = horizonY - 30 - Math.sin((x + scrollX * 0.2) * 0.017) * 18;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(CW, horizonY);
  ctx.closePath();
  ctx.fill();

  // 가까운 언덕 능선 + 상단 밝은 햇살 테두리
  ctx.fillStyle = '#9AD49B';
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let x = 0; x <= CW; x += 14) {
    const y = horizonY - 14 - Math.cos((x + scrollX * 0.4) * 0.024) * 11;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(CW, horizonY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= CW; x += 14) {
    const y = horizonY - 14 - Math.cos((x + scrollX * 0.4) * 0.024) * 11;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // 원경 둥근 롤리팝 나무
  for (let i = 0; i < 4; i++) {
    const tx = ((CW + 90) - ((scrollX * 0.35 + i * 115) % (CW + 90))) - 45;
    const baseY = horizonY - 10 - Math.cos((tx + scrollX * 0.4) * 0.024) * 9;
    ctx.fillStyle = '#9E7958';
    ctx.fillRect(tx - 2, baseY - 12, 4, 14);
    ctx.fillStyle = '#79BD7B';
    ctx.beginPath();
    ctx.arc(tx, baseY - 16, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9CE09D';
    ctx.beginPath();
    ctx.arc(tx - 3, baseY - 19, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}
