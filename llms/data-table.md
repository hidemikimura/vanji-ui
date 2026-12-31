# Data Table（表の拡張）

[Table](./table.md) に足して使う、状態と部品です。**表そのものは、いつもの `Table`** です。必要なものだけを `@hidemikimura/vanji-ui/data-table` から読み込みます。

| したいこと | 使うもの |
| --- | --- |
| 列の表示・順序・幅・固定と、その保存 | `createColumns` ＋ `Table({ columnState })`、画面は `ColumnSettings` |
| 複数の列で並べ替える | `Table({ sorts })`（本体の機能）、画面は `SortSettings` |
| サーバーで検索・並べ替え・ページ分け | `createTableQuery` |
| ページをまたぐ選択・検索条件に一致する全件の選択 | `createSelection`、画面は `SelectionBar` |

```ts
import { createColumns, ColumnSettings, SortSettings, createTableQuery, createSelection, SelectionBar, tableText } from '@hidemikimura/vanji-ui/data-table';
```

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

誤り（型エラーになる）:

```ts
const rows = signal([{ id: 1, name: '山田' }]);
const selection = createSelection({ owner: () => 'a', query: () => ({}) });
Table({ columns: [{ key: 'name', header: '名前' }], rows, selectable: true, ...selection.bind(rows().map(r => r.id)) });
```

正しい:

```ts
const rows = signal([{ id: 1, name: '山田' }]);
const selection = createSelection({ owner: () => 'a', query: () => ({}) });
Table({ columns: [{ key: 'name', header: '名前' }], rows, selectable: true, ...selection.bind(() => rows().map(r => r.id)) });
```

### 列の設定を渡し忘れる

誤り（型は通るが、動きが違う）:

```ts
const COLUMNS = [{ key: 'name', header: '名前' }];
const columns = createColumns<{ id: number; name: string }>(COLUMNS);
html`${ColumnSettings({ columns })}${Table({ columns: COLUMNS, rows: [{ id: 1, name: '山田' }] })}`; // 設定を変えても、表は変わらない
```

正しい:

```ts
const COLUMNS = [{ key: 'name', header: '名前' }];
const columns = createColumns<{ id: number; name: string }>(COLUMNS);
html`${ColumnSettings({ columns })}${Table({ columns: COLUMNS, columnState: columns, rows: [{ id: 1, name: '山田' }] })}`;
```

### 選択の条件に、テナントを入れない

誤り（型は通るが、動きが違う）:

```ts
const tenant = signal('a');
const keyword = signal('');
createSelection({ owner: () => '', query: () => keyword() }); // テナントを変えても、前の選択が残る
```

正しい:

```ts
const tenant = signal('a');
const keyword = signal('');
createSelection({ owner: () => tenant(), query: () => keyword() });
```

## サーバー側の一括操作

正しい:

```ts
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

## 例

### 列の表示・順序・幅・固定と、複数の列での並べ替え

```ts
import { computed, effect, html, signal } from '@hidemikimura/vanji';
import { Popover, Button, sortRows, Stack, Table, type SortState } from '@hidemikimura/vanji-ui';
import { ColumnSettings, createColumns, SortSettings, type ManagedColumn } from '@hidemikimura/vanji-ui/data-table';

interface Order {
  id: number;
  customer: string;
  amount: number;
  status: string;
  owner: string;
}
const ORDERS: Order[] = Array.from({ length: 8 }, (_, i) => ({ id: 1001 + i, customer: ['青葉商事', '港北システム', 'みなと監査'][i % 3]!, amount: ((i * 7919) % 90) * 1000, status: i % 2 ? '出荷済み' : '準備中', owner: ['佐藤', '鈴木'][i % 2]! }));
const COLUMNS: ManagedColumn<Order>[] = [
  { key: 'id', header: '注文番号', width: '8rem', rowHeader: true, required: true, pinned: 'start', sortable: true },
  { key: 'customer', header: '顧客', width: '12rem', sortable: true },
  { key: 'amount', header: '金額', width: '8rem', align: 'end', sortable: true, cell: row => `¥${row.amount.toLocaleString('ja-JP')}` },
  { key: 'status', header: '状態', width: '8rem', sortable: true },
  { key: 'owner', header: '担当者', width: '8rem', hidden: true },
];
const STORAGE_KEY = 'docs.orders.columns';
const saved = (): unknown => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return undefined; // 壊れていれば、定義のとおりにする
  }
};

export default () => {
  const columns = createColumns(COLUMNS, { initial: saved() });
  effect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(columns.layout())));
  const sorts = signal<readonly SortState[]>([{ key: 'status', direction: 'ascending' }]);
  const rows = computed(() => sortRows(ORDERS, sorts()));
  return html`<div>
    ${Popover({ heading: '表の設定', trigger: Button({ size: 'sm' }, '表の設定') }, Stack({ gap: 6 }, [ColumnSettings({ columns }), SortSettings({ columns: COLUMNS, sorts })]))}
    ${Table({ label: '注文', columns: COLUMNS, columnState: columns, rows, sorts })}
  </div>`;
};
```

### サーバー側の検索・ページ分けと、検索条件に一致する全件の選択

```ts
import { html, signal } from '@hidemikimura/vanji';
import { resource } from '@hidemikimura/vanji/app';
import { Button, Field, Pagination, Select, Table, toast } from '@hidemikimura/vanji-ui';
import { createSelection, createTableQuery, SelectionBar, type SelectionRequest, type TableRequest } from '@hidemikimura/vanji-ui/data-table';

interface Query {
  status: string;
}
const DATABASE = Array.from({ length: 57 }, (_, i) => ({ id: i + 1, name: `応募者 ${i + 1}`, status: i % 3 ? 'new' : 'hired' }));
const matching = ({ status }: Query) => DATABASE.filter(row => !status || row.status === status);

/** モックのサーバー。一括操作の対象は、送られた件数を信用せず、条件で検索し直して決める。 */
const api = {
  async list({ scope, page, pageSize }: TableRequest<Query>) {
    await new Promise(resolve => setTimeout(resolve, 200));
    const found = matching(scope);
    return { rows: found.slice((page - 1) * pageSize, page * pageSize), total: found.length };
  },
  async archive({ selection, expectedCount }: SelectionRequest<Query>) {
    const targets = selection.mode === 'all' ? matching(selection.query).filter(row => !selection.except.includes(row.id)) : DATABASE.filter(row => selection.keys.includes(row.id));
    if (targets.length !== expectedCount) throw new Error('対象の件数が変わりました');
    return targets.length;
  },
};

export default () => {
  const status = signal('');
  const query = createTableQuery<Query>({ scope: () => ({ status: status() }), pageSize: 10 });
  const list = resource(() => query.request(), request => api.list(request), { keepData: () => true });
  const rows = () => list.data()?.rows ?? [];
  const total = () => list.data()?.total ?? 0;
  const loading = () => list.status() !== 'ready';
  const selection = createSelection<Query>({ owner: () => 'tenant-1', query: () => ({ status: status() }) });
  const archive = async () => {
    try {
      toast.success(`${await api.archive(selection.request(total()))} 件を保管しました`);
      selection.clear();
    } catch (error) {
      toast.danger((error as Error).message);
    }
  };
  return html`<div>
    ${Field({ label: '状態' }, f => Select({ ...f, value: status, options: [{ value: '', label: 'すべて' }, { value: 'new', label: '未対応' }, { value: 'hired', label: '採用' }] }))}
    ${SelectionBar({ selection, total, disabled: loading }, Button({ size: 'sm', disabled: () => loading() || selection.isEmpty(total()), onClick: () => void archive() }, '保管する'))}
    ${Table({
      label: '応募者',
      columns: [{ key: 'name', header: '名前', rowHeader: true }, { key: 'status', header: '状態' }],
      rows,
      selectable: true,
      ...selection.bind(() => rows().map(row => row.id)),
      loading,
      disabled: loading,
    })}
    ${Pagination({ page: query.page, total, pageSize: 10, disabled: loading })}
  </div>`;
};
```

### 10,000 行の仮想スクロールと、固定した列・幅の変更・複数の列での並べ替え

```ts
import { computed, html, signal } from '@hidemikimura/vanji';
import { sortRows, Table, type RowKey, type SortState } from '@hidemikimura/vanji-ui';
import { createColumns, type ManagedColumn } from '@hidemikimura/vanji-ui/data-table';

interface Log {
  id: number;
  level: string;
  message: string;
  user: string;
  ms: number;
}
const LOGS: Log[] = Array.from({ length: 10_000 }, (_, i) => ({ id: i + 1, level: ['情報', '警告', '誤り'][i % 3]!, message: `処理 ${i + 1} が終わりました`, user: `user${i % 50}`, ms: (i * 7919) % 5000 }));
const COLUMNS: ManagedColumn<Log>[] = [
  { key: 'id', header: '番号', width: '6rem', rowHeader: true, required: true, pinned: 'start', sortable: true },
  { key: 'level', header: '種類', width: '6rem', sortable: true },
  { key: 'message', header: '内容', width: '24rem' },
  { key: 'user', header: '利用者', width: '12rem', sortable: true },
  { key: 'ms', header: '時間（ms）', width: '8rem', align: 'end', sortable: true, pinned: 'end' },
];

export default () => {
  const columns = createColumns(COLUMNS);
  const sorts = signal<readonly SortState[]>([]);
  const selected = signal<readonly RowKey[]>([]);
  const rows = computed(() => sortRows(LOGS, sorts()));
  return html`<div>
    <p role="status">${selected().length} 件を選択中</p>
    ${Table({ label: 'ログ', columns: COLUMNS, columnState: columns, rows, sorts, selectable: true, selected, rowHeight: 41, maxHeight: '22rem' })}
  </div>`;
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
createColumns<T>(definitions: readonly ManagedColumn<T>[], options: ColumnsOptions = {}): Columns<T> // 列の表示・順序・幅・固定の状態。`Table({ columns: COLUMNS, columnState: createColumns(COLUMNS) })`
ColumnSettings<T>(props: ColumnSettingsProps<T>): Renderable // 列の表示・順序・固定を変える一覧。Popover や Dialog の中に置く。
SortSettings<T>(props: SortSettingsProps<T>): Renderable // 複数の列の並び順を選ぶ一覧。Shift を押せないタッチの画面のために、見出しの操作と一緒に置く。
createTableQuery<S>(options: TableQueryOptions<S>): TableQuery<S> // サーバー側で検索・並べ替え・ページ分けをする一覧の状態。通信そのものはしない。
createSelection<Q>(options: SelectionOptions<Q>): Selection<Q> // ページをまたぐ選択。「1 件ずつ」と「検索条件に一致する全件（除外つき）」を分けて持つ。
SelectionBar<Q>(props: SelectionBarProps<Q>, children?: Content): Renderable // 選択の件数と、「一致する全件を選択」「選択を解除」。children に一括操作のボタンを置く。
tableText: FeatureText<"ascending" | "descending" | "reset" | "selected" | "resize" | "resizeValue" | "columns" | "show" | "moveUp" | "moveDown" | "pin" | "pinNone" | "pinStart" | "pinEnd" | "moved" | "sorts" | "sortKey" | "sortDirection" | "addSort" | "removeSort" | "selectedAll" | "selectedExcept" | "selectMatching" | "clearSelection"> // 表の拡張の文言（`tableText.override({ … })` で差し替える）。
```

### ColumnLayout

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `version` | `1` | **必須**  |
| `order` | `readonly string[]` | **必須** すべての列の順序（隠した列も含む）。 |
| `hidden` | `readonly string[]` | **必須**  |
| `widths` | `Readonly<Record<string, number>>` | **必須** 列の幅（px）。変えていない列は無い。 |
| `pinned` | `Readonly<Record<string, 'start' \| 'end'>>` | **必須**  |

### Columns

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `definitions` | `readonly ManagedColumn<T>[]` | **必須**  |
| `layout` | `ReadSignal<ColumnLayout>` | **必須** いまの設定。保存するときは、これを JSON にする。 |
| `all` | `ReadSignal<readonly ManagedColumn<T>[]>` | **必須** すべての列（隠した列も含む、いまの順）。 |
| `isVisible` | `(key: string) => boolean` | **必須**  |
| `canHide` | `(key: string) => boolean` | **必須** 隠せるか（required の列と、最後の 1 列は隠せない）。 |
| `setVisible` | `(key: string, visible: boolean) => void` | **必須**  |
| `move` | `(key: string, offset: number) => void` | **必須** 前後へ動かす（-1 で 1 つ前）。 |
| `widthOf` | `(key: string) => number` | **必須** いまの幅（px）。 |
| `setWidth` | `(key: string, width: number) => void` | **必須**  |
| `resetWidth` | `(key: string) => void` | **必須** 幅を、定義の幅に戻す。 |
| `pinOf` | `(key: string) => 'start' \| 'end' \| undefined` | **必須**  |
| `setPin` | `(key: string, pin: 'start' \| 'end' \| undefined) => void` | **必須**  |
| `load` | `(input: unknown) => void` | **必須** 保存してあった設定を読み込む。 |
| `reset` | `() => void` | **必須** 定義のとおりに戻す。 |
| `visible` | `() => readonly TableColumn<T>[]` | **必須** 表示する列（表示する順）。 |
| `tableWidth` | `(selectable: boolean) => string` | **必須** 表全体の幅。 |
| `colWidth` | `(key: string) => string \| undefined` | **必須** 列の幅（残りの幅を受け持つ列は undefined）。 |
| `pinStyle` | `(key: string \| null, selectable: boolean) => string \| null` | **必須** 固定した列のセルのスタイル。固定していなければ null。key が null なら選択の列。 |
| `resizer` | `(key: string, locked: () => boolean) => Content` | **必須** 見出しに足す、幅を変えるつまみ。 |

### ColumnsOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `initial` | `unknown` | 保存してあった設定。確かめてから使う（知らない列・壊れた値は捨て、増えた列は定義の位置に足す）。 |

### ManagedColumn

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `key` | `string` | **必須** 列の識別子。cell がなければ row[key] を表示する。並べ替えの key にもなる。 |
| `header` | `Content` | **必須** 見出しの中身。 |
| `title` | `string` | 設定の画面やつまみで使う名前。header が文字でないときは必ず書く（なければ key）。 |
| `required` | `boolean` | 隠せない列（名前・操作の列など）。 |
| `hidden` | `boolean` | 最初は隠しておく。 |
| `pinned` | `'start' \| 'end'` | 最初から固定しておく。 |
| `cell` | `(row: T) => Content` | セルの中身（Badge・リンクなど）。なければ row[key] をそのまま出す。 |
| `sortable` | `boolean` | 見出しを並べ替えのボタンにする。 |
| `align` | `'start' \| 'center' \| 'end'` | 文字の寄せ（数値の列は end）。 |
| `width` | `string` | 列の幅（'8rem' など）。 |
| `rowHeader` | `boolean` | 行の名前として読み上げる列（選択のチェックボックスのラベルに使う）。 |

### ColumnSettingsProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `columns` | `Columns<T>` | 作成時 | **必須** 列の状態（createColumns）。 |
| `hidePin` | `boolean` | 作成時 | 列の固定を選ばせない。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### SortSettingsProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `columns` | `readonly ManagedColumn<T>[]` | 作成時 | **必須** 列の定義。sortable の列だけを選べる。 |
| `sorts` | `Signal<readonly SortState[]>` | シグナルが必須 | **必須** 並び順（Table の sorts と同じシグナル）。 |
| `max` | `number` | 作成時 | 列の数の上限（既定 3）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### TableQuery

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `request` | `ReadSignal<TableRequest<S>>` | **必須** いまの要求。通信（vanji/app の resource など）のキーに、そのまま渡せる。 |
| `page` | `Signal<number>` | **必須** ページ（Pagination の page に渡す）。範囲や並び順が変わると 1 になる。 |
| `sorts` | `Signal<readonly SortState[]>` | **必須** 並び順（Table の sorts に渡す）。 |

### TableQueryOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `scope` | `() => S` | **必須** 検索の範囲（テナント・検索条件など）。JSON にできる値を返す。中身が変わると、1 ページ目に戻る。 |
| `pageSize` | `number` | **必須**  |
| `sorts` | `readonly SortState[]` | 最初の並び順。 |

### TableRequest

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `scope` | `S` | **必須**  |
| `sorts` | `readonly SortState[]` | **必須**  |
| `page` | `number` | **必須** 1 から。 |
| `pageSize` | `number` | **必須**  |

### Selection

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `ReadSignal<SelectionValue<Q>>` | **必須**  |
| `isAll` | `ReadSignal<boolean>` | **必須**  |
| `isEmpty` | `(total: number) => boolean` | **必須** 1 件も選んでいないか。 |
| `count` | `(total: number) => number` | **必須** 選んでいる件数。total は、いまの検索条件に一致する件数。 |
| `has` | `(key: RowKey) => boolean` | **必須**  |
| `bind` | `(pageKeys: () => readonly RowKey[]) => { selected: () => readonly RowKey[]; onSelectionChange: (keys: readonly RowKey[]) => void }` | **必須** いまのページの行のキーを渡すと、Table に広げる props を返す。`Table({ …, selectable: true, ...selection.bind(() => rows().map(r => r.id)) })` |
| `selectAll` | `() => void` | **必須** 検索条件に一致する全件を選ぶ。 |
| `clear` | `() => void` | **必須**  |
| `request` | `(total: number) => SelectionRequest<Q>` | **必須** サーバーへ送る形にする。 |

### SelectionOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `owner` | `() => string` | **必須** 選択の持ち主（テナントの id など）。変わると、選択は必ず消える。 |
| `query` | `() => Q` | **必須** 検索条件（JSON にできる値。並び順とページは含めない）。相対的な日付は、resolveFilter で決まった日付にしておく。 |
| `keepAcrossQueries` | `boolean` | 検索条件が変わっても、1 件ずつ選んだ行を残す（既定は消す）。「全件」の選択は、条件が変われば必ず消える。 |

### SelectionRequest

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `selection` | `SelectionValue<Q>` | **必須**  |
| `expectedCount` | `number` | **必須**  |

### SelectionBarProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `selection` | `Selection<Q>` | 作成時 | **必須** 選択の状態（createSelection）。 |
| `total` | `MaybeReactive<number>` | 追従 | **必須** いまの検索条件に一致する件数。 |
| `disabled` | `MaybeReactive<boolean>` | 追従 | 選択の操作（全件を選ぶ・解除）を止める。 |
| `hideSelectAll` | `boolean` | 作成時 | 「検索条件に一致する全件を選択」を出さない。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type ColumnPin = 'start' | 'end';
type SelectionValue<Q> = { mode: 'some'; keys: readonly RowKey[] } | { mode: 'all'; query: Q; except: readonly RowKey[] };
```

## 列の設定

`createColumns(COLUMNS)` を `Table` の `columnState` に渡します。**`columns` にも、同じ定義を渡します。**

- 設定は `columns.layout()`（ふつうの JSON）で取り出し、`initial` か `load` で戻します。保存先は、アプリが決めます。
- 読み込むときに確かめます。なくなった列・壊れた値は捨て、あとから増えた列は、定義の位置に足します。
- `required: true` の列と、最後の 1 列は隠せません。
- 幅は、見出しの右端のつまみをドラッグするか、つまみにフォーカスして ← →（Shift で大きく）で変えます。Enter かダブルクリックで元の幅に戻ります。`width` は `rem` か `px` で書きます。
- 固定した列は、左右の端にまとまって並び、横にスクロールしても見えたままです。画面の幅に収まる列数にします。

## 複数の列での並べ替え

`sorts`（`SortState` の配列のシグナル）を渡すと、見出しを押すとその列だけ、**Shift を押しながら押すと、列を足す → 向きを変える → 外す**になります。Shift を使えないタッチの画面のために、`SortSettings` も置きます。`sortRows(rows, sorts())` は配列も受け取ります。

`sort` と `onSort`（1 列だけ）は、これまでどおり使えます。

## サーバー側の検索・並べ替え・ページ分け

`createTableQuery` は、サーバーに送る要求（`request()`）をまとめます。通信はしません。vanji の `resource` のキーに、そのまま渡せます。

- `scope`（テナント・検索条件）か並び順が変わると、ページは**同じ瞬間に** 1 へ戻ります。古いページ番号で、余分に読み込むことはありません。
- 最後に始めた通信の結果だけを使うのは、`resource` の仕事です。

## ページをまたぐ選択

選択は 2 つの形で持ちます。どちらも JSON にできます。

```ts
{ mode: 'some', keys: ['a1', 'a7'] }              // 1 件ずつ選んだ行
{ mode: 'all', query: { … }, except: ['a3'] }     // 検索条件に一致する全件から、外した行を除く
```

「全件」のときに、すべての行の id を読み込むことはありません。件数は `総数 − 外した数` です。

| 起きたこと | 1 件ずつ選んだ行 | 全件の選択 |
| --- | --- | --- |
| ページ・並び順が変わる | 残る | 残る |
| 検索条件（`query`）が変わる | 消える（`keepAcrossQueries: true` なら残る） | **必ず消える** |
| 持ち主（`owner`。テナントなど）が変わる | **必ず消える** | **必ず消える** |

消えるのは同じ瞬間です。変わったあとの条件に、前の選択が付くことはありません。条件や持ち主を元に戻しても、消えた選択は復活しません（`createTableQuery` のページも、1 ページ目からになります）。

## サーバーの責任

`selection.request(total)` は、画面が見ていた内容を伝えるだけです。**対象と権限は、サーバーが決め直します。**

1. 操作の権限を確かめる。
2. `mode: 'all'` は `query` を確かめ、テナントと権限の範囲で検索し直して、`except` を除く。`mode: 'some'` は、id がその範囲にあるかを確かめる。
3. 件数が `expectedCount` と違えば、何もせずに返す（409 など）。画面は、もう一度確かめてもらう。
4. id の数に上限を設ける。件数が多ければ、すぐに終わらせず、ジョブにする。

相対的な日付の条件は、`resolveFilter` で日付に直したものを `query` に渡します。

## 仮想スクロールとの組み合わせ

`rowHeight` を渡すと、列の幅の変更・固定・複数の列の並べ替え・選択を、そのまま組み合わせられます。描くのは、見えている行とその前後だけです。

- **「すべての行を選択」は、`rows` に渡した行すべて**です（描いていない行も含む）。`createSelection` の「全件」は、サーバーにある行も含みます。
- 行が多いときは、並べ替えそのものに時間がかかります。数万行を超えるなら、サーバーで並べ替えます。

## 注意

- 列の定義（`columns`）は、最初に 1 回だけ読みます。変えられるのは、表示・順序・幅・固定です。
- 見出しをドラッグして列を動かすことはできません。`ColumnSettings` の「前へ」「後ろへ」を使います。
- 列のグループ・セルの結合・行の中での編集・集計の行はありません。

## 使い分け

**する**

- `createSelection` の `query` には、一覧の検索に使ったものと同じ条件を渡す。
- 一括操作の前に、対象の件数と検索条件を Dialog で見せる。
- 名前など、行が分かる列を 1 つだけ `pinned: 'start'` と `required: true` にする。

**しない**

- 「全件」を選ぶために、すべての行の id を読み込む。
- 画面の件数や id を、サーバーで確かめずに使う。
- 列の設定が要らない表に `columnState` を渡す（つまみと計算が増える）。
