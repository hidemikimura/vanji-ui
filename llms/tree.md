# Tree

`Tree` は、商品カテゴリ・部署・フォルダなど、データの階層を開閉しながら見て、選ぶ部品です（WAI-ARIA の Tree View）。項目は `nodes` に、`{ value, label, children }` の木で渡します。

- `selection`: `'none'`（既定。開閉だけ）・`'single'`（1 つを選ぶ）・`'multiple'`（チェックボックスで付け外し）。
- 選んでいる値は、`single` では `value`、`multiple` では `values` に入ります（書き込めるシグナルを渡すと双方向。`onChange` でも受け取れます）。
- 開いている項目の値は `expanded` に入ります（書き込めるシグナルを渡すと双方向）。よく見る枝は、最初から開いておきます。
- 名前は `label`（`aria-label`）で付けるか、[Field](./field.md) の中に置きます（`Tree({ ...f, nodes })`）。
- ページの移動には使いません（[Sidebar Nav](./sidebar-nav.md) を使います）。

```ts
import { Tree } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`Field` で包むか、`label` を渡します。項目は `nodes` の `label`。

## よくある誤り

### 複数選択の値を value に入れる

`selection: 'multiple'` では `values`、`'single'` では `value` です。既定（`'none'`）では選べません。

誤り（型エラーになる）:

```ts
Tree({ nodes: [{ value: 'a', label: '本社' }], selection: 'multiple', value: signal<readonly string[]>([]) });
```

正しい:

```ts
Tree({ nodes: [{ value: 'a', label: '本社' }], selection: 'multiple', values: signal<readonly string[]>([]) });
```

## 例

### 開閉だけ（selection: 'none'）・階層の線・アイコン

```ts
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
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Tree(props: TreeProps): Renderable // 開閉できる階層の一覧（WAI-ARIA の Tree View）。
```

### TreeNode

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `string` | **必須** 項目を区別する値（木の中で一意）。 |
| `label` | `string` | **必須** 表示する名前（文字の頭で探すときにも使う）。 |
| `disabled` | `boolean` | 選べなくする（開閉はできる）。 |
| `children` | `readonly TreeNode[]` | 子の項目。 |
| `lazy` | `boolean` | 子をまだ読み込んでいない（開くと onExpand が呼ばれる）。 |

### TreeProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `nodes` | `MaybeReactive<readonly TreeNode[]>` | 追従 | **必須** 項目の木。シグナルを渡すと、差し替えたときに描き直す（子の読み込みなど）。 |
| `selection` | `'none' \| 'single' \| 'multiple'` | 作成時 | none: 開閉だけ（既定）、single: 1 つ選ぶ、multiple: チェックボックスで付け外し。 |
| `value` | `MaybeReactive<string>` | 双方向 | 選んでいる値（single）。書き込めるシグナルを渡すと双方向。 |
| `values` | `MaybeReactive<readonly string[]>` | 双方向 | 付けている値（multiple。親も含む）。書き込めるシグナルを渡すと双方向。 |
| `checkedValues` | `'all' \| 'leaves'` | 作成時 | values に入れる項目（multiple）。all: 付いている項目すべて（親も。既定）、leaves: 子の無い項目だけ。 |
| `expanded` | `MaybeReactive<readonly string[]>` | 双方向 | 開いている項目の値。書き込めるシグナルを渡すと双方向。 |
| `guides` | `boolean` | 作成時 | 階層の線を描く。 |
| `renderIcon` | `(node: TreeNode) => Content` | 関数 | 項目の名前の前・後ろに出すもの（アイコン・件数など）。 |
| `renderEnd` | `(node: TreeNode) => Content` | 関数 | 項目の名前の後ろ（右端）に出すもの。 |
| `onExpand` | `(node: TreeNode) => void \| Promise<void>` | コールバック | 開いたとき。lazy の項目なら、ここで子を読み込んで nodes を差し替える（Promise の間は読み込み中を出す）。 |
| `onCollapse` | `(node: TreeNode) => void` | コールバック | 閉じたとき。 |
| `onChange` | `(values: string[]) => void` | コールバック | 選んだとき（single は [値]、multiple は付いている値の配列）。 |

入力部品に共通の props（llms.txt）: `id`・`name`・`size`・`disabled`・`required`・`invalid`・`describedBy`・`labelledBy`・`label`・`class`

### そのほかの型

```ts
type TreeSelection = 'none' | 'single' | 'multiple';
```

## 複数を選ぶ

`selection: 'multiple'` では、親を付けると子孫がすべて付き、子の一部だけが付いていると、親は「一部」の印になります（`aria-checked="mixed"`）。`values` には、付いている項目すべて（親も含む）が入ります。`checkedValues: 'leaves'` にすると、子の無い項目だけが入ります。

## 子をあとで読み込む

子が多い・読み込みが遅い枝は、項目に `lazy: true` を付けます。開くと `onExpand(node)` が呼ばれるので、子を読み込んで、`nodes` のシグナルを**新しい木に差し替え**ます。`onExpand` が Promise を返す間は「読み込み中…」を出します。子が無いと分かったときも、`lazy` を外します。

## 注意

- `value` は木の中で一意にします（項目の区別・開閉の状態に使います）。
- `disabled: true` の項目は選べません（開閉はできます）。木ごと使えなくするには、`Tree` に `disabled` を渡します（選択も開閉もできず、`name` の値も送りません）。
- `renderIcon` で名前の前にアイコンを、`renderEnd` で右端に件数などを出せます。項目の中に、ボタンやリンクは置きません（項目そのものが操作の対象です）。
- `guides: true` で、階層の線を描きます。
- `name` を渡すと、選んでいる値をフォームに送ります（`single` は選んだ 1 つ、`multiple` は `values` と同じ値を 1 つずつ。`none` では送りません）。`required` では、選んでいないとフォームを送れません（`aria-required` も付きます）。
- `invalid` で誤りの枠と `aria-invalid` が付きます。`size`（`sm` / `md` / `lg`）で行の高さと文字の大きさが変わります。
- `selection: 'none'` では、項目を押すと開閉します。`single` / `multiple` では、項目を押すと選び、開閉は左の矢印で行います。

## キーボード操作

| キー | 動作 |
| --- | --- |
| ↓ / ↑ | 次 / 前の項目へ |
| → | 閉じていれば開く。開いていれば最初の子へ |
| ← | 開いていれば閉じる。閉じていれば親へ |
| Home / End | 最初 / 最後の項目へ |
| Enter / Space | 選ぶ（`multiple` は付け外し。`none` では開閉する） |
| 文字 | その文字で始まる項目へ |
| `*` | 同じ階層の項目をすべて開く |

## 公開クラス

- `vj-tree`: `Tree` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 商品カテゴリ・部署・フォルダなど、データの階層を見て選ぶのに使う。
- 木に名前を付ける（[Field](./field.md) の中に置くか、`label`）。
- よく見る枝は `expanded` で開いておく。
- 子が多い・遅い枝は `lazy` にし、`onExpand` で読み込んで `nodes` を差し替える（子が無いと分かったら `lazy` を外す）。

**しない**

- ページの移動（サイドバー）に使う。それは [Sidebar Nav](./sidebar-nav.md)。
- 階層の無い一覧に使う。それは [Table](./table.md) や [Checkbox](./checkbox.md) の並び。
- 階層を 5 段より深くする。浅くまとめるか、別の画面に分ける。
- 項目の中に、ボタンやリンクを置く（項目そのものが操作の対象になる）。
- `nodes` の配列や項目を書き換える。新しい木を作ってシグナルに入れる。
