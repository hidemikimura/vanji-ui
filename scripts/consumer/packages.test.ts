// パッケージをまたぐ使い方を、配布物で動かす（scripts/check-consumer.ts が写して実行する）。
// vanji の resourceCache は 0.3 から。無い版と組み合わせたときは、その検査だけを飛ばす。
import { html, mount, signal } from '@hidemikimura/vanji';
import * as app from '@hidemikimura/vanji/app';
import { Input } from '@hidemikimura/vanji-ui';
import { formatInstant, toInstant } from '@hidemikimura/vanji-ui/datetime';
import { browserDrafts, createDraft, DraftBar, type Draft } from '@hidemikimura/vanji-ui/draft';
import { createForm, FormField, type Form } from '@hidemikimura/vanji-ui/form';
import { afterEach, expect, test, vi } from 'vitest';

type Customer = { name: string };
const DELAY = 20;
const cleanups: (() => void)[] = [];
const show = (view: () => Node) => {
  const host = document.createElement('div');
  document.body.append(host);
  const unmount = mount(view, host);
  let done = false;
  const close = () => {
    if (done) return;
    done = true;
    unmount();
    host.remove();
  };
  cleanups.push(close);
  return { host, close };
};
const button = (host: Element, name: string) => [...host.querySelectorAll('button')].find(b => b.textContent!.includes(name))!;
afterEach(() => {
  cleanups.splice(0).forEach(run => run());
  localStorage.clear();
});

const openForm = (tenant: string, initial: Customer, onSubmit: (values: Customer) => Promise<Customer | void>) => {
  let form!: Form<Customer>;
  let draft!: Draft<Customer>;
  const view = show(() => {
    form = createForm<Customer>({ initial, onSubmit });
    draft = createDraft(form, { store: browserDrafts(), scope: { tenant, user: 'u1', form: 'customer', record: '1' }, fields: ['name'], version: 1, delay: DELAY });
    return html`<div>${DraftBar({ draft, labels: { name: '取引先名' } })}${FormField({ field: form.field('name'), label: '取引先名' }, (f, value) => Input({ ...f, value }))}</div>` as Node;
  });
  return { ...view, form, draft };
};

test('下書き: 閉じて開き直すと復元でき、正式に保存すると消える。別のテナントには出ない', async () => {
  const save = async (values: Customer) => values;
  const first = openForm('a', { name: '' }, save);
  await vi.waitFor(() => expect(first.draft.status()).toBe('idle'));
  first.form.field('name').value.set('青葉');
  await vi.waitFor(() => expect(first.draft.status()).toBe('saved'));
  expect(first.form.dirty()).toBe(true);
  first.close();

  const other = openForm('b', { name: '' }, save);
  await vi.waitFor(() => expect(other.draft.status()).toBe('idle'));
  expect(other.host.textContent).not.toContain('下書きを復元');
  other.close();

  const again = openForm('a', { name: '' }, save);
  await vi.waitFor(() => expect(button(again.host, '下書きを復元')).toBeTruthy());
  expect(again.form.values().name).toBe('');
  button(again.host, '下書きを復元').click();
  expect(again.form.values().name).toBe('青葉');
  expect(await again.form.submit()).toBe('saved');
  await vi.waitFor(() => expect(Object.keys(localStorage)).toEqual([]));
});

test('文書の予定の変換（interview-payload）が、書いてあるとおりに動く', async () => {
  const { toPayload } = (await import('./snippets/interview-payload.ts' as string)) as { toPayload: (v: { start: string; end: string; timeZone: string }) => object };
  const timeZone = 'America/New_York';
  expect(toPayload({ start: '2026-07-01T10:00', end: '2026-07-01T11:00', timeZone })).toEqual({ startsAt: '2026-07-01T14:00:00.000Z', endsAt: '2026-07-01T15:00:00.000Z', timeZone });
  for (const start of ['2026-03-08T02:30', '2026-11-01T01:30', '2026-07-01T12:00', '']) expect(toPayload({ start, end: '2026-07-01T11:00', timeZone })).toHaveProperty('error');
  const result = toInstant('2026-07-01T10:00', timeZone);
  expect(result.ok && formatInstant(result.instant, { timeZone: 'Asia/Tokyo' })).toContain('23:00');
});

type Cache = { resource: (key: () => string, options?: object) => { data: () => Customer | undefined }; invalidate: (match?: (key: string) => boolean) => void };
const resourceCache = (app as { resourceCache?: (load: (key: string) => Promise<Customer>, options: { maxAge: number }) => Cache }).resourceCache;

test.skipIf(!resourceCache)('キャッシュ・フォーム・下書き: 正式な保存のあとに無効にすると、ほかの表示も新しくなり、テナントを変えても混ざらない', async () => {
  const server: Record<string, Customer> = { a: { name: '旧' }, b: { name: '別の会社' } };
  const load = vi.fn(async (key: string) => ({ ...server[key]! }));
  const tenant = signal('a');
  let cache!: Cache;
  let form!: Form<Customer>;
  const { host } = show(() => {
    cache = resourceCache!(load, { maxAge: 60_000 });
    const Header = () => {
      const customer = cache.resource(() => tenant());
      return html`<h1>${customer.data()?.name ?? ''}</h1>`;
    };
    const Editor = (id: string, initial: Customer) => {
      form = createForm<Customer>({
        initial,
        onSubmit: async values => {
          server[id] = { ...values };
          cache.invalidate(key => key === id);
        },
      });
      const draft = createDraft(form, { store: browserDrafts(), scope: { tenant: id, user: 'u1', form: 'customer', record: '1' }, fields: ['name'], version: 1, delay: DELAY });
      return html`<section>${DraftBar({ draft })}${FormField({ field: form.field('name'), label: '名前' }, (f, value) => Input({ ...f, value }))}</section>`;
    };
    // 読み込めた最初の値でフォームを作る。あとの再取得では作り直さない（入力を消さない）
    const Loaded = (id: string) => {
      const customer = cache.resource(() => id);
      const ready = () => customer.data() !== undefined;
      const Body = (isReady: boolean) => (isReady ? Editor(id, customer.data()!) : '');
      return html`<div>${Body(ready())}</div>`;
    };
    return html`<main>${Header()}${Loaded(tenant())}</main>` as Node;
  });
  await vi.waitFor(() => expect(host.querySelector('input')?.value).toBe('旧'));
  expect(load).toHaveBeenCalledTimes(1); // 見出しとフォームで 1 回
  form.field('name').value.set('新');
  await form.submit();
  await vi.waitFor(() => expect(host.querySelector('h1')!.textContent).toBe('新'));
  tenant.set('b');
  expect(host.textContent).not.toContain('新');
  await vi.waitFor(() => expect(host.querySelector('input')?.value).toBe('別の会社'));
  expect(host.querySelector('h1')!.textContent).toBe('別の会社');
});
