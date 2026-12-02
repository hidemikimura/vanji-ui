// title: 大きさ（size）
import { Select, Stack } from '@hidemikimura/vanji-ui';

const options = [
  { value: '10', label: '10 件ずつ' },
  { value: '50', label: '50 件ずつ' },
  { value: '100', label: '100 件ずつ' },
];

export default () =>
  Stack({ gap: 3 }, [
    Select({ size: 'sm', label: '表示件数（小）', options, value: '10' }),
    Select({ size: 'md', label: '表示件数（中）', options, value: '50' }),
    Select({ size: 'lg', label: '表示件数（大）', options, value: '100' }),
  ]);
