import { html, signal } from '@hidemikimura/vanji';
import { Avatar, Badge, Kanban, PageHeader, type KanbanCardData } from '@hidemikimura/vanji-ui';

type Task = KanbanCardData & { owner: string; points: number };

export function kanbanPage() {
  const cards = signal<readonly Task[]>([
    { value: 't1', column: 'todo', title: '画面の設計', owner: '山田', points: 3 },
    { value: 't2', column: 'todo', title: 'API の実装', owner: '佐藤', points: 5 },
    { value: 't3', column: 'doing', title: '一覧の並べ替え', owner: '鈴木', points: 2 },
    { value: 't4', column: 'doing', title: '監査ログ', owner: '高橋', points: 8, locked: true },
    { value: 't5', column: 'done', title: 'ログイン画面', owner: '田中', points: 3 },
  ]);
  return html`<div class="page">
    ${PageHeader({ heading: 'カンバン', description: '持ち上がった面（surface-raised）と影（raised）、列の背景（surface-sunken）' })}
    ${Kanban({
      label: 'タスク',
      columns: [{ value: 'todo', heading: '未着手' }, { value: 'doing', heading: '作業中' }, { value: 'done', heading: '完了' }],
      cards,
      renderCard: card => html`<div style="display: grid; gap: 0.5rem"><strong>${card.title}</strong><span style="display: flex; gap: 0.5rem; align-items: center">${Avatar({ name: card.owner, size: 'sm', decorative: true })}<span class="muted">${card.owner}</span><span style="flex: 1"></span>${Badge({ size: 'sm' }, `${card.points} pt`)}</span></div>`,
    })}
  </div>`;
}
