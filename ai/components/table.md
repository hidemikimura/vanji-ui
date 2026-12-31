---
examples: [table/selectable, table/disabled, table/states]
---

## 責任の範囲

| すること | 部品 | 呼び出し側 |
| --- | --- | --- |
| 列の定義 | `columns` を最初に 1 回だけ読む | 利用者が列を変えられるようにするなら、`columnState` に `createColumns`（data-table）の戻り値を渡す |
| 並べ替え | 見出しのボタンと `aria-sort`、次の並び順（`sort`・`onSort`。複数の列は `sorts`・`onSortsChange`） | **行を並べ替える**（`sortRows` か、サーバー） |
| ページ送り | しない | `Pagination` を置き、行を切り出す。条件を変えたら 1 ページ目に戻す |
| 選択 | チェックボックス、Shift での範囲選択、`selected`（キーの配列） | ページ・検索・テナントを変えたときに消すかを決める。「すべて選択」は、`rows` に渡した行だけが対象。ページをまたぐなら `createSelection`（data-table） |
| 読み込み中 | `loading` でスピナーと `aria-busy`。**操作は止めない** | 止めるなら `disabled` も渡す |
| 操作の抑止 | `disabled` で、選択・並べ替え・`onRowClick` を止める。フォーカスは残る | セル内のボタンにも `disabled` を渡す。処理の先頭でも止める |
| 空・誤り | 行がないとき `empty` | 読み込みの失敗・権限不足は、表の代わりに EmptyState や Alert を出す |

## 名前の付け方

表は `label`。行は `rowHeader: true` の列の値が名前になり、チェックボックスは「（その値） を選択」と読み上げられます。

## よくある誤り

### 行を、呼んでから渡す

```ts wrong
const rows = signal([{ id: 1, name: '山田' }]);
Table({ columns: [{ key: 'name', header: '名前' }], rows: rows() });
```

```ts right
const rows = signal([{ id: 1, name: '山田' }]);
Table({ columns: [{ key: 'name', header: '名前' }], rows });
```

### 並び順だけを渡して、行を並べ替えない

```ts wrong
const rows = signal([{ id: 1, name: '山田' }]);
const sort = signal<SortState | null>(null);
Table({ columns: [{ key: 'name', header: '名前', sortable: true }], rows, sort });
```

```ts right
const rows = signal([{ id: 1, name: '山田' }]);
const sort = signal<SortState | null>(null);
const sorted = computed(() => sortRows(rows(), sort()));
Table({ columns: [{ key: 'name', header: '名前', sortable: true }], rows: sorted, sort });
```

### loading だけで、操作を止めたつもりになる

```ts wrong
const loading = signal(true);
Table({ columns: [{ key: 'name', header: '名前' }], rows: [{ id: 1, name: '山田' }], selectable: true, loading });
```

```ts right
const loading = signal(true);
Table({ columns: [{ key: 'name', header: '名前' }], rows: [{ id: 1, name: '山田' }], selectable: true, loading, disabled: loading });
```

### 列を title / render / dataIndex で書く

```ts type-error
Table({ rows: [{ id: 1, name: '山田' }], columns: [{ dataIndex: 'name', title: '名前', render: (row: { name: string }) => row.name }] });
```

```ts right
Table({ rows: [{ id: 1, name: '山田' }], columns: [{ key: 'name', header: '名前', cell: row => row.name }] });
```
