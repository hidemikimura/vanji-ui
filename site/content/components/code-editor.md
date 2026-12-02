---
title: Code Editor
category: 入力
order: 14
description: コード・テンプレートの編集（変数のチップと補完、HTML・JSON の色分け）
---

`CodeEditor` は、メールの文面や HTML・JSON のテンプレートを編集する欄です。`{{customer_name}}` のような**変数**をチップで表示し、`{{` を入力すると変数の候補を出します。値は `value` に渡したシグナルに、`{{customer_name}} 様` のような文字列のまま入ります。中身は [CodeMirror 6](https://codemirror.net/) です。

## 読み込み

CodeMirror を含むので大きく、`@hidemikimura/vanji-ui` には含まれません。**別の入口**から読み込みます。

```ts
import { CodeEditor } from '@hidemikimura/vanji-ui/code-editor';
```

CodeMirror は peer dependency（省略可）なので、使うときはアプリに入れます。

```bash
npm install @codemirror/state @codemirror/view @codemirror/commands @codemirror/language @codemirror/autocomplete @codemirror/lang-json @codemirror/lang-html
```

HTML の色分け（`@codemirror/lang-html`）は、`language: 'html'` のときにだけ、あとから読み込まれます。

## 使い方

::example code-editor/variables

::example code-editor/html

::example code-editor/json

## 変数

- 使える変数は `variables` に `{ name, description? }` の配列で渡します。`name` は文書に書く名前（英数字・`_`・`.`・`-`）、`description` は候補に添える説明です。
- 文書の中の `{{name}}`（区切りの内側の空白も可）を、名前のチップで表示します。チップは 1 文字のように扱われ、カーソルが中に入らず、Backspace 1 回で変数ごと消えます。
- `variables` に無い名前は、赤いチップで表示し、「未定義の変数: 名前」のツールチップを付けます。`variables` を渡さないときは、どの名前も未定義として扱いません。
- `{{` を入力すると候補が出ます。続けて入力すると、名前で絞り込めます。どこでも **Ctrl+Space** で候補を開けます。選ぶと、名前と閉じる記号（`}}`）が入ります。
- 区切りの記号は `variablePrefix` / `variableSuffix` で変えられます（例: `${` と `}`）。
- `variables` にシグナルを渡すと、変わったときにチップ（未定義の印）を描き直します。

## 注意

- `language` は `'text'`（既定）・`'html'`・`'json'` です。色分けだけで、文法は確かめません。字体は等幅です。
- 高さは `rows`（最小の行数、既定 6）で決まり、内容に合わせて伸びます。長い行は折り返します。
- **Tab はインデントに使いません**（キーボードの利用者が、エディタから抜けられるように）。Tab で次の要素へ移ります。
- `onInput(value)` は利用者が編集するたびに呼ばれます。`value` のシグナルを外から変えたときは呼ばれません（エディタの中身はシグナルに合わせて変わります）。`onChange(value)` は、値を変えてフォーカスが外れたときに呼ばれます。
- `readonly` はフォーカス・選択・コピーができ、編集はできません。`disabled` は操作できません。
- `name` を渡すと、値が hidden の入力に入り、フォームといっしょに送られます。
- 編集する領域に、[Field](../field/) のラベル・補足・誤りの文言が結び付きます。ラベルのクリックでは、フォーカスは移りません。

## キーボード操作

| キー | 動作 |
| --- | --- |
| `{{` | 変数の候補を開く |
| Ctrl+Space | 変数の候補を開く（どこでも） |
| ↑ / ↓ | （候補が開いているとき）候補を選ぶ |
| Enter | （候補が開いているとき）変数を入れる。それ以外は改行 |
| Esc | 候補を閉じる |
| Tab / Shift+Tab | 次・前の要素へ移る |
| Ctrl+Z / Ctrl+Shift+Z（macOS は ⌘） | 元に戻す・やり直す |

## Do / Don't

::dos code-editor

## API

::api CodeEditorProps
