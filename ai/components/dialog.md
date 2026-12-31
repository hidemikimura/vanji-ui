---
examples: [dialog/confirm, dialog/guard]
---

## 名前の付け方

`heading` が名前になります。見出しを出さないときは `label`。`alert: true` で alertdialog になり、本文も説明として読み上げられます。

## よくある誤り

### open に getter を渡して、onClose だけで閉じようとする

getter のときは、部品は値を変えません。閉じる操作で呼ばれるのは `onCloseRequest` です。ここで状態を変えます（`onClose` は、閉じたあとに呼ばれるので、呼ばれません）。

```ts wrong
const target = signal<string | null>('A-1');
Dialog({ open: () => target() !== null, heading: '削除しますか？', onClose: () => target.set(null) });
```

```ts right
const target = signal<string | null>('A-1');
Dialog({ open: () => target() !== null, heading: '削除しますか？', onCloseRequest: () => target.set(null) });
```

### when で包んで出し入れする

Dialog は常に置いておき、`open` で開閉します。`when` で取り除くと、閉じたときのフォーカスの戻し先の処理が走りません。

```ts wrong
const open = signal(false);
const view = html`<div>${when(open(), Dialog({ open: true, heading: '編集' }, '本文'))}</div>`;
```

```ts right
const open = signal(false);
const view = html`<div>${Dialog({ open, heading: '編集' }, '本文')}</div>`;
```
