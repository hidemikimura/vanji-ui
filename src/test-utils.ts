import { mount, type Renderable } from '@hidemikimura/vanji';
import { afterEach } from 'vitest';

let cleanups: Array<() => void> = [];

// jsdom には Popover API がなく、[popover] の中身を非表示（フォーカスできない）とみなすので、テストでは常に表示する
const popoverStyle = document.createElement('style');
popoverStyle.textContent = '[popover] { display: block; }';
document.head.append(popoverStyle);

afterEach(() => {
  for (const cleanup of cleanups) cleanup();
  cleanups = [];
  document.body.innerHTML = '';
});

/** 部品を document に描画し、その入れ物を返す。テストの終わりに自動で外す。 */
export function render(component: () => Renderable): HTMLElement {
  const host = document.createElement('div');
  document.body.append(host);
  cleanups.push(mount(component, host));
  return host;
}

export const $ = <E extends Element = HTMLElement>(root: ParentNode, selector: string): E => {
  const el = root.querySelector<E>(selector);
  if (!el) throw new Error(`not found: ${selector}`);
  return el;
};

/** 要素の位置を決める（jsdom はレイアウトしないので、ドラッグのテストで使う）。 */
export function setRect(el: Element, rect: { left: number; top: number; width: number; height: number }): void {
  const full = { ...rect, x: rect.left, y: rect.top, right: rect.left + rect.width, bottom: rect.top + rect.height };
  el.getBoundingClientRect = () => ({ ...full, toJSON: () => full }) as DOMRect;
}

/** ポインターのイベントを出す（jsdom の PointerEvent が無くても動くよう、MouseEvent に pointerType を足す）。 */
export function pointer(target: EventTarget, type: string, x: number, y: number, pointerType = 'mouse'): void {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  target.dispatchEvent(event);
}

/** マウスで el を (x, y) までドラッグして離す。 */
export function dragTo(el: Element, x: number, y: number, from = { x: 1, y: 1 }): void {
  pointer(el, 'pointerdown', from.x, from.y);
  pointer(document, 'pointermove', from.x + 10, from.y + 10);
  pointer(document, 'pointermove', x, y);
  pointer(document, 'pointerup', x, y);
}
