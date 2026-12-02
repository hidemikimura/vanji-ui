---
title: Select
category: 入力
order: 5
description: 選択肢から 1 つ選ぶ（ネイティブの <select>）
---

`Select` は、選択肢から 1 つ選ぶ入力です。ネイティブの `<select>` を使うので、開いたときの一覧はブラウザ・OS のものになります（スマートフォンでも使いやすい形です）。選択肢は `options` に `{ value, label, disabled? }` の配列で渡します。

## 使い方

::example select/basic

::example select/placeholder

::example select/dependent

::example select/sizes

## 注意

- `placeholder` を付けると、値が空（`''`）の、選べない選択肢が先頭に入ります。未選択から始めるときに使います。`true` なら「選択してください」です。
- `placeholder` を付けないときは、`value` に選択肢のどれかの値を入れて始めます。
- `options` にシグナルや `computed` を渡すと、選択肢が変わります。選んでいた値が無くなったときは、アプリで `value` を選び直してください（上の連動の例）。
- ラベル・補足・誤りの文言は [Field](../field/) で付けます。
- 絞り込み・複数選択・グループ分けは未対応です。それは [Combobox](../combobox/)（`multiple`・`group`）でできます。

## キーボード操作

ネイティブの `<select>` に従います（↑ ↓ で選ぶ、文字でその文字から始まる選択肢へ、など。細かな動きはブラウザ・OS によって違います）。

## Do / Don't

::dos select

## API

::api SelectProps
