import { each, html, signal, untrack, when } from '@hidemikimura/vanji';
import { inject, resource } from '@hidemikimura/vanji/app';
import { Alert, Button, DateInput, EmptyState, Input, Select, Skeleton, Stack, Textarea, toast } from '@hidemikimura/vanji-ui';
import { AccessButton, AccessGate } from '@hidemikimura/vanji-ui/access';
import { createDraft, DraftBar } from '@hidemikimura/vanji-ui/draft';
import { createForm, FormField, type FormRow } from '@hidemikimura/vanji-ui/form';
import { ApiError } from './api';
import { App } from './app-context';
import { toFormError, toInput, toValues, uniqueEmail, validateApplicant, type ApplicantValues } from './applicant-form';
import { JOBS, ME, OWNERS, STATUSES, type ApplicantDetail, type Interview } from './data';
import { MeetingFields } from './meeting-fields';

/** 下書きにする項目と、その名前。書いた項目だけが、端末に残る。 */
const DRAFT_LABELS = { name: '名前', email: 'メールアドレス', job: '応募した求人', owner: '担当者', status: 'ステータス', score: '評価', memo: 'メモ', interviews: '面接の記録', meeting: '次の面接' } as const;
const DRAFT_FIELDS = Object.keys(DRAFT_LABELS) as (keyof typeof DRAFT_LABELS)[];
const BLANK: Interview = { id: '', date: '', interviewer: '', score: '' };

/** 詳細の画面。読み込めたら、その値でフォームを作る。 */
export const ApplicantScreen = (tenant: string, id: string) => {
  const { api, router } = inject(App);
  const detail = resource(() => id, (key, abort) => api.detail(tenant, key, abort));
  const back = () => void router.navigate('/');
  return html`<section class="recruiting-detail" aria-label="応募者の詳細">
    <div>${Button({ size: 'sm', onClick: back }, '← 一覧へ戻る')}</div>
    ${when(detail.status() === 'loading', html`<div role="status" aria-label="読み込み中">${Skeleton({ lines: 6 })}</div>`)}
    ${when(detail.status() === 'error', EmptyState({ heading: '表示できませんでした', description: () => (detail.error() as Error | undefined)?.message ?? '', actions: Button({ onClick: detail.refetch }, 'もう一度読み込む') }))}
    ${when(detail.data(), () => ApplicantForm(tenant, untrack(() => detail.data()!)))}
  </section>`;
};

const InterviewRow = (row: () => FormRow<Interview>, disabled: () => boolean) => {
  const { field, remove, move, index } = untrack(row);
  const number = () => index() + 1;
  return html`<fieldset class="recruiting-interview">
    <legend>面接 ${number()}</legend>
    ${FormField({ field: field('date'), label: '日付' }, (f, value) => DateInput({ ...f, value, disabled }))}
    ${FormField({ field: field('interviewer'), label: '面接官' }, (f, value) => Input({ ...f, value, disabled }))}
    ${FormField({ field: field('score'), label: '点数' }, (f, value) => Input({ ...f, value, inputmode: 'numeric', disabled }))}
    <div class="recruiting-row-actions">
      ${Button({ size: 'sm', label: () => `面接 ${number()} を上へ`, disabled, onClick: () => move(-1) }, '↑')}
      ${Button({ size: 'sm', label: () => `面接 ${number()} を下へ`, disabled, onClick: () => move(1) }, '↓')}
      ${Button({ size: 'sm', label: () => `面接 ${number()} を削除`, disabled, onClick: remove }, '削除')}
    </div>
  </fieldset>`;
};

const ApplicantForm = (tenant: string, initial: ApplicantDetail) => {
  const { api, guard, drafts, access } = inject(App);
  /** 保存の土台にした版。入力欄には出さないので、フォームの値には入れない。 */
  const version = signal(initial.version);
  const conflicted = signal(false);

  const form = createForm<ApplicantValues>({
    initial: toValues(initial),
    validate: validateApplicant,
    checks: { email: uniqueEmail(api, tenant, initial.id) },
    onSubmit: async (values, { signal: abort }) => {
      const saved = await api.update(tenant, initial.id, version(), toInput(values)).catch(error => {
        conflicted.set(error instanceof ApiError && error.code === 'conflict');
        return toFormError(error);
      });
      if (abort.aborted) return undefined; // 取り消したあと（別のテナントに移ったなど）は、何も出さない
      version.set(saved.version);
      toast.success(`${saved.name} さんを保存しました`);
      return toValues(saved);
    },
  });
  guard.register(form, { name: `${initial.name} さんの詳細` });
  // テナントやレコードが変わると、この部品ごと作り直される。scope も、そのたびに決まる
  const draft = createDraft(form, { store: drafts, scope: { tenant, user: ME, form: 'applicant', record: initial.id }, fields: DRAFT_FIELDS, version: 1 });

  /** 先に保存された内容を土台にし、自分の変更はその上に残す。 */
  const takeLatest = async () => {
    try {
      const latest = await api.detail(tenant, initial.id);
      form.rebase(toValues(latest));
      version.set(latest.version);
      conflicted.set(false);
      toast.info('最新の内容を取り込みました。確かめてから、もう一度保存してください');
    } catch {
      toast.danger('最新の内容を読み込めませんでした');
    }
  };

  const interviews = form.list('interviews');
  const score = form.field('score').value;
  return AccessGate({ access, action: 'edit' }, gate => {
    const locked = () => gate.disabled() || form.saving();
    return html`<form novalidate @submit=${form.handleSubmit} class="recruiting-form" aria-describedby=${gate.describedBy() ?? null}>
      <div role="alert">${form.error() ? Alert({ variant: 'danger' }, form.error()) : null}</div>
      ${conflicted() ? html`<div>${Button({ onClick: () => void takeLatest() }, '最新の内容を取り込む')}</div>` : null}
      ${DraftBar({ draft, labels: DRAFT_LABELS })}
      <div class="recruiting-fields">
        ${FormField({ field: form.field('name'), label: '名前', required: true }, (f, value) => Input({ ...f, value, disabled: locked }))}
        ${FormField({ field: form.field('email'), label: 'メールアドレス', required: true }, (f, value) => Input({ ...f, type: 'email', value, disabled: locked }))}
        ${FormField({ field: form.field('job'), label: '応募した求人' }, (f, value) => Select({ ...f, value, options: JOBS, disabled: locked }))}
        ${FormField({ field: form.field('status'), label: 'ステータス' }, (f, value) => Select({ ...f, value, options: STATUSES, disabled: locked }))}
        ${FormField({ field: form.field('owner'), label: '担当者' }, (f, value) => Select({ ...f, value, options: OWNERS, disabled: locked }))}
        ${FormField({ field: form.field('score'), label: '評価', hint: '0 〜 100' }, f => Input({ ...f, type: 'number', min: 0, max: 100, value: () => String(score()), disabled: locked, onChange: text => score.set(Number(text)) }))}
      </div>
      ${FormField({ field: form.field('memo'), label: 'メモ' }, (f, value) => Textarea({ ...f, value, disabled: locked }))}
      ${MeetingFields(form, locked)}
      <section aria-label="面接の記録" class="recruiting-interviews">
        <h2>面接の記録</h2>
        ${interviews.error() ? html`<p role="alert" class="recruiting-error">${interviews.error()}</p>` : null}
        ${each(interviews.rows(), row => InterviewRow(() => row, locked), { key: 'key' })}
        <div>${Button({ size: 'sm', disabled: locked, onClick: () => interviews.append(BLANK) }, '面接を追加')}</div>
      </section>
      ${Stack({ direction: 'horizontal', gap: 2, wrap: true }, [
        AccessButton({ access, action: 'edit', type: 'submit', variant: 'primary', loading: form.saving, disabled: () => !form.dirty() }, '保存する'),
        Button({ disabled: () => !form.dirty() || form.saving(), onClick: () => form.reset() }, '変更を取り消す'),
        html`<p role="status" class="recruiting-status">${form.dirty() ? '保存していない変更があります' : ''}</p>`,
      ])}
    </form>`;
  });
};
