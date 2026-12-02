// title: モーダルの中から出す
import { html, signal } from '@hidemikimura/vanji';
import { Button, Dialog, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const open = signal(false);
  return html`<div>
    ${Button({ onClick: () => open.set(true) }, 'ダイアログを開く')}
    ${Dialog(
      { open, heading: '通知の置き場', footer: Button({ variant: 'primary', onClick: () => toast.success('ダイアログの中から出しました') }, '通知を出す') },
      html`<p>モーダルの外は操作できなくなるため、通知はダイアログの中へ移して出します。閉じるボタンも押せます。</p>`,
    )}
  </div>`;
};
