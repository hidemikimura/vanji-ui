import { computed, html, signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { nextSort, sortRows, type SortState } from './table/sort';
import { Table } from './table/table';
import { Tabs } from './tabs/tabs';

const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

describe('Tabs', () => {
  const items = [
    { value: 'all', label: 'すべて', panel: html`<p>全件</p>` },
    { value: 'open', label: '未処理', panel: html`<p>未処理の一覧</p>` },
    { value: 'closed', label: '完了', panel: 'done', disabled: true },
  ];

  test('selects by click and keeps a signal in sync', () => {
    const tab = signal<string | undefined>('all');
    const onChange = vi.fn();
    const host = render(() => Tabs({ items, value: tab, onChange, label: '注文' }));
    const tabs = [...host.querySelectorAll<HTMLButtonElement>('[role=tab]')];
    const panels = [...host.querySelectorAll<HTMLElement>('[role=tabpanel]')];
    expect(tabs.map(t => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(panels.map(p => p.hidden)).toEqual([false, true, true]);
    tabs[1].click();
    expect(tab()).toBe('open');
    expect(onChange).toHaveBeenCalledWith('open');
    expect(panels.map(p => p.hidden)).toEqual([true, false, true]);
    expect(tabs[1].tabIndex).toBe(0);
    tab.set('all');
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(panels[0].getAttribute('aria-labelledby')).toBe(tabs[0].id);
  });

  test('arrow keys skip disabled tabs and wrap around', () => {
    const host = render(() => Tabs({ items }));
    const tabs = [...host.querySelectorAll<HTMLButtonElement>('[role=tab]')];
    key(tabs[0], 'ArrowRight');
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[1]);
    key(tabs[1], 'ArrowRight');
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    key(tabs[0], 'End');
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
  });

  test('manual activation moves focus only', () => {
    const host = render(() => Tabs({ items, activation: 'manual' }));
    const tabs = [...host.querySelectorAll<HTMLButtonElement>('[role=tab]')];
    key(tabs[0], 'ArrowRight');
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[1]);
    key(tabs[1], 'Enter');
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
  });
});

describe('sort helpers', () => {
  test('nextSort toggles direction on the same column', () => {
    expect(nextSort(null, 'name')).toEqual({ key: 'name', direction: 'ascending' });
    expect(nextSort({ key: 'name', direction: 'ascending' }, 'name')).toEqual({ key: 'name', direction: 'descending' });
    expect(nextSort({ key: 'name', direction: 'descending' }, 'age')).toEqual({ key: 'age', direction: 'ascending' });
  });

  test('sortRows sorts numbers and text without mutating and puts empty values last', () => {
    const rows = [{ n: 10, s: 'b' }, { n: 2, s: 'a10' }, { n: null, s: 'a2' }];
    const byN = sortRows(rows, { key: 'n', direction: 'descending' });
    expect(byN.map(r => r.n)).toEqual([10, 2, null]);
    expect(sortRows(rows, { key: 's', direction: 'ascending' }).map(r => r.s)).toEqual(['a2', 'a10', 'b']);
    expect(rows[0].n).toBe(10);
    expect(sortRows(rows, null)).not.toBe(rows);
  });
});

describe('Table', () => {
  type Order = { id: number; customer: string; total: number };
  const data: Order[] = [
    { id: 1, customer: '山田', total: 3000 },
    { id: 2, customer: '佐藤', total: 1200 },
  ];
  const columns = [
    { key: 'customer', header: '顧客', sortable: true, rowHeader: true },
    { key: 'total', header: '金額', align: 'end' as const, cell: (r: Order) => `¥${r.total.toLocaleString()}` },
  ];
  const bodyText = (host: HTMLElement) => [...host.querySelectorAll('tbody tr')].map(tr => tr.textContent?.replace(/\s+/g, ''));

  test('renders rows, custom cells and an empty state', () => {
    const rows = signal<Order[]>(data);
    const host = render(() => Table({ columns, rows, label: '注文' }));
    expect($(host, 'table').getAttribute('aria-label')).toBe('注文');
    expect(bodyText(host)).toEqual(['山田¥3,000', '佐藤¥1,200']);
    rows.update(list => list.map(r => (r.id === 2 ? { ...r, total: 99 } : r)));
    expect(bodyText(host)).toEqual(['山田¥3,000', '佐藤¥99']);
    rows.set([]);
    expect(bodyText(host)).toEqual(['データがありません']);
  });

  test('sorts through a sort signal and sortRows', () => {
    const sort = signal<SortState | null>(null);
    const rows = computed(() => sortRows(data, sort()));
    const host = render(() => Table({ columns, rows, sort }));
    const th = $(host, 'th');
    $<HTMLButtonElement>(th, 'button').click();
    expect(sort()).toEqual({ key: 'customer', direction: 'ascending' });
    expect(th.getAttribute('aria-sort')).toBe('ascending');
    expect(bodyText(host)).toEqual(['佐藤¥1,200', '山田¥3,000']);
    $<HTMLButtonElement>(th, 'button').click();
    expect(th.getAttribute('aria-sort')).toBe('descending');
    expect(bodyText(host)).toEqual(['山田¥3,000', '佐藤¥1,200']);
  });

  test('selects rows and all rows', () => {
    const selected = signal<readonly (string | number)[]>([]);
    const onRowClick = vi.fn();
    const host = render(() => Table({ columns, rows: data, selectable: true, selected, onRowClick }));
    const boxes = () => [...host.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
    expect(boxes()[1].getAttribute('aria-label')).toBe('山田 を選択');
    boxes()[1].click();
    expect(selected()).toEqual([1]);
    expect(onRowClick).not.toHaveBeenCalled();
    expect(boxes()[0].indeterminate).toBe(true);
    boxes()[0].click();
    expect(selected()).toEqual([1, 2]);
    expect(boxes()[0].checked).toBe(true);
    boxes()[0].click();
    expect(selected()).toEqual([]);
    ($(host, 'tbody td:nth-child(2)') as HTMLElement).click();
    expect(onRowClick).toHaveBeenCalledWith(data[0], expect.any(MouseEvent));
  });

  test('shows a loading overlay', () => {
    const loading = signal(true);
    const host = render(() => Table({ columns, rows: [], loading }));
    expect($(host, '.vj-table').getAttribute('aria-busy')).toBe('true');
    expect(host.querySelector('.vj-spinner')).not.toBeNull();
    loading.set(false);
    expect(host.querySelector('.vj-spinner')).toBeNull();
  });
});
