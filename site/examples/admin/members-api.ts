// 見本のためのモック。本物のアプリでは、同じ形の関数を fetch で書いて差し替える。
//
// テナントの分離と権限の確認は「サーバーの責任」。ここでは、サーバーが 403 を返す・canEdit を返すところまでをまねている。
// 画面が状態を消すこと（members-store.ts の switchTenant）は、古い表示を残さないためで、認可の代わりにはならない。
//
// 動きを確かめるための URL の指定:
//   ?delay=1500          すべての通信の待ち時間（ミリ秒）
//   ?slowKeyword=佐藤    この語での検索だけ応答を遅くする（応答の順序の逆転）
//   ?fail=list,save,bulk 種類ごとに、最初の 1 回だけ失敗させる
import type { SortState } from '@hidemikimura/vanji-ui';

export type Role = 'admin' | 'editor' | 'viewer';
export type Status = 'active' | 'suspended';

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: Status;
}

export interface MemberDetail extends Member {
  memo: string;
  /** 保存するたびに 1 増える（二重に保存されていないことが分かる）。 */
  version: number;
}

export type MemberInput = Pick<MemberDetail, 'name' | 'email' | 'role' | 'memo'>;

export interface ListQuery {
  tenant: string;
  keyword: string;
  role: Role | '';
  status: Status | '';
  sort: SortState | null;
  page: number;
}

export interface ListResult {
  rows: readonly Member[];
  total: number;
  /** このテナントで編集できるか（サーバーが決める。保存のときにもサーバーが確かめる）。 */
  canEdit: boolean;
}

export type ApiErrorCode = 'forbidden' | 'conflict' | 'unavailable';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export const PAGE_SIZE = 10;

export const TENANTS = [
  { value: 'aoba', label: '青葉商事' },
  { value: 'kohoku', label: '港北システム' },
  { value: 'minato', label: 'みなと監査（閲覧のみ）' },
  { value: 'hokuto', label: '北斗物流（権限なし）' },
  { value: 'shinsetsu', label: '新設テナント（0 名）' },
] as const;

const SEEDS: Record<string, { count: number; canEdit: boolean; forbidden?: boolean }> = {
  aoba: { count: 46, canEdit: true },
  kohoku: { count: 18, canEdit: true },
  minato: { count: 9, canEdit: false },
  hokuto: { count: 0, canEdit: false, forbidden: true },
  shinsetsu: { count: 0, canEdit: true },
};
const FAMILY = ['山田', '佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '中村'];
const GIVEN = ['太郎', '花子', '一郎', '美咲', '健', 'さくら', '翔'];
const ROLES: readonly Role[] = ['editor', 'viewer', 'admin'];
const DEFAULT_DELAY = 250;
const SLOW_DELAY = 1500;

const makeMembers = (tenant: string, count: number): MemberDetail[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `${tenant}-${i + 1}`,
    name: `${FAMILY[i % FAMILY.length]} ${GIVEN[i % GIVEN.length]}`,
    email: `member${i + 1}@${tenant}.example.com`,
    role: ROLES[i % ROLES.length]!,
    status: i % 6 === 5 ? 'suspended' : 'active',
    memo: '',
    version: 1,
  }));

export function createMembersApi(search: string = location.search) {
  const params = new URLSearchParams(search);
  const delay = Number(params.get('delay') ?? DEFAULT_DELAY);
  const failures = new Set((params.get('fail') ?? '').split(','));
  const database = new Map(Object.entries(SEEDS).map(([tenant, seed]) => [tenant, makeMembers(tenant, seed.count)]));

  /** 通信の待ち時間。signal が中止されたら、fetch と同じように例外にする。 */
  const wait = (ms: number, signal?: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, ms);
      signal?.addEventListener('abort', () => (clearTimeout(timer), reject(signal.reason)), { once: true });
    });
  const failOnce = (kind: string) => {
    if (failures.delete(kind)) throw new ApiError('unavailable', 'サーバーに接続できませんでした。時間をおいて、もう一度試してください。');
  };
  const membersOf = (tenant: string): MemberDetail[] => {
    const seed = SEEDS[tenant];
    if (!seed || seed.forbidden) throw new ApiError('forbidden', 'このテナントのメンバーを見る権限がありません。');
    return database.get(tenant)!;
  };
  const assertCanEdit = (tenant: string) => {
    if (!SEEDS[tenant]?.canEdit) throw new ApiError('forbidden', 'このテナントを編集する権限がありません。');
  };

  return {
    async list(query: ListQuery, signal?: AbortSignal): Promise<ListResult> {
      const slow = !!query.keyword && query.keyword === params.get('slowKeyword');
      await wait(slow ? SLOW_DELAY : delay, signal);
      failOnce('list');
      const matched = membersOf(query.tenant).filter(
        m => (m.name.includes(query.keyword) || m.email.includes(query.keyword)) && (!query.role || m.role === query.role) && (!query.status || m.status === query.status),
      );
      const { sort } = query;
      const key = sort?.key as keyof Member | undefined;
      const sorted = key ? [...matched].sort((a, b) => a[key].localeCompare(b[key], 'ja', { numeric: true }) * (sort!.direction === 'ascending' ? 1 : -1)) : matched;
      const start = (query.page - 1) * PAGE_SIZE;
      return { rows: sorted.slice(start, start + PAGE_SIZE), total: matched.length, canEdit: SEEDS[query.tenant]!.canEdit };
    },

    async detail(tenant: string, id: string, signal?: AbortSignal): Promise<MemberDetail> {
      await wait(delay, signal);
      const found = membersOf(tenant).find(m => m.id === id);
      if (!found) throw new ApiError('unavailable', 'メンバーが見つかりません。削除された可能性があります。');
      return found;
    },

    async update(tenant: string, id: string, input: MemberInput): Promise<MemberDetail> {
      await wait(delay);
      failOnce('save');
      assertCanEdit(tenant);
      const members = membersOf(tenant);
      if (members.some(m => m.id !== id && m.email === input.email)) throw new ApiError('conflict', 'このメールアドレスは、ほかのメンバーが使っています。');
      const updated = members.map(m => (m.id === id ? { ...m, ...input, version: m.version + 1 } : m));
      database.set(tenant, updated);
      return updated.find(m => m.id === id)!;
    },

    /** まとめて利用停止にする（全件成功か、全件そのまま）。 */
    async suspend(tenant: string, ids: readonly string[]): Promise<void> {
      await wait(delay);
      failOnce('bulk');
      assertCanEdit(tenant);
      database.set(tenant, membersOf(tenant).map(m => (ids.includes(m.id) ? { ...m, status: 'suspended', version: m.version + 1 } : m)));
    },
  };
}
