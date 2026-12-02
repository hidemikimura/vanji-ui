import { signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { DateInput, splitValue } from './date-input/date-input';
import { addMonths, formatDateTime, monthGrid, parseDateTime, parseRange, weekdayLabels } from './date-input/date-utils';

const key = (el: Element, k: string, init: KeyboardEventInit = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));

describe('date utils', () => {
  test('parses many input formats', () => {
    expect(parseDateTime('2026/9/29')).toEqual({ date: '2026-09-29' });
    expect(parseDateTime('２０２６年９月２９日')).toEqual({ date: '2026-09-29' });
    expect(parseDateTime('20260929')).toEqual({ date: '2026-09-29' });
    expect(parseDateTime('2026-09-29 14時30分')).toEqual({ date: '2026-09-29', time: '14:30' });
    expect(parseDateTime('2026-02-30')).toBeUndefined();
    expect(parseDateTime('2026/09/29 25:00')).toBeUndefined();
    expect(parseRange('2026/09/10 〜 2026/09/01')).toEqual([{ date: '2026-09-10' }, { date: '2026-09-01' }]);
  });

  test('month math and grid', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15');
    const grid = monthGrid(2026, 9, 0);
    expect(grid[0].slice(0, 3)).toEqual([null, null, '2026-09-01']);
    expect(grid.flat().filter(Boolean).length).toBe(30);
    expect(weekdayLabels('ja', 1, 'short')[0]).toBe('月');
    expect(formatDateTime({ date: '2026-09-29', time: '14:30' }, 'ja', true)).toBe('2026/09/29 14:30');
  });

  test('splitValue', () => {
    expect(splitValue('2026-09-01/2026-09-10', true)).toEqual({ start: { date: '2026-09-01' }, end: { date: '2026-09-10' } });
    expect(splitValue('', false)).toEqual({});
  });
});

describe('DateInput', () => {
  test('commits typed text in many formats and flags invalid input', () => {
    const value = signal('');
    const onChange = vi.fn();
    const host = render(() => DateInput({ value, onChange }));
    const input = $<HTMLInputElement>(host, 'input');
    input.value = '2026年9月29日';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
    expect(value()).toBe('2026-09-29');
    expect(input.value).toBe('2026/09/29');
    expect(onChange).toHaveBeenCalledWith('2026-09-29');
    input.value = 'あした';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(value()).toBe('2026-09-29');
    expect(host.textContent).toContain('のように入力してください');
  });

  test('calendar opens on the value, moves with keys and selects', () => {
    const value = signal('2026-09-29');
    const host = render(() => DateInput({ value, firstDayOfWeek: 1 }));
    const button = $<HTMLButtonElement>(host, 'button[aria-label="カレンダーを開く"]');
    button.click();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect((document.activeElement as HTMLElement).dataset.date).toBe('2026-09-29');
    key(document.activeElement!, 'ArrowRight');
    expect((document.activeElement as HTMLElement).dataset.date).toBe('2026-09-30');
    key(document.activeElement!, 'PageDown');
    expect((document.activeElement as HTMLElement).dataset.date).toBe('2026-10-30');
    expect(host.querySelector('[role=grid]')?.getAttribute('aria-label')).toContain('10');
    key(document.activeElement!, 'Enter');
    expect(value()).toBe('2026-10-30');
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  test('range: two clicks pick start and end (swapped when reversed)', () => {
    const value = signal('');
    const host = render(() => DateInput({ value, range: true, min: '2000-01-01' }));
    $<HTMLButtonElement>(host, 'button[aria-label="カレンダーを開く"]').click();
    const days = () => [...host.querySelectorAll<HTMLButtonElement>('[data-date]')];
    const [d10, d3] = [days()[9], days()[2]];
    d10.click();
    expect(host.textContent).toContain('終了日を選択してください');
    d3.click();
    expect(value()).toBe(`${d3.dataset.date}/${d10.dataset.date}`);
  });

  test('time: picking a date keeps it open and the hour select updates the value', () => {
    const value = signal('2026-09-29T09:00');
    const host = render(() => DateInput({ value, time: true, minuteStep: 15 }));
    $<HTMLButtonElement>(host, 'button[aria-label="カレンダーを開く"]').click();
    const hour = $<HTMLSelectElement>(host, 'select[aria-label="時刻 時"]');
    expect(hour.value).toBe('9');
    expect($<HTMLSelectElement>(host, 'select[aria-label="時刻 分"]').options.length).toBe(4);
    hour.value = '14';
    hour.dispatchEvent(new Event('change'));
    expect(value()).toBe('2026-09-29T14:00');
    $<HTMLButtonElement>(host, '[data-date="2026-09-30"]').click();
    expect(value()).toBe('2026-09-30T14:00');
    expect($(host, 'button[aria-label="カレンダーを開く"]').getAttribute('aria-expanded')).toBe('true');
  });

  test('submits the ISO value with a hidden input, not the display text', () => {
    const form = document.createElement('form');
    document.body.append(form);
    const value = signal('2026-09-29');
    const host = render(() => DateInput({ value, name: 'due' }));
    form.append(host);
    expect($(host, 'input:not([type=hidden])').hasAttribute('name')).toBe(false);
    expect(new FormData(form).getAll('due')).toEqual(['2026-09-29']);
    value.set('');
    expect(new FormData(form).getAll('due')).toEqual(['']);
  });

  test('typed dates outside min / max are invalid', () => {
    const value = signal('2026-09-15');
    const onChange = vi.fn();
    const host = render(() => DateInput({ value, onChange, min: '2026-09-10', max: '2026-09-20' }));
    const input = $<HTMLInputElement>(host, 'input');
    const typeText = (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('change'));
    };
    typeText('2026/09/21');
    expect(value()).toBe('2026-09-15');
    expect(onChange).not.toHaveBeenCalled();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.checkValidity()).toBe(false);
    expect(host.textContent).toContain('2026/09/10 〜 2026/09/20 の日付を入力してください');
    typeText('2026/09/20');
    expect(value()).toBe('2026-09-20');
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(input.checkValidity()).toBe(true);
  });

  test('typed ranges are checked against min / max too', () => {
    const value = signal('');
    const host = render(() => DateInput({ value, range: true, min: '2026-09-10' }));
    const input = $<HTMLInputElement>(host, 'input');
    input.value = '2026/09/01 〜 2026/09/12';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
    expect(value()).toBe('');
    expect(host.textContent).toContain('2026/09/10 以降の日付を入力してください');
  });

  test('pickerOnly + required blocks submit until a date is chosen, without allowing typing', () => {
    const form = document.createElement('form');
    document.body.append(form);
    const value = signal('');
    const host = render(() => DateInput({ value, pickerOnly: true, required: true, name: 'due' }));
    form.append(host);
    const input = $<HTMLInputElement>(host, 'input:not([type=hidden])');
    expect(form.checkValidity()).toBe(false);
    expect(input.getAttribute('aria-readonly')).toBe('true');
    const typing = new InputEvent('beforeinput', { data: 'x', inputType: 'insertText', bubbles: true, cancelable: true });
    input.dispatchEvent(typing);
    expect(typing.defaultPrevented).toBe(true);
    value.set('2026-09-29');
    expect(form.checkValidity()).toBe(true);
  });

  test('min / max disable days', () => {
    const host = render(() => DateInput({ value: '2026-09-15', min: '2026-09-10', max: '2026-09-20' }));
    $<HTMLButtonElement>(host, 'button[aria-label="カレンダーを開く"]').click();
    expect($<HTMLButtonElement>(host, '[data-date="2026-09-09"]').disabled).toBe(true);
    expect($<HTMLButtonElement>(host, '[data-date="2026-09-10"]').disabled).toBe(false);
    expect($<HTMLButtonElement>(host, '[data-date="2026-09-21"]').disabled).toBe(true);
  });
});
