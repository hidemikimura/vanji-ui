import { effect, html, onCleanup, signal } from '@hidemikimura/vanji';
import { hidePopover, showPopover } from '../../internal/overlay';
import { floatingPosition, placeFloating, type Box } from '../../internal/position';
import { cx, read, uid, type Content, type MaybeReactive } from '../../internal/props';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface TooltipProps {
  /** 出す文字（空なら出さない）。 */
  text: MaybeReactive<string>;
  /** 出る位置（既定 top）。入らなければ反対側に出る。 */
  placement?: TooltipPlacement;
  /** マウスを重ねてから出るまでのミリ秒（既定 300）。フォーカスではすぐに出る。 */
  delay?: number;
  /** 出さない。 */
  disabled?: MaybeReactive<boolean>;
  /** 改行を保って折り返す。 */
  multiline?: boolean;
}

const GAP = 6;
const HIDE_DELAY = 120;
const POPUP =
  'vj-tooltip pointer-events-auto fixed m-0 border-0 px-2.5 py-1.5 text-xs font-medium leading-5 shadow-md [background-color:var(--vj-tooltip-bg,var(--vj-color-surface-inverse))] [color:var(--vj-tooltip-text,var(--vj-color-text-on-primary))] outline outline-1 outline-transparent [border-radius:var(--vj-tooltip-radius,var(--vj-radius-md))]';

/** トリガーの周りに、画面からはみ出さない位置を計算する（入らなければ反対側へ）。 */
export const tooltipPosition = (anchor: Box, popup: { width: number; height: number }, placement: TooltipPlacement, viewport: { width: number; height: number }) => {
  const { top, left } = floatingPosition(anchor, popup, placement, viewport, GAP);
  return { top, left };
};

/** 補足の説明を、マウスを重ねる・フォーカスしたときに出す。`Tooltip({ text: '削除' }, Button({ iconOnly: true, … }))` */
export function Tooltip(props: TooltipProps, trigger: Content) {
  const id = uid('tooltip');
  const open = signal(false);
  let wrapper!: HTMLElement;
  let popup!: HTMLElement;
  let showTimer: ReturnType<typeof setTimeout> | undefined;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  let focused = false;
  let hovered = false;

  const canShow = () => !read(props.disabled) && !!read(props.text);
  const schedule = (show: boolean, delay: number) => {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    const run = () => (show ? open.set(canShow()) : !focused && !hovered && open.set(false));
    if (delay === 0) run();
    else if (show) showTimer = setTimeout(run, delay);
    else hideTimer = setTimeout(run, delay);
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !open()) return;
    event.preventDefault();
    event.stopPropagation();
    focused = hovered = false;
    open.set(false);
  };

  const target = () => [...wrapper.children].find(child => child !== popup) as HTMLElement | undefined;
  const describeTarget = () => {
    const el = target();
    if (!el) return;
    const ids = new Set((el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean));
    ids.add(id);
    el.setAttribute('aria-describedby', [...ids].join(' '));
  };
  document.addEventListener('keydown', onKeydown, true);
  onCleanup(() => {
    document.removeEventListener('keydown', onKeydown, true);
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
  });

  effect(() => {
    if (!canShow()) open.set(false);
  });
  effect(() => {
    const isOpen = open();
    if (!popup) return;
    if (!isOpen) {
      hidePopover(popup);
      return;
    }
    showPopover(popup);
    placeFloating(popup, target() ?? wrapper, props.placement ?? 'top', GAP);
  });

  const node = html`<span
    class="vj-tooltip-trigger inline-flex"
    ref=${(el: HTMLElement) => (wrapper = el)}
    @pointerenter=${(e: PointerEvent) => e.pointerType !== 'touch' && ((hovered = true), schedule(true, props.delay ?? 300))}
    @pointerleave=${() => ((hovered = false), schedule(false, HIDE_DELAY))}
    @focusin=${() => ((focused = true), schedule(true, 0))}
    @focusout=${() => ((focused = false), schedule(false, 0))}
  >${read(trigger)}<span
      id=${id}
      role="tooltip"
      popover="manual"
      data-open=${open() ? '' : null}
      class=${cx(POPUP, props.multiline ? 'max-w-xs whitespace-pre-line' : 'whitespace-nowrap')}
      ref=${(el: HTMLElement) => (popup = el)}
      @pointerenter=${() => ((hovered = true), clearTimeout(hideTimer))}
      @pointerleave=${() => ((hovered = false), schedule(false, HIDE_DELAY))}
    >${read(props.text)}</span></span>`;
  describeTarget();
  return node;
}
