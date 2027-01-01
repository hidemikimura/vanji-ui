import { effect, html, onCleanup, untrack } from '@hidemikimura/vanji';
import { xMark } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { checkHeld } from '../../internal/diagnostics';
import { t } from '../../internal/i18n';
import { activeElement, lockScroll, pushModal, removeModal } from '../../internal/overlay';
import { cx, pick, read, uid, writeBack, type Content, type MaybeReactive } from '../../internal/props';

export type DialogSize = 'sm' | 'md' | 'lg';
/** 閉じる理由。action = 閉じるボタンや data-dialog-close の付いた要素。 */
export type DialogCloseReason = 'escape' | 'backdrop' | 'action' | 'api';

export interface DialogProps {
  /** 開いているか。書き込めるシグナルを渡すと、閉じる操作で false が書かれる。 */
  open: MaybeReactive<boolean>;
  /** 見出し（ダイアログの名前にもなる）。 */
  heading?: Content;
  /** 下に右寄せで並べる操作（ボタンの配列など）。 */
  footer?: Content;
  /** 幅（既定 md）。Dialog は sm 24rem・md 32rem・lg 42rem、Drawer（左右）は 20・28・40rem。 */
  size?: DialogSize;
  /** 確認・警告（alertdialog）。背景のクリックでは閉じない。 */
  alert?: boolean;
  /** 背景のクリックで閉じない。 */
  staticBackdrop?: boolean;
  /** 右上の閉じるボタンを出さない。 */
  hideCloseButton?: boolean;
  /** 見出しがないときの aria-label。 */
  label?: string;
  /** 閉じる操作のとき。false を返すと閉じない（未保存の確認など）。 */
  onCloseRequest?: (reason: DialogCloseReason) => boolean | void;
  /** 開いたとき。 */
  onOpen?: () => void;
  /** 閉じたあと（理由。シグナルを外から false にしたときは api）。open に getter を渡したときは、onCloseRequest で状態を変えないと閉じず、これも呼ばれない。 */
  onClose?: (reason: DialogCloseReason) => void;
  /** <dialog> に足すクラス。 */
  class?: string;
}

const SIZES: Record<DialogSize, string> = {
  sm: 'w-[min(calc(100vw-2rem),24rem)]',
  md: 'w-[min(calc(100vw-2rem),32rem)]',
  lg: 'w-[min(calc(100vw-2rem),42rem)]',
};
const DIALOG = 'vj-dialog m-auto max-h-[calc(100dvh-2rem)] max-w-none overflow-visible border-0 bg-transparent p-0 text-fg backdrop:bg-backdrop';
const PANEL =
  'flex max-h-[calc(100dvh-2rem)] flex-col bg-surface-overlay shadow-overlay ring-1 ring-inset ring-line outline outline-1 outline-transparent [border-radius:var(--vj-dialog-radius,var(--vj-radius-overlay))]';
const PADDING = 'p-(--vj-dialog-padding,calc(var(--vj-spacing)*4))';
const CLOSE =
  'inline-flex size-8 shrink-0 items-center justify-center rounded-md cursor-pointer text-fg-muted hover:bg-surface-sunken outline outline-1 outline-transparent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus';

/** モーダルの見た目（<dialog> と中の面のクラス）。Dialog と Drawer で違う。 */
export interface ModalLook {
  dialog: string;
  panel: string;
  /** 本文の入れ物のクラス（既定は余白つき）。 */
  body?: string;
}

/**
 * モーダルダイアログ（ネイティブの <dialog>）。
 * `Dialog({ open, heading: '削除しますか？', footer: … }, body)`。中の `data-dialog-close` の要素を押すと閉じる。
 */
export function Dialog(props: DialogProps, children?: Content) {
  return modal(props, children, { dialog: cx(DIALOG, SIZES[pick(props.size, SIZES, 'md')]), panel: PANEL });
}

/** Dialog / Drawer に共通の、開閉・フォーカス・Esc・背景クリック・スクロールの固定。 */
export function modal(props: DialogProps, children: Content | undefined, look: ModalLook) {
  const titleId = uid('dialog-title');
  const bodyId = uid('dialog-body');
  let dialog!: HTMLDialogElement;
  let reason: DialogCloseReason = 'api';
  let restoreFocus: HTMLElement | null = null;
  let releaseScroll: (() => void) | null = null;
  let composing = false;
  let pressedOnBackdrop = false;

  const isShown = () => dialog.open || dialog.hasAttribute('open');

  const requestClose = (why: DialogCloseReason) => {
    if (!read(props.open)) return;
    if (props.onCloseRequest?.(why) === false) return;
    reason = why;
    writeBack(props.open, false);
    checkHeld(props, { component: 'Dialog / Drawer', prop: 'open', callbacks: 'onCloseRequest', source: props.open, next: false, handled: !!props.onCloseRequest, fixed: true });
  };

  const show = () => {
    // 前に閉じたときの close イベントがまだ届いていなければ、その後始末を先に済ませる
    if (releaseScroll) {
      untrack(() => finish());
      if (!read(props.open)) return; // onClose の中で閉じた
    }
    restoreFocus = activeElement();
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    releaseScroll = lockScroll();
    pushModal(dialog);
    dialog.querySelector<HTMLElement>('[autofocus]')?.focus();
    props.onOpen?.();
  };
  const hide = () => {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  };
  // 閉じたあとの後始末。beforeNotify は、片付けてから onClose を呼ぶまでの間に行う
  const finish = (beforeNotify?: () => void) => {
    if (!releaseScroll) return;
    releaseScroll();
    releaseScroll = null;
    removeModal(dialog);
    const target = restoreFocus;
    restoreFocus = null;
    const why = reason;
    reason = 'api';
    beforeNotify?.();
    queueMicrotask(() => target?.isConnected && !isShown() && target.focus());
    props.onClose?.(why);
  };
  // ネイティブの close（hide・form method="dialog" など）。遅れて届くので、開き直したあとなら何もしない
  const onNativeClose = () => {
    if (!isShown()) finish(() => writeBack(props.open, false));
  };

  const onCancel = (event: Event) => {
    event.preventDefault();
    if (!composing) requestClose('escape');
  };
  const onPointerDown = (event: PointerEvent) => {
    pressedOnBackdrop = event.target === dialog;
  };
  const onClick = (event: MouseEvent) => {
    const target = event.target as Element;
    if (target === dialog && pressedOnBackdrop && !props.staticBackdrop && !props.alert) requestClose('backdrop');
    pressedOnBackdrop = false;
    const closer = target.closest?.('[data-dialog-close]');
    if (closer && dialog.contains(closer)) requestClose('action');
  };

  const hasHeading = props.heading !== undefined;
  const header =
    hasHeading || !props.hideCloseButton
      ? html`<div class=${cx('flex items-start gap-3', PADDING)}>
          <h2 id=${titleId} class="min-w-0 flex-1 text-base font-semibold leading-8">${read(props.heading) ?? null}</h2>
          ${props.hideCloseButton ? null : html`<button type="button" class=${CLOSE} aria-label=${t('dialog.close')} @click=${() => requestClose('action')}>${renderIcon(xMark, 'size-5')}</button>`}
        </div>`
      : null;

  const node = html`<dialog
    class=${cx(look.dialog, props.class)}
    role=${props.alert ? 'alertdialog' : null}
    aria-labelledby=${hasHeading ? titleId : null}
    aria-label=${!hasHeading && props.label ? props.label : null}
    aria-describedby=${props.alert ? bodyId : null}
    ref=${(el: HTMLDialogElement) => (dialog = el)}
    @cancel=${onCancel}
    @close=${onNativeClose}
    @pointerdown=${onPointerDown}
    @click=${onClick}
    @compositionstart=${() => (composing = true)}
    @compositionend=${() => (composing = false)}
  >
    <div class=${look.panel}>
      ${header}
      <div id=${bodyId} class=${look.body ?? cx('min-h-0 overflow-auto text-sm', PADDING, header ? 'pt-0' : '')}>${read(children)}</div>
      ${props.footer ? html`<div class=${cx('flex flex-wrap justify-end gap-2 pt-0', PADDING)}>${read(props.footer)}</div>` : null}
    </div>
  </dialog>`;

  effect(() => {
    const open = !!read(props.open);
    const isOpen = isShown();
    if (open && !isOpen) {
      if (dialog.isConnected) show();
      else queueMicrotask(() => read(props.open) && !dialog.open && show());
    } else if (!open && isOpen) {
      hide();
      if (typeof dialog.close !== 'function') finish();
    }
  });
  onCleanup(() => {
    if (!releaseScroll) return;
    releaseScroll();
    releaseScroll = null;
    removeModal(dialog);
  });
  return node;
}
