// title: 読み込み中・行がないとき・固定の見出し
import { signal } from '@hidemikimura/vanji';
import { Button, Stack, Switch, Table, type TableColumn } from '@hidemikimura/vanji-ui';

interface Log {
  id: number;
  at: string;
  user: string;
  action: string;
}

const columns: TableColumn<Log>[] = [
  { key: 'at', header: '日時', width: '11rem' },
  { key: 'user', header: '操作した人', rowHeader: true },
  { key: 'action', header: '操作' },
];
const ACTIONS = ['ログイン', '注文を編集', '顧客を登録', 'CSV を書き出し'];
const logs: Log[] = Array.from({ length: 20 }, (_, i) => ({
  id: i + 1,
  at: `2026-12-01 ${String(9 + Math.floor(i / 4)).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}`,
  user: i % 2 ? '佐藤 花子' : '山田 太郎',
  action: ACTIONS[i % ACTIONS.length]!,
}));

export default () => {
  const loading = signal(false);
  const rows = signal<readonly Log[]>(logs);
  return Stack({ gap: 3 }, [
    Stack({ direction: 'horizontal', gap: 3, align: 'center', wrap: true }, [
      Switch({ checked: loading }, '読み込み中'),
      Button({ size: 'sm', onClick: () => rows.set(rows().length ? [] : logs) }, '行を空にする / 戻す'),
    ]),
    Table({ label: '操作の記録', columns, rows, loading, striped: true, stickyHeader: true, maxHeight: '16rem', empty: '記録はまだありません' }),
  ]);
};
