import { computed, html, signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../../test-utils';
import { Button } from '../button/button';
import { Pagination } from '../pagination/pagination';
import type { SortState } from './sort';
import { Table, type RowKey, type TableColumn, type TableProps } from './table';

type Row = { id: number; name: string };
const ROWS: Row[] = Array.from({ length: 50 }, (_, i) => ({ id: i + 1, name: `行 ${i + 1}` }));
const columns: TableColumn<Row>[] = [{ key: 'name', header: '名前', sortable: true, rowHeader: true }];

const setup = (extra: Partial<TableProps<Row>> = {}) => {
  const busy = signal(false);
  const selected = signal<readonly RowKey[]>([2]);
  const sort = signal<SortState | null>(null);
  const onRowClick = vi.fn();
  const host = render(() => Table({ label: '一覧', columns, rows: ROWS, selectable: true, selected, sort, onRowClick, disabled: busy, ...extra }));
  const box = (name: string) => $<HTMLInputElement>(host, `input[aria-label="${name}"]`);
  return { busy, selected, sort, onRowClick, host, box, sortButton: $<HTMLButtonElement>(host, 'th button') };
};

describe.each([
  ['normal', {}],
  ['virtual scroll', { rowHeight: 40 }],
])('Table disabled (%s)', (_, extra) => {
  test('stops selection, select-all, sorting and row clicks, and works again afterwards', () => {
    const { busy, selected, sort, onRowClick, host, box, sortButton } = setup(extra);
    busy.set(true);
    box('行 1 を選択').click();
    box('すべての行を選択').click();
    sortButton.click();
    $(host, 'tbody td:last-child').click();
    expect(selected()).toEqual([2]);
    expect(sort()).toBeNull();
    expect(onRowClick).not.toHaveBeenCalled();
    expect(box('行 1 を選択').checked).toBe(false);
    expect(box('行 2 を選択').checked).toBe(true);

    busy.set(false);
    box('行 1 を選択').click();
    sortButton.click();
    $(host, 'tbody td:last-child').click();
    expect(selected()).toEqual([2, 1]);
    expect(sort()).toEqual({ key: 'name', direction: 'ascending' });
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  test('tells assistive technology and keeps the focus', () => {
    const { busy, box, sortButton } = setup(extra);
    box('行 1 を選択').focus();
    busy.set(true);
    expect(document.activeElement).toBe(box('行 1 を選択'));
    for (const el of [box('行 1 を選択'), box('すべての行を選択'), sortButton]) expect(el.getAttribute('aria-disabled')).toBe('true');
    busy.set(false);
    for (const el of [box('行 1 を選択'), box('すべての行を選択'), sortButton]) expect(el.hasAttribute('aria-disabled')).toBe(false);
    expect(document.activeElement).toBe(box('行 1 を選択'));
  });
});

describe('Table: loading and disabled are separate', () => {
  test('loading alone does not stop operations', () => {
    const { selected, box, host } = setup({ loading: true });
    expect($(host, '.vj-table').getAttribute('aria-busy')).toBe('true');
    box('行 1 を選択').click();
    expect(selected()).toEqual([2, 1]);
  });

  test('controls placed in cells keep working; they take the same signal themselves', () => {
    const busy = signal(true);
    const open = vi.fn();
    const remove = vi.fn();
    const onRowClick = vi.fn();
    const actions: TableColumn<Row>[] = [
      ...columns,
      { key: 'actions', header: '操作', cell: row => html`${Button({ onClick: () => open(row.id) }, '開く')}${Button({ disabled: busy, onClick: () => remove(row.id) }, '削除')}` },
    ];
    const host = render(() => Table({ columns: actions, rows: ROWS.slice(0, 1), disabled: busy, onRowClick }));
    const [openButton, removeButton] = [...host.querySelectorAll<HTMLButtonElement>('td button')];
    openButton.click();
    removeButton.click();
    expect(open).toHaveBeenCalledWith(1);
    expect(remove).not.toHaveBeenCalled();
    expect(onRowClick).not.toHaveBeenCalled();
    busy.set(false);
    removeButton.click();
    expect(remove).toHaveBeenCalledWith(1);
  });
});

describe('Table: who holds the selection and the order', () => {
  const boxes = (host: HTMLElement) => [...host.querySelectorAll<HTMLInputElement>('tbody input')].map(el => el.checked);

  test('without selected / sort, the table keeps them and reports every change', () => {
    const onSelectionChange = vi.fn();
    const onSort = vi.fn();
    const host = render(() => Table({ columns, rows: ROWS.slice(0, 3), selectable: true, onSelectionChange, onSort }));
    const inputs = host.querySelectorAll<HTMLInputElement>('tbody input');
    inputs[0].click();
    inputs[2].click();
    expect(onSelectionChange).toHaveBeenLastCalledWith([1, 3]);
    expect(boxes(host)).toEqual([true, false, true]);
    $(host, 'th button').click();
    $(host, 'th button').click();
    expect(onSort).toHaveBeenLastCalledWith({ key: 'name', direction: 'descending' });
  });

  test('a fixed selected is the starting selection', () => {
    const host = render(() => Table({ columns, rows: ROWS.slice(0, 3), selectable: true, selected: [2] }));
    expect(boxes(host)).toEqual([false, true, false]);
    host.querySelectorAll<HTMLInputElement>('tbody input')[0].click();
    expect(boxes(host)).toEqual([true, true, false]);
  });

  test('with a getter, the checkboxes show the state even when the change is refused', () => {
    const MAX = 1;
    const keys = signal<readonly RowKey[]>([1]);
    const onSelectionChange = (next: RowKey[]) => {
      if (next.length <= MAX) keys.set(next);
    };
    const host = render(() => Table({ columns, rows: ROWS.slice(0, 3), selectable: true, selected: computed(() => keys()), onSelectionChange }));
    host.querySelectorAll<HTMLInputElement>('tbody input')[1].click();
    expect(boxes(host)).toEqual([true, false, false]);
    const all = $<HTMLInputElement>(host, 'thead input');
    all.click();
    expect([all.checked, all.indeterminate]).toEqual([false, true]);
  });
});

describe('Pagination disabled', () => {
  test('stops the page change without losing the focus', () => {
    const page = signal(1);
    const busy = signal(true);
    const host = render(() => Pagination({ page, totalPages: 3, disabled: busy }));
    const next = $<HTMLButtonElement>(host, '[aria-label="次のページ"]');
    next.focus();
    next.click();
    expect(page()).toBe(1);
    expect(next.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(next);
    busy.set(false);
    next.click();
    expect(page()).toBe(2);
  });

  test('stops links too', () => {
    const host = render(() => Pagination({ page: 1, totalPages: 3, hrefTemplate: '?page={page}', disabled: true }));
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    $(host, '[aria-label="次のページ"]').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  test('a fixed page is the starting page', () => {
    const onChange = vi.fn();
    const host = render(() => Pagination({ page: 1, totalPages: 3, onChange }));
    $(host, '[aria-label="次のページ"]').click();
    expect($(host, '[aria-current="page"]').textContent).toBe('2');
    expect(onChange).toHaveBeenCalledWith(2, expect.any(Event));
  });
});
