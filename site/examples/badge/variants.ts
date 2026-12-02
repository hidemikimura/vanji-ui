// title: 種類（variant）
import { Badge, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ direction: 'horizontal', gap: 2, wrap: true }, [
    Badge({}, '下書き'),
    Badge({ variant: 'primary' }, '公開中'),
    Badge({ variant: 'success' }, '完了'),
    Badge({ variant: 'warning' }, '保留'),
    Badge({ variant: 'danger' }, '失敗'),
    Badge({ variant: 'info' }, '情報'),
  ]);
