---
title: Progress
category: 表示
order: 7
description: 処理の進み具合を、横の棒で示す
---

`Progress` は、ファイルの取り込み・一括の処理・設定の完了の度合いなど、処理の進み具合を示します。

- `value`（0〜`max`。`max` の既定は 100）の割合だけ、棒を満たします。範囲の外の値は 0〜`max` に丸めます。
- `value` を渡さない（`undefined`）と、終わりの分からない処理（不確定）になり、棒が動き続けます。「視差効果を減らす」設定では動きません。
- `label` は棒の上に出し、読み上げの名前にもなります。`showValue: true` で割合（%）も出します。
- 数秒で終わる処理には [Spinner](../spinner/)（ボタンなら [Button](../button/) の `loading`）を使います。

## 使い方

::example progress/basic

::example progress/update

## 注意

- `value` にシグナルを渡すと、棒だけが書き換わります。終わりが分からない間は `undefined` を入れ、分かるようになったら数を入れます。
- **`label` を渡します。** 読み上げの名前は `label` から作ります。渡さないと「進み具合」（辞書の `progress.label`）とだけ読み上げられ、何の進み具合かは伝わりません。
- `max`・`size` は固定値です。

## カスタマイズ

棒の色 `--vj-progress-fill`、溝の色 `--vj-progress-track` で変えられます（[テーマ](../../guide/theming/)）。

## Do / Don't

::dos progress

## API

::api ProgressProps
