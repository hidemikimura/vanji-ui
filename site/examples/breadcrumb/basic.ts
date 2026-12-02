// title: 階層を示す（最後の項目が現在のページ）
import { Breadcrumb } from '@hidemikimura/vanji-ui';

export default () =>
  Breadcrumb({
    items: [
      { label: 'ホーム', href: '#' },
      { label: '顧客', href: '#' },
      { label: '山田 太郎', href: '#' },
      { label: '注文の履歴' },
    ],
  });
