import { computed, each, html, signal, type Signal } from '@hidemikimura/vanji';
import { chevronDoubleLeftIcon, chevronDoubleRightIcon } from './icons';
import { arrowDown, arrowUp, chevronLeft, chevronRight } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { ariaInvalid, flag, type ControlProps } from '../../internal/control';
import { insertionIndex, startPointerDrag } from '../../internal/pointer-drag';
import { t } from '../../internal/i18n';
import { checkHeld } from '../../internal/diagnostics';
import { cx, read, uid, type MaybeReactive, model } from '../../internal/props';
import { hiddenValues, requiredCarrier } from '../../internal/form-values';
import { matchText, type MatchMode } from '../../internal/text-match';
import type { ComboboxOption } from '../combobox/combobox';

export type DualListboxOption = ComboboxOption;

export interface DualListboxProps extends Omit<ControlProps, 'size'> {
  /** 項目（{ value, label, keywords?, disabled? } の配列。Combobox と同じ形）。 */
  options: MaybeReactive<readonly DualListboxOption[]>;
  /** 選択済みの値（追加した順）。書き込めるシグナルを渡すと双方向。 */
  values?: MaybeReactive<readonly string[]>;
  /** 左の一覧の見出し（既定「未選択項目」）。 */
  availableLabel?: string;
  /** 右の一覧の見出し（既定「選択済み項目」）。 */
  selectedLabel?: string;
  /** 「すべて追加」「すべて削除」を出す。 */
  moveAll?: boolean;
  /** 選べる数の上限。 */
  maxItems?: number;
  /** 検索欄の一致のさせ方（既定 contains）。 */
  match?: MatchMode;
  /** 右の一覧を並べ替えられる（Alt+↑↓、「上へ」「下へ」）。 */
  reorderable?: boolean;
  /** 選択済みの値が変わったとき（追加・削除・並べ替え）。 */
  onChange?: (values: string[]) => void;
}

interface Side {
  key: 'available' | 'selected';
  label: string;
  items: () => DualListboxOption[];
  marked: Signal<ReadonlySet<string>>;
  active: Signal<string | undefined>;
  query: Signal<string>;
  anchor: { value?: string };
}

const PANEL = 'flex min-w-0 flex-1 flex-col gap-2';
const LIST =
  'm-0 h-60 list-none overflow-auto rounded-control bg-surface p-1 ring-1 ring-inset ring-line-control outline-none focus-visible:ring-2 focus-visible:ring-focus';
const OPTION = 'flex cursor-pointer items-center rounded-md px-2.5 py-1.5 text-sm select-none';
const MOVE = 'inline-flex h-8 items-center justify-center gap-1 rounded-md bg-surface px-2.5 text-sm font-medium text-fg ring-1 ring-inset ring-line-button shadow-xs cursor-pointer hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-(--vj-opacity-disabled) outline-none focus-visible:ring-2 focus-visible:ring-focus';
const LIST_INVALID = 'ring-invalid';
const SEARCH = 'h-8 w-full rounded-md bg-surface px-2.5 text-sm ring-1 ring-inset ring-line-control outline-none focus:ring-2 focus:ring-focus';

/** 左右に分かれた選択（未選択 ⇄ 選択済み）。 */
export function DualListbox(props: DualListboxProps) {
  const id = props.id ?? uid('dual');
  const values = model<readonly string[]>(props.values, []);
  const announcement = signal('');
  const options = () => read(props.options);
  const byValue = computed(() => new Map(options().map(o => [o.value, o])));
  const disabled = () => flag(props.disabled);
  const atMax = () => props.maxItems !== undefined && values().length >= props.maxItems;

  const makeSide = (key: Side['key'], label: string, source: () => DualListboxOption[]): Side => {
    const query = signal('');
    return {
      key,
      label,
      query,
      marked: signal<ReadonlySet<string>>(new Set()),
      active: signal<string | undefined>(undefined),
      anchor: {},
      items: () => source().filter(o => matchText(query(), o.label, o.keywords, props.match)),
    };
  };
  const available = makeSide('available', props.availableLabel ?? t('transfer.available'), () => options().filter(o => !values().includes(o.value)));
  const chosen = makeSide('selected', props.selectedLabel ?? t('transfer.selected'), () => values().map(v => byValue().get(v)).filter((o): o is DualListboxOption => !!o));

  const commit = (next: readonly string[]) => {
    values.set(next);
    props.onChange?.([...next]);
    checkHeld(props, { component: 'DualListbox', prop: 'values', callbacks: 'onChange', source: props.values, next, handled: !!(props.onChange || props.name), fixed: true });
  };
  const movable = (list: string[]) => list.filter(v => !byValue().get(v)?.disabled);
  /** 印の付いた項目のうち、絞り込みで見えているもの。見えていない項目は動かさない（印は残す）。 */
  const visibleMarked = (side: Side) => side.items().filter(o => side.marked().has(o.value)).map(o => o.value);
  const unmark = (side: Side, moved: readonly string[]) => side.marked.set(new Set([...side.marked()].filter(v => !moved.includes(v))));
  const add = (list: string[]) => {
    const room = props.maxItems === undefined ? Infinity : props.maxItems - values().length;
    const adding = movable(list).slice(0, Math.max(0, room));
    if (!adding.length) return;
    commit([...values(), ...adding]);
    unmark(available, adding);
    announcement.set(t('transfer.added', { count: adding.length }));
  };
  const remove = (list: string[]) => {
    const removing = movable(list);
    if (!removing.length) return;
    commit(values().filter(v => !removing.includes(v)));
    unmark(chosen, removing);
    announcement.set(t('transfer.removed', { count: removing.length }));
  };
  const transfer = (side: Side, list: string[]) => (side.key === 'available' ? add(list) : remove(list));
  /** ドラッグで、選択済みの 1 件を別の位置へ動かす。index は掴んだ項目を除いた並びでの位置。 */
  const moveTo = (value: string, index: number) => {
    const rest = values().filter(v => v !== value);
    const next = [...rest.slice(0, index), value, ...rest.slice(index)];
    if (next.every((v, i) => v === values()[i])) return;
    commit(next);
    announcement.set(t('transfer.moved', { label: byValue().get(value)?.label ?? value, pos: index + 1 }));
  };
  const dropLine = signal<number | undefined>(undefined);
  const dragging = signal<string | undefined>(undefined);
  const startDrag = (value: string, event: PointerEvent) => {
    // 絞り込み中は、見えていない項目との前後が分からないので並べ替えない
    if (!props.reorderable || disabled() || chosen.query()) return;
    const list = (event.currentTarget as HTMLElement).parentElement as HTMLElement;
    const others = () => [...list.querySelectorAll<HTMLElement>('[role="option"]')].filter(el => el.dataset.value !== value);
    startPointerDrag(event, event.currentTarget as HTMLElement, {
      onStart: () => dragging.set(value),
      onMove: (x, y) => dropLine.set(insertionIndex(others(), x, y, 'vertical')),
      onDrop: () => {
        const at = dropLine();
        dragging.set(undefined);
        dropLine.set(undefined);
        if (at !== undefined) moveTo(value, at);
      },
      onCancel: () => (dragging.set(undefined), dropLine.set(undefined)),
    });
  };
  /** 挿入位置の線を、この項目の上に出すか（位置は掴んだ項目を除いた並びで数える）。 */
  const lineBefore = (value: string) => {
    const at = dropLine();
    if (at === undefined || value === dragging()) return false;
    return values().filter(v => v !== dragging()).indexOf(value) === at;
  };
  const lineAtEnd = () => dropLine() !== undefined && dropLine() === values().filter(v => v !== dragging()).length;

  /** 絞り込み中は、見えていない項目との前後が分からないので並べ替えない。 */
  const canReorder = () => !disabled() && !chosen.query() && visibleMarked(chosen).length > 0;
  const reorder = (delta: -1 | 1) => {
    if (!canReorder()) return;
    const marked = chosen.marked();
    const next = [...values()];
    const indexes = next.map((v, i) => (marked.has(v) ? i : -1)).filter(i => i >= 0);
    if (delta < 0 ? indexes[0] === 0 : indexes.at(-1) === next.length - 1) return;
    for (const i of delta < 0 ? indexes : [...indexes].reverse()) [next[i], next[i + delta]] = [next[i + delta], next[i]];
    commit(next);
  };

  const toggleMark = (side: Side, value: string, extend: boolean) => {
    const items = side.items().map(o => o.value);
    const next = new Set(side.marked());
    if (extend && side.anchor.value !== undefined) {
      const [a, b] = [items.indexOf(side.anchor.value), items.indexOf(value)].sort((x, y) => x - y);
      // 範囲には、使えない項目を含めない
      for (const v of items.slice(a, b + 1)) if (!byValue().get(v)?.disabled) next.add(v);
    } else {
      if (next.has(value)) next.delete(value);
      else next.add(value);
      side.anchor.value = value;
    }
    side.marked.set(next);
    side.active.set(value);
  };
  const optionId = (side: Side, value: string) => `${id}-${side.key}-${side.items().findIndex(o => o.value === value)}`;

  const onKeydown = (side: Side, event: KeyboardEvent) => {
    const items = side.items().map(o => o.value);
    if (!items.length) return;
    const index = Math.max(0, items.indexOf(side.active() ?? ''));
    // 矢印・Home・End では、使えない項目を飛ばす
    const enabled = items.filter(v => !byValue().get(v)?.disabled);
    const step = (from: number, delta: -1 | 1) => {
      for (let i = from + delta; i >= 0 && i < items.length; i += delta) if (enabled.includes(items[i])) return items[i];
      return items[from];
    };
    const go = (value: string | undefined) => {
      event.preventDefault();
      if (value === undefined) return;
      side.active.set(value);
      if (event.shiftKey) toggleMark(side, value, true);
      document.getElementById(optionId(side, value))?.scrollIntoView?.({ block: 'nearest' });
    };
    if (event.altKey && side.key === 'selected' && props.reorderable && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      if (!chosen.marked().size && side.active()) chosen.marked.set(new Set([side.active()!]));
      return reorder(event.key === 'ArrowUp' ? -1 : 1);
    }
    switch (event.key) {
      case 'ArrowDown':
        return go(side.active() === undefined ? enabled[0] : step(index, 1));
      case 'ArrowUp':
        return go(step(index, -1));
      case 'Home':
        return go(enabled[0]);
      case 'End':
        return go(enabled.at(-1));
      case ' ':
        event.preventDefault();
        return toggleMark(side, items[index], false);
      case 'Enter': {
        event.preventDefault();
        const marked = visibleMarked(side);
        return transfer(side, marked.length ? marked : [items[index]]);
      }
      case 'a':
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault();
          side.marked.set(new Set(items));
        }
    }
  };

  const panel = (side: Side) => html`<div class=${PANEL}>
    <div class="flex items-baseline justify-between text-sm"><span class="font-medium text-fg" id=${`${id}-${side.key}-label`}>${side.label}</span><span class="tabular-nums text-fg-muted">${side.key === 'selected' && props.maxItems !== undefined ? `${values().length} / ${props.maxItems}` : String(side.items().length)}</span></div>
    <input type="search" class=${SEARCH} aria-label=${t('transfer.searchLabel', { label: side.label })} .value=${side.query()} ?disabled=${disabled()} @input=${(e: Event) => side.query.set((e.target as HTMLInputElement).value)} />
    <ul
      role="listbox"
      id=${side.key === 'available' ? id : null}
      class=${cx(LIST, flag(props.invalid) && LIST_INVALID)}
      tabindex=${disabled() ? '-1' : '0'}
      aria-multiselectable="true"
      aria-required=${side.key === 'available' && flag(props.required) ? 'true' : null}
      aria-invalid=${ariaInvalid(props)}
      aria-labelledby=${`${id}-${side.key}-label`}
      aria-describedby=${side.key === 'selected' && props.reorderable ? `${id}-keys-hint ${id}-reorder-hint` : `${id}-keys-hint`}
      aria-activedescendant=${side.active() !== undefined && side.items().some(o => o.value === side.active()) ? optionId(side, side.active()!) : null}
      @keydown=${(e: KeyboardEvent) => onKeydown(side, e)}
    >${each(side.items(), o => html`<li
        role="option"
        data-value=${o.value}
        id=${optionId(side, o.value)}
        aria-selected=${side.marked().has(o.value) ? 'true' : 'false'}
        aria-disabled=${o.disabled ? 'true' : null}
        class=${cx(
          OPTION,
          side.marked().has(o.value) ? 'bg-surface-accent text-fg-accent' : 'text-fg hover:bg-item-hover',
          side.active() === o.value && 'ring-2 ring-inset ring-focus/50',
          o.disabled && 'opacity-(--vj-opacity-disabled)',
          side.key === 'selected' && props.reorderable && '[-webkit-touch-callout:none]',
          side.key === 'selected' && dragging() === o.value && 'opacity-40',
          side.key === 'selected' && lineBefore(o.value) && 'shadow-[inset_0_2px_0_0_var(--vj-color-ring-focus)]',
        )}
        @click=${(e: MouseEvent) => toggleMark(side, o.value, e.shiftKey)}
        @dblclick=${() => transfer(side, [o.value])}
        @pointerdown=${(e: PointerEvent) => side.key === 'selected' && startDrag(o.value, e)}
      >${read(o.label)}</li>`, { key: 'value' })}${side.key === 'selected' && lineAtEnd() ? html`<li class="mx-1 h-0.5 rounded-full bg-focus" aria-hidden="true"></li>` : null}${side.items().length ? null : html`<li class="px-2.5 py-1.5 text-sm text-fg-muted">${side.query() ? t('transfer.noMatch') : t('transfer.empty')}</li>`}</ul>
    ${side.key === 'selected' && props.reorderable
      ? html`<div class="flex gap-2"><button type="button" class=${MOVE} ?disabled=${!canReorder()} @click=${() => reorder(-1)}>${renderIcon(arrowUp, 'size-4')}${t('transfer.moveUp')}</button><button type="button" class=${MOVE} ?disabled=${!canReorder()} @click=${() => reorder(1)}>${renderIcon(arrowDown, 'size-4')}${t('transfer.moveDown')}</button></div>`
      : null}
  </div>`;

  return html`<div class=${cx('vj-dual-listbox relative flex flex-col gap-3 sm:flex-row sm:items-stretch', props.class)} role="group" aria-labelledby=${props.labelledBy ?? null} aria-label=${read(props.label) ?? null} aria-describedby=${read(props.describedBy) ?? null}>
    ${panel(available)}
    <div class="flex shrink-0 flex-row justify-center gap-2 sm:flex-col">
      <button type="button" class=${MOVE} aria-label=${t('transfer.addLabel', { target: chosen.label })} ?disabled=${disabled() || !visibleMarked(available).length || atMax()} @click=${() => add(visibleMarked(available))}>${t('transfer.add')}${renderIcon(chevronRight, 'size-4')}</button>
      <button type="button" class=${MOVE} aria-label=${t('transfer.removeLabel', { target: chosen.label })} ?disabled=${disabled() || !visibleMarked(chosen).length} @click=${() => remove(visibleMarked(chosen))}>${renderIcon(chevronLeft, 'size-4')}${t('transfer.remove')}</button>
      ${props.moveAll ? html`<button type="button" class=${MOVE} ?disabled=${disabled() || !available.items().length || atMax()} @click=${() => add(available.items().map(o => o.value))}>${t('transfer.addAll')}${chevronDoubleRightIcon()}</button><button type="button" class=${MOVE} ?disabled=${disabled() || !chosen.items().length} @click=${() => remove(chosen.items().map(o => o.value))}>${chevronDoubleLeftIcon()}${t('transfer.removeAll')}</button>` : null}
    </div>
    ${panel(chosen)}
    <p id=${`${id}-keys-hint`} class="sr-only">${t('transfer.hint')}</p>
    ${props.reorderable ? html`<p id=${`${id}-reorder-hint`} class="sr-only">${t('transfer.reorderHint')}</p>` : null}
    <span class="sr-only" role="status" aria-live="polite">${announcement()}</span>
    ${props.name ? hiddenValues(props.name, values, disabled) : null}
    ${requiredCarrier(() => flag(props.required) && !values().length, disabled, 'bottom-0 start-1/2')}
  </div>`;
}
