// title: CSS 変数で変える
import { html } from '@hidemikimura/vanji';
import { Field, Input } from '@hidemikimura/vanji-ui';

export default () =>
  html`<div style="--vj-input-radius: 9999px; --vj-input-ring-focus: #0f766e; --vj-input-padding-x: 1rem">
    ${Field({ label: 'キーワード' }, f => Input({ ...f, placeholder: '丸い入力欄' }))}
  </div>`;
