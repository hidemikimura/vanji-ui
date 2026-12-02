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
