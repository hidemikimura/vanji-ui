import { html, root, signal } from '@hidemikimura/vanji';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createRouter, type Router } from '../components/router/router';
import { RouterView } from '../components/router/router-view';
import { Dialog } from '../components/dialog/dialog';
import { createForm } from '../form';
import { installFakeNavigation, type FakeNavigation } from '../test-navigation';
import { $, render } from '../test-utils';
import { createLeaveGuard, LeaveDialog, type LeaveGuard, type LeaveSource } from './index';

const source = (changed = true, save?: LeaveSource['save']) => {
  const dirty = signal(changed);
  const discard = vi.fn(() => dirty.set(false));
  return { dirty, discard, save: save ?? vi.fn(async () => (dirty.set(false), true)) };
};
const make = () => {
  // 部品の中で作ると、テストの終わりに片付く
  let guard!: LeaveGuard;
  const host = render(() => LeaveDialog({ guard: (guard = createLeaveGuard()) }));
  return { guard, host };
};
const press = (host: ParentNode, name: string) => [...host.querySelectorAll('button')].find(b => b.textContent!.trim() === name)!.click();
const isOpen = (host: ParentNode) => $(host, 'dialog').hasAttribute('open');
const tick = () => new Promise(r => setTimeout(r));
const unloadBlocked = () => {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

describe('confirm', () => {
  test('does not ask without changes', async () => {
    const { guard, host } = make();
    guard.register(source(false));
    expect([await guard.confirm(), guard.beforeLeave(), isOpen(host)]).toEqual([true, true, false]);
  });

  test('stay keeps the changes; discard throws them away', async () => {
    const { guard, host } = make();
    const form = source();
    guard.register(form, { name: '注文' });
    const first = guard.confirm();
    await tick();
    expect([isOpen(host), $(host, '[role=alertdialog]').textContent]).toEqual([true, expect.stringContaining('「注文」')]);
    press(host, '編集を続ける');
    expect([await first, form.dirty()]).toEqual([false, true]);
    const second = guard.confirm();
    press(host, '保存せずに移動');
    expect([await second, form.dirty(), form.discard.mock.calls.length]).toEqual([true, false, 1]);
  });

  test('saves several forms, and stays when one fails', async () => {
    const { guard, host } = make();
    const a = source();
    const b = source(true, async () => false);
    guard.register(a, { name: 'A' });
    guard.register(b, { name: 'B' });
    const result = guard.confirm();
    expect(guard.request()).toEqual({ names: ['A', 'B'], canSave: true });
    press(host, '保存して移動');
    expect([await result, a.dirty(), b.dirty(), guard.request(), guard.saving()]).toEqual([false, false, true, undefined, false]);
  });

  test('offers saving only when every changed source can save', () => {
    const { guard } = make();
    guard.register(source());
    guard.register({ dirty: () => true });
    void guard.confirm();
    expect(guard.request()!.canSave).toBe(false);
  });

  test('a newer request replaces the older one; none is accepted while saving', async () => {
    const { guard, host } = make();
    let finish!: (ok: boolean) => void;
    const form = source(true, () => new Promise(resolve => (finish = resolve)));
    guard.register(form);
    const old = guard.confirm();
    const next = guard.confirm();
    expect(await old).toBe(false);
    press(host, '保存して移動');
    expect(guard.saving()).toBe(true);
    expect(await guard.confirm()).toBe(false);
    form.dirty.set(false);
    finish(true);
    expect(await next).toBe(true);
  });

  test('a save that ends after its question was withdrawn does not answer a newer question', async () => {
    const [guard, dispose] = root(end => [createLeaveGuard(), end] as const);
    const detach = guard.attach();
    let finish!: (ok: boolean) => void;
    const slow = source(true, () => new Promise<boolean>(resolve => (finish = resolve)));
    guard.register(slow);
    const first = guard.confirm();
    const saved = guard.answer('save');
    detach(); // LeaveDialog が画面から消えた
    expect(await first).toBe(false);

    guard.attach();
    const answered = vi.fn();
    void guard.confirm().then(answered);
    finish(false);
    await saved;
    await tick();

    expect(answered).not.toHaveBeenCalled();
    expect(guard.request()).toBeDefined();
    dispose();
  });

  test('Escape means stay', async () => {
    const { guard, host } = make();
    guard.register(source());
    const result = guard.confirm();
    await tick();
    $(host, 'dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(await result).toBe(false);
  });

  test('falls back to window.confirm without a LeaveDialog', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
    let guard!: LeaveGuard;
    render(() => ((guard = createLeaveGuard()), html`<p></p>`));
    guard.register(source());
    expect(await guard.confirm()).toBe(false);
    expect(confirm).toHaveBeenCalledTimes(1);
    confirm.mockRestore();
  });

  test('asks the browser to confirm closing the tab only while there are changes, and forgets removed forms', () => {
    const { guard } = make();
    const form = source(false);
    const dispose = root(end => (guard.register(form), end));
    expect(unloadBlocked()).toBe(false);
    form.dirty.set(true);
    expect(unloadBlocked()).toBe(true);
    dispose();
    expect([unloadBlocked(), guard.dirty()]).toEqual([false, false]);
  });
});

test('tryClose for a Dialog with a form', async () => {
  const { guard, host } = make();
  const open = signal(true);
  const form = root(() => createForm({ initial: { name: 'a' }, onSubmit: () => {} }));
  const handle = guard.register(form);
  const dialog = render(() => Dialog({ open, heading: '編集', onCloseRequest: () => handle.tryClose(() => open.set(false)) }, '本文'));
  await tick();
  form.field('name').value.set('b');
  $(dialog, 'button[aria-label]').click();
  expect(open()).toBe(true);
  press(host, '保存して移動');
  await vi.waitFor(() => expect(open()).toBe(false));
  expect(form.baseline()).toEqual({ name: 'b' });
  open.set(true);
  $(dialog, 'button[aria-label]').click();
  expect(open()).toBe(false);
});

describe('with the router', () => {
  let navigation: FakeNavigation;
  let uninstall: () => void;
  let router: Router;
  let guard: LeaveGuard;
  let host: HTMLElement;
  let page: HTMLElement;
  const text = () => $(page, 'h1').textContent;

  beforeEach(async () => {
    history.replaceState(null, '', '/');
    ({ navigation, uninstall } = installFakeNavigation());
    ({ guard, host } = make());
    router = createRouter({ routes: [{ path: '/', render: () => html`<h1>一覧</h1>` }, { path: '/:id', render: ({ params, data }) => html`<h1>${params.id}${String(data?.from ?? '')}</h1>` }], beforeLeave: guard.beforeLeave });
    page = render(() => RouterView(router));
    await tick();
  });
  afterEach(() => {
    router.dispose();
    uninstall();
  });

  test('cancelling keeps the page and the URL; confirming repeats the same navigation with its data', async () => {
    const form = source();
    guard.register(form);
    await router.navigate('/a', { data: { from: '!' } });
    expect([text(), location.pathname, isOpen(host)]).toEqual(['一覧', '/', true]);
    press(host, '編集を続ける');
    await tick();
    expect(text()).toBe('一覧');
    await router.navigate('/a', { data: { from: '!' } });
    press(host, '保存せずに移動');
    await tick();
    expect([text(), location.pathname]).toEqual(['a!', '/a']);
  });

  test('back is confirmed too, and only the last destination is used', async () => {
    await router.navigate('/a');
    await router.navigate('/b');
    guard.register(source());
    navigation.back();
    await tick();
    expect([text(), isOpen(host)]).toEqual(['b', true]);
    await router.navigate('/c');
    press(host, '保存して移動');
    await tick();
    expect([text(), navigation.index]).toEqual(['c', 3]);
    guard.register(source());
    navigation.back();
    press(host, '保存せずに移動');
    await tick();
    expect([text(), navigation.index]).toEqual(['b', 2]);
  });

  test('setQuery does not ask; a back that the browser does not let us cancel goes through', async () => {
    await router.navigate('/a');
    guard.register(source());
    await router.setQuery({ page: 2 });
    expect([location.search, isOpen(host)]).toEqual(['?page=2', false]);
    navigation.traverseCancelable = false;
    navigation.back();
    await tick();
    expect(isOpen(host)).toBe(false);
  });
});
