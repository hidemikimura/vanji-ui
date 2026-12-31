import { computed, each, html, onCleanup, signal } from '@hidemikimura/vanji';
import { arrowDown, arrowUp, chevronUpDown } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { checkHeld } from '../../internal/diagnostics';
import { t } from '../../internal/i18n';
import { cx, held, read, writeBack, type Content, type MaybeReactive } from '../../internal/props';
import { LockableCheckbox } from '../checkbox/checkbox';
import { Spinner } from '../spinner/spinner';
import { nextSort, type SortState } from './sort';
import { rangeBetween, visibleRange, windowItems, type WindowItem } from './virtual';

export type RowKey = string | number;

export interface TableColumn<T> {
  /** 列の識別子。cell がなければ row[key] を表示する。並べ替えの key にもなる。 */
  key: string;
  /** 見出しの中身。 */
  header: Content;
  /** セルの中身（Badge・リンクなど）。なければ row[key] をそのまま出す。 */
  cell?: (row: T) => Content;
  /** 見出しを並べ替えのボタンにする。 */
  sortable?: boolean;
  /** 文字の寄せ（数値の列は end）。 */
  align?: 'start' | 'center' | 'end';
  /** 列の幅（'8rem' など）。 */
  width?: string;
  /** 行の名前として読み上げる列（選択のチェックボックスのラベルに使う）。 */
  rowHeader?: boolean;
}

export interface TableProps<T> {
  /** 列の定義（最初の 1 回だけ読む）。 */
  columns: readonly TableColumn<T>[];
  /** 行のデータ。シグナルを渡すと、変わった行だけを描き直す。 */
  rows: MaybeReactive<readonly T[]>;
  /** 行を区別するプロパティ名か関数（既定 'id'）。 */
  rowKey?: (keyof T & string) | ((row: T) => RowKey);
  /** 表の名前（aria-label）。 */
  label?: string;
  /** 1 行おきに背景の色を付ける。 */
  striped?: boolean;
  /** スクロールしても見出しを上に残す（maxHeight と組み合わせる）。 */
  stickyHeader?: boolean;
  /** 読み込み中（表の上にスピナーを重ね、aria-busy を付ける）。見た目と読み上げだけで、操作は止めない。止めるのは disabled。 */
  loading?: MaybeReactive<boolean>;
  /**
   * 表の操作（行の選択・すべて選択・並べ替え・onRowClick）を止める。フォーカスと選択はそのまま残り、false に戻すと続きから操作できる。
   * cell で置いたボタンやリンクは止めない（それぞれの disabled に同じ値を渡す）。二重送信は、処理の側でも防ぐ。
   */
  disabled?: MaybeReactive<boolean>;
  /** 行がないときの表示（既定「データがありません」）。 */
  empty?: Content;
  /** 並び順。書き込めるシグナルを渡すと、見出しを押したときに書き換わる（固定値・省略は最初の並び順）。並べ替え自体は sortRows で行う。 */
  sort?: MaybeReactive<SortState | null>;
  /** 見出しを押したとき（次の並び順）。 */
  onSort?: (sort: SortState) => void;
  /** 行を選べるようにする（先頭にチェックボックスの列）。 */
  selectable?: boolean;
  /** 選んでいる行のキー。書き込めるシグナルを渡すと双方向（固定値・省略は最初の選択）。 */
  selected?: MaybeReactive<readonly RowKey[]>;
  /** 選択が変わったとき（選んでいる行のキー）。 */
  onSelectionChange?: (keys: RowKey[]) => void;
  /** 行を押したとき（選択のチェックボックスを除く）。指定すると、行にマウスを重ねた見た目になる。 */
  onRowClick?: (row: T, event: MouseEvent) => void;
  /**
   * 1 行の高さ（px）。指定すると仮想スクロールになり、見えている行とその前後だけを描く（数万行でも軽い）。
   * 行の高さはすべて同じで、長い文字は省略する。表の高さは maxHeight、見出しは上に固定される。
   */
  rowHeight?: number;
  /** 表の最大の高さ（CSS の長さ）。仮想スクロールでは既定 var(--vj-table-max-height, 24rem)。 */
  maxHeight?: string;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const ALIGN = { start: 'text-left', center: 'text-center', end: 'text-right' } as const;
const CELL = 'px-3 align-middle';
const HEAD = 'px-3 py-2 text-left text-xs font-semibold text-fg-muted whitespace-nowrap bg-surface-muted';
const SORT_BUTTON =
  'inline-flex items-center gap-1 rounded-sm font-[inherit] text-[length:inherit] cursor-pointer hover:text-fg aria-disabled:cursor-not-allowed aria-disabled:opacity-(--vj-opacity-disabled) outline outline-1 outline-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** データの表。行の配列と列の定義から作る。 */
export function Table<T>(props: TableProps<T>) {
  const keyOf = (row: T): RowKey => {
    const rowKey = props.rowKey ?? ('id' as keyof T & string);
    return typeof rowKey === 'function' ? rowKey(row) : (row[rowKey] as RowKey);
  };
  const rows = () => read(props.rows);
  const columns = () => props.columns;
  const selectedSource = held<readonly RowKey[]>(props.selected, []);
  const sortSource = held<SortState | null>(props.sort, null);
  const selected = computed(() => new Set(read(selectedSource) ?? []));
  const sort = () => read(sortSource) ?? null;
  const loading = () => !!read(props.loading);
  const locked = () => !!read(props.disabled);
  // disabled を使わない表では、行ごとのチェックボックスに余分な処理を足さない
  const checkboxLock = props.disabled === undefined ? undefined : locked;
  const columnCount = props.columns.length + (props.selectable ? 1 : 0);

  const setSelection = (keys: RowKey[]) => {
    writeBack(selectedSource, keys);
    props.onSelectionChange?.(keys);
    checkHeld(props, { component: 'Table', prop: 'selected', callbacks: 'onSelectionChange', source: props.selected, next: keys, handled: !!props.onSelectionChange });
  };
  /** Shift を押しながら選ぶと、前に選んだ行からの範囲をまとめて付け外しする。 */
  let anchor: RowKey | undefined;
  let shiftPressed = false;
  const toggleRow = (key: RowKey, checked: boolean, event: Event) => {
    const current = read(selectedSource) ?? [];
    const keys = shiftPressed && anchor !== undefined ? rangeBetween(allKeys(), anchor, key) : [key];
    shiftPressed = false;
    anchor = key;
    const without = current.filter(k => !keys.includes(k));
    setSelection(checked ? [...without, ...keys] : without);
    // 選択を受け取る側が断ったとき（上限など）は、チェックの見た目を今の選択に戻す
    (event.target as HTMLInputElement).checked = selected().has(key);
  };
  const allKeys = () => rows().map(keyOf);
  const selectedCount = () => {
    const chosen = selected();
    return chosen.size ? allKeys().filter(key => chosen.has(key)).length : 0;
  };
  const allSelected = () => rows().length > 0 && selectedCount() === rows().length;
  const someSelected = () => {
    const count = selectedCount();
    return count > 0 && count < rows().length;
  };
  const toggleAll = (checked: boolean, event: Event) => {
    setSelection(checked ? allKeys() : []);
    // toggleRow と同じく、断られたときの見た目を戻す
    const input = event.target as HTMLInputElement;
    const count = selectedCount();
    input.checked = count > 0 && count === rows().length;
    input.indeterminate = count > 0 && count < rows().length;
  };

  const onSortClick = (column: TableColumn<T>) => {
    if (locked()) return;
    const next = nextSort(sort(), column.key);
    writeBack(sortSource, next);
    props.onSort?.(next);
    checkHeld(props, { component: 'Table', prop: 'sort', callbacks: 'onSort', source: props.sort, next, handled: !!props.onSort });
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

  const virtual = props.rowHeight !== undefined && props.rowHeight > 0;
  const rowHeight = props.rowHeight ?? 0;
  const sticky = props.stickyHeader || virtual;
  const scrollTop = signal(0);
  const viewport = signal(0);
  const range = computed(() => (virtual ? visibleRange(rows().length, rowHeight, scrollTop(), viewport()) : { start: 0, end: rows().length }));
  /** フォーカスのある行（範囲の外へスクロールしても描いておく）。 */
  const focusedKey = signal<string | undefined>(undefined);
  // 行の入れ物は、同じ行・同じ位置なら同じものを使い回す（変わると、その行の中身を作り直すことになるため）
  let itemCache = new Map<T, WindowItem<T>>();
  const items = computed(() => {
    const list = rows();
    const next = new Map<T, WindowItem<T>>();
    const rowItem = (row: T, index: number): WindowItem<T> => {
      const cached = itemCache.get(row);
      const item = cached?.kind === 'row' && cached.index === index ? cached : { kind: 'row' as const, key: `r:${String(keyOf(row))}`, row, index };
      next.set(row, item);
      return item;
    };
    const key = focusedKey();
    const focusedIndex = key === undefined ? undefined : list.findIndex(row => String(keyOf(row)) === key);
    const result = virtual ? windowItems(list, range(), rowHeight, focusedIndex, rowItem) : list.map(rowItem);
    itemCache = next;
    return result;
  });
  const rowOf = (item: WindowItem<T>) => (item as Extract<WindowItem<T>, { kind: 'row' }>).row;
  const indexOf = (item: WindowItem<T>) => (item as Extract<WindowItem<T>, { kind: 'row' }>).index;
  const onFocusIn = (event: FocusEvent) => {
    const tr = (event.target as Element).closest?.('tr[data-key]') as HTMLElement | null;
    focusedKey.set(tr?.dataset.key);
  };
  const onFocusOut = (event: FocusEvent) => {
    const next = event.relatedTarget as Element | null;
    if (!next?.closest?.('tbody')) focusedKey.set(undefined);
  };

  let scroller!: HTMLElement;
  let frame = 0;
  const onScroll = () => {
    if (!virtual || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      scrollTop.set(scroller.scrollTop);
    });
  };
  if (virtual) {
    onCleanup(() => cancelAnimationFrame(frame));
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(() => viewport.set(scroller.clientHeight));
      queueMicrotask(() => scroller && observer.observe(scroller));
      onCleanup(() => observer.disconnect());
    }
  }
  /** 行の上の区切り線（border だと行の高さが変わるので、影で描く）。 */
  const rowClass = (row: T, index: number) =>
    cx(
      index > 0 && '[&>td]:shadow-[inset_0_1px_0_0_var(--vj-color-ring-divider)]',
      props.striped && index % 2 === 1 && 'bg-surface-muted',
      props.onRowClick && !locked() && 'cursor-pointer hover:bg-item-hover',
      selected().has(keyOf(row)) && 'bg-surface-accent',
    );
  const cellClass = (column: TableColumn<T>) => cx(CELL, virtual ? 'overflow-hidden text-ellipsis whitespace-nowrap py-0' : 'py-2', column.align && ALIGN[column.align]);

  const headerCell = (column: TableColumn<T>) => html`<th
    scope="col"
    class=${cx(HEAD, column.align && ALIGN[column.align], sticky && 'sticky top-0 z-(--vj-z-sticky)')}
    aria-sort=${ariaSort(column)}
  >${column.sortable ? html`<button type="button" class=${SORT_BUTTON} aria-disabled=${locked() ? 'true' : null} @click=${() => onSortClick(column)}>${column.header}${sortIcon(column)}</button>` : column.header}</th>`;

  const selectHeader = props.selectable
    ? html`<th scope="col" class=${cx(HEAD, sticky && 'sticky top-0 z-(--vj-z-sticky)')}>${LockableCheckbox({ checked: () => allSelected(), indeterminate: () => someSelected(), label: () => t('table.selectAll'), onChange: toggleAll }, undefined, checkboxLock)}</th>`
    : null;

  return html`<div
    class=${cx('vj-table relative overflow-auto rounded-card bg-surface ring-1 ring-inset ring-line-card', props.class)}
    style=${virtual || props.maxHeight ? `max-height: ${props.maxHeight ?? 'var(--vj-table-max-height, 24rem)'}` : null}
    aria-busy=${loading() ? 'true' : null}
    data-virtual=${virtual ? '' : null}
    ref=${(el: HTMLElement) => (scroller = el)}
    @scroll=${onScroll}
  >
    <table class=${cx('w-full border-collapse text-sm text-fg', virtual && 'table-fixed')} aria-label=${props.label ?? null} aria-rowcount=${String(rows().length + 1)}>
      <colgroup>${props.selectable ? html`<col style="width: 2.75rem" />` : null}${props.columns.map(column => html`<col style=${column.width ? `width: ${column.width}` : null} />`)}</colgroup>
      <thead class="shadow-[inset_0_-1px_0_0_var(--vj-color-ring-divider)]">
        <tr aria-rowindex="1">${selectHeader}${each(columns(), column => headerCell(column), { key: 'key' })}</tr>
      </thead>
      <tbody @focusin=${onFocusIn} @focusout=${onFocusOut}>${each(items(), item =>
        item.kind === 'gap'
          ? html`<tr aria-hidden="true" style=${`height: ${item.height}px`}><td colspan=${columnCount} class="p-0"></td></tr>`
          : html`<tr
          data-key=${String(keyOf(rowOf(item)))}
          class=${rowClass(rowOf(item), indexOf(item))}
          style=${virtual ? `height: ${rowHeight}px` : null}
          aria-rowindex=${String(indexOf(item) + 2)}
          @click=${(event: MouseEvent) => locked() || props.onRowClick?.(rowOf(item), event)}
        >${props.selectable ? html`<td class=${cx(CELL, virtual ? 'py-0' : 'py-2')} @click=${(event: MouseEvent) => ((shiftPressed = event.shiftKey), event.stopPropagation())}>${LockableCheckbox({ checked: () => selected().has(keyOf(rowOf(item))), label: () => t('table.selectRow', { name: rowName(rowOf(item)) }), onChange: (checked, event) => toggleRow(keyOf(rowOf(item)), checked, event) }, undefined, checkboxLock)}</td>` : null}${each(columns(), column => html`<td class=${cellClass(column)}>${cellContent(column, rowOf(item))}</td>`, { key: 'key' })}</tr>`, { key: 'key' })}${rows().length === 0 && !loading() ? html`<tr><td colspan=${columnCount} class="px-4 py-8 text-center text-sm text-fg-muted">${props.empty ?? t('table.empty')}</td></tr>` : null}</tbody>
    </table>
    ${loading() ? html`<div class="pointer-events-none absolute inset-0 grid place-items-center bg-surface/60">${Spinner({ size: 'lg', variant: 'primary' })}</div>` : null}
  </div>`;
}
