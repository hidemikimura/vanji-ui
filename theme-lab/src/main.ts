import '@hidemikimura/vanji-ui/style.css';
import './theme.css';
import './lab.css';
import { html, mount, signal } from '@hidemikimura/vanji';
import { AppShell, Avatar, Button, createRouter, DropdownMenu, Icon, RouterView, Select, SidebarNav, toast } from '@hidemikimura/vanji-ui';
import { chartBar, documentText, eye, home, lockClosed, pencilSquare, queueList, squares2x2 } from '@hidemikimura/vanji-ui/icons';
import { componentsPage } from './pages/components.ts';
import { contrastPage } from './pages/contrast.ts';
import { dashboard } from './pages/dashboard.ts';
import { formsPage } from './pages/forms.ts';
import { kanbanPage } from './pages/kanban.ts';
import { loginPage } from './pages/login.ts';
import { notFound } from './pages/not-found.ts';
import { orderDetail } from './pages/order-detail.ts';
import { ordersPage } from './pages/orders.ts';
import { SCHEME_SETTINGS, schemeSetting, setScheme, type SchemeSetting } from './scheme.ts';
import { TunerPanel } from './tuner/panel.ts';
import { themeVersion } from './lab-events.ts';

const router = createRouter({
  routes: [
    { path: '/', title: 'ダッシュボード', render: () => dashboard() },
    { path: '/orders', title: '注文の一覧', render: () => ordersPage() },
    { path: '/orders/:id', title: '注文の詳細', render: ({ params }) => orderDetail(Number(params.id)) },
    { path: '/forms', title: '入力フォーム', render: () => formsPage() },
    { path: '/kanban', title: 'カンバン', render: () => kanbanPage() },
    { path: '/components', title: '部品一覧', render: () => componentsPage() },
    { path: '/contrast', title: 'コントラスト', render: () => contrastPage() },
    { path: '/login', title: 'ログイン', render: () => loginPage(href => void router.navigate(href)) },
  ],
  notFound: () => notFound(),
  // ログインの画面だけは、ヘッダーとサイドバーを隠す
  onChange: ({ url }) => document.documentElement.toggleAttribute('data-bare', url.pathname.startsWith('/login')),
});

const path = () => router.current()?.ctx.url.pathname ?? location.pathname;
const NAV = [
  {
    label: '画面の例',
    open: true,
    items: [
      { label: 'ダッシュボード', href: '/', icon: Icon({ icon: home }) },
      { label: '注文の一覧', href: '/orders', icon: Icon({ icon: queueList }), current: () => path() === '/orders' },
      { label: '注文の詳細', href: '/orders/1048', icon: Icon({ icon: documentText }), current: () => path().startsWith('/orders/') },
      { label: '入力フォーム', href: '/forms', icon: Icon({ icon: pencilSquare }) },
      { label: 'カンバン', href: '/kanban', icon: Icon({ icon: chartBar }) },
      { label: 'ログイン', href: '/login', icon: Icon({ icon: lockClosed }) },
    ],
  },
  {
    label: '確認用',
    open: true,
    items: [
      { label: '部品一覧', href: '/components', icon: Icon({ icon: squares2x2 }) },
      { label: 'コントラスト', href: '/contrast', icon: Icon({ icon: eye }) },
    ],
  },
];

// サイドバーの細い / 広いは、ブラウザに覚えておく（開き直しても、同じ状態で確かめられる）
const COLLAPSED_KEY = 'vj-lab-sidebar-collapsed';
const collapsed = signal((() => {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
})());
const rememberCollapsed = (value: boolean) => {
  try {
    localStorage.setItem(COLLAPSED_KEY, String(value));
  } catch {
    // 保存できなくても、切り替えは動く
  }
};

const header = html`<div class="lab-header">
  <a class="brand" href="/">vanji 管理画面</a>
  <span class="lab-spacer"></span>
  <div class="lab-scheme">${Select({ size: 'sm', label: '表示（ライト・ダーク）', value: () => (themeVersion(), schemeSetting()), options: SCHEME_SETTINGS.map(([label, value]) => ({ value, label })), onChange: value => setScheme(value as SchemeSetting) })}</div>
  ${DropdownMenu({
    trigger: Button({ size: 'sm', variant: 'ghost', prefix: Avatar({ name: '山田 太郎', size: 'sm', decorative: true }) }, '山田 太郎'),
    placement: 'bottom-end',
    items: [{ value: 'profile', label: 'プロフィール' }, { separator: true }, { value: 'logout', label: 'ログアウト' }],
    onSelect: value => (value === 'logout' ? void router.navigate('/login') : void toast.info('プロフィールは、見本では開けません')),
  })}
</div>`;

const App = () =>
  html`${AppShell(
    {
      header,
      sidebarCollapsible: true,
      sidebarCollapsed: collapsed,
      onSidebarToggle: rememberCollapsed,
      sidebar: ({ compact }) => SidebarNav({ items: NAV, current: path, compact }),
    },
    RouterView(router),
  )}${TunerPanel()}`;

mount(App, document.getElementById('app')!);
