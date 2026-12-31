import { effect, signal, type Renderable, type Signal } from '@hidemikimura/vanji';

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

/**
 * 操作で変わる値（表の選択・並び順など）を読む元。固定値（と省略）は最初の値として部品の中で持ち、
 * シグナルと getter はそのまま使う。model と違い、getter のときは操作しても値を変えない（getter の値だけを表示する）。
 */
export const held = <T>(prop: MaybeReactive<T> | undefined, fallback: T): MaybeReactive<T> => (typeof prop === 'function' ? prop : signal(prop === undefined ? fallback : prop));

/**
 * 部品の値（value・open など）の入れ物。
 * - 書き込めるシグナル: そのまま使う（双方向）
 * - 読み取り専用の getter: 部品の中の値を持ち、getter の値が変わるたびに、その値に合わせ直す（外からの変化に追従しつつ、操作でも変わる）
 * - 固定値: 最初の値として持つ
 * 部品の関数の中（所有スコープの中）で呼ぶ。
 */
export function model<T>(prop: MaybeReactive<T> | undefined, fallback: T): Signal<T> {
  if (isWritable<T>(prop)) return prop;
  if (typeof prop !== 'function') return signal<T>(prop === undefined ? fallback : prop);
  const getter = prop as () => T;
  const local = signal<T>(fallback);
  effect(() => local.set(getter() ?? fallback));
  return local;
}
