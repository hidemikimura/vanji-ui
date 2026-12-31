---
examples: [filter/saved]
---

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

```ts right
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

```ts wrong
const filter = createFilter({ fields: [{ id: 'name', label: '名前', type: 'text' }] });
const query = computed(() => JSON.stringify(filter.draft()));
```

```ts right
const filter = createFilter({ fields: [{ id: 'name', label: '名前', type: 'text' }] });
const query = computed(() => encodeFilter(resolveFilter(filter.applied(), { now: new Date(), timeZone: 'Asia/Tokyo' })));
```

### 使えない条件を捨てて、そのまま検索する

```ts wrong
const config = { fields: [{ id: 'name', label: '名前', type: 'text' as const }] };
const result = decodeFilter(location.hash.slice(1), config);
const data = result.ok ? result.data : result.usable; // もとより広く一致する
```

```ts right
const filter = createFilter({ fields: [{ id: 'name', label: '名前', type: 'text' }] });
const result = filter.load(location.hash.slice(1)); // 使えない条件があれば、検索には使わず、編集欄にだけ出す
const message = result.ok ? '' : '使えない条件があります。残りの条件を確かめてください';
```

### timeZone を省く

```ts type-error
resolveFilter(EMPTY_FILTER, { now: new Date() });
```

```ts right
resolveFilter(EMPTY_FILTER, { now: new Date(), timeZone: 'Asia/Tokyo' });
```

## テスト

- 条件は `getByRole('group', { name: '条件 1' })` で選び、中の `項目`・`比べ方` は `getByLabel(…).selectOption({ label })`、値は型に合う役割（`textbox`・`spinbutton`・`combobox`）で操作します。
- 比べ方の選択肢の文字は `'… を含む'`・`'… 以上'` です（`…` は値の入る場所）。
- 「検索 → 再読み込み → 同じ条件と件数」「値が空のまま検索 → 検索されず誤りの欄へ」「壊れた URL」を確かめます。
- 相対的な日付は、`resolveFilter` に決まった `now` を渡して、単体テストで確かめます（月末・年末・週の始まり・地域の日付の境）。
