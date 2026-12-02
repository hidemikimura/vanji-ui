// title: 大きさと色
import { Spinner, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ direction: 'horizontal', gap: 4, align: 'center' }, [
    Spinner({ size: 'sm' }),
    Spinner({}),
    Spinner({ size: 'lg' }),
    Spinner({ size: 'lg', variant: 'primary', label: 'データを取得しています' }),
  ]);
