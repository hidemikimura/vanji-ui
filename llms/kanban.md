# Kanban

`Kanban` は、状態の列（未着手・進行中・完了など）にカードを並べたボードです。カードは、列の間や列の中を動かせます。列は `columns`、カードは `cards`（すべてのカードの配列）で渡し、カードの中身は `renderCard` で描きます。

- カードがどの列にあるかは `card.column`、列の中の並びは配列の順です。
- `cards` に**書き込めるシグナル**を渡すと、動かしたときに新しい配列が書かれます。固定の配列を渡したときは、部品の中で並びを持ちます。
- 読み取り専用の getter を渡したときは、部品は動かしません。`onMove` で、`moveCard(cards, move)`（動かした新しい配列を返す）を使って、自分で状態を変えます。

```ts
import { Kanban, moveCard } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

ボードは `label`、カードは `title`（読み上げと通知に使う）。

## 例

### 列の間でカードを動かす（cards にシグナルを渡す）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Badge, Kanban, Stack, type KanbanCardData, type KanbanColumn } from '@hidemikimura/vanji-ui';

interface Task extends KanbanCardData {
  assignee: string;
  priority: '高' | '中' | '低';
}

const columns: KanbanColumn[] = [
  { value: 'todo', heading: '未着手' },
  { value: 'doing', heading: '進行中' },
  { value: 'done', heading: '完了' },
];
const PRIORITY_VARIANT = { 高: 'danger', 中: 'warning', 低: 'neutral' } as const;

export default () => {
  const cards = signal<readonly Task[]>([
    { value: 't1', column: 'todo', title: '請求書のテンプレートを直す', assignee: '山田', priority: '中' },
    { value: 't2', column: 'todo', title: '12 月の棚卸しの準備', assignee: '佐藤', priority: '高' },
    { value: 't3', column: 'doing', title: '新しい配送業者の見積もり', assignee: '鈴木', priority: '低' },
    { value: 't4', column: 'done', title: '年末の営業日のお知らせ', assignee: '高橋', priority: '中' },
  ]);
  return Kanban({
    label: '作業ボード',
    columns,
    cards,
    renderCard: card =>
      Stack({ gap: 2 }, [
        html`<strong>${card.title}</strong>`,
        Stack({ direction: 'horizontal', gap: 2, align: 'center' }, [Badge({ size: 'sm', variant: PRIORITY_VARIANT[card.priority] }, `優先度 ${card.priority}`), html`<span>${card.assignee}</span>`]),
      ]),
  });
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Kanban<C extends KanbanCardData>(props: KanbanProps<C>): Renderable // カンバンボード。カードはドラッグ、移動ボタン（ポインター 1 本）、Alt + 矢印キーで動かせる。
moveCard<C extends KanbanCardData>(cards: readonly C[], move: CardMove): C[] // カードを動かした新しい配列を返す（元の配列は変えない）。index は移動先の列の中の位置。
```

### CardMove

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `string` | **必須** 動かすカードの value。 |
| `from` | `string` | **必須** 元の列の value。 |
| `to` | `string` | **必須** 移動先の列の value。 |
| `index` | `number` | **必須** 移動先の列の中の位置（0 から）。 |

### KanbanCardData

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `string` | **必須** カードを区別する値。 |
| `column` | `string` | **必須** カードがある列の value。 |
| `title` | `string` | **必須** 読み上げ・通知に使う名前。 |
| `locked` | `boolean` | 動かせないカード。 |

### KanbanColumn

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `string` | **必須** 列の値（カードの column と合わせる）。 |
| `heading` | `string` | **必須** 列の見出し。 |

### KanbanProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `columns` | `readonly KanbanColumn[]` | 作成時 | **必須** 列の並び（最初の 1 回だけ読む）。 |
| `cards` | `MaybeReactive<readonly C[]>` | 双方向 | **必須** すべてのカード（列は card.column、並びは配列の順）。書き込めるシグナルを渡すと、動かしたときに書き換わる。 |
| `renderCard` | `(card: C) => Content` | 関数 | **必須** カードの中身。 |
| `label` | `string` | 作成時 | ボードの名前（aria-label）。 |
| `readonly` | `boolean` | 作成時 | 動かせなくする（閲覧だけ）。 |
| `onMove` | `(move: CardMove) => boolean \| void \| Promise<boolean \| void>` | コールバック | カードを動かす直前。false（か false になる Promise）を返すと動かさない（サーバーが拒否したときなど）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

## 動かし方

| 方法 | 操作 |
| --- | --- |
| マウス・ペン | カードをドラッグします（少し動かすと始まり、挿入位置が線で示されます） |
| タッチ | カードを**長押し**（0.4 秒）してからドラッグします（先に指を動かすと、画面のスクロールになります） |
| ポインター 1 本（ドラッグの代わり） | カード右上の移動ボタンを押し、出てくる「ここに移動」を押します。列の末尾にも出ます。ドラッグできない人のための方法です（WCAG 2.5.7）。移動ボタンには Tab でも届くので、キーボードでも使えます |
| キーボード | カードにフォーカスして **Alt + ← / →** で隣の列へ、**Alt + ↑ / ↓** で列の中を動かします |

- Esc で、ドラッグと「ここに移動」の選択を取り消せます。カードの中のリンク・ボタン・入力欄の上では、ドラッグは始まりません。
- 動かしたあと、「「○○」を「△△」の n 件中 m 番目に移動しました」と読み上げられます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Tab | カードと移動ボタンを順に移動 |
| Alt + ← / → | フォーカス中のカードを隣の列へ（列の中の位置はなるべく保つ） |
| Alt + ↑ / ↓ | フォーカス中のカードを列の中で前後へ |
| Esc | ドラッグ・移動先の選択を取り消す |

## 動かす前に確かめる

`onMove(move)` は、カードを動かす**直前**に呼ばれます（`move`: `value`・`from`・`to`・`index`）。`false`（か `false` になる Promise）を返すと、カードは動かず、「「○○」は移動できませんでした」と読み上げます。サーバーに保存して、断られたら元のままにしたいときに使います。

```ts
Kanban({
  columns,
  cards,
  renderCard,
  onMove: async move => (await api.moveTask(move)).ok, // false なら動かさない
});
```

## 読み取り専用・固定

- `readonly: true` で、すべてのカードを動かせなくします（閲覧用）。
- カードの `locked: true` で、そのカードだけ動かせなくします。移動ボタンの代わりに鍵のアイコンが出て、カードは浮かせずに文字を薄くします。読み上げでは「移動できません」と補います。なぜ動かせないか（「締め済み」など）は、`renderCard` の中で書きます。
- 特定の列へ動かせないようにしたいときは、`onMove` で `false` を返します。

## 注意

- `columns` は最初の 1 回だけ読みます。
- 列の見出しの横には、カードの件数が出ます。カードがない列には「カードがありません」と出ます。
- カードの `title` は、読み上げと通知で使う名前です。
- 列の幅は CSS 変数 `--vj-kanban-column-width`（既定 18rem）で変えます。列が多いときは、ボードが横にスクロールします。

## CSS 変数

- `--vj-kanban-column-width`: 列の幅（既定 `18rem`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-kanban`: `Kanban` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 状態の列（未着手・進行中・完了）の間でカードを動かす作業の管理に使う。
- `cards` には書き込めるシグナルを渡し、サーバーへの保存は `onMove` で行う（断られたら `false` を返す）。
- カードの `title` に、読み上げで分かる名前を付ける。動かせないカードは `locked` にして、カードの中にも理由を書く。

**しない**

- 順番のない一覧の表示に使う。それは [Table](./table.md) か [Grid](./grid.md)。
- マウスのドラッグだけで動かせると考える（Alt + 矢印キーと移動ボタンでも動く。説明を消さない）。
- カードのオブジェクトを書き換える（`card.column = …`）。`moveCard` などで新しい配列を作る。
