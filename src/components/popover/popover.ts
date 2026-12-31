import { effect, html, onCleanup } from '@hidemikimura/vanji';
import { xMark } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { t } from '../../internal/i18n';
import { isImeKey } from '../../internal/keyboard';
import { activeElement, focusFirst, followLayout, isPopoverOpen, setPopoverOpen } from '../../internal/overlay';
import { placeFloating, type Placement } from '../../internal/position';
import { cx, read, uid, type Content, type MaybeReactive, model } from '../../internal/props';

/** 閉じた理由。outside = 外側のクリック、tab = フォーカスが外に出た、trigger = トリガーをもう一度押した、api = open に false を入れた。 */
export type PopoverCloseReason = 'escape' | 'outside' | 'tab' | 'close-button' | 'trigger' | 'api';

export interface PopoverProps {
  /** 開くボタン（Button など）。押すと開閉する。 */
  trigger: Content;
  /** 開いているか。書き込めるシグナルを渡すと双方向。外から false にすると、理由は api。 */
  open?: MaybeReactive<boolean>;
  /** 出る位置（既定 bottom-start）。入らなければ反対側に出る。 */
  placement?: Placement;
  /** パネルの見出し（パネルの名前にもなる）。 */
  heading?: Content;
  /** 見出しを出さないときのパネルの名前。 */
  label?: string;
  /** 見出しの横の × ボタンを出さない。 */
  hideCloseButton?: boolean;
  /** 開いたとき。 */
  onOpen?: () => void;
  /** 閉じたとき（理由）。 */
  onClose?: (reason: PopoverCloseReason) => void;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const PANEL =
  'vj-popover-panel fixed inset-auto m-0 border-0 bg-surface-overlay text-sm text-fg shadow-overlay ring-1 ring-inset ring-line outline outline-1 outline-transparent max-h-[min(32rem,80dvh)] overflow-auto [width:var(--vj-popover-width,20rem)] max-w-[calc(100vw-1rem)] [border-radius:var(--vj-popover-radius,var(--vj-radius-overlay))] [padding:var(--vj-popover-padding,calc(var(--vj-spacing)*4))] focus-visible:outline-2 focus-visible:outline-focus';
const CLOSE =
  'inline-flex size-7 shrink-0 items-center justify-center rounded-md cursor-pointer text-fg-muted hover:bg-surface-sunken outline outline-1 outline-transparent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus';

/** トリガー（最初の要素）に、開くものの種類と開閉の状態を伝える。 */
export const syncTrigger = (anchor: HTMLElement, haspopup: string, expanded: boolean): HTMLElement | undefined => {
  const el = anchor.firstElementChild as HTMLElement | null;
  const target = el?.matches('button, a, [tabindex]') ? el : (el?.querySelector<HTMLElement>('button, a, [tabindex]') ?? undefined);
  target?.setAttribute('aria-haspopup', haspopup);
  target?.setAttribute('aria-expanded', String(expanded));
  return target;
};

/** ボタンの近くに開く、操作できる小さなパネル（モーダルではない）。 */
export function Popover(props: PopoverProps, children?: Content) {
  const state = model(props.open, false);
  const headingId = uid('popover-heading');
  let anchor!: HTMLElement;
  let panel!: HTMLElement;
  let body!: HTMLElement;
  let wasOpenOnPointerDown = false;
  // 部品の中で閉じたときだけ理由を書く。書かずに閉じたら、外から open を変えた（api）
  let reason: PopoverCloseReason = 'api';
  let returnFocus = false;
  let opened = false;

  const close = (why: PopoverCloseReason, focusTrigger: boolean) => {
    if (!state()) return;
    reason = why;
    returnFocus = focusTrigger;
    state.set(false);
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || isImeKey(event) || !state()) return;
    event.preventDefault();
    close('escape', true);
  };
  const onToggle = (event: Event) => {
    // 外側のクリックなど、ブラウザが閉じたとき
    if ((event as ToggleEvent).newState === 'closed' && state()) close('outside', false);
  };
  const onFocusOut = (event: FocusEvent) => {
    const next = event.relatedTarget as Node | null;
    if (next && !panel.contains(next) && !anchor.contains(next)) close('tab', false);
  };
  const onPanelClick = (event: MouseEvent) => {
    const closer = (event.target as Element).closest?.('[data-popover-close]');
    if (closer && panel.contains(closer)) close('close-button', true);
  };

  const node = html`<span class=${cx('vj-popover inline-flex', props.class)}>
    <span
      class="inline-flex"
      ref=${(el: HTMLElement) => (anchor = el)}
      @pointerdown=${() => (wasOpenOnPointerDown = state())}
      @click=${() => (wasOpenOnPointerDown ? close('trigger', true) : state.set(!state()))}
    >${read(props.trigger)}</span>
    <div
      popover="auto"
      role="dialog"
      tabindex="-1"
      class=${PANEL}
      aria-labelledby=${props.heading ? headingId : null}
      aria-label=${props.heading ? null : props.label ?? null}
      ref=${(el: HTMLElement) => (panel = el)}
      @toggle=${onToggle}
      @keydown=${onKeydown}
      @focusout=${onFocusOut}
      @click=${onPanelClick}
    >
      ${props.heading
        ? html`<div class="mb-3 flex items-start gap-2"><div id=${headingId} class="min-w-0 flex-1 text-base font-semibold leading-7">${read(props.heading)}</div>${props.hideCloseButton ? null : html`<button type="button" class=${CLOSE} aria-label=${t('dialog.close')} @click=${() => close('close-button', true)}>${renderIcon(xMark, 'size-4')}</button>`}</div>`
        : null}
      <div ref=${(el: HTMLElement) => (body = el)}>${read(children)}</div>
    </div>
  </span>`;

  effect(() => {
    const open = state();
    const trigger = syncTrigger(anchor, 'dialog', open);
    if (open === opened) return;
    opened = open;
    if (open) {
      setPopoverOpen(panel, true);
      placeFloating(panel, anchor, props.placement ?? 'bottom-start');
      focusFirst(body, panel);
      props.onOpen?.();
      const stop = followLayout(() => placeFloating(panel, anchor, props.placement ?? 'bottom-start'));
      onCleanup(stop);
      return;
    }
    // パネルの中にフォーカスがあったまま閉じると行き場がなくなるので、トリガーへ戻す
    const focusWasInside = panel.contains(activeElement());
    if (isPopoverOpen(panel)) setPopoverOpen(panel, false);
    if (returnFocus || focusWasInside) trigger?.focus();
    props.onClose?.(reason);
    reason = 'api';
    returnFocus = false;
  });
  return node;
}
