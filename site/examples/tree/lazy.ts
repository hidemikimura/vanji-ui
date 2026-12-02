// title: 開いたときに子を読み込む（lazy・onExpand）
import { signal } from '@hidemikimura/vanji';
import { Tree, type TreeNode } from '@hidemikimura/vanji-ui';

// サーバーへの問い合わせの代わり
const ORG: Record<string, string[]> = { tokyo: ['営業部', '開発部', '総務部'], osaka: [] };
const fetchChildren = (value: string) =>
  new Promise<TreeNode[]>(resolve => setTimeout(() => resolve((ORG[value] ?? []).map(name => ({ value: `${value}/${name}`, label: name }))), 600));

/** value の項目を、fn で置き換えた新しい木を返す */
const replaceNode = (list: readonly TreeNode[], value: string, fn: (node: TreeNode) => TreeNode): TreeNode[] =>
  list.map(node => (node.value === value ? fn(node) : node.children ? { ...node, children: replaceNode(node.children, value, fn) } : node));

export default () => {
  const nodes = signal<readonly TreeNode[]>([
    { value: 'tokyo', label: '東京本社', lazy: true },
    { value: 'osaka', label: '大阪支社（部署なし）', lazy: true },
  ]);
  const onExpand = async (node: TreeNode) => {
    if (!node.lazy) return;
    const children = await fetchChildren(node.value);
    // 読み込んだら lazy を外す（子が無いと分かったときも）
    nodes.set(replaceNode(nodes(), node.value, n => ({ ...n, lazy: false, children })));
  };
  return Tree({ label: '組織', nodes, onExpand });
};
