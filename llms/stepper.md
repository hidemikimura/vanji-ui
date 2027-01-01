# Stepper

`Stepper` は、段階を踏む入力（予約の登録の「店舗 → プラン → 日時 → 確認」など）の、今の位置と進み具合を見せます。`steps` に `{ value, label, description }` を並べ、`value` に今の段階の `value` を渡します。

```ts
import { Stepper, stepStatus } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

nav の名前は `label`（既定「進行状況」）。

## 例

### 基本（前へ・次へはアプリが value を変える）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Button, Stack, Stepper } from '@hidemikimura/vanji-ui';

const STEPS = [
  { value: 'shop', label: '店舗', description: '渋谷店' },
  { value: 'plan', label: 'プラン', description: 'カット＋カラー' },
  { value: 'date', label: '日時' },
  { value: 'confirm', label: '確認' },
];

export default () => {
  const step = signal('plan');
  const index = () => STEPS.findIndex(s => s.value === step());
  const move = (delta: number) => step.set(STEPS[index() + delta]!.value);
  return Stack({ gap: 6 }, [
    Stepper({ label: '予約の登録', steps: STEPS, value: step }),
    html`<div>
      ${Stack({ direction: 'horizontal', gap: 2 }, [
        Button({ disabled: () => index() === 0, onClick: () => move(-1) }, '前へ'),
        Button({ variant: 'primary', disabled: () => index() === STEPS.length - 1, onClick: () => move(1) }, '次へ'),
      ])}
    </div>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Stepper(props: StepperProps): Renderable // 段階を踏む入力の、今の位置と進み具合を見せる。
stepStatus(values: readonly string[], current: string, index: number): StepStatus // 段階の状態（今の段階より前は済、後は未）。value が見つからなければすべて未。
```

### StepItem

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `string` | **必須** 段階を見分ける値（StepperProps の value と比べる）。 |
| `label` | `Content` | **必須** 段階の名前。 |
| `description` | `Content` | 名前の下の補足（選んだ値の要約など）。 |
| `error` | `boolean` | 誤りがある（警告のアイコンと危険色。読み上げにも伝わる）。 |
| `disabled` | `boolean` | navigable でも選べない。 |

### StepperProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `steps` | `MaybeReactive<readonly StepItem[]>` | 追従 | **必須** 段階の並び。 |
| `value` | `MaybeReactive<string>` | 追従 | **必須** 今の段階の value。 |
| `orientation` | `'horizontal' \| 'vertical'` | 作成時 | vertical: 縦に並べる。horizontal（既定）でも、幅が 32rem より狭いと縦になる。 |
| `size` | `'sm' \| 'md'` | 作成時 | 大きさ（既定 md）。 |
| `navigable` | `boolean` | 作成時 | 済んだ段階を押して戻れるようにする。 |
| `label` | `string` | 作成時 | nav の名前（既定「進行状況」）。 |
| `onChange` | `(value: string) => void` | コールバック | 済んだ段階が押されたとき（navigable のとき）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type StepStatus = 'complete' | 'current' | 'upcoming';
```

## 縦・エラー

- `orientation: 'vertical'` で縦に並びます。**横の並びも、部品の幅が 32rem より狭いと縦になります。**
- `size: 'sm'` で小さくできます。
- その段階に誤りがあるときは、`error: true` を付けます（警告のアイコンと危険色。読み上げにも「エラーあり」と伝わります）。

## 済の段階を選ぶ（navigable）

`navigable: true` を付けると、**済の段階**を押して選べるようになり、`onChange(value)` が呼ばれます。ここでも部品は `value` を変えません。アプリが（必要なら、離れてよいかを確かめて）`value` を変えます。現在・未の段階と、`disabled` を付けた段階は、選べません。エラーのある済の段階は、直しに戻れるように、選べます。

## アクセシビリティ

- 全体は `nav`（`label` で名前を付ける。既定は「進行状況」）の中の順序付きリストです。各段階は「3/4 日時：現在」のように、番号・総数・名前・状態を読み上げ、今の段階は `aria-current="step"` です。
- 色だけで状態を伝えません。済はチェック、エラーは警告のアイコンです。
- 押せる段階は本物の `<button>` で、Tab で移動し、Enter / Space で選べます。

## カスタマイズ

済・現在・未の色は、CSS 変数 `--vj-stepper-complete-color`・`--vj-stepper-current-color`・`--vj-stepper-upcoming-color` で変えられます（済の色は、済の段階のあとのつなぎ線にも使います。[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

## CSS 変数

- `--vj-stepper-complete-color`: ステッパーの済んだ段階（既定 `var(--vj-color-primary-600)`）
- `--vj-stepper-upcoming-color`: ステッパーのまだの段階の枠（既定 `var(--vj-color-ring-control)`）
- `--vj-stepper-current-color`: ステッパーの今の段階（文字と枠）（既定 `var(--vj-color-primary-600)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-stepper`: `Stepper` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 段階を踏む入力（登録・予約）で、今どこにいて、あと何段階かを示す。
- 今の段階は `value` で渡し、変えるのはアプリ（`navigable` なら `onChange` を受けて変える）。
- 誤りのある段階には `error: true` を付ける。

**しない**

- ページの中のタブの代わりに使う。それは [Tabs](./tabs.md)。
- 部品が `value` を自動で進めると考える。
- 段階を 7 つ以上に増やす。まとめるか、ページを分ける。
