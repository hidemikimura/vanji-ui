import { signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { ColorInput } from '../components/color-input/color-input';
import { Combobox } from '../components/combobox/combobox';
import { CommandPalette } from '../components/command-palette/command-palette';
import { DateInput } from '../components/date-input/date-input';
import { Input } from '../components/input/input';
import { $, render } from '../test-utils';

// 日本語入力の確定の Enter。Chrome / Firefox は isComposing、Safari は compositionend のあとの keydown（keyCode 229）で届く。
// ここで確かめるのはイベントの扱いだけで、OS の IME そのものは試していない。
const IME_ENTERS: [string, KeyboardEventInit][] = [
  ['isComposing', { isComposing: true }],
  ['keyCode 229 (Safari)', { keyCode: 229 }],
];
const enter = (el: Element, init: KeyboardEventInit = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init }));
const input = (el: HTMLInputElement, value: string, isComposing = false) => {
  el.value = value;
  el.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing }));
};

describe.each(IME_ENTERS)('the Enter that confirms a composition: %s', (_, init) => {
  test('does not run a command', () => {
    const onSelect = vi.fn();
    const open = signal(true);
    render(() => CommandPalette({ open, commands: [{ value: 'delete', label: '削除' }], onSelect }));
    const el = $(document, '[role="combobox"]');
    enter(el, init);
    expect(onSelect).not.toHaveBeenCalled();
    enter(el);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  test('does not pick a Combobox option', () => {
    const value = signal('');
    const host = render(() => Combobox({ value, options: [{ value: 'tokyo', label: '東京' }] }));
    const el = $(host, '[role="combobox"]');
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    enter(el, init);
    expect(value()).toBe('');
    enter(el);
    expect(value()).toBe('tokyo');
  });

  test('does not commit a DateInput', () => {
    const value = signal('');
    const host = render(() => DateInput({ value }));
    const el = $<HTMLInputElement>(host, 'input');
    input(el, '2026-12-31');
    enter(el, init);
    expect(value()).toBe('');
    enter(el);
    expect(value()).toBe('2026-12-31');
  });
});

// 変換中に入力欄を別の文字へ書き換えると、ブラウザは変換をやり直し、文字が二重になる
test.each([
  ['Input', () => Input({ value: signal('') })],
  ['Combobox', () => Combobox({ value: signal(''), options: [{ value: 'tokyo', label: '東京' }] })],
  ['Combobox (selected)', () => Combobox({ value: signal('tokyo'), options: [{ value: 'tokyo', label: '東京' }] })],
  ['Combobox (multiple)', () => Combobox({ multiple: true, values: signal<readonly string[]>([]), options: [{ value: 'tokyo', label: '東京' }] })],
  ['DateInput', () => DateInput({ value: signal('2026-12-31') })],
  ['ColorInput', () => ColorInput({ value: signal('#ffffff') })],
])('%s never rewrites the field to another text while composing', (_, component) => {
  const el = $<HTMLInputElement>(render(component), 'input');
  const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!;
  const written: string[] = [];
  el.focus();
  native.set!.call(el, 'と');
  Object.defineProperty(el, 'value', { configurable: true, get: () => native.get!.call(el), set: (v: string) => (written.push(v), native.set!.call(el, v)) });
  el.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
  expect(written.filter(v => v !== 'と')).toEqual([]);
});

test('Input keeps the signal in step with the text during a composition', () => {
  const name = signal('');
  const host = render(() => Input({ value: name }));
  const el = $<HTMLInputElement>(host, 'input');
  el.dispatchEvent(new CompositionEvent('compositionstart'));
  for (const text of ['に', 'にほ', 'にほん', '日本']) {
    input(el, text, true);
    expect(name()).toBe(text);
    expect(el.value).toBe(text);
  }
  el.dispatchEvent(new CompositionEvent('compositionend', { data: '日本' }));
  expect(name()).toBe('日本');
});
