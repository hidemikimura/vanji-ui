// title: サーバーが返した誤りを出す
import { html, signal } from '@hidemikimura/vanji';
import { Button, Field, Input, Stack, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const email = signal('sato@example.com');
  const serverError = signal('');
  const saving = signal(false);
  const save = () => {
    saving.set(true);
    // サーバーへの問い合わせの代わり
    setTimeout(() => {
      saving.set(false);
      if (email().trim() === 'sato@example.com') serverError.set('このメールアドレスは、ほかのアカウントで使われています');
      else toast.success('保存しました');
    }, 600);
  };
  return Stack({ gap: 4 }, [
    Field({ label: 'メールアドレス', hint: '「保存」を押すと、使われているアドレスとして断られます', error: serverError }, f =>
      // 入力し直したら、サーバーの誤りを消す
      Input({ ...f, type: 'email', value: email, onInput: () => serverError.set('') }),
    ),
    html`<div>${Button({ variant: 'primary', loading: saving, onClick: save }, '保存')}</div>`,
  ]);
};
