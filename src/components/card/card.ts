import { html } from '@hidemikimura/vanji';
import { cx, type Content, read } from '../../internal/props';

export interface CardProps {
  /** 上の帯の中身（見出しなど）。下に区切り線が付く。中の h1〜h6・strong・b の太さは --vj-card-heading-weight で変える。 */
  header?: Content;
  /** 下の帯の中身（操作のボタンなど）。上に区切り線が付く。 */
  footer?: Content;
  /** スクロールしてもヘッダーを上に残す。 */
  stickyHeader?: boolean;
  /** スクロールしてもフッターを下に残す。 */
  stickyFooter?: boolean;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const BASE =
  'vj-card relative isolate bg-surface text-fg ring-1 ring-inset ring-line-card outline outline-1 outline-transparent [border-radius:var(--vj-card-radius,var(--vj-radius-card))] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:[box-shadow:var(--vj-card-shadow,var(--vj-shadow-sm))]';
const PADDING = 'p-(--vj-card-padding,calc(var(--vj-spacing)*4))';
// vj-card-header は、見出しの太さの規則（styles/index.css）が使う内部の目印
const HEADER = `vj-card-header ${PADDING}`;
const DIVIDER = 'h-px bg-line-divider';
const STICKY_BG = 'bg-(--vj-card-sticky-bg,var(--vj-color-surface))';

/** 関連する情報をまとめる面。`Card({ header: html`<h2>…</h2>` }, body)` */
export function Card(props: CardProps = {}, children?: Content) {
  const header = props.header
    ? html`<div class=${cx(props.stickyHeader && `sticky top-(--vj-card-sticky-offset,0) z-(--vj-z-sticky) ${STICKY_BG} [border-top-left-radius:inherit] [border-top-right-radius:inherit]`)}>
        <div class=${HEADER}>${read(props.header)}</div>
        <div class=${DIVIDER} aria-hidden="true"></div>
      </div>`
    : null;
  const footer = props.footer
    ? html`<div class=${cx(props.stickyFooter && `sticky bottom-(--vj-card-sticky-offset,0) z-(--vj-z-sticky) ${STICKY_BG} [border-bottom-left-radius:inherit] [border-bottom-right-radius:inherit]`)}>
        <div class=${DIVIDER} aria-hidden="true"></div>
        <div class=${PADDING}>${read(props.footer)}</div>
      </div>`
    : null;
  return html`<div class=${cx(BASE, props.class)}>${header}<div class=${PADDING}>${read(children)}</div>${footer}</div>`;
}
