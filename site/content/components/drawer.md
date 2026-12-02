---
title: Drawer
category: オーバーレイ
order: 2
description: 画面の端から出るモーダルのパネル（ドロワー・サイドパネル・ボトムシート）
---

`Drawer` は、画面の端から出るモーダルのパネルです（ドロワー、サイドパネル、ボトムシート）。[Dialog](../dialog/) と同じ仕組みで、ネイティブの `<dialog>` の `showModal()` を使います。開いている間は背後を操作できず、閉じるとフォーカスは開いたボタンへ戻ります。

## 使い方

::example drawer/basic

::example drawer/form

::example drawer/placements

## Dialog との使い分け

| 状況 | 使うもの |
| --- | --- |
| 確認、短い入力、警告など、画面の真ん中で注意を引きたい | [Dialog](../dialog/) |
| 詳細の表示、絞り込み、編集フォームなど、一覧を残したまま | Drawer（`placement: 'end'`） |
| 画面の下から選ぶ（共有、操作の一覧） | Drawer（`placement: 'bottom'`） |
| 狭い画面のナビゲーション | [App Shell](../app-shell/) が出すドロワー |

## 注意

- **props は Dialog と同じです**（`placement` を足しただけ）。`open` のシグナル、`heading`（または `label`）、`footer`、`staticBackdrop`、`hideCloseButton`、`data-dialog-close`、`onCloseRequest`（`false` を返すと閉じない）、`onClose`（理由）、IME の変換中の Esc、閉じたときのフォーカスの戻り先は、[Dialog](../dialog/) と同じです。
- 出る位置は `placement`（`'end'` = 右・既定、`'start'` = 左、`'top'`、`'bottom'`）。幅は `size`（`sm` 20rem / `md` 28rem / `lg` 40rem。画面より狭いときは画面に収まる）。`top` / `bottom` は画面の幅いっぱいで、高さは内容に合わせます（最大で画面の 80%）。
- `footer` に置いた操作は、本文をスクロールしても下に残ります。
- 開いている間は背面が操作できません（モーダル）。背面を操作しながら見せる非モーダルのパネルはありません。
- 角の丸みは `--vj-drawer-radius` で変えられます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Esc | 閉じる（IME の変換中は閉じない） |
| Tab / Shift + Tab | ドロワーの中だけを移動 |

## Do / Don't

::dos drawer

## API

::api DrawerProps
