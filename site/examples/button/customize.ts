// title: CSS 変数で変える
import { html } from '@hidemikimura/vanji';
import { Button, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  html`<div style="--vj-button-radius: 9999px; --vj-button-primary-bg: #0f766e; --vj-button-primary-bg-hover: #115e59">
    ${Stack({ direction: 'horizontal', gap: 2 }, [Button({ variant: 'primary' }, '丸い緑のボタン'), Button({}, '丸いボタン')])}
  </div>`;
