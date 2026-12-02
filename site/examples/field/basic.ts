// title: ラベルと補足（label・hint）
import { signal } from '@hidemikimura/vanji';
import { Field, Input, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const name = signal('');
  const email = signal('');
  return Stack({ gap: 4 }, [
    Field({ label: '氏名' }, f => Input({ ...f, value: name, autocomplete: 'name' })),
    Field({ label: 'メールアドレス', hint: '請求書の送り先になります' }, f => Input({ ...f, type: 'email', value: email, autocomplete: 'email' })),
  ]);
};
