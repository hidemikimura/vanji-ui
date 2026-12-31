import { effect, html, onCleanup } from '@hidemikimura/vanji';
import { xMark } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { t } from '../../internal/i18n';
import { cx, pick, type Content, read } from '../../internal/props';

export type TagSize = 'sm' | 'md';

export interface TagProps {
  /** 外すときに onRemove へ渡す値（既定は文字）。 */
  value?: string;
  /** 外すボタンを出す。 */
  removable?: boolean;
  /** 大きさ（既定 md）。 */
  size?: TagSize;
  /** 外すボタンが押されたとき（Delete / Backspace でも）。一覧から自分で取り除く。 */
  onRemove?: (value: string) => void;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const SIZES: Record<TagSize, string> = { sm: 'h-5 gap-0.5 ps-1.5 text-xs', md: 'h-6 gap-1 ps-2 text-sm' };
const END: Record<TagSize, string> = { sm: 'pe-1.5', md: 'pe-2' };
const BUTTON_SIZES: Record<TagSize, string> = { sm: 'size-4', md: 'size-5' };
const BASE =
  'vj-tag inline-flex max-w-full items-center whitespace-nowrap bg-(--vj-tag-bg,var(--vj-color-surface)) [color:var(--vj-tag-text,var(--vj-color-text))] ring-1 ring-inset [--tw-ring-color:var(--vj-tag-border,var(--vj-color-ring-control))] outline outline-1 outline-transparent [border-radius:var(--vj-tag-radius,var(--vj-radius-sm))]';
const REMOVE =
  'inline-flex shrink-0 items-center justify-center rounded-sm cursor-pointer text-current hover:[background-color:color-mix(in_oklab,currentColor_12%,transparent)] outline outline-1 outline-transparent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus';

/** 外したあとに focus を移す先（次のタグ、なければ前のタグ、なければまとまり）。 */
const focusTargetAfter = (tag: Element): HTMLElement | null => {
  const siblings = [...(tag.parentElement?.children ?? [])];
  const index = siblings.indexOf(tag);
  const removable = (el: Element) => el.querySelector<HTMLElement>('.vj-tag-remove');
  const next = siblings.slice(index + 1).map(removable).find(Boolean);
  const prev = siblings.slice(0, index).reverse().map(removable).find(Boolean);
  return next ?? prev ?? tag.closest<HTMLElement>('.vj-tag-group');
};

/** もの・条件に付ける、外せる名札。 */
export function Tag(props: TagProps = {}, children?: Content) {
  const size = pick(props.size, SIZES, 'md');
  let root!: HTMLElement;
  let labelEl!: HTMLElement;
  const text = () => (labelEl.textContent ?? '').replace(/\s+/g, ' ').trim();
  const remove = () => {
    const target = focusTargetAfter(root);
    props.onRemove?.(props.value ?? text());
    if (!root.isConnected) target?.focus();
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Delete' && event.key !== 'Backspace') return;
    event.preventDefault();
    remove();
  };
  const node = html`<span class=${cx(BASE, SIZES[size], props.removable ? 'pe-0.5' : END[size], props.class)} ref=${(el: HTMLElement) => (root = el)}><span class="min-w-0 truncate" ref=${(el: HTMLElement) => (labelEl = el)}>${read(children)}</span>${props.removable ? html`<button type="button" class=${cx('vj-tag-remove', REMOVE, BUTTON_SIZES[size])} @click=${remove} @keydown=${onKeydown}>${renderIcon(xMark, size === 'sm' ? 'size-3' : 'size-3.5')}</button>` : null}</span>`;
  const button = root.querySelector('.vj-tag-remove');
  if (!button) return node;
  // 名前は中身の文字から作る（中身が入ったあとでないと読めない）
  const updateLabel = () => button.setAttribute('aria-label', t('tag.remove', { label: text() }));
  effect(updateLabel);
  // 中身の文字が変わったら、名前も作り直す
  const observer = new MutationObserver(updateLabel);
  observer.observe(labelEl, { childList: true, characterData: true, subtree: true });
  onCleanup(() => observer.disconnect());
  return node;
}

export interface TagGroupProps {
  /** まとまりの名前（「絞り込みの条件」など）。 */
  label?: string;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

/** タグを折り返して並べる。 */
export function TagGroup(props: TagGroupProps = {}, children?: Content) {
  return html`<div
    tabindex="-1"
    role=${props.label ? 'group' : null}
    aria-label=${props.label ?? null}
    class=${cx('vj-tag-group flex flex-wrap items-center gap-(--vj-tag-group-gap,calc(var(--vj-spacing)*1.5)) rounded-sm outline outline-2 outline-offset-2 outline-transparent focus-visible:outline-focus', props.class)}
  >${read(children)}</div>`;
}
