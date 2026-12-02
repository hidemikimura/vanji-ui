---
title: Field
category: 入力
order: 2
description: 入力部品に、ラベル・補足・誤りの文言を付ける入れ物
---

`Field` は、入力部品にラベル（`label`）・補足の説明（`hint`）・誤りの文言（`error`）を付けます。第 2 引数は関数で、Field が作った id などを受け取ります。それを部品の props に広げると、ラベル・補足・誤りが部品に結び付きます。

```ts
Field({ label: '氏名', hint: '戸籍上の表記', error: nameError }, f => Input({ ...f, value: name }))
```

`f` の中身は次のとおりです。どの入力部品も、同じ名前の props を受け取ります。

| 名前 | 中身 |
| --- | --- |
| `id` | ラベル（`<label for>`）が指す id |
| `labelledBy` | ラベルの id。RadioGroup のように `<label for>` で結べない部品は、`aria-labelledby` に使う |
| `describedBy` | 補足と誤りの文言のうち、出ているものの id（`aria-describedby`） |
| `invalid` | 誤りの文言があるか（部品が誤りの見た目と `aria-invalid` になる） |
| `required` | Field の `required` |

## 使い方

::example field/basic

::example field/validation

::example field/server-error

::example field/group

## 検証

Field は値を検証しません。誤りの文言はアプリで作り、`error` に渡します。空文字（または `undefined`）なら出ません。

- `computed` や getter を渡すと、入力に合わせて文言が変わります。入力の途中で誤りを出すと煩わしいので、上の例のように、送信を試みるまでは空にしておくのが一般的です。
- サーバーが返した誤りは、シグナルに入れて渡します。入力し直したら（`onInput`）空に戻します。
- 送信のときの流れは [フォーム](../../guide/forms/) を参照してください。

## 注意

- `required` は、ラベルの横の「必須」の印と、部品の `required`（`aria-required`）を付けます。ブラウザの検証の吹き出しを出さないときは、`<form novalidate>` にします。
- `required` は固定値です。状況で切り替えるときは、部品の `required` にシグナルを渡します。
- ラベルのクリックで部品にフォーカスが移るのは、`<label for>` で結べる部品（Input・Textarea・Select・Combobox・Date Input・Color Input）です。RadioGroup・Dual Listbox・Code Editor などには、`aria-labelledby` で名前だけが付きます。Checkbox・Switch は、ラベルのクリックで切り替わります。
- 誤りの文言は、部品の説明（`aria-describedby`）として読み上げられます。

## Do / Don't

::dos field

## API

::api FieldProps
