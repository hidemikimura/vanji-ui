import { signal } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { $, render } from '../test-utils';
import { Table } from './table/table';
import { FALLBACK_VIEWPORT_PX, OVERSCAN, rangeBetween, visibleRange, windowItems } from './table/virtual';

type Row = { id: number; name: string };
const ROW_HEIGHT = 40;
const COUNT = 1000;
const makeRows = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `行 ${i + 1}` }));
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r(undefined)));
const dataRows = (host: HTMLElement) => [...host.querySelectorAll<HTMLTableRowElement>('tbody tr[data-key]')];
const gaps = (host: HTMLElement) => [...host.querySelectorAll<HTMLTableRowElement>('tbody tr[aria-hidden]')].map(tr => tr.style.height);

describe('window math', () => {
  test('visibleRange adds overscan and stays inside the list', () => {
    expect(visibleRange(COUNT, ROW_HEIGHT, 0, 400)).toEqual({ start: 0, end: 10 + OVERSCAN });
    expect(visibleRange(COUNT, ROW_HEIGHT, 4000, 400)).toEqual({ start: 100 - OVERSCAN, end: 110 + OVERSCAN });
    expect(visibleRange(COUNT, ROW_HEIGHT, 999_999, 400)).toEqual({ start: 999, end: 1000 });
    expect(visibleRange(0, ROW_HEIGHT, 0, 400)).toEqual({ start: 0, end: 0 });
    expect(visibleRange(COUNT, ROW_HEIGHT, 0, 0).end).toBe(Math.ceil(FALLBACK_VIEWPORT_PX / ROW_HEIGHT) + OVERSCAN);
  });

  test('windowItems keeps the focused row in place with split gaps', () => {
    const rows = makeRows(100);
    const item = (row: Row, index: number) => ({ kind: 'row' as const, key: String(row.id), row, index });
    const shape = (list: ReturnType<typeof windowItems<Row>>) => list.map(i => (i.kind === 'gap' ? `gap:${i.height / ROW_HEIGHT}` : `row:${i.index}`));
    expect(shape(windowItems(rows, { start: 10, end: 12 }, ROW_HEIGHT, undefined, item))).toEqual(['gap:10', 'row:10', 'row:11', 'gap:88']);
    expect(shape(windowItems(rows, { start: 10, end: 12 }, ROW_HEIGHT, 3, item))).toEqual(['gap:3', 'row:3', 'gap:6', 'row:10', 'row:11', 'gap:88']);
    expect(shape(windowItems(rows, { start: 10, end: 12 }, ROW_HEIGHT, 50, item))).toEqual(['gap:10', 'row:10', 'row:11', 'gap:38', 'row:50', 'gap:49']);
  });

  test('rangeBetween', () => {
    expect(rangeBetween([1, 2, 3, 4], 3, 1)).toEqual([1, 2, 3]);
    expect(rangeBetween([1, 2], 9, 2)).toEqual([2]);
  });
});

describe('Table (virtual scroll)', () => {
  const columns = [{ key: 'id', header: 'ID', width: '6rem' }, { key: 'name', header: '名前', rowHeader: true }];

  test('renders only the visible rows and follows scrolling', async () => {
    const host = render(() => Table({ columns, rows: makeRows(COUNT), rowHeight: ROW_HEIGHT, label: '大量の行' }));
    const scroller = $(host, '.vj-table');
    expect(scroller.hasAttribute('data-virtual')).toBe(true);
    expect($(host, 'table').getAttribute('aria-rowcount')).toBe(String(COUNT + 1));
    const initial = Math.ceil(FALLBACK_VIEWPORT_PX / ROW_HEIGHT) + OVERSCAN;
    expect(dataRows(host)).toHaveLength(initial);
    expect(gaps(host)).toEqual([`${(COUNT - initial) * ROW_HEIGHT}px`]);
    expect(dataRows(host)[0].style.height).toBe(`${ROW_HEIGHT}px`);
    expect(host.querySelector('th')?.className).toContain('sticky');

    scroller.scrollTop = 4000;
    scroller.dispatchEvent(new Event('scroll'));
    await nextFrame();
    const rows = dataRows(host);
    expect(rows[0].getAttribute('aria-rowindex')).toBe(String(100 - OVERSCAN + 2));
    expect(rows[0].textContent).toContain(`行 ${100 - OVERSCAN + 1}`);
    expect(gaps(host)[0]).toBe(`${(100 - OVERSCAN) * ROW_HEIGHT}px`);
  });

  test('select all covers every row, and Shift+click selects a range', () => {
    const selected = signal<readonly (string | number)[]>([]);
    const host = render(() => Table({ columns, rows: makeRows(COUNT), rowHeight: ROW_HEIGHT, selectable: true, selected }));
    $<HTMLInputElement>(host, 'thead input').click();
    expect(selected()).toHaveLength(COUNT);
    $<HTMLInputElement>(host, 'thead input').click();
    expect(selected()).toEqual([]);
    const boxes = () => [...host.querySelectorAll<HTMLInputElement>('tbody input')];
    boxes()[1].click();
    boxes()[4].dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true, cancelable: true }));
    expect([...selected()].sort((a, b) => Number(a) - Number(b))).toEqual([2, 3, 4, 5]);
  });

  test('the focused row stays rendered when it scrolls out of the window', async () => {
    const host = render(() => Table({ columns, rows: makeRows(COUNT), rowHeight: ROW_HEIGHT, selectable: true }));
    const first = $<HTMLInputElement>(host, 'tbody tr[data-key="1"] input');
    first.focus();
    const scroller = $(host, '.vj-table');
    scroller.scrollTop = 20_000;
    scroller.dispatchEvent(new Event('scroll'));
    await nextFrame();
    expect(first.isConnected).toBe(true);
    expect(document.activeElement).toBe(first);
    expect((host.querySelector('tbody tr') as HTMLElement).dataset.key).toBe('1');
    expect(gaps(host)[0]).toBe(`${(500 - OVERSCAN - 1) * ROW_HEIGHT}px`);
    expect(dataRows(host)[1].getAttribute('aria-rowindex')).toBe(String(500 - OVERSCAN + 2));
  });

  test('striping follows the absolute row index', async () => {
    const host = render(() => Table({ columns, rows: makeRows(COUNT), rowHeight: ROW_HEIGHT, striped: true }));
    const scroller = $(host, '.vj-table');
    scroller.scrollTop = ROW_HEIGHT * 50;
    scroller.dispatchEvent(new Event('scroll'));
    await nextFrame();
    for (const tr of dataRows(host)) {
      const index = Number(tr.getAttribute('aria-rowindex')) - 2;
      expect(tr.className.includes('bg-surface-muted')).toBe(index % 2 === 1);
    }
  });

  test('non-virtual tables have no aria-selected on rows', () => {
    const host = render(() => Table({ columns, rows: makeRows(3), selectable: true }));
    expect(host.querySelector('tr[aria-selected]')).toBeNull();
    expect(dataRows(host)).toHaveLength(3);
  });
});
