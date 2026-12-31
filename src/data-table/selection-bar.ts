import { html } from '@hidemikimura/vanji';
import { Button } from '../components/button/button';
import { flag } from '../internal/control';
import { cx, read, type Content, type MaybeReactive } from '../internal/props';
import type { Selection } from './selection';
import { tableText } from './text';

export interface SelectionBarProps<Q> {
  /** 選択の状態（createSelection）。 */
  selection: Selection<Q>;
  /** いまの検索条件に一致する件数。 */
  total: MaybeReactive<number>;
  /** 選択の操作（全件を選ぶ・解除）を止める。 */
  disabled?: MaybeReactive<boolean>;
  /** 「検索条件に一致する全件を選択」を出さない。 */
  hideSelectAll?: boolean;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

/** 選択の件数と、「一致する全件を選択」「選択を解除」。children に一括操作のボタンを置く。 */
export function SelectionBar<Q>(props: SelectionBarProps<Q>, children?: Content) {
  const { selection } = props;
  const total = () => read(props.total);
  const count = () => selection.count(total());
  const text = () => {
    if (!count()) return '';
    if (!selection.isAll()) return tableText('selected', { count: count() });
    const except = total() - count();
    return tableText(except ? 'selectedExcept' : 'selectedAll', { count: count(), except });
  };
  const offersAll = () => !props.hideSelectAll && count() > 0 && !selection.isAll() && total() > count();
  return html`<div class=${cx('vj-selection-bar flex min-h-9 flex-wrap items-center gap-2 text-sm text-fg', props.class)}>
    <p role="status" class="font-medium">${text()}</p>
    ${offersAll() ? Button({ size: 'sm', variant: 'ghost', disabled: () => flag(props.disabled), onClick: () => selection.selectAll() }, () => tableText('selectMatching', { total: total() })) : null}
    ${count() || selection.isAll() ? Button({ size: 'sm', variant: 'ghost', disabled: () => flag(props.disabled), onClick: () => selection.clear() }, () => tableText('clearSelection')) : null}
    ${read(children)}
  </div>`;
}
