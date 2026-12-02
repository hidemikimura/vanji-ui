// title: 動かす前に確かめる（onMove で false を返すと動かさない）
import { html, signal } from '@hidemikimura/vanji';
import { Kanban, toast, type CardMove, type KanbanCardData, type KanbanColumn } from '@hidemikimura/vanji-ui';

const columns: KanbanColumn[] = [
  { value: 'new', heading: '受付' },
  { value: 'review', heading: '確認中' },
  { value: 'approved', heading: '承認済み' },
];

// サーバーへの保存の代わり。「確認中」を飛ばして承認しようとすると断る
const save = (move: CardMove) =>
  new Promise<boolean>(resolve => setTimeout(() => resolve(!(move.from === 'new' && move.to === 'approved')), 300));

export default () => {
  const cards = signal<readonly KanbanCardData[]>([
    { value: 'r1', column: 'new', title: '経費精算 #301' },
    { value: 'r2', column: 'new', title: '経費精算 #302' },
    { value: 'r3', column: 'review', title: '出張申請 #88' },
    { value: 'r4', column: 'approved', title: '備品購入 #12', locked: true },
  ]);
  const onMove = async (move: CardMove) => {
    const ok = await save(move);
    if (!ok) toast.danger('「受付」から「承認済み」へは、直接動かせません');
    return ok;
  };
  return Kanban({
    label: '申請',
    columns,
    cards,
    onMove,
    renderCard: card => html`<span>${card.title}${card.locked ? '（締め済み・動かせません）' : ''}</span>`,
  });
};
