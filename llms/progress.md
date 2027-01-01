# Progress

`Progress` は、ファイルの取り込み・一括の処理・設定の完了の度合いなど、処理の進み具合を示します。

- `value`（0〜`max`。`max` の既定は 100）の割合だけ、棒を満たします。範囲の外の値は 0〜`max` に丸めます。
- `value` を渡さない（`undefined`）と、終わりの分からない処理（不確定）になり、棒が動き続けます。「視差効果を減らす」設定では動きません。
- `label` は棒の上に出し、読み上げの名前にもなります。`showValue: true` で割合（%）も出します。
- 数秒で終わる処理には [Spinner](./spinner.md)（ボタンなら [Button](./button.md) の `loading`）を使います。

```ts
import { Progress } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`label` が名前になります（省略すると「進み具合」だけ）。

## 例

### 割合を示す・終わりの分からない処理（不確定）

```ts
import { Progress, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 5 }, [
    Progress({ label: 'CSV の取り込み', value: 45, showValue: true }),
    Progress({ label: '設定の完了', value: 3, max: 5, showValue: true, variant: 'success' }),
    Progress({ label: '集計を準備しています' }),
    Progress({ label: 'データの移行（細い棒）', value: 70, size: 'sm' }),
  ]);
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Progress(props: ProgressProps = {}): Renderable // 処理の進み具合を横の棒で示す。
```

### ProgressProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `value` | `MaybeReactive<number \| undefined>` | 追従 | 今の値。undefined なら終わりの見えない処理（不確定）。 |
| `max` | `number` | 作成時 | 最大の値（既定 100）。 |
| `label` | `MaybeReactive<string \| undefined>` | 追従 | 何の進み具合か。棒の上に出し、読み上げの名前にもなる。省略すると、読み上げの名前は「進み具合」。 |
| `variant` | `MaybeReactive<'success' \| 'warning' \| 'danger' \| 'primary'>` | 追従 | 棒の色（既定 primary）。 |
| `size` | `'sm' \| 'md'` | 作成時 | 棒の太さ（sm 4px・md 8px。既定 md）。 |
| `showValue` | `boolean` | 作成時 | 割合（%）を出す。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type ProgressVariant = 'primary' | 'success' | 'warning' | 'danger';
```

## 注意

- `value` にシグナルを渡すと、棒だけが書き換わります。終わりが分からない間は `undefined` を入れ、分かるようになったら数を入れます。
- **`label` を渡します。** 読み上げの名前は `label` から作ります。渡さないと「進み具合」（辞書の `progress.label`）とだけ読み上げられ、何の進み具合かは伝わりません。
- `max`・`size` は固定値です。

## カスタマイズ

棒の色 `--vj-progress-fill`、溝の色 `--vj-progress-track` で変えられます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

## CSS 変数

- `--vj-progress-track`: 進み具合の溝（既定 `var(--vj-color-surface-track)`）
- `--vj-progress-fill`: 進み具合の棒（すべての種類）（既定 `var(--vj-color-text-accent)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-progress`: `Progress` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 取り込み・一括の処理など、数秒以上かかり、進み具合が分かる処理に使う。
- `label` で、何の進み具合かを伝える。
- 終わりが分からないときは `value` を渡さない（不確定）。分かるようになったら `value` に数を入れる。
- 失敗したら `variant: 'danger'` にし、理由を [Alert](./alert.md) などで画面に出す。

**しない**

- 数秒で終わる処理に使う。それは [Spinner](./spinner.md)（ボタンなら `loading`）。
- 進み具合と関係のない値（使用量・評価）を、棒で見せるために使う。
- 色だけで成功・失敗を伝える。
