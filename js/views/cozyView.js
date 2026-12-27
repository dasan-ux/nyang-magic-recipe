// 냥이네 마법의 레시피 - v109 감성·소리·일상 연동 UI (수채화 크림·원목 갈색톤)
//  · 마을 상단 날씨 보너스·오늘의 부탁·날씨 손님 칩
//  · 간식 모달(고양이 선택 · ♥ 취향 간식 · 하트 호감도 배지)
//  · 힐링 ASMR 컨트롤(설정 · 날씨 안내 팝업)
//  · 오늘의 부탁 카드(마을 게시판) · 하트 호감도 배지

import {
  CATS, SNACKS, getCatDisplayName, formatNum
} from '../data.js';
import { icon } from '../art/icons.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon, niconForEmoji, iconText } from '../icons.js';
import { getKstDateKey, getMsUntilKstMidnight, formatHms } from '../limitedShop.js';
import {
  ASMR_MODES, sanitizeAsmrMode, getAsmrModeMeta, getCurrentAsmrRecommendation,
  WEATHER_BONUS_DEFS, getCurrentWeatherBonus, getLiveWeatherInput,
  getWeatherGuest, ensureWeatherGuestState,
  getAffectionInfo, isFavSnack, getSnackRewardForCat, getFavLines,
  ensureDailyFavRequest, DAILY_FAV_REWARD
} from '../cozyLife.js';

function escapeHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// 고양이 하트 호감도 배지 (♥ Lv.n) — v127: 커스텀 하트 아이콘
export function renderAffectionChip(catId, state) {
  const info = getAffectionInfo(state?.catAffection?.[catId] || 0);
  return `<span class="affection-chip lv-${info.lv}" title="하트 호감도 Lv.${info.lv} · ${info.current}/${info.needed} — 쓰다듬기·간식·오늘의 부탁으로 올려요" aria-label="하트 호감도 Lv.${info.lv}">${nicon('heart')} Lv.${info.lv}</span>`;
}

// ===== 힐링 ASMR 컨트롤 (설정 탭 · 날씨 안내 팝업 공용) =====
export function renderAsmrControls(asmrMode = 'off', opts = {}) {
  const cur = sanitizeAsmrMode(asmrMode);
  const rec = opts.rec || getCurrentAsmrRecommendation();
  return `
    <div class="asmr-block ${opts.compact ? 'compact' : ''}" data-asmr-block>
      <div class="asmr-head">
        <strong>${nicon('music')} 힐링 ASMR</strong>
        <span class="asmr-rec-note">${iconText(escapeHtml(rec.message))}</span>
      </div>
      <div class="asmr-chips" role="group" aria-label="힐링 ASMR 선택">
        ${ASMR_MODES.map(m => {
          const active = cur === m.id;
          const isRec = rec.mode === m.id;
          return `<button type="button" class="asmr-chip ${active ? 'active' : ''} ${isRec ? 'is-rec' : ''}" data-action="set-asmr" data-mode="${m.id}" aria-pressed="${active ? 'true' : 'false'}" title="${escapeHtml(m.desc)}">
            <span class="asmr-ico" aria-hidden="true">${niconForEmoji(m.icon)}</span>
            <span class="asmr-lbl">${m.label}</span>
            ${isRec ? '<span class="asmr-rec-badge">추천</span>' : ''}
          </button>`;
        }).join('')}
      </div>
      <p class="asmr-desc">${escapeHtml(getAsmrModeMeta(cur).desc)} · 첫 터치 뒤 재생되고, 선택한 ASMR은 저장돼요.</p>
    </div>
  `;
}

// ===== 간식 모달 내용 (고양이 선택 + ♥ 취향 표시 + 보유 고양이 하트 배지) =====
export function renderSnackPicker(state, targetCatId = 'all') {
  const ownedCatObjs = CATS.filter(c => (state.ownedCats || []).includes(c.id));
  const target = (targetCatId === 'all' || ownedCatObjs.some(c => c.id === targetCatId)) ? targetCatId : 'all';
  const targetCat = target === 'all' ? null : (CATS.find(c => c.id === target) || null);
  const targetName = targetCat ? getCatDisplayName(targetCat, state) : '';

  const chips = `
    <div class="snack-cat-chips" role="tablist" aria-label="간식 줄 고양이 선택">
      <button type="button" class="snack-cat-chip ${target === 'all' ? 'active' : ''}" data-action="select-snack-cat" data-cat-id="all" aria-selected="${target === 'all'}">전체</button>
      ${ownedCatObjs.map(c => {
        const aff = getAffectionInfo(state.catAffection?.[c.id] || 0);
        return `<button type="button" class="snack-cat-chip ${target === c.id ? 'active' : ''}" data-action="select-snack-cat" data-cat-id="${c.id}" aria-selected="${target === c.id}">
          <span class="scc-name">${escapeHtml(getCatDisplayName(c, state))}</span>
          <span class="scc-aff">${nicon('heart')}${aff.lv}</span>
        </button>`;
      }).join('')}
    </div>`;

  const note = targetCat
    ? `<strong>${escapeHtml(targetName)}</strong>의 취향 간식은 <strong class="snt-fav">${nicon('heart')} ${escapeHtml(targetCat.favSnack)}</strong> — EXP ×1.5 · 호감도 ×2!`
    : `보유 고양이가 좋아하는 간식에는 <strong class="snt-fav">${nicon('heart')} 취향</strong> 표시가 붙어요 (EXP ×1.5 · 호감도 ×2 · 하트 재화는 호감도로 흡수돼요).`;

  const grid = `
    <div class="snack-grid">
      ${SNACKS.map(sn => {
        const canAfford = state.jelly >= sn.cost;
        const favCats = ownedCatObjs.filter(c => isFavSnack(c, sn));
        const isTargetFav = targetCat && isFavSnack(targetCat, sn);
        const rw = targetCat ? getSnackRewardForCat(targetCat, sn) : null;
        let badge = '';
        if (isTargetFav) badge = `<span class="snack-fav-badge hot">${nicon('heart')} ${escapeHtml(targetName)} 취향!</span>`;
        else if (favCats.length) {
          const names = favCats.slice(0, 2).map(c => escapeHtml(getCatDisplayName(c, state))).join('·');
          badge = `<span class="snack-fav-badge">${nicon('heart')} ${names}${favCats.length > 2 ? `+${favCats.length - 2}` : ''}</span>`;
        }
        const desc = isTargetFav
          ? `EXP +${rw.exp} (×1.5) · 호감도 +${rw.affection}`
          : `EXP +${sn.exp} · 호감도 +${sn.hearts}`;
        return `
          <button type="button" class="snack-card ${canAfford ? '' : 'disabled'} ${isTargetFav ? 'is-fav' : ''}" data-action="give-snack" data-snack-id="${sn.id}">
            ${badge}
            <div class="snack-emoji">${niconForEmoji(sn.icon)}</div>
            <div class="snack-name">${escapeHtml(sn.name)}</div>
            <div class="snack-desc">${desc}</div>
            <div class="snack-cost">${nicon('paw')} ${formatNum(sn.cost)}</div>
          </button>`;
      }).join('')}
    </div>`;

  return `<div class="snack-picker">${chips}<div class="snack-target-note">${note}</div>${grid}</div>`;
}

// ===== 오늘의 부탁 (KST 자정 1일 1회) =====
export function getDailyFavView(state, dateKey = getKstDateKey()) {
  const req = ensureDailyFavRequest(state, dateKey, CATS, SNACKS);
  if (!req || !req.catId) return null;
  const cat = CATS.find(c => c.id === req.catId) || null;
  if (!cat) return null;
  return { req, cat, lines: getFavLines(cat), dateKey };
}

export function renderDailyFavCard(state, opts = {}) {
  const info = getDailyFavView(state, opts.dateKey);
  if (!info) return '';
  const { req, cat, lines } = info;
  const name = getCatDisplayName(cat, state);
  const aff = getAffectionInfo(state.catAffection?.[cat.id] || 0);
  const leftMs = getMsUntilKstMidnight();
  return `
    <div class="cozy-fav-card ${req.completed ? 'is-done' : ''}" data-daily-fav-card>
      <div class="cfc-ico" aria-hidden="true">${req.completed ? nicon('mail') : nicon('paw')}</div>
      <div class="cfc-body">
        <div class="cfc-top">
          <strong>오늘의 부탁</strong>
          <span class="cfc-cat">${escapeHtml(name)} · ${nicon('heart')} Lv.${aff.lv}</span>
        </div>
        <p class="cfc-ask">${req.completed
          ? `<strong>${escapeHtml(name)}</strong>: “${escapeHtml(lines.thanks)}”`
          : `<strong>${escapeHtml(name)}</strong>: “${escapeHtml(lines.ask)}”`}</p>
        <div class="cfc-reward">${req.completed
          ? `오늘의 부탁 완료 ${nicon('check')} · <span class="cfc-left">새 부탁까지 ${formatHms(leftMs)}</span>`
          : `부탁 간식 <strong class="snt-fav">${nicon('heart')} ${escapeHtml(req.snackName)}</strong> · ${nicon('star')}${DAILY_FAV_REWARD.stars} · ${nicon('paw')}${formatNum(DAILY_FAV_REWARD.jelly)} · 호감도 +${DAILY_FAV_REWARD.affection}`}</div>
      </div>
      ${req.completed ? '' : `<button type="button" class="mini-btn warm cfc-btn" data-action="open-fav-request" data-cat-id="${cat.id}">간식 주기</button>`}
    </div>
  `;
}

// ===== 날씨 보너스 & ASMR & 날씨 손님 안내 팝업 =====
export function renderWeatherGuideModal(state, opts = {}) {
  const live = getLiveWeatherInput();
  const bonus = getCurrentWeatherBonus();
  const rec = getCurrentAsmrRecommendation();
  const guest = getWeatherGuest(live);
  const guestCat = CATS.find(c => c.id === guest.catId) || null;
  const guestCatName = guestCat ? getCatDisplayName(guestCat, state) : '';
  ensureWeatherGuestState(state, getKstDateKey());
  const guestClaimed = !!state.weatherGuest?.claimed;
  const asmrMode = sanitizeAsmrMode(opts.asmrMode);
  const liveLabel = live.hasSnapshot
    ? `${bonus.name}${live.liveMood === 'night' ? ' · 밤' : ''}`
    : '날씨 정보 준비 중';
  const allBonuses = ['clear', 'rain', 'snow', 'cloudy', 'night'].map(k => WEATHER_BONUS_DEFS[k]);
  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card modal-pop cozy-weather-modal">
        <div class="modal-top-badge">오늘의 날씨 보너스</div>
        <div class="modal-hero">${niconForEmoji(bonus.icon)}</div>
        <h3>${escapeHtml(bonus.label)}</h3>
        <p class="modal-desc cozy-weather-desc">${escapeHtml(bonus.tip)}</p>
        <div class="cozy-weather-now">지금 하늘 <strong>${escapeHtml(liveLabel)}</strong> · 실제 날씨 기준으로 적용돼요</div>

        ${renderAsmrControls(asmrMode, { rec, compact: true })}

        <div class="weather-guest-card ${guestClaimed ? 'is-done' : ''}">
          <div class="wgc-ico" aria-hidden="true">${niconForEmoji(guest.icon)}</div>
          <div class="wgc-body">
            <div class="wgc-title"><strong>오늘의 날씨 손님 · ${escapeHtml(guest.title)}</strong>${guestCat ? `<small>${escapeHtml(guestCatName)}</small>` : ''}</div>
            <p class="wgc-msg">${escapeHtml(guestClaimed ? guest.thanks : guest.greet)}</p>
            <div class="wgc-reward">${guestClaimed
              ? `오늘의 날씨 손님은 이미 만났어요 ${nicon('check')} 내일 자정에 새 손님이 와요`
              : `선물 ${nicon('star')}${guest.rewards.stars} · ${nicon('paw')}${formatNum(guest.rewards.jelly)} · 호감도 +${guest.rewards.hearts}${guestCat && (state.ownedCats || []).includes(guest.catId) ? ` · ${escapeHtml(guestCatName)} 호감도 +${guest.affection}` : ''}`}</div>
          </div>
          ${guestClaimed ? '' : `<button type="button" class="modal-primary-btn wgc-btn" data-action="claim-weather-guest">선물 받기</button>`}
        </div>

        <div class="cozy-bonus-grid" aria-label="날씨별 보너스">
          ${allBonuses.map(b => `<span class="cozy-bonus-item ${b.key === bonus.key ? 'active' : ''}">${niconForEmoji(b.icon)} ${escapeHtml(b.short)}</span>`).join('')}
        </div>

        ${renderDailyFavMiniRow(state)}

        <div class="modal-btn-row">
          <button type="button" class="modal-primary-btn" data-action="close-modal">확인</button>
        </div>
      </div>
    </div>
  `;
}

// v113: 마을 상단 칩을 없애고 날씨 안내 모달 안으로 흡수한 「오늘의 부탁」 한 줄
function renderDailyFavMiniRow(state) {
  const info = getDailyFavView(state);
  if (!info) return '';
  const { req, cat } = info;
  const name = getCatDisplayName(cat, state);
  return `<button type="button" class="cozy-fav-mini ${req.completed ? 'is-done' : ''}" data-action="${req.completed ? 'close-modal' : 'open-fav-request'}" data-cat-id="${cat.id}">
    <span class="cfm-ico" aria-hidden="true">${req.completed ? nicon('mail') : nicon('paw')}</span>
    <span class="cfm-txt"><strong>오늘의 부탁</strong> · ${escapeHtml(name)} → ${req.completed ? `완료 ${nicon('check')}` : `${nicon('heart')} ${escapeHtml(req.snackName)}`}</span>
    <span class="cfm-arrow" aria-hidden="true">${req.completed ? '' : '›'}</span>
  </button>`;
}

// 하트 호감도 진행 바 (고양이 상세 카드용)
export function renderAffectionMeter(catId, state) {
  const info = getAffectionInfo(state?.catAffection?.[catId] || 0);
  return `<span class="affection-meter" title="하트 호감도 Lv.${info.lv}${info.max ? ' (최고 단계)' : ` · ${info.current}/${info.needed}`}">
    <span class="affection-chip lv-${info.lv}">${nicon('heart')} Lv.${info.lv}</span>
    <span class="aff-bar"><span style="width:${info.pct}%"></span></span>
  </span>`;
}
