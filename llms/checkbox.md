# Checkbox

`Checkbox` はチェックボックスです（ネイティブの `<input type="checkbox">`）。ラベルは第 2 引数に書きます。ラベルのクリックでも切り替わります。`checked` に書き込めるシグナルを渡すと双方向です。

```ts
import { Checkbox } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

第 2 引数の文字が名前です（`Checkbox({ checked }, '同意する')`）。文字を置かないときだけ `label`。Field で包む必要はありません。

## よくある誤り

### value でチェックの状態を渡す

状態は `checked` です。`value` は、フォームで送る文字です。`onChange` は、真偽値を受け取ります。

誤り（型エラーになる）:

```ts
const agreed = signal(false);
Checkbox({ value: agreed }, '同意する');
```

正しい:

```ts
const agreed = signal(false);
Checkbox({ checked: agreed, onChange: checked => console.log(checked) }, '同意する');
```

## 例

### 1 つの項目のオン・オフ

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Button, Checkbox, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const agree = signal(false);
  const newsletter = signal(true);
  return Stack({ gap: 3 }, [
    Checkbox({ checked: agree }, '利用規約に同意する'),
    Checkbox({ checked: newsletter }, 'お知らせのメールを受け取る'),
    Checkbox({ checked: true, disabled: true }, '請求書のメール（必須のため変えられません）'),
    html`<div>${Button({ variant: 'primary', disabled: () => !agree() }, '申し込む')}</div>`,
  ]);
};
```

### すべて選ぶ（indeterminate）

```ts
import { computed, each, html, signal } from '@hidemikimura/vanji';
import { Checkbox, Stack } from '@hidemikimura/vanji-ui';

const COLUMNS = [
  { id: 'code', label: '注文番号' },
  { id: 'customer', label: '顧客名' },
  { id: 'amount', label: '金額' },
  { id: 'date', label: '注文日' },
];

export default () => {
  const shown = signal<readonly string[]>(['code', 'customer']);
  const all = computed(() => shown().length === COLUMNS.length);
  const some = computed(() => shown().length > 0 && !all());
  const toggle = (id: string, on: boolean) => shown.update(list => (on ? [...list, id] : list.filter(v => v !== id)));
  return Stack({ gap: 2 }, [
    // getter を渡すと、表示は追従し、操作の結果は onChange で受け取る
    Checkbox({ checked: all, indeterminate: some, onChange: on => shown.set(on ? COLUMNS.map(c => c.id) : []) }, '表示する列（すべて）'),
    html`<div style="display: flex; flex-direction: column; gap: 0.5rem; padding-inline-start: 1.5rem">
      ${each(COLUMNS, c => Checkbox({ checked: () => shown().includes(c.id), onChange: on => toggle(c.id, on) }, c.label), { key: 'id' })}
    </div>`,
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${shown().join(', ') || '（なし）'}</p>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Checkbox(props: CheckboxProps = {}, children?: Content): Renderable // チェックボックス。`Checkbox({ checked: agree }, '利用規約に同意する')`
```

### CheckboxProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `checked` | `MaybeReactive<boolean>` | 双方向 | チェックの状態。書き込めるシグナルを渡すと双方向。 |
| `indeterminate` | `MaybeReactive<boolean>` | 追従 | 一部だけ選ばれている表示（すべて選択のチェックボックスなど）。 |
| `value` | `string` | 作成時 | フォームで送る値（既定 on。チェックしているときだけ送られる）。 |
| `onChange` | `(checked: boolean, event: Event) => void` | コールバック | 切り替えたとき。 |

入力部品に共通の props（llms.txt）: `disabled`・`label`・`name`・`size`・`id`・`required`・`invalid`・`describedBy`・`class`

## 注意

- `checked` に読み取り専用の getter を渡すと、表示はその値に従い、操作の結果は `onChange(checked)` で受け取ります（上の「すべて選ぶ」の例）。
- フォームでは、チェックしているときだけ `name` と `value`（既定 `on`）が送られます。
- `indeterminate` は表示だけです。値（`checked`）とは別に、アプリで計算して渡します。
- ラベルの文字を置かないときは、`label`（`aria-label`）で名前を付けます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Space | チェックの切り替え |

## 公開クラス

- `vj-checkbox`: `Checkbox` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 1 つの項目のオン・オフを、送信するときに確定させる（同意する、メールを受け取る）。
- ラベルは第 2 引数の文字に書く。
- 複数から選ぶときは、[Field](./field.md) か `<fieldset>` でまとめ、まとまりに名前を付ける。
- 一部だけ選ばれている状態（すべて選ぶ、の親）は `indeterminate`。

**しない**

- 押した瞬間に設定が変わるもの（通知を受け取る、などの即時の切り替え）に使う。それは [Switch](./switch.md)。
- 1 つだけ選ばせる選択に使う。それは [Radio Group](./radio-group.md)。
- ラベルの文字も `label` も無いまま置く（何のチェックボックスか伝わらない）。
