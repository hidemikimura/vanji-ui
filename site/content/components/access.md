---
title: Access（権限に応じた表示）
category: 業務機能
order: 5
description: 権限や設定の判定結果を、表示・非表示・操作不可・理由にそろえる（createAccess・AccessButton・AccessGate）
---

アプリが決めた判定（できる・見せない・できない理由）を、部品の見た目にそろえます。役割や権限の名前、決め方は、アプリのものをそのまま使います。`@hidemikimura/vanji-ui/access` から読み込みます。

**これは、画面の表示を合わせるためのものです。操作を守る機能ではありません。** ブラウザの中の値は書き換えられます。API は、呼ばれるたびに、サーバーで権限を確かめます。

## 使い方

::example access/basic

## 判定と、見え方

| 判定（`decisions`） | 状態 | ボタン |
| --- | --- | --- |
| `true` | `allowed` | 押せる |
| `{ deny: '理由' }` | `denied` | 押せない。理由を Tooltip と読み上げで伝える |
| `'hide'` | `hidden` | 出さない |
| 取得中・更新中、または別のテナントの判定 | `pending` | 押せない（`hideWhilePending` なら出さない）。「権限を確認しています」 |
| 判定がない・取得に失敗した | `unknown` | 押せない。「権限を確認できませんでした」 |

**はっきり `true` と判定されたときだけ、操作できます。** 知らない形の値や、書き忘れた操作は、押せないままです。

隠すか、押せなくするかは、次で決めます。

- 利用者が、頼めば・契約すれば使えるもの → `{ deny: '理由' }`（何をすればよいかを書く）
- あることも知らせる必要がないもの → `'hide'`

## テナントの切り替えと、更新

判定には、どのテナントのものか（`scope`）を入れます。`createAccess` の `scope()` と違うあいだは、取得中とみなします。前のテナントの「できる」が、一瞬でも残ることはありません。

更新中（`loading()` が true）も、操作を止めます。判定がそろって変わらなければ、ボタンは作り直されず、フォーカスも残ります。

## 理由の伝え方

- `AccessButton` は、押せないときも**フォーカスできます**（`aria-disabled`）。キーボードで移ると Tooltip が出て、読み上げでは説明として読まれます。
- `AccessGate` は、入力欄や表など、ボタン以外のものに使います。理由は、すぐ下に文字で出ます。中の部品には `disabled` と `describedBy` を渡します。
- 理由には、内部の役割の名前や、見えてはいけない情報を書きません。

## サーバーの責任

- 判定を返す API と、操作を行う API の両方で、同じ規則を使います。操作の API は、画面の判定を受け取らず、毎回調べます。
- 権限がなければ 403 を返します。画面を開いている間に権限が変わることがあるので、画面は 403 も受け取れるようにし、判定を取り直します。

## Do / Don't

::dos access

## API

::api AccessOptions

### 判定

::api AccessData

### Access

::api Access

::api AccessGateState

### AccessButton

::api AccessButtonProps

### AccessGate

::api AccessGateProps

::api AccessGateControl
