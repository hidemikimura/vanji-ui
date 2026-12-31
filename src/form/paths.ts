// フォームの値の中の場所を表す型。'address.city' のように、点でつなぐ。

/** それ以上は中を見ない値。 */
export type Leaf = string | number | bigint | boolean | symbol | null | undefined | Date | Blob | ((...args: never[]) => unknown);

type Key<T> = keyof T & string;

/** 1 つの項目の場所。オブジェクトの中はたどり、配列は全体で 1 つの項目とする（行の中は list で扱う）。 */
export type FieldPath<T> = {
  [K in Key<T>]-?: NonNullable<T[K]> extends Leaf | readonly unknown[] ? K : K | `${K}.${FieldPath<NonNullable<T[K]>>}`;
}[Key<T>];

/** 行（オブジェクト）の配列の場所。 */
export type ListPath<T> = {
  [K in Key<T>]-?: NonNullable<T[K]> extends Leaf
    ? never
    : NonNullable<T[K]> extends readonly (infer R)[]
      ? R extends Leaf
        ? never
        : K
      : `${K}.${ListPath<NonNullable<T[K]>>}`;
}[Key<T>];

/** 行の中まで含めた場所。I は行の位置の書き方（番号か '*'）。 */
export type DeepPath<T, I extends string> = {
  [K in Key<T>]-?: NonNullable<T[K]> extends Leaf
    ? K
    : NonNullable<T[K]> extends readonly (infer R)[]
      ? K | `${K}.${I}` | (R extends Leaf ? never : `${K}.${I}.${DeepPath<R, I>}`)
      : K | `${K}.${DeepPath<NonNullable<T[K]>, I>}`;
}[Key<T>];

/** 誤りの場所。行は番号で書く（'lines.0.quantity'）。 */
export type ErrorPath<T> = DeepPath<T, `${number}`>;
/** 非同期の検証の場所。行は '*' で書く（'lines.*.code'）。 */
export type CheckPath<T> = DeepPath<T, '*'>;

/** D の行（'*'）が、P と同じ行を指すか。 */
type SameRow<D extends string, P extends string> = D extends `${infer Head}*${infer Rest}` ? (P extends `${Head}*${infer Other}` ? SameRow<Rest, Other> : false) : true;
/** 場所 P の検証が依存できる場所。行の外の項目か、同じ行の項目（ほかの行は、どの行か決まらない）。 */
export type DependencyPath<T, P extends string> = { [D in CheckPath<T>]: SameRow<D, P> extends true ? D : never }[CheckPath<T>];

/** 場所にある値の型。 */
export type PathValue<T, P extends string> = P extends `${infer K}.${infer Rest}`
  ? T extends readonly (infer R)[]
    ? PathValue<R, Rest>
    : K extends keyof T
      ? PathValue<NonNullable<T[K]>, Rest>
      : never
  : T extends readonly (infer R)[]
    ? R
    : P extends keyof T
      ? T[P]
      : never;

/** 行の型。 */
export type RowOf<T, P extends string> = NonNullable<PathValue<T, P>> extends readonly (infer R)[] ? R : never;
