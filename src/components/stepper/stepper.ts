import { each, html, onCleanup, signal } from '@hidemikimura/vanji';
import { check, exclamationCircle } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { t } from '../../internal/i18n';
import { cx, read, type Content, type MaybeReactive } from '../../internal/props';

export interface StepItem {
  /** 段階を見分ける値（StepperProps の value と比べる）。 */
  value: string;
  /** 段階の名前。 */
  label: Content;
  /** 名前の下の補足（選んだ値の要約など）。 */
  description?: Content;
  /** 誤りがある（警告のアイコンと危険色。読み上げにも伝わる）。 */
  error?: boolean;
  /** navigable でも選べない。 */
  disabled?: boolean;
}

export type StepStatus = 'complete' | 'current' | 'upcoming';

export interface StepperProps {
  /** 段階の並び。 */
  steps: MaybeReactive<readonly StepItem[]>;
  /** 今の段階の value。 */
  value: MaybeReactive<string>;
  /** vertical: 縦に並べる。horizontal（既定）でも、幅が 32rem より狭いと縦になる。 */
  orientation?: 'horizontal' | 'vertical';
  /** 大きさ（既定 md）。 */
  size?: 'sm' | 'md';
  /** 済んだ段階を押して戻れるようにする。 */
  navigable?: boolean;
  /** nav の名前（既定「進行状況」）。 */
  label?: string;
  /** 済んだ段階が押されたとき（navigable のとき）。 */
  onChange?: (value: string) => void;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

/** この幅より狭いと、横向きでも縦に並べる。 */
const NARROW_WIDTH = 512;
const INDICATOR = { sm: 'size-6 text-xs', md: 'size-8 text-sm' } as const;
const LABEL_COLOR = { error: 'text-fg-danger', complete: 'text-fg', current: 'text-fg font-semibold', upcoming: 'text-fg-muted' } as const;
const INDICATOR_COLOR = {
  error: 'text-fg-danger [background-color:var(--vj-color-surface-danger)] [border-color:currentColor]',
  complete: 'text-fg-on-primary [background-color:var(--vj-stepper-complete-color,var(--vj-color-primary-600))] [border-color:var(--vj-stepper-complete-color,var(--vj-color-primary-600))]',
  current: '[color:var(--vj-stepper-current-color,var(--vj-color-text-accent))] [border-color:var(--vj-stepper-current-color,var(--vj-color-primary-600))] [background-color:var(--vj-color-surface)]',
  upcoming: 'text-fg-muted [border-color:var(--vj-stepper-upcoming-color,var(--vj-color-ring-control))] [background-color:var(--vj-color-surface)]',
} as const;
const FOCUS = 'outline outline-1 outline-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** 段階の状態（今の段階より前は済、後は未）。value が見つからなければすべて未。 */
export const stepStatus = (values: readonly string[], current: string, index: number): StepStatus => {
  const at = values.indexOf(current);
  return at < 0 || index > at ? 'upcoming' : index < at ? 'complete' : 'current';
};

/** 段階を踏む入力の、今の位置と進み具合を見せる。 */
export function Stepper(props: StepperProps) {
  const narrow = signal(false);
  const size = props.size === 'sm' ? 'sm' : 'md';
  const vertical = () => props.orientation === 'vertical' || narrow();
  const steps = () => read(props.steps);
  const status = (step: StepItem) => {
    const list = steps();
    return stepStatus(list.map(s => s.value), read(props.value), list.indexOf(step));
  };
  const indexOf = (step: StepItem) => steps().indexOf(step);
  const visual = (step: StepItem) => (step.error ? 'error' : status(step));
  const interactive = (step: StepItem) => !!props.navigable && status(step) === 'complete' && !step.disabled;
  const isLast = (step: StepItem) => indexOf(step) === steps().length - 1;

  const indicator = (step: StepItem) =>
    html`<span aria-hidden="true" class=${cx('inline-flex shrink-0 items-center justify-center rounded-full border-2 font-medium', INDICATOR[size], INDICATOR_COLOR[visual(step)])}>${step.error ? renderIcon(exclamationCircle, size === 'sm' ? 'size-4' : 'size-5') : status(step) === 'complete' ? renderIcon(check, size === 'sm' ? 'size-4' : 'size-5') : String(indexOf(step) + 1)}</span>`;
  const text = (step: StepItem) =>
    html`<span class="flex min-w-0 flex-col text-start"><span class=${cx('text-sm break-words', LABEL_COLOR[visual(step)])}><span class="sr-only">${t('stepper.position', { index: indexOf(step) + 1, total: steps().length })}</span>${read(step.label)}<span class="sr-only">${step.error ? t('stepper.error') : t(`stepper.${status(step)}`)}</span></span>${step.description ? html`<span class="text-xs break-words text-fg-muted">${read(step.description)}</span>` : null}</span>`;
  const connector = (step: StepItem) =>
    isLast(step)
      ? null
      : html`<span aria-hidden="true" class=${cx(vertical() ? 'mt-1 min-h-6 w-0.5 flex-1' : 'mx-2 mt-[calc(var(--_ind)/2)] h-0.5 min-w-4 flex-1', status(step) === 'complete' ? '[background-color:var(--vj-stepper-complete-color,var(--vj-color-primary-600))]' : 'bg-line-divider')}></span>`;
  const body = (step: StepItem) =>
    vertical()
      ? html`<span class="flex flex-col items-center">${indicator(step)}${connector(step)}</span><span class=${cx('min-w-0 pt-1', !isLast(step) && 'pb-6')}>${text(step)}</span>`
      : html`${indicator(step)}${text(step)}`;
  const wrapper = (step: StepItem) => {
    const base = vertical() ? 'flex w-full gap-3 text-start' : 'flex items-start gap-3 text-start';
    return interactive(step)
      ? html`<button type="button" class=${cx(base, 'rounded-md cursor-pointer bg-transparent p-0', FOCUS)} @click=${() => props.onChange?.(step.value)}>${body(step)}</button>`
      : html`<span class=${base}>${body(step)}</span>`;
  };

  let list!: HTMLElement;
  const node = html`<nav class=${cx('vj-stepper', props.class)} aria-label=${props.label ?? t('stepper.label')}>
    <ol class=${cx('m-0 flex list-none p-0', vertical() ? 'flex-col' : 'items-start gap-x-2')} style=${`--_ind: ${size === 'sm' ? '1.5rem' : '2rem'}`} ref=${(el: HTMLElement) => (list = el)}>${each(steps(), step => html`<li class=${cx('flex', !vertical() && !isLast(step) && 'flex-1 items-start')} aria-current=${status(step) === 'current' ? 'step' : null}>${wrapper(step)}${vertical() ? null : connector(step)}</li>`, { key: 'value' })}</ol>
  </nav>`;
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(entries => {
      const width = entries[0]?.contentRect.width ?? NARROW_WIDTH;
      narrow.set(width > 0 && width < NARROW_WIDTH);
    });
    observer.observe(list);
    onCleanup(() => observer.disconnect());
  }
  return node;
}
