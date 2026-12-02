---
title: Dialog
category: オーバーレイ
order: 1
description: 確認や短い入力のための、モーダルのダイアログ（ネイティブの <dialog>）
---

`Dialog` は、ネイティブの `<dialog>` の `showModal()` を使うモーダルです。開いている間は背後を操作できず、フォーカスはダイアログの中に閉じ込められます。閉じるとフォーカスは開いたボタンへ戻ります。

開閉は `open` に渡したシグナルで決めます。Esc・背景のクリック・閉じるボタン・中の `data-dialog-close` を付けた要素を押すと、`open` に `false` が書かれます。

## 使い方

::example dialog/basic

::example dialog/confirm

::example dialog/guard

## 注意

- `open` には**書き込めるシグナル**を渡します。読み取り専用の getter を渡したときは、閉じる操作で `onCloseRequest` が呼ばれるだけなので、自分で値を変えます。
- `alert: true` は、ユーザーの応答が必須の確認（削除など）に使います。`role="alertdialog"` になり、背景のクリックでは閉じません。
- `onCloseRequest` で `false` を返すと閉じません（保存していない変更があるときなど）。理由は `'escape'`・`'backdrop'`・`'action'` です。
- 見出しを出さないときは `label` で名前を付けます。
- 最初に操作する要素に `autofocus` を付けると、開いたときにそこへフォーカスが移ります。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Esc | 閉じる（IME の変換中は閉じない） |
| Tab / Shift + Tab | ダイアログの中だけを移動 |

## Do / Don't

::dos dialog

## API

::api DialogProps
