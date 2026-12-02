// title: 大きさ（size）
import { Button, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ direction: 'horizontal', gap: 2, align: 'center' }, [
    Button({ size: 'sm' }, '小（32px）'),
    Button({ size: 'md' }, '中（36px・既定）'),
    Button({ size: 'lg' }, '大（40px）'),
  ]);
