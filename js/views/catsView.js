// 냥이네 마법의 레시피 - 고양이 가족 · 코스튬 옷장 · 마법 능력 · 일기장 뷰

import { CATS, COSTUMES, HOUSE_FLOORS, getCatLevelInfo, formatNum } from '../data.js';
import { renderCatSVG } from '../art/cats.js';

export function renderCatsView(ctx) {
  const { state, selectedDiaryCatId, selectedWardrobeCatId } = ctx;
  const nickname = state.settings.nickname || '엄마';

  const ownedList = CATS.filter(c => state.ownedCats.includes(c.id));
  const lockedList = CATS.filter(c => !state.ownedCats.includes(c.id));

  const ownedHtml = ownedList.map(cat => {
    const exp = state.catExp[cat.id] || 0;
    const lvInfo = getCatLevelInfo(exp);
    const actualRate = (cat.jellyPerSec * (1 + (lvInfo.lv - 1) * 0.15)).toFixed(1);
    const costume = (state.catCostumes && state.catCostumes[cat.id]) || 'none';
    const floorObj = HOUSE_FLOORS.find(f => f.id === cat.floor);
    const isDiaryOpen = selectedDiaryCatId === cat.id;
    const isWardrobeOpen = selectedWardrobeCatId === cat.id;

    const wardrobeHtml = isWardrobeOpen ? `
      <div class="wardrobe-box">
        <div class="diary-box-title">👒 ${cat.name}의 코스튬 옷장</div>
        <div class="wardrobe-grid">
          ${COSTUMES.map(co => {
            const isOwned = (state.ownedCostumes || ['none']).includes(co.id);
            const isWearing = costume === co.id;
            const canBuy = co.costType === 'stars' ? state.stars >= co.cost : state.jelly >= co.cost;
            const priceLabel = co.costType === 'stars' ? `⭐${co.cost}` : `🐾${formatNum(co.cost)}`;
            return `
              <button class="costume-tile ${isWearing ? 'wearing' : ''} ${!isOwned && !canBuy ? 'dim' : ''}"
                      data-action="${isOwned ? 'equip-costume' : 'buy-costume'}"
                      data-cat-id="${cat.id}"
                      data-costume-id="${co.id}">
                <span class="co-ico">${co.icon}</span>
                <span class="co-name">${co.name}</span>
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
          <div class="cat-avatar-box">${renderCatSVG(cat.id, { standalone: true, mood: 'happy', costume })}</div>
          <div class="cat-info">
            <div class="cat-name-row">
              <strong>${cat.name}</strong>
              <span class="cat-tag">${cat.personality}</span>
              <span class="lv-badge">Lv.${lvInfo.lv}</span>
            </div>
            <div class="cat-breed">${cat.breed} · ${floorObj ? floorObj.shortName : '1층'}</div>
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
            👒 옷장
          </button>
          <button class="mini-btn outline" data-action="toggle-diary" data-cat-id="${cat.id}">
            📔 일기장
          </button>
        </div>
        ${wardrobeHtml}
        ${diaryHtml}
      </div>
    `;
  }).join('');

  const lockedHtml = lockedList.map(cat => {
    const canAdopt = state.jelly >= cat.cost;
    return `
      <div class="cat-card locked">
        <div class="cat-card-top">
          <div class="cat-avatar-box locked-avatar">${renderCatSVG(cat.id, { standalone: true, mood: 'idle' })}</div>
          <div class="cat-info">
            <div class="cat-name-row">
              <strong>${cat.name}</strong>
              <span class="cat-tag muted">${cat.personality}</span>
            </div>
            <div class="cat-breed">${cat.breed}</div>
            <div class="cat-magic-badge muted">🪄 ${cat.magicTitle}: ${cat.magicDesc}</div>
            <div class="cat-rate">입양 시 🐾 +${cat.jellyPerSec}/초 · ❤️+${cat.heartPerPet}</div>
          </div>
        </div>
        <div class="cat-card-actions">
          <button class="mini-btn adopt ${canAdopt ? '' : 'disabled'}" data-action="adopt-cat" data-cat-id="${cat.id}">
            🐾 ${formatNum(cat.cost)} 젤리로 가족 맞이하기
          </button>
        </div>
      </div>
    `;
  }).join('');

  return `
    <section class="view-cats">
      <div class="section-intro">
        <h2>🐱 셰어하우스 고양이 (${ownedList.length}/${CATS.length})</h2>
        <p>고양이마다 고유 마법 능력을 갖고 있어요! 귀여운 모자·리본도 입혀주세요.</p>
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
