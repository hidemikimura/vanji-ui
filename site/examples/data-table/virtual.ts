// title: 10,000 行の仮想スクロールと、固定した列・幅の変更・複数の列での並べ替え
import { computed, html, signal } from '@hidemikimura/vanji';
import { sortRows, Table, type RowKey, type SortState } from '@hidemikimura/vanji-ui';
import { createColumns, type ManagedColumn } from '@hidemikimura/vanji-ui/data-table';

interface Log {
  id: number;
  level: string;
  message: string;
  user: string;
  ms: number;
}
const LOGS: Log[] = Array.from({ length: 10_000 }, (_, i) => ({ id: i + 1, level: ['情報', '警告', '誤り'][i % 3]!, message: `処理 ${i + 1} が終わりました`, user: `user${i % 50}`, ms: (i * 7919) % 5000 }));
const COLUMNS: ManagedColumn<Log>[] = [
  { key: 'id', header: '番号', width: '6rem', rowHeader: true, required: true, pinned: 'start', sortable: true },
  { key: 'level', header: '種類', width: '6rem', sortable: true },
  { key: 'message', header: '内容', width: '24rem' },
  { key: 'user', header: '利用者', width: '12rem', sortable: true },
  { key: 'ms', header: '時間（ms）', width: '8rem', align: 'end', sortable: true, pinned: 'end' },
];

export default () => {
  const columns = createColumns(COLUMNS);
  const sorts = signal<readonly SortState[]>([]);
  const selected = signal<readonly RowKey[]>([]);
  const rows = computed(() => sortRows(LOGS, sorts()));
  return html`<div>
    <p role="status">${selected().length} 件を選択中</p>
    ${Table({ label: 'ログ', columns: COLUMNS, columnState: columns, rows, sorts, selectable: true, selected, rowHeight: 41, maxHeight: '22rem' })}
  </div>`;
};
