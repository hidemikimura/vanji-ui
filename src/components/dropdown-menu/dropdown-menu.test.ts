import { html } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { $, render } from '../../test-utils';
import { Button } from '../button/button';
import { DropdownMenu } from './dropdown-menu';

const items = [{ value: 'edit', label: '編集' }];

describe('DropdownMenu name', () => {
  test('does not set an empty aria-label for an icon-only trigger without a name', () => {
    const host = render(() => DropdownMenu({ trigger: html`<button type="button"><svg></svg></button>`, items }));
    expect($(host, '[role=menu]').hasAttribute('aria-label')).toBe(false);
  });

  test('takes the name of an icon-only trigger from its aria-label', () => {
    const host = render(() => DropdownMenu({ trigger: Button({ iconOnly: true, label: '行の操作' }, '…'), items }));
    expect($(host, '[role=menu]').getAttribute('aria-label')).toBe('行の操作');
  });
});
