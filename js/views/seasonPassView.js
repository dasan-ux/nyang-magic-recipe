// 냥이네 마법의 레시피 - v112 ✨ 시즌 패스「계절 별빛 여정」뷰
// 미션 게시판 최상단 진행 배너(받을 보상 ! 배지) · 전용 모달(헤더·진행 바·모두 받기·연동 칩·10단계 트랙·칭호/프레임 요약)
// 중앙 마을 원목·양피지 갈색톤(#8B5E3C 계열) + 은은한 골드/별빛 포인트

import { icon } from '../art/icons.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon, niconForEmoji } from '../icons.js';
import { formatNum } from '../data.js';
// v125: 리본형 타이틀 배너
import { ribbonTitle } from '../viewChrome.js';
import {
  SEASON_POINTS, SEASON_FRAME_LABEL,
  getSeasonPassStatus
} from '../seasonPass.js';

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ===== 미션 게시판 일일 미션 탭 최상단 진행 배너 =====
export function renderSeasonPassBanner(state, opts = {}) {
  const st = getSeasonPassStatus(state, opts.now);
  if (!st) return '';
  const s = st.season;
  const hasClaim = st.claimableCount > 0;
  const nextTxt = st.isSeasonComplete ? '10단계 완주! 보상을 확인해 보세요' : `다음 단계까지 ${formatNum(st.pointsToNext)}pt`;
  return `
    <button type="button" class="sp-banner ${hasClaim ? 'has-claim' : ''}" data-action="open-season-pass"
            aria-label="${esc(String(s.name || '').replace(/^[^\p{L}\p{N}]+\s*/u, ''))} 시즌 패스 열기 (Lv.${st.level}/${st.totalTiers}, 받을 보상 ${st.claimableCount}개)">
      <span class="sp-banner-ico" aria-hidden="true">${niconForEmoji(s.icon || '🎄')}</span>
      <span class="sp-banner-body">
        <span class="sp-banner-top">
          <strong>${nicon('sparkle')} 시즌 패스 · ${esc(s.shortName)}</strong>
          <span class="sp-banner-dday">${esc(st.ddayLabel)}</span>
        </span>
        <span class="sp-banner-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${st.totalTiers}" aria-valuenow="${st.tiersReached}"><span style="width:${st.overallPct}%"></span></span>
        <span class="sp-banner-meta"><b>Lv.${st.level} / ${st.totalTiers}</b> · ${formatNum(st.points)}pt · ${esc(nextTxt)}</span>
      </span>
      ${hasClaim ? `<span class="sp-banner-badge" aria-label="받을 시즌 보상 ${st.claimableCount}개">!</span>` : ''}
      <span class="sp-banner-arrow" aria-hidden="true">›</span>
    </button>`;
}

// ===== 시즌 패스 전용 모달 =====
export function renderSeasonPassModal(state, opts = {}) {
  const st = getSeasonPassStatus(state, opts.now);
  if (!st) return '';
  const s = st.season;
  const fxTier = Number(opts.fxTier) || 0;
  const titles = st.unlockedTitles || [];
  const frames = st.unlockedFrames || [];
  const maxPoints = st.thresholds[st.totalTiers - 1];
  // v126: 부제 축약 — 미니 시즌은 "8일 한정 미니 시즌 · D-4"로 한 줄에 깔끔하게
  const headSubText = s.type === 'mini' ? `${st.totalDays}일 한정 미니 시즌` : esc(s.tagline);
  // v127: 시즌 이름 앞의 이모지(🎄 등)는 리본 커스텀 아이콘으로, 이름은 텍스트만
  const cleanSeasonName = String(s.name || '').replace(/^[^\p{L}\p{N}]+\s*/u, '');

  const tracksHtml = st.tiers.map(t => {
    const stateKey = t.claimed ? 'claimed' : (t.claimable ? 'claimable' : 'locked');
    const btn = t.claimed
      ? `<button type="button" class="sp-tier-btn is-done" disabled>${nicon('check')} 수령 완료</button>`
      : (t.claimable
        ? `<button type="button" class="sp-tier-btn is-gold" data-action="claim-season-tier" data-tier="${t.tier}">받기</button>`
        : `<button type="button" class="sp-tier-btn is-wait" disabled>${nicon('lock')} ${formatNum(t.threshold)}pt</button>`);
    const miniPct = t.earned ? 100 : Math.max(0, Math.min(100, Math.round((st.points / t.threshold) * 100)));
    return `
      <div class="sp-tier is-${stateKey}${fxTier === t.tier ? ' just-claimed' : ''}" data-sp-tier="${t.tier}" data-state="${stateKey}">
        <span class="sp-tier-lv" aria-hidden="true"><small>Lv.</small>${t.tier}</span>
        <span class="sp-tier-body">
          <span class="sp-tier-top">
            <span class="sp-tier-name"><span class="sp-tier-ico" aria-hidden="true">${niconForEmoji(t.icon)}</span>${esc(t.name)}</span>
            <span class="sp-tier-need">${formatNum(t.threshold)}pt</span>
          </span>
          <span class="sp-tier-desc">${esc(t.desc)}</span>
          ${t.earned ? '' : `<span class="sp-tier-bar" aria-hidden="true"><span style="width:${miniPct}%"></span></span>`}
        </span>
        <span class="sp-tier-act">${btn}</span>
      </div>`;
  }).join('');

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card season-pass-modal" role="dialog" aria-label="시즌 패스">
        <div class="sp-head">
          <div class="sp-head-title">
            ${ribbonTitle(esc(cleanSeasonName), { icon: niconForEmoji(s.icon || '🎄'), cls: 'v125-ribbon-modal' })}
            <div class="sp-head-sub">${headSubText} · <strong>${esc(st.ddayLabel)}</strong>${st.daysLeft > 0 ? '' : ' (오늘 마지막 날)'}</div>
          </div>
          <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${icon('close')}</button>
        </div>

        <div class="sp-progress-card">
          <div class="sp-progress-top">
            <div class="sp-level"><small>현재 단계</small><strong>Lv.${st.level} <span>/ ${st.totalTiers}</span></strong></div>
            <div class="sp-points"><strong>${formatNum(st.points)}<small> pt</small></strong><span>${st.isSeasonComplete ? '시즌 완주!' : `다음 단계까지 ${formatNum(st.pointsToNext)}pt`}</span></div>
          </div>
          <div class="sp-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${st.totalTiers}" aria-valuenow="${st.tiersReached}"><span style="width:${st.overallPct}%"></span></div>
          <div class="sp-progress-foot"><span>${formatNum(st.tiersReached)} / ${st.totalTiers}단계 달성</span><span>${formatNum(st.points)} / ${formatNum(maxPoints)}pt</span></div>
          <button type="button" class="sp-claim-all ${st.claimableCount > 0 ? 'is-ready' : ''}" data-action="claim-season-all" ${st.claimableCount > 0 ? '' : 'disabled'}>
            ${nicon('sparkle')} 모두 받기${st.claimableCount > 0 ? ` (${st.claimableCount})` : ''}
          </button>
        </div>

        <div class="sp-rules" aria-label="시즌 포인트 적립 안내">
          <span class="sp-rule is-link">${nicon('mail')} 오늘의 부탁 +${SEASON_POINTS.favRequest}</span>
          <span class="sp-rule is-link">${nicon('rain')} 날씨 손님 +${SEASON_POINTS.weatherGuest}</span>
          <span class="sp-rule is-link">${nicon('gear')} 시설 강화 +${SEASON_POINTS.facilityUpgrade}</span>
          <span class="sp-rule is-link">${nicon('camera')} 사진 추억 +${SEASON_POINTS.photoMemory}</span>
          <span class="sp-rule">${nicon('paw')} 출석 +${SEASON_POINTS.attendance} · 오늘의 할 일 +${SEASON_POINTS.boardQuest} · 존 활동 +${SEASON_POINTS.zoneActivity}</span>
        </div>

        <div class="sp-collection">
          <div class="sp-collection-title">내 시즌 보상 배지</div>
          <div class="sp-badge-row">
            ${titles.length
              ? titles.map(t => `<span class="sp-badge is-title">${niconForEmoji(t.icon || '🎖️')} ${esc(t.name)}</span>`).join('')
              : `<span class="sp-badge is-empty">${nicon('medal-ribbon')} Lv.8 칭호</span>`}
            ${frames.length
              ? frames.map(f => `<span class="sp-badge is-frame">${nicon('sparkle')} ${esc(f.label || SEASON_FRAME_LABEL)}</span>`).join('')
              : `<span class="sp-badge is-empty">${nicon('sparkle')} Lv.10 ${esc(SEASON_FRAME_LABEL)}</span>`}
          </div>
        </div>

        <div class="sp-track-head">
          <strong>${nicon('gift')} 무료 보상 트랙</strong>
          <span>${st.claimedCount} / ${st.totalTiers} 수령 완료</span>
        </div>
        <div class="sp-track">${tracksHtml}</div>

        <div class="sp-foot">시즌이 바뀌면 진행도는 새로 시작되고, 받은 칭호·액자는 그대로 남아요</div>
      </div>
    </div>`;
}

// ===== 크리스마스 트리 모달 안의 시즌 패스 연결 버튼 =====
export function renderChristmasSeasonPassButton(state, opts = {}) {
  const st = getSeasonPassStatus(state, opts.now);
  if (!st) return '';
  const hasClaim = st.claimableCount > 0;
  return `
    <button type="button" class="xmas-sp-btn" data-action="open-season-pass" aria-label="시즌 패스 보기 (Lv.${st.level}/${st.totalTiers})">
      <span aria-hidden="true">${nicon('sparkle')}</span>
      <span>겨울 별빛 시즌 패스 보기</span>
      <span class="xmas-sp-btn-meta">Lv.${st.level}/${st.totalTiers} · ${st.ddayLabel}</span>
      ${hasClaim ? `<span class="sp-banner-badge" aria-label="받을 시즌 보상 ${st.claimableCount}개">!</span>` : ''}
    </button>`;
}

// ===== 시즌 보상 수령 토스트/모달 요약 =====
export function summarizeSeasonClaimResult(res) {
  const parts = [];
  if (!res) return '';
  if (res.jelly) parts.push(`🐾 +${formatNum(res.jelly)}`);
  if (res.stars) parts.push(`★ +${formatNum(res.stars)}`);
  if (res.energy) parts.push(`⚡ +${formatNum(res.energy)}`);
  if (res.hearts) parts.push(`♥ +${formatNum(res.hearts)}`);
  if (res.affection) parts.push(`전체 냥이 호감도 +${res.affection}`);
  if (Array.isArray(res.titles) && res.titles.length) parts.push(`🎖️ 칭호 '${res.titles.map(t => t.name).join(' / ')}'`);
  if (Array.isArray(res.frames) && res.frames.length) parts.push(`✨ ${res.frames.map(f => f.label).join(' / ')}`);
  return parts.join(' · ');
}
