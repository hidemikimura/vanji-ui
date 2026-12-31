import { html } from '@hidemikimura/vanji';
import { spinner as spinnerIcon } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { t } from '../../internal/i18n';
import { cx, pick, read, type MaybeReactive } from '../../internal/props';

export type SpinnerSize = 'sm' | 'md' | 'lg';
export type SpinnerVariant = 'current' | 'primary';

export interface SpinnerProps {
  /** 大きさ（sm 16px・md 20px・lg 24px。既定 md）。 */
  size?: MaybeReactive<SpinnerSize>;
  /** 色（current: 周りの文字色、primary: 主色。既定 current）。 */
  variant?: MaybeReactive<SpinnerVariant>;
  /** 読み上げる文言（既定: 「読み込み中」）。 */
  label?: MaybeReactive<string>;
  /** 読み上げない（ボタンの中など、ほかで状態を伝えているとき）。 */
  decorative?: boolean;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const SIZES: Record<SpinnerSize, string> = { sm: 'size-4', md: 'size-5', lg: 'size-6' };
const VARIANTS: Record<SpinnerVariant, string> = { current: 'text-current', primary: 'text-icon-accent' };

/** 読み込み中を示すスピナー。 */
export function Spinner(props: SpinnerProps = {}) {
  const sizeClass = () => SIZES[pick(read(props.size), SIZES, 'md')];
  const icon = () => renderIcon(spinnerIcon, cx('block motion-safe:animate-spin', sizeClass()));
  const label = () => (props.decorative ? null : read(props.label) || t('common.loading'));
  return html`<span
    class=${cx('vj-spinner inline-flex shrink-0', VARIANTS[pick(read(props.variant), VARIANTS, 'current')], props.class)}
    role=${props.decorative ? null : 'status'}
    aria-hidden=${props.decorative ? 'true' : null}
  >${icon()}<span class="sr-only">${label()}</span></span>`;
}
