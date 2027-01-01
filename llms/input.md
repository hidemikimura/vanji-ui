# Input

`Input` は 1 行のテキスト入力です（ネイティブの `<input>`）。`value` に書き込めるシグナルを渡すと、入力に合わせて書き換わります。ラベル・補足・誤りの文言は [Field](./field.md) で付けます。

```ts
import { Input } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。`placeholder` は名前の代わりになりません。

## よくある誤り

### 値を、呼んでから渡す

`name()` は固定値です。打った文字は画面に出ますが、`name` は変わらず、保存で消えます。

誤り（型は通るが、動きが違う）:

```ts
const name = signal('');
Input({ value: name() });
```

正しい:

```ts
const name = signal('');
Input({ value: name });
```

### getter だけを渡す

オブジェクトの 1 項目のような読み取り専用の値は、コールバックで書き戻します。

誤り（型は通るが、動きが違う）:

```ts
const form = signal({ name: '', email: '' });
Input({ value: () => form().name });
```

正しい:

```ts
const form = signal({ name: '', email: '' });
Input({ value: () => form().name, onInput: name => form.update(f => ({ ...f, name })) });
```

### コールバックの引数を、イベントとして扱う

第 1 引数は値（文字列）、第 2 引数がイベントです。`onInput` は入力のたび、`onChange` は確定したとき（フォーカスが外れたとき）です。React の `onChange` に当たるのは `onInput` です。

誤り（型エラーになる）:

```ts
const name = signal('');
Input({ value: () => name(), onChange: e => name.set(e.target.value) });
```

正しい:

```ts
const name = signal('');
Input({ value: () => name(), onInput: value => name.set(value) });
```

### 数を渡す

`type: 'number'` でも、値は文字列です。

誤り（型エラーになる）:

```ts
const amount = signal(0);
Input({ type: 'number', value: amount });
```

正しい:

```ts
const amount = signal('0');
const total = computed(() => Number(amount()) * 1.1);
Input({ type: 'number', value: amount });
```

## 例

### 値をシグナルで持つ

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Field, Input, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const company = signal('');
  return Stack({ gap: 3 }, [
    Field({ label: '会社名' }, f => Input({ ...f, value: company, placeholder: '株式会社サンプル', autocomplete: 'organization' })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${company() || '（空）'}</p>`,
  ]);
};
```

### 種類（type）と自動入力（autocomplete）

```ts
import { Field, Grid, Input } from '@hidemikimura/vanji-ui';

export default () =>
  Grid({ minColumnWidth: '14rem', gap: 4 }, [
    Field({ label: 'メールアドレス' }, f => Input({ ...f, type: 'email', autocomplete: 'email' })),
    Field({ label: 'パスワード' }, f => Input({ ...f, type: 'password', autocomplete: 'new-password', minlength: 8 })),
    Field({ label: '電話番号' }, f => Input({ ...f, type: 'tel', autocomplete: 'tel', placeholder: '03-1234-5678' })),
    Field({ label: 'Web サイト' }, f => Input({ ...f, type: 'url', placeholder: 'https://' })),
    Field({ label: '在庫数' }, f => Input({ ...f, type: 'number', min: 0, step: 1, value: '120' })),
    Field({ label: '郵便番号' }, f => Input({ ...f, autocomplete: 'postal-code', inputmode: 'numeric', pattern: '\\d{3}-?\\d{4}', placeholder: '100-0001' })),
  ]);
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Input(props: InputProps = {}): Renderable // 1 行の入力欄。`Input({ value: name, placeholder: '山田 太郎' })`
```

### InputProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `value` | `MaybeReactive<string>` | 双方向 | 値。書き込めるシグナルを渡すと、入力に合わせて書き換わる（双方向）。 |
| `type` | `'text' \| 'email' \| 'password' \| 'search' \| 'tel' \| 'url' \| 'number' \| 'date' \| 'time' \| 'datetime-local' \| 'month'` | 作成時 | 入力の種類（既定 text）。日付は DateInput を使う。 |
| `placeholder` | `MaybeReactive<string \| undefined>` | 追従 | 空のときに薄く出す文言。ラベルの代わりにはしない。 |
| `readonly` | `MaybeReactive<boolean>` | 追従 | 読み取り専用（選択・コピーはでき、フォームでも送られる）。 |
| `min` | `string \| number` | 作成時 | 最小値（ネイティブの min）。 |
| `max` | `string \| number` | 作成時 | 最大値（ネイティブの max）。 |
| `step` | `string \| number` | 作成時 | 刻み（ネイティブの step）。 |
| `pattern` | `string` | 作成時 | 値の形の正規表現（ネイティブの pattern）。 |
| `minlength` | `number` | 作成時 | 最小の文字数。 |
| `maxlength` | `number` | 作成時 | 最大の文字数（それ以上は入力できない）。 |
| `autocomplete` | `string` | 作成時 | 自動入力の種類（email・tel・postal-code など）。 |
| `inputmode` | `string` | 作成時 | 出すソフトウェアキーボードの種類（numeric など）。 |
| `prefix` | `Content` | 中身 | 入力欄の前の飾り（単位・アイコンなど）。 |
| `suffix` | `Content` | 中身 | 入力欄の後ろの飾り（単位・アイコンなど）。 |
| `onInput` | `(value: string, event: Event) => void` | コールバック | 入力のたび。 |
| `onChange` | `(value: string, event: Event) => void` | コールバック | 値が確定したとき（フォーカスが外れたときなど。ネイティブの change）。 |
| `onKeydown` | `(event: KeyboardEvent) => void` | コールバック | キーを押したとき。 |
| `ref` | `(el: HTMLInputElement) => void` | 関数 | 中の <input> を受け取る（フォーカスを移すときなど）。 |

入力部品に共通の props（llms.txt）: `disabled`・`label`・`name`・`size`・`id`・`required`・`invalid`・`describedBy`・`class`

## 注意

- `size` は**ネイティブの `size`（文字数の幅）ではなく**、sm / md / lg の高さです。幅は親の幅いっぱいになります。狭くしたいときは、親の要素で幅を決めます。
- `onInput` は入力のたび、`onChange` は値が確定したとき（フォーカスが外れたときなど）に、値を引数にして呼ばれます。
- `type: 'number'` でも、値は文字列です。数として使うときは `Number(value())` などで変換します。
- 枠の色は、入力欄の識別に必要な 3:1 のコントラスト（WCAG 1.4.11）を確保するため、ボタンやカードより濃くしています。
- プレースホルダーは説明の代わりにしないでください。ラベルは必ず付けます（[Field](./field.md)、または `label` で `aria-label`）。
- 中の `<input>` が要るとき（フォーカスを移すなど）は、`ref` で受け取ります。

## キーボード操作

ネイティブの `<input>` に従います。`<form>` の中では、Enter でフォームが送信されます（ブラウザの暗黙の送信。IME の変換中を除く）。

## カスタマイズ

`--vj-input-radius`・`--vj-input-ring-focus`・`--vj-input-padding-x` などの CSS 変数で変えられます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。Textarea・Select・Combobox など、同じ枠を使う部品にも効きます。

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

- `vj-input`: `Input` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 1 行の文字の入力に使い、[Field](./field.md) で名前を付ける。
- 内容に合う `type`（email・tel・url・number・password）と `autocomplete` を付ける。数字だけの欄には `inputmode: 'numeric'`。
- 単位や記号は `prefix` / `suffix` に置く。
- 値は `value` に渡したシグナルで読む。確定してから処理したいときは `onChange`。

**しない**

- 日付の入力に `type: 'date'` を使う（ブラウザで表示が変わる）。それは [Date Input](./date-input.md)。
- 複数行の文章に使う。それは [Textarea](./textarea.md)。
- `placeholder` をラベルの代わりにする。
