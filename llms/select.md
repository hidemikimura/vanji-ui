# Select

`Select` は、選択肢から 1 つ選ぶ入力です。ネイティブの `<select>` を使うので、開いたときの一覧はブラウザ・OS のものになります（スマートフォンでも使いやすい形です）。選択肢は `options` に `{ value, label, disabled? }` の配列で渡します。

```ts
import { Select } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。

## よくある誤り

### 選択肢を子の要素で渡す

誤り（型エラーになる）:

```ts
Select({ value: signal('') }, html`<option value="a">A</option>`);
```

正しい:

```ts
Select({ value: signal('a'), options: [{ value: 'a', label: 'A' }] });
```

### 変更を断ったあと、表示を戻さない

getter を渡して `onChange` で断ったとき、値は変わらないので、部品は表示を戻しません。`event.target` を元の値に戻します。

誤り（型は通るが、動きが違う）:

```ts
const tenant = signal('aoba');
Select({ value: () => tenant(), options: [{ value: 'aoba', label: '青葉' }, { value: 'minato', label: 'みなと' }], onChange: next => { if (confirm('破棄しますか？')) tenant.set(next); } });
```

正しい:

```ts
const tenant = signal('aoba');
Select({
  value: () => tenant(),
  options: [{ value: 'aoba', label: '青葉' }, { value: 'minato', label: 'みなと' }],
  onChange: (next, event) => {
    if (confirm('破棄しますか？')) tenant.set(next);
    else (event.target as HTMLSelectElement).value = tenant();
  },
});
```

## 例

### 選択肢から 1 つ選ぶ

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Field, Select, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const status = signal('shipped');
  return Stack({ gap: 3 }, [
    Field({ label: '注文の状態' }, f =>
      Select({
        ...f,
        value: status,
        options: [
          { value: 'pending', label: '未発送' },
          { value: 'shipped', label: '発送済み' },
          { value: 'delivered', label: '配達完了' },
          { value: 'returned', label: '返品', disabled: true },
        ],
      }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${status()}</p>`,
  ]);
};
```

### 未選択から始める（placeholder・required）

```ts
import { computed, html, signal } from '@hidemikimura/vanji';
import { Button, Field, Select, Stack, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const department = signal('');
  const submitted = signal(false);
  const error = computed(() => (submitted() && !department() ? '部署を選んでください' : ''));
  const submit = (event: Event) => {
    event.preventDefault();
    submitted.set(true);
    if (department()) toast.success('登録しました');
  };
  return html`<form novalidate @submit=${submit}>
    ${Stack({ gap: 4 }, [
      Field({ label: '所属部署', required: true, error }, f =>
        Select({
          ...f,
          value: department,
          placeholder: true,
          options: [
            { value: 'sales', label: '営業部' },
            { value: 'dev', label: '開発部' },
            { value: 'admin', label: '総務部' },
          ],
        }),
      ),
      html`<div>${Button({ type: 'submit', variant: 'primary' }, '登録')}</div>`,
    ])}
  </form>`;
};
```

### 選択肢をシグナルで変える（連動するセレクト）

```ts
import { computed, signal } from '@hidemikimura/vanji';
import { Field, Grid, Select } from '@hidemikimura/vanji-ui';

const CITIES: Record<string, string[]> = {
  tokyo: ['千代田区', '新宿区', '渋谷区'],
  osaka: ['大阪市', '堺市', '豊中市'],
  fukuoka: ['福岡市', '北九州市', '久留米市'],
};

export default () => {
  const pref = signal('');
  const city = signal('');
  const cityOptions = computed(() => (CITIES[pref()] ?? []).map(name => ({ value: name, label: name })));
  return Grid({ minColumnWidth: '12rem', gap: 4 }, [
    Field({ label: '都道府県' }, f =>
      Select({
        ...f,
        value: pref,
        placeholder: true,
        options: [
          { value: 'tokyo', label: '東京都' },
          { value: 'osaka', label: '大阪府' },
          { value: 'fukuoka', label: '福岡県' },
        ],
        // 都道府県を変えたら、市区町村を選び直す
        onChange: () => city.set(''),
      }),
    ),
    Field({ label: '市区町村' }, f => Select({ ...f, value: city, placeholder: '先に都道府県を選んでください', options: cityOptions, disabled: () => !pref() })),
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Select(props: SelectProps): Renderable // 選択肢から 1 つ選ぶ（ネイティブの <select> を使う）。
```

### SelectOption

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `string` | **必須**  |
| `label` | `string` | **必須**  |
| `disabled` | `boolean` |  |

### SelectProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `options` | `MaybeReactive<readonly SelectOption[]>` | 追従 | **必須** 選択肢（{ value, label, disabled? } の配列）。 |
| `value` | `MaybeReactive<string>` | 双方向 | 選んでいる値。書き込めるシグナルを渡すと双方向。 |
| `placeholder` | `string \| true` | 作成時 | 未選択のときの文言。true なら既定の「選択してください」。 |
| `onChange` | `(value: string, event: Event) => void` | コールバック | 選んだとき。 |
| `ref` | `(el: HTMLSelectElement) => void` | 関数 | 中の <select> を受け取る。 |

入力部品に共通の props（llms.txt）: `disabled`・`label`・`name`・`size`・`id`・`required`・`invalid`・`describedBy`・`class`

## 注意

- `placeholder` を付けると、値が空（`''`）の、選べない選択肢が先頭に入ります。未選択から始めるときに使います。`true` なら「選択してください」です。
- `placeholder` を付けないときは、`value` に選択肢のどれかの値を入れて始めます。
- `options` にシグナルや `computed` を渡すと、選択肢が変わります。選んでいた値が無くなったときは、アプリで `value` を選び直してください（上の連動の例）。
- ラベル・補足・誤りの文言は [Field](./field.md) で付けます。
- 絞り込み・複数選択・グループ分けは未対応です。それは [Combobox](./combobox.md)（`multiple`・`group`）でできます。

## キーボード操作

ネイティブの `<select>` に従います（↑ ↓ で選ぶ、文字でその文字から始まる選択肢へ、など。細かな動きはブラウザ・OS によって違います）。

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

- `vj-select`: `Select` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 10 個ほどまでの選択肢から、1 つを選ばせる。
- [Field](./field.md) で名前を付け、未選択を許さないなら `required`。
- 未選択から始めるときは `placeholder`（`true` なら「選択してください」）を付ける。
- 連動する選択肢は `options` に `computed` を渡し、親を変えたら子の値を空に戻す。

**しない**

- 選択肢が多いとき（都道府県・顧客）に使う。それは [Combobox](./combobox.md)。
- 複数を選ばせる。それは [Combobox](./combobox.md) の `multiple` か、[Checkbox](./checkbox.md) の並び。
- その場の操作（編集・削除）を選ばせる。それは [Dropdown Menu](./dropdown-menu.md)。
