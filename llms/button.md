# Button

`Button` は操作の実行やページの移動に使います。`href` を渡すとリンク（`<a>`）として描かれます。

```ts
import { Button } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

中身の文字が名前です。`iconOnly` のときは `label` が必須です（アイコンの `label` や Tooltip では付きません）。

## よくある誤り

### 処理中の値を、呼んでから渡す

`saving()` は、その時点の値（固定値）です。シグナルのまま渡します。

誤り（型は通るが、動きが違う）:

```ts
const saving = signal(false);
Button({ loading: saving() }, '保存');
```

正しい:

```ts
const saving = signal(false);
Button({ loading: saving }, '保存');
```

### 中身を children で渡す、disabled だけで二重送信を防ぐ

中身は第 2 引数です。送信の処理の先頭でも止めます（Enter での送信は、ボタンを通りません）。

誤り（型エラーになる）:

```ts
Button({ children: '保存', onClick: () => {} });
```

正しい:

```ts
const saving = signal(false);
const save = async () => {
  if (saving()) return;
  saving.set(true);
  try {
    await fetch('/api/members', { method: 'POST' });
  } finally {
    saving.set(false);
  }
};
Button({ loading: saving, onClick: save }, '保存');
```

## 例

### 無効・処理中（シグナルで切り替える）

```ts
import { signal } from '@hidemikimura/vanji';
import { Button, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const saving = signal(false);
  const save = () => {
    saving.set(true);
    setTimeout(() => saving.set(false), 1500);
  };
  return Stack({ direction: 'horizontal', gap: 2, wrap: true }, [
    Button({ variant: 'primary', loading: saving, onClick: save }, '保存（押すと 1.5 秒 処理中）'),
    Button({ disabled: true }, '無効'),
    Button({ variant: 'primary', disabled: true }, '無効'),
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Button(props: ButtonProps = {}, children?: Content): Renderable // ボタン。`Button({ variant: 'primary', onClick: save }, '保存')`
```

### ButtonProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `variant` | `MaybeReactive<'danger' \| 'primary' \| 'secondary' \| 'ghost'>` | 追従 | 見た目（既定 secondary）。画面でいちばん大事な操作だけ primary。 |
| `size` | `MaybeReactive<'sm' \| 'md' \| 'lg'>` | 追従 | 大きさ（既定 md）。 |
| `type` | `'button' \| 'submit' \| 'reset'` | 作成時 | ボタンの種類（既定 button）。フォームを送るときは submit。 |
| `disabled` | `MaybeReactive<boolean>` | 追従 | 押せなくする（ネイティブの disabled。フォーカスは外れる）。 |
| `focusableWhenDisabled` | `boolean` | 作成時 | disabled のあいだもフォーカスできるままにする（ネイティブの disabled ではなく aria-disabled になる）。 押せない理由を Tooltip や aria-describedby で伝えるときに使う。理由の無いボタンには使わない。 |
| `loading` | `MaybeReactive<boolean>` | 追従 | 処理中。押せなくなり、スピナーを出す（フォーカスは残る）。 |
| `iconOnly` | `boolean` | 作成時 | アイコンだけの正方形のボタン。label（aria-label）が必要。 |
| `block` | `boolean` | 作成時 | 幅いっぱい。 |
| `href` | `string` | 作成時 | 指定するとリンク（<a>）になる。 |
| `target` | `string` | 作成時 | リンクを開く先（href のとき。_blank なら rel に noopener が付く）。 |
| `rel` | `string` | 作成時 | リンクの rel（href のとき）。 |
| `download` | `string` | 作成時 | リンク先を保存するときのファイル名（href のとき）。 |
| `label` | `MaybeReactive<string \| undefined>` | 追従 | 読み上げる名前（aria-label）。文字の無いボタンでは必ず渡す。 |
| `haspopup` | `string` | 作成時 | aria-haspopup（メニューを開くボタンなど）。 |
| `expanded` | `MaybeReactive<boolean \| undefined>` | 追従 | aria-expanded（開くものの開閉）。 |
| `prefix` | `Content` | 中身 | 文字の前に置く中身（アイコンなど）。 |
| `suffix` | `Content` | 中身 | 文字の後ろに置く中身（アイコンなど）。 |
| `onClick` | `(event: MouseEvent) => void` | コールバック | 押したとき。disabled・loading のあいだは呼ばれない。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |
| `ref` | `(el: HTMLElement) => void` | 関数 | 中の <button>（href のときは <a>）を受け取る。 |

### そのほかの型

```ts
type ButtonSize = 'sm' | 'md' | 'lg';
type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
```

## 注意

- `type` の既定は **`button`** です（ネイティブの `<button>` は `submit`）。フォームの誤送信を避けるためです。送信ボタンにするときは `type: 'submit'` を渡します。
- `loading` の間は押せませんが、フォーカスは残ります（読み上げには `aria-busy` と「読み込み中」が伝わります）。
- 押せない理由を伝えたいときは、`focusableWhenDisabled` を付けます。`disabled` の間もフォーカスでき（`aria-disabled`）、[Tooltip](./tooltip.md) が出ます。権限で押せないボタンには、[Access](./access.md) の `AccessButton` を使います。
- `iconOnly` のときは `label`（`aria-label`）を必ず渡します。アイコンだけでは、何のボタンか伝わりません。
- `disabled` のリンク（`href` あり）は、`href` を外し、`aria-disabled` を付けます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Enter / Space | 実行（リンクとして描いたときは Enter だけ） |
| Tab | フォーカスの移動（`disabled` は飛ばし、`loading` は止まる） |

## カスタマイズ

`--vj-button-radius`・`--vj-button-primary-bg` などの CSS 変数で変えられます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

## CSS 変数

- `--vj-button-radius`: 角丸（既定 `var(--vj-radius-control)`）
- `--vj-button-font-weight`: 文字の太さ（既定 `600`）
- `--vj-button-primary-bg`: primary の背景（既定 `var(--vj-color-primary-600)`）
- `--vj-button-primary-bg-hover`: primary の背景（hover）（既定 `var(--vj-color-primary-500)`）
- `--vj-button-secondary-bg`: secondary の背景（既定 `var(--vj-color-surface)`）
- `--vj-button-secondary-bg-hover`: secondary の背景（hover）（既定 `var(--vj-color-surface-muted)`）
- `--vj-button-danger-bg`: danger の背景（既定 `var(--vj-color-danger-600)`）
- `--vj-button-danger-bg-hover`: danger の背景（hover）（既定 `var(--vj-color-danger-700)`）
- `--vj-button-ghost-bg`: ghost の背景（既定 `transparent`）
- `--vj-button-ghost-bg-hover`: ghost の背景（hover）（既定 `var(--vj-color-surface-sunken)`）
- `--vj-button-shadow`: ボタンの影（ghost も含めて、すべて）（既定 `var(--vj-shadow-sm)`）
- `--vj-button-bg`: 背景（すべての種類）（既定 `#4f46e5`）
- `--vj-button-bg-hover`: 背景 hover（すべての種類）（既定 `#4338ca`）
- `--vj-button-fg`: 文字（すべての種類）（既定 `#ffffff`）
- `--vj-button-ring`: 枠（すべての種類）（既定 `transparent`）
- `--vj-button-height`: 高さ（すべての大きさ）（既定 `2.25rem`）
- `--vj-button-padding-x`: 左右の余白（すべての大きさ）（既定 `0.75rem`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-button`: `Button` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 1 つの画面で、主な操作 1 つだけを `variant: 'primary'` にする。ほかは secondary（既定）か ghost。
- 削除など取り消せない操作は `variant: 'danger'` にし、確認の [Dialog](./dialog.md) を挟む。
- 処理中は `loading` にシグナルを渡す（二度押しを防ぎ、フォーカスを保つ）。
- アイコンだけのボタン（`iconOnly`）には `label` を渡す。

**しない**

- ページの移動を `onClick` で `location` を書き換えて行う。`href` を渡してリンクにする。
- `disabled` で押せない理由を伝えないまま置く。押したときに、足りない項目を示すほうが分かりやすい。
- 1 つの画面に primary のボタンを何個も並べる（どれが主な操作か分からなくなる）。
