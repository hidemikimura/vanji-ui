// 管理画面の見本の状態（members-store）の決まり。画面を通した確認は e2e/members.spec.ts。
import { root } from '@hidemikimura/vanji';
import { expect, test, vi } from 'vitest';
import { ApiError, createMembersApi } from './examples/admin/members-api';
import { createMembersStore } from './examples/admin/members-store';

const setup = async (override: (api: ReturnType<typeof createMembersApi>) => Partial<ReturnType<typeof createMembersApi>> = () => ({})) => {
  const base = createMembersApi('?delay=0');
  const api = { ...base, ...override(base) };
  let store!: ReturnType<typeof createMembersStore>;
  root(() => void (store = createMembersStore(api)));
  await vi.waitFor(() => expect(store.phase()).toBe('ready'));
  return store;
};
const openFirst = async (store: ReturnType<typeof createMembersStore>) => {
  store.openDetail(store.list().rows[0]!.id);
  await vi.waitFor(() => expect(store.detailPhase()).toBe('ready'));
};

test('saves the draft even after reloading the list failed', async () => {
  let failing = false;
  const store = await setup(api => ({ list: (...args) => (failing ? Promise.reject(new ApiError('unavailable', '失敗')) : api.list(...args)) }));
  await openFirst(store);
  store.draft.memo.set('残したいメモ');
  failing = true;
  store.search({ status: 'active' });
  await vi.waitFor(() => expect(store.phase()).toBe('error'));

  await store.save();

  expect(store.original()?.memo).toBe('残したいメモ');
});

test('drops rows that left the list from the selection', async () => {
  const store = await setup();
  store.search({ role: 'editor' });
  await vi.waitFor(() => expect(store.phase()).toBe('ready'));
  await openFirst(store);
  const [first, second] = store.list().rows;
  store.selected.set([first!.id, second!.id]);
  store.draft.role.set('admin');

  await store.save();
  await vi.waitFor(() => expect(store.list().rows.some(r => r.id === first!.id)).toBe(false));

  expect(store.selected()).toEqual([second!.id]);
});

test('goes back to the last page when the current page became empty', async () => {
  const store = await setup();
  store.search({ status: 'active', page: 4 });
  await vi.waitFor(() => expect(store.phase()).toBe('ready'));
  store.selected.set(store.list().rows.map(r => r.id));

  await store.suspendSelected();

  await vi.waitFor(() => expect(store.criteria().page).toBe(3));
  await vi.waitFor(() => expect(store.list().rows.length).toBe(10));
});

test('does not save while a bulk operation is running', async () => {
  const update = vi.fn();
  const store = await setup(() => ({ update }));
  await openFirst(store);
  store.draft.memo.set('変更');
  store.selected.set([store.list().rows[0]!.id]);

  const suspending = store.suspendSelected();
  await store.save();
  await suspending;

  expect(update).not.toHaveBeenCalled();
});
