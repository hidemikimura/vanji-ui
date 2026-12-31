import { each, html, onCleanup, signal } from '@hidemikimura/vanji';
import { lockClosed } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { arrowsMove } from './move-icon';
import { insertionIndex, startPointerDrag } from '../../internal/pointer-drag';
import { t } from '../../internal/i18n';
import { cx, isWritable, read, type Content, type MaybeReactive } from '../../internal/props';
import { cardsIn, moveCard, type CardMove, type KanbanCardData } from './board';

export type { CardMove, KanbanCardData } from './board';

export interface KanbanColumn {
  /** 列の値（カードの column と合わせる）。 */
  value: string;
  /** 列の見出し。 */
  heading: string;
}

export interface KanbanProps<C extends KanbanCardData> {
  /** 列の並び（最初の 1 回だけ読む）。 */
  columns: readonly KanbanColumn[];
  /** すべてのカード（列は card.column、並びは配列の順）。書き込めるシグナルを渡すと、動かしたときに書き換わる。 */
  cards: MaybeReactive<readonly C[]>;
  /** カードの中身。 */
  renderCard: (card: C) => Content;
  /** ボードの名前（aria-label）。 */
  label?: string;
  /** 動かせなくする（閲覧だけ）。 */
  readonly?: boolean;
  /** カードを動かす直前。false（か false になる Promise）を返すと動かさない（サーバーが拒否したときなど）。 */
  onMove?: (move: CardMove) => boolean | void | Promise<boolean | void>;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const COLUMN = 'flex w-(--vj-kanban-column-width,18rem) shrink-0 flex-col rounded-lg bg-surface-sunken';
const CARD = 'relative flex items-start gap-2 rounded-md p-3 text-sm ring-1 ring-inset ring-line-card outline-none focus-visible:ring-2 focus-visible:ring-focus';
const CARD_RAISED = 'bg-surface-raised text-fg shadow-[var(--vj-shadow-raised)]';
// 動かせないカードは、浮かせずに沈めて、文字を薄くする
const CARD_LOCKED = 'bg-surface text-fg-muted';
const MOVE_BUTTON = 'inline-flex size-6 shrink-0 items-center justify-center rounded-md text-fg-muted cursor-pointer hover:bg-surface-sunken hover:text-fg outline-none focus-visible:ring-2 focus-visible:ring-focus';
const DROP_HERE = 'block w-full rounded-md border border-dashed border-line-control bg-surface px-3 py-1.5 text-center text-sm font-medium text-fg-accent cursor-pointer hover:bg-surface-accent outline-none focus-visible:ring-2 focus-visible:ring-focus';

/** カンバンボード。カードはドラッグ、移動ボタン（ポインター 1 本）、Alt + 矢印キーで動かせる。 */
export function Kanban<C extends KanbanCardData>(props: KanbanProps<C>) {
  const local = signal<readonly C[]>(read(props.cards));
  const cards = (): readonly C[] => (typeof props.cards === 'function' ? (props.cards as () => readonly C[])() : local());
  const moving = signal<string | undefined>(undefined);
  const dragging = signal<string | undefined>(undefined);
  const dropAt = signal<{ column: string; index: number } | undefined>(undefined);
  const announcement = signal('');
  let root!: HTMLElement;

  const columnHeading = (value: string) => props.columns.find(c => c.value === value)?.heading ?? value;
  const focusCard = (value: string) => queueMicrotask(() => root.querySelector<HTMLElement>(`[data-card="${CSS.escape(value)}"]`)?.focus());

  const apply = async (move: CardMove) => {
    const card = cards().find(c => c.value === move.value);
    if (!card || card.locked || props.readonly) return;
    const result = await props.onMove?.(move);
    if (result === false) {
      announcement.set(t('kanban.rejected', { title: card.title }));
      return;
    }
    const next = moveCard(cards(), move);
    if (isWritable<readonly C[]>(props.cards)) props.cards.set(next);
    else local.set(next);
    const total = cardsIn(next, move.to).length;
    announcement.set(t('kanban.moved', { title: card.title, column: columnHeading(move.to), pos: move.index + 1, total }));
    focusCard(move.value);
  };

  const onCardKeydown = (card: C, event: KeyboardEvent) => {
    if (!event.altKey || !event.key.startsWith('Arrow')) return;
    event.preventDefault();
    if (card.locked || props.readonly) return announcement.set(t('kanban.locked'));
    const columnIndex = props.columns.findIndex(c => c.value === card.column);
    const inColumn = cardsIn(cards(), card.column);
    const index = inColumn.findIndex(c => c.value === card.value);
    if (event.key === 'ArrowUp' && index > 0) void apply({ value: card.value, from: card.column, to: card.column, index: index - 1 });
    else if (event.key === 'ArrowDown' && index < inColumn.length - 1) void apply({ value: card.value, from: card.column, to: card.column, index: index + 1 });
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const target = props.columns[columnIndex + (event.key === 'ArrowLeft' ? -1 : 1)];
      if (!target) return;
      void apply({ value: card.value, from: card.column, to: target.value, index: Math.min(index, cardsIn(cards(), target.value).length) });
    }
  };

  const startMoving = (card: C) => {
    moving.set(card.value);
    announcement.set(t('kanban.moveStart', { title: card.title }));
    queueMicrotask(() => root.querySelector<HTMLElement>('[data-drop-here]')?.focus());
  };
  const cancelMoving = () => {
    const value = moving();
    if (!value) return;
    moving.set(undefined);
    announcement.set(t('kanban.moveCancel'));
    focusCard(value);
  };
  const moveHere = (column: string, index: number) => {
    const value = moving();
    const card = cards().find(c => c.value === value);
    moving.set(undefined);
    if (!card) return;
    // 同じ列で下へ動かすときは、自分が抜けた分だけ位置がずれる
    const own = cardsIn(cards(), column).findIndex(c => c.value === card.value);
    void apply({ value: card.value, from: card.column, to: column, index: own >= 0 && own < index ? index - 1 : index });
  };
  const onDocumentKeydown = (event: KeyboardEvent) => event.key === 'Escape' && moving() && (event.preventDefault(), cancelMoving());
  document.addEventListener('keydown', onDocumentKeydown);
  onCleanup(() => document.removeEventListener('keydown', onDocumentKeydown));

  // ドラッグ（マウス・ペン・タッチの長押し）。位置は、カードの上半分なら前、下半分なら後ろ
  const dropTarget = (x: number, y: number): { column: string; index: number } | undefined => {
    const lists = [...root.querySelectorAll<HTMLElement>('[data-column]')];
    const list = lists.find(el => {
      const rect = el.getBoundingClientRect();
      return x >= rect.left && x <= rect.right;
    });
    if (!list) return undefined;
    const cardsInList = [...list.querySelectorAll<HTMLElement>('[data-card]')].filter(el => el.dataset.card !== dragging());
    return { column: list.dataset.column!, index: insertionIndex(cardsInList, x, y, 'vertical') };
  };
  const startDrag = (card: C, event: PointerEvent) => {
    if (card.locked || props.readonly || moving()) return;
    const source = event.currentTarget as HTMLElement;
    startPointerDrag(event, source, {
      onStart: () => dragging.set(card.value),
      onMove: (x, y) => {
        const at = dropTarget(x, y);
        const current = dropAt();
        if (at?.column !== current?.column || at?.index !== current?.index) dropAt.set(at);
      },
      onDrop: () => {
        const at = dropAt();
        dragging.set(undefined);
        dropAt.set(undefined);
        // 掴んだカードを除いた並びでの位置なので、そのまま移動先の位置になる
        if (at) void apply({ value: card.value, from: card.column, to: at.column, index: at.index });
      },
      onCancel: () => {
        dragging.set(undefined);
        dropAt.set(undefined);
        announcement.set(t('kanban.moveCancel'));
      },
    });
  };
  /** ドラッグ中の挿入位置の線。位置は掴んだカードを除いた並びで数える。 */
  const indicator = (column: string, index: number) => {
    const at = dropAt();
    if (at?.column !== column) return null;
    const others = cardsIn(cards(), column).filter(c => c.value !== dragging());
    const before = index < cardsIn(cards(), column).length ? cardsIn(cards(), column)[index] : undefined;
    const position = before ? others.indexOf(before) : others.length;
    return before?.value !== dragging() && position === at.index ? html`<li class="h-0.5 rounded-full bg-focus" aria-hidden="true"></li>` : null;
  };
  const dropHere = (column: string, index: number) =>
    moving() ? html`<li class="list-none"><button type="button" data-drop-here class=${DROP_HERE} @click=${() => moveHere(column, index)}>${t('kanban.moveHere')}</button></li>` : null;

  /** 動かせないカードの印（読み上げは aria-describedby で伝える）。 */
  const lockIcon = () => {
    const svg = renderIcon(lockClosed, 'size-4 shrink-0 text-fg-muted');
    svg.setAttribute('data-lock', '');
    return svg;
  };
  const describedBy = (card: C) => (card.locked ? `${uidBase}-locked` : props.readonly ? null : `${uidBase}-hint`);

  const cardView = (card: C) => {
    const movable = () => !card.locked && !props.readonly;
    return html`<li
      data-card=${card.value}
      data-locked=${card.locked ? '' : null}
      tabindex="0"
      aria-label=${card.title}
      aria-describedby=${describedBy(card)}
      class=${cx(CARD, card.locked ? CARD_LOCKED : CARD_RAISED, movable() && 'cursor-grab select-none [-webkit-touch-callout:none]', dragging() === card.value && 'opacity-40', moving() === card.value && 'ring-2 ring-focus')}
      @keydown=${(e: KeyboardEvent) => e.target === e.currentTarget && onCardKeydown(card, e)}
      @pointerdown=${(e: PointerEvent) => movable() && startDrag(card, e)}
    ><div class="min-w-0 flex-1">${props.renderCard(card)}</div>${card.locked ? lockIcon() : null}${movable() ? html`<button type="button" class=${MOVE_BUTTON} aria-label=${t('kanban.move')} @click=${() => startMoving(card)}>${arrowsMove()}</button>` : null}</li>`;
  };
  const uidBase = `vj-kanban-${Math.random().toString(36).slice(2, 8)}`;

  return html`<div class=${cx('vj-kanban flex gap-4 overflow-x-auto pb-2', props.class)} role="region" aria-label=${props.label ?? null} ref=${(el: HTMLElement) => (root = el)}>
    ${props.columns.map(column => html`<section class=${cx(COLUMN, dropAt()?.column === column.value && 'ring-2 ring-inset ring-focus')} role="group" aria-label=${t('kanban.columnLabel', { heading: column.heading, count: cardsIn(cards(), column.value).length })}>
      <h3 class="m-0 flex items-center justify-between px-3 pt-3 pb-2 text-sm font-semibold text-fg">${column.heading}<span class="rounded-full bg-surface px-2 text-xs font-medium text-fg-muted">${cardsIn(cards(), column.value).length}</span></h3>
      <ul class="m-0 flex min-h-16 list-none flex-col gap-2 px-2 pb-2" data-column=${column.value}>
        ${each(cardsIn(cards(), column.value), (card, index) => html`${dropHere(column.value, index)}${indicator(column.value, index)}${cardView(card)}`, { key: 'value' })}
        ${dropHere(column.value, cardsIn(cards(), column.value).length)}${indicator(column.value, cardsIn(cards(), column.value).length)}
        ${cardsIn(cards(), column.value).length ? null : html`<li class="px-1 py-4 text-center text-sm text-fg-muted">${t('kanban.empty')}</li>`}
      </ul>
    </section>`)}
    <p id=${`${uidBase}-hint`} class="sr-only">${t('kanban.hint')}</p>
    <p id=${`${uidBase}-locked`} class="sr-only">${t('kanban.locked')}</p>
    <span class="sr-only" role="status" aria-live="polite">${announcement()}</span>
  </div>`;
}
