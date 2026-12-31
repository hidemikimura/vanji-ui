---
examples: [button/states]
---

## 名前の付け方

中身の文字が名前です。`iconOnly` のときは `label` が必須です（アイコンの `label` や Tooltip では付きません）。

## よくある誤り

### 処理中の値を、呼んでから渡す

`saving()` は、その時点の値（固定値）です。シグナルのまま渡します。

```ts wrong
const saving = signal(false);
Button({ loading: saving() }, '保存');
```

```ts right
const saving = signal(false);
Button({ loading: saving }, '保存');
```

### 中身を children で渡す、disabled だけで二重送信を防ぐ

中身は第 2 引数です。送信の処理の先頭でも止めます（Enter での送信は、ボタンを通りません）。

```ts type-error
Button({ children: '保存', onClick: () => {} });
```

```ts right
const saving = signal(false);
const save = async () => {
  if (saving()) return;
  saving.set(true);
  try {
    await fetch('/api/members', { method: 'POST' });
  } finally {
    saving.set(false);
  }
};
Button({ loading: saving, onClick: save }, '保存');
```
