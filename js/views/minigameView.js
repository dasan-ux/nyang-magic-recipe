// 냥이네 마법의 레시피 - 정통 일러스트 숨은그림 찾기 (그림책·실루엣·수수께끼) & 틀린그림 찾기 (시계·액자·전구·화분·창밖) 뷰

import {
  getDailyHiddenStages, getHiddenStageById,
  getTodayKey, getTodayDisplayLabel, getTimeUntilMidnightLabel
} from '../art/hiddenStages.js';
import { getDailyDiffStages, getDiffStageById } from '../art/diffStages.js';
import { renderHiddenIconSvg, renderDiffFeatureSvg } from '../art/puzzleArt.js';
import { getDailyHiddenProgress } from '../data.js';

export function renderMinigameView(ctx) {
  const { state, minigameTab, activeHiddenId, activeDiffId, hintTarget, missMarker, hitBurst } = ctx;
  const dateKey = state.daily?.dateKey || getTodayKey();

  if (activeHiddenId) return renderHiddenPlay(state, activeHiddenId, dateKey, hintTarget, missMarker, hitBurst);
  if (activeDiffId) return renderDiffPlay(state, activeDiffId, dateKey, hintTarget, missMarker, hitBurst);

  const hiddenStages = getDailyHiddenStages(dateKey);
  const diffStages = getDailyDiffStages(dateKey);
  const hiddenDone = (state.daily?.completedHidden || []).length;
  const diffDone = (state.daily?.completedDiff || []).length;
  const totalToday = hiddenStages.length + diffStages.length;
  const totalDoneToday = hiddenDone + diffDone;
  const hp = getDailyHiddenProgress(state);

  const hiddenBoxHtml = `
    <div class="hidden-treasure-card ${hp.ready ? 'is-ready' : (hp.claimed ? 'is-claimed' : '')}">
      <div class="htc-top">
        <div class="htc-ico">${hp.claimed ? '👑' : (hp.ready ? '💎' : '🎁')}</div>
        <div class="htc-meta">
          <div class="htc-title">
            <strong>히든 전설 보물</strong>
            <span class="htc-col-chip">${hp.collectedCount}/${hp.totalHiddenItems}</span>
          </div>
          <div class="htc-conds">
            <span class="htc-cond ${hp.puzzlesDone >= hp.puzzlesTotal ? 'ok' : ''}">🔍 ${hp.puzzlesDone}/${hp.puzzlesTotal}</span>
            <span class="htc-cond ${hp.missionsDone >= hp.missionsTotal ? 'ok' : ''}">📋 ${hp.missionsDone}/${hp.missionsTotal}</span>
          </div>
        </div>
        ${hp.ready
          ? `<button type="button" class="htc-claim-btn" data-action="claim-daily-hidden">열기 ✨</button>`
          : (hp.claimed
              ? `<span class="htc-done-tag">✓ 완료</span>`
              : `<span class="htc-lock-tag">???</span>`)
        }
      </div>
    </div>
  `;

  return `
    <section class="view-minigame">
      <div class="daily-puzzle-banner compact">
        <div class="dpb-top">
          <span class="dpb-date">📅 ${getTodayDisplayLabel()}</span>
          <span class="dpb-timer">⏰ ${getTimeUntilMidnightLabel()}</span>
        </div>
        <div class="dpb-progress-row">
          <div class="dpb-bar-bg">
            <div class="dpb-bar-fill" style="width:${Math.round((totalDoneToday / totalToday) * 100)}%"></div>
          </div>
          <span class="dpb-bar-txt">오늘 ${totalDoneToday}/${totalToday}</span>
        </div>
      </div>

      ${hiddenBoxHtml}

      <div class="segmented-tabs">
        <button type="button" class="seg-btn ${minigameTab === 'hidden' ? 'active' : ''}" data-action="set-minigame-tab" data-tab="hidden">
          🔍 숨은그림 (${hiddenDone}/${hiddenStages.length})
        </button>
        <button type="button" class="seg-btn ${minigameTab === 'diff' ? 'active' : ''}" data-action="set-minigame-tab" data-tab="diff">
          👀 틀린그림 (${diffDone}/${diffStages.length})
        </button>
      </div>

      ${minigameTab === 'hidden' ? renderHiddenLobby(state, hiddenStages) : renderDiffLobby(state, diffStages)}
    </section>
  `;
}

function renderHiddenLobby(state, stages) {
  const completed = state.daily?.completedHidden || [];
  const inProg = state.daily?.inProgressHidden || {};

  return `
    <div class="stage-list">
      ${stages.map((st) => {
        const done = completed.includes(st.id);
        const prog = (inProg[st.id] || []).length;
        return `
          <div class="stage-card ${done ? 'is-done' : ''}" style="--stage-tint:${st.themeColor}">
            <div class="stage-thumb big-emoji">${st.icon}</div>
            <div class="stage-meta">
              <div class="stage-title-row">
                <span class="diff-badge ${st.diffClass}">${st.diffLabel}</span>
                <strong>${st.title}</strong>
              </div>
              <div class="stage-sub">${st.modeLabel} · ${st.items.length}개</div>
              <div class="stage-rewards">
                ${done
                  ? `<span class="stamp-done">👑 완료</span> <span class="rew-chip">⭐+${st.replayStars} ⚡+${st.replayEnergy}</span>`
                  : `<span class="rew-chip">⭐+${st.rewardStars} · ⚡+${st.rewardEnergy} · 🐾+${st.rewardJelly}</span>`
                }
                ${prog > 0 ? `<span class="prog-chip">${prog}/${st.items.length}</span>` : ''}
              </div>
            </div>
            <button type="button" class="stage-play-btn ${done ? 'replay' : ''}" data-action="start-hidden" data-stage-id="${st.id}">
              ${prog > 0 ? '이어서' : (done ? '재도전' : '도전!')}
            </button>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderDiffLobby(state, stages) {
  const completed = state.daily?.completedDiff || [];
  const inProg = state.daily?.inProgressDiff || {};

  return `
    <div class="stage-list">
      ${stages.map((st) => {
        const done = completed.includes(st.id);
        const prog = (inProg[st.id] || []).length;
        return `
          <div class="stage-card ${done ? 'is-done' : ''}" style="--stage-tint:${st.themeColor}">
            <div class="stage-thumb big-emoji">${st.icon}</div>
            <div class="stage-meta">
              <div class="stage-title-row">
                <span class="diff-badge ${st.diffClass}">${st.diffLabel}</span>
                <strong>${st.title}</strong>
              </div>
              <div class="stage-sub">${st.subtitle}</div>
              <div class="stage-rewards">
                ${done
                  ? `<span class="stamp-done">👑 완료</span> <span class="rew-chip">⭐+${st.replayStars} ⚡+${st.replayEnergy}</span>`
                  : `<span class="rew-chip">⭐+${st.rewardStars} · ⚡+${st.rewardEnergy} · 🐾+${st.rewardJelly}</span>`
                }
                ${prog > 0 ? `<span class="prog-chip">${prog}/${st.diffs.length}</span>` : ''}
              </div>
            </div>
            <button type="button" class="stage-play-btn ${done ? 'replay' : ''}" data-action="start-diff" data-stage-id="${st.id}">
              ${prog > 0 ? '이어서' : (done ? '재도전' : '도전!')}
            </button>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderLivesHearts(lives, maxLives = 5) {
  let out = '';
  for (let i = 0; i < maxLives; i++) {
    out += `<span class="life-heart ${i < lives ? 'on' : 'off'}">${i < lives ? '❤️' : '🤍'}</span>`;
  }
  return out;
}

function renderPawHintSvg(x, y) {
  return `
    <g class="paw-hint-group" transform="translate(${x}, ${y})">
      <circle cx="0" cy="0" r="21" fill="rgba(255, 215, 70, 0.16)" stroke="#FFD000" stroke-width="3.2" stroke-dasharray="6 4" class="hint-ring"/>
      <g class="cat-paw-tapper" transform="translate(8, 8)">
        <path d="M-8 6 C-12 24 -8 46 0 48 C8 46 12 24 8 6 Z" fill="#FFE6CC" stroke="#6B4F3E" stroke-width="2"/>
        <ellipse cx="0" cy="2" rx="11" ry="9.5" fill="#FFE6CC" stroke="#6B4F3E" stroke-width="2"/>
        <ellipse cx="0" cy="4" rx="5.2" ry="4" fill="#FF9EB5"/>
        <circle cx="-5.5" cy="-3.5" r="2.3" fill="#FF9EB5"/>
        <circle cx="0" cy="-5.2" r="2.3" fill="#FF9EB5"/>
        <circle cx="5.5" cy="-3.5" r="2.3" fill="#FF9EB5"/>
      </g>
    </g>
  `;
}

function renderHitBurstSvg(burst) {
  if (!burst) return '';
  return `
    <g class="hit-sparkle-burst" transform="translate(${burst.x}, ${burst.y})">
      <circle cx="0" cy="0" r="22" fill="none" stroke="#FFE066" stroke-width="3"/>
      <text x="-16" y="-12" font-size="13">✨</text>
      <text x="10" y="-14" font-size="11">⭐</text>
      <text x="12" y="14" font-size="13">✨</text>
      <text x="-16" y="14" font-size="11">💛</text>
    </g>
  `;
}

function renderHiddenPlay(state, stageId, dateKey, hintTarget, missMarker, hitBurst) {
  const stage = getHiddenStageById(stageId, dateKey);
  if (!stage) return '';
  const foundIds = state.daily?.inProgressHidden?.[stageId] || [];
  const hintsUsed = state.daily?.stageHintsUsed?.[stageId] || 0;
  const maxLives = stage.maxLives || 5;
  const lives = typeof state.daily?.stageLives?.[stageId] === 'number' ? state.daily.stageLives[stageId] : maxLives;
  const combo = state.daily?.stageCombo?.[stageId] || 0;
  const freeLeft = Math.max(0, (stage.freeHints || 2) - hintsUsed);

  const decoysSvg = (stage.decoys || []).map(dec => `
    <g transform="translate(${dec.x}, ${dec.y}) rotate(${dec.rot || 0}) scale(${dec.scale || 0.65})"
       filter="url(#camoShadow)" opacity="${dec.opacity || 0.84}">
      ${dec.svg}
    </g>
  `).join('');

  const itemsSvg = stage.items.map(item => {
    const isFound = foundIds.includes(item.id);
    const isHint = hintTarget && hintTarget.type === 'hidden' && hintTarget.id === item.id;
    return `
      <g class="hidden-item ${isFound ? 'is-found' : ''}" data-item-id="${item.id}">
        <g transform="translate(${item.x}, ${item.y}) rotate(${item.rot || 0}) scale(${item.scale || 0.68})"
           filter="url(#camoShadow)" opacity="${isFound ? 0.45 : (item.opacity || 0.88)}">
          ${item.svg}
        </g>
        ${isFound ? `
          <circle cx="${item.x}" cy="${item.y}" r="14" fill="rgba(110, 200, 130, 0.28)" stroke="#3FA354" stroke-width="2.6"/>
          <path d="M${item.x - 5} ${item.y} L${item.x - 1} ${item.y + 4.5} L${item.x + 6.5} ${item.y - 4.5}" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
        ` : ''}
        ${isHint ? renderPawHintSvg(item.x, item.y) : ''}
      </g>
    `;
  }).join('');

  const missSvg = (missMarker && missMarker.type === 'hidden') ? `
    <g class="miss-ring">
      <circle cx="${missMarker.x}" cy="${missMarker.y}" r="12" fill="none" stroke="#FF6B8B" stroke-width="2.4"/>
      <path d="M${missMarker.x - 4} ${missMarker.y - 4} L${missMarker.x + 4} ${missMarker.y + 4} M${missMarker.x + 4} ${missMarker.y - 4} L${missMarker.x - 4} ${missMarker.y + 4}" stroke="#FF6B8B" stroke-width="2.2" stroke-linecap="round"/>
    </g>
  ` : '';

  const burstSvg = (hitBurst && hitBurst.type === 'hidden') ? renderHitBurstSvg(hitBurst) : '';

  const checklistHtml = stage.mode === 'riddle'
    ? `
      <div class="riddle-list">
        ${stage.items.map(item => {
          const done = foundIds.includes(item.id);
          return `
            <div class="riddle-chip ${done ? 'done' : ''}">
              ${done
                ? `${renderHiddenIconSvg(item.svg, 'chip-svg-icon')} <strong>${item.name}</strong> <span class="chip-check">✓</span>`
                : `<span class="riddle-q">❓</span> <span>${item.riddle}</span>`
              }
            </div>
          `;
        }).join('')}
      </div>
    `
    : `
      <div class="target-chips">
        ${stage.items.map(item => {
          const done = foundIds.includes(item.id);
          const useSil = stage.mode === 'silhouette' && !done;
          return `
            <div class="target-chip ${done ? 'done' : ''}">
              ${renderHiddenIconSvg(item.svg, `chip-svg-icon ${useSil ? 'silhouette-clue' : ''}`)}
              <span>${item.name}</span>
              ${done ? '<span class="chip-check">✓</span>' : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;

  return `
    <section class="minigame-play">
      <div class="play-topbar">
        <button type="button" class="back-btn" data-action="exit-minigame">←</button>
        <div class="play-title">
          <div class="play-lives-row">
            ${renderLivesHearts(lives, maxLives)}
            <span class="play-count">${foundIds.length}/${stage.items.length}</span>
            ${combo >= 2 ? `<span class="play-combo-chip">🔥${combo}</span>` : ''}
          </div>
        </div>
        <button type="button" class="hint-btn" data-action="use-hint">
          🐾 ${freeLeft > 0 ? freeLeft : '40'}
        </button>
      </div>

      <div class="puzzle-zoom-bar">
        <span class="mode-pill ${stage.diffClass}">${stage.modeLabel}</span>
        <button type="button" class="zoom-reset-btn" data-action="reset-puzzle-zoom">🔍 1.0x</button>
      </div>

      <div class="puzzle-frame hidden-frame puzzle-zoom-viewport">
        <svg viewBox="0 0 380 300" class="puzzle-svg zoomable-svg" id="hiddenSvg" data-stage-id="${stage.id}">
          <defs>
            <filter id="camoShadow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" flood-color="#4A3423" flood-opacity="0.32"/>
            </filter>
          </defs>
          <image href="${stage.bgImg}" x="0" y="0" width="380" height="300" preserveAspectRatio="xMidYMid slice"/>
          ${decoysSvg}
          ${itemsSvg}
          ${missSvg}
          ${burstSvg}
        </svg>
      </div>

      <div class="target-checklist">
        ${checklistHtml}
      </div>
    </section>
  `;
}

function renderCatDiffObj(x, y, obj) {
  if (!obj) return '';
  const half = obj.size / 2;
  const tf = obj.flipX ? `transform="translate(${x}, ${y}) scale(-1, 1) translate(${-x}, ${-y})"` : '';
  return `
    <g ${tf}>
      <image href="${obj.img}" x="${x - half}" y="${y - half}"
             width="${obj.size}" height="${obj.size}" filter="url(#diffShadow)" />
    </g>
  `;
}

function renderDiffPanelScene(stage, isBottom) {
  const catsMarkup = (stage.baseCats || []).map(c => renderCatDiffObj(c.x, c.y, c)).join('')
    + (stage.diffCats || []).map(dc => renderCatDiffObj(dc.x, dc.y, isBottom ? dc.botObj : dc.topObj)).join('');

  const featuresMarkup = (stage.features || []).map(feat => {
    const variant = (isBottom && feat.isDiff) ? 1 : 0;
    return renderDiffFeatureSvg(feat, variant);
  }).join('');

  return `
    <defs>
      <filter id="diffShadow" x="-25%" y="-25%" width="150%" height="150%">
        <feDropShadow dx="0" dy="1.5" stdDeviation="1.3" flood-color="#3E2B1E" flood-opacity="0.30"/>
      </filter>
    </defs>
    <image href="${stage.bgImg}" x="0" y="0" width="380" height="215" preserveAspectRatio="xMidYMid slice"/>
    ${featuresMarkup}
    ${catsMarkup}
  `;
}

function renderDiffPlay(state, stageId, dateKey, hintTarget, missMarker, hitBurst) {
  const stage = getDiffStageById(stageId, dateKey);
  if (!stage) return '';
  const foundIds = state.daily?.inProgressDiff?.[stageId] || [];
  const hintsUsed = state.daily?.stageHintsUsed?.[stageId] || 0;
  const maxLives = stage.maxLives || 5;
  const lives = typeof state.daily?.stageLives?.[stageId] === 'number' ? state.daily.stageLives[stageId] : maxLives;
  const combo = state.daily?.stageCombo?.[stageId] || 0;
  const freeLeft = Math.max(0, (stage.freeHints || 2) - hintsUsed);

  const renderMarkers = (panelKey) => {
    const foundCircles = stage.diffs.map(d => {
      const isFound = foundIds.includes(d.id);
      const isHint = hintTarget && hintTarget.type === 'diff' && hintTarget.id === d.id;
      return `
        ${isFound ? `<circle cx="${d.x}" cy="${d.y}" r="17" fill="rgba(255, 115, 150, 0.22)" stroke="#FF4D7D" stroke-width="3"/>` : ''}
        ${isHint ? renderPawHintSvg(d.x, d.y) : ''}
      `;
    }).join('');

    const missSvg = (missMarker && missMarker.type === 'diff' && missMarker.panel === panelKey) ? `
      <g class="miss-ring">
        <circle cx="${missMarker.x}" cy="${missMarker.y}" r="12" fill="none" stroke="#FF6B8B" stroke-width="2.4"/>
        <path d="M${missMarker.x - 4} ${missMarker.y - 4} L${missMarker.x + 4} ${missMarker.y + 4} M${missMarker.x + 4} ${missMarker.y - 4} L${missMarker.x - 4} ${missMarker.y + 4}" stroke="#FF6B8B" stroke-width="2.2" stroke-linecap="round"/>
      </g>
    ` : '';

    const burstSvg = (hitBurst && hitBurst.type === 'diff') ? renderHitBurstSvg(hitBurst) : '';

    return foundCircles + missSvg + burstSvg;
  };

  return `
    <section class="minigame-play">
      <div class="play-topbar">
        <button type="button" class="back-btn" data-action="exit-minigame">←</button>
        <div class="play-title">
          <div class="play-lives-row">
            ${renderLivesHearts(lives, maxLives)}
            <span class="play-count">${foundIds.length}/${stage.diffs.length}</span>
            ${combo >= 2 ? `<span class="play-combo-chip">🔥${combo}</span>` : ''}
          </div>
        </div>
        <button type="button" class="hint-btn" data-action="use-hint">
          🐾 ${freeLeft > 0 ? freeLeft : '40'}
        </button>
      </div>

      <div class="puzzle-zoom-bar">
        <span class="mode-pill ${stage.diffClass}">${stage.diffLabel} · ${stage.diffs.length}곳</span>
        <button type="button" class="zoom-reset-btn" data-action="reset-puzzle-zoom">🔍 1.0x</button>
      </div>

      <div class="diff-stack">
        <div class="puzzle-frame diff-frame puzzle-zoom-viewport">
          <span class="diff-tag">A</span>
          <svg viewBox="0 0 380 215" class="puzzle-svg diff-svg zoomable-svg" data-diff-panel="top" data-stage-id="${stage.id}">
            ${renderDiffPanelScene(stage, false)}
            ${renderMarkers('top')}
          </svg>
        </div>

        <div class="puzzle-frame diff-frame puzzle-zoom-viewport">
          <span class="diff-tag alt">B</span>
          <svg viewBox="0 0 380 215" class="puzzle-svg diff-svg zoomable-svg" data-diff-panel="bottom" data-stage-id="${stage.id}">
            ${renderDiffPanelScene(stage, true)}
            ${renderMarkers('bottom')}
          </svg>
        </div>
      </div>

      <div class="target-checklist">
        <div class="target-chips">
          ${stage.diffs.map((d, i) => {
            const done = foundIds.includes(d.id);
            return `
              <div class="target-chip ${done ? 'done' : ''}">
                <span>${done ? '✓' : `${i + 1}`}</span>
                <span>${done ? d.label : '???'}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </section>
  `;
}
