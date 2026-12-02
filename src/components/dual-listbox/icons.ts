import { chevronLeft, chevronRight } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';

/** 「すべて」の印（矢印を 2 つ重ねる）。 */
const doubled = (icon: typeof chevronLeft) => {
  const wrap = document.createElement('span');
  wrap.className = 'inline-flex -space-x-2.5';
  wrap.append(renderIcon(icon, 'size-4'), renderIcon(icon, 'size-4'));
  return wrap;
};
export const chevronDoubleRightIcon = () => doubled(chevronRight);
export const chevronDoubleLeftIcon = () => doubled(chevronLeft);
