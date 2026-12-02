// title: 中央にそろえる（--vj-breadcrumb-justify）
import { html } from '@hidemikimura/vanji';
import { Breadcrumb } from '@hidemikimura/vanji-ui';

export default () =>
  html`<div style="--vj-breadcrumb-justify: center">
    ${Breadcrumb({ items: [{ label: 'ヘルプ', href: '#' }, { label: '請求', href: '#' }, { label: '支払い方法を変える' }] })}
  </div>`;
