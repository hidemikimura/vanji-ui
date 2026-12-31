import { read, type MaybeReactive } from '../internal/props';

/** 条件データの形の版。形を変えるときに増やし、読み込む側で見分ける。 */
export const FILTER_VERSION = 1;

/** all: すべて満たす（AND）。any: どれかを満たす（OR）。 */
export type FilterMatch = 'all' | 'any';
export type FilterFieldType = 'text' | 'number' | 'date' | 'select' | 'multiselect';
/** 相対的な期間。いつの・どの地域の日付で数えるかは、resolveFilter で必ず指定する。 */
export type FilterPeriod = (typeof PERIODS)[number];
export type FilterOperator = keyof typeof OPERANDS;
/** 条件の値。1 つの文字列・数値、2 つ（範囲）、または選択肢の値の並び。 */
export type FilterValue = string | number | readonly string[] | readonly [number, number];

export interface FilterCondition {
  /** 項目の id（FilterField の id）。DB の列名とは限らない。 */
  readonly field: string;
  readonly op: FilterOperator;
  /** empty / notEmpty では無い。 */
  readonly value?: FilterValue;
}
export interface FilterGroup {
  readonly match: FilterMatch;
  readonly items: readonly FilterNode[];
}
export type FilterNode = FilterCondition | FilterGroup;

/** 保存・URL・API に渡す条件データ（ふつうの JSON）。SQL ではない。 */
export interface FilterData {
  readonly version: typeof FILTER_VERSION;
  readonly root: FilterGroup;
}

export interface FilterOption {
  value: string;
  label: string;
}

/** 検索できる項目。 */
export interface FilterField {
  id: string;
  label: string;
  /** text・number・date は値 1 つ。select は選択肢から 1 つ持つ項目、multiselect は複数持つ項目（タグなど）。 */
  type: FilterFieldType;
  /** select / multiselect の選択肢。「自分」のように、サーバーが解釈する値（'@me' など）も置ける。 */
  options?: MaybeReactive<readonly FilterOption[]>;
  /** 使える演算子を絞る（既定は、型に合うものすべて）。最初のものが既定になる。 */
  operators?: readonly FilterOperator[];
  /** number の最小・最大。 */
  min?: number;
  max?: number;
}

export interface FilterLimits {
  /** 条件の数の上限（既定 20）。 */
  maxConditions?: number;
  /** グループの深さの上限。いちばん外側が 1（既定 3）。 */
  maxDepth?: number;
}
export interface FilterConfig extends FilterLimits {
  /** 検索できる項目。関数で渡すと、権限などで変わる項目に追従する。 */
  fields: MaybeReactive<readonly FilterField[]>;
}

export const DEFAULT_LIMITS = { maxConditions: 20, maxDepth: 3 } as const;
/** 文字の条件の長さ・選んだ値の数・日数の上限（壊れた、または悪意のあるデータへの備え）。 */
export const MAX_TEXT = 200;
export const MAX_VALUES = 100;
export const MAX_DAYS = 3660;

export const PERIODS = ['today', 'yesterday', 'thisWeek', 'lastWeek', 'thisMonth', 'lastMonth', 'thisYear', 'lastYear'] as const;

export type Operand = 'none' | 'text' | 'number' | 'numbers' | 'date' | 'dates' | 'period' | 'days' | 'option' | 'options';

/** 演算子ごとの、値の形。 */
export const OPERANDS = {
  contains: 'text',
  notContains: 'text',
  startsWith: 'text',
  equals: 'text',
  notEquals: 'text',
  eq: 'number',
  neq: 'number',
  gte: 'number',
  lte: 'number',
  gt: 'number',
  lt: 'number',
  between: 'numbers',
  on: 'date',
  onOrAfter: 'date',
  onOrBefore: 'date',
  dateBetween: 'dates',
  during: 'period',
  lastDays: 'days',
  nextDays: 'days',
  is: 'option',
  isNot: 'option',
  anyOf: 'options',
  noneOf: 'options',
  hasAny: 'options',
  hasAll: 'options',
  hasNone: 'options',
  empty: 'none',
  notEmpty: 'none',
} as const satisfies Record<string, Operand>;

const BY_TYPE: Record<FilterFieldType, readonly FilterOperator[]> = {
  text: ['contains', 'notContains', 'equals', 'notEquals', 'startsWith', 'empty', 'notEmpty'],
  number: ['gte', 'lte', 'gt', 'lt', 'eq', 'neq', 'between', 'empty', 'notEmpty'],
  date: ['on', 'onOrAfter', 'onOrBefore', 'dateBetween', 'during', 'lastDays', 'nextDays', 'empty', 'notEmpty'],
  select: ['is', 'isNot', 'anyOf', 'noneOf', 'empty', 'notEmpty'],
  multiselect: ['hasAny', 'hasAll', 'hasNone', 'empty', 'notEmpty'],
};

/** 項目で使える演算子（型に合わないものは除く）。 */
export const operatorsOf = (field: FilterField): readonly FilterOperator[] =>
  field.operators ? field.operators.filter(op => BY_TYPE[field.type].includes(op)) : BY_TYPE[field.type];

export const operandOf = (op: FilterOperator): Operand => OPERANDS[op];
export const fieldsOf = (config: FilterConfig): readonly FilterField[] => read(config.fields);
export const optionsOf = (field: FilterField): readonly FilterOption[] => read(field.options) ?? [];
export const isGroup = <N extends object>(node: N): node is Extract<N, { items: unknown }> => 'items' in node;

/** 条件なし（すべてに一致）。 */
export const EMPTY_FILTER: FilterData = { version: FILTER_VERSION, root: { match: 'all', items: [] } };
/** 条件が 1 つも無いか。一括操作の前に「全件が対象」になっていないかを確かめるときに使う。 */
export const isEmptyFilter = (data: FilterData): boolean => data.root.items.length === 0;
