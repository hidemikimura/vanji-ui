---
title: Button
category: 入力
order: 1
description: 操作の実行・ページの移動に使うボタン
---

`Button` は操作の実行やページの移動に使います。`href` を渡すとリンク（`<a>`）として描かれます。

## 使い方

::example button/variants

::example button/sizes

::example button/states

::example button/icons

::example button/link

## 注意

- `type` の既定は **`button`** です（ネイティブの `<button>` は `submit`）。フォームの誤送信を避けるためです。送信ボタンにするときは `type: 'submit'` を渡します。
- `loading` の間は押せませんが、フォーカスは残ります（読み上げには `aria-busy` と「読み込み中」が伝わります）。
- 押せない理由を伝えたいときは、`focusableWhenDisabled` を付けます。`disabled` の間もフォーカスでき（`aria-disabled`）、[Tooltip](../tooltip/) が出ます。権限で押せないボタンには、[Access](../access/) の `AccessButton` を使います。
- `iconOnly` のときは `label`（`aria-label`）を必ず渡します。アイコンだけでは、何のボタンか伝わりません。
- `disabled` のリンク（`href` あり）は、`href` を外し、`aria-disabled` を付けます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Enter / Space | 実行（リンクとして描いたときは Enter だけ） |
| Tab | フォーカスの移動（`disabled` は飛ばし、`loading` は止まる） |

## カスタマイズ

`--vj-button-radius`・`--vj-button-primary-bg` などの CSS 変数で変えられます（[テーマ](../../guide/theming/)）。

::example button/customize

## Do / Don't

::dos button

## API

::api ButtonProps
