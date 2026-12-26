// 냥이네 마법의 레시피 — v125 공용 UI 크롬 조각
// '고양이와 스프' 감성의 리본형 타이틀 배너: 모달·시트 상단 원목 프레임 위에 얹는 크림·골드 리본.
// (그림 파일 없이 CSS만으로 그려 로딩 비용이 없다)

export function ribbonTitle(text, opts = {}) {
  const iconHtml = opts.icon ? `<span class="v125-ribbon-ico" aria-hidden="true">${opts.icon}</span>` : '';
  const cls = `v125-ribbon${opts.cls ? ' ' + opts.cls : ''}`;
  return `<div class="${cls}"><span class="v125-ribbon-tail l" aria-hidden="true"></span><span class="v125-ribbon-face">${iconHtml}<strong class="v125-ribbon-text">${text}</strong></span><span class="v125-ribbon-tail r" aria-hidden="true"></span></div>`;
}
