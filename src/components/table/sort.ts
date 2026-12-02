export type SortDirection = 'ascending' | 'descending';

export interface SortState {
  key: string;
  direction: SortDirection;
}

/** 見出しを押したときの次の並び順（同じ列なら昇順 ⇄ 降順、別の列なら昇順から）。 */
export const nextSort = (current: SortState | null | undefined, key: string): SortState =>
  current?.key === key && current.direction === 'ascending' ? { key, direction: 'descending' } : { key, direction: 'ascending' };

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
 * `const sorted = computed(() => sortRows(rows(), sort()))`
 */
export function sortRows<T>(rows: readonly T[], sort: SortState | null | undefined, value: (row: T, key: string) => unknown = (row, key) => (row as Record<string, unknown>)[key]): T[] {
  if (!sort) return [...rows];
  const sign = sort.direction === 'ascending' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = value(a, sort.key);
    const vb = value(b, sort.key);
    if (va == null || vb == null) return compare(va, vb);
    return compare(va, vb) * sign;
  });
}
