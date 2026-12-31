import { html } from '@hidemikimura/vanji';
import { headingLevel } from '../../internal/heading';
import { cx, type Content, read } from '../../internal/props';

export interface EmptyStateProps {
  /** 何がないか（見出し）。 */
  heading: Content;
  /** 理由や、次にすること。 */
  description?: Content;
  /** 見出しのレベル（既定 2）。 */
  level?: number;
  /** 見出しの上の丸の中に出すアイコン（読み上げない）。 */
  icon?: Content;
  /** 次の一歩の操作（ボタンなど）。 */
  actions?: Content;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

/** 表示するものがないことを伝え、次の一歩を示す。 */
export function EmptyState(props: EmptyStateProps, children?: Content) {
  return html`<div class=${cx('vj-empty-state flex flex-col items-center gap-3 px-4 text-center [padding-block:var(--vj-empty-state-padding,calc(var(--vj-spacing)*10))]', props.class)}>
    ${props.icon ? html`<div aria-hidden="true" class="mb-1 inline-flex size-12 items-center justify-center rounded-full bg-surface-sunken text-fg-secondary">${read(props.icon)}</div>` : null}
    <div role="heading" aria-level=${String(headingLevel(props.level, 2))} class="text-base font-semibold text-fg">${read(props.heading)}</div>
    ${props.description ? html`<div class="max-w-prose text-sm text-fg-muted">${read(props.description)}</div>` : null}
    ${read(children) ?? null}
    ${props.actions ? html`<div class="mt-2 flex flex-wrap justify-center gap-2">${read(props.actions)}</div>` : null}
  </div>`;
}
