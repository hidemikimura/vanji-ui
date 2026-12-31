## 名前の付け方

カードにロールはありません。見出しは `header` に `<h2>` などを置きます。

## よくある誤り

### 見出しを title で渡す

```ts type-error
Card({ title: '請求先' }, '株式会社サンプル');
```

```ts right
Card({ header: html`<h2>請求先</h2>` }, '株式会社サンプル');
```
