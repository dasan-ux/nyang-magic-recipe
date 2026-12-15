// 냥이네 마법의 레시피 - 일일 미션 · 단계별 업적 · 레시피 도감 · 설정/백업 뷰

import {
  ACHIEVEMENTS, DAILY_QUESTS, DAILY_MILESTONES, CATS, FURNITURE, COSTUMES,
  MERGE_CHAINS, HIDDEN_REWARD_POOL, FAMILY_COUPONS,
  getChefRank, getDailyHiddenProgress, formatNum
} from '../data.js';
import { getTodayDisplayLabel, getTimeUntilMidnightLabel } from '../art/hiddenStages.js';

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
      <div class="segmented-tabs quad">
        <button class="seg-btn ${albumSubTab === 'daily' ? 'active' : ''}" data-action="set-album-tab" data-tab="daily">
          📋 일일 ${counts.readyDaily > 0 ? `<span class="dot-badge">${counts.readyDaily}</span>` : ''}
        </button>
        <button class="seg-btn ${albumSubTab === 'achievements' ? 'active' : ''}" data-action="set-album-tab" data-tab="achievements">
          🏆 업적 ${counts.readyAchievements > 0 ? `<span class="dot-badge">${counts.readyAchievements}</span>` : ''}
        </button>
        <button class="seg-btn ${albumSubTab === 'stamps' ? 'active' : ''}" data-action="set-album-tab" data-tab="stamps">
          📖 도감
        </button>
        <button class="seg-btn ${albumSubTab === 'settings' ? 'active' : ''}" data-action="set-album-tab" data-tab="settings">
          ⚙️ 설정
        </button>
      </div>

      ${albumSubTab === 'daily' ? renderDailyQuests(state) : ''}
      ${albumSubTab === 'achievements' ? renderAchievements(state) : ''}
      ${albumSubTab === 'stamps' ? renderStamps(state) : ''}
      ${albumSubTab === 'settings' ? renderSettings(state) : ''}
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
    <div class="hidden-treasure-card ${hp.ready ? 'is-ready' : (hp.claimed ? 'is-claimed' : '')}">
      <div class="htc-top">
        <div class="htc-ico">${hp.claimed ? '👑' : (hp.ready ? '💎' : '🎁')}</div>
        <div class="htc-meta">
          <div class="htc-title">
            <strong>✨ 오늘의 히든 전설 보상</strong>
            <span class="htc-col-chip">${hp.collectedCount}/${hp.totalHiddenItems}</span>
          </div>
          <div class="htc-desc">오늘의 그림찾기 6판 + 일일 미션 6개 모두 달성 시 상점에서 살 수 없는 <strong>히든 전설 아이템</strong> 해금!</div>
          <div class="htc-conds">
            <span class="htc-cond ${hp.puzzlesDone >= hp.puzzlesTotal ? 'ok' : ''}">🔍 그림찾기 ${hp.puzzlesDone}/${hp.puzzlesTotal}</span>
            <span class="htc-cond ${hp.missionsDone >= hp.missionsTotal ? 'ok' : ''}">📋 일일미션 ${hp.missionsDone}/${hp.missionsTotal}</span>
          </div>
        </div>
      </div>
      ${hp.ready
        ? `<button type="button" class="htc-claim-full-btn" data-action="claim-daily-hidden">💎 오늘의 히든 전설 아이템 받기! ✨</button>`
        : (hp.claimed
            ? `<div class="htc-claimed-banner">👑 오늘의 히든 전설 보상을 획득했어요! 내일 자정에 새로운 도전이 열려요</div>`
            : '')
      }
    </div>

    <div class="card daily-header-card">
      <div class="dh-top">
        <div>
          <div class="dh-date">📅 ${getTodayDisplayLabel()} 일일 미션</div>
          <div class="dh-sub">자정 초기화까지 ${getTimeUntilMidnightLabel()}</div>
        </div>
        <div class="dh-streak">
          <span class="streak-fire">🔥</span>
          <div>
            <strong>${state.stats?.dailyStreak || 0}일 연속</strong>
            <small>올클리어 ${state.stats?.dailyAllClearCount || 0}회</small>
          </div>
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
              <button class="chest-btn ${claimed ? 'claimed' : (ready ? 'ready' : 'locked')}"
                      data-action="claim-daily-milestone" data-ms-id="${ms.id}"
                      ${!ready ? 'disabled' : ''}>
                <span class="chest-ico">${claimed ? '✅' : ms.icon}</span>
                <span class="chest-need">${ms.need}개 완료</span>
                <span class="chest-rew">${claimed ? '수령됨' : (ready ? '열기!' : `⭐+${ms.rewardStars}`)}</span>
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
            <div class="ach-info">
              <div class="ach-title">${q.icon} ${q.title}</div>
              <div class="ach-desc">${q.desc}</div>
              <div class="ach-prog-row">
                <div class="ach-prog-bg"><div class="ach-prog-fill" style="width:${qPct}%"></div></div>
                <span class="ach-prog-txt">${cur}/${q.target}</span>
              </div>
              <div class="ach-rew">보상: ⭐+${q.rewardStars} · 🐾+${formatNum(q.rewardJelly)} · ⚡+${q.rewardEnergy}</div>
            </div>
            <div class="ach-action-col">
              ${claimed
                ? `<span class="ach-done-txt">✓ 완료</span>`
                : (done
                    ? `<button class="mini-btn adopt pulse-btn" data-action="claim-daily-quest" data-quest-id="${q.id}">받기!</button>`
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
  const tierMap = {
    bronze: { label: '브론즈', ico: '🥉' },
    silver: { label: '실버', ico: '🥈' },
    gold: { label: '골드', ico: '🥇' }
  };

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
      <span>🏆 달성한 마스터 업적</span>
      <strong>${claimedTotal} / ${ACHIEVEMENTS.length}</strong>
    </div>
    <div class="ach-list">
      ${sorted.map(a => {
        const cur = Math.min(a.target, a.getVal(state));
        const done = cur >= a.target;
        const claimed = state.claimedAchievements.includes(a.id);
        const pct = Math.round((cur / a.target) * 100);
        const tm = tierMap[a.tier] || tierMap.bronze;

        return `
          <div class="ach-card ${claimed ? 'claimed' : (done ? 'ready' : '')}">
            <div class="ach-info">
              <div class="ach-title">
                <span class="tier-pill ${a.tier || 'bronze'}">${tm.ico} ${tm.label}</span>
                ${a.title}
              </div>
              <div class="ach-desc">${a.desc}</div>
              <div class="ach-prog-row">
                <div class="ach-prog-bg"><div class="ach-prog-fill ${a.tier || 'bronze'}" style="width:${pct}%"></div></div>
                <span class="ach-prog-txt">${formatNum(cur)}/${formatNum(a.target)}</span>
              </div>
              <div class="ach-rew">보상: ⭐+${a.rewardStars || 10} · 🐾+${formatNum(a.rewardJelly)} · ❤️+${a.rewardHearts}</div>
            </div>
            <div class="ach-action-col">
              ${claimed
                ? `<span class="ach-done-txt">✓ 수령</span>`
                : (done
                    ? `<button class="mini-btn adopt pulse-btn" data-action="claim-ach" data-ach-id="${a.id}">보상 받기</button>`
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

  return `
    <div class="card stats-card">
      <div class="rank-banner">
        <span class="rank-lv">Lv.${rank.lv}</span>
        <div>
          <strong>${state.settings.nickname || '엄마'} · ${rank.title}</strong>
          <div class="rank-sub">함께한 지 ${days}일째 · 연속 올클리어 ${state.stats.dailyStreak || 0}일 🔥</div>
        </div>
      </div>
      <div class="stats-grid">
        <div class="stat-box"><span>배달한 주문</span><strong>${formatNum(state.stats.ordersCompleted || 0)}건</strong></div>
        <div class="stat-box"><span>고양이 가족</span><strong>${state.ownedCats.length} / ${CATS.length}</strong></div>
        <div class="stat-box"><span>숨은·틀린 클리어</span><strong>${formatNum((state.stats.hiddenClearedCount || 0) + (state.stats.diffClearedCount || 0))}회</strong></div>
        <div class="stat-box"><span>퍼펙트 클리어</span><strong>${formatNum(state.stats.perfectPuzzleCount || 0)}회</strong></div>
        <div class="stat-box"><span>수집한 가구</span><strong>${state.ownedFurniture.length} / ${FURNITURE.length}</strong></div>
        <div class="stat-box"><span>수집한 코스튬</span><strong>${Math.max(0, (state.ownedCostumes || []).filter(c => c !== 'none').length)} / ${COSTUMES.length - 1}</strong></div>
      </div>
    </div>

    <div class="card stamps-card hidden-col-card">
      <h3>💝 가족 전용 깜짝 응원 쿠폰함 (${(state.unlockedCoupons || []).length}/${FAMILY_COUPONS.length})</h3>
      <p class="setting-sub" style="margin:0 0 10px;">육아로 지친 하루, 그림찾기나 하우스 비밀 반짝이를 찾으면 남편의 깜짝 쿠폰이 열려요!</p>
      <div class="coupon-list">
        ${FAMILY_COUPONS.map(cp => {
          const ok = (state.unlockedCoupons || []).includes(cp.id);
          return `
            <div class="coupon-card ${ok ? 'ok' : ''}">
              <div class="cp-ico">${ok ? cp.icon : '🔒'}</div>
              <div class="cp-body">
                <div class="cp-title">${ok ? cp.title : '비밀 응원 쿠폰'}</div>
                <div class="cp-desc">${ok ? cp.desc : `해금 조건: ${cp.triggerLabel}`}</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card stamps-card hidden-col-card">
      <h3>💎 히든 전설 컬렉션 (${(state.unlockedHiddenItems || []).length}/${HIDDEN_REWARD_POOL.length})</h3>
      <p class="setting-sub" style="margin:0 0 10px;">오늘의 그림찾기(6판) + 일일 미션(6개)을 모두 완수하면 상점에서 살 수 없는 전설 아이템을 하나씩 획득할 수 있어요!</p>
      <div class="hidden-col-grid">
        ${HIDDEN_REWARD_POOL.map(h => {
          const ok = (state.unlockedHiddenItems || []).includes(h.id);
          return `
            <div class="hidden-col-slot ${ok ? 'ok' : ''}">
              <div class="hc-ico">${ok ? h.icon : '🔒'}</div>
              <div class="hc-name">${ok ? h.name : '???'}</div>
              <div class="hc-sub">${ok ? h.sub : (h.kind === 'costume' ? '히든 코스튬' : '히든 가구')}</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card stamps-card">
      <h3>🍲 마법의 레시피 도감 (${discovered.length}/${totalRecipes})</h3>
      ${Object.values(MERGE_CHAINS).map(ch => `
        <div class="recipe-chain-block">
          <div class="recipe-chain-title">
            <img src="./assets/items/gen_${ch.id}.png" alt="" class="chain-head-img" />
            ${ch.name}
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

function renderSettings(state) {
  const times = [
    { id: 'auto', label: '실제 시간' },
    { id: 'morning', label: '☀️ 아침' },
    { id: 'afternoon', label: '🌤️ 오후' },
    { id: 'sunset', label: '🌇 노을' },
    { id: 'night', label: '🌙 밤' }
  ];

  return `
    <div class="card setting-card">
      <h3>🎀 나만의 셰어하우스 설정</h3>
      <div class="setting-row">
        <div>
          <strong>호칭 설정</strong>
          <div class="setting-sub">고양이들이 불러주는 이름</div>
        </div>
        <div class="nickname-input-wrap">
          <input type="text" id="nicknameInput" maxlength="10" value="${state.settings.nickname || '엄마'}" class="text-input"/>
          <button class="mini-btn soft" data-action="save-nickname">저장</button>
        </div>
      </div>

      <div class="setting-row">
        <div>
          <strong>힐링 효과음</strong>
          <div class="setting-sub">아기 잘 때는 꺼둘 수 있어요</div>
        </div>
        <button class="toggle-pill ${state.settings.sound ? 'on' : ''}" data-action="toggle-sound">
          ${state.settings.sound ? '🔊 켜짐' : '🔇 꺼짐'}
        </button>
      </div>

      <div class="setting-col">
        <strong>창밖 하늘 분위기</strong>
        <div class="time-pills">
          ${times.map(t => `
            <button class="time-chip ${state.settings.timeOverride === t.id ? 'active' : ''}" data-action="set-time" data-time="${t.id}">
              ${t.label}
            </button>
          `).join('')}
        </div>
      </div>
    </div>

    <div class="card ios-guide-card">
      <h3>📱 아이폰 홈 화면에 앱처럼 설치하기</h3>
      <p class="ios-sub">APK 설치 없이 사파리(Safari)에서 바로 앱 아이콘을 만들 수 있어요!</p>
      <ol class="ios-steps">
        <li>아이폰 <strong>Safari 브라우저</strong>로 이 게임 주소에 접속해요.</li>
        <li>화면 맨 아래 가운데 <strong>공유 버튼(⬆️ 네모 위 화살표)</strong>을 눌러요.</li>
        <li>아래로 내려 <strong>[홈 화면에 추가]</strong>를 누르고 <strong>[추가]</strong>를 터치!</li>
        <li>바탕화면에 냥이 아이콘이 생겨요. 누르면 <strong>전체화면 앱</strong>으로 실행되고 데이터도 계속 누적 저장돼요!</li>
      </ol>
    </div>

    <div class="card backup-card">
      <h3>💾 게임 데이터 안전 백업 · 복원</h3>
      <p class="setting-sub">게임 데이터는 자동 누적 저장되지만, 핸드폰을 바꾸거나 기록을 안전하게 보관하고 싶을 때 백업 코드를 복사해 메모장에 저장해 두세요!</p>
      <div class="backup-actions">
        <button class="mini-btn adopt" data-action="copy-backup">📋 백업 코드 복사하기</button>
        <button class="mini-btn outline" data-action="open-restore">📥 코드로 복원하기</button>
      </div>
    </div>
  `;
}
