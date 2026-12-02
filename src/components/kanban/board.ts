export interface KanbanCardData {
  /** カードを区別する値。 */
  value: string;
  /** カードがある列の value。 */
  column: string;
  /** 読み上げ・通知に使う名前。 */
  title: string;
  /** 動かせないカード。 */
  locked?: boolean;
}

export interface CardMove {
  /** 動かすカードの value。 */
  value: string;
  /** 元の列の value。 */
  from: string;
  /** 移動先の列の value。 */
  to: string;
  /** 移動先の列の中の位置（0 から）。 */
  index: number;
}

/** 列ごとのカードの並び（cards の順）。 */
export const cardsIn = <C extends KanbanCardData>(cards: readonly C[], column: string): C[] => cards.filter(card => card.column === column);

/** カードを動かした新しい配列を返す（元の配列は変えない）。index は移動先の列の中の位置。 */
export function moveCard<C extends KanbanCardData>(cards: readonly C[], move: CardMove): C[] {
  const card = cards.find(c => c.value === move.value);
  if (!card) return [...cards];
  const rest = cards.filter(c => c.value !== move.value);
  const moved = { ...card, column: move.to };
  const target = cardsIn(rest, move.to);
  const before = target[move.index];
  if (before) {
    const at = rest.indexOf(before);
    return [...rest.slice(0, at), moved, ...rest.slice(at)];
  }
  const last = target.at(-1);
  if (!last) return [...rest, moved];
  const at = rest.indexOf(last) + 1;
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}
