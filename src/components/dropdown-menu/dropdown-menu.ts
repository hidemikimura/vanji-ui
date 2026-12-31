import { effect, html, onCleanup, signal } from '@hidemikimura/vanji';
import { chevronRight } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { followLayout, isPopoverOpen, setPopoverOpen } from '../../internal/overlay';
import { placeFloating, type Placement } from '../../internal/position';
import { cx, type Content, read } from '../../internal/props';
import { isImeKey } from '../../internal/keyboard';
import { syncTrigger } from '../popover/popover';

export interface MenuItem {
  /** onSelect に渡す値。 */
  value?: string;
  /** 項目の名前。 */
  label: Content;
  /** 文字の頭で探すときの文字（label が文字列ならそれ）。 */
  text?: string;
  /** 名前の前に出すもの（アイコンなど）。 */
  prefix?: Content;
  /** 選べなくする（矢印キーでは飛ばす）。 */
  disabled?: boolean;
  /** 選ぶとこのアドレスへ移動する。 */
  href?: string;
  /** リンクの target（'_blank' なら rel="noopener" も付く）。 */
  target?: string;
  /** 削除など破壊的な操作は danger。 */
  variant?: 'default' | 'danger';
  /** サブメニュー。 */
  items?: readonly MenuEntry[];
  /** この項目が選ばれたとき。 */
  onSelect?: () => void;
}
export interface MenuSeparator {
  /** 区切り線。 */
  separator: true;
}
export type MenuEntry = MenuItem | MenuSeparator;
export type MenuCloseReason = 'escape' | 'tab' | 'action' | 'outside';

export interface DropdownMenuProps {
  /** メニューを開くボタン（Button など）。 */
  trigger: Content;
  /** 項目・区切り線の並び（最初の 1 回だけ読む）。 */
  items: readonly MenuEntry[];
  /** 出る位置（既定 bottom-start）。入らなければ反対側に出る。 */
  placement?: Placement;
  /** メニューの名前（省略するとトリガーの aria-label、なければトリガーの文字）。 */
  label?: string;
  /** 項目が選ばれたとき（サブメニューの項目も）。false を返すとメニューを閉じない。 */
  onSelect?: (value: string | undefined, item: MenuItem) => boolean | void;
  /** 開いたとき。 */
  onOpen?: () => void;
  /** 閉じたとき（理由）。 */
  onClose?: (reason: MenuCloseReason) => void;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const MENU =
  'vj-menu fixed inset-auto m-0 max-h-[min(24rem,50dvh)] min-w-40 overflow-auto border-0 bg-surface-overlay p-1 text-fg shadow-overlay ring-1 ring-inset ring-line outline outline-1 outline-transparent [border-radius:var(--vj-menu-radius,var(--vj-radius-overlay))]';
const ITEM =
  'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm no-underline select-none cursor-default outline-none hover:bg-item-hover focus:bg-item-hover';
const SUBMENU_DELAY = 150;
const TYPEAHEAD_RESET = 500;

const isSeparator = (entry: MenuEntry): entry is MenuSeparator => 'separator' in entry;
const textOf = (item: MenuItem) => item.text ?? (typeof item.label === 'string' ? item.label : '');
/** トリガーの名前（aria-label、なければ文字）。アイコンだけで名前がなければ空。 */
const triggerName = (trigger: HTMLElement) => trigger.getAttribute('aria-label')?.trim() || trigger.textContent?.trim() || '';

/** ドロップダウンメニュー（WAI-ARIA の menu button）。矢印キー・Home / End・文字の頭・サブメニュー（→ ←）。 */
export function DropdownMenu(props: DropdownMenuProps) {
  const open = signal(false);
  const entryOf = new WeakMap<HTMLElement, MenuItem>();
  const submenuOf = new WeakMap<HTMLElement, HTMLElement>();
  const parentItemOf = new WeakMap<HTMLElement, HTMLElement>();
  let anchor!: HTMLElement;
  let root!: HTMLElement;
  let focusOnOpen: 'first' | 'last' = 'first';
  let reason: MenuCloseReason = 'outside';
  let returnFocus = false;
  let wasOpenOnPointerDown = false;
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;
  let typed = '';
  let typedTimer: ReturnType<typeof setTimeout> | undefined;
  let opened = false;
  onCleanup(() => (clearTimeout(hoverTimer), clearTimeout(typedTimer)));

  const itemsIn = (menu: HTMLElement) => [...menu.children].filter((el): el is HTMLElement => el.getAttribute('role') === 'menuitem');
  const enabledIn = (menu: HTMLElement) => itemsIn(menu).filter(el => el.getAttribute('aria-disabled') !== 'true');
  const focusItem = (item: HTMLElement | undefined) => {
    if (!item) return;
    for (const el of itemsIn(item.parentElement as HTMLElement)) el.tabIndex = el === item ? 0 : -1;
    item.focus();
  };
  const closeSubmenus = (menu: HTMLElement, except?: HTMLElement) => {
    for (const item of itemsIn(menu)) {
      const sub = submenuOf.get(item);
      if (!sub || item === except || !isPopoverOpen(sub)) continue;
      closeSubmenus(sub);
      setPopoverOpen(sub, false);
      item.setAttribute('aria-expanded', 'false');
    }
  };
  const openSubmenu = (item: HTMLElement, focus: boolean) => {
    const sub = submenuOf.get(item);
    if (!sub || item.getAttribute('aria-disabled') === 'true') return;
    closeSubmenus(item.parentElement as HTMLElement, item);
    if (!isPopoverOpen(sub)) {
      setPopoverOpen(sub, true);
      placeFloating(sub, item, 'right-start', 2);
      item.setAttribute('aria-expanded', 'true');
    }
    if (focus) focusItem(enabledIn(sub)[0]);
  };
  const closeSubmenu = (parentItem: HTMLElement) => {
    const sub = submenuOf.get(parentItem);
    if (sub) {
      closeSubmenus(sub);
      setPopoverOpen(sub, false);
    }
    parentItem.setAttribute('aria-expanded', 'false');
    focusItem(parentItem);
  };
  const close = (why: MenuCloseReason, focusTrigger: boolean) => {
    if (!open()) return;
    reason = why;
    returnFocus = focusTrigger;
    open.set(false);
  };
  const activate = (item: HTMLElement) => {
    const entry = entryOf.get(item);
    if (!entry || entry.disabled) return;
    if (entry.items) {
      openSubmenu(item, true);
      return;
    }
    entry.onSelect?.();
    const keepOpen = props.onSelect?.(entry.value, entry) === false;
    if (entry.href && item instanceof HTMLAnchorElement) item.click();
    if (!keepOpen) close('action', !entry.href);
  };

  const typeahead = (key: string, menu: HTMLElement, from: HTMLElement | null) => {
    clearTimeout(typedTimer);
    typed += key.toLowerCase();
    typedTimer = setTimeout(() => (typed = ''), TYPEAHEAD_RESET);
    const items = enabledIn(menu);
    const start = from ? items.indexOf(from) + (typed.length === 1 ? 1 : 0) : 0;
    const ordered = [...items.slice(start), ...items.slice(0, start)];
    focusItem(ordered.find(el => textOf(entryOf.get(el)!).toLowerCase().startsWith(typed)));
  };

  const onMenuKeydown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const item = (event.target as Element).closest<HTMLElement>('[role="menuitem"]');
    const menu = (item?.parentElement ?? root) as HTMLElement;
    const items = enabledIn(menu);
    const index = item ? items.indexOf(item) : -1;
    const parentItem = parentItemOf.get(menu);
    const handled = () => event.preventDefault();
    switch (event.key) {
      case 'ArrowDown':
        handled();
        return focusItem(items[(index + 1) % items.length]);
      case 'ArrowUp':
        handled();
        return focusItem(items[(index - 1 + items.length) % items.length]);
      case 'Home':
        handled();
        return focusItem(items[0]);
      case 'End':
        handled();
        return focusItem(items.at(-1));
      case 'ArrowRight':
        if (item && submenuOf.has(item)) {
          handled();
          openSubmenu(item, true);
        }
        return;
      case 'ArrowLeft':
        if (parentItem) {
          handled();
          closeSubmenu(parentItem);
        }
        return;
      case 'Enter':
      case ' ':
        handled();
        if (item) activate(item);
        return;
      case 'Escape':
        handled();
        event.stopPropagation();
        return parentItem ? closeSubmenu(parentItem) : close('escape', true);
      case 'Tab':
        return close('tab', true);
    }
    if (event.key.length === 1 && !isImeKey(event) && event.key !== ' ') typeahead(event.key, menu, item);
  };
  const onMenuClick = (event: MouseEvent) => {
    const item = (event.target as Element).closest<HTMLElement>('[role="menuitem"]');
    if (!item) return;
    if (item instanceof HTMLAnchorElement && event.isTrusted) {
      // リンクはブラウザが移動する。ここでは選んだことだけを伝える
      const entry = entryOf.get(item);
      if (!entry || entry.disabled) return event.preventDefault();
      entry.onSelect?.();
      if (props.onSelect?.(entry.value, entry) !== false) close('action', false);
      return;
    }
    const sub = submenuOf.get(item);
    if (sub && isPopoverOpen(sub)) closeSubmenu(item);
    else activate(item);
  };
  const onPointerMove = (event: PointerEvent) => {
    const item = (event.target as Element).closest<HTMLElement>('[role="menuitem"]');
    if (!item || item.getAttribute('aria-disabled') === 'true' || document.activeElement === item) return;
    focusItem(item);
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => (submenuOf.has(item) ? openSubmenu(item, false) : closeSubmenus(item.parentElement as HTMLElement)), SUBMENU_DELAY);
  };

  const renderItem = (entry: MenuItem) => {
    const cls = cx(ITEM, entry.variant === 'danger' ? 'text-fg-danger' : 'text-fg', entry.disabled && 'opacity-(--vj-opacity-disabled) cursor-not-allowed');
    const inner = html`${entry.prefix ? html`<span class="inline-flex shrink-0">${entry.prefix}</span>` : null}<span class="min-w-0 flex-1">${read(entry.label)}</span>${entry.items ? renderIcon(chevronRight, 'ms-auto size-4 shrink-0 text-fg-muted') : null}`;
    const el = (entry.href && !entry.disabled && !entry.items
      ? html`<a role="menuitem" tabindex="-1" class=${cls} href=${entry.href} target=${entry.target ?? null} rel=${entry.target === '_blank' ? 'noopener' : null}>${inner}</a>`
      : html`<div role="menuitem" tabindex="-1" class=${cls} aria-disabled=${entry.disabled ? 'true' : null} aria-haspopup=${entry.items ? 'menu' : null} aria-expanded=${entry.items ? 'false' : null}>${inner}</div>`) as HTMLElement;
    entryOf.set(el, entry);
    if (!entry.items) return [el];
    const sub = renderMenu(entry.items);
    submenuOf.set(el, sub);
    parentItemOf.set(sub, el);
    return [el, sub];
  };
  const renderMenu = (entries: readonly MenuEntry[], label?: string): HTMLElement =>
    html`<div popover="auto" role="menu" class=${MENU} aria-label=${label ?? null}>${entries.flatMap(entry =>
      isSeparator(entry) ? [html`<div role="separator" class="my-1 h-px bg-line-divider"></div>`] : renderItem(entry),
    )}</div>` as HTMLElement;

  root = renderMenu(props.items);
  root.addEventListener('keydown', onMenuKeydown);
  root.addEventListener('click', onMenuClick);
  root.addEventListener('pointermove', onPointerMove);
  root.addEventListener('toggle', event => {
    if ((event as ToggleEvent).newState === 'closed' && open()) close('outside', false);
  });

  const onTriggerKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    focusOnOpen = event.key === 'ArrowDown' ? 'first' : 'last';
    open.set(true);
  };
  const node = html`<span class=${cx('vj-dropdown-menu inline-flex', props.class)}>
    <span
      class="inline-flex"
      ref=${(el: HTMLElement) => (anchor = el)}
      @pointerdown=${() => (wasOpenOnPointerDown = open())}
      @click=${() => (wasOpenOnPointerDown || open() ? close('action', true) : ((focusOnOpen = 'first'), open.set(true)))}
      @keydown=${onTriggerKeydown}
    >${read(props.trigger)}</span>${root}</span>`;

  effect(() => {
    const isOpen = open();
    const trigger = syncTrigger(anchor, 'menu', isOpen);
    // 空の aria-label は名前を消してしまうので付けない
    const name = !props.label && trigger ? triggerName(trigger) : '';
    if (name) root.setAttribute('aria-label', name);
    else if (!props.label) root.removeAttribute('aria-label');
    if (isOpen === opened) return;
    opened = isOpen;
    if (isOpen) {
      setPopoverOpen(root, true);
      placeFloating(root, anchor, props.placement ?? 'bottom-start');
      const items = enabledIn(root);
      focusItem(focusOnOpen === 'last' ? items.at(-1) : items[0]);
      props.onOpen?.();
      onCleanup(followLayout(() => placeFloating(root, anchor, props.placement ?? 'bottom-start')));
      return;
    }
    closeSubmenus(root);
    if (isPopoverOpen(root)) setPopoverOpen(root, false);
    if (returnFocus) trigger?.focus();
    props.onClose?.(reason);
    reason = 'outside';
    returnFocus = false;
  });
  if (props.label) root.setAttribute('aria-label', props.label);
  return node;
}
