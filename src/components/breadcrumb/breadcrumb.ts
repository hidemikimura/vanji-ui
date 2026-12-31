import { html } from '@hidemikimura/vanji';
import { chevronRight } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { t } from '../../internal/i18n';
import { cx, type Content, read } from '../../internal/props';

export interface BreadcrumbItem {
  label: Content;
  /** あるとリンクになる（現在のページの項目はリンクにしない）。 */
  href?: string;
  /** 現在のページ。省略すると最後の項目が現在のページになる。 */
  current?: boolean;
}

export interface BreadcrumbProps {
  /** 上の階層から順に並べる。 */
  items: readonly BreadcrumbItem[];
  /** nav の名前（既定「パンくずリスト」）。 */
  label?: string;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const LINK =
  'rounded-sm text-fg-muted underline-offset-2 hover:text-fg hover:underline outline outline-1 outline-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** パンくずリスト。 */
export function Breadcrumb(props: BreadcrumbProps) {
  const hasCurrent = props.items.some(item => item.current);
  const isCurrent = (item: BreadcrumbItem, index: number) => item.current || (!hasCurrent && index === props.items.length - 1);
  const items = props.items.map((item, index) =>
    html`<li class="inline-flex items-center">${index > 0 ? html`<span class="mx-1.5 text-fg-muted" aria-hidden="true">${renderIcon(chevronRight, 'size-4')}</span>` : null}${item.href && !isCurrent(item, index)
      ? html`<a class=${LINK} href=${item.href}>${read(item.label)}</a>`
      : html`<span class="font-medium text-fg" aria-current=${isCurrent(item, index) ? 'page' : null}>${read(item.label)}</span>`}</li>`,
  );
  return html`<nav class=${cx('vj-breadcrumb', props.class)} aria-label=${props.label ?? t('breadcrumb.label')}><ol class="m-0 flex list-none flex-wrap items-center gap-y-1 p-0 text-sm [justify-content:var(--vj-breadcrumb-justify,flex-start)]">${items}</ol></nav>`;
}
