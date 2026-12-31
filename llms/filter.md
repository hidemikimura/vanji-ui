# Filter Builder（検索条件）

`FilterBuilder` は、項目・比べ方・値を選んで検索条件を組み立てる画面です。出てくるのは SQL ではなく、**版の付いた条件データ**（ふつうの JSON）です。`@hidemikimura/vanji-ui/filter` から読み込みます。

項目が 2〜3 個で固定なら、[Select](./select.md) と [Input](./input.md) を並べるほうが、利用者には簡単です。

```ts
import { EMPTY_FILTER, FILTER_VERSION, isEmptyFilter, operatorsOf, decodeFilter, encodeFilter, parseFilter, periodRange, resolveFilter, todayIn, describeFilter, createFilter, FilterBuilder, createSavedFilters, SavedFilterBar, filterText } from '@hidemikimura/vanji-ui/filter';
```

## 責任の範囲

| すること | 部品 | 呼び出し側 |
| --- | --- | --- |
| 条件の組み立て・検証 | `FilterBuilder`・`createFilter` | 項目（`fields`）を決める |
| 検索 | しない | `filter.applied()` を `resolveFilter` で直して、API に送る |
| 相対的な日付 | `resolveFilter` で日付の範囲に直す | `now` と `timeZone` を渡す |
| URL | `encodeFilter`・`decodeFilter` | `router.setQuery` などで入れる |
| 保存した条件 | 一覧・保存・削除の画面 | 保存先（`store`）と、共有の範囲・権限 |
| 行への当てはめ・SQL | しない | サーバーで、許した項目だけを対応づける |

## 値の渡し方

- `filter.applied`・`filter.draft`・`filter.changed` は読み取りのシグナルです。書き換えは、`apply`・`load`・`clear`・`setValue` などの関数で行います。
- `fields` と `options` は、固定値でも getter でも渡せます。権限で項目が変わるなら getter にします。
- `initial` は作るときに 1 回だけ読みます。文字列（`encodeFilter` の結果）でも、条件データでも渡せます。あとから入れ替えるのは `filter.load(data)` です。

## サーバー側の検証

正しい:

```ts
// POST /api/applicants/search（サーバー）
const FIELDS: FilterField[] = [{ id: 'status', label: 'ステータス', type: 'select', options: [{ value: 'new', label: '未対応' }] }];
const COLUMNS: Record<string, string> = { status: 'applicants.status' }; // 許した項目だけ

const search = (body: unknown, session: { tenantId: string }) => {
  const parsed = parseFilter(body, { fields: FIELDS });
  if (!parsed.ok) return { status: 400 };
  // テナントの絞り込みは、条件データとは別に、必ず付ける。値はプレースホルダーで渡す
  return { status: 200, tenant: session.tenantId, columns: COLUMNS, filter: parsed.data };
};
```

## よくある誤り

### 編集中の条件で検索する

誤り（型は通るが、動きが違う）:

```ts
const filter = createFilter({ fields: [{ id: 'name', label: '名前', type: 'text' }] });
const query = computed(() => JSON.stringify(filter.draft()));
```

正しい:

```ts
const filter = createFilter({ fields: [{ id: 'name', label: '名前', type: 'text' }] });
const query = computed(() => encodeFilter(resolveFilter(filter.applied(), { now: new Date(), timeZone: 'Asia/Tokyo' })));
```

### 使えない条件を捨てて、そのまま検索する

誤り（型は通るが、動きが違う）:

```ts
const config = { fields: [{ id: 'name', label: '名前', type: 'text' as const }] };
const result = decodeFilter(location.hash.slice(1), config);
const data = result.ok ? result.data : result.usable; // もとより広く一致する
```

正しい:

```ts
const filter = createFilter({ fields: [{ id: 'name', label: '名前', type: 'text' }] });
const result = filter.load(location.hash.slice(1)); // 使えない条件があれば、検索には使わず、編集欄にだけ出す
const message = result.ok ? '' : '使えない条件があります。残りの条件を確かめてください';
```

### timeZone を省く

誤り（型エラーになる）:

```ts
resolveFilter(EMPTY_FILTER, { now: new Date() });
```

正しい:

```ts
resolveFilter(EMPTY_FILTER, { now: new Date(), timeZone: 'Asia/Tokyo' });
```

## テスト

- 条件は `getByRole('group', { name: '条件 1' })` で選び、中の `項目`・`比べ方` は `getByLabel(…).selectOption({ label })`、値は型に合う役割（`textbox`・`spinbutton`・`combobox`）で操作します。
- 比べ方の選択肢の文字は `'… を含む'`・`'… 以上'` です（`…` は値の入る場所）。
- 「検索 → 再読み込み → 同じ条件と件数」「値が空のまま検索 → 検索されず誤りの欄へ」「壊れた URL」を確かめます。
- 相対的な日付は、`resolveFilter` に決まった `now` を渡して、単体テストで確かめます（月末・年末・週の始まり・地域の日付の境）。

## 例

### 条件を組み立てて、条件データを受け取る

```ts
import { computed, html } from '@hidemikimura/vanji';
import { createFilter, describeFilter, encodeFilter, FilterBuilder, resolveFilter, type FilterField } from '@hidemikimura/vanji-ui/filter';

const FIELDS: FilterField[] = [
  { id: 'name', label: '名前', type: 'text' },
  { id: 'score', label: '評価', type: 'number', min: 0, max: 100 },
  { id: 'appliedAt', label: '応募日', type: 'date' },
  { id: 'status', label: 'ステータス', type: 'select', options: [{ value: 'new', label: '未対応' }, { value: 'interview', label: '面接' }] },
  { id: 'tags', label: 'タグ', type: 'multiselect', options: [{ value: 'engineer', label: 'エンジニア' }, { value: 'sales', label: '営業' }] },
];

export default () => {
  const filter = createFilter({
    fields: FIELDS,
    initial: {
      version: 1,
      root: { match: 'all', items: [{ field: 'appliedAt', op: 'during', value: 'thisMonth' }, { match: 'any', items: [{ field: 'status', op: 'is', value: 'new' }, { field: 'score', op: 'gte', value: 80 }] }] },
    },
  });
  // 検索に送る直前に、相対的な日付を、業務で使う地域の日付に直す
  const request = computed(() => resolveFilter(filter.applied(), { now: new Date(), timeZone: 'Asia/Tokyo' }));
  return html`<div>
    ${FilterBuilder({ filter })}
    <p>検索中の条件: ${describeFilter(filter.applied(), filter.config)}</p>
    <p>URL に入れる文字: <code style="overflow-wrap: anywhere">${encodeFilter(filter.applied())}</code></p>
    <pre style="overflow: auto">${JSON.stringify(request(), null, 2)}</pre>
  </div>`;
};
```

### 名前を付けて保存する

```ts
import { html } from '@hidemikimura/vanji';
import { createFilter, createSavedFilters, describeFilter, FilterBuilder, SavedFilterBar, type FilterField, type SavedFilter, type SavedFilterStore } from '@hidemikimura/vanji-ui/filter';

const FIELDS: FilterField[] = [
  { id: 'name', label: '名前', type: 'text' },
  { id: 'owner', label: '担当者', type: 'select', options: [{ value: '@me', label: '自分' }, { value: 'u2', label: '鈴木 一郎' }] },
];

/** 保存先。ここではメモリーに持つ。本物では fetch で書き、だれが見られるかはサーバーが決める。 */
const createStore = (): SavedFilterStore => {
  let items: readonly SavedFilter[] = [
    { id: '1', name: '自分の担当', data: { version: 1, root: { match: 'all', items: [{ field: 'owner', op: 'is', value: '@me' }] } } },
    // 項目が無くなった古い条件。読み込んでも検索せず、使える条件だけを編集欄に出す
    { id: '2', name: '古い条件', data: { version: 1, root: { match: 'all', items: [{ field: 'department', op: 'is', value: 'hr' }, { field: 'name', op: 'contains', value: '山田' }] } } },
  ];
  return {
    list: async () => items,
    save: async input => {
      const saved = { id: crypto.randomUUID(), ...input };
      items = [...items, saved];
      return saved;
    },
    remove: async id => {
      items = items.filter(item => item.id !== id);
    },
  };
};

export default () => {
  const filter = createFilter({ fields: FIELDS });
  const saved = createSavedFilters(filter, createStore());
  return html`<div>
    ${SavedFilterBar({ saved })}
    ${FilterBuilder({ filter })}
    <p>検索中の条件: ${describeFilter(filter.applied(), filter.config)}</p>
  </div>`;
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
EMPTY_FILTER: FilterData // 条件なし（すべてに一致）。
FILTER_VERSION: 1 // 条件データの形の版。形を変えるときに増やし、読み込む側で見分ける。
isEmptyFilter(data: FilterData): boolean // 条件が 1 つも無いか。一括操作の前に「全件が対象」になっていないかを確かめるときに使う。
operatorsOf(field: FilterField): readonly ("between" | "startsWith" | "on" | "contains" | "notContains" | "equals" | "notEquals" | "eq" | "neq" | "gte" | "lte" | "gt" | "lt" | "onOrAfter" | "onOrBefore" | "dateBetween" | "during" | "lastDays" | "nextDays" | "is" | "isNot" | "anyOf" | "noneOf" | "hasAny" | "hasAll" | "hasNone" | "empty" | "notEmpty")[] // 項目で使える演算子（型に合わないものは除く）。
decodeFilter(text: string | null | undefined, config: FilterConfig): FilterParseResult // encodeFilter の文字列を読み、parseFilter で確かめる。空なら条件なし。
encodeFilter(data: FilterData): string // 条件データを、URL などに入れられる文字列にする（JSON）。URL へ入れるときのエスケープは、URLSearchParams や router.setQuery が行う。
parseFilter(input: unknown, config: FilterConfig): FilterParseResult // 外から来た条件データ（URL・保存した条件・API の応答）を確かめる。例外は投げない。 知らない項目・演算子・選択肢、壊れた値、上限を超えた数と深さを見つける。余分なプロパティは捨てる。
periodRange(period: FilterPeriod, options: ResolveFilterOptions): readonly [IsoDate, IsoDate] // 期間の最初と最後の日（両端を含む）。
resolveFilter(data: FilterData, options: ResolveFilterOptions): FilterData // 相対的な日付の条件（今月・今日までの 7 日間など）を、はっきりした日付の範囲（dateBetween）に置き換える。 保存するのは置き換える前の条件、検索や一括操作に使うのは置き換えた後の条件にする。
todayIn({ now, timeZone }: Pick<ResolveFilterOptions, 'now' | 'timeZone'>): IsoDate // 地域での今日の日付。知らない timeZone は RangeError。
describeFilter(data: FilterData, config: FilterConfig): string // 条件を文にする（保存した条件の説明・一括操作の確認に使う）。
createFilter(options: FilterOptions): Filter // 検索条件の状態。検索に使う条件（applied）と、編集中の条件（draft）を分けて持つ。
FilterBuilder(props: FilterBuilderProps): Renderable // 検索条件を組み立てる画面。条件（AND / OR のグループ）の追加・変更・削除と、検索への反映。
createSavedFilters(filter: Filter, store: SavedFilterStore): SavedFilters // 名前を付けて保存した条件の状態。部品の関数の中で作る（作ったときに一覧を読み込む）。
SavedFilterBar(props: SavedFilterBarProps): Renderable // 保存した条件を選ぶ・いまの条件に名前を付けて保存する・消す。
filterText: FeatureText<Key> // 検索条件の文言（`filterText.override({ apply: '絞り込む' })` で差し替える）。
```

### FilterCondition

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `field` | `string` | **必須** 項目の id（FilterField の id）。DB の列名とは限らない。 |
| `op` | `'between' \| 'startsWith' \| 'on' \| 'contains' \| 'notContains' \| 'equals' \| 'notEquals' \| 'eq' \| 'neq' \| 'gte' \| 'lte' \| 'gt' \| 'lt' \| 'onOrAfter' \| 'onOrBefore' \| 'dateBetween' \| 'during' \| 'lastDays' \| 'nextDays' \| 'is' \| 'isNot' \| 'anyOf' \| 'noneOf' \| 'hasAny' \| 'hasAll' \| 'hasNone' \| 'empty' \| 'notEmpty'` | **必須**  |
| `value` | `FilterValue` | empty / notEmpty では無い。 |

### FilterConfig

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `fields` | `MaybeReactive<readonly FilterField[]>` | **必須** 検索できる項目。関数で渡すと、権限などで変わる項目に追従する。 |
| `maxConditions` | `number` | 条件の数の上限（既定 20）。 |
| `maxDepth` | `number` | グループの深さの上限。いちばん外側が 1（既定 3）。 |

### FilterData

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `version` | `typeof FILTER_VERSION` | **必須**  |
| `root` | `FilterGroup` | **必須**  |

### FilterField

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `id` | `string` | **必須**  |
| `label` | `string` | **必須**  |
| `type` | `'number' \| 'text' \| 'date' \| 'select' \| 'multiselect'` | **必須** text・number・date は値 1 つ。select は選択肢から 1 つ持つ項目、multiselect は複数持つ項目（タグなど）。 |
| `options` | `MaybeReactive<readonly FilterOption[]>` | select / multiselect の選択肢。「自分」のように、サーバーが解釈する値（'@me' など）も置ける。 |
| `operators` | `readonly 'between' \| 'startsWith' \| 'on' \| 'contains' \| 'notContains' \| 'equals' \| 'notEquals' \| 'eq' \| 'neq' \| 'gte' \| 'lte' \| 'gt' \| 'lt' \| 'onOrAfter' \| 'onOrBefore' \| 'dateBetween' \| 'during' \| 'lastDays' \| 'nextDays' \| 'is' \| 'isNot' \| 'anyOf' \| 'noneOf' \| 'hasAny' \| 'hasAll' \| 'hasNone' \| 'empty' \| 'notEmpty'[]` | 使える演算子を絞る（既定は、型に合うものすべて）。最初のものが既定になる。 |
| `min` | `number` | number の最小・最大。 |
| `max` | `number` |  |

### FilterGroup

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `match` | `'all' \| 'any'` | **必須**  |
| `items` | `readonly FilterNode[]` | **必須**  |

### FilterLimits

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `maxConditions` | `number` | 条件の数の上限（既定 20）。 |
| `maxDepth` | `number` | グループの深さの上限。いちばん外側が 1（既定 3）。 |

### FilterOption

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `string` | **必須**  |
| `label` | `string` | **必須**  |

### FilterIssue

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `code` | `'required' \| 'format' \| 'version' \| 'tooDeep' \| 'tooMany' \| 'emptyGroup' \| 'unknownField' \| 'unknownOperator' \| 'invalidValue' \| 'unknownOption' \| 'outOfRange' \| 'order'` | **必須**  |
| `path` | `readonly number[]` | **必須** 条件の場所（いちばん外側からの番号の並び。[2, 0] は 3 番目のグループの最初の条件）。 |

### ResolveFilterOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `now` | `Date` | **必須** 「今」とする時刻。 |
| `timeZone` | `string` | **必須** 日付を決める地域（IANA の名前。'Asia/Tokyo'）。端末の設定に任せず、業務で使う地域を渡す。 |
| `weekStartsOn` | `number` | 週の最初の曜日（0 = 日曜。既定 1 = 月曜）。 |

### DraftCondition

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `id` | `string` | **必須**  |
| `field` | `string` | **必須**  |
| `op` | `'between' \| 'startsWith' \| 'on' \| 'contains' \| 'notContains' \| 'equals' \| 'notEquals' \| 'eq' \| 'neq' \| 'gte' \| 'lte' \| 'gt' \| 'lt' \| 'onOrAfter' \| 'onOrBefore' \| 'dateBetween' \| 'during' \| 'lastDays' \| 'nextDays' \| 'is' \| 'isNot' \| 'anyOf' \| 'noneOf' \| 'hasAny' \| 'hasAll' \| 'hasNone' \| 'empty' \| 'notEmpty'` | **必須**  |
| `value` | `unknown` |  |

### DraftGroup

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `id` | `string` | **必須**  |
| `match` | `'all' \| 'any'` | **必須**  |
| `items` | `readonly DraftNode[]` | **必須**  |

### Filter

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `config` | `FilterConfig` | **必須**  |
| `draft` | `ReadSignal<DraftGroup>` | **必須** 編集中の条件（FilterBuilder が表示する）。 |
| `applied` | `ReadSignal<FilterData>` | **必須** 検索に使う条件。apply・load・clear でだけ変わる。 |
| `changed` | `ReadSignal<boolean>` | **必須** 編集中の条件が、検索に使っている条件と違うか。 |
| `count` | `ReadSignal<number>` | **必須** 条件の数。 |
| `issueOf` | `(id: string) => 'required' \| 'format' \| 'version' \| 'tooDeep' \| 'tooMany' \| 'emptyGroup' \| 'unknownField' \| 'unknownOperator' \| 'invalidValue' \| 'unknownOption' \| 'outOfRange' \| 'order' \| undefined` | **必須** 編集中の条件の誤り（条件の id ごと）。apply したあとにだけ画面へ出す。 |
| `showIssues` | `ReadSignal<boolean>` | **必須** 誤りを出す時期になったか（apply に失敗したあと）。 |
| `apply` | `() => boolean` | **必須** 編集中の条件を確かめて、検索に使う。誤りがあれば何も変えず false。 |
| `load` | `(input: unknown) => FilterParseResult` | **必須** 条件データを読み込む。ok なら検索にも使う。ok でなければ、使える条件だけを編集中にし、検索に使う条件は変えない。 |
| `clear` | `() => void` | **必須** 条件をすべて消して、検索にも反映する。 |
| `addCondition` | `(groupId?: string) => string \| undefined` | **必須** 条件を足して、その id を返す（上限に達していれば undefined）。 |
| `addGroup` | `(groupId?: string) => string \| undefined` | **必須** 条件が 1 つ入ったグループを足す。 |
| `canAddCondition` | `() => boolean` | **必須**  |
| `canAddGroup` | `(depth: number) => boolean` | **必須** 深さ depth（いちばん外側が 1）のグループの中に、グループを足せるか。 |
| `remove` | `(id: string) => void` | **必須** 条件かグループを消す。空になったグループも消す。 |
| `setMatch` | `(groupId: string, match: 'all' \| 'any') => void` | **必須**  |
| `setField` | `(id: string, field: string) => void` | **必須**  |
| `setOperator` | `(id: string, op: 'between' \| 'startsWith' \| 'on' \| 'contains' \| 'notContains' \| 'equals' \| 'notEquals' \| 'eq' \| 'neq' \| 'gte' \| 'lte' \| 'gt' \| 'lt' \| 'onOrAfter' \| 'onOrBefore' \| 'dateBetween' \| 'during' \| 'lastDays' \| 'nextDays' \| 'is' \| 'isNot' \| 'anyOf' \| 'noneOf' \| 'hasAny' \| 'hasAll' \| 'hasNone' \| 'empty' \| 'notEmpty') => void` | **必須**  |
| `setValue` | `(id: string, value: unknown) => void` | **必須**  |

### FilterOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `fields` | `MaybeReactive<readonly FilterField[]>` | **必須** 検索できる項目。関数で渡すと、権限などで変わる項目に追従する。 |
| `initial` | `unknown` | 最初の条件。確かめてから使う（decodeFilter の結果や、保存した条件をそのまま渡せる）。使えない条件があれば、検索には使わない。 |
| `maxConditions` | `number` | 条件の数の上限（既定 20）。 |
| `maxDepth` | `number` | グループの深さの上限。いちばん外側が 1（既定 3）。 |

### FilterBuilderProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `filter` | `Filter` | 作成時 | **必須** 条件の状態（createFilter）。 |
| `label` | `string` | 作成時 | 読み上げる名前（既定「検索条件」）。 |
| `disabled` | `MaybeReactive<boolean>` | 追従 | 操作できなくする。 |
| `onApply` | `() => void` | コールバック | 「この条件で検索」「条件をクリア」で、検索に使う条件が決まったとき。filter.applied() を見ていれば要らない。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### SavedFilter

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `id` | `string` | **必須**  |
| `name` | `string` | **必須**  |
| `data` | `unknown` | **必須** 保存した条件データ。読み込むたびに確かめるので、型は unknown のままでよい。 |

### SavedFilters

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `items` | `ReadSignal<readonly SavedFilter[]>` | **必須**  |
| `busy` | `ReadSignal<boolean>` | **必須** 読み込み中・保存中・削除中。 |
| `error` | `ReadSignal<'load' \| 'save' \| 'remove' \| undefined>` | **必須**  |
| `selected` | `ReadSignal<string>` | **必須** 選んでいる保存した条件の id。 |
| `broken` | `ReadSignal<string>` | **必須** 使えない条件があって検索しなかったときの、保存した条件の名前。 |
| `removable` | `boolean` | **必須**  |
| `reload` | `() => Promise<void>` | **必須**  |
| `save` | `(name: string) => Promise<boolean>` | **必須** 編集中の条件を確かめてから、名前を付けて保存する。条件に誤りがあれば保存せず false。 |
| `select` | `(id: string) => FilterParseResult \| undefined` | **必須** 保存した条件を読み込む。使えない条件があれば、検索には使わない。 |
| `remove` | `(id: string) => Promise<boolean>` | **必須**  |

### SavedFilterStore

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `list` | `(options: { signal: AbortSignal }) => Promise<readonly SavedFilter[]>` | **必須**  |
| `save` | `(input: { name: string; data: FilterData }) => Promise<SavedFilter>` | **必須**  |
| `remove` | `(id: string) => Promise<void>` |  |

### SavedFilterBarProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `saved` | `SavedFilters` | 作成時 | **必須** 保存した条件の状態（createSavedFilters）。 |
| `disabled` | `MaybeReactive<boolean>` | 追従 | 操作できなくする。 |
| `onApply` | `() => void` | コールバック | 保存した条件を選んで、検索に使う条件が決まったとき。filter.applied() を見ていれば要らない。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type FilterFieldType = 'text' | 'number' | 'date' | 'select' | 'multiselect';
type FilterMatch = 'all' | 'any';
type FilterNode = FilterCondition | FilterGroup;
type FilterOperator = keyof typeof OPERANDS;
type FilterPeriod = (typeof PERIODS)[number];
type FilterValue = string | number | readonly string[] | readonly [number, number];
type FilterIssueCode = | 'format' | 'version' | 'tooDeep' | 'tooMany' | 'emptyGroup' | 'unknownField' | 'unknownOperator' | 'required' | 'invalidValue' | 'unknownOption' | 'outOfRange' | 'order';
type FilterParseResult = { ok: true; data: FilterData } | { ok: false; issues: readonly FilterIssue[]; usable: FilterData };
type DraftNode = DraftCondition | DraftGroup;
type SavedFiltersError = 'load' | 'save' | 'remove';
```

## 条件データ

```json
{
  "version": 1,
  "root": {
    "match": "all",
    "items": [
      { "field": "appliedAt", "op": "during", "value": "thisMonth" },
      { "match": "any", "items": [
        { "field": "status", "op": "is", "value": "interview" },
        { "field": "score", "op": "gte", "value": 80 }
      ] }
    ]
  }
}
```

| 項目の型 | 演算子（`op`） | 値（`value`） |
| --- | --- | --- |
| `text` | `contains`・`notContains`・`startsWith`・`equals`・`notEquals` | 文字列（200 文字まで） |
| `number` | `gte`・`lte`・`gt`・`lt`・`eq`・`neq` / `between` | 数値 / `[最小, 最大]`（両端を含む） |
| `date` | `on`・`onOrAfter`・`onOrBefore` / `dateBetween` | `'2026-12-31'` / `['2026-01-01', '2026-12-31']`（両端を含む） |
| `date`（相対） | `during` / `lastDays`・`nextDays` | `today`・`yesterday`・`thisWeek`・`lastWeek`・`thisMonth`・`lastMonth`・`thisYear`・`lastYear` / 日数（今日を含む） |
| `select` | `is`・`isNot` / `anyOf`・`noneOf` | 選択肢の値 / 値の配列 |
| `multiselect` | `hasAny`・`hasAll`・`hasNone` | 値の配列 |
| すべて | `empty`・`notEmpty` | なし |

`field` は、項目の `id` です。DB の列名と同じにする必要はありません。サーバーで、許した `id` だけを列に対応づけます。

## 編集中の条件と、検索に使う条件

`filter.draft()` は編集中、`filter.applied()` は検索に使う条件です。**入力のたびには検索しません。** 「この条件で検索」（値の欄での Enter も）で確かめてから、`applied` に移ります。値が空・範囲の外などの誤りがあれば、`applied` は変わらず、誤りの欄へ移ります。

| 操作 | draft | applied |
| --- | --- | --- |
| 条件を足す・変える・消す | 変わる | そのまま（「まだ反映していません」と出る） |
| `apply()` | そのまま | 正しければ draft と同じになる。誤りがあればそのままで `false` |
| `clear()` | 空 | 空 |
| `load(data)`・保存した条件を選ぶ | 読み込んだ条件 | すべて使えるときだけ、同じになる |

## 相対的な日付

「今月」は、いつ・どの地域で数えるかで変わります。条件データには「今月」のまま保存し、**検索に使う直前に `resolveFilter` で日付の範囲に直します。**

```ts
const request = resolveFilter(filter.applied(), { now: new Date(), timeZone: 'Asia/Tokyo' });
// { field: 'appliedAt', op: 'during', value: 'thisMonth' } → { field: 'appliedAt', op: 'dateBetween', value: ['2026-12-01', '2026-12-31'] }
```

- `timeZone` は省略できません。端末の設定ではなく、業務で使う地域を渡します。週の始まりは `weekStartsOn`（既定は月曜）です。
- 一覧と一括操作には、**同じ 1 回の結果**を使います。別々に直すと、日付をまたいだときに対象が変わります。
- サーバーで直すなら、保存した条件データをそのまま送り、サーバーで同じ規則を実装します。`resolveFilter` は DOM を使わないので、Node.js でも動きます。
- 日時（時刻つき）の列と比べるときは、サーバーで「その地域の 0 時から、次の日の 0 時の手前まで」に直します。

## 読み込み・保存

- `encodeFilter` / `decodeFilter`: URL などの文字との変換です。`router.setQuery({ filter: encodeFilter(filter.applied()) })` のように使います。
- `parseFilter`: 保存した値や受け取った値を確かめます。知らない項目・演算子、選択肢に無い値、深さ・数の上限を見ます。
- `createSavedFilters` と `SavedFilterBar`: 名前を付けて保存する画面です。保存先は `{ list, save, remove }` の 3 つの関数でつなぎます。だれが見られるか・消せるかは、サーバーが決めます。

**使えない条件が 1 つでもあれば、`ok` は `false` です。** `usable` は使える条件だけを残したもので、**もとより広く一致します**。人に確かめてもらうために編集欄へ出すだけにし、そのまま検索や一括操作をしません。

上限は、条件が 20 個（`maxConditions`）、グループの深さが 3（`maxDepth`。いちばん外側が 1）です。

## サーバーの責任

画面から届く条件データは、信用しません。サーバーで、次を行います。

1. `version`・項目・演算子・値の形・深さと数の上限を確かめる（`parseFilter` を使える）。
2. 項目の `id` を、許した列に対応づける。値は必ずプレースホルダーで渡す。
3. テナントと権限の絞り込みを、**条件とは別に、いちばん外側の AND で**付ける。
4. `'@me'` のような特別な値を、ログインしている利用者に置き換える。

## 注意

- 選択肢（`options`）に無い値は、使えない条件とみなします。サーバーから読む選択肢は、**読み込めてから** `createFilter` を作ります。
- 候補が多い項目（数千人の担当者など）を、入力しながらサーバーで探すことはできません。
- 1 つの条件に「否定」のグループ（NOT）は付けられません。`isNot`・`noneOf` などを使います。

## 使い分け

**する**

- 検索には `filter.applied()` を使い、`resolveFilter` で相対的な日付を直してから送る。
- URL・保存・API の値は、`decodeFilter` か `parseFilter` で確かめ、`ok` のときだけ検索に使う。
- よく使う条件（「自分の担当」など）は、保存した条件として用意しておく。

**しない**

- `filter.draft()` で検索する（値が空の条件や、形の違う値が入っている）。
- `ok: false` の `usable` で、そのまま一括操作をする（もとの条件より広く一致する）。
- 条件データを、サーバーで確かめずに SQL に組み立てる。
