import { each, html, type Signal } from '@hidemikimura/vanji';
import { Button } from '../components/button/button';
import { Select } from '../components/select/select';
import type { SortDirection, SortState } from '../components/table/sort';
import { xMark } from '../icons/heroicons';
import { renderIcon } from '../icons/render';
import { cx } from '../internal/props';
import { columnTitle, type ManagedColumn } from './columns';
import { tableText } from './text';

export interface SortSettingsProps<T> {
  /** 列の定義。sortable の列だけを選べる。 */
  columns: readonly ManagedColumn<T>[];
  /** 並び順（Table の sorts と同じシグナル）。 */
  sorts: Signal<readonly SortState[]>;
  /** 列の数の上限（既定 3）。 */
  max?: number;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const DEFAULT_MAX = 3;

/** 複数の列の並び順を選ぶ一覧。Shift を押せないタッチの画面のために、見出しの操作と一緒に置く。 */
export function SortSettings<T>(props: SortSettingsProps<T>) {
  const { sorts } = props;
  const sortable = props.columns.filter(c => c.sortable);
  const unused = () => sortable.filter(c => !sorts().some(s => s.key === c.key));
  const title = (column: ManagedColumn<T>) => columnTitle(column as unknown as ManagedColumn<never>);
  const change = (key: string, next: Partial<SortState>) => sorts.update(list => list.map(s => (s.key === key ? { ...s, ...next } : s)));
  const add = () => sorts.update(list => (unused()[0] ? [...list, { key: unused()[0]!.key, direction: 'ascending' }] : list));
  return html`<div class=${cx('vj-sort-settings flex flex-col gap-3', props.class)} role="group" aria-label=${tableText('sorts')}>
    ${each(
      // 位置をキーにする（列を選び直しても、選んだ欄が作り直されてフォーカスが外れないように）
      sorts().map((sort, i) => ({ i, sort })),
      row => html`<div class="flex items-center gap-1">
        <div class="min-w-0 flex-1">${Select({ size: 'sm', label: () => tableText('sortKey', { n: row.i + 1 }), value: () => row.sort.key, options: () => sortable.filter(c => c.key === row.sort.key || unused().includes(c)).map(c => ({ value: c.key, label: title(c) })), onChange: key => change(row.sort.key, { key }) })}</div>
        <div class="w-24">${Select({ size: 'sm', label: () => tableText('sortDirection', { n: row.i + 1 }), value: () => row.sort.direction, options: () => [{ value: 'ascending', label: tableText('ascending') }, { value: 'descending', label: tableText('descending') }], onChange: direction => change(row.sort.key, { direction: direction as SortDirection }) })}</div>
        ${Button({ size: 'sm', variant: 'ghost', iconOnly: true, label: () => tableText('removeSort', { n: row.i + 1 }), onClick: () => sorts.update(list => list.filter(s => s.key !== row.sort.key)) }, renderIcon(xMark, 'size-4'))}
      </div>`,
      { key: 'i' },
    )}
    <div>${Button({ size: 'sm', disabled: () => sorts().length >= (props.max ?? DEFAULT_MAX) || !unused().length, onClick: add }, () => tableText('addSort'))}</div>
  </div>`;
}
