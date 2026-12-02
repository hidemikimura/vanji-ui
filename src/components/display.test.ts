import { html, signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { home } from '../icons/heroicons';
import { registerIcons } from '../icons/registry';
import { en, ja, setLocale } from '../internal/i18n';
import { $, render } from '../test-utils';
import { Alert } from './alert/alert';
import { Badge } from './badge/badge';
import { Card } from './card/card';
import { Grid, gridTemplate } from './grid/grid';
import { Icon } from './icon/icon';
import { Spinner } from './spinner/spinner';
import { Stack } from './stack/stack';

describe('Badge', () => {
  test('applies the variant and the dot', () => {
    const variant = signal<'success' | 'danger'>('success');
    const host = render(() => Badge({ variant, dot: true }, '公開中'));
    const badge = $(host, '.vj-badge');
    expect(badge.textContent).toBe('公開中');
    expect(badge.className).toContain('surface-success');
    expect(badge.querySelector('[aria-hidden]')).not.toBeNull();
    variant.set('danger');
    expect(badge.className).toContain('surface-danger');
  });
});

describe('Card', () => {
  test('renders header, body and footer', () => {
    const host = render(() => Card({ header: html`<h2>注文</h2>`, footer: '合計' }, '本文'));
    const card = $(host, '.vj-card');
    expect(card.querySelector('h2')?.textContent).toBe('注文');
    expect(card.textContent).toContain('本文');
    expect(card.textContent).toContain('合計');
  });

  test('omits header and footer areas when not given', () => {
    const host = render(() => Card({}, '本文'));
    expect($(host, '.vj-card').children.length).toBe(1);
  });
});

describe('Stack and Grid', () => {
  test('stack sets direction and gap', () => {
    const gap = signal(2);
    const host = render(() => Stack({ direction: 'horizontal', gap, align: 'center' }, [html`<span>a</span>`, html`<span>b</span>`]));
    const stack = $(host, '.vj-stack');
    expect(stack.className).toContain('flex-row');
    expect(stack.className).toContain('items-center');
    expect(stack.getAttribute('style')).toContain('calc(var(--vj-spacing) * 2)');
    gap.set(6);
    expect(stack.getAttribute('style')).toContain('* 6');
    expect(stack.children.length).toBe(2);
  });

  test('grid template uses columns or a minimum width', () => {
    expect(gridTemplate(3, undefined)).toBe('repeat(3, minmax(0, 1fr))');
    expect(gridTemplate(0, undefined)).toBe('repeat(1, minmax(0, 1fr))');
    expect(gridTemplate(2, '12rem')).toBe('repeat(auto-fit, minmax(min(12rem, 100%), 1fr))');
    expect(gridTemplate(2, 'calc(1px)')).toBe('repeat(2, minmax(0, 1fr))');
    const host = render(() => Grid({ columns: 2 }, 'x'));
    expect($(host, '.vj-grid').getAttribute('style')).toContain('repeat(2');
  });
});

describe('Icon and Spinner', () => {
  test('icon renders a definition directly or by registered name', () => {
    const name = signal('home');
    const host = render(() => Icon({ name, label: 'ホーム' }));
    const icon = $(host, '.vj-icon');
    expect(icon.querySelector('svg')).toBeNull();
    registerIcons([home]);
    expect(icon.querySelector('svg')).not.toBeNull();
    expect(icon.getAttribute('role')).toBe('img');
    expect(icon.getAttribute('aria-label')).toBe('ホーム');
    const direct = render(() => Icon({ icon: home }));
    expect($(direct, '.vj-icon').getAttribute('role')).toBeNull();
  });

  test('spinner announces loading unless decorative', () => {
    const host = render(() => Spinner());
    expect($(host, '.vj-spinner').getAttribute('role')).toBe('status');
    expect(host.textContent).toContain('読み込み中');
    const decorative = render(() => Spinner({ decorative: true }));
    expect($(decorative, '.vj-spinner').getAttribute('aria-hidden')).toBe('true');
  });
});

describe('Alert', () => {
  test('uses alert role for danger and hides on dismiss', () => {
    const host = render(() => Alert({ variant: 'danger', title: '失敗', dismissible: true }, '保存できませんでした'));
    const alert = $(host, '.vj-alert');
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert.textContent).toContain('エラー:');
    $<HTMLButtonElement>(alert, 'button').click();
    expect(alert.hidden).toBe(true);
  });

  test('keeps the alert when onDismiss returns false', () => {
    const onDismiss = vi.fn(() => false);
    const host = render(() => Alert({ dismissible: true, onDismiss }, '情報'));
    const alert = $(host, '.vj-alert');
    expect(alert.getAttribute('role')).toBe('status');
    $<HTMLButtonElement>(alert, 'button').click();
    expect(onDismiss).toHaveBeenCalled();
    expect(alert.hidden).toBe(false);
  });

  test('labels follow the locale', () => {
    const host = render(() => Alert({ variant: 'success', dismissible: true }, 'ok'));
    setLocale(en);
    expect(host.textContent).toContain('Success:');
    expect($(host, 'button').getAttribute('aria-label')).toBe('Dismiss');
    setLocale(ja);
  });
});
