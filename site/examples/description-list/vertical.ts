// title: 常に縦に並べる（layout: 'vertical'）と、シグナルで変わる値
import { computed, signal } from '@hidemikimura/vanji';
import { Badge, Button, Card, DescriptionList, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const shipped = signal(false);
  return Card({}, Stack({ gap: 4 }, [
    DescriptionList({
      layout: 'vertical',
      items: computed(() => [
        { label: '注文番号', value: 'A-1024' },
        { label: '配送先', value: '東京都千代田区丸の内 1-1-1' },
        { label: '状態', value: shipped() ? Badge({ variant: 'success' }, '発送済み') : Badge({ variant: 'warning' }, '準備中') },
      ]),
    }),
    Button({ size: 'sm', onClick: () => shipped.set(!shipped()) }, '状態を切り替える'),
  ]));
};
