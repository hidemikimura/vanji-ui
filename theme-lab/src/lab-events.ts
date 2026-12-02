import { signal } from '@hidemikimura/vanji';
import { SCHEME_EVENT } from './scheme.ts';

/** テーマの値が変わったら、window に出す（コントラストのページなどが計算し直す） */
export const THEME_EVENT = 'lab-theme-change';

/**
 * 色が変わるたびに増える番号。色を読む表示（色の入力欄・コントラスト）は、これを読んで描き直す。
 * テーマ調整・theme.css の保存・ライト / ダークの切り替えで増える。
 */
export const themeVersion = signal(0);
const bump = () => themeVersion.update(n => n + 1);
window.addEventListener(THEME_EVENT, bump);
window.addEventListener(SCHEME_EVENT, bump);

export const notifyThemeChange = (): void => {
  window.dispatchEvent(new Event(THEME_EVENT));
};
