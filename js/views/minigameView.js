// 냥이네 마법의 레시피 - 수채화 애니메이션 숨은그림 찾기 & 틀린그림 찾기 뷰

import { HIDDEN_STAGES } from '../art/hiddenStages.js';
import { DIFF_STAGES } from '../art/diffStages.js';

export function renderMinigameView(ctx) {
  const { state, minigameTab, activeHiddenId, activeDiffId, hintTarget, missMarker } = ctx;

  if (activeHiddenId) return renderHiddenPlay(state, activeHiddenId, hintTarget, missMarker);
  if (activeDiffId) return renderDiffPlay(state, activeDiffId, hintTarget, missMarker);

  const hiddenDone = state.completedHidden.length;
  const diffDone = state.completedDiff.length;

  return `
    <section class="view-minigame">
      <div class="section-intro">
        <h2>🎨 동화 수채화 그림 찾기 놀이</h2>
        <p>클리어하면 셰어하우스 <strong>소망 별 ⭐</strong>과 요리 <strong>에너지 ⚡</strong>도 듬뿍 드려요!</p>
      </div>

      <div class="segmented-tabs">
        <button class="seg-btn ${minigameTab === 'hidden' ? 'active' : ''}" data-action="set-minigame-tab" data-tab="hidden">
          🔍 숨은그림 찾기 (${hiddenDone}/${HIDDEN_STAGES.length})
        </button>
        <button class="seg-btn ${minigameTab === 'diff' ? 'active' : ''}" data-action="set-minigame-tab" data-tab="diff">
          👀 틀린그림 찾기 (${diffDone}/${DIFF_STAGES.length})
        </button>
      </div>

      ${minigameTab === 'hidden' ? renderHiddenLobby(state) : renderDiffLobby(state)}
    </section>
  `;
}

function renderHiddenLobby(state) {
  return `
    <div class="stage-list">
      ${HIDDEN_STAGES.map((st, idx) => {
        const done = state.completedHidden.includes(st.id);
        const prog = (state.inProgressHidden[st.id] || []).length;
        return `
          <div class="stage-card" style="--stage-tint:${st.themeColor}">
            <div class="stage-thumb">
              <img src="${st.icon}" alt="${st.title}" class="stage-thumb-img" />
            </div>
            <div class="stage-meta">
              <div class="stage-title-row">
                <span class="stage-num">Stage ${idx + 1}</span>
                <strong>${st.title}</strong>
              </div>
              <div class="stage-sub">${st.subtitle}</div>
              <div class="stage-rewards">
                ${done
                  ? `<span class="stamp-done">👑 클리어!</span> <span class="rew-chip">재도전 ⭐+5 · ⚡+10 · 🐾+${st.replayJelly}</span>`
                  : `<span class="rew-chip">첫 보상 ⭐+18 · ⚡+20 · 🐾+${st.rewardJelly}</span>`
                }
                ${prog > 0 ? `<span class="prog-chip">진행중 ${prog}/${st.items.length}</span>` : ''}
              </div>
            </div>
            <button class="stage-play-btn" data-action="start-hidden" data-stage-id="${st.id}">
              ${prog > 0 ? '이어하기' : (done ? '다시하기' : '찾기 시작')}
            </button>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderDiffLobby(state) {
  return `
    <div class="stage-list">
      ${DIFF_STAGES.map((st, idx) => {
        const done = state.completedDiff.includes(st.id);
        const prog = (state.inProgressDiff[st.id] || []).length;
        return `
          <div class="stage-card" style="--stage-tint:${st.themeColor}">
            <div class="stage-thumb">
              <img src="${st.icon}" alt="${st.title}" class="stage-thumb-img" />
            </div>
            <div class="stage-meta">
              <div class="stage-title-row">
                <span class="stage-num">Stage ${idx + 1}</span>
                <strong>${st.title}</strong>
              </div>
              <div class="stage-sub">${st.subtitle}</div>
              <div class="stage-rewards">
                ${done
                  ? `<span class="stamp-done">👑 클리어!</span> <span class="rew-chip">재도전 ⭐+6 · ⚡+10 · 🐾+${st.replayJelly}</span>`
                  : `<span class="rew-chip">첫 보상 ⭐+20 · ⚡+20 · 🐾+${st.rewardJelly}</span>`
                }
                ${prog > 0 ? `<span class="prog-chip">진행중 ${prog}/${st.diffs.length}</span>` : ''}
              </div>
            </div>
            <button class="stage-play-btn" data-action="start-diff" data-stage-id="${st.id}">
              ${prog > 0 ? '이어하기' : (done ? '다시하기' : '찾기 시작')}
            </button>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderHiddenPlay(state, stageId, hintTarget, missMarker) {
  const stage = HIDDEN_STAGES.find(s => s.id === stageId);
  if (!stage) return '';
  const foundIds = state.inProgressHidden[stageId] || [];

  const itemsSvg = stage.items.map(item => {
    const isFound = foundIds.includes(item.id);
    const isHint = hintTarget && hintTarget.type === 'hidden' && hintTarget.id === item.id;
    const half = item.size / 2;
    return `
      <g class="hidden-item ${isFound ? 'is-found' : ''}" data-item-id="${item.id}">
        <image href="${item.img}" x="${item.x - half}" y="${item.y - half}"
               width="${item.size}" height="${item.size}"
               transform="rotate(${item.rot || 0} ${item.x} ${item.y})"
               filter="url(#itemShadow)"
               opacity="${isFound ? 0.55 : 0.94}" />
        ${isFound ? `
          <circle cx="${item.x}" cy="${item.y}" r="18" fill="rgba(126, 200, 139, 0.25)" stroke="#48A85B" stroke-width="2.8"/>
          <path d="M${item.x - 6} ${item.y} L${item.x - 1} ${item.y + 5} L${item.x + 8} ${item.y - 5}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        ` : ''}
        ${isHint ? `
          <circle cx="${item.x}" cy="${item.y}" r="23" fill="none" stroke="#FFD000" stroke-width="3.6" stroke-dasharray="6 4" class="hint-ring"/>
        ` : ''}
      </g>
    `;
  }).join('');

  const missSvg = (missMarker && missMarker.type === 'hidden') ? `
    <circle cx="${missMarker.x}" cy="${missMarker.y}" r="14" fill="none" stroke="#FF8FA3" stroke-width="2.6" class="miss-ring"/>
  ` : '';

  return `
    <section class="minigame-play">
      <div class="play-topbar">
        <button class="back-btn" data-action="exit-minigame">← 목록</button>
        <div class="play-title">
          <strong>${stage.title}</strong>
          <span class="play-count">${foundIds.length} / ${stage.items.length} 발견</span>
        </div>
        <button class="hint-btn" data-action="use-hint">💡 무료 힌트</button>
      </div>

      <div class="puzzle-frame hidden-frame">
        <svg viewBox="0 0 380 300" class="puzzle-svg" id="hiddenSvg" data-stage-id="${stage.id}">
          <defs>
            <filter id="itemShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#3E2B1E" flood-opacity="0.38"/>
            </filter>
          </defs>
          <image href="${stage.bgImg}" x="0" y="0" width="380" height="300" preserveAspectRatio="xMidYMid slice"/>
          ${itemsSvg}
          ${missSvg}
        </svg>
      </div>

      <div class="target-checklist">
        <div class="checklist-label">🔎 수채화 그림 속에서 아래 보물을 찾아 톡 눌러주세요!</div>
        <div class="target-chips">
          ${stage.items.map(item => {
            const done = foundIds.includes(item.id);
            return `
              <div class="target-chip ${done ? 'done' : ''}">
                <img src="${item.img}" alt="${item.name}" class="chip-thumb-img" />
                <span>${item.name}</span>
                ${done ? '<span class="chip-check">✓</span>' : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </section>
  `;
}

function renderDiffPanelScene(stage, isBottom) {
  const baseMarkup = (stage.baseObjects || []).map(o => `
    <image href="${o.img}" x="${o.x - o.size / 2}" y="${o.y - o.size / 2}"
           width="${o.size}" height="${o.size}" filter="url(#diffShadow)" />
  `).join('');

  const diffMarkup = stage.diffs.map(d => {
    const obj = isBottom ? d.botObj : d.topObj;
    if (!obj) return '';
    return `
      <image href="${obj.img}" x="${d.x - obj.size / 2}" y="${d.y - obj.size / 2}"
             width="${obj.size}" height="${obj.size}" filter="url(#diffShadow)" />
    `;
  }).join('');

  return `
    <defs>
      <filter id="diffShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#3E2B1E" flood-opacity="0.35"/>
      </filter>
    </defs>
    <image href="${stage.bgImg}" x="0" y="0" width="380" height="215" preserveAspectRatio="xMidYMid slice"/>
    ${baseMarkup}
    ${diffMarkup}
  `;
}

function renderDiffPlay(state, stageId, hintTarget, missMarker) {
  const stage = DIFF_STAGES.find(s => s.id === stageId);
  if (!stage) return '';
  const foundIds = state.inProgressDiff[stageId] || [];

  const renderMarkers = (panelKey) => {
    const foundCircles = stage.diffs.map(d => {
      const isFound = foundIds.includes(d.id);
      const isHint = hintTarget && hintTarget.type === 'diff' && hintTarget.id === d.id;
      return `
        ${isFound ? `
          <circle cx="${d.x}" cy="${d.y}" r="20" fill="rgba(255, 115, 150, 0.22)" stroke="#FF4D7D" stroke-width="3.2"/>
        ` : ''}
        ${isHint ? `
          <circle cx="${d.x}" cy="${d.y}" r="24" fill="none" stroke="#FFD000" stroke-width="3.6" stroke-dasharray="6 4" class="hint-ring"/>
        ` : ''}
      `;
    }).join('');

    const missSvg = (missMarker && missMarker.type === 'diff' && missMarker.panel === panelKey) ? `
      <circle cx="${missMarker.x}" cy="${missMarker.y}" r="13" fill="none" stroke="#FF8FA3" stroke-width="2.6" class="miss-ring"/>
    ` : '';

    return foundCircles + missSvg;
  };

  return `
    <section class="minigame-play">
      <div class="play-topbar">
        <button class="back-btn" data-action="exit-minigame">← 목록</button>
        <div class="play-title">
          <strong>${stage.title}</strong>
          <span class="play-count">${foundIds.length} / ${stage.diffs.length} 발견</span>
        </div>
        <button class="hint-btn" data-action="use-hint">💡 무료 힌트</button>
      </div>

      <div class="diff-stack">
        <div class="puzzle-frame diff-frame">
          <span class="diff-tag">위 그림</span>
          <svg viewBox="0 0 380 215" class="puzzle-svg diff-svg" data-diff-panel="top" data-stage-id="${stage.id}">
            ${renderDiffPanelScene(stage, false)}
            ${renderMarkers('top')}
          </svg>
        </div>

        <div class="puzzle-frame diff-frame">
          <span class="diff-tag alt">아래 그림 (다른 곳 5개!)</span>
          <svg viewBox="0 0 380 215" class="puzzle-svg diff-svg" data-diff-panel="bottom" data-stage-id="${stage.id}">
            ${renderDiffPanelScene(stage, true)}
            ${renderMarkers('bottom')}
          </svg>
        </div>
      </div>

      <div class="target-checklist">
        <div class="checklist-label">👀 위·아래 어느 그림을 눌러도 찾을 수 있어요!</div>
        <div class="target-chips">
          ${stage.diffs.map((d, i) => {
            const done = foundIds.includes(d.id);
            return `
              <div class="target-chip ${done ? 'done' : ''}">
                <span>${done ? '✓' : `${i + 1}.`}</span>
                <span>${done ? d.label : '숨겨진 차이'}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </section>
  `;
}
