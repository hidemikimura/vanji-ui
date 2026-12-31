import { html, signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { matchText, normalizeText } from '../internal/text-match';
import { $, render } from '../test-utils';
import { Combobox, type ComboboxOption } from './combobox/combobox';

const options: ComboboxOption[] = [
  { value: 'tokyo', label: '東京', keywords: 'とうきょう tokyo', group: '関東' },
  { value: 'chiba', label: '千葉', keywords: 'ちば', group: '関東' },
  { value: 'osaka', label: '大阪', keywords: 'おおさか', group: '関西' },
  { value: 'kyoto', label: '京都', keywords: 'きょうと', group: '関西', disabled: true },
];
const type = (input: HTMLInputElement, text: string) => {
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
};
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const visibleOptions = (host: HTMLElement) => [...host.querySelectorAll('[role=option]')].map(o => o.textContent?.replace('✓', '').trim());

describe('text match', () => {
  test('ignores width, case and kana differences', () => {
    expect(normalizeText('ＴｏＫｙｏ　トウキョウ')).toBe('tokyoとうきょう');
    expect(matchText('トウ', '東京', 'とうきょう')).toBe(true);
    expect(matchText('ky', '東京', 'tokyo', 'starts-with')).toBe(false);
    expect(matchText('', 'x')).toBe(true);
  });
});

describe('Combobox', () => {
  test('filters by keywords, groups results and selects with the keyboard', () => {
    const value = signal('');
    const onChange = vi.fn();
    const host = render(() => Combobox({ options, value, onChange, label: '都道府県' }));
    const input = $<HTMLInputElement>(host, 'input');
    expect(input.getAttribute('role')).toBe('combobox');
    type(input, 'きょう');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(visibleOptions(host)).toEqual(['東京', '京都']);
    expect(host.querySelector('[role=presentation]')?.textContent).toBe('関東');
    key(input, 'ArrowDown');
    expect(input.getAttribute('aria-activedescendant')).toBe(host.querySelector('[role=option]')?.id);
    key(input, 'ArrowDown');
    expect(input.getAttribute('aria-activedescendant')).toBe(host.querySelector('[role=option]')?.id);
    key(input, 'Enter');
    expect(value()).toBe('tokyo');
    expect(onChange).toHaveBeenCalledWith('tokyo', ['tokyo']);
    expect(input.value).toBe('東京');
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  test('shows the selected label from a signal and clears', () => {
    const value = signal('osaka');
    const host = render(() => Combobox({ options, value, clearable: true }));
    const input = $<HTMLInputElement>(host, 'input');
    expect(input.value).toBe('大阪');
    $<HTMLButtonElement>(host, 'button[aria-label="選択を解除"]').click();
    expect(value()).toBe('');
    expect(input.value).toBe('');
  });

  test('the shown label follows the options; an option that left the list keeps its last label', () => {
    const list = signal([{ value: 'a', label: '旧 A' }, { value: 'b', label: 'B' }]);
    const value = signal('');
    const values = signal<readonly string[]>(['a']);
    const host = render(() => html`<div><div id="one">${Combobox({ options: list, value })}</div><div id="many">${Combobox({ options: list, values, multiple: true })}</div></div>`);
    const input = $<HTMLInputElement>(host, '#one input');
    value.set('a');
    expect(input.value).toBe('旧 A');
    list.set([{ value: 'a', label: '新 A' }, { value: 'b', label: 'B' }]);
    expect(input.value).toBe('新 A');
    expect($(host, '#many').textContent).toContain('新 A');
    list.set([{ value: 'b', label: 'B' }]);
    expect(input.value).toBe('新 A');
    expect($(host, '#many').textContent).toContain('新 A');
  });

  test('multiple selection with chips, max items and Backspace', () => {
    const values = signal<readonly string[]>([]);
    const host = render(() => Combobox({ options, values, multiple: true, maxItems: 2 }));
    const input = $<HTMLInputElement>(host, 'input');
    input.click();
    const click = (label: string) => ([...host.querySelectorAll<HTMLElement>('[role=option]')].find(o => o.textContent?.includes(label)) as HTMLElement).click();
    click('東京');
    click('大阪');
    expect(values()).toEqual(['tokyo', 'osaka']);
    expect(host.textContent).toContain('選べるのは 2 件までです');
    click('千葉');
    expect(values()).toEqual(['tokyo', 'osaka']);
    expect(host.querySelectorAll('[role=list] button').length).toBe(2);
    key(input, 'Backspace');
    expect(values()).toEqual(['tokyo']);
  });

  test('creatable adds a new option', async () => {
    const value = signal('');
    const host = render(() => Combobox({ options, value, creatable: true }));
    const input = $<HTMLInputElement>(host, 'input');
    type(input, '北海道');
    const create = [...host.querySelectorAll<HTMLElement>('[role=option]')].at(-1)!;
    expect(create.textContent).toContain('「北海道」を追加');
    create.click();
    await Promise.resolve();
    expect(value()).toBe('北海道');
  });

  test('submits the selected value with a hidden input, not the display text', () => {
    const form = document.createElement('form');
    document.body.append(form);
    const host = render(() => Combobox({ options, value: 'osaka', name: 'pref' }));
    form.append(host);
    const input = $<HTMLInputElement>(host, 'input[role=combobox]');
    expect(input.hasAttribute('name')).toBe(false);
    expect(new FormData(form).getAll('pref')).toEqual(['osaka']);
  });

  test('multiple submits one entry per value', () => {
    const form = document.createElement('form');
    document.body.append(form);
    const values = signal<readonly string[]>(['tokyo', 'osaka']);
    const host = render(() => Combobox({ options, values, multiple: true, name: 'prefs' }));
    form.append(host);
    expect(new FormData(form).getAll('prefs')).toEqual(['tokyo', 'osaka']);
    values.set(['chiba']);
    expect(new FormData(form).getAll('prefs')).toEqual(['chiba']);
    values.set([]);
    expect(new FormData(form).getAll('prefs')).toEqual([]);
  });

  test('required stays invalid while only unselected text is typed', () => {
    const value = signal('');
    const host = render(() => Combobox({ options, value, required: true }));
    const input = $<HTMLInputElement>(host, 'input[role=combobox]');
    expect(input.checkValidity()).toBe(false);
    type(input, '東');
    expect(input.checkValidity()).toBe(false);
    value.set('tokyo');
    expect(input.checkValidity()).toBe(true);
  });

  test('a rejected onCreate adds nothing and shows an error', async () => {
    const value = signal('');
    const onCreate = vi.fn(() => Promise.reject(new Error('server down')));
    const host = render(() => Combobox({ options, value, creatable: true, onCreate }));
    const input = $<HTMLInputElement>(host, 'input');
    type(input, '北海道');
    const create = () => [...host.querySelectorAll<HTMLElement>('[role=option]')].at(-1)!;
    create().click();
    expect(host.querySelector('[role=listbox]')?.getAttribute('aria-busy')).toBe('true');
    create().click();
    expect(onCreate).toHaveBeenCalledTimes(1);
    await new Promise(resolve => setTimeout(resolve));
    expect(value()).toBe('');
    expect(visibleOptions(host)).not.toContain('北海道');
    expect(host.querySelector('[role=listbox]')?.hasAttribute('aria-busy')).toBe(false);
    expect(host.querySelector('[role=listbox]')?.textContent).toContain('「北海道」を追加できませんでした');
    expect(host.querySelector('[role=status]')?.textContent).toContain('「北海道」を追加できませんでした');
    create().click();
    expect(onCreate).toHaveBeenCalledTimes(2);
  });

  test('load fetches options after a delay and aborts stale requests', async () => {
    vi.useFakeTimers();
    const load = vi.fn(async (q: string) => [{ value: q, label: `結果:${q}` }]);
    const host = render(() => Combobox({ load, loadDelay: 100 }));
    const input = $<HTMLInputElement>(host, 'input');
    type(input, 'a');
    type(input, 'ab');
    await vi.advanceTimersByTimeAsync(100);
    expect(load).toHaveBeenCalledTimes(1);
    expect(load.mock.calls[0][0]).toBe('ab');
    expect(visibleOptions(host)).toEqual(['結果:ab']);
    vi.useRealTimers();
  });
});
