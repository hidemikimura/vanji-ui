// title: 通信中の操作を止める（loading と disabled）
import { computed, signal } from '@hidemikimura/vanji';
import { Button, Stack, Table, sortRows, toast, type RowKey, type SortState, type TableColumn } from '@hidemikimura/vanji-ui';

interface Invoice {
  id: number;
  customer: string;
  sent: string;
}

const SEND_TIME = 1200;

export default () => {
  const invoices = signal<readonly Invoice[]>(['青葉商事', '港北システム', '北斗物流'].map((customer, i) => ({ id: i + 1, customer, sent: '未送信' })));
  const sort = signal<SortState | null>(null);
  const selected = signal<readonly RowKey[]>([]);
  const busy = signal(false);

  const send = async (ids: readonly RowKey[]) => {
    if (busy() || !ids.length) return; // 見た目とは別に、処理の側でも二重送信を止める
    busy.set(true);
    try {
      await new Promise(resolve => setTimeout(resolve, SEND_TIME));
      invoices.update(list => list.map(v => (ids.includes(v.id) ? { ...v, sent: '送信済み' } : v)));
      selected.set([]);
      toast.success(`${ids.length} 件を送信しました`);
    } finally {
      busy.set(false);
    }
  };
  const columns: TableColumn<Invoice>[] = [
    { key: 'customer', header: '顧客', sortable: true, rowHeader: true },
    { key: 'sent', header: '状態' },
    // セルのボタンは表の disabled では止まらないので、同じ busy を渡す
    { key: 'actions', header: '操作', cell: v => Button({ size: 'sm', disabled: busy, onClick: () => send([v.id]) }, '送信') },
  ];
  return Stack({ gap: 3 }, [
    Button({ variant: 'primary', loading: busy, disabled: () => !selected().length && !busy(), onClick: () => send(selected()) }, '選んだ請求書を送信'),
    Table({ label: '請求書', columns, rows: computed(() => sortRows(invoices(), sort())), sort, selectable: true, selected, loading: busy, disabled: busy }),
  ]);
};
