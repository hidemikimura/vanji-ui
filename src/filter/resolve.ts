import { addDays, addMonths, fromIso, toIso, weekday, type IsoDate } from '../components/date-input/date-utils';
import { isGroup, type FilterData, type FilterGroup, type FilterNode, type FilterPeriod } from './model';

export interface ResolveFilterOptions {
  /** 「今」とする時刻。 */
  now: Date;
  /** 日付を決める地域（IANA の名前。'Asia/Tokyo'）。端末の設定に任せず、業務で使う地域を渡す。 */
  timeZone: string;
  /** 週の最初の曜日（0 = 日曜。既定 1 = 月曜）。 */
  weekStartsOn?: number;
}

/** 地域での今日の日付。知らない timeZone は RangeError。 */
export function todayIn({ now, timeZone }: Pick<ResolveFilterOptions, 'now' | 'timeZone'>): IsoDate {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, calendar: 'gregory', numberingSystem: 'latn', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now);
  const part = (type: string) => Number(parts.find(p => p.type === type)!.value);
  return toIso(part('year'), part('month'), part('day'));
}

const DAYS_IN_WEEK = 7;

/** 期間の最初と最後の日（両端を含む）。 */
export function periodRange(period: FilterPeriod, options: ResolveFilterOptions): readonly [IsoDate, IsoDate] {
  const today = todayIn(options);
  const { year, month } = fromIso(today);
  const months = (first: IsoDate): readonly [IsoDate, IsoDate] => [first, addDays(addMonths(first, 1), -1)];
  const years = (y: number): readonly [IsoDate, IsoDate] => [toIso(y, 1, 1), toIso(y, 12, 31)];
  const week = addDays(today, -((weekday(today) - (options.weekStartsOn ?? 1) + DAYS_IN_WEEK) % DAYS_IN_WEEK));
  switch (period) {
    case 'today':
      return [today, today];
    case 'yesterday':
      return [addDays(today, -1), addDays(today, -1)];
    case 'thisWeek':
      return [week, addDays(week, DAYS_IN_WEEK - 1)];
    case 'lastWeek':
      return [addDays(week, -DAYS_IN_WEEK), addDays(week, -1)];
    case 'thisMonth':
      return months(toIso(year, month, 1));
    case 'lastMonth':
      return months(addMonths(toIso(year, month, 1), -1));
    case 'thisYear':
      return years(year);
    case 'lastYear':
      return years(year - 1);
  }
}

/**
 * 相対的な日付の条件（今月・今日までの 7 日間など）を、はっきりした日付の範囲（dateBetween）に置き換える。
 * 保存するのは置き換える前の条件、検索や一括操作に使うのは置き換えた後の条件にする。
 */
export function resolveFilter(data: FilterData, options: ResolveFilterOptions): FilterData {
  const today = todayIn(options);
  const resolveNode = (node: FilterNode): FilterNode => {
    if (isGroup(node)) return resolveGroup(node);
    const between = (value: readonly [IsoDate, IsoDate]): FilterNode => ({ field: node.field, op: 'dateBetween', value });
    if (node.op === 'during') return between(periodRange(node.value as FilterPeriod, options));
    if (node.op === 'lastDays') return between([addDays(today, 1 - (node.value as number)), today]);
    if (node.op === 'nextDays') return between([today, addDays(today, (node.value as number) - 1)]);
    return node;
  };
  const resolveGroup = (group: FilterGroup): FilterGroup => ({ match: group.match, items: group.items.map(resolveNode) });
  return { version: data.version, root: resolveGroup(data.root) };
}
