# Popover

`Popover` は、ボタンの近くに、操作できる小さなパネルを開きます。絞り込みの条件・その場での確認・表示の設定など、1 つの作業で完結する中身に使います。モーダルではないので、開いている間も背面を操作できます。

- 開くボタンは `trigger` に渡します（[Button](./button.md) など）。押すと開閉します。ボタンには `aria-haspopup="dialog"` と `aria-expanded` が付きます。
- パネルには、見出し（`heading`）か名前（`label`）を付けます。支援技術には、モーダルでないダイアログとして伝わります。
- 開くと、`autofocus` の付いた要素、なければ中の最初のフォーカスできる要素にフォーカスが移ります。
- 閉じ方: Esc・外側のクリック・Tab でパネルの外へ出る・`data-popover-close` を付けた要素（の中）を押す・見出しの横の × ボタン・トリガーをもう一度押す。
- パネルはトップレイヤーに出るので、親の `overflow: hidden` や `z-index` に隠れません。画面に収まらないときは反対側に出て、スクロールしても付いてきます。

| 似た部品 | 使い分け |
| --- | --- |
| [Dropdown Menu](./dropdown-menu.md) | 操作の一覧から 1 つを選んで実行する |
| [Tooltip](./tooltip.md) | 短い補足の文字だけ（操作できる中身は置けない） |
| [Dialog](./dialog.md) | ほかの操作を止めて答えてほしい（モーダル）。長いフォーム |

```ts
import { Popover } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`heading` か `label`。トリガーはボタンにします。

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Popover(props: PopoverProps, children?: Content): Renderable // ボタンの近くに開く、操作できる小さなパネル（モーダルではない）。
```

### PopoverProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `trigger` | `Content` | 中身 | **必須** 開くボタン（Button など）。押すと開閉する。 |
| `open` | `MaybeReactive<boolean>` | 双方向 | 開いているか。書き込めるシグナルを渡すと双方向。外から false にすると、理由は api。 |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right' \| 'top-start' \| 'top-end' \| 'bottom-start' \| 'bottom-end' \| 'left-start' \| 'left-end' \| 'right-start' \| 'right-end'` | 作成時 | 出る位置（既定 bottom-start）。入らなければ反対側に出る。 |
| `heading` | `Content` | 中身 | パネルの見出し（パネルの名前にもなる）。 |
| `label` | `string` | 作成時 | 見出しを出さないときのパネルの名前。 |
| `hideCloseButton` | `boolean` | 作成時 | 見出しの横の × ボタンを出さない。 |
| `onOpen` | `() => void` | コールバック | 開いたとき。 |
| `onClose` | `(reason: 'escape' \| 'api' \| 'tab' \| 'outside' \| 'close-button' \| 'trigger') => void` | コールバック | 閉じたとき（理由）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type PopoverCloseReason = 'escape' | 'outside' | 'tab' | 'close-button' | 'trigger' | 'api';
```

## 注意

- 開閉の状態は `open` に渡したシグナルに入ります（書き込めるシグナルを渡すと双方向）。中の操作のあとで閉じるときは、`open` を変えるより `data-popover-close` を使います。トリガーへフォーカスが戻ります。
- `onClose` は閉じた理由を受け取ります（`'escape'`・`'outside'`・`'tab'`・`'close-button'`・`'trigger'`・`'api'`）。`'trigger'` はトリガーをもう一度押したとき、`'api'` は `open` に外から `false` を入れたときです。
- Esc・× ボタン・`data-popover-close`・トリガーで閉じたときは、フォーカスがトリガーへ戻ります。`open` を `false` にして閉じたときも、フォーカスがパネルの中にあれば、トリガーへ戻ります。
- 出る位置は `placement`（既定 `'bottom-start'`）。パネルの幅は `--vj-popover-width`（既定 20rem）で変えられます。
- `heading` を付けないときは、× ボタンも出ません。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Enter / Space | （トリガーで）開閉 |
| Esc | 閉じてトリガーに戻る |
| Tab | パネルの中を移動。外へ出ると閉じる |

## CSS 変数

- `--vj-popover-radius`: ポップオーバーの角丸（既定 `var(--vj-radius-overlay)`）
- `--vj-popover-padding`: ポップオーバーの余白（既定 `calc(var(--vj-spacing) * 4)`）
- `--vj-popover-width`: ポップオーバーの幅（既定 `20rem`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-popover`: `Popover` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 絞り込みの条件・その場での確認・表示の設定など、1 つの作業で完結する中身を入れる。
- `heading` か `label` で、パネルの名前を付ける。
- 中の操作が終わったら閉じるボタンは、`data-popover-close` を付けた要素で囲む（トリガーへフォーカスが戻る）。
- 確認では、安全な側のボタンを先に置く（開いたときにフォーカスが移る）。

**しない**

- 操作の一覧を並べる。それは [Dropdown Menu](./dropdown-menu.md)。
- 長いフォームや、ほかの操作を止めて答えてほしい確認に使う。それは [Dialog](./dialog.md) / [Drawer](./drawer.md)。
- ポップオーバーの中に、さらにポップオーバーを入れる。
- 補足の文字だけを出すのに使う。それは [Tooltip](./tooltip.md)。
