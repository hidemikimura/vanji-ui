export type SortDirection = 'ascending' | 'descending';

export interface SortState {
  key: string;
  direction: SortDirection;
}

/** 見出しを押したときの次の並び順（同じ列なら昇順 ⇄ 降順、別の列なら昇順から）。 */
export const nextSort = (current: SortState | null | undefined, key: string): SortState =>
  current?.key === key && current.direction === 'ascending' ? { key, direction: 'descending' } : { key, direction: 'ascending' };

/** 複数の列で並べ替えるときの上限（既定）。 */
const MAX_SORTS = 3;

/**
 * 見出しを押したときの次の並び順（複数の列）。additive（Shift を押している）なら、ほかの列を残して足す。
 * 足した列をもう一度 Shift + 押すと、昇順 → 降順 → 外す。先頭の列が優先。
 */
export const nextSorts = (current: readonly SortState[], key: string, additive: boolean, max = MAX_SORTS): readonly SortState[] => {
  const old = current.find(sort => sort.key === key);
  if (!additive) return [nextSort(current.length === 1 ? old : null, key)];
  if (!old) return current.length >= max ? current : [...current, nextSort(null, key)];
  return old.direction === 'ascending' ? current.map(sort => (sort === old ? nextSort(old, key) : sort)) : current.filter(sort => sort !== old);
};

const collator = new Intl.Collator('ja', { numeric: true, sensitivity: 'base' });

const compare = (a: unknown, b: unknown): number => {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return collator.compare(String(a), String(b));
};

/**
 * 行を並べ替えた新しい配列を返す（元の配列は変えない）。空の値は常に最後。
 * 並び順の配列を渡すと、先頭の列から順に比べる。
 * `const sorted = computed(() => sortRows(rows(), sort()))`
 */
export function sortRows<T>(rows: readonly T[], sort: SortState | readonly SortState[] | null | undefined, value: (row: T, key: string) => unknown = (row, key) => (row as Record<string, unknown>)[key]): T[] {
  const sorts = !sort ? [] : 'key' in sort ? [sort] : sort;
  const compareBy = ({ key, direction }: SortState, a: T, b: T): number => {
    const va = value(a, key);
    const vb = value(b, key);
    return va == null || vb == null || direction === 'ascending' ? compare(va, vb) : -compare(va, vb);
  };
  return sorts.length ? [...rows].sort((a, b) => sorts.reduce((result, by) => result || compareBy(by, a, b), 0)) : [...rows];
}
