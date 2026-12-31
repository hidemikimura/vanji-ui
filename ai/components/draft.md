## 責任の範囲

| すること | 部品 | 呼び出し側 |
| --- | --- | --- |
| いつ保存し、いつ消すか | `createForm` の変更の有無から決める | 何もしない。`onSubmit` の中で画面を移るときだけ `draft.complete()` |
| 何を保存するか | `fields` の項目のうち、変えたもの | `fields` に書く。秘密の値は書かない |
| だれの下書きか | `scope` が同じものだけを出す | テナント・利用者・フォーム・レコードを、決まってから渡す。変わる画面は部品ごと作り直す |
| 復元 | 値の重なりを調べ、選んだときだけ入れる | `DraftBar` を置く |
| 正式な保存・検証・権限 | しない | `onSubmit` とサーバー |

## 状態の移り変わり

- 入力する: `idle` → `pending` →（`delay`）→ `saving` → `saved`。さらに入力すると `pending` に戻る。
- 正式に保存する・取り消す: → `idle`（下書きは消える）。
- 前の下書きがある: 開いたときに `held` → `restore()` で `saved`、`discard()` で `idle` か `pending`。
- 読み書きの失敗: → `failed` → 次の入力か `draft.save()` で、もう一度。
- 部品が消える: 待っている分を保存し、読み込みの途中なら結果を捨てる。

## よくある誤り

### 下書きの状態で、保存済みと伝える

```ts wrong
const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
const draft = createDraft(form, { store: browserDrafts(), scope: { tenant: 'a', user: 'u1', form: 'customer', record: '1' }, fields: ['name'], version: 1 });
html`<p>${draft.status() === 'saved' ? '保存しました' : '未保存'}</p>`; // 正式には保存していない
```

```ts right name=draft-bar
const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
const draft = createDraft(form, { store: browserDrafts(), scope: { tenant: 'a', user: 'u1', form: 'customer', record: '1' }, fields: ['name'], version: 1 });
const View = () => html`<div>${DraftBar({ draft, labels: { name: '名前' } })}<p>${form.dirty() ? '保存していない変更があります' : ''}</p></div>`;
```

### 保存しても元に戻らない値を選ぶ

```ts type-error
const form = createForm({ initial: { name: '', photo: null as File | null }, onSubmit: () => {} });
createDraft(form, { store: browserDrafts(), scope: { tenant: 'a', user: 'u1', form: 'member', record: '1' }, fields: ['name', 'photo'], version: 1 });
```

### 利用者を省く

```ts type-error
const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
createDraft(form, { store: browserDrafts(), scope: { tenant: 'a', form: 'member', record: '1' }, fields: ['name'], version: 1 }); // 同じ端末の、ほかの人の下書きが出る
```

### テナントが変わっても、同じ createDraft を使い続ける

```ts wrong
const tenant = signal('a');
const Editor = () => {
  const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
  createDraft(form, { store: browserDrafts(), scope: { tenant: tenant(), user: 'u1', form: 'member', record: '1' }, fields: ['name'], version: 1 }); // 作ったときのテナントのまま
  return html`<p>${form.values().name}</p>`;
};
html`<main>${Editor()}</main>`;
```

```ts right
const tenant = signal('a');
const Editor = (id: string) => {
  const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
  createDraft(form, { store: browserDrafts(), scope: { tenant: id, user: 'u1', form: 'member', record: '1' }, fields: ['name'], version: 1 });
  return html`<p>${form.values().name}</p>`;
};
html`<main>${Editor(tenant())}</main>`; // テナントが変わると、部品ごと作り直す
```

## テスト

- 入力 → 1 秒待つ → 再読み込み → 「保存していない下書きがあります」→「下書きを復元」→ 値が戻り、「保存していない変更があります」も出る。
- 復元 → 正式に保存 → 再読み込み → 下書きの知らせが出ない。
- 下書きのあとにサーバーの値が変わったとき、「いまの値を残して復元」で、その値が残る。
- 別のテナント・別のレコードを開いて、知らせが出ない。
- 保存先を失敗させて（`localStorage.setItem` を例外にするなど）、入力が残り、再試行できる。
- 単体テストでは、時計を進めてから確かめる（`vi.useFakeTimers()`、`await vi.advanceTimersByTimeAsync(1000)`）。
