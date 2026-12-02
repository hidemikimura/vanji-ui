import { signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../../test-utils';
import { Button } from './button';

describe('Button', () => {
  test('renders a native button with the label and secondary style by default', () => {
    const host = render(() => Button({}, '保存'));
    const button = $<HTMLButtonElement>(host, 'button');
    expect(button.textContent?.trim()).toBe('保存');
    expect(button.type).toBe('button');
    expect(button.className).toContain('--vj-button-secondary-bg');
  });

  test('calls onClick when pressed', () => {
    const onClick = vi.fn();
    const host = render(() => Button({ onClick }, 'OK'));
    $<HTMLButtonElement>(host, 'button').click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test('reacts to disabled and variant signals', () => {
    const disabled = signal(false);
    const variant = signal<'primary' | 'danger'>('primary');
    const host = render(() => Button({ disabled, variant }, 'OK'));
    const button = $<HTMLButtonElement>(host, 'button');
    expect(button.disabled).toBe(false);
    disabled.set(true);
    expect(button.disabled).toBe(true);
    variant.set('danger');
    expect(button.className).toContain('--vj-button-danger-bg');
  });

  test('ignores clicks and shows a spinner while loading', () => {
    const onClick = vi.fn();
    const loading = signal(true);
    const host = render(() => Button({ loading, onClick }, 'OK'));
    const button = $<HTMLButtonElement>(host, 'button');
    button.click();
    expect(onClick).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.querySelector('svg')).not.toBeNull();
    loading.set(false);
    button.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button.getAttribute('aria-busy')).toBeNull();
  });

  test('renders a link when href is given and drops href while disabled', () => {
    const disabled = signal(false);
    const host = render(() => Button({ href: '/orders', target: '_blank', disabled }, '注文'));
    const link = $<HTMLAnchorElement>(host, 'a');
    expect(link.getAttribute('href')).toBe('/orders');
    expect(link.rel).toBe('noopener');
    disabled.set(true);
    expect(link.hasAttribute('href')).toBe(false);
    expect(link.getAttribute('aria-disabled')).toBe('true');
  });

  test('uses type submit inside forms', () => {
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    const host = render(() => Button({ type: 'submit' }, '送信'));
    const form = document.createElement('form');
    form.addEventListener('submit', onSubmit);
    form.append($(host, 'button'));
    host.append(form);
    $<HTMLButtonElement>(form, 'button').click();
    expect(onSubmit).toHaveBeenCalled();
  });
});
