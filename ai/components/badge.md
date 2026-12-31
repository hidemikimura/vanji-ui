## 名前の付け方

中身の文字が名前です。色だけで状態を伝えません。

## よくある誤り

### 種類の名前を推測する

`error`・`default`・`destructive` はありません。`danger`・`neutral` です（Alert・Button・toast も `error` ではなく `danger`）。

```ts type-error
Badge({ variant: 'error' }, '失敗');
```

```ts right
Badge({ variant: 'danger' }, '失敗');
```
