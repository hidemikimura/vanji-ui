---
examples: [checkbox/indeterminate]
---

## 名前の付け方

第 2 引数の文字が名前です（`Checkbox({ checked }, '同意する')`）。文字を置かないときだけ `label`。Field で包む必要はありません。

## よくある誤り

### value でチェックの状態を渡す

状態は `checked` です。`value` は、フォームで送る文字です。`onChange` は、真偽値を受け取ります。

```ts type-error
const agreed = signal(false);
Checkbox({ value: agreed }, '同意する');
```

```ts right
const agreed = signal(false);
Checkbox({ checked: agreed, onChange: checked => console.log(checked) }, '同意する');
```
