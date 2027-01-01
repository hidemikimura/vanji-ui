# Dialog

`Dialog` は、ネイティブの `<dialog>` の `showModal()` を使うモーダルです。開いている間は背後を操作できず、フォーカスはダイアログの中に閉じ込められます。閉じるとフォーカスは開いたボタンへ戻ります。

開閉は `open` に渡したシグナルで決めます。Esc・背景のクリック・閉じるボタン・中の `data-dialog-close` を付けた要素を押すと、`open` に `false` が書かれます。

```ts
import { Dialog } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`heading` が名前になります。見出しを出さないときは `label`。`alert: true` で alertdialog になり、本文も説明として読み上げられます。

## よくある誤り

### open に getter を渡して、onClose だけで閉じようとする

getter のときは、部品は値を変えません。閉じる操作で呼ばれるのは `onCloseRequest` です。ここで状態を変えます（`onClose` は、閉じたあとに呼ばれるので、呼ばれません）。

誤り（型は通るが、動きが違う）:

```ts
const target = signal<string | null>('A-1');
Dialog({ open: () => target() !== null, heading: '削除しますか？', onClose: () => target.set(null) });
```

正しい:

```ts
const target = signal<string | null>('A-1');
Dialog({ open: () => target() !== null, heading: '削除しますか？', onCloseRequest: () => target.set(null) });
```

### when で包んで出し入れする

Dialog は常に置いておき、`open` で開閉します。`when` で取り除くと、閉じたときのフォーカスの戻し先の処理が走りません。

誤り（型は通るが、動きが違う）:

```ts
const open = signal(false);
const view = html`<div>${when(open(), Dialog({ open: true, heading: '編集' }, '本文'))}</div>`;
```

正しい:

```ts
const open = signal(false);
const view = html`<div>${Dialog({ open, heading: '編集' }, '本文')}</div>`;
```

## 例

### 開いて、入力して、閉じる

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Button, Dialog, Field, Input, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const open = signal(false);
  const name = signal('');
  const save = () => {
    open.set(false);
    toast.success(`「${name()}」を保存しました`);
  };
  return html`<div>
    ${Button({ onClick: () => open.set(true) }, '名前を変える')}
    ${Dialog(
      {
        open,
        heading: '名前を変える',
        footer: [Button({ onClick: () => open.set(false) }, 'キャンセル'), Button({ variant: 'primary', onClick: save }, '保存')],
      },
      Field({ label: '名前' }, f => Input({ ...f, value: name })),
    )}
  </div>`;
};
```

### 取り消せない操作の確認（alert）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Button, Dialog, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const open = signal(false);
  const deleting = signal(false);
  const remove = () => {
    deleting.set(true);
    setTimeout(() => {
      deleting.set(false);
      open.set(false);
      toast.success('削除しました');
    }, 800);
  };
  return html`<div>
    ${Button({ variant: 'danger', onClick: () => open.set(true) }, '削除')}
    ${Dialog(
      {
        open,
        alert: true,
        heading: '注文を削除しますか？',
        onCloseRequest: () => !deleting(),
        footer: [Button({ disabled: deleting, onClick: () => open.set(false) }, 'キャンセル'), Button({ variant: 'danger', loading: deleting, onClick: remove }, '削除する')],
      },
      html`<p>この操作は取り消せません。</p>`,
    )}
  </div>`;
};
```

### 保存していない変更があるときは閉じない（onCloseRequest）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Button, Dialog, Field, Textarea } from '@hidemikimura/vanji-ui';

export default () => {
  const open = signal(false);
  const memo = signal('');
  const warned = signal(false);
  return html`<div>
    ${Button({ onClick: () => (warned.set(false), open.set(true)) }, 'メモを書く')}
    ${Dialog(
      {
        open,
        heading: 'メモ',
        onCloseRequest: () => {
          if (!memo().trim() || warned()) return true;
          warned.set(true);
          return false;
        },
        // data-dialog-close を付けた要素（の中）を押すと、閉じる操作になる
        footer: html`<span data-dialog-close>${Button({ variant: 'primary' }, '閉じる')}</span>`,
      },
      html`<div>
        ${Field({ label: 'メモ', hint: '書きかけで閉じると、1 回だけ止めます' }, f => Textarea({ ...f, value: memo }))}
        <p ?hidden=${!warned()} style="color: var(--vj-color-text-danger)">保存していない変更があります。もう一度閉じると捨てます。</p>
      </div>`,
    )}
  </div>`;
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Dialog(props: DialogProps, children?: Content): Renderable // モーダルダイアログ（ネイティブの <dialog>）。 `Dialog({ open, heading: '削除しますか？', footer: … }, body)`。中の `data-dialog-close` の要素を押すと閉じる。
```

### DialogProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `open` | `MaybeReactive<boolean>` | 双方向 | **必須** 開いているか。書き込めるシグナルを渡すと、閉じる操作で false が書かれる。 |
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
type DialogCloseReason = 'escape' | 'backdrop' | 'action' | 'api';
type DialogSize = 'sm' | 'md' | 'lg';
```

## 注意

- `open` には**書き込めるシグナル**を渡します。読み取り専用の getter を渡したときは、閉じる操作で `onCloseRequest` が呼ばれるだけなので、自分で値を変えます。
- `alert: true` は、ユーザーの応答が必須の確認（削除など）に使います。`role="alertdialog"` になり、背景のクリックでは閉じません。
- `onCloseRequest` で `false` を返すと閉じません（保存していない変更があるときなど）。理由は `'escape'`・`'backdrop'`・`'action'` です。
- 見出しを出さないときは `label` で名前を付けます。
- 最初に操作する要素に `autofocus` を付けると、開いたときにそこへフォーカスが移ります。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Esc | 閉じる（IME の変換中は閉じない） |
| Tab / Shift + Tab | ダイアログの中だけを移動 |

## CSS 変数

- `--vj-dialog-padding`: ダイアログの余白（既定 `calc(var(--vj-spacing) * 4)`）
- `--vj-dialog-radius`: ダイアログの角丸（既定 `var(--vj-radius-overlay)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-dialog`: `Dialog` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 見出し（`heading`）で、何を決めるダイアログかを書く。ボタンの文字は動作（「削除する」「保存」）にする。
- 取り消せない操作の確認は `alert: true` にして、背景のクリックで閉じないようにする。
- 処理中は、主なボタンに `loading`、ほかに `disabled` を渡し、`onCloseRequest` で閉じないようにする。
- 長い入力・一覧の絞り込みのように、画面の端から出してよい内容は [Drawer](./drawer.md) にする。

**しない**

- ダイアログの中から、さらにダイアログを開く（何を閉じれば戻れるか分からなくなる）。
- 知らせるだけの内容に使う。操作を止める必要がなければ [Toast](./toast.md) か [Alert](./alert.md)。
- `open` を自分で変えずに `onCloseRequest` だけを書く（読み取り専用の getter を渡したときは、閉じる操作で値が変わらない）。
