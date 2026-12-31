// title: 入力を下書きに残し、開き直したときに復元する
import { html, signal } from '@hidemikimura/vanji';
import { Button, Input, Stack, Textarea, toast } from '@hidemikimura/vanji-ui';
import { browserDrafts, createDraft, DraftBar } from '@hidemikimura/vanji-ui/draft';
import { createForm, FormField } from '@hidemikimura/vanji-ui/form';

// アプリに 1 つ。サインアウトのときに drafts.clear({ tenant, user }) を呼ぶ
const drafts = browserDrafts();
const LABELS = { name: '取引先名', note: '備考' };

export default () => {
  const saved = signal({ name: '青葉商事', note: '' });
  const opened = signal(true);

  const Editor = (tenant: string, user: string) => {
    const form = createForm({
      initial: saved.peek(),
      onSubmit: async values => {
        saved.set(values);
        toast.success('保存しました');
      },
    });
    const draft = createDraft(form, { store: drafts, scope: { tenant, user, form: 'customer', record: '1' }, fields: ['name', 'note'], version: 1 });
    return html`<form novalidate @submit=${form.handleSubmit}>${Stack({}, [
      DraftBar({ draft, labels: LABELS }),
      FormField({ field: form.field('name'), label: LABELS.name }, (f, value) => Input({ ...f, value })),
      FormField({ field: form.field('note'), label: LABELS.note }, (f, value) => Textarea({ ...f, value })),
      Stack({ direction: 'horizontal', gap: 2 }, [
        Button({ type: 'submit', variant: 'primary', loading: form.saving, disabled: () => !form.dirty() }, '保存する'),
        Button({ disabled: () => !form.dirty(), onClick: () => form.reset() }, '変更を取り消す'),
      ]),
    ])}</form>`;
  };

  return html`<div>${Stack({}, [
    html`<div>${Button({ size: 'sm', onClick: () => opened.update(v => !v) }, () => (opened() ? '編集を閉じる（下書きは残る）' : '開き直す'))}</div>`,
    html`<div>${opened() ? Editor('demo', 'u1') : ''}</div>`,
  ])}</div>`;
};
