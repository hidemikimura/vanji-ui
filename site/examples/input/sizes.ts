// title: 大きさ（size）
import { Input, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 3 }, [
    Input({ size: 'sm', label: '小', placeholder: '小（32px）' }),
    Input({ size: 'md', label: '中', placeholder: '中（36px・既定）' }),
    Input({ size: 'lg', label: '大', placeholder: '大（40px）' }),
  ]);
