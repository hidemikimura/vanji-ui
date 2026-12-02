// title: 並べ替え（sort と sortRows）
import { computed, signal } from '@hidemikimura/vanji';
import { Badge, sortRows, Table, type SortState, type TableColumn } from '@hidemikimura/vanji-ui';

interface Order {
  id: string;
  customer: string;
  status: '発送済み' | '準備中' | 'キャンセル';
  amount: number;
  orderedAt: string;
}

const orders: Order[] = [
  { id: 'A-1024', customer: '山田 太郎', status: '発送済み', amount: 12800, orderedAt: '2026-11-28' },
  { id: 'A-1025', customer: '佐藤 花子', status: '準備中', amount: 4500, orderedAt: '2026-11-29' },
  { id: 'A-1026', customer: '鈴木 一郎', status: 'キャンセル', amount: 32000, orderedAt: '2026-11-30' },
  { id: 'A-1027', customer: '高橋 美咲', status: '準備中', amount: 980, orderedAt: '2026-12-01' },
];

const STATUS_VARIANT = { 発送済み: 'success', 準備中: 'warning', キャンセル: 'neutral' } as const;
const yen = new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' });

const columns: TableColumn<Order>[] = [
  { key: 'id', header: '注文番号', sortable: true, rowHeader: true, width: '8rem' },
  { key: 'customer', header: '顧客', sortable: true },
  { key: 'status', header: '状態', cell: o => Badge({ variant: STATUS_VARIANT[o.status], size: 'sm' }, o.status) },
  { key: 'amount', header: '金額', sortable: true, align: 'end', cell: o => yen.format(o.amount) },
  { key: 'orderedAt', header: '注文日', sortable: true },
];

export default () => {
  const sort = signal<SortState | null>({ key: 'orderedAt', direction: 'descending' });
  const rows = computed(() => sortRows(orders, sort()));
  return Table({ label: '注文', columns, rows, sort });
};
