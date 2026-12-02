// title: リンクにする（hrefTemplate）
import { html, signal } from '@hidemikimura/vanji';
import { Pagination } from '@hidemikimura/vanji-ui';

export default () => {
  const page = signal(3);
  // 見本なので、リンクの移動だけを止めている（ふつうは止めない。マウスを重ねると URL が見える）
  return html`<div @click=${(e: MouseEvent) => e.preventDefault()}>
    ${Pagination({ page, total: 120, hrefTemplate: '?page={page}' })}
  </div>`;
};
