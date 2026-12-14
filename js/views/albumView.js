// 냥이네 마법의 레시피 - 레시피 도감 · 업적 · 아이폰 설치 가이드 · 데이터 백업 뷰

import { ACHIEVEMENTS, CATS, FURNITURE, MERGE_CHAINS, formatNum } from '../data.js';
import { HIDDEN_STAGES } from '../art/hiddenStages.js';
import { DIFF_STAGES } from '../art/diffStages.js';

export function renderAlbumView(ctx) {
  const { state, albumSubTab } = ctx;

  const claimableCount = ACHIEVEMENTS.filter(a => a.check(state) && !state.claimedAchievements.includes(a.id)).length;

  return `
    <section class="view-album">
      <div class="segmented-tabs tri">
        <button class="seg-btn ${albumSubTab === 'achievements' ? 'active' : ''}" data-action="set-album-tab" data-tab="achievements">
          🏆 업적 ${claimableCount > 0 ? `<span class="dot-badge">${claimableCount}</span>` : ''}
        </button>
        <button class="seg-btn ${albumSubTab === 'stamps' ? 'active' : ''}" data-action="set-album-tab" data-tab="stamps">
          📖 레시피·도감
        </button>
        <button class="seg-btn ${albumSubTab === 'settings' ? 'active' : ''}" data-action="set-album-tab" data-tab="settings">
          ⚙️ 설정·백업
        </button>
      </div>

      ${albumSubTab === 'achievements' ? renderAchievements(state) : ''}
      ${albumSubTab === 'stamps' ? renderStamps(state) : ''}
      ${albumSubTab === 'settings' ? renderSettings(state) : ''}
    </section>
  `;
}

function renderAchievements(state) {
  const sorted = [...ACHIEVEMENTS].sort((a, b) => {
    const aClaimed = state.claimedAchievements.includes(a.id);
    const bClaimed = state.claimedAchievements.includes(b.id);
    const aReady = a.check(state) && !aClaimed;
    const bReady = b.check(state) && !bClaimed;
    if (aReady !== bReady) return aReady ? -1 : 1;
    if (aClaimed !== bClaimed) return aClaimed ? 1 : -1;
    return 0;
  });

  return `
    <div class="ach-list">
      ${sorted.map(a => {
        const done = a.check(state);
        const claimed = state.claimedAchievements.includes(a.id);
        return `
          <div class="ach-card ${claimed ? 'claimed' : (done ? 'ready' : '')}">
            <div class="ach-info">
              <div class="ach-title">${claimed ? '✅' : (done ? '🎁' : '🌱')} ${a.title}</div>
              <div class="ach-desc">${a.desc}</div>
              <div class="ach-rew">보상: ⭐+${a.rewardStars || 10} · 🐾+${formatNum(a.rewardJelly)} · ❤️+${a.rewardHearts}</div>
            </div>
            <div>
              ${claimed
                ? `<span class="ach-done-txt">수령 완료</span>`
                : (done
                    ? `<button class="mini-btn adopt" data-action="claim-ach" data-ach-id="${a.id}">보상 받기</button>`
                    : `<span class="ach-lock-txt">진행 중</span>`)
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

  return `
    <div class="card stats-card">
      <h3>🏡 셰어하우스 발자국</h3>
      <div class="stats-grid">
        <div class="stat-box"><span>함께한 날</span><strong>${days}일째</strong></div>
        <div class="stat-box"><span>배달한 주문</span><strong>${formatNum(state.stats.ordersCompleted || 0)}건</strong></div>
        <div class="stat-box"><span>고양이 가족</span><strong>${state.ownedCats.length} / ${CATS.length}</strong></div>
        <div class="stat-box"><span>수집한 가구</span><strong>${state.ownedFurniture.length} / ${FURNITURE.length}</strong></div>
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

    <div class="card stamps-card">
      <h3>🔍 숨은그림 스탬프 (${state.completedHidden.length}/${HIDDEN_STAGES.length})</h3>
      <div class="stamp-grid">
        ${HIDDEN_STAGES.map(st => {
          const ok = state.completedHidden.includes(st.id);
          return `
            <div class="stamp-item ${ok ? 'ok' : ''}">
              <img src="${st.icon}" alt="" class="stamp-thumb-img ${ok ? '' : 'silhouette'}" />
              <div class="stamp-name">${st.title}</div>
              <div class="stamp-mark">${ok ? '👑 완료' : '미완료'}</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card stamps-card">
      <h3>👀 틀린그림 스탬프 (${state.completedDiff.length}/${DIFF_STAGES.length})</h3>
      <div class="stamp-grid">
        ${DIFF_STAGES.map(st => {
          const ok = state.completedDiff.includes(st.id);
          return `
            <div class="stamp-item ${ok ? 'ok' : ''}">
              <img src="${st.icon}" alt="" class="stamp-thumb-img ${ok ? '' : 'silhouette'}" />
              <div class="stamp-name">${st.title}</div>
              <div class="stamp-mark">${ok ? '👑 완료' : '미완료'}</div>
            </div>
          `;
        }).join('')}
      </div>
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
