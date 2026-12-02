// title: 状態に合わせて変える（シグナル）
import { signal } from '@hidemikimura/vanji';
import { Badge, Button, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const published = signal(false);
  return Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [
    Badge({ variant: () => (published() ? 'success' : 'neutral'), dot: true }, () => (published() ? '公開中' : '下書き')),
    Button({ size: 'sm', onClick: () => published.update(v => !v) }, () => (published() ? '非公開にする' : '公開する')),
  ]);
};
