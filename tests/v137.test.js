// v137 메뉴 레이아웃 통일 · 의상실 칩 깨짐 · 가독성
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const css = fs.readFileSync(new URL('../css/styles.css', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const v137 = css.slice(css.indexOf('v137: 메뉴 레이아웃 통일'));

test('v137 독 통일: 오버레이/모달/드로어 열리면 하단 독 숨김', () => {
  assert.ok(v137.includes('body:has(#overlayRoot.open, #modalRoot.open, #worldDrawerRoot.open) #bottomNavDock'));
  assert.ok(v137.includes('visibility: hidden !important'));
});
test('v137 시트 여백 통일: 전 패널 하단 안전영역+12px', () => {
  assert.ok(v137.includes('calc(12px + env(safe-area-inset-bottom))'));
  assert.ok(!v137.includes('82px + env(safe-area-inset-bottom)'));
});
test('v137 의상실 칩: flex none + nowrap으로 세로 깨짐 방지', () => {
  assert.ok(/wardrobe-cat-tabs > \*[\s\S]*?flex: none !important;[\s\S]*?white-space: nowrap !important;/.test(v137));
  assert.ok(v137.includes('.overlay-sheet-body .wardrobe-grid { max-height: none;'));
  assert.ok(v137.includes('-webkit-line-clamp: 2'));
});
test('v137 가독성: keep-all, 본문 최소 12px, 캐시 v137', () => {
  assert.ok(v137.includes('word-break: keep-all'));
  assert.ok(v137.includes('font-size: max(12px, 0.78rem)'));
  assert.ok(sw.includes('nyang-magic-recipe-v137'));
});
