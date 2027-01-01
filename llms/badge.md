# Badge

`Badge` は、状態（公開中・失敗）やカテゴリを示す小さなラベルです。操作はできません。色だけで意味を伝えないよう、必ず文字を入れます。

利用者が付けたり外したりするもの（絞り込みの条件・付けたラベル）には [Tag](./tag.md) を使います。

```ts
import { Badge } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

中身の文字が名前です。色だけで状態を伝えません。

## よくある誤り

### 種類の名前を推測する

`error`・`default`・`destructive` はありません。`danger`・`neutral` です（Alert・Button・toast も `error` ではなく `danger`）。

誤り（型エラーになる）:

```ts
Badge({ variant: 'error' }, '失敗');
```

正しい:

```ts
Badge({ variant: 'danger' }, '失敗');
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Badge(props: BadgeProps = {}, children?: Content): Renderable // 状態やカテゴリを示す小さなラベル。
```

### BadgeProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `variant` | `MaybeReactive<'info' \| 'success' \| 'warning' \| 'danger' \| 'neutral' \| 'primary'>` | 追従 | 色の種類（既定 neutral）。 |
| `size` | `MaybeReactive<'sm' \| 'md'>` | 追従 | 大きさ（既定 md）。表の中では sm。 |
| `dot` | `boolean` | 作成時 | 先頭に小さな丸を付ける。 |
| `prefix` | `Content` | 中身 | 文字の前に置く中身（アイコンなど）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type BadgeSize = 'sm' | 'md';
type BadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
```

## 注意

- `variant`・`size`・中身は、シグナルや getter でも渡せます。状態が変わると、色と文字だけが書き換わります。
- `dot` の丸と `prefix` は飾りです。意味は文字で伝えます。

## カスタマイズ

`--vj-badge-bg`・`--vj-badge-text`・`--vj-badge-border`・`--vj-badge-dot-color`・`--vj-badge-radius` で変えられます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。色を変えたときは、文字と背景のコントラスト（4.5:1）を確かめます。

## CSS 変数

- `--vj-badge-radius`: バッジの角丸（既定 `var(--vj-radius-md)`）
- `--vj-badge-dot-color`: バッジの丸の色（既定 `currentColor`）
- `--vj-badge-bg`: バッジの背景（すべての種類）（既定 `var(--vj-color-surface-sunken)`）
- `--vj-badge-text`: バッジの文字（すべての種類）（既定 `var(--vj-color-text-secondary)`）
- `--vj-badge-border`: バッジの枠（すべての種類）（既定 `transparent`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-badge`: `Badge` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 状態（新規・発送済み）やカテゴリを、短い言葉で示す。
- 意味に合う `variant` を選ぶ（success = 完了、warning = 注意、danger = 失敗、info = 情報）。
- 表の中では `size: 'sm'` にし、行の高さをそろえる。

**しない**

- 文字のないバッジを置き、色だけで意味を伝える。
- 押せるもの（ボタン・リンク）の代わりに使う。バッジは操作できない。
- `--vj-badge-bg` などで色を変えたのに、文字とのコントラスト（4.5:1）を確かめない。
