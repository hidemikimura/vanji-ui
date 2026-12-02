// title: チェックボックスで複数を選ぶ（selection: 'multiple'・checkedValues: 'leaves'）
import { html, signal } from '@hidemikimura/vanji';
import { Field, Stack, Tree, type TreeNode } from '@hidemikimura/vanji-ui';

const nodes: TreeNode[] = [
  {
    value: 'food',
    label: '食品',
    children: [
      { value: 'veg', label: '野菜' },
      { value: 'fruit', label: '果物', children: [{ value: 'apple', label: 'りんご' }, { value: 'orange', label: 'みかん' }] },
    ],
  },
  { value: 'appliance', label: '家電', children: [{ value: 'tv', label: 'テレビ' }, { value: 'fridge', label: '冷蔵庫' }] },
];

export default () => {
  const values = signal<readonly string[]>(['veg', 'apple']);
  return Stack({ gap: 3 }, [
    Field({ label: '表示するカテゴリ', hint: '親を付けると、中のカテゴリがすべて付きます' }, f =>
      Tree({ ...f, nodes, selection: 'multiple', checkedValues: 'leaves', values, expanded: ['food', 'fruit'] }),
    ),
    html`<p>values: ${JSON.stringify(values())}</p>`,
  ]);
};
