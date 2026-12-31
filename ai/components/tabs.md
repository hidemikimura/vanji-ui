## 名前の付け方

並びは `label`、タブは `items` の `label`。

## よくある誤り

### 中身を content / children で渡す

```ts type-error
Tabs({ items: [{ value: 'a', label: '基本', content: '本文' }] });
```

```ts right
Tabs({ items: [{ value: 'a', label: '基本', panel: '本文' }] });
```

### 開いたタブだけが作られると考える

すべてのパネルを最初に作ります。重い中身は、パネルの中で `when(tab() === 'log', …)` を使います。
