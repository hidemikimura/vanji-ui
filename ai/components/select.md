---
examples: [select/placeholder, select/dependent]
---

## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。

## よくある誤り

### 選択肢を子の要素で渡す

```ts type-error
Select({ value: signal('') }, html`<option value="a">A</option>`);
```

```ts right
Select({ value: signal('a'), options: [{ value: 'a', label: 'A' }] });
```

### 変更を断ったあと、表示を戻さない

getter を渡して `onChange` で断ったとき、値は変わらないので、部品は表示を戻しません。`event.target` を元の値に戻します。

```ts wrong
const tenant = signal('aoba');
Select({ value: () => tenant(), options: [{ value: 'aoba', label: '青葉' }, { value: 'minato', label: 'みなと' }], onChange: next => { if (confirm('破棄しますか？')) tenant.set(next); } });
```

```ts right
const tenant = signal('aoba');
Select({
  value: () => tenant(),
  options: [{ value: 'aoba', label: '青葉' }, { value: 'minato', label: 'みなと' }],
  onChange: (next, event) => {
    if (confirm('破棄しますか？')) tenant.set(next);
    else (event.target as HTMLSelectElement).value = tenant();
  },
});
```
