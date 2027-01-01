# Banner

`Banner` は、保守の予定・契約の期限切れ・障害など、アプリ全体に関わる知らせを、画面のいちばん上に、幅いっぱいで出します。ページの一部への知らせは [Alert](./alert.md)、操作の結果は [Toast](./toast.md) を使います。

- `variant`: `info`（お知らせ）・`warning`・`danger`。ページの中のアラートと見分けられるよう、塗りつぶした色です。
- `danger` / `warning` は、出たときにすぐ読み上げられます（`role="alert"`）。`info` は控えめです（`role="status"`）。
- [App Shell](./app-shell.md) では `banner` に渡します。ヘッダーの上に出て、スクロールすると流れて消えます（ヘッダーは上に残ります）。
- 中身の中の `<a>` は、文字の色を引き継いで下線が付きます。ボタンは `actions` に渡します。

```ts
import { Banner } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

名前は要りません。中身の文がそのまま読み上げられます。

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Banner(props: BannerProps = {}, children?: Content): Renderable // 画面のいちばん上に、幅いっぱいで出す知らせ（保守の予定・障害など）。
```

### BannerProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `variant` | `MaybeReactive<'info' \| 'warning' \| 'danger'>` | 追従 | 種類（既定 info）。danger / warning はすぐ読み上げる。 |
| `dismissible` | `boolean` | 作成時 | 閉じるボタンを出す。 |
| `open` | `MaybeReactive<boolean>` | 双方向 | 出しているか（既定 true）。書き込めるシグナルを渡すと、閉じるボタンで false が書かれ、true に戻すとまた出る。 |
| `onDismiss` | `() => boolean \| void` | コールバック | 閉じるボタンが押されたとき。false を返すと閉じない。 |
| `icon` | `Content` | 中身 | 既定のアイコンを差し替える。 |
| `actions` | `Content` | 中身 | 文の後ろに並べる操作（ボタンなど）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type BannerVariant = 'info' | 'warning' | 'danger';
```

## 注意

- `dismissible: true` で閉じるボタンが出ます。押すと `onDismiss` が呼ばれ、`false` を返さなければ隠れます。
- 出しているかは `open`（既定 `true`）で決めます。書き込めるシグナルを渡すと、閉じるボタンで `false` が書かれ、`true` に戻すと、また出ます。閉じたことを、次に開いたときも覚えておくのはアプリの役目です（`onDismiss` で保存し、次からは置かない）。
- 種類の名前（「警告」など）を、見えない文字で補います。
- `icon` で既定のアイコンを差し替えられます（飾りとして、読み上げません）。

## カスタマイズ

`--vj-banner-bg`・`--vj-banner-text` で変えられます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

## CSS 変数

- `--vj-banner-bg`: バナーの背景（すべての種類）（既定 `var(--vj-color-surface-inverse)`）
- `--vj-banner-text`: バナーの文字（すべての種類）（既定 `var(--vj-color-text-on-primary)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-banner`: `Banner` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 保守の予定・契約の期限・障害など、アプリ全体に関わることだけに使う。
- [App Shell](./app-shell.md) では `banner` に渡す（ヘッダーの上に、幅いっぱいで出る）。
- 1 文で、何が起きているかと、次にすることを書く。詳しい説明はリンクの先に置く。
- 状況が終わったら（保守が済んだら）、バナーを外す。

**しない**

- ページの一部への知らせや、入力の誤りに使う。それは [Alert](./alert.md)。
- 操作の結果（保存しました）に使う。それは [Toast](./toast.md)。
- バナーを何本も重ねる（1 つにまとめるか、いちばん重いものだけを出す）。
- 閉じたら二度と出ないようにしたい知らせを、`dismissible` だけで済ませる（閉じたことを覚えるのはアプリの役目）。
