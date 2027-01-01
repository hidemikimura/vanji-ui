# Icon

`Icon` はアイコンを描きます。色は周りの文字色（`currentColor`）に従い、大きさは `size`（`sm` 16px・`md` 20px・`lg` 24px・`xl` 32px）で指定します。

```ts
import { Icon } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

意味のあるアイコンだけ `label` を付けます。隣に文字があるとき・ボタンの中では付けません。

## よくある誤り

### 登録していない名前で選ぶ

登録していない名前は、何も描かれません（警告も出ません）。定義を読み込んで `icon` に渡します。

誤り（型は通るが、動きが違う）:

```ts
Icon({ name: 'trash' });
```

正しい:

```ts
import { trash } from '@hidemikimura/vanji-ui/icons';
Icon({ icon: trash });
```

## 例

### 大きさと色

```ts
import { html } from '@hidemikimura/vanji';
import { Icon, Stack } from '@hidemikimura/vanji-ui';
import { check, exclamationTriangle } from '@hidemikimura/vanji-ui/icons';

export default () =>
  Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [
    Icon({ icon: check, size: 'sm' }),
    Icon({ icon: check }),
    Icon({ icon: check, size: 'lg' }),
    Icon({ icon: check, size: 'xl' }),
    // 色は周りの文字色（currentColor）に従う
    html`<span style="color: var(--vj-color-text-danger)">${Icon({ icon: exclamationTriangle, size: 'lg', label: '警告' })}</span>`,
  ]);
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Icon(props: IconProps): Renderable // アイコン。`Icon({ icon: home })` か、登録した名前で `Icon({ name: 'home' })`。
```

### IconProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `name` | `MaybeReactive<string>` | 追従 | registerIcons で登録した名前。 |
| `icon` | `IconDef` | 作成時 | アイコンの定義を直接渡す（登録しなくてよい）。 |
| `size` | `MaybeReactive<'sm' \| 'md' \| 'lg' \| 'xl'>` | 追従 | 大きさ（sm 16px・md 20px・lg 24px・xl 32px。既定 md）。 |
| `label` | `MaybeReactive<string \| undefined>` | 追従 | 意味のあるアイコンに付ける名前。なければ装飾として読み上げない。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type IconSize = 'sm' | 'md' | 'lg' | 'xl';
```

## 読み込み

アイコンの定義は `@hidemikimura/vanji-ui/icons` から、**使うものだけを読み込みます**（使わないアイコンはビルドに入りません）。読み込んだ定義を `icon` に渡します。

```ts
import { Icon } from '@hidemikimura/vanji-ui';
import { check, trash } from '@hidemikimura/vanji-ui/icons';

Icon({ icon: check });
Icon({ icon: trash, size: 'sm' });
```

名前（文字列）で選びたいとき（設定やサーバーから名前が来るときなど）は、先に `registerIcons` で登録し、`name` で選びます。登録の名前は、定義の `name`（`cog6Tooth` なら `'cog-6-tooth'`）です。

```ts
import { Icon, registerIcons } from '@hidemikimura/vanji-ui';
import { home, users } from '@hidemikimura/vanji-ui/icons';

registerIcons([home, users]); // 起動時に 1 回
Icon({ name: 'home' });
```

独自のアイコンは、`IconDef`（`name`・`viewBox`・`fill`・`body`）を作って、そのまま `icon` に渡すか、`registerIcons` で登録します。`body` は `<svg>` の中身で、そのまま HTML として入れるので、**信頼できる固定の文字列だけ**を入れます（利用者の入力やサーバーの値を入れない）。

## 注意

- **意味を持つアイコンには `label` を付けます**（`role="img"` になり、その文字で読み上げられます）。`label` がなければ飾りとして読み上げません。隣に同じ意味の文字があるとき（「追加」ボタンの `+` など）は付けません。
- **アイコンだけのボタンには、ボタンの側に `label` を付けます**（[Button](./button.md) の `iconOnly` と `label`）。アイコンの `label` ではありません。
- 色だけ、アイコンだけで意味を伝えません（状態を表すアイコンには、文字も添えます）。アイコンと背景のコントラストは 3:1 以上を確かめます。
- 登録されていない名前は、何も描きません（警告も出ません）。あとから登録すると、その時点で描かれます。
- `icon` と `name` の両方を渡したときは `icon` を使います。
- 同梱のアイコンは 20px の塗りつぶし形式です（[Heroicons](https://github.com/tailwindlabs/heroicons) v2 の一部。MIT）。

## カスタマイズ

`--vj-icon-size` で、`size` に関係なく大きさを決められます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

## CSS 変数

- `--vj-icon-size`: アイコンの大きさ（すべての大きさ）（既定 `1.25rem`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-icon`: `Icon` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- ボタンやナビゲーションの項目に、文字と一緒に添える。
- 意味を持つアイコン（文字のない状態の印）にだけ `label` を付ける。
- 使うアイコンだけを `@hidemikimura/vanji-ui/icons` から読み込み、`icon` に渡す。

**しない**

- 文字の隣のアイコンに `label` を付ける（読み上げが二重になる）。
- アイコンだけのボタンで、ボタンに `label` を付け忘れる。
- 登録していない名前を `name` に書く（何も描かれない）。
- `IconDef` の `body` に、利用者の入力やサーバーから来た文字列を入れる。
