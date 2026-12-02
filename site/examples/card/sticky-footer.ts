// title: スクロールしてもフッターを残す（stickyFooter）
import { html } from '@hidemikimura/vanji';
import { Button, Card, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  html`<div style="height: 280px; overflow: auto">
    ${Card(
      {
        stickyFooter: true,
        header: html`<h3 style="margin: 0; font-size: 1rem">プランの編集</h3>`,
        footer: Stack({ direction: 'horizontal', gap: 2, justify: 'end' }, [Button({}, 'キャンセル'), Button({ variant: 'primary' }, '保存')]),
      },
      html`<p style="margin: 0; height: 520px">長いフォームの本文。スクロールしても、保存・キャンセルのボタンは下に見えたままです。</p>`,
    )}
  </div>`;
