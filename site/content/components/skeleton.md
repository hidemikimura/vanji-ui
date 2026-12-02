---
title: Skeleton
category: 表示
order: 9
description: 読み込み中に、あとから出る内容と同じ形の仮の面を出す
---

`Skeleton` は、読み込み中に、あとから出る内容と同じ形の面を出し、内容が出たときに画面がずれないようにします。

- `variant`: `text`（文字の行。既定。`lines` で行の数、2 行以上なら最後の行は短い）・`rect`（四角。既定の高さ 4rem）・`circle`（丸。既定 2.5rem）。
- 大きさは `width`・`height`（`'10rem'` などの CSS の長さ）で変えます。`text` では `height` が 1 行の高さです。
- **読み上げには出ません**（飾り）。読み込み中であることは、包む要素に `aria-busy="true"` を付け、[Spinner](../spinner/) などで伝えます。
- 「視差効果を減らす」設定では点滅しません。

## 使い方

::example skeleton/basic

::example skeleton/shapes

## 注意

- props はすべて固定値です。読み込みが終わったら、`Skeleton` ごと本当の内容に差し替えます（上の例は getter の中身で切り替えています）。
- `lines` は 1〜20 に丸めます。

## Do / Don't

::dos skeleton

## API

::api SkeletonProps
