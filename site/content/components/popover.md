---
title: Popover
category: オーバーレイ
order: 3
description: ボタンの近くに開く、操作できる小さなパネル
---

`Popover` は、ボタンの近くに、操作できる小さなパネルを開きます。絞り込みの条件・その場での確認・表示の設定など、1 つの作業で完結する中身に使います。モーダルではないので、開いている間も背面を操作できます。

- 開くボタンは `trigger` に渡します（[Button](../button/) など）。押すと開閉します。ボタンには `aria-haspopup="dialog"` と `aria-expanded` が付きます。
- パネルには、見出し（`heading`）か名前（`label`）を付けます。支援技術には、モーダルでないダイアログとして伝わります。
- 開くと、`autofocus` の付いた要素、なければ中の最初のフォーカスできる要素にフォーカスが移ります。
- 閉じ方: Esc・外側のクリック・Tab でパネルの外へ出る・`data-popover-close` を付けた要素（の中）を押す・見出しの横の × ボタン・トリガーをもう一度押す。
- パネルはトップレイヤーに出るので、親の `overflow: hidden` や `z-index` に隠れません。画面に収まらないときは反対側に出て、スクロールしても付いてきます。

| 似た部品 | 使い分け |
| --- | --- |
| [Dropdown Menu](../dropdown-menu/) | 操作の一覧から 1 つを選んで実行する |
| [Tooltip](../tooltip/) | 短い補足の文字だけ（操作できる中身は置けない） |
| [Dialog](../dialog/) | ほかの操作を止めて答えてほしい（モーダル）。長いフォーム |

## 使い方

::example popover/filter

::example popover/confirm

::example popover/info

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

## Do / Don't

::dos popover

## API

::api PopoverProps
