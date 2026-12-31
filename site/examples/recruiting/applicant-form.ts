// 応募者のフォームの検証と、サーバーの誤りの変換。画面から分けておくと、単体でも試せる。
import { FormSubmitError } from '@hidemikimura/vanji-ui/form';
import { ApiError } from './api';
import type { ApplicantInput } from './data';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_SCORE = 100;
type Contact = Pick<ApplicantInput, 'name' | 'email'>;

export const validateContact = (values: Contact, issue: (path: 'name' | 'email', message: string) => void) => {
  if (!values.name.trim()) issue('name', '名前を入力してください');
  if (!EMAIL.test(values.email)) issue('email', 'メールアドレスの形で入力してください');
};

export const validateApplicant = (values: ApplicantInput, issue: (path: 'name' | 'email' | 'score' | 'interviews' | `interviews.${number}.${'date' | 'interviewer' | 'score'}`, message: string) => void) => {
  validateContact(values, issue);
  // 項目どうしの検証: 採用にするには、面接の記録が要る
  if (values.status === 'hired' && !values.interviews.length) issue('interviews', '採用にするには、面接の記録を 1 件以上入れてください');
  values.interviews.forEach((row, i) => {
    if (!row.date) issue(`interviews.${i}.date`, '日付を入力してください');
    if (!row.interviewer.trim()) issue(`interviews.${i}.interviewer`, '面接官を入力してください');
    const score = Number(row.score);
    if (!row.score.trim() || !(score >= 0 && score <= MAX_SCORE)) issue(`interviews.${i}.score`, `0 〜 ${MAX_SCORE} で入力してください`);
  });
};

/** API の失敗を、フォームの誤りにする。項目の誤りは項目に、ほかは全体に出る。 */
export const toFormError = (error: unknown): never => {
  if (!(error instanceof ApiError)) throw error;
  throw new FormSubmitError({ fields: error.fields, form: error.message });
};
