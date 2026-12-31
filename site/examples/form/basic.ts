// title: 検証・サーバーの誤り・保存
import { html } from '@hidemikimura/vanji';
import { Alert, Button, Input, Stack, toast } from '@hidemikimura/vanji-ui';
import { createForm, FormField, FormSubmitError } from '@hidemikimura/vanji-ui/form';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
/** モックの API。使われているメールアドレスは断る。 */
const saveUser = async (input: { name: string; email: string }) => {
  await wait(600);
  if (input.email === 'used@example.com') throw new FormSubmitError({ fields: { email: 'このメールアドレスは使われています' }, form: '入力内容を確かめてください' });
  return { ...input, name: input.name.trim() }; // サーバーが整えた値
};

export default () => {
  const form = createForm({
    initial: { name: '山田 太郎', email: 'taro@example.com' },
    validate: (values, issue) => {
      if (!values.name.trim()) issue('name', '名前を入力してください');
      if (!values.email.includes('@')) issue('email', 'メールアドレスの形で入力してください');
    },
    onSubmit: async values => {
      const saved = await saveUser(values);
      toast.success('保存しました');
      return saved; // これが新しい「保存済みの値」になる
    },
  });
  return html`<form novalidate @submit=${form.handleSubmit}>${Stack({}, [
    html`<div role="alert">${form.error() ? Alert({ variant: 'danger' }, form.error()) : null}</div>`,
    FormField({ field: form.field('name'), label: '名前', required: true }, (f, value) => Input({ ...f, value })),
    FormField({ field: form.field('email'), label: 'メールアドレス', hint: 'used@example.com は、サーバーが断ります', required: true }, (f, value) => Input({ ...f, type: 'email', value })),
    Stack({ direction: 'horizontal', gap: 2 }, [
      Button({ type: 'submit', variant: 'primary', loading: form.saving, disabled: () => !form.dirty() }, '保存する'),
      Button({ disabled: () => !form.dirty() || form.saving(), onClick: () => form.reset() }, '変更を取り消す'),
    ]),
  ])}</form>`;
};
