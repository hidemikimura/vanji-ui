import { html } from '@hidemikimura/vanji';
import { cx, pick, read, type Content, type MaybeReactive } from '../../internal/props';

export type BadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
export type BadgeSize = 'sm' | 'md';

export interface BadgeProps {
  /** 色の種類（既定 neutral）。 */
  variant?: MaybeReactive<BadgeVariant>;
  /** 大きさ（既定 md）。表の中では sm。 */
  size?: MaybeReactive<BadgeSize>;
  /** 先頭に小さな丸を付ける。 */
  dot?: boolean;
  /** 文字の前に置く中身（アイコンなど）。 */
  prefix?: Content;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: '[--_bg:var(--vj-color-surface-sunken)] [--_fg:var(--vj-color-text-secondary)] [--_rc:var(--vj-color-ring-control)]',
  primary: '[--_bg:var(--vj-color-surface-accent)] [--_fg:var(--vj-color-text-accent)] [--_rc:var(--vj-color-icon-accent)]',
  success: '[--_bg:var(--vj-color-surface-success)] [--_fg:var(--vj-color-text-success)] [--_rc:var(--vj-color-icon-success)]',
  warning: '[--_bg:var(--vj-color-surface-warning)] [--_fg:var(--vj-color-text-warning)] [--_rc:var(--vj-color-icon-warning)]',
  danger: '[--_bg:var(--vj-color-surface-danger)] [--_fg:var(--vj-color-text-danger)] [--_rc:var(--vj-color-icon-danger)]',
  info: '[--_bg:var(--vj-color-surface-info)] [--_fg:var(--vj-color-text-info)] [--_rc:var(--vj-color-icon-info)]',
};
const SIZES: Record<BadgeSize, string> = { sm: 'px-1.5 py-0.5 text-xs gap-1', md: 'px-2 py-1 text-sm gap-1.5' };
const BASE =
  'vj-badge inline-flex items-center whitespace-nowrap font-medium bg-(--vj-badge-bg,var(--_bg)) [color:var(--vj-badge-text,var(--_fg))] ring-1 ring-inset [--tw-ring-color:var(--vj-badge-border,color-mix(in_oklab,var(--_rc)_20%,transparent))] outline outline-1 outline-transparent [border-radius:var(--vj-badge-radius,var(--vj-radius-md))]';

/** 状態やカテゴリを示す小さなラベル。 */
export function Badge(props: BadgeProps = {}, children?: Content) {
  return html`<span
    class=${cx(BASE, VARIANTS[pick(read(props.variant), VARIANTS, 'neutral')], SIZES[pick(read(props.size), SIZES, 'md')], props.class)}
  >${props.dot ? html`<span aria-hidden="true" class="size-1.5 shrink-0 rounded-full [background-color:var(--vj-badge-dot-color,currentColor)]"></span>` : null}${props.prefix ? html`<span class="inline-flex">${read(props.prefix)}</span>` : null}<span>${read(children)}</span></span>`;
}
