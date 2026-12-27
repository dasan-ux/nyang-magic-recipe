// 냥이네 마법의 레시피 - 냥이 오락실 뷰 (21종 미니게임 로비 & 하단 전용 컨트롤 패드 플레이 화면)

import { CATS, getCatDisplayName, formatNum } from '../data.js';
import { ARCADE_CATEGORIES, ARCADE_GAMES, getTodayBonusGameIds } from '../games/arcadeCatalog.js';
import { getTodayKey } from '../art/hiddenStages.js';
import { icon } from '../art/icons.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon } from '../icons.js';
import { getCatImgPath } from '../art/cats.js';
import { pickDefaultRankingGameId } from '../arcadeRanking.js';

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
        </div>
  
        <div class="arcade-canvas-card">
          <canvas id="arcadeCanvas" width="340" height="400"></canvas>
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

  return `
    <section class="view-arcade">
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
