# Skeleton

`Skeleton` は、読み込み中に、あとから出る内容と同じ形の面を出し、内容が出たときに画面がずれないようにします。

- `variant`: `text`（文字の行。既定。`lines` で行の数、2 行以上なら最後の行は短い）・`rect`（四角。既定の高さ 4rem）・`circle`（丸。既定 2.5rem）。
- 大きさは `width`・`height`（`'10rem'` などの CSS の長さ）で変えます。`text` では `height` が 1 行の高さです。
- **読み上げには出ません**（飾り）。読み込み中であることは、包む要素に `aria-busy="true"` を付け、[Spinner](./spinner.md) などで伝えます。
- 「視差効果を減らす」設定では点滅しません。

```ts
import { Skeleton } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

読み上げません。読み込み中は、領域に `aria-busy` と `role="status"` の文字で伝えます。

## 例

### 読み込み中のカード（包む要素に aria-busy、読み込み中は Spinner で伝える）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Avatar, Button, Card, Skeleton, Spinner, Stack } from '@hidemikimura/vanji-ui';

const LOAD_MS = 1500;

const placeholder = () =>
  html`<div>
    ${Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [Skeleton({ variant: 'circle' }), Skeleton({ width: '10rem' })])}
    <div style="margin-top: 1rem">${Skeleton({ lines: 3 })}</div>
  </div>`;

const profile = () =>
  html`<div>
    ${Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [Avatar({ name: '佐藤 花子', size: 'lg', decorative: true }), html`<strong>佐藤 花子</strong>`])}
    <p style="margin: 1rem 0 0">営業部 第二課。関東の法人のお客様を担当し、問い合わせの一次対応と見積もりの作成を受け持ちます。</p>
  </div>`;

export default () => {
  const loading = signal(true);
  const reload = () => {
    loading.set(true);
    setTimeout(() => loading.set(false), LOAD_MS);
  };
  reload();
  return Stack({ gap: 3 }, [
    html`<div aria-busy=${loading() ? 'true' : 'false'}>
      ${Card(
        { header: () => (loading() ? Spinner({ size: 'sm', label: 'プロフィールを読み込み中' }) : html`<strong>プロフィール</strong>`) },
        () => (loading() ? placeholder() : profile()),
      )}
    </div>`,
    html`<div>${Button({ size: 'sm', disabled: loading, onClick: reload }, '読み込み直す')}</div>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Skeleton(props: SkeletonProps = {}): Renderable // 読み込み中に、あとから出る内容と同じ形の仮の面を出す（読み上げない）。
```

### SkeletonProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `variant` | `'text' \| 'rect' \| 'circle'` | 作成時 | text: 文章の行、rect: 四角、circle: 丸（アバターなど）。 |
| `lines` | `number` | 作成時 | text の行の数（1〜20）。 |
| `width` | `string` | 作成時 | 幅（CSS の長さ）。 |
| `height` | `string` | 作成時 | 高さ（CSS の長さ）。text では 1 行の高さ。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

## 注意

- props はすべて固定値です。読み込みが終わったら、`Skeleton` ごと本当の内容に差し替えます（上の例は getter の中身で切り替えています）。
- `lines` は 1〜20 に丸めます。

## CSS 変数

- `--vj-skeleton-width`: 仮の表示の幅（既定 `100%`）
- `--vj-skeleton-height`: 仮の表示の高さ（既定 `0.75rem`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-skeleton`: `Skeleton` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 一覧・カード・文章など、形の決まった内容の読み込み中に、同じ形で置く。
- 包む要素に `aria-busy="true"` を付け、読み込み中であることは [Spinner](./spinner.md) や文字で伝える。
- あとから出る内容と、大きさ（行の数・高さ）をそろえる。

**しない**

- 読み込み中であることを、仮の表示だけで伝えようとする（読み上げには出ない）。
- 長く終わらない処理や、失敗したあとも出し続ける。
- 形の分からない内容に、適当な形で置く。それは [Spinner](./spinner.md)。
