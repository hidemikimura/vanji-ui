import { html, signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../../test-utils';
import { Button } from '../button/button';
import { Popover } from './popover';

describe('Popover', () => {
  test('closing through open=false reports api and returns focus from inside', () => {
    const open = signal(false);
    const onClose = vi.fn();
    const host = render(() => Popover({ trigger: Button({}, '絞り込み'), open, label: '条件', onClose }, html`<input id="q" />`));
    const trigger = $<HTMLButtonElement>(host, 'button');
    open.set(true);
    expect(document.activeElement?.id).toBe('q');
    open.set(false);
    expect(onClose).toHaveBeenCalledWith('api');
    expect(document.activeElement).toBe(trigger);
  });

  test('closing through open=false leaves focus alone when it is outside', () => {
    const open = signal(false);
    const host = render(() => [Popover({ trigger: Button({}, '絞り込み'), open, label: '条件' }, html`<input id="q" />`), html`<input id="other" />`]);
    open.set(true);
    const other = $<HTMLInputElement>(host, '#other');
    other.focus();
    open.set(false);
    expect(document.activeElement).toBe(other);
  });

  test('pressing the trigger again reports trigger', () => {
    const onClose = vi.fn();
    const host = render(() => Popover({ trigger: Button({}, '絞り込み'), label: '条件', onClose }, html`<input />`));
    const trigger = $<HTMLButtonElement>(host, 'button');
    trigger.click();
    trigger.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    trigger.click();
    expect(onClose).toHaveBeenCalledWith('trigger');
  });
});
