## 名前の付け方

意味のあるアイコンだけ `label` を付けます。隣に文字があるとき・ボタンの中では付けません。

## よくある誤り

### 登録していない名前で選ぶ

登録していない名前は、何も描かれません（警告も出ません）。定義を読み込んで `icon` に渡します。

```ts wrong
Icon({ name: 'trash' });
```

```ts right
import { trash } from '@hidemikimura/vanji-ui/icons';
Icon({ icon: trash });
```
