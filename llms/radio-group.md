# Radio Group

`RadioGroup` は、選択肢から 1 つを選ぶラジオボタンのまとまりです（`role="radiogroup"` とネイティブの `<input type="radio">`）。選択肢は `options` に `{ value, label, description?, disabled? }` の配列で渡し、選んだ値は `value` に渡したシグナルに入ります。

```ts
import { RadioGroup } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`Field` で包むか、`label` を渡します（まとまりの名前）。選択肢の名前は `options` の `label`。

## 例

### 選択肢から 1 つ選ぶ（説明つき）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Field, RadioGroup, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const shipping = signal('standard');
  return Stack({ gap: 3 }, [
    Field({ label: '配送方法' }, f =>
      RadioGroup({
        ...f,
        value: shipping,
        options: [
          { value: 'standard', label: '通常配送', description: '3〜5 日でお届け' },
          { value: 'express', label: 'お急ぎ便', description: '翌日にお届け（+500 円）' },
          { value: 'pickup', label: '店舗で受け取る', description: '準備中のため選べません', disabled: true },
        ],
      }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${shipping()}</p>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
RadioGroup(props: RadioGroupProps): Renderable // 選択肢から 1 つ選ぶラジオボタンのまとまり（矢印キーで移動）。
```

### RadioGroupProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `options` | `MaybeReactive<readonly RadioOption[]>` | 追従 | **必須** 選択肢（{ value, label, description?, disabled? } の配列）。 |
| `value` | `MaybeReactive<string \| undefined>` | 双方向 | 選んでいる値。書き込めるシグナルを渡すと双方向。 |
| `orientation` | `'vertical' \| 'horizontal'` | 作成時 | 並べる向き（既定 vertical）。 |
| `appearance` | `'default' \| 'segmented'` | 作成時 | 'segmented' はボタンを並べた見た目（表示の切り替えなど）。 |
| `onChange` | `(value: string, event: Event) => void` | コールバック | 選んだとき。 |

入力部品に共通の props（llms.txt）: `id`・`name`・`size`・`disabled`・`required`・`invalid`・`describedBy`・`labelledBy`・`label`・`class`

### RadioOption

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `string` | **必須**  |
| `label` | `string` | **必須**  |
| `description` | `string` |  |
| `disabled` | `boolean` |  |

## 区切った見た目（segmented）

`appearance: 'segmented'` で、ボタンを横につなげた見た目（セグメンテッドコントロール）になります。表示の切り替え（一覧・カード）や、集計の単位（日・週・月）など、2〜5 個ほどの短い選択肢から 1 つを選ぶときに使います。キーボード操作・値・フォームへの参加は、ふつうのラジオと同じです。選ばれたものは、面・枠・影・太字で示します（色だけに頼りません）。`description` は表示されません。

## 注意

- `name` を渡さなければ、ページの中で一意な名前が付きます。フォームで送るときは `name` を渡します。
- `value` が `undefined`（または、どの選択肢とも違う値）なら、何も選ばれていない状態から始まります。
- `required` は、ラジオボタンの `required` と、まとまりの `aria-required` になります。

## キーボード操作

ネイティブのラジオボタンに従います。

| キー | 動作 |
| --- | --- |
| Tab | まとまりに入る（選択中のラジオ、なければ最初のラジオ）。もう一度でまとまりを出る |
| ↓ / → | 次の有効なラジオへ移動して選択（末尾は先頭へ循環） |
| ↑ / ← | 前の有効なラジオへ移動して選択 |
| Space | フォーカス中のラジオを選択 |

## 公開クラス

- `vj-radio-group`: `RadioGroup` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 2〜6 個ほどの中から 1 つを選ばせる。
- まとまりに名前を付ける（[Field](./field.md) の `label`、または `label` で `aria-label`）。
- 短い選択肢を横に並べるときは `orientation: 'horizontal'`。表示の切り替えなど 2〜5 個の短い選択肢は `appearance: 'segmented'`。
- 補足が要る選択肢には `description` を付ける。

**しない**

- 選択肢が多いときに使う。それは [Select](./select.md) か [Combobox](./combobox.md)。
- 複数を選ばせる。それは [Checkbox](./checkbox.md)。
- `appearance: 'segmented'` を、その場の操作（保存・削除）のボタンの並びに使う。それは [Button](./button.md)。
- 既定の選択がないまま、必須にもしない（送られない値ができる）。
