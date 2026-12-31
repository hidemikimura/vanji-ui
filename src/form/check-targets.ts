import type { CheckTarget, FormCheck } from './checks';
import { isRecord, type RowKeys } from './row-keys';

export interface TargetOptions {
  checks: Readonly<Record<string, FormCheck<never, never>>>;
  rowKeys: RowKeys;
  /** 保存済みの値から変わっているか。 */
  isDirty: (id: string) => boolean;
  /** 同期の検証の誤りがあるか。 */
  hasIssue: (id: string) => boolean;
}

const STAR = '*';

/** dependsOn の行（'*'）が、検証する項目と同じ行を指すか。違う配列や、対象より深い行は、どの行か決まらない。 */
const pointsToOne = (pattern: string, path: string): boolean => {
  const last = path.lastIndexOf(STAR);
  return last < 0 || pattern.startsWith(path.slice(0, last + 1));
};

/** 検証の対象にする項目を、いまの値から並べる。checks は 1 回だけ読む。 */
export function createCheckTargets({ checks, rowKeys, isDirty, hasIssue }: TargetOptions): (values: unknown) => CheckTarget[] {
  const entries = Object.entries(checks);
  for (const [pattern, { dependsOn = [] }] of entries)
    for (const path of dependsOn as readonly string[])
      if (!pointsToOne(pattern, path)) throw new Error(`[vanji-ui] createForm: checks['${pattern}'] の dependsOn '${path}' は、どの行か決まりません。同じ行の項目か、行の外の項目を書いてください。`);

  /** パターンに合う場所（'*' を行の番号にしたもの） */
  const expand = (node: unknown, parts: readonly string[], path: readonly string[]): string[][] => {
    const [head, ...rest] = parts;
    if (head === undefined) return [[...path]];
    if (head === STAR) return Array.isArray(node) ? node.flatMap((item, i) => expand(item, rest, [...path, String(i)])) : [];
    return isRecord(node) ? expand(node[head], rest, [...path, head]) : [];
  };

  return values =>
    entries.flatMap(([pattern, check]) =>
      expand(values, pattern.split('.'), []).flatMap((path): CheckTarget[] => {
        const id = rowKeys.toId(values, path);
        const segments = id.split('.');
        // 行の中の場所は、'*' を検証する項目と同じ行にする
        const resolve = (other: string) =>
          other
            .split('.')
            .map((part, i) => (part === STAR ? segments[i] : part))
            .join('.');
        const dependencies = ((check.dependsOn ?? []) as readonly string[]).map(resolve);
        // 誤りのある値は調べない。変えていない項目も、依存する項目が変われば、組み合わせとしては新しい
        if ([id, ...dependencies].some(hasIssue)) return [];
        if (!check.always && ![id, ...dependencies].some(isDirty)) return [];
        return [{ id, pattern, check, resolve, inputs: [id, ...dependencies].map(key => [key, rowKeys.readAt(values, key)] as const) }];
      }),
    );
}
