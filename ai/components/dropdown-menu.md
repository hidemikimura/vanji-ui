## 名前の付け方

トリガーのボタンの名前が、メニューの名前になります。アイコンだけのトリガーは `Button({ iconOnly: true, label: '行の操作' }, …)`。

## よくある誤り

### 項目に onClick を書く

```ts type-error
DropdownMenu({ trigger: Button({}, '操作'), items: [{ label: '削除', onClick: () => {} }] });
```

```ts right
DropdownMenu({ trigger: Button({}, '操作'), items: [{ label: '削除', onSelect: () => {} }] });
```
