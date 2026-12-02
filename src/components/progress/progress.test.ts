import { describe, expect, test } from 'vitest';
import { setLocale, en, ja } from '../../internal/i18n';
import { $, render } from '../../test-utils';
import { Progress } from './progress';

describe('Progress', () => {
  test('has a default accessible name without a label', () => {
    const host = render(() => Progress({ value: 30 }));
    const bar = $(host, '[role=progressbar]');
    expect(bar.getAttribute('aria-label')).toBe('進み具合');
    setLocale(en);
    expect(bar.getAttribute('aria-label')).toBe('Progress');
    setLocale(ja);
  });

  test('uses the label when given', () => {
    const host = render(() => Progress({ value: 30, label: 'アップロード' }));
    expect($(host, '[role=progressbar]').getAttribute('aria-label')).toBe('アップロード');
  });
});
