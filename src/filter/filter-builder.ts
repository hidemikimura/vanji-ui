import { computed, each, html, untrack } from '@hidemikimura/vanji';
import { Button } from '../components/button/button';
import { Select } from '../components/select/select';
import { plus, xMark } from '../icons/heroicons';
import { renderIcon } from '../icons/render';
import { flag } from '../internal/control';
import { cx, uid, type Content, type MaybeReactive } from '../internal/props';
import { fieldsOf, isGroup, operandOf, operatorsOf, type FilterMatch, type FilterOperator, type Operand } from './model';
import type { DraftCondition, DraftGroup, DraftNode, Filter } from './state';
import { filterText } from './text';
import { ValueEditor } from './value-editor';

export interface FilterBuilderProps {
  /** 条件の状態（createFilter）。 */
  filter: Filter;
  /** 読み上げる名前（既定「検索条件」）。 */
  label?: string;
  /** 操作できなくする。 */
  disabled?: MaybeReactive<boolean>;
  /** 「この条件で検索」「条件をクリア」で、検索に使う条件が決まったとき。filter.applied() を見ていれば要らない。 */
  onApply?: () => void;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

interface Context {
  filter: Filter;
  disabled: () => boolean;
  apply: () => void;
  /** 追加・削除のあとで、フォーカスを移す。 */
  focus: (selector: string) => void;
}

const nodeSelector = (id: string) => `[data-filter-node="${id}"]`;
/** グループの「条件を追加」（条件を消したあとの、フォーカスの行き先）。 */
const addSelector = (id: string) => `[data-filter-add="${id}"] button`;

function Condition(ctx: Context, node: () => DraftCondition, index: () => number, onRemove: () => void) {
  const { filter } = ctx;
  const { id } = untrack(node);
  const errorId = uid('filter-error');
  const fieldId = computed(() => node().field);
  const field = () => fieldsOf(filter.config).find(f => f.id === fieldId());
  const operand = computed(() => operandOf(node().op));
  const issue = () => (filter.showIssues() ? filter.issueOf(id) : undefined);
  const operators = () => (field() ? operatorsOf(field()!) : []).map(op => ({ value: op, label: filterText(`op.${op}`, { value: '…' }) }));
  const number = () => ({ n: index() + 1 });
  /** 項目か値の形が変わったときだけ、値の欄を作り直す */
  const Editor = (_field: string, shape: Operand) =>
    ValueEditor({
      field: () => field()!,
      operand: shape,
      initial: untrack(node).value,
      disabled: ctx.disabled,
      invalid: () => !!issue(),
      describedBy: () => (issue() ? errorId : undefined),
      onChange: value => filter.setValue(id, value),
      onEnter: ctx.apply,
    });
  return html`<div role="group" class="vj-filter-condition grid gap-2 sm:grid-cols-[minmax(7rem,1fr)_minmax(8rem,1.2fr)_minmax(9rem,2fr)_auto] sm:items-start" data-filter-node=${id} aria-label=${filterText('condition', number())}>
    ${Select({ label: () => filterText('field'), value: fieldId, options: () => fieldsOf(filter.config).map(f => ({ value: f.id, label: f.label })), disabled: ctx.disabled, onChange: value => filter.setField(id, value) })}
    ${Select({ label: () => filterText('operator'), value: () => node().op, options: operators, disabled: ctx.disabled, onChange: value => filter.setOperator(id, value as FilterOperator) })}
    <div class="min-w-0">
      ${Editor(fieldId(), operand())}
      <p id=${errorId} class="mt-1 text-sm text-fg-danger" ?hidden=${!issue()}>${issue() ? filterText(`issue.${issue()!}`) : ''}</p>
    </div>
    ${Button({ variant: 'ghost', iconOnly: true, label: () => filterText('removeCondition', number()), disabled: ctx.disabled, onClick: onRemove, class: 'justify-self-end' }, renderIcon(xMark))}
  </div>`;
}

function Group(ctx: Context, group: () => DraftGroup, depth: number, index?: () => number, onRemove?: () => void): Content {
  const { filter } = ctx;
  const { id } = untrack(group);
  const name = () => (index ? filterText('group', { n: index() + 1 }) : filterText('builder'));
  const added = (nodeId: string | undefined) => nodeId && ctx.focus(`${nodeSelector(nodeId)} select`);
  const removeAt = (nodeId: string) => () => {
    const items = group().items;
    const at = items.findIndex(item => item.id === nodeId);
    const neighbor = items[at + 1] ?? items[at - 1];
    filter.remove(nodeId);
    ctx.focus(neighbor ? `${nodeSelector(neighbor.id)} select` : addSelector(filter.draft().id));
  };
  /** 条件かグループか。同じ id のあいだは変わらないので、最初に決める */
  const Item = (node: () => DraftNode) => {
    const first = untrack(node);
    const position = () => group().items.findIndex(item => item.id === first.id);
    return isGroup(first)
      ? Group(ctx, node as () => DraftGroup, depth + 1, position, removeAt(first.id))
      : Condition(ctx, node as () => DraftCondition, position, removeAt(first.id));
  };
  return html`<div role=${index ? 'group' : null} aria-label=${index ? name() : null} data-filter-node=${id} class=${cx('vj-filter-group flex min-w-0 flex-col gap-3', depth > 1 && 'rounded-card bg-surface-muted p-3 ring-1 ring-inset ring-line-card')}>
    <div class="flex items-center justify-between gap-2">
      <div class="w-56 max-w-full">${Select({ size: 'sm', label: () => `${name()}: ${filterText('matchLabel')}`, value: () => group().match, options: () => [{ value: 'all', label: filterText('match.all') }, { value: 'any', label: filterText('match.any') }], disabled: ctx.disabled, onChange: value => filter.setMatch(id, value as FilterMatch) })}</div>
      ${onRemove ? Button({ variant: 'ghost', size: 'sm', iconOnly: true, label: () => filterText('removeGroup', { n: index!() + 1 }), disabled: ctx.disabled, onClick: onRemove }, renderIcon(xMark)) : null}
    </div>
    ${each(group().items, node => Item(() => node), { key: 'id' })}
    <div class="flex flex-wrap gap-2" data-filter-add=${id}>
      ${Button({ size: 'sm', variant: 'ghost', prefix: renderIcon(plus, 'size-4'), disabled: () => ctx.disabled() || !filter.canAddCondition(), onClick: () => added(filter.addCondition(id)) }, () => filterText('addCondition'))}
      ${Button({ size: 'sm', variant: 'ghost', prefix: renderIcon(plus, 'size-4'), disabled: () => ctx.disabled() || !filter.canAddGroup(depth), onClick: () => added(filter.addGroup(id)) }, () => filterText('addGroup'))}
    </div>
  </div>`;
}

/** 検索条件を組み立てる画面。条件（AND / OR のグループ）の追加・変更・削除と、検索への反映。 */
export function FilterBuilder(props: FilterBuilderProps) {
  const { filter } = props;
  let root!: HTMLElement;
  const focus = (selector: string) => root.querySelector<HTMLElement>(selector)?.focus();
  const apply = () => {
    if (filter.apply()) props.onApply?.();
    else focus('[aria-invalid="true"]');
  };
  const clear = () => {
    filter.clear();
    props.onApply?.();
  };
  // computed なので、条件を変えただけ（id は同じ）では作り直さない
  const rootId = computed(() => filter.draft().id);
  const ctx: Context = { filter, disabled: () => flag(props.disabled), apply, focus };
  return html`<div role="group" class=${cx('vj-filter flex min-w-0 flex-col gap-3', props.class)} aria-label=${props.label ?? filterText('builder')} ref=${(el: HTMLElement) => (root = el)}>
    ${Root(ctx, rootId())}
    <div class="flex flex-wrap items-center gap-2">
      ${Button({ variant: 'primary', disabled: ctx.disabled, onClick: apply }, () => filterText('apply'))}
      ${Button({ disabled: () => ctx.disabled() || (!filter.count() && !filter.applied().root.items.length), onClick: clear }, () => filterText('clear'))}
      <p role="status" class="text-sm text-fg-muted">${filter.changed() ? filterText('pending') : ''}</p>
    </div>
  </div>`;
}

/** 条件を読み込み直したら（いちばん外側の id が変わったら）、全体を作り直す */
const Root = (ctx: Context, _id: string) => Group(ctx, () => ctx.filter.draft(), 1);
