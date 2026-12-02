// title: 閉じられる通知（dismissible・open）
import { html, signal } from '@hidemikimura/vanji';
import { Alert, Button, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const open = signal(true);
  return Stack({ gap: 3 }, [
    Alert({ open, dismissible: true }, 'お知らせ: メンテナンスは 23:00 から 1 時間の予定です。'),
    html`<div>${Button({ size: 'sm', disabled: () => open(), onClick: () => open.set(true) }, 'お知らせをもう一度出す')}</div>`,
  ]);
};
