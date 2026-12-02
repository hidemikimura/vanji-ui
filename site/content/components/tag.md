---
title: Tag
category: 表示
order: 4
description: もの・条件に付ける、外せる名札。並べる TagGroup も
---

`Tag` は、絞り込みの条件・付けたラベル・選んだ宛先など、利用者が付けたり外したりするものを、小さな名札で示します。`TagGroup` は、タグを折り返して並べます。状態（公開中・期限切れ）を示すなら [Badge](../badge/) を使います。

- `removable: true` で×のボタンが出ます。名前は「（ラベル） を外す」です。×にフォーカスがある間は、Delete・Backspace でも外せます。
- ×を押すと `onRemove(value)` が呼ばれます（`value` を渡していなければ、ラベルの文字）。**タグは自分では消えません。** 一覧のシグナルから取り除くと消えます。サーバーが断ったときは、取り除かずに残します。
- 外したあとのフォーカスは、次のタグの×、なければ前のタグの×、どちらもなければ `TagGroup` に移ります。

## 使い方

::example tag/basic

::example tag/filters

## 注意

- 一覧から並べるときは、`each` で並べます（上の例）。`() => list().map(…)` のように並べると、1 つ外すたびに全部のタグが作り直され、外したあとのフォーカスの行き先がなくなります。
- フォーカスが移るのは、`onRemove` の中で、すぐに一覧から取り除いたときだけです（取り除いたあと、タグがページから外れていれば移します）。サーバーの応答を待ってから取り除くときは、フォーカスは移りません。
- `TagGroup` に `label` を渡すと、まとまり（`role="group"`）として名前が付きます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Tab | ×のボタンへ移動 |
| Enter / Space | 外す |
| Delete / Backspace | 外す（×にフォーカスがあるとき） |

## カスタマイズ

`--vj-tag-bg`・`--vj-tag-text`・`--vj-tag-border`・`--vj-tag-radius`、並べる間隔の `--vj-tag-group-gap` で変えられます（[テーマ](../../guide/theming/)）。

## Do / Don't

::dos tag

## API

::api TagProps

::api TagGroupProps
