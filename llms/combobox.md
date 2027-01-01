# Combobox

`Combobox` は、文字を入力して候補を絞り込み、選択肢から選ぶ入力です（WAI-ARIA の combobox・list autocomplete パターン）。選択肢は `options` に `{ value, label, keywords?, group?, disabled? }` の配列で渡します。選んだ値は、1 つ選ぶときは `value`、`multiple` のときは `values` に渡したシグナルに入ります。

```ts
import { Combobox } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。テストでは `getByRole('combobox', { name })` で選べます。

## よくある誤り

### 複数選択の値を value に入れる

`multiple: true` のときは `values`（配列）です。`value` は使われません。

誤り（型エラーになる）:

```ts
const tags = signal<readonly string[]>([]);
Combobox({ multiple: true, value: tags, options: [{ value: 'vip', label: 'VIP' }] });
```

正しい:

```ts
const tags = signal<readonly string[]>([]);
Combobox({ multiple: true, values: tags, options: [{ value: 'vip', label: 'VIP' }] });
```

### 打った文字を、値として読む

打っただけの文字は値になりません。`onSearch` で受け取るか、`creatable` を付けます。サーバー検索は `load` を使うと、古い問い合わせが中止されます。

## 例

### 絞り込んで 1 つ選ぶ（読み・グループ）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Combobox, Field, Stack, type ComboboxOption } from '@hidemikimura/vanji-ui';

// 同じ group の項目は続けて並べる（グループごとに見出しが付く）
const PREFS: ComboboxOption[] = [
  { value: 'hokkaido', label: '北海道', keywords: 'ほっかいどう hokkaido', group: '北海道・東北' },
  { value: 'miyagi', label: '宮城県', keywords: 'みやぎ miyagi', group: '北海道・東北' },
  { value: 'tokyo', label: '東京都', keywords: 'とうきょう tokyo', group: '関東' },
  { value: 'kanagawa', label: '神奈川県', keywords: 'かながわ kanagawa', group: '関東' },
  { value: 'saitama', label: '埼玉県', keywords: 'さいたま saitama', group: '関東' },
  { value: 'aichi', label: '愛知県', keywords: 'あいち aichi', group: '中部' },
  { value: 'osaka', label: '大阪府', keywords: 'おおさか osaka', group: '近畿' },
  { value: 'kyoto', label: '京都府', keywords: 'きょうと kyoto', group: '近畿' },
  { value: 'fukuoka', label: '福岡県', keywords: 'ふくおか fukuoka', group: '九州・沖縄' },
  { value: 'okinawa', label: '沖縄県', keywords: 'おきなわ okinawa', group: '九州・沖縄' },
];

export default () => {
  const pref = signal('');
  return Stack({ gap: 3 }, [
    Field({ label: '都道府県', hint: '「とうきょう」「トウキョウ」「ｔｏｋｙｏ」でも探せます' }, f =>
      Combobox({ ...f, value: pref, options: PREFS, placeholder: '入力して探す', clearable: true }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${pref() || '（未選択）'}</p>`,
  ]);
};
```

### 複数選択・上限・並べ替え（multiple・maxItems・reorderable）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Combobox, Field, Stack } from '@hidemikimura/vanji-ui';

const MEMBERS = [
  { value: 'u01', label: '山田 太郎', keywords: 'やまだ たろう yamada' },
  { value: 'u02', label: '佐藤 花子', keywords: 'さとう はなこ sato' },
  { value: 'u03', label: '鈴木 一郎', keywords: 'すずき いちろう suzuki' },
  { value: 'u04', label: '高橋 美咲', keywords: 'たかはし みさき takahashi' },
  { value: 'u05', label: '田中 健', keywords: 'たなか けん tanaka' },
  { value: 'u06', label: '伊藤 さくら', keywords: 'いとう さくら ito' },
];

export default () => {
  const approvers = signal<readonly string[]>(['u02', 'u01']);
  return Stack({ gap: 3 }, [
    Field({ label: '承認者', hint: '3 人まで。承認する順に並べ替えられます（ドラッグ、または Alt + ← →）' }, f =>
      Combobox({ ...f, multiple: true, values: approvers, options: MEMBERS, maxItems: 3, reorderable: true, placeholder: '名前で探す' }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${approvers().join(' → ') || '（なし）'}</p>`,
  ]);
};
```

### 入力から候補を取得する（load）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Combobox, Field, Stack, type ComboboxOption } from '@hidemikimura/vanji-ui';

const CUSTOMERS = Array.from({ length: 500 }, (_, i) => ({
  value: `C-${String(i + 1).padStart(4, '0')}`,
  label: `顧客 ${String(i + 1).padStart(4, '0')}（${['東京', '大阪', '名古屋', '福岡'][i % 4]}）`,
}));

// サーバーへの問い合わせの代わり。本当は fetch(url, { signal }) のように signal を渡す
const search = (query: string, signal: AbortSignal) =>
  new Promise<readonly ComboboxOption[]>((resolve, reject) => {
    const timer = setTimeout(() => resolve(CUSTOMERS.filter(c => c.label.includes(query) || c.value.includes(query)).slice(0, 20)), 400);
    signal.addEventListener('abort', () => (clearTimeout(timer), reject(signal.reason)));
  });

export default () => {
  const customer = signal('C-0012');
  return Stack({ gap: 3 }, [
    Field({ label: '顧客', hint: '2 文字以上で探します（「大阪」「0012」など）' }, f =>
      Combobox({
        ...f,
        value: customer,
        load: search,
        loadMinLength: 2,
        // 最初に選んである値の表示名
        options: [CUSTOMERS[11]!],
      }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${customer() || '（未選択）'}</p>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Combobox(props: ComboboxProps): Renderable // 絞り込みできるセレクト（WAI-ARIA の combobox）。
```

### ComboboxOption

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `string` | **必須**  |
| `label` | `string` | **必須**  |
| `keywords` | `string` | 読みなど、絞り込みで一致させる追加の語（空白・カンマ区切り。'とうきょう tokyo'）。 |
| `group` | `string` | 見出しでまとめるグループ名。 |
| `disabled` | `boolean` |  |

### ComboboxProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `options` | `MaybeReactive<readonly ComboboxOption[]>` | 追従 | 選択肢（{ value, label, keywords?, group?, disabled? } の配列）。 |
| `value` | `MaybeReactive<string>` | 双方向 | 選んでいる値（1 つ選ぶとき）。書き込めるシグナルを渡すと双方向。 |
| `values` | `MaybeReactive<readonly string[]>` | 双方向 | 選んでいる値（multiple のとき）。書き込めるシグナルを渡すと双方向。 |
| `multiple` | `boolean` | 作成時 | 複数を選ぶ（選んだ項目はチップで並ぶ。値は values）。 |
| `placeholder` | `string` | 作成時 | 未選択のときに出す文言。 |
| `clearable` | `boolean` | 作成時 | 選択を解除するボタンを出す。 |
| `match` | `'contains' \| 'starts-with'` | 作成時 | 一致のさせ方（既定 contains）。 |
| `filter` | `(option: ComboboxOption, query: string) => boolean` | 関数 | 独自の絞り込み。 |
| `load` | `(query: string, signal: AbortSignal) => Promise<readonly ComboboxOption[]>` | 関数 | 入力した文字から候補を取得する（サーバーへの問い合わせなど）。古い問い合わせは signal で中止される。 |
| `loadDelay` | `number` | 作成時 | load を呼ぶまでの待ち時間（既定 250ms）。 |
| `loadMinLength` | `number` | 作成時 | load を呼ぶ最小の文字数（既定 0）。 |
| `creatable` | `boolean` | 作成時 | 一覧にない文字を項目として追加できる。onCreate で項目を作る（省略すると文字がそのまま値）。 |
| `onCreate` | `(text: string) => ComboboxOption \| Promise<ComboboxOption>` | コールバック | 一覧にない文字から項目を作る（サーバーに登録して値を受け取るなど）。失敗したら例外を投げるか、拒否された Promise を返す（項目は追加されない）。 |
| `maxItems` | `number` | 作成時 | 選べる数の上限（multiple）。 |
| `reorderable` | `boolean` | 作成時 | 選んだ項目（チップ）を並べ替えられる（multiple）。Alt + ← →、またはドラッグ。 |
| `onChange` | `(value: string, values: string[]) => void` | コールバック | 選択が変わったとき（最初の値と、すべての値）。 |
| `onReorder` | `(values: string[]) => void` | コールバック | チップを並べ替えたとき。 |
| `onSearch` | `(query: string) => void` | コールバック | 入力した文字が変わったとき。 |

入力部品に共通の props（llms.txt）: `id`・`name`・`size`・`disabled`・`required`・`invalid`・`describedBy`・`labelledBy`・`label`・`class`

## Select との使い分け

| 状況 | 使うもの |
| --- | --- |
| 選択肢が少ない（目安: 10 個ほど） | [Select](./select.md) |
| 選択肢が多く、探して選ぶ | Combobox |
| 多くの候補から選び、選んだものを並べて確かめる | [Dual Listbox](./dual-listbox.md) |
| 自由な文字を入力させる | [Input](./input.md) |

## 注意

- **打った文字は値になりません。** 選択肢に無い文字を入れて離れると、選んである項目の表示に戻ります。値にしたいときは `creatable` を付けます。入力中の文字は `onSearch(query)` で分かります。
- 値が変わったときは `onChange(value, values)` が呼ばれます（`value` は最初の値、`values` はすべての値）。
- `name` を付けると、フォームでは表示名ではなく値を送ります（隠し入力を使います）。`multiple` では、ネイティブの複数選択と同じく、値ごとに同じ名前で 1 つずつ送ります（選んでいなければ送りません）。
- `required` のときは、何かを選ぶまでフォームを送れません。文字を入れただけで選んでいないときも同じです。
- 候補の移動は、フォーカスを入力欄に残したまま行います（`aria-activedescendant`）。候補の件数・「一致する選択肢がありません」は、読み上げにも伝わります。
- 文字を入れただけでは、どの候補も選ばれた状態になりません。↓ で候補へ移ってから Enter で選びます（クリックでも選べます）。
- ラベル・補足・誤りの文言は [Field](./field.md) で付けます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| 文字 | 候補を絞って開く |
| ↓ / ↑ | 候補を開く・候補の移動（無効は飛ばす。端から反対の端へ回る） |
| Enter | 候補を選ぶ（1 つ選ぶときは閉じる） |
| Esc | 一覧を閉じる。閉じているときは、入力中の文字を消して選んである表示に戻す |
| Tab | 一覧を閉じて、次の要素へ進む |
| Backspace | （`multiple`・入力欄が空のとき）最後の項目を外す |
| ← | （`multiple`・入力欄の先頭で）最後のチップへ |

| キー（チップ） | 動作 |
| --- | --- |
| ← / → | 前・次のチップへ（最後のチップの → で入力欄へ） |
| Delete / Backspace | その項目を外す |
| Alt + ← / → | （`reorderable`）チップを前・後ろへ動かす |
| Esc | 入力欄へ戻る |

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

- `vj-combobox`: `Combobox` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 選択肢が多く（都道府県・顧客・担当者）、文字を打って探して選ぶときに使う。
- 選択肢に読み（`keywords: 'とうきょう tokyo'`）を書き、漢字が分からなくても探せるようにする。
- サーバーから候補を取るときは `load` を渡し、受け取った `signal` を `fetch` に渡す。
- 複数を選ぶなら `multiple`、一覧にない値も受け付けるなら `creatable`、数に上限があるなら `maxItems`。

**しない**

- 選択肢が 10 個ほどまでのときに使う。それは [Select](./select.md)。
- 打った文字がそのまま値になると思い込む（選んだ候補だけが値になる。打った文字は `onSearch` で分かる）。
- 候補の取得で、前の問い合わせを止めない（`signal` を無視する）。
- 同じ `group` の選択肢を、離して並べる（見出しが何度も出る）。
