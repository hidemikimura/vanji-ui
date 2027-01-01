# Page Header

`PageHeader` は、ページの先頭に置く見出し領域です。パンくず（`breadcrumb`）、見出し（`heading`）、説明（`description`）、右側の操作（`actions`）を並べます。第 2 引数に渡した中身は、見出しの下に出ます。

```ts
import { PageHeader } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`heading` が、ページの見出し（既定はレベル 1）になります。ページに 1 つ置きます。

## 例

### パンくず・見出し・説明・操作

```ts
import { Breadcrumb, Button, PageHeader } from '@hidemikimura/vanji-ui';

export default () =>
  PageHeader({
    breadcrumb: Breadcrumb({
      items: [
        { label: 'ホーム', href: '#' },
        { label: '注文', href: '#' },
        { label: '注文 #1024' },
      ],
    }),
    heading: '注文 #1024',
    description: '2026 年 11 月 28 日 14:32 に受け付け・山田 太郎 様',
    actions: [Button({}, '印刷'), Button({ variant: 'primary' }, '発送する')],
  });
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
PageHeader(props: PageHeaderProps, children?: Content): Renderable // ページの見出し領域（パンくず・見出し・説明・操作）。
```

### PageHeaderProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `heading` | `Content` | 中身 | **必須** ページの見出し。 |
| `description` | `Content` | 中身 | 見出しの下の説明。 |
| `level` | `number` | 作成時 | 見出しのレベル（既定 1）。 |
| `breadcrumb` | `Content` | 中身 | 見出しの上に出す（Breadcrumb を渡す）。 |
| `actions` | `Content` | 中身 | 右側の操作（ボタンなど）。狭い画面では下へ折り返す。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

## 注意

- 見出しのレベルは `level` で決めます（既定は 1）。ページ全体の見出しの階層に合わせてください。見出しは `role="heading"` と `aria-level` で伝わります。
- [Router](./router.md) の `RouterView` は、ページが切り替わると、レベル 1 の見出しにフォーカスを移します。ページごとに `PageHeader` を 1 つ置けば、そこが移動先になります。
- `breadcrumb` には [Breadcrumb](./breadcrumb.md) を渡します。
- 操作（`actions`）は、狭い画面では見出しの下へ折り返します。
- 見出し・説明・操作は、getter（`() => \`全 ${count()} 件\``）を渡すと、その部分だけが更新されます。

## カスタマイズ

見出しの大きさ・行の高さ・字間・太さは `--vj-page-header-heading-size`・`--vj-page-header-heading-line-height`・`--vj-page-header-heading-letter-spacing`・`--vj-page-header-heading-weight`、説明の大きさ・行の高さは `--vj-page-header-description-size`・`--vj-page-header-description-line-height` で変えられます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

狭い画面だけ変えるときは、`@media` の中で同じ変数を上書きします。

```css
:root { --vj-page-header-heading-size: 1.5rem; }
@media (max-width: 767px) {
  :root { --vj-page-header-heading-size: 1.25rem; }
}
```

## CSS 変数

- `--vj-page-header-heading-weight`: 見出しの太さ（既定 `600`）
- `--vj-page-header-heading-size`: 見出しの大きさ（既定 `var(--vj-font-size-xl)`）
- `--vj-page-header-heading-line-height`: 見出しの行の高さ（既定 `1.4`）
- `--vj-page-header-heading-letter-spacing`: 見出しの字間（既定 `normal`）
- `--vj-page-header-description-size`: 説明の大きさ（既定 `var(--vj-font-size-sm)`）
- `--vj-page-header-description-line-height`: 説明の行の高さ（既定 `calc(1.25 / 0.875)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-page-header`: `PageHeader` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- ページの先頭に 1 つ置き、見出し（`heading`）・説明（`description`）・パンくず・操作をまとめる。
- そのページの主な操作（新規作成・編集）を `actions` に置き、主な 1 つだけを `variant: 'primary'` にする。
- 見出しの段階がページの構成と合わないときは `level` で変える。

**しない**

- 1 つのページに何個も置く。中の区切りは [Card](./card.md) の見出しなどで表す。
- 操作のボタンを 3 つ以上並べる。残りは [Dropdown Menu](./dropdown-menu.md) にまとめる。
- `heading` を空のままにする。
