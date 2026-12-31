---
examples: [form/rows]
---

## 責任の範囲

| すること | 部品 | 呼び出し側 |
| --- | --- | --- |
| 値・変更の有無・操作済み | `createForm` | `initial` に保存済みの値を渡す |
| 誤りを出す時期 | 項目を離れたあと・保存を押したあと | 変えるなら `showErrors` |
| 二重送信 | 保存中の `submit` は送らず `'busy'` | 別のタブ・通信のやり直しは、サーバーで防ぐ |
| サーバーの誤り | 項目に出し、値が変わったら消す | API の誤りを `FormSubmitError` に変える |
| 数値・日付の変換 | しない（入力欄の値は文字列） | `onSubmit` で変換する |
| 離脱の確認 | しない | `guard.register(form)`（guard） |

## 値の渡し方

- `form.field('name').value` と、`FormField` の第 2 引数の `value` は、**書き込めるシグナル**です。`value` に**呼ばずに**渡すと双方向になります。
- `form.values`・`form.dirty`・`form.saving`・`form.error` は読み取りのシグナルです。`Button({ loading: form.saving })` のように呼ばずに渡すか、穴の中や getter で `form.dirty()` と読みます。
- `field.error`・`field.dirty`・`field.touched`・`row.index` は getter です。
- `initial`・`validate`・`checks`・`onSubmit` は、作るときに 1 回だけ読みます。

## よくある誤り

### value を呼んで渡す

```ts wrong
const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
FormField({ field: form.field('name'), label: '名前' }, (f, value) => Input({ ...f, value: value() }));
```

```ts right
const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
FormField({ field: form.field('name'), label: '名前' }, (f, value) => Input({ ...f, value }));
```

### ない項目・行の中を field で指す

```ts type-error
const form = createForm({ initial: { lines: [{ code: '' }] }, onSubmit: () => {} });
form.field('lines.0.code');
```

```ts right
const form = createForm({ initial: { lines: [{ code: '' }] }, onSubmit: () => {} });
html`${each(form.list('lines').rows(), row => html`<div>${FormField({ field: row.field('code'), label: 'コード' }, (f, value) => Input({ ...f, value }))}</div>`, { key: 'key' })}`;
```

### 失敗を握りつぶして、保存できたことにする

`onSubmit` が例外を投げなければ、保存できたとみなします。

```ts wrong
const save = async (values: { name: string }) => fetch('/api/users', { method: 'POST', body: JSON.stringify(values) });
createForm({ initial: { name: '' }, onSubmit: async values => void (await save(values).catch(console.error)) });
```

```ts right
const save = async (values: { name: string }) => {
  const response = await fetch('/api/users', { method: 'POST', body: JSON.stringify(values) });
  if (response.status === 422) throw new FormSubmitError({ fields: ((await response.json()) as { fields: Record<string, string> }).fields });
  if (!response.ok) throw new Error(`HTTP ${response.status}`); // fetch は 404 や 500 でも例外にならない
};
createForm({ initial: { name: '' }, onSubmit: values => save(values) });
```

## テスト

- 「入力 → 保存 → 閉じて開き直す」を、キー入力（`pressSequentially`）で確かめます。
- 非同期の検証は、最初の確認だけを遅くして、続けて別の値を入れ、古い誤りが出ないことを確かめます（testing.md の「非同期の検証の順序」）。
- 明細行は、`getByRole('group', { name: '1 行目' })` のように、行に名前を付けて選びます。
- 単体テストで `createForm` を使うときは、vanji の `root(() => createForm(…))` の中で作り、`dispose` で片付けます。
