# Dropdown Menu

`DropdownMenu` は、ボタンから開くメニューです（WAI-ARIA の menu button パターン）。開くボタンは `trigger` に、項目は `items` に配列で渡します。

```ts
DropdownMenu({
  trigger: Button({}, '操作'),
  items: [
    { value: 'edit', label: '編集' },
    { separator: true },
    { value: 'delete', label: '削除', variant: 'danger' },
  ],
  onSelect: value => console.log(value),
});
```

メニューはトップレイヤーに出るので、親の `overflow: hidden` や `z-index` に隠れません。画面に収まらないときは反対側に出ます。

```ts
import { DropdownMenu } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

トリガーのボタンの名前が、メニューの名前になります。アイコンだけのトリガーは `Button({ iconOnly: true, label: '行の操作' }, …)`。

## よくある誤り

### 項目に onClick を書く

誤り（型エラーになる）:

```ts
DropdownMenu({ trigger: Button({}, '操作'), items: [{ label: '削除', onClick: () => {} }] });
```

正しい:

```ts
DropdownMenu({ trigger: Button({}, '操作'), items: [{ label: '削除', onSelect: () => {} }] });
```

## 例

### 行の操作をまとめる（onSelect・区切り線・danger）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Button, DropdownMenu, Icon, Stack, type MenuEntry } from '@hidemikimura/vanji-ui';
import { clipboardDocument, ellipsisHorizontal, pencilSquare, trash } from '@hidemikimura/vanji-ui/icons';

const items: MenuEntry[] = [
  { value: 'edit', label: '編集', prefix: Icon({ icon: pencilSquare, size: 'sm' }) },
  { value: 'duplicate', label: '複製', prefix: Icon({ icon: clipboardDocument, size: 'sm' }) },
  { value: 'export', label: 'CSV で書き出し（準備中）', disabled: true },
  { separator: true },
  { value: 'delete', label: '削除', variant: 'danger', prefix: Icon({ icon: trash, size: 'sm' }) },
];

export default () => {
  const last = signal('');
  return Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [
    DropdownMenu({
      trigger: Button({ iconOnly: true, variant: 'ghost', label: '注文 A-1024 の操作' }, Icon({ icon: ellipsisHorizontal })),
      label: '注文 A-1024 の操作',
      items,
      onSelect: value => last.set(value ?? ''),
    }),
    html`<span>選んだ項目: ${last() || '—'}</span>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
DropdownMenu(props: DropdownMenuProps): Renderable // ドロップダウンメニュー（WAI-ARIA の menu button）。矢印キー・Home / End・文字の頭・サブメニュー（→ ←）。
```

### DropdownMenuProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `trigger` | `Content` | 中身 | **必須** メニューを開くボタン（Button など）。 |
| `items` | `readonly MenuEntry[]` | 作成時 | **必須** 項目・区切り線の並び（最初の 1 回だけ読む）。 |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right' \| 'top-start' \| 'top-end' \| 'bottom-start' \| 'bottom-end' \| 'left-start' \| 'left-end' \| 'right-start' \| 'right-end'` | 作成時 | 出る位置（既定 bottom-start）。入らなければ反対側に出る。 |
| `label` | `string` | 作成時 | メニューの名前（省略するとトリガーの aria-label、なければトリガーの文字）。 |
| `onSelect` | `(value: string \| undefined, item: MenuItem) => boolean \| void` | コールバック | 項目が選ばれたとき（サブメニューの項目も）。false を返すとメニューを閉じない。 |
| `onOpen` | `() => void` | コールバック | 開いたとき。 |
| `onClose` | `(reason: 'action' \| 'escape' \| 'tab' \| 'outside') => void` | コールバック | 閉じたとき（理由）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### MenuItem

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `label` | `Content` | **必須** 項目の名前。 |
| `value` | `string` | onSelect に渡す値。 |
| `text` | `string` | 文字の頭で探すときの文字（label が文字列ならそれ）。 |
| `prefix` | `Content` | 名前の前に出すもの（アイコンなど）。 |
| `disabled` | `boolean` | 選べなくする（矢印キーでは飛ばす）。 |
| `href` | `string` | 選ぶとこのアドレスへ移動する。 |
| `target` | `string` | リンクの target（'_blank' なら rel="noopener" も付く）。 |
| `variant` | `'default' \| 'danger'` | 削除など破壊的な操作は danger。 |
| `items` | `readonly MenuEntry[]` | サブメニュー。 |
| `onSelect` | `() => void` | この項目が選ばれたとき。 |

### MenuSeparator

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `separator` | `true` | **必須** 区切り線。 |

### そのほかの型

```ts
type MenuCloseReason = 'escape' | 'tab' | 'action' | 'outside';
type MenuEntry = MenuItem | MenuSeparator;
```

## 注意

- 項目が選ばれると、項目の `onSelect` と、メニューの `onSelect(value, item)` が呼ばれ、メニューが閉じてフォーカスはトリガーに戻ります。メニューの `onSelect` で `false` を返すと閉じません。
- `href` を付けた項目はリンク（`<a>`）になり、選ぶとそのページへ移動します（`target: '_blank'` なら別のタブ）。
- メニューの名前は `label`、なければトリガーの `aria-label`、それもなければトリガーの文字です。アイコンだけのトリガーは、`Button({ iconOnly: true, label: '行の操作' }, Icon(…))` のようにボタン自身に名前を付けます（メニューの名前にも使われます）。トリガーに名前がないと、メニューにも名前が付きません。
- **サブメニュー**: 項目に `items` を渡すと、その項目は右に矢印が付き、→ / Enter / Space・クリック・マウスを重ねると、右にサブメニューが開きます（入らなければ左）。サブメニューの中で、さらに入れ子にできます。
- サブメニューの項目を選んでも、メニューの `onSelect` が呼ばれます。サブメニューを開く項目そのものでは呼ばれません（`value`・`href` も使いません）。
- 文字の頭で探すときは、`label` が文字列ならそれ、ノードなら `text` を使います。漢字の名前は、`text` に読みを書いておくと探せます。
- `items` は最初の 1 回だけ読みます。チェック付きの項目はありません。
- トリガーには `aria-haspopup="menu"` と `aria-expanded` が付きます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Enter / Space | （トリガーで）開いて最初の項目へ |
| ↓ / ↑ | （トリガーで）開いて最初 / 最後の項目へ |
| ↓ / ↑ | 次 / 前の項目へ（無効な項目は飛ばす。端は循環） |
| Home / End | 最初 / 最後の項目へ |
| 文字 | その文字で始まる項目へ（IME の変換中は無効） |
| Enter / Space | 項目を実行（サブメニューのある項目では、開く） |
| → | サブメニューを開いて、最初の項目へ |
| ← | サブメニューを閉じて、親の項目に戻る |
| Esc | 閉じてトリガーに戻る（サブメニューの中では、そのサブメニューだけを閉じて親に戻る） |
| Tab | 閉じて、トリガーの次の要素へ進む |

## CSS 変数

- `--vj-menu-radius`: メニューの角丸（既定 `var(--vj-radius-overlay)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-dropdown-menu`: `DropdownMenu` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- その場の操作（編集・複製・削除）を、ボタン 1 つにまとめる（行ごとの操作など）。
- アイコンだけのトリガーには、ボタンの `label` とメニューの `label` を付ける。
- 危険な項目は `variant: 'danger'` にし、区切り線（`{ separator: true }`）で離す。
- 選ばれた項目は、メニューの `onSelect(value)` でまとめて受ける。

**しない**

- 値を選ばせる（フォームの入力）のに使う。それは [Select](./select.md)。
- ページの移動（ナビゲーション）を、メニューの項目に詰め込む。
- よく使う操作 1 つを、メニューの中だけに隠す。
