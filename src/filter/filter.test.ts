import { root, signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import {
  createFilter,
  createSavedFilters,
  decodeFilter,
  describeFilter,
  EMPTY_FILTER,
  encodeFilter,
  FilterBuilder,
  parseFilter,
  periodRange,
  resolveFilter,
  SavedFilterBar,
  todayIn,
  type DraftGroup,
  type FilterConfig,
  type FilterData,
  type FilterField,
  type SavedFilterStore,
} from './index';

const FIELDS: FilterField[] = [
  { id: 'name', label: '名前', type: 'text' },
  { id: 'owner', label: '担当者', type: 'select', options: [{ value: '@me', label: '自分' }, { value: 'u1', label: '佐藤' }] },
  { id: 'appliedAt', label: '応募日', type: 'date' },
  { id: 'status', label: 'ステータス', type: 'select', options: [{ value: 'screening', label: '選考中' }, { value: 'hired', label: '採用' }] },
  { id: 'score', label: '評価', type: 'number', min: 0, max: 100 },
  { id: 'tags', label: 'タグ', type: 'multiselect', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] },
];
const CONFIG: FilterConfig = { fields: FIELDS };
const EXAMPLE: FilterData = {
  version: 1,
  root: {
    match: 'all',
    items: [
      { field: 'owner', op: 'is', value: '@me' },
      { field: 'appliedAt', op: 'during', value: 'thisMonth' },
      { match: 'any', items: [{ field: 'status', op: 'is', value: 'screening' }, { field: 'score', op: 'gte', value: 80 }] },
    ],
  },
};
const one = (condition: unknown): unknown => ({ version: 1, root: { match: 'all', items: [condition] } });
const codes = (input: unknown, config = CONFIG) => {
  const result = parseFilter(input, config);
  return result.ok ? [] : result.issues.map(issue => issue.code);
};

describe('parseFilter', () => {
  test('round-trips a nested filter through a URL', () => {
    const url = new URL('https://x.example/');
    url.searchParams.set('filter', encodeFilter(EXAMPLE));
    expect(decodeFilter(new URL(url.href).searchParams.get('filter'), CONFIG)).toEqual({ ok: true, data: EXAMPLE });
    expect(decodeFilter(null, CONFIG)).toEqual({ ok: true, data: EMPTY_FILTER });
  });

  test.each([
    [null, 'format'],
    ['text', 'format'],
    [{ version: 1 }, 'format'],
    [{ version: 2, root: { match: 'all', items: [] } }, 'version'],
    [{ version: 1, root: { match: 'xor', items: [] } }, 'format'],
    [one(null), 'format'],
    [one({ match: 'any', items: [] }), 'emptyGroup'],
    [one({ field: 'password', op: 'equals', value: 'x' }), 'unknownField'],
    [one({ field: '__proto__', op: 'equals', value: 'x' }), 'unknownField'],
    [one({ field: 'name', op: 'gte', value: 1 }), 'unknownOperator'],
    [one({ field: 'name', op: 'toString', value: 1 }), 'unknownOperator'],
    [one({ field: 'name', op: 'contains' }), 'required'],
    [one({ field: 'name', op: 'contains', value: { $ne: 1 } }), 'invalidValue'],
    [one({ field: 'name', op: 'contains', value: 'x'.repeat(201) }), 'outOfRange'],
    [one({ field: 'score', op: 'gte', value: '80' }), 'invalidValue'],
    [one({ field: 'score', op: 'gte', value: 101 }), 'outOfRange'],
    [one({ field: 'score', op: 'between', value: [80, 20] }), 'order'],
    [one({ field: 'appliedAt', op: 'on', value: '2026-02-30' }), 'invalidValue'],
    [one({ field: 'appliedAt', op: 'dateBetween', value: ['2026-02-02', '2026-02-01'] }), 'order'],
    [one({ field: 'appliedAt', op: 'during', value: 'someday' }), 'invalidValue'],
    [one({ field: 'appliedAt', op: 'lastDays', value: 0 }), 'outOfRange'],
    [one({ field: 'status', op: 'is', value: 'deleted' }), 'unknownOption'],
    [one({ field: 'tags', op: 'hasAll', value: ['a', 'zzz'] }), 'unknownOption'],
  ])('rejects %j as %s', (input, code) => {
    expect(codes(input)).toEqual([code]);
  });

  test('keeps the usable conditions apart, reports where the broken one is, and drops extra properties', () => {
    const result = parseFilter({ version: 1, root: { match: 'all', items: [{ field: 'gone', op: 'is', value: 1 }, { field: 'name', op: 'contains', value: '山', sql: '1=1' }] } }, CONFIG);
    expect(result).toEqual({ ok: false, issues: [{ code: 'unknownField', path: [0] }], usable: { version: 1, root: { match: 'all', items: [{ field: 'name', op: 'contains', value: '山' }] } } });
  });

  test('limits the number of conditions and the depth, without following very deep data', () => {
    const condition = { field: 'name', op: 'contains', value: 'x' };
    expect(codes({ version: 1, root: { match: 'all', items: Array(3).fill(condition) } }, { ...CONFIG, maxConditions: 2 })).toEqual(['tooMany']);
    let deep: unknown = condition;
    for (let i = 0; i < 5000; i++) deep = { match: 'all', items: [deep] };
    expect(codes({ version: 1, root: deep })).toEqual(['tooDeep']);
    expect(decodeFilter('['.repeat(30_000), CONFIG).ok).toBe(false);
    expect(decodeFilter('{broken', CONFIG).ok).toBe(false);
  });
});

describe('relative dates', () => {
  const now = new Date('2026-02-28T15:30:00Z');

  test('the day depends on the given time zone, not on the machine', () => {
    expect(todayIn({ now, timeZone: 'Asia/Tokyo' })).toBe('2026-03-01');
    expect(todayIn({ now, timeZone: 'America/New_York' })).toBe('2026-02-28');
    expect(periodRange('thisMonth', { now, timeZone: 'Asia/Tokyo' })).toEqual(['2026-03-01', '2026-03-31']);
    expect(periodRange('thisMonth', { now, timeZone: 'UTC' })).toEqual(['2026-02-01', '2026-02-28']);
    expect(() => todayIn({ now, timeZone: 'Mars/Base' })).toThrow(RangeError);
  });

  test.each([
    ['yesterday', ['2026-02-28', '2026-02-28']],
    ['thisWeek', ['2026-02-23', '2026-03-01']],
    ['lastWeek', ['2026-02-16', '2026-02-22']],
    ['lastMonth', ['2026-02-01', '2026-02-28']],
    ['lastYear', ['2025-01-01', '2025-12-31']],
  ] as const)('%s', (period, range) => {
    expect(periodRange(period, { now, timeZone: 'Asia/Tokyo' })).toEqual(range);
  });

  test('week start can be Sunday', () => {
    expect(periodRange('thisWeek', { now, timeZone: 'Asia/Tokyo', weekStartsOn: 0 })).toEqual(['2026-03-01', '2026-03-07']);
  });

  test('resolveFilter replaces them with fixed dates, also in groups, and keeps the rest', () => {
    const data = { version: 1, root: { match: 'any', items: [{ field: 'appliedAt', op: 'lastDays', value: 7 }, EXAMPLE.root] } } as const;
    const [first, second] = resolveFilter(data, { now, timeZone: 'Asia/Tokyo' }).root.items;
    expect(first).toEqual({ field: 'appliedAt', op: 'dateBetween', value: ['2026-02-23', '2026-03-01'] });
    expect(second).toMatchObject({ items: [{ field: 'owner' }, { op: 'dateBetween', value: ['2026-03-01', '2026-03-31'] }, { match: 'any' }] });
  });
});

test('describeFilter', () => {
  expect(describeFilter(EXAMPLE, CONFIG)).toBe('担当者: 自分 である かつ 応募日: 次の期間: 今月 かつ （ステータス: 選考中 である または 評価: 80 以上）');
  expect(describeFilter(EMPTY_FILTER, CONFIG)).toBe('条件なし（すべて）');
});

describe('createFilter', () => {
  test('does not search with a broken initial filter', () => {
    const filter = createFilter({ fields: FIELDS, initial: { version: 1, root: { match: 'all', items: [{ field: 'gone', op: 'is', value: 'x' }, EXAMPLE.root.items[0]] } } });
    expect([filter.applied(), filter.count(), filter.changed()]).toEqual([EMPTY_FILTER, 1, true]);
  });

  test('applies only valid conditions', () => {
    const filter = createFilter({ fields: FIELDS });
    const id = filter.addCondition()!;
    expect(filter.apply()).toBe(false);
    expect([filter.issueOf(id), filter.showIssues(), filter.applied()]).toEqual(['required', true, EMPTY_FILTER]);
    filter.setValue(id, '山田');
    expect(filter.apply()).toBe(true);
    expect(filter.applied().root.items).toEqual([{ field: 'name', op: 'contains', value: '山田' }]);
    expect(filter.changed()).toBe(false);
  });

  test('keeps the value for a similar operator, and drops it for another shape or field', () => {
    const filter = createFilter({ fields: FIELDS, initial: one({ field: 'score', op: 'gte', value: 80 }) });
    const node = () => filter.draft().items[0] as { id: string; op: string; value?: unknown };
    const { id } = node();
    filter.setOperator(id, 'lte');
    expect(node()).toEqual({ id, field: 'score', op: 'lte', value: 80 });
    filter.setOperator(id, 'between');
    expect(node().value).toBeUndefined();
    filter.setField(id, 'status');
    expect(node()).toEqual({ id, field: 'status', op: 'is' });
  });

  test('respects limits, and removes a group with its last condition', () => {
    const filter = createFilter({ fields: FIELDS, maxConditions: 2, maxDepth: 2 });
    const group = filter.addGroup()!;
    expect([filter.canAddGroup(1), filter.canAddGroup(2)]).toEqual([true, false]);
    const second = filter.addCondition(group)!;
    expect(filter.addCondition()).toBeUndefined();
    const first = (filter.draft().items[0] as DraftGroup).items[0]!.id;
    filter.remove(first);
    filter.remove(second);
    expect(filter.draft().items).toEqual([]);
  });

  test('follows fields that change (permissions)', () => {
    const fields = signal(FIELDS);
    const filter = createFilter({ fields, initial: one({ field: 'score', op: 'gte', value: 80 }) });
    fields.set(FIELDS.filter(f => f.id !== 'score'));
    expect(filter.apply()).toBe(false);
  });
});

const type = (el: HTMLInputElement, value: string) => {
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
};
const choose = (el: HTMLSelectElement, value: string) => {
  el.value = value;
  el.dispatchEvent(new Event('change', { bubbles: true }));
};
const button = (host: ParentNode, name: string) => [...host.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? b.textContent!.trim()) === name)!;

describe('FilterBuilder', () => {
  test('adds a condition, moves focus, and keeps the same input while typing', () => {
    const filter = createFilter({ fields: FIELDS });
    const onApply = vi.fn();
    const host = render(() => FilterBuilder({ filter, onApply }));
    button(host, '条件を追加').click();
    const row = $(host, '[aria-label="条件 1"]');
    expect(document.activeElement).toBe(row.querySelector('select'));
    choose($(row, 'select'), 'score');
    const input = $<HTMLInputElement>(row, 'input');
    type(input, '8');
    type(input, '80');
    expect(row.querySelector('input')).toBe(input);
    button(host, 'この条件で検索').click();
    expect(filter.applied().root.items).toEqual([{ field: 'score', op: 'gte', value: 80 }]);
    expect(onApply).toHaveBeenCalledTimes(1);
  });

  test('shows the error on the value after a failed search, and focuses it', () => {
    const filter = createFilter({ fields: FIELDS });
    const host = render(() => FilterBuilder({ filter }));
    button(host, '条件を追加').click();
    const input = $<HTMLInputElement>(host, '[aria-label="条件 1"] input');
    expect(input.getAttribute('aria-invalid')).toBeNull();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(input);
    expect([input.getAttribute('aria-invalid'), document.getElementById(input.getAttribute('aria-describedby')!)!.textContent]).toEqual(['true', '値を入れてください']);
    type(input, 'x');
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });

  test('shows a loaded filter with its groups, and moves focus after a removal', () => {
    const filter = createFilter({ fields: FIELDS, initial: EXAMPLE });
    const host = render(() => FilterBuilder({ filter }));
    const values = () => [...host.querySelectorAll<HTMLSelectElement | HTMLInputElement>('.vj-filter-condition select, .vj-filter-condition input')].map(el => el.value);
    expect(values()).toEqual(['owner', 'is', '@me', 'appliedAt', 'during', 'thisMonth', 'status', 'is', 'screening', 'score', 'gte', '80']);
    button(host, '条件 1 を削除').click();
    expect(document.activeElement).toBe($(host, '[aria-label="条件 1"] select'));
    button(host, '条件グループ 2 を削除').click();
    filter.load(EXAMPLE);
    expect(values()).toHaveLength(12);
    button(host, '条件をクリア').click();
    expect([filter.applied(), values()]).toEqual([EMPTY_FILTER, []]);
  });
});

describe('saved filters', () => {
  const store = (list: SavedFilterStore['list']): SavedFilterStore => ({ list, save: vi.fn(async input => ({ id: 's9', ...input })), remove: vi.fn(async () => {}) });

  test('saves with a name, restores it, and does not search with a broken one', async () => {
    const filter = createFilter({ fields: FIELDS });
    const api = store(async () => [{ id: 's1', name: '古い条件', data: one({ field: 'gone', op: 'is', value: 'x' }) }]);
    const host = render(() => SavedFilterBar({ saved: createSavedFilters(filter, api) }));
    const select = $<HTMLSelectElement>(host, 'select');
    await vi.waitFor(() => expect(select.disabled).toBe(false));
    choose(select, 's1');
    expect(host.textContent).toContain('「古い条件」には使えない条件があるため');
    expect(select.value).toBe('');

    filter.load(EXAMPLE);
    type($(host, 'input'), ' 今月の担当 ');
    button(host, 'いまの条件を保存').click();
    await vi.waitFor(() => expect(select.value).toBe('s9'));
    expect(api.save).toHaveBeenCalledWith({ name: '今月の担当', data: EXAMPLE });
    filter.clear();
    expect(select.value).toBe('');
    choose(select, 's9');
    expect(filter.applied()).toEqual(EXAMPLE);
    button(host, '保存した条件を削除').click();
    await vi.waitFor(() => expect(select.options).toHaveLength(2));
  });

  test('shows a load error and can retry', async () => {
    let fail = true;
    const saved = root(() => createSavedFilters(createFilter({ fields: FIELDS }), store(async () => (fail ? Promise.reject(new Error('x')) : [{ id: 'a', name: 'A', data: EXAMPLE }]))));
    await vi.waitFor(() => expect(saved.error()).toBe('load'));
    fail = false;
    await saved.reload();
    expect([saved.error(), saved.items().length, saved.busy()]).toEqual([undefined, 1, false]);
  });
});
