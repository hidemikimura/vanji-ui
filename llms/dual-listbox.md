# Dual Listbox

`DualListbox` は、左に未選択の項目、右に選択済みの項目を並べ、「追加」「削除」で移す選択です。項目が多いとき、選んだものをまとめて確かめ・整理したいときに使います。項目は `options` に [Combobox](./combobox.md) と同じ `{ value, label, keywords?, disabled? }` の配列で渡し、選択済みの値は `values` に渡したシグナルに、右の一覧の順で入ります。

```ts
import { DualListbox } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`Field` で包むか、`label` を渡します。左右の見出しは `availableLabel`・`selectedLabel`。

## 例

### 一覧に出す列を選ぶ

```ts
import { html, signal } from '@hidemikimura/vanji';
import { DualListbox, Field, Stack } from '@hidemikimura/vanji-ui';

const COLUMNS = [
  { value: 'code', label: '注文番号', keywords: 'ちゅうもんばんごう' },
  { value: 'date', label: '注文日', keywords: 'ちゅうもんび' },
  { value: 'customer', label: '顧客名', keywords: 'こきゃくめい' },
  { value: 'email', label: 'メールアドレス', keywords: 'めーる email' },
  { value: 'amount', label: '金額', keywords: 'きんがく' },
  { value: 'tax', label: '消費税', keywords: 'しょうひぜい' },
  { value: 'status', label: '状態', keywords: 'じょうたい' },
  { value: 'staff', label: '担当者', keywords: 'たんとうしゃ' },
  { value: 'id', label: '内部 ID（変えられません）', disabled: true },
];

export default () => {
  const shown = signal<readonly string[]>(['code', 'customer', 'amount']);
  return Stack({ gap: 3 }, [
    Field({ label: '一覧に出す列' }, f => DualListbox({ ...f, options: COLUMNS, values: shown, availableLabel: '出さない列', selectedLabel: '出す列', moveAll: true })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${shown().join(', ') || '（なし）'}</p>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
DualListbox(props: DualListboxProps): Renderable // 左右に分かれた選択（未選択 ⇄ 選択済み）。
```

### DualListboxProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `options` | `MaybeReactive<readonly DualListboxOption[]>` | 追従 | **必須** 項目（{ value, label, keywords?, disabled? } の配列。Combobox と同じ形）。 |
| `values` | `MaybeReactive<readonly string[]>` | 双方向 | 選択済みの値（追加した順）。書き込めるシグナルを渡すと双方向。 |
| `availableLabel` | `string` | 作成時 | 左の一覧の見出し（既定「未選択項目」）。 |
| `selectedLabel` | `string` | 作成時 | 右の一覧の見出し（既定「選択済み項目」）。 |
| `moveAll` | `boolean` | 作成時 | 「すべて追加」「すべて削除」を出す。 |
| `maxItems` | `number` | 作成時 | 選べる数の上限。 |
| `match` | `'contains' \| 'starts-with'` | 作成時 | 検索欄の一致のさせ方（既定 contains）。 |
| `reorderable` | `boolean` | 作成時 | 右の一覧を並べ替えられる（Alt+↑↓、「上へ」「下へ」）。 |
| `onChange` | `(values: string[]) => void` | コールバック | 選択済みの値が変わったとき（追加・削除・並べ替え）。 |

入力部品に共通の props（llms.txt）: `disabled`・`label`・`name`・`labelledBy`・`id`・`required`・`invalid`・`describedBy`・`class`

### そのほかの型

```ts
type DualListboxOption = ComboboxOption;
```

## 操作

- **行をクリック**で選びます（もう一度クリックで解除、Shift + クリックで範囲）。「追加」で右へ、「削除」で左へ戻します。
- **行をダブルクリック**すると、その 1 件だけを移します。
- 左右それぞれの検索欄で、項目名を絞り込めます（全角・半角、大文字・小文字、ひらがな・カタカナの違いを無視します。`keywords` に読みを書くと、それでも一致します。一致のさせ方は `match`）。
- 右の一覧は、**追加した順**に並びます。
- `moveAll` で「すべて追加」「すべて削除」のボタンが出ます（絞り込んでいるときは、見えている項目だけを移します）。
- `maxItems` で選べる数の上限を決めます。右の見出しに「件数 / 上限」が出て、上限に達すると「追加」が押せなくなります。まとめて追加したときは、上限までを追加します。
- `disabled` の項目は移せません。矢印・Home・End では飛ばし、Shift での範囲選択にも含めません。
- 選んだあとで絞り込み、見えなくなった項目は、「追加」「削除」・Enter で**移しません**（選んだ印は残り、絞り込みを戻すとまた見えます）。
- 狭い画面では、左右が上下の並びになり、ボタンは横に並びます。

## 並べ替え（`reorderable`）

右の一覧（選択済み）の順番を変えられます。

- **ドラッグ**: 行をドラッグします（挿入位置が線で示されます。タッチは長押ししてから）。
- **「上へ」「下へ」ボタン**: 選んだ項目を 1 つ上 / 下へ動かします（複数選んでいれば、まとめて動きます）。ドラッグの代わりになる、ポインター 1 本で操作できる方法です（WCAG 2.5.7）。
- **キーボード**: Alt + ↑ / ↓ で、選んだ項目（無ければフォーカス中の項目）を動かします。
- 右の一覧を**絞り込んでいる間は、並べ替えられません**（ドラッグ・ボタン・キーボードとも。見えていない項目との前後が分からないため）。

## キーボード操作

| キー | 動作 |
| --- | --- |
| ↑ / ↓ / Home / End | 項目の移動（使えない項目は飛ばす） |
| Shift + ↑ / ↓ | 選択を広げる |
| Space | フォーカス中の項目を選ぶ / 解除する |
| Ctrl + A（macOS は ⌘ + A） | 見えている項目をすべて選ぶ |
| Enter | 選んだ項目を反対の一覧へ移す（選んだものが無ければ、フォーカス中の 1 件） |
| Alt + ↑ / ↓ | （`reorderable` の右の一覧）項目を上 / 下へ動かす |

移した件数・並べ替えた位置は、読み上げにも伝わります。

## 注意

- ラベル・補足・誤りの文言は [Field](./field.md) で付けます（まとまりの名前になります）。左右の見出しは `availableLabel` / `selectedLabel` で変えられます（既定は「未選択項目」「選択済み項目」）。
- `name` を渡すと、選択済みの値を 1 つずつ hidden の入力欄でフォームに送ります（右の一覧の順）。`required` では、1 つも選んでいないとフォームを送れません。
- `id`（Field の中では Field が渡す）は左の一覧に付きます。`invalid` で、両方の一覧に誤りの枠と `aria-invalid` が付きます。
- 値が変わったとき（追加・削除・並べ替え）に `onChange(values)` が呼ばれます。
- 項目が少なく（目安: 10 個ほど）、並べて見せる必要がなければ、[Combobox](./combobox.md)（`multiple`）のほうが場所を取りません。
- 未対応: 項目のグループ分け（`group` は使われません）、サーバーからの取得、左の一覧の並べ替え。

## 公開クラス

- `vj-dual-listbox`: `DualListbox` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 多くの候補から、いくつかを選んで並べる（一覧に出す列・権限）ときに使う。
- 左右の一覧の名前を `availableLabel` / `selectedLabel` で、何の一覧か分かるように付ける。
- 選んだ順に意味があるときは `reorderable`。上限があるときは `maxItems`。

**しない**

- 選択肢が少ないときに使う。それは [Checkbox](./checkbox.md) の並び、または [Combobox](./combobox.md) の `multiple`。
- 値を `values` のシグナル（または `onChange`）以外から読む。
- 上限があるのに `maxItems` を付けず、保存してから断る。
