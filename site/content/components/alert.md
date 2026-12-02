---
title: Alert
category: 表示
order: 5
description: ページの中に出す知らせ
---

`Alert` は、ページの中で、状況を伝え続ける必要があること（入力の誤りの要約・期限が近い・権限がない）を知らせます。アプリ全体に関わる知らせは [Banner](../banner/)、操作の結果（保存しました）は [Toast](../toast/) を使います。

## 使い方

::example alert/variants

::example alert/title-actions

::example alert/dismissible

## 注意

- `danger` / `warning` は `role="alert"`（すぐに読み上げる）、`info` / `success` は `role="status"`（控えめに読み上げる）です。
- 種類の名前（「エラー」など）を、見えない文字で補います。色が見えなくても種類が伝わります。文言は辞書（`alert.info` など）で変えられます。
- `dismissible: true` で閉じるボタンが出ます。押すと `onDismiss` が呼ばれ、`false` を返さなければ隠れます。
- 出しているかは `open`（既定 `true`）で決めます。書き込めるシグナルを渡すと、閉じるボタンで `false` が書かれ、`true` に戻すと、また出ます（上の例）。
- `variant`・`title`・中身は、シグナルや getter でも渡せます。`icon` で既定のアイコンを差し替えられます（飾りとして、読み上げません）。

## カスタマイズ

`--vj-alert-padding`・`--vj-alert-radius` で変えられます（[テーマ](../../guide/theming/)）。

## Do / Don't

::dos alert

## API

::api AlertProps
