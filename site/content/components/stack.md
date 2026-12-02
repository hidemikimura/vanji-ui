---
title: Stack・Grid
category: 枠組み
order: 9
description: 子を同じ間隔で縦・横に並べる（Stack）、格子に並べる（Grid）
---

`Stack` は、子を同じ間隔で縦（または横）に並べます。フォームの項目・ボタンの並び・カードの中身など、余白をそろえたいところに使います。`Grid` は、子を同じ間隔の格子に並べます。数字のカード・カードの一覧・2 列のフォームなどに使います。どちらも、第 2 引数に子の配列を渡します。

間隔（`gap`）は、余白の基準 `--vj-spacing`（既定 4px）の何倍かで指定します。既定は 4（16px）です。よく使うのは、2（8px・ボタンの並び）、4（16px・フォームの項目）、6（24px・まとまりの間）です。ページ全体の密度を `--vj-spacing` で変えると、間隔も一緒に変わります（[テーマ](../../guide/theming/)）。

並べるだけの箱（`<div>`）なので、意味（リスト・ランドマーク）は持ちません。

## Stack

::example stack/basic

::example stack/align

::example stack/direction

- `direction` の既定は `'vertical'` です。`direction`・`gap` は、シグナル・getter を渡すと切り替えられます。
- 縦の並びでは、子は既定で横幅いっぱいに広がります（`align` を省いたとき）。ボタンなどを広げたくないときは `align: 'start'` にします。
- 横の並びで入りきらないときは、`wrap: true` で折り返します。

## Grid

::example stack/grid

::example stack/grid-columns

- `minColumnWidth`（`'12rem'` など）を渡すと、その幅を下回らない範囲で、入るだけの列に並べます。画面の幅に合わせて列の数が変わり、狭い画面では 1 列になります。単位は `px`・`rem`・`em`・`ch`・`%` です（ほかの書き方は無視されます）。
- `columns` で列の数を決めます（既定 1）。`minColumnWidth` があれば、そちらを優先します。`columns` だけのときは、狭い画面でも列の数は変わりません。
- `columns`・`minColumnWidth`・`gap` は、シグナル・getter を渡すと切り替えられます。

## Do / Don't

::dos stack

## API

### Stack

::api StackProps

### Grid

::api GridProps
