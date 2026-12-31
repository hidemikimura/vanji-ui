# Draft（下書き）

`createDraft` は、[Form](./form.md) の `createForm` の入力を、少し待ってから下書きとして保存します。画面を開き直すと、残っている下書きを知らせ、利用者が選んだときだけ復元します。`@hidemikimura/vanji-ui/draft` から読み込みます。

**下書きは、正式な保存ではありません。** `form.dirty` は変えないので、[離脱の確認](./guard.md) もそのまま働きます。

```ts
import { createDraft, DraftBar, browserDrafts, DraftClosedError, DraftConflictError, draftText } from '@hidemikimura/vanji-ui/draft';
```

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

誤り（型は通るが、動きが違う）:

```ts
const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
const draft = createDraft(form, { store: browserDrafts(), scope: { tenant: 'a', user: 'u1', form: 'customer', record: '1' }, fields: ['name'], version: 1 });
html`<p>${draft.status() === 'saved' ? '保存しました' : '未保存'}</p>`; // 正式には保存していない
```

正しい:

```ts
const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
const draft = createDraft(form, { store: browserDrafts(), scope: { tenant: 'a', user: 'u1', form: 'customer', record: '1' }, fields: ['name'], version: 1 });
const View = () => html`<div>${DraftBar({ draft, labels: { name: '名前' } })}<p>${form.dirty() ? '保存していない変更があります' : ''}</p></div>`;
```

### 保存しても元に戻らない値を選ぶ

誤り（型エラーになる）:

```ts
const form = createForm({ initial: { name: '', photo: null as File | null }, onSubmit: () => {} });
createDraft(form, { store: browserDrafts(), scope: { tenant: 'a', user: 'u1', form: 'member', record: '1' }, fields: ['name', 'photo'], version: 1 });
```

### 利用者を省く

誤り（型エラーになる）:

```ts
const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
createDraft(form, { store: browserDrafts(), scope: { tenant: 'a', form: 'member', record: '1' }, fields: ['name'], version: 1 }); // 同じ端末の、ほかの人の下書きが出る
```

### テナントが変わっても、同じ createDraft を使い続ける

誤り（型は通るが、動きが違う）:

```ts
const tenant = signal('a');
const Editor = () => {
  const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
  createDraft(form, { store: browserDrafts(), scope: { tenant: tenant(), user: 'u1', form: 'member', record: '1' }, fields: ['name'], version: 1 }); // 作ったときのテナントのまま
  return html`<p>${form.values().name}</p>`;
};
html`<main>${Editor()}</main>`;
```

正しい:

```ts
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

## 例

### 入力を下書きに残し、開き直したときに復元する

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Button, Input, Stack, Textarea, toast } from '@hidemikimura/vanji-ui';
import { browserDrafts, createDraft, DraftBar } from '@hidemikimura/vanji-ui/draft';
import { createForm, FormField } from '@hidemikimura/vanji-ui/form';

// アプリに 1 つ。サインアウトのときに drafts.clear({ tenant, user }) を呼ぶ
const drafts = browserDrafts();
const LABELS = { name: '取引先名', note: '備考' };

export default () => {
  const saved = signal({ name: '青葉商事', note: '' });
  const opened = signal(true);

  const Editor = (tenant: string, user: string) => {
    const form = createForm({
      initial: saved.peek(),
      onSubmit: async values => {
        saved.set(values);
        toast.success('保存しました');
      },
    });
    const draft = createDraft(form, { store: drafts, scope: { tenant, user, form: 'customer', record: '1' }, fields: ['name', 'note'], version: 1 });
    return html`<form novalidate @submit=${form.handleSubmit}>${Stack({}, [
      DraftBar({ draft, labels: LABELS }),
      FormField({ field: form.field('name'), label: LABELS.name }, (f, value) => Input({ ...f, value })),
      FormField({ field: form.field('note'), label: LABELS.note }, (f, value) => Textarea({ ...f, value })),
      Stack({ direction: 'horizontal', gap: 2 }, [
        Button({ type: 'submit', variant: 'primary', loading: form.saving, disabled: () => !form.dirty() }, '保存する'),
        Button({ disabled: () => !form.dirty(), onClick: () => form.reset() }, '変更を取り消す'),
      ]),
    ])}</form>`;
  };

  return html`<div>${Stack({}, [
    html`<div>${Button({ size: 'sm', onClick: () => opened.update(v => !v) }, () => (opened() ? '編集を閉じる（下書きは残る）' : '開き直す'))}</div>`,
    html`<div>${opened() ? Editor('demo', 'u1') : ''}</div>`,
  ])}</div>`;
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
createDraft<T extends object>(form: Form<T>, options: DraftOptions<T>): Draft<T> // createForm の入力を、下書きとして自動で保存し、あとで復元する。createForm と同じ部品の中で作る。 form.dirty は変えない。正式に保存する・取り消す・元の値に戻すと、下書きも消える。
DraftBar<T extends object>(props: DraftBarProps<T>): Content // 下書きの状態と、見つかった下書きの復元・破棄。フォームの上に 1 つ置く。
browserDrafts({ storage, prefix = 'vanji-ui-draft/' }: BrowserDraftsOptions = {}): BrowserDraftStore // ブラウザの中に下書きを置く。暗号化はしない。同じ端末・同じオリジンのスクリプトから読める。 ほかのタブとの競合は、書く直前に比べて見つける（まったく同時の書き込みまでは防げない）。
DraftClosedError: typeof DraftClosedError // この利用者の下書きは、もう受け付けない（サインアウトなどで消したあと）。createDraft は、この画面での保存をやめる。write の中で投げる。
DraftConflictError: typeof DraftConflictError // 保存先の下書きが、自分の知っているものと違う（ほかのタブや端末が先に保存した）。write の中で投げる。
draftText: FeatureText<"label" | "failed" | "version" | "pending" | "saved" | "retry" | "separator" | "discard" | "saving" | "stored" | "otherTab" | "held" | "changes" | "conflicts" | "restore" | "keepCurrent" | "useDraft" | "expired" | "broken"> // 下書きの文言（`draftText.override({ … })` で差し替える）。
```

### Draft

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `status` | `ReadSignal<'idle' \| 'failed' \| 'pending' \| 'saved' \| 'saving' \| 'held'>` | **必須**  |
| `savedAt` | `ReadSignal<number \| undefined>` | **必須** いまある下書きを保存した時刻（ミリ秒）。無ければ undefined。 |
| `found` | `ReadSignal<FoundDraft<DraftPath<T>> \| undefined>` | **必須** 答えを待っている下書き。 |
| `dropped` | `ReadSignal<'version' \| 'expired' \| 'broken' \| undefined>` | **必須** 開いたときの下書きを、使わずに消した理由。 |
| `restore` | `(conflicts?: 'current' \| 'draft') => void` | **必須** 見つかった下書きをフォームに入れる。値が変わっていた項目（conflicts）は、既定ではいまの値を残す。'draft' なら下書きの値にする。 |
| `discard` | `() => void` | **必須** 見つかった下書きを捨てる。いまの入力は変えない。 |
| `save` | `() => Promise<boolean>` | **必須** いますぐ下書きを保存する（失敗したあとの再試行にも使う）。いまの入力が下書きになったか、変更がなければ true。 |
| `complete` | `() => Promise<boolean>` | **必須** この画面の下書きを消し、もう保存しない。onSubmit の中で、保存できた直後に画面を離れるときに呼ぶ（画面が消えても続くので、待たなくてよい）。 まだ答えていない前の下書きは残す。消せたら true。 |

### DraftOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `store` | `DraftStore` | **必須** 保存先。browserDrafts() か、自分のサーバーにつなぐ DraftStore。 |
| `scope` | `DraftScope` | **必須** だれの、何の下書きか。作ったあとは変わらない。テナントやレコードが変わる画面では、部品ごと作り直す。 |
| `fields` | `readonly DraftPath<T>[]` | **必須** 下書きにする項目。書いた項目だけを保存する。パスワードなどの秘密は書かない。 |
| `version` | `number` | **必須** 値の形の版。項目の名前や形を変えたら、数を増やす。 |
| `migrate` | `(values: Readonly<Record<string, unknown>>, fromVersion: number) => Record<string, unknown> \| undefined` | 前の版の下書きを、いまの形に読み替える。undefined を返すと（省くと）、前の版の下書きは捨てる。 |
| `accepts` | `(values: Readonly<Record<string, unknown>>) => boolean` | 読んだ下書きの値（'address.city' のような場所ごと）の形が正しいか。false か例外なら、壊れているとして捨てる。省くと、配列とオブジェクトの別だけを見る。 |
| `delay` | `number` | 入力してから保存するまでの時間（ミリ秒。既定 1000）。打ち続けているあいだも、この間隔で保存する。 |
| `maxAge` | `number` | 使える期間（ミリ秒。既定 7 日）。過ぎた下書きは、使わずに消す。 |

### DraftScope

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `tenant` | `string` | **必須** テナント。無いアプリでは、決まった文字（'default' など）にする。 |
| `user` | `string` | **必須** サインインしている利用者。 |
| `form` | `string` | **必須** フォームの種類（'applicant' など）。 |
| `record` | `string` | **必須** レコードの id。新しく作るときは 'new' など。 |

### FoundDraft

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `source` | `'stored' \| 'other-tab'` | **必須** stored: 画面を開いたときにあった。other-tab: 編集中に、ほかのタブ（端末）が保存した。 |
| `savedAt` | `number` | **必須** 保存した時刻（ミリ秒）。 |
| `fields` | `readonly P[]` | **必須** 復元すると変わる項目。 |
| `conflicts` | `readonly P[]` | **必須** そのうち、下書きのあとに値が変わった項目（ほかの人の保存や、いまの入力）。 |

### DraftBarProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `draft` | `Draft<T>` | 作成時 | **必須** 下書きの状態（createDraft）。 |
| `labels` | `Partial<Record<DraftPath<T>, string>>` | 作成時 | 項目の名前（`{ email: 'メールアドレス' }`）。復元で変わる項目を伝える文に使う。無い項目は出さない。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### DraftRecord

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `revision` | `string` | **必須** 保存のたびに変わる印。ほかのタブが先に保存したことを見つけるのに使う。 |
| `savedAt` | `number` | **必須** 保存した時刻（ミリ秒）。 |
| `expiresAt` | `number \| null` | **必須** この時刻を過ぎたら使わない（ミリ秒）。null は期限なし。 |
| `version` | `number` | **必須** データの版（createDraft の version）。 |
| `values` | `Dict` | **必須** 変えた項目の値。キーは 'address.city' のような場所。 |
| `base` | `Dict` | **必須** 変える前の値（下書きを作ったときの、保存済みの値）。 |

### BrowserDraftsOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `storage` | `Storage` | 保存する場所（既定は localStorage）。タブを閉じたら消すなら sessionStorage を渡す。 |
| `prefix` | `string` | 保存するときの名前の頭（既定 'vanji-ui-draft/'）。 |

### BrowserDraftStore

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `clear` | `(owner: { tenant: string; user: string }) => void` | **必須** その利用者の下書きを、すべて消す（サインアウトのとき）。開いている画面の、待っている保存も受け付けない。 |
| `read` | `(key: string) => unknown` | **必須** 下書きを読む。無ければ undefined。中身は createDraft が検査する。 |
| `write` | `(key: string, record: DraftRecord, expected: string \| undefined) => Promise<void> \| void` | **必須** 下書きを書く。いま保存先にあるものの revision が expected と違えば、書かずに DraftConflictError を投げる （expected が undefined なら「まだ無い」はず）。 |
| `remove` | `(key: string, expected?: string) => Promise<void> \| void` | **必須** 下書きを消す。expected を渡したときは、revision が同じものだけを消す（違えば、何もせずに終わる）。 |

### DraftStore

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `read` | `(key: string) => unknown` | **必須** 下書きを読む。無ければ undefined。中身は createDraft が検査する。 |
| `write` | `(key: string, record: DraftRecord, expected: string \| undefined) => Promise<void> \| void` | **必須** 下書きを書く。いま保存先にあるものの revision が expected と違えば、書かずに DraftConflictError を投げる （expected が undefined なら「まだ無い」はず）。 |
| `remove` | `(key: string, expected?: string) => Promise<void> \| void` | **必須** 下書きを消す。expected を渡したときは、revision が同じものだけを消す（違えば、何もせずに終わる）。 |

### そのほかの型

```ts
type DraftStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'failed' | 'held';
type DraftDropReason = 'expired' | 'version' | 'broken';
type DraftPath<T> = { [P in FieldPath<T>]: false extends Storable<PathValue<T, P>> ? never : P }[FieldPath<T>];
```

## いつ保存され、いつ消えるか

| 場面 | 下書き |
| --- | --- |
| 入力した | `delay`（既定 1 秒）のあとに保存する。打ち続けているあいだも、この間隔で保存する |
| 画面が隠れた・部品が消えた | 待っている分を、すぐに保存する。`beforeunload` には頼らない |
| 保存中に、また入力した | 前の保存が終わってから、最後の入力を保存する。遅い前の保存が、後の下書きを上書きすることはない |
| 正式に保存できた（`submit` が `saved`） | 消える。保存の途中で続けて入力した分は、新しい下書きになる |
| 正式な保存に失敗した | 残る |
| `form.reset()`・`form.discard()`・元の値に戻した | 消える |
| `form.rebase()` で最新の値を取り込んだ | 新しい基準からの変更として、保存し直す |
| 期限（`maxAge`、既定 7 日）が過ぎた | 使わずに消す |
| 古い版（`version`）のもの | `migrate` で読み替える。できなければ、使わずに消す |
| 新しい版のもの（更新前の画面が開いたまま） | 消さず、上書きもしない。`failed` になるので、再読み込みしてもらう |
| 壊れている・配列とオブジェクトの別が違う・`accepts` が false | 使わずに消す（理由は `dropped`） |
| 前の下書きに、まだ答えていない | 正式に保存・取り消しをしても残し、次に開いたときにもう一度知らせる |

`onSubmit` の中で画面を移るときは、フォームが「保存できた」と知る前に部品が消えます。移る前に `draft.complete()` を呼びます。画面が消えても続くので、待つ必要はありません。

文字と数の違いや、抜けた項目までは、自動では見つけません。項目の形を変えたら `version` を増やします。保存先を信用できないときは、`accepts` で値を確かめます。

## 状態（status）

| 状態 | 意味 |
| --- | --- |
| `idle` | 保存していない変更がない |
| `pending` | 変更があり、まだ下書きにしていない |
| `saving` | 下書きを保存している |
| `saved` | **いまの入力が、下書きにある**（正式には保存していない） |
| `failed` | 下書きの読み書きに失敗した。入力は画面に残っている。自動では繰り返さず、次の入力か `save()` でもう一度試す |
| `held` | 見つかった下書きへの答えを待っていて、保存を止めている |

`DraftBar` は、この状態と、復元・破棄・再試行のボタンを出します。`labels` を渡すと、復元で変わる項目の名前も出ます。

## 復元と、値の重なり

下書きには、変えた値と一緒に、**変える前の値**も入っています。復元するとき、いまの値がそのどちらとも違う項目は `conflicts` になります。ほかの人が先に保存した場合や、知らせが出ているあいだに入力した場合です。

| 呼び方 | 重なった項目 | ほかの項目 |
| --- | --- | --- |
| `restore()` | **いまの値を残す** | 下書きの値にする |
| `restore('draft')` | 下書きの値にする | 下書きの値にする |
| `discard()` | いまの値のまま | いまの値のまま（下書きは捨てる） |

答えるまで、自動の保存は止まります。前の下書きも、いまの入力も、黙って上書きしないためです。いまの値と同じ下書きは、聞かずに片付けます。

## だれの下書きか（scope）

`tenant`・`user`・`form`・`record` の 4 つが、すべて同じ下書きだけが出ます。空の文字を渡すと例外になります。`scope` は、作ったあとは変わりません。テナントやレコードが変わる画面では、`${Editor(tenant(), id())}` のように値を渡して、部品ごと作り直します。

## 保存先

`browserDrafts()` は `localStorage` に置きます。

- **暗号化しません。** 同じ端末を使うほかの人や、同じオリジンで動くスクリプトから読めます。個人情報を残せない画面では、`browserDrafts({ storage: sessionStorage })`（タブを閉じると消える）か、サーバーの保存先を使います。
- サインアウトのときに `clear({ tenant, user })` を呼び、その利用者の下書きを消します。このタブで開いている画面が、あとから書き戻すこともありません。ほかのタブで開いたままの画面は止まらないので、サインアウトは、ほかのタブにも伝えます。
- 容量を超えた・使えない環境では、`failed` になります。

サーバーに置くときは、`DraftStore`（`read`・`write`・`remove`）を書いて渡します。`write` の `expected` が、いま保存されているものの `revision` と違えば、書かずに `DraftConflictError` を投げます。`DraftClosedError` を投げると、その画面では、もう保存しません。

```ts
import { DraftConflictError, type DraftStore } from '@hidemikimura/vanji-ui/draft';

const request = async (key: string, init?: RequestInit) => {
  const response = await fetch(`/api/drafts/${encodeURIComponent(key)}`, init);
  if (response.status === 409) throw new DraftConflictError();
  if (!response.ok && response.status !== 404) throw new Error(`HTTP ${response.status}`);
  return response;
};
export const serverDrafts: DraftStore = {
  read: async key => {
    const response = await request(key);
    return response.status === 404 ? undefined : response.json();
  },
  write: async (key, record, expected) => void (await request(key, { method: 'PUT', body: JSON.stringify({ record, expected }) })),
  remove: async (key, expected) => void (await request(key, { method: 'DELETE', body: JSON.stringify({ expected }) })),
};
```

サーバーは、`key` の中のテナントと利用者を信用しません。サインインしている利用者のものかを、毎回確かめます。

## ほかのタブとの重なり

同じレコードを 2 つのタブで編集すると、**あとから下書きを保存した側**が、先の下書きに気づいて止まり（`found().source` が `'other-tab'`）、取り込むか、自分の入力で上書きするかを選べます。

- 気づくのは、保存しようとしたときです。相手の入力は、すぐには伝わりません。
- `localStorage` では、書く直前に比べます。まったく同時の書き込みは、あとのものが残ることがあります。確実に防ぐには、サーバーの保存先で比べます。
- 正式な保存の重なりは、別の問題です。[Form](./form.md) の「保存の競合」のとおり、サーバーで版を比べます。

## 離脱の確認との関係

`guard.register(form)` のままなら、「保存せずに移動」を選ぶと変更を捨てるので、下書きも消えます。下書きがあれば確認せずに移れるようにするには、次のように登録します。

```ts
guard.register({ dirty: () => form.dirty() && draft.status() !== 'saved', save: form.save, discard: form.discard }, { name: '取引先の編集' });
```

選んでいない項目（`fields` の外）の変更は下書きに入らないので、この形は、すべての項目を選んだときだけ使います。

## 使い分け

**する**

- `fields` に、残してよい項目だけを書く。
- 「下書きを保存しました」と「保存しました」を、別の言葉と場所で伝える（`DraftBar` をそのまま使う）。
- 項目の名前や形を変えたら、`version` を増やす。
- サインアウトのときに、その利用者の下書きを消す。

**しない**

- 下書きがあるからといって、離脱の確認や「保存していない変更があります」を消す。
- 開いたときに、聞かずに `restore('draft')` を呼ぶ（ほかの人が保存した値を、古い値で上書きする）。
- パスワード・認証の値・カード番号を下書きにする。
- 下書きの保存を、正式な保存の代わりにする（サーバーの検証も、権限の確認も通っていない）。
