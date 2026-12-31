// 画面の状態と操作。見た目（members.ts）から分けておくと、通信と状態の決まりを 1 か所で確かめられる。
import { batch, computed, effect, onCleanup, signal, untrack } from '@hidemikimura/vanji';
import { toast, type RowKey, type SortState } from '@hidemikimura/vanji-ui';
import { ApiError, createMembersApi, PAGE_SIZE, TENANTS, type ListQuery, type ListResult, type MemberDetail, type Role, type Status } from './members-api';

type Criteria = Omit<ListQuery, 'tenant'>;
type Phase = 'loading' | 'ready' | 'error' | 'forbidden';

const INITIAL_CRITERIA: Criteria = { keyword: '', role: '', status: '', sort: null, page: 1 };
const EMPTY_LIST: ListResult = { rows: [], total: 0, canEdit: false };
const SEARCH_DELAY = 250;
const EMAIL = /^\S+@\S+\.\S+$/;

const messageOf = (error: unknown) => (error instanceof Error ? error.message : '予期しない誤りが起きました。');
const phaseOf = (error: unknown): Phase => (error instanceof ApiError && error.code === 'forbidden' ? 'forbidden' : 'error');

/** 最後に始めた通信だけを有効にする。start するたびに前の通信を中止するので、応答の順序が逆になっても古い結果は使われない。 */
function latestOnly() {
  let controller: AbortController | undefined;
  const cancel = () => controller?.abort();
  const start = (): AbortSignal => {
    cancel();
    controller = new AbortController();
    return controller.signal;
  };
  return { start, cancel };
}

export function createMembersStore(api = createMembersApi()) {
  // ---- 一覧 ----
  const tenant = signal<string>(TENANTS[0].value);
  const criteria = signal<Criteria>(INITIAL_CRITERIA);
  /** 検索欄の文字。少し待ってから criteria に入れる。 */
  const keyword = signal('');
  const list = signal<ListResult>(EMPTY_LIST);
  const phase = signal<Phase>('loading');
  const listError = signal('');
  const selected = signal<readonly RowKey[]>([]);
  const listRequest = latestOnly();

  const load = async (query: ListQuery) => {
    const request = listRequest.start();
    phase.set('loading');
    try {
      const result = await api.list(query, request);
      if (request.aborted) return;
      const lastPage = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
      // 更新で件数が減り、今のページがなくなったときは、最後のページを読み直す（criteria が変わると、もう一度読み込む）
      if (query.page > lastPage) return criteria.update(c => ({ ...c, page: lastPage }));
      const visible = new Set<RowKey>(result.rows.map(row => row.id));
      // 絞り込みから外れた行を、見えないまま選んでおかない
      batch(() => (list.set(result), selected.update(keys => keys.filter(key => visible.has(key))), phase.set('ready')));
    } catch (error) {
      if (request.aborted) return;
      const failure = phaseOf(error);
      // 通信の失敗では権限は変わらない（編集中のフォームは、そのまま保存できる）
      const canEdit = failure === 'error' && list().canEdit;
      batch(() => (list.set({ ...EMPTY_LIST, canEdit }), selected.set([]), listError.set(messageOf(error)), phase.set(failure)));
    }
  };
  const reload = () => load({ tenant: tenant(), ...criteria() });
  // テナントか条件が変わるたびに読み直す
  effect(() => {
    const query = { tenant: tenant(), ...criteria() };
    untrack(() => void load(query));
  });

  /** 条件を変える。見えなくなる行を選んだままにしないよう、選択も消す。 */
  const search = (patch: Partial<Criteria>) => batch(() => (criteria.update(c => ({ ...c, page: 1, ...patch })), selected.set([])));
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  const typeKeyword = (value: string) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => search({ keyword: value.trim() }), SEARCH_DELAY);
  };
  const clearSearch = () => {
    clearTimeout(searchTimer);
    batch(() => (keyword.set(''), criteria.set(INITIAL_CRITERIA), selected.set([])));
  };
  const filtered = computed(() => !!(criteria().keyword || criteria().role || criteria().status));

  // ---- 詳細と編集 ----
  const openId = signal<string | null>(null);
  const original = signal<MemberDetail | null>(null);
  const detailPhase = signal<Phase>('loading');
  const detailError = signal('');
  const draft = { name: signal(''), email: signal(''), role: signal<string>('viewer'), memo: signal('') };
  const submitted = signal(false);
  const saving = signal(false);
  const suspending = signal(false);
  /** 書き込み中。ほかの書き込み・テナントの切り替え・対象が変わる操作を止める。 */
  const writing = computed(() => saving() || suspending());
  const saveError = signal('');
  /** サーバーが断ったメールアドレス。別の値に直すと、誤りは消える。 */
  const takenEmail = signal<string | null>(null);
  const detailRequest = latestOnly();

  const dirty = computed(() => {
    const base = original();
    return !!base && (draft.name() !== base.name || draft.email() !== base.email || draft.role() !== base.role || draft.memo() !== base.memo);
  });
  const nameError = computed(() => (submitted() && !draft.name().trim() ? '名前を入力してください' : ''));
  const emailError = computed(() => {
    if (submitted() && !EMAIL.test(draft.email().trim())) return 'メールアドレスの形で入力してください（例: taro@example.com）';
    return takenEmail() !== null && draft.email().trim() === takenEmail() ? 'このメールアドレスは、ほかのメンバーが使っています。別のアドレスを入力してください。' : '';
  });

  const fillDraft = (member: MemberDetail) =>
    batch(() => {
      original.set(member);
      draft.name.set(member.name);
      draft.email.set(member.email);
      draft.role.set(member.role);
      draft.memo.set(member.memo);
      submitted.set(false);
      saveError.set('');
      takenEmail.set(null);
    });
  const loadDetail = async (id: string) => {
    const request = detailRequest.start();
    batch(() => (openId.set(id), original.set(null), detailPhase.set('loading')));
    try {
      const member = await api.detail(tenant(), id, request);
      if (request.aborted) return;
      batch(() => (fillDraft(member), detailPhase.set('ready')));
    } catch (error) {
      if (request.aborted) return;
      batch(() => (detailError.set(messageOf(error)), detailPhase.set(phaseOf(error))));
    }
  };
  const dropDetail = () => {
    detailRequest.cancel();
    batch(() => (openId.set(null), original.set(null), submitted.set(false), saveError.set(''), takenEmail.set(null)));
  };

  /** 保存する。画面のボタンが押せない見た目でも、二重に呼ばれたらここで止める。失敗しても、入力（draft）には触らない。 */
  const save = async () => {
    const id = openId();
    if (writing() || !id) return;
    if (!list().canEdit) return saveError.set('このテナントを編集する権限がありません。');
    if (!dirty()) return void toast.info('変更はありません');
    draft.name.set(draft.name().trim());
    draft.email.set(draft.email().trim());
    submitted.set(true);
    if (nameError() || emailError()) return;
    const input = { name: draft.name(), email: draft.email(), role: draft.role() as Role, memo: draft.memo() };
    batch(() => (saving.set(true), saveError.set('')));
    try {
      original.set(await api.update(tenant(), id, input));
      submitted.set(false);
      toast.success(`${input.name} さんを保存しました`);
      void reload();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'conflict') takenEmail.set(input.email);
      else saveError.set(messageOf(error));
    } finally {
      saving.set(false);
    }
  };

  // ---- 一括操作 ----
  const bulkError = signal('');
  /** 選んだメンバーを利用停止にする。成功したら true。失敗したときは、やり直せるよう選択を残す。 */
  const suspendSelected = async (): Promise<boolean> => {
    const ids = selected().map(String);
    if (writing() || !ids.length || !list().canEdit) return false;
    batch(() => (suspending.set(true), bulkError.set('')));
    try {
      await api.suspend(tenant(), ids);
      const open = original();
      if (open && ids.includes(open.id)) original.set({ ...open, status: 'suspended', version: open.version + 1 });
      selected.set([]);
      toast.success(`${ids.length} 名を利用停止にしました`);
      void reload();
      return true;
    } catch (error) {
      bulkError.set(messageOf(error));
      return false;
    } finally {
      suspending.set(false);
    }
  };

  // ---- 編集中の内容を捨てる操作の確認 ----
  const pending = signal<{ run: () => void } | null>(null);
  /** 未保存の変更があれば、先に確認する。 */
  const guard = (run: () => void) => {
    if (writing()) return;
    if (dirty()) pending.set({ run });
    else run();
  };
  const discard = () => {
    const action = pending();
    pending.set(null);
    action?.run();
  };

  /** テナントを切り替える。前のテナントの通信を止め、行・選択・条件・詳細・入力を同時に空にする。 */
  const switchTenant = (next: string) =>
    guard(() => {
      clearTimeout(searchTimer);
      dropDetail();
      batch(() => {
        list.set(EMPTY_LIST);
        selected.set([]);
        keyword.set('');
        bulkError.set('');
        criteria.set(INITIAL_CRITERIA);
        tenant.set(next);
      });
    });

  onCleanup(() => {
    clearTimeout(searchTimer);
    listRequest.cancel();
    detailRequest.cancel();
  });

  return {
    tenant, criteria, keyword, list, phase, listError, selected, filtered, search, typeKeyword, clearSearch, reload, switchTenant,
    openId, original, detailPhase, detailError, draft, nameError, emailError, saving, saveError, dirty, save,
    openDetail: (id: string) => id !== openId() && guard(() => void loadDetail(id)),
    retryDetail: () => void loadDetail(openId()!),
    closeDetail: () => guard(dropDetail),
    suspending, bulkError, suspendSelected, writing,
    pending, discard, keepEditing: () => pending.set(null),
  };
}

export type MembersStore = ReturnType<typeof createMembersStore>;
export type { Role, SortState, Status };
