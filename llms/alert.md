# Alert

`Alert` は、ページの中で、状況を伝え続ける必要があること（入力の誤りの要約・期限が近い・権限がない）を知らせます。アプリ全体に関わる知らせは [Banner](./banner.md)、操作の結果（保存しました）は [Toast](./toast.md) を使います。

```ts
import { Alert } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

名前は要りません。種類（「エラー」など）は見えない文字で補われます。`title` と中身の文で、何が起きたかを書きます。

## よくある誤り

### 出し入れを、中身の空文字で表す

空の枠が残ります。`when` で Alert ごと出し入れします。

誤り（型は通るが、動きが違う）:

```ts
const failure = signal('');
const view = Alert({ variant: 'danger' }, () => failure());
```

正しい:

```ts
const failure = signal('');
const view = html`<div>${when(failure(), Alert({ variant: 'danger' }, () => failure()))}</div>`;
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Alert(props: AlertProps = {}, children?: Content): Renderable // ページ内の通知。
```

### AlertProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `variant` | `MaybeReactive<'info' \| 'success' \| 'warning' \| 'danger'>` | 追従 | 種類（既定 info）。danger / warning はすぐ読み上げる。 |
| `title` | `Content` | 中身 | 太字の見出し。 |
| `actions` | `Content` | 中身 | 本文の下に並べる操作（ボタンなど）。 |
| `icon` | `Content` | 中身 | 既定のアイコンを差し替える。 |
| `dismissible` | `boolean` | 作成時 | 閉じるボタンを出す。 |
| `open` | `MaybeReactive<boolean>` | 双方向 | 出しているか（既定 true）。書き込めるシグナルを渡すと、閉じるボタンで false が書かれ、true に戻すとまた出る。 |
| `onDismiss` | `() => boolean \| void` | コールバック | 閉じるボタンが押されたとき。false を返すと閉じない。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type AlertVariant = 'info' | 'success' | 'warning' | 'danger';
```

## 注意

- `danger` / `warning` は `role="alert"`（すぐに読み上げる）、`info` / `success` は `role="status"`（控えめに読み上げる）です。
- 種類の名前（「エラー」など）を、見えない文字で補います。色が見えなくても種類が伝わります。文言は辞書（`alert.info` など）で変えられます。
- `dismissible: true` で閉じるボタンが出ます。押すと `onDismiss` が呼ばれ、`false` を返さなければ隠れます。
- 出しているかは `open`（既定 `true`）で決めます。書き込めるシグナルを渡すと、閉じるボタンで `false` が書かれ、`true` に戻すと、また出ます（上の例）。
- `variant`・`title`・中身は、シグナルや getter でも渡せます。`icon` で既定のアイコンを差し替えられます（飾りとして、読み上げません）。

## カスタマイズ

`--vj-alert-padding`・`--vj-alert-radius` で変えられます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

## CSS 変数

- `--vj-alert-padding`: アラートの余白（既定 `calc(var(--vj-spacing) * 4)`）
- `--vj-alert-radius`: アラートの角丸（既定 `var(--vj-radius-card)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-alert`: `Alert` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- ページの中で、状況を伝え続ける必要があること（入力の誤りの要約・期限が近い・権限がない）に使う。
- `variant`（info / success / warning / danger）を、内容の重さに合わせて選ぶ。
- 見出しは `title`、関連する操作は `actions` に渡す。
- 読んだら不要になるものだけ `dismissible` にする。

**しない**

- 一時的な結果（保存しました）に使う。それは [Toast](./toast.md)。
- 色だけで重さを伝える。本文に、何が起きたか・どうすればよいかを書く。
- 1 つの画面に何個も並べる。まとめて 1 つにする。
