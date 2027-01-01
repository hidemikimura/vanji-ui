# Tabs

`Tabs` は、`items` に並べた `{ value, label, panel }` を、タブと中身（パネル）として出します（WAI-ARIA の tabs パターン）。選んでいるタブは `value` で決めます。

```ts
import { Tabs } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

並びは `label`、タブは `items` の `label`。

## よくある誤り

### 中身を content / children で渡す

誤り（型エラーになる）:

```ts
Tabs({ items: [{ value: 'a', label: '基本', content: '本文' }] });
```

正しい:

```ts
Tabs({ items: [{ value: 'a', label: '基本', panel: '本文' }] });
```

### 開いたタブだけが作られると考える

すべてのパネルを最初に作ります。重い中身は、パネルの中で `when(tab() === 'log', …)` を使います。

## 例

### 基本（矢印キーで移ると同時に切り替わる）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Badge, Stack, Tabs } from '@hidemikimura/vanji-ui';

export default () => {
  const tab = signal('all');
  return Stack({ gap: 4 }, [
    Tabs({
      label: '注文の表示',
      value: tab,
      items: [
        { value: 'all', label: 'すべて', panel: html`<p>すべての注文を表示しています。</p>` },
        { value: 'open', label: '未処理', panel: html`<p>未処理の注文を表示しています。</p>` },
        { value: 'done', label: '完了（無効）', panel: html`<p>完了した注文を表示しています。</p>`, disabled: true },
        { value: 'cancel', label: 'キャンセル', panel: html`<p>キャンセルした注文を表示しています。</p>` },
      ],
    }),
    Badge({}, () => `tab = ${tab()}`),
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Tabs(props: TabsProps): Renderable // タブ。`Tabs({ items: [{ value: 'all', label: 'すべて', panel: … }], value: tab })`
```

### TabItem

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `string` | **必須** タブを見分ける値（TabsProps の value と比べる）。 |
| `label` | `Content` | **必須** タブの文字。 |
| `panel` | `Content` | **必須** タブの中身。最初に 1 回だけ作り、切り替えても残す。 |
| `disabled` | `boolean` | 選べない（矢印キーでも飛ばす）。 |

### TabsProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `items` | `readonly TabItem[]` | 作成時 | **必須** タブと中身の並び。 |
| `value` | `MaybeReactive<string \| undefined>` | 双方向 | 選んでいるタブ。書き込めるシグナルを渡すと双方向。省略すると最初の有効なタブ。 |
| `activation` | `'auto' \| 'manual'` | 作成時 | auto: 矢印キーで移ると同時に切り替える。manual: Enter / Space で切り替える。 |
| `orientation` | `'horizontal' \| 'vertical'` | 作成時 | vertical: タブを左に縦に並べる（↑ / ↓ で移る）。既定 horizontal。 |
| `label` | `string` | 作成時 | タブの並びの aria-label。 |
| `onChange` | `(value: string) => void` | コールバック | 選んだタブが変わったとき。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

## 注意

- `value` に**書き込めるシグナル**を渡すと双方向です（タブを押すと書き換わります）。読み取り専用の getter を渡したときは、タブはその値に従い、押したタブは `onChange` で受け取って自分で変えます。固定値は最初の値です。省略すると、最初の有効なタブを選びます。
- 選んだタブが変わると `onChange(value)` が呼ばれます。切り替えを URL に残したいときは、ここで [Router](./router.md) の `setQuery` を呼びます。
- 既定（`activation: 'auto'`）では、矢印キーで移ると同時に切り替わります。パネルの中身が重いときは `'manual'` にすると、フォーカスだけを動かし、Enter / Space で切り替えます。
- `disabled` のタブは、押しても矢印キーでも選べません。Tab キーで入るタブにもなりません。マウスで押してフォーカスが入ったときも、矢印キー・Home / End で、その位置から有効なタブへ移れます（WAI-ARIA の APG と同じく、無効なタブは `aria-disabled` で読み上げに残します）。
- パネルの中身は、最初に**すべて 1 回だけ**作り、切り替えても残します（隠すだけ）。入力の途中の値も残ります。
- 全体の名前は `label` で付けます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Tab | タブの並びに入る（選んでいるタブ）。もう一度でパネルへ |
| → / ←（縦向きは ↓ / ↑） | 次 / 前のタブへ（無効は飛ばし、端は反対の端へ）。`auto` なら同時に切り替わる |
| Home / End | 最初 / 最後のタブへ |
| Enter / Space | （`manual` のとき）フォーカスのあるタブに切り替える |

## 公開クラス

- `vj-tabs`: `Tabs` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 同じ対象の情報を、見る観点で分ける（顧客のプロフィール・注文の履歴）。
- タブの並びに `label` を付ける。
- 切り替えを URL に残したいときは、`onChange` で URL を変える（[Router](./router.md) の `setQuery`）。

**しない**

- 段階を踏む入力に使う。それは [Stepper](./stepper.md)。
- ページの移動（別の画面へのリンク）をタブにする。それは [Sidebar Nav](./sidebar-nav.md) などのナビゲーション。
- タブを 7 つ以上並べる。
