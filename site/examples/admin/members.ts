// title: メンバー管理（一覧・検索・詳細・編集）
// frame: 860
import { html, onCleanup, signal, when } from '@hidemikimura/vanji';
import { Alert, Badge, Button, DescriptionList, Dialog, Drawer, EmptyState, Field, Input, Pagination, Select, Skeleton, Stack, Table, Textarea, type TableColumn } from '@hidemikimura/vanji-ui';
import { PAGE_SIZE, TENANTS, type Member, type Role, type Status } from './members-api';
import { createMembersStore, type MembersStore } from './members-store';
import './members.css';

const ROLES = [
  { value: 'admin', label: '管理者' },
  { value: 'editor', label: '編集者' },
  { value: 'viewer', label: '閲覧のみ' },
];
const STATUSES = [
  { value: 'active', label: '利用中' },
  { value: 'suspended', label: '利用停止' },
];
const ALL = { value: '', label: 'すべて' };
const roleLabel = (role: Role) => ROLES.find(r => r.value === role)!.label;
const StatusBadge = (status: Status) => Badge({ variant: status === 'active' ? 'success' : 'neutral', dot: true, size: 'sm' }, status === 'active' ? '利用中' : '利用停止');

/** 画面の幅を、シグナルとして読む。 */
function mediaQuery(query: string) {
  const media = window.matchMedia?.(query);
  const matches = signal(media?.matches ?? true);
  const update = () => matches.set(media.matches);
  media?.addEventListener('change', update);
  onCleanup(() => media?.removeEventListener('change', update));
  return matches;
}

/** 濃紺の帯。data-vj-scheme="dark" を付けると、中の Field・Select の文字・枠・フォーカスの色が、濃い背景用に切り替わる。 */
const TenantBar = (store: MembersStore) => {
  const onChange = (value: string, event: Event) => {
    store.switchTenant(value);
    // 未保存の確認で止まったときは、選択欄の表示を今のテナントに戻す
    (event.target as HTMLSelectElement).value = store.tenant();
  };
  return html`<header class="members-bar" data-vj-scheme="dark">
    <h1>メンバー管理</h1>
    ${Field({ label: 'テナント', class: 'members-tenant' }, f => Select({ ...f, value: () => store.tenant(), options: TENANTS, disabled: store.writing, onChange }))}
  </header>`;
};

const SearchForm = (store: MembersStore) => html`<search class="members-search">
  ${Field({ label: '名前・メールアドレス', class: 'members-keyword' }, f => Input({ ...f, type: 'search', value: store.keyword, onInput: store.typeKeyword }))}
  ${Field({ label: '権限' }, f => Select({ ...f, value: () => store.criteria().role, options: [ALL, ...ROLES], onChange: role => store.search({ role: role as Role | '' }) }))}
  ${Field({ label: '状態' }, f => Select({ ...f, value: () => store.criteria().status, options: [ALL, ...STATUSES], onChange: status => store.search({ status: status as Status | '' }) }))}
  ${Button({ onClick: store.clearSearch, disabled: () => !store.filtered() && !store.keyword() }, '条件をクリア')}
</search>`;

/** 列は最初の 1 回だけ読まれるので、幅ごとに別の表を作る。行を開く操作はボタンにする（キーボードでも届くように）。 */
const MemberTable = (store: MembersStore, wide: boolean) => {
  const name: TableColumn<Member> = {
    key: 'name',
    header: '名前',
    sortable: true,
    rowHeader: true,
    cell: m => html`<button type="button" class="members-open" aria-pressed=${store.openId() === m.id ? 'true' : 'false'} ?disabled=${store.writing()} @click=${() => store.openDetail(m.id)}>${m.name}</button>${wide ? null : html`<span class="members-sub">${m.email}</span>`}`,
  };
  const status: TableColumn<Member> = { key: 'status', header: '状態', width: '7rem', cell: m => StatusBadge(m.status) };
  const columns = wide
    ? [name, { key: 'email', header: 'メールアドレス', sortable: true }, { key: 'role', header: '権限', width: '7rem', cell: (m: Member) => roleLabel(m.role) }, status]
    : [name, status];
  const loading = () => store.phase() === 'loading';
  return Table({
    label: 'メンバー',
    columns,
    rows: () => store.list().rows,
    selectable: true,
    selected: store.selected,
    sort: () => store.criteria().sort,
    onSort: sort => store.search({ sort }),
    loading, // 見た目と読み上げだけ
    disabled: () => loading() || store.writing(), // 操作を止める
    empty: () => (store.filtered() ? '条件に合うメンバーはいません。条件を変えるか、クリアしてください。' : 'メンバーはまだいません。'),
  });
};

const MemberList = (store: MembersStore, wide: () => boolean) => {
  const confirming = signal(false);
  const suspend = async () => {
    await store.suspendSelected();
    confirming.set(false);
  };
  const available = () => store.phase() === 'loading' || store.phase() === 'ready';
  return html`<section class="members-list" aria-label="メンバーの一覧">
    ${SearchForm(store)}
    ${store.bulkError() ? Alert({ variant: 'danger', title: '利用停止にできませんでした' }, store.bulkError()) : null}
    ${when(available(), html`<div class="members-table">
      <div class="members-toolbar">
        <p role="status">${store.phase() === 'loading' ? '読み込み中…' : `${store.list().total} 名`}${store.selected().length ? `（${store.selected().length} 名を選択）` : ''}</p>
        ${Button({ variant: 'danger', size: 'sm', disabled: () => !store.selected().length || !store.list().canEdit || store.writing(), onClick: () => confirming.set(true) }, '利用停止にする')}
      </div>
      ${when(wide(), MemberTable(store, true), MemberTable(store, false))}
      ${Pagination({ page: () => store.criteria().page, total: () => store.list().total, pageSize: PAGE_SIZE, disabled: () => store.phase() === 'loading' || store.writing(), onChange: page => store.search({ page }) })}
    </div>`)}
    ${when(store.phase() === 'forbidden', EmptyState({ heading: '表示する権限がありません', description: () => `${store.listError()} 必要なときは、テナントの管理者に連絡してください。` }))}
    ${when(store.phase() === 'error', EmptyState({ heading: '読み込めませんでした', description: store.listError, actions: Button({ onClick: () => void store.reload() }, 'もう一度読み込む') }))}
    ${Dialog(
      {
        open: confirming,
        alert: true,
        heading: 'メンバーを利用停止にしますか？',
        onCloseRequest: () => !store.suspending(),
        footer: [Button({ disabled: store.suspending, onClick: () => confirming.set(false) }, 'キャンセル'), Button({ variant: 'danger', loading: store.suspending, onClick: suspend }, '利用停止にする')],
      },
      () => `選んだ ${store.selected().length} 名は、ログインできなくなります。`,
    )}
  </section>`;
};

const EditForm = (store: MembersStore) => {
  const { draft } = store;
  const readonly = !store.list().canEdit;
  let form!: HTMLFormElement;
  const submit = async (event: Event) => {
    event.preventDefault();
    await store.save();
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  };
  return html`<form novalidate ref=${(el: HTMLFormElement) => (form = el)} @submit=${submit}>
    ${Stack({ gap: 4 }, [
      () => (store.saveError() ? Alert({ variant: 'danger', title: '保存できませんでした' }, () => `${store.saveError()} 入力した内容は残っています。`) : null),
      readonly ? Alert({ variant: 'info' }, 'このテナントでは閲覧だけができます。') : null,
      DescriptionList({ items: () => [{ label: '状態', value: StatusBadge(store.original()?.status ?? 'active') }, { label: '版', value: String(store.original()?.version ?? '') }] }),
      Field({ label: '名前', required: true, error: store.nameError }, f => Input({ ...f, value: draft.name, readonly })),
      Field({ label: 'メールアドレス', required: true, error: store.emailError }, f => Input({ ...f, type: 'email', value: draft.email, readonly })),
      Field({ label: '権限', hint: '管理者は、請求とメンバーの管理もできます' }, f => Select({ ...f, value: draft.role, options: ROLES, disabled: readonly })),
      Field({ label: 'メモ' }, f => Textarea({ ...f, value: draft.memo, rows: 4, readonly })),
      readonly
        ? null
        : Stack({ direction: 'horizontal', gap: 2, wrap: true }, [
            Button({ type: 'submit', variant: 'primary', loading: store.saving }, '保存する'),
            Button({ onClick: store.closeDetail, disabled: store.saving }, 'キャンセル'),
          ]),
    ])}
  </form>`;
};

const DetailBody = (store: MembersStore) => html`<div>
  ${when(store.detailPhase() === 'loading', html`<div role="status" aria-label="詳細を読み込み中">${Skeleton({ lines: 6 })}</div>`)}
  ${when(store.detailPhase() === 'error' || store.detailPhase() === 'forbidden', Alert({ variant: 'danger', title: '詳細を表示できません', actions: Button({ size: 'sm', onClick: store.retryDetail }, 'もう一度読み込む') }, store.detailError))}
  ${when(store.detailPhase() === 'ready', EditForm(store))}
</div>`;

export default () => {
  const store = createMembersStore();
  const wide = mediaQuery('(min-width: 64rem)');
  const isOpen = () => store.openId() !== null;
  return html`<div class="members">
    ${TenantBar(store)}
    <div class="members-body">
      ${MemberList(store, wide)}
      ${when(
        wide(),
        html`<aside class="members-detail" aria-label="メンバーの詳細">
          ${when(
            isOpen(),
            html`<div><div class="members-detail-head"><h2>メンバーの詳細</h2>${Button({ variant: 'ghost', size: 'sm', disabled: store.writing, onClick: store.closeDetail }, '閉じる')}</div>${DetailBody(store)}</div>`,
            EmptyState({ heading: 'メンバーを選んでください', description: '一覧の名前を押すと、ここに詳細が出ます。' }),
          )}
        </aside>`,
      )}
    </div>
    ${Drawer(
      // 狭い画面では、長い一覧の後ろに置かず、開いた場所に重ねて出す。open は getter なので、閉じる操作は onCloseRequest で受ける
      { open: () => !wide() && isOpen(), heading: 'メンバーの詳細', onCloseRequest: store.closeDetail },
      html`<div>${when(!wide() && isOpen(), DetailBody(store))}</div>`,
    )}
    ${Dialog(
      {
        open: () => store.pending() !== null,
        alert: true,
        heading: '変更を破棄しますか？',
        onCloseRequest: store.keepEditing,
        footer: [Button({ onClick: store.keepEditing }, '編集を続ける'), Button({ variant: 'danger', onClick: store.discard }, '破棄する')],
      },
      '保存していない変更があります。破棄すると、元に戻せません。',
    )}
  </div>`;
};
