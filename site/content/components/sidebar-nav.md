---
title: Sidebar Nav
category: 枠組み
order: 2
description: サイドバーのナビゲーション（リンクと、折りたためるまとまり）
---

`SidebarNav` は、サイドバーに置くリンクの一覧です。`items` に、リンク（`{ label, href, icon }`）と、折りたためるまとまり（`{ label, icon, items: [...] }`）を並べます。`nav` ランドマークで、名前は `label`（既定は「メインメニュー」）です。

## 使い方

::example sidebar-nav/basic

::example sidebar-nav/compact

## 注意

- 現在のページは `current` に渡したパスと、各項目の `href` を比べて決めます（完全に一致したものが `aria-current="page"` になります）。`current` には `() => location.pathname` やルーターの値を渡します。項目ごとに `current` を渡すと、比べずにその値を使います（`/orders/123` でも「注文」を現在にしたいときなど）。
- 現在のページを含むまとまりは、最初から開きます。まとまりの `open: true` でも、最初から開けます。開閉は見出しのボタンで行います（`aria-expanded`）。
- `compact` を渡すと、アイコンだけの細い表示になります。項目名は読み上げと `title`（マウスを重ねたときの表示）に残ります。アイコンのない項目は、項目名の頭文字が出ます。まとまりの中のリンクも、開閉せずにそのまま並びます（見出しのボタンは `aria-expanded="true"` のままで、押しても閉じません）。
- [App Shell](../app-shell/) のサイドバーに関数を渡すと、細い表示かどうか（`compact`）を受け取れるので、それをそのまま渡します。
- `items` は最初に 1 回だけ読みます（項目の増減はできません）。`current` が変わっても作り直さず、`aria-current` と色だけが変わります（まとまりの開閉もそのまま残ります）。
- 背景は持ちません。サイドバーの背景は [App Shell](../app-shell/) の側で決まります。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Tab / Shift + Tab | リンクとまとまりのボタンを順に移動（矢印キーは使わない） |
| Enter | リンクを開く・まとまりを開閉する |
| Space | まとまりを開閉する |

## カスタマイズ

項目の色は CSS 変数で変えられます（`SidebarNav` か、その外側に指定します。[テーマ](../../guide/theming/)）。

| CSS 変数 | 既定値 | 説明 |
| --- | --- | --- |
| `--vj-sidebar-nav-text` | `--vj-color-text` | 項目の文字色 |
| `--vj-sidebar-nav-icon-color` | `--vj-color-text-muted` | アイコンと開閉の矢印の色 |
| `--vj-sidebar-nav-hover-bg` | `--vj-color-surface-sunken` | マウスを重ねた項目の背景（細い表示の頭文字の背景も同じ） |
| `--vj-sidebar-nav-current-bg` | `--vj-color-surface-accent` | 現在のページの背景 |
| `--vj-sidebar-nav-current-text` | `--vj-color-text-accent` | 現在のページの文字色 |
| `--vj-sidebar-nav-ring-focus` | `--vj-color-ring-focus` | フォーカスの輪郭の色 |

## Do / Don't

::dos sidebar-nav

## API

::api SidebarNavProps

### NavLink

::api NavLink

### NavGroup

::api NavGroup
