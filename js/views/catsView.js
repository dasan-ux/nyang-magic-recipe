// 냥이네 마법의 레시피 - 고양이 탭 (클린 스튜디오 카드 · 이름 변경 · 1개=1마리 인벤토리 옷장 · 컨디션)

import {
  CATS, COSTUMES, COSTUME_CATEGORIES, HOUSE_FLOORS,
  getCatLevelInfo, getCatEffectiveRate, getCatDisplayName,
  getCostumeInventoryInfo, getCatCareStatus, formatNum,
  RARITY_INFO, canAffordItem, formatPriceLabel, rarityBadgeHtml
} from '../data.js';
import { renderCatSVG, renderCostumePixelBadge } from '../art/cats.js';
import { icon } from '../art/icons.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon, niconForEmoji } from '../icons.js';
// v109: 하트 호감도 배지 (♥ Lv.n) · 상세 진행 바
import { renderAffectionChip, renderAffectionMeter } from './cozyView.js';

function escapeHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// v128: 옷장 카테고리 탭 아이콘 — 라인 SVG(icon())에서 js/icons.js nyang-ico 세트로 통일
//       (같은 화면의 쓰다듬기 하트·옷장 행거와 한 세트: 활·모자·리본·반짝이…)
const WARDROBE_TAB_ICON = {
  all: 'sparkle', ribbon: 'ribbon', hat: 'hat', magic: 'wand', crown: 'crown',
  flower: 'blossom', glasses: 'glasses', neck: 'scarf', aura: 'aura', hidden: 'diamond'
};

const ZONE_SHORT = { village: '마을', lab: '실험실', tent: '캠핑장', karaoke: '노래방', arcade: '게임존' };

export function renderCatsView(ctx) {
  const { state, selectedDiaryCatId, selectedWardrobeCatId, activeWardrobeCat = 'all', previewCostumeId,
    selectedStageCatId = null, quickPlaceZone = null, wardrobeOwnedOnly = false } = ctx;
  const nickname = state.settings.nickname || '주인님';
  const unlockedFloors = state.unlockedFloors || ['kitchen'];
  const totalCostumes = COSTUMES.length - 1;
  const ownedTypesCount = COSTUMES.filter(c => c.id !== 'none' && getCostumeInventoryInfo(c.id, state).owned > 0).length;

  const ownedList = CATS.filter(c => state.ownedCats.includes(c.id));
  const lockedList = CATS.filter(c => !state.ownedCats.includes(c.id));

  const ownedHtml = ownedList.map(cat => {
    const dispName = getCatDisplayName(cat, state);
    const exp = state.catExp[cat.id] || 0;
    const lvInfo = getCatLevelInfo(exp);
    const actualRate = getCatEffectiveRate(cat, state).toFixed(1);
    const care = getCatCareStatus(cat.id, state);
    const costumeId = (state.catCostumes && state.catCostumes[cat.id]) || 'none';
    const costumeObj = COSTUMES.find(c => c.id === costumeId) || COSTUMES[0];
    const isDiaryOpen = selectedDiaryCatId === cat.id;
    const isWardrobeOpen = selectedWardrobeCatId === cat.id;

    let wardrobeHtml = '';
    if (isWardrobeOpen) {
      const filtered = COSTUMES.filter(co => {
        if (co.id === 'none') return activeWardrobeCat === 'all';
        if (activeWardrobeCat === 'all') return true;
        return co.category === activeWardrobeCat;
      });
      const visible = wardrobeOwnedOnly
        ? filtered.filter(co => co.id === 'none' || co.id === costumeId || getCostumeInventoryInfo(co.id, state).owned > 0)
        : filtered;
      const sorted = [...visible].sort((a, b) => {
        if (a.id === 'none') return -1;
        if (b.id === 'none') return 1;
        const aWear = costumeId === a.id ? 1 : 0;
        const bWear = costumeId === b.id ? 1 : 0;
        if (aWear !== bWear) return bWear - aWear;
        const aOwn = getCostumeInventoryInfo(a.id, state).owned > 0 ? 1 : 0;
        const bOwn = getCostumeInventoryInfo(b.id, state).owned > 0 ? 1 : 0;
        if (aOwn !== bOwn) return bOwn - aOwn;
        if (!!a.isHidden !== !!b.isHidden) return a.isHidden ? 1 : -1;
        // v74: 등급 순(일반 → 레어 → 에픽 → 전설 → 히든) → 가격 순
        const aOrder = (RARITY_INFO[a.rarity] || RARITY_INFO.common).order;
        const bOrder = (RARITY_INFO[b.rarity] || RARITY_INFO.common).order;
        if (aOrder !== bOrder) return aOrder - bOrder;
        if ((a.jellyCost || 0) !== (b.jellyCost || 0)) return (a.jellyCost || 0) - (b.jellyCost || 0);
        return (a.starCost || 0) - (b.starCost || 0);
      });

      const previewCo = previewCostumeId ? COSTUMES.find(c => c.id === previewCostumeId) : null;
      const displayCostumeId = previewCo ? previewCo.id : costumeId;
      const displayCostumeObj = previewCo || costumeObj;
      const canBuyPreviewCo = previewCo && !previewCo.isHidden && canAffordItem(previewCo, state);
      const previewPriceLabel = previewCo ? formatPriceLabel(previewCo) : '';

      wardrobeHtml = `
        <div class="wardrobe-box soup-wardrobe-box">
          <div class="wardrobe-preview-stage soup-preview-stage ${displayCostumeObj.isHidden ? 'is-legendary' : ''} ${previewCo ? 'is-previewing' : ''}">
            <div class="wardrobe-preview-cat">
              ${renderCatSVG(cat.id, { mood: 'happy', costume: displayCostumeId, sizeClass: 'preview-xl' })}
            </div>
            <div class="wardrobe-preview-meta">
              <div class="wp-wearing">
                ${previewCo ? '<span class="pab-badge">미리보기</span> ' : ''}
                ${(previewCo || displayCostumeObj.id !== 'none') ? rarityBadgeHtml(displayCostumeObj.rarity) : ''}
                <strong>${displayCostumeObj.name}</strong>
              </div>
              <div class="wp-bonus">${displayCostumeObj.bonusPct > 0 ? `수익 보너스 +${displayCostumeObj.bonusPct}%` : '기본 모습'}</div>
              <div class="wp-affection">${renderAffectionMeter(cat.id, state)}</div>
              ${previewCo ? `
                <div class="wp-preview-actions">
                  <button type="button" class="mini-btn outline" data-action="cancel-preview-costume">취소</button>
                  <button type="button" class="mini-btn adopt ${canBuyPreviewCo ? '' : 'disabled'} ${(previewCo.starCost || 0) > 0 ? 'has-stars' : ''}"
                          data-action="buy-costume" data-cat-id="${cat.id}" data-costume-id="${previewCo.id}">
                    ${previewPriceLabel} 구매
                  </button>
                </div>
              ` : `
                <div class="wp-stock-note">1개 보유당 1마리 착용 · 수집 ${ownedTypesCount}/${totalCostumes}</div>
              `}
            </div>
          </div>

          <div class="wardrobe-cat-tabs-wrap">
            <div class="wardrobe-cat-tabs" role="tablist">
              <button type="button" class="w-cat-tab ls-entry-pill" data-action="open-limited-shop"><span class="w-cat-tab-ico" aria-hidden="true">${nicon('sparkle')}</span> 오늘의 한정</button>
              <button type="button" class="qpb-chip wardrobe-owned-chip ${wardrobeOwnedOnly ? 'active' : ''}" data-action="toggle-wardrobe-owned" aria-pressed="${wardrobeOwnedOnly}"><span>♥ 보유만 보기</span></button>
              ${COSTUME_CATEGORIES.map(cc => `
                <button type="button"
                        class="w-cat-tab ${activeWardrobeCat === cc.id ? 'active' : ''}"
                        data-action="select-wardrobe-cat"
                        data-wcat="${cc.id}">
                  <span class="w-cat-tab-ico" aria-hidden="true">${nicon(WARDROBE_TAB_ICON[cc.id] || 'sparkle')}</span>
                  <span>${cc.label}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="wardrobe-grid">
            ${sorted.length === 0 ? `<p class="wardrobe-empty">${wardrobeOwnedOnly
              ? '이 카테고리에는 아직 보유한 의상이 없어요.<br>「♥ 보유만 보기」를 끄면 전체 의상을 볼 수 있어요.'
              : '이 카테고리에는 아직 의상이 없어요.'}</p>` : ''}
            ${sorted.map(co => {
              const inv = getCostumeInventoryInfo(co.id, state);
              const isWearing = costumeId === co.id;
              const isNone = co.id === 'none';
              const isOwned = isNone || inv.owned > 0;
              const isHiddenLocked = co.isHidden && !isOwned;
              const wornByOtherIds = inv.wornBy.filter(cid => cid !== cat.id);
              const busyByOther = !isNone && !isWearing && isOwned && inv.free <= 0 && wornByOtherIds.length > 0;
              const firstWearerName = wornByOtherIds.length > 0 ? getCatDisplayName(wornByOtherIds[0], state) : '';
              const canBuy = !co.isHidden && canAffordItem(co, state);
              const priceLabel = formatPriceLabel(co);
              const hasStars = (co.starCost || 0) > 0;

              let actionAttr = 'equip-costume';
              let stateText = '착용하기';
              let extraBuyBtn = '';

              const isPreviewing = previewCostumeId === co.id;

              if (isWearing) {
                actionAttr = 'equip-costume';
                stateText = '착용중';
              } else if (isHiddenLocked) {
                actionAttr = 'hidden-item-hint';
                stateText = '히든 전설';
              } else if (!isOwned) {
                actionAttr = 'preview-costume';
                stateText = isPreviewing ? '미리보기중' : priceLabel;
              } else if (busyByOther) {
                actionAttr = 'swap-costume';
                stateText = `${firstWearerName} → 교체`;
              }

              if (!isNone && !co.isHidden && isOwned && (busyByOther || isWearing)) {
                extraBuyBtn = `
                  <button type="button" class="co-add-btn ${canBuy ? '' : 'dim'} ${hasStars ? 'has-stars' : ''}"
                          data-action="buy-costume-extra" data-cat-id="${cat.id}" data-costume-id="${co.id}">
                    +1 · ${priceLabel}
                  </button>
                `;
              }

              return `
                <div class="costume-tile-wrap">
                  <button type="button"
                          class="costume-tile soup-costume-tile ${isWearing ? 'wearing' : ''} ${busyByOther ? 'busy' : ''} ${co.isHidden ? 'legendary' : ''} ${!isOwned && !canBuy ? 'dim' : ''} ${isPreviewing ? 'previewing' : ''}"
                          data-action="${actionAttr}"
                          data-cat-id="${cat.id}"
                          data-costume-id="${co.id}"
                          data-from-cat="${wornByOtherIds[0] || ''}">
                    ${!isNone && inv.owned > 0 ? `<span class="co-qty-badge">×${inv.owned}</span>` : ''}
                    ${co.id !== 'none' ? `<span class="co-rarity">${rarityBadgeHtml(co.rarity)}</span>` : ''}
                    <span class="co-swatch pixepal-co-swatch">${renderCostumePixelBadge(co)}</span>
                    <span class="co-name">${isHiddenLocked ? '???' : co.name}</span>
                    ${co.bonusPct > 0 ? `<span class="co-bonus ${co.isHidden ? 'leg' : ''}">+${co.bonusPct}%</span>` : ''}
                    <span class="co-state ${hasStars ? 'has-stars' : ''}">${stateText}</span>
                  </button>
                  ${extraBuyBtn}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    const aiDiaries = (state.catDiaries && Array.isArray(state.catDiaries[cat.id]))
      ? state.catDiaries[cat.id]
      : [];
    const isWritingDiary = ctx.diaryGeneratingCatId === cat.id;
    const recentActCount = (state.recentActivities || []).length;
    const todaySumParts = [];
    if ((state.daily?.merges || 0) > 0) todaySumParts.push(`요리합치기 ${state.daily.merges}회`);
    if ((state.daily?.orders || 0) > 0) todaySumParts.push(`배달 ${state.daily.orders}건`);
    if ((state.daily?.arcadePlays || 0) > 0) todaySumParts.push(`오락실 ${state.daily.arcadePlays}판`);
    if ((state.daily?.pets || 0) > 0 || (state.daily?.snacks || 0) > 0) {
      todaySumParts.push(`돌봄 ${(state.daily?.pets || 0) + (state.daily?.snacks || 0)}회`);
    }

    const diaryHtml = isDiaryOpen ? `
      <div class="cat-diary-box ai-diary-box">
        <div class="ai-diary-header">
          <div class="ai-diary-head-txt">
            <div class="diary-box-title">${nicon('sparkle')} ${dispName}의 AI 관찰 일기장</div>
            <p class="ai-diary-sub">
              ${todaySumParts.length
                ? `오늘 기록된 활동(${todaySumParts.join(' · ')})을 바탕으로 일기를 써요!`
                : (recentActCount > 0 ? `최근 ${recentActCount}개의 활동을 기억하고 있어요!` : `${nickname}의 요리·오락실·꾸미기 활동을 지켜보며 일기를 써요!`)}
            </p>
          </div>
          <button type="button"
                  class="ai-diary-write-btn ${isWritingDiary ? 'is-writing' : ''}"
                  data-action="generate-cat-diary"
                  data-cat-id="${cat.id}"
                  ${isWritingDiary ? 'disabled' : ''}>
            ${isWritingDiary ? `${nicon('paw')} 연필 꾹꾹 쓰는 중…` : `${nicon('sparkle')} 지금 활동으로 일기 쓰기`}
          </button>
        </div>

        ${isWritingDiary ? `
          <div class="ai-diary-writing-card">
            <span class="writing-paw">${nicon('paw')}${icon('edit')}</span>
            <div>
              <strong>${dispName}가 방금 ${nickname}이 한 활동을 떠올리며 일기장을 펴고 있어요…</strong>
              <span>요리 · 오락실 점수 · 입혀준 의상 · 방 인테리어 기억을 모으는 중!</span>
            </div>
          </div>
        ` : ''}

        ${aiDiaries.length > 0 ? `
          <div class="ai-diary-list">
            ${aiDiaries.map(entry => `
              <article class="diary-entry unlocked ai-entry">
                <div class="diary-entry-head ai-entry-head">
                  <span class="ai-diary-mood">${niconForEmoji(entry.mood || '🐾')}</span>
                  <span class="diary-title">${escapeHtml(entry.title)}</span>
                  <span class="ai-diary-date">${escapeHtml(entry.timeLabel || entry.dateKey || '')}</span>
                  <button type="button"
                          class="ai-diary-del-btn"
                          data-action="delete-cat-diary"
                          data-cat-id="${cat.id}"
                          data-diary-id="${entry.id}"
                          title="이 일기 지우기"
                          aria-label="일기 삭제">×</button>
                </div>
                <p class="diary-text">${escapeHtml(entry.text)}</p>
                ${Array.isArray(entry.tags) && entry.tags.length ? `
                  <div class="ai-diary-tags">
                    ${entry.tags.map(t => `<span class="ai-d-tag">${escapeHtml(t)}</span>`).join('')}
                  </div>
                ` : ''}
              </article>
            `).join('')}
          </div>
        ` : (!isWritingDiary ? `
          <div class="ai-diary-empty">
            위 <strong>[${nicon('sparkle')} 지금 활동으로 일기 쓰기]</strong> 버튼을 누르면 ${nickname}이 앱에서 활동한 내역으로 ${dispName}만의 특별한 새 일기가 작성돼요!
          </div>
        ` : '')}

        <details class="milestone-diary-fold">
          <summary>${nicon('book')} 첫 만남 &amp; 친밀도 추억록 보기 (${cat.diaries.filter(d => lvInfo.lv >= d.lv).length}/${cat.diaries.length})</summary>
          <div class="milestone-diary-items">
            ${cat.diaries.map(d => {
              const unlocked = lvInfo.lv >= d.lv;
              return `
                <div class="diary-entry ${unlocked ? 'unlocked' : 'locked'}">
                  <div class="diary-entry-head">
                    <span class="diary-lv">Lv.${d.lv}</span>
                    <span class="diary-title">${unlocked ? d.title : `친밀도 Lv.${d.lv} 달성 시 해금`}</span>
                  </div>
                  ${unlocked ? `<p class="diary-text">${d.text.replace(/엄마|주인님/g, nickname)}</p>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </details>
      </div>
    ` : '';

    const cleanCareTag = care.cls === 'great' ? '컨디션 최상' : (care.cls === 'normal' ? '평온함' : '출출함');

    return `
      <div class="cat-card owned">
        <div class="cat-card-top">
          <div class="cat-avatar-box">${renderCatSVG(cat.id, { mood: 'happy', costume: costumeId })}</div>
          <div class="cat-info">
            <div class="cat-name-row">
              <strong>${dispName}</strong>
              <button type="button" class="rename-ico-btn" data-action="open-rename-cat" data-cat-id="${cat.id}" title="이름 바꾸기" aria-label="이름 바꾸기">
                ${icon('edit')}
              </button>
              <span class="care-pill ${care.cls}">${cleanCareTag}</span>
              <span class="lv-badge" title="성장 레벨 Lv.${lvInfo.lv} — 쓰다듬기·간식으로 경험치가 올라가요" aria-label="성장 레벨 Lv.${lvInfo.lv}">Lv.${lvInfo.lv}</span>
              ${renderAffectionChip(cat.id, state)}
            </div>
            <div class="cat-stat-chips">
              <span class="cstat-chip rate">${nicon('paw')} +${actualRate}/s</span>
              <span class="cstat-chip magic">${cat.magicTitle}</span>
              ${cat.favSnack ? `<span class="cstat-chip fav-snack">${nicon('heart')} ${cat.favSnack}</span>` : ''}
              ${costumeObj.bonusPct > 0 ? `<span class="cstat-chip wear">의상 +${costumeObj.bonusPct}%</span>` : ''}
            </div>
            <div class="care-mini-bars">
              <div class="cm-row">
                <span class="cm-lbl">포만감</span>
                <div class="cm-bg"><div class="cm-fill food" style="width:${care.fullness}%"></div></div>
              </div>
              <div class="cm-row">
                <span class="cm-lbl">행복도</span>
                <div class="cm-bg"><div class="cm-fill mood" style="width:${care.mood}%"></div></div>
              </div>
            </div>
          </div>
        </div>
        <div class="cat-card-actions">
          ${state.representativeCatId === cat.id
            ? `<span class="mini-btn rep-badge-btn" aria-label="대표 고양이">${nicon('ribbon')} 대표 고양이</span>`
            : `<button type="button" class="mini-btn outline" data-action="set-representative-cat" data-cat-id="${cat.id}">${nicon('ribbon')} 대표로 지정</button>`}
          <button type="button" class="mini-btn soft" data-action="pet-cat-card" data-cat-id="${cat.id}">${nicon('heart')} 쓰다듬기</button>
          <button type="button" class="mini-btn warm ${isWardrobeOpen ? 'active' : ''}" data-action="toggle-wardrobe" data-cat-id="${cat.id}">
            ${nicon('hanger')} 옷장
          </button>
          <button type="button" class="mini-btn outline ${isDiaryOpen ? 'active-outline' : ''}" data-action="toggle-diary" data-cat-id="${cat.id}">
            ${nicon('notebook')} 일기장
          </button>
        </div>
        ${wardrobeHtml}
        ${diaryHtml}
      </div>
    `;
  }).join('');

  const zoneNameById = { lab: '반짝 실험실', tent: '모닥불 캠핑장', karaoke: '냥냥 노래방', arcade: '레트로 게임존' };
  const lockedHtml = lockedList.map(cat => {
    const needFloor = cat.requireFloor && !unlockedFloors.includes(cat.requireFloor);
    const floorObj = HOUSE_FLOORS.find(f => f.id === cat.requireFloor);
    const isZoneCat = !!cat.zoneId;
    const isEventCat = !!cat.eventId;
    const canAdopt = !isZoneCat && !isEventCat && !needFloor && state.jelly >= cat.cost;

    return `
      <div class="cat-card locked">
        <div class="cat-card-top">
          <div class="cat-avatar-box locked-avatar${isZoneCat ? ' zone-cat-silhouette' : ''}">${renderCatSVG(cat.id, { mood: 'idle' })}</div>
          <div class="cat-info">
            <div class="cat-name-row">
              <strong>${cat.name}</strong>
              <span class="cat-tag muted">${cat.breed}</span>
            </div>
            <div class="cat-stat-chips">
              <span class="cstat-chip rate">${nicon('paw')} +${cat.jellyPerSec}/s</span>
              <span class="cstat-chip magic">${cat.magicTitle}</span>
            </div>
          </div>
        </div>
        <div class="cat-card-actions">
          ${isEventCat
            ? `<button type="button" class="mini-btn outline disabled" disabled>${nicon('gift')} 크리스마스 트리 완성 시 만나요 (12/24~12/31)</button>`
            : isZoneCat
            ? `<button type="button" class="mini-btn outline disabled" disabled>${nicon('lock')} ${zoneNameById[cat.zoneId] || '새 존'} 오픈 시 만나요</button>`
            : needFloor
            ? `<button type="button" class="mini-btn outline disabled" disabled>${nicon('lock')} ${floorObj?.shortName || '상위 층'} 확장 필요</button>`
            : `<button type="button" class="mini-btn adopt ${canAdopt ? '' : 'disabled'}" data-action="adopt-cat" data-cat-id="${cat.id}">
                 ${nicon('paw')} ${formatNum(cat.cost)} 입양하기
               </button>`
          }
        </div>
      </div>
    `;
  }).join('');

  return `
    <section class="view-cats">
      <div class="compact-view-head">
        <h2>함께 사는 고양이 <span>가족 ${ownedList.length}/${CATS.length}</span></h2>
        <div class="cvh-right">
          <button type="button" class="ls-entry-chip" data-action="open-photo-album">${icon('book')} 사진첩</button>
          <button type="button" class="ls-entry-chip" data-action="open-limited-shop">${icon('sparkle')} 한정 상점</button>
          <span class="cvh-pill">의상 수집 ${ownedTypesCount}/${totalCostumes}</span>
        </div>
      </div>

      ${renderRepStageAndGrid(state, ownedList, { selectedStageCatId, quickPlaceZone })}

      <div class="cat-list">
        ${ownedHtml}
      </div>

      ${lockedList.length > 0 ? `
        <div class="section-subhead">새 가족 맞이하기</div>
        <div class="cat-list">
          ${lockedHtml}
        </div>
      ` : `
        <div class="all-done-banner">${CATS.length}마리 고양이 가족이 모두 모였어요!</div>
      `}
    </section>
  `;
}


// v129: 대표 고양이 스테이지 + 빠른 배치 + 가족 그리드
// - 위 스테이지에서 선택한 고양이를 크게 보고, 대표 지정/옷장/쓰다듬기를 바로 한다.
// - 빠른 배치 모드에서는 존 칩을 고른 뒤 그리드 고양이를 누르면 선호 산책 존이 즉시 지정된다
//   (강제 배치가 아니라 산책 목적지 편향 — worldCats PREFERRED_ZONE_BIAS).
function renderRepStageAndGrid(state, ownedList, { selectedStageCatId, quickPlaceZone }) {
  if (!ownedList.length) return '';
  const repId = ownedList.some(c => c.id === state.representativeCatId) ? state.representativeCatId : ownedList[0].id;
  const stageCat = ownedList.find(c => c.id === selectedStageCatId) || ownedList.find(c => c.id === repId) || ownedList[0];
  const stageName = getCatDisplayName(stageCat, state);
  const stageCostume = (state.catCostumes && state.catCostumes[stageCat.id]) || 'none';
  const stageLv = getCatLevelInfo(state.catExp[stageCat.id] || 0).lv;
  const unlocked = Array.isArray(state.unlockedZones) ? state.unlockedZones : ['village'];
  const zoneIds = ['village', 'lab', 'tent', 'karaoke', 'arcade'];
  const quickActive = quickPlaceZone != null;

  const gridHtml = ownedList.map(cat => {
    const dispName = getCatDisplayName(cat, state);
    const lv = getCatLevelInfo(state.catExp[cat.id] || 0).lv;
    const pref = state.catZones && state.catZones[cat.id] ? ZONE_SHORT[state.catZones[cat.id]] : null;
    const isRep = cat.id === repId;
    const isStage = cat.id === stageCat.id;
    const action = quickActive ? 'quick-place-cat' : 'select-stage-cat';
    return `
      <button type="button" class="family-grid-card ${isStage ? 'is-stage' : ''} ${isRep ? 'is-rep' : ''} ${quickActive ? 'is-quick' : ''}"
              data-action="${action}" data-cat-id="${cat.id}"
              aria-label="${escapeHtml(dispName)}${quickActive ? ` ${ZONE_SHORT[quickPlaceZone]}에 빠른 배치` : ' 선택'}">
        <span class="fgc-lv">${nicon('heart')} ${lv}</span>
        ${isRep ? `<span class="fgc-rep" title="대표 고양이">${nicon('ribbon')}</span>` : ''}
        <span class="fgc-avatar">${renderCatSVG(cat.id, { mood: 'happy', costume: (state.catCostumes && state.catCostumes[cat.id]) || 'none' })}</span>
        <span class="fgc-name">${escapeHtml(dispName)}</span>
        ${pref ? `<span class="fgc-zone">${pref} 선호</span>` : ''}
      </button>`;
  }).join('');

  return `
    <section class="rep-stage" aria-label="대표 고양이와 빠른 배치">
      <div class="rep-stage-main">
        <div class="rep-stage-cat">${renderCatSVG(stageCat.id, { mood: 'happy', costume: stageCostume, sizeClass: 'preview-xl' })}</div>
        <div class="rep-stage-meta">
          <div class="rep-stage-name"><strong>${escapeHtml(stageName)}</strong>
            ${stageCat.id === repId ? `<span class="rep-stage-badge">${nicon('ribbon')} 대표 고양이</span>` : ''}
          </div>
          <div class="rep-stage-sub">${escapeHtml(stageCat.breed || '')} · Lv.${stageLv} · ${escapeHtml(stageCat.magicTitle || '')}</div>
          <div class="rep-stage-actions">
            ${stageCat.id === repId
              ? `<span class="mini-btn rep-badge-btn">${nicon('ribbon')} 마을에서 리본 표시 중</span>`
              : `<button type="button" class="mini-btn warm" data-action="set-representative-cat" data-cat-id="${stageCat.id}">${nicon('ribbon')} 대표로 지정</button>`}
            <button type="button" class="mini-btn soft" data-action="pet-cat-card" data-cat-id="${stageCat.id}">${nicon('heart')} 쓰다듬기</button>
            <button type="button" class="mini-btn outline" data-action="toggle-wardrobe" data-cat-id="${stageCat.id}">${nicon('hanger')} 옷장</button>
          </div>
        </div>
      </div>
      <div class="quick-place-bar ${quickActive ? 'is-active' : ''}">
        <span class="qpb-label">${nicon('paw')} 빠른 배치</span>
        ${zoneIds.map(zid => {
          const open = zid === 'village' || unlocked.includes(zid);
          return `<button type="button" class="qpb-chip ${quickPlaceZone === zid ? 'active' : ''} ${open ? '' : 'locked'}"
                    data-action="toggle-quick-place" data-zone="${zid}" ${open ? '' : 'disabled'}
                    aria-pressed="${quickPlaceZone === zid}">${open ? '' : nicon('lock')}${ZONE_SHORT[zid]}</button>`;
        }).join('')}
        ${quickActive ? `<button type="button" class="qpb-chip qpb-exit" data-action="toggle-quick-place" data-zone="${quickPlaceZone}">종료</button>` : ''}
      </div>
      <p class="quick-place-hint">${quickActive
        ? `<strong>${ZONE_SHORT[quickPlaceZone]}</strong> 선호 산책으로 지정할 고양이를 아래에서 눌러 주세요. 같은 고양이를 다시 누르면 선호가 해제되고, 「종료」를 누르거나 다른 탭으로 이동하면 빠른 배치 모드가 꺼져요.`
        : '존을 고르면 빠른 배치 모드가 켜져요. 지정한 고양이는 그 존으로 더 자주 산책 가요.'}</p>
      <div class="family-grid" role="list" aria-label="고양이 가족 그리드">${gridHtml}</div>
    </section>`;
}
