// 配布物を入れた利用側のアプリで動かすテスト（scripts/check-consumer.ts が写して実行する。このリポジトリの vitest では動かさない）。
// ./snippets/<名前> は、AI 向けの文書の ```ts right name=<名前> を、そのまま取り出したもの。
import { batch, html, mount, signal, type Signal } from '@hidemikimura/vanji';
import { FormField, createForm, type Form } from '@hidemikimura/vanji-ui/form';
import { Input } from '@hidemikimura/vanji-ui';
import { afterEach, expect, test, vi } from 'vitest';

type Row = { id: number; name: string };
type ListSnippet = { rows: Signal<Row[]>; List: () => Node };
const cleanups: (() => void)[] = [];
const show = (view: () => Node) => {
  const host = document.createElement('div');
  document.body.append(host);
  cleanups.push(mount(view, host), () => host.remove());
  return host;
};
afterEach(() => cleanups.splice(0).forEach(run => run()));

test.each(['each-getter', 'each-inline'])('文書の一覧（%s）: 同じキーの行を差し替えると、行を作り直さずに表示が変わる', async name => {
  const { rows, List } = (await import(`./snippets/${name}.ts`)) as ListSnippet;
  const host = show(List);
  const before = host.querySelector('li');
  rows.set([{ id: 1, name: '田中' }, { id: 2, name: '鈴木' }]);
  expect([...host.querySelectorAll('li')].map(li => li.textContent)).toEqual(['田中', '鈴木']);
  expect(host.querySelector('li')).toBe(before);
});

test('文書の誤りの例（each-stale）は、書いてあるとおりに古いまま残る', async () => {
  const { rows, List } = (await import('./snippets/each-stale.ts' as string)) as ListSnippet;
  const host = show(List);
  rows.set([{ id: 1, name: '田中' }]);
  expect(host.textContent).toBe('山田');
});

test('明細行（FormRow）を並べ替え・削除・書き換えしても、表示と入力欄が行に付いて動く', async () => {
  const { form, Lines } = (await import('./snippets/form-rows.ts' as string)) as { form: Form<{ lines: { code: string }[] }>; Lines: () => Node };
  const host = show(Lines);
  const inputs = () => [...host.querySelectorAll('input')];
  const [first, second] = inputs();
  form.list('lines').rows()[1]!.move(-1);
  expect(inputs()).toEqual([second, first]);
  form.list('lines').rows()[0]!.field('code').value.set('X');
  expect(second!.value).toBe('X');
  form.list('lines').rows()[1]!.remove();
  expect(inputs()).toEqual([second]);
});

test('依存する項目だけを変えても確かめ直し、誤りがあるあいだは保存しない', async () => {
  const saved = vi.fn();
  let form!: Form<{ company: string; email: string }>;
  show(() => {
    form = createForm({
      initial: { company: 'A', email: '' },
      checks: { email: { dependsOn: ['company'], delay: 0, run: async (_, { dependency }) => (dependency('company') === 'B' ? '登録されています' : '') } },
      onSubmit: saved,
    });
    return html`<form>${FormField({ field: form.field('email'), label: 'メール' }, (f, value) => Input({ ...f, value }))}</form>` as Node;
  });
  form.field('email').value.set('user@example.com');
  await vi.waitFor(() => expect(form.field('email').validating()).toBe(false));
  form.field('company').value.set('B');
  expect(await form.submit()).toBe('invalid');
  expect(saved).not.toHaveBeenCalled();
  batch(() => form.field('company').value.set('C'));
  expect(await form.submit()).toBe('saved');
});

test('dependsOn を書き忘れると、開発中は警告が出る', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  let form!: Form<{ company: string; email: string }>;
  show(() => {
    form = createForm({ initial: { company: 'A', email: '' }, checks: { email: { delay: 0, run: (_, { values }) => (values.company === 'B' ? '登録されています' : '') } }, onSubmit: () => {} });
    return html`<p>${signal('')()}</p>` as Node;
  });
  form.field('email').value.set('user@example.com');
  await vi.waitFor(() => expect(warn).toHaveBeenCalledWith(expect.stringContaining("dependsOn: ['company']")));
  warn.mockRestore();
});
