// 냥이네 마법의 레시피 - 고양이 가족 · 맞춤 피팅 코스튬 옷장 · 마법 능력 · 일기장 뷰

import {
  CATS, COSTUMES, HOUSE_FLOORS,
  getCatLevelInfo, getCatEffectiveRate, formatNum
} from '../data.js';
import { renderCatSVG } from '../art/cats.js';

export function renderCatsView(ctx) {
  const { state, selectedDiaryCatId, selectedWardrobeCatId } = ctx;
  const nickname = state.settings.nickname || '엄마';
  const unlockedFloors = state.unlockedFloors || ['kitchen'];

  const ownedList = CATS.filter(c => state.ownedCats.includes(c.id));
  const lockedList = CATS.filter(c => !state.ownedCats.includes(c.id));

  const ownedHtml = ownedList.map(cat => {
    const exp = state.catExp[cat.id] || 0;
    const lvInfo = getCatLevelInfo(exp);
    const actualRate = getCatEffectiveRate(cat, state).toFixed(1);
    const costumeId = (state.catCostumes && state.catCostumes[cat.id]) || 'none';
    const costumeObj = COSTUMES.find(c => c.id === costumeId) || COSTUMES[0];
    const floorObj = HOUSE_FLOORS.find(f => f.id === cat.floor);
    const isDiaryOpen = selectedDiaryCatId === cat.id;
    const isWardrobeOpen = selectedWardrobeCatId === cat.id;

    const wardrobeHtml = isWardrobeOpen ? `
      <div class="wardrobe-box">
        <div class="wardrobe-preview-stage">
          <div class="wardrobe-preview-cat">
            ${renderCatSVG(cat.id, { mood: 'happy', costume: costumeId, sizeClass: 'preview-xl' })}
          </div>
          <div class="wardrobe-preview-meta">
            <div class="wp-title">👒 ${cat.name} 맞춤 코디</div>
            <div class="wp-wearing">${costumeObj.icon} <strong>${costumeObj.name}</strong></div>
            <div class="wp-bonus">${costumeObj.bonusPct > 0 ? `✨ 수익 +${costumeObj.bonusPct}% 적용 중` : '코스튬 착용 시 젤리 수익 보너스!'}</div>
          </div>
        </div>
        <div class="wardrobe-grid">
          ${COSTUMES.map(co => {
            const isOwned = (state.ownedCostumes || ['none']).includes(co.id);
            const isWearing = costumeId === co.id;
            const canBuy = co.costType === 'stars' ? state.stars >= co.cost : state.jelly >= co.cost;
            const priceLabel = co.costType === 'stars' ? `⭐${co.cost}` : `🐾${formatNum(co.cost)}`;
            return `
              <button class="costume-tile ${isWearing ? 'wearing' : ''} ${!isOwned && !canBuy ? 'dim' : ''}"
                      data-action="${isOwned ? 'equip-costume' : 'buy-costume'}"
                      data-cat-id="${cat.id}"
                      data-costume-id="${co.id}"
                      title="${co.desc}">
                <span class="co-ico">${co.icon}</span>
                <span class="co-name">${co.name}</span>
                ${co.bonusPct > 0 ? `<span class="co-bonus">+${co.bonusPct}%</span>` : '<span class="co-bonus muted">기본</span>'}
                <span class="co-state">${isWearing ? '✓ 착용중' : (isOwned ? '입히기' : priceLabel)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    const diaryHtml = isDiaryOpen ? `
      <div class="cat-diary-box">
        <div class="diary-box-title">📔 ${cat.name}의 비밀 일기장</div>
        ${cat.diaries.map(d => {
          const unlocked = lvInfo.lv >= d.lv;
          return `
            <div class="diary-entry ${unlocked ? 'unlocked' : 'locked'}">
              <div class="diary-entry-head">
                <span class="diary-lv">Lv.${d.lv}</span>
                <span class="diary-title">${unlocked ? d.title : '친밀도를 높이면 열려요 🔒'}</span>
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
          <div class="cat-avatar-box">${renderCatSVG(cat.id, { mood: 'happy', costume: costumeId })}</div>
          <div class="cat-info">
            <div class="cat-name-row">
              <strong>${cat.name}</strong>
              <span class="cat-tag">${cat.personality}</span>
              <span class="lv-badge">Lv.${lvInfo.lv}</span>
            </div>
            <div class="cat-breed">
              ${cat.breed} · ${floorObj ? floorObj.shortName : '1층'}
              ${costumeObj.bonusPct > 0 ? ` · <span class="cat-costume-pill">${costumeObj.icon} +${costumeObj.bonusPct}%</span>` : ''}
            </div>
            <div class="cat-magic-badge">🪄 <strong>${cat.magicTitle}</strong>: ${cat.magicDesc}</div>
            <div class="cat-rate">🐾 +${actualRate}/초 · 쓰다듬기 ❤️+${cat.heartPerPet}</div>
            <div class="exp-bar-wrap">
              <div class="exp-bar-fill" style="width:${lvInfo.pct}%"></div>
            </div>
          </div>
        </div>
        <div class="cat-card-actions">
          <button class="mini-btn soft" data-action="pet-cat-card" data-cat-id="${cat.id}">💕 쓰담</button>
          <button class="mini-btn warm ${isWardrobeOpen ? 'active' : ''}" data-action="toggle-wardrobe" data-cat-id="${cat.id}">
            👒 꾸미기
          </button>
          <button class="mini-btn outline ${isDiaryOpen ? 'active-outline' : ''}" data-action="toggle-diary" data-cat-id="${cat.id}">
            📔 일기장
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
          <div class="cat-avatar-box locked-avatar">${renderCatSVG(cat.id, { mood: 'idle' })}</div>
          <div class="cat-info">
            <div class="cat-name-row">
              <strong>${cat.name}</strong>
              <span class="cat-tag muted">${cat.personality}</span>
            </div>
            <div class="cat-breed">${cat.breed} · ${HOUSE_FLOORS.find(f => f.id === cat.floor)?.shortName || '1층'}</div>
            <div class="cat-magic-badge muted">🪄 ${cat.magicTitle}: ${cat.magicDesc}</div>
            <div class="cat-rate">입양 시 🐾 +${cat.jellyPerSec}/초 · ❤️+${cat.heartPerPet}</div>
          </div>
        </div>
        <div class="cat-card-actions">
          ${needFloor
            ? `<button class="mini-btn outline disabled" disabled>🔒 ${floorObj?.shortName || '상위 층'} 확장 후 입양 가능</button>`
            : `<button class="mini-btn adopt ${canAdopt ? '' : 'disabled'}" data-action="adopt-cat" data-cat-id="${cat.id}">
                 🐾 ${formatNum(cat.cost)} 젤리로 가족 맞이하기
               </button>`
          }
        </div>
      </div>
    `;
  }).join('');

  return `
    <section class="view-cats">
      <div class="section-intro">
        <h2>🐱 셰어하우스 고양이 (${ownedList.length}/${CATS.length})</h2>
        <p>각 고양이 체형에 딱 맞는 맞춤 코스튬으로 꾸미고, 고유 마법을 활성화해 보세요!</p>
      </div>

      <div class="cat-list">
        ${ownedHtml}
      </div>

      ${lockedList.length > 0 ? `
        <div class="section-subhead">✨ 새로 만날 수 있는 마법 고양이 친구들</div>
        <div class="cat-list">
          ${lockedHtml}
        </div>
      ` : `
        <div class="all-done-banner">🎉 8마리 모든 고양이 가족이 셰어하우스에 모였어요!</div>
      `}
    </section>
  `;
}
