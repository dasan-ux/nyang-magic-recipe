// 냥이네 마법의 레시피 v123 — 오락실 미니게임 TOP 10 랭킹 모달 뷰 (순수 HTML 문자열)
//
// - 상태(status): 'loading' | 'ready' | 'fallback'
// - 1위 🥇 · 2위 🥈 · 3위 🥉 · 4~10위 숫자
// - 내 기록(isMe)은 강조 행 + '나' 배지로 표시합니다.
// - 다른 사람 닉네임은 밖에서 들어온 값이므로 렌더링 전에 HTML 이스케이프합니다.

import { formatNum } from '../data.js';
import { ARCADE_GAMES } from '../games/arcadeCatalog.js';
import { icon } from '../art/icons.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon } from '../icons.js';
import { formatAchievedDate, rankMedal, ARCADE_RANKING_TOP_N } from '../arcadeRanking.js';
// v125: 리본형 타이틀 배너
import { ribbonTitle } from '../viewChrome.js';

export function escapeRankingHtml(raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function rankingFallbackMessage(code) {
  if (code === 'not_configured') return '랭킹 서버를 준비하고 있어요. 조금만 기다려 주세요!';
  if (code === 'not_ready') return '랭킹을 준비하고 있어요. 곧 열려요!';
  if (code === 'network') return '인터넷 연결을 확인하고 다시 시도해 주세요.';
  return '랭킹을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
}

export function renderRankingRows(rankings, nowMs = Date.now()) {
  return (rankings || []).map((e) => {
    const rank = Number(e.rank) || 0;
    const medal = rankMedal(rank);
    const podium = rank >= 1 && rank <= 3;
    const nick = escapeRankingHtml(e.nickname || '손님');
    const date = formatAchievedDate(e.updatedAt, nowMs);
    return `
      <li class="ar-row ${e.isMe ? 'is-me' : ''} ${podium ? 'is-podium' : ''}" data-rank="${rank}" data-is-me="${e.isMe ? 'true' : 'false'}">
        <span class="ar-rank ${podium ? 'is-medal' : ''}" aria-label="${rank}위">${medal}</span>
        <span class="ar-nick">
          <span class="ar-nick-text">${nick}</span>
          ${e.isMe ? '<span class="ar-me-tag">나</span>' : ''}
        </span>
        <span class="ar-score">${formatNum(e.score)}<small>점</small></span>
        <span class="ar-date">${date}</span>
      </li>
    `;
  }).join('');
}

export function renderArcadeRankingModal(m, ctx = {}) {
  const game = ARCADE_GAMES.find((g) => g.id === m.gameId) || ARCADE_GAMES[0];
  const status = m.status || 'loading';
  const rankings = Array.isArray(m.rankings) ? m.rankings : [];
  const localBest = Number(ctx.localBest) || 0;
  const nicknameUnset = Boolean(ctx.nicknameUnset);
  const nowMs = Number(ctx.nowMs) || Date.now();

  let bodyHtml = '';
  if (status === 'loading') {
    bodyHtml = `
      <div class="ar-state ar-loading" role="status" aria-live="polite">
        <span class="ar-dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span>랭킹 불러오는 중…</span>
      </div>
    `;
  } else if (status === 'ready' && rankings.length > 0) {
    bodyHtml = `<ol class="ar-list" aria-label="${escapeRankingHtml(game.title)} TOP 10">${renderRankingRows(rankings, nowMs)}</ol>`;
  } else if (status === 'ready') {
    bodyHtml = `
      <div class="ar-state ar-empty">
        <span class="ar-empty-emoji" aria-hidden="true">${nicon('paw')}</span>
        <strong>아직 기록이 없어요!</strong>
        <p>첫 1등에 도전해 보세요!</p>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="ar-state ar-fallback">
        <span class="ar-empty-emoji" aria-hidden="true">${nicon('trophy')}</span>
        <strong>${rankingFallbackMessage(m.code)}</strong>
        ${localBest > 0
          ? `<p>내 최고 기록은 ${formatNum(localBest)}점이에요.</p>`
          : '<p>기록은 기기에 저장되니 플레이는 그대로 즐겨 주세요.</p>'}
        <button type="button" class="ar-retry-btn" data-action="reload-arcade-ranking">다시 시도</button>
      </div>
    `;
  }

  let footHtml = '';
  if (status === 'ready') {
    if (Number(m.myRank) > 0) {
      const outside = Number(m.myRank) > ARCADE_RANKING_TOP_N ? ' · TOP 10 밖' : '';
      footHtml += `<div class="ar-myrank">내 순위 <b>${m.myRank}위</b> · ${Math.max(Number(m.total) || 0, Number(m.myRank))}명 참가${outside}</div>`;
    } else {
      footHtml += '<div class="ar-myrank is-empty">이 게임에 아직 내 기록이 없어요 · 한 판 플레이하면 자동으로 올라가요</div>';
    }
  }
  if (localBest > 0) {
    footHtml += `<div class="ar-localbest">내 최고 기록 <b>${formatNum(localBest)}점</b></div>`;
  }
  if (nicknameUnset) {
    footHtml += '<div class="ar-nick-note">닉네임을 정하면 랭킹에 내 이름이 보여요. <span>기록 게시판 › 설정 › 고양이가 부르는 호칭</span></div>';
  }

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card arcade-rank-card" role="dialog" aria-modal="true" aria-label="오락실 TOP 10 랭킹">
        <div class="ar-head">
          ${ribbonTitle('오락실 TOP 10', { icon: nicon('trophy'), cls: 'v125-ribbon-modal' })}
          <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${icon('close')}</button>
        </div>
        <div class="ar-sub">${escapeRankingHtml(game.title)}</div>

        <div class="ar-tabs-wrap">
          <div class="ar-game-pills" role="tablist" aria-label="미니게임 선택">
            ${ARCADE_GAMES.map((g) => `
              <button type="button" role="tab" aria-selected="${g.id === game.id ? 'true' : 'false'}"
                      class="ar-pill ${g.id === game.id ? 'active' : ''}"
                      data-action="select-arcade-rank-game" data-game-id="${g.id}">${escapeRankingHtml(g.title)}</button>
            `).join('')}
          </div>
        </div>

        <div class="ar-body-wrap"><div class="ar-body">${bodyHtml}</div></div>

        ${footHtml ? `<div class="ar-foot">${footHtml}</div>` : ''}
      </div>
    </div>
  `;
}
