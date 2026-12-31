---
examples: [field/validation, field/server-error]
---

## 名前の付け方

`label` が、中の部品の名前になります。「必須」の印は名前に含まれません（`getByRole('textbox', { name: '名前', exact: true })` で選べる）。

## よくある誤り

### 中の部品を、関数ではなくそのまま渡す

第 2 引数は関数です。受け取った `f` を `...f` で広げないと、ラベル・誤り・必須が結び付きません。

```ts type-error
const name = signal('');
Field({ label: '名前' }, Input({ value: name }));
```

```ts wrong
const name = signal('');
Field({ label: '名前' }, () => Input({ value: name }));
```

```ts right
const name = signal('');
Field({ label: '名前' }, f => Input({ ...f, value: name }));
```

### 誤りを、呼んでから渡す

`error: nameError()` は、作ったときの文言のまま変わりません。

```ts wrong
const name = signal('');
const nameError = computed(() => (name() ? '' : '名前を入力してください'));
Field({ label: '名前', error: nameError() }, f => Input({ ...f, value: name }));
```

```ts right
const name = signal('');
const nameError = computed(() => (name() ? '' : '名前を入力してください'));
Field({ label: '名前', error: nameError }, f => Input({ ...f, value: name }));
```
