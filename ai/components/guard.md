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

```ts type-error
const guard = createLeaveGuard();
const tenant = signal('a');
const change = (next: string) => {
  if (guard.confirm()) tenant.set(next); // Promise は常に真なので、確認の前に切り替わる
};
```

```ts right
const guard = createLeaveGuard();
const tenant = signal('a');
const change = async (next: string) => {
  if (await guard.confirm()) tenant.set(next);
};
```

### 閉じるボタンだけ、確認を通らない

```ts wrong
const guard = createLeaveGuard();
const open = signal(true);
const leave = guard.register({ dirty: () => true });
Drawer({ open, heading: '編集', onCloseRequest: () => leave.tryClose(() => open.set(false)), footer: Button({ onClick: () => open.set(false) }, '閉じる') }, '…');
```

```ts right
const guard = createLeaveGuard();
const open = signal(true);
const leave = guard.register({ dirty: () => true });
const close = () => leave.tryClose(() => open.set(false));
Drawer({ open, heading: '編集', onCloseRequest: close, footer: Button({ onClick: close }, '閉じる') }, '…');
```

### beforeunload の文言を変えようとする

```ts type-error
const guard = createLeaveGuard();
LeaveDialog({ guard, unloadMessage: '保存していません' });
```

```ts right
const guard = createLeaveGuard();
LeaveDialog({ guard }); // アプリの中の確認だけ。文言は guardText.override({ heading: '…' }) で変える
```

## テスト

- 確認は `getByRole('alertdialog', { name: '保存していない変更があります' })`。「編集を続ける」「保存せずに移動」「保存して移動」の 3 つを、それぞれ確かめます。
- 「戻る」は `page.evaluate(() => history.back())` で起こします。止められた `page.goBack()` は、終わりを待ち続けます。
- 再読み込みは、`page.on('dialog')` で `beforeunload` が届くかを見ます。**先にキー入力をしておきます**（操作していないページでは、ブラウザが出しません）。変更がないときに出ないことも確かめます。
