## 名前の付け方

名前は要りません（`<dl>`）。前に見出しを置きます。

## よくある誤り

### 項目を term / description で渡す

```ts type-error
DescriptionList({ items: [{ term: '担当', description: '山田' }] });
```

```ts right
DescriptionList({ items: [{ label: '担当', value: '山田' }] });
```
