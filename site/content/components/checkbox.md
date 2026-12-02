---
title: Checkbox
category: 入力
order: 7
description: チェックボックス
---

`Checkbox` はチェックボックスです（ネイティブの `<input type="checkbox">`）。ラベルは第 2 引数に書きます。ラベルのクリックでも切り替わります。`checked` に書き込めるシグナルを渡すと双方向です。

## 使い方

::example checkbox/basic

::example checkbox/indeterminate

::example checkbox/invalid

## 注意

- `checked` に読み取り専用の getter を渡すと、表示はその値に従い、操作の結果は `onChange(checked)` で受け取ります（上の「すべて選ぶ」の例）。
- フォームでは、チェックしているときだけ `name` と `value`（既定 `on`）が送られます。
- `indeterminate` は表示だけです。値（`checked`）とは別に、アプリで計算して渡します。
- ラベルの文字を置かないときは、`label`（`aria-label`）で名前を付けます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Space | チェックの切り替え |

## Do / Don't

::dos checkbox

## API

::api CheckboxProps
