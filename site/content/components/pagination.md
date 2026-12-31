---
title: Pagination
category: 枠組み
order: 6
description: 一覧のページを切り替える
---

`Pagination` は、一覧のページを切り替えます。今のページは `page`（1 から）で、`aria-current="page"` で伝わります。

## 使い方

ページ数は `totalPages`、または `total`（全件数）と `pageSize`（既定 20）から決まります。`total` を渡すと「243 件中 1〜20 件」の表示も出ます。

::example pagination/basic

::example pagination/table

## ボタンとリンク

既定は**ボタン**です。押すと、`page` に渡した書き込めるシグナルが書き換わり、`onChange(page, event)` が呼ばれます。読み取り専用の getter を渡したときは、`onChange` で受け取って自分で変えます。固定値は最初のページです。

サーバーがページを描く場合や、URL にページ番号を残したい場合は、**`hrefTemplate`**（`{page}` がページ番号に置き換わる）を渡すと、ふつうのリンクになります。このときも `page` の書き換えと `onChange` はありますが、移動は止めません（止めるときは `onChange` の中で `event.preventDefault()`）。[Router](../router/) を使うアプリでは、このリンクがそのままアプリの中の移動になります。

::example pagination/links

## 注意

- 番号が多いときは、先頭・末尾・今のページの前後だけを出し、間を「…」で省きます（出す項目の数は一定なので、押しても並びの幅がほとんど変わりません）。前後の数は `siblingCount`（既定 1）で変えます。
- 最初 / 最後のページでは、「前のページ」/「次のページ」が無効になります。
- ボタンの名前は「N ページ目」「前のページ」「次のページ」です（読み上げ用）。
- 1 つのページに複数置くときは、`label` で名前を変えます（同じ名前の `nav` が並ぶと、支援技術で区別できません）。
- 押したあともボタンは作り直さないので、フォーカスは押したボタンに残ります。一覧を見せ直すときは、一覧の先頭へフォーカスを移します（上の「一覧と組み合わせる」の例）。
- 通信中などに止めるときは、`disabled` に true になるシグナルか getter を渡します。ボタンもリンクも押せなくなりますが、フォーカスは残ります。
- `page` が範囲の外のときは、1 か最後のページとして扱います。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Tab / Shift + Tab | ページの番号・前・次を順に移動（無効のものは飛ばす） |
| Enter / Space | そのページへ（リンクのときは Enter だけ） |

## カスタマイズ

ボタンの影は `--vj-pagination-shadow`（既定 `--vj-shadow-sm`）で変えられます（[テーマ](../../guide/theming/)）。

## Do / Don't

::dos pagination

## API

::api PaginationProps
