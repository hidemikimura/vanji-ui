import { signal } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { render } from '../test-utils';
import { requiredCarrier } from './form-values';

describe('requiredCarrier', () => {
  test('stays empty when typed into, so required cannot be satisfied by typing', () => {
    const host = render(() => requiredCarrier(() => true, () => false, 'top-0'));
    const carrier = host.querySelector('input')!;
    carrier.value = 'x';
    carrier.dispatchEvent(new Event('input', { bubbles: true }));
    expect(carrier.value).toBe('');
    expect(carrier.checkValidity()).toBe(false);
  });

  test('is valid once required turns off', () => {
    const required = signal(true);
    const host = render(() => requiredCarrier(() => required(), () => false, 'top-0'));
    const carrier = host.querySelector('input')!;
    required.set(false);
    expect(carrier.checkValidity()).toBe(true);
  });
});
