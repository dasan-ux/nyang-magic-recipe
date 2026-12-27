// 냥이네 마법의 레시피 - v111 📖 포토카드 앨범(사진첩) · 크게 보기 뷰
// 월별 스크랩북 그리드 · 사진 크게 보기(찍은 날짜·층·함께한 냥이 수·프레임·메모·당시 날씨) · 다시 저장·공유·삭제

import { icon } from '../art/icons.js';
// v127: '고양이와 스프' 감성 커스텀 일러스트 아이콘 세트 (OS 이모지 대체)
import { nicon, niconForEmoji } from '../icons.js';
import { formatNum } from '../data.js';
import {
  PHOTO_ALBUM_MAX_PHOTOS, PHOTO_FRAME_LABELS, PHOTO_MEMORY_REWARD,
  groupPhotosByMonth, filterPhotosByMonth, getPhotoAlbumMeta,
  formatPhotoMonthLabel, formatPhotoTimeLabel, getPhotoDateKey,
  isPhotoMemoryRewardClaimed
} from '../photoAlbum.js';

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function shortDateLabel(dateKey = '') {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || ''));
  if (!m) return '';
  return `${Number(m[2])}.${Number(m[3])}`;
}

function fullDateLabel(item) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(item?.dateKey || ''));
  const base = m ? `${m[1]}.${m[2]}.${m[3]}` : '';
  const time = formatPhotoTimeLabel(item?.createdAt);
  return [base, time].filter(Boolean).join(' ');
}

function frameLabel(id) {
  return PHOTO_FRAME_LABELS[id] || PHOTO_FRAME_LABELS.parchment;
}

function weatherText(item) {
  if (!item) return '';
  if (item.weatherLabel) return item.weatherIcon ? `${item.weatherIcon} ${item.weatherLabel.replace(/^[^\s]+\s/, '')}` : item.weatherLabel;
  return item.weatherIcon ? `${item.weatherIcon} 날씨` : '';
}

// ===== 사진첩(앨범) 모달 =====
export function renderPhotoAlbumModal(state, opts = {}) {
  const items = Array.isArray(opts.items) ? opts.items : [];
  const loading = !!opts.loading;
  const error = opts.error || '';
  const monthFilter = opts.monthFilter || 'all';
  const todayKey = opts.dateKey || getPhotoDateKey();
  const meta = getPhotoAlbumMeta(state);
  const rewardDone = isPhotoMemoryRewardClaimed(state, todayKey);
  const maxPhotos = PHOTO_ALBUM_MAX_PHOTOS;
  const total = loading ? (Number(meta.totalPhotos) || items.length) : items.length;

  const groups = groupPhotosByMonth(items);
  const months = groups.map(g => g.monthKey);
  const activeMonth = monthFilter !== 'all' && months.includes(monthFilter) ? monthFilter : 'all';
  const filtered = filterPhotosByMonth(items, activeMonth);
  const r = PHOTO_MEMORY_REWARD;

  const chipsHtml = items.length > 0 ? `
    <div class="pa-month-chips" role="tablist" aria-label="월별 스크랩북">
      <button type="button" class="pa-month-chip ${activeMonth === 'all' ? 'active' : ''}" data-action="filter-photo-month" data-month="all" role="tab" aria-selected="${activeMonth === 'all' ? 'true' : 'false'}">
        전체 <em>${items.length}</em>
      </button>
      ${groups.map(g => `
        <button type="button" class="pa-month-chip ${activeMonth === g.monthKey ? 'active' : ''}" data-action="filter-photo-month" data-month="${esc(g.monthKey)}" role="tab" aria-selected="${activeMonth === g.monthKey ? 'true' : 'false'}">
          ${esc(g.label)} <em>${g.items.length}</em>
        </button>`).join('')}
    </div>` : '';

  const gridHtml = filtered.map(item => {
    const dateTxt = shortDateLabel(item.dateKey);
    const timeTxt = formatPhotoTimeLabel(item.createdAt);
    const wTxt = weatherText(item);
    return `
      <button type="button" class="pa-photo-card pa-frame-${esc(item.frame)}" data-action="open-photo-viewer" data-photo-id="${esc(item.id)}" aria-label="${esc(fullDateLabel(item))} ${esc(item.floorName || '')} 추억 사진 크게 보기">
        <span class="pa-photo-frame">
          <img src="${esc(item.thumb || item.full)}" alt="${esc(item.floorName || '방')} 포토카드" loading="lazy" decoding="async" draggable="false" />
          ${wTxt ? `<span class="pa-photo-weather" title="당시 날씨">${esc(wTxt)}</span>` : ''}
        </span>
        <span class="pa-photo-meta">
          <span class="pa-photo-date">${esc(dateTxt)}${timeTxt ? ` <small>${esc(timeTxt)}</small>` : ''}<span class="pa-photo-cats">${nicon('paw')} ${Number(item.catCount) || 0}</span></span>
          <span class="pa-photo-sub">${esc(item.floorName || '우리 집')} · ${esc(frameLabel(item.frame))}</span>
          ${item.memo ? `<span class="pa-photo-memo">“${esc(item.memo)}”</span>` : ''}
        </span>
      </button>`;
  }).join('');

  let bodyHtml = '';
  if (loading) {
    bodyHtml = `<div class="pa-loading"><span class="pa-loading-ico">${nicon('book')}</span><span>사진첩을 펼치는 중…</span></div>`;
  } else if (error) {
    bodyHtml = `<div class="pa-empty"><div class="pa-empty-ico">${nicon('cat')}</div><strong>사진첩을 불러오지 못했어요</strong><p>${esc(error)}</p></div>`;
  } else if (items.length === 0) {
    bodyHtml = `
      <div class="pa-empty">
        <div class="pa-empty-ico">${nicon('camera')}</div>
        <strong>아직 사진첩이 비어 있어요</strong>
        <p>방의 ${nicon('camera')} 버튼이나 아래 <b>찍기</b> 버튼으로 포토카드를 만든 뒤<br /><b>앨범에 저장</b>을 누르면 여기에 차곡차곡 모여요.</p>
        <button type="button" class="mini-btn adopt pa-empty-btn" data-action="open-photo-card">${icon('camera')} 첫 포토카드 찍기</button>
      </div>`;
  } else if (filtered.length === 0) {
    bodyHtml = `<div class="pa-empty"><div class="pa-empty-ico">${nicon('book')}</div><strong>이 달에는 사진이 없어요</strong><p>다른 달을 골라 보세요.</p></div>`;
  } else {
    const activeLabel = activeMonth === 'all' ? '전체 스크랩북' : formatPhotoMonthLabel(activeMonth);
    bodyHtml = `
      <div class="pa-month-head">
        <strong>${esc(activeLabel)}</strong>
        <small>${filtered.length}장${activeMonth === 'all' && items.length > 12 ? ' · 최신순' : ''}</small>
      </div>
      <div class="pa-grid">${gridHtml}</div>`;
  }

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card photo-album-modal">
        <div class="pa-head">
          <div class="pa-title">
            <div class="modal-top-badge">포토카드 앨범</div>
            <h3>${icon('book')} 사진첩</h3>
            <div class="pa-sub">냥이네 추억 앨범 · <strong>${formatNum(total)}</strong> / ${maxPhotos}장</div>
          </div>
          <div class="pa-head-btns">
            <button type="button" class="pa-camera-btn" data-action="open-photo-card">${icon('camera')} 찍기</button>
            <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${icon('close')}</button>
          </div>
        </div>

        <div class="pa-reward-banner ${rewardDone ? 'is-done' : ''}">
          <span class="pa-reward-ico" aria-hidden="true">${rewardDone ? nicon('check') : nicon('gift')}</span>
          <span class="pa-reward-text">
            <strong>오늘의 사진 추억 보상 ${rewardDone ? '· 완성!' : ''}</strong>
            <small>${rewardDone
              ? '오늘의 추억을 완성했어요! 내일 자정에 새로운 추억이 열려요'
              : `오늘 첫 포토카드를 저장하면 ${nicon('star')}${r.stars} · ${nicon('paw')}${formatNum(r.jelly)} · 함께 찍힌 냥이 호감도 +${r.affection}`}</small>
          </span>
        </div>

        ${chipsHtml}
        <div class="pa-body-wrap"><div class="pa-body">${bodyHtml}</div></div>

        <div class="pa-foot">최대 ${maxPhotos}장 · 가득 차면 가장 오래된 사진부터 정리돼요 · 사진은 이 기기에만 저장됩니다</div>
      </div>
    </div>
  `;
}

// ===== 사진 크게 보기 모달 =====
export function renderPhotoViewerModal(state, item, opts = {}) {
  if (!item) return '';
  const confirmDelete = !!opts.confirmDelete;
  const canShare = !!opts.canShare;
  const index = Number.isFinite(opts.index) ? opts.index : -1;
  const total = Number.isFinite(opts.total) ? opts.total : 0;
  const catCount = Number(item.catCount) || (Array.isArray(item.catIds) ? item.catIds.length : 0);
  const wTxt = weatherText(item);
  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card photo-viewer-modal" data-photo-frame="${esc(item.frame)}">
        <div class="pv-head">
          <button type="button" class="pv-back-btn" data-action="photo-viewer-back">${icon('back')}<span>사진첩</span></button>
          <div class="pv-title">
            <div class="modal-top-badge">추억 한 컷</div>
            <h3>${esc(item.floorName || '우리 집')}의 추억</h3>
            <div class="pv-sub">${index >= 0 && total > 0 ? `${index + 1} / ${total}장 · ` : ''}${esc(formatPhotoMonthLabel(item.monthKey || (item.dateKey || '').slice(0, 7)))} 스크랩북</div>
          </div>
          <button type="button" class="icon-close-btn" data-action="close-modal" aria-label="닫기">${icon('close')}</button>
        </div>

        <div class="pv-photo-wrap pa-frame-${esc(item.frame)}">
          <img class="pv-photo" src="${esc(item.full || item.thumb)}" alt="${esc(item.floorName || '방')} 추억 포토카드" draggable="false" />
        </div>

        <div class="pv-meta-grid">
          <div class="pv-meta"><span>찍은 날짜</span><strong>${esc(fullDateLabel(item))}</strong></div>
          <div class="pv-meta"><span>방</span><strong>${esc(item.floorName || '우리 집')}</strong></div>
          <div class="pv-meta"><span>함께한 냥이</span><strong>${catCount > 0 ? `${catCount}마리` : '조용히 쉬는 방'}</strong></div>
          <div class="pv-meta"><span>프레임</span><strong>${esc(frameLabel(item.frame))}</strong></div>
          <div class="pv-meta"><span>당시 날씨</span><strong>${esc(wTxt || '날씨 확인 중')}</strong></div>
          <div class="pv-meta"><span>메모</span><strong class="pv-memo">${item.memo ? `“${esc(item.memo)}”` : '메모 없음'}</strong></div>
        </div>

        ${confirmDelete ? `
        <div class="pv-delete-confirm">
          <span class="pvd-text">이 추억 사진을 정말 삭제할까요? 되돌릴 수 없어요.</span>
          <div class="pvd-btns">
            <button type="button" class="mini-btn outline" data-action="photo-viewer-delete-cancel">취소</button>
            <button type="button" class="mini-btn danger pv-delete-yes" data-action="photo-viewer-delete-confirm" data-photo-id="${esc(item.id)}">삭제하기</button>
          </div>
        </div>` : `
        <div class="pv-action-row ${canShare ? 'is-three' : 'is-two'}">
          ${canShare ? `
          <button type="button" class="mini-btn outline" data-action="photo-viewer-share">
            <span>${nicon('mail')}</span><span>공유</span>
          </button>` : ''}
          <button type="button" class="mini-btn outline pv-delete-btn" data-action="photo-viewer-delete">
            <span>${nicon('close')}</span><span>삭제</span>
          </button>
          <button type="button" class="mini-btn adopt" data-action="photo-viewer-download">
            <span>${nicon('floppy')}</span><span>PNG 다시 저장</span>
          </button>
        </div>`}

        <div class="pv-hint">사진을 다시 저장하면 1080×1350 포토카드 PNG로 내려받아요</div>
      </div>
    </div>
  `;
}

// ===== 미션 게시판 · 의상실에서 여는 진입 카드 =====
export function renderPhotoAlbumEntry(state, opts = {}) {
  const meta = getPhotoAlbumMeta(state);
  const total = opts.count != null ? opts.count : (Number(meta.totalPhotos) || 0);
  const todayKey = opts.dateKey || getPhotoDateKey();
  const done = isPhotoMemoryRewardClaimed(state, todayKey);
  const r = PHOTO_MEMORY_REWARD;
  return `
    <button type="button" class="fu-entry-card pa-entry-card" data-action="open-photo-album">
      <span class="fu-entry-ico" aria-hidden="true">${nicon('book')}</span>
      <span class="fu-entry-body">
        <span class="fu-entry-top"><strong>포토카드 사진첩</strong><span class="fu-entry-tag">${formatNum(total)} / ${PHOTO_ALBUM_MAX_PHOTOS}장</span></span>
        <span class="fu-entry-sub">${done
          ? `오늘의 추억 완성 ${nicon('check')} · 월별 스크랩북에서 추억을 다시 꺼내 보세요`
          : `오늘 첫 사진을 저장하면 ${nicon('star')}${r.stars} · ${nicon('paw')}${formatNum(r.jelly)} · 호감도 +${r.affection} · 월별 스크랩북`}</span>
      </span>
      <span class="fu-entry-arrow" aria-hidden="true">›</span>
    </button>`;
}
