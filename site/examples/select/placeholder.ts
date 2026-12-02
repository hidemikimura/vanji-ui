// title: 未選択から始める（placeholder・required）
import { computed, html, signal } from '@hidemikimura/vanji';
import { Button, Field, Select, Stack, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const department = signal('');
  const submitted = signal(false);
  const error = computed(() => (submitted() && !department() ? '部署を選んでください' : ''));
  const submit = (event: Event) => {
    event.preventDefault();
    submitted.set(true);
    if (department()) toast.success('登録しました');
  };
  return html`<form novalidate @submit=${submit}>
    ${Stack({ gap: 4 }, [
      Field({ label: '所属部署', required: true, error }, f =>
        Select({
          ...f,
          value: department,
          placeholder: true,
          options: [
            { value: 'sales', label: '営業部' },
            { value: 'dev', label: '開発部' },
            { value: 'admin', label: '総務部' },
          ],
        }),
      ),
      html`<div>${Button({ type: 'submit', variant: 'primary' }, '登録')}</div>`,
    ])}
  </form>`;
};
