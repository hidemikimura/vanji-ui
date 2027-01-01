# Code Editor

`CodeEditor` は、メールの文面や HTML・JSON のテンプレートを編集する欄です。`{{customer_name}}` のような**変数**をチップで表示し、`{{` を入力すると変数の候補を出します。値は `value` に渡したシグナルに、`{{customer_name}} 様` のような文字列のまま入ります。中身は [CodeMirror 6](https://codemirror.net/) です。

```ts
import { CodeEditor } from '@hidemikimura/vanji-ui/code-editor';
```

## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。

## よくある誤り

### 本体の入口から読み込む

`@hidemikimura/vanji-ui/code-editor` から読み込みます。`@codemirror/*` はアプリに入れます。

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
CodeEditor(props: CodeEditorProps = {}): Renderable // コード・テンプレートの編集欄（CodeMirror 6）。`@hidemikimura/vanji-ui/code-editor` から読み込む。
```

### CodeEditorProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `value` | `MaybeReactive<string>` | 双方向 | 値。書き込めるシグナルを渡すと双方向。 |
| `placeholder` | `string` | 作成時 | 空のときに出す文言。 |
| `readonly` | `MaybeReactive<boolean>` | 追従 | 読み取り専用（選択・コピーはできる）。 |
| `language` | `'text' \| 'html' \| 'json'` | 作成時 | 色分けする言語（html は使うときに読み込む）。 |
| `rows` | `number` | 作成時 | 最小の行数（既定 6）。 |
| `lineNumbers` | `boolean` | 作成時 | 行番号を出す。 |
| `variables` | `MaybeReactive<readonly EditorVariable[]>` | 追従 | 使える変数。'{{name}}' をチップで見せ、'{{' か Ctrl+Space で候補を出す。 |
| `variablePrefix` | `string` | 作成時 | 変数の始まりの記号（既定 {{）。 |
| `variableSuffix` | `string` | 作成時 | 変数の終わりの記号（既定 }}）。 |
| `onInput` | `(value: string) => void` | コールバック | 編集のたび（外から value を変えたときは呼ばれない）。 |
| `onChange` | `(value: string) => void` | コールバック | 値を変えて、フォーカスが外れたとき。 |

入力部品に共通の props（llms.txt）: `disabled`・`label`・`name`・`labelledBy`・`id`・`required`・`invalid`・`describedBy`・`class`

### EditorVariable

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `name` | `string` | **必須**  |
| `description` | `string` | 候補に出す説明。 |

### そのほかの型

```ts
type CodeEditorLanguage = 'text' | 'html' | 'json';
```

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
- 編集する領域に、[Field](./field.md) のラベル・補足・誤りの文言が結び付きます。ラベルのクリックでは、フォーカスは移りません。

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

## CSS 変数

- `--vj-input-bg`: 背景（既定 `var(--vj-color-surface)`）
- `--vj-input-fg`: 文字（既定 `var(--vj-color-text)`）
- `--vj-input-placeholder`: プレースホルダー（既定 `var(--vj-color-text-placeholder)`）
- `--vj-input-ring`: 枠（既定 `var(--vj-color-ring-control)`）
- `--vj-input-ring-focus`: 枠（フォーカス）（既定 `var(--vj-color-ring-focus)`）
- `--vj-input-ring-invalid`: 枠（エラー）（既定 `var(--vj-color-ring-invalid)`）
- `--vj-input-radius`: 角丸（既定 `var(--vj-radius-control)`）
- `--vj-input-shadow`: 影（既定 `var(--vj-shadow-sm)`）
- `--vj-input-height`: 高さ（すべての大きさ）（既定 `2.25rem`）
- `--vj-input-padding-x`: 左右の余白（すべての大きさ）（既定 `0.75rem`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-code-editor`: `CodeEditor` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- メールの文面・HTML・JSON のテンプレートなど、変数を含むコードの編集に使う。
- 別の入口（`@hidemikimura/vanji-ui/code-editor`）から、使うページでだけ読み込む。
- 使える変数は `variables` で渡し、候補と説明（`description`）を出す。

**しない**

- ふつうの複数行の文章に使う。それは [Textarea](./textarea.md)（読み込みが軽い）。
- Tab でインデントできることを前提にする（Tab は次の要素へ移る）。
- 送られた `{{name}}` を、サーバーで確かめずに使う。
