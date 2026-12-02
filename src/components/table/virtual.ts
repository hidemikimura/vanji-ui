/** 見えている行の前後に、余分に描いておく行の数（速くスクロールしても空白が見えないように）。 */
export const OVERSCAN = 6;
/** 表の高さがまだ測れないとき（描く前・jsdom）に使う高さ（24rem）。 */
export const FALLBACK_VIEWPORT_PX = 384;

export interface RowWindow {
  /** 描く最初の行（含む）。 */
  start: number;
  /** 描く最後の行の次（含まない）。 */
  end: number;
}

/** スクロール位置と表の高さから、描く行の範囲を決める（行の高さはすべて同じ）。 */
export function visibleRange(count: number, rowHeight: number, scrollTop: number, viewport: number, overscan = OVERSCAN): RowWindow {
  if (count <= 0 || rowHeight <= 0) return { start: 0, end: 0 };
  const height = viewport > 0 ? viewport : FALLBACK_VIEWPORT_PX;
  const first = Math.floor(Math.max(0, scrollTop) / rowHeight);
  const last = Math.ceil((Math.max(0, scrollTop) + height) / rowHeight);
  const start = Math.min(Math.max(0, first - overscan), Math.max(0, count - 1));
  return { start, end: Math.min(count, Math.max(start + 1, last + overscan)) };
}

/** Shift を押しながら選んだときの範囲（a と b の間のキー。並びは rows の順）。 */
export function rangeBetween<K>(keys: readonly K[], a: K, b: K): K[] {
  const i = keys.indexOf(a);
  const j = keys.indexOf(b);
  if (i < 0 || j < 0) return [b];
  return keys.slice(Math.min(i, j), Math.max(i, j) + 1);
}

export type WindowItem<T> = { kind: 'row'; key: string; row: T; index: number } | { kind: 'gap'; key: string; height: number };

/**
 * 描くもの（行と、描かない行の分の空き）の並び。focused（フォーカスのある行）が範囲の外なら、その行も元の位置に描く
 * （行を消すとフォーカスが外れるため）。
 */
export function windowItems<T>(
  rows: readonly T[],
  range: RowWindow,
  rowHeight: number,
  focused: number | undefined,
  rowItem: (row: T, index: number) => WindowItem<T>,
): WindowItem<T>[] {
  const gap = (key: string, count: number): WindowItem<T>[] => (count > 0 ? [{ kind: 'gap', key, height: count * rowHeight }] : []);
  const slice = (from: number, to: number) => rows.slice(from, to).map((row, i) => rowItem(row, from + i));
  const pinned = focused !== undefined && focused >= 0 && focused < rows.length && (focused < range.start || focused >= range.end) ? focused : undefined;
  if (pinned === undefined) return [...gap('top', range.start), ...slice(range.start, range.end), ...gap('bottom', rows.length - range.end)];
  if (pinned < range.start) {
    return [...gap('top', pinned), rowItem(rows[pinned], pinned), ...gap('middle', range.start - pinned - 1), ...slice(range.start, range.end), ...gap('bottom', rows.length - range.end)];
  }
  return [...gap('top', range.start), ...slice(range.start, range.end), ...gap('middle', pinned - range.end), rowItem(rows[pinned], pinned), ...gap('bottom', rows.length - pinned - 1)];
}
