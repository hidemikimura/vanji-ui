import type { IconDef } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** アイコンを装飾用の <svg> 要素にする（読み上げない）。 */
export function renderIcon(icon: IconDef, className = 'size-5'): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('viewBox', icon.viewBox);
  svg.setAttribute('fill', icon.fill);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  // body はライブラリ同梱、または利用者が登録した固定の SVG 断片
  svg.innerHTML = icon.body;
  return svg;
}
