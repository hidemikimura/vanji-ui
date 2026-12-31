import { html, signal } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { $, render } from '../../test-utils';
import { CommandPalette, type Command } from './command-palette';

const type = (input: HTMLInputElement, text: string) => {
  input.value = text;
  input.dispatchEvent(new Event('input'));
};
const flush = () => new Promise(resolve => setTimeout(resolve, 0));

describe('CommandPalette fixes', () => {
  test('does not make a disabled first result active', async () => {
    const commands: Command[] = [
      { value: 'off', label: '停止', disabled: true },
      { value: 'on', label: '開始' },
    ];
    const host = render(() => CommandPalette({ open: true, commands }));
    await Promise.resolve();
    const input = $<HTMLInputElement>(host, 'input');
    const options = host.querySelectorAll('[role=option]');
    expect(options[0].getAttribute('aria-selected')).toBe('false');
    expect(options[1].getAttribute('aria-selected')).toBe('true');
    expect(input.getAttribute('aria-activedescendant')).toBe(options[1].id);
  });

  test('shows a hint, not "no results", before loadMinLength is reached', async () => {
    const load = () => [{ value: 'a', label: 'abc' }];
    const host = render(() => CommandPalette({ open: true, load, loadMinLength: 2, loadDelay: 0 }));
    await Promise.resolve();
    const input = $<HTMLInputElement>(host, 'input');
    type(input, 'a');
    expect(host.textContent).not.toContain('一致するものがありません');
    expect(host.textContent).toContain('2 文字以上入力してください');
    type(input, 'ab');
    await flush();
    await flush();
    expect(host.querySelectorAll('[role=option]').length).toBe(1);
  });

  test('the hotkey is ignored while typing in other fields', () => {
    const open = signal(false);
    const host = render(() => [CommandPalette({ open, commands: [], hotkey: 'ctrl+k' }), html`<input id="name" /><textarea></textarea><div contenteditable="true">x</div>`]);
    for (const el of [$(host, '#name'), $(host, 'textarea'), $(host, '[contenteditable]')]) {
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
      expect(open()).toBe(false);
    }
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    expect(open()).toBe(true);
  });

  test('the hotkey still closes from the palette input', async () => {
    const open = signal(true);
    const host = render(() => CommandPalette({ open, commands: [], hotkey: 'ctrl+k' }));
    await Promise.resolve();
    $(host, 'input').dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    expect(open()).toBe(false);
  });
});
