// title: 大きさ（size）
import { Stack, Switch } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 3 }, [
    Switch({ size: 'sm', checked: true }, '小'),
    Switch({ size: 'md', checked: true }, '中（既定）'),
    Switch({ size: 'lg', checked: true }, '大'),
  ]);
