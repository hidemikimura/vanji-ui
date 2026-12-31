## 名前の付け方

`message` がそのまま読み上げられます。

## よくある誤り

### 部品として画面に置く、error で呼ぶ

`toast` は関数です。置き場は自動で作られます。失敗は `toast.danger` です。保存の失敗のように、直してやり直すものは、画面の中の Alert でも伝えます。

```ts type-error
toast.error('保存できませんでした');
```

```ts right
toast.danger('保存できませんでした');
```
