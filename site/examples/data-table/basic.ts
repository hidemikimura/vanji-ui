// title: 列の表示・順序・幅・固定と、複数の列での並べ替え
import { computed, effect, html, signal } from '@hidemikimura/vanji';
import { Popover, Button, sortRows, Stack, Table, type SortState } from '@hidemikimura/vanji-ui';
import { ColumnSettings, createColumns, SortSettings, type ManagedColumn } from '@hidemikimura/vanji-ui/data-table';

interface Order {
  id: number;
  customer: string;
  amount: number;
  status: string;
  owner: string;
}
const ORDERS: Order[] = Array.from({ length: 8 }, (_, i) => ({ id: 1001 + i, customer: ['青葉商事', '港北システム', 'みなと監査'][i % 3]!, amount: ((i * 7919) % 90) * 1000, status: i % 2 ? '出荷済み' : '準備中', owner: ['佐藤', '鈴木'][i % 2]! }));
const COLUMNS: ManagedColumn<Order>[] = [
  { key: 'id', header: '注文番号', width: '8rem', rowHeader: true, required: true, pinned: 'start', sortable: true },
  { key: 'customer', header: '顧客', width: '12rem', sortable: true },
  { key: 'amount', header: '金額', width: '8rem', align: 'end', sortable: true, cell: row => `¥${row.amount.toLocaleString('ja-JP')}` },
  { key: 'status', header: '状態', width: '8rem', sortable: true },
  { key: 'owner', header: '担当者', width: '8rem', hidden: true },
];
const STORAGE_KEY = 'docs.orders.columns';
const saved = (): unknown => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return undefined; // 壊れていれば、定義のとおりにする
  }
};

export default () => {
  const columns = createColumns(COLUMNS, { initial: saved() });
  effect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(columns.layout())));
  const sorts = signal<readonly SortState[]>([{ key: 'status', direction: 'ascending' }]);
  const rows = computed(() => sortRows(ORDERS, sorts()));
  return html`<div>
    ${Popover({ heading: '表の設定', trigger: Button({ size: 'sm' }, '表の設定') }, Stack({ gap: 6 }, [ColumnSettings({ columns }), SortSettings({ columns: COLUMNS, sorts })]))}
    ${Table({ label: '注文', columns: COLUMNS, columnState: columns, rows, sorts })}
  </div>`;
};
