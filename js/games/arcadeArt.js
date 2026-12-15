// 냥이네 마법의 레시피 - 22종 미니게임 전용 캐주얼 2D 일러스트 렌더링 헬퍼 (60fps 모바일 최적화)

import { roundRect, drawStarShape } from './arcadeEngine.js';

// 1. 입체 베벨 버튼 / 블록 (하단 그림자 립 + 본체 + 상단 하이라이트 광택)
export function drawBevelBox(ctx, x, y, w, h, r, mainCol, darkCol, lightCol = 'rgba(255,255,255,0.45)', borderCol = null) {
  // 하단 입체 두께
  roundRect(ctx, x, y + 3, w, h, r, darkCol);
  // 메인 바디
  roundRect(ctx, x, y, w, h, r, mainCol, borderCol, borderCol ? 1.5 : 0);
  // 상단 하이라이트 광택
  if (w > 12 && h > 10) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 2.5, y + 2, w - 5, Math.min(8, h * 0.34), Math.max(2, r - 2));
    ctx.fillStyle = lightCol;
    ctx.fill();
    ctx.restore();
  }
}

// 2. 몽글몽글 다층 구름 (배경 장식 및 발판 공용)
export function drawFluffyCloud(ctx, cx, cy, w, h = 22, opts = {}) {
  const {
    fill = '#FFFFFF',
    shade = '#DCEBFA',
    stroke = 'rgba(75, 105, 145, 0.28)',
    face = false,
    wings = false
  } = opts;
  const rx = w / 2;
  const ry = h / 2;

  ctx.save();
  ctx.translate(cx, cy);

  // 이동 구름용 작은 날개
  if (wings) {
    ctx.fillStyle = '#FFF9E6';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.4;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.beginPath();
      ctx.moveTo(rx - 4, -2);
      ctx.quadraticCurveTo(rx + 12, -13, rx + 14, -3);
      ctx.quadraticCurveTo(rx + 10, 4, rx - 2, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 하단 입체 음영
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.roundRect(-rx, -ry + 4, w, h - 1, ry);
  ctx.fill();

  // 몽글한 윗부분 구름 봉우리 3개
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(-rx, -ry + 2, w, h - 3, ry - 1);
  ctx.arc(-rx * 0.45, -ry + 3, ry * 0.78, 0, Math.PI * 2);
  ctx.arc(0, -ry + 1, ry * 0.98, 0, Math.PI * 2);
  ctx.arc(rx * 0.45, -ry + 3, ry * 0.76, 0, Math.PI * 2);
  ctx.fill();

  // 외곽선 (깔끔한 캐주얼 일러스트 톤)
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-rx, -ry + 2, w, h - 2, ry);
    ctx.stroke();
  }

  // 귀여운 표정 & 볼터치
  if (face && w >= 44) {
    ctx.fillStyle = 'rgba(255, 145, 165, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-9, 2, 3.2, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(9, 2, 3.2, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5B6E88';
    ctx.beginPath();
    ctx.arc(-5.5, 0, 1.4, 0, Math.PI * 2);
    ctx.arc(5.5, 0, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// 3. 스프링 코일 쿠션 (스카이 점프용)
export function drawSpringPad(ctx, cx, topY) {
  ctx.save();
  ctx.translate(cx, topY);
  // 코일
  ctx.strokeStyle = '#7C8B9E';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(6, -3);
  ctx.lineTo(-6, -6);
  ctx.lineTo(6, -8);
  ctx.stroke();
  // 빨간 탄성 쿠션 캡
  roundRect(ctx, -10, -13, 20, 6, 3, '#F06449', '#B83F28', 1.2);
  roundRect(ctx, -7, -12, 14, 2, 1, 'rgba(255,255,255,0.55)');
  ctx.restore();
}

// 4. 먹구름 + 번개 일러스트 (스카이 낙하용)
export function drawStormCloud(ctx, cx, cy, w = 60) {
  ctx.save();
  ctx.translate(cx, cy);
  const rx = w / 2;

  // 번개 아이콘
  ctx.fillStyle = '#FFD447';
  ctx.strokeStyle = '#C98A12';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(2, 8);
  ctx.lineTo(-5, 19);
  ctx.lineTo(0, 19);
  ctx.lineTo(-3, 28);
  ctx.lineTo(7, 16);
  ctx.lineTo(2, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 먹구름 본체
  ctx.fillStyle = '#4C4A5E';
  ctx.beginPath();
  ctx.roundRect(-rx, -6, w, 18, 9);
  ctx.fill();

  ctx.fillStyle = '#64617A';
  ctx.beginPath();
  ctx.roundRect(-rx, -9, w, 16, 8);
  ctx.arc(-rx * 0.42, -8, 10, 0, Math.PI * 2);
  ctx.arc(2, -11, 12.5, 0, Math.PI * 2);
  ctx.arc(rx * 0.44, -7, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // 찌푸린 귀여운 눈
  ctx.strokeStyle = '#FFE082';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, -4); ctx.lineTo(-4, -2);
  ctx.moveTo(9, -4); ctx.lineTo(4, -2);
  ctx.stroke();

  ctx.restore();
}

// 5. 연잎 & 연꽃 & 물결 파문 (워터 홉용)
export function drawLilyPad(ctx, cx, cy, rx = 24, ry = 11.5, hasFlower = false, isCurrent = false) {
  ctx.save();
  ctx.translate(cx, cy);

  // 물결 파문 링
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(0, 2, rx + 5, ry + 3, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 수면 그림자
  ctx.fillStyle = 'rgba(18, 75, 88, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4.5, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // V자 홈이 파인 연잎 본체
  ctx.fillStyle = isCurrent ? '#3FAF7F' : '#56C592';
  ctx.strokeStyle = '#2A805B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0.28, Math.PI * 1.94);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 잎맥 디테일
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 1.1;
  for (const ang of [-2.3, -1.5, -0.7, 0.9, 1.8, 2.6]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * (rx * 0.72), Math.sin(ang) * (ry * 0.72));
    ctx.stroke();
  }

  // 분홍 연꽃 장식
  if (hasFlower) {
    ctx.save();
    ctx.translate(-rx * 0.42, -ry * 0.45);
    for (const a of [-0.5, 0, 0.5]) {
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = a === 0 ? '#FF9BB3' : '#FFB8C9';
      ctx.beginPath();
      ctx.ellipse(0, -4, 3.2, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.arc(0, -2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// 6. 광택 골드 스타 코인 (여러 액션 게임 공용)
export function drawShinyCoin(ctx, cx, cy, r = 11) {
  ctx.save();
  ctx.translate(cx, cy);
  // 바닥 두께
  ctx.fillStyle = '#C98316';
  ctx.beginPath();
  ctx.arc(0, 2, r, 0, Math.PI * 2);
  ctx.fill();
  // 메인 금화
  ctx.fillStyle = '#FFCA45';
  ctx.strokeStyle = '#D18B17';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // 안쪽 테두리
  ctx.strokeStyle = '#FFE694';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  // 중앙 별
  drawStarShape(ctx, 0, 0.5, r * 0.5, '#E09219');
  // 좌상단 광택 점
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.36, -r * 0.36, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 7. 통통한 구운 생선 / 연어 간식 일러스트
export function drawPlumpFish(ctx, cx, cy, r = 14, mainCol = '#FF8A5B', bellyCol = '#FFD0B8') {
  ctx.save();
  ctx.translate(cx, cy);

  // 꼬리지느러미
  ctx.fillStyle = mainCol;
  ctx.strokeStyle = '#7A3E26';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(r * 0.55, 0);
  ctx.quadraticCurveTo(r * 1.22, -r * 0.65, r * 1.18, -r * 0.12);
  ctx.quadraticCurveTo(r * 1.22, r * 0.65, r * 0.55, 0);
  ctx.fill();
  ctx.stroke();

  // 몸통
  ctx.fillStyle = mainCol;
  ctx.beginPath();
  ctx.ellipse(-1, 0, r * 0.86, r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 배 부분 하이라이트
  ctx.fillStyle = bellyCol;
  ctx.beginPath();
  ctx.ellipse(-1, r * 0.18, r * 0.62, r * 0.25, 0, 0, Math.PI);
  ctx.fill();

  // 아가미 & 줄무늬
  ctx.strokeStyle = 'rgba(122, 62, 38, 0.38)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(-r * 0.18, 0, r * 0.32, -0.8, 0.8);
  ctx.stroke();

  // 반짝이는 눈
  ctx.fillStyle = '#2C221C';
  ctx.beginPath();
  ctx.arc(-r * 0.45, -r * 0.1, r * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.49, -r * 0.14, r * 0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// 8. 심지 불꽃이 튀는 입체 폭탄 일러스트 (간식 슬라이스 & 먹보 냥이용)
export function drawCartoonBomb(ctx, cx, cy, r = 16, time = 0) {
  ctx.save();
  ctx.translate(cx, cy);

  // 심지 줄
  ctx.strokeStyle = '#B8976C';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -r + 1);
  ctx.quadraticCurveTo(8, -r - 8, 13, -r - 5);
  ctx.stroke();

  // 심지 끝 반짝 불꽃
  const pulse = 1 + Math.sin(time * 18) * 0.25;
  drawStarShape(ctx, 14, -r - 5, 5.5 * pulse, '#FFCA3A');
  ctx.fillStyle = '#FF595E';
  ctx.beginPath();
  ctx.arc(14, -r - 5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // 폭탄 꼭지 캡
  roundRect(ctx, -4.5, -r - 2, 9, 5, 2, '#6E7582', '#2B2D38', 1.2);

  // 구체 본체
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#595E6B');
  g.addColorStop(0.7, '#2F323D');
  g.addColorStop(1, '#1E2028');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#181A20';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 위험 X 마크
  ctx.strokeStyle = '#FF7070';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-4.5, -3.5); ctx.lineTo(4.5, 5.5);
  ctx.moveTo(4.5, -3.5); ctx.lineTo(-4.5, 5.5);
  ctx.stroke();

  ctx.restore();
}

// 9. 실결이 감긴 입체 털실 뭉치 (털실 꼬리잡기용)
export function drawYarnBall(ctx, cx, cy, r = 9, mainCol = '#F07B4F', hiCol = '#FFB494', darkCol = '#B84A24') {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = mainCol;
  ctx.strokeStyle = darkCol;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 감긴 실결 무늬
  ctx.strokeStyle = hiCol;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.15, r * 0.72, -0.4, 1.8);
  ctx.stroke();

  ctx.strokeStyle = darkCol;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(r * 0.3, r * 0.2, r * 0.68, 2.2, 4.3);
  ctx.stroke();

  ctx.restore();
}

// 10. 푸딩/구미 3D 말랑 젤리 블록 (젤리 팝용)
export function drawGummyJelly(ctx, x, y, sz, mainCol, darkCol, hiCol, faceType = 0) {
  // 바닥 젤리 음영
  roundRect(ctx, x, y + 2.5, sz, sz - 1, 11, darkCol);
  // 본체
  roundRect(ctx, x, y, sz, sz - 1, 11, mainCol, 'rgba(255,255,255,0.35)', 1);
  // 상단 탱글 광택 빈
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x + sz * 0.32, y + 6.5, sz * 0.22, 3.2, -0.18, 0, Math.PI * 2);
  ctx.fill();

  const cx = x + sz / 2;
  const cy = y + sz / 2 + 2;

  // 볼터치
  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.beginPath();
  ctx.arc(cx - 8.5, cy + 2, 2.3, 0, Math.PI * 2);
  ctx.arc(cx + 8.5, cy + 2, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // 귀여운 표정 구분 (색맹 배려 + 아기자기함)
  ctx.fillStyle = '#3A2820';
  ctx.strokeStyle = '#3A2820';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  if (faceType === 0) {
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 1, 1.7, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy - 1, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy + 0.5, 2.8, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (faceType === 1) {
    // 윙크/웃는 눈 ^ ^
    ctx.beginPath();
    ctx.arc(cx - 5, cy, 2.4, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 5, cy, 2.4, Math.PI, 0);
    ctx.stroke();
  } else if (faceType === 2) {
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 1, 1.7, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy - 1, 1.7, 0, Math.PI * 2);
    ctx.fill();
    // 동그란 입 o
    ctx.fillStyle = hiCol;
    ctx.beginPath();
    ctx.arc(cx, cy + 2.2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 반짝 눈
    drawStarShape(ctx, cx - 5, cy - 1, 2.6, '#FFFFFF');
    drawStarShape(ctx, cx + 5, cy - 1, 2.6, '#FFFFFF');
    ctx.beginPath();
    ctx.arc(cx, cy + 1, 2.5, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
}

// 11. 다면 커팅 보석 5종 (컬러 3매치용)
export function drawFacetedGem(ctx, cx, cy, type) {
  ctx.save();
  ctx.translate(cx, cy);

  if (type === 0) {
    // 루비 하트 보석
    ctx.fillStyle = '#B82E4B';
    ctx.beginPath();
    ctx.moveTo(0, 15);
    ctx.bezierCurveTo(-18, 4, -18, -12, -8, -13);
    ctx.bezierCurveTo(-3, -13, 0, -8, 0, -8);
    ctx.bezierCurveTo(0, -8, 3, -13, 8, -13);
    ctx.bezierCurveTo(18, -12, 18, 4, 0, 15);
    ctx.fill();

    ctx.fillStyle = '#F25C78';
    ctx.beginPath();
    ctx.moveTo(0, 12.5);
    ctx.bezierCurveTo(-15, 3, -15, -10, -7, -11);
    ctx.bezierCurveTo(-2.5, -11, 0, -6.5, 0, -6.5);
    ctx.bezierCurveTo(0, -6.5, 2.5, -11, 7, -11);
    ctx.bezierCurveTo(15, -10, 15, 3, 0, 12.5);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(-6, -6, 3.5, 2, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 1) {
    // 앰버 스타 크리스탈
    drawStarShape(ctx, 0, 1.5, 16.5, '#C47B14');
    drawStarShape(ctx, 0, 0, 15.5, '#FFB838');
    drawStarShape(ctx, 0, -0.5, 9, '#FFE394');
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-3.5, -4, 2, 0, Math.PI * 2); ctx.fill();
  } else if (type === 2) {
    // 에메랄드 쿠션 보석
    roundRect(ctx, -13.5, -12, 27, 26, 7, '#217856');
    roundRect(ctx, -13, -13.5, 26, 25, 7, '#3FB888');
    roundRect(ctx, -8, -8.5, 16, 15, 4, '#7CE3B8');
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.arc(-6, -7, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (type === 3) {
    // 사파이어 다이아몬드 물방울 보석
    const poly = (r, col, dy = 0) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -r + dy);
      ctx.lineTo(r * 0.92, dy);
      ctx.lineTo(0, r + dy);
      ctx.lineTo(-r * 0.92, dy);
      ctx.closePath();
      ctx.fill();
    };
    poly(16, '#2A5E9E', 1.5);
    poly(15, '#4F95E6', 0);
    poly(8.5, '#9ECCFF', -0.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-3, -6, 2, 0, Math.PI * 2); ctx.fill();
  } else {
    // 아메지스트 육각 크리스탈
    const hex = (rx, ry, col, dy = 0) => {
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
    };
    hex(13, 15, '#5D3C96', 1.5);
    hex(12.5, 14.5, '#916CE0', 0);
    hex(7, 8.5, '#C8B0FA', -0.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-3.5, -6, 2, 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();
}

// 12. 먼 배경 파스텔 언덕 + 나무 풍경 (점프/질주/야외 게임 배경용)
export function drawMeadowBackdrop(ctx, CW, CH, horizonY, scrollX = 0, skyTop = '#CFEAFB', skyBot = '#F7FCFF') {
  const g = ctx.createLinearGradient(0, 0, 0, horizonY);
  g.addColorStop(0, skyTop);
  g.addColorStop(1, skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CW, CH);

  // 패럴랙스 구름
  const cOff = (scrollX * 0.15) % (CW + 120);
  drawFluffyCloud(ctx, CW - cOff + 40, 56, 62, 20, { stroke: null, shade: 'rgba(180,210,240,0.45)' });
  drawFluffyCloud(ctx, ((CW * 1.6 - cOff) % (CW + 120)) - 30, 92, 50, 17, { stroke: null, shade: 'rgba(180,210,240,0.4)' });

  // 먼 산 능선
  ctx.fillStyle = '#C5E3C8';
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let x = 0; x <= CW; x += 16) {
    const y = horizonY - 26 - Math.sin((x + scrollX * 0.22) * 0.018) * 16;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(CW, horizonY);
  ctx.closePath();
  ctx.fill();

  // 가까운 언덕 능선
  ctx.fillStyle = '#A7D6A6';
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let x = 0; x <= CW; x += 16) {
    const y = horizonY - 12 - Math.cos((x + scrollX * 0.42) * 0.025) * 10;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(CW, horizonY);
  ctx.closePath();
  ctx.fill();
}
