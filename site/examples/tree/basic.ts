// title: 開閉だけ（selection: 'none'）・階層の線・アイコン
import { Icon, Tree, type TreeNode } from '@hidemikimura/vanji-ui';
import { document as documentIcon, folder } from '@hidemikimura/vanji-ui/icons';

const nodes: TreeNode[] = [
  {
    value: 'docs',
    label: '社内文書',
    children: [
      { value: 'rules', label: '就業規則', children: [{ value: 'rules-2026', label: '2026 年版.pdf' }, { value: 'rules-2025', label: '2025 年版.pdf' }] },
      { value: 'manual', label: '業務マニュアル.docx' },
    ],
  },
  { value: 'reports', label: '報告書', children: [{ value: 'monthly', label: '月次報告_11 月.xlsx' }] },
  { value: 'readme', label: 'はじめに.txt' },
];

export default () =>
  Tree({
    label: 'ファイル',
    nodes,
    expanded: ['docs'],
    guides: true,
    renderIcon: node => Icon({ icon: node.children ? folder : documentIcon, size: 'sm' }),
  });
