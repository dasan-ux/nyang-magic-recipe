// 냥이네 마법의 레시피 - 냥이 오락실 뷰 (21종 미니게임 로비 & 하단 전용 컨트롤 패드 플레이 화면)

import { CATS, getCatDisplayName, formatNum } from '../data.js';
import { ARCADE_CATEGORIES, ARCADE_GAMES, getTodayBonusGameIds } from '../games/arcadeCatalog.js';
import { getTodayKey } from '../art/hiddenStages.js';
import { icon } from '../art/icons.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon } from '../icons.js';
import { getCatImgPath } from '../art/cats.js';
import { pickDefaultRankingGameId } from '../arcadeRanking.js';
// v140: 미니게임 자동 저장 · 이어하기 슬롯
import { readArcadeResume, formatResumeAge, formatResumeClock } from '../games/arcadeResume.js';

function escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// v140: 미니게임 일시정지 · 뒤로가기 가드 · 이어하기 선택 오버레이 (캔버스 카드 위에 덮어 그리는 카드 HTML)
//   overlay: { mode: 'pause'|'back'|'resume', reason, score, savedAt }  info: { gameTitle, now }
export function arcadePauseOverlayHtml(overlay, info = {}) {
  const mode = (overlay && overlay.mode) || 'pause';
  const reason = (overlay && overlay.reason) || 'pause';
  const rawScore = overlay && overlay.score != null ? overlay.score : (info.score || 0);
  const score = Math.max(0, Math.floor(Number(rawScore) || 0));
  const gameTitle = info.gameTitle || '';
  const savedAt = overlay && overlay.savedAt ? overlay.savedAt : 0;
  const now = info.now || Date.now();
  const ago = savedAt ? formatResumeAge(savedAt, now) : '';
  const clock = savedAt ? formatResumeClock(savedAt) : '';

  if (mode === 'resume') {
    return `
      <div class="arc-pause-card arc-pause-offer" role="dialog" aria-modal="true" aria-label="이어하기 선택">
        <span class="arc-pause-emoji" aria-hidden="true">💾</span>
        <strong class="arc-pause-title">하던 판이 저장돼 있어요</strong>
        <p class="arc-pause-sub"><b>${escHtml(gameTitle)}</b> · ${formatNum(score)}점<br>${escHtml(ago)}${clock ? ` (${clock})` : ''}에 멈춘 곳부터 이어서 할 수 있어요.</p>
        <div class="arc-pause-actions">
          <button type="button" class="arc-pause-primary" data-action="resume-arcade">▶ 이어하기</button>
          <button type="button" class="arc-pause-btn" data-action="restart-arcade">새로 시작</button>
        </div>
        <small class="arc-pause-note">새로 시작하면 저장된 판은 지워져요</small>
      </div>`;
  }

  const isBack = mode === 'back';
  const isHidden = reason === 'hidden';
  const savedOk = overlay ? overlay.saved !== false : true; // 막 시작한 0점 판은 저장하지 않는다
  const headTitle = isBack ? '뒤로가기를 눌렀어요' : (isHidden ? '화면이 꺼져서 멈췄어요' : '일시정지');
  const sub = !savedOk
    ? '아직 저장할 점수가 없어요. 계속하기를 눌러 이어서 플레이하세요!'
    : (isBack
      ? '나가기 전에 진행 상황을 자동 저장했어요. 계속 이어서 할 수 있어요!'
      : (isHidden
        ? '자동으로 멈추고 진행 상황을 저장했어요. 다시 켜도 이어서 할 수 있어요!'
        : '진행 상황을 자동 저장했어요. 언제 다시 와도 이어서 할 수 있어요!'));

  return `
    <div class="arc-pause-card" role="dialog" aria-modal="true" aria-label="미니게임 일시정지">
      <span class="arc-pause-emoji" aria-hidden="true">⏸</span>
      <strong class="arc-pause-title">${headTitle}</strong>
      <p class="arc-pause-sub">${sub}</p>
      <div class="arc-pause-meta">
        <span class="arc-pause-score"><small>SCORE</small><b>${formatNum(score)}</b></span>
        <span class="arc-pause-saved">${savedOk ? `💾 ${escHtml(gameTitle)} · ${escHtml(ago)} 저장${clock ? ` (${clock})` : ''}` : '💾 저장된 기록 없음'}</span>
      </div>
      <div class="arc-pause-actions">
        <button type="button" class="arc-pause-primary" data-action="resume-arcade">▶ 계속하기</button>
        <div class="arc-pause-row">
          <button type="button" class="arc-pause-btn" data-action="restart-arcade">처음부터</button>
          <button type="button" class="arc-pause-btn keep" data-action="pause-exit-arcade">목록으로 나가기</button>
        </div>
      </div>
      <small class="arc-pause-note">‘목록으로 나가기’는 저장을 <b>유지</b>해요 · <button type="button" class="arc-pause-discard" data-action="pause-discard-exit">저장 지우고 나가기</button></small>
    </div>`;
}

export function renderMinigameView(ctx) {
  const { state, activeArcadeId, arcadeCatFilter = 'all' } = ctx;
  const dateKey = state.daily?.dateKey || getTodayKey();
  const bonusIds = getTodayBonusGameIds(dateKey);
  const ownedIds = state.ownedCats?.length ? state.ownedCats : ['mochi'];
  const playerCatId = ownedIds.includes(state.arcadeSelectedCat) ? state.arcadeSelectedCat : ownedIds[0];
  const playerCat = CATS.find(c => c.id === playerCatId) || CATS[0];
  const playerCatName = getCatDisplayName(playerCat, state);

  // === 미니게임 실행 모드 (상단 게임 화면 + 하단 전용 조작 패드) ===
  if (activeArcadeId) {
    const game = ARCADE_GAMES.find(g => g.id === activeArcadeId) || ARCADE_GAMES[0];
    const isBonus = bonusIds.includes(game.id);
    const best = state.arcadeHighScores?.[game.id] || 0;
    // v140: 일시정지 · 이어하기 오버레이 상태 (DOM 토글로 바로 갱신되며, 여기서는 첫 렌더용)
    const overlay = ctx.arcadeOverlay || null;

    return `
      <section class="view-arcade-play">
        <div class="arcade-play-bar">
          <button type="button" class="arc-nav-btn" data-action="exit-arcade">
            ${icon('back')}
            <span>오락실</span>
          </button>

          <div class="arc-play-title" title="${playerCatName} · 최고 ${formatNum(best)}">
            <div class="arc-title-main">
              <strong>${game.title}</strong>
              ${isBonus ? '<span class="arc-2x-tag">2×</span>' : ''}
            </div>
            <small class="arc-title-sub">${playerCatName} · 최고 ${formatNum(best)}</small>
          </div>

          <div class="arc-play-right">
            <span class="arc-lv-pill" id="arcadeLiveLv" title="현재 난이도 단계">LV.1</span>
            <div class="arc-score-pill">
              <small>SCORE</small>
              <strong id="arcadeLiveScore">0</strong>
            </div>
            <button type="button" class="arc-finish-btn" data-action="finish-arcade" title="현재 점수로 종료 및 보상 정산">
              정산
            </button>
            <button type="button" class="arc-icon-only" data-action="restart-arcade" title="다시 시작" aria-label="다시 시작">
              ${icon('refresh')}
            </button>
          </div>
        </div>

        <div class="arc-guide-strip">
          <span class="arc-guide-badge">TIP</span>
          <span class="arc-guide-text">${game.sub} <b>· ${game.control}</b></span>
          <button type="button" class="arc-guide-rank-btn" data-action="open-arcade-ranking" data-game-id="${game.id}" aria-label="${game.title} TOP 10 랭킹 보기">${nicon('trophy')} 랭킹</button>
          <button type="button" class="arc-guide-pause-btn" data-action="pause-arcade" aria-label="일시정지 (진행 상황 자동 저장)" title="일시정지 · 자동 저장">⏸</button>
        </div>
  
        <div class="arcade-canvas-card">
          <canvas id="arcadeCanvas" width="340" height="400"></canvas>
          <!-- v140: 일시정지 · 뒤로가기 가드 · 이어하기 선택 오버레이 (게임을 리셋하지 않고 이 층만 토글) -->
          <div class="arc-pause-layer" id="arcadePauseLayer" aria-label="일시정지 오버레이"${overlay ? '' : ' hidden'}>
            ${overlay ? arcadePauseOverlayHtml(overlay, { gameTitle: game.title }) : ''}
          </div>
        </div>

        <!-- 게임별 맞춤형 하단 조작부 (엄지손가락이 게임 화면을 가리지 않는 전용 패드) -->
        <div class="arcade-control-deck" id="arcadeControlDeck" aria-label="${game.title} 하단 조작 패드"></div>
      </section>
    `;
  }

  // === 오락실 로비 모드 ===
  const highScores = state.arcadeHighScores || {};
  const playedToday = state.daily?.arcadeUnique || [];
  const rankGameId = pickDefaultRankingGameId(state, ctx.arcadeLastGameId);
  const filtered = arcadeCatFilter === 'all'
    ? ARCADE_GAMES
    : ARCADE_GAMES.filter(g => g.cat === arcadeCatFilter);

  const bonusGames = bonusIds
    .map(id => ARCADE_GAMES.find(g => g.id === id))
    .filter(Boolean);

  // v140: 저장된 미니게임 판이 있으면 로비 맨 위에 이어하기 배너를 띄운다
  const savedRun = readArcadeResume();
  const savedGame = savedRun ? ARCADE_GAMES.find(g => g.id === savedRun.gameId) : null;

  return `
    <section class="view-arcade">
      ${savedGame ? `
        <div class="arcade-resume-banner" role="status" aria-label="저장된 미니게임 이어하기">
          <span class="arres-emblem" style="background:${savedGame.bg}"><svg viewBox="0 0 36 36" aria-hidden="true">${savedGame.svg}</svg></span>
          <div class="arres-text">
            <strong class="arres-title">${savedGame.title} 하던 판이 있어요</strong>
            <small class="arres-sub">${formatNum(savedRun.score)}점 · ${formatResumeAge(savedRun.savedAt)} 저장</small>
          </div>
          <button type="button" class="arres-go" data-action="resume-arcade-saved">▶ 이어하기</button>
          <button type="button" class="arres-x" data-action="discard-arcade-save" aria-label="저장된 판 지우기" title="저장된 판 지우기">✕</button>
        </div>` : ''}

      <!-- 상단 플레이어 냥이 선택 & 랜덤 플레이 바 -->
      <div class="arcade-top-row">
        <button type="button" class="arcade-cat-picker" data-action="cycle-arcade-player-cat" title="터치하여 출전 고양이 변경">
          <img src="${getCatImgPath(playerCat.id)}" alt="${playerCatName}" class="acp-img" />
          <div class="acp-text">
            <small>출전 고양이</small>
            <span class="acp-name-row">
              <strong>${playerCatName}</strong>
              ${ownedIds.length > 1 ? '<span class="acp-switch-hint">탭하여 변경</span>' : ''}
            </span>
          </div>
        </button>

        <button type="button" class="arcade-rank-btn" data-action="open-arcade-ranking" data-game-id="${rankGameId}" title="미니게임별 TOP 10 랭킹 보기">
          <span class="arb-ico" aria-hidden="true">${nicon('trophy')}</span>
          <span>랭킹</span>
        </button>

        <button type="button" class="arcade-random-btn" data-action="random-arcade">
          ${icon('dice')}
          <span>랜덤 게임</span>
        </button>
      </div>

      <!-- 오늘의 2배 보너스 게임 3종 & 일일 히든 진행도 -->
      <div class="arcade-bonus-strip">
        <div class="abs-head">
          <span class="abs-title">${icon('star')} 오늘의 2× 보상 게임</span>
          <span class="abs-prog ${playedToday.length >= 4 ? 'done' : ''}">
            오늘 ${Math.min(4, playedToday.length)}/4종 플레이
          </span>
        </div>
        <div class="abs-chips">
          ${bonusGames.map(bg => `
            <button type="button" class="abs-game-chip" data-action="start-arcade" data-game-id="${bg.id}">
              <span class="abs-emblem" style="background:${bg.bg}">
                <svg viewBox="0 0 36 36" aria-hidden="true">${bg.svg}</svg>
              </span>
              <span class="abs-name">${bg.title}</span>
              <span class="arc-2x-tag">2×</span>
            </button>
          `).join('')}
        </div>
      </div>

      <!-- 카테고리 필터 탭 -->
      <div class="arcade-filter-tabs" role="tablist">
        ${ARCADE_CATEGORIES.map(c => `
          <button type="button"
                  class="af-tab ${arcadeCatFilter === c.id ? 'active' : ''}"
                  data-action="select-arcade-cat"
                  data-acat="${c.id}">
            ${c.label}
          </button>
        `).join('')}
      </div>

      <!-- 21종 미니게임 2열 그리드 -->
      <div class="arcade-grid">
        ${filtered.map(g => {
          const best = highScores[g.id] || 0;
          const isBonus = bonusIds.includes(g.id);
          const isPlayedToday = playedToday.includes(g.id);
          return `
            <button type="button" class="arcade-card ${isBonus ? 'is-bonus' : ''}" data-action="start-arcade" data-game-id="${g.id}">
              <div class="ac-top">
                <div class="ac-emblem" style="background:${g.bg}">
                  <svg viewBox="0 0 36 36" aria-hidden="true">${g.svg}</svg>
                </div>
                <div class="ac-badges">
                  ${isBonus ? '<span class="arc-2x-tag">2×</span>' : ''}
                  ${savedRun && savedRun.gameId === g.id ? '<span class="ac-resume-tag">⏸ 이어하기</span>' : ''}
                  ${isPlayedToday ? `<span class="ac-done-dot" title="오늘 플레이 완료">${nicon('check')}</span>` : ''}
                </div>
              </div>
              <div class="ac-title">${g.title}</div>
              <div class="ac-sub">${g.sub}</div>
              <div class="ac-foot">
                <span class="ac-ctrl">${g.control}</span>
                <span class="ac-best ${best > 0 ? 'has' : ''}">${best > 0 ? `${icon('trophy')} ${formatNum(best)}` : 'NEW'}</span>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </section>
  `;
}
