import { fieldsOf, isGroup, operandOf, optionsOf, type FilterCondition, type FilterConfig, type FilterData, type FilterGroup, type FilterPeriod } from './model';
import { filterText } from './text';

const valueText = (condition: FilterCondition, config: FilterConfig): string => {
  const { value } = condition;
  const field = fieldsOf(config).find(f => f.id === condition.field);
  const label = (option: string) => (field && optionsOf(field).find(o => o.value === option)?.label) ?? option;
  switch (operandOf(condition.op)) {
    case 'none':
      return '';
    case 'text':
      return `「${String(value)}」`;
    case 'period':
      return filterText(`period.${value as FilterPeriod}`);
    case 'numbers':
    case 'dates':
      return (value as readonly unknown[]).join(' 〜 ');
    case 'option':
      return label(value as string);
    case 'options':
      return (value as readonly string[]).map(label).join('・');
    default:
      return String(value);
  }
};

/** 条件を文にする（保存した条件の説明・一括操作の確認に使う）。 */
export function describeFilter(data: FilterData, config: FilterConfig): string {
  const describeCondition = (condition: FilterCondition) => {
    const label = fieldsOf(config).find(f => f.id === condition.field)?.label ?? condition.field;
    return `${label}: ${filterText(`op.${condition.op}`, { value: valueText(condition, config) })}`;
  };
  const describeGroup = (group: FilterGroup): string =>
    group.items.map(node => (isGroup(node) ? `（${describeGroup(node)}）` : describeCondition(node))).join(filterText(group.match === 'all' ? 'and' : 'or'));
  return data.root.items.length ? describeGroup(data.root) : filterText('none');
}
