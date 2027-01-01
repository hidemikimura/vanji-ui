# Tag

`Tag` は、絞り込みの条件・付けたラベル・選んだ宛先など、利用者が付けたり外したりするものを、小さな名札で示します。`TagGroup` は、タグを折り返して並べます。状態（公開中・期限切れ）を示すなら [Badge](./badge.md) を使います。

- `removable: true` で×のボタンが出ます。名前は「（ラベル） を外す」です。×にフォーカスがある間は、Delete・Backspace でも外せます。
- ×を押すと `onRemove(value)` が呼ばれます（`value` を渡していなければ、ラベルの文字）。**タグは自分では消えません。** 一覧のシグナルから取り除くと消えます。サーバーが断ったときは、取り除かずに残します。
- 外したあとのフォーカスは、次のタグの×、なければ前のタグの×、どちらもなければ `TagGroup` に移ります。

```ts
import { Tag, TagGroup } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

中身の文字が名前です。まとまりは `TagGroup` の `label`。

## 例

### タグと大きさ

```ts
import { Stack, Tag, TagGroup } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 3 }, [
    TagGroup({ label: '付けたラベル' }, [Tag({}, '請求書'), Tag({}, '要確認'), Tag({}, '2026年度')]),
    TagGroup({ label: '付けたラベル（小）' }, [Tag({ size: 'sm' }, '請求書'), Tag({ size: 'sm' }, '要確認')]),
  ]);
```

### 絞り込みの条件を外す（onRemove）

```ts
import { each, html, signal, untrack } from '@hidemikimura/vanji';
import { Button, Stack, Tag, TagGroup } from '@hidemikimura/vanji-ui';

const INITIAL = [
  { value: 'status:open', label: '状態: 受付中' },
  { value: 'area:tokyo', label: '地域: 東京' },
  { value: 'rank:vip', label: 'ランク: VIP' },
];

export default () => {
  const filters = signal(INITIAL);
  const message = signal('');
  const remove = (value: string) => {
    filters.update(list => list.filter(f => f.value !== value));
    message.set(`条件「${value}」を外しました`);
  };
  return Stack({ gap: 2 }, [
    TagGroup(
      { label: '絞り込みの条件' },
      // each で並べると、残ったタグは作り直されない（外したあと、フォーカスが隣のタグへ移れる）
      html`<span style="display: contents">${each(filters(), f => Tag({ removable: true, value: untrack(() => f.value), onRemove: remove }, () => f.label), { key: 'value' })}</span>`,
    ),
    html`<p role="status" style="margin: 0; font-size: 0.875rem">${message()}</p>`,
    html`<div>${Button({ size: 'sm', variant: 'ghost', onClick: () => (filters.set(INITIAL), message.set('')) }, '条件を元に戻す')}</div>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Tag(props: TagProps = {}, children?: Content): Renderable // もの・条件に付ける、外せる名札。
TagGroup(props: TagGroupProps = {}, children?: Content): Renderable // タグを折り返して並べる。
```

### TagGroupProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `label` | `string` | 作成時 | まとまりの名前（「絞り込みの条件」など）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### TagProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `value` | `string` | 作成時 | 外すときに onRemove へ渡す値（既定は文字）。 |
| `removable` | `boolean` | 作成時 | 外すボタンを出す。 |
| `size` | `'sm' \| 'md'` | 作成時 | 大きさ（既定 md）。 |
| `onRemove` | `(value: string) => void` | コールバック | 外すボタンが押されたとき（Delete / Backspace でも）。一覧から自分で取り除く。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type TagSize = 'sm' | 'md';
```

## 注意

- 一覧から並べるときは、`each` で並べます（上の例）。`() => list().map(…)` のように並べると、1 つ外すたびに全部のタグが作り直され、外したあとのフォーカスの行き先がなくなります。
- フォーカスが移るのは、`onRemove` の中で、すぐに一覧から取り除いたときだけです（取り除いたあと、タグがページから外れていれば移します）。サーバーの応答を待ってから取り除くときは、フォーカスは移りません。
- `TagGroup` に `label` を渡すと、まとまり（`role="group"`）として名前が付きます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Tab | ×のボタンへ移動 |
| Enter / Space | 外す |
| Delete / Backspace | 外す（×にフォーカスがあるとき） |

## カスタマイズ

`--vj-tag-bg`・`--vj-tag-text`・`--vj-tag-border`・`--vj-tag-radius`、並べる間隔の `--vj-tag-group-gap` で変えられます（[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

## CSS 変数

- `--vj-tag-bg`: タグの背景（既定 `var(--vj-color-surface)`）
- `--vj-tag-text`: タグの文字（既定 `var(--vj-color-text)`）
- `--vj-tag-border`: タグの枠（既定 `var(--vj-color-ring-control)`）
- `--vj-tag-radius`: タグの角丸（既定 `var(--vj-radius-sm)`）
- `--vj-tag-group-gap`: タグの間隔（既定 `calc(var(--vj-spacing) * 1.5)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-tag`: `Tag` のいちばん外側の要素
- `vj-tag-group`: `TagGroup` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 絞り込みの条件・付けたラベル・選んだ宛先など、利用者が付けたり外したりするものに使う。
- いくつかを並べるときは `TagGroup` に入れ、`label` で何の並びかを書く（最後のタグを外したときのフォーカスの行き先にもなる）。
- サーバーが外すのを断ったときは、一覧から取り除かずに残し、理由を伝える。
- ラベルは短くする（長いと省略される）。条件なら「地域: 東京」のように、何の条件か分かるように書く。

**しない**

- 状態（公開中・期限切れ）を示すのに使う。それは [Badge](./badge.md)。
- タグを押して別のページへ移動させる（タグはボタンでもリンクでもない。移動はリンクを置く）。
- 外したことを、色の変化だけで伝える（外したタグは消し、必要なら文字で知らせる）。
