import { html } from '@hidemikimura/vanji';
import { DateInput, Select } from '@hidemikimura/vanji-ui';
import { browserTimeZone, formatInstant, TimeZoneSelect } from '@hidemikimura/vanji-ui/datetime';
import { FormField, type Form } from '@hidemikimura/vanji-ui/form';
import type { ApplicantValues } from './applicant-form';
import { MEETING_ZONES } from './data';
import { resolveTime } from './schedule';

/** 次の面接の開始・終了・タイムゾーン。端末の設定と違う地域の予定なら、この端末での時刻も添える。 */
export const MeetingFields = (form: Form<ApplicantValues>, disabled: () => boolean) => {
  const input = () => form.values().meeting;
  const start = () => resolveTime(input().start, input().timeZone, input().startChoice);

  /** 2 回ある時刻（夏時間の終わり）のときだけ、どちらかを選ばせる */
  const Choice = (name: 'start' | 'end', label: string) => {
    const options = () => {
      const result = resolveTime(input()[name], input().timeZone, '');
      if (result.ok || result.reason !== 'ambiguous') return [];
      return [{ value: '', label: '選んでください' }, ...result.candidates.map(c => ({ value: c.choice, label: `${c.choice === 'earlier' ? '1 回目' : '2 回目'}（UTC${c.offset}）` }))];
    };
    const Shown = (isShown: boolean) =>
      isShown ? FormField({ field: form.field(`meeting.${name}Choice`), label }, (f, value) => Select({ ...f, options, disabled, value: () => value(), onChange: next => value.set(next as '' | 'earlier' | 'later') })) : null;
    return html`<div>${Shown(options().length > 0)}</div>`;
  };
  /** 日時や地域を変えたら、前の時刻で選んだ「何回目か」は使わない */
  const forget = (...names: ('start' | 'end')[]) => names.forEach(name => form.field(`meeting.${name}Choice`).value.set(''));
  const localNote = () => {
    const result = start();
    const here = browserTimeZone();
    return result.ok && here !== input().timeZone ? `この端末の時刻では ${formatInstant(result.instant, { timeZone: here })} に始まります` : '';
  };

  return html`<section aria-label="次の面接" class="recruiting-interviews">
    <h2>次の面接</h2>
    <div class="recruiting-fields">
      ${FormField({ field: form.field('meeting.timeZone'), label: 'タイムゾーン' }, (f, value) => TimeZoneSelect({ ...f, value, zones: MEETING_ZONES, disabled, onChange: () => forget('start', 'end') }))}
      <div>${FormField({ field: form.field('meeting.start'), label: '開始' }, (f, value) => DateInput({ ...f, value, time: true, disabled, onChange: () => forget('start') }))}${Choice('start', '開始は何回目か')}</div>
      <div>${FormField({ field: form.field('meeting.end'), label: '終了' }, (f, value) => DateInput({ ...f, value, time: true, disabled, onChange: () => forget('end') }))}${Choice('end', '終了は何回目か')}</div>
    </div>
    <p class="recruiting-status">${localNote()}</p>
  </section>`;
};
