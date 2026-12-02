---
title: Command Palette
category: オーバーレイ
order: 7
description: ページや操作を名前で探して実行する、モーダルの検索窓
---

`CommandPalette` は、管理画面のどこからでも、ページ（「注文の一覧」）や操作（「顧客を登録」）を名前で探して実行する検索窓です。開いている間は、背面を操作できません（モーダル。[Dialog](../dialog/) と同じ仕組み）。

- 開閉は `open` に渡したシグナルで決めます。開くボタンを画面のどこかに置き、`open.set(true)` で開きます。
- コマンドは `commands` に配列で渡します（`value`・`label`・`group`・`keywords`（読み・別名）・`icon`・`shortcut`（表示だけ）・`href`・`disabled`・`onSelect`）。
- 絞り込みは、全角・半角、大文字・小文字、ひらがな・カタカナ、空白を区別しません。`label` か `keywords` の語に含まれていれば一致し、名前の先頭に一致するものが先に並びます。
- ↑↓ で選び、Enter で実行、Esc で閉じます。フォーカスは入力欄のままです。開くたびに、検索語は空に戻ります。
- 選ぶと、コマンドの `onSelect` とパレットの `onSelect(value, command)` が呼ばれて閉じます。パレットの `onSelect` で `false` を返すと閉じません（移動もしません）。
- `href` があれば、閉じたあとそのページへ移動します。既定は `location.assign` で、[Router](../router/) を使うときは `navigate: href => router.navigate(href)` を渡します。
- `group` の見出しは、同じ `group` が続くところの先頭に出ます。同じ `group` は配列の中で続けて並べます。

## 使い方

::example command-palette/basic

## ショートカットで開く

`hotkey: 'mod+k'` を渡すと、Ctrl+K（macOS は ⌘K）で開閉します。`mod` は macOS で ⌘、ほかで Ctrl です（`ctrl`・`meta`・`alt`・`shift` も書けます）。**既定では付きません**（ブラウザや支援技術のキーとぶつからないよう、使う側が決めます）。ページのどこにフォーカスがあっても反応します。ただし、ほかの入力欄（`input`・`textarea`・`select`・`contenteditable`）で打っている間は反応しません（パレットの入力欄では閉じます）。

## サーバーで探す

`load(query, signal)` を渡すと、入力が止まってから（`loadDelay`、既定 250 ミリ秒）呼ばれ、返した配列（か Promise）を候補にします。`commands` での絞り込みは行いません。次の入力が来ると、前の問い合わせの `signal` が abort されます。`loadMinLength` より短い入力では呼ばず、候補を空にして「n 文字以上入力してください」と出します（「一致なし」とは出しません）。読み込み中・失敗・一致なしは、一覧の中に文言で出ます。

::example command-palette/load

## キーボード操作

| キー | 動作 |
| --- | --- |
| `hotkey`（例: Ctrl+K / ⌘K） | 開閉 |
| ↓ / ↑ | 次 / 前の候補へ（無効な候補は飛ばす。端は循環。最初に選ばれるのも、無効でない最初の候補） |
| Enter | 選んでいる候補を実行（IME の変換中は無効） |
| Esc | 閉じる |

## Do / Don't

::dos command-palette

## API

::api CommandPaletteProps

### Command

::api Command
