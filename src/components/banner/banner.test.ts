import { signal } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { $, render } from '../../test-utils';
import { Banner } from './banner';

describe('Banner', () => {
  test('dismiss writes false to a writable open signal and can be shown again', () => {
    const open = signal(true);
    const host = render(() => Banner({ open, dismissible: true }, 'お知らせ'));
    const banner = $(host, '.vj-banner');
    $<HTMLButtonElement>(banner, 'button').click();
    expect(open()).toBe(false);
    expect(banner.hidden).toBe(true);
    open.set(true);
    expect(banner.hidden).toBe(false);
  });

  test('closed from the start when open is false', () => {
    const host = render(() => Banner({ open: false }, 'お知らせ'));
    expect($(host, '.vj-banner').hidden).toBe(true);
  });
});
