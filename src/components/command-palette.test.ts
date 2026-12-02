import { signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { CommandPalette, matchesHotkey, rankCommands, type Command } from './command-palette/command-palette';

const commands: Command[] = [
  { value: 'orders', label: '注文一覧', group: 'ページ', href: '/orders' },
  { value: 'new-order', label: '新しい注文', keywords: 'あたらしい ちゅうもん', group: '操作' },
  { value: 'customers', label: '顧客', group: 'ページ', keywords: 'こきゃく' },
  { value: 'off', label: '注文の停止', disabled: true, group: '操作' },
];
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const type = (input: HTMLInputElement, text: string) => {
  input.value = text;
  input.dispatchEvent(new Event('input'));
};

describe('command helpers', () => {
  test('hotkeys', () => {
    const e = { key: 'k', metaKey: true, ctrlKey: false, altKey: false, shiftKey: false };
    expect(matchesHotkey('mod+k', e, true)).toBe(true);
    expect(matchesHotkey('mod+k', e, false)).toBe(false);
    expect(matchesHotkey('mod+k', { ...e, metaKey: false, ctrlKey: true }, false)).toBe(true);
  });

  test('prefix matches come first', () => {
    expect(rankCommands(commands, '注文').map(c => c.value)).toEqual(['orders', 'off', 'new-order']);
  });
});

describe('CommandPalette', () => {
  test('opens, filters, moves past disabled and runs on Enter', async () => {
    const open = signal(false);
    const onSelect = vi.fn(() => false);
    const host = render(() => CommandPalette({ open, commands, onSelect }));
    open.set(true);
    await Promise.resolve();
    const dialog = $<HTMLDialogElement>(host, 'dialog');
    expect(dialog.open).toBe(true);
    const input = $<HTMLInputElement>(dialog, 'input');
    expect(document.activeElement).toBe(input);
    type(input, 'ちゅうもん');
    expect([...dialog.querySelectorAll('[role=option]')].map(o => o.textContent)).toEqual(['新しい注文実行']);
    type(input, '');
    key(input, 'ArrowDown');
    key(input, 'ArrowDown');
    expect(input.getAttribute('aria-activedescendant')).toBe(dialog.querySelectorAll('[role=option]')[2].id);
    key(input, 'Enter');
    expect(onSelect).toHaveBeenCalledWith('customers', expect.objectContaining({ value: 'customers' }));
    expect(open()).toBe(true);
  });

  test('navigates for href commands and closes', async () => {
    const open = signal(true);
    const navigate = vi.fn();
    const host = render(() => CommandPalette({ open, commands, navigate }));
    await Promise.resolve();
    key($(host, 'input'), 'Enter');
    expect(navigate).toHaveBeenCalledWith('/orders');
    expect(open()).toBe(false);
  });

  test('hotkey toggles the palette', () => {
    const open = signal(false);
    render(() => CommandPalette({ open, commands, hotkey: 'ctrl+k' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
    expect(open()).toBe(true);
  });
});
