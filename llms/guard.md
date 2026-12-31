# Leave Guard（離脱の確認）

`createLeaveGuard` は、保存していない変更を持つものを覚えておき、離れる前に確認します。アプリに 1 つ作り、`LeaveDialog` を 1 つ置きます。`@hidemikimura/vanji-ui/guard` から読み込みます。

```ts
import { createLeaveGuard, LeaveDialog, guardText } from '@hidemikimura/vanji-ui/guard';
```

## 責任の範囲

| すること | 部品 | 呼び出し側 |
| --- | --- | --- |
| 変更の有無 | `register` したものの `dirty()` を見る | `createForm` か、`{ dirty, save, discard }` を渡す |
| 画面の移動・戻る・進む | `guard.beforeLeave` が確認する | `createRouter({ beforeLeave: guard.beforeLeave })` |
| Dialog・Drawer | `leave.tryClose(close)` | `onCloseRequest` と、閉じるボタンの両方につなぐ |
| Router を通らない切り替え | `guard.confirm()` | 結果を待ってから切り替える。止まったら選択欄の表示を戻す |
| タブを閉じる・再読み込み | ブラウザの確認を出す | 文言は変えられない |

## 値の渡し方

- `guard.dirty`・`guard.request`・`guard.saving` は読み取りのシグナルです。`source.dirty` は getter かシグナルです（`form` をそのまま渡せます）。
- `register` は部品の関数の中で呼びます。イベントの中で呼んだら、`unregister` も自分で呼びます。

## よくある誤り

### 確認を待たずに切り替える

誤り（型エラーになる）:

```ts
const guard = createLeaveGuard();
const tenant = signal('a');
const change = (next: string) => {
  if (guard.confirm()) tenant.set(next); // Promise は常に真なので、確認の前に切り替わる
};
```

正しい:

```ts
const guard = createLeaveGuard();
const tenant = signal('a');
const change = async (next: string) => {
  if (await guard.confirm()) tenant.set(next);
};
```

### 閉じるボタンだけ、確認を通らない

誤り（型は通るが、動きが違う）:

```ts
const guard = createLeaveGuard();
const open = signal(true);
const leave = guard.register({ dirty: () => true });
Drawer({ open, heading: '編集', onCloseRequest: () => leave.tryClose(() => open.set(false)), footer: Button({ onClick: () => open.set(false) }, '閉じる') }, '…');
```

正しい:

```ts
const guard = createLeaveGuard();
const open = signal(true);
const leave = guard.register({ dirty: () => true });
const close = () => leave.tryClose(() => open.set(false));
Drawer({ open, heading: '編集', onCloseRequest: close, footer: Button({ onClick: close }, '閉じる') }, '…');
```

### beforeunload の文言を変えようとする

誤り（型エラーになる）:

```ts
const guard = createLeaveGuard();
LeaveDialog({ guard, unloadMessage: '保存していません' });
```

正しい:

```ts
const guard = createLeaveGuard();
LeaveDialog({ guard }); // アプリの中の確認だけ。文言は guardText.override({ heading: '…' }) で変える
```

## テスト

- 確認は `getByRole('alertdialog', { name: '保存していない変更があります' })`。「編集を続ける」「保存せずに移動」「保存して移動」の 3 つを、それぞれ確かめます。
- 「戻る」は `page.evaluate(() => history.back())` で起こします。止められた `page.goBack()` は、終わりを待ち続けます。
- 再読み込みは、`page.on('dialog')` で `beforeunload` が届くかを見ます。**先にキー入力をしておきます**（操作していないページでは、ブラウザが出しません）。変更がないときに出ないことも確かめます。

## 例

### Drawer を閉じる・別の操作へ移る前の確認

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Button, Drawer, Input, Stack, toast } from '@hidemikimura/vanji-ui';
import { createForm, FormField } from '@hidemikimura/vanji-ui/form';
import { createLeaveGuard, LeaveDialog } from '@hidemikimura/vanji-ui/guard';

export default () => {
  // アプリに 1 つ。createRouter({ beforeLeave: guard.beforeLeave }) で、画面の移動にも効く
  const guard = createLeaveGuard();
  const open = signal(false);
  const tenant = signal('青葉商事');

  const form = createForm({ initial: { name: '山田 太郎' }, onSubmit: () => void toast.success('保存しました') });
  const leave = guard.register(form, { name: 'メンバーの編集' });
  const close = () => open.set(false);
  // Router を通らない操作は、confirm() の結果を待ってから行う
  const switchTenant = async () => {
    if (!(await guard.confirm())) return;
    open.set(false);
    tenant.update(t => (t === '青葉商事' ? '港北システム' : '青葉商事'));
  };

  return html`<div>
    <p>テナント: ${tenant()}</p>
    ${Button({ onClick: () => open.set(true) }, '編集する')}
    ${Drawer(
      { open, heading: 'メンバーの編集', onCloseRequest: () => leave.tryClose(close), footer: [Button({ onClick: () => leave.tryClose(close) }, '閉じる'), Button({ variant: 'primary', loading: form.saving, onClick: () => void form.submit() }, '保存する')] },
      Stack({}, [FormField({ field: form.field('name'), label: '名前' }, (f, value) => Input({ ...f, value })), Button({ onClick: () => void switchTenant() }, 'テナントを切り替える')]),
    )}
    ${LeaveDialog({ guard })}
  </div>`;
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
createLeaveGuard(): LeaveGuard // 保存していない変更の離脱確認。アプリに 1 つ作り、LeaveDialog を 1 つ置く。 変更があるあいだだけ、タブを閉じる・再読み込みのブラウザの確認（beforeunload）も有効にする。
LeaveDialog({ guard }: LeaveDialogProps): Content // 保存していない変更の確認。アプリの枠組みに 1 つ置く。Esc と × は「編集を続ける」になる。
guardText: FeatureText<"heading" | "body" | "save" | "bodyNamed" | "separator" | "stay" | "discard"> // 離脱の確認の文言（`guardText.override({ … })` で差し替える）。
```

### LeaveGuard

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `register` | `(source: LeaveSource, options?: { name?: string }) => LeaveHandle` | **必須** 変更を持つものを登録する。部品の中で呼ぶと、部品が消えたときに外れる。 |
| `dirty` | `ReadSignal<boolean>` | **必須** 登録したもののどれかに、保存していない変更があるか。 |
| `confirm` | `() => Promise<boolean>` | **必須** 離れてよいかを確認する（テナントの切り替えなど、Router を通らない操作で使う）。変更が無ければ、確認を出さずに true。 確認中に別の確認を求めると、先の方は false になり、新しい方だけが残る。保存中は新しい方が false になる。 |
| `beforeLeave` | `() => boolean \| Promise<boolean>` | **必須** createRouter の beforeLeave に渡す。 |
| `request` | `ReadSignal<LeaveRequest \| undefined>` | **必須** 確認中の内容。 |
| `saving` | `ReadSignal<boolean>` | **必須** 確認の中で「保存して移動」を実行中か。 |
| `answer` | `(answer: 'save' \| 'stay' \| 'discard') => Promise<void>` | **必須** 確認に答える（LeaveDialog が呼ぶ）。 |
| `attach` | `() => () => void` | **必須** 確認を出す部品があることを知らせる（LeaveDialog が呼ぶ）。戻り値で外す。 |

### LeaveHandle

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `confirm` | `() => Promise<boolean>` | **必須** この変更についてだけ確認する。離れてよければ true。 |
| `tryClose` | `(close: () => void) => boolean` | **必須** 変更が無ければ、すぐに close を呼んで true を返す。あれば false を返して確認し、離れてよくなったら close を呼ぶ。 `Dialog({ open, onCloseRequest: () => handle.tryClose(() => open.set(false)) })` |
| `unregister` | `() => void` | **必須**  |

### LeaveRequest

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `names` | `readonly string[]` | **必須** 変更のあるものの名前（register の name）。 |
| `canSave` | `boolean` | **必須** 「保存して移動」を選べるか（変更のあるものすべてに save があるとき）。 |

### LeaveSource

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `dirty` | `() => boolean` | **必須** 保存していない変更があるか。 |
| `save` | `() => Promise<boolean>` | 保存して、できたかを返す。無ければ「保存して移動」を出さない。 |
| `discard` | `() => void` | 変更を捨てる。 |

### LeaveDialogProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `guard` | `LeaveGuard` | 作成時 | **必須** 離脱確認の状態（createLeaveGuard）。 |

### そのほかの型

```ts
type LeaveAnswer = 'stay' | 'discard' | 'save';
```

## つなぎ方

| 離れ方 | つなぎ方 | 確認の画面 |
| --- | --- | --- |
| アプリの中の画面の移動 | `createRouter({ beforeLeave: guard.beforeLeave })` | `LeaveDialog` |
| ブラウザの戻る・進む | 同上 | `LeaveDialog`（止められないことがある。下の表） |
| Dialog・Drawer を閉じる | `onCloseRequest: () => leave.tryClose(close)` | `LeaveDialog` |
| テナントの切り替え・詳細の入れ替え | `if (!(await guard.confirm())) return;` | `LeaveDialog` |
| タブを閉じる・再読み込み・ほかのサイトへ | 何もしなくてよい | **ブラウザの決まった画面** |

`register` には、[Form](./form.md) の `createForm` の戻り値か、`{ dirty, save, discard }` を持つものを渡します。部品の関数の中で呼ぶと、部品が消えたときに外れます。

## 確認の答え

| 答え | 動き |
| --- | --- |
| 編集を続ける（Esc も） | 何も変えずに、元の場所に残る |
| 保存せずに移動 | `discard` を呼んで、移動する |
| 保存して移動 | `save` を呼び、できたら移動する。**できなければ移動せず**、画面に残って誤りを出す。`save` のないものが混ざっていれば出ない |

- 変更のあるフォームがいくつもあれば、名前（`name`）を並べて、1 回で確認します。`leave.tryClose` と `leave.confirm` は、そのフォームの分だけを確認します。
- 確認中に別の移動が起きたら、新しい方だけが残ります（前の移動は取りやめ）。「保存して移動」の実行中は、新しい移動を取りやめます。
- 保存した後・破棄した後は、確認を出しません。

## ブラウザの制限

| 場面 | できること・できないこと |
| --- | --- |
| タブを閉じる・再読み込み・ほかのサイトへ | ブラウザの確認（`beforeunload`）だけです。**文言は変えられず**、「保存して移動」も出せません。利用者がページを一度も操作していないと、出ないことがあります |
| スマートフォン | アプリの切り替えや、アプリを終わらせたときには、`beforeunload` が届かないことがあります。大事な入力は、[下書き](./draft.md) も使います |
| 戻る・進む | Navigation API で取り消します。**取り消せない移動があります**（利用者の操作がないまま続けて戻る、ブラウザが許さないときなど）。そのときは、確認なしで移動します |
| Navigation API のないブラウザ | アプリの中の移動もふつうのページ遷移になり、ブラウザの確認だけになります |
| ハッシュだけの変更・`router.setQuery` | 画面を離れないので、確認しません |

`beforeunload` は、変更があるあいだだけ付けます。付けたままにすると、ブラウザの「戻る」の高速な復元が効かなくなるためです。

`LeaveDialog` を置き忘れたときは、ブラウザの `confirm` で確認します。確認なしに変更を失うことはありません。

## 使い分け

**する**

- アプリに 1 つだけ作り、`register` には利用者に分かる `name` を付ける（確認の文に出る）。
- `Dialog`・`Drawer` は、× と Esc（`onCloseRequest`）と「キャンセル」のボタンの、どちらも `leave.tryClose(close)` にする。
- テナントを切り替える選択欄は、確認で止まったら、表示を元の値に戻す。

**しない**

- 変更がなくても確認を出す。
- 確認だけを頼りにして、保存の失敗を小さく伝える。
- 独自の文言や下書きの保存を、`beforeunload` の中で行う（どちらも動かない）。
