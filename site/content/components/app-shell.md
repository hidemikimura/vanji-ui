---
title: App Shell
category: 枠組み
order: 1
description: 管理画面の枠組み（上部のヘッダー・左のサイドバー・本文）
---

`AppShell` は、管理画面の枠組みです。広い画面（48rem 以上）ではサイドバーを常に出し、狭い画面ではヘッダーのボタンで**モーダルのドロワー**として開きます（Esc・背景のクリック・サイドバーのリンクのクリックで閉じる）。ヘッダーは上に固定され、キーボードの利用者のために「本文へ移動」のリンクが最初にあります。

`sidebarCollapsible` を付けると、広い画面で、サイドバーを**アイコンだけの細い表示**に切り替えられます。細い表示でも、マウスを重ねる・キーボードで入ると、項目名つきで広がります。

## 使い方

画面全体を使うので、見本は別のページで動かしています（幅を変えて確かめられます）。

::example app-shell/basic

## 注意

- サイドバーの中身を関数で渡すと、細い表示かどうか（`compact`）を受け取れます。[Sidebar Nav](../sidebar-nav/) の `compact` に渡します。
- 細い表示の状態は `sidebarCollapsed` に渡したシグナルに入ります。覚えておくなら `onSidebarToggle` で保存します。
- サイドバーだけを濃い色にするときは、`sidebarScheme: 'dark'` を渡します。背景の色は `--vj-app-shell-sidebar-bg` で変えられます。中身だけを `data-vj-scheme` で囲むと、狭い画面の閉じるボタンが見えにくくなります。
- 本文の背景は `--vj-app-shell-main-bg` で変えられます。指定しないときは透明で、外枠の色（`--vj-color-surface-muted`）が見えます。
- 1 つのページに 1 つだけ置きます（本文の `<main>` と「本文へ移動」を持つため）。

## Do / Don't

::dos app-shell

## API

::api AppShellProps
