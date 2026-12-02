// title: 色を自由に決める（CSS 変数）
import { html } from '@hidemikimura/vanji';
import { Badge, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ direction: 'horizontal', gap: 2, wrap: true }, [
    html`<span style="--vj-badge-bg: #e0e7f3; --vj-badge-text: #1b2a4a; --vj-badge-border: #aab8d6">${Badge({ dot: true }, '本社')}</span>`,
    html`<span style="--vj-badge-bg: #f1ecd6; --vj-badge-text: #4a4220; --vj-badge-border: #cdc08a">${Badge({ dot: true }, '倉庫')}</span>`,
    Badge({ dot: true, variant: 'danger' }, '当日キャンセル'),
  ]);
