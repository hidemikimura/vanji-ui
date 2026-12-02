import { computed, each, html } from '@hidemikimura/vanji';
import { arrowDown, arrowUp, chevronUpDown } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { t } from '../../internal/i18n';
import { cx, read, writeBack, type Content, type MaybeReactive } from '../../internal/props';
import { Checkbox } from '../checkbox/checkbox';
import { Spinner } from '../spinner/spinner';
import { nextSort, type SortState } from './sort';

export type RowKey = string | number;

export interface TableColumn<T> {
  /** 列の識別子。cell がなければ row[key] を表示する。並べ替えの key にもなる。 */
  key: string;
  header: Content;
  cell?: (row: T) => Content;
  sortable?: boolean;
  align?: 'start' | 'center' | 'end';
  /** 列の幅（'8rem' など）。 */
  width?: string;
  /** 行の名前として読み上げる列（選択のチェックボックスのラベルに使う）。 */
  rowHeader?: boolean;
}

export interface TableProps<T> {
  columns: readonly TableColumn<T>[];
  rows: MaybeReactive<readonly T[]>;
  /** 行を区別するプロパティ名か関数（既定 'id'）。 */
  rowKey?: (keyof T & string) | ((row: T) => RowKey);
  /** 表の名前（aria-label）。 */
  label?: string;
  striped?: boolean;
  stickyHeader?: boolean;
  loading?: MaybeReactive<boolean>;
  /** 行がないときの表示（既定「データがありません」）。 */
  empty?: Content;
  /** 並び順。書き込めるシグナルを渡すと、見出しを押したときに書き換わる。並べ替え自体は sortRows で行う。 */
  sort?: MaybeReactive<SortState | null>;
  onSort?: (sort: SortState) => void;
  /** 行を選べるようにする（先頭にチェックボックスの列）。 */
  selectable?: boolean;
  /** 選んでいる行のキー。書き込めるシグナルを渡すと双方向。 */
  selected?: MaybeReactive<readonly RowKey[]>;
  onSelectionChange?: (keys: RowKey[]) => void;
  onRowClick?: (row: T, event: MouseEvent) => void;
  class?: string;
}

const ALIGN = { start: 'text-left', center: 'text-center', end: 'text-right' } as const;
const CELL = 'px-3 py-2 align-middle';
const HEAD = 'px-3 py-2 text-left text-xs font-semibold text-fg-muted whitespace-nowrap bg-surface-muted';
const SORT_BUTTON =
  'inline-flex items-center gap-1 rounded-sm font-[inherit] text-[length:inherit] cursor-pointer hover:text-fg outline outline-1 outline-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** データの表。行の配列と列の定義から作る。 */
export function Table<T>(props: TableProps<T>) {
  const keyOf = (row: T): RowKey => {
    const rowKey = props.rowKey ?? ('id' as keyof T & string);
    return typeof rowKey === 'function' ? rowKey(row) : (row[rowKey] as RowKey);
  };
  const rows = () => read(props.rows);
  const columns = () => props.columns;
  const selected = computed(() => new Set(read(props.selected) ?? []));
  const sort = () => read(props.sort) ?? null;
  const loading = () => !!read(props.loading);
  const columnCount = props.columns.length + (props.selectable ? 1 : 0);

  const setSelection = (keys: RowKey[]) => {
    writeBack(props.selected, keys);
    props.onSelectionChange?.(keys);
  };
  const toggleRow = (key: RowKey, checked: boolean) => {
    const current = read(props.selected) ?? [];
    setSelection(checked ? [...current.filter(k => k !== key), key] : current.filter(k => k !== key));
  };
  const allKeys = () => rows().map(keyOf);
  const allSelected = () => allKeys().length > 0 && allKeys().every(key => selected().has(key));
  const someSelected = () => !allSelected() && allKeys().some(key => selected().has(key));
  const toggleAll = (checked: boolean) => setSelection(checked ? allKeys() : []);

  const onSortClick = (column: TableColumn<T>) => {
    const next = nextSort(sort(), column.key);
    writeBack(props.sort, next);
    props.onSort?.(next);
  };
  const ariaSort = (column: TableColumn<T>) => (column.sortable && sort()?.key === column.key ? sort()!.direction : null);
  const sortIcon = (column: TableColumn<T>) => {
    const current = sort();
    const icon = current?.key !== column.key ? chevronUpDown : current.direction === 'ascending' ? arrowUp : arrowDown;
    return renderIcon(icon, cx('size-4', current?.key === column.key ? 'text-fg' : 'text-fg-disabled'));
  };
  const rowName = (row: T) => {
    const column = props.columns.find(c => c.rowHeader) ?? props.columns[0];
    const value = column ? (row as Record<string, unknown>)[column.key] : undefined;
    return value == null ? String(keyOf(row)) : String(value);
  };
  const cellContent = (column: TableColumn<T>, row: T): Content =>
    column.cell ? column.cell(row) : ((row as Record<string, unknown>)[column.key] as Content);

  const headerCell = (column: TableColumn<T>) => html`<th
    scope="col"
    class=${cx(HEAD, column.align && ALIGN[column.align], props.stickyHeader && 'sticky top-0 z-(--vj-z-sticky)')}
    style=${column.width ? `width: ${column.width}` : null}
    aria-sort=${ariaSort(column)}
  >${column.sortable ? html`<button type="button" class=${SORT_BUTTON} @click=${() => onSortClick(column)}>${column.header}${sortIcon(column)}</button>` : column.header}</th>`;

  const selectHeader = props.selectable
    ? html`<th scope="col" class=${cx(HEAD, 'w-10', props.stickyHeader && 'sticky top-0 z-(--vj-z-sticky)')}>${Checkbox({ checked: () => allSelected(), indeterminate: () => someSelected(), label: () => t('table.selectAll'), onChange: toggleAll })}</th>`
    : null;

  return html`<div class=${cx('vj-table relative overflow-auto rounded-card bg-surface ring-1 ring-inset ring-line-card', props.class)} aria-busy=${loading() ? 'true' : null}>
    <table class="w-full border-collapse text-sm text-fg" aria-label=${props.label ?? null}>
      <thead class="shadow-[inset_0_-1px_0_0_var(--vj-color-ring-divider)]">
        <tr>${selectHeader}${each(columns(), column => headerCell(column), { key: 'key' })}</tr>
      </thead>
      <tbody>${each(rows(), row => html`<tr
          class=${cx(
            'border-t border-line-divider first:border-t-0',
            props.striped && 'even:bg-surface-muted',
            props.onRowClick && 'cursor-pointer hover:bg-item-hover',
            selected().has(keyOf(row)) && 'bg-surface-accent',
          )}
          aria-selected=${props.selectable ? String(selected().has(keyOf(row))) : null}
          @click=${(event: MouseEvent) => props.onRowClick?.(row, event)}
        >${props.selectable ? html`<td class=${cx(CELL, 'w-10')} @click=${(event: MouseEvent) => event.stopPropagation()}>${Checkbox({ checked: () => selected().has(keyOf(row)), label: () => t('table.selectRow', { name: rowName(row) }), onChange: checked => toggleRow(keyOf(row), checked) })}</td>` : null}${each(columns(), column => html`<td class=${cx(CELL, column.align && ALIGN[column.align])}>${cellContent(column, row)}</td>`, { key: 'key' })}</tr>`, { key: keyOf })}${rows().length === 0 && !loading() ? html`<tr><td colspan=${columnCount} class="px-4 py-8 text-center text-sm text-fg-muted">${props.empty ?? t('table.empty')}</td></tr>` : null}</tbody>
    </table>
    ${loading() ? html`<div class="pointer-events-none absolute inset-0 grid place-items-center bg-surface/60">${Spinner({ size: 'lg', variant: 'primary' })}</div>` : null}
  </div>`;
}
