# Textarea

`Textarea` は複数行のテキスト入力です（ネイティブの `<textarea>`）。Enter は改行で、フォームは送信されません。`value` に書き込めるシグナルを渡すと双方向です。ラベル・補足・誤りの文言は [Field](./field.md) で付けます。

```ts
import { Textarea } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。

## よくある誤り

### 値を、中身（第 2 引数）で渡す

値の渡し方と、コールバックの引数は [Input](./input.md) と同じです。

誤り（型エラーになる）:

```ts
Textarea({}, '本文');
```

正しい:

```ts
const memo = signal('本文');
Textarea({ value: memo });
```

## 例

### 文字数の上限と残り

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Field, Stack, Textarea } from '@hidemikimura/vanji-ui';

const MAX = 200;

export default () => {
  const note = signal('');
  return Stack({ gap: 2 }, [
    Field({ label: '備考', hint: `配送業者に伝える内容（${MAX} 文字まで）` }, f => Textarea({ ...f, value: note, rows: 4, maxlength: MAX })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">残り ${MAX - note().length} 文字</p>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Textarea(props: TextareaProps = {}): Renderable // 複数行の入力欄。
```

### TextareaProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `value` | `MaybeReactive<string>` | 双方向 | 値。書き込めるシグナルを渡すと双方向。 |
| `placeholder` | `MaybeReactive<string \| undefined>` | 追従 | 空のときに薄く出す文言。 |
| `readonly` | `MaybeReactive<boolean>` | 追従 | 読み取り専用（選択・コピーはでき、フォームでも送られる）。 |
| `rows` | `number` | 作成時 | 最初の行数（既定 3）。 |
| `autosize` | `boolean` | 作成時 | 内容に合わせて高さを変える。 |
| `minlength` | `number` | 作成時 | 最小の文字数。 |
| `maxlength` | `number` | 作成時 | 最大の文字数（それ以上は入力できない）。 |
| `onInput` | `(value: string, event: Event) => void` | コールバック | 入力のたび。 |
| `onChange` | `(value: string, event: Event) => void` | コールバック | 値が確定したとき（フォーカスが外れたとき）。 |
| `ref` | `(el: HTMLTextAreaElement) => void` | 関数 | 中の <textarea> を受け取る。 |

入力部品に共通の props（llms.txt）: `disabled`・`label`・`name`・`size`・`id`・`required`・`invalid`・`describedBy`・`class`

## 注意

- `rows` は最初の行数です（既定 3）。`autosize` でなければ、利用者が縦に大きさを変えられます。
- `autosize` は CSS の `field-sizing: content` を使います。対応していないブラウザでは、`rows` の高さのままです。
- `maxlength` を付けると、それ以上は入力できません。残りの文字数は、上の例のように `value()` から計算して見せます。
- 見た目の CSS 変数は [Input](./input.md) と同じです（`--vj-input-*`）。

## キーボード操作

ネイティブの `<textarea>` に従います。Enter は改行、Tab は次の要素へ移ります。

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

- `vj-textarea`: `Textarea` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 複数行の文章（メモ・説明）の入力に使い、[Field](./field.md) で名前を付ける。
- 書く量に合わせて高さを変えるなら `autosize`、最初の高さは `rows`。
- 上限があるときは `maxlength` を付け、残りの文字数を見せる。

**しない**

- Enter で送信されると考える（Enter は改行）。
- 1 行で足りる入力に使う。それは [Input](./input.md)。
- コードやテンプレートの編集に使う。それは [Code Editor](./code-editor.md)。
