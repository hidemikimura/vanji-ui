import { effect, html, onCleanup, signal } from '@hidemikimura/vanji';
import { bars3, xMark } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { t } from '../../internal/i18n';
import { activeElement, lockScroll, pushModal, removeModal } from '../../internal/overlay';
import { cx, read, type Content, type MaybeReactive, model } from '../../internal/props';

export interface AppShellSidebarContext {
  /** サイドバーを細く（アイコンだけ）表示しているか。SidebarNav の compact に渡す。 */
  compact: () => boolean;
}

export interface AppShellProps {
  /** ヘッダーの中身（ロゴ・検索・ユーザーメニューなど）。 */
  header?: Content;
  /** サイドバーの中身。関数にすると、細い表示かどうかを受け取れる。 */
  sidebar?: Content | ((ctx: AppShellSidebarContext) => Content);
  /** サイドバーの配色。'dark' で、ドロワーの閉じるボタンも含めて濃い背景用の色になる（背景の色は --vj-app-shell-sidebar-bg で変える）。省略するとページと同じ。 */
  sidebarScheme?: 'light' | 'dark';
  /** ヘッダーの上に出す知らせ（Banner）。 */
  banner?: Content;
  /** 広い画面で、サイドバーの幅を切り替えるボタンを出す。 */
  sidebarCollapsible?: boolean;
  /** サイドバーを細くしているか。書き込めるシグナルを渡すと双方向。 */
  sidebarCollapsed?: MaybeReactive<boolean>;
  /** 狭い画面で、サイドバーのドロワーを開いているか。書き込めるシグナルを渡すと双方向。 */
  sidebarOpen?: MaybeReactive<boolean>;
  /** サイドバーの幅を切り替えたとき。 */
  onSidebarToggle?: (collapsed: boolean) => void;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const WIDE_QUERY = '(min-width: 48rem)';
const PEEK_OPEN_DELAY = 80;
const PEEK_CLOSE_DELAY = 150;
const BASE =
  'vj-app-shell grid min-h-dvh grid-cols-1 grid-rows-[auto_auto_1fr] bg-surface-muted text-fg md:transition-[grid-template-columns] md:duration-150 motion-reduce:transition-none [--vj-hh:var(--vj-app-shell-header-height,3.5rem)]';
const COLUMNS_WIDE = 'md:grid-cols-[var(--vj-app-shell-sidebar-width,16rem)_minmax(0,1fr)]';
const COLUMNS_COLLAPSED = 'md:grid-cols-[var(--vj-app-shell-sidebar-collapsed-width,4rem)_minmax(0,1fr)]';
const SIDEBAR =
  'sticky top-(--vj-hh) hidden h-[calc(100dvh-var(--vj-hh))] [background-color:var(--vj-app-shell-sidebar-bg,var(--vj-color-surface))] ring-1 ring-inset ring-line md:block';
const SIDEBAR_PANEL_COLLAPSED =
  'absolute inset-y-0 start-0 overflow-x-hidden overflow-y-auto p-3 [background-color:var(--vj-app-shell-sidebar-bg,var(--vj-color-surface))] ring-1 ring-inset ring-line transition-[width] duration-150 motion-reduce:transition-none';
const ICON_BUTTON =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-md cursor-pointer text-inherit bg-transparent hover:bg-surface-sunken outline outline-1 outline-transparent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus';

const matchWide = () => (typeof window.matchMedia === 'function' ? window.matchMedia(WIDE_QUERY) : undefined);

/**
 * 管理画面の枠組み: 上部のヘッダー、左のサイドバー、本文。
 * 広い画面（48rem 以上）ではサイドバーを常に出し、狭い画面ではヘッダーのボタンでドロワーとして開く。
 */
export function AppShell(props: AppShellProps, main?: Content) {
  const media = matchWide();
  const wide = signal(media?.matches ?? true);
  const collapsed = model(props.sidebarCollapsed, false);
  const drawerOpen = model(props.sidebarOpen, false);
  const peek = signal(false);
  const drawerShown = () => drawerOpen() && !wide();
  // メニューと dialog を決まった順に動かすため、drawerShown を 2 つに分けて持つ（下の effect が書く）
  const menuInDrawer = signal(false);
  const dialogShown = signal(false);
  const firstFrame = signal(false);
  // 列の幅は CSS（md:）が画面幅で出し分けるので、ここでは画面幅を見ない（判定が遅れても、最初から細く出る）
  const isCollapsed = () => !!props.sidebarCollapsible && collapsed();
  const compact = () => isCollapsed() && !peek() && !menuInDrawer();

  let sidebarBox!: HTMLElement;
  let sidebarHost!: HTMLElement;
  let drawerHost!: HTMLElement;
  let drawer!: HTMLDialogElement;
  let mainEl!: HTMLElement;
  let hovered = false;
  let peekTimer: ReturnType<typeof setTimeout> | undefined;
  let restoreFocus: HTMLElement | null = null;
  let releaseScroll: (() => void) | null = null;
  let frame = 0;

  const onMediaChange = () => {
    wide.set(media?.matches ?? true);
    if (wide()) drawerOpen.set(false);
  };
  media?.addEventListener('change', onMediaChange);
  onCleanup(() => {
    media?.removeEventListener('change', onMediaChange);
    clearTimeout(peekTimer);
    cancelAnimationFrame(frame);
    finishDrawer();
  });

  /** 細い表示のとき、マウスを重ねる・キーボードでフォーカスすると一時的に広げる。 */
  const updatePeek = () => {
    clearTimeout(peekTimer);
    if (!isCollapsed()) return peek.set(false);
    const keyboard = sidebarBox.matches(':focus-within') && !!document.activeElement?.matches(':focus-visible');
    const next = hovered || keyboard;
    if (next === peek()) return;
    if (keyboard && next) return peek.set(true);
    peekTimer = setTimeout(() => peek.set(next), next ? PEEK_OPEN_DELAY : PEEK_CLOSE_DELAY);
  };

  const toggleCollapsed = () => {
    collapsed.set(!collapsed());
    props.onSidebarToggle?.(collapsed());
  };

  const isDrawerOpen = () => drawer.open || drawer.hasAttribute('open');
  const finishDrawer = () => {
    if (!releaseScroll) return;
    releaseScroll();
    releaseScroll = null;
    removeModal(drawer);
    drawerOpen.set(false);
    const target = restoreFocus;
    restoreFocus = null;
    queueMicrotask(() => target?.isConnected && !isDrawerOpen() && target.focus());
  };
  // close イベントは遅れて届く。その前に開き直していたら、前に閉じたときのものなので何もしない
  const onDrawerClose = () => {
    if (!isDrawerOpen()) finishDrawer();
  };
  const onDrawerClick = (event: MouseEvent) => {
    const fromLink = (event.target as Element).closest?.('a[href]');
    if (event.target === drawer || fromLink) drawerOpen.set(false);
  };
  const skipToMain = (event: Event) => {
    event.preventDefault();
    mainEl.focus();
  };

  const sidebarContent = typeof props.sidebar === 'function' ? (props.sidebar as (ctx: AppShellSidebarContext) => Content)({ compact }) : props.sidebar;
  const sidebarNode = html`<div class="vj-app-shell-sidebar-content">${sidebarContent ?? null}</div>` as HTMLElement;

  const node = html`<div class=${cx(BASE, isCollapsed() ? COLUMNS_COLLAPSED : COLUMNS_WIDE, props.class)}>
    <button type="button" class="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-(--vj-z-drawer) focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:shadow-lg focus:outline focus:outline-2 focus:outline-focus" @click=${skipToMain}>${t('shell.skipToContent')}</button>
    <div class="col-span-full">${read(props.banner) ?? null}</div>
    <header class="sticky top-0 z-(--vj-z-sticky) col-span-full flex h-(--vj-hh) items-center gap-3 px-4 shadow-sm ring-1 ring-inset ring-line [background-color:var(--vj-app-shell-header-bg,var(--vj-color-surface))] [color:var(--vj-app-shell-header-text,var(--vj-color-text))]">
      <button type="button" class=${cx(ICON_BUTTON, 'md:hidden')} aria-label=${t('shell.openMenu')} aria-expanded=${drawerOpen() ? 'true' : 'false'} @click=${() => drawerOpen.set(true)}>${renderIcon(bars3, 'size-6')}</button>
      ${props.sidebarCollapsible ? html`<button type="button" class=${cx(ICON_BUTTON, 'max-md:hidden')} aria-label=${t('shell.toggleSidebar')} aria-expanded=${collapsed() ? 'false' : 'true'} aria-controls="vj-app-shell-sidebar" @click=${toggleCollapsed}>${renderIcon(bars3, 'size-6')}</button>` : null}
      <div class="flex min-w-0 flex-1 items-center gap-3">${read(props.header) ?? null}</div>
    </header>
    <div
      id="vj-app-shell-sidebar"
      data-vj-scheme=${props.sidebarScheme ?? null}
      class=${cx(SIDEBAR, isCollapsed() ? peek() && 'z-(--vj-z-drawer)' : 'overflow-auto p-3')}
      ref=${(el: HTMLElement) => (sidebarBox = el)}
      @pointerenter=${(e: PointerEvent) => e.pointerType !== 'touch' && ((hovered = true), updatePeek())}
      @pointerleave=${() => ((hovered = false), updatePeek())}
      @focusin=${() => queueMicrotask(updatePeek)}
      @focusout=${() => queueMicrotask(updatePeek)}
    ><div class=${isCollapsed() ? cx(SIDEBAR_PANEL_COLLAPSED, peek() ? 'w-(--vj-app-shell-sidebar-width,16rem) shadow-overlay' : 'w-full') : ''} ref=${(el: HTMLElement) => (sidebarHost = el)}></div></div>
    <main id="main" tabindex="-1" class="min-w-0 p-(--vj-app-shell-main-padding,calc(var(--vj-spacing)*4)) outline-none [background-color:var(--vj-app-shell-main-bg,transparent)] md:p-(--vj-app-shell-main-padding,calc(var(--vj-spacing)*6))" ref=${(el: HTMLElement) => (mainEl = el)}>${read(main) ?? null}</main>
    <dialog
      aria-label=${t('shell.openMenu')}
      data-vj-scheme=${props.sidebarScheme ?? null}
      class="m-0 h-dvh max-h-none w-[min(20rem,calc(100vw-3rem))] max-w-none overflow-auto border-0 p-0 text-fg shadow-overlay backdrop:bg-backdrop [background-color:var(--vj-app-shell-sidebar-bg,var(--vj-color-surface))]"
      ref=${(el: HTMLDialogElement) => (drawer = el)}
      @cancel=${(e: Event) => (e.preventDefault(), drawerOpen.set(false))}
      @close=${onDrawerClose}
      @click=${onDrawerClick}
    >
      <div class="flex h-full flex-col">
        <div class="flex h-(--vj-hh) shrink-0 items-center justify-end px-4"><button type="button" class=${ICON_BUTTON} aria-label=${t('shell.closeMenu')} @click=${() => drawerOpen.set(false)}>${renderIcon(xMark, 'size-6')}</button></div>
        <div class="min-h-0 flex-1 overflow-auto p-3" ref=${(el: HTMLElement) => (drawerHost = el)}></div>
      </div>
    </dialog>
  </div>`;

  // 開くときはメニューを移してから dialog を出し、閉じるときは dialog を閉じてからメニューを戻す
  // （フォーカスの移る先と読み上げが、いつも中身のそろったドロワー・開いたボタンになる）
  effect(() => {
    const shown = drawerShown();
    firstFrame();
    // 最初から開くときは、まだ document に無く showModal できない。次の描画まで待つ
    // （遅れた画面幅の判定もその前に届くので、広い画面で一瞬開くこともない）
    if (shown && !drawer.isConnected) {
      frame = requestAnimationFrame(() => firstFrame.set(true));
      return;
    }
    for (const step of shown ? [menuInDrawer, dialogShown] : [dialogShown, menuInDrawer]) step.set(shown);
  });
  // サイドバーの中身は 1 つだけ作り、ふだんは左の列に置く。ドロワーを開いている間だけドロワーへ移す。
  // matchMedia の判定は遅れることがあるので、画面幅だけでは置き場所を決めない
  effect(() => {
    const host = menuInDrawer() ? drawerHost : sidebarHost;
    if (sidebarNode.parentElement !== host) host.append(sidebarNode);
  });
  effect(() => {
    wide();
    collapsed();
    updatePeek();
  });
  effect(() => {
    const open = dialogShown();
    const isOpen = isDrawerOpen();
    if (open && !isOpen) {
      restoreFocus = activeElement();
      if (typeof drawer.showModal === 'function') drawer.showModal();
      else drawer.setAttribute('open', '');
      releaseScroll = lockScroll();
      pushModal(drawer);
    } else if (!open && isOpen) {
      if (typeof drawer.close === 'function') drawer.close();
      else drawer.removeAttribute('open');
      finishDrawer();
    }
  });
  return node;
}
