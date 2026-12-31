// 見本のためのモック。本物のアプリでは、同じ形の関数を fetch で書いて差し替える。
//
// テナントの分離・権限・検索できる項目の制限・一括操作の対象の決定は「サーバーの責任」。
// ここでは、サーバーが要求のたびに確かめて断るところまでをまねている。
//
// 動きを確かめるための URL の指定:
//   ?delay=1500            すべての通信の待ち時間（ミリ秒）
//   ?slowEmail=a@x.jp      このメールアドレスの重複確認だけを遅くする（応答の順序の逆転）
//   ?slowJob=sales        この求人の重複確認だけを遅くする（依存する項目を変えたときの、応答の順序の逆転）
//   ?slowTenant=aoba       このテナントの権限の取得だけを遅くする
//   ?fail=list,save,bulk,permissions   種類ごとに、最初の 1 回だけ失敗させる
//   ?conflict=1            最初の保存の直前に、ほかの人が保存したことにする
import type { SortState } from '@hidemikimura/vanji-ui';
import type { AccessData } from '@hidemikimura/vanji-ui/access';
import { parseFilter, type FilterData, type SavedFilter } from '@hidemikimura/vanji-ui/filter';
import type { SelectionRequest, TableRequest } from '@hidemikimura/vanji-ui/data-table';
import { parseInstant } from '@hidemikimura/vanji-ui/datetime';
import { FILTER_FIELDS, makeApplicants, ME, STATUSES, type Applicant, type ApplicantDetail, type ApplicantInput, type Status } from './data';
import { matches } from './match';

export type Action = 'edit' | 'create' | 'bulk' | 'export';
export type ListScope = { tenant: string; filter: FilterData };
export interface ListResult {
  rows: readonly Applicant[];
  total: number;
}
export type ApiErrorCode = 'forbidden' | 'notFound' | 'conflict' | 'invalid' | 'countChanged' | 'unavailable';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  /** invalid のときの、項目ごとの誤り（'interviews.0.score' など）。 */
  readonly fields: Record<string, string>;
  constructor(code: ApiErrorCode, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.code = code;
    this.fields = fields;
  }
}

const COUNTS: Record<string, number> = { aoba: 137, kohoku: 24, minato: 12 };
const READ_ONLY = new Set(['minato']);
const DEFAULT_DELAY = 200;
const SLOW_DELAY = 1500;
const MAX_KEYS = 1000;
const NG_INTERVIEWER = '退職者';

const compareBy = (sorts: readonly SortState[]) => (a: Applicant, b: Applicant) =>
  sorts.reduce((result, { key, direction }) => {
    if (result) return result;
    const [x, y] = [a, b].map(row => row[key as keyof Applicant]) as [string | number, string | number];
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'ja')) * (direction === 'ascending' ? 1 : -1);
  }, 0);

export function createRecruitingApi(search: string = location.search) {
  const params = new URLSearchParams(search);
  const delay = Number(params.get('delay') ?? DEFAULT_DELAY);
  const failures = new Set((params.get('fail') ?? '').split(','));
  let conflict = params.has('conflict');
  const database = new Map(Object.entries(COUNTS).map(([tenant, count]) => [tenant, makeApplicants(tenant, count)]));
  const savedFilters = new Map<string, readonly SavedFilter[]>();
  let nextId = 0;

  /** 通信の待ち時間。signal が中止されたら、fetch と同じように例外にする。 */
  const wait = (signal?: AbortSignal, ms = delay) =>
    new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, ms);
      signal?.addEventListener('abort', () => (clearTimeout(timer), reject(signal.reason)), { once: true });
    });
  const failOnce = (kind: string) => {
    if (failures.delete(kind)) throw new ApiError('unavailable', 'サーバーに接続できませんでした。時間をおいて、もう一度試してください。');
  };
  const rowsOf = (tenant: string) => {
    const rows = database.get(tenant);
    if (!rows) throw new ApiError('forbidden', 'このテナントを見る権限がありません。');
    return rows;
  };
  const assertCanWrite = (tenant: string) => {
    if (READ_ONLY.has(tenant)) throw new ApiError('forbidden', 'このテナントを編集する権限がありません。');
  };
  /** 画面から来た条件は信用しない。サーバーの側でも、項目・演算子・値を確かめる。 */
  const searchRows = (tenant: string, input: unknown) => {
    const parsed = parseFilter(input, { fields: FILTER_FIELDS });
    if (!parsed.ok) throw new ApiError('invalid', '検索条件が正しくありません。');
    return rowsOf(tenant).filter(row => matches(row, parsed.data.root, ME));
  };
  const find = (tenant: string, id: string) => {
    const found = rowsOf(tenant).find(row => row.id === id);
    if (!found) throw new ApiError('notFound', '応募者が見つかりません。');
    return found;
  };
  const replace = (tenant: string, next: ApplicantDetail) => {
    database.set(tenant, rowsOf(tenant).map(row => (row.id === next.id ? next : row)));
    return next;
  };
  const validate = (tenant: string, id: string | undefined, input: Partial<ApplicantInput>) => {
    const fields: Record<string, string> = {};
    if (rowsOf(tenant).some(row => row.id !== id && row.job === input.job && row.email === input.email)) fields.email = 'このメールアドレスは、同じ求人のほかの応募者が使っています。';
    input.interviews?.forEach((row, i) => {
      if (row.interviewer === NG_INTERVIEWER) fields[`interviews.${i}.interviewer`] = 'この面接官は、もう選べません。';
    });
    // 予定は、確定した時点として読めて、前後が正しいものだけを保存する
    const [startsAt, endsAt] = [parseInstant(input.meeting?.startsAt), parseInstant(input.meeting?.endsAt)];
    if (input.meeting && !(startsAt && endsAt && startsAt < endsAt)) fields['meeting.start'] = '面接の日時が正しくありません。';
    if (Object.keys(fields).length) throw new ApiError('invalid', '入力内容を確かめてください。', fields);
  };

  return {
    /** テナントごとの権限。AccessData の scope には、どのテナントの判定かを入れる。 */
    async permissions(tenant: string, signal?: AbortSignal): Promise<AccessData<Action>> {
      await wait(signal, params.get('slowTenant') === tenant ? SLOW_DELAY : delay);
      failOnce('permissions');
      const deny = { deny: '閲覧のみのテナントです。編集は管理者に依頼してください' };
      const decision = READ_ONLY.has(tenant) ? deny : true;
      return { scope: tenant, decisions: { edit: decision, create: decision, bulk: decision, export: READ_ONLY.has(tenant) ? 'hide' : { deny: '書き出しは、契約プランに含まれていません' } } };
    },

    async list({ scope, sorts, page, pageSize }: TableRequest<ListScope>, signal?: AbortSignal): Promise<ListResult> {
      await wait(signal);
      failOnce('list');
      const found = searchRows(scope.tenant, scope.filter).sort(compareBy(sorts));
      return { rows: found.slice((page - 1) * pageSize, page * pageSize), total: found.length };
    },

    async detail(tenant: string, id: string, signal?: AbortSignal): Promise<ApplicantDetail> {
      await wait(signal);
      return find(tenant, id);
    },

    /** 同じ求人の中で、メールアドレスが使われていないか（入力中の確認。保存のときにも確かめる）。 */
    async emailTaken(tenant: string, { email, job, exceptId }: { email: string; job: string; exceptId?: string }, signal: AbortSignal): Promise<boolean> {
      await wait(signal, params.get('slowEmail') === email || params.get('slowJob') === job ? SLOW_DELAY : delay);
      return rowsOf(tenant).some(row => row.id !== exceptId && row.job === job && row.email === email);
    },

    async update(tenant: string, id: string, version: number, input: ApplicantInput): Promise<ApplicantDetail> {
      await wait();
      failOnce('save');
      assertCanWrite(tenant);
      if (conflict) {
        conflict = false;
        const current = find(tenant, id);
        replace(tenant, { ...current, memo: 'ほかの人が書いたメモ', version: current.version + 1 });
      }
      const current = find(tenant, id);
      if (current.version !== version) throw new ApiError('conflict', 'ほかの人が先に保存しました。');
      validate(tenant, id, input);
      return replace(tenant, { ...current, ...input, interviews: input.interviews.map(row => ({ ...row, id: row.id || `new-${++nextId}` })), version: version + 1 });
    },

    async create(tenant: string, input: Pick<ApplicantInput, 'name' | 'email' | 'job'>): Promise<ApplicantDetail> {
      await wait();
      failOnce('save');
      assertCanWrite(tenant);
      validate(tenant, undefined, input);
      const [template] = makeApplicants(tenant, 1);
      const created: ApplicantDetail = { ...template!, ...input, id: `${tenant}-new-${++nextId}`, interviews: [], meeting: null, status: 'new' };
      database.set(tenant, [created, ...rowsOf(tenant)]);
      return created;
    },

    /** まとめてステータスを変える。対象は、サーバーがテナントの中で決め直す。変わった件数を返す。 */
    async bulkStatus(tenant: string, { selection, expectedCount }: SelectionRequest<FilterData>, status: Status): Promise<number> {
      await wait();
      failOnce('bulk');
      assertCanWrite(tenant);
      const keys = new Set(selection.mode === 'some' ? selection.keys : selection.except);
      if (keys.size > MAX_KEYS || !STATUSES.some(s => s.value === status)) throw new ApiError('invalid', '操作の内容が正しくありません。');
      const targets = selection.mode === 'all' ? searchRows(tenant, selection.query).filter(row => !keys.has(row.id)) : rowsOf(tenant).filter(row => keys.has(row.id));
      if (targets.length !== expectedCount) throw new ApiError('countChanged', `対象が ${expectedCount} 件から ${targets.length} 件に変わりました。一覧を確かめて、もう一度選んでください。`);
      const ids = new Set(targets.map(row => row.id));
      database.set(tenant, rowsOf(tenant).map(row => (ids.has(row.id) ? { ...row, status, version: row.version + 1 } : row)));
      return targets.length;
    },

    savedFilters: (tenant: string) => ({
      async list({ signal }: { signal: AbortSignal }) {
        await wait(signal);
        return savedFilters.get(tenant) ?? [];
      },
      async save(input: { name: string; data: FilterData }): Promise<SavedFilter> {
        await wait();
        const saved = { id: `f${++nextId}`, ...input };
        savedFilters.set(tenant, [...(savedFilters.get(tenant) ?? []), saved]);
        return saved;
      },
      async remove(id: string) {
        await wait();
        savedFilters.set(tenant, (savedFilters.get(tenant) ?? []).filter(item => item.id !== id));
      },
    }),
  };
}

export type RecruitingApi = ReturnType<typeof createRecruitingApi>;
