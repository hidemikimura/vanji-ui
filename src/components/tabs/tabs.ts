import { each, html, signal } from '@hidemikimura/vanji';
import { checkHeld } from '../../internal/diagnostics';
import { cx, isWritable, read, uid, type Content, type MaybeReactive } from '../../internal/props';

export interface TabItem {
  /** タブを見分ける値（TabsProps の value と比べる）。 */
  value: string;
  /** タブの文字。 */
  label: Content;
  /** タブの中身。最初に 1 回だけ作り、切り替えても残す。 */
  panel: Content;
  /** 選べない（矢印キーでも飛ばす）。 */
  disabled?: boolean;
}

export interface TabsProps {
  /** タブと中身の並び。 */
  items: readonly TabItem[];
  /** 選んでいるタブ。書き込めるシグナルを渡すと双方向。省略すると最初の有効なタブ。 */
  value?: MaybeReactive<string | undefined>;
  /** auto: 矢印キーで移ると同時に切り替える。manual: Enter / Space で切り替える。 */
  activation?: 'auto' | 'manual';
  /** vertical: タブを左に縦に並べる（↑ / ↓ で移る）。既定 horizontal。 */
  orientation?: 'horizontal' | 'vertical';
  /** タブの並びの aria-label。 */
  label?: string;
  /** 選んだタブが変わったとき。 */
  onChange?: (value: string) => void;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const TAB =
  'inline-flex items-center whitespace-nowrap px-3 py-2 text-sm font-medium select-none bg-transparent outline outline-1 outline-transparent -outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus';
const IDLE = 'text-fg-muted hover:text-fg cursor-pointer';
const SELECTED_H = 'text-fg-accent shadow-[inset_0_-2px_0_0_var(--vj-color-icon-accent)]';
const SELECTED_V = 'text-fg-accent shadow-[inset_-2px_0_0_0_var(--vj-color-icon-accent)]';
const DISABLED = 'opacity-(--vj-opacity-disabled) cursor-not-allowed';

/** タブ。`Tabs({ items: [{ value: 'all', label: 'すべて', panel: … }], value: tab })` */
export function Tabs(props: TabsProps) {
  const firstEnabled = props.items.find(item => !item.disabled)?.value;
  const local = signal<string | undefined>(read(props.value) ?? firstEnabled);
  const current = () => {
    const value = isWritable(props.value) || typeof props.value === 'function' ? read(props.value) : local();
    return props.items.some(item => item.value === value && !item.disabled) ? value : firstEnabled;
  };
  const vertical = props.orientation === 'vertical';
  const baseId = uid('tabs');
  const tabId = (item: TabItem) => `${baseId}-tab-${read(item.value)}`;
  const panelId = (item: TabItem) => `${baseId}-panel-${read(item.value)}`;
  let tablist!: HTMLElement;

  const select = (item: TabItem, focus: boolean) => {
    if (item.disabled) return;
    const changed = item.value !== current();
    local.set(item.value);
    if (isWritable<string | undefined>(props.value)) props.value.set(item.value);
    if (focus) document.getElementById(tabId(item))?.focus();
    if (!changed) return;
    props.onChange?.(item.value);
    checkHeld(props, { component: 'Tabs', prop: 'value', callbacks: 'onChange', source: props.value, next: item.value, handled: !!props.onChange });
  };

  // from の位置から step の向きに、最初の有効なタブを探す（端は反対の端へ回る）。from の位置のタブは含めない
  const nextEnabled = (from: number, step: 1 | -1): TabItem | undefined => {
    const count = props.items.length;
    for (let i = 1; i <= count; i++) {
      const item = props.items[(((from + step * i) % count) + count) % count];
      if (!item.disabled) return item;
    }
    return undefined;
  };

  const onKeydown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const tab = (event.target as Element).closest('[role="tab"]');
    // 無効なタブ（クリックでフォーカスが入る）からでも、並びの位置から次の有効なタブへ移る
    const index = props.items.findIndex(item => tabId(item) === tab?.id);
    if (index < 0) return;
    const prevKey = vertical ? 'ArrowUp' : 'ArrowLeft';
    const nextKey = vertical ? 'ArrowDown' : 'ArrowRight';
    let next: TabItem | undefined;
    if (event.key === nextKey) next = nextEnabled(index, 1);
    else if (event.key === prevKey) next = nextEnabled(index, -1);
    else if (event.key === 'Home') next = nextEnabled(-1, 1);
    else if (event.key === 'End') next = nextEnabled(props.items.length, -1);
    else if ((event.key === 'Enter' || event.key === ' ') && props.activation === 'manual') {
      event.preventDefault();
      select(props.items[index], false);
      return;
    } else return;
    event.preventDefault();
    if (!next) return;
    if (props.activation === 'manual') {
      for (const el of tablist.querySelectorAll<HTMLElement>('[role="tab"]')) el.tabIndex = el.id === tabId(next) ? 0 : -1;
      document.getElementById(tabId(next))?.focus();
    } else select(next, true);
  };

  const items = () => props.items;
  return html`<div class=${cx('vj-tabs', vertical ? 'flex gap-4' : 'flex flex-col', props.class)}>
    <div
      role="tablist"
      aria-label=${props.label ?? null}
      aria-orientation=${vertical ? 'vertical' : 'horizontal'}
      class=${vertical ? 'flex shrink-0 flex-col shadow-[inset_-1px_0_0_0_var(--vj-color-ring-divider)]' : 'flex overflow-x-auto shadow-[inset_0_-1px_0_0_var(--vj-color-ring-divider)]'}
      ref=${(el: HTMLElement) => (tablist = el)}
      @keydown=${onKeydown}
    >${each(items(), item => html`<button
        type="button"
        role="tab"
        id=${tabId(item)}
        aria-controls=${panelId(item)}
        aria-selected=${current() === item.value ? 'true' : 'false'}
        aria-disabled=${item.disabled ? 'true' : null}
        tabindex=${current() === item.value ? '0' : '-1'}
        class=${cx(TAB, current() === item.value ? (vertical ? SELECTED_V : SELECTED_H) : IDLE, item.disabled && DISABLED)}
        @click=${() => select(item, false)}
      >${read(item.label)}</button>`, { key: 'value' })}</div>
    <div class=${cx('min-w-0 flex-1', !vertical && 'pt-4')}>${each(items(), item => html`<div
        role="tabpanel"
        id=${panelId(item)}
        aria-labelledby=${tabId(item)}
        tabindex="0"
        class="outline-none focus-visible:outline-2 focus-visible:outline-focus rounded-sm"
        ?hidden=${current() !== item.value}
      >${read(item.panel)}</div>`, { key: 'value' })}</div>
  </div>`;
}
