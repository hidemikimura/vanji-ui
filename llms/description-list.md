# Description List

`DescriptionList` は、詳細画面などで使う「項目名と値」の一覧です。`items` に `{ label, value }` の配列を渡します。ネイティブの `<dl>` / `<dt>` / `<dd>` で描くので、項目名と値の組として伝わります。

```ts
import { DescriptionList } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

名前は要りません（`<dl>`）。前に見出しを置きます。

## よくある誤り

### 項目を term / description で渡す

誤り（型エラーになる）:

```ts
DescriptionList({ items: [{ term: '担当', description: '山田' }] });
```

正しい:

```ts
DescriptionList({ items: [{ label: '担当', value: '山田' }] });
```

## 例

### 基本（広い画面では 2 列、狭い画面では縦）

```ts
import { html } from '@hidemikimura/vanji';
import { Badge, Card, DescriptionList } from '@hidemikimura/vanji-ui';

export default () =>
  Card({ header: '顧客の情報' }, DescriptionList({
    items: [
      { label: '氏名', value: '山田 太郎' },
      { label: 'メールアドレス', value: html`<a href="mailto:taro@example.com">taro@example.com</a>` },
      { label: '状態', value: Badge({ variant: 'success' }, '有効') },
      { label: '登録日', value: '2026-09-29' },
      { label: '電話番号', value: html`<span style="color: var(--vj-color-text-muted)">未設定</span>` },
    ],
  }));
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
DescriptionList(props: DescriptionListProps): Renderable // 項目名と値の一覧（詳細画面など）。
```

### DescriptionItem

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `label` | `Content` | **必須** 項目名。 |
| `value` | `Content` | **必須** 値（文字・リンク・Badge など）。 |

### DescriptionListProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `items` | `MaybeReactive<readonly DescriptionItem[]>` | 追従 | **必須** 項目名と値の組の並び。 |
| `layout` | `'horizontal' \| 'vertical'` | 作成時 | horizontal: 広い画面で項目名を左の列に（既定）。vertical: 常に縦。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

## 注意

- 広い画面（40rem 以上）では項目名を左の列に、狭い画面では値の上に置きます。`layout: 'vertical'` で常に縦にできます。
- `label` と `value` には、文字のほかリンク・[Badge](./badge.md) などのノードを渡せます。
- `items` にシグナル・`computed` を渡すと、値が変わったときに描き直します。
- 値がない項目は、空のままにせず「未設定」などと書きます。

## 公開クラス

- `vj-description-list`: `DescriptionList` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 詳細画面で、項目名と値の組（氏名・メールアドレス・状態）を並べる。
- 値にはリンクや [Badge](./badge.md) を置いてよい。
- 関連する組ごとに、[Card](./card.md) などでまとめる。

**しない**

- 行と列の両方に意味があるデータ（一覧）に使う。それは [Table](./table.md)。
- 入力欄を並べてフォームにする。それは [Field](./field.md)。
- 値が空の項目を、何も書かずに置く。「未設定」などと書く。
