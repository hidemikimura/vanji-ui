# Pagination

`Pagination` は、一覧のページを切り替えます。今のページは `page`（1 から）で、`aria-current="page"` で伝わります。

```ts
import { Pagination, pageRange } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

nav の名前は `label`（既定「ページネーション」）。ボタンは「N ページ目」「前のページ」「次のページ」。

## よくある誤り

### ページを 0 から数える、絞り込みのあとにページを戻さない

`page` は 1 からです。検索・絞り込み・件数を変えたら、呼び出し側で 1 に戻します。行の切り出し（または、サーバーへの依頼）も呼び出し側の役目です。

誤り（型は通るが、動きが違う）:

```ts
const page = signal(0);
Pagination({ page, total: 46, pageSize: 10 });
```

正しい:

```ts
const page = signal(1);
const keyword = signal('');
const search = (text: string) => batch(() => (keyword.set(text), page.set(1)));
Pagination({ page, total: 46, pageSize: 10 });
```

## 例

### 基本（件数の表示つき）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Pagination, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const page = signal(1);
  const small = signal(7);
  return Stack({ gap: 4 }, [
    html`<p>${page()} ページ目を表示しています。</p>`,
    Pagination({ page, total: 243, pageSize: 20 }),
    Pagination({ page: small, totalPages: 13, size: 'sm', label: 'ページネーション（小）' }),
  ]);
};
```

### 一覧と組み合わせる（ページを変えたら一覧の先頭へ）

```ts
import { computed, html, signal } from '@hidemikimura/vanji';
import { Pagination, Stack, Table } from '@hidemikimura/vanji-ui';

interface Order {
  id: number;
  customer: string;
  total: string;
}
const PAGE_SIZE = 5;
const NAMES = ['山田 太郎', '佐藤 花子', '鈴木 一郎', '高橋 美咲', '田中 健'];
const orders: Order[] = Array.from({ length: 23 }, (_, i) => ({
  id: 1001 + i,
  customer: NAMES[i % NAMES.length]!,
  total: `¥${((i * 3719) % 20000 + 1200).toLocaleString()}`,
}));

export default () => {
  const page = signal(1);
  const rows = computed(() => orders.slice((page() - 1) * PAGE_SIZE, page() * PAGE_SIZE));
  let list!: HTMLElement;
  return Stack({ gap: 4 }, [
    html`<div tabindex="-1" style="outline: none" ref=${(el: HTMLElement) => (list = el)}>
      ${Table({
        label: '注文',
        rows,
        columns: [
          { key: 'id', header: '注文番号', cell: row => `#${row.id}` },
          { key: 'customer', header: '顧客', rowHeader: true },
          { key: 'total', header: '金額', align: 'end' },
        ],
      })}
    </div>`,
    Pagination({
      page,
      total: orders.length,
      pageSize: PAGE_SIZE,
      label: '注文のページ',
      onChange: () => list.focus(),
    }),
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Pagination(props: PaginationProps): Renderable // ページの切り替え。
pageRange(current: number, total: number, siblings: number): PageEntry[] // 出すページ番号の並び（多いときは … で省く）。
```

### PaginationProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `page` | `MaybeReactive<number>` | 双方向 | **必須** 今のページ（1 から）。書き込めるシグナルを渡すと双方向（固定値は最初のページ。hrefTemplate のときは固定のまま）。 |
| `totalPages` | `MaybeReactive<number \| undefined>` | 追従 | 全ページ数。省略すると total と pageSize から求める。 |
| `total` | `MaybeReactive<number \| undefined>` | 追従 | 全件数。あると「N 件中 a〜b 件」を出す。 |
| `pageSize` | `number` | 作成時 | 1 ページの件数（既定 20）。 |
| `siblingCount` | `number` | 作成時 | 今のページの前後に出すページ数（既定 1）。 |
| `hrefTemplate` | `string` | 作成時 | 指定するとリンクになる。{page} がページ番号に置き換わる（'?page={page}'）。 |
| `size` | `'sm' \| 'md' \| 'lg'` | 作成時 | 大きさ（既定 md）。 |
| `disabled` | `MaybeReactive<boolean>` | 追従 | ページの切り替えを止める（通信中など）。フォーカスは残る。 |
| `label` | `string` | 作成時 | nav の名前（既定「ページネーション」）。1 ページに 2 つ置くときは変える。 |
| `onChange` | `(page: number, event: MouseEvent) => void` | コールバック | ページが押されたとき。リンク（hrefTemplate）のときは event.preventDefault() で移動を止められる。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type PageEntry = number | 'ellipsis';
```

## ボタンとリンク

既定は**ボタン**です。押すと、`page` に渡した書き込めるシグナルが書き換わり、`onChange(page, event)` が呼ばれます。読み取り専用の getter を渡したときは、`onChange` で受け取って自分で変えます。固定値は最初のページです。

サーバーがページを描く場合や、URL にページ番号を残したい場合は、**`hrefTemplate`**（`{page}` がページ番号に置き換わる）を渡すと、ふつうのリンクになります。このときも `page` の書き換えと `onChange` はありますが、移動は止めません（止めるときは `onChange` の中で `event.preventDefault()`）。[Router](./router.md) を使うアプリでは、このリンクがそのままアプリの中の移動になります。

## 注意

- 番号が多いときは、先頭・末尾・今のページの前後だけを出し、間を「…」で省きます（出す項目の数は一定なので、押しても並びの幅がほとんど変わりません）。前後の数は `siblingCount`（既定 1）で変えます。
- 最初 / 最後のページでは、「前のページ」/「次のページ」が無効になります。
- ボタンの名前は「N ページ目」「前のページ」「次のページ」です（読み上げ用）。
- 1 つのページに複数置くときは、`label` で名前を変えます（同じ名前の `nav` が並ぶと、支援技術で区別できません）。
- 押したあともボタンは作り直さないので、フォーカスは押したボタンに残ります。一覧を見せ直すときは、一覧の先頭へフォーカスを移します（上の「一覧と組み合わせる」の例）。
- 通信中などに止めるときは、`disabled` に true になるシグナルか getter を渡します。ボタンもリンクも押せなくなりますが、フォーカスは残ります。
- `page` が範囲の外のときは、1 か最後のページとして扱います。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Tab / Shift + Tab | ページの番号・前・次を順に移動（無効のものは飛ばす） |
| Enter / Space | そのページへ（リンクのときは Enter だけ） |

## カスタマイズ

ボタンの影は `--vj-pagination-shadow`（既定 `--vj-shadow-sm`）で変えられます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

## CSS 変数

- `--vj-pagination-shadow`: ページ送りのボタンの影（既定 `var(--vj-shadow-sm)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-pagination`: `Pagination` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 一覧の下に置き、ページを移動させる。全件数は `total` と `pageSize` で渡す。
- サーバーで描くページや、URL にページ番号を残したいときは `hrefTemplate`（`'?page={page}'`）でリンクにする。
- ページを変えたら、一覧の先頭へフォーカス（とスクロール）を戻す。

**しない**

- 数件しかない一覧に置く（1 ページで足りるなら出さない）。
- 1 つのページに複数置くとき、`label` で名前を変えない。
- 読み取り専用の getter を `page` に渡したのに、`onChange` で値を変えない（押しても変わらない）。
