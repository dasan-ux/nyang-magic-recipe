// 냥이네 마법의 레시피 - 매일 바뀌는 중급 난이도 숨은그림 찾기 & 틀린그림 찾기 뷰

import {
  getDailyHiddenStages, getHiddenStageById,
  getTodayKey, getTodayDisplayLabel, getTimeUntilMidnightLabel
} from '../art/hiddenStages.js';
import { getDailyDiffStages, getDiffStageById } from '../art/diffStages.js';
import { getDailyHiddenProgress } from '../data.js';

export function renderMinigameView(ctx) {
  const { state, minigameTab, activeHiddenId, activeDiffId, hintTarget, missMarker } = ctx;
  const dateKey = state.daily?.dateKey || getTodayKey();

  if (activeHiddenId) return renderHiddenPlay(state, activeHiddenId, dateKey, hintTarget, missMarker);
  if (activeDiffId) return renderDiffPlay(state, activeDiffId, dateKey, hintTarget, missMarker);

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
            <strong>오늘의 히든 전설 아이템</strong>
            <span class="htc-col-chip">${hp.collectedCount}/${hp.totalHiddenItems} 수집</span>
          </div>
          <div class="htc-conds">
            <span class="htc-cond ${hp.puzzlesDone >= hp.puzzlesTotal ? 'ok' : ''}">🔍 그림찾기 ${hp.puzzlesDone}/${hp.puzzlesTotal}</span>
            <span class="htc-cond ${hp.missionsDone >= hp.missionsTotal ? 'ok' : ''}">📋 일일미션 ${hp.missionsDone}/${hp.missionsTotal}</span>
          </div>
        </div>
        ${hp.ready
          ? `<button type="button" class="htc-claim-btn" data-action="claim-daily-hidden">히든 열기! ✨</button>`
          : (hp.claimed
              ? `<span class="htc-done-tag">✓ 획득 완료</span>`
              : `<span class="htc-lock-tag">???</span>`)
        }
      </div>
    </div>
  `;

  return `
    <section class="view-minigame">
      <div class="daily-puzzle-banner">
        <div class="dpb-top">
          <span class="dpb-date">📅 ${getTodayDisplayLabel()} 일일 문제</span>
          <span class="dpb-timer">⏰ 새 문제까지 ${getTimeUntilMidnightLabel()}</span>
        </div>
        <h2>🎨 오늘의 수채화 그림 찾기</h2>
        <p>매일 자정 새 문제로 바뀌어요! 오답 3회 이하 <strong>퍼펙트 클리어</strong> 시 ⭐+4 추가 보너스!</p>
        <div class="dpb-progress-row">
          <div class="dpb-bar-bg">
            <div class="dpb-bar-fill" style="width:${Math.round((totalDoneToday / totalToday) * 100)}%"></div>
          </div>
          <span class="dpb-bar-txt">오늘 ${totalDoneToday}/${totalToday}</span>
        </div>
      </div>

      ${hiddenBoxHtml}

      <div class="segmented-tabs">
        <button class="seg-btn ${minigameTab === 'hidden' ? 'active' : ''}" data-action="set-minigame-tab" data-tab="hidden">
          🔍 숨은그림 (${hiddenDone}/${hiddenStages.length})
        </button>
        <button class="seg-btn ${minigameTab === 'diff' ? 'active' : ''}" data-action="set-minigame-tab" data-tab="diff">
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
      ${stages.map((st, idx) => {
        const done = completed.includes(st.id);
        const prog = (inProg[st.id] || []).length;
        return `
          <div class="stage-card ${done ? 'is-done' : ''}" style="--stage-tint:${st.themeColor}">
            <div class="stage-thumb">
              <img src="${st.icon}" alt="${st.title}" class="stage-thumb-img" />
            </div>
            <div class="stage-meta">
              <div class="stage-title-row">
                <span class="diff-badge ${st.diffClass}">${st.diffLabel}</span>
                <strong>${st.title}</strong>
              </div>
              <div class="stage-sub">${st.subtitle}</div>
              <div class="stage-rewards">
                ${done
                  ? `<span class="stamp-done">👑 오늘 완료</span> <span class="rew-chip">재도전 ⭐+${st.replayStars} · ⚡+${st.replayEnergy} · 🐾+${st.replayJelly}</span>`
                  : `<span class="rew-chip">보상 ⭐+${st.rewardStars} · ⚡+${st.rewardEnergy} · 🐾+${st.rewardJelly}</span>`
                }
                ${prog > 0 ? `<span class="prog-chip">진행중 ${prog}/${st.items.length}</span>` : ''}
              </div>
            </div>
            <button class="stage-play-btn ${done ? 'replay' : ''}" data-action="start-hidden" data-stage-id="${st.id}">
              ${prog > 0 ? '이어하기' : (done ? '다시하기' : '도전!')}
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
            <div class="stage-thumb">
              <img src="${st.icon}" alt="${st.title}" class="stage-thumb-img" />
            </div>
            <div class="stage-meta">
              <div class="stage-title-row">
                <span class="diff-badge ${st.diffClass}">${st.diffLabel}</span>
                <strong>${st.title}</strong>
              </div>
              <div class="stage-sub">${st.subtitle}</div>
              <div class="stage-rewards">
                ${done
                  ? `<span class="stamp-done">👑 오늘 완료</span> <span class="rew-chip">재도전 ⭐+${st.replayStars} · ⚡+${st.replayEnergy} · 🐾+${st.replayJelly}</span>`
                  : `<span class="rew-chip">보상 ⭐+${st.rewardStars} · ⚡+${st.rewardEnergy} · 🐾+${st.rewardJelly}</span>`
                }
                ${prog > 0 ? `<span class="prog-chip">진행중 ${prog}/${st.diffs.length}</span>` : ''}
              </div>
            </div>
            <button class="stage-play-btn ${done ? 'replay' : ''}" data-action="start-diff" data-stage-id="${st.id}">
              ${prog > 0 ? '이어하기' : (done ? '다시하기' : '도전!')}
            </button>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderHiddenPlay(state, stageId, dateKey, hintTarget, missMarker) {
  const stage = getHiddenStageById(stageId, dateKey);
  if (!stage) return '';
  const foundIds = state.daily?.inProgressHidden?.[stageId] || [];
  const hintsUsed = state.daily?.stageHintsUsed?.[stageId] || 0;
  const mistakes = state.daily?.stageMistakes?.[stageId] || 0;
  const freeLeft = Math.max(0, (stage.freeHints || 2) - hintsUsed);

  const decoysSvg = (stage.decoys || []).map(dec => {
    const half = dec.size / 2;
    return `
      <image href="${dec.img}" x="${dec.x - half}" y="${dec.y - half}"
             width="${dec.size}" height="${dec.size}"
             transform="rotate(${dec.rot || 0} ${dec.x} ${dec.y})"
             filter="url(#camoShadow)"
             opacity="${dec.opacity || 0.82}" />
    `;
  }).join('');

  const itemsSvg = stage.items.map(item => {
    const isFound = foundIds.includes(item.id);
    const isHint = hintTarget && hintTarget.type === 'hidden' && hintTarget.id === item.id;
    const half = item.size / 2;
    return `
      <g class="hidden-item ${isFound ? 'is-found' : ''}" data-item-id="${item.id}">
        <image href="${item.img}" x="${item.x - half}" y="${item.y - half}"
               width="${item.size}" height="${item.size}"
               transform="rotate(${item.rot || 0} ${item.x} ${item.y})"
               filter="url(#camoShadow)"
               opacity="${isFound ? 0.5 : (item.opacity || 0.84)}" />
        ${isFound ? `
          <circle cx="${item.x}" cy="${item.y}" r="15" fill="rgba(126, 200, 139, 0.28)" stroke="#3FA354" stroke-width="2.6"/>
          <path d="M${item.x - 5} ${item.y} L${item.x - 1} ${item.y + 4.5} L${item.x + 6.5} ${item.y - 4.5}" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
        ` : ''}
        ${isHint ? `
          <g class="paw-hint-group" transform="translate(${item.x}, ${item.y})">
            <circle cx="0" cy="0" r="22" fill="rgba(255, 215, 70, 0.16)" stroke="#FFD000" stroke-width="3.2" stroke-dasharray="6 4" class="hint-ring"/>
            <g class="cat-paw-tapper" transform="translate(8, 8)">
              <path d="M-8 6 C-12 24 -8 46 0 48 C8 46 12 24 8 6 Z" fill="#FFE6CC" stroke="#6B4F3E" stroke-width="2"/>
              <ellipse cx="0" cy="2" rx="11" ry="9.5" fill="#FFE6CC" stroke="#6B4F3E" stroke-width="2"/>
              <ellipse cx="0" cy="4" rx="5.2" ry="4" fill="#FF9EB5"/>
              <circle cx="-5.5" cy="-3.5" r="2.3" fill="#FF9EB5"/>
              <circle cx="0" cy="-5.2" r="2.3" fill="#FF9EB5"/>
              <circle cx="5.5" cy="-3.5" r="2.3" fill="#FF9EB5"/>
            </g>
          </g>
        ` : ''}
      </g>
    `;
  }).join('');

  const missSvg = (missMarker && missMarker.type === 'hidden') ? `
    <g class="miss-ring">
      <circle cx="${missMarker.x}" cy="${missMarker.y}" r="12" fill="none" stroke="#FF6B8B" stroke-width="2.4"/>
      <path d="M${missMarker.x - 4} ${missMarker.y - 4} L${missMarker.x + 4} ${missMarker.y + 4} M${missMarker.x + 4} ${missMarker.y - 4} L${missMarker.x - 4} ${missMarker.y + 4}" stroke="#FF6B8B" stroke-width="2.2" stroke-linecap="round"/>
    </g>
  ` : '';

  return `
    <section class="minigame-play">
      <div class="play-topbar">
        <button class="back-btn" data-action="exit-minigame">← 목록</button>
        <div class="play-title">
          <strong>${stage.title}</strong>
          <div class="play-sub-stats">
            <span class="play-count">${foundIds.length}/${stage.items.length} 발견</span>
            <span class="play-miss ${mistakes <= 3 ? 'perfect' : ''}">오답 ${mistakes}회${mistakes <= 3 ? ' ✨' : ''}</span>
          </div>
        </div>
        <button class="hint-btn" data-action="use-hint">
          💡 ${freeLeft > 0 ? `힌트 (${freeLeft})` : '🐾40'}
        </button>
      </div>

      <div class="puzzle-zoom-bar">
        <span>🔍 두 손가락으로 확대/이동할 수 있어요</span>
        <button type="button" class="zoom-reset-btn" data-action="reset-puzzle-zoom">1.0x 초기화</button>
      </div>

      <div class="puzzle-frame hidden-frame puzzle-zoom-viewport">
        <span class="diff-tag">${stage.diffLabel}</span>
        <svg viewBox="0 0 380 300" class="puzzle-svg zoomable-svg" id="hiddenSvg" data-stage-id="${stage.id}">
          <defs>
            <filter id="camoShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" flood-color="#4A3423" flood-opacity="0.28"/>
            </filter>
          </defs>
          <image href="${stage.bgImg}" x="0" y="0" width="380" height="300" preserveAspectRatio="xMidYMid slice"/>
          ${decoysSvg}
          ${itemsSvg}
          ${missSvg}
        </svg>
      </div>

      <div class="target-checklist">
        <div class="checklist-label">
          🔎 ${stage.silhouetteChecklist ? '실루엣과 이름을 보고 미끼를 피해 진짜 보물만 톡 눌러주세요!' : '수채화 그림 속에서 아래 보물을 찾아 톡 눌러주세요!'}
        </div>
        <div class="target-chips">
          ${stage.items.map(item => {
            const done = foundIds.includes(item.id);
            const useSil = stage.silhouetteChecklist && !done;
            return `
              <div class="target-chip ${done ? 'done' : ''}">
                <img src="${item.img}" alt="${item.name}" class="chip-thumb-img ${useSil ? 'silhouette-clue' : ''}" />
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

function renderDiffObjectSvg(x, y, obj) {
  if (!obj) return '';
  const cx = x + (obj.dx || 0);
  const cy = y + (obj.dy || 0);
  const half = obj.size / 2;
  const transforms = [];
  if (obj.flipX) {
    transforms.push(`translate(${cx}, ${cy}) scale(-1, 1) translate(${-cx}, ${-cy})`);
  }
  if (obj.rot) {
    transforms.push(`rotate(${obj.rot} ${cx} ${cy})`);
  }
  const tfAttr = transforms.length > 0 ? `transform="${transforms.join(' ')}"` : '';
  const hueStyle = obj.hue ? `style="filter: hue-rotate(${obj.hue}deg) saturate(1.18);"` : '';

  return `
    <g ${tfAttr}>
      <image href="${obj.img}" x="${cx - half}" y="${cy - half}"
             width="${obj.size}" height="${obj.size}"
             filter="url(#diffShadow)" ${hueStyle} />
    </g>
  `;
}

function renderDiffPanelScene(stage, isBottom) {
  const baseMarkup = (stage.baseObjects || []).map(o => renderDiffObjectSvg(o.x, o.y, o)).join('');

  const diffMarkup = stage.diffs.map(d => {
    const obj = isBottom ? d.botObj : d.topObj;
    return renderDiffObjectSvg(d.x, d.y, obj);
  }).join('');

  return `
    <defs>
      <filter id="diffShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1.5" stdDeviation="1.4" flood-color="#3E2B1E" flood-opacity="0.3"/>
      </filter>
    </defs>
    <image href="${stage.bgImg}" x="0" y="0" width="380" height="215" preserveAspectRatio="xMidYMid slice"/>
    ${baseMarkup}
    ${diffMarkup}
  `;
}

function renderDiffPlay(state, stageId, dateKey, hintTarget, missMarker) {
  const stage = getDiffStageById(stageId, dateKey);
  if (!stage) return '';
  const foundIds = state.daily?.inProgressDiff?.[stageId] || [];
  const hintsUsed = state.daily?.stageHintsUsed?.[stageId] || 0;
  const mistakes = state.daily?.stageMistakes?.[stageId] || 0;
  const freeLeft = Math.max(0, (stage.freeHints || 2) - hintsUsed);

  const renderMarkers = (panelKey) => {
    const foundCircles = stage.diffs.map(d => {
      const isFound = foundIds.includes(d.id);
      const isHint = hintTarget && hintTarget.type === 'diff' && hintTarget.id === d.id;
      return `
        ${isFound ? `
          <circle cx="${d.x}" cy="${d.y}" r="18" fill="rgba(255, 115, 150, 0.22)" stroke="#FF4D7D" stroke-width="3"/>
        ` : ''}
        ${isHint ? `
          <g class="paw-hint-group" transform="translate(${d.x}, ${d.y})">
            <circle cx="0" cy="0" r="22" fill="rgba(255, 215, 70, 0.16)" stroke="#FFD000" stroke-width="3.2" stroke-dasharray="6 4" class="hint-ring"/>
            <g class="cat-paw-tapper" transform="translate(8, 8)">
              <path d="M-8 6 C-12 24 -8 46 0 48 C8 46 12 24 8 6 Z" fill="#FFE6CC" stroke="#6B4F3E" stroke-width="2"/>
              <ellipse cx="0" cy="2" rx="11" ry="9.5" fill="#FFE6CC" stroke="#6B4F3E" stroke-width="2"/>
              <ellipse cx="0" cy="4" rx="5.2" ry="4" fill="#FF9EB5"/>
              <circle cx="-5.5" cy="-3.5" r="2.3" fill="#FF9EB5"/>
              <circle cx="0" cy="-5.2" r="2.3" fill="#FF9EB5"/>
              <circle cx="5.5" cy="-3.5" r="2.3" fill="#FF9EB5"/>
            </g>
          </g>
        ` : ''}
      `;
    }).join('');

    const missSvg = (missMarker && missMarker.type === 'diff' && missMarker.panel === panelKey) ? `
      <g class="miss-ring">
        <circle cx="${missMarker.x}" cy="${missMarker.y}" r="12" fill="none" stroke="#FF6B8B" stroke-width="2.4"/>
        <path d="M${missMarker.x - 4} ${missMarker.y - 4} L${missMarker.x + 4} ${missMarker.y + 4} M${missMarker.x + 4} ${missMarker.y - 4} L${missMarker.x - 4} ${missMarker.y + 4}" stroke="#FF6B8B" stroke-width="2.2" stroke-linecap="round"/>
      </g>
    ` : '';

    return foundCircles + missSvg;
  };

  return `
    <section class="minigame-play">
      <div class="play-topbar">
        <button class="back-btn" data-action="exit-minigame">← 목록</button>
        <div class="play-title">
          <strong>${stage.title}</strong>
          <div class="play-sub-stats">
            <span class="play-count">${foundIds.length}/${stage.diffs.length} 발견</span>
            <span class="play-miss ${mistakes <= 3 ? 'perfect' : ''}">오답 ${mistakes}회${mistakes <= 3 ? ' ✨' : ''}</span>
          </div>
        </div>
        <button class="hint-btn" data-action="use-hint">
          💡 ${freeLeft > 0 ? `힌트 (${freeLeft})` : '🐾40'}
        </button>
      </div>

      <div class="puzzle-zoom-bar">
        <span>🔍 두 손가락으로 확대/이동할 수 있어요</span>
        <button type="button" class="zoom-reset-btn" data-action="reset-puzzle-zoom">1.0x 초기화</button>
      </div>

      <div class="diff-stack">
        <div class="puzzle-frame diff-frame puzzle-zoom-viewport">
          <span class="diff-tag">위 그림 · ${stage.diffLabel}</span>
          <svg viewBox="0 0 380 215" class="puzzle-svg diff-svg zoomable-svg" data-diff-panel="top" data-stage-id="${stage.id}">
            ${renderDiffPanelScene(stage, false)}
            ${renderMarkers('top')}
          </svg>
        </div>

        <div class="puzzle-frame diff-frame puzzle-zoom-viewport">
          <span class="diff-tag alt">아래 그림 (다른 곳 ${stage.diffs.length}개!)</span>
          <svg viewBox="0 0 380 215" class="puzzle-svg diff-svg zoomable-svg" data-diff-panel="bottom" data-stage-id="${stage.id}">
            ${renderDiffPanelScene(stage, true)}
            ${renderMarkers('bottom')}
          </svg>
        </div>
      </div>

      <div class="target-checklist">
        <div class="checklist-label">👀 방향 반전 · 색깔 변화 · 기울기 · 위치 이동 · 작은 소품까지 꼼꼼히 찾아보세요!</div>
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
