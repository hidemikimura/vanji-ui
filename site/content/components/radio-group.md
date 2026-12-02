---
title: Radio Group
category: 入力
order: 8
description: ラジオボタンのまとまり（選択肢から 1 つ選ぶ）
---

`RadioGroup` は、選択肢から 1 つを選ぶラジオボタンのまとまりです（`role="radiogroup"` とネイティブの `<input type="radio">`）。選択肢は `options` に `{ value, label, description?, disabled? }` の配列で渡し、選んだ値は `value` に渡したシグナルに入ります。

## 使い方

::example radio-group/basic

::example radio-group/horizontal

まとまりには名前が必要です。[Field](../field/) で包むと、Field のラベルが `aria-labelledby` で付きます。Field を使わないときは `label`（`aria-label`）を渡します。

## 区切った見た目（segmented）

`appearance: 'segmented'` で、ボタンを横につなげた見た目（セグメンテッドコントロール）になります。表示の切り替え（一覧・カード）や、集計の単位（日・週・月）など、2〜5 個ほどの短い選択肢から 1 つを選ぶときに使います。キーボード操作・値・フォームへの参加は、ふつうのラジオと同じです。選ばれたものは、面・枠・影・太字で示します（色だけに頼りません）。`description` は表示されません。

::example radio-group/segmented

## 注意

- `name` を渡さなければ、ページの中で一意な名前が付きます。フォームで送るときは `name` を渡します。
- `value` が `undefined`（または、どの選択肢とも違う値）なら、何も選ばれていない状態から始まります。
- `required` は、ラジオボタンの `required` と、まとまりの `aria-required` になります。

## キーボード操作

ネイティブのラジオボタンに従います。

| キー | 動作 |
| --- | --- |
| Tab | まとまりに入る（選択中のラジオ、なければ最初のラジオ）。もう一度でまとまりを出る |
| ↓ / → | 次の有効なラジオへ移動して選択（末尾は先頭へ循環） |
| ↑ / ← | 前の有効なラジオへ移動して選択 |
| Space | フォーカス中のラジオを選択 |

## Do / Don't

::dos radio-group

## API

::api RadioGroupProps
