import type { IconDef } from '../../icons/types';
import { renderIcon } from '../../icons/render';

/** 上下左右の矢印（Heroicons の arrows-pointing-out に近い形）。 */
const ARROWS_MOVE: IconDef = {
  name: 'arrows-move',
  viewBox: '0 0 20 20',
  fill: 'none',
  body: '<path d="M10 2.5v15M2.5 10h15M10 2.5 7.5 5M10 2.5 12.5 5M10 17.5 7.5 15M10 17.5l2.5-2.5M2.5 10 5 7.5M2.5 10 5 12.5M17.5 10 15 7.5M17.5 10 15 12.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
};
export const arrowsMove = () => renderIcon(ARROWS_MOVE, 'size-4');
