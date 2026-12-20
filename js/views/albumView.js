// 냥이네 마법의 레시피 - 일일 미션 · 업적 · 도감 · 쿠폰함 · 설정 뷰 (클린 스튜디오 UI)

import {
  ACHIEVEMENTS, DAILY_QUESTS, DAILY_MILESTONES, CATS, FURNITURE, COSTUMES,
  MERGE_CHAINS, HIDDEN_REWARD_POOL, FAMILY_COUPONS,
  getChefRank, getDailyHiddenProgress, getCostumeInventoryInfo, formatNum
} from '../data.js';
import { getTodayDisplayLabel, getTimeUntilMidnightLabel } from '../art/hiddenStages.js';
import { icon } from '../art/icons.js';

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
  return {
    readyDaily: readyDailyQuests + readyMilestones + hiddenReady,
    readyAchievements,
    totalReady: readyDailyQuests + readyMilestones + hiddenReady + readyAchievements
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

      ${albumSubTab === 'daily' ? renderDailyQuests(state) : ''}
      ${albumSubTab === 'achievements' ? renderAchievements(state) : ''}
      ${albumSubTab === 'stamps' ? renderStamps(state) : ''}
      ${albumSubTab === 'settings' ? renderSettings(state, ctx) : ''}
    </section>
  `;
}

function renderDailyQuests(state) {
  const dailyClaimed = state.daily?.claimedQuests || [];
  const msClaimed = state.daily?.claimedMilestones || [];
  const claimedCount = dailyClaimed.length;
  const pct = Math.min(100, Math.round((claimedCount / DAILY_QUESTS.length) * 100));
  const hp = getDailyHiddenProgress(state);

  const sorted = [...DAILY_QUESTS].sort((a, b) => {
    const aC = dailyClaimed.includes(a.id);
    const bC = dailyClaimed.includes(b.id);
    const aR = a.getVal(state) >= a.target && !aC;
    const bR = b.getVal(state) >= b.target && !bC;
    if (aR !== bR) return aR ? -1 : 1;
    if (aC !== bC) return aC ? 1 : -1;
    return 0;
  });

  return `
    <button type="button" class="daily-news-entry" data-action="open-daily-news">
      <span class="dne-ico" aria-hidden="true">📰</span>
      <span class="dne-text">
        <strong>모찌의 오늘의 신문</strong>
        <small>정치·경제·사회·스포츠·연예 이슈 5선 · 눌러서 다시 읽기</small>
      </span>
      <span class="dne-arrow" aria-hidden="true">›</span>
    </button>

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

    <div class="card daily-header-card">
      <div class="dh-top">
        <div>
          <div class="dh-date">${getTodayDisplayLabel()}</div>
          <div class="dh-sub">${getTimeUntilMidnightLabel()}</div>
        </div>
        <div class="dh-streak">
          <strong>${state.stats?.dailyStreak || 0}일 연속</strong>
          <small>올클리어 ${state.stats?.dailyAllClearCount || 0}회</small>
        </div>
      </div>

      <div class="milestone-track-wrap">
        <div class="milestone-bar-bg">
          <div class="milestone-bar-fill" style="width:${pct}%"></div>
        </div>
        <div class="milestone-chests">
          ${DAILY_MILESTONES.map(ms => {
            const unlocked = claimedCount >= ms.need;
            const claimed = msClaimed.includes(ms.id);
            const ready = unlocked && !claimed;
            return `
              <button type="button" class="chest-btn ${claimed ? 'claimed' : (ready ? 'ready' : 'locked')}"
                      data-action="claim-daily-milestone" data-ms-id="${ms.id}"
                      ${!ready ? 'disabled' : ''}>
                <span class="chest-ico">${claimed ? icon('check') : icon('gift')}</span>
                <span class="chest-need">${ms.need}개 완료</span>
                <span class="chest-rew">${claimed ? '수령됨' : (ready ? '상자 열기' : `★+${ms.rewardStars}`)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    </div>

    <div class="ach-list">
      ${sorted.map(q => {
        const cur = Math.min(q.target, q.getVal(state));
        const done = cur >= q.target;
        const claimed = dailyClaimed.includes(q.id);
        const qPct = Math.round((cur / q.target) * 100);

        return `
          <div class="ach-card ${claimed ? 'claimed' : (done ? 'ready' : '')}">
            <div class="ach-big-ico">${q.icon}</div>
            <div class="ach-info">
              <div class="ach-title">${q.title}</div>
              <div class="ach-prog-row">
                <div class="ach-prog-bg"><div class="ach-prog-fill" style="width:${qPct}%"></div></div>
                <span class="ach-prog-txt">${cur}/${q.target}</span>
              </div>
              <div class="ach-rew">★+${q.rewardStars} · 젤리+${formatNum(q.rewardJelly)} · 에너지+${q.rewardEnergy}</div>
            </div>
            <div class="ach-action-col">
              ${claimed
                ? `<span class="ach-done-txt">${icon('check')}</span>`
                : (done
                    ? `<button type="button" class="mini-btn adopt pulse-btn" data-action="claim-daily-quest" data-quest-id="${q.id}">받기</button>`
                    : `<span class="ach-lock-txt">${qPct}%</span>`)
              }
            </div>
          </div>
        `;
      }).join('')}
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

  return `
    <div class="card stats-card">
      <div class="rank-banner">
        <span class="rank-lv">Lv.${rank.lv}</span>
        <div>
          <strong>${state.settings.nickname || '주인님'} · ${rank.title}</strong>
          <div class="rank-sub">함께한 지 ${days}일째 · 연속 출석 ${state.stats.dailyStreak || 0}일</div>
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

