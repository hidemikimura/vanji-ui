## 名前の付け方

`Field` で包むか、`label` を渡します。項目は `nodes` の `label`。

## よくある誤り

### 複数選択の値を value に入れる

`selection: 'multiple'` では `values`、`'single'` では `value` です。既定（`'none'`）では選べません。

```ts type-error
Tree({ nodes: [{ value: 'a', label: '本社' }], selection: 'multiple', value: signal<readonly string[]>([]) });
```

```ts right
Tree({ nodes: [{ value: 'a', label: '本社' }], selection: 'multiple', values: signal<readonly string[]>([]) });
```
