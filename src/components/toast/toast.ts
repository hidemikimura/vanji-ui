import { each, effect, html, onCleanup, root, signal, untrack } from '@hidemikimura/vanji';
import { xMark } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { t } from '../../internal/i18n';
import { showPopover, hidePopover, topModal } from '../../internal/overlay';
import { cx, pick } from '../../internal/props';
import { STATUS_ICON_COLORS, STATUS_ICONS, STATUS_LABELS, type AlertVariant } from '../alert/alert';

export type ToastVariant = AlertVariant;

export interface ToastOptions {
  /** 通知の文言。 */
  message: string;
  /** 見出し（太字で 1 行目に出す）。 */
  heading?: string;
  /** 種類（既定 info）。warning・danger は role="alert" で読み上げる。 */
  variant?: ToastVariant;
  /** 自動で消えるまでのミリ秒。0 で消えない。既定: info・success 5 秒、warning 8 秒、danger とボタン付きは消えない。 */
  duration?: number;
  /** 閉じるボタンを出す（既定 true）。 */
  dismissible?: boolean;
  /** 操作のボタン（「元に戻す」など）。押すと onClick を呼んで閉じる。 */
  action?: { label: string; onClick?: () => void };
}

export interface ToastHandle {
  dismiss: () => void;
}

interface ToastItem extends Required<Pick<ToastOptions, 'message' | 'variant' | 'dismissible'>> {
  id: number;
  heading?: string;
  duration: number;
  action?: ToastOptions['action'];
}

const DEFAULT_DURATION: Record<ToastVariant, number> = { info: 5000, success: 5000, warning: 8000, danger: 0 };
const ITEM =
  'vj-toast pointer-events-auto flex w-[min(calc(100vw-2rem),24rem)] items-start gap-3 bg-surface-overlay p-3 text-sm text-fg shadow-overlay ring-1 ring-inset ring-line outline outline-1 outline-transparent [border-radius:var(--vj-toast-radius,var(--vj-radius-overlay))]';
const CLOSE =
  'inline-flex size-6 shrink-0 items-center justify-center rounded-md cursor-pointer text-fg-muted hover:bg-surface-sunken outline outline-1 outline-transparent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus';
const ACTION =
  'inline-flex min-h-(--vj-control-height-sm) items-center rounded-control px-2.5 text-sm font-semibold cursor-pointer hover:bg-surface-sunken outline outline-1 outline-transparent focus-visible:ring-2 focus-visible:ring-focus';

const items = signal<readonly ToastItem[]>([]);
let nextId = 1;
let region: { el: HTMLElement; dispose: () => void } | undefined;

const remove = (id: number) => items.update(list => list.filter(item => item.id !== id));
const isAssertive = (item: ToastItem) => item.variant === 'danger' || item.variant === 'warning';

/** 1 件の通知。マウスを重ねる・フォーカスがある間は、消えるまでの時間を止める。 */
function ToastView(item: ToastItem) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let remaining = item.duration;
  let startedAt = 0;
  let hovered = false;
  const start = () => {
    if (timer || remaining <= 0) return;
    startedAt = Date.now();
    timer = setTimeout(() => remove(item.id), remaining);
  };
  const pause = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = undefined;
    remaining = Math.max(0, remaining - (Date.now() - startedAt));
  };
  start();
  onCleanup(() => clearTimeout(timer));
  const onFocusOut = (event: FocusEvent) => {
    const el = event.currentTarget as HTMLElement;
    setTimeout(() => !hovered && !el.matches(':focus-within') && start());
  };
  const onAction = () => {
    item.action?.onClick?.();
    remove(item.id);
  };
  return html`<div
    class=${ITEM}
    data-variant=${item.variant}
    @pointerenter=${() => ((hovered = true), pause())}
    @pointerleave=${(e: PointerEvent) => ((hovered = false), !(e.currentTarget as HTMLElement).matches(':focus-within') && start())}
    @focusin=${pause}
    @focusout=${onFocusOut}
  >
    <span class=${cx('mt-0.5 inline-flex shrink-0', STATUS_ICON_COLORS[item.variant])}>${renderIcon(STATUS_ICONS[item.variant], 'size-5')}</span>
    <div class="min-w-0 flex-1">
      <span class="sr-only">${t(STATUS_LABELS[item.variant])}: </span>
      ${item.heading ? html`<div class="font-semibold">${item.heading}</div>` : null}
      <div class=${item.heading ? 'mt-0.5 text-fg-muted' : ''}>${item.message}</div>
      ${item.action ? html`<div class="mt-2 flex gap-2"><button type="button" class=${ACTION} @click=${onAction}>${item.action.label}</button></div>` : null}
    </div>
    ${item.dismissible ? html`<button type="button" class=${CLOSE} aria-label=${t('toast.dismiss')} @click=${() => remove(item.id)}>${renderIcon(xMark, 'size-4')}</button>` : null}
  </div>`;
}

/** 通知の置き場所。popover の最上位に置き、モーダルが開いているときはその中へ移す（背後が操作できなくなるため）。 */
function createRegion(): { el: HTMLElement; dispose: () => void } {
  return root(dispose => {
    const polite = () => items().filter(item => !isAssertive(item));
    const assertive = () => items().filter(isAssertive);
    const el = html`<div popover="manual" class="vj-toast-region pointer-events-none fixed inset-auto right-4 bottom-4 m-0 flex flex-col gap-2 overflow-visible border-0 bg-transparent p-0">
      <div role="status" aria-live="polite" class="flex flex-col gap-2">${each(polite(), item => ToastView(untrack(() => item)), { key: 'id' })}</div>
      <div role="alert" class="flex flex-col gap-2">${each(assertive(), item => ToastView(untrack(() => item)), { key: 'id' })}</div>
    </div>` as HTMLElement;
    effect(() => {
      const host = topModal() ?? document.body;
      if (el.parentNode !== host) host.append(el);
      if (items().length > 0) {
        hidePopover(el);
        showPopover(el);
      }
    });
    return { el, dispose };
  });
}

function show(input: string | ToastOptions): ToastHandle {
  const options = typeof input === 'string' ? { message: input } : input;
  const variant = pick(options.variant, DEFAULT_DURATION, 'info');
  const item: ToastItem = {
    id: nextId++,
    message: options.message,
    heading: options.heading,
    variant,
    dismissible: options.dismissible ?? true,
    action: options.action,
    duration: options.duration ?? (options.action ? 0 : DEFAULT_DURATION[variant]),
  };
  if (!region?.el.isConnected) {
    region?.dispose();
    region = createRegion();
  }
  items.update(list => [...list, item]);
  return { dismiss: () => remove(item.id) };
}

const variantShortcut = (variant: ToastVariant) => (message: string, options: Omit<ToastOptions, 'message' | 'variant'> = {}) =>
  show({ ...options, message, variant });

/**
 * 画面の隅に出す通知。`toast.success('保存しました')`、`toast({ message, action: { label: '元に戻す', onClick } })`。
 */
export const toast = Object.assign(show, {
  info: variantShortcut('info'),
  success: variantShortcut('success'),
  warning: variantShortcut('warning'),
  danger: variantShortcut('danger'),
  /** すべての通知を消す。 */
  clear: () => items.set([]),
});
