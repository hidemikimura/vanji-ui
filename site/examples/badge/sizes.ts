// title: 大きさ・dot・prefix
import { Badge, Icon, Stack } from '@hidemikimura/vanji-ui';
import { clock } from '@hidemikimura/vanji-ui/icons';

export default () =>
  Stack({ direction: 'horizontal', gap: 2, wrap: true, align: 'center' }, [
    Badge({ size: 'sm', variant: 'success' }, '小'),
    Badge({ variant: 'success' }, '中（既定）'),
    Badge({ variant: 'danger', dot: true }, '停止中'),
    Badge({ variant: 'warning', prefix: Icon({ icon: clock, size: 'sm' }) }, '期限まで 3 日'),
  ]);
