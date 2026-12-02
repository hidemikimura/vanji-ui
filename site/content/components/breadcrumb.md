---
title: Breadcrumb
category: 枠組み
order: 4
description: パンくずリスト（今のページの階層）
---

`Breadcrumb` は、今のページの階層を示します。`items` に、上の階層から順に `{ label, href }` を並べます。`nav` ランドマークで、名前は `label`（既定は「パンくずリスト」）です。

## 使い方

::example breadcrumb/basic

## 注意

- `href` のある項目はリンクになります。**最後の項目**が現在のページ（`aria-current="page"`）で、`href` があってもリンクにしません。
- 最後以外の項目を現在のページにするときは、その項目に `current: true` を付けます（最後の項目は、現在のページではなくなります）。
- 区切りの矢印は飾りで、読み上げられません。
- 狭い画面では、項目が折り返します。
- `items` は最初に 1 回だけ読みます。ページが変わるたびに作り直す前提です（[Page Header](../page-header/) の `breadcrumb` に渡す）。

## カスタマイズ

並びのそろえ方は `--vj-breadcrumb-justify`（既定 `flex-start`）で変えられます（[テーマ](../../guide/theming/)）。

::example breadcrumb/customize

## Do / Don't

::dos breadcrumb

## API

::api BreadcrumbProps

### BreadcrumbItem

::api BreadcrumbItem
