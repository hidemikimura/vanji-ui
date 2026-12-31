# Toast

通知は `toast()` 関数で出します。部品を自分で置く必要はありません（最初の呼び出しで、画面の右下に置き場が作られます）。

```ts
import { toast } from '@hidemikimura/vanji-ui';

toast('保存しました');
toast.success('保存しました');
toast.danger('保存できませんでした', { heading: 'エラー' });
toast({
  heading: '削除しました',
  message: '注文 A-1024',
  variant: 'success',
  action: { label: '元に戻す', onClick: undo },
});
```

`toast(message)` / `toast(options)` と、種類ごとの `toast.info` / `toast.success` / `toast.warning` / `toast.danger(message, options?)` があります。戻り値の `dismiss()` で、その通知をあとから消せます。`toast.clear()` は、すべての通知を消します。

```ts
import { toast } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`message` がそのまま読み上げられます。

## よくある誤り

### 部品として画面に置く、error で呼ぶ

`toast` は関数です。置き場は自動で作られます。失敗は `toast.danger` です。保存の失敗のように、直してやり直すものは、画面の中の Alert でも伝えます。

誤り（型エラーになる）:

```ts
toast.error('保存できませんでした');
```

正しい:

```ts
toast.danger('保存できませんでした');
```

## 例

### 種類（toast.info / success / warning / danger）

```ts
import { Button, Stack, toast } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ direction: 'horizontal', gap: 2, wrap: true }, [
    Button({ onClick: () => toast('新しい注文が 3 件あります') }, 'info（既定）'),
    Button({ onClick: () => toast.success('保存しました') }, 'success'),
    Button({ onClick: () => toast.warning('在庫が残り 5 個です') }, 'warning'),
    Button({ onClick: () => toast.danger('保存できませんでした。通信を確かめてください') }, 'danger（自動では消えない）'),
  ]);
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
toast: ((input: string | ToastOptions) => ToastHandle) & { info: (message: string, options?: Omit<ToastOptions, "variant" | "message">) => ToastHandle; success: (message: string, options?: Omit<ToastOptions, "variant" | "message">) => ToastHandle; warning: (message: string, options?: Omit<ToastOptions, "variant" | "message">) => ToastHandle; danger: (message: string, options?: Omit<ToastOptions, "variant" | "message">) => ToastHandle; clear: () => void; } // 画面の隅に出す通知。`toast.success('保存しました')`、`toast({ message, action: { label: '元に戻す', onClick } })`。
```

### ToastHandle

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `dismiss` | `() => void` | **必須**  |

### ToastOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `message` | `string` | **必須** 通知の文言。 |
| `heading` | `string` | 見出し（太字で 1 行目に出す）。 |
| `variant` | `'info' \| 'success' \| 'warning' \| 'danger'` | 種類（既定 info）。warning・danger は role="alert" で読み上げる。 |
| `duration` | `number` | 自動で消えるまでのミリ秒。0 で消えない。既定: info・success 5 秒、warning 8 秒、danger とボタン付きは消えない。 |
| `dismissible` | `boolean` | 閉じるボタンを出す（既定 true）。 |
| `action` | `{ label: string; onClick?: () => void }` | 操作のボタン（「元に戻す」など）。押すと onClick を呼んで閉じる。 |

### そのほかの型

```ts
type ToastVariant = AlertVariant;
```

## 表示時間と操作

- 既定では、info / success は 5 秒、warning は 8 秒で消えます。**danger は自動では消えません。**
- **操作（`action`）を付けた通知も自動では消えません**（押す前に消えないように）。`duration`（ミリ秒）で変えられ、`0` は消えません。
- マウスが乗っている間・フォーカスがある間は、時間が止まります。
- すべての通知に閉じるボタンが付きます（`dismissible: false` で外せます。そのときは、自動で消えるか `dismiss()` で消すようにします）。
- 操作のボタンを押すと、`onClick` を呼んで通知を閉じます。

## アクセシビリティ

- 置き場には、`role="status"`（polite）と `role="alert"`（assertive）のライブリージョンがあります。info / success は polite、warning / danger は assertive で読み上げられます。種類の名前（「エラー」など）も読み上げられます。
- 通知は、開いているモーダル（[Dialog](./dialog.md)・[Drawer](./drawer.md)）の**中**へ移して出します。モーダルの外は操作できなくなり、外にある通知は押せなくなるためです。モーダルを閉じると元の場所に戻ります。
- 自動で消える通知は、キーボードだけの人が読み終える前に消えることがあります。重要な情報は通知だけに頼らず、画面の中にも出します（[Alert](./alert.md)）。

## CSS 変数

- `--vj-toast-radius`: 通知の角丸（既定 `var(--vj-radius-overlay)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 使い分け

**する**

- 保存した・送信したなど、操作の結果を短く知らせる（`toast.success('保存しました')`）。
- 失敗には `toast.danger` を使う（自動では消えない）。
- 取り消しなどの操作を付けるときは `action` を渡す。
- 時間のかかる処理は、`duration: 0` で出して、終わったら `dismiss()` で消す。

**しない**

- 読み終える前に消えては困る、大事な情報を通知だけで伝える（画面の中の [Alert](./alert.md) にも出す）。
- 1 回の操作で、通知を何個も続けて出す。
- 操作を止めて答えてほしいことを通知で聞く。それは [Dialog](./dialog.md)。
