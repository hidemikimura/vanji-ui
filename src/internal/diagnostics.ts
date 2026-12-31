import { untrack } from '@hidemikimura/vanji';
import { isWritable } from './props';

// 開発時だけの診断。配布物では package.json の imports（#diagnostics）が、開発（development / node）ではこのファイル、
// それ以外（本番ビルド）では diagnostics-off を選ぶので、アプリの本番の JS には入らない。

export interface HeldCheck {
  /** 部品の名前（'Input' など）。 */
  component: string;
  /** 値の props の名前（'value' など）。 */
  prop: string;
  /** 変更を受け取るコールバックの名前（文言に使う）。 */
  callbacks: string;
  /** 渡された値（固定値・getter・シグナル）。 */
  source: unknown;
  /** 操作のあとの値。 */
  next: unknown;
  /** 変更を受け取る手段（コールバック・name・ref）があるか。 */
  handled: boolean;
  /** 固定値でも知らせるか。Tabs や Table のように、固定値を最初の値として使うのがふつうの部品では付けない。 */
  fixed?: boolean;
}

const warned = new WeakSet<object>();

const same = (a: unknown, b: unknown): boolean =>
  Object.is(a, b) || (typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b));

const warn = (props: object, check: HeldCheck, reason: string) => {
  if (warned.has(props)) return;
  warned.add(props);
  const { component, prop, callbacks } = check;
  console.warn(
    `[vanji-ui] ${component}: 操作した値がどこにも保存されません。${prop} に${reason}を渡していますが、${callbacks} がありません。` +
      `書き込めるシグナルをそのまま渡す（${prop}: state。state() ではない）か、${callbacks} で状態を書き換えてください。` +
      '詳しくは @hidemikimura/vanji-ui/llms.txt の「値の渡し方」。',
  );
};

/**
 * 利用者が操作したのに、その値を受け取る手段が何もない構成を知らせる（1 つの部品につき 1 回）。
 * 作ったときではなく操作されたときに調べるので、readonly・disabled や、触らない表示には出ない。
 * getter は、部品の外で受け取っている（親の要素の @input など）ことがあるので、少し待ってから値が追い付いていなければ知らせる。
 */
export function checkHeld(props: object, check: HeldCheck): void {
  const { source, next } = check;
  if (check.handled || source === undefined || isWritable(source) || warned.has(props)) return;
  if (typeof source !== 'function') {
    if (check.fixed) warn(props, check, '固定値');
    return;
  }
  setTimeout(() => {
    if (!same(untrack(source as () => unknown), next)) warn(props, check, '読み取り専用の getter');
  });
}

// ---- フォームの非同期の検証（checks） ----
type Dependent = { readonly dependsOn?: readonly string[] };
const warnCheck = (check: object, pattern: string, read: string, path: string) => {
  if (warned.has(check)) return;
  warned.add(check);
  console.warn(
    `[vanji-ui] createForm: checks.${pattern} の run が ${read} を読みましたが、dependsOn に書かれていません。${path} が変わっても確かめ直さず、前の結果で保存されます。` +
      `dependsOn: ['${path}'] を足してください（変わっても結果が同じなら dependsOn: []）。詳しくは @hidemikimura/vanji-ui/llms/form.md の「ほかの項目に依存する非同期の検証」。`,
  );
};

/**
 * run が、dependsOn に無い項目を values から読んだら知らせる（1 つの検証につき 1 回）。
 * 見るのは一番外側の名前だけ（同じ配列の中のほかの項目は見つけられない）。dependsOn を書いた検証では、書いた項目との差だけを知らせる。
 */
export function watchValues<T>(check: Dependent, pattern: string, values: T): T {
  if (check.dependsOn?.length === 0) return values;
  const declared = new Set([pattern, ...(check.dependsOn ?? [])].map(path => path.split('.')[0]));
  return Object.defineProperties(
    {},
    Object.fromEntries(
      Object.entries(values as Record<string, unknown>).map(([name, value]) => [
        name,
        {
          enumerable: true,
          get: () => {
            if (!declared.has(name)) warnCheck(check, pattern, `values.${name}`, name);
            return value;
          },
        },
      ]),
    ),
  ) as T;
}

/** dependency() で、dependsOn に無い項目を読んだら知らせる。 */
export function reportDependency(check: Dependent, pattern: string, path: string): void {
  if (!check.dependsOn?.includes(path)) warnCheck(check, pattern, `dependency('${path}')`, path);
}

// ---- 下書き（createDraft） ----
const SECRET = /(password|passwd|passcode|secret|token|credential|cvv|cvc|card_?number|my_?number)/i;

/** 秘密らしい名前の項目を下書きにしようとしたら知らせる。名前で判断するので、見つけられないものもある。 */
export function reportSecretFields(fields: readonly string[]): void {
  const found = fields.filter(path => SECRET.test(path));
  if (!found.length) return;
  console.warn(`[vanji-ui] createDraft: fields の ${found.join('・')} は、秘密の値のように見えます。下書きは暗号化せずに残るので、パスワードや認証の値は fields から外してください。詳しくは @hidemikimura/vanji-ui/llms/draft.md。`);
}
