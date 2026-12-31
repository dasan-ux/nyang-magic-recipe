// 냥이네 마법의 레시피 - 일일 미션 · 업적 · 도감 · 쿠폰함 · 설정 뷰 (클린 스튜디오 UI)

import {
  ACHIEVEMENTS, CATS, FURNITURE, COSTUMES,
  MERGE_CHAINS, HIDDEN_REWARD_POOL, FAMILY_COUPONS,
  getChefRank, getCostumeInventoryInfo, formatNum
} from '../data.js';
import { icon } from '../art/icons.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon, niconForEmoji, iconText } from '../icons.js';
import {
  STAMP_REWARDS, BOARD_QUESTS, ALL_CLEAR_REWARD, HIDDEN_BOX_REWARD,
  getDailyBoardStatus, getDailyHiddenProgress, getTodayTaskSummary
} from '../dailyBoard.js';
import { getMsUntilKstMidnight, formatHms, getKstDateKey } from '../limitedShop.js';
import { renderZoneCodexBanner } from '../zoneCodex.js';
// v102: 마스코트 스토리 요약 배너
import { renderZoneQuestBanner } from '../zoneQuests.js';
// v109: 오늘의 부탁 카드 · 힐링 ASMR 설정
import { renderDailyFavCard, renderAsmrControls } from './cozyView.js';
// v112: ✨ 시즌 패스「계절 별빛 여정」— 일일 미션 최상단 진행 배너 · 시즌 칭호 표시
import { renderSeasonPassBanner } from './seasonPassView.js';
import { getActiveSeasonTitle } from '../seasonPass.js';
// v131: 계절·테마 숲 스킨(5종)
import { listVillageThemes, getVillageTheme } from '../villageTheme.js';
// v137: ⚡ 그래픽 품질(고화질 / 쾌적 모드) 설정
import { getGfxQuality, normalizeGfxQuality, GFX_QUALITY_ECO } from '../perfQuality.js';

export function getReadyMissionCounts(state) {
  // v113: 「오늘의 할 일」 통합 — 출석·과제·올클리어·히든 상자 미수령 수 + 업적 미수령 수
  const sum = getTodayTaskSummary(state);
  const readyAchievements = ACHIEVEMENTS.filter(
    a => a.check(state) && !(state.claimedAchievements || []).includes(a.id)
  ).length;
  return {
    readyDaily: sum.claimable,
    readyBoard: sum.status.claimableCount,
    readyAchievements,
    totalReady: sum.claimable + readyAchievements
  };
}

export function renderAlbumView(ctx) {
  const { state, albumSubTab } = ctx;
  const counts = getReadyMissionCounts(state);

  return `
    <section class="view-album">
      <div class="segmented-tabs">
        <button type="button" class="seg-btn ${albumSubTab === 'daily' ? 'active' : ''}" data-action="set-album-tab" data-tab="daily">
          오늘 할 일 ${counts.readyDaily > 0 ? `<span class="dot-badge">${counts.readyDaily}</span>` : ''}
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

// v113: 「오늘의 할 일」 — 7일 출석 + 미니 과제 4 + 올클리어 + 히든 상자를 한 카드로 통합.
// '한 화면 = 한 결정': [받을 것 모두 받기] 1버튼으로 오늘 받을 수 있는 몫을 한 번에 정산한다.

function escapeHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const BOARD_QUEST_SHORT = {
  pet_cat: '고양이 쓰다듬기 3회',
  play_arcade: '오락실 미니게임 1판',
  decor_or_shop: '꾸미기·한정 상점 1회',
  merge_or_snack: '레시피 합성·간식 주기 1회'
};

// 보상 칩 (소망 별 · 발바닥 젤리) — v127: 커스텀 아이콘
function rewardChips(r) {
  const parts = [];
  if (r.stars) parts.push(`<span class="db-chip is-star">${nicon('star')}+${formatNum(r.stars)}</span>`);
  if (r.jelly) parts.push(`<span class="db-chip is-jelly">${nicon('paw')}+${formatNum(r.jelly)}</span>`);
  return parts.join('');
}

// 퀘스트·미션 공용 가로 행: 아이콘 · 제목/진행도 · 프로그레스 바 · 보상 칩 · 우측 상태/받기 버튼
function dailyTaskRow(o) {
  const pct = Math.max(0, Math.min(100, Math.round(o.pct || 0)));
  const stateCls = o.state === 'ready' ? 'is-ready' : (o.state === 'claimed' ? 'is-claimed' : 'is-progress');
  return `
    <div class="db-row ${stateCls}${o.cls ? ' ' + o.cls : ''}"${o.attrs ? ' ' + o.attrs : ''}>
      <span class="db-row-ico" aria-hidden="true">${niconForEmoji(o.icon)}</span>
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

// v113: 오늘의 할 일 통합 카드 (구 renderDailyBoardCard + 일일 미션 6종 + 마일스톤 3종 자리)
export function renderDailyBoardCard(state, opts = {}) {
  const status = getDailyBoardStatus(state);
  const hidden = getDailyHiddenProgress(state);
  const countdown = formatHms(getMsUntilKstMidnight());
  const fxDay = opts.fxDay || 0;
  const fullCycle = status.stampCount >= STAMP_REWARDS.length;
  const streak = state.dailyBoard?.stampCount || 0;
  const allClearCount = state.stats?.dailyAllClearCount || 0;
  const claimable = status.claimableCount + (hidden.ready ? 1 : 0);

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
      <div class="${cls}" data-stamp-day="${day}" title="${day}일차 보상 · 별 ${formatNum(r.stars)} · 젤리 ${formatNum(r.jelly)}">
        <span class="db-stamp-mark" aria-hidden="true">${stamped || isNext ? nicon('paw') : '·'}</span>
        <span class="db-stamp-info">
          <span class="db-stamp-top"><span class="db-day">${day}일</span><span class="db-r-star">${nicon('star')}${formatNum(r.stars)}</span></span>
          <span class="db-r-jelly">${nicon('paw')}${formatNum(r.jelly)}</span>
        </span>
      </div>`;
  }).join('');

  // 오늘의 할 일 — 받을 수 있는 항목이 위로, 수령 완료는 흐리게 아래로
  const rows = [];

  // 1) 출석 도장 행
  {
    const day = status.claimedToday ? status.stampCount : status.nextClaimDay;
    const reward = STAMP_REWARDS[Math.max(1, day) - 1];
    let btn;
    if (status.claimedToday) btn = `<button type="button" class="db-btn is-done" disabled>완료 ${nicon('check')}</button>`;
    else btn = `<button type="button" class="db-btn is-ready" data-action="claim-board-attendance">받기</button>`;
    rows.push({
      sort: [status.claimedToday ? 2 : 0, 0],
      html: dailyTaskRow({
        cls: 'db-quest db-attend-row', attrs: 'data-today-task="attendance"',
        icon: nicon('paw'), title: `오늘 출석 도장 (${day}일차)`, count: status.claimedToday ? 1 : 0, target: 1,
        pct: status.claimedToday ? 100 : 0,
        rewards: { stars: reward.stars, jelly: reward.jelly },
        state: status.claimedToday ? 'claimed' : 'ready', btn
      })
    });
  }

  // 2) 미니 과제 4종
  status.quests.forEach((q, idx) => {
    const pct = Math.min(100, Math.round((q.count / q.target) * 100));
    const stateKey = q.claimed ? 'claimed' : (q.ready ? 'ready' : 'progress');
    const sortRank = stateKey === 'ready' ? 0 : (stateKey === 'claimed' ? 2 : 1);
    let btnHtml;
    if (q.claimed) btnHtml = `<button type="button" class="db-btn is-done" disabled>완료 ${nicon('check')}</button>`;
    else if (q.ready) btnHtml = `<button type="button" class="db-btn is-ready" data-action="claim-board-quest" data-quest-id="${q.id}">받기</button>`;
    else btnHtml = `<button type="button" class="db-btn is-wait" disabled>진행 중</button>`;
    rows.push({
      sort: [sortRank, 10 + idx],
      html: dailyTaskRow({
        cls: 'db-quest', attrs: `data-board-quest="${q.id}"`,
        icon: q.icon, title: BOARD_QUEST_SHORT[q.id] || q.title, count: q.count, target: q.target, pct,
        rewards: { stars: q.rewardStars, jelly: q.rewardJelly },
        state: stateKey, btn: btnHtml
      })
    });
  });

  // 3) 올클리어 보너스
  {
    const acState = status.allClearClaimed ? 'claimed' : (status.allClearReady ? 'ready' : 'progress');
    const acRank = acState === 'ready' ? 0 : (acState === 'claimed' ? 2 : 1);
    let acBtn;
    if (status.allClearClaimed) acBtn = `<button type="button" class="db-btn is-done" disabled>완료 ${nicon('check')}</button>`;
    else if (status.allClearReady) acBtn = `<button type="button" class="db-btn is-ready is-gold" data-action="claim-board-allclear">받기</button>`;
    else acBtn = `<button type="button" class="db-btn is-wait" disabled>${status.claimedCount}/${BOARD_QUESTS.length}</button>`;
    rows.push({
      sort: [acRank, 90],
      html: dailyTaskRow({
        cls: 'db-allclear-row',
        icon: nicon('crown'), title: '올클리어 보너스',
        count: status.claimedCount, target: BOARD_QUESTS.length,
        pct: Math.round((status.claimedCount / BOARD_QUESTS.length) * 100),
        sub: status.allClearClaimed
          ? '오늘의 올클리어 보상까지 모두 받았어요'
          : (status.allClearReady ? '과제 4개를 모두 받았어요 · 보너스를 받아 보세요' : '오늘의 과제 4개를 모두 받으면 열려요'),
        rewards: { stars: ALL_CLEAR_REWARD.stars, jelly: ALL_CLEAR_REWARD.jelly },
        state: acState, btn: acBtn
      })
    });
  }
  rows.sort((a, b) => (a.sort[0] - b.sort[0]) || (a.sort[1] - b.sort[1]));
  const questsHtml = rows.map(x => x.html).join('');

  let attendMeta;
  if (status.claimedToday) {
    attendMeta = fullCycle ? `${nicon('party')} 7일 완주! 내일부터 새 1일차` : `오늘 ${status.stampCount}일차 완료 · 내일은 ${status.stampCount + 1}일차`;
  } else {
    attendMeta = `오늘 ${status.nextClaimDay}일차`;
  }

  const claimAllDisabled = claimable <= 0;
  return `
    <div class="db-board-card" data-daily-board-card>
      <div class="db-summary">
        <div class="db-sum-main">
          <span class="db-sum-item"><span aria-hidden="true">${nicon('paw')}</span> 출석 <b>${status.stampCount}/7</b></span>
          <span class="db-sum-sep" aria-hidden="true">·</span>
          <span class="db-sum-item"><span aria-hidden="true">${nicon('target')}</span> 과제 <b>${status.claimedCount}/${BOARD_QUESTS.length}</b></span>
        </div>
        ${claimable > 0
          ? `<span class="db-sum-badge is-ready">받을 보상 ${claimable}</span>`
          : `<span class="db-sum-badge is-clear">모두 수령</span>`}
      </div>
      <div class="db-sum-sub">
        <span>한국 시간 자정까지 <strong class="db-countdown" id="dailyBoardCountdown">${countdown}</strong></span>
        <span class="db-sum-streak">${nicon('fire')} 연속 출석 ${streak}일차 · 올클리어 ${allClearCount}회</span>
      </div>

      <button type="button" class="db-claim-all-btn ${claimAllDisabled ? 'is-disabled' : ''}" data-action="claim-all-today" ${claimAllDisabled ? 'disabled' : ''}>
        ${nicon('gift')} 받을 것 모두 받기${claimable > 0 ? ` (${claimable})` : ''}
      </button>

      <div class="db-sec-head">
        <span class="db-sec-title">${nicon('paw')} 7일 출석 보드</span>
        <span class="db-sec-meta">${attendMeta}</span>
      </div>
      <div class="db-stamp-grid">${stampsHtml}</div>

      <div class="db-sec-head db-sec-divider">
        <span class="db-sec-title">${nicon('target')} 오늘의 할 일</span>
        <span class="db-sec-meta">완료 ${status.claimedCount}/${BOARD_QUESTS.length} · 같은 행동이 함께 진행돼요</span>
      </div>
      <div class="db-list">${questsHtml}</div>

      <div class="hidden-treasure-card ${hidden.ready ? 'is-ready' : (hidden.claimed ? 'is-claimed' : '')}">
        <div class="htc-top">
          <div class="htc-ico">${nicon('gift')}</div>
          <div class="htc-meta">
            <div class="htc-title">
              <strong>오늘의 히든 전설 상자</strong>
              <span class="htc-col-chip">${hidden.collectedCount}/${hidden.totalHiddenItems} 수집</span>
            </div>
            <div class="htc-conds">
              <span class="htc-cond ${hidden.gamesDone >= hidden.gamesTotal ? 'ok' : ''}">${nicon('gamepad')} 오락실 ${Math.min(hidden.gamesTotal, hidden.gamesDone)}/${hidden.gamesTotal}종</span>
              <span class="htc-cond ${hidden.missionsDone >= hidden.missionsTotal ? 'ok' : ''}">${nicon('clipboard')} 할 일 ${hidden.missionsDone}/${hidden.missionsTotal}</span>
              <span class="htc-cond">${nicon('star')}${HIDDEN_BOX_REWARD.stars} · ${nicon('paw')}${formatNum(HIDDEN_BOX_REWARD.jelly)}</span>
            </div>
          </div>
        </div>
        ${hidden.ready
          ? `<button type="button" class="htc-claim-full-btn" data-action="claim-daily-hidden">히든 전설 보물 열기</button>`
          : (hidden.claimed ? `<div class="htc-claimed-banner">${nicon('check')} 오늘의 히든 전설 획득 완료</div>` : '')
        }
      </div>
    </div>
  `;
}

function renderDailyQuests(state, ctx = {}) {
  const boardFx = ctx.dailyBoardStampFx;
  const boardFxDay = (boardFx && Date.now() - (boardFx.at || 0) < 1600) ? boardFx.day : 0;

  return `
    <!-- v112:  시즌 패스 — 오늘의 할 일 탭 최상단 진행 배너 (받을 보상이 있으면 빨간 ! 배지) -->
    ${renderSeasonPassBanner(state)}

    <!-- v113: 출석 + 미니 과제 + 올클리어 + 히든 상자를 하나로 합친 「오늘의 할 일」 카드 -->
    ${renderDailyBoardCard(state, { fxDay: boardFxDay })}

    <!-- v109: 오늘의 부탁 (보유 고양이 1마리가 취향 간식을 부탁 · KST 자정 갱신) -->
    ${renderDailyFavCard(state, { dateKey: getKstDateKey() })}

    <!-- v113: 흩어져 있던 바로가기(신문·시설 강화·사진첩·포토카드·방명록)를 한 줄로 -->
    <div class="db-quick-links" role="group" aria-label="바로가기">
      <button type="button" class="db-quick-link" data-action="open-daily-news">
        <span aria-hidden="true">${icon('news')}</span><span>오늘의 신문</span>
      </button>
      <button type="button" class="db-quick-link" data-action="open-facility-upgrade">
        <span aria-hidden="true">${icon('hammer')}</span><span>시설 강화</span>
      </button>
      <button type="button" class="db-quick-link" data-action="open-photo-album">
        <span aria-hidden="true">${icon('camera')}</span><span>사진첩</span>
      </button>
      <button type="button" class="db-quick-link" data-action="open-photo-card">
        <span aria-hidden="true">${icon('camera')}</span><span>포토카드</span>
      </button>
      <button type="button" class="db-quick-link" data-action="open-guestbook">
        <span aria-hidden="true">${icon('mail')}</span><span>방명록</span>
      </button>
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
      <span>${nicon('trophy')} 마스터 업적 달성</span>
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
              <div class="ach-rew">${nicon('star')}+${a.rewardStars || 10} · ${nicon('paw')}${formatNum(a.rewardJelly)} · ${nicon('heart')}+${a.rewardHearts}</div>
            </div>
            <div class="ach-action-col">
              ${claimed
                ? `<span class="ach-done-txt">${nicon('check')}</span>`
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
          <div class="rank-sub">함께한 지 ${days}일째 · 연속 출석 ${state.dailyBoard?.stampCount ?? state.stats.dailyStreak ?? 0}일차 (7일 주기)</div>
          ${seasonTitle ? `<div class="rank-season-title">${niconForEmoji(seasonTitle.icon || '🎖️')} ${escapeHtml(seasonTitle.name)}</div>` : ''}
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
              <div class="cp-ico">${ok ? niconForEmoji(cp.icon) : nicon('lock')}</div>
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
              <div class="hc-ico">${ok ? niconForEmoji(h.icon) : nicon('lock')}</div>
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
  // v137: 그래픽 품질 — 저장된 값(html dataset 우선) · 기본 high
  const gfxQuality = normalizeGfxQuality(ctx.gfxQuality || getGfxQuality());
  const isEco = gfxQuality === GFX_QUALITY_ECO;

  return `
    <div class="card setting-card">
      <h3>환경 설정</h3>
      <div class="setting-row nickname-row">
        <strong>고양이가 부르는 호칭</strong>
        <div class="nickname-input-wrap">
          <input type="text" id="nicknameInput" maxlength="12" value="${state.settings.nickname || '주인님'}" class="text-input"/>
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

      <div class="setting-col gfx-quality-setting-col">
        <strong>그래픽 품질 <small>즉시 전환 · 저장됨</small></strong>
        <div class="time-pills gfx-quality-pills" role="group" aria-label="그래픽 품질 선택">
          <button type="button" class="time-chip gfx-quality-chip ${isEco ? '' : 'active'}" data-action="set-gfx-quality" data-quality="high" aria-pressed="${isEco ? 'false' : 'true'}">
            ${nicon('sparkle')} 고화질
          </button>
          <button type="button" class="time-chip gfx-quality-chip ${isEco ? 'active' : ''}" data-action="set-gfx-quality" data-quality="eco" aria-pressed="${isEco ? 'true' : 'false'}">
            ${nicon('leaf')} 쾌적 모드
          </button>
        </div>
        <p class="setting-desc gfx-quality-desc">
          고화질: 눈·비·반딧불·발광·수면 반사·종이 결까지 은은한 연출을 모두 보여요.
          쾌적 모드: 종이 결·발광·빛줄기·수면 반사를 끄고 해상도를 1로 낮춰 화면 전환을 더 가볍게 해요.
        </p>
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

      <div class="setting-col theme-setting-col">
        <strong>마을 계절·테마 숲 <small>즉시 전환 · 저장됨</small></strong>
        <div class="time-pills theme-pills">
          ${listVillageThemes().map(t => `
            <button type="button" class="time-chip theme-chip ${getVillageTheme(state.settings.villageTheme).id === t.id ? 'active' : ''}" data-action="set-village-theme" data-village-theme="${t.id}">
              ${nicon(t.icon)} ${t.name}
            </button>
          `).join('')}
        </div>
        <p class="setting-desc theme-setting-desc">
          마을 배경 색조와 파티클(꽃잎·단풍·빗줄기·유령빛)이 테마에 맞게 바뀌어요.
        </p>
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

