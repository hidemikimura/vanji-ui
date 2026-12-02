import './demo.css';
import { html, mount, signal } from '@hidemikimura/vanji';
import { AppShell, Avatar, Banner, Button, CommandPalette, createRouter, DropdownMenu, en, Icon, ja, RouterView, setLocale, SidebarNav, Switch, toast, type Command } from '../src/index';
import { chartBar, codeBracket, cog6Tooth, magnifyingGlass, pencilSquare, queueList, squares2x2 } from '../src/icons/index';
import { DisplayPage } from './pages/display';
import { EditorPage } from './pages/editor';
import { InputsPage } from './pages/inputs';
import { KanbanPage } from './pages/kanban';
import { OrdersPage } from './pages/orders';

const router = createRouter({
  routes: [
    { path: '/', render: () => OrdersPage(), title: '注文 | vanji-ui' },
    { path: '/inputs', render: () => InputsPage(), title: '入力部品 | vanji-ui' },
    { path: '/display', render: () => DisplayPage(), title: '表示部品 | vanji-ui' },
    { path: '/kanban', render: () => KanbanPage(), title: 'カンバン | vanji-ui' },
    { path: '/editor', render: () => EditorPage(), title: 'コードエディタ | vanji-ui' },
  ],
  notFound: () => html`<h1 class="text-xl font-semibold">ページが見つかりません</h1>`,
});
/** いまのパス（ルーターが遷移するたびに読み直す）。 */
const currentPath = () => router.current()?.ctx.url.pathname ?? location.pathname;

const NAV = [
  { label: '注文', href: '/', icon: Icon({ icon: queueList }) },
  { label: '入力部品', href: '/inputs', icon: Icon({ icon: pencilSquare }) },
  { label: '表示部品', href: '/display', icon: Icon({ icon: squares2x2 }) },
  { label: 'カンバン', href: '/kanban', icon: Icon({ icon: chartBar }) },
  { label: 'コードエディタ', href: '/editor', icon: Icon({ icon: codeBracket }) },
];
const COMMANDS: Command[] = [
  ...NAV.map(n => ({ value: n.href, label: n.label, href: n.href, group: 'ページ' })),
  { value: 'toast', label: '通知を出す', keywords: 'つうち toast', group: '操作', onSelect: () => void toast.success('コマンドから通知しました') },
  { value: 'dark', label: 'ダーク表示を切り替える', keywords: 'だーく dark theme', group: '操作', onSelect: () => toggleDark(!dark()) },
];

const dark = signal(false);
const english = signal(false);
const paletteOpen = signal(false);
const toggleDark = (on: boolean) => {
  dark.set(on);
  document.documentElement.dataset.vjScheme = on ? 'dark' : 'light';
};

const Header = () => html`<div class="flex min-w-0 flex-1 items-center gap-3">
  <strong class="text-base">vanji-ui</strong>
  <span class="flex-1"></span>
  ${Button({ size: 'sm', prefix: Icon({ icon: magnifyingGlass, size: 'sm' }), onClick: () => paletteOpen.set(true), class: 'max-sm:hidden' }, html`検索 <kbd class="ms-2 rounded bg-surface-sunken px-1 font-mono text-xs text-fg-muted">⌘K</kbd>`)}
  ${Switch({ checked: english, onChange: on => setLocale(on ? en : ja), size: 'sm' }, 'EN')}
  ${Switch({ checked: dark, onChange: toggleDark, size: 'sm' }, 'ダーク')}
  ${DropdownMenu({
    trigger: Button({ variant: 'ghost', iconOnly: true, label: 'アカウント' }, Avatar({ name: 'Hanako Sato', size: 'sm', decorative: true })),
    placement: 'bottom-end',
    items: [{ value: 'profile', label: 'プロフィール' }, { value: 'settings', label: '設定', prefix: Icon({ icon: cog6Tooth, size: 'sm' }) }, { separator: true }, { value: 'logout', label: 'ログアウト', variant: 'danger' }],
    onSelect: value => void toast(`「${value}」はデモでは省略しています`),
  })}
</div>`;

const App = () =>
  html`${AppShell(
    {
      banner: Banner({ variant: 'info', dismissible: true }, 'これは vanji-ui のデモです。データはブラウザの中だけで動きます。'),
      header: Header(),
      sidebarCollapsible: true,
      sidebar: ({ compact }) => SidebarNav({ items: NAV, current: currentPath, compact }),
    },
    RouterView(router),
  )}${CommandPalette({ open: paletteOpen, commands: COMMANDS, hotkey: 'mod+k', navigate: href => void router.navigate(href) })}`;

mount(App, document.getElementById('app')!);
