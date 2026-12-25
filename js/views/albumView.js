// 냥이네 마법의 레시피 - 일일 미션 · 업적 · 도감 · 쿠폰함 · 설정 뷰 (클린 스튜디오 UI)

import {
  ACHIEVEMENTS, DAILY_QUESTS, DAILY_MILESTONES, CATS, FURNITURE, COSTUMES,
  MERGE_CHAINS, HIDDEN_REWARD_POOL, FAMILY_COUPONS,
  getChefRank, getDailyHiddenProgress, getCostumeInventoryInfo, formatNum
} from '../data.js';
import { icon } from '../art/icons.js';
import { STAMP_REWARDS, BOARD_QUESTS, ALL_CLEAR_REWARD, getDailyBoardStatus, getClaimableBoardCount } from '../dailyBoard.js';
import { getMsUntilKstMidnight, formatHms, getKstDateKey } from '../limitedShop.js';
import { renderZoneCodexBanner } from '../zoneCodex.js';
// v102: 마스코트 스토리 요약 배너
import { renderZoneQuestBanner } from '../zoneQuests.js';
// v109: 오늘의 부탁 카드 · 힐링 ASMR 설정
import { renderDailyFavCard, renderAsmrControls } from './cozyView.js';
// v110: 마법 시설 강화 진입 카드
import { renderFacilityUpgradeEntry } from './facilityView.js';
// v111: 포토카드 사진첩 진입 카드
import { renderPhotoAlbumEntry } from './photoAlbumView.js';
// v112: ✨ 시즌 패스「계절 별빛 여정」— 일일 미션 최상단 진행 배너 · 시즌 칭호 표시
import { renderSeasonPassBanner } from './seasonPassView.js';
import { getActiveSeasonTitle } from '../seasonPass.js';

export function getReadyMissionCounts(state) {
  const dailyClaimed = state.daily?.claimedQuests || [];
  const msClaimed = state.daily?.claimedMilestones || [];
  const readyDailyQuests = DAILY_QUESTS.filter(
    q => q.getVal(state) >= q.target && !dailyClaimed.includes(q.id)
  ).length;
  const readyMilestones = DAILY_MILESTONES.filter(
    ms => dailyClaimed.length >= ms.need && !msClaimed.includes(ms.id)
  ).length;
  const hiddenReady = getDailyHiddenProgress(state).ready ? 1 : 0;
  const readyAchievements = ACHIEVEMENTS.filter(
    a => a.check(state) && !state.claimedAchievements.includes(a.id)
  ).length;
  // v80: 출석·퀘스트 보드(오늘 미출석 도장 + 완료한 일일 퀘스트 + 올클리어 보너스) 미수령 수도 함께 합산
  const readyBoard = getClaimableBoardCount(state);
  return {
    readyDaily: readyDailyQuests + readyMilestones + hiddenReady + readyBoard,
    readyBoard,
    readyAchievements,
    totalReady: readyDailyQuests + readyMilestones + hiddenReady + readyBoard + readyAchievements
  };
}

export function renderAlbumView(ctx) {
  const { state, albumSubTab } = ctx;
  const counts = getReadyMissionCounts(state);

  return `
    <section class="view-album">
      <div class="segmented-tabs">
        <button type="button" class="seg-btn ${albumSubTab === 'daily' ? 'active' : ''}" data-action="set-album-tab" data-tab="daily">
          일일 미션 ${counts.readyDaily > 0 ? `<span class="dot-badge">${counts.readyDaily}</span>` : ''}
        </button>
        <button type="button" class="seg-btn ${albumSubTab === 'achievements' ? 'active' : ''}" data-action="set-album-tab" data-tab="achievements">
          업적 ${counts.readyAchievements > 0 ? `<span class="dot-badge">${counts.readyAchievements}</span>` : ''}
        </button>
        <button type="button" class="seg-btn ${albumSubTab === 'stamps' ? 'active' : ''}" data-action="set-album-tab" data-tab="stamps">
          도감·쿠폰
        </button>
        <button type="button" class="seg-btn ${albumSubTab === 'settings' ? 'active' : ''}" data-action="set-album-tab" data-tab="settings">
          설정
        </button>
      </div>

      ${albumSubTab === 'daily' ? renderDailyQuests(state, ctx) : ''}
      ${albumSubTab === 'achievements' ? renderAchievements(state) : ''}
      ${albumSubTab === 'stamps' ? renderStamps(state) : ''}
      ${albumSubTab === 'settings' ? renderSettings(state, ctx) : ''}
    </section>
  `;
}

// v82: 미션 게시판 '일일 미션' 탭 — 1줄 요약 바 + 컴팩트 7일 출석 스트립 + 통합 퀘스트/미션 행
// (v80 통합 보드와 같은 데이터·보상·data-action을 그대로 쓰고 레이아웃만 정리)

function escapeHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// v82: 보드 퀘스트 짧은 제목 (긴 제목이 두 줄로 접히지 않게 한 줄로 정리)
const BOARD_QUEST_SHORT = {
  pet_cat: '고양이 쓰다듬기 3회',
  play_arcade: '오락실 미니게임 1판',
  decor_or_shop: '꾸미기·한정 상점 1회',
  merge_or_snack: '레시피 합성·간식 주기 1회'
};

// 보상 칩 (★ 소망 별 · 🐾 발바닥 젤리 · ⚡ 에너지)
function rewardChips(r) {
  const parts = [];
  if (r.stars) parts.push(`<span class="db-chip is-star">★+${formatNum(r.stars)}</span>`);
  if (r.jelly) parts.push(`<span class="db-chip is-jelly">🐾+${formatNum(r.jelly)}</span>`);
  if (r.energy) parts.push(`<span class="db-chip is-energy">⚡+${formatNum(r.energy)}</span>`);
  return parts.join('');
}

// 퀘스트·미션 공용 가로 행: 아이콘 · 제목/진행도 · 프로그레스 바 · 보상 칩 · 우측 상태/받기 버튼
function dailyTaskRow(o) {
  const pct = Math.max(0, Math.min(100, Math.round(o.pct || 0)));
  const stateCls = o.state === 'ready' ? 'is-ready' : (o.state === 'claimed' ? 'is-claimed' : 'is-progress');
  return `
    <div class="db-row ${stateCls}${o.cls ? ' ' + o.cls : ''}"${o.attrs ? ' ' + o.attrs : ''}>
      <span class="db-row-ico" aria-hidden="true">${o.icon}</span>
      <div class="db-row-main">
        <div class="db-row-top">
          <span class="db-row-title">${escapeHtml(o.title)}</span>
          <span class="db-row-prog">${o.count}/${o.target}</span>
        </div>
        <div class="db-row-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${o.target}" aria-valuenow="${Math.min(o.count, o.target)}"><span class="db-row-fill" style="width:${pct}%"></span></div>
        ${o.sub ? `<div class="db-row-sub">${o.sub}</div>` : ''}
        <div class="db-row-rew">${rewardChips(o.rewards)}</div>
      </div>
      <div class="db-row-act">${o.btn}</div>
    </div>`;
}

// v80: 7일 출석 보드 + 일일 퀘스트 4종 + 올클리어 보너스 (미션 게시판 '일일 미션' 탭 및 보드 모달 공용)
export function renderDailyBoardCard(state, opts = {}) {
  const status = getDailyBoardStatus(state);
  const countdown = formatHms(getMsUntilKstMidnight());
  const fxDay = opts.fxDay || 0;
  const fullCycle = status.stampCount >= STAMP_REWARDS.length;
  const dailyClaimed = state.daily?.claimedQuests || [];
  const missionClaimed = DAILY_QUESTS.filter(q => dailyClaimed.includes(q.id)).length;
  const counts = getReadyMissionCounts(state);
  const streak = state.stats?.dailyStreak || 0;
  const allClearCount = state.stats?.dailyAllClearCount || 0;

  // 7일 출석 스탬프 — 4+3 균등 그리드의 컴팩트 스트립 (7일차는 금빛 강조)
  const stampsHtml = STAMP_REWARDS.map((r, i) => {
    const day = i + 1;
    const stamped = i < status.stampCount;
    const isNext = !status.claimedToday && status.nextClaimDay === day;
    const cls = [
      'db-stamp',
      stamped ? 'is-stamped' : '',
      isNext ? 'is-next' : '',
      day === 7 ? 'is-day7' : '',
      fxDay === day ? 'just-stamped' : ''
    ].filter(Boolean).join(' ');
    return `
      <div class="${cls}" data-stamp-day="${day}" title="${day}일차 보상 · ★${formatNum(r.stars)} · 🐾${formatNum(r.jelly)}">
        <span class="db-stamp-mark" aria-hidden="true">${stamped || isNext ? '🐾' : '·'}</span>
        <span class="db-stamp-info">
          <span class="db-stamp-top"><span class="db-day">${day}일</span><span class="db-r-star">★${formatNum(r.stars)}</span></span>
          <span class="db-r-jelly">🐾${formatNum(r.jelly)}</span>
        </span>
      </div>`;
  }).join('');

  // 일일 퀘스트 4종 + 올클리어 보너스 — 받을 수 있는 항목이 위로, 수령 완료는 흐리게 아래로
  const questItems = status.quests.map((q, idx) => {
    const pct = Math.min(100, Math.round((q.count / q.target) * 100));
    const stateKey = q.claimed ? 'claimed' : (q.ready ? 'ready' : 'progress');
    const sortRank = stateKey === 'ready' ? 0 : (stateKey === 'claimed' ? 2 : 1);
    let btnHtml;
    if (q.claimed) btnHtml = `<button type="button" class="db-btn is-done" disabled>완료 ✓</button>`;
    else if (q.ready) btnHtml = `<button type="button" class="db-btn is-ready" data-action="claim-board-quest" data-quest-id="${q.id}">받기</button>`;
    else btnHtml = `<button type="button" class="db-btn is-wait" disabled>진행 중</button>`;
    return {
      sort: [sortRank, idx],
      html: dailyTaskRow({
        cls: 'db-quest', attrs: `data-board-quest="${q.id}"`,
        icon: q.icon, title: BOARD_QUEST_SHORT[q.id] || q.title, count: q.count, target: q.target, pct,
        rewards: { stars: q.rewardStars, jelly: q.rewardJelly },
        state: stateKey, btn: btnHtml
      })
    };
  });
  {
    const acState = status.allClearClaimed ? 'claimed' : (status.allClearReady ? 'ready' : 'progress');
    const acRank = acState === 'ready' ? 0 : (acState === 'claimed' ? 2 : 1);
    let acBtn;
    if (status.allClearClaimed) acBtn = `<button type="button" class="db-btn is-done" disabled>완료 ✓</button>`;
    else if (status.allClearReady) acBtn = `<button type="button" class="db-btn is-ready is-gold" data-action="claim-board-allclear">받기</button>`;
    else acBtn = `<button type="button" class="db-btn is-wait" disabled>${status.claimedCount}/${BOARD_QUESTS.length}</button>`;
    questItems.push({
      sort: [acRank, 90],
      html: dailyTaskRow({
        cls: 'db-allclear-row',
        icon: '👑', title: '올클리어 보너스',
        count: status.claimedCount, target: BOARD_QUESTS.length,
        pct: Math.round((status.claimedCount / BOARD_QUESTS.length) * 100),
        sub: status.allClearClaimed
          ? '오늘의 올클리어 보상까지 모두 받았어요'
          : (status.allClearReady ? '4종 퀘스트를 모두 받았어요 · 보너스를 받아 보세요' : '일일 퀘스트 4개를 모두 받으면 열려요'),
        rewards: { stars: ALL_CLEAR_REWARD.stars, jelly: ALL_CLEAR_REWARD.jelly },
        state: acState, btn: acBtn
      })
    });
  }
  questItems.sort((a, b) => (a.sort[0] - b.sort[0]) || (a.sort[1] - b.sort[1]));
  const questsHtml = questItems.map(x => x.html).join('');

  let attendBtn;
  let attendMeta;
  if (status.claimedToday) {
    attendBtn = `<button type="button" class="db-attend-btn is-done" disabled>오늘 출석 도장 완료 ✓</button>`;
    attendMeta = fullCycle
      ? '🎉 7일 완주! 내일부터 새 1일차'
      : `오늘 ${status.stampCount}일차 완료 · 내일은 ${status.stampCount + 1}일차`;
  } else {
    const reward = STAMP_REWARDS[status.nextClaimDay - 1];
    attendBtn = `<button type="button" class="db-attend-btn" data-action="claim-board-attendance">
      <span class="db-attend-main">🐾 오늘 출석 도장 받기</span>
      <span class="db-attend-sub">${status.nextClaimDay}일차 · ★${formatNum(reward.stars)} · 🐾${formatNum(reward.jelly)}</span>
    </button>`;
    attendMeta = `오늘 ${status.nextClaimDay}일차`;
  }

  return `
    <div class="db-board-card" data-daily-board-card>
      <div class="db-summary">
        <div class="db-sum-main">
          <span class="db-sum-item"><span aria-hidden="true">🐾</span> 출석 <b>${status.stampCount}/7</b></span>
          <span class="db-sum-sep" aria-hidden="true">·</span>
          <span class="db-sum-item"><span aria-hidden="true">🎯</span> 퀘스트 <b>${status.claimedCount}/${BOARD_QUESTS.length}</b></span>
          <span class="db-sum-sep" aria-hidden="true">·</span>
          <span class="db-sum-item"><span aria-hidden="true">📋</span> 미션 <b>${missionClaimed}/${DAILY_QUESTS.length}</b></span>
        </div>
        ${counts.readyDaily > 0
          ? `<span class="db-sum-badge is-ready">받을 보상 ${counts.readyDaily}</span>`
          : `<span class="db-sum-badge is-clear">모두 수령</span>`}
      </div>
      <div class="db-sum-sub">
        <span>한국 시간 자정까지 <strong class="db-countdown" id="dailyBoardCountdown">${countdown}</strong></span>
        <span class="db-sum-streak">🔥 ${streak}일 연속 · 올클리어 ${allClearCount}회</span>
      </div>

      <div class="db-sec-head">
        <span class="db-sec-title">🐾 7일 출석 보드</span>
        <span class="db-sec-meta">${attendMeta}</span>
      </div>
      <div class="db-stamp-grid">${stampsHtml}</div>
      <div class="db-attend-row">${attendBtn}</div>

      <div class="db-sec-head db-sec-divider">
        <span class="db-sec-title">🎯 오늘의 일일 퀘스트</span>
        <span class="db-sec-meta">완료 ${status.claimedCount}/${BOARD_QUESTS.length}</span>
      </div>
      <div class="db-list">${questsHtml}</div>
    </div>
  `;
}

function renderDailyQuests(state, ctx = {}) {
  const dailyClaimed = state.daily?.claimedQuests || [];
  const msClaimed = state.daily?.claimedMilestones || [];
  const claimedCount = dailyClaimed.length;
  const pct = Math.min(100, Math.round((claimedCount / DAILY_QUESTS.length) * 100));
  const hp = getDailyHiddenProgress(state);
  const boardFx = ctx.dailyBoardStampFx;
  const boardFxDay = (boardFx && Date.now() - (boardFx.at || 0) < 1600) ? boardFx.day : 0;

  // 일일 미션 6종 — 받을 수 있는 항목이 위로, 진행 중 가운데, 수령 완료는 흐리게 아래로
  const missionItems = DAILY_QUESTS.map((q, idx) => {
    const cur = Math.min(q.target, q.getVal(state));
    const done = cur >= q.target;
    const claimed = dailyClaimed.includes(q.id);
    const stateKey = claimed ? 'claimed' : (done ? 'ready' : 'progress');
    const sortRank = stateKey === 'ready' ? 0 : (stateKey === 'claimed' ? 2 : 1);
    const qPct = Math.max(0, Math.min(100, Math.round((cur / q.target) * 100)));
    let btnHtml;
    if (claimed) btnHtml = `<button type="button" class="db-btn is-done" disabled>완료 ✓</button>`;
    else if (done) btnHtml = `<button type="button" class="db-btn is-ready" data-action="claim-daily-quest" data-quest-id="${q.id}">받기</button>`;
    else btnHtml = `<button type="button" class="db-btn is-wait" disabled>진행 중</button>`;
    return {
      sort: [sortRank, idx],
      html: dailyTaskRow({
        cls: 'db-mission', attrs: `data-daily-quest="${q.id}"`,
        icon: q.icon, title: q.title, count: cur, target: q.target, pct: qPct,
        rewards: { stars: q.rewardStars, jelly: q.rewardJelly, energy: q.rewardEnergy },
        state: stateKey, btn: btnHtml
      })
    };
  });
  missionItems.sort((a, b) => (a.sort[0] - b.sort[0]) || (a.sort[1] - b.sort[1]));
  const missionsHtml = missionItems.map(x => x.html).join('');

  const milestonesHtml = DAILY_MILESTONES.map(ms => {
    const unlocked = claimedCount >= ms.need;
    const claimed = msClaimed.includes(ms.id);
    const ready = unlocked && !claimed;
    const cls = claimed ? 'is-claimed' : (ready ? 'is-ready' : 'is-locked');
    return `
      <button type="button" class="db-ms ${cls}" data-action="claim-daily-milestone" data-ms-id="${ms.id}" ${!ready ? 'disabled' : ''}>
        <span class="db-ms-ico" aria-hidden="true">${claimed ? icon('check') : icon('gift')}</span>
        <span class="db-ms-body">
          <span class="db-ms-need">${ms.need}개 완료</span>
          <span class="db-ms-rew">${claimed ? '수령됨' : (ready ? '상자 열기' : `★+${formatNum(ms.rewardStars)} · 🐾+${formatNum(ms.rewardJelly)}`)}</span>
        </span>
      </button>`;
  }).join('');

  return `
    <!-- v112: ✨ 시즌 패스 — 일일 미션 탭 최상단 진행 배너 (받을 보상이 있으면 빨간 ! 배지) -->
    ${renderSeasonPassBanner(state)}

    <button type="button" class="daily-news-entry" data-action="open-daily-news">
      <span class="dne-ico" aria-hidden="true">📰</span>
      <span class="dne-text">
        <strong>모찌의 오늘의 신문</strong>
        <small>정치·경제·사회·스포츠·연예 이슈 5선 · 눌러서 다시 읽기</small>
      </span>
      <span class="dne-arrow" aria-hidden="true">›</span>
    </button>

    <!-- v80: 출석·퀘스트 보드를 미션 게시판 '일일 미션' 탭에 통합 (v82: 컴팩트 재정렬) -->
    ${renderDailyBoardCard(state, { fxDay: boardFxDay })}

    <!-- v109: 오늘의 부탁 (보유 고양이 1마리가 취향 간식을 부탁 · KST 자정 갱신) -->
    ${renderDailyFavCard(state, { dateKey: getKstDateKey() })}

    <!-- v110: 마법 시설 강화 진입 카드 -->
    ${renderFacilityUpgradeEntry(state)}

    <!-- v111: 포토카드 사진첩 진입 카드 -->
    ${renderPhotoAlbumEntry(state)}

    <div class="db-panel db-mission-panel">
      <div class="db-sec-head">
        <span class="db-sec-title">📋 오늘의 일일 미션</span>
        <span class="db-sec-meta">완료 ${claimedCount}/${DAILY_QUESTS.length} · 같은 행동으로 함께 진행돼요</span>
      </div>

      <div class="db-ms-track-wrap">
        <div class="db-ms-track"><span style="width:${pct}%"></span></div>
        <div class="db-ms-row">${milestonesHtml}</div>
      </div>

      <div class="db-list">${missionsHtml}</div>

      <div class="hidden-treasure-card ${hp.ready ? 'is-ready' : (hp.claimed ? 'is-claimed' : '')}">
        <div class="htc-top">
          <div class="htc-ico">${icon('gift')}</div>
          <div class="htc-meta">
            <div class="htc-title">
              <strong>오늘의 히든 전설 상자</strong>
              <span class="htc-col-chip">${hp.collectedCount}/${hp.totalHiddenItems} 수집</span>
            </div>
            <div class="htc-conds">
              <span class="htc-cond ${hp.gamesDone >= hp.gamesTotal ? 'ok' : ''}">${icon('gamepad')} 오락실 ${Math.min(hp.gamesTotal, hp.gamesDone)}/${hp.gamesTotal}종</span>
              <span class="htc-cond ${hp.missionsDone >= hp.missionsTotal ? 'ok' : ''}">${icon('mission')} 미션 ${hp.missionsDone}/${hp.missionsTotal}</span>
            </div>
          </div>
        </div>
        ${hp.ready
          ? `<button type="button" class="htc-claim-full-btn" data-action="claim-daily-hidden">히든 전설 보물 열기</button>`
          : (hp.claimed ? `<div class="htc-claimed-banner">${icon('check')} 오늘의 히든 전설 획득 완료</div>` : '')
        }
      </div>
    </div>
  `;
}

function renderAchievements(state) {
  const tierLabel = { bronze: 'B', silver: 'S', gold: 'G' };

  const sorted = [...ACHIEVEMENTS].sort((a, b) => {
    const aClaimed = state.claimedAchievements.includes(a.id);
    const bClaimed = state.claimedAchievements.includes(b.id);
    const aReady = a.check(state) && !aClaimed;
    const bReady = b.check(state) && !bClaimed;
    if (aReady !== bReady) return aReady ? -1 : 1;
    if (aClaimed !== bClaimed) return aClaimed ? 1 : -1;
    return 0;
  });

  const claimedTotal = state.claimedAchievements.filter(id => ACHIEVEMENTS.some(a => a.id === id)).length;

  return `
    <div class="ach-summary-bar">
      <span>${icon('trophy')} 마스터 업적 달성</span>
      <strong>${claimedTotal} / ${ACHIEVEMENTS.length}</strong>
    </div>
    <div class="ach-list">
      ${sorted.map(a => {
        const cur = Math.min(a.target, a.getVal(state));
        const done = cur >= a.target;
        const claimed = state.claimedAchievements.includes(a.id);
        const pct = Math.round((cur / a.target) * 100);
        const tier = a.tier || 'bronze';

        return `
          <div class="ach-card ${claimed ? 'claimed' : (done ? 'ready' : '')}">
            <div class="ach-tier-medal ${tier}">${tierLabel[tier] || 'B'}</div>
            <div class="ach-info">
              <div class="ach-title">${a.title}</div>
              <div class="ach-desc">${a.desc}</div>
              <div class="ach-prog-row">
                <div class="ach-prog-bg"><div class="ach-prog-fill ${tier}" style="width:${pct}%"></div></div>
                <span class="ach-prog-txt">${formatNum(cur)}/${formatNum(a.target)}</span>
              </div>
              <div class="ach-rew">★+${a.rewardStars || 10} · 젤리+${formatNum(a.rewardJelly)} · 하트+${a.rewardHearts}</div>
            </div>
            <div class="ach-action-col">
              ${claimed
                ? `<span class="ach-done-txt">${icon('check')}</span>`
                : (done
                    ? `<button type="button" class="mini-btn adopt pulse-btn" data-action="claim-ach" data-ach-id="${a.id}">받기</button>`
                    : `<span class="ach-lock-txt">${pct}%</span>`)
              }
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderStamps(state) {
  const days = Math.max(1, Math.floor((Date.now() - (state.stats.firstPlayedAt || Date.now())) / (1000 * 3600 * 24)) + 1);
  const discovered = state.discoveredRecipes || [];
  const totalRecipes = Object.values(MERGE_CHAINS).reduce((acc, c) => acc + c.items.length, 0);
  const rank = getChefRank(state);
  const ownedCostumeTypes = COSTUMES.filter(c => c.id !== 'none' && getCostumeInventoryInfo(c.id, state).owned > 0).length;
  const totalBestSum = Object.values(state.arcadeHighScores || {}).reduce((acc, v) => acc + (v || 0), 0);
  // v112: 시즌 패스에서 해금한 시즌 칭호 배지 (게시판 랭크 배너에 표시)
  const seasonTitle = getActiveSeasonTitle(state);

  return `
    ${renderZoneCodexBanner(state)}
    ${renderZoneQuestBanner(state)}
    <div class="card stats-card">
      <div class="rank-banner">
        <span class="rank-lv">Lv.${rank.lv}</span>
        <div>
          <strong>${state.settings.nickname || '주인님'} · ${rank.title}</strong>
          <div class="rank-sub">함께한 지 ${days}일째 · 연속 출석 ${state.stats.dailyStreak || 0}일</div>
          ${seasonTitle ? `<div class="rank-season-title">${seasonTitle.icon || '🎖️'} ${escapeHtml(seasonTitle.name)}</div>` : ''}
        </div>
      </div>
      <div class="stats-grid">
        <div class="stat-box"><span>주문 배달</span><strong>${formatNum(state.stats.ordersCompleted || 0)}</strong></div>
        <div class="stat-box"><span>고양이 가족</span><strong>${state.ownedCats.length}/${CATS.length}</strong></div>
        <div class="stat-box"><span>오락실 플레이</span><strong>${formatNum(state.stats.arcadePlays || 0)}회</strong></div>
        <div class="stat-box"><span>오락실 총점</span><strong>${formatNum(totalBestSum)}</strong></div>
        <div class="stat-box"><span>인테리어</span><strong>${state.ownedFurniture.length}/${FURNITURE.length}</strong></div>
        <div class="stat-box"><span>코스튬 수집</span><strong>${ownedCostumeTypes}/${COSTUMES.length - 1}</strong></div>
      </div>
    </div>

    <div class="card stamps-card hidden-col-card">
      <h3>가족 깜짝 응원 쿠폰함 <span>${(state.unlockedCoupons || []).length}/${FAMILY_COUPONS.length}</span></h3>
      <div class="coupon-list">
        ${FAMILY_COUPONS.map(cp => {
          const ok = (state.unlockedCoupons || []).includes(cp.id);
          return `
            <div class="coupon-card ${ok ? 'ok' : ''}">
              <div class="cp-ico">${ok ? cp.icon : icon('lock')}</div>
              <div class="cp-body">
                <div class="cp-title">${ok ? cp.title : '비밀 응원 쿠폰'}</div>
                <div class="cp-desc">${ok ? cp.desc : cp.triggerLabel}</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card stamps-card hidden-col-card">
      <h3>히든 전설 컬렉션 <span>${(state.unlockedHiddenItems || []).length}/${HIDDEN_REWARD_POOL.length}</span></h3>
      <div class="hidden-col-grid">
        ${HIDDEN_REWARD_POOL.map(h => {
          const ok = (state.unlockedHiddenItems || []).includes(h.id);
          const qty = h.kind === 'costume' ? getCostumeInventoryInfo(h.id, state).owned : (ok ? 1 : 0);
          return `
            <div class="hidden-col-slot ${ok ? 'ok' : ''}">
              <div class="hc-ico">${ok ? h.icon : icon('lock')}</div>
              <div class="hc-name">${ok ? `${h.name}${qty > 1 ? ` ×${qty}` : ''}` : '???'}</div>
              <div class="hc-sub">${ok ? h.sub : (h.kind === 'costume' ? '전설 의상' : '전설 가구')}</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card stamps-card">
      <h3>마법 레시피 도감 <span>${discovered.length}/${totalRecipes}</span></h3>
      ${Object.values(MERGE_CHAINS).map(ch => `
        <div class="recipe-chain-block">
          <div class="recipe-chain-title">
            <img src="./assets/items/gen_${ch.id}.png" alt="" class="chain-head-img" />
            <span>${ch.name}</span>
          </div>
          <div class="recipe-chain-row">
            ${ch.items.map(it => {
              const ok = discovered.includes(it.id);
              return `
                <div class="recipe-slot ${ok ? 'ok' : ''}" style="--slot-tint:${ch.tint}">
                  <img src="./assets/items/${it.id}.png" alt="${ok ? it.name : '미발견'}" class="rs-img ${ok ? '' : 'silhouette'}" />
                  <span class="rs-name">${ok ? it.name : `Lv.${it.level}`}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderSettings(state, ctx = {}) {
  const times = [
    { id: 'auto', label: '실시간' },
    { id: 'morning', label: '아침' },
    { id: 'afternoon', label: '오후' },
    { id: 'sunset', label: '노을' },
    { id: 'night', label: '밤하늘' }
  ];

  const soundThemes = [
    { id: 'cozy', label: '포근한 느낌' },
    { id: 'dynamic', label: '역동적인 느낌' },
    { id: 'lively', label: '활기찬 느낌' }
  ];
  const curTheme = state.settings.soundTheme || 'cozy';
  const geoEnabled = ctx.geoEnabled !== false;
  const geoMessage = ctx.geoSettingMessage || '';

  return `
    <div class="card setting-card">
      <h3>환경 설정</h3>
      <div class="setting-row">
        <strong>고양이가 부르는 호칭</strong>
        <div class="nickname-input-wrap">
          <input type="text" id="nicknameInput" maxlength="10" value="${state.settings.nickname || '주인님'}" class="text-input"/>
          <button type="button" class="mini-btn soft" data-action="save-nickname">저장</button>
        </div>
      </div>

      <div class="setting-row">
        <strong>배경음 · 효과음</strong>
        <button type="button" class="toggle-pill ${state.settings.sound ? 'on' : ''}" data-action="toggle-sound">
          ${state.settings.sound ? `${icon('soundOn')} 켜짐` : `${icon('soundOff')} 꺼짐`}
        </button>
      </div>

      <div class="setting-col">
        <strong>사운드 분위기 선택</strong>
        <div class="time-pills">
          ${soundThemes.map(st => `
            <button type="button" class="time-chip ${curTheme === st.id ? 'active' : ''}" data-action="set-sound-theme" data-sound-theme="${st.id}">
              ${st.label}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="setting-col asmr-setting-col">
        ${renderAsmrControls(ctx.asmrMode || 'off')}
      </div>

      <div class="setting-col">
        <strong>하우스 시간대</strong>
        <div class="time-pills">
          ${times.map(t => `
            <button type="button" class="time-chip ${state.settings.timeOverride === t.id ? 'active' : ''}" data-action="set-time" data-time="${t.id}">
              ${t.label}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="setting-col geo-setting-col">
        <div class="setting-row geo-setting-row">
          <strong>위치 정보 <small>오늘의 날씨</small></strong>
          <button type="button" class="toggle-pill geo-toggle ${geoEnabled ? 'on' : ''}" data-action="toggle-geo" aria-pressed="${geoEnabled ? 'true' : 'false'}">
            ${geoEnabled ? '켜짐' : '꺼짐'}
          </button>
        </div>
        <p class="setting-desc geo-setting-desc">
          켜면 현재 위치의 오늘 날씨를 보여 드려요. 끄면 기본 위치(경기도 부천시 소사동)로 표시되며, 위치 정보는 날씨 표시 외에 저장·사용되지 않아요.
        </p>
        ${geoMessage ? `<p class="setting-desc geo-setting-note" role="status">${geoMessage}</p>` : ''}
      </div>
    </div>

    <div class="card backup-card">
      <h3>세이브 백업 · 복원</h3>
      <div class="backup-actions">
        <button type="button" class="mini-btn adopt" data-action="copy-backup">백업 코드 복사</button>
        <button type="button" class="mini-btn outline" data-action="open-restore">코드로 복원</button>
      </div>
    </div>

    <div class="card ios-guide-card">
      <h3>홈 화면에 앱으로 추가</h3>
      <ol class="ios-steps">
        <li>브라우저 메뉴 또는 Safari 하단 <strong>공유</strong> 버튼을 누릅니다.</li>
        <li><strong>홈 화면에 추가</strong>를 선택하면 전체화면 앱으로 실행됩니다.</li>
      </ol>
    </div>
  `;
}

