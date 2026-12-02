// title: まだ何もない一覧（最初の 1 件を作る操作つき）
import { Button, Card, EmptyState, Icon } from '@hidemikimura/vanji-ui';
import { arrowUpTray, inbox, plus } from '@hidemikimura/vanji-ui/icons';

export default () =>
  Card(
    {},
    EmptyState({
      heading: '注文はまだありません',
      description: '注文を受け付けると、ここに一覧で表示されます。',
      icon: Icon({ icon: inbox, size: 'lg' }),
      actions: [
        Button({ variant: 'primary', prefix: Icon({ icon: plus, size: 'sm' }) }, '注文を登録'),
        Button({ prefix: Icon({ icon: arrowUpTray, size: 'sm' }) }, 'CSV から取り込む'),
      ],
    }),
  );
