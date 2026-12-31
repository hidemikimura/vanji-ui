import { signal } from '@hidemikimura/vanji';
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest';
import { Checkbox } from '../components/checkbox/checkbox';
import { Combobox } from '../components/combobox/combobox';
import { DateInput } from '../components/date-input/date-input';
import { Dialog } from '../components/dialog/dialog';
import { Field } from '../components/field/field';
import { Input } from '../components/input/input';
import { Pagination } from '../components/pagination/pagination';
import { RadioGroup } from '../components/radio-group/radio-group';
import { Select } from '../components/select/select';
import { Switch } from '../components/switch/switch';
import { Table } from '../components/table/table';
import { Tabs } from '../components/tabs/tabs';
import { Textarea } from '../components/textarea/textarea';
import { $, render } from '../test-utils';

const OPTIONS = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
const COLUMNS = [{ key: 'name', header: '名前', sortable: true }];
const ROWS = [{ id: 1, name: '山田' }];

let warn: MockInstance;
beforeEach(() => {
  vi.useFakeTimers();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  warn.mockRestore();
});

const type = (host: HTMLElement, value: string, selector = 'input') => {
  const el = $<HTMLInputElement>(host, selector);
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  vi.runAllTimers();
};
const choose = (host: HTMLElement) => {
  const el = $<HTMLSelectElement>(host, 'select');
  el.value = 'b';
  el.dispatchEvent(new Event('change', { bubbles: true }));
  vi.runAllTimers();
};
const click = (host: HTMLElement, selector: string) => {
  $(host, selector).click();
  vi.runAllTimers();
};
const messages = () => warn.mock.calls.map(call => String(call[0]));

describe('warns when nothing receives what the user did', () => {
  test('a read-only getter without a callback', () => {
    const name = signal('');
    type(render(() => Input({ value: () => name() })), 'x');
    type(render(() => Textarea({ value: () => name() })), 'x', 'textarea');
    choose(render(() => Select({ value: () => 'a', options: OPTIONS })));
    click(render(() => Checkbox({ checked: () => false })), 'input');
    click(render(() => Switch({ checked: () => false })), 'input');
    click(render(() => RadioGroup({ value: () => 'a', options: OPTIONS })), 'input[value="b"]');
    expect(messages().map(m => /\] (\w+):/.exec(m)?.[1])).toEqual(['Input', 'Textarea', 'Select', 'Checkbox', 'Switch', 'RadioGroup']);
    expect(messages()[0]).toContain('getter');
    expect(messages()[0]).toContain('onInput / onChange');
  });

  test('a snapshot of a signal (value: name() instead of value: name)', () => {
    const name = signal('');
    type(render(() => Input({ value: name() })), 'x');
    expect(messages()).toHaveLength(1);
    expect(messages()[0]).toContain('固定値');
    expect(messages()[0]).toContain('value: state');
  });

  test('composite parts: Tabs, Table, Pagination, Combobox, DateInput and Dialog', () => {
    click(render(() => Tabs({ value: () => 'a', items: OPTIONS.map(o => ({ ...o, panel: o.label })) })), '[role="tab"]:nth-child(2)');
    click(render(() => Table({ columns: COLUMNS, rows: ROWS, selectable: true, selected: () => [] })), 'tbody input');
    click(render(() => Table({ columns: COLUMNS, rows: ROWS, sort: () => null })), 'th button');
    click(render(() => Pagination({ page: () => 1, totalPages: 3 })), '[aria-label="次のページ"]');
    const combobox = render(() => Combobox({ value: () => 'a', options: OPTIONS }));
    click(combobox, '[role="option"]:nth-child(2)');
    const date = render(() => DateInput({ value: () => '' }));
    type(date, '2026-12-31');
    $(date, 'input').dispatchEvent(new Event('change'));
    vi.runAllTimers();
    click(render(() => Dialog({ open: () => true, heading: '詳細' })), '[aria-label="閉じる"]');
    expect(messages().map(m => /\] ([\w /]+):/.exec(m)?.[1])).toEqual(['Tabs', 'Table', 'Table', 'Pagination', 'Combobox', 'DateInput', 'Dialog / Drawer']);
  });

  test('only once for each part', () => {
    const host = render(() => Input({ value: () => '' }));
    type(host, 'a');
    type(host, 'ab');
    expect(messages()).toHaveLength(1);
  });
});

describe('stays silent for intended uses', () => {
  test('writable signals, also through Field', () => {
    const name = signal('');
    type(render(() => Field({ label: '名前' }, f => Input({ ...f, value: name }))), 'x');
    expect(name()).toBe('x');
    expect(messages()).toEqual([]);
  });

  test('a getter with a callback, even when the callback refuses the change', () => {
    type(render(() => Input({ value: () => '', onInput: () => {} })), 'x');
    choose(render(() => Select({ value: () => 'a', options: OPTIONS, onChange: () => {} })));
    expect(messages()).toEqual([]);
  });

  test('native forms (name) and access through ref', () => {
    type(render(() => Input({ value: '初期値', name: 'title' })), 'x');
    type(render(() => Input({ value: () => '初期値', ref: () => {} })), 'x');
    expect(messages()).toEqual([]);
  });

  test('a getter whose state is updated outside the part (an @input on an ancestor)', () => {
    const name = signal('');
    const host = render(() => Input({ value: () => name() }));
    host.addEventListener('input', event => queueMicrotask(() => name.set((event.target as HTMLInputElement).value)));
    const input = $<HTMLInputElement>(host, 'input');
    input.value = 'x';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return Promise.resolve().then(() => {
      vi.runAllTimers();
      expect(messages()).toEqual([]);
    });
  });

  test('display that nobody operates, and values given only as a starting point', () => {
    render(() => Input({ value: () => '表示だけ', readonly: true }));
    render(() => Checkbox({ checked: true, disabled: true }));
    type(render(() => Input({ placeholder: '検索' })), 'x');
    click(render(() => Tabs({ value: 'a', items: OPTIONS.map(o => ({ ...o, panel: o.label })) })), '[role="tab"]:nth-child(2)');
    click(render(() => Table({ columns: COLUMNS, rows: ROWS, selectable: true, selected: [1] })), 'tbody input');
    expect(messages()).toEqual([]);
  });
});
