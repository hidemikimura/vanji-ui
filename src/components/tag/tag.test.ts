import { signal } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { $, render } from '../../test-utils';
import { Tag } from './tag';

describe('Tag', () => {
  test('remove button label follows a reactive label', async () => {
    const name = signal('東京');
    const host = render(() => Tag({ removable: true }, () => name()));
    const button = $<HTMLButtonElement>(host, 'button');
    expect(button.getAttribute('aria-label')).toBe('東京 を外す');
    name.set('大阪');
    await Promise.resolve();
    expect(button.getAttribute('aria-label')).toBe('大阪 を外す');
  });
});
