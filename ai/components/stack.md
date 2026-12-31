## 名前の付け方

並べるだけなので、名前は要りません。

## よくある誤り

### gap に CSS の長さを渡す

`gap` は 4px の何倍かの数です。`gap: 16` は 64px になります。

```ts type-error
Stack({ gap: '16px' }, ['a', 'b']);
```

```ts right
Stack({ gap: 4 }, ['a', 'b']);
```

### 向きを row / column で指定する

```ts type-error
Stack({ direction: 'row' }, ['a', 'b']);
```

```ts right
Stack({ direction: 'horizontal' }, ['a', 'b']);
```
