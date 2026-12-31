// title: ほかの項目に依存する非同期の検証（会社ごとの重複確認）
import { html } from '@hidemikimura/vanji';
import { Alert, Button, Input, Select, Stack, toast } from '@hidemikimura/vanji-ui';
import { createForm, FormField, FormSubmitError } from '@hidemikimura/vanji-ui/form';

const COMPANIES = [
  { value: 'aoba', label: '青葉商事' },
  { value: 'kohoku', label: '港北システム' },
];
/** モックの API。同じメールアドレスでも、会社が違えば登録できる。 */
const REGISTERED = new Set(['kohoku:user@example.com']);
const isTaken = (company: string, email: string, signal?: AbortSignal) =>
  new Promise<boolean>((resolve, reject) => {
    const timer = setTimeout(() => resolve(REGISTERED.has(`${company}:${email}`)), 400);
    signal?.addEventListener('abort', () => (clearTimeout(timer), reject(signal.reason)), { once: true });
  });

export default () => {
  const form = createForm({
    initial: { company: 'aoba', email: 'user@example.com' },
    validate: (values, issue) => {
      if (!values.email.includes('@')) issue('email', 'メールアドレスの形で入力してください');
    },
    checks: {
      email: {
        dependsOn: ['company'], // 会社だけを変えても、確かめ直す
        run: async (email, { dependency, signal }) => ((await isTaken(dependency('company'), email, signal)) ? 'この会社では、すでに登録されています' : ''),
      },
    },
    onSubmit: async values => {
      // 確かめてから保存するまでに、ほかの人が登録することがある。保存のときにも、サーバーが確かめて断る
      if (await isTaken(values.company, values.email)) throw new FormSubmitError({ fields: { email: 'この会社では、すでに登録されています' } });
      toast.success('登録しました');
    },
    showErrors: 'always',
  });
  return html`<form novalidate @submit=${form.handleSubmit}>${Stack({}, [
    html`<div role="alert">${form.error() ? Alert({ variant: 'danger' }, form.error()) : null}</div>`,
    FormField({ field: form.field('company'), label: '会社' }, (f, value) => Select({ ...f, value, options: COMPANIES })),
    FormField({ field: form.field('email'), label: 'メールアドレス', hint: '港北システムには、user@example.com が登録されています' }, (f, value) => Input({ ...f, type: 'email', value })),
    Button({ type: 'submit', variant: 'primary', loading: form.saving }, '登録する'),
  ])}</form>`;
};
