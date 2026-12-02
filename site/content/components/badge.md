---
title: Badge
category: 表示
order: 2
description: 状態やカテゴリを示す小さなラベル
---

`Badge` は、状態（公開中・失敗）やカテゴリを示す小さなラベルです。操作はできません。色だけで意味を伝えないよう、必ず文字を入れます。

利用者が付けたり外したりするもの（絞り込みの条件・付けたラベル）には [Tag](../tag/) を使います。

## 使い方

::example badge/variants

::example badge/sizes

::example badge/reactive

## 注意

- `variant`・`size`・中身は、シグナルや getter でも渡せます。状態が変わると、色と文字だけが書き換わります。
- `dot` の丸と `prefix` は飾りです。意味は文字で伝えます。

## カスタマイズ

`--vj-badge-bg`・`--vj-badge-text`・`--vj-badge-border`・`--vj-badge-dot-color`・`--vj-badge-radius` で変えられます（[テーマ](../../guide/theming/)）。色を変えたときは、文字と背景のコントラスト（4.5:1）を確かめます。

::example badge/custom-color

## Do / Don't

::dos badge

## API

::api BadgeProps
