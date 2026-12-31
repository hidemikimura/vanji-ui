import { html } from '@hidemikimura/vanji';
import { t } from '../../internal/i18n';
import { cx, pick, read, type MaybeReactive } from '../../internal/props';

export type ProgressVariant = 'primary' | 'success' | 'warning' | 'danger';

export interface ProgressProps {
  /** 今の値。undefined なら終わりの見えない処理（不確定）。 */
  value?: MaybeReactive<number | undefined>;
  /** 最大の値（既定 100）。 */
  max?: number;
  /** 何の進み具合か。棒の上に出し、読み上げの名前にもなる。省略すると、読み上げの名前は「進み具合」。 */
  label?: MaybeReactive<string | undefined>;
  /** 棒の色（既定 primary）。 */
  variant?: MaybeReactive<ProgressVariant>;
  /** 棒の太さ（sm 4px・md 8px。既定 md）。 */
  size?: 'sm' | 'md';
  /** 割合（%）を出す。 */
  showValue?: boolean;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const FILL: Record<ProgressVariant, string> = {
  primary: '[background-color:var(--vj-progress-fill,var(--vj-color-text-accent))]',
  success: '[background-color:var(--vj-progress-fill,var(--vj-color-text-success))]',
  warning: '[background-color:var(--vj-progress-fill,var(--vj-color-text-warning))]',
  danger: '[background-color:var(--vj-progress-fill,var(--vj-color-text-danger))]',
};

/** 0〜max に丸めた値（数でなければ undefined）。 */
export const clampProgress = (value: number | undefined, max: number): number | undefined =>
  value === undefined || value === null || !Number.isFinite(value) ? undefined : Math.min(max, Math.max(0, value));

/** 処理の進み具合を横の棒で示す。 */
export function Progress(props: ProgressProps = {}) {
  const max = props.max !== undefined && Number.isFinite(props.max) && props.max > 0 ? props.max : 100;
  const value = () => clampProgress(read(props.value), max);
  const percent = () => {
    const v = value();
    return v === undefined ? undefined : Math.round((v / max) * 100);
  };
  const label = () => read(props.label) || null;
  const showHeader = () => !!label() || (!!props.showValue && percent() !== undefined);
  return html`<div
    class=${cx('vj-progress flex flex-col gap-1.5', props.class)}
    role="progressbar"
    aria-valuemin="0"
    aria-valuemax=${String(max)}
    aria-valuenow=${value() === undefined ? null : String(value())}
    aria-label=${label() ?? t('progress.label')}
    data-indeterminate=${value() === undefined ? '' : null}
  >
    <div class=${showHeader() ? 'flex items-baseline justify-between gap-3 text-sm' : 'hidden'} aria-hidden="true">
      <span class="font-medium text-fg">${label()}</span>
      <span class=${props.showValue && percent() !== undefined ? 'tabular-nums text-fg-muted' : 'hidden'}>${percent()}%</span>
    </div>
    <div class=${cx('relative overflow-hidden rounded-full [background-color:var(--vj-progress-track,var(--vj-color-surface-track))]', props.size === 'sm' ? 'h-1' : 'h-2')}>
      <div
        class=${cx('h-full rounded-full', FILL[pick(read(props.variant), FILL, 'primary')], percent() === undefined ? 'absolute w-2/5 motion-safe:animate-[vj-indeterminate_1.4s_ease-in-out_infinite]' : 'transition-[width] duration-200 motion-reduce:transition-none')}
        style=${percent() === undefined ? null : `width: ${percent()}%`}
      ></div>
    </div>
  </div>`;
}
