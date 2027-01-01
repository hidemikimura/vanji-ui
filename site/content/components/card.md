---
title: Card
category: 表示
order: 1
description: 関連する情報をまとめる面
---

`Card` は、関連する情報をまとめる面です。`header`・`footer` を渡したときだけ、上下の帯と区切り線が出ます。中身は第 2 引数に渡します。

## 使い方

::example card/basic

::example card/header-footer

::example card/sticky-footer

## 注意

- カードにはロールを付けていません。見出しを入れるときは、ページの見出しの構造に合わせて `h2`・`h3` などを `header` に置きます。
- `stickyHeader`・`stickyFooter` は、カードの外側（ページや、スクロールする親）がスクロールしたときに、ヘッダー・フッターを端に残します。長いフォームで、保存のボタンを見せ続けるのに使います。
- `header`・`footer`・中身は getter でも渡せます（読み込みが終わったら中身を差し替える、など）。

## カスタマイズ

`--vj-card-radius`・`--vj-card-padding`・`--vj-card-shadow`、固定したヘッダー・フッターの背景 `--vj-card-sticky-bg` と上下の位置 `--vj-card-sticky-offset` で変えられます（[テーマ](../../guide/theming/)）。

`header` に渡した見出しの太さは `--vj-card-heading-weight` で変えます。効くのは `h1`〜`h6`・`strong`・`b` です。文字をそのまま渡したときや、見出しの横の補足には効きません。指定しないときは、`h2` などはまわりと同じ太さ、`strong`・`b` は太字です。

## Do / Don't

::dos card

## API

::api CardProps
