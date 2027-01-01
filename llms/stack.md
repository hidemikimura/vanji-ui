# Stack・Grid

`Stack` は、子を同じ間隔で縦（または横）に並べます。フォームの項目・ボタンの並び・カードの中身など、余白をそろえたいところに使います。`Grid` は、子を同じ間隔の格子に並べます。数字のカード・カードの一覧・2 列のフォームなどに使います。どちらも、第 2 引数に子の配列を渡します。

間隔（`gap`）は、余白の基準 `--vj-spacing`（既定 4px）の何倍かで指定します。既定は 4（16px）です。よく使うのは、2（8px・ボタンの並び）、4（16px・フォームの項目）、6（24px・まとまりの間）です。ページ全体の密度を `--vj-spacing` で変えると、間隔も一緒に変わります（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

並べるだけの箱（`<div>`）なので、意味（リスト・ランドマーク）は持ちません。

```ts
import { Grid, Stack } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

並べるだけなので、名前は要りません。

## よくある誤り

### gap に CSS の長さを渡す

`gap` は 4px の何倍かの数です。`gap: 16` は 64px になります。

誤り（型エラーになる）:

```ts
Stack({ gap: '16px' }, ['a', 'b']);
```

正しい:

```ts
Stack({ gap: 4 }, ['a', 'b']);
```

### 向きを row / column で指定する

誤り（型エラーになる）:

```ts
Stack({ direction: 'row' }, ['a', 'b']);
```

正しい:

```ts
Stack({ direction: 'horizontal' }, ['a', 'b']);
```

## 例

### 縦に並べる・横に並べる（gap は 4px の何倍か）

```ts
import { Button, Field, Input, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 4 }, [
    Field({ label: '店舗の名前' }, f => Input({ ...f, value: '渋谷店' })),
    Field({ label: '電話番号' }, f => Input({ ...f, type: 'tel', value: '03-1234-5678' })),
    Stack({ direction: 'horizontal', gap: 2 }, [Button({ variant: 'primary' }, '保存'), Button({}, 'キャンセル')]),
  ]);
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Grid(props: GridProps = {}, children?: Content): Renderable // 子を同じ間隔の格子に並べる。
Stack(props: StackProps = {}, children?: Content): Renderable // 子を同じ間隔で縦（または横）に並べる。
```

### GridProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `columns` | `MaybeReactive<number>` | 追従 | 列の数（既定 1）。minColumnWidth があればそちらが優先。 |
| `minColumnWidth` | `MaybeReactive<string \| undefined>` | 追従 | 列の最小幅（'12rem' など）。幅に合わせて列の数が変わる。 |
| `gap` | `MaybeReactive<number>` | 追従 | 間隔（4px の何倍か）。既定 4。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### StackProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `direction` | `MaybeReactive<'vertical' \| 'horizontal'>` | 追従 | 並べる向き（既定 vertical）。 |
| `gap` | `MaybeReactive<number>` | 追従 | 間隔（4px の何倍か）。2 = ボタンの並び、4 = フォームの項目、6 = まとまりの間。既定 4。 |
| `align` | `'start' \| 'center' \| 'end' \| 'stretch' \| 'baseline'` | 作成時 | 並びと直角の向きのそろえ方（既定は stretch）。 |
| `justify` | `'start' \| 'center' \| 'end' \| 'between'` | 作成時 | 並びの向きのそろえ方（既定 start）。between で両端に分ける。 |
| `wrap` | `boolean` | 作成時 | 入りきらないとき折り返す（横の並びで使う）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type StackAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
type StackDirection = 'vertical' | 'horizontal';
type StackJustify = 'start' | 'center' | 'end' | 'between';
```

## Stack

- `direction` の既定は `'vertical'` です。`direction`・`gap` は、シグナル・getter を渡すと切り替えられます。
- 縦の並びでは、子は既定で横幅いっぱいに広がります（`align` を省いたとき）。ボタンなどを広げたくないときは `align: 'start'` にします。
- 横の並びで入りきらないときは、`wrap: true` で折り返します。

## Grid

- `minColumnWidth`（`'12rem'` など）を渡すと、その幅を下回らない範囲で、入るだけの列に並べます。画面の幅に合わせて列の数が変わり、狭い画面では 1 列になります。単位は `px`・`rem`・`em`・`ch`・`%` です（ほかの書き方は無視されます）。
- `columns` で列の数を決めます（既定 1）。`minColumnWidth` があれば、そちらを優先します。`columns` だけのときは、狭い画面でも列の数は変わりません。
- `columns`・`minColumnWidth`・`gap` は、シグナル・getter を渡すと切り替えられます。

## 公開クラス

- `vj-stack`: `Stack` のいちばん外側の要素
- `vj-grid`: `Grid` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- フォームの項目・ボタンの並び・カードの中身を、`Stack` で同じ間隔に並べる。
- 間隔は `gap`（4px の何倍か）で決める。2 = ボタンの並び、4 = フォームの項目、6 = まとまりの間。
- 見出しと操作を両端に分けるときは `direction: 'horizontal'` と `justify: 'between'`。
- カードの一覧・数字のカードは `Grid` の `minColumnWidth` で並べる（狭い画面では 1 列になる）。

**しない**

- `style` の `margin` や `gap` を場所ごとに書いて、間隔をばらばらにする。
- 行と列に意味のあるデータ（一覧）を `Grid` で並べる。それは [Table](./table.md)。
- 並べるだけの `Stack`・`Grid` に、リストや見出しの意味を期待する（必要なら外側に `<ul>` や `<section>`）。
