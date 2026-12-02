// title: ボタン・文字と組み合わせる（label と装飾）
import { html } from '@hidemikimura/vanji';
import { Button, Icon, Stack } from '@hidemikimura/vanji-ui';
import { bell, cog6Tooth, plus, trash } from '@hidemikimura/vanji-ui/icons';

export default () =>
  Stack({ gap: 3 }, [
    Stack({ direction: 'horizontal', gap: 2 }, [
      // 文字があるので、アイコンは装飾（label なし）
      Button({ variant: 'primary', prefix: Icon({ icon: plus, size: 'sm' }) }, '追加'),
      // アイコンだけのボタンは、ボタンの側に label
      Button({ iconOnly: true, label: '削除' }, Icon({ icon: trash })),
      Button({ iconOnly: true, label: '設定' }, Icon({ icon: cog6Tooth })),
    ]),
    Stack({ direction: 'horizontal', gap: 2, align: 'center' }, [Icon({ icon: bell, label: '未読の通知' }), html`<span>3 件</span>`]),
  ]);
