# Breadcrumb

`Breadcrumb` は、今のページの階層を示します。`items` に、上の階層から順に `{ label, href }` を並べます。`nav` ランドマークで、名前は `label`（既定は「パンくずリスト」）です。

```ts
import { Breadcrumb } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

nav の名前は `label`（既定「パンくずリスト」）。

## 例

### 階層を示す（最後の項目が現在のページ）

```ts
import { Breadcrumb } from '@hidemikimura/vanji-ui';

export default () =>
  Breadcrumb({
    items: [
      { label: 'ホーム', href: '#' },
      { label: '顧客', href: '#' },
      { label: '山田 太郎', href: '#' },
      { label: '注文の履歴' },
    ],
  });
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Breadcrumb(props: BreadcrumbProps): Renderable // パンくずリスト。
```

### BreadcrumbItem

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `label` | `Content` | **必須**  |
| `href` | `string` | あるとリンクになる（現在のページの項目はリンクにしない）。 |
| `current` | `boolean` | 現在のページ。省略すると最後の項目が現在のページになる。 |

### BreadcrumbProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `items` | `readonly BreadcrumbItem[]` | 作成時 | **必須** 上の階層から順に並べる。 |
| `label` | `string` | 作成時 | nav の名前（既定「パンくずリスト」）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

## 注意

- `href` のある項目はリンクになります。**最後の項目**が現在のページ（`aria-current="page"`）で、`href` があってもリンクにしません。
- 最後以外の項目を現在のページにするときは、その項目に `current: true` を付けます（最後の項目は、現在のページではなくなります）。
- 区切りの矢印は飾りで、読み上げられません。
- 狭い画面では、項目が折り返します。
- `items` は最初に 1 回だけ読みます。ページが変わるたびに作り直す前提です（[Page Header](./page-header.md) の `breadcrumb` に渡す）。

## カスタマイズ

並びのそろえ方は `--vj-breadcrumb-justify`（既定 `flex-start`）で変えられます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

## CSS 変数

- `--vj-breadcrumb-justify`: パンくずの寄せ（既定 `flex-start`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-breadcrumb`: `Breadcrumb` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 階層のあるページで、上の階層へ戻る道筋を示す（[Page Header](./page-header.md) の `breadcrumb` に渡す）。
- 項目は上の階層から順に並べ、最後に今のページを置く。
- 1 つのページに複数のナビゲーションがあるときは、`label` で名前を変える。

**しない**

- 階層の浅いページ（ダッシュボードだけ）に置く。
- 画面の履歴（直前に見たページ）を並べる。パンくずは場所の階層。
- 今のページの項目にリンクを期待する（今のページはリンクにならない）。
