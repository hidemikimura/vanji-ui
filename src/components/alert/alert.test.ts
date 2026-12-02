import { html, signal } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { $, render } from '../../test-utils';
import { Alert } from './alert';

describe('Alert', () => {
  test('hides a custom icon from assistive tech', () => {
    const host = render(() => Alert({ icon: html`<span class="custom">!</span>` }, '本文'));
    expect($(host, '.custom').closest('[aria-hidden="true"]')).not.toBeNull();
  });

  test('dismiss writes false to a writable open signal and can be shown again', () => {
    const open = signal(true);
    const host = render(() => Alert({ open, dismissible: true }, '本文'));
    const alert = $(host, '.vj-alert');
    $<HTMLButtonElement>(alert, 'button').click();
    expect(open()).toBe(false);
    expect(alert.hidden).toBe(true);
    open.set(true);
    expect(alert.hidden).toBe(false);
  });

  test('follows a read-only getter for open', () => {
    const shown = signal(false);
    const host = render(() => Alert({ open: () => shown() }, '本文'));
    const alert = $(host, '.vj-alert');
    expect(alert.hidden).toBe(true);
    shown.set(true);
    expect(alert.hidden).toBe(false);
  });

  test('onDismiss returning false keeps it open', () => {
    const open = signal(true);
    const host = render(() => Alert({ open, dismissible: true, onDismiss: () => false }, '本文'));
    $<HTMLButtonElement>(host, 'button').click();
    expect(open()).toBe(true);
  });
});
