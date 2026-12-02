---
title: Stepper
category: 枠組み
order: 7
description: 段階を踏む入力の、今の位置と進み具合
---

`Stepper` は、段階を踏む入力（予約の登録の「店舗 → プラン → 日時 → 確認」など）の、今の位置と進み具合を見せます。`steps` に `{ value, label, description }` を並べ、`value` に今の段階の `value` を渡します。

## 使い方

::example stepper/basic

それより前の段階は「済」（チェック）、今の段階は「現在」、後ろは「未」です。`value` がどの段階とも合わないときは、すべて「未」です。補足（選んだ値の要約など）は `description` に書きます。

**部品は `value` を変えません。** 前へ・次へのボタンや入力の検証はアプリが行い、`value` に渡したシグナルを変えます。

## 縦・エラー

::example stepper/vertical

- `orientation: 'vertical'` で縦に並びます。**横の並びも、部品の幅が 32rem より狭いと縦になります。**
- `size: 'sm'` で小さくできます。
- その段階に誤りがあるときは、`error: true` を付けます（警告のアイコンと危険色。読み上げにも「エラーあり」と伝わります）。

## 済の段階を選ぶ（navigable）

::example stepper/navigable

`navigable: true` を付けると、**済の段階**を押して選べるようになり、`onChange(value)` が呼ばれます。ここでも部品は `value` を変えません。アプリが（必要なら、離れてよいかを確かめて）`value` を変えます。現在・未の段階と、`disabled` を付けた段階は、選べません。エラーのある済の段階は、直しに戻れるように、選べます。

## アクセシビリティ

- 全体は `nav`（`label` で名前を付ける。既定は「進行状況」）の中の順序付きリストです。各段階は「3/4 日時：現在」のように、番号・総数・名前・状態を読み上げ、今の段階は `aria-current="step"` です。
- 色だけで状態を伝えません。済はチェック、エラーは警告のアイコンです。
- 押せる段階は本物の `<button>` で、Tab で移動し、Enter / Space で選べます。

## カスタマイズ

済・現在・未の色は、CSS 変数 `--vj-stepper-complete-color`・`--vj-stepper-current-color`・`--vj-stepper-upcoming-color` で変えられます（済の色は、済の段階のあとのつなぎ線にも使います。[テーマ](../../guide/theming/)）。

## Do / Don't

::dos stepper

## API

::api StepperProps

### StepItem

::api StepItem
