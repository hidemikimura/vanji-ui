// フォームの値（ふつうのオブジェクトと配列）の読み書き。
// 行には、値とは別に変わらないキーを付ける。場所を 'lines.#3.quantity' のようにキーで表すので、
// 行を消しても並べ替えても、誤りや操作の状態が別の行へ移らない。

type Dict = Record<string, unknown>;

export const isRecord = (value: unknown): value is Dict => {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/** 値が同じか（ふつうのオブジェクトと配列は中身で、Date は時刻で比べる）。 */
export function equal(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => equal(item, b[i]));
  if (!isRecord(a) || !isRecord(b)) return false;
  // 省略と undefined は同じとみなす
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every(key => equal(a[key], b[key]));
}

export interface RowKeys {
  /** 行のキー（無ければ付ける）。 */
  keyOf: (row: object) => string;
  /** 番号で書いた場所を、キーで書いた場所にする。 */
  toId: (values: unknown, path: readonly (string | number)[]) => string;
  /** 場所にある値。行が無くなっていれば undefined。 */
  readAt: (values: unknown, id: string) => unknown;
  /** 場所がいまの値の中にあるか（行が消えていないか）。 */
  exists: (values: unknown, id: string) => boolean;
  /** 場所の値を変えた、新しい値。 */
  writeAt: <V>(values: V, id: string, value: unknown) => V;
  /** 同じオブジェクトが 2 か所にある行を、別の行にする。 */
  unique: <V>(value: V) => V;
  /** to の行に、対応する from の行のキーを付ける（id が同じ行。id が無ければ同じ位置の行）。 */
  align: (from: unknown, to: unknown) => void;
  /** base から見た自分の変更（mine）を、新しい値（theirs）に重ねる。両方が変えた項目は mine を残す。 */
  merge: (base: unknown, mine: unknown, theirs: unknown) => unknown;
}

const split = (id: string) => (id ? id.split('.') : []);

export function createRowKeys(): RowKeys {
  const keys = new WeakMap<object, string>();
  const indexes = new WeakMap<readonly unknown[], ReadonlyMap<string, number>>();
  let next = 0;

  const keyOf = (row: object): string => {
    const known = keys.get(row);
    if (known) return known;
    const key = `#${++next}`;
    keys.set(row, key);
    return key;
  };
  const carry = <R extends object>(from: object, to: R): R => {
    const key = keys.get(from);
    if (key) keys.set(to, key);
    return to;
  };
  /** 配列の中の位置。行ならキーから、ほかの値なら番号から */
  const indexIn = (list: readonly unknown[], segment: string): number => {
    if (!segment.startsWith('#')) return Number(segment);
    const known = indexes.get(list) ?? new Map(list.map((row, i) => [isRecord(row) ? keyOf(row) : String(i), i]));
    indexes.set(list, known);
    return known.get(segment) ?? -1;
  };
  const child = (node: unknown, segment: string): unknown => (Array.isArray(node) ? node[indexIn(node, segment)] : isRecord(node) && Object.hasOwn(node, segment) ? node[segment] : undefined);

  const write = (node: unknown, segments: readonly string[], value: unknown): unknown => {
    if (!segments.length) return equal(node, value) ? node : value;
    const [head, ...rest] = segments as [string, ...string[]];
    const old = child(node, head);
    const changed = write(old, rest, value);
    if (Object.is(old, changed)) return node;
    if (Array.isArray(node)) {
      const at = indexIn(node, head);
      return at < 0 ? node : node.map((item, i) => (i === at ? changed : item));
    }
    const record = isRecord(node) ? node : {};
    return carry(record, { ...record, [head]: changed });
  };

  const unique = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      const seen = new Set<unknown>();
      return value.map(item => {
        const row = unique(item);
        const copy = isRecord(row) && seen.has(row) ? { ...row } : row;
        seen.add(copy);
        return copy;
      });
    }
    if (!isRecord(value)) return value;
    const entries = Object.entries(value).map(([key, item]) => [key, unique(item)] as const);
    return entries.every(([key, item]) => item === value[key]) ? value : carry(value, Object.fromEntries(entries));
  };

  const align = (from: unknown, to: unknown): void => {
    if (from === to) return;
    if (Array.isArray(from) && Array.isArray(to)) {
      indexes.delete(to);
      const byId = new Map(from.filter(isRecord).flatMap(row => (row.id ? [[row.id, row] as const] : [])));
      to.forEach((row, i) => {
        if (!isRecord(row)) return;
        const same = from.length === to.length && isRecord(from[i]) && !from[i].id ? from[i] : undefined;
        const match = (row.id ? byId.get(row.id) : undefined) ?? same;
        if (!match) return;
        keys.set(row, keyOf(match));
        align(match, row);
      });
    } else if (isRecord(from) && isRecord(to)) for (const key of Object.keys(to)) align(from[key], to[key]);
  };

  const mergeRows = (base: readonly unknown[], mine: readonly unknown[], theirs: readonly unknown[]): unknown[] => {
    const byKey = (list: readonly unknown[]) => new Map(list.filter(isRecord).map(row => [keyOf(row), row]));
    const [was, now, latest] = [byKey(base), byKey(mine), byKey(theirs)];
    const kept = [...now].flatMap(([key, row]) => {
      const old = was.get(key);
      const other = latest.get(key);
      if (old && other) return [merge(old, row, other)];
      // 向こうで消えた行は、こちらで変えていなければ消す
      return old && equal(old, row) ? [] : [row];
    });
    const added = [...latest].filter(([key]) => !was.has(key) && !now.has(key)).map(([, row]) => row);
    return [...kept, ...added];
  };
  const merge = (base: unknown, mine: unknown, theirs: unknown): unknown => {
    if (equal(base, mine)) return theirs;
    if (equal(base, theirs)) return mine;
    if (Array.isArray(base) && Array.isArray(mine) && Array.isArray(theirs)) return [base, mine, theirs].every(list => list.every(isRecord)) ? mergeRows(base, mine, theirs) : mine;
    if (!isRecord(base) || !isRecord(mine) || !isRecord(theirs)) return mine;
    const names = [...new Set([...Object.keys(theirs), ...Object.keys(mine)])];
    return carry(mine, Object.fromEntries(names.map(name => [name, merge(base[name], mine[name], theirs[name])])));
  };

  return {
    keyOf,
    toId: (values, path) => {
      let node = values;
      return path
        .map(part => {
          const item = Array.isArray(node) ? node[Number(part)] : child(node, String(part));
          const segment = Array.isArray(node) && isRecord(item) ? keyOf(item) : String(part);
          node = item;
          return segment;
        })
        .join('.');
    },
    readAt: (values, id) => split(id).reduce(child, values),
    exists: (values, id) => {
      let node = values;
      return split(id).every(segment => {
        const found = Array.isArray(node) ? indexIn(node, segment) >= 0 && indexIn(node, segment) < node.length : true;
        node = child(node, segment);
        return found;
      });
    },
    writeAt: (values, id, value) => write(values, split(id), unique(value)) as typeof values,
    unique: value => unique(value) as typeof value,
    align,
    merge,
  };
}
