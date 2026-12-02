// title: 10,000 行を仮想スクロールで出す（rowHeight）
import { computed, signal } from '@hidemikimura/vanji';
import { sortRows, Table, type SortState, type TableColumn } from '@hidemikimura/vanji-ui';

interface Order {
  id: number;
  code: string;
  customer: string;
  amount: number;
}

const ROW_COUNT = 10_000;
const NAMES = ['山田 太郎', '佐藤 花子', '鈴木 一郎', '高橋 美咲', '伊藤 健', '渡辺 さくら', '中村 翔'];
const orders: Order[] = Array.from({ length: ROW_COUNT }, (_, i) => ({
  id: i + 1,
  code: `A-${String(i + 1).padStart(5, '0')}`,
  customer: NAMES[i % NAMES.length]!,
  amount: ((i * 7919) % 50_000) + 500,
}));

const columns: TableColumn<Order>[] = [
  { key: 'code', header: '注文番号', sortable: true, rowHeader: true, width: '9rem' },
  { key: 'customer', header: '顧客', sortable: true },
  { key: 'amount', header: '金額', sortable: true, align: 'end', width: '9rem', cell: o => `¥${o.amount.toLocaleString('ja-JP')}` },
];

export default () => {
  const sort = signal<SortState | null>(null);
  const rows = computed(() => sortRows(orders, sort()));
  return Table({ label: '注文（10,000 件）', columns, rows, sort, selectable: true, rowHeight: 40, maxHeight: '20rem' });
};
