// タイムゾーンのある日時。値は 3 種類あり、混ぜない。
//   確定した時点（Instant）      '2026-12-31T01:00:00.000Z'   世界のどこでも同じ瞬間
//   地域のない日時（DateInput）  '2026-12-31T10:00'           タイムゾーンと組にするまで、瞬間は決まらない
//   日付だけ                      '2026-12-31'                 瞬間ではない。時差で動かさない
// 計算は Intl だけで行う。端末のタイムゾーンは、どこでも暗黙に使わない。
import { currentLocale } from '../internal/i18n';

/** 確定した時点。UTC の ISO 形式（'2026-12-31T01:00:00.000Z'）。同じ形なので、文字のまま `<` で比べられる。 */
export type Instant = `${string}Z`;
/** 2 回ある時刻のうち、先か後か。 */
export type AmbiguousChoice = 'earlier' | 'later';
/** invalid: 日時の形でない・無い日付。time-zone: IANA の名前でない。gap: 夏時間などで存在しない。ambiguous: 2 回ある。 */
export type ZoneErrorReason = 'invalid' | 'time-zone' | 'gap' | 'ambiguous';
export interface InstantCandidate {
  choice: AmbiguousChoice;
  instant: Instant;
  /** UTC との時差（'-04:00'）。 */
  offset: string;
}
export type ToInstantResult = { ok: true; instant: Instant } | { ok: false; reason: Exclude<ZoneErrorReason, 'ambiguous'> } | { ok: false; reason: 'ambiguous'; candidates: readonly InstantCandidate[] };

/** 扱う範囲（西暦 1〜9999 年）。外は同じ長さの文字にならず、比べられない */
const MIN = Date.parse('0001-01-01T00:00:00.000Z');
const MAX = Date.parse('9999-12-31T23:59:59.999Z');
const isInRange = (at: number) => at >= MIN && at <= MAX;
const HOUR = 3_600_000;
const MINUTE = 60_000;
const LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const INSTANT = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/;
/** 時差の切り替わりをまたぐように、前後の時差も調べる（時差は最大 14 時間、切り替わりは最大 1 日） */
const PROBES = [-38, -24, -12, 0, 12, 24, 38].map(hours => hours * HOUR);

const formatters = new Map<string, Intl.DateTimeFormat>();
const formatterOf = (timeZone: string): Intl.DateTimeFormat => {
  const known = formatters.get(timeZone);
  if (known) return known;
  const made = new Intl.DateTimeFormat('en-US', { timeZone, calendar: 'gregory', numberingSystem: 'latn', hourCycle: 'h23', era: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  formatters.set(timeZone, made);
  return made;
};

/** IANA の名前（'Asia/Tokyo'・'UTC'）か。'JST' や '+09:00' は、夏時間などの決まりを持たないので認めない。 */
export function isTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || !/^(UTC$|[A-Za-z]+\/)/.test(value)) return false;
  try {
    return !!formatterOf(value);
  } catch {
    return false;
  }
}

/** その地域の日時を、UTC とみなした数にしたもの */
const wallTime = (at: number, timeZone: string): number => {
  const part = Object.fromEntries(formatterOf(timeZone).formatToParts(at).map(({ type, value }) => [type, value]));
  const year = part.era!.startsWith('B') ? 1 - Number(part.year) : Number(part.year);
  // Date.UTC は 0〜99 年を 1900 年代と読むので、年は別に入れる
  return new Date(Date.UTC(2000, 0, 1, Number(part.hour), Number(part.minute), Number(part.second))).setUTCFullYear(year, Number(part.month) - 1, Number(part.day));
};
const offsetAt = (at: number, timeZone: string) => wallTime(at, timeZone) - Math.floor(at / 1000) * 1000;
const toIso = (at: number) => new Date(at).toISOString() as Instant;
const formatOffset = (offset: number) => {
  const minutes = Math.round(Math.abs(offset) / MINUTE);
  return `${offset < 0 ? '-' : '+'}${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
};
/** 'YYYY-MM-DDTHH:mm' を UTC とみなした数。2 月 30 日のような、無い日時は undefined */
const parseLocal = (local: string): number | undefined => {
  if (!LOCAL.test(local)) return undefined;
  const at = Date.parse(`${local}:00Z`);
  return Number.isNaN(at) || !isInRange(at) || !new Date(at).toISOString().startsWith(local) ? undefined : at;
};

/**
 * サーバーなどから来た文字を、確定した時点にする。Z か時差（+09:00）の付いた ISO 形式だけを読み、UTC にそろえる。
 * 付いていないものは、どこの時刻か決まらないので undefined（端末のタイムゾーンで補わない）。
 */
export function parseInstant(value: unknown): Instant | undefined {
  const match = typeof value === 'string' ? INSTANT.exec(value) : null;
  if (!match || parseLocal(match[1]!) === undefined) return undefined;
  const at = Date.parse(match[2] ? match[0] : `${match[1]}:00${match[4]}`);
  return isInRange(at) ? toIso(at) : undefined;
}

/**
 * 地域の日時（DateInput の time の値）とタイムゾーンから、確定した時点を求める。
 * 夏時間の始まりで存在しない時刻は、ずらさずに誤り（gap）にする。終わりで 2 回ある時刻は、ambiguous で選んだときだけ決まる。
 */
export function toInstant(local: string, timeZone: string, options: { ambiguous?: AmbiguousChoice } = {}): ToInstantResult {
  const wall = parseLocal(local);
  if (wall === undefined) return { ok: false, reason: 'invalid' };
  if (!isTimeZone(timeZone)) return { ok: false, reason: 'time-zone' };
  const offsets = [...new Set(PROBES.map(probe => offsetAt(wall + probe, timeZone)))];
  const found = offsets.filter(offset => offsetAt(wall - offset, timeZone) === offset).sort((a, b) => b - a);
  const [first, second] = found;
  if (first === undefined) return { ok: false, reason: 'gap' };
  if (!found.every(offset => isInRange(wall - offset))) return { ok: false, reason: 'invalid' };
  if (second === undefined) return { ok: true, instant: toIso(wall - first) };
  if (options.ambiguous) return { ok: true, instant: toIso(wall - (options.ambiguous === 'earlier' ? first : second)) };
  return {
    ok: false,
    reason: 'ambiguous',
    candidates: [
      { choice: 'earlier', instant: toIso(wall - first), offset: formatOffset(first) },
      { choice: 'later', instant: toIso(wall - second), offset: formatOffset(second) },
    ],
  };
}

/** 確定した時点を、その地域の日時（DateInput の time の値）にする。秒は切り捨てる。西暦 1〜9999 年の外になるときは ''。 */
export const toLocalDateTime = (instant: Instant, timeZone: string): string => {
  const at = wallTime(Date.parse(instant), timeZone);
  return isInRange(at) ? toIso(at).slice(0, 16) : '';
};

/** その時点での、UTC との時差（'+09:00'）。夏時間のある地域では、時点によって変わる。 */
export const offsetOf = (instant: Instant, timeZone: string): string => formatOffset(offsetAt(Date.parse(instant), timeZone));

type Style = 'full' | 'long' | 'medium' | 'short' | 'none';
export interface FormatOptions {
  /** 日付の書き方（既定 medium。'none' で出さない）。 */
  dateStyle?: Style;
  /** 時刻の書き方（既定 short。'none' で出さない）。 */
  timeStyle?: Style;
}
export interface FormatInstantOptions extends FormatOptions {
  /** どこの時刻で出すか（IANA の名前）。端末に合わせるなら、browserTimeZone() を渡す。 */
  timeZone: string;
  /** どこの時刻かを後ろに付ける（'GMT+9' など。既定 true）。 */
  zone?: boolean;
}
const DATE_PARTS: Record<Style, Intl.DateTimeFormatOptions> = {
  full: { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' },
  long: { year: 'numeric', month: 'long', day: 'numeric' },
  medium: { year: 'numeric', month: 'short', day: 'numeric' },
  short: { year: 'numeric', month: 'numeric', day: 'numeric' },
  none: {},
};
const TIME_PARTS: Record<Style, Intl.DateTimeFormatOptions> = {
  full: { hour: 'numeric', minute: '2-digit', second: '2-digit' },
  long: { hour: 'numeric', minute: '2-digit', second: '2-digit' },
  medium: { hour: 'numeric', minute: '2-digit', second: '2-digit' },
  short: { hour: 'numeric', minute: '2-digit' },
  none: {},
};
const format = (at: number, timeZone: string, { dateStyle = 'medium', timeStyle = 'short' }: FormatOptions, extra: Intl.DateTimeFormatOptions = {}) =>
  new Intl.DateTimeFormat(currentLocale(), { ...DATE_PARTS[dateStyle], ...TIME_PARTS[timeStyle], ...extra, timeZone }).format(at);

/** 確定した時点を、指定したタイムゾーンで表示する文字にする。言語は setLocale に従う。 */
export const formatInstant = (instant: Instant, { timeZone, zone = true, ...style }: FormatInstantOptions): string => format(Date.parse(instant), timeZone, style, zone ? { timeZoneName: 'short' } : {});

/** 日付だけ（'2026-12-31'）や、地域のない日時（'2026-12-31T10:00'）を、時差で動かさずに表示する。正しくない値は ''。 */
export function formatLocal(value: string, options: FormatOptions = {}): string {
  const hasTime = value.includes('T');
  const at = parseLocal(hasTime ? value : `${value}T00:00`);
  return at === undefined ? '' : format(at, 'UTC', hasTime ? options : { ...options, timeStyle: 'none' });
}

/** この端末のタイムゾーン。最初の値の候補として使い、保存する値は利用者に見せて選んでもらう。 */
export const browserTimeZone = (): string => {
  const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();
  return isTimeZone(timeZone) ? timeZone : 'UTC';
};
