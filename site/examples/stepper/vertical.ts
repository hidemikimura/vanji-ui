// title: 縦に並べる・小さく・エラーのある段階
import { Stepper } from '@hidemikimura/vanji-ui';

export default () =>
  Stepper({
    label: '商品の登録',
    orientation: 'vertical',
    size: 'sm',
    value: 'stock',
    steps: [
      { value: 'basic', label: '基本の情報', description: '名前・カテゴリー' },
      { value: 'price', label: '価格', description: '税込みの価格が未入力です', error: true },
      { value: 'stock', label: '在庫' },
      { value: 'publish', label: '公開' },
    ],
  });
