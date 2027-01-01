import { effect, signal } from '@hidemikimura/vanji';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { Button } from './button/button';
import { Dialog } from './dialog/dialog';
import { Drawer } from './drawer/drawer';
import { toast } from './toast/toast';
import { Tooltip, tooltipPosition } from './tooltip/tooltip';

describe('Dialog', () => {
  test('opens and closes with the signal and restores the scroll', async () => {
    const open = signal(false);
    const onClose = vi.fn();
    const host = render(() => Dialog({ open, heading: '確認', onClose }, '本文'));
    const dialog = $<HTMLDialogElement>(host, 'dialog');
    expect(dialog.open).toBe(false);
    open.set(true);
    expect(dialog.open).toBe(true);
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(dialog.getAttribute('aria-labelledby')).toBe(dialog.querySelector('h2')?.id);
    open.set(false);
    expect(dialog.open).toBe(false);
    dialog.dispatchEvent(new Event('close'));
    expect(onClose).toHaveBeenCalledWith('api');
    expect(document.documentElement.style.overflow).toBe('');
  });

  test('close button and data-dialog-close write false to the signal', () => {
    const open = signal(true);
    const reasons: string[] = [];
    const host = render(() =>
      Dialog({ open, heading: 'x', onCloseRequest: reason => void reasons.push(reason), footer: Button({ class: 'cancel' }, 'キャンセル') }, ''),
    );
    const dialog = $<HTMLDialogElement>(host, 'dialog');
    $<HTMLButtonElement>(dialog, 'button[aria-label="閉じる"]').click();
    expect(open()).toBe(false);
    open.set(true);
    $(dialog, '.cancel').setAttribute('data-dialog-close', '');
    $<HTMLButtonElement>(dialog, '.cancel').click();
    expect(open()).toBe(false);
    expect(reasons).toEqual(['action', 'action']);
  });

  test('onCloseRequest returning false keeps it open; escape uses cancel', () => {
    const open = signal(true);
    const host = render(() => Dialog({ open, heading: 'x', onCloseRequest: () => false }, ''));
    const dialog = $<HTMLDialogElement>(host, 'dialog');
    const cancel = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(open()).toBe(true);
  });

  test('alert dialogs ignore backdrop clicks', () => {
    const open = signal(true);
    const host = render(() => Dialog({ open, heading: 'x', alert: true }, ''));
    const dialog = $<HTMLDialogElement>(host, 'dialog');
    expect(dialog.getAttribute('role')).toBe('alertdialog');
    dialog.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(open()).toBe(true);
  });

  test('backdrop click closes a normal dialog', () => {
    const open = signal(true);
    const host = render(() => Dialog({ open, heading: 'x' }, ''));
    const dialog = $<HTMLDialogElement>(host, 'dialog');
    dialog.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(open()).toBe(false);
  });
});

// 実ブラウザの <dialog> は、close() のあと close イベントが遅れて届く（jsdom には showModal / close がない）
describe.each([['Dialog', Dialog], ['Drawer', Drawer]] as const)('%s reopened before the close event arrives', (_name, Part) => {
  const proto = HTMLDialogElement.prototype;
  const original = { showModal: Object.getOwnPropertyDescriptor(proto, 'showModal'), close: Object.getOwnPropertyDescriptor(proto, 'close') };
  let opener: HTMLButtonElement;

  beforeEach(() => {
    vi.useFakeTimers();
    opener = document.body.appendChild(document.createElement('button'));
    opener.focus();
    const previous = new WeakMap<HTMLDialogElement, HTMLElement>();
    const showModal = function (this: HTMLDialogElement) {
      previous.set(this, document.activeElement as HTMLElement);
      this.setAttribute('open', '');
      this.querySelector('button')?.focus();
    };
    const close = function (this: HTMLDialogElement) {
      if (!this.hasAttribute('open')) return;
      this.removeAttribute('open');
      previous.get(this)?.focus();
      setTimeout(() => this.dispatchEvent(new Event('close')));
    };
    Object.defineProperty(proto, 'showModal', { configurable: true, value: showModal });
    Object.defineProperty(proto, 'close', { configurable: true, value: close });
  });
  afterEach(() => {
    vi.useRealTimers();
    opener.remove();
    for (const key of ['showModal', 'close'] as const) {
      if (original[key]) Object.defineProperty(proto, key, original[key]);
      else Reflect.deleteProperty(proto, key);
    }
  });

  const setup = (onClose: (reason: string) => void = () => {}) => {
    const open = signal(false);
    const dialog = $<HTMLDialogElement>(render(() => Part({ open, heading: 'x', onClose }, '')), 'dialog');
    open.set(true);
    return { open, dialog };
  };
  const overflow = () => document.documentElement.style.overflow;

  test('stays open, and closing it later restores the scroll and the focus', async () => {
    const onClose = vi.fn();
    const { open, dialog } = setup(onClose);
    open.set(false);
    open.set(true);
    await vi.runAllTimersAsync();
    expect(open()).toBe(true);
    expect(dialog.open).toBe(true);
    expect(overflow()).toBe('hidden');
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(onClose.mock.calls).toEqual([['api']]);

    open.set(false);
    await vi.runAllTimersAsync();
    expect(overflow()).toBe('');
    expect(document.activeElement).toBe(opener);
    expect(onClose.mock.calls).toEqual([['api'], ['api']]);
  });

  test('reports each close once with its own reason', async () => {
    const onClose = vi.fn();
    const { open, dialog } = setup(onClose);
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    open.set(true);
    $<HTMLButtonElement>(dialog, 'button[aria-label="閉じる"]').click();
    open.set(true);
    open.set(false);
    await vi.runAllTimersAsync();
    expect(onClose.mock.calls).toEqual([['escape'], ['action'], ['api']]);
    expect(open()).toBe(false);
    expect(overflow()).toBe('');
  });

  test('stays closed when onClose of the previous close writes false', async () => {
    const { open, dialog } = setup(() => open.set(false));
    open.set(false);
    open.set(true);
    await vi.runAllTimersAsync();
    expect(open()).toBe(false);
    expect(dialog.open).toBe(false);
    expect(overflow()).toBe('');
  });

  test('keeps the scroll locked when an effect reopens it on a native close', async () => {
    const { open, dialog } = setup();
    let reopened = false;
    const stop = effect(() => {
      if (open() || reopened) return;
      reopened = true;
      open.set(true);
    });
    dialog.close(); // form method="dialog" と同じく、open は true のまま閉じる
    await vi.runAllTimersAsync();
    stop();
    expect(dialog.open).toBe(true);
    expect(overflow()).toBe('hidden');
    open.set(false);
    await vi.runAllTimersAsync();
    expect(overflow()).toBe('');
    expect(document.activeElement).toBe(opener);
  });

  test('calls onClose after the close event when it is not reopened', async () => {
    const onClose = vi.fn();
    const { open } = setup(onClose);
    open.set(false);
    expect(onClose).not.toHaveBeenCalled();
    await vi.runAllTimersAsync();
    expect(onClose.mock.calls).toEqual([['api']]);
  });
});

describe('toast', () => {
  afterEach(() => {
    toast.clear();
    vi.useRealTimers();
  });

  test('shows messages in polite and assertive regions', () => {
    toast.success('保存しました');
    toast.danger('失敗しました', { heading: 'エラー' });
    const region = $(document.body, '.vj-toast-region');
    expect($(region, '[role=status]').textContent).toContain('保存しました');
    expect($(region, '[role=alert]').textContent).toContain('失敗しました');
  });

  test('dismisses after the duration and by handle', () => {
    vi.useFakeTimers();
    toast.info('a', { duration: 1000 });
    const handle = toast('b');
    const count = () => document.querySelectorAll('.vj-toast').length;
    expect(count()).toBe(2);
    vi.advanceTimersByTime(1000);
    expect(count()).toBe(1);
    handle.dismiss();
    expect(count()).toBe(0);
  });

  test('action buttons run and close the toast', () => {
    const onClick = vi.fn();
    toast({ message: '削除しました', action: { label: '元に戻す', onClick } });
    $<HTMLButtonElement>(document.body, '.vj-toast button').click();
    expect(onClick).toHaveBeenCalled();
    expect(document.querySelectorAll('.vj-toast').length).toBe(0);
  });
});

describe('Tooltip', () => {
  test('describes the trigger and opens on focus', () => {
    const host = render(() => Tooltip({ text: '削除する' }, Button({ iconOnly: true, label: '削除' }, '×')));
    const button = $<HTMLButtonElement>(host, 'button');
    const tip = $(host, '[role=tooltip]');
    expect(button.getAttribute('aria-describedby')).toBe(tip.id);
    expect(tip.textContent).toBe('削除する');
    button.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(tip.hasAttribute('data-open')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(tip.hasAttribute('data-open')).toBe(false);
  });

  test('stays closed when disabled', () => {
    const disabled = signal(true);
    const host = render(() => Tooltip({ text: 'x', disabled }, Button({}, 'b')));
    $(host, 'button').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect($(host, '[role=tooltip]').hasAttribute('data-open')).toBe(false);
  });

  test('position flips to the other side when there is no room', () => {
    const anchor = { top: 4, left: 100, width: 40, height: 20 };
    const viewport = { width: 800, height: 600 };
    const pos = tooltipPosition(anchor, { width: 60, height: 20 }, 'top', viewport);
    expect(pos.top).toBe(30);
    expect(pos.left).toBe(90);
    const right = tooltipPosition({ ...anchor, top: 300 }, { width: 60, height: 20 }, 'right', viewport);
    expect(right.left).toBe(146);
  });
});
