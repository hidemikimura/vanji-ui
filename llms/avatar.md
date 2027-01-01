# Avatar

`Avatar` は、担当者・作成者・ユーザーを、画像か頭文字の小さな丸で示します。`AvatarGroup` は、何人かを重ねて並べ、多いときは「+N」にまとめます。

- `name` が頭文字と、読み上げる名前になります。頭文字は、ラテン文字の名前なら最初と最後の語から 2 文字（Hanako Sato → HS）、日本語などは最初の 1 文字（佐藤 花子 → 佐）です。
- `src` の画像が読めないとき（下の例の右から 2 つ目）は、頭文字に戻ります。名前もないときは、人の形のアイコンです。
- 大きさは `size`（`sm` 24px・`md` 32px・`lg` 40px）。[余白の段階](https://hidemikimura.github.io/vanji-ui/guide/theming/)に合わせて変わります。決まった大きさにするときは `--vj-avatar-size`。
- **隣に名前の文字があるとき**は `decorative: true` にして、読み上げから外します。

```ts
import { Avatar, AvatarGroup } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`name` がそのまま読み上げの名前になります。隣に同じ名前の文字があるときは `decorative: true`。

## 例

### 頭文字・画像・大きさ・形

```ts
import { Avatar, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ direction: 'horizontal', gap: 3, align: 'center', wrap: true }, [
    Avatar({ name: '佐藤 花子', size: 'sm' }),
    Avatar({ name: 'Hanako Sato' }),
    Avatar({ name: '鈴木 一郎', size: 'lg' }),
    Avatar({ name: '開発部', shape: 'square' }),
    // 画像が読めないときは、頭文字に戻る
    Avatar({ name: '田中 三郎', src: 'data:image/png;base64,AAAA' }),
    // 名前もないときは、人の形のアイコン
    Avatar({}),
  ]);
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Avatar(props: AvatarProps = {}): Renderable // 人を画像か頭文字の小さな丸で示す。
AvatarGroup(props: AvatarGroupProps): Renderable // アバターを重ねて並べる。
```

### AvatarGroupProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `people` | `MaybeReactive<readonly { name: string; src?: string }[]>` | 追従 | **必須** 並べる人（名前と、あれば画像の URL）。 |
| `max` | `number` | 作成時 | 並べる最大の数。残りは「+N」になる（既定 5）。 |
| `size` | `'sm' \| 'md' \| 'lg'` | 作成時 | アバターの大きさ（既定 md）。 |
| `label` | `string` | 作成時 | まとまりの名前（「担当者」など）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### AvatarProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `name` | `MaybeReactive<string>` | 追従 | 人の名前。読み上げに使い、画像がないときは頭文字を出す。 |
| `src` | `MaybeReactive<string \| undefined>` | 追従 | 画像の URL。読めないときは頭文字に戻る。 |
| `size` | `'sm' \| 'md' \| 'lg'` | 作成時 | 大きさ（sm 24px・md 32px・lg 40px。既定 md）。 |
| `shape` | `'circle' \| 'square'` | 作成時 | 形（既定 circle）。組織・プロジェクトは square。 |
| `decorative` | `boolean` | 作成時 | 隣に名前が書いてあるときなど、読み上げない。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type AvatarShape = 'circle' | 'square';
type AvatarSize = 'sm' | 'md' | 'lg';
```

## 注意

- `AvatarGroup` の `people` は、`{ name, src? }` の配列です。シグナルや getter で渡すと、人が増減したときに並びと「+N」が変わります。
- `max`（既定 5）を超えた分は、描画にも読み上げにも出ません。「+N」は「ほか N 人（隠れた人の名前）」と読み上げられます。
- `label`（「担当者」など）を渡すと、まとまり（`role="group"`）として名前が付きます。
- `name`・`src` はシグナルでも渡せます。`size`・`shape` は固定値です。

## カスタマイズ

`--vj-avatar-size`・`--vj-avatar-bg`・`--vj-avatar-text`・`--vj-avatar-radius`（`shape: 'square'` の角）で変えられます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

## CSS 変数

- `--vj-avatar-bg`: アバターの背景（既定 `var(--vj-color-surface-accent-strong)`）
- `--vj-avatar-text`: アバターの文字（既定 `var(--vj-color-text-accent)`）
- `--vj-avatar-radius`: アバターの角丸（四角）（既定 `var(--vj-radius-md)`）
- `--vj-avatar-size`: アバターの大きさ（すべての大きさ）（既定 `2rem`）
- `--vj-avatar-ring`: アバターの輪（重ねたとき）（既定 `var(--vj-color-surface)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-avatar`: `Avatar` のいちばん外側の要素
- `vj-avatar-group`: `AvatarGroup` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- `name` に、その人の名前を書く（頭文字と、読み上げる名前になる）。
- 名前の文字を隣に並べるときは、アバターを `decorative: true` にする（同じ名前を 2 回読ませない）。
- 担当者など、何人かを並べるときは `AvatarGroup` にし、`label` で何の人たちかを書く。
- 組織やプロジェクトは `shape: 'square'` にして、人と区別する。

**しない**

- アバターだけを、押せるボタンやリンクにする（包む `button` / `a` に、名前を含む文字か `aria-label` を付ける）。
- 色で人やグループを区別させる（名前か文字で区別する）。
- 状態（在席・権限など）を、アバターの見た目だけで伝える。
