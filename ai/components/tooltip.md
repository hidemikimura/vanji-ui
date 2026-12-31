## 名前の付け方

ツールチップは説明です。アイコンだけのボタンの名前は、ボタンの `label` で付けます。

## よくある誤り

### 囲む相手を props に入れる

```ts type-error
Tooltip({ content: '削除', children: Button({}, '削除') });
```

```ts right
Tooltip({ text: '元に戻せません' }, Button({}, '削除'));
```
