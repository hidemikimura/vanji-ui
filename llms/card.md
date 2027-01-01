# Card

`Card` は、関連する情報をまとめる面です。`header`・`footer` を渡したときだけ、上下の帯と区切り線が出ます。中身は第 2 引数に渡します。

```ts
import { Card } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

カードにロールはありません。見出しは `header` に `<h2>` などを置きます。

## よくある誤り

### 見出しを title で渡す

誤り（型エラーになる）:

```ts
Card({ title: '請求先' }, '株式会社サンプル');
```

正しい:

```ts
Card({ header: html`<h2>請求先</h2>` }, '株式会社サンプル');
```

## 例

### 基本

```ts
import { html } from '@hidemikimura/vanji';
import { Card } from '@hidemikimura/vanji-ui';

export default () => Card({}, html`<p style="margin: 0">注文の合計金額は <strong>¥12,800</strong> です。</p>`);
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Card(props: CardProps = {}, children?: Content): Renderable // 関連する情報をまとめる面。`Card({ header: html`<h2>…</h2>` }, body)`
```

### CardProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `header` | `Content` | 中身 | 上の帯の中身（見出しなど）。下に区切り線が付く。中の h1〜h6・strong・b の太さは --vj-card-heading-weight で変える。 |
| `footer` | `Content` | 中身 | 下の帯の中身（操作のボタンなど）。上に区切り線が付く。 |
| `stickyHeader` | `boolean` | 作成時 | スクロールしてもヘッダーを上に残す。 |
| `stickyFooter` | `boolean` | 作成時 | スクロールしてもフッターを下に残す。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

## 注意

- カードにはロールを付けていません。見出しを入れるときは、ページの見出しの構造に合わせて `h2`・`h3` などを `header` に置きます。
- `stickyHeader`・`stickyFooter` は、カードの外側（ページや、スクロールする親）がスクロールしたときに、ヘッダー・フッターを端に残します。長いフォームで、保存のボタンを見せ続けるのに使います。
- `header`・`footer`・中身は getter でも渡せます（読み込みが終わったら中身を差し替える、など）。

## カスタマイズ

`--vj-card-radius`・`--vj-card-padding`・`--vj-card-shadow`、固定したヘッダー・フッターの背景 `--vj-card-sticky-bg` と上下の位置 `--vj-card-sticky-offset` で変えられます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

`header` に渡した見出しの太さは `--vj-card-heading-weight` で変えます。効くのは `h1`〜`h6`・`strong`・`b` です。文字をそのまま渡したときや、見出しの横の補足には効きません。指定しないときは、`h2` などはまわりと同じ太さ、`strong`・`b` は太字です。

## CSS 変数

- `--vj-card-padding`: カードの余白（既定 `calc(var(--vj-spacing) * 4)`）
- `--vj-card-radius`: カードの角丸（既定 `var(--vj-radius-card)`）
- `--vj-card-shadow`: カードの影（既定 `var(--vj-shadow-sm)`）
- `--vj-card-sticky-bg`: 固定したヘッダー・フッターの背景（既定 `var(--vj-color-surface)`）
- `--vj-card-sticky-offset`: 固定したヘッダーの位置（既定 `0`）
- `--vj-card-heading-weight`: ヘッダーの見出しの太さ（h1〜h6・strong・b）（既定 `inherit（strong・b は bolder）`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-card`: `Card` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 関連する情報（1 件の詳細、フォームの 1 まとまり）を 1 つの面にまとめる。
- 見出しは `header`、操作のボタンは `footer` に置く。
- 長いフォームでは `stickyFooter` で、保存のボタンを画面の下に見せ続ける。

**しない**

- カードの中に、さらにカードを入れ子にする。区切りは見出しや余白で表す。
- カード全体をリンクやボタンにする（中のリンクと操作が押しにくくなる）。
- 余白をそろえるためだけに使う。並べ方は [Stack](./stack.md) / [Grid](./grid.md)。
