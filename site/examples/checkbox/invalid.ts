// title: 必須の同意（Field と誤り）
import { computed, html, signal } from '@hidemikimura/vanji';
import { Button, Checkbox, Field, Stack, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const agree = signal(false);
  const submitted = signal(false);
  const error = computed(() => (submitted() && !agree() ? '同意すると申し込めます' : ''));
  const submit = (event: Event) => {
    event.preventDefault();
    submitted.set(true);
    if (agree()) toast.success('申し込みました');
  };
  return html`<form novalidate @submit=${submit}>
    ${Stack({ gap: 4 }, [
      Field({ label: '個人情報の取り扱い', required: true, error }, f => Checkbox({ ...f, checked: agree }, '個人情報の取り扱いに同意する')),
      html`<div>${Button({ type: 'submit', variant: 'primary' }, '申し込む')}</div>`,
    ])}
  </form>`;
};
