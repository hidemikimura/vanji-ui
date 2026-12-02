// title: 列の間でカードを動かす（cards にシグナルを渡す）
import { html, signal } from '@hidemikimura/vanji';
import { Badge, Kanban, Stack, type KanbanCardData, type KanbanColumn } from '@hidemikimura/vanji-ui';

interface Task extends KanbanCardData {
  assignee: string;
  priority: '高' | '中' | '低';
}

const columns: KanbanColumn[] = [
  { value: 'todo', heading: '未着手' },
  { value: 'doing', heading: '進行中' },
  { value: 'done', heading: '完了' },
];
const PRIORITY_VARIANT = { 高: 'danger', 中: 'warning', 低: 'neutral' } as const;

export default () => {
  const cards = signal<readonly Task[]>([
    { value: 't1', column: 'todo', title: '請求書のテンプレートを直す', assignee: '山田', priority: '中' },
    { value: 't2', column: 'todo', title: '12 月の棚卸しの準備', assignee: '佐藤', priority: '高' },
    { value: 't3', column: 'doing', title: '新しい配送業者の見積もり', assignee: '鈴木', priority: '低' },
    { value: 't4', column: 'done', title: '年末の営業日のお知らせ', assignee: '高橋', priority: '中' },
  ]);
  return Kanban({
    label: '作業ボード',
    columns,
    cards,
    renderCard: card =>
      Stack({ gap: 2 }, [
        html`<strong>${card.title}</strong>`,
        Stack({ direction: 'horizontal', gap: 2, align: 'center' }, [Badge({ size: 'sm', variant: PRIORITY_VARIANT[card.priority] }, `優先度 ${card.priority}`), html`<span>${card.assignee}</span>`]),
      ]),
  });
};
