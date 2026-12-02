---
title: Banner
category: 表示
order: 6
description: 画面のいちばん上に、幅いっぱいで出す知らせ（保守・期限・障害）
---

`Banner` は、保守の予定・契約の期限切れ・障害など、アプリ全体に関わる知らせを、画面のいちばん上に、幅いっぱいで出します。ページの一部への知らせは [Alert](../alert/)、操作の結果は [Toast](../toast/) を使います。

- `variant`: `info`（お知らせ）・`warning`・`danger`。ページの中のアラートと見分けられるよう、塗りつぶした色です。
- `danger` / `warning` は、出たときにすぐ読み上げられます（`role="alert"`）。`info` は控えめです（`role="status"`）。
- [App Shell](../app-shell/) では `banner` に渡します。ヘッダーの上に出て、スクロールすると流れて消えます（ヘッダーは上に残ります）。
- 中身の中の `<a>` は、文字の色を引き継いで下線が付きます。ボタンは `actions` に渡します。

## 使い方

::example banner/variants

::example banner/app-shell

## 注意

- `dismissible: true` で閉じるボタンが出ます。押すと `onDismiss` が呼ばれ、`false` を返さなければ隠れます。
- 出しているかは `open`（既定 `true`）で決めます。書き込めるシグナルを渡すと、閉じるボタンで `false` が書かれ、`true` に戻すと、また出ます。閉じたことを、次に開いたときも覚えておくのはアプリの役目です（`onDismiss` で保存し、次からは置かない）。
- 種類の名前（「警告」など）を、見えない文字で補います。
- `icon` で既定のアイコンを差し替えられます（飾りとして、読み上げません）。

## カスタマイズ

`--vj-banner-bg`・`--vj-banner-text` で変えられます（[テーマ](../../guide/theming/)）。

## Do / Don't

::dos banner

## API

::api BannerProps
