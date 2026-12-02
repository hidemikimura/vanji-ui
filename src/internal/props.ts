import type { Renderable, Signal } from '@hidemikimura/vanji';

/** 固定値、または読むたびに今の値を返す関数（シグナル・computed・getter）。 */
export type MaybeReactive<T> = T | (() => T);

/** 部品の中身（テキスト・ノード・配列、または中身を返す関数）。 */
export type Content = Renderable;

/** 値を読む。関数ならその場で呼ぶので、テンプレートの穴の中で使うとリアクティブになる。 */
export const read = <T>(value: MaybeReactive<T>): T =>
  typeof value === 'function' ? (value as () => T)() : value;

/** 書き込めるシグナル（s.set を持つ）かどうか。 */
export const isWritable = <T>(value: unknown): value is Signal<T> =>
  typeof value === 'function' && typeof (value as { set?: unknown }).set === 'function';

/** 書き込めるシグナルなら値を書く（双方向の結び付け）。 */
export const writeBack = <T>(target: unknown, value: T): void => {
  if (isWritable<T>(target)) target.set(value);
};

/** クラス名を空白で連結する（偽の値は飛ばす）。 */
export const cx = (...parts: ReadonlyArray<string | false | null | undefined>): string =>
  parts.filter(Boolean).join(' ');

let counter = 0;
/** ページ内で一意な id。 */
export const uid = (prefix: string): string => `vj-${prefix}-${++counter}`;

/** 選べる値のうちのどれかに丸める（未知の値は既定値）。 */
export const pick = <K extends string>(value: string | undefined, table: Readonly<Record<K, unknown>>, fallback: NoInfer<K>): K =>
  value !== undefined && Object.hasOwn(table, value) ? (value as K) : fallback;
