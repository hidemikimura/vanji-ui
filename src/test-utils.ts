import { mount, type Renderable } from '@hidemikimura/vanji';
import { afterEach } from 'vitest';

let cleanups: Array<() => void> = [];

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
