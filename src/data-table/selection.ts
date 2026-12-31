import { computed, untrack, type ReadSignal } from '@hidemikimura/vanji';
import type { RowKey } from '../components/table/table';
import { scopedSignal } from './query';

/**
 * 選択の中身（JSON にできる）。サーバーへそのまま送る。
 * some: 選んだ行の id。all: 検索条件に一致する全件から except を除いたもの（id は持たない）。
 */
export type SelectionValue<Q> = { mode: 'some'; keys: readonly RowKey[] } | { mode: 'all'; query: Q; except: readonly RowKey[] };

/**
 * 一括操作の要求。サーバーは、この件数や id を信用せず、query をテナントと権限の範囲で検索し直して対象を決める。
 * expectedCount は、画面に出した件数と違っていないかを確かめるためのもの。
 */
export interface SelectionRequest<Q> {
  selection: SelectionValue<Q>;
  expectedCount: number;
}

export interface SelectionOptions<Q> {
  /** 選択の持ち主（テナントの id など）。変わると、選択は必ず消える。 */
  owner: () => string;
  /** 検索条件（JSON にできる値。並び順とページは含めない）。相対的な日付は、resolveFilter で決まった日付にしておく。 */
  query: () => Q;
  /** 検索条件が変わっても、1 件ずつ選んだ行を残す（既定は消す）。「全件」の選択は、条件が変われば必ず消える。 */
  keepAcrossQueries?: boolean;
}

export interface Selection<Q> {
  value: ReadSignal<SelectionValue<Q>>;
  isAll: ReadSignal<boolean>;
  /** 1 件も選んでいないか。 */
  isEmpty: (total: number) => boolean;
  /** 選んでいる件数。total は、いまの検索条件に一致する件数。 */
  count: (total: number) => number;
  has: (key: RowKey) => boolean;
  /** いまのページの行のキーを渡すと、Table に広げる props を返す。`Table({ …, selectable: true, ...selection.bind(() => rows().map(r => r.id)) })` */
  bind: (pageKeys: () => readonly RowKey[]) => { selected: () => readonly RowKey[]; onSelectionChange: (keys: readonly RowKey[]) => void };
  /** 検索条件に一致する全件を選ぶ。 */
  selectAll: () => void;
  clear: () => void;
  /** サーバーへ送る形にする。 */
  request: (total: number) => SelectionRequest<Q>;
}

interface State {
  mode: 'some' | 'all';
  keys: ReadonlySet<RowKey>;
}

const NONE: State = { mode: 'some', keys: new Set() };

/** ページをまたぐ選択。「1 件ずつ」と「検索条件に一致する全件（除外つき）」を分けて持つ。 */
export function createSelection<Q>(options: SelectionOptions<Q>): Selection<Q> {
  const owner = computed(options.owner);
  const queryKey = computed(() => JSON.stringify([options.owner(), options.query()]));
  const some = scopedSignal<ReadonlySet<RowKey>>(options.keepAcrossQueries ? owner : queryKey, NONE.keys);
  const all = scopedSignal<ReadonlySet<RowKey> | undefined>(queryKey, undefined);

  const state = computed<State>(() => {
    const except = all();
    return except ? { mode: 'all', keys: except } : { mode: 'some', keys: some() };
  });
  const isAll = computed(() => state().mode === 'all');
  const has = (key: RowKey) => state().keys.has(key) !== isAll();
  const count = (total: number) => (isAll() ? Math.max(0, total - state().keys.size) : state().keys.size);
  const value = computed<SelectionValue<Q>>(() => {
    const keys = [...state().keys];
    return isAll() ? { mode: 'all', query: options.query(), except: keys } : { mode: 'some', keys };
  });
  const change = (pageKeys: readonly RowKey[], selected: ReadonlySet<RowKey>) => {
    const target = isAll() ? all : some;
    // some は選んだ行、all は外した行を持つ。ほかのページの分は変えない
    const kept = [...state().keys].filter(key => !pageKeys.includes(key));
    target.set(new Set([...kept, ...pageKeys.filter(key => selected.has(key) !== isAll())]));
  };

  return {
    value,
    isAll,
    isEmpty: total => count(total) === 0,
    count,
    has,
    bind: pageKeys => ({
      selected: () => pageKeys().filter(has),
      onSelectionChange: keys => untrack(() => change(pageKeys(), new Set(keys))),
    }),
    selectAll: () => {
      some.set(NONE.keys);
      all.set(new Set());
    },
    clear: () => {
      all.set(undefined);
      some.set(NONE.keys);
    },
    request: total => ({ selection: value(), expectedCount: count(total) }),
  };
}
