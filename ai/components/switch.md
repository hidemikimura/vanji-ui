## 名前の付け方

第 2 引数の文字が名前です。文字を置かないときだけ `label`。

## よくある誤り

### value で状態を渡す

Checkbox と同じく、状態は `checked` です。

```ts type-error
Switch({ value: signal(true) }, '通知');
```

```ts right
Switch({ checked: signal(true) }, '通知');
```
