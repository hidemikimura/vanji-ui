// title: 出る位置（placement）
import { Button, Stack, Tooltip, type TooltipPlacement } from '@hidemikimura/vanji-ui';

const PLACEMENTS: TooltipPlacement[] = ['top', 'right', 'bottom', 'left'];

export default () =>
  Stack(
    { direction: 'horizontal', gap: 2, wrap: true, justify: 'center' },
    PLACEMENTS.map(placement => Tooltip({ text: `${placement} に出ます`, placement }, Button({}, placement))),
  );
