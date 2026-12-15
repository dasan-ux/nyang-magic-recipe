// 냥이네 마법의 레시피 - 고양이 탭 (비주얼 우선 게임 UI · 이름 변경 · 1개=1마리 인벤토리 옷장 · POU 컨디션)

import {
  CATS, COSTUMES, COSTUME_CATEGORIES, HOUSE_FLOORS,
  getCatLevelInfo, getCatEffectiveRate, getCatDisplayName,
  getCostumeInventoryInfo, getCatCareStatus, formatNum
} from '../data.js';
import { renderCatSVG } from '../art/cats.js';

export function renderCatsView(ctx) {
  const { state, selectedDiaryCatId, selectedWardrobeCatId, activeWardrobeCat = 'all' } = ctx;
  const nickname = state.settings.nickname || '엄마';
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

      const sorted = [...filtered].sort((a, b) => {
        if (a.id === 'none') return -1;
        if (b.id === 'none') return 1;
        const aW = a.id === costumeId ? 1 : 0;
        const bW = b.id === costumeId ? 1 : 0;
        if (aW !== bW) return bW - aW;
        const aO = getCostumeInventoryInfo(a.id, state).owned > 0 ? 1 : 0;
        const bO = getCostumeInventoryInfo(b.id, state).owned > 0 ? 1 : 0;
        if (aO !== bO) return bO - aO;
        return 0;
      });

      wardrobeHtml = `
        <div class="wardrobe-box">
          <div class="wardrobe-preview-stage ${costumeObj.isHidden ? 'is-legendary' : ''}">
            <div class="wardrobe-preview-cat">
              ${renderCatSVG(cat.id, { mood: 'happy', costume: costumeId, sizeClass: 'preview-xl' })}
            </div>
            <div class="wardrobe-preview-meta">
              <div class="wp-wearing">${costumeObj.icon} <strong>${costumeObj.name}</strong></div>
              <div class="wp-bonus">${costumeObj.bonusPct > 0 ? `🐾 +${costumeObj.bonusPct}%` : '기본 모습'}</div>
              <div class="wp-stock-note">보유 1개당 1마리만 착용 · ${ownedTypesCount}/${totalCostumes}종</div>
            </div>
          </div>

          <div class="wardrobe-cat-tabs" role="tablist">
            ${COSTUME_CATEGORIES.map(cc => `
              <button type="button" class="wcat-pill ${activeWardrobeCat === cc.id ? 'active' : ''}"
                      data-action="select-wardrobe-cat" data-wcat="${cc.id}">
                ${cc.icon} ${cc.label}
              </button>
            `).join('')}
          </div>

          <div class="wardrobe-grid three-col">
            ${sorted.map(co => {
              const inv = getCostumeInventoryInfo(co.id, state);
              const isWearing = costumeId === co.id;
              const isNone = co.id === 'none';
              const isOwned = isNone || inv.owned > 0;
              const isHiddenLocked = co.isHidden && !isOwned;
              const wornByOtherIds = inv.wornBy.filter(cid => cid !== cat.id);
              const busyByOther = !isNone && !isWearing && isOwned && inv.free <= 0 && wornByOtherIds.length > 0;
              const firstWearerName = wornByOtherIds.length > 0 ? getCatDisplayName(wornByOtherIds[0], state) : '';
              const canBuy = !co.isHidden && (co.costType === 'stars' ? state.stars >= co.cost : state.jelly >= co.cost);
              const priceLabel = co.costType === 'stars' ? `⭐${co.cost}` : `🐾${formatNum(co.cost)}`;

              let actionAttr = 'equip-costume';
              let stateText = '입히기';
              let extraBuyBtn = '';

              if (isWearing) {
                actionAttr = 'equip-costume';
                stateText = '✓ 착용중';
              } else if (isHiddenLocked) {
                actionAttr = 'hidden-item-hint';
                stateText = '🔒 히든';
              } else if (!isOwned) {
                actionAttr = 'buy-costume';
                stateText = priceLabel;
              } else if (busyByOther) {
                actionAttr = 'swap-costume';
                stateText = `🔄 ${firstWearerName}→이동`;
              }

              // 일반 상점 코스튬을 이미 보유했지만 여분이 없을 때 +1 추가 구매 버튼 제공!
              if (!isNone && !co.isHidden && isOwned && (busyByOther || isWearing)) {
                extraBuyBtn = `
                  <button type="button" class="co-add-btn ${canBuy ? '' : 'dim'}"
                          data-action="buy-costume-extra" data-cat-id="${cat.id}" data-costume-id="${co.id}">
                    +1 (${priceLabel})
                  </button>
                `;
              }

              return `
                <div class="costume-tile-wrap">
                  <button type="button"
                          class="costume-tile big ${isWearing ? 'wearing' : ''} ${busyByOther ? 'busy' : ''} ${co.isHidden ? 'legendary' : ''} ${!isOwned && !canBuy ? 'dim' : ''}"
                          data-action="${actionAttr}"
                          data-cat-id="${cat.id}"
                          data-costume-id="${co.id}"
                          data-from-cat="${wornByOtherIds[0] || ''}">
                    ${!isNone && inv.owned > 0 ? `<span class="co-qty-badge">×${inv.owned}</span>` : ''}
                    <span class="co-swatch big" style="background:${co.primary || '#FFF4E8'}">${co.icon}</span>
                    <span class="co-name">${isHiddenLocked ? '???' : co.name}</span>
                    ${co.bonusPct > 0 ? `<span class="co-bonus ${co.isHidden ? 'leg' : ''}">+${co.bonusPct}%</span>` : ''}
                    <span class="co-state">${stateText}</span>
                  </button>
                  ${extraBuyBtn}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    const diaryHtml = isDiaryOpen ? `
      <div class="cat-diary-box">
        <div class="diary-box-title">📔 ${dispName}의 일기장</div>
        ${cat.diaries.map(d => {
          const unlocked = lvInfo.lv >= d.lv;
          return `
            <div class="diary-entry ${unlocked ? 'unlocked' : 'locked'}">
              <div class="diary-entry-head">
                <span class="diary-lv">Lv.${d.lv}</span>
                <span class="diary-title">${unlocked ? d.title : '친밀도 Lv.' + d.lv + ' 해금 🔒'}</span>
              </div>
              ${unlocked ? `<p class="diary-text">${d.text.replace(/엄마/g, nickname)}</p>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    ` : '';

    return `
      <div class="cat-card owned">
        <div class="cat-card-top">
          <div class="cat-avatar-box big">${renderCatSVG(cat.id, { mood: 'happy', costume: costumeId })}</div>
          <div class="cat-info">
            <div class="cat-name-row">
              <strong>${dispName}</strong>
              <button type="button" class="rename-ico-btn" data-action="open-rename-cat" data-cat-id="${cat.id}" title="이름 바꾸기" aria-label="이름 바꾸기">✏️</button>
              <span class="care-pill ${care.cls}">${care.tag}</span>
              <span class="lv-badge">Lv.${lvInfo.lv}</span>
            </div>
            <div class="cat-stat-chips">
              <span class="cstat-chip rate">🐾 +${actualRate}/s</span>
              <span class="cstat-chip magic">🪄 ${cat.magicTitle}</span>
              ${costumeObj.bonusPct > 0 ? `<span class="cstat-chip wear">${costumeObj.icon} +${costumeObj.bonusPct}%</span>` : ''}
            </div>
            <div class="care-mini-bars">
              <div class="cm-row"><span>🐟</span><div class="cm-bg"><div class="cm-fill food" style="width:${care.fullness}%"></div></div></div>
              <div class="cm-row"><span>💕</span><div class="cm-bg"><div class="cm-fill mood" style="width:${care.mood}%"></div></div></div>
            </div>
          </div>
        </div>
        <div class="cat-card-actions">
          <button type="button" class="mini-btn soft" data-action="pet-cat-card" data-cat-id="${cat.id}">💕 쓰담</button>
          <button type="button" class="mini-btn warm ${isWardrobeOpen ? 'active' : ''}" data-action="toggle-wardrobe" data-cat-id="${cat.id}">
            👒 옷장
          </button>
          <button type="button" class="mini-btn outline ${isDiaryOpen ? 'active-outline' : ''}" data-action="toggle-diary" data-cat-id="${cat.id}">
            📔 일기
          </button>
        </div>
        ${wardrobeHtml}
        ${diaryHtml}
      </div>
    `;
  }).join('');

  const lockedHtml = lockedList.map(cat => {
    const needFloor = cat.requireFloor && !unlockedFloors.includes(cat.requireFloor);
    const floorObj = HOUSE_FLOORS.find(f => f.id === cat.requireFloor);
    const canAdopt = !needFloor && state.jelly >= cat.cost;

    return `
      <div class="cat-card locked">
        <div class="cat-card-top">
          <div class="cat-avatar-box big locked-avatar">${renderCatSVG(cat.id, { mood: 'idle' })}</div>
          <div class="cat-info">
            <div class="cat-name-row">
              <strong>${cat.name}</strong>
              <span class="cat-tag muted">${cat.breed}</span>
            </div>
            <div class="cat-stat-chips">
              <span class="cstat-chip rate">🐾 +${cat.jellyPerSec}/s</span>
              <span class="cstat-chip magic">🪄 ${cat.magicTitle}</span>
            </div>
          </div>
        </div>
        <div class="cat-card-actions">
          ${needFloor
            ? `<button type="button" class="mini-btn outline disabled" disabled>🔒 ${floorObj?.shortName || '상위 층'} 필요</button>`
            : `<button type="button" class="mini-btn adopt ${canAdopt ? '' : 'disabled'}" data-action="adopt-cat" data-cat-id="${cat.id}">
                 🐾 ${formatNum(cat.cost)} 입양하기
               </button>`
          }
        </div>
      </div>
    `;
  }).join('');

  return `
    <section class="view-cats">
      <div class="compact-view-head">
        <h2>🐱 내 고양이 <span>${ownedList.length}/${CATS.length}</span></h2>
        <span class="cvh-pill">👒 옷장 ${ownedTypesCount}/${totalCostumes}</span>
      </div>

      <div class="cat-list">
        ${ownedHtml}
      </div>

      ${lockedList.length > 0 ? `
        <div class="section-subhead">✨ 새 친구 입양</div>
        <div class="cat-list">
          ${lockedHtml}
        </div>
      ` : `
        <div class="all-done-banner">🎉 8마리 대가족 완성!</div>
      `}
    </section>
  `;
}
