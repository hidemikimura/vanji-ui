// title: ヘッダーとフッター
import { html } from '@hidemikimura/vanji';
import { Badge, Button, Card, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Card(
    {
      header: Stack({ direction: 'horizontal', justify: 'between', align: 'center' }, [
        html`<h3 style="margin: 0; font-size: 1rem">プロフィール</h3>`,
        Badge({ variant: 'success' }, '有効'),
      ]),
      footer: Stack({ direction: 'horizontal', gap: 2, justify: 'end' }, [Button({}, 'キャンセル'), Button({ variant: 'primary' }, '保存')]),
    },
    html`<p style="margin: 0">最終ログイン: 2026-09-29 10:24</p>`,
  );
