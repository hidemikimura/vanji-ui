---
title: Tree
category: 表示
order: 14
description: 開閉できる階層の一覧（カテゴリ・部署・フォルダ）
---

`Tree` は、商品カテゴリ・部署・フォルダなど、データの階層を開閉しながら見て、選ぶ部品です（WAI-ARIA の Tree View）。項目は `nodes` に、`{ value, label, children }` の木で渡します。

- `selection`: `'none'`（既定。開閉だけ）・`'single'`（1 つを選ぶ）・`'multiple'`（チェックボックスで付け外し）。
- 選んでいる値は、`single` では `value`、`multiple` では `values` に入ります（書き込めるシグナルを渡すと双方向。`onChange` でも受け取れます）。
- 開いている項目の値は `expanded` に入ります（書き込めるシグナルを渡すと双方向）。よく見る枝は、最初から開いておきます。
- 名前は `label`（`aria-label`）で付けるか、[Field](../field/) の中に置きます（`Tree({ ...f, nodes })`）。
- ページの移動には使いません（[Sidebar Nav](../sidebar-nav/) を使います）。

## 使い方

::example tree/basic

::example tree/single

## 複数を選ぶ

`selection: 'multiple'` では、親を付けると子孫がすべて付き、子の一部だけが付いていると、親は「一部」の印になります（`aria-checked="mixed"`）。`values` には、付いている項目すべて（親も含む）が入ります。`checkedValues: 'leaves'` にすると、子の無い項目だけが入ります。

::example tree/multiple

## 子をあとで読み込む

子が多い・読み込みが遅い枝は、項目に `lazy: true` を付けます。開くと `onExpand(node)` が呼ばれるので、子を読み込んで、`nodes` のシグナルを**新しい木に差し替え**ます。`onExpand` が Promise を返す間は「読み込み中…」を出します。子が無いと分かったときも、`lazy` を外します。

::example tree/lazy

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

## Do / Don't

::dos tree

## API

::api TreeProps

### TreeNode

::api TreeNode
