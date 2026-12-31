---
examples: [combobox/multiple, combobox/load]
---

## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。テストでは `getByRole('combobox', { name })` で選べます。

## よくある誤り

### 複数選択の値を value に入れる

`multiple: true` のときは `values`（配列）です。`value` は使われません。

```ts type-error
const tags = signal<readonly string[]>([]);
Combobox({ multiple: true, value: tags, options: [{ value: 'vip', label: 'VIP' }] });
```

```ts right
const tags = signal<readonly string[]>([]);
Combobox({ multiple: true, values: tags, options: [{ value: 'vip', label: 'VIP' }] });
```

### 打った文字を、値として読む

打っただけの文字は値になりません。`onSearch` で受け取るか、`creatable` を付けます。サーバー検索は `load` を使うと、古い問い合わせが中止されます。
