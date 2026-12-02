// title: 1 つを選ぶ（selection: 'single'）
import { html, signal } from '@hidemikimura/vanji';
import { Badge, Stack, Tree, type TreeNode } from '@hidemikimura/vanji-ui';

const nodes: TreeNode[] = [
  {
    value: 'head',
    label: '本社',
    children: [
      { value: 'sales', label: '営業部', children: [{ value: 'sales-1', label: '第一営業課' }, { value: 'sales-2', label: '第二営業課' }] },
      { value: 'dev', label: '開発部' },
      { value: 'hr', label: '人事部（統合予定）', disabled: true },
    ],
  },
  { value: 'osaka', label: '大阪支社', children: [{ value: 'osaka-sales', label: '営業課' }] },
];
const MEMBERS: Record<string, number> = { head: 120, sales: 42, 'sales-1': 20, 'sales-2': 22, dev: 58, hr: 20, osaka: 30, 'osaka-sales': 30 };

export default () => {
  const value = signal('sales-1');
  return Stack({ gap: 3 }, [
    Tree({
      label: '部署',
      nodes,
      selection: 'single',
      value,
      expanded: ['head', 'sales'],
      renderEnd: node => Badge({ size: 'sm' }, `${MEMBERS[node.value] ?? 0} 人`),
    }),
    html`<p>選んでいる部署: ${value() || 'なし'}</p>`,
  ]);
};
