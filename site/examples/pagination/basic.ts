// title: 基本（件数の表示つき）
import { html, signal } from '@hidemikimura/vanji';
import { Pagination, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const page = signal(1);
  const small = signal(7);
  return Stack({ gap: 4 }, [
    html`<p>${page()} ページ目を表示しています。</p>`,
    Pagination({ page, total: 243, pageSize: 20 }),
    Pagination({ page: small, totalPages: 13, size: 'sm', label: 'ページネーション（小）' }),
  ]);
};
