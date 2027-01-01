import { effect, html, signal, type Signal } from '@hidemikimura/vanji';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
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

  /** 画面幅の判定。set で変え、change を届ける（届くまでの遅れも再現できる）。 */
  const stubMedia = (matches: boolean) => {
    const listeners = new Set<() => void>();
    const media = { matches, addEventListener: (_: string, fn: () => void) => listeners.add(fn), removeEventListener: (_: string, fn: () => void) => listeners.delete(fn) };
    vi.stubGlobal('matchMedia', () => media);
    return { set: (next: boolean) => ((media.matches = next), listeners.forEach(fn => fn())) };
  };
  const ITEMS = [{ label: '注文', href: '#orders' }];
  const column = (host: HTMLElement) => $(host, '#vj-app-shell-sidebar');
  const openMenu = (host: HTMLElement) => {
    const button = $<HTMLButtonElement>(host, 'button[aria-label="メニューを開く"]');
    button.focus();
    button.click();
    return button;
  };

  test('the menu is in the column before the width is known, and the same DOM stays there when change arrives', () => {
    const media = stubMedia(false);
    const sidebar = vi.fn(() => SidebarNav({ items: ITEMS }));
    const host = render(() => AppShell({ sidebar }, 'x'));
    const nav = $(host, '.vj-sidebar-nav');
    expect(column(host).contains(nav)).toBe(true);
    const observer = new MutationObserver(() => {});
    observer.observe(host, { childList: true, subtree: true });
    media.set(true);
    expect(observer.takeRecords()).toEqual([]);
    observer.disconnect();
    expect(column(host).contains(nav)).toBe(true);
    expect(host.querySelectorAll('.vj-sidebar-nav')).toHaveLength(1);
    expect(sidebar).toHaveBeenCalledTimes(1);
  });

  const CLOSERS: Record<string, (dialog: HTMLDialogElement, open: Signal<boolean>) => void> = {
    'the close button': dialog => $<HTMLButtonElement>(dialog, 'button[aria-label="メニューを閉じる"]').click(),
    Escape: dialog => dialog.dispatchEvent(new Event('cancel', { cancelable: true })),
    'the backdrop': dialog => dialog.click(),
    'a link': dialog => void $(dialog, 'a').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })),
    'sidebarOpen from outside': (_, open) => open.set(false),
    // Esc を続けて押したときなど、cancel を経ずにブラウザが閉じる
    'the browser itself': dialog => (dialog.removeAttribute('open'), void dialog.dispatchEvent(new Event('close'))),
  };
  test.each(Object.entries(CLOSERS))('narrow: the menu is in the drawer only while it is open (closed by %s)', async (_, close) => {
    stubMedia(false);
    const open = signal(false);
    const host = render(() => AppShell({ sidebarOpen: open, sidebar: SidebarNav({ items: ITEMS }) }, 'x'));
    const dialog = $<HTMLDialogElement>(host, 'dialog');
    const nav = $(host, '.vj-sidebar-nav');
    expect(column(host).contains(nav)).toBe(true);
    const button = openMenu(host);
    expect(dialog.open).toBe(true);
    expect(dialog.contains(nav)).toBe(true);
    expect(document.documentElement.style.overflow).toBe('hidden');
    $<HTMLAnchorElement>(nav, 'a').focus();
    close(dialog, open);
    await vi.waitFor(() => expect(document.documentElement.style.overflow).toBe(''));
    await Promise.resolve();
    expect(open()).toBe(false);
    expect(dialog.open).toBe(false);
    expect(column(host).contains(nav)).toBe(true);
    expect(document.activeElement).toBe(button);
  });

  test('narrow: the menu has moved and is no longer compact when the drawer is shown', () => {
    stubMedia(false);
    const collapsed = signal(false);
    const host = render(() => AppShell({ sidebarCollapsible: true, sidebarCollapsed: collapsed, sidebar: ({ compact }) => SidebarNav({ items: ITEMS, compact }) }, 'x'));
    const dialog = $<HTMLDialogElement>(host, 'dialog');
    collapsed.set(true); // 後から細くしても、順番は変わらない
    const atShow: unknown[] = [];
    dialog.showModal = () => {
      atShow.push(!!dialog.querySelector('.vj-sidebar-nav'), !!dialog.querySelector('.vj-sidebar-nav .sr-only'));
      dialog.setAttribute('open', '');
    };
    openMenu(host);
    expect(atShow).toEqual([true, false]);
  });

  test('widening while the drawer is open closes it and returns the menu to the column', () => {
    const media = stubMedia(false);
    const open = signal(false);
    const host = render(() => AppShell({ sidebarOpen: open, sidebar: SidebarNav({ items: ITEMS }) }, 'x'));
    openMenu(host);
    media.set(true);
    expect(open()).toBe(false);
    expect($<HTMLDialogElement>(host, 'dialog').open).toBe(false);
    expect(column(host).querySelector('.vj-sidebar-nav')).not.toBeNull();
  });

  test('sidebarCollapsed is narrow from the start, even before the width is known', () => {
    const media = stubMedia(false);
    const seen: boolean[] = [];
    const host = render(() =>
      AppShell({ sidebarCollapsible: true, sidebarCollapsed: true, sidebar: ({ compact }) => (effect(() => void seen.push(compact())), SidebarNav({ items: ITEMS, compact })) }, 'x'),
    );
    const classes = () => [$(host, '.vj-app-shell').className, column(host).className, column(host).firstElementChild!.className];
    const before = classes();
    expect(before[0]).toContain('--vj-app-shell-sidebar-collapsed-width');
    media.set(true);
    expect(classes()).toEqual(before);
    expect(seen).toEqual([true]);
  });

  test('narrow: the menu in the drawer is not compact, even with sidebarCollapsed', () => {
    stubMedia(false);
    const open = signal(false);
    let isCompact!: () => boolean;
    const host = render(() => AppShell({ sidebarOpen: open, sidebarCollapsible: true, sidebarCollapsed: true, sidebar: ({ compact }) => ((isCompact = compact), SidebarNav({ items: ITEMS, compact })) }, 'x'));
    openMenu(host);
    expect(isCompact()).toBe(false);
    expect($(host, 'dialog .vj-sidebar-nav').querySelector('.sr-only')).toBeNull();
    open.set(false);
    expect(isCompact()).toBe(true);
  });

  const nextFrame = () => new Promise(done => requestAnimationFrame(done));
  /** ブラウザと同じように動く showModal / close（document に無いと例外、close イベントはあとから届く）。 */
  const nativeDialog = () => {
    const proto = HTMLDialogElement.prototype;
    const original = { showModal: proto.showModal, close: proto.close };
    proto.showModal = function () {
      if (!this.isConnected) throw new Error('The element is not in a Document.');
      this.setAttribute('open', '');
    };
    proto.close = function () {
      this.removeAttribute('open');
      setTimeout(() => this.dispatchEvent(new Event('close')));
    };
    return () => void Object.assign(proto, original);
  };

  describe('with the native dialog', () => {
    let restore = () => {};
    beforeEach(() => void (restore = nativeDialog()));
    afterEach(() => restore());

    test('narrow: sidebarOpen can be true from the start', async () => {
      stubMedia(false);
      const open = signal(true);
      const host = render(() => AppShell({ sidebarOpen: open, sidebar: SidebarNav({ items: ITEMS }) }, '本文'));
      expect($(host, 'main').textContent).toBe('本文');
      await nextFrame();
      expect($<HTMLDialogElement>(host, 'dialog').open).toBe(true);
      expect(host.querySelector('dialog .vj-sidebar-nav')).not.toBeNull();
      open.set(false);
      expect(column(host).querySelector('.vj-sidebar-nav')).not.toBeNull();
      expect(document.documentElement.style.overflow).toBe('');
    });

    test('sidebarOpen from the start never opens the drawer when the width turns out to be wide', async () => {
      const media = stubMedia(false);
      const host = render(() => AppShell({ sidebarOpen: true, sidebar: SidebarNav({ items: ITEMS }) }, 'x'));
      const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
      expect(column(host).querySelector('.vj-sidebar-nav')).not.toBeNull();
      media.set(true);
      await nextFrame();
      expect(showModal).not.toHaveBeenCalled();
      expect(column(host).querySelector('.vj-sidebar-nav')).not.toBeNull();
    });

    test('reopening right after closing keeps the drawer open, and closing it releases the scroll', async () => {
      stubMedia(false);
      const open = signal(false);
      const host = render(() => AppShell({ sidebarOpen: open, sidebar: SidebarNav({ items: ITEMS }) }, 'x'));
      const dialog = $<HTMLDialogElement>(host, 'dialog');
      const button = openMenu(host);
      open.set(false);
      open.set(true);
      await new Promise(done => setTimeout(done, 10)); // 前の close イベントが届く
      expect(open()).toBe(true);
      expect(dialog.open).toBe(true);
      expect(dialog.querySelector('.vj-sidebar-nav')).not.toBeNull();
      expect(document.documentElement.style.overflow).toBe('hidden');
      open.set(false);
      await new Promise(done => setTimeout(done, 10));
      expect(document.documentElement.style.overflow).toBe('');
      expect(document.activeElement).toBe(button);
    });
  });

  test('without matchMedia it is treated as wide: sidebarOpen does not open the drawer', () => {
    vi.stubGlobal('matchMedia', undefined);
    const open = signal(false);
    const host = render(() => AppShell({ sidebarOpen: open, sidebar: SidebarNav({ items: ITEMS }) }, 'x'));
    open.set(true);
    expect($<HTMLDialogElement>(host, 'dialog').open).toBe(false);
    expect(column(host).querySelector('.vj-sidebar-nav')).not.toBeNull();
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
