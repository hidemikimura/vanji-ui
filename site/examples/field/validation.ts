// title: 必須と誤りの文言（required・error）
import { computed, html, signal } from '@hidemikimura/vanji';
import { Button, Field, Input, Stack, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const code = signal('');
  const submitted = signal(false);
  const problem = computed(() => {
    const value = code().trim();
    if (!value) return '社員番号を入力してください';
    if (!/^\d{6}$/.test(value)) return '社員番号は 6 桁の数字で入力してください';
    return '';
  });
  // 送信を試みるまでは、誤りを出さない（入力の途中で責めない）
  const error = () => (submitted() ? problem() : '');
  const submit = (event: Event) => {
    event.preventDefault();
    submitted.set(true);
    if (!problem()) toast.success(`社員番号 ${code()} を登録しました`);
  };
  return html`<form novalidate @submit=${submit}>
    ${Stack({ gap: 4 }, [
      Field({ label: '社員番号', hint: '6 桁の数字', required: true, error }, f => Input({ ...f, value: code, inputmode: 'numeric', maxlength: 6 })),
      html`<div>${Button({ type: 'submit', variant: 'primary' }, '登録')}</div>`,
    ])}
  </form>`;
};
