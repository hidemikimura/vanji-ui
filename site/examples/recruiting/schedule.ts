// 次の面接の予定。画面の値（地域の日時）と、保存する値（確定した時点）を行き来する。画面から分けておくと、単体でも試せる。
import { toInstant, toLocalDateTime, zoneErrorText, type AmbiguousChoice, type ToInstantResult } from '@hidemikimura/vanji-ui/datetime';
import type { Meeting } from './data';

/** 画面の値。DateInput の値は地域のない日時なので、必ず timeZone と組で持つ。 */
export interface MeetingInput {
  start: string;
  end: string;
  timeZone: string;
  /** 夏時間の終わりで 2 回ある時刻の、どちらか。ふだんは ''。 */
  startChoice: '' | AmbiguousChoice;
  endChoice: '' | AmbiguousChoice;
}
type MeetingField = 'start' | 'end' | 'timeZone';

export const resolveTime = (local: string, timeZone: string, choice: '' | AmbiguousChoice): ToInstantResult => toInstant(local, timeZone, { ambiguous: choice || undefined });
/** 保存した時点が 2 回ある時刻なら、どちらだったかを戻す（戻さないと、開いて保存しただけで 1 時間ずれる） */
const choiceOf = (instant: string, local: string, timeZone: string): '' | AmbiguousChoice => {
  const result = toInstant(local, timeZone);
  return !result.ok && result.reason === 'ambiguous' ? (result.candidates.find(c => c.instant === instant)?.choice ?? '') : '';
};

export const toMeetingInput = (meeting: Meeting | null, timeZone: string): MeetingInput => {
  if (!meeting) return { start: '', end: '', timeZone, startChoice: '', endChoice: '' };
  const [start, end] = [toLocalDateTime(meeting.startsAt, meeting.timeZone), toLocalDateTime(meeting.endsAt, meeting.timeZone)];
  return { start, end, timeZone: meeting.timeZone, startChoice: choiceOf(meeting.startsAt, start, meeting.timeZone), endChoice: choiceOf(meeting.endsAt, end, meeting.timeZone) };
};

/** 予定を入れていなければ誤りにしない。片方だけは誤り。 */
export const validateMeeting = (input: MeetingInput, issue: (field: MeetingField, message: string) => void): void => {
  if (!input.start && !input.end) return;
  const start = resolveTime(input.start, input.timeZone, input.startChoice);
  const end = resolveTime(input.end, input.timeZone, input.endChoice);
  if (!start.ok) issue(start.reason === 'time-zone' ? 'timeZone' : 'start', zoneErrorText(start.reason));
  if (!end.ok) issue(end.reason === 'time-zone' ? 'timeZone' : 'end', zoneErrorText(end.reason));
  // 前後は、確定した時点で比べる（時計が戻る日は、地域の日時の文字では逆になる）
  if (start.ok && end.ok && end.instant <= start.instant) issue('end', '終了は、開始より後にしてください');
};

/** 保存する値にする。検証を通ったあとに呼ぶ。 */
export const toMeeting = (input: MeetingInput): Meeting | null => {
  if (!input.start && !input.end) return null;
  const start = resolveTime(input.start, input.timeZone, input.startChoice);
  const end = resolveTime(input.end, input.timeZone, input.endChoice);
  if (!start.ok || !end.ok) throw new Error('検証していない予定は保存できません');
  return { startsAt: start.instant, endsAt: end.instant, timeZone: input.timeZone };
};
