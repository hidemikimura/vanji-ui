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
