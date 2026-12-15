// 냥이네 마법의 레시피 - 깔끔한 인디 게임 스튜디오 감성 커스텀 벡터 아이콘 시스템

const BASE = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

export const ICONS = {
  house: `<svg ${BASE} class="ui-svg"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9.5"/><path d="M9.5 21v-6a2.5 2.5 0 0 1 5 0v6"/></svg>`,
  pot: `<svg ${BASE} class="ui-svg"><path d="M4 11h16v3a7 7 0 0 1-14 0v-3z"/><path d="M2 11h20"/><path d="M9 7c0-1.5 1.5-2 1.5-3.5"/><path d="M14.5 7c0-1.5 1.5-2 1.5-3.5"/></svg>`,
  cat: `<svg ${BASE} class="ui-svg"><path d="M12 5c-1.8 0-3.4.5-4.6 1.3L4.5 4v5.2A7.5 7.5 0 0 0 4 12c0 4.2 3.6 7.5 8 7.5s8-3.3 8-7.5c0-.9-.2-1.9-.5-2.8V4l-2.9 2.3A8.7 8.7 0 0 0 12 5z"/><circle cx="9" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1" fill="currentColor" stroke="none"/><path d="M10.5 15c.5.5 1 .7 1.5.7s1-.2 1.5-.7"/></svg>`,
  gamepad: `<svg ${BASE} class="ui-svg"><rect x="2" y="6" width="20" height="12" rx="6"/><path d="M6 12h4"/><path d="M8 10v4"/><circle cx="15.5" cy="10.8" r="1" fill="currentColor" stroke="none"/><circle cx="17.8" cy="13" r="1" fill="currentColor" stroke="none"/></svg>`,
  mission: `<svg ${BASE} class="ui-svg"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M9 3h6v3H9z"/><path d="M8 11l2 2 5-4"/><path d="M8 16h8"/></svg>`,
  paw: `<svg viewBox="0 0 24 24" class="ui-svg" fill="currentColor"><ellipse cx="12" cy="15.5" rx="5" ry="4"/><circle cx="6.5" cy="10" r="2.1"/><circle cx="10" cy="6.8" r="2.1"/><circle cx="14" cy="6.8" r="2.1"/><circle cx="17.5" cy="10" r="2.1"/></svg>`,
  star: `<svg viewBox="0 0 24 24" class="ui-svg" fill="currentColor"><path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" class="ui-svg" fill="currentColor"><path d="M13.5 2L5 13.5h6L9.5 22 19 10.5h-6L13.5 2z"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" class="ui-svg" fill="currentColor"><path d="M12 20.5s-7.5-4.7-9.3-9.3C1.4 7.7 3.8 4 7.5 4c2 0 3.6 1.1 4.5 2.6C12.9 5.1 14.5 4 16.5 4c3.7 0 6.1 3.7 4.8 7.2-1.8 4.6-9.3 9.3-9.3 9.3z"/></svg>`,
  soundOn: `<svg ${BASE} class="ui-svg"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>`,
  soundOff: `<svg ${BASE} class="ui-svg"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/></svg>`,
  decor: `<svg ${BASE} class="ui-svg"><path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"/></svg>`,
  fish: `<svg ${BASE} class="ui-svg"><path d="M2 12s4-6 10-6c4.2 0 7.5 2.8 9 6-1.5 3.2-4.8 6-9 6-6 0-10-6-10-6z"/><path d="M2 12l-1-3v6l1-3z"/><circle cx="16" cy="11" r="1" fill="currentColor" stroke="none"/></svg>`,
  edit: `<svg ${BASE} class="ui-svg"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
  trophy: `<svg ${BASE} class="ui-svg"><path d="M6 9H4a2 2 0 0 1 0-4h2"/><path d="M18 9h2a2 2 0 0 0 0-4h-2"/><path d="M6 4h12v5a6 6 0 0 1-12 0V4z"/><path d="M12 15v5"/><path d="M8 20h8"/></svg>`,
  gift: `<svg ${BASE} class="ui-svg"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>`,
  back: `<svg ${BASE} class="ui-svg"><path d="M15 18l-6-6 6-6"/></svg>`,
  refresh: `<svg ${BASE} class="ui-svg"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
  dice: `<svg ${BASE} class="ui-svg"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/></svg>`,
  close: `<svg ${BASE} class="ui-svg"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>`,
  lock: `<svg ${BASE} class="ui-svg"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  check: `<svg ${BASE} class="ui-svg"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`
};

export function icon(name) {
  return ICONS[name] || '';
}
