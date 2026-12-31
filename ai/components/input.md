---
examples: [input/types]
---

## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。`placeholder` は名前の代わりになりません。

## よくある誤り

### 値を、呼んでから渡す

`name()` は固定値です。打った文字は画面に出ますが、`name` は変わらず、保存で消えます。

```ts wrong
const name = signal('');
Input({ value: name() });
```

```ts right
const name = signal('');
Input({ value: name });
```

### getter だけを渡す

オブジェクトの 1 項目のような読み取り専用の値は、コールバックで書き戻します。

```ts wrong
const form = signal({ name: '', email: '' });
Input({ value: () => form().name });
```

```ts right
const form = signal({ name: '', email: '' });
Input({ value: () => form().name, onInput: name => form.update(f => ({ ...f, name })) });
```

### コールバックの引数を、イベントとして扱う

第 1 引数は値（文字列）、第 2 引数がイベントです。`onInput` は入力のたび、`onChange` は確定したとき（フォーカスが外れたとき）です。React の `onChange` に当たるのは `onInput` です。

```ts type-error
const name = signal('');
Input({ value: () => name(), onChange: e => name.set(e.target.value) });
```

```ts right
const name = signal('');
Input({ value: () => name(), onInput: value => name.set(value) });
```

### 数を渡す

`type: 'number'` でも、値は文字列です。

```ts type-error
const amount = signal(0);
Input({ type: 'number', value: amount });
```

```ts right
const amount = signal('0');
const total = computed(() => Number(amount()) * 1.1);
Input({ type: 'number', value: amount });
```
