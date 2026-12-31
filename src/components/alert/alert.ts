import { html } from '@hidemikimura/vanji';
import { checkCircle, exclamationTriangle, informationCircle, xCircle, xMark } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import type { IconDef } from '../../icons/types';
import { t, type MessageKey } from '../../internal/i18n';
import { cx, model, pick, read, type Content, type MaybeReactive } from '../../internal/props';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps {
  /** 種類（既定 info）。danger / warning はすぐ読み上げる。 */
  variant?: MaybeReactive<AlertVariant>;
  /** 太字の見出し。 */
  title?: Content;
  /** 本文の下に並べる操作（ボタンなど）。 */
  actions?: Content;
  /** 既定のアイコンを差し替える。 */
  icon?: Content;
  /** 閉じるボタンを出す。 */
  dismissible?: boolean;
  /** 出しているか（既定 true）。書き込めるシグナルを渡すと、閉じるボタンで false が書かれ、true に戻すとまた出る。 */
  open?: MaybeReactive<boolean>;
  /** 閉じるボタンが押されたとき。false を返すと閉じない。 */
  onDismiss?: () => boolean | void;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const VARIANTS: Record<AlertVariant, string> = {
  info: 'bg-surface-info text-fg-info-strong ring-icon-info/20',
  success: 'bg-surface-success text-fg-success-strong ring-icon-success/20',
  warning: 'bg-surface-warning text-fg-warning-strong ring-icon-warning/20',
  danger: 'bg-surface-danger text-fg-danger-strong ring-icon-danger/20',
};
export const STATUS_ICON_COLORS: Record<AlertVariant, string> = {
  info: 'text-icon-info',
  success: 'text-icon-success',
  warning: 'text-icon-warning',
  danger: 'text-icon-danger',
};
export const STATUS_ICONS: Record<AlertVariant, IconDef> = {
  info: informationCircle,
  success: checkCircle,
  warning: exclamationTriangle,
  danger: xCircle,
};
export const STATUS_LABELS: Record<AlertVariant, MessageKey> = {
  info: 'alert.info',
  success: 'alert.success',
  warning: 'alert.warning',
  danger: 'alert.danger',
};
const BASE =
  'vj-alert flex items-start gap-3 p-(--vj-alert-padding,calc(var(--vj-spacing)*4)) ring-1 ring-inset outline outline-1 outline-transparent [border-radius:var(--vj-alert-radius,var(--vj-radius-card))]';
const CLOSE =
  'inline-flex size-6 shrink-0 items-center justify-center rounded-md cursor-pointer text-current hover:[background-color:color-mix(in_oklab,currentColor_8%,transparent)] outline outline-1 outline-transparent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus';

/** ページ内の通知。 */
export function Alert(props: AlertProps = {}, children?: Content) {
  const visible = model(props.open, true);
  const variant = () => pick(read(props.variant), VARIANTS, 'info');
  const dismiss = () => {
    if (props.onDismiss?.() === false) return;
    visible.set(false);
  };
  // アイコンは飾り（種類は sr-only の文字で伝える）。差し替えたものも読み上げない
  const icon = () => props.icon ?? renderIcon(STATUS_ICONS[variant()], 'size-5');
  return html`<div
    class=${cx(BASE, VARIANTS[variant()], props.class)}
    role=${variant() === 'danger' || variant() === 'warning' ? 'alert' : 'status'}
    ?hidden=${!visible()}
  >
    <span class=${cx('mt-0.5 inline-flex shrink-0', STATUS_ICON_COLORS[variant()])} aria-hidden="true">${icon()}</span>
    <div class="min-w-0 flex-1 text-sm">
      <span class="sr-only">${t(STATUS_LABELS[variant()])}: </span>
      ${props.title ? html`<div class="font-semibold">${read(props.title)}</div>` : null}
      <div class=${props.title ? 'mt-1' : ''}>${read(children)}</div>
      ${props.actions ? html`<div class="mt-3 flex gap-2">${read(props.actions)}</div>` : null}
    </div>
    ${props.dismissible ? html`<button type="button" class=${CLOSE} aria-label=${t('alert.dismiss')} @click=${dismiss}>${renderIcon(xMark, 'size-5')}</button>` : null}
  </div>`;
}
