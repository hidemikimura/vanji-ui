---
title: Page Header
category: 枠組み
order: 3
description: ページの見出し領域（パンくず・見出し・説明・操作）
---

`PageHeader` は、ページの先頭に置く見出し領域です。パンくず（`breadcrumb`）、見出し（`heading`）、説明（`description`）、右側の操作（`actions`）を並べます。第 2 引数に渡した中身は、見出しの下に出ます。

## 使い方

::example page-header/basic

::example page-header/content

## 注意

- 見出しのレベルは `level` で決めます（既定は 1）。ページ全体の見出しの階層に合わせてください。見出しは `role="heading"` と `aria-level` で伝わります。
- [Router](../router/) の `RouterView` は、ページが切り替わると、レベル 1 の見出しにフォーカスを移します。ページごとに `PageHeader` を 1 つ置けば、そこが移動先になります。
- `breadcrumb` には [Breadcrumb](../breadcrumb/) を渡します。
- 操作（`actions`）は、狭い画面では見出しの下へ折り返します。
- 見出し・説明・操作は、getter（`() => \`全 ${count()} 件\``）を渡すと、その部分だけが更新されます。

## カスタマイズ

見出しの大きさ・行の高さ・字間・太さは `--vj-page-header-heading-size`・`--vj-page-header-heading-line-height`・`--vj-page-header-heading-letter-spacing`・`--vj-page-header-heading-weight`、説明の大きさ・行の高さは `--vj-page-header-description-size`・`--vj-page-header-description-line-height` で変えられます（[テーマ](../../guide/theming/)）。

狭い画面だけ変えるときは、`@media` の中で同じ変数を上書きします。

```css
:root { --vj-page-header-heading-size: 1.5rem; }
@media (max-width: 767px) {
  :root { --vj-page-header-heading-size: 1.25rem; }
}
```

## Do / Don't

::dos page-header

## API

::api PageHeaderProps
