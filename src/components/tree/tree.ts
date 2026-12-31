import { computed, each, html, signal } from '@hidemikimura/vanji';
import { chevronRight, minus, check } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { ariaInvalid, flag, type ControlProps, type ControlSize } from '../../internal/control';
import { t } from '../../internal/i18n';
import { checkHeld } from '../../internal/diagnostics';
import { isImeKey } from '../../internal/keyboard';
import { cx, pick, read, type Content, type MaybeReactive, model } from '../../internal/props';
import { hiddenValues, requiredCarrier } from '../../internal/form-values';
import { checkState, hasChildren, toggleCheck, visibleNodes, type TreeNode } from './tree-model';

export type { TreeNode } from './tree-model';
export type TreeSelection = 'none' | 'single' | 'multiple';

export interface TreeProps extends ControlProps {
  /** 項目の木。シグナルを渡すと、差し替えたときに描き直す（子の読み込みなど）。 */
  nodes: MaybeReactive<readonly TreeNode[]>;
  /** none: 開閉だけ（既定）、single: 1 つ選ぶ、multiple: チェックボックスで付け外し。 */
  selection?: TreeSelection;
  /** 選んでいる値（single）。書き込めるシグナルを渡すと双方向。 */
  value?: MaybeReactive<string>;
  /** 付けている値（multiple。親も含む）。書き込めるシグナルを渡すと双方向。 */
  values?: MaybeReactive<readonly string[]>;
  /** values に入れる項目（multiple）。all: 付いている項目すべて（親も。既定）、leaves: 子の無い項目だけ。 */
  checkedValues?: 'all' | 'leaves';
  /** 開いている項目の値。書き込めるシグナルを渡すと双方向。 */
  expanded?: MaybeReactive<readonly string[]>;
  /** 階層の線を描く。 */
  guides?: boolean;
  /** 項目の名前の前・後ろに出すもの（アイコン・件数など）。 */
  renderIcon?: (node: TreeNode) => Content;
  /** 項目の名前の後ろ（右端）に出すもの。 */
  renderEnd?: (node: TreeNode) => Content;
  /** 開いたとき。lazy の項目なら、ここで子を読み込んで nodes を差し替える（Promise の間は読み込み中を出す）。 */
  onExpand?: (node: TreeNode) => void | Promise<void>;
  /** 閉じたとき。 */
  onCollapse?: (node: TreeNode) => void;
  /** 選んだとき（single は [値]、multiple は付いている値の配列）。 */
  onChange?: (values: string[]) => void;
}

const ROW = 'flex cursor-pointer items-center gap-1.5 rounded-md pe-2 select-none outline-none';
const ROW_SIZES: Record<ControlSize, string> = { sm: 'min-h-7 text-sm', md: 'min-h-8 text-sm', lg: 'min-h-10 text-base' };
const TREE_INVALID = 'rounded-control ring-1 ring-inset ring-invalid';
const TYPEAHEAD_RESET = 500;
const INDENT_REM = 1.25;

/** 開閉できる階層の一覧（WAI-ARIA の Tree View）。 */
export function Tree(props: TreeProps) {
  const selection = props.selection ?? 'none';
  const nodes = () => read(props.nodes);
  const single = model(props.value, '');
  const many = model<readonly string[]>(props.values, []);
  const expandedList = model<readonly string[]>(props.expanded, []);
  const expanded = computed(() => new Set(expandedList()));
  const checkedSet = computed(() => new Set(many()));
  const loading = signal<ReadonlySet<string>>(new Set());
  const visible = computed(() => visibleNodes(nodes(), expanded()));
  const nodeMap = computed(() => {
    const map = new Map<string, TreeNode>();
    const walk = (list: readonly TreeNode[]) => list.forEach(n => (map.set(n.value, n), n.children && walk(n.children)));
    walk(nodes());
    return map;
  });
  const focused = signal<string | undefined>(undefined);
  /** フォームで送る値。single は選んだ値、multiple は付いている値、none は何も送らない。 */
  const formValues = (): readonly string[] => (selection === 'single' ? (single() ? [single()] : []) : selection === 'multiple' ? many() : []);
  const rowSize = () => ROW_SIZES[pick(read(props.size), ROW_SIZES, 'md')];
  const tabStop = () => focused() ?? (selection === 'single' && single() ? single() : visible()[0]?.node.value);
  let root!: HTMLElement;
  let typed = '';
  let typedTimer: ReturnType<typeof setTimeout> | undefined;

  const rowOf = (value: string) => root.querySelector<HTMLElement>(`[data-value="${CSS.escape(value)}"]`);
  const focusNode = (value: string | undefined) => {
    if (value === undefined) return;
    focused.set(value);
    rowOf(value)?.focus();
  };
  const setExpanded = (node: TreeNode, open: boolean) => {
    // 木ごと使えないときは、操作で開閉しない
    if (flag(props.disabled) || open === expanded().has(node.value)) return;
    expandedList.set(open ? [...expandedList(), node.value] : expandedList().filter(v => v !== node.value));
    if (!open) return props.onCollapse?.(node);
    const result = props.onExpand?.(node);
    if (result instanceof Promise) {
      loading.set(new Set([...loading(), node.value]));
      const done = () => {
        const next = new Set(loading());
        next.delete(node.value);
        loading.set(next);
        // 子を足すと項目が作り直されることがあるので、フォーカスを戻す
        if (focused() === node.value && root.contains(document.activeElement) === false) rowOf(node.value)?.focus();
      };
      result.then(done, done);
    }
  };
  const select = (node: TreeNode) => {
    if (node.disabled || flag(props.disabled)) return;
    if (selection === 'single') {
      single.set(node.value);
      props.onChange?.([node.value]);
      checkHeld(props, { component: 'Tree', prop: 'value', callbacks: 'onChange', source: props.value, next: node.value, handled: !!(props.onChange || props.name) });
    } else if (selection === 'multiple') {
      const all = toggleCheck(nodes(), node, checkedSet());
      // 親の状態は子から決まるので、leaves では子の無い項目だけを値にすればよい
      const next = props.checkedValues === 'leaves' ? all.filter(v => !nodeMap().get(v)?.children?.length) : all;
      many.set(next);
      props.onChange?.(next);
      checkHeld(props, { component: 'Tree', prop: 'values', callbacks: 'onChange', source: props.values, next, handled: !!(props.onChange || props.name) });
    }
  };

  const onKeydown = (event: KeyboardEvent) => {
    const list = visible();
    const index = list.findIndex(v => v.node.value === focused());
    const current = list[index];
    if (!current) return;
    const { node } = current;
    const handled = () => event.preventDefault();
    switch (event.key) {
      case 'ArrowDown':
        handled();
        return focusNode(list[Math.min(list.length - 1, index + 1)].node.value);
      case 'ArrowUp':
        handled();
        return focusNode(list[Math.max(0, index - 1)].node.value);
      case 'Home':
        handled();
        return focusNode(list[0].node.value);
      case 'End':
        handled();
        return focusNode(list.at(-1)!.node.value);
      case 'ArrowRight':
        handled();
        if (!hasChildren(node)) return;
        if (!expanded().has(node.value)) return setExpanded(node, true);
        return focusNode(node.children?.[0]?.value);
      case 'ArrowLeft':
        handled();
        if (expanded().has(node.value)) return setExpanded(node, false);
        return focusNode(current.parent?.value);
      case 'Enter':
      case ' ':
        handled();
        // 選ばない木では、開閉する
        if (selection !== 'none') return select(node);
        if (hasChildren(node)) setExpanded(node, !expanded().has(node.value));
        return;
      case '*':
        handled();
        for (const sibling of list.filter(v => v.parent === current.parent && hasChildren(v.node))) setExpanded(sibling.node, true);
        return;
    }
    if (event.key.length === 1 && !isImeKey(event) && !event.ctrlKey && !event.metaKey) {
      clearTimeout(typedTimer);
      typed += event.key.toLowerCase();
      typedTimer = setTimeout(() => (typed = ''), TYPEAHEAD_RESET);
      const ordered = [...list.slice(index + (typed.length === 1 ? 1 : 0)), ...list.slice(0, index)];
      focusNode(ordered.find(v => v.node.label.toLowerCase().startsWith(typed))?.node.value);
    }
  };

  const checkbox = (node: TreeNode) => {
    const state = () => checkState(node, checkedSet());
    return html`<span aria-hidden="true" class=${cx('inline-flex size-4 shrink-0 items-center justify-center rounded-sm ring-1 ring-inset', state() === false ? 'bg-surface ring-line-control' : 'bg-primary-600 text-fg-on-primary ring-primary-600')}>${state() === 'mixed' ? renderIcon(minus, 'size-3') : state() ? renderIcon(check, 'size-3') : null}</span>`;
  };

  /** 項目。nodes が差し替わっても（子の読み込みなど）最新の項目を読むよう、値で引き直す。 */
  const item = (value: string, level: number, setsize: () => number, posinset: () => number): Node => {
    const node = () => nodeMap().get(value) ?? { value, label: value };
    return html`<li
      role="treeitem"
      data-value=${node().value}
      tabindex=${tabStop() === node().value ? '0' : '-1'}
      aria-level=${String(level)}
      aria-setsize=${String(setsize())}
      aria-posinset=${String(posinset())}
      aria-expanded=${hasChildren(node()) ? String(expanded().has(node().value)) : null}
      aria-selected=${selection === 'single' ? String(single() === node().value) : null}
      aria-checked=${selection === 'multiple' ? String(checkState(node(), checkedSet())) : null}
      aria-disabled=${node().disabled ? 'true' : null}
      aria-busy=${loading().has(node().value) ? 'true' : null}
      class="outline-none [&:focus-visible>div]:ring-2 [&:focus-visible>div]:ring-focus"
      @focus=${(e: FocusEvent) => e.target === e.currentTarget && focused.set(node().value)}
    ><div
        class=${cx(ROW, rowSize(), selection === 'single' && single() === node().value ? 'bg-surface-accent text-fg-accent font-medium' : 'text-fg hover:bg-item-hover', node().disabled && 'opacity-(--vj-opacity-disabled)')}
        style=${`padding-inline-start: ${(level - 1) * INDENT_REM + 0.25}rem`}
        @click=${(e: MouseEvent) => {
          e.stopPropagation();
          focusNode(node().value);
          if (selection === 'none' && hasChildren(node())) setExpanded(node(), !expanded().has(node().value));
          else select(node());
        }}
      ><span
          class=${cx('inline-flex size-5 shrink-0 items-center justify-center rounded text-fg-muted', hasChildren(node()) ? 'hover:bg-surface-sunken' : 'invisible')}
          @click=${(e: MouseEvent) => (e.stopPropagation(), focusNode(node().value), setExpanded(node(), !expanded().has(node().value)))}
        >${renderIcon(chevronRight, cx('size-4 transition-transform motion-reduce:transition-none', expanded().has(node().value) && 'rotate-90'))}</span>${selection === 'multiple' ? checkbox(node()) : null}${props.renderIcon ? html`<span class="inline-flex shrink-0 text-fg-muted">${props.renderIcon(node())}</span>` : null}<span class="min-w-0 flex-1 truncate">${node().label}</span>${props.renderEnd ? html`<span class="shrink-0">${props.renderEnd(node())}</span>` : null}</div>${hasChildren(node()) && expanded().has(node().value)
        ? html`<ul role="group" class=${cx('m-0 list-none p-0', props.guides && 'relative before:absolute before:inset-y-0 before:border-s before:border-line-divider')} style=${props.guides ? `--_guide: ${(level - 1) * INDENT_REM + 0.875}rem` : null}>${loading().has(node().value) && !node().children?.length ? html`<li role="none" class="py-1.5 text-sm text-fg-muted" style=${`padding-inline-start: ${level * INDENT_REM + 1.75}rem`}>${t('tree.loading')}</li>` : null}${each(node().children ?? [], (child, i) => item(child.value, level + 1, () => node().children?.length ?? 0, () => i + 1), { key: 'value' })}</ul>`
        : null}</li>` as Node;
  };

  // ul の中に置けるよう、送る値と required の入力欄は role="none" の li に入れる
  const formPart = () => html`<li role="none" class="h-0 list-none">
    ${props.name ? hiddenValues(props.name, formValues, () => flag(props.disabled)) : null}
    ${requiredCarrier(() => selection !== 'none' && flag(props.required) && !formValues().length, () => flag(props.disabled), 'top-0 start-0')}
  </li>`;

  return html`<ul
    role="tree"
    class=${cx('vj-tree relative m-0 list-none p-0', props.guides && '[&_ul[style]]:before:start-(--_guide)', flag(props.invalid) && TREE_INVALID, props.class)}
    id=${props.id ?? null}
    aria-multiselectable=${selection === 'multiple' ? 'true' : null}
    aria-label=${read(props.label) ?? null}
    aria-labelledby=${props.labelledBy ?? null}
    aria-describedby=${read(props.describedBy) ?? null}
    aria-disabled=${flag(props.disabled) ? 'true' : null}
    aria-required=${selection !== 'none' && flag(props.required) ? 'true' : null}
    aria-invalid=${ariaInvalid(props)}
    ref=${(el: HTMLElement) => (root = el)}
    @keydown=${onKeydown}
  >${each(nodes(), (node, i) => item(node.value, 1, () => nodes().length, () => i + 1), { key: 'value' })}${props.name !== undefined || props.required !== undefined ? formPart() : null}</ul>`;
}
