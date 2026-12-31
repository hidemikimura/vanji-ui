import { html } from '@hidemikimura/vanji';
import { headingLevel } from '../../internal/heading';
import { cx, type Content, read } from '../../internal/props';

export interface PageHeaderProps {
  /** ページの見出し。 */
  heading: Content;
  /** 見出しの下の説明。 */
  description?: Content;
  /** 見出しのレベル（既定 1）。 */
  level?: number;
  /** 見出しの上に出す（Breadcrumb を渡す）。 */
  breadcrumb?: Content;
  /** 右側の操作（ボタンなど）。狭い画面では下へ折り返す。 */
  actions?: Content;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

/** ページの見出し領域（パンくず・見出し・説明・操作）。 */
export function PageHeader(props: PageHeaderProps, children?: Content) {
  return html`<div class=${cx('vj-page-header flex flex-col gap-2', props.class)}>
    ${props.breadcrumb ? html`<div>${read(props.breadcrumb)}</div>` : null}
    <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div class="min-w-0 flex-1">
        <div role="heading" aria-level=${String(headingLevel(props.level, 1))} class="text-xl [font-weight:var(--vj-page-header-heading-weight,600)] text-fg">${read(props.heading)}</div>
        ${props.description ? html`<div class="mt-1 text-sm text-fg-muted">${read(props.description)}</div>` : null}
      </div>
      ${props.actions ? html`<div class="flex flex-wrap items-center gap-2">${read(props.actions)}</div>` : null}
    </div>
    ${read(children) ?? null}
  </div>`;
}
