// 保存する下書きの形と、読んだものの検査。保存先の中身は信用しない（古い・壊れている・ほかの版のことがある）。
import { equal, isRecord } from '../form/row-keys';
import type { FieldPath, Leaf, PathValue } from '../form/paths';

type Dict = Readonly<Record<string, unknown>>;

/** JSON にして、そのまま元に戻る値か。 */
type Storable<V> = V extends string | number | boolean | null | undefined ? true : V extends Leaf ? false : V extends readonly (infer R)[] ? Storable<R> : V extends object ? { [K in keyof V]-?: Storable<V[K]> }[keyof V] : false;
/** 下書きにできる項目の場所。File・Date・関数などを含む項目は、保存しても元に戻らないので選べない。 */
export type DraftPath<T> = { [P in FieldPath<T>]: false extends Storable<PathValue<T, P>> ? never : P }[FieldPath<T>];

/** 保存先に渡す下書き。JSON にできる。 */
export interface DraftRecord {
  /** 保存のたびに変わる印。ほかのタブが先に保存したことを見つけるのに使う。 */
  readonly revision: string;
  /** 保存した時刻（ミリ秒）。 */
  readonly savedAt: number;
  /** この時刻を過ぎたら使わない（ミリ秒）。null は期限なし。 */
  readonly expiresAt: number | null;
  /** データの版（createDraft の version）。 */
  readonly version: number;
  /** 変えた項目の値。キーは 'address.city' のような場所。 */
  readonly values: Dict;
  /** 変える前の値（下書きを作ったときの、保存済みの値）。 */
  readonly base: Dict;
}
/** 下書きを使わなかった理由。expired: 期限切れ。version: 版が違い、読み替えられない。broken: 壊れている。 */
export type DraftDropReason = 'expired' | 'version' | 'broken';
export type DraftChanges = Pick<DraftRecord, 'values' | 'base'>;

export const readPath = (values: unknown, path: string): unknown => path.split('.').reduce<unknown>((node, key) => (isRecord(node) ? node[key] : undefined), values);

export const isStorable = (value: unknown): boolean => {
  if (value === null || value === undefined || typeof value === 'string' || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(isStorable);
  return isRecord(value) && Object.values(value).every(isStorable);
};

const kindOf = (value: unknown) => (Array.isArray(value) ? 'list' : isRecord(value) ? 'record' : 'plain');
/**
 * いまの値と、配列・オブジェクトの別が合うか。合わない値を入れると、画面が落ちる。
 * 文字と数の違いや、抜けた項目は見ない（number | '' や、省ける項目では正しい値なので）。細かい検査は accepts に任せる。
 */
const fits = (sample: unknown, value: unknown): boolean => {
  if (sample === null || sample === undefined || value === null || value === undefined) return true;
  if (kindOf(sample) !== kindOf(value)) return false;
  if (Array.isArray(sample)) return (value as unknown[]).every(item => (isRecord(sample[0]) ? isRecord(item) : true) && fits(sample[0], item));
  return !isRecord(sample) || Object.entries(value).every(([key, item]) => fits(sample[key], item));
};

const isDraftRecord = (raw: unknown): raw is DraftRecord =>
  isRecord(raw) && typeof raw.revision === 'string' && typeof raw.savedAt === 'number' && (raw.expiresAt === null || typeof raw.expiresAt === 'number') && typeof raw.version === 'number' && isRecord(raw.values) && isRecord(raw.base);

export interface ReadOptions {
  version: number;
  migrate?: (values: Dict, fromVersion: number) => Dict | undefined;
  accepts?: (values: Dict) => boolean;
  fields: readonly string[];
  /** いまのフォームの値（形を比べる）。 */
  current: unknown;
  now: number;
}

/** 読んだものを、いまの版の下書きにする。使えなければ、その理由。 */
export function openRecord(raw: unknown, { version, migrate, accepts, fields, current, now }: ReadOptions): DraftRecord | DraftDropReason {
  if (!isDraftRecord(raw)) return 'broken';
  if (raw.expiresAt !== null && raw.expiresAt <= now) return 'expired';
  const convert = (values: Dict) => (raw.version === version ? values : migrate?.(values, raw.version));
  let values: Dict | undefined;
  let base: Dict | undefined;
  try {
    [values, base] = [convert(raw.values), convert(raw.base)];
  } catch {
    return 'broken';
  }
  if (!values || !base) return 'version';
  // fields から外した項目は、下書きに残っていても使わない
  const used = fields.filter(path => Object.hasOwn(values, path) || Object.hasOwn(base, path));
  if (!used.every(path => fits(readPath(current, path), values[path]))) return 'broken';
  const pick = (from: Dict) => Object.fromEntries(used.map(path => [path, from[path]]));
  const opened = { ...raw, values: pick(values), base: pick(base) };
  try {
    return accepts && !accepts(opened.values) ? 'broken' : opened;
  } catch {
    return 'broken';
  }
}

/** 選んだ項目のうち、保存済みの値から変えたもの。 */
export const changesOf = (fields: readonly string[], values: unknown, baseline: unknown): DraftChanges => {
  const changed = fields.filter(path => !equal(readPath(values, path), readPath(baseline, path)));
  const pick = (from: unknown) => Object.fromEntries(changed.map(path => [path, readPath(from, path)]));
  return { values: pick(values), base: pick(baseline) };
};
export const isEmpty = ({ base }: DraftChanges): boolean => !Object.keys(base).length;
export const sameChanges = (a: DraftChanges, b: DraftChanges): boolean => equal(Object.keys(a.base).sort(), Object.keys(b.base).sort()) && equal(a.values, b.values) && equal(a.base, b.base);
/** 復元すると値が変わる項目。 */
export const pathsToRestore = (record: DraftRecord, current: unknown): string[] => Object.keys(record.values).filter(path => !equal(record.values[path], readPath(current, path)));
/** そのうち、下書きのあとに別の値になった項目（サーバーの値が変わった、または、いま入力した）。 */
export const conflictsOf = (record: DraftRecord, current: unknown): string[] => pathsToRestore(record, current).filter(path => !equal(record.base[path], readPath(current, path)));
