// title: 開いて、入力して、閉じる
import { html, signal } from '@hidemikimura/vanji';
import { Button, Dialog, Field, Input, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const open = signal(false);
  const name = signal('');
  const save = () => {
    open.set(false);
    toast.success(`「${name()}」を保存しました`);
  };
  return html`<div>
    ${Button({ onClick: () => open.set(true) }, '名前を変える')}
    ${Dialog(
      {
        open,
        heading: '名前を変える',
        footer: [Button({ onClick: () => open.set(false) }, 'キャンセル'), Button({ variant: 'primary', onClick: save }, '保存')],
      },
      Field({ label: '名前' }, f => Input({ ...f, value: name })),
    )}
  </div>`;
};
