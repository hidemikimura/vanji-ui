import { signal } from '@hidemikimura/vanji';
import { expect, test, vi } from 'vitest';
import { Input } from '../components/input/input';
import { $, render } from '../test-utils';
import { AccessButton, AccessGate, createAccess, type AccessData } from './index';

type Action = 'edit' | 'delete';
const setup = (initial?: AccessData<Action>) => {
  const scope = signal('a');
  const data = signal<AccessData<Action> | undefined>(initial);
  const loading = signal(false);
  return { scope, data, loading, access: createAccess<Action>({ scope, data, loading }) };
};
const ALLOW: AccessData<Action> = { scope: 'a', decisions: { edit: true, delete: { deny: '管理者だけが削除できます' } } };

test('only an explicit allow for the current scope is operable', () => {
  const { scope, data, loading, access } = setup();
  const edit = access.gate('edit');
  expect([edit.state(), edit.disabled()]).toEqual(['unknown', true]);
  loading.set(true);
  expect(edit.state()).toBe('pending');
  data.set(ALLOW);
  expect(edit.state()).toBe('pending');
  loading.set(false);
  expect([edit.state(), access.can('edit'), access.gate('delete').state()]).toEqual(['allowed', true, 'denied']);
  scope.set('b');
  expect([edit.state(), access.can('edit'), access.ready()]).toEqual(['pending', false, false]);
  data.set({ scope: 'b', decisions: { edit: 'hide' } });
  expect([edit.state(), access.gate('delete').state()]).toEqual(['hidden', 'unknown']);
});

test.each([1, 'allow', 'true', {}, null])('an unexpected decision %j never allows', decision => {
  const { access } = setup({ scope: 'a', decisions: { edit: decision as never } });
  expect(access.can('edit')).toBe(false);
  expect(access.gate('edit').reason()).not.toBe('');
});

test('AccessButton: a denied button keeps focus, tells the reason, and does nothing', () => {
  const { data, access } = setup(ALLOW);
  const onClick = vi.fn();
  const host = render(() => AccessButton({ access, action: 'delete', onClick }, '削除'));
  const button = $<HTMLButtonElement>(host, 'button');
  button.focus();
  expect(document.activeElement).toBe(button);
  button.click();
  expect(onClick).not.toHaveBeenCalled();
  const reason = () => document.getElementById(button.getAttribute('aria-describedby')!)!.textContent;
  expect([button.disabled, button.getAttribute('aria-disabled'), reason()]).toEqual([false, 'true', '管理者だけが削除できます']);

  data.set({ scope: 'a', decisions: { delete: true } });
  expect([$(host, 'button'), document.activeElement, button.getAttribute('aria-disabled'), reason()]).toEqual([button, button, null, '']);
  button.click();
  expect(onClick).toHaveBeenCalledTimes(1);
  data.set({ scope: 'a', decisions: { delete: 'hide' } });
  expect(host.querySelector('button')).toBeNull();
});

test('AccessButton keeps its own disabled, and can hide while pending', () => {
  const { loading, access } = setup(ALLOW);
  const busy = signal(true);
  const onClick = vi.fn();
  const host = render(() => AccessButton({ access, action: 'edit', disabled: busy, hideWhilePending: true, onClick }, '編集'));
  $(host, 'button').click();
  expect(onClick).not.toHaveBeenCalled();
  busy.set(false);
  $(host, 'button').click();
  expect(onClick).toHaveBeenCalledTimes(1);
  loading.set(true);
  expect(host.querySelector('button')).toBeNull();
});

test('AccessGate disables a field and connects the reason', () => {
  const { data, access } = setup({ scope: 'a', decisions: { edit: { deny: '閲覧のみです' } } });
  const host = render(() => AccessGate({ access, action: 'edit' }, gate => Input({ label: 'メモ', disabled: gate.disabled, describedBy: gate.describedBy })));
  const input = $<HTMLInputElement>(host, 'input');
  expect([input.disabled, document.getElementById(input.getAttribute('aria-describedby')!)!.textContent]).toEqual([true, '閲覧のみです']);
  data.set(ALLOW);
  expect([$(host, 'input') === input, input.disabled, input.getAttribute('aria-describedby')]).toEqual([true, false, null]);
});
