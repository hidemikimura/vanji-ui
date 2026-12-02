// title: 大きさと色
import { html } from '@hidemikimura/vanji';
import { Icon, Stack } from '@hidemikimura/vanji-ui';
import { check, exclamationTriangle } from '@hidemikimura/vanji-ui/icons';

export default () =>
  Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [
    Icon({ icon: check, size: 'sm' }),
    Icon({ icon: check }),
    Icon({ icon: check, size: 'lg' }),
    Icon({ icon: check, size: 'xl' }),
    // 色は周りの文字色（currentColor）に従う
    html`<span style="color: var(--vj-color-text-danger)">${Icon({ icon: exclamationTriangle, size: 'lg', label: '警告' })}</span>`,
  ]);
