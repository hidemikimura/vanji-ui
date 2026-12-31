import { each, html, signal } from '@hidemikimura/vanji';
import { Button } from '../components/button/button';
import { Checkbox } from '../components/checkbox/checkbox';
import { Select } from '../components/select/select';
import { arrowDown, arrowUp } from '../icons/heroicons';
import { renderIcon } from '../icons/render';
import { cx } from '../internal/props';
import { columnTitle, type ColumnPin, type Columns, type ManagedColumn } from './columns';
import { tableText } from './text';

export interface ColumnSettingsProps<T> {
  /** 列の状態（createColumns）。 */
  columns: Columns<T>;
  /** 列の固定を選ばせない。 */
  hidePin?: boolean;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

/** 列の表示・順序・固定を変える一覧。Popover や Dialog の中に置く。 */
export function ColumnSettings<T>(props: ColumnSettingsProps<T>) {
  const { columns } = props;
  const message = signal('');
  let root!: HTMLElement;
  const title = (column: ManagedColumn<T>) => columnTitle(column as unknown as ManagedColumn<never>);
  const move = (column: ManagedColumn<T>, offset: -1 | 1) => {
    columns.move(column.key, offset);
    const at = columns.layout().order.indexOf(column.key);
    message.set(tableText('moved', { name: title(column), n: at + 1 }));
    // 端に着いて押せなくなったら、反対向きのボタンへ移す
    const buttons = root.querySelectorAll<HTMLButtonElement>(`[data-column="${CSS.escape(column.key)}"] button`);
    const target = offset < 0 ? buttons[0] : buttons[1];
    (target?.disabled ? [...buttons].find(b => !b.disabled) : target)?.focus();
  };
  const indexOf = (column: ManagedColumn<T>) => columns.layout().order.indexOf(column.key);
  return html`<div class=${cx('vj-column-settings flex flex-col gap-3', props.class)} role="group" aria-label=${tableText('columns')} ref=${(el: HTMLElement) => (root = el)}>
    <ul class="m-0 flex list-none flex-col gap-1 p-0">${each(
      columns.all(),
      column => html`<li class="flex items-center gap-1" data-column=${column.key}>
        <div class="min-w-0 flex-1">${Checkbox({ checked: () => columns.isVisible(column.key), disabled: () => columns.isVisible(column.key) && !columns.canHide(column.key), onChange: checked => columns.setVisible(column.key, checked) }, () => title(column))}</div>
        ${props.hidePin
          ? null
          : html`<div class="w-28 shrink-0">${Select({
              size: 'sm',
              label: () => tableText('pin', { name: title(column) }),
              value: () => columns.pinOf(column.key) ?? 'none',
              options: () => [{ value: 'none', label: tableText('pinNone') }, { value: 'start', label: tableText('pinStart') }, { value: 'end', label: tableText('pinEnd') }],
              onChange: value => columns.setPin(column.key, value === 'none' ? undefined : (value as ColumnPin)),
            })}</div>`}
        ${Button({ size: 'sm', variant: 'ghost', iconOnly: true, label: () => tableText('moveUp', { name: title(column) }), disabled: () => indexOf(column) === 0, onClick: () => move(column, -1) }, renderIcon(arrowUp, 'size-4'))}
        ${Button({ size: 'sm', variant: 'ghost', iconOnly: true, label: () => tableText('moveDown', { name: title(column) }), disabled: () => indexOf(column) === columns.all().length - 1, onClick: () => move(column, 1) }, renderIcon(arrowDown, 'size-4'))}
      </li>`,
      { key: 'key' },
    )}</ul>
    <div>${Button({ size: 'sm', onClick: () => columns.reset() }, () => tableText('reset'))}</div>
    <p role="status" class="sr-only">${message()}</p>
  </div>`;
}
