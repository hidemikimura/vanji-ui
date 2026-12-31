// モックのサーバーの中で、条件データを行に当てはめる。本物では、サーバーが SQL などに変換する。
import type { FilterCondition, FilterGroup, FilterNode } from '@hidemikimura/vanji-ui/filter';
import type { Applicant } from './data';

const matchCondition = (row: Applicant, { field, op, value }: FilterCondition, me: string): boolean => {
  const actual = row[field as keyof Applicant];
  const list = Array.isArray(actual) ? (actual as string[]) : [String(actual)];
  const wanted = (Array.isArray(value) ? value : [value]).map(v => (v === '@me' ? me : v));
  const [first, second] = wanted as [string | number, string | number];
  const single = actual as string | number;
  const text = String(actual);
  switch (op) {
    case 'contains': return text.includes(String(first));
    case 'notContains': return !text.includes(String(first));
    case 'startsWith': return text.startsWith(String(first));
    case 'equals': case 'eq': case 'on': case 'is': return single === first;
    case 'notEquals': case 'neq': case 'isNot': return single !== first;
    case 'gte': case 'onOrAfter': return single >= first;
    case 'lte': case 'onOrBefore': return single <= first;
    case 'gt': return single > first;
    case 'lt': return single < first;
    case 'between': case 'dateBetween': return single >= first && single <= second;
    case 'anyOf': case 'hasAny': return wanted.some(v => list.includes(String(v)));
    case 'noneOf': case 'hasNone': return !wanted.some(v => list.includes(String(v)));
    case 'hasAll': return wanted.every(v => list.includes(String(v)));
    case 'empty': return !list.filter(Boolean).length;
    case 'notEmpty': return list.filter(Boolean).length > 0;
    // 相対的な日付は、画面が resolveFilter で日付に直してから送る。直っていなければ断る
    case 'during': case 'lastDays': case 'nextDays': throw new Error(`relative date: ${op}`);
  }
};

export function matches(row: Applicant, group: FilterGroup, me: string): boolean {
  const test = (node: FilterNode) => ('items' in node ? matches(row, node, me) : matchCondition(row, node, me));
  if (!group.items.length) return true;
  return group.match === 'all' ? group.items.every(test) : group.items.some(test);
}
