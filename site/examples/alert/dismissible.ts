// title: 閉じられる通知（dismissible・onDismiss）
import { html, signal, when } from '@hidemikimura/vanji';
import { Alert, Button } from '@hidemikimura/vanji-ui';

export default () => {
  const shown = signal(true);
  return html`<div>
    ${when(
      shown(),
      Alert({ dismissible: true, onDismiss: () => shown.set(false) }, 'お知らせ: メンテナンスは 23:00 から 1 時間の予定です。'),
      Button({ size: 'sm', onClick: () => shown.set(true) }, 'お知らせをもう一度出す'),
    )}
  </div>`;
};
