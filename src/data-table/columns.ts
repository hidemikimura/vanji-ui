import { computed, signal, type ReadSignal } from '@hidemikimura/vanji';
import type { TableColumn, TableColumnState } from '../components/table/table';
import { resizeHandle } from './resizer';

export type ColumnPin = 'start' | 'end';

/** 列の設定（ふつうの JSON）。保存先は利用側が決める。 */
export interface ColumnLayout {
  version: 1;
  /** すべての列の順序（隠した列も含む）。 */
  order: readonly string[];
  hidden: readonly string[];
  /** 列の幅（px）。変えていない列は無い。 */
  widths: Readonly<Record<string, number>>;
  pinned: Readonly<Record<string, ColumnPin>>;
}

export interface ManagedColumn<T> extends TableColumn<T> {
  /** 設定の画面やつまみで使う名前。header が文字でないときは必ず書く（なければ key）。 */
  title?: string;
  /** 隠せない列（名前・操作の列など）。 */
  required?: boolean;
  /** 最初は隠しておく。 */
  hidden?: boolean;
  /** 最初から固定しておく。 */
  pinned?: ColumnPin;
}

export interface ColumnsOptions {
  /** 保存してあった設定。確かめてから使う（知らない列・壊れた値は捨て、増えた列は定義の位置に足す）。 */
  initial?: unknown;
}

export interface Columns<T> extends TableColumnState<T> {
  definitions: readonly ManagedColumn<T>[];
  /** いまの設定。保存するときは、これを JSON にする。 */
  layout: ReadSignal<ColumnLayout>;
  /** すべての列（隠した列も含む、いまの順）。 */
  all: ReadSignal<readonly ManagedColumn<T>[]>;
  isVisible: (key: string) => boolean;
  /** 隠せるか（required の列と、最後の 1 列は隠せない）。 */
  canHide: (key: string) => boolean;
  setVisible: (key: string, visible: boolean) => void;
  /** 前後へ動かす（-1 で 1 つ前）。 */
  move: (key: string, offset: number) => void;
  /** いまの幅（px）。 */
  widthOf: (key: string) => number;
  setWidth: (key: string, width: number) => void;
  /** 幅を、定義の幅に戻す。 */
  resetWidth: (key: string) => void;
  pinOf: (key: string) => ColumnPin | undefined;
  setPin: (key: string, pin: ColumnPin | undefined) => void;
  /** 保存してあった設定を読み込む。 */
  load: (input: unknown) => void;
  /** 定義のとおりに戻す。 */
  reset: () => void;
}

export const MIN_COLUMN_WIDTH = 56;
export const MAX_COLUMN_WIDTH = 1200;
const DEFAULT_WIDTH = 160;
/** 選択の列の幅（Table の col と同じ 2.75rem）。 */
const SELECT_WIDTH = 44;
const REM = 16;

const clampWidth = (width: number) => Math.round(Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, width)));
/** 定義の幅（'8rem'・'120px'）を px にする。ほかの単位は既定の幅。 */
const parseWidth = (width: string | undefined): number => {
  const match = /^([\d.]+)(px|rem)$/.exec(width?.trim() ?? '');
  return match ? clampWidth(Number(match[1]) * (match[2] === 'rem' ? REM : 1)) : DEFAULT_WIDTH;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter(v => typeof v === 'string') : []);

const defaultLayout = (definitions: readonly ManagedColumn<never>[]): ColumnLayout => ({
  version: 1,
  order: definitions.map(c => c.key),
  hidden: definitions.filter(c => c.hidden && !c.required).map(c => c.key),
  widths: {},
  pinned: Object.fromEntries(definitions.flatMap(c => (c.pinned ? [[c.key, c.pinned] as const] : []))),
});

/** 外から来た設定を確かめる。列の設定は壊れていても害が無いので、使える部分だけを使う。 */
const readLayout = (input: unknown, definitions: readonly ManagedColumn<never>[]): ColumnLayout => {
  const fallback = defaultLayout(definitions);
  if (!isRecord(input) || input.version !== 1) return fallback;
  const known = new Map(definitions.map(c => [c.key, c]));
  const saved = [...new Set(strings(input.order))].filter(key => known.has(key));
  // 設定を保存したあとに増えた列は、定義で直前にある列の後ろに入れる
  const order = definitions.reduce<string[]>((keys, column, i) => {
    if (keys.includes(column.key)) return keys;
    const at = i ? keys.indexOf(definitions[i - 1]!.key) + 1 : 0;
    return [...keys.slice(0, at), column.key, ...keys.slice(at)];
  }, saved);
  const added = fallback.hidden.filter(key => !saved.includes(key));
  const hidden = [...strings(input.hidden).filter(key => known.has(key) && !known.get(key)!.required), ...added];
  const entries = (value: unknown) => (isRecord(value) ? Object.entries(value).filter(([key]) => known.has(key)) : []);
  return {
    version: 1,
    order,
    hidden: order.every(key => hidden.includes(key)) ? fallback.hidden : [...new Set(hidden)],
    widths: Object.fromEntries(entries(input.widths).flatMap(([key, w]) => (typeof w === 'number' && Number.isFinite(w) ? [[key, clampWidth(w)]] : []))),
    pinned: Object.fromEntries([
      ...Object.entries(fallback.pinned).filter(([key]) => !saved.includes(key)),
      ...entries(input.pinned).filter((entry): entry is [string, ColumnPin] => entry[1] === 'start' || entry[1] === 'end'),
    ]),
  };
};

export const columnTitle = (column: ManagedColumn<never>): string => column.title ?? (typeof column.header === 'string' ? column.header : column.key);

/** 列の表示・順序・幅・固定の状態。`Table({ columns: COLUMNS, columnState: createColumns(COLUMNS) })` */
export function createColumns<T>(definitions: readonly ManagedColumn<T>[], options: ColumnsOptions = {}): Columns<T> {
  const list = definitions as unknown as readonly ManagedColumn<never>[];
  const byKey = new Map(definitions.map(c => [c.key, c]));
  const layout = signal<ColumnLayout>(options.initial === undefined ? defaultLayout(list) : readLayout(options.initial, list));

  const all = computed(() => layout().order.map(key => byKey.get(key)!));
  const hidden = computed(() => new Set(layout().hidden));
  const pinOf = (key: string) => layout().pinned[key];
  const widthOf = (key: string) => layout().widths[key] ?? parseWidth(byKey.get(key)?.width);
  const visible = computed(() => {
    const shown = all().filter(c => !hidden().has(c.key));
    const at = (pin: ColumnPin | undefined) => shown.filter(c => pinOf(c.key) === pin);
    return [...at('start'), ...at(undefined), ...at('end')];
  });
  /** 余った幅を受け持つ列（固定していない最後の列）。固定した列の位置がずれないよう、固定した列の幅は伸ばさない */
  const flexible = computed(() => visible().findLast(c => !pinOf(c.key))?.key);
  const sum = (columns: readonly ManagedColumn<T>[]) => columns.reduce((total, c) => total + widthOf(c.key), 0);
  const offsets = computed(() => {
    const columns = visible();
    const found = new Map<string, string>();
    columns.forEach((column, i) => {
      const pin = pinOf(column.key);
      if (pin === 'start') found.set(column.key, `left: calc(var(--_select, 0px) + ${sum(columns.slice(0, i))}px)`);
      if (pin === 'end') found.set(column.key, `right: ${sum(columns.slice(i + 1))}px`);
    });
    return found;
  });
  const hasStart = computed(() => visible().some(c => pinOf(c.key) === 'start'));
  const canHide = (key: string) => !byKey.get(key)?.required && visible().length > 1;
  const without = <V>(record: Readonly<Record<string, V>>, key: string): Record<string, V> => Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));

  const state: Columns<T> = {
    definitions,
    layout,
    all,
    visible,
    isVisible: key => !hidden().has(key),
    canHide,
    setVisible: (key, show) => {
      if (!byKey.has(key) || show === !hidden.peek().has(key) || (!show && !canHide(key))) return;
      layout.update(old => ({ ...old, hidden: show ? old.hidden.filter(k => k !== key) : [...old.hidden, key] }));
    },
    move: (key, offset) => {
      const { order } = layout.peek();
      const from = order.indexOf(key);
      const to = from + offset;
      if (from < 0 || to < 0 || to >= order.length || !offset) return;
      const rest = order.filter(k => k !== key);
      layout.update(old => ({ ...old, order: [...rest.slice(0, to), key, ...rest.slice(to)] }));
    },
    widthOf,
    setWidth: (key, width) => {
      if (byKey.has(key) && Number.isFinite(width) && widthOf(key) !== clampWidth(width)) layout.update(old => ({ ...old, widths: { ...old.widths, [key]: clampWidth(width) } }));
    },
    resetWidth: key => layout.update(old => ({ ...old, widths: without(old.widths, key) })),
    pinOf,
    setPin: (key, pin) => {
      if (byKey.has(key)) layout.update(old => ({ ...old, pinned: pin ? { ...old.pinned, [key]: pin } : without(old.pinned, key) }));
    },
    load: input => layout.set(readLayout(input, list)),
    reset: () => layout.set(defaultLayout(list)),
    tableWidth: selectable => `max(100%, ${sum(visible()) + (selectable ? SELECT_WIDTH : 0)}px)`,
    colWidth: key => (key === flexible() ? undefined : `${widthOf(key)}px`),
    pinStyle: (key, selectable) => {
      if (key === null) return hasStart() ? 'left: 0px' : null;
      return offsets().get(key)?.replace('var(--_select, 0px)', selectable ? '2.75rem' : '0px') ?? null;
    },
    resizer: (key, locked) => resizeHandle({ name: () => columnTitle(byKey.get(key) as ManagedColumn<never>), width: () => widthOf(key), setWidth: w => state.setWidth(key, w), reset: () => state.resetWidth(key), locked }),
  };
  return state;
}
