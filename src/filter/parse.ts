import { fromValue } from '../components/date-input/date-utils';
import {
  DEFAULT_LIMITS,
  EMPTY_FILTER,
  FILTER_VERSION,
  MAX_DAYS,
  MAX_TEXT,
  MAX_VALUES,
  PERIODS,
  fieldsOf,
  operandOf,
  operatorsOf,
  optionsOf,
  type FilterCondition,
  type FilterConfig,
  type FilterData,
  type FilterField,
  type FilterGroup,
  type FilterNode,
  type FilterOperator,
  type FilterValue,
} from './model';

export type FilterIssueCode =
  | 'format'
  | 'version'
  | 'tooDeep'
  | 'tooMany'
  | 'emptyGroup'
  | 'unknownField'
  | 'unknownOperator'
  | 'required'
  | 'invalidValue'
  | 'unknownOption'
  | 'outOfRange'
  | 'order';

export interface FilterIssue {
  code: FilterIssueCode;
  /** 条件の場所（いちばん外側からの番号の並び。[2, 0] は 3 番目のグループの最初の条件）。 */
  path: readonly number[];
}

/**
 * 読み込みの結果。使えない条件が 1 つでもあれば ok は false。
 * usable は使えるものだけを残した条件で、もとより広く一致する。人に確かめてもらうために使い、そのまま検索や一括操作をしない。
 */
export type FilterParseResult = { ok: true; data: FilterData } | { ok: false; issues: readonly FilterIssue[]; usable: FilterData };

type Checked = { value?: FilterValue } | FilterIssueCode;
type Dict = Record<string, unknown>;

/** 条件データの文字列の長さの上限（既定）。 */
const MAX_ENCODED = 20_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const isDict = (value: unknown): value is Dict => typeof value === 'object' && value !== null && !Array.isArray(value);
const isBlank = (value: unknown) => value === undefined || value === null || value === '' || (Array.isArray(value) && (!value.length || value.some(v => v === '' || v === undefined || v === null)));
const isDate = (value: unknown): value is string => typeof value === 'string' && ISO_DATE.test(value) && !!fromValue(value);

const checkNumber = (field: FilterField, value: unknown): FilterIssueCode | undefined => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'invalidValue';
  return value < (field.min ?? -Infinity) || value > (field.max ?? Infinity) ? 'outOfRange' : undefined;
};
const checkPair = <V>(value: unknown, check: (item: unknown) => FilterIssueCode | undefined): FilterIssueCode | undefined => {
  if (!Array.isArray(value) || value.length !== 2) return 'invalidValue';
  const [from, to] = value as [V, V];
  return check(from) ?? check(to) ?? (from > to ? 'order' : undefined);
};
const checkOptions = (field: FilterField, values: readonly unknown[]): FilterIssueCode | undefined => {
  if (values.length > MAX_VALUES) return 'outOfRange';
  if (!values.every(value => typeof value === 'string')) return 'invalidValue';
  const known = new Set(optionsOf(field).map(option => option.value));
  return values.every(value => known.has(value)) ? undefined : 'unknownOption';
};

const issueOfValue = (field: FilterField, op: FilterOperator, value: unknown): FilterIssueCode | undefined => {
  switch (operandOf(op)) {
    case 'none':
      return undefined;
    case 'text':
      return typeof value !== 'string' ? 'invalidValue' : value.length > MAX_TEXT ? 'outOfRange' : undefined;
    case 'number':
      return checkNumber(field, value);
    case 'numbers':
      return checkPair<number>(value, item => checkNumber(field, item));
    case 'date':
      return isDate(value) ? undefined : 'invalidValue';
    case 'dates':
      return checkPair<string>(value, item => (isDate(item) ? undefined : 'invalidValue'));
    case 'period':
      return (PERIODS as readonly unknown[]).includes(value) ? undefined : 'invalidValue';
    case 'days':
      return !Number.isInteger(value) ? 'invalidValue' : (value as number) < 1 || (value as number) > MAX_DAYS ? 'outOfRange' : undefined;
    case 'option':
      return checkOptions(field, [value]);
    case 'options':
      return Array.isArray(value) ? checkOptions(field, value) : 'invalidValue';
  }
};

const checkCondition = (raw: Dict, config: FilterConfig): FilterCondition | FilterIssueCode => {
  const field = fieldsOf(config).find(f => f.id === raw.field);
  if (!field) return 'unknownField';
  const op = operatorsOf(field).find(o => o === raw.op);
  if (!op) return 'unknownOperator';
  if (operandOf(op) === 'none') return { field: field.id, op };
  if (isBlank(raw.value)) return 'required';
  const checked: Checked = issueOfValue(field, op, raw.value) ?? { value: raw.value as FilterValue };
  return typeof checked === 'string' ? checked : { field: field.id, op, value: checked.value };
};

/**
 * 外から来た条件データ（URL・保存した条件・API の応答）を確かめる。例外は投げない。
 * 知らない項目・演算子・選択肢、壊れた値、上限を超えた数と深さを見つける。余分なプロパティは捨てる。
 */
export function parseFilter(input: unknown, config: FilterConfig): FilterParseResult {
  const maxConditions = config.maxConditions ?? DEFAULT_LIMITS.maxConditions;
  const maxDepth = config.maxDepth ?? DEFAULT_LIMITS.maxDepth;
  const issues: FilterIssue[] = [];
  let count = 0;
  const report = (code: FilterIssueCode, path: readonly number[]) => void issues.push({ code, path });

  const parseGroup = (raw: Dict, path: readonly number[]): FilterGroup | undefined => {
    if ((raw.match !== 'all' && raw.match !== 'any') || !Array.isArray(raw.items)) return void report('format', path);
    if (path.length >= maxDepth) return void report('tooDeep', path);
    if (!raw.items.length && path.length) return void report('emptyGroup', path);
    const items: FilterNode[] = [];
    for (const [i, item] of raw.items.entries()) {
      // 数の上限を超えたら、残りは見ない（大きすぎるデータで止まらないように）
      if (count >= maxConditions) {
        report('tooMany', [...path, i]);
        break;
      }
      const node = parseNode(item, [...path, i]);
      if (node) items.push(node);
    }
    return items.length || !path.length ? { match: raw.match, items } : undefined;
  };
  const parseNode = (raw: unknown, path: readonly number[]): FilterNode | undefined => {
    if (!isDict(raw)) return void report('format', path);
    if ('items' in raw || 'match' in raw) return parseGroup(raw, path);
    count++;
    const condition = checkCondition(raw, config);
    return typeof condition === 'string' ? void report(condition, path) : condition;
  };

  if (!isDict(input) || !isDict(input.root)) return { ok: false, issues: [{ code: 'format', path: [] }], usable: EMPTY_FILTER };
  if (input.version !== FILTER_VERSION) return { ok: false, issues: [{ code: 'version', path: [] }], usable: EMPTY_FILTER };
  const root = parseGroup(input.root, []) ?? EMPTY_FILTER.root;
  const data: FilterData = { version: FILTER_VERSION, root };
  return issues.length ? { ok: false, issues, usable: data } : { ok: true, data };
}

/** 条件データを、URL などに入れられる文字列にする（JSON）。URL へ入れるときのエスケープは、URLSearchParams や router.setQuery が行う。 */
export const encodeFilter = (data: FilterData): string => JSON.stringify(data);

/** encodeFilter の文字列を読み、parseFilter で確かめる。空なら条件なし。 */
export function decodeFilter(text: string | null | undefined, config: FilterConfig): FilterParseResult {
  if (!text) return { ok: true, data: EMPTY_FILTER };
  const broken: FilterParseResult = { ok: false, issues: [{ code: 'format', path: [] }], usable: EMPTY_FILTER };
  if (text.length > MAX_ENCODED) return broken;
  try {
    return parseFilter(JSON.parse(text), config);
  } catch {
    return broken;
  }
}
