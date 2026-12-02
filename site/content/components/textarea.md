---
title: Textarea
category: 入力
order: 4
description: 複数行のテキスト入力
---

`Textarea` は複数行のテキスト入力です（ネイティブの `<textarea>`）。Enter は改行で、フォームは送信されません。`value` に書き込めるシグナルを渡すと双方向です。ラベル・補足・誤りの文言は [Field](../field/) で付けます。

## 使い方

::example textarea/basic

::example textarea/autosize

::example textarea/states

## 注意

- `rows` は最初の行数です（既定 3）。`autosize` でなければ、利用者が縦に大きさを変えられます。
- `autosize` は CSS の `field-sizing: content` を使います。対応していないブラウザでは、`rows` の高さのままです。
- `maxlength` を付けると、それ以上は入力できません。残りの文字数は、上の例のように `value()` から計算して見せます。
- 見た目の CSS 変数は [Input](../input/) と同じです（`--vj-input-*`）。

## キーボード操作

ネイティブの `<textarea>` に従います。Enter は改行、Tab は次の要素へ移ります。

## Do / Don't

::dos textarea

## API

::api TextareaProps
