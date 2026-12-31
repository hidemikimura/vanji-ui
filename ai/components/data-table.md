---
examples: [data-table/selection, data-table/virtual]
---

## 責任の範囲

| すること | 部品 | 呼び出し側 |
| --- | --- | --- |
| 表を描く | `Table`（`@hidemikimura/vanji-ui`） | `columns` と `columnState` に、同じ列の定義を渡す |
| 列の設定の保存 | `columns.layout()` を JSON にできる | 保存先（端末・サーバー）と、保存する時期 |
| 並べ替え・検索・ページ分け | 要求をまとめる（`createTableQuery`） | サーバーか `sortRows` で実際に並べ替える。通信は `resource` |
| 選択 | ページ・条件・テナントが変わったときの扱い | `owner` と `query` を正しく渡す |
| 一括操作の対象と権限 | しない | **サーバーが検索し直して決める** |

## 値の渡し方

- `query.page` と `query.sorts` は、**書き込めるシグナル**です。`Pagination({ page: query.page })`・`Table({ sorts: query.sorts })` と、呼ばずに渡します。
- `total` と `disabled` には、固定値・getter・シグナルを渡せます。変わる値なので、`total: () => list.data()?.total ?? 0` のように getter で渡します。
- `selection.bind(() => キー)` の戻り値は、`Table` に広げます。引数は getter です。
- `createColumns` の `initial`、`Table` の `columnState` は、作るときに 1 回だけ読みます。あとから設定を入れ替えるのは `columns.load(data)` です。

## よくある誤り

### 行のキーを、呼んでから渡す

```ts type-error
const rows = signal([{ id: 1, name: '山田' }]);
const selection = createSelection({ owner: () => 'a', query: () => ({}) });
Table({ columns: [{ key: 'name', header: '名前' }], rows, selectable: true, ...selection.bind(rows().map(r => r.id)) });
```

```ts right
const rows = signal([{ id: 1, name: '山田' }]);
const selection = createSelection({ owner: () => 'a', query: () => ({}) });
Table({ columns: [{ key: 'name', header: '名前' }], rows, selectable: true, ...selection.bind(() => rows().map(r => r.id)) });
```

### 列の設定を渡し忘れる

```ts wrong
const COLUMNS = [{ key: 'name', header: '名前' }];
const columns = createColumns<{ id: number; name: string }>(COLUMNS);
html`${ColumnSettings({ columns })}${Table({ columns: COLUMNS, rows: [{ id: 1, name: '山田' }] })}`; // 設定を変えても、表は変わらない
```

```ts right
const COLUMNS = [{ key: 'name', header: '名前' }];
const columns = createColumns<{ id: number; name: string }>(COLUMNS);
html`${ColumnSettings({ columns })}${Table({ columns: COLUMNS, columnState: columns, rows: [{ id: 1, name: '山田' }] })}`;
```

### 選択の条件に、テナントを入れない

```ts wrong
const tenant = signal('a');
const keyword = signal('');
createSelection({ owner: () => '', query: () => keyword() }); // テナントを変えても、前の選択が残る
```

```ts right
const tenant = signal('a');
const keyword = signal('');
createSelection({ owner: () => tenant(), query: () => keyword() });
```

## サーバー側の一括操作

```ts right
// POST /api/applicants/bulk（サーバー）。画面の件数や id は、目安として扱う
type Row = { id: string; status: string };
const bulk = (body: SelectionRequest<{ status: string }>, session: { canBulk: boolean }, inTenant: readonly Row[]) => {
  if (!session.canBulk) return { status: 403 };
  const { selection, expectedCount } = body; // 本物では、先に形・条件・id の数を確かめる
  const targets = selection.mode === 'all' ? inTenant.filter(r => r.status === selection.query.status && !selection.except.includes(r.id)) : inTenant.filter(r => selection.keys.includes(r.id));
  if (targets.length !== expectedCount) return { status: 409 };
  return { status: 200, changed: targets.length };
};
```

## テスト

- 列の幅は `getByRole('separator', { name: '名前 の列の幅' })` にフォーカスして矢印キーで変え、`aria-valuenow` を見ます。
- 「1 ページ目を選ぶ → 一致する全件を選ぶ → 2 ページ目で 1 件外す → 件数」「条件を変えると選択が消える」「列の設定 → 再読み込み」を確かめます。
- 仮想スクロールでは、描いている行の数（DOM）と、データの件数（`aria-rowcount`）を分けて確かめます。
