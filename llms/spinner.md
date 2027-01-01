# Spinner

`Spinner` は、読み込み中を示す回転するアイコンです。

```ts
import { Spinner } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`label`（既定「読み込み中」）。隣に同じ意味の文字があるときは `decorative: true`。

## 例

### 大きさと色

```ts
import { Spinner, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ direction: 'horizontal', gap: 4, align: 'center' }, [
    Spinner({ size: 'sm' }),
    Spinner({}),
    Spinner({ size: 'lg' }),
    Spinner({ size: 'lg', variant: 'primary', label: 'データを取得しています' }),
  ]);
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Spinner(props: SpinnerProps = {}): Renderable // 読み込み中を示すスピナー。
```

### SpinnerProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `size` | `MaybeReactive<'sm' \| 'md' \| 'lg'>` | 追従 | 大きさ（sm 16px・md 20px・lg 24px。既定 md）。 |
| `variant` | `MaybeReactive<'current' \| 'primary'>` | 追従 | 色（current: 周りの文字色、primary: 主色。既定 current）。 |
| `label` | `MaybeReactive<string>` | 追従 | 読み上げる文言（既定: 「読み込み中」）。 |
| `decorative` | `boolean` | 作成時 | 読み上げない（ボタンの中など、ほかで状態を伝えているとき）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type SpinnerSize = 'sm' | 'md' | 'lg';
type SpinnerVariant = 'current' | 'primary';
```

## 注意

- 既定では `role="status"` で、「読み込み中」を読み上げます。文言は `label` で変えられ、辞書（`common.loading`）でも変えられます。
- **すぐ隣に「保存しています…」などの文字があるときは `decorative: true` にします**（読み上げから外れ、二重に読まれません）。読み込み中の領域をまとめて伝えるときは、領域の側に `role="status"` を付けます（上の 2 つ目の例）。
- 色は周りの文字色に従います（`variant: 'current'`）。`variant: 'primary'` で主色です。背景とのコントラストは、使う側で 3:1 以上を確かめます。
- 大きさは `size`（`sm` 16px・`md` 20px・`lg` 24px）です。
- 「視差効果を減らす」設定では回転しません。
- ボタンの処理中は、スピナーを自分で置かず、[Button](./button.md) の `loading` を使います。

## 公開クラス

- `vj-spinner`: `Spinner` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 読み込みに時間がかかる場所に置く（`role="status"` で「読み込み中」を伝える）。
- すぐ隣に「読み込み中…」の文字があるときは `decorative: true` にする。
- 形が決まっている内容なら、読み込み後と同じ大きさの場所を空けておく（[Skeleton](./skeleton.md)）。

**しない**

- ボタンの処理中に使う。それは [Button](./button.md) の `loading`。
- 1 つの画面で、何個も同時に回す。
- 終わったあとも置いたままにする。
