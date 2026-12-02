---
title: Tabs
category: 枠組み
order: 5
description: 同じ対象の情報を、観点ごとに切り替えるタブ
---

`Tabs` は、`items` に並べた `{ value, label, panel }` を、タブと中身（パネル）として出します（WAI-ARIA の tabs パターン）。選んでいるタブは `value` で決めます。

## 使い方

::example tabs/basic

::example tabs/manual

::example tabs/vertical

## 注意

- `value` に**書き込めるシグナル**を渡すと双方向です（タブを押すと書き換わります）。読み取り専用の getter を渡したときは、タブはその値に従い、押したタブは `onChange` で受け取って自分で変えます。固定値は最初の値です。省略すると、最初の有効なタブを選びます。
- 選んだタブが変わると `onChange(value)` が呼ばれます。切り替えを URL に残したいときは、ここで [Router](../router/) の `setQuery` を呼びます。
- 既定（`activation: 'auto'`）では、矢印キーで移ると同時に切り替わります。パネルの中身が重いときは `'manual'` にすると、フォーカスだけを動かし、Enter / Space で切り替えます。
- `disabled` のタブは、押しても矢印キーでも選べません。Tab キーで入るタブにもなりません。マウスで押してフォーカスが入ったときも、矢印キー・Home / End で、その位置から有効なタブへ移れます（WAI-ARIA の APG と同じく、無効なタブは `aria-disabled` で読み上げに残します）。
- パネルの中身は、最初に**すべて 1 回だけ**作り、切り替えても残します（隠すだけ）。入力の途中の値も残ります。
- 全体の名前は `label` で付けます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Tab | タブの並びに入る（選んでいるタブ）。もう一度でパネルへ |
| → / ←（縦向きは ↓ / ↑） | 次 / 前のタブへ（無効は飛ばし、端は反対の端へ）。`auto` なら同時に切り替わる |
| Home / End | 最初 / 最後のタブへ |
| Enter / Space | （`manual` のとき）フォーカスのあるタブに切り替える |

## Do / Don't

::dos tabs

## API

::api TabsProps

### TabItem

::api TabItem
