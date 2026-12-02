// title: 行の選択（selectable・Shift + クリックで範囲）
import { html, signal } from '@hidemikimura/vanji';
import { Button, Stack, Table, toast, type RowKey, type TableColumn } from '@hidemikimura/vanji-ui';

interface User {
  id: string;
  name: string;
  role: string;
  lastLogin: string;
}

const columns: TableColumn<User>[] = [
  { key: 'name', header: '氏名', rowHeader: true },
  { key: 'role', header: '権限' },
  { key: 'lastLogin', header: '最終ログイン' },
];

export default () => {
  const users = signal<readonly User[]>([
    { id: 'u1', name: '山田 太郎', role: '管理者', lastLogin: '2026-11-30' },
    { id: 'u2', name: '佐藤 花子', role: '編集者', lastLogin: '2026-11-28' },
    { id: 'u3', name: '鈴木 一郎', role: '閲覧者', lastLogin: '2026-09-12' },
    { id: 'u4', name: '高橋 美咲', role: '編集者', lastLogin: '2026-10-01' },
    { id: 'u5', name: '伊藤 健', role: '閲覧者', lastLogin: '2026-11-02' },
  ]);
  const selected = signal<readonly RowKey[]>([]);
  const remove = () => {
    const keys = new Set(selected());
    users.update(list => list.filter(u => !keys.has(u.id)));
    toast.success(`${keys.size} 人を削除しました`);
    selected.set([]);
  };
  return Stack({ gap: 3 }, [
    Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [
      html`<span aria-live="polite">${selected().length} 件を選択中</span>`,
      Button({ size: 'sm', variant: 'danger', disabled: () => selected().length === 0, onClick: remove }, '選んだ行を削除'),
    ]),
    Table({ label: 'ユーザー', columns, rows: users, selectable: true, selected }),
  ]);
};
