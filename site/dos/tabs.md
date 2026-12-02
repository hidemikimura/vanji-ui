## Do

- 同じ対象の情報を、見る観点で分ける（顧客のプロフィール・注文の履歴）。
- タブの並びに `label` を付ける。
- 切り替えを URL に残したいときは、`onChange` で URL を変える（[Router](../router/) の `setQuery`）。

## Don't

- 段階を踏む入力に使う。それは [Stepper](../stepper/)。
- ページの移動（別の画面へのリンク）をタブにする。それは [Sidebar Nav](../sidebar-nav/) などのナビゲーション。
- タブを 7 つ以上並べる。
