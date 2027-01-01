# Empty State

`EmptyState` は、空の一覧・検索の結果なし・まだ作っていないものなど、表示するものがないときに置きます。何がないか（`heading`）、理由や次にすること（`description`）、操作（`actions`）を並べます。

- 見出しのレベルは `level`（既定 2）で、置いた場所の見出しの構造に合わせます。
- アイコン（`icon`）は飾りで、読み上げません。
- 第 2 引数の中身は、説明と操作の間に出ます。

```ts
import { EmptyState } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`heading` が見出しになります。レベルは `level`（既定 2）。

## よくある誤り

### 見出しを title で渡す

Alert の見出しは `title`、EmptyState・PageHeader・Dialog・Popover・toast の見出しは `heading` です。

誤り（型エラーになる）:

```ts
EmptyState({ title: '注文はありません' });
```

正しい:

```ts
EmptyState({ heading: '注文はありません' });
```

## 例

### まだ何もない一覧（最初の 1 件を作る操作つき）

```ts
import { Button, Card, EmptyState, Icon } from '@hidemikimura/vanji-ui';
import { arrowUpTray, inbox, plus } from '@hidemikimura/vanji-ui/icons';

export default () =>
  Card(
    {},
    EmptyState({
      heading: '注文はまだありません',
      description: '注文を受け付けると、ここに一覧で表示されます。',
      icon: Icon({ icon: inbox, size: 'lg' }),
      actions: [
        Button({ variant: 'primary', prefix: Icon({ icon: plus, size: 'sm' }) }, '注文を登録'),
        Button({ prefix: Icon({ icon: arrowUpTray, size: 'sm' }) }, 'CSV から取り込む'),
      ],
    }),
  );
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
EmptyState(props: EmptyStateProps, children?: Content): Renderable // 表示するものがないことを伝え、次の一歩を示す。
```

### EmptyStateProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `heading` | `Content` | 中身 | **必須** 何がないか（見出し）。 |
| `description` | `Content` | 中身 | 理由や、次にすること。 |
| `level` | `number` | 作成時 | 見出しのレベル（既定 2）。 |
| `icon` | `Content` | 中身 | 見出しの上の丸の中に出すアイコン（読み上げない）。 |
| `actions` | `Content` | 中身 | 次の一歩の操作（ボタンなど）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

## 注意

- 検索の結果として出すときは、件数の変化を `role="status"` の要素などで伝えます（アプリの役目。上の 2 つ目の例）。
- 表が空のときは、[Table](./table.md) の `empty` に渡します（見出しの行は残ります）。
- 余白は `--vj-empty-state-padding`（上下）で変えられます。

## CSS 変数

- `--vj-empty-state-padding`: 空の状態の上下の余白（既定 `calc(var(--vj-spacing) * 10)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-empty-state`: `EmptyState` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 空の一覧・検索の結果なしで、何がないか（`heading`）と、次にすること（`description`）を書く。
- 最初の 1 件を作る、条件を外すなど、次の一歩を `actions` に渡す。
- 見出しのレベル（`level`）を、置いた場所の見出しの構造に合わせる。
- 表が空のときは、[Table](./table.md) の `empty` に渡す（見出しの行は残る）。

**しない**

- 「データがありません」とだけ書き、理由や次にすることを書かない。
- 読み込み中や、エラーのときに使う。それは [Skeleton](./skeleton.md) / [Spinner](./spinner.md)、[Alert](./alert.md)。
- 表が空のとき、空の行を自分で作って「0 件」と書く（表の `empty` を使う）。
