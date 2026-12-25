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
  check: `<svg ${BASE} class="ui-svg"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  // v115: UI 리스킨 — 헤더·독·탭·주요 버튼의 이모지를 대체하는 라인 아이콘 세트
  target: `<svg ${BASE} class="ui-svg"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>`,
  hammer: `<svg ${BASE} class="ui-svg"><path d="M14.5 5.5L18.5 9.5"/><path d="M12.5 3.5l8 8-2 2-8-8 2-2z"/><path d="M4 20l7.2-7.2"/><path d="M8.8 8.8l2.4 2.4"/></svg>`,
  scroll: `<svg ${BASE} class="ui-svg"><path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2V4z"/><path d="M6 4a2 2 0 0 0-2 2v2h2"/><path d="M10 9h6M10 13h6"/></svg>`,
  sparkle: `<svg ${BASE} class="ui-svg"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z"/><path d="M19 15l.8 1.9 1.9.8-1.9.8L19 20.4l-.8-1.9-1.9-.8 1.9-.8L19 15z"/></svg>`,
  chat: `<svg ${BASE} class="ui-svg"><path d="M20 12a7.5 7.5 0 0 1-7.5 7.5H6l-3 2.5 1-4.2A7.5 7.5 0 1 1 20 12z"/><path d="M8.5 11.5h7M8.5 14.5h4"/></svg>`,
  camera: `<svg ${BASE} class="ui-svg"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.2"/></svg>`,
  book: `<svg ${BASE} class="ui-svg"><path d="M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 1-2-2V5z"/><path d="M20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 0 2-2V5z"/></svg>`,
  mail: `<svg ${BASE} class="ui-svg"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/></svg>`,
  hat: `<svg ${BASE} class="ui-svg"><path d="M4 17c0-5 3.4-9 8-9s8 4 8 9"/><path d="M3 17c0 1.6 4 3 9 3s9-1.4 9-3"/><path d="M10.5 15.5h3"/></svg>`,
  ribbon: `<svg ${BASE} class="ui-svg"><path d="M12 12L5 7.5v9L12 12z"/><path d="M12 12l7-4.5v9L12 12z"/><circle cx="12" cy="12" r="1.8"/><path d="M11 13.5l-2.5 4M13 13.5l2.5 4"/></svg>`,
  wand: `<svg ${BASE} class="ui-svg"><path d="M4 20l10-10"/><path d="M13 9l2 2"/><path d="M17 3l.8 2 2 .8-2 .8L17 8.6l-.8-2-2-.8 2-.8L17 3z"/><path d="M20 13l.5 1.2 1.2.5-1.2.5L20 16.4l-.5-1.2-1.2-.5 1.2-.5L20 13z"/></svg>`,
  crown: `<svg ${BASE} class="ui-svg"><path d="M3 17l1.5-8 4.5 4L12 6l3 7 4.5-4L21 17H3z"/><path d="M4 20h16"/></svg>`,
  flower: `<svg ${BASE} class="ui-svg"><circle cx="12" cy="12" r="2.4"/><path d="M12 9.2c-1.2-3.2.6-5.4 0-6.2-.6.8.8 3-1.8 4.2M14.8 12c3.2-1.2 5.4.6 6.2 0-.8-.6-3 .8-4.2-1.8M12 14.8c1.2 3.2-.6 5.4 0 6.2.6-.8-.8-3 1.8-4.2M9.2 12c-3.2 1.2-5.4-.6-6.2 0 .8.6 3-.8 4.2 1.8"/></svg>`,
  glasses: `<svg ${BASE} class="ui-svg"><circle cx="7" cy="14" r="3.4"/><circle cx="17" cy="14" r="3.4"/><path d="M10.4 14h3.2M3.6 14L5 9M20.4 14L19 9"/></svg>`,
  scarf: `<svg ${BASE} class="ui-svg"><path d="M5 7c2.5 1.6 11.5 1.6 14 0"/><path d="M5 7l1.4 7c2.2 1.3 9 1.3 11.2 0L19 7"/><path d="M14 14.8l1 5.4 2.2-.6-.8-4.6"/></svg>`,
  aura: `<svg ${BASE} class="ui-svg"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg>`,
  diamond: `<svg ${BASE} class="ui-svg"><path d="M7 4h10l4 5-9 11L3 9l4-5z"/><path d="M3 9h18M12 20L9 9l3-5 3 5-3 11z"/></svg>`,
  news: `<svg ${BASE} class="ui-svg"><path d="M4 5h13a2 2 0 0 1 2 2v11a2 2 0 0 0 2-2V8"/><path d="M4 5v13a1 1 0 0 0 1 1h14"/><path d="M7.5 9h7M7.5 12h7M7.5 15h4"/></svg>`,
  flask: `<svg ${BASE} class="ui-svg"><path d="M10 3h4"/><path d="M10.5 3v5.2L5.6 17a2.4 2.4 0 0 0 2.1 3.5h8.6A2.4 2.4 0 0 0 18.4 17L13.5 8.2V3"/><path d="M7.5 14h9"/></svg>`,
  tent: `<svg ${BASE} class="ui-svg"><path d="M12 4L3.5 20h17L12 4z"/><path d="M12 12l-3.2 8h6.4L12 12z"/></svg>`,
  mic: `<svg ${BASE} class="ui-svg"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/><path d="M8.5 21h7"/></svg>`
};

export function icon(name) {
  return ICONS[name] || '';
}
