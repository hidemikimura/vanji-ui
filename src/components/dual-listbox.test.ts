import { signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { DualListbox } from './dual-listbox/dual-listbox';

const options = [
  { value: 'a', label: '青森' },
  { value: 'b', label: '秋田' },
  { value: 'c', label: '岩手' },
  { value: 'd', label: '宮城', disabled: true },
];
const key = (el: Element, k: string, init: KeyboardEventInit = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));
const lists = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>('[role=listbox]')];
const labels = (list: HTMLElement) => [...list.querySelectorAll('[role=option]')].map(o => o.textContent);

describe('DualListbox', () => {
  test('marks with click, moves with the buttons, and announces', () => {
    const values = signal<readonly string[]>([]);
    const onChange = vi.fn();
    const host = render(() => DualListbox({ options, values, onChange }));
    const [left, right] = lists(host);
    ($(left, '[role=option]') as HTMLElement).click();
    $<HTMLButtonElement>(host, 'button[aria-label="選んだ項目を選択済み項目に追加"]').click();
    expect(values()).toEqual(['a']);
    expect(onChange).toHaveBeenCalledWith(['a']);
    expect(labels(left)).toEqual(['秋田', '岩手', '宮城']);
    expect(labels(right)).toEqual(['青森']);
    expect(host.textContent).toContain('1 件を追加しました');
    (right.querySelector('[role=option]') as HTMLElement).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(values()).toEqual([]);
  });

  test('keyboard: arrows, Space, Shift range, Enter moves; disabled items stay', () => {
    const values = signal<readonly string[]>([]);
    const host = render(() => DualListbox({ options, values }));
    const [left] = lists(host);
    key(left, 'ArrowDown');
    expect(left.getAttribute('aria-activedescendant')).toBe(left.querySelector('[role=option]')?.id);
    key(left, ' ');
    key(left, 'End', { shiftKey: true });
    key(left, 'Enter');
    expect(values()).toEqual(['a', 'b', 'c']);
  });

  test('filters each side, respects maxItems and reorders', () => {
    const values = signal<readonly string[]>(['a', 'b']);
    const host = render(() => DualListbox({ options, values, maxItems: 2, reorderable: true }));
    const [, right] = lists(host);
    expect(host.textContent).toContain('2 / 2');
    expect($<HTMLButtonElement>(host, 'button[aria-label="選んだ項目を選択済み項目に追加"]').disabled).toBe(true);
    const search = host.querySelectorAll<HTMLInputElement>('input[type=search]')[0];
    search.value = '岩';
    search.dispatchEvent(new Event('input'));
    expect(labels(lists(host)[0])).toEqual(['岩手']);
    (right.querySelectorAll('[role=option]')[1] as HTMLElement).click();
    key(right, 'ArrowUp', { altKey: true });
    expect(values()).toEqual(['b', 'a']);
  });
});
