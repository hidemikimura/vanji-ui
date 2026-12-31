## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。

## よくある誤り

### Date を渡す、入力のたびの値を待つ

値は `'YYYY-MM-DD'` の文字列です（`time` は `'YYYY-MM-DDTHH:mm'`、`range` は `'開始/終了'`）。`onInput` はなく、確定したときに `onChange` が呼ばれます。

```ts type-error
DateInput({ value: new Date() });
```

```ts right
const due = signal('2026-12-31');
DateInput({ value: due, onChange: value => console.log(value) });
```
