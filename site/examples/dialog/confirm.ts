// title: 取り消せない操作の確認（alert）
import { html, signal } from '@hidemikimura/vanji';
import { Button, Dialog, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const open = signal(false);
  const deleting = signal(false);
  const remove = () => {
    deleting.set(true);
    setTimeout(() => {
      deleting.set(false);
      open.set(false);
      toast.success('削除しました');
    }, 800);
  };
  return html`<div>
    ${Button({ variant: 'danger', onClick: () => open.set(true) }, '削除')}
    ${Dialog(
      {
        open,
        alert: true,
        heading: '注文を削除しますか？',
        onCloseRequest: () => !deleting(),
        footer: [Button({ disabled: deleting, onClick: () => open.set(false) }, 'キャンセル'), Button({ variant: 'danger', loading: deleting, onClick: remove }, '削除する')],
      },
      html`<p>この操作は取り消せません。</p>`,
    )}
  </div>`;
};
