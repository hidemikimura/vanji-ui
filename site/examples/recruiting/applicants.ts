// title: 応募者管理（条件ビルダー・列設定・全件選択・編集・離脱確認・下書き・権限）
// frame: 900
import { computed, html, signal } from '@hidemikimura/vanji';
import { provide, resource } from '@hidemikimura/vanji/app';
import { Button, createRouter, EmptyState, Field, RouterView, Select } from '@hidemikimura/vanji-ui';
import { createAccess } from '@hidemikimura/vanji-ui/access';
import { browserDrafts } from '@hidemikimura/vanji-ui/draft';
import { createLeaveGuard, LeaveDialog } from '@hidemikimura/vanji-ui/guard';
import { createRecruitingApi, type Action } from './api';
import { App, type AppContext } from './app-context';
import { ApplicantScreen } from './applicant-detail';
import { ApplicantList } from './applicant-list';
import { TENANTS } from './data';
import './recruiting.css';

/** 本物のアプリでは、置く場所に合わせて '' や '/admin' と書く。見本は、開いたページの下で動かす。 */
const BASE = location.pathname.replace(/\/+$/, '');

export default () => {
  const api = createRecruitingApi();
  const tenant = signal<string>(TENANTS[0].value);
  const guard = createLeaveGuard();
  // 端末に残る。本物のアプリでは、サインアウトのときに drafts.clear({ tenant, user }) を呼ぶ
  const drafts = browserDrafts();

  // keepData を付けないので、テナントを変えた瞬間に、前のテナントの権限は消える
  const permissions = resource(() => tenant(), (id, abort) => api.permissions(id, abort));
  const access = createAccess<Action>({ scope: () => tenant(), data: () => permissions.data(), loading: () => ['loading', 'refreshing'].includes(permissions.status()) });

  // tenant() を引数で渡すと、テナントが変わったときに画面ごと作り直され、行・選択・条件・入力がすべて消える
  const ListPage = (id: string) => ApplicantList(id);
  const DetailPage = (id: string, applicantId: string) => ApplicantScreen(id, applicantId);
  const router = createRouter({
    base: BASE,
    beforeLeave: guard.beforeLeave,
    routes: [
      { path: '/', name: 'list', title: '応募者', render: () => html`${ListPage(tenant())}` },
      { path: '/applicants/:id', name: 'detail', title: '応募者の詳細', render: ({ params }) => html`${DetailPage(tenant(), params.id!)}` },
    ],
    notFound: () => EmptyState({ heading: 'ページが見つかりません', actions: Button({ onClick: () => void router.navigate('/') }, '一覧へ戻る') }),
  });

  const switchTenant = async (next: string, event: Event) => {
    const select = event.target as HTMLSelectElement;
    const ok = await guard.confirm();
    // 確認の結果にかかわらず、選択欄はいまのテナントに合わせる
    if (!ok) return void (select.value = tenant());
    // 条件（URL）と詳細は、前のテナントのもの
    if (router.current()?.route?.name !== 'list' || location.search.includes('filter=')) await router.navigate('/', { replace: true });
    tenant.set(next);
  };

  const app: AppContext = { api, router, guard, drafts, access };
  const failed = computed(() => permissions.status() === 'error');
  return html`<div class="recruiting">
    <header class="recruiting-bar" data-vj-scheme="dark">
      <h1>応募者管理</h1>
      ${Field({ label: 'テナント', class: 'recruiting-tenant' }, f => Select({ ...f, value: () => tenant(), options: TENANTS, onChange: (next, event) => void switchTenant(next, event) }))}
    </header>
    <main class="recruiting-body">
      <div role="alert">${failed() ? html`<p class="recruiting-notice">権限を確認できないため、編集の操作を止めています。${Button({ size: 'sm', onClick: permissions.refetch }, '権限を確認し直す')}</p>` : null}</div>
      ${provide(App, app, () => RouterView(router))}
    </main>
    ${LeaveDialog({ guard })}
  </div>`;
};
