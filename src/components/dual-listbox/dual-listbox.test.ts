import { html, signal } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { $, render } from '../../test-utils';
import { DualListbox } from './dual-listbox';

const options = [
  { value: 'a', label: '青森' },
  { value: 'b', label: '秋田', disabled: true },
  { value: 'c', label: '岩手' },
  { value: 'd', label: '宮城', disabled: true },
];
const key = (el: Element, k: string, init: KeyboardEventInit = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));
const lists = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>('[role=listbox]')];
const activeLabel = (list: HTMLElement) => document.getElementById(list.getAttribute('aria-activedescendant') ?? '')?.textContent;
const addButton = (host: HTMLElement) => $<HTMLButtonElement>(host, 'button[aria-label="選んだ項目を選択済み項目に追加"]');

describe('DualListbox form value', () => {
  test('submits each selected value as a hidden input under name', () => {
    const values = signal<readonly string[]>(['c', 'a']);
    const host = render(() => html`<form>${DualListbox({ options, values, name: 'pref' })}</form>`);
    const form = $<HTMLFormElement>(host, 'form');
    expect(new FormData(form).getAll('pref')).toEqual(['c', 'a']);
    values.set(['a']);
    expect(new FormData(form).getAll('pref')).toEqual(['a']);
  });

  test('required blocks submission while nothing is selected', () => {
    const values = signal<readonly string[]>([]);
    const host = render(() => html`<form>${DualListbox({ options, values, name: 'pref', required: true })}</form>`);
    const form = $<HTMLFormElement>(host, 'form');
    expect(form.checkValidity()).toBe(false);
    expect(lists(host)[0].getAttribute('aria-required')).toBe('true');
    values.set(['a']);
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).getAll('pref')).toEqual(['a']);
  });

  test('id goes on the available listbox so a label can point at it', () => {
    const host = render(() => DualListbox({ options, id: 'my-dual' }));
    expect(host.querySelector('#my-dual')).toBe(lists(host)[0]);
  });
});

describe('DualListbox filter and keyboard', () => {
  test('moves only marked items that the filter shows', () => {
    const values = signal<readonly string[]>([]);
    const host = render(() => DualListbox({ options, values }));
    const [left] = lists(host);
    (left.querySelector('[role=option]') as HTMLElement).click();
    const search = host.querySelectorAll<HTMLInputElement>('input[type=search]')[0];
    search.value = '岩';
    search.dispatchEvent(new Event('input'));
    // 青森は印が付いたまま隠れている
    expect(addButton(host).disabled).toBe(true);
    (lists(host)[0].querySelector('[role=option]') as HTMLElement).click();
    addButton(host).click();
    expect(values()).toEqual(['c']);
    // 隠れていた印は残る
    search.value = '';
    search.dispatchEvent(new Event('input'));
    expect(lists(host)[0].querySelector('[aria-selected=true]')?.textContent).toBe('青森');
  });

  test('Enter moves only visible marked items', () => {
    const values = signal<readonly string[]>(['a', 'c']);
    const host = render(() => DualListbox({ options, values }));
    const [, right] = lists(host);
    right.querySelectorAll<HTMLElement>('[role=option]').forEach(o => o.click());
    const search = host.querySelectorAll<HTMLInputElement>('input[type=search]')[1];
    search.value = '岩';
    search.dispatchEvent(new Event('input'));
    key(right, 'Enter');
    expect(values()).toEqual(['a']);
  });

  test('Shift range marks only enabled items', () => {
    const host = render(() => DualListbox({ options }));
    const [left] = lists(host);
    const rows = left.querySelectorAll<HTMLElement>('[role=option]');
    rows[0].click();
    rows[2].dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    expect([...left.querySelectorAll('[aria-selected=true]')].map(o => o.textContent)).toEqual(['青森', '岩手']);
  });

  test('arrow keys, Home and End skip disabled items', () => {
    const host = render(() => DualListbox({ options }));
    const [left] = lists(host);
    key(left, 'ArrowDown');
    expect(activeLabel(left)).toBe('青森');
    key(left, 'ArrowDown');
    expect(activeLabel(left)).toBe('岩手');
    key(left, 'ArrowDown');
    expect(activeLabel(left)).toBe('岩手');
    key(left, 'ArrowUp');
    expect(activeLabel(left)).toBe('青森');
    key(left, 'End');
    expect(activeLabel(left)).toBe('岩手');
    key(left, 'Home');
    expect(activeLabel(left)).toBe('青森');
  });
});
