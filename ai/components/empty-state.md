## 名前の付け方

`heading` が見出しになります。レベルは `level`（既定 2）。

## よくある誤り

### 見出しを title で渡す

Alert の見出しは `title`、EmptyState・PageHeader・Dialog・Popover・toast の見出しは `heading` です。

```ts type-error
EmptyState({ title: '注文はありません' });
```

```ts right
EmptyState({ heading: '注文はありません' });
```
