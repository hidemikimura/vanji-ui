// 応募者のフォームの検証と、サーバーの誤りの変換。画面から分けておくと、単体でも試せる。
import { FormSubmitError, type FormCheck } from '@hidemikimura/vanji-ui/form';
import { ApiError, type RecruitingApi } from './api';
import { TIME_ZONE, type ApplicantDetail, type ApplicantInput } from './data';
import { toMeeting, toMeetingInput, validateMeeting, type MeetingInput } from './schedule';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_SCORE = 100;
/** 詳細の画面の値。日時だけが、保存する形と違う。 */
export type ApplicantValues = Omit<ApplicantInput, 'meeting'> & { meeting: MeetingInput };
export const toValues = ({ name, email, job, owner, status, score, memo, interviews, meeting }: ApplicantDetail): ApplicantValues => ({ name, email, job, owner, status, score, memo, interviews, meeting: toMeetingInput(meeting, TIME_ZONE) });
export const toInput = (values: ApplicantValues): ApplicantInput => ({ ...values, meeting: toMeeting(values.meeting) });

type Contact = Pick<ApplicantInput, 'name' | 'email'>;

export const validateContact = (values: Contact, issue: (path: 'name' | 'email', message: string) => void) => {
  if (!values.name.trim()) issue('name', '名前を入力してください');
  if (!EMAIL.test(values.email)) issue('email', 'メールアドレスの形で入力してください');
};

export const validateApplicant = (values: ApplicantValues, issue: (path: 'name' | 'email' | 'score' | 'interviews' | `meeting.${'start' | 'end' | 'timeZone'}` | `interviews.${number}.${'date' | 'interviewer' | 'score'}`, message: string) => void) => {
  validateContact(values, issue);
  validateMeeting(values.meeting, (field, message) => issue(`meeting.${field}`, message));
  // 項目どうしの検証: 採用にするには、面接の記録が要る
  if (values.status === 'hired' && !values.interviews.length) issue('interviews', '採用にするには、面接の記録を 1 件以上入れてください');
  values.interviews.forEach((row, i) => {
    if (!row.date) issue(`interviews.${i}.date`, '日付を入力してください');
    if (!row.interviewer.trim()) issue(`interviews.${i}.interviewer`, '面接官を入力してください');
    const score = Number(row.score);
    if (!row.score.trim() || !(score >= 0 && score <= MAX_SCORE)) issue(`interviews.${i}.score`, `0 〜 ${MAX_SCORE} で入力してください`);
  });
};

/** 同じ求人の中での重複確認。求人だけを変えても、確かめ直す。最後の判断は、保存のときにサーバーがする。 */
export const uniqueEmail = <T extends Pick<ApplicantInput, 'email' | 'job'>>(api: RecruitingApi, tenant: string, exceptId?: string) =>
  ({
    dependsOn: ['job'],
    run: async (email, { values, signal }) => ((await api.emailTaken(tenant, { email, job: values.job, exceptId }, signal)) ? 'このメールアドレスは、同じ求人のほかの応募者が使っています' : ''),
  }) satisfies FormCheck<T, string, 'job'>;

/** API の失敗を、フォームの誤りにする。項目の誤りは項目に、ほかは全体に出る。 */
export const toFormError = (error: unknown): never => {
  if (!(error instanceof ApiError)) throw error;
  throw new FormSubmitError({ fields: error.fields, form: error.message });
};
