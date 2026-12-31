---
title: Leave Guard（離脱の確認）
category: 業務機能
order: 4
description: 保存していない変更があるとき、画面の移動・Dialog を閉じる・タブを閉じる・テナントの切り替えの前に確認する（createLeaveGuard・LeaveDialog）
---

`createLeaveGuard` は、保存していない変更を持つものを覚えておき、離れる前に確認します。アプリに 1 つ作り、`LeaveDialog` を 1 つ置きます。`@hidemikimura/vanji-ui/guard` から読み込みます。

## 使い方

::example guard/basic

## つなぎ方

| 離れ方 | つなぎ方 | 確認の画面 |
| --- | --- | --- |
| アプリの中の画面の移動 | `createRouter({ beforeLeave: guard.beforeLeave })` | `LeaveDialog` |
| ブラウザの戻る・進む | 同上 | `LeaveDialog`（止められないことがある。下の表） |
| Dialog・Drawer を閉じる | `onCloseRequest: () => leave.tryClose(close)` | `LeaveDialog` |
| テナントの切り替え・詳細の入れ替え | `if (!(await guard.confirm())) return;` | `LeaveDialog` |
| タブを閉じる・再読み込み・ほかのサイトへ | 何もしなくてよい | **ブラウザの決まった画面** |

`register` には、[Form](../form/) の `createForm` の戻り値か、`{ dirty, save, discard }` を持つものを渡します。部品の関数の中で呼ぶと、部品が消えたときに外れます。

## 確認の答え

| 答え | 動き |
| --- | --- |
| 編集を続ける（Esc も） | 何も変えずに、元の場所に残る |
| 保存せずに移動 | `discard` を呼んで、移動する |
| 保存して移動 | `save` を呼び、できたら移動する。**できなければ移動せず**、画面に残って誤りを出す。`save` のないものが混ざっていれば出ない |

- 変更のあるフォームがいくつもあれば、名前（`name`）を並べて、1 回で確認します。`leave.tryClose` と `leave.confirm` は、そのフォームの分だけを確認します。
- 確認中に別の移動が起きたら、新しい方だけが残ります（前の移動は取りやめ）。「保存して移動」の実行中は、新しい移動を取りやめます。
- 保存した後・破棄した後は、確認を出しません。

## ブラウザの制限

| 場面 | できること・できないこと |
| --- | --- |
| タブを閉じる・再読み込み・ほかのサイトへ | ブラウザの確認（`beforeunload`）だけです。**文言は変えられず**、「保存して移動」も出せません。利用者がページを一度も操作していないと、出ないことがあります |
| スマートフォン | アプリの切り替えや、アプリを終わらせたときには、`beforeunload` が届かないことがあります。大事な入力は、[下書き](../draft/) も使います |
| 戻る・進む | Navigation API で取り消します。**取り消せない移動があります**（利用者の操作がないまま続けて戻る、ブラウザが許さないときなど）。そのときは、確認なしで移動します |
| Navigation API のないブラウザ | アプリの中の移動もふつうのページ遷移になり、ブラウザの確認だけになります |
| ハッシュだけの変更・`router.setQuery` | 画面を離れないので、確認しません |

`beforeunload` は、変更があるあいだだけ付けます。付けたままにすると、ブラウザの「戻る」の高速な復元が効かなくなるためです。

`LeaveDialog` を置き忘れたときは、ブラウザの `confirm` で確認します。確認なしに変更を失うことはありません。

## Do / Don't

::dos guard

## API

::api LeaveGuard

### 登録するもの

::api LeaveSource

### register の戻り値

::api LeaveHandle

### LeaveDialog

::api LeaveDialogProps
