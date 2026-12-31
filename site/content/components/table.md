---
title: Table
category: 表示
order: 12
description: 列の定義と行のデータから作る表（並べ替え・行の選択・仮想スクロール）
---

`Table` は、行と列に意味のあるデータ（注文・ユーザーの一覧など）を出す表です。中身は HTML に書かず、**列の定義**（`columns`）と**行のデータの配列**（`rows`）を渡します。描かれるのはネイティブの `<table>` なので、スクリーンリーダーには本物の表として伝わります。

```ts
Table({
  label: '注文',
  columns: [
    { key: 'id', header: '注文番号', sortable: true, rowHeader: true },
    { key: 'amount', header: '金額', align: 'end', cell: row => `¥${row.amount}` },
  ],
  rows: orders, // シグナルでもよい
});
```

- 列の `key` は、行のデータのプロパティ名です。`cell` がなければ `row[key]` をそのまま出します。`cell` では文字のほか、[Badge](../badge/) やリンクなどのノードを返せます。
- 行は `rowKey`（既定 `'id'`）で区別します。`rows` にシグナルを渡すと、差し替えた行だけが描き直されます（行は新しいオブジェクトに置き換えます）。
- 表には `label` で名前を付けます。

## 使い方

::example table/basic

::example table/selectable

::example table/states

## 並べ替え

列に `sortable: true` を付けると、見出しがボタンになります。押すと、`sort` に渡した書き込めるシグナルに次の並び順（`{ key, direction }`）が書かれ、`onSort` が呼ばれます。同じ列なら昇順 ⇄ 降順、別の列なら昇順からです（`nextSort`）。並んでいる列の見出しには `aria-sort` が付きます。

**行を並べ替えるのはアプリです。** `sortRows(rows, sort)` が並べ替えた新しい配列を返すので、`computed` にして `rows` に渡します。数値・日付は大小で、文字は日本語の順（数字は数の大きさ）で比べ、空の値は常に最後になります。

```ts
const sort = signal<SortState | null>(null);
const rows = computed(() => sortRows(orders, sort()));
Table({ columns, rows, sort });
```

サーバーで並べ替えるときは、`onSort` で問い合わせて、結果を `rows` のシグナルに入れます。

### 複数の列で並べ替える

`sort` の代わりに、配列のシグナルを `sorts` に渡します（先頭が優先）。見出しを押すとその列だけになり、**Shift を押しながら押すと、列を足す → 向きを変える → 外す**になります。`sortRows` は配列も受け取ります。

```ts
const sorts = signal<readonly SortState[]>([]);
const rows = computed(() => sortRows(orders, sorts()));
Table({ columns, rows, sorts });
```

タッチの画面では Shift を押せないので、[Data Table](../data-table/) の `SortSettings` も置きます。

## 行の選択

`selectable: true` で、行頭にチェックボックスの列が出ます。選んでいる行のキーは `selected` に入ります（書き込めるシグナルを渡すと双方向。`onSelectionChange` でも受け取れます）。

- 見出しのチェックボックスは「すべての行を選択」です。一部だけ選んでいるときは、中間の状態になります。
- **Shift を押しながらクリック**すると、前にクリックした行からの範囲を、まとめて付け外しします。
- 各行のチェックボックスの名前は「(行見出しの列の値) を選択」です。`rowHeader: true` の列（なければ最初の列）の値を使います。
- 選んでいる行は、背景の色が変わります。

「すべての行を選択」が対象にするのは、`rows` に渡した行だけです。付けると選択はその行だけに置き換わり、外すと空になります。ページを分けているときは、ページや条件を変えるたびに `selected` を空にするのが安全です。ページをまたいで選ぶときや、検索条件に一致する全件を選ぶときは、[Data Table](../data-table/) の `createSelection` を使います。

## 操作を止める

通信中などに表の操作を止めるときは、`disabled` に true になるシグナルか getter を渡します。`loading` とは別なので、「読み込み中を見せながら、選択は続けられる」表も作れます。

::example table/disabled

- 止まるのは、行の選択・すべて選択・並べ替え・`onRowClick` です。マウスでもキーボードでも止まります。
- チェックボックスと見出しのボタンには `aria-disabled` が付きます。ネイティブの `disabled` と違い、**フォーカスは外れません**。戻すと、同じ場所から続けられます。
- **セルに自分で置いたボタンやリンクは止まりません。** 詳細を開くリンクなど、使えてよいものがあるためです。止めるものには、同じシグナルを `Button({ disabled: busy })` のように渡します。
- `inert` で囲む方法は、フォーカスが外れ、読み上げからも表が消えるので、通信中の抑止には向きません。
- 画面の操作を止めても、二重送信が必ず防げるわけではありません。処理の先頭でも `if (busy()) return;` で止めます。

## データが多いとき（仮想スクロール）

`rowHeight`（1 行の高さ、px）を渡すと、**見えている行とその前後だけ**を描きます。数万行でも軽く動きます。

::example table/virtual

- **行の高さはすべて同じ**です。長い文字は 1 行に収めて省略します。列の幅も固定になるので、`width` で決めておきます。
- 表の高さは `maxHeight`（既定 `var(--vj-table-max-height, 24rem)`）で、見出しは上に固定されます。
- 並べ替え・すべて選択・Shift の範囲選択は、描いていない行も含めたデータの並びで行います。
- 行の総数と各行の位置は、`aria-rowcount` / `aria-rowindex` で伝わります。
- 行の中にフォーカスがあるときは、その行が範囲の外へスクロールしても描いたままにします（フォーカスが外れないように）。
- **ページ内検索（Ctrl+F）は、描いている行だけ**にかかります。探す必要があるなら、表の上に絞り込みの入力欄を置きます。

## 注意

- `columns` は最初の 1 回だけ読みます。利用者が列の表示・順序・幅・固定を変えられるようにするには、[Data Table](../data-table/) の `createColumns` を `columnState` に渡します。
- `stickyHeader` は、`maxHeight` で表の高さを決めたときに、見出しを上に残します。
- `loading` の間は、表の上にスピナーを重ね、`aria-busy` を付けます。**操作は止めません**（止めるのは `disabled`）。行がないとき（読み込み中でないとき）は `empty`（既定「データがありません」）を出します。
- `onRowClick` を渡すと、行を押したときに呼ばれます（選択のチェックボックスを押したときは呼ばれません）。キーボードでは届かないので、詳細へのリンクやボタンもセルに置きます。
- セルの結合（`colspan` / `rowspan`）はできません。

## Do / Don't

::dos table

## API

::api TableProps

### TableColumn

::api TableColumn
