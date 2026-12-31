import { html } from '@hidemikimura/vanji';
import { t } from '../../internal/i18n';
import { cx, pick, read, type Content, type MaybeReactive } from '../../internal/props';
import { Spinner } from '../spinner/spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  /** 見た目（既定 secondary）。画面でいちばん大事な操作だけ primary。 */
  variant?: MaybeReactive<ButtonVariant>;
  /** 大きさ（既定 md）。 */
  size?: MaybeReactive<ButtonSize>;
  /** ボタンの種類（既定 button）。フォームを送るときは submit。 */
  type?: 'button' | 'submit' | 'reset';
  /** 押せなくする（ネイティブの disabled。フォーカスは外れる）。 */
  disabled?: MaybeReactive<boolean>;
  /**
   * disabled のあいだもフォーカスできるままにする（ネイティブの disabled ではなく aria-disabled になる）。
   * 押せない理由を Tooltip や aria-describedby で伝えるときに使う。理由の無いボタンには使わない。
   */
  focusableWhenDisabled?: boolean;
  /** 処理中。押せなくなり、スピナーを出す（フォーカスは残る）。 */
  loading?: MaybeReactive<boolean>;
  /** アイコンだけの正方形のボタン。label（aria-label）が必要。 */
  iconOnly?: boolean;
  /** 幅いっぱい。 */
  block?: boolean;
  /** 指定するとリンク（<a>）になる。 */
  href?: string;
  /** リンクを開く先（href のとき。_blank なら rel に noopener が付く）。 */
  target?: string;
  /** リンクの rel（href のとき）。 */
  rel?: string;
  /** リンク先を保存するときのファイル名（href のとき）。 */
  download?: string;
  /** 読み上げる名前（aria-label）。文字の無いボタンでは必ず渡す。 */
  label?: MaybeReactive<string | undefined>;
  /** aria-haspopup（メニューを開くボタンなど）。 */
  haspopup?: string;
  /** aria-expanded（開くものの開閉）。 */
  expanded?: MaybeReactive<boolean | undefined>;
  /** 文字の前に置く中身（アイコンなど）。 */
  prefix?: Content;
  /** 文字の後ろに置く中身（アイコンなど）。 */
  suffix?: Content;
  /** 押したとき。disabled・loading のあいだは呼ばれない。 */
  onClick?: (event: MouseEvent) => void;
  /** 外側の要素に足すクラス。 */
  class?: string;
  /** 中の <button>（href のときは <a>）を受け取る。 */
  ref?: (el: HTMLElement) => void;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    '[--_bg:var(--vj-button-primary-bg,var(--vj-button-bg,var(--vj-color-primary-600)))] [--_bg-hover:var(--vj-button-primary-bg-hover,var(--vj-button-bg-hover,var(--vj-color-primary-500)))] [--_fg:var(--vj-button-fg,var(--vj-color-text-on-primary))] [--_ring:var(--vj-button-ring,transparent)] [--_shadow:var(--vj-button-shadow,var(--vj-shadow-sm))]',
  secondary:
    '[--_bg:var(--vj-button-secondary-bg,var(--vj-button-bg,var(--vj-color-surface)))] [--_bg-hover:var(--vj-button-secondary-bg-hover,var(--vj-button-bg-hover,var(--vj-color-surface-muted)))] [--_fg:var(--vj-button-fg,var(--vj-color-text))] [--_ring:var(--vj-button-ring,var(--vj-color-ring-button))] [--_shadow:var(--vj-button-shadow,var(--vj-shadow-sm))]',
  danger:
    '[--_bg:var(--vj-button-danger-bg,var(--vj-button-bg,var(--vj-color-danger-600)))] [--_bg-hover:var(--vj-button-danger-bg-hover,var(--vj-button-bg-hover,var(--vj-color-danger-700)))] [--_fg:var(--vj-button-fg,var(--vj-color-text-on-primary))] [--_ring:var(--vj-button-ring,transparent)] [--_shadow:var(--vj-button-shadow,var(--vj-shadow-sm))]',
  ghost:
    '[--_bg:var(--vj-button-ghost-bg,var(--vj-button-bg,transparent))] [--_bg-hover:var(--vj-button-ghost-bg-hover,var(--vj-button-bg-hover,var(--vj-color-surface-sunken)))] [--_fg:var(--vj-button-fg,var(--vj-color-text))] [--_ring:var(--vj-button-ring,transparent)] [--_shadow:var(--vj-button-shadow,none)]',
};

const SIZES: Record<ButtonSize, string> = {
  sm: '[--_h:var(--vj-button-height,var(--vj-control-height-sm))] [--_px:var(--vj-button-padding-x,calc(var(--vj-spacing)*2.5))] [--_gap:calc(var(--vj-spacing)*1.5)] text-sm',
  md: '[--_h:var(--vj-button-height,var(--vj-control-height-md))] [--_px:var(--vj-button-padding-x,calc(var(--vj-spacing)*3))] [--_gap:calc(var(--vj-spacing)*2)] text-sm',
  lg: '[--_h:var(--vj-button-height,var(--vj-control-height-lg))] [--_px:var(--vj-button-padding-x,calc(var(--vj-spacing)*4))] [--_gap:calc(var(--vj-spacing)*2)] text-base',
};

const BASE =
  'vj-button relative isolate inline-flex min-h-(--_h) items-center justify-center gap-(--_gap) whitespace-nowrap select-none cursor-pointer no-underline bg-(--_bg) text-(--_fg) hover:bg-(--_bg-hover) ring-1 ring-inset ring-(--_ring) [border-radius:var(--vj-button-radius,var(--vj-radius-control))] [font-weight:var(--vj-button-font-weight,600)] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:[box-shadow:var(--_shadow)] outline outline-1 outline-transparent focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-(--vj-opacity-disabled) aria-disabled:cursor-not-allowed aria-disabled:opacity-(--vj-opacity-disabled) aria-busy:cursor-progress';

/** ボタン。`Button({ variant: 'primary', onClick: save }, '保存')` */
export function Button(props: ButtonProps = {}, children?: Content) {
  const disabled = () => !!read(props.disabled);
  const loading = () => !!read(props.loading);
  const classes = () =>
    cx(
      BASE,
      VARIANTS[pick(read(props.variant), VARIANTS, 'secondary')],
      SIZES[pick(read(props.size), SIZES, 'md')],
      props.iconOnly ? 'w-(--_h) p-0' : 'px-(--_px)',
      props.block && 'w-full',
      props.class,
    );
  const expanded = () => {
    const value = read(props.expanded);
    return value === undefined ? null : String(value);
  };
  const guard = (event: MouseEvent) => {
    if (disabled() || loading()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    props.onClick?.(event);
  };
  const ref = (el: HTMLElement) => props.ref?.(el);
  const spinner = () =>
    loading() ? html`<span class="inline-flex">${Spinner({ size: 'sm', decorative: true })}<span class="sr-only">${t('common.loading')}</span></span>` : null;
  const inner = html`${spinner()}${props.prefix ? html`<span class="inline-flex">${read(props.prefix)}</span>` : null}<span class="inline-flex items-center">${read(children)}</span>${props.suffix ? html`<span class="inline-flex">${read(props.suffix)}</span>` : null}`;

  if (props.href !== undefined) {
    const rel = props.rel ?? (props.target === '_blank' ? 'noopener' : undefined);
    return html`<a
      class=${classes()}
      href=${disabled() ? null : props.href}
      target=${props.target ?? null}
      rel=${rel ?? null}
      download=${props.download ?? null}
      role=${disabled() ? 'link' : null}
      aria-disabled=${disabled() || loading() ? 'true' : null}
      aria-busy=${loading() ? 'true' : null}
      aria-label=${read(props.label) ?? null}
      aria-haspopup=${props.haspopup ?? null}
      aria-expanded=${expanded()}
      ref=${ref}
      @click=${guard}
    >${inner}</a>`;
  }
  return html`<button
    class=${classes()}
    type=${props.type ?? 'button'}
    ?disabled=${disabled() && !props.focusableWhenDisabled}
    aria-disabled=${(loading() && !disabled()) || (disabled() && props.focusableWhenDisabled) ? 'true' : null}
    aria-busy=${loading() ? 'true' : null}
    aria-label=${read(props.label) ?? null}
    aria-haspopup=${props.haspopup ?? null}
    aria-expanded=${expanded()}
    ref=${ref}
    @click=${guard}
  >${inner}</button>`;
}
