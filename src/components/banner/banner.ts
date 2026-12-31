import { html } from '@hidemikimura/vanji';
import { exclamationTriangle, informationCircle, xCircle, xMark } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { t } from '../../internal/i18n';
import { cx, model, pick, read, type Content, type MaybeReactive } from '../../internal/props';

export type BannerVariant = 'info' | 'warning' | 'danger';

export interface BannerProps {
  /** 種類（既定 info）。danger / warning はすぐ読み上げる。 */
  variant?: MaybeReactive<BannerVariant>;
  /** 閉じるボタンを出す。 */
  dismissible?: boolean;
  /** 出しているか（既定 true）。書き込めるシグナルを渡すと、閉じるボタンで false が書かれ、true に戻すとまた出る。 */
  open?: MaybeReactive<boolean>;
  /** 閉じるボタンが押されたとき。false を返すと閉じない。 */
  onDismiss?: () => boolean | void;
  /** 既定のアイコンを差し替える。 */
  icon?: Content;
  /** 文の後ろに並べる操作（ボタンなど）。 */
  actions?: Content;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const VARIANTS: Record<BannerVariant, string> = {
  info: '[--_bg:var(--vj-color-surface-inverse)] [--_fg:var(--vj-color-text-on-primary)]',
  warning: '[--_bg:var(--vj-color-warning-300)] [--_fg:var(--vj-color-neutral-900)]',
  danger: '[--_bg:var(--vj-color-danger-600)] [--_fg:var(--vj-color-text-on-primary)]',
};
const ICONS = { info: informationCircle, warning: exclamationTriangle, danger: xCircle } as const;
const LABELS = { info: 'alert.info', warning: 'alert.warning', danger: 'alert.danger' } as const;
const BASE =
  'vj-banner flex min-h-10 items-center gap-3 px-4 py-2 text-sm font-medium bg-(--vj-banner-bg,var(--_bg)) [color:var(--vj-banner-text,var(--_fg))] outline outline-1 outline-transparent';
const CONTENT =
  'flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center [&_a]:text-inherit [&_a]:underline [&_a]:underline-offset-2 [&_a:focus-visible]:rounded-sm [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-current';
const CLOSE =
  'inline-flex size-6 shrink-0 items-center justify-center rounded-md cursor-pointer text-current hover:[background-color:color-mix(in_oklab,currentColor_15%,transparent)] outline outline-1 outline-transparent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current';

/** 画面のいちばん上に、幅いっぱいで出す知らせ（保守の予定・障害など）。 */
export function Banner(props: BannerProps = {}, children?: Content) {
  const visible = model(props.open, true);
  const variant = () => pick(read(props.variant), VARIANTS, 'info');
  const dismiss = () => {
    if (props.onDismiss?.() === false) return;
    visible.set(false);
  };
  return html`<div class=${cx(BASE, VARIANTS[variant()], props.class)} role=${variant() === 'info' ? 'status' : 'alert'} ?hidden=${!visible()}>
    <span class="inline-flex shrink-0" aria-hidden="true">${props.icon ?? renderIcon(ICONS[variant()], 'size-5')}</span>
    <div class=${CONTENT}><span><span class="sr-only">${t(LABELS[variant()])}: </span>${read(children)}</span>${read(props.actions) ?? null}</div>
    ${props.dismissible ? html`<button type="button" class=${CLOSE} aria-label=${t('alert.dismiss')} @click=${dismiss}>${renderIcon(xMark, 'size-5')}</button>` : null}
  </div>`;
}
