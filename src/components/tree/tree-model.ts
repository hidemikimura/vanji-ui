export interface TreeNode {
  /** 項目を区別する値（木の中で一意）。 */
  value: string;
  /** 表示する名前（文字の頭で探すときにも使う）。 */
  label: string;
  /** 選べなくする（開閉はできる）。 */
  disabled?: boolean;
  /** 子の項目。 */
  children?: readonly TreeNode[];
  /** 子をまだ読み込んでいない（開くと onExpand が呼ばれる）。 */
  lazy?: boolean;
}

export interface VisibleNode {
  node: TreeNode;
  level: number;
  parent?: TreeNode;
}

export const hasChildren = (node: TreeNode): boolean => !!node.lazy || !!node.children?.length;

/** 開いている項目をたどって、見えている順に並べる。 */
export function visibleNodes(nodes: readonly TreeNode[], expanded: ReadonlySet<string>, level = 1, parent?: TreeNode): VisibleNode[] {
  return nodes.flatMap(node => [
    { node, level, parent },
    ...(expanded.has(node.value) && node.children ? visibleNodes(node.children, expanded, level + 1, node) : []),
  ]);
}

/** 子孫（自分を含まない）の値。 */
export const descendants = (node: TreeNode): string[] => (node.children ?? []).flatMap(child => [child.value, ...descendants(child)]);

export type CheckState = boolean | 'mixed';

/** 複数選択でのチェックの状態。子のある項目は、子孫がすべて付けば true、一部なら 'mixed'。 */
export function checkState(node: TreeNode, values: ReadonlySet<string>): CheckState {
  const leaves = leafValues(node);
  if (!node.children?.length) return values.has(node.value);
  const checked = leaves.filter(v => values.has(v)).length;
  return checked === 0 ? false : checked === leaves.length ? true : 'mixed';
}

const leafValues = (node: TreeNode): string[] => (node.children?.length ? node.children.flatMap(leafValues) : [node.value]);

/** 付け外し。親を付けると子孫がすべて付く。結果は、付いている項目（親も含む）の値。 */
export function toggleCheck(roots: readonly TreeNode[], node: TreeNode, values: ReadonlySet<string>): string[] {
  const on = checkState(node, values) !== true;
  const next = new Set(values);
  for (const v of [node.value, ...descendants(node)]) {
    if (on) next.add(v);
    else next.delete(v);
  }
  // 親の状態を子に合わせ直す
  const settle = (list: readonly TreeNode[]) => {
    for (const n of list) {
      if (!n.children?.length) continue;
      settle(n.children);
      if (checkState(n, next) === true) next.add(n.value);
      else next.delete(n.value);
    }
  };
  settle(roots);
  return [...next];
}
