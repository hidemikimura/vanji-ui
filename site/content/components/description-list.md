---
title: Description List
category: 表示
order: 13
description: 項目名と値の一覧（詳細画面など）
---

`DescriptionList` は、詳細画面などで使う「項目名と値」の一覧です。`items` に `{ label, value }` の配列を渡します。ネイティブの `<dl>` / `<dt>` / `<dd>` で描くので、項目名と値の組として伝わります。

## 使い方

::example description-list/basic

::example description-list/vertical

## 注意

- 広い画面（40rem 以上）では項目名を左の列に、狭い画面では値の上に置きます。`layout: 'vertical'` で常に縦にできます。
- `label` と `value` には、文字のほかリンク・[Badge](../badge/) などのノードを渡せます。
- `items` にシグナル・`computed` を渡すと、値が変わったときに描き直します。
- 値がない項目は、空のままにせず「未設定」などと書きます。

## Do / Don't

::dos description-list

## API

::api DescriptionListProps

### DescriptionItem

::api DescriptionItem
