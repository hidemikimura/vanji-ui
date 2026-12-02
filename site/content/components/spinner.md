---
title: Spinner
category: 表示
order: 8
description: 読み込み中を示すスピナー
---

`Spinner` は、読み込み中を示す回転するアイコンです。

## 使い方

::example spinner/basic

::example spinner/inline

## 注意

- 既定では `role="status"` で、「読み込み中」を読み上げます。文言は `label` で変えられ、辞書（`common.loading`）でも変えられます。
- **すぐ隣に「保存しています…」などの文字があるときは `decorative: true` にします**（読み上げから外れ、二重に読まれません）。読み込み中の領域をまとめて伝えるときは、領域の側に `role="status"` を付けます（上の 2 つ目の例）。
- 色は周りの文字色に従います（`variant: 'current'`）。`variant: 'primary'` で主色です。背景とのコントラストは、使う側で 3:1 以上を確かめます。
- 大きさは `size`（`sm` 16px・`md` 20px・`lg` 24px）です。
- 「視差効果を減らす」設定では回転しません。
- ボタンの処理中は、スピナーを自分で置かず、[Button](../button/) の `loading` を使います。

## Do / Don't

::dos spinner

## API

::api SpinnerProps
