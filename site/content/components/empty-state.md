---
title: Empty State
category: 表示
order: 10
description: 表示するものがないことを伝え、次の一歩を示す
---

`EmptyState` は、空の一覧・検索の結果なし・まだ作っていないものなど、表示するものがないときに置きます。何がないか（`heading`）、理由や次にすること（`description`）、操作（`actions`）を並べます。

- 見出しのレベルは `level`（既定 2）で、置いた場所の見出しの構造に合わせます。
- アイコン（`icon`）は飾りで、読み上げません。
- 第 2 引数の中身は、説明と操作の間に出ます。

## 使い方

::example empty-state/basic

::example empty-state/search

## 注意

- 検索の結果として出すときは、件数の変化を `role="status"` の要素などで伝えます（アプリの役目。上の 2 つ目の例）。
- 表が空のときは、[Table](../table/) の `empty` に渡します（見出しの行は残ります）。
- 余白は `--vj-empty-state-padding`（上下）で変えられます。

## Do / Don't

::dos empty-state

## API

::api EmptyStateProps
