// title: 面接の開始と終了を、地域を決めて入力し、確定した時点にして保存する
import { html, signal } from '@hidemikimura/vanji';
import { Button, DateInput, Select, Stack } from '@hidemikimura/vanji-ui';
import { browserTimeZone, formatInstant, TimeZoneSelect, toInstant, zoneErrorText, type AmbiguousChoice, type Instant } from '@hidemikimura/vanji-ui/datetime';
import { createForm, FormField } from '@hidemikimura/vanji-ui/form';

/** 画面の値。DateInput の値は地域のない日時なので、必ず timeZone と組で持つ。 */
interface Values {
  start: string;
  end: string;
  timeZone: string;
  /** 夏時間の終わりで 2 回ある時刻の、どちらか。ふだんは ''。 */
  startChoice: '' | AmbiguousChoice;
  endChoice: '' | AmbiguousChoice;
}
/** 保存するデータ。 */
interface Interview {
  startsAt: Instant;
  endsAt: Instant;
  timeZone: string;
}
const ZONES = ['Asia/Tokyo', 'Europe/London', 'America/New_York', 'UTC'];

const startOf = (v: Values) => toInstant(v.start, v.timeZone, { ambiguous: v.startChoice || undefined });
const endOf = (v: Values) => toInstant(v.end, v.timeZone, { ambiguous: v.endChoice || undefined });

export default () => {
  const saved = signal<Interview | undefined>(undefined);
  const form = createForm<Values>({
    initial: { start: '2026-11-01T01:30', end: '2026-11-01T03:00', timeZone: 'America/New_York', startChoice: '', endChoice: '' },
    showErrors: 'always',
    validate: (values, issue) => {
      const [start, end] = [startOf(values), endOf(values)];
      if (!start.ok) issue(start.reason === 'time-zone' ? 'timeZone' : 'start', zoneErrorText(start.reason));
      if (!end.ok) issue(end.reason === 'time-zone' ? 'timeZone' : 'end', zoneErrorText(end.reason));
      // 前後は、確定した時点で比べる（地域の日時の文字では、時計が戻る日に逆になる）
      if (start.ok && end.ok && end.instant <= start.instant) issue('end', '終了は、開始より後にしてください');
    },
    onSubmit: values => {
      const [start, end] = [startOf(values), endOf(values)];
      if (start.ok && end.ok) saved.set({ startsAt: start.instant, endsAt: end.instant, timeZone: values.timeZone });
    },
  });
  /** 2 回ある時刻のときだけ、どちらかを選ばせる */
  const Choice = (name: 'startChoice' | 'endChoice', local: () => string, label: string) => {
    const found = () => toInstant(local(), form.values().timeZone);
    const options = () => {
      const result = found();
      if (result.ok || result.reason !== 'ambiguous') return [];
      return [{ value: '', label: '選んでください' }, ...result.candidates.map(c => ({ value: c.choice, label: `${c.choice === 'earlier' ? '1 回目' : '2 回目'}（UTC${c.offset}）` }))];
    };
    const Field = (isShown: boolean) => (isShown ? FormField({ field: form.field(name), label }, (f, value) => Select({ ...f, options, value: () => value(), onChange: next => value.set(next as Values['startChoice']) })) : null);
    return html`<div>${Field(options().length > 0)}</div>`;
  };
  /** 日時や地域を変えたら、前の時刻で選んだ「何回目か」は使わない */
  const forget = (...names: ('startChoice' | 'endChoice')[]) => names.forEach(name => form.field(name).value.set(''));
  const show = (instant: Instant, timeZone: string) => formatInstant(instant, { timeZone });

  return html`<form novalidate @submit=${form.handleSubmit}>${Stack({}, [
    FormField({ field: form.field('timeZone'), label: 'タイムゾーン' }, (f, value) => TimeZoneSelect({ ...f, value, zones: ZONES, onChange: () => forget('startChoice', 'endChoice') })),
    FormField({ field: form.field('start'), label: '開始' }, (f, value) => DateInput({ ...f, value, time: true, onChange: () => forget('startChoice') })),
    Choice('startChoice', () => form.values().start, '開始は 1 回目と 2 回目のどちらか'),
    FormField({ field: form.field('end'), label: '終了' }, (f, value) => DateInput({ ...f, value, time: true, onChange: () => forget('endChoice') })),
    Choice('endChoice', () => form.values().end, '終了は 1 回目と 2 回目のどちらか'),
    html`<div>${Button({ type: 'submit', variant: 'primary' }, '保存する')}</div>`,
    html`<div role="status">${saved() ? html`<p>面接の地域: ${show(saved()!.startsAt, saved()!.timeZone)} 〜 ${show(saved()!.endsAt, saved()!.timeZone)}</p><p>この端末: ${show(saved()!.startsAt, browserTimeZone())}</p><p>保存するデータ: ${JSON.stringify(saved())}</p>` : ''}</div>`,
  ])}</form>`;
};
