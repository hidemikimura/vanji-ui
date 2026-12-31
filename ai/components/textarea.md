## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。

## よくある誤り

### 値を、中身（第 2 引数）で渡す

値の渡し方と、コールバックの引数は [Input](../input/) と同じです。

```ts type-error
Textarea({}, '本文');
```

```ts right
const memo = signal('本文');
Textarea({ value: memo });
```
