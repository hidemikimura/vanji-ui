import { each, html } from '@hidemikimura/vanji';
import { chevronLeft, chevronRight } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { checkHeld } from '../../internal/diagnostics';
import { t } from '../../internal/i18n';
import { cx, held, pick, read, writeBack, type Content, type MaybeReactive } from '../../internal/props';

export type PageEntry = number | 'ellipsis';

export interface PaginationProps {
  /** 今のページ（1 から）。書き込めるシグナルを渡すと双方向（固定値は最初のページ。hrefTemplate のときは固定のまま）。 */
  page: MaybeReactive<number>;
  /** 全ページ数。省略すると total と pageSize から求める。 */
  totalPages?: MaybeReactive<number | undefined>;
  /** 全件数。あると「N 件中 a〜b 件」を出す。 */
  total?: MaybeReactive<number | undefined>;
  /** 1 ページの件数（既定 20）。 */
  pageSize?: number;
  /** 今のページの前後に出すページ数（既定 1）。 */
  siblingCount?: number;
  /** 指定するとリンクになる。{page} がページ番号に置き換わる（'?page={page}'）。 */
  hrefTemplate?: string;
  /** 大きさ（既定 md）。 */
  size?: 'sm' | 'md' | 'lg';
  /** ページの切り替えを止める（通信中など）。フォーカスは残る。 */
  disabled?: MaybeReactive<boolean>;
  /** nav の名前（既定「ページネーション」）。1 ページに 2 つ置くときは変える。 */
  label?: string;
  /** ページが押されたとき。リンク（hrefTemplate）のときは event.preventDefault() で移動を止められる。 */
  onChange?: (page: number, event: MouseEvent) => void;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const SIZES = { sm: 'min-w-8 h-8 px-2 text-sm', md: 'min-w-9 h-9 px-2.5 text-sm', lg: 'min-w-10 h-10 px-3 text-base' } as const;
const ITEM = 'inline-flex items-center justify-center rounded-md font-medium select-none ring-1 ring-inset no-underline outline outline-1 outline-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const RAISED = 'relative isolate before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:[box-shadow:var(--vj-pagination-shadow,var(--vj-shadow-sm))]';
const IDLE = `${RAISED} bg-surface text-fg ring-line-button hover:bg-surface-muted cursor-pointer`;
const CURRENT = `${RAISED} bg-primary-600 text-fg-on-primary ring-primary-600`;
const DISABLED = 'bg-surface text-fg-disabled ring-line-button opacity-(--vj-opacity-disabled) cursor-not-allowed';

/** 出すページ番号の並び（多いときは … で省く）。 */
export function pageRange(current: number, total: number, siblings: number): PageEntry[] {
  if (total <= siblings * 2 + 5) return Array.from({ length: total }, (_, i) => i + 1);
  const start = Math.max(current - siblings, 1);
  const end = Math.min(current + siblings, total);
  const edge = siblings * 2 + 3;
  if (start <= 2) return [...Array.from({ length: edge }, (_, i) => i + 1), 'ellipsis', total];
  if (end >= total - 1) return [1, 'ellipsis', ...Array.from({ length: edge }, (_, i) => total - edge + 1 + i)];
  return [1, 'ellipsis', ...Array.from({ length: end - start + 1 }, (_, i) => start + i), 'ellipsis', total];
}

/** ページの切り替え。 */
export function Pagination(props: PaginationProps) {
  const pageSize = props.pageSize ?? 20;
  // リンクのときは移動した先で page が決まるので、固定値は動かさない
  const pageSource = props.hrefTemplate ? props.page : held(props.page, 1);
  const locked = () => !!read(props.disabled);
  const siblings = props.siblingCount ?? 1;
  const size = pick(props.size, SIZES, 'md');
  const pages = () => {
    const explicit = read(props.totalPages);
    const total = read(props.total);
    const count = explicit ?? (total === undefined ? 1 : Math.ceil(total / pageSize));
    return Math.max(1, Math.floor(count));
  };
  const current = () => Math.min(Math.max(1, read(pageSource)), pages());
  const href = (page: number) => props.hrefTemplate?.replace(/\{page\}/g, String(page));
  const go = (page: number, event: MouseEvent) => {
    if (locked()) return event.preventDefault();
    const next = Math.min(Math.max(1, page), pages());
    if (next === current()) {
      if (!props.hrefTemplate) event.preventDefault();
      return;
    }
    writeBack(pageSource, next);
    props.onChange?.(next, event);
    checkHeld(props, { component: 'Pagination', prop: 'page', callbacks: 'onChange', source: props.page, next, handled: !!(props.onChange || props.hrefTemplate) });
  };
  const itemClass = (state: 'idle' | 'current' | 'disabled') => cx(ITEM, SIZES[size], locked() && state !== 'disabled' && 'opacity-(--vj-opacity-disabled) cursor-not-allowed', state === 'disabled' ? DISABLED : state === 'current' ? CURRENT : IDLE);
  const pageState = (page: number) => (page === current() ? 'current' : 'idle');
  const stepState = (page: number) => (page < 1 || page > pages() ? 'disabled' : 'idle');
  /** ページを押しても DOM（とフォーカス）を残すため、ボタンは作り直さず属性だけを変える。 */
  const control = (content: Content, page: () => number, label: () => string, state: () => 'idle' | 'current' | 'disabled') =>
    props.hrefTemplate
      ? html`<a class=${itemClass(state())} href=${state() === 'disabled' ? null : href(page()) ?? null} aria-label=${label()} aria-current=${state() === 'current' ? 'page' : null} aria-disabled=${state() === 'disabled' || locked() ? 'true' : null} @click=${(e: MouseEvent) => (state() === 'disabled' ? e.preventDefault() : go(page(), e))}>${content}</a>`
      : html`<button type="button" class=${itemClass(state())} aria-label=${label()} aria-current=${state() === 'current' ? 'page' : null} ?disabled=${state() === 'disabled'} aria-disabled=${locked() ? 'true' : null} @click=${(e: MouseEvent) => go(page(), e)}>${content}</button>`;
  const summary = () => {
    const total = read(props.total);
    if (total === undefined) return null;
    const from = Math.min((current() - 1) * pageSize + 1, total);
    const to = Math.min(current() * pageSize, total);
    return html`<p class="m-0 text-sm text-fg-muted">${t('pagination.summary', { total, from, to })}</p>`;
  };
  // 行のキーは文字列そのもの（同じページは同じ文字列なので、行が作り直されない）。gap は … の位置。
  const entries = () => {
    let gaps = 0;
    return pageRange(current(), pages(), siblings).map(entry => (entry === 'ellipsis' ? `gap-${++gaps}` : String(entry)));
  };
  const previous = control(renderIcon(chevronLeft, 'size-5'), () => current() - 1, () => t('pagination.previous'), () => stepState(current() - 1));
  const next = control(renderIcon(chevronRight, 'size-5'), () => current() + 1, () => t('pagination.next'), () => stepState(current() + 1));
  const list = html`<ul class="m-0 flex list-none flex-wrap items-center gap-1 p-0"><li>${previous}</li>${each(entries(), entry =>
    entry.startsWith('gap-')
      ? html`<li class="px-1 text-fg-muted" aria-hidden="true">…</li>`
      : html`<li>${control(entry, () => Number(entry), () => t('pagination.page', { page: entry }), () => pageState(Number(entry)))}</li>`)}<li>${next}</li></ul>`;
  return html`<nav class=${cx('vj-pagination flex flex-wrap items-center justify-between gap-x-6 gap-y-2', props.class)} aria-label=${props.label ?? t('pagination.label')}>${summary()}${list}</nav>`;
}
