# Drawer

`Drawer` は、画面の端から出るモーダルのパネルです（ドロワー、サイドパネル、ボトムシート）。[Dialog](./dialog.md) と同じ仕組みで、ネイティブの `<dialog>` の `showModal()` を使います。開いている間は背後を操作できず、閉じるとフォーカスは開いたボタンへ戻ります。

```ts
import { Drawer } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

Dialog と同じです（`heading` か `label`）。

## よくある誤り

### 出る位置を left / right で指定する

`start`・`end`・`top`・`bottom` です。`open` の扱いは [Dialog](./dialog.md) の誤りの例と同じです。

誤り（型エラーになる）:

```ts
Drawer({ open: signal(false), placement: 'right', heading: '詳細' });
```

正しい:

```ts
Drawer({ open: signal(false), placement: 'end', heading: '詳細' });
```

## 例

### 一覧を残したまま詳細を開く

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Badge, Button, DescriptionList, Drawer } from '@hidemikimura/vanji-ui';

export default () => {
  const open = signal(false);
  return html`<div>
    ${Button({ onClick: () => open.set(true) }, '注文 A-1024 の詳細')}
    ${Drawer(
      { open, heading: '注文 A-1024', footer: Button({ onClick: () => open.set(false) }, '閉じる') },
      DescriptionList({
        layout: 'vertical',
        items: [
          { label: '顧客', value: '山田 太郎' },
          { label: '状態', value: Badge({ variant: 'success' }, '発送済み') },
          { label: '金額', value: '¥12,800' },
          { label: '配送先', value: '東京都千代田区丸の内 1-1-1' },
        ],
      }),
    )}
  </div>`;
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Drawer(props: DrawerProps, children?: Content): Renderable // 画面の端から出るモーダルのパネル（ドロワー）。Dialog と同じ props に placement を足したもの。
```

### DrawerProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `open` | `MaybeReactive<boolean>` | 双方向 | **必須** 開いているか。書き込めるシグナルを渡すと、閉じる操作で false が書かれる。 |
| `placement` | `'start' \| 'end' \| 'top' \| 'bottom'` | 作成時 | 出る位置。end（右。既定）・start（左）・top・bottom。 |
| `heading` | `Content` | 中身 | 見出し（ダイアログの名前にもなる）。 |
| `footer` | `Content` | 中身 | 下に右寄せで並べる操作（ボタンの配列など）。 |
| `size` | `'sm' \| 'md' \| 'lg'` | 作成時 | 幅（既定 md）。Dialog は sm 24rem・md 32rem・lg 42rem、Drawer（左右）は 20・28・40rem。 |
| `alert` | `boolean` | 作成時 | 確認・警告（alertdialog）。背景のクリックでは閉じない。 |
| `staticBackdrop` | `boolean` | 作成時 | 背景のクリックで閉じない。 |
| `hideCloseButton` | `boolean` | 作成時 | 右上の閉じるボタンを出さない。 |
| `label` | `string` | 作成時 | 見出しがないときの aria-label。 |
| `onCloseRequest` | `(reason: 'action' \| 'escape' \| 'backdrop' \| 'api') => boolean \| void` | コールバック | 閉じる操作のとき。false を返すと閉じない（未保存の確認など）。 |
| `onOpen` | `() => void` | コールバック | 開いたとき。 |
| `onClose` | `(reason: 'action' \| 'escape' \| 'backdrop' \| 'api') => void` | コールバック | 閉じたあと（理由。シグナルを外から false にしたときは api）。open に getter を渡したときは、onCloseRequest で状態を変えないと閉じず、これも呼ばれない。 |
| `class` | `string` | 作成時 | <dialog> に足すクラス。 |

### そのほかの型

```ts
type DrawerPlacement = 'end' | 'start' | 'top' | 'bottom';
```

## Dialog との使い分け

| 状況 | 使うもの |
| --- | --- |
| 確認、短い入力、警告など、画面の真ん中で注意を引きたい | [Dialog](./dialog.md) |
| 詳細の表示、絞り込み、編集フォームなど、一覧を残したまま | Drawer（`placement: 'end'`） |
| 画面の下から選ぶ（共有、操作の一覧） | Drawer（`placement: 'bottom'`） |
| 狭い画面のナビゲーション | [App Shell](./app-shell.md) が出すドロワー |

## 注意

- **props は Dialog と同じです**（`placement` を足しただけ）。`open` のシグナル、`heading`（または `label`）、`footer`、`staticBackdrop`、`hideCloseButton`、`data-dialog-close`、`onCloseRequest`（`false` を返すと閉じない）、`onClose`（理由）、IME の変換中の Esc、閉じたときのフォーカスの戻り先は、[Dialog](./dialog.md) と同じです。
- 出る位置は `placement`（`'end'` = 右・既定、`'start'` = 左、`'top'`、`'bottom'`）。幅は `size`（`sm` 20rem / `md` 28rem / `lg` 40rem。画面より狭いときは画面に収まる）。`top` / `bottom` は画面の幅いっぱいで、高さは内容に合わせます（最大で画面の 80%）。
- `footer` に置いた操作は、本文をスクロールしても下に残ります。
- 開いている間は背面が操作できません（モーダル）。背面を操作しながら見せる非モーダルのパネルはありません。
- 角の丸みは `--vj-drawer-radius` で変えられます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Esc | 閉じる（IME の変換中は閉じない） |
| Tab / Shift + Tab | ドロワーの中だけを移動 |

## CSS 変数

- `--vj-dialog-padding`: ダイアログの余白（既定 `calc(var(--vj-spacing) * 4)`）
- `--vj-drawer-radius`: ドロワーの角丸（既定 `var(--vj-radius-overlay)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-drawer`: `Drawer` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 絞り込みの条件・1 件の詳細・編集など、一覧を離れずに開く大きめのパネルに使う。
- `heading` を必ず付ける。位置は `placement`、幅は `size`。
- 操作のボタンは `footer` に置く（本文をスクロールしても見える）。

**しない**

- 確認など短い問いに使う。それは [Dialog](./dialog.md)。
- 開いたまま背面を操作させる前提にする（モーダル。背面を操作したいなら [Popover](./popover.md)）。
- ページの主な内容を、ドロワーの中だけに置く。
