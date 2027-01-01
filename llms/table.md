# Table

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

- 列の `key` は、行のデータのプロパティ名です。`cell` がなければ `row[key]` をそのまま出します。`cell` では文字のほか、[Badge](./badge.md) やリンクなどのノードを返せます。
- 行は `rowKey`（既定 `'id'`）で区別します。`rows` にシグナルを渡すと、差し替えた行だけが描き直されます（行は新しいオブジェクトに置き換えます）。
- 表には `label` で名前を付けます。

```ts
import { nextSort, nextSorts, sortRows, Table } from '@hidemikimura/vanji-ui';
```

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

誤り（型は通るが、動きが違う）:

```ts
const rows = signal([{ id: 1, name: '山田' }]);
Table({ columns: [{ key: 'name', header: '名前' }], rows: rows() });
```

正しい:

```ts
const rows = signal([{ id: 1, name: '山田' }]);
Table({ columns: [{ key: 'name', header: '名前' }], rows });
```

### 並び順だけを渡して、行を並べ替えない

誤り（型は通るが、動きが違う）:

```ts
const rows = signal([{ id: 1, name: '山田' }]);
const sort = signal<SortState | null>(null);
Table({ columns: [{ key: 'name', header: '名前', sortable: true }], rows, sort });
```

正しい:

```ts
const rows = signal([{ id: 1, name: '山田' }]);
const sort = signal<SortState | null>(null);
const sorted = computed(() => sortRows(rows(), sort()));
Table({ columns: [{ key: 'name', header: '名前', sortable: true }], rows: sorted, sort });
```

### loading だけで、操作を止めたつもりになる

誤り（型は通るが、動きが違う）:

```ts
const loading = signal(true);
Table({ columns: [{ key: 'name', header: '名前' }], rows: [{ id: 1, name: '山田' }], selectable: true, loading });
```

正しい:

```ts
const loading = signal(true);
Table({ columns: [{ key: 'name', header: '名前' }], rows: [{ id: 1, name: '山田' }], selectable: true, loading, disabled: loading });
```

### 列を title / render / dataIndex で書く

誤り（型エラーになる）:

```ts
Table({ rows: [{ id: 1, name: '山田' }], columns: [{ dataIndex: 'name', title: '名前', render: (row: { name: string }) => row.name }] });
```

正しい:

```ts
Table({ rows: [{ id: 1, name: '山田' }], columns: [{ key: 'name', header: '名前', cell: row => row.name }] });
```

## 例

### 並べ替え（sort と sortRows）

```ts
import { computed, signal } from '@hidemikimura/vanji';
import { Badge, sortRows, Table, type SortState, type TableColumn } from '@hidemikimura/vanji-ui';

interface Order {
  id: string;
  customer: string;
  status: '発送済み' | '準備中' | 'キャンセル';
  amount: number;
  orderedAt: string;
}

const orders: Order[] = [
  { id: 'A-1024', customer: '山田 太郎', status: '発送済み', amount: 12800, orderedAt: '2026-11-28' },
  { id: 'A-1025', customer: '佐藤 花子', status: '準備中', amount: 4500, orderedAt: '2026-11-29' },
  { id: 'A-1026', customer: '鈴木 一郎', status: 'キャンセル', amount: 32000, orderedAt: '2026-11-30' },
  { id: 'A-1027', customer: '高橋 美咲', status: '準備中', amount: 980, orderedAt: '2026-12-01' },
];

const STATUS_VARIANT = { 発送済み: 'success', 準備中: 'warning', キャンセル: 'neutral' } as const;
const yen = new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' });

const columns: TableColumn<Order>[] = [
  { key: 'id', header: '注文番号', sortable: true, rowHeader: true, width: '8rem' },
  { key: 'customer', header: '顧客', sortable: true },
  { key: 'status', header: '状態', cell: o => Badge({ variant: STATUS_VARIANT[o.status], size: 'sm' }, o.status) },
  { key: 'amount', header: '金額', sortable: true, align: 'end', cell: o => yen.format(o.amount) },
  { key: 'orderedAt', header: '注文日', sortable: true },
];

export default () => {
  const sort = signal<SortState | null>({ key: 'orderedAt', direction: 'descending' });
  const rows = computed(() => sortRows(orders, sort()));
  return Table({ label: '注文', columns, rows, sort });
};
```

### 行の選択（selectable・Shift + クリックで範囲）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Button, Stack, Table, toast, type RowKey, type TableColumn } from '@hidemikimura/vanji-ui';

interface User {
  id: string;
  name: string;
  role: string;
  lastLogin: string;
}

const columns: TableColumn<User>[] = [
  { key: 'name', header: '氏名', rowHeader: true },
  { key: 'role', header: '権限' },
  { key: 'lastLogin', header: '最終ログイン' },
];

export default () => {
  const users = signal<readonly User[]>([
    { id: 'u1', name: '山田 太郎', role: '管理者', lastLogin: '2026-11-30' },
    { id: 'u2', name: '佐藤 花子', role: '編集者', lastLogin: '2026-11-28' },
    { id: 'u3', name: '鈴木 一郎', role: '閲覧者', lastLogin: '2026-09-12' },
    { id: 'u4', name: '高橋 美咲', role: '編集者', lastLogin: '2026-10-01' },
    { id: 'u5', name: '伊藤 健', role: '閲覧者', lastLogin: '2026-11-02' },
  ]);
  const selected = signal<readonly RowKey[]>([]);
  const remove = () => {
    const keys = new Set(selected());
    users.update(list => list.filter(u => !keys.has(u.id)));
    toast.success(`${keys.size} 人を削除しました`);
    selected.set([]);
  };
  return Stack({ gap: 3 }, [
    Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [
      html`<span aria-live="polite">${selected().length} 件を選択中</span>`,
      Button({ size: 'sm', variant: 'danger', disabled: () => selected().length === 0, onClick: remove }, '選んだ行を削除'),
    ]),
    Table({ label: 'ユーザー', columns, rows: users, selectable: true, selected }),
  ]);
};
```

### 通信中の操作を止める（loading と disabled）

```ts
import { computed, signal } from '@hidemikimura/vanji';
import { Button, Stack, Table, sortRows, toast, type RowKey, type SortState, type TableColumn } from '@hidemikimura/vanji-ui';

interface Invoice {
  id: number;
  customer: string;
  sent: string;
}

const SEND_TIME = 1200;

export default () => {
  const invoices = signal<readonly Invoice[]>(['青葉商事', '港北システム', '北斗物流'].map((customer, i) => ({ id: i + 1, customer, sent: '未送信' })));
  const sort = signal<SortState | null>(null);
  const selected = signal<readonly RowKey[]>([]);
  const busy = signal(false);

  const send = async (ids: readonly RowKey[]) => {
    if (busy() || !ids.length) return; // 見た目とは別に、処理の側でも二重送信を止める
    busy.set(true);
    try {
      await new Promise(resolve => setTimeout(resolve, SEND_TIME));
      invoices.update(list => list.map(v => (ids.includes(v.id) ? { ...v, sent: '送信済み' } : v)));
      selected.set([]);
      toast.success(`${ids.length} 件を送信しました`);
    } finally {
      busy.set(false);
    }
  };
  const columns: TableColumn<Invoice>[] = [
    { key: 'customer', header: '顧客', sortable: true, rowHeader: true },
    { key: 'sent', header: '状態' },
    // セルのボタンは表の disabled では止まらないので、同じ busy を渡す
    { key: 'actions', header: '操作', cell: v => Button({ size: 'sm', disabled: busy, onClick: () => send([v.id]) }, '送信') },
  ];
  return Stack({ gap: 3 }, [
    Button({ variant: 'primary', loading: busy, disabled: () => !selected().length && !busy(), onClick: () => send(selected()) }, '選んだ請求書を送信'),
    Table({ label: '請求書', columns, rows: computed(() => sortRows(invoices(), sort())), sort, selectable: true, selected, loading: busy, disabled: busy }),
  ]);
};
```

### 読み込み中・行がないとき・固定の見出し

```ts
import { signal } from '@hidemikimura/vanji';
import { Button, Stack, Switch, Table, type TableColumn } from '@hidemikimura/vanji-ui';

interface Log {
  id: number;
  at: string;
  user: string;
  action: string;
}

const columns: TableColumn<Log>[] = [
  { key: 'at', header: '日時', width: '11rem' },
  { key: 'user', header: '操作した人', rowHeader: true },
  { key: 'action', header: '操作' },
];
const ACTIONS = ['ログイン', '注文を編集', '顧客を登録', 'CSV を書き出し'];
const logs: Log[] = Array.from({ length: 20 }, (_, i) => ({
  id: i + 1,
  at: `2026-12-01 ${String(9 + Math.floor(i / 4)).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}`,
  user: i % 2 ? '佐藤 花子' : '山田 太郎',
  action: ACTIONS[i % ACTIONS.length]!,
}));

export default () => {
  const loading = signal(false);
  const rows = signal<readonly Log[]>(logs);
  return Stack({ gap: 3 }, [
    Stack({ direction: 'horizontal', gap: 3, align: 'center', wrap: true }, [
      Switch({ checked: loading }, '読み込み中'),
      Button({ size: 'sm', onClick: () => rows.set(rows().length ? [] : logs) }, '行を空にする / 戻す'),
    ]),
    Table({ label: '操作の記録', columns, rows, loading, striped: true, stickyHeader: true, maxHeight: '16rem', empty: '記録はまだありません' }),
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
nextSort(current: SortState | null | undefined, key: string): SortState // 見出しを押したときの次の並び順（同じ列なら昇順 ⇄ 降順、別の列なら昇順から）。
nextSorts(current: readonly SortState[], key: string, additive: boolean, max?: number): readonly SortState[] // 見出しを押したときの次の並び順（複数の列）。additive（Shift を押している）なら、ほかの列を残して足す。 足した列をもう一度 Shift + 押すと、昇順 → 降順 → 外す。先頭の列が優先。
sortRows<T>(rows: readonly T[], sort: SortState | readonly SortState[] | null | undefined, value: (row: T, key: string) => unknown = (row, key) => (row as Record<string, unknown>)[key]): T[] // 行を並べ替えた新しい配列を返す（元の配列は変えない）。空の値は常に最後。 並び順の配列を渡すと、先頭の列から順に比べる。 `const sorted = computed(() => sortRows(rows(), sort()))`
Table<T>(props: TableProps<T>): Renderable // データの表。行の配列と列の定義から作る。
```

### SortState

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `key` | `string` | **必須**  |
| `direction` | `'ascending' \| 'descending'` | **必須**  |

### TableColumn

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `key` | `string` | **必須** 列の識別子。cell がなければ row[key] を表示する。並べ替えの key にもなる。 |
| `header` | `Content` | **必須** 見出しの中身。 |
| `cell` | `(row: T) => Content` | セルの中身（Badge・リンクなど）。なければ row[key] をそのまま出す。 |
| `sortable` | `boolean` | 見出しを並べ替えのボタンにする。 |
| `align` | `'start' \| 'center' \| 'end'` | 文字の寄せ（数値の列は end）。 |
| `width` | `string` | 列の幅（'8rem' など）。 |
| `rowHeader` | `boolean` | 行の名前として読み上げる列（選択のチェックボックスのラベルに使う）。 |

### TableColumnState

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `visible` | `() => readonly TableColumn<T>[]` | **必須** 表示する列（表示する順）。 |
| `tableWidth` | `(selectable: boolean) => string` | **必須** 表全体の幅。 |
| `colWidth` | `(key: string) => string \| undefined` | **必須** 列の幅（残りの幅を受け持つ列は undefined）。 |
| `pinStyle` | `(key: string \| null, selectable: boolean) => string \| null` | **必須** 固定した列のセルのスタイル。固定していなければ null。key が null なら選択の列。 |
| `resizer` | `(key: string, locked: () => boolean) => Content` | **必須** 見出しに足す、幅を変えるつまみ。 |

### TableProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `columns` | `readonly TableColumn<T>[]` | 作成時 | **必須** 列の定義（最初の 1 回だけ読む）。 |
| `rows` | `MaybeReactive<readonly T[]>` | 追従 | **必須** 行のデータ。シグナルを渡すと、変わった行だけを描き直す。 |
| `columnState` | `TableColumnState<T>` | 作成時 | 列の表示・順序・幅・固定の状態（`@hidemikimura/vanji-ui/data-table` の createColumns の戻り値）。 渡すと、列の並びはこの状態に従い、幅は状態の値で固定になる。columns には、createColumns に渡したものと同じ定義を渡す。 |
| `rowKey` | `(keyof T & string) \| ((row: T) => RowKey)` | 関数 | 行を区別するプロパティ名か関数（既定 'id'）。 |
| `label` | `string` | 作成時 | 表の名前（aria-label）。 |
| `striped` | `boolean` | 作成時 | 1 行おきに背景の色を付ける。 |
| `stickyHeader` | `boolean` | 作成時 | スクロールしても見出しを上に残す（maxHeight と組み合わせる）。 |
| `loading` | `MaybeReactive<boolean>` | 追従 | 読み込み中（表の上にスピナーを重ね、aria-busy を付ける）。見た目と読み上げだけで、操作は止めない。止めるのは disabled。 |
| `disabled` | `MaybeReactive<boolean>` | 追従 | 表の操作（行の選択・すべて選択・並べ替え・onRowClick）を止める。フォーカスと選択はそのまま残り、false に戻すと続きから操作できる。 cell で置いたボタンやリンクは止めない（それぞれの disabled に同じ値を渡す）。二重送信は、処理の側でも防ぐ。 |
| `empty` | `Content` | 中身 | 行がないときの表示（既定「データがありません」）。 |
| `sort` | `MaybeReactive<SortState \| null>` | 双方向 | 並び順。書き込めるシグナルを渡すと、見出しを押したときに書き換わる（固定値・省略は最初の並び順）。並べ替え自体は sortRows で行う。 |
| `onSort` | `(sort: SortState) => void` | コールバック | 見出しを押したとき（次の並び順）。 |
| `sorts` | `MaybeReactive<readonly SortState[]>` | 双方向 | 複数の列の並び順（先頭が優先）。渡すと sort の代わりに使う。見出しを押すとその列だけ、Shift + 押すと列を足す・向きを変える・外す。 書き込めるシグナルを渡すと双方向。 |
| `onSortsChange` | `(sorts: readonly SortState[]) => void` | コールバック | 複数の列の並び順が変わったとき。 |
| `selectable` | `boolean` | 作成時 | 行を選べるようにする（先頭にチェックボックスの列）。 |
| `selected` | `MaybeReactive<readonly RowKey[]>` | 双方向 | 選んでいる行のキー。書き込めるシグナルを渡すと双方向（固定値・省略は最初の選択）。 |
| `onSelectionChange` | `(keys: RowKey[]) => void` | コールバック | 選択が変わったとき（選んでいる行のキー）。 |
| `onRowClick` | `(row: T, event: MouseEvent) => void` | コールバック | 行を押したとき（選択のチェックボックスを除く）。指定すると、行にマウスを重ねた見た目になる。 |
| `rowHeight` | `number` | 作成時 | 1 行の高さ（px）。指定すると仮想スクロールになり、見えている行とその前後だけを描く（数万行でも軽い）。 行の高さはすべて同じで、長い文字は省略する。表の高さは maxHeight、見出しは上に固定される。 |
| `maxHeight` | `string` | 作成時 | 表の最大の高さ（CSS の長さ）。仮想スクロールでは既定 var(--vj-table-max-height, 24rem)。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type SortDirection = 'ascending' | 'descending';
type RowKey = string | number;
```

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

タッチの画面では Shift を押せないので、[Data Table](./data-table.md) の `SortSettings` も置きます。

## 行の選択

`selectable: true` で、行頭にチェックボックスの列が出ます。選んでいる行のキーは `selected` に入ります（書き込めるシグナルを渡すと双方向。`onSelectionChange` でも受け取れます）。

- 見出しのチェックボックスは「すべての行を選択」です。一部だけ選んでいるときは、中間の状態になります。
- **Shift を押しながらクリック**すると、前にクリックした行からの範囲を、まとめて付け外しします。
- 各行のチェックボックスの名前は「(行見出しの列の値) を選択」です。`rowHeader: true` の列（なければ最初の列）の値を使います。
- 選んでいる行は、背景の色が変わります。

「すべての行を選択」が対象にするのは、`rows` に渡した行だけです。付けると選択はその行だけに置き換わり、外すと空になります。ページを分けているときは、ページや条件を変えるたびに `selected` を空にするのが安全です。ページをまたいで選ぶときや、検索条件に一致する全件を選ぶときは、[Data Table](./data-table.md) の `createSelection` を使います。

## 操作を止める

通信中などに表の操作を止めるときは、`disabled` に true になるシグナルか getter を渡します。`loading` とは別なので、「読み込み中を見せながら、選択は続けられる」表も作れます。

- 止まるのは、行の選択・すべて選択・並べ替え・`onRowClick` です。マウスでもキーボードでも止まります。
- チェックボックスと見出しのボタンには `aria-disabled` が付きます。ネイティブの `disabled` と違い、**フォーカスは外れません**。戻すと、同じ場所から続けられます。
- **セルに自分で置いたボタンやリンクは止まりません。** 詳細を開くリンクなど、使えてよいものがあるためです。止めるものには、同じシグナルを `Button({ disabled: busy })` のように渡します。
- `inert` で囲む方法は、フォーカスが外れ、読み上げからも表が消えるので、通信中の抑止には向きません。
- 画面の操作を止めても、二重送信が必ず防げるわけではありません。処理の先頭でも `if (busy()) return;` で止めます。

## データが多いとき（仮想スクロール）

`rowHeight`（1 行の高さ、px）を渡すと、**見えている行とその前後だけ**を描きます。数万行でも軽く動きます。

- **行の高さはすべて同じ**です。長い文字は 1 行に収めて省略します。列の幅も固定になるので、`width` で決めておきます。
- 表の高さは `maxHeight`（既定 `var(--vj-table-max-height, 24rem)`）で、見出しは上に固定されます。
- 並べ替え・すべて選択・Shift の範囲選択は、描いていない行も含めたデータの並びで行います。
- 行の総数と各行の位置は、`aria-rowcount` / `aria-rowindex` で伝わります。
- 行の中にフォーカスがあるときは、その行が範囲の外へスクロールしても描いたままにします（フォーカスが外れないように）。
- **ページ内検索（Ctrl+F）は、描いている行だけ**にかかります。探す必要があるなら、表の上に絞り込みの入力欄を置きます。

## 注意

- `columns` は最初の 1 回だけ読みます。利用者が列の表示・順序・幅・固定を変えられるようにするには、[Data Table](./data-table.md) の `createColumns` を `columnState` に渡します。
- `stickyHeader` は、`maxHeight` で表の高さを決めたときに、見出しを上に残します。
- `loading` の間は、表の上にスピナーを重ね、`aria-busy` を付けます。**操作は止めません**（止めるのは `disabled`）。行がないとき（読み込み中でないとき）は `empty`（既定「データがありません」）を出します。
- `onRowClick` を渡すと、行を押したときに呼ばれます（選択のチェックボックスを押したときは呼ばれません）。キーボードでは届かないので、詳細へのリンクやボタンもセルに置きます。
- セルの結合（`colspan` / `rowspan`）はできません。

## CSS 変数

- `--vj-table-max-height`: 仮想スクロールの表の高さ（既定 `24rem`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-table`: `Table` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 行と列に意味のあるデータ（注文・ユーザーの一覧）に使い、`label` で表に名前を付ける。
- 数値の列は `align: 'end'`。何の行かが分かる列に `rowHeader: true` を付ける（選択のチェックボックスの名前になる）。
- 並べ替えは `sortable` と `sort` のシグナルを渡し、`computed(() => sortRows(rows, sort()))` で並べ替えた配列を `rows` に渡す。
- 数千行を超えるときは `rowHeight` で仮想スクロールにし、列の `width` を決める。

**しない**

- 行をクリックしたときの動作（`onRowClick`）だけで、詳細へ移動させる（キーボードで届かない。セルにリンクも置く）。
- チェックボックスの列を `cell` で自分で作る（`selectable` を使う）。
- 項目名と値の組（1 件の詳細）を表で出す。それは [Description List](./description-list.md)。
- 行のオブジェクトを書き換える（`row.status = …`）。新しいオブジェクトに置き換えて `rows` のシグナルに入れる。
