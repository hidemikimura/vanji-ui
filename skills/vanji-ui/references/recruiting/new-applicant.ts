import { html, type Signal } from '@hidemikimura/vanji';
import { inject } from '@hidemikimura/vanji/app';
import { Alert, Button, Dialog, Input, Select, Stack, toast } from '@hidemikimura/vanji-ui';
import { createForm, FormField } from '@hidemikimura/vanji-ui/form';
import { App } from './app-context';
import { toFormError, uniqueEmail, validateContact } from './applicant-form';
import { JOBS } from './data';

const FORM_ID = 'new-applicant';
const BLANK = { name: '', email: '', job: JOBS[0]!.value };

/** 応募者を追加する Dialog。入力が残っていれば、閉じる前に確認する。 */
export const NewApplicant = (tenant: string, open: Signal<boolean>, onCreated: () => void) => {
  const { api, guard } = inject(App);
  const form = createForm({
    initial: BLANK,
    validate: validateContact,
    checks: { email: uniqueEmail(api, tenant) },
    onSubmit: async (input, { signal }) => {
      const created = await api.create(tenant, input).catch(toFormError);
      if (signal.aborted) return; // 取り消したあと（別のテナントに移ったなど）は、何も出さない
      toast.success(`${created.name} さんを追加しました`);
      onCreated(); // 「保存して移動」でも通るように、ここで知らせる
    },
  });
  const leave = guard.register(form, { name: '応募者の追加' });
  const close = () => {
    open.set(false);
    form.reset(BLANK); // 保存した値ではなく、空の欄に戻す
  };
  const submit = async (event: Event) => {
    if ((await form.handleSubmit(event)) === 'saved') close();
  };
  return Dialog(
    {
      open,
      heading: '応募者を追加',
      onCloseRequest: () => !form.saving() && leave.tryClose(close),
      footer: [Button({ disabled: form.saving, onClick: () => leave.tryClose(close) }, 'キャンセル'), html`<span>${Button({ variant: 'primary', loading: form.saving, onClick: () => (document.getElementById(FORM_ID) as HTMLFormElement).requestSubmit() }, '追加する')}</span>`],
    },
    html`<form id=${FORM_ID} novalidate @submit=${submit}>${Stack({}, [
      html`<div role="alert">${form.error() ? Alert({ variant: 'danger' }, form.error()) : null}</div>`,
      FormField({ field: form.field('name'), label: '名前', required: true }, (f, value) => Input({ ...f, value })),
      FormField({ field: form.field('job'), label: '応募した求人' }, (f, value) => Select({ ...f, value, options: JOBS })),
      FormField({ field: form.field('email'), label: 'メールアドレス', required: true }, (f, value) => Input({ ...f, type: 'email', value })),
    ])}</form>`,
  );
};
