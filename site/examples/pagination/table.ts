// title: 一覧と組み合わせる（ページを変えたら一覧の先頭へ）
import { computed, html, signal } from '@hidemikimura/vanji';
import { Pagination, Stack, Table } from '@hidemikimura/vanji-ui';

interface Order {
  id: number;
  customer: string;
  total: string;
}
const PAGE_SIZE = 5;
const NAMES = ['山田 太郎', '佐藤 花子', '鈴木 一郎', '高橋 美咲', '田中 健'];
const orders: Order[] = Array.from({ length: 23 }, (_, i) => ({
  id: 1001 + i,
  customer: NAMES[i % NAMES.length]!,
  total: `¥${((i * 3719) % 20000 + 1200).toLocaleString()}`,
}));

export default () => {
  const page = signal(1);
  const rows = computed(() => orders.slice((page() - 1) * PAGE_SIZE, page() * PAGE_SIZE));
  let list!: HTMLElement;
  return Stack({ gap: 4 }, [
    html`<div tabindex="-1" style="outline: none" ref=${(el: HTMLElement) => (list = el)}>
      ${Table({
        label: '注文',
        rows,
        columns: [
          { key: 'id', header: '注文番号', cell: row => `#${row.id}` },
          { key: 'customer', header: '顧客', rowHeader: true },
          { key: 'total', header: '金額', align: 'end' },
        ],
      })}
    </div>`,
    Pagination({
      page,
      total: orders.length,
      pageSize: PAGE_SIZE,
      label: '注文のページ',
      onChange: () => list.focus(),
    }),
  ]);
};
