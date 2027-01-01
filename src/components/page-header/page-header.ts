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

// 行の高さの既定は、text-xl・text-sm と同じ比率
const HEADING =
  '[font-size:var(--vj-page-header-heading-size,var(--vj-font-size-xl))] [line-height:var(--vj-page-header-heading-line-height,calc(1.75/1.25))] [letter-spacing:var(--vj-page-header-heading-letter-spacing,inherit)] [font-weight:var(--vj-page-header-heading-weight,600)] text-fg';
const DESCRIPTION =
  'mt-1 [font-size:var(--vj-page-header-description-size,var(--vj-font-size-sm))] [line-height:var(--vj-page-header-description-line-height,calc(1.25/0.875))] text-fg-muted';

/** ページの見出し領域（パンくず・見出し・説明・操作）。 */
export function PageHeader(props: PageHeaderProps, children?: Content) {
  return html`<div class=${cx('vj-page-header flex flex-col gap-2', props.class)}>
    ${props.breadcrumb ? html`<div>${read(props.breadcrumb)}</div>` : null}
    <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div class="min-w-0 flex-1">
        <div role="heading" aria-level=${String(headingLevel(props.level, 1))} class=${HEADING}>${read(props.heading)}</div>
        ${props.description ? html`<div class=${DESCRIPTION}>${read(props.description)}</div>` : null}
      </div>
      ${props.actions ? html`<div class="flex flex-wrap items-center gap-2">${read(props.actions)}</div>` : null}
    </div>
    ${read(children) ?? null}
  </div>`;
}
