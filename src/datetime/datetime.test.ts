import { html, signal } from '@hidemikimura/vanji';
import { afterEach, describe, expect, test } from 'vitest';
import { DateInput, en, Field, ja, setLocale } from '../index';
import { $, render } from '../test-utils';
import { browserTimeZone, formatInstant, formatLocal, isTimeZone, parseInstant, TimeZoneSelect, timeZoneOptions, toInstant, toLocalDateTime, zoneErrorText } from './index';

afterEach(() => setLocale(ja));
const TOKYO = 'Asia/Tokyo';
const NEW_YORK = 'America/New_York';
const ok = (local: string, zone: string, ambiguous?: 'earlier' | 'later') => {
  const result = toInstant(local, zone, { ambiguous });
  if (!result.ok) throw new Error(result.reason);
  return result.instant;
};

describe('地域の日時から、確定した時点へ', () => {
  test.each([
    ['2026-12-31T10:00', TOKYO, '2026-12-31T01:00:00.000Z'],
    ['2026-01-01T00:00', TOKYO, '2025-12-31T15:00:00.000Z'],
    ['2026-07-01T09:00', NEW_YORK, '2026-07-01T13:00:00.000Z'],
    ['2026-12-01T09:00', NEW_YORK, '2026-12-01T14:00:00.000Z'],
    ['2026-02-28T23:45', 'Asia/Kathmandu', '2026-02-28T18:00:00.000Z'],
    ['2026-06-01T00:00', 'Pacific/Kiritimati', '2026-05-31T10:00:00.000Z'],
    ['2026-06-01T12:00', 'UTC', '2026-06-01T12:00:00.000Z'],
    ['2024-02-29T12:00', 'Europe/London', '2024-02-29T12:00:00.000Z'],
  ])('%s %s → %s、逆も同じ', (local, zone, instant) => {
    expect(ok(local, zone)).toBe(instant);
    expect(toLocalDateTime(parseInstant(instant)!, zone)).toBe(local);
  });

  test('夏時間の始まりで存在しない時刻は、ずらさずに誤りにする', () => {
    expect(toInstant('2026-03-08T02:30', NEW_YORK)).toEqual({ ok: false, reason: 'gap' });
    expect(toInstant('2026-03-08T02:30', NEW_YORK, { ambiguous: 'later' })).toEqual({ ok: false, reason: 'gap' });
    expect([ok('2026-03-08T01:59', NEW_YORK), ok('2026-03-08T03:00', NEW_YORK)]).toEqual(['2026-03-08T06:59:00.000Z', '2026-03-08T07:00:00.000Z']);
    expect(toInstant('2026-03-29T01:30', 'Europe/London')).toMatchObject({ reason: 'gap' });
    expect(toInstant('2011-12-30T12:00', 'Pacific/Apia')).toMatchObject({ reason: 'gap' }); // 1 日まるごと無い
  });

  test('夏時間の終わりで 2 回ある時刻は、候補を返す。どちらかを選んだときだけ決まる', () => {
    expect(toInstant('2026-11-01T01:30', NEW_YORK)).toEqual({
      ok: false,
      reason: 'ambiguous',
      candidates: [
        { choice: 'earlier', instant: '2026-11-01T05:30:00.000Z', offset: '-04:00' },
        { choice: 'later', instant: '2026-11-01T06:30:00.000Z', offset: '-05:00' },
      ],
    });
    expect([ok('2026-11-01T01:30', NEW_YORK, 'earlier'), ok('2026-11-01T01:30', NEW_YORK, 'later')]).toEqual(['2026-11-01T05:30:00.000Z', '2026-11-01T06:30:00.000Z']);
    // 30 分だけ戻る地域
    expect(toInstant('2026-04-05T01:45', 'Australia/Lord_Howe')).toMatchObject({ reason: 'ambiguous', candidates: [{ offset: '+11:00' }, { offset: '+10:30' }] });
  });

  test.each(['', '2026-12-31', '2026-02-30T10:00', '2026-13-01T10:00', '2026-12-31T24:00', '2026-12-31T10:00Z', '2026-12-31T10:00+09:00', '2026-12-31 10:00', 'あ'])('日時でないもの（%s）は誤り', local => {
    expect(toInstant(local, TOKYO)).toEqual({ ok: false, reason: 'invalid' });
  });

  test.each(['', 'JST', 'Asia/Tokio', '+09:00', '東京'])('タイムゾーンでないもの（%s）は誤り', zone => {
    expect(isTimeZone(zone)).toBe(false);
    expect(toInstant('2026-12-31T10:00', zone)).toEqual({ ok: false, reason: 'time-zone' });
  });

  test('1 年分の毎時を、いくつかの地域で往復しても変わらない', () => {
    for (const zone of [NEW_YORK, 'Europe/London', 'Australia/Lord_Howe', 'America/St_Johns']) {
      for (let at = Date.UTC(2026, 0, 1); at < Date.UTC(2027, 0, 1); at += 3_600_000 * 7) {
        const instant = parseInstant(new Date(at).toISOString())!;
        const result = toInstant(toLocalDateTime(instant, zone), zone);
        expect(result.ok ? [result.instant] : result.reason === 'ambiguous' ? result.candidates.map(c => c.instant) : []).toContain(instant);
      }
    }
  });
});

describe('確定した時点の読み取り', () => {
  test('Z か時差の付いた ISO 形式だけを受け付け、UTC にそろえる', () => {
    expect(parseInstant('2026-12-31T01:00:00Z')).toBe('2026-12-31T01:00:00.000Z');
    expect(parseInstant('2026-12-31T10:00:00+09:00')).toBe('2026-12-31T01:00:00.000Z');
    expect(parseInstant('2026-12-31T01:00Z')).toBe('2026-12-31T01:00:00.000Z');
  });
  test.each(['', '2026-12-31', '2026-12-31T10:00', '2026-12-31T10:00:00', 'Thu, 31 Dec 2026 01:00:00 GMT', '2026-02-30T00:00:00Z', '2026-12-31T25:00:00Z', null, 0, new Date(0)])('%s は読まない（地域が決まらない）', value => {
    expect(parseInstant(value)).toBeUndefined();
  });
});

describe('表示', () => {
  const instant = parseInstant('2026-12-31T16:30:00Z')!;
  test('指定したタイムゾーンで出し、どこの時刻かを付ける', () => {
    expect(formatInstant(instant, { timeZone: TOKYO })).toMatch(/2027.*1.*1.*1:30.*JST/);
    expect(formatInstant(instant, { timeZone: NEW_YORK })).toMatch(/2026.*12.*31.*11:30.*GMT-5/);
    expect(formatInstant(instant, { timeZone: TOKYO, zone: false })).not.toMatch(/JST|GMT/);
    expect(formatInstant(instant, { timeZone: TOKYO, timeStyle: 'none', zone: false })).toBe('2027年1月1日');
  });
  test('言語の切り替えに従う', () => {
    setLocale(en);
    expect(formatInstant(instant, { timeZone: NEW_YORK })).toMatch(/Dec 31, 2026.*11:30.*EST/);
  });
  test('日付だけ・地域の日時は、時差を足し引きせずにそのまま出す', () => {
    expect(formatLocal('2026-12-31')).toMatch(/2026.*12.*31/);
    expect(formatLocal('2026-12-31T23:59')).toMatch(/2026.*12.*31.*23:59/);
    expect(formatLocal('')).toBe('');
    expect(formatLocal('2026-02-30')).toBe('');
  });
});

describe('TimeZoneSelect', () => {
  test('既定の一覧は、検索できる名前と時差を持つ', () => {
    const options = timeZoneOptions({ at: parseInstant('2026-07-01T00:00:00Z')! });
    const of = (value: string) => options.find(o => o.value === value)!;
    expect([of(TOKYO).label, of(NEW_YORK).label, of('UTC').label]).toEqual(['Asia/Tokyo（UTC+09:00）', 'America/New_York（UTC-04:00）', 'UTC（UTC+00:00）']);
    expect(timeZoneOptions({ zones: [NEW_YORK], at: parseInstant('2026-12-01T00:00:00Z')! })).toMatchObject([{ value: NEW_YORK, label: 'America/New_York（UTC-05:00）' }]);
    expect(options.every(o => isTimeZone(o.value))).toBe(true);
  });

  test('書き込めるシグナルとつながり、いまの値が一覧になくても選択肢に残る', () => {
    const value = signal('Asia/Katmandu');
    const host = render(() => Field({ label: 'タイムゾーン' }, f => TimeZoneSelect({ ...f, value, zones: [TOKYO, NEW_YORK] })));
    expect($<HTMLInputElement>(host, 'input').value).toContain('Asia/Katmandu');
    value.set(TOKYO);
    expect($<HTMLInputElement>(host, 'input').value).toBe('Asia/Tokyo（UTC+09:00）');
  });

  test('選んだあとに at が変わると、欄の時差も追従する', () => {
    const at = signal(parseInstant('2027-01-15T00:00:00Z')!);
    const value = signal(TOKYO);
    const host = render(() => TimeZoneSelect({ label: 'タイムゾーン', value, zones: [TOKYO, NEW_YORK], at }));
    value.set(NEW_YORK);
    expect($<HTMLInputElement>(host, 'input').value).toBe('America/New_York（UTC-05:00）');
    at.set(parseInstant('2027-07-15T00:00:00Z')!);
    expect($<HTMLInputElement>(host, 'input').value).toBe('America/New_York（UTC-04:00）');
  });

  test('DateInput の値の意味は変わらない（地域のない日時のまま）', () => {
    const value = signal('2026-12-31T10:00');
    const host = render(() => html`<div>${DateInput({ value, time: true, label: '開始' })}</div>`);
    expect([value(), $<HTMLInputElement>(host, 'input').value]).toEqual(['2026-12-31T10:00', '2026/12/31 10:00']);
  });

  test('ブラウザのタイムゾーンは、選んだ値としてだけ使う', () => {
    expect(isTimeZone(browserTimeZone())).toBe(true);
  });
});

test('誤りの文言を、項目の誤りとして使える', () => {
  const result = toInstant('2026-03-08T02:30', NEW_YORK);
  expect(result.ok ? '' : zoneErrorText(result.reason)).toContain('存在しない');
  setLocale(en);
  expect(zoneErrorText('ambiguous')).toContain('twice');
});

describe('扱う範囲（西暦 1〜9999 年）', () => {
  test('期限なしに使われる 9999-12-31 も変換でき、例外にならない', () => {
    for (const zone of ['UTC', 'Asia/Tokyo', 'America/New_York', 'Pacific/Kiritimati']) {
      const result = toInstant('9999-12-31T00:00', zone);
      expect(result.ok && toLocalDateTime(result.instant, zone)).toBe('9999-12-31T00:00');
    }
  });
  test('外に出る日時は、誤りにする', () => {
    expect(toInstant('9999-12-31T23:00', 'America/New_York')).toEqual({ ok: false, reason: 'invalid' });
    expect(toInstant('0000-06-01T10:00', 'UTC')).toEqual({ ok: false, reason: 'invalid' });
    expect(toInstant('0001-01-01T00:00', 'Asia/Tokyo')).toEqual({ ok: false, reason: 'invalid' });
    expect([parseInstant('9999-12-31T23:00-09:00'), parseInstant('0000-01-01T00:00+09:00')]).toEqual([undefined, undefined]);
    expect(toLocalDateTime('9999-12-31T23:00:00.000Z', 'Asia/Tokyo')).toBe('');
  });
});
