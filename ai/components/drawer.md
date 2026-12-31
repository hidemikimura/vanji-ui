## 名前の付け方

Dialog と同じです（`heading` か `label`）。

## よくある誤り

### 出る位置を left / right で指定する

`start`・`end`・`top`・`bottom` です。`open` の扱いは [Dialog](../dialog/) の誤りの例と同じです。

```ts type-error
Drawer({ open: signal(false), placement: 'right', heading: '詳細' });
```

```ts right
Drawer({ open: signal(false), placement: 'end', heading: '詳細' });
```
