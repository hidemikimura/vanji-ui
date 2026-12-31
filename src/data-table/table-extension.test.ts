import { root, signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { Pagination } from '../components/pagination/pagination';
import { nextSorts, sortRows, type SortState } from '../components/table/sort';
import { Table } from '../components/table/table';
import { $, pointer, render } from '../test-utils';
import { ColumnSettings, createColumns, createSelection, createTableQuery, SelectionBar, SortSettings, type ColumnLayout, type ManagedColumn } from './index';

interface Row {
  id: number;
  name: string;
  team: string;
  score: number;
}
const COLUMNS: ManagedColumn<Row>[] = [
  { key: 'name', header: '名前', rowHeader: true, required: true, width: '10rem', pinned: 'start', sortable: true },
  { key: 'team', header: 'チーム', width: '120px', sortable: true },
  { key: 'score', header: '評価', width: '100px', align: 'end', sortable: true },
  { key: 'memo', header: 'メモ', cell: r => `メモ ${r.id}` },
];
const makeRows = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `行${i + 1}`, team: i % 2 ? 'B' : 'A', score: i % 3 }));
const texts = (host: ParentNode, selector: string) => [...host.querySelectorAll(selector)].map(el => el.textContent!.trim());
const key = (el: Element, k: string, init: KeyboardEventInit = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));
const byName = (host: ParentNode, name: string) => [...host.querySelectorAll<HTMLElement>('button, input, select')].find(b => (b.getAttribute('aria-label') ?? (b.closest('label') ?? b).textContent!.trim()) === name)!;

describe('multiple sort', () => {
  test('nextSorts', () => {
    const asc = (k: string): SortState => ({ key: k, direction: 'ascending' });
    const desc = (k: string): SortState => ({ key: k, direction: 'descending' });
    expect(nextSorts([], 'a', false)).toEqual([asc('a')]);
    expect(nextSorts([asc('a')], 'a', false)).toEqual([desc('a')]);
    expect(nextSorts([asc('a'), asc('b')], 'b', false)).toEqual([asc('b')]);
    expect(nextSorts([asc('a')], 'b', true)).toEqual([asc('a'), asc('b')]);
    expect(nextSorts([asc('a'), asc('b')], 'a', true)).toEqual([desc('a'), asc('b')]);
    expect(nextSorts([desc('a'), asc('b')], 'a', true)).toEqual([asc('b')]);
    expect(nextSorts([asc('a'), asc('b'), asc('c')], 'd', true)).toHaveLength(3);
  });

  test('sortRows compares by the first column, then the next, with empty values last', () => {
    const rows = [{ a: 1, b: 1 }, { a: null, b: 9 }, { a: 2, b: 1 }, { a: 1, b: 2 }];
    expect(sortRows(rows, [{ key: 'a', direction: 'descending' }, { key: 'b', direction: 'descending' }])).toEqual([rows[2], rows[3], rows[0], rows[1]]);
    expect(sortRows(rows, { key: 'a', direction: 'ascending' })).toEqual([rows[0], rows[3], rows[2], rows[1]]);
    expect(sortRows(rows, [])).toEqual(rows);
  });

  test('Shift + click adds a column; aria-sort stays on the first one and the order is announced', () => {
    const sorts = signal<readonly SortState[]>([]);
    const host = render(() => Table({ columns: COLUMNS, rows: makeRows(3), sorts }));
    const [name, team] = [...host.querySelectorAll<HTMLButtonElement>('th button')];
    team!.click();
    name!.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    expect(sorts()).toEqual([{ key: 'team', direction: 'ascending' }, { key: 'name', direction: 'ascending' }]);
    expect([...host.querySelectorAll('th')].map(th => th.getAttribute('aria-sort'))).toEqual([null, 'ascending', null, null]);
    expect(name!.textContent).toContain('並べ替え 2 番目、昇順');
  });

  test('SortSettings edits the same state without Shift', () => {
    const sorts = signal<readonly SortState[]>([]);
    const host = render(() => SortSettings({ columns: COLUMNS, sorts }));
    byName(host, '並べ替えを追加').click();
    byName(host, '並べ替えを追加').click();
    const select = byName(host, '並べ替え 2 の項目') as HTMLSelectElement;
    expect([...select.options].map(o => o.value)).toEqual(['team', 'score']);
    select.value = 'score';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(select.isConnected).toBe(true);
    byName(host, '並べ替え 1 を外す').click();
    expect(sorts()).toEqual([{ key: 'score', direction: 'ascending' }]);
  });
});

describe('columns', () => {
  const show = (columns = createColumns(COLUMNS), extra = {}) => ({ columns, host: render(() => Table({ columns: COLUMNS, columnState: columns, rows: makeRows(2), selectable: true, ...extra })) });

  test('hides, moves and pins columns in the header, the cells and the col widths', () => {
    const { columns, host } = show();
    expect(texts(host, 'th')).toEqual(['', '名前', 'チーム', '評価', 'メモ']);
    const nameCell = $(host, 'tbody td:nth-child(2)');
    columns.setVisible('team', false);
    columns.move('memo', -1);
    columns.setPin('score', 'end');
    expect(texts(host, 'th')).toEqual(['', '名前', 'メモ', '評価']);
    expect(texts(host, 'tbody tr:first-child td')).toEqual(['', '行1', 'メモ 1', '0']);
    expect($(host, 'tbody td:nth-child(2)')).toBe(nameCell);
    expect([...host.querySelectorAll('col')].map(c => c.style.width)).toEqual(['2.75rem', '160px', '', '100px']);
    const [select, name, memo, score] = [...host.querySelectorAll<HTMLElement>('tbody tr:first-child td')];
    expect([select!.style.left, name!.getAttribute('style'), memo!.getAttribute('style'), score!.style.right]).toEqual(['0px', expect.stringContaining('2.75rem + 0px'), null, '0px']);
    expect(name!.className).toContain('sticky');
  });

  test('restores a layout, ignores broken parts, and adds new columns where they are defined', () => {
    const columns = createColumns(COLUMNS, { initial: JSON.parse('{"version":1,"order":["score","gone","name","score"],"hidden":["name","gone","score"],"widths":{"score":5,"name":"wide","gone":9},"pinned":{"score":"end","name":"middle"}}') });
    expect(columns.layout()).toEqual({ version: 1, order: ['score', 'memo', 'name', 'team'], hidden: ['score'], widths: { score: 56 }, pinned: { score: 'end' } } satisfies ColumnLayout);
    const saved = JSON.parse(JSON.stringify(columns.layout()));
    expect(createColumns(COLUMNS, { initial: saved }).layout()).toEqual(columns.layout());
    for (const broken of [null, 'x', 3, [], { version: 9 }]) expect(createColumns(COLUMNS, { initial: broken }).layout().order).toEqual(['name', 'team', 'score', 'memo']);
    columns.reset();
    expect(columns.layout().pinned).toEqual({ name: 'start' });
  });

  test('never hides required columns or the last one', () => {
    const columns = createColumns(COLUMNS.map(c => ({ ...c, required: c.key === 'name' })));
    for (const c of COLUMNS) columns.setVisible(c.key, false);
    expect(columns.visible().map(c => c.key)).toEqual(['name']);
  });

  test('resizes with the keyboard and by dragging, and stops while the table is disabled', () => {
    const disabled = signal(false);
    const { columns, host } = show(undefined, { disabled });
    const handle = $(host, '[role=separator][aria-label="チーム の列の幅"]');
    key(handle, 'ArrowRight');
    expect([columns.widthOf('team'), handle.getAttribute('aria-valuenow')]).toEqual([136, '136']);
    key(handle, 'Enter');
    expect(columns.widthOf('team')).toBe(120);
    pointer(handle, 'pointerdown', 100, 0);
    pointer(document, 'pointermove', 150, 0);
    expect(columns.widthOf('team')).toBe(170);
    key(document.body, 'Escape');
    pointer(document, 'pointermove', 300, 0);
    expect(columns.widthOf('team')).toBe(120);
    key(handle, 'ArrowLeft', { shiftKey: true });
    expect(columns.widthOf('team')).toBe(56);
    disabled.set(true);
    key(handle, 'ArrowRight');
    expect(columns.widthOf('team')).toBe(56);
  });

  test('works with virtual scroll: only the visible rows are in the DOM', () => {
    const columns = createColumns(COLUMNS);
    const host = render(() => Table({ columns: COLUMNS, columnState: columns, rows: makeRows(10_000), rowHeight: 40 }));
    const rendered = host.querySelectorAll('tbody tr[data-key]').length;
    columns.move('score', -1);
    expect(host.querySelectorAll('tbody tr[data-key]')).toHaveLength(rendered);
    expect(rendered).toBeLessThan(30);
    expect($<HTMLTableCellElement>(host, 'tr[aria-hidden] td').colSpan).toBe(4);
    columns.setVisible('team', false);
    expect($<HTMLTableCellElement>(host, 'tr[aria-hidden] td').colSpan).toBe(3);
  });

  test('ColumnSettings changes visibility and order, and keeps the focus', () => {
    const columns = createColumns(COLUMNS);
    const host = render(() => ColumnSettings({ columns }));
    expect((byName(host, '名前') as HTMLInputElement).disabled).toBe(true);
    byName(host, 'チーム').click();
    expect(columns.isVisible('team')).toBe(false);
    byName(host, 'チーム を前へ').click();
    expect(columns.layout().order[0]).toBe('team');
    expect(document.activeElement!.getAttribute('aria-label')).toBe('チーム を後ろへ');
    expect($(host, '[role=status]').textContent).toBe('チーム を 1 番目に移動しました');
  });

  test('a table without columnState keeps its markup', () => {
    const host = render(() => Table({ columns: COLUMNS, rows: makeRows(1) }));
    expect(host.querySelector('[role=separator]')).toBeNull();
    expect($(host, 'td').hasAttribute('style')).toBe(false);
    expect($(host, 'table').className).not.toContain('table-fixed');
  });
});

test('createTableQuery returns to page 1 when the scope or the sort changes, without an extra request', () => {
  const scope = signal({ tenant: 'a', keyword: '' });
  const query = root(() => createTableQuery({ scope: () => scope(), pageSize: 20 }));
  query.page.set(3);
  const before = query.request();
  scope.set({ tenant: 'a', keyword: '' });
  expect(query.request()).toBe(before);
  scope.set({ tenant: 'a', keyword: 'x' });
  expect(query.request()).toEqual({ scope: { tenant: 'a', keyword: 'x' }, sorts: [], page: 1, pageSize: 20 });
  query.page.set(2);
  query.sorts.set([{ key: 'name', direction: 'ascending' }]);
  expect(query.request().page).toBe(1);
  const host = render(() => Pagination({ page: query.page, total: 100, pageSize: 20 }));
  $(host, 'button[aria-label*="2"]').click();
  expect(query.page()).toBe(2);
});

describe('selection', () => {
  const TOTAL = 45;
  const setup = (keepAcrossQueries = false) => {
    const tenant = signal('a');
    const query = signal('');
    const page = signal([1, 2, 3]);
    const selection = root(() => createSelection({ owner: () => tenant(), query: () => ({ keyword: query() }), keepAcrossQueries }));
    return { tenant, query, page, selection, table: selection.bind(() => page()) };
  };

  test('keeps the rows of other pages', () => {
    const { page, selection, table } = setup();
    table.onSelectionChange([1, 3]);
    page.set([4, 5]);
    expect(table.selected()).toEqual([]);
    table.onSelectionChange([4, 5]);
    table.onSelectionChange([5]);
    expect(selection.value()).toEqual({ mode: 'some', keys: [1, 3, 5] });
    page.set([1, 2, 3]);
    expect(table.selected()).toEqual([1, 3]);
  });

  test('selects everything that matches, with exceptions, without the ids', () => {
    const { page, query, selection, table } = setup();
    query.set('山');
    selection.selectAll();
    table.onSelectionChange([1, 3]);
    page.set([4, 5]);
    expect(table.selected()).toEqual([4, 5]);
    expect(selection.request(TOTAL)).toEqual({ selection: { mode: 'all', query: { keyword: '山' }, except: [2] }, expectedCount: 44 });
    page.set([1, 2, 3]);
    table.onSelectionChange([1, 2, 3]);
    expect(selection.count(TOTAL)).toBe(TOTAL);
  });

  test('is cleared when the query or the tenant changes', () => {
    const { query, tenant, selection, table } = setup();
    selection.selectAll();
    query.set('x');
    expect(selection.value()).toEqual({ mode: 'some', keys: [] });
    table.onSelectionChange([1]);
    tenant.set('b');
    expect(selection.isEmpty(TOTAL)).toBe(true);
  });

  test('keepAcrossQueries keeps single rows, but never "all" and never another tenant', () => {
    const { query, tenant, selection, table } = setup(true);
    table.onSelectionChange([1]);
    query.set('x');
    expect(selection.count(TOTAL)).toBe(1);
    selection.selectAll();
    query.set('y');
    expect(selection.count(TOTAL)).toBe(0);
    table.onSelectionChange([2]);
    tenant.set('b');
    expect(selection.count(TOTAL)).toBe(0);
  });

  test('SelectionBar with a Table: page checkbox, then all matching rows, then one exception', () => {
    const { selection, table } = setup();
    const rows = makeRows(3);
    const run = vi.fn();
    const host = render(() => SelectionBar({ selection, total: TOTAL }, () => (selection.isEmpty(TOTAL) ? null : 'まとめて操作')));
    const list = render(() => Table({ columns: COLUMNS, rows, selectable: true, ...table }));
    const status = () => $(host, '[role=status]').textContent;
    expect(status()).toBe('');
    $(list, 'thead input').click();
    expect(status()).toBe('3 件を選択中');
    byName(host, '検索条件に一致する 45 件すべてを選択').click();
    expect(status()).toBe('検索条件に一致する 45 件すべてを選択中');
    $(list, 'tbody tr:nth-child(2) input').click();
    expect(status()).toBe('検索条件に一致する 44 件を選択中（1 件を除外）');
    byName(host, '選択を解除').click();
    expect([status(), list.querySelectorAll('input:checked').length, run.mock.calls.length]).toEqual(['', 0, 0]);
  });
});
