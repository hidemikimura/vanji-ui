import { each, html } from '@hidemikimura/vanji';
import { cx, read, type Content, type MaybeReactive } from '../../internal/props';

export interface DescriptionItem {
  /** 項目名。 */
  label: Content;
  /** 値（文字・リンク・Badge など）。 */
  value: Content;
}

export interface DescriptionListProps {
  /** 項目名と値の組の並び。 */
  items: MaybeReactive<readonly DescriptionItem[]>;
  /** horizontal: 広い画面で項目名を左の列に（既定）。vertical: 常に縦。 */
  layout?: 'horizontal' | 'vertical';
  /** 外側の要素に足すクラス。 */
  class?: string;
}

/** 項目名と値の一覧（詳細画面など）。 */
export function DescriptionList(props: DescriptionListProps) {
  const horizontal = props.layout !== 'vertical';
  return html`<dl class=${cx('vj-description-list m-0 grid gap-x-6 gap-y-3', horizontal ? 'sm:grid-cols-[minmax(8rem,1fr)_3fr]' : 'grid-cols-1', props.class)}>${each(read(props.items), item => html`<div class=${cx('grid gap-1', horizontal ? 'sm:col-span-2 sm:grid-cols-subgrid sm:gap-x-6' : '')}><dt class="text-sm font-medium text-fg-muted">${read(item.label)}</dt><dd class="m-0 text-sm text-fg">${read(item.value)}</dd></div>`)}</dl>`;
}
