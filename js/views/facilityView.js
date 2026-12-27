// 냥이네 마법의 레시피 - v110 마법 시설 강화 UI (수채화 크림·원목 갈색톤)
//  · 마을 입구 랜드마크 · 미션 게시판 진입 카드 · 존 메뉴 타일 · 전용 강화 모달
//  · 신규 무거운 PNG 없이 레벨 칩(골드/실버/브론즈 별)과 원목 카드로 시각화

import { formatNum } from '../data.js';
import { icon } from '../art/icons.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon, niconForEmoji } from '../icons.js';
import {
  FACILITY_DEFS, FACILITY_MAX_LEVEL, FACILITY_GROUP_LABELS,
  getFacilityDef, getFacilityLevel, getFacilityUpgradeCost, canUpgradeFacility, isFacilityLocked,
  getFacilityCpsPct, getFacilityMaxEnergyBonus, getFacilityEnergyRecoveryInfo,
  getFacilityEffectLines, getTotalFacilityLevels, getTotalFacilityUpgrades
} from '../facilityUpgrade.js';

function escapeHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function levelTier(level) {
  if (level >= 7) return 'gold';
  if (level >= 5) return 'silver';
  return 'bronze';
}

// 시설 1장 카드 (모달 내부)
export function renderFacilityCard(state, def, opts = {}) {
  const level = getFacilityLevel(state, def.id);
  const isMax = level >= FACILITY_MAX_LEVEL;
  const locked = isFacilityLocked(state, def.id);
  const check = canUpgradeFacility(state, def.id);
  const cost = isMax ? 0 : getFacilityUpgradeCost(def.id, level);
  const curLines = getFacilityEffectLines(def.id, level, state);
  const nextLines = isMax ? [] : getFacilityEffectLines(def.id, level + 1, state);
  const tier = levelTier(level);
  const just = opts.justUpgraded && opts.justUpgraded.id === def.id && (Date.now() - (opts.justUpgraded.at || 0) < 1800);
  const pips = Array.from({ length: FACILITY_MAX_LEVEL }, (_, i) => {
    const on = i < level;
    return `<span class="fu-pip ${on ? 'on' : ''} ${on && level >= 7 ? 'gold' : ''}"></span>`;
  }).join('');

  let footHtml;
  if (isMax) {
    footHtml = `<div class="fu-card-foot"><button type="button" class="fu-btn is-max" disabled>최대 레벨 ${nicon('check')}</button></div>`;
  } else if (locked) {
    footHtml = `<div class="fu-card-foot"><button type="button" class="fu-btn is-locked" disabled>${icon('lock')} 잠긴 존</button></div>`;
  } else {
    const poor = check.reason === 'cost';
    footHtml = `<div class="fu-card-foot">
      ${poor ? `<span class="fu-missing">${nicon('paw')} ${formatNum(check.missing || 0)} 더 필요</span>` : ''}
      <button type="button" class="fu-btn ${poor ? 'is-poor' : ''}" data-action="upgrade-facility" data-facility-id="${def.id}">${icon('hammer')} 강화 · ${nicon('paw')} ${formatNum(cost)}</button>
    </div>`;
  }

  return `
    <article class="fu-card ${isMax ? 'is-max' : ''} ${locked ? 'is-locked' : ''} ${just ? 'just-upgraded' : ''}" data-facility-card="${def.id}">
      <div class="fu-card-top">
        <span class="fu-card-ico" aria-hidden="true">${niconForEmoji(def.icon)}</span>
        <div class="fu-card-title">
          <strong>${escapeHtml(def.name)}</strong>
          <small>${escapeHtml(def.desc)}</small>
        </div>
        <span class="fu-level-chip tier-${tier}" title="${escapeHtml(def.name)} Lv.${level}/${FACILITY_MAX_LEVEL}">
          <span class="fu-lv-star" aria-hidden="true">${nicon('star')}</span>Lv.${level}<small>/${FACILITY_MAX_LEVEL}</small>
        </span>
      </div>
      <div class="fu-level-bar" role="progressbar" aria-valuemin="1" aria-valuemax="${FACILITY_MAX_LEVEL}" aria-valuenow="${level}" aria-label="${escapeHtml(def.name)} 레벨">${pips}</div>
      <ul class="fu-effects">${curLines.map(l => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
      ${isMax
        ? `<div class="fu-next is-max">${nicon('check')} 최대 레벨 달성 — 시설이 반짝반짝 빛나요!</div>`
        : (locked
            ? `<div class="fu-locked-note">${icon('lock')} ${escapeHtml(def.zoneName)}을(를) 먼저 열면 강화할 수 있어요</div>`
            : `<div class="fu-next">다음 Lv.${level + 1}: ${escapeHtml(nextLines.join(' · '))}</div>`)}
      ${footHtml}
    </article>`;
}

// 전용 시설 강화 모달
export function renderFacilityUpgradeModal(state, opts = {}) {
  const jelly = Math.max(0, Number(state?.jelly) || 0);
  const totalLv = getTotalFacilityLevels(state);
  const totalUp = getTotalFacilityUpgrades(state);
  const spent = Math.max(0, Number(state?.facilityLevels?.totalJellySpent) || 0);
  const cpsPct = getFacilityCpsPct(state);
  const maxE = getFacilityMaxEnergyBonus(state);
  const rec = getFacilityEnergyRecoveryInfo(state);
  const villageDefs = FACILITY_DEFS.filter(d => d.group === 'village');
  const zoneDefs = FACILITY_DEFS.filter(d => d.group === 'zone');
  const just = opts.justUpgraded || null;
  const unlockedZoneCount = zoneDefs.filter(d => !isFacilityLocked(state, d.id)).length;

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card modal-pop facility-upgrade-modal" data-facility-modal>
        <div class="fu-head">
          <div class="modal-top-badge">${icon('hammer')} 시설 강화</div>
          <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${icon('close')}</button>
        </div>
        <h3>마을 시설을 강화해요</h3>
        <p class="fu-desc">남는 젤리로 가마솥·셰어하우스·오락실과 열린 존 시설을 <strong>Lv.1~${FACILITY_MAX_LEVEL}</strong>까지 키워요. 강화한 만큼 수익·최대 에너지·보상이 바로 좋아져요!</p>

        <div class="fu-summary">
          <div class="fu-sum-item"><span>보유 젤리</span><strong class="is-jelly">${nicon('paw')} ${formatNum(jelly)}</strong></div>
          <div class="fu-sum-item"><span>총 강화 Lv.</span><strong>${totalLv}</strong></div>
          <div class="fu-sum-item"><span>투자 횟수</span><strong>${totalUp}회</strong></div>
          <div class="fu-sum-item"><span>누적 투자</span><strong>${nicon('paw')} ${formatNum(spent)}</strong></div>
        </div>
        <div class="fu-total-bonus">
          <span>지금 시설 보너스</span>
          <strong>초당 수익 +${cpsPct}% · 최대 에너지 +${maxE} · 에너지 회복 ${rec.interval}초</strong>
        </div>

        <div class="fu-scroll-wrap">
        <div class="fu-scroll" id="fuScroll">
          <h4 class="fu-sec-title">${FACILITY_GROUP_LABELS.village}</h4>
          <div class="fu-grid">${villageDefs.map(d => renderFacilityCard(state, d, { justUpgraded: just })).join('')}</div>

          <h4 class="fu-sec-title">${FACILITY_GROUP_LABELS.zone} <small>열린 존 ${unlockedZoneCount}/4</small></h4>
          <div class="fu-grid">${zoneDefs.map(d => renderFacilityCard(state, d, { justUpgraded: just })).join('')}</div>
        </div>
        </div>

        <div class="modal-btn-row fu-btn-row">
          <button type="button" class="modal-primary-btn" data-action="close-modal">확인</button>
        </div>
      </div>
    </div>`;
}

// 미션 게시판 '일일 미션' 탭 진입 카드
export function renderFacilityUpgradeEntry(state) {
  const totalLv = getTotalFacilityLevels(state);
  const totalUp = getTotalFacilityUpgrades(state);
  return `
    <button type="button" class="fu-entry-card" data-action="open-facility-upgrade">
      <span class="fu-entry-ico" aria-hidden="true">${icon('hammer')}</span>
      <span class="fu-entry-body">
        <span class="fu-entry-top"><strong>시설 강화</strong><span class="fu-entry-tag">총 Lv.${totalLv} · ${totalUp}회 강화</span></span>
        <span class="fu-entry-sub">젤리로 가마솥·쉐어하우스·오락실·존 시설을 Lv.${FACILITY_MAX_LEVEL}까지 — 수익·최대 에너지·보상이 좋아져요</span>
      </span>
      <span class="fu-entry-arrow" aria-hidden="true">›</span>
    </button>`;
}

// 존 메뉴(존 안내판 모달) 안의 시설 강화 타일
export function renderZoneFacilityTile(state, zoneId) {
  const def = getFacilityDef(`zone_${zoneId}`);
  if (!def) return '';
  const level = getFacilityLevel(state, def.id);
  const isMax = level >= FACILITY_MAX_LEVEL;
  const cost = isMax ? 0 : getFacilityUpgradeCost(def.id, level);
  const cpsPct = (level - 1) * (def.cpsPctPerLevel || 0);
  return `
    <button type="button" class="zp-tile zp-tile-facility" data-action="open-facility-upgrade" data-facility-id="${def.id}">
      <span class="zp-tile-ico" aria-hidden="true">${icon('hammer')}</span>
      <span class="zp-tile-text"><strong>시설 강화</strong><small>${escapeHtml(def.shortName)} Lv.${level}/${FACILITY_MAX_LEVEL} · 수익 +${cpsPct}%${isMax ? '' : ` · ${nicon('paw')} ${formatNum(cost)}`}</small></span>
      ${isMax ? '<span class="zp-tile-badge done">MAX</span>' : '<span class="zp-tile-badge ready">강화</span>'}
    </button>`;
}
