/** 日付は 'YYYY-MM-DD' の文字列で扱う（タイムゾーンの影響を受けないように）。 */
export type IsoDate = string;

export interface DateTimeParts {
  date: IsoDate;
  time?: string;
}

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

export const toIso = (year: number, month: number, day: number): IsoDate => `${pad(year, 4)}-${pad(month)}-${pad(day)}`;

export const fromIso = (iso: IsoDate): { year: number; month: number; day: number } => {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
};

export const isValidDate = (year: number, month: number, day: number): boolean => {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1) return false;
  return day <= daysInMonth(year, month);
};

export const daysInMonth = (year: number, month: number): number => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** 曜日（0 = 日曜）。 */
export const weekday = (iso: IsoDate): number => {
  const { year, month, day } = fromIso(iso);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
};

export const addDays = (iso: IsoDate, days: number): IsoDate => {
  const { year, month, day } = fromIso(iso);
  const d = new Date(Date.UTC(year, month - 1, day + days));
  return toIso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
};

/** 月を足す（日は、その月の末日を超えないようにする）。 */
export const addMonths = (iso: IsoDate, months: number): IsoDate => {
  const { year, month, day } = fromIso(iso);
  const index = year * 12 + (month - 1) + months;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return toIso(y, m, Math.min(day, daysInMonth(y, m)));
};

export const todayIso = (now = new Date()): IsoDate => toIso(now.getFullYear(), now.getMonth() + 1, now.getDate());

export const clampDate = (iso: IsoDate, min?: IsoDate, max?: IsoDate): IsoDate => (min && iso < min ? min : max && iso > max ? max : iso);

/** 月の表（週ごとの行）。前後の月の日は null。 */
export function monthGrid(year: number, month: number, firstDayOfWeek: number): (IsoDate | null)[][] {
  const first = toIso(year, month, 1);
  const lead = (weekday(first) - firstDayOfWeek + 7) % 7;
  const cells: (IsoDate | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= daysInMonth(year, month); day++) cells.push(toIso(year, month, day));
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

const TIME = /^(\d{1,2})\s*(?::|時)\s*(\d{1,2})?\s*分?$/;

export const normalizeTime = (text: string): string | undefined => {
  const match = TIME.exec(text.trim());
  if (!match) return undefined;
  const hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  return hour <= 23 && minute <= 59 ? `${pad(hour)}:${pad(minute)}` : undefined;
};

const DATE_PATTERNS: RegExp[] = [
  /^(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})\s*日?/,
  /^(\d{4})(\d{2})(\d{2})/,
];

/**
 * 入力された 1 つの日付（と時刻）を読む。'2026/9/29'・'2026-09-29'・'2026年9月29日'・'20260929'・'2026/09/29 14:30'・'14時30分'・全角。
 * 読めなければ undefined。
 */
export function parseDateTime(input: string): DateTimeParts | undefined {
  const text = input.normalize('NFKC').trim();
  for (const pattern of DATE_PATTERNS) {
    const match = pattern.exec(text);
    if (!match) continue;
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    if (!isValidDate(year, month, day)) return undefined;
    const rest = text.slice(match[0].length).replace(/^[\sT]+/, '');
    if (!rest) return { date: toIso(year, month, day) };
    const time = normalizeTime(rest);
    return time ? { date: toIso(year, month, day), time } : undefined;
  }
  return undefined;
}

const RANGE_SEPARATOR = /\s*(?:〜|~|～|–|—|\s-\s)\s*/;

/** 期間の入力（'2026/09/01 〜 2026/09/10'）を開始と終了に分けて読む。 */
export function parseRange(input: string): [DateTimeParts, DateTimeParts] | undefined {
  const parts = input.normalize('NFKC').split(RANGE_SEPARATOR).filter(Boolean);
  if (parts.length !== 2) return undefined;
  const start = parseDateTime(parts[0]);
  const end = parseDateTime(parts[1]);
  return start && end ? [start, end] : undefined;
}

/** 値の書式（'YYYY-MM-DD' または 'YYYY-MM-DDTHH:mm'）にする。 */
export const toValue = (parts: DateTimeParts, withTime: boolean): string => (withTime ? `${parts.date}T${parts.time ?? '00:00'}` : parts.date);

/** 値（'YYYY-MM-DD' / 'YYYY-MM-DDTHH:mm'）を読む。 */
export const fromValue = (value: string): DateTimeParts | undefined => {
  const match = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?$/.exec(value.trim());
  if (!match) return undefined;
  const { year, month, day } = fromIso(match[1]);
  return isValidDate(year, month, day) ? { date: match[1], time: match[2] } : undefined;
};

/** 表示用の書式（ja なら 2026/09/29 14:30）。 */
export function formatDateTime(parts: DateTimeParts, locale: string, withTime: boolean): string {
  const { year, month, day } = fromIso(parts.date);
  const date = new Intl.DateTimeFormat(locale, { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
  return withTime ? `${date} ${parts.time ?? '00:00'}` : date;
}

export const monthLabel = (year: number, month: number, locale: string): string =>
  new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1)));

export const weekdayLabels = (locale: string, firstDayOfWeek: number, style: 'short' | 'narrow' | 'long' = 'short'): string[] =>
  Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale, { weekday: style, timeZone: 'UTC' }).format(new Date(Date.UTC(2023, 0, 1 + ((i + firstDayOfWeek) % 7)))));
