import { computed, effect, signal, untrack, type ReadSignal, type Signal } from '@hidemikimura/vanji';
import type { SortState } from '../components/table/sort';

export interface TableQueryOptions<S> {
  /** 検索の範囲（テナント・検索条件など）。JSON にできる値を返す。中身が変わると、1 ページ目に戻る。 */
  scope: () => S;
  pageSize: number;
  /** 最初の並び順。 */
  sorts?: readonly SortState[];
}

/** サーバーに送る、一覧の要求。 */
export interface TableRequest<S> {
  scope: S;
  sorts: readonly SortState[];
  /** 1 から。 */
  page: number;
  pageSize: number;
}

export interface TableQuery<S> {
  /** いまの要求。通信（vanji/app の resource など）のキーに、そのまま渡せる。 */
  request: ReadSignal<TableRequest<S>>;
  /** ページ（Pagination の page に渡す）。範囲や並び順が変わると 1 になる。 */
  page: Signal<number>;
  /** 並び順（Table の sorts に渡す）。 */
  sorts: Signal<readonly SortState[]>;
}

/** 範囲が変わるたびに増える番号。A → B → A と戻っても、最初の A とは別の番号になる。 */
const createEpoch = (scopeKey: () => string) => {
  let known: string | undefined;
  let count = 0;
  const epoch = computed(() => {
    const key = scopeKey();
    if (key !== known) count++;
    known = key;
    return count;
  });
  // 値を読む表示が無いあいだの変化も、見落とさない
  effect(() => void epoch());
  return epoch;
};

/** 値を「どの範囲のものか」と一緒に持つシグナル。範囲が変わると、書き戻しを待たずに initial を返す。元の範囲に戻っても、値は戻らない。 */
export function scopedSignal<V>(scopeKey: () => string, initial: V): Signal<V> {
  const epoch = createEpoch(scopeKey);
  const state = signal<{ epoch: number; value: V } | undefined>(undefined);
  const value = computed(() => {
    const held = state();
    return held && held.epoch === epoch() ? held.value : initial;
  });
  const set = (next: V) => state.set({ epoch: untrack(epoch), value: next });
  return Object.assign(() => value(), { peek: () => value.peek(), set, update: (fn: (current: V) => V) => set(fn(value.peek())) });
}

/** サーバー側で検索・並べ替え・ページ分けをする一覧の状態。通信そのものはしない。 */
export function createTableQuery<S>(options: TableQueryOptions<S>): TableQuery<S> {
  const sorts = signal<readonly SortState[]>(options.sorts ?? []);
  const scopeKey = computed(() => JSON.stringify(options.scope()));
  // 中身が同じなら同じものを返す（同じ検索をもう一度送らないため）
  const scope = computed(() => JSON.parse(scopeKey()) as S);
  const listKey = computed(() => `${scopeKey()}|${JSON.stringify(sorts())}`);
  const page = scopedSignal(listKey, 1);
  return { sorts, page, request: computed(() => ({ scope: scope(), sorts: sorts(), page: page(), pageSize: options.pageSize })) };
}
