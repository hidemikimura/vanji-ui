// title: 閲覧だけ（readonly）
import { html } from '@hidemikimura/vanji';
import { Kanban, type KanbanCardData } from '@hidemikimura/vanji-ui';

const cards: KanbanCardData[] = [
  { value: 'a', column: 'plan', title: 'キャンペーンの企画' },
  { value: 'b', column: 'run', title: '年末セールの告知' },
  { value: 'c', column: 'run', title: 'メールマガジン 12 月号' },
];

export default () =>
  Kanban({
    label: '施策（閲覧のみ）',
    readonly: true,
    columns: [
      { value: 'plan', heading: '計画' },
      { value: 'run', heading: '実施中' },
      { value: 'end', heading: '終了' },
    ],
    cards,
    renderCard: card => html`<span>${card.title}</span>`,
  });
