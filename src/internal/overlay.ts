import { signal } from '@hidemikimura/vanji';

/** 開いているモーダル（<dialog> の showModal）の積み重ね。通知の置き場所を決めるのに使う。 */
const stack = signal<readonly HTMLElement[]>([]);

export const pushModal = (el: HTMLElement): void => stack.update(list => [...list, el]);
export const removeModal = (el: HTMLElement): void => stack.update(list => list.filter(item => item !== el));
/** いちばん上のモーダル（なければ undefined）。シグナルを読むので effect の中で追従できる。 */
export const topModal = (): HTMLElement | undefined => stack().at(-1);

let scrollLocks = 0;
let savedOverflow = '';

/** モーダルが開いている間、背後のページをスクロールさせない（入れ子にも対応）。 */
export function lockScroll(): () => void {
  const root = document.documentElement;
  if (scrollLocks++ === 0) {
    savedOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--scrollLocks === 0) root.style.overflow = savedOverflow;
  };
}

/** popover を開く（未対応の環境では何もしない）。 */
export const showPopover = (el: HTMLElement): void => {
  if (typeof el.showPopover === 'function' && !el.matches(':popover-open')) el.showPopover();
};
/** popover を閉じる（未対応の環境では何もしない）。 */
export const hidePopover = (el: HTMLElement): void => {
  if (typeof el.hidePopover === 'function' && el.matches(':popover-open')) el.hidePopover();
};

/** いま focus のある要素（あとで戻すため）。 */
export const activeElement = (): HTMLElement | null =>
  document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;

/** popover を開閉し、状態を data-open にも書く（Popover API のない環境でも状態を読めるように）。 */
export const setPopoverOpen = (el: HTMLElement, open: boolean): void => {
  if (open) {
    el.dataset.open = '';
    showPopover(el);
  } else {
    delete el.dataset.open;
    hidePopover(el);
  }
};
export const isPopoverOpen = (el: HTMLElement): boolean => el.dataset.open !== undefined;

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable=""], [contenteditable="true"]';

/** 中の最初の操作できる要素（autofocus を優先）に focus を移す。なければ fallback（既定は container 自身）。 */
export function focusFirst(container: HTMLElement, fallback: HTMLElement = container): void {
  const candidates = [...container.querySelectorAll<HTMLElement>(`[autofocus], ${FOCUSABLE}`)].filter(
    el => !(el as HTMLButtonElement).disabled && el.tabIndex >= 0 && el !== container,
  );
  const target = candidates.find(el => el.hasAttribute('autofocus')) ?? candidates[0] ?? fallback;
  target.focus();
}

/** 開いている間、スクロール・画面の大きさの変化で位置を直す。止める関数を返す。 */
export function followLayout(update: () => void): () => void {
  window.addEventListener('scroll', update, true);
  window.addEventListener('resize', update);
  return () => {
    window.removeEventListener('scroll', update, true);
    window.removeEventListener('resize', update);
  };
}
