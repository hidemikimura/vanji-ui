---
title: Input
category: 入力
order: 3
description: 1 行のテキスト入力
---

`Input` は 1 行のテキスト入力です（ネイティブの `<input>`）。`value` に書き込めるシグナルを渡すと、入力に合わせて書き換わります。ラベル・補足・誤りの文言は [Field](../field/) で付けます。

## 使い方

::example input/basic

::example input/types

::example input/affix

::example input/sizes

::example input/states

## 注意

- `size` は**ネイティブの `size`（文字数の幅）ではなく**、sm / md / lg の高さです。幅は親の幅いっぱいになります。狭くしたいときは、親の要素で幅を決めます。
- `onInput` は入力のたび、`onChange` は値が確定したとき（フォーカスが外れたときなど）に、値を引数にして呼ばれます。
- `type: 'number'` でも、値は文字列です。数として使うときは `Number(value())` などで変換します。
- 枠の色は、入力欄の識別に必要な 3:1 のコントラスト（WCAG 1.4.11）を確保するため、ボタンやカードより濃くしています。
- プレースホルダーは説明の代わりにしないでください。ラベルは必ず付けます（[Field](../field/)、または `label` で `aria-label`）。
- 中の `<input>` が要るとき（フォーカスを移すなど）は、`ref` で受け取ります。

## キーボード操作

ネイティブの `<input>` に従います。`<form>` の中では、Enter でフォームが送信されます（ブラウザの暗黙の送信。IME の変換中を除く）。

## カスタマイズ

`--vj-input-radius`・`--vj-input-ring-focus`・`--vj-input-padding-x` などの CSS 変数で変えられます（[テーマ](../../guide/theming/)）。Textarea・Select・Combobox など、同じ枠を使う部品にも効きます。

::example input/customize

## Do / Don't

::dos input

## API

::api InputProps
