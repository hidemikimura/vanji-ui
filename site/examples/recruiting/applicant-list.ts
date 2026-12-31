import { effect, html, signal, when } from '@hidemikimura/vanji';
import { inject, resource } from '@hidemikimura/vanji/app';
import { Alert, Badge, Button, Dialog, EmptyState, Field, Pagination, Popover, Select, Stack, Table, toast } from '@hidemikimura/vanji-ui';
import { AccessButton } from '@hidemikimura/vanji-ui/access';
import { ColumnSettings, createColumns, createSelection, createTableQuery, SelectionBar, SortSettings, type ManagedColumn } from '@hidemikimura/vanji-ui/data-table';
import { createFilter, createSavedFilters, describeFilter, encodeFilter, FilterBuilder, isEmptyFilter, resolveFilter, SavedFilterBar, type FilterData } from '@hidemikimura/vanji-ui/filter';
import type { ListScope } from './api';
import { App } from './app-context';
import { FILTER_FIELDS, labelOf, OWNERS, STATUSES, tagLabel, TIME_ZONE, type Applicant, type Status } from './data';
import { NewApplicant } from './new-applicant';

const PAGE_SIZE = 20;
/** 列の設定の保存先。見本は端末に保存する。利用者ごとにサーバーへ保存してもよい。 */
const LAYOUT_KEY = 'recruiting.columns';
const messageOf = (error: unknown) => (error instanceof Error ? error.message : '');

const readLayout = (): unknown => {
  try {
    return JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? 'null');
  } catch {
    return undefined; // 壊れていれば、既定の列にする
  }
};

/** 一覧の画面。テナントが変わると、丸ごと作り直される（条件・選択・行が残らない）。 */
export const ApplicantList = (tenant: string) => {
  const { api, router, access } = inject(App);

  // ---- 検索条件（URL に入れて、再読み込みや共有で戻せるようにする） ----
  const filter = createFilter({ fields: FILTER_FIELDS, initial: new URLSearchParams(location.search).get('filter') ?? '' });
  const saved = createSavedFilters(filter, api.savedFilters(tenant));
  const syncUrl = () => void router.setQuery({ filter: isEmptyFilter(filter.applied()) ? null : encodeFilter(filter.applied()) }, { replace: true });
  // 相対的な日付は、検索した時点の日付に直す。一覧と一括操作で、同じ条件を使うため、1 つのシグナルに持つ
  const resolved = signal<FilterData>(filter.applied());
  effect(() => resolved.set(resolveFilter(filter.applied(), { now: new Date(), timeZone: TIME_ZONE })));

  // ---- 一覧（検索・並べ替え・ページ分けはサーバー） ----
  const query = createTableQuery<ListScope>({ scope: () => ({ tenant, filter: resolved() }), pageSize: PAGE_SIZE, sorts: [{ key: 'appliedAt', direction: 'descending' }] });
  const list = resource(() => query.request(), (request, abort) => api.list(request, abort), { keepData: () => true });
  const rows = () => list.data()?.rows ?? [];
  const total = () => list.data()?.total ?? 0;
  const loading = () => list.status() === 'loading' || list.status() === 'refreshing';
  const selection = createSelection<FilterData>({ owner: () => tenant, query: () => resolved() });

  // ---- 列 ----
  const COLUMNS: ManagedColumn<Applicant>[] = [
    { key: 'name', header: '名前', width: '10rem', rowHeader: true, required: true, pinned: 'start', sortable: true, cell: row => html`<a class="recruiting-link" href=${router.href('detail', { id: row.id })}>${row.name}</a>` },
    { key: 'status', header: 'ステータス', width: '8rem', sortable: true, cell: row => Badge({ size: 'sm', variant: row.status === 'hired' ? 'success' : row.status === 'rejected' ? 'neutral' : 'info' }, labelOf(STATUSES, row.status)) },
    { key: 'score', header: '評価', width: '6rem', align: 'end', sortable: true },
    { key: 'owner', header: '担当者', width: '9rem', sortable: true, cell: row => labelOf(OWNERS, row.owner) },
    { key: 'appliedAt', header: '応募日', width: '8rem', sortable: true },
    { key: 'email', header: 'メールアドレス', width: '18rem' },
    { key: 'tags', header: 'タグ', width: '10rem', hidden: true, cell: row => row.tags.map(tagLabel).join('・') },
  ];
  const columns = createColumns(COLUMNS, { initial: readLayout() });
  effect(() => localStorage.setItem(LAYOUT_KEY, JSON.stringify(columns.layout())));

  // ---- 一括操作 ----
  const confirming = signal(false);
  const running = signal(false);
  const nextStatus = signal<Status>('rejected');
  const bulkError = signal('');
  const count = () => selection.count(total());
  const runBulk = async () => {
    if (running() || !access.can('bulk')) return;
    running.set(true);
    bulkError.set('');
    try {
      const changed = await api.bulkStatus(tenant, selection.request(total()), nextStatus());
      selection.clear();
      toast.success(`${changed} 件を「${labelOf(STATUSES, nextStatus())}」にしました`);
    } catch (error) {
      bulkError.set(messageOf(error));
    } finally {
      running.set(false);
      confirming.set(false);
      list.refetch();
    }
  };

  const creating = signal(false);
  const reload = () => list.refetch();
  return html`<section class="recruiting-list" aria-label="応募者の一覧">
    ${SavedFilterBar({ saved, onApply: syncUrl })}
    ${FilterBuilder({ filter, onApply: syncUrl })}
    ${bulkError() ? Alert({ variant: 'danger', title: 'まとめて変更できませんでした' }, bulkError()) : null}
    <div class="recruiting-toolbar">
      <p role="status">${loading() ? '読み込み中…' : list.status() === 'ready' ? `${total()} 件` : ''}</p>
      <div class="recruiting-actions">
        ${Popover({ heading: '表の設定', placement: 'bottom-end', trigger: Button({ size: 'sm' }, '表の設定') }, Stack({ gap: 6 }, [ColumnSettings({ columns }), SortSettings({ columns: COLUMNS, sorts: query.sorts })]))}
        ${AccessButton({ access, action: 'export', size: 'sm' }, '書き出し')}
        ${AccessButton({ access, action: 'create', size: 'sm', variant: 'primary', onClick: () => creating.set(true) }, '応募者を追加')}
      </div>
    </div>
    ${SelectionBar({ selection, total, disabled: loading }, AccessButton({ access, action: 'bulk', size: 'sm', disabled: () => loading() || !count(), onClick: () => confirming.set(true) }, 'ステータスを変更'))}
    ${when(
      list.status() === 'error',
      EmptyState({ heading: '読み込めませんでした', description: () => messageOf(list.error()), actions: Button({ onClick: list.refetch }, 'もう一度読み込む') }),
      Table({
        label: '応募者',
        columns: COLUMNS,
        columnState: columns,
        rows,
        sorts: query.sorts,
        selectable: true,
        ...selection.bind(() => rows().map(row => row.id)),
        loading,
        disabled: () => loading() || running(),
        stickyHeader: true,
        maxHeight: '32rem',
        empty: '条件に合う応募者はいません。条件を変えるか、クリアしてください。',
      }),
    )}
    ${Pagination({ page: query.page, total, pageSize: PAGE_SIZE, disabled: () => loading() || running() })}
    ${Dialog(
      {
        open: confirming,
        alert: true,
        heading: () => `${count()} 件のステータスを変更しますか？`,
        onCloseRequest: () => !running(),
        footer: [Button({ disabled: running, onClick: () => confirming.set(false) }, 'キャンセル'), Button({ variant: 'primary', loading: running, onClick: () => void runBulk() }, '変更する')],
      },
      Stack({}, [
        html`<p>${() => (selection.isAll() ? `対象: ${describeFilter(filter.applied(), filter.config)}` : `対象: 選んだ ${count()} 件`)}</p>`,
        Field({ label: '新しいステータス' }, f => Select({ ...f, value: () => nextStatus(), options: STATUSES, onChange: value => nextStatus.set(value as Status) })),
      ]),
    )}
    ${NewApplicant(tenant, creating, reload)}
  </section>`;
};
