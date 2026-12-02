import { html, signal } from '@hidemikimura/vanji';
import { Avatar, Badge, Kanban, PageHeader, type KanbanCardData } from '../../src/index';

type Task = KanbanCardData & { owner: string; points: number };

export function KanbanPage() {
  const cards = signal<readonly Task[]>([
    { value: 't1', column: 'todo', title: '画面の設計', owner: '山田', points: 3 },
    { value: 't2', column: 'todo', title: 'API の実装', owner: '佐藤', points: 5 },
    { value: 't3', column: 'doing', title: '一覧の並べ替え', owner: '鈴木', points: 2 },
    { value: 't4', column: 'doing', title: '監査ログ', owner: '高橋', points: 8, locked: true },
    { value: 't5', column: 'done', title: 'ログイン画面', owner: '田中', points: 3 },
  ]);
  return html`<div class="flex flex-col gap-6">
    ${PageHeader({ heading: 'カンバン', description: 'ドラッグ、カードの移動ボタン、または Alt + 矢印キーで動かせます（「監査ログ」は固定）' })}
    ${Kanban({
      label: 'タスク',
      columns: [{ value: 'todo', heading: '未着手' }, { value: 'doing', heading: '作業中' }, { value: 'done', heading: '完了' }],
      cards,
      renderCard: card => html`<div class="flex flex-col gap-2"><span class="font-medium">${card.title}</span><span class="flex items-center gap-2">${Avatar({ name: card.owner, size: 'sm', decorative: true })}<span class="text-xs text-fg-muted">${card.owner}</span><span class="flex-1"></span>${Badge({ size: 'sm' }, `${card.points} pt`)}</span></div>`,
    })}
  </div>`;
}
