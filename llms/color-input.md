# Color Input

`ColorInput` は、色の入力です。`#rrggbb` を入力するか、色見本のボタンで開くポップアップで、色相・彩度・明度のスライダー、または候補の色から選びます。値は `value` に渡したシグナルに、小文字の `#rrggbb`（例: `#4f46e5`）で入ります。未選択は `''` です。

```ts
import { ColorInput, DEFAULT_PRESETS } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。

## 例

### 色を選ぶ

```ts
import { html, signal } from '@hidemikimura/vanji';
import { ColorInput, Field, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const color = signal('#4f46e5');
  return Stack({ gap: 3 }, [
    Field({ label: 'ラベルの色', hint: '#4F46E5・4f46e5・#46e のようにも入力できます' }, f => ColorInput({ ...f, value: color })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${color() || '（空）'}</p>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
ColorInput(props: ColorInputProps = {}): Renderable // 色の入力。'#rrggbb' を入力するか、色相・彩度・明度のスライダー、または候補から選ぶ。
DEFAULT_PRESETS: string[]
```

### ColorInputProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `value` | `MaybeReactive<string>` | 双方向 | 値（小文字の '#rrggbb'、alpha で透けた色は '#rrggbbaa'、未選択は ''）。書き込めるシグナルを渡すと双方向。 |
| `alpha` | `boolean` | 作成時 | 透明度も選べるようにする。 |
| `presets` | `readonly string[]` | 作成時 | 候補の色（既定は 12 色）。 |
| `placeholder` | `string` | 作成時 | 空のときの文言（既定 #RRGGBB）。 |
| `onInput` | `(value: string) => void` | コールバック | スライダーを動かすたび・入力のたび。 |
| `onChange` | `(value: string) => void` | コールバック | 確定したとき（入力の確定・スライダーを離す・候補・クリア）。 |

入力部品に共通の props（llms.txt）: `id`・`name`・`size`・`disabled`・`required`・`invalid`・`describedBy`・`labelledBy`・`label`・`class`

## 注意

- 入力は `#4F46E5`・`4f46e5`・`#46e`（3 桁）・全角でも受け付け、確定（Enter・フォーカスが外れたとき）すると `#4f46e5` の形に整えます。読めない入力は、値を変えずに誤りを出し、直すまでフォームを送れません。
- `name` を付けると、フォームでは確定した値（`#rrggbb` / `#rrggbbaa`）を送ります（隠し入力を使います）。確定前の入力中の文字は送りません。
- ネイティブの `<input type="color">` と違い、OS の色選択ではなく、ブラウザによらず同じ見た目です。
- 候補の色は `presets`（色の配列）で差し替えられます。既定の 12 色は `DEFAULT_PRESETS` で読めます。
- `alpha` を付けると、不透明度のスライダーが加わります。値は、透けた色なら `#rrggbbaa`（例: `#4f46e580`）、不透明なら `#rrggbb` です。入力は `#rgba`（4 桁）・`#rrggbbaa`（8 桁）も受け付け、読めないときの誤りも「#RRGGBB または #RRGGBBAA の形で入力してください」になります。色見本は、透けた色が分かるよう、市松模様の上に描きます。
- `onInput(value)` はスライダーを動かすたび、`onChange(value)` は確定したとき（入力の確定・スライダーを離したとき・候補・クリア）に呼ばれます。
- 色見本は色だけを表します。色だけに意味を持たせず、ラベルや文字でも区別できるようにしてください。
- oklch など、ほかの色空間は未対応です。文字色と背景色のコントラストは、この部品では検査しません。

## キーボード操作

| キー（入力欄） | 動作 |
| --- | --- |
| Enter | 入力を確定する |

| キー（ポップアップ） | 動作 |
| --- | --- |
| Tab / Shift + Tab | スライダー、候補の色、クリアの順に移動 |
| ← / → など | スライダーの値を変える（ネイティブの操作） |
| Enter / Space | （候補の色で）その色を選ぶ |
| Esc | 閉じて、色見本のボタンに戻る |

色見本のボタン（Enter / Space）でポップアップを開くと、最初のスライダーにフォーカスが移ります。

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

- `vj-color-input`: `ColorInput` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- ラベルの色・テーマの色など、利用者に自由な色を選ばせる。
- よく使う色は `presets` で候補に出す。
- 透けた色も選ばせるときだけ `alpha` を付ける。

**しない**

- 決まった色の中から選ばせるのに使う。それは [Radio Group](./radio-group.md) や [Select](./select.md)。
- 選ばれた色の上に文字を載せるとき、コントラストを確かめない。
- 値を `#rrggbb` 以外の形（`rgb()`・色の名前）で渡す。
