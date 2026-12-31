import { html, signal } from '@hidemikimura/vanji';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { AppShell } from './app-shell/app-shell';
import { Button } from './button/button';
import { Drawer } from './drawer/drawer';
import { DropdownMenu, type MenuEntry } from './dropdown-menu/dropdown-menu';
import { Popover } from './popover/popover';
import { SidebarNav } from './sidebar-nav/sidebar-nav';
import { floatingPosition } from '../internal/position';

const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

describe('floatingPosition', () => {
  const viewport = { width: 800, height: 600 };
  test('aligns to the start and flips when there is no room below', () => {
    const anchor = { top: 100, left: 50, width: 80, height: 30 };
    expect(floatingPosition(anchor, { width: 160, height: 100 }, 'bottom-start', viewport)).toMatchObject({ top: 134, left: 50, side: 'bottom' });
    const low = { ...anchor, top: 560 };
    expect(floatingPosition(low, { width: 160, height: 100 }, 'bottom-start', viewport)).toMatchObject({ top: 456, side: 'top' });
    expect(floatingPosition(anchor, { width: 160, height: 100 }, 'bottom-end', viewport).left).toBe(8);
  });
});

describe('Drawer', () => {
  test('uses the placement and opens like a dialog (also when open from the start)', async () => {
    const open = signal(true);
    const host = render(() => Drawer({ open, heading: '絞り込み', placement: 'start' }, '中身'));
    const dialog = $<HTMLDialogElement>(host, 'dialog');
    await Promise.resolve();
    expect(dialog.className).toContain('me-auto');
    expect(dialog.open).toBe(true);
    $<HTMLButtonElement>(dialog, 'button[aria-label="閉じる"]').click();
    expect(open()).toBe(false);
  });
});

describe('Popover', () => {
  test('opens from the trigger, focuses inside and closes with Escape', () => {
    const onClose = vi.fn();
    const host = render(() => Popover({ trigger: Button({}, '絞り込み'), heading: '条件', onClose }, html`<input id="q" />`));
    const trigger = $<HTMLButtonElement>(host, 'button');
    const panel = $(host, '[role=dialog]');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    trigger.click();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hasAttribute('data-open')).toBe(true);
    expect(document.activeElement?.id).toBe('q');
    key(document.activeElement!, 'Escape');
    expect(panel.hasAttribute('data-open')).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(onClose).toHaveBeenCalledWith('escape');
  });

  test('two-way open signal and data-popover-close', () => {
    const open = signal(false);
    const host = render(() => Popover({ trigger: Button({}, 'x'), open, label: '設定' }, html`<button data-popover-close>OK</button>`));
    open.set(true);
    const panel = $(host, '[role=dialog]');
    expect(panel.getAttribute('aria-label')).toBe('設定');
    $<HTMLButtonElement>(panel, 'button').click();
    expect(open()).toBe(false);
  });
});

describe('DropdownMenu', () => {
  const items: MenuEntry[] = [
    { value: 'edit', label: '編集' },
    { value: 'copy', label: '複製', disabled: true },
    { separator: true },
    { label: '移動', items: [{ value: 'a', label: 'アーカイブ' }, { value: 'b', label: 'ゴミ箱' }] },
    { value: 'delete', label: '削除', variant: 'danger' },
  ];
  const setup = (onSelect = vi.fn()) => {
    const host = render(() => DropdownMenu({ trigger: Button({}, '操作'), items, onSelect }));
    return { host, onSelect, trigger: $<HTMLButtonElement>(host, 'button'), menu: $(host, '[role=menu]') };
  };

  test('opens with focus on the first enabled item and moves with arrows, skipping disabled', () => {
    const { trigger, menu } = setup();
    expect(menu.getAttribute('aria-label')).toBe('操作');
    trigger.click();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement?.textContent).toBe('編集');
    key(document.activeElement!, 'ArrowDown');
    expect(document.activeElement?.textContent).toBe('移動');
    key(document.activeElement!, 'End');
    expect(document.activeElement?.textContent).toBe('削除');
    key(document.activeElement!, 'ArrowDown');
    expect(document.activeElement?.textContent).toBe('編集');
  });

  test('selects with Enter, closes and returns focus', () => {
    const { trigger, onSelect } = setup();
    trigger.click();
    key(document.activeElement!, 'Enter');
    expect(onSelect).toHaveBeenCalledWith('edit', expect.objectContaining({ value: 'edit' }));
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  test('opens a submenu with ArrowRight and closes it with ArrowLeft / Escape', () => {
    const { trigger, onSelect } = setup();
    key(trigger, 'ArrowUp');
    expect(document.activeElement?.textContent).toBe('削除');
    key(document.activeElement!, 'ArrowUp');
    const parent = document.activeElement as HTMLElement;
    expect(parent.getAttribute('aria-haspopup')).toBe('menu');
    key(parent, 'ArrowRight');
    expect(parent.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement?.textContent).toBe('アーカイブ');
    key(document.activeElement!, 'ArrowLeft');
    expect(document.activeElement).toBe(parent);
    expect(parent.getAttribute('aria-expanded')).toBe('false');
    key(parent, 'Enter');
    key(document.activeElement!, 'ArrowDown');
    key(document.activeElement!, 'Enter');
    expect(onSelect).toHaveBeenCalledWith('b', expect.anything());
  });

  test('typeahead jumps to the matching item; Escape closes', () => {
    const host = render(() => DropdownMenu({ trigger: Button({}, 'Sort'), items: [{ label: 'Name' }, { label: 'Date' }, { label: 'Size' }] }));
    const trigger = $<HTMLButtonElement>(host, 'button');
    trigger.click();
    key(document.activeElement!, 's');
    expect(document.activeElement?.textContent).toBe('Size');
    key(document.activeElement!, 'Escape');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  test('onSelect returning false keeps the menu open; clicks select too', () => {
    const { trigger } = setup(vi.fn(() => false));
    trigger.click();
    ($(document.body, '[role=menuitem]') as HTMLElement).click();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });
});

describe('SidebarNav', () => {
  const items = [
    { label: 'ダッシュボード', href: '/' },
    { label: '設定', items: [{ label: 'プロフィール', href: '/profile' }, { label: 'チーム', href: '/team' }] },
  ];

  test('marks the current page and opens its group', () => {
    const current = signal('/team');
    const host = render(() => SidebarNav({ items, current }));
    expect($(host, 'nav').getAttribute('aria-label')).toBe('メインメニュー');
    expect($(host, '[aria-current=page]').textContent?.trim()).toBe('チーム');
    const toggle = $<HTMLButtonElement>(host, 'button');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    current.set('/');
    expect($(host, '[aria-current=page]').textContent?.trim()).toBe('ダッシュボード');
  });

  test('compact shows initials and hides labels visually', () => {
    const compact = signal(true);
    const host = render(() => SidebarNav({ items, compact }));
    const link = $<HTMLAnchorElement>(host, 'a');
    expect(link.querySelector('.sr-only')?.textContent).toBe('ダッシュボード');
    expect(link.querySelector('[aria-hidden]')?.textContent).toBe('ダ');
    compact.set(false);
    expect(link.querySelector('.sr-only')).toBeNull();
  });
});

describe('AppShell', () => {
  afterEach(() => vi.unstubAllGlobals());

  test('wide: sidebar in the column, collapsible toggles compact', () => {
    const collapsed = signal(false);
    const onSidebarToggle = vi.fn();
    const host = render(() =>
      AppShell(
        { header: html`<strong>管理</strong>`, sidebarCollapsible: true, sidebarCollapsed: collapsed, onSidebarToggle, sidebar: ({ compact }) => SidebarNav({ items: [{ label: '注文', href: '/orders' }], compact }) },
        html`<h1>本文</h1>`,
      ),
    );
    expect($(host, '#vj-app-shell-sidebar').querySelector('.vj-sidebar-nav')).not.toBeNull();
    expect($(host, 'main').textContent).toBe('本文');
    $<HTMLButtonElement>(host, 'button[aria-label="サイドバーの幅を切り替え"]').click();
    expect(collapsed()).toBe(true);
    expect(onSidebarToggle).toHaveBeenCalledWith(true);
    expect($(host, '.vj-sidebar-nav a .sr-only').textContent).toBe('注文');
  });

  test('narrow: sidebar moves into the drawer, opened from the menu button and closed by a link', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    const open = signal(false);
    const host = render(() => AppShell({ sidebarOpen: open, sidebar: SidebarNav({ items: [{ label: '注文', href: '#orders' }] }) }, 'x'));
    const dialog = $<HTMLDialogElement>(host, 'dialog');
    expect(dialog.querySelector('.vj-sidebar-nav')).not.toBeNull();
    $<HTMLButtonElement>(host, 'button[aria-label="メニューを開く"]').click();
    expect(dialog.open).toBe(true);
    $<HTMLAnchorElement>(dialog, 'a').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(open()).toBe(false);
    expect(dialog.open).toBe(false);
  });

  test('sidebarScheme colors the whole sidebar and the drawer, including its own close button', () => {
    const host = render(() => AppShell({ sidebarScheme: 'dark', sidebar: 'メニュー' }, 'x'));
    expect($(host, '#vj-app-shell-sidebar').dataset.vjScheme).toBe('dark');
    expect($(host, 'dialog button[aria-label="メニューを閉じる"]').closest('[data-vj-scheme]')).toBe($(host, 'dialog'));
    expect($(host, 'main').closest('[data-vj-scheme]')).toBeNull();
    const plain = render(() => AppShell({ sidebar: 'メニュー' }, 'x'));
    expect(plain.querySelector('[data-vj-scheme]')).toBeNull();
  });
});
