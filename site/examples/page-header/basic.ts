// title: パンくず・見出し・説明・操作
import { Breadcrumb, Button, PageHeader } from '@hidemikimura/vanji-ui';

export default () =>
  PageHeader({
    breadcrumb: Breadcrumb({
      items: [
        { label: 'ホーム', href: '#' },
        { label: '注文', href: '#' },
        { label: '注文 #1024' },
      ],
    }),
    heading: '注文 #1024',
    description: '2026 年 11 月 28 日 14:32 に受け付け・山田 太郎 様',
    actions: [Button({}, '印刷'), Button({ variant: 'primary' }, '発送する')],
  });
