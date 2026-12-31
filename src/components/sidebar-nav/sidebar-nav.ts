import { html, signal, untrack } from '@hidemikimura/vanji';
import { chevronDown } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { t } from '../../internal/i18n';
import { cx, read, uid, type Content, type MaybeReactive } from '../../internal/props';

export interface NavLink {
  /** 項目名（細い表示では、読み上げと title に残る）。 */
  label: string;
  href: string;
  /** 項目名の前のアイコン（Icon({ icon }) など）。細い表示では、これだけが見える。 */
  icon?: Content;
  /** '_blank' なら rel="noopener" も付ける。 */
  target?: string;
  /** 現在のページ。省略すると SidebarNav の current と href を比べる。 */
  current?: MaybeReactive<boolean>;
}
export interface NavGroup {
  /** まとまりの名前（開閉のボタンになる）。 */
  label: string;
  icon?: Content;
  /** 中のリンク（まとまりの入れ子はできない）。 */
  items: readonly NavLink[];
  /** 最初から開く（中に現在のページがあれば自動で開く）。 */
  open?: boolean;
}
export type NavEntry = NavLink | NavGroup;

export interface SidebarNavProps {
  /** リンク（NavLink）と、折りたためるまとまり（NavGroup）の並び。 */
  items: readonly NavEntry[];
  /** いまのパス（location.pathname など）。href が一致する項目が現在のページになる。 */
  current?: MaybeReactive<string | undefined>;
  /** nav の名前（既定「メインメニュー」）。 */
  label?: string;
  /** アイコンだけの細い表示（項目名は読み上げに残る）。 */
  compact?: MaybeReactive<boolean>;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const LINK =
  'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium no-underline outline outline-1 outline-transparent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:[outline-color:var(--vj-sidebar-nav-ring-focus,var(--vj-color-ring-focus))]';
const IDLE = '[color:var(--vj-sidebar-nav-text,var(--vj-color-text))] hover:[background-color:var(--vj-sidebar-nav-hover-bg,var(--vj-color-surface-sunken))]';
const CURRENT = '[background-color:var(--vj-sidebar-nav-current-bg,var(--vj-color-surface-accent))] [color:var(--vj-sidebar-nav-current-text,var(--vj-color-text-accent))]';
const ICON = 'inline-flex shrink-0 [color:var(--vj-sidebar-nav-icon-color,var(--vj-color-text-muted))]';
const INITIAL =
  'inline-flex size-5 shrink-0 items-center justify-center rounded-md text-xs font-semibold [background-color:var(--vj-sidebar-nav-hover-bg,var(--vj-color-surface-sunken))] [color:var(--vj-sidebar-nav-text,var(--vj-color-text))]';

const isGroup = (entry: NavEntry): entry is NavGroup => 'items' in entry;
const initialOf = (text: string) => [...text.trim()][0] ?? '';

/** サイドバーのナビゲーション（リンクと、折りたためるまとまり）。 */
export function SidebarNav(props: SidebarNavProps) {
  const compact = () => !!read(props.compact);
  const isCurrent = (link: NavLink) => (link.current !== undefined ? !!read(link.current) : !!link.href && read(props.current) === link.href);
  const leading = (icon: Content | undefined, label: string) =>
    html`${icon ? html`<span class=${ICON}>${icon}</span>` : null}${!icon && compact() ? html`<span class=${INITIAL} aria-hidden="true">${initialOf(label)}</span>` : null}`;

  const link = (item: NavLink) =>
    html`<li><a
      class=${cx(LINK, isCurrent(item) ? CURRENT : IDLE)}
      href=${item.href}
      target=${item.target ?? null}
      rel=${item.target === '_blank' ? 'noopener' : null}
      aria-current=${isCurrent(item) ? 'page' : null}
      title=${compact() ? item.label : null}
    >${leading(item.icon, item.label)}<span class=${compact() ? 'sr-only' : 'min-w-0 flex-1 truncate'}>${read(item.label)}</span></a></li>`;

  const group = (entry: NavGroup) => {
    const panelId = uid('nav-group');
    const open = signal(entry.open ?? entry.items.some(item => isCurrent(item)));
    // 細い表示では、中のリンクはいつも見える（開閉しない）
    const expanded = () => open() || compact();
    return html`<li>
      <button type="button" class=${cx(LINK, IDLE, 'cursor-pointer bg-transparent')} aria-expanded=${expanded() ? 'true' : 'false'} aria-controls=${panelId} title=${compact() ? entry.label : null} @click=${() => !compact() && open.set(!open())}>
        ${leading(entry.icon, entry.label)}<span class=${compact() ? 'sr-only' : 'min-w-0 flex-1 truncate text-left'}>${read(entry.label)}</span>
        <span class=${compact() ? 'hidden' : cx(ICON, 'transition-transform', open() && 'rotate-180')} aria-hidden="true">${renderIcon(chevronDown, 'size-4')}</span>
      </button>
      <ul id=${panelId} class=${compact() ? 'm-0 flex list-none flex-col gap-0.5 p-0' : open() ? 'm-0 mt-0.5 flex list-none flex-col gap-0.5 p-0 ps-3' : 'hidden'} aria-label=${compact() ? entry.label : null}>${entry.items.map(link)}</ul>
    </li>`;
  };

  // 項目は 1 回だけ作る。current・compact の変化は、それぞれの穴だけが追う
  const entries = untrack(() => props.items.map(entry => (isGroup(entry) ? group(entry) : link(entry))));
  return html`<nav class=${cx('vj-sidebar-nav', props.class)} aria-label=${props.label ?? t('nav.label')}><ul class="m-0 flex list-none flex-col gap-0.5 p-0">${entries}</ul></nav>`;
}
