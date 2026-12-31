# Form（フォームの状態）

`createForm` は、フォームの**状態だけ**を持ちます。見た目は `FormField` と、いつもの入力部品で自由に並べます。`@hidemikimura/vanji-ui/form` から読み込みます（使わない画面の JS には入りません）。

項目が 1〜2 個で、変更の有無も非同期の検証も要らないなら、シグナルと [Field](./field.md) だけで足ります（[フォーム](https://hidemikimura.github.io/vanji-ui/guide/forms/)）。

```ts
import { createForm, focusInvalid, FormSubmitError, FormField, formText } from '@hidemikimura/vanji-ui/form';
```

## 責任の範囲

| すること | 部品 | 呼び出し側 |
| --- | --- | --- |
| 値・変更の有無・操作済み | `createForm` | `initial` に保存済みの値を渡す |
| 誤りを出す時期 | 項目を離れたあと・保存を押したあと | 変えるなら `showErrors` |
| 二重送信 | 保存中の `submit` は送らず `'busy'` | 別のタブ・通信のやり直しは、サーバーで防ぐ |
| サーバーの誤り | 項目に出し、値が変わったら消す | API の誤りを `FormSubmitError` に変える |
| 数値・日付の変換 | しない（入力欄の値は文字列） | `onSubmit` で変換する |
| 離脱の確認 | しない | `guard.register(form)`（guard） |

## 値の渡し方

- `form.field('name').value` と、`FormField` の第 2 引数の `value` は、**書き込めるシグナル**です。`value` に**呼ばずに**渡すと双方向になります。
- `form.values`・`form.dirty`・`form.saving`・`form.error` は読み取りのシグナルです。`Button({ loading: form.saving })` のように呼ばずに渡すか、穴の中や getter で `form.dirty()` と読みます。
- `field.error`・`field.dirty`・`field.touched`・`row.index` は getter です。
- `initial`・`validate`・`checks`・`onSubmit` は、作るときに 1 回だけ読みます。

## よくある誤り

### value を呼んで渡す

誤り（型は通るが、動きが違う）:

```ts
const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
FormField({ field: form.field('name'), label: '名前' }, (f, value) => Input({ ...f, value: value() }));
```

正しい:

```ts
const form = createForm({ initial: { name: '' }, onSubmit: () => {} });
FormField({ field: form.field('name'), label: '名前' }, (f, value) => Input({ ...f, value }));
```

### ない項目・行の中を field で指す

誤り（型エラーになる）:

```ts
const form = createForm({ initial: { lines: [{ code: '' }] }, onSubmit: () => {} });
form.field('lines.0.code');
```

正しい:

```ts
const form = createForm({ initial: { lines: [{ code: '' }] }, onSubmit: () => {} });
html`${each(form.list('lines').rows(), row => html`<div>${FormField({ field: row.field('code'), label: 'コード' }, (f, value) => Input({ ...f, value }))}</div>`, { key: 'key' })}`;
```

### 失敗を握りつぶして、保存できたことにする

`onSubmit` が例外を投げなければ、保存できたとみなします。

誤り（型は通るが、動きが違う）:

```ts
const save = async (values: { name: string }) => fetch('/api/users', { method: 'POST', body: JSON.stringify(values) });
createForm({ initial: { name: '' }, onSubmit: async values => void (await save(values).catch(console.error)) });
```

正しい:

```ts
const save = async (values: { name: string }) => {
  const response = await fetch('/api/users', { method: 'POST', body: JSON.stringify(values) });
  if (response.status === 422) throw new FormSubmitError({ fields: ((await response.json()) as { fields: Record<string, string> }).fields });
  if (!response.ok) throw new Error(`HTTP ${response.status}`); // fetch は 404 や 500 でも例外にならない
};
createForm({ initial: { name: '' }, onSubmit: values => save(values) });
```

## テスト

- 「入力 → 保存 → 閉じて開き直す」を、キー入力（`pressSequentially`）で確かめます。
- 非同期の検証は、最初の確認だけを遅くして、続けて別の値を入れ、古い誤りが出ないことを確かめます（testing.md の「非同期の検証の順序」）。
- 明細行は、`getByRole('group', { name: '1 行目' })` のように、行に名前を付けて選びます。
- 単体テストで `createForm` を使うときは、vanji の `root(() => createForm(…))` の中で作り、`dispose` で片付けます。

## 例

### 検証・サーバーの誤り・保存

```ts
import { html } from '@hidemikimura/vanji';
import { Alert, Button, Input, Stack, toast } from '@hidemikimura/vanji-ui';
import { createForm, FormField, FormSubmitError } from '@hidemikimura/vanji-ui/form';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
/** モックの API。使われているメールアドレスは断る。 */
const saveUser = async (input: { name: string; email: string }) => {
  await wait(600);
  if (input.email === 'used@example.com') throw new FormSubmitError({ fields: { email: 'このメールアドレスは使われています' }, form: '入力内容を確かめてください' });
  return { ...input, name: input.name.trim() }; // サーバーが整えた値
};

export default () => {
  const form = createForm({
    initial: { name: '山田 太郎', email: 'taro@example.com' },
    validate: (values, issue) => {
      if (!values.name.trim()) issue('name', '名前を入力してください');
      if (!values.email.includes('@')) issue('email', 'メールアドレスの形で入力してください');
    },
    onSubmit: async values => {
      const saved = await saveUser(values);
      toast.success('保存しました');
      return saved; // これが新しい「保存済みの値」になる
    },
  });
  return html`<form novalidate @submit=${form.handleSubmit}>${Stack({}, [
    html`<div role="alert">${form.error() ? Alert({ variant: 'danger' }, form.error()) : null}</div>`,
    FormField({ field: form.field('name'), label: '名前', required: true }, (f, value) => Input({ ...f, value })),
    FormField({ field: form.field('email'), label: 'メールアドレス', hint: 'used@example.com は、サーバーが断ります', required: true }, (f, value) => Input({ ...f, type: 'email', value })),
    Stack({ direction: 'horizontal', gap: 2 }, [
      Button({ type: 'submit', variant: 'primary', loading: form.saving, disabled: () => !form.dirty() }, '保存する'),
      Button({ disabled: () => !form.dirty() || form.saving(), onClick: () => form.reset() }, '変更を取り消す'),
    ]),
  ])}</form>`;
};
```

### 明細行・項目どうしの検証・非同期の検証

```ts
import { computed, each, html, untrack } from '@hidemikimura/vanji';
import { Button, Grid, Input, Stack, toast } from '@hidemikimura/vanji-ui';
import { createForm, FormField, type FormRow } from '@hidemikimura/vanji-ui/form';

interface Line {
  code: string;
  quantity: string;
}
interface Order {
  title: string;
  limit: string;
  lines: Line[];
}
const CODES = ['A-1', 'A-2', 'B-1'];
/** モックの API。商品コードがあるかを確かめる。 */
const exists = (code: string, signal: AbortSignal) =>
  new Promise<boolean>((resolve, reject) => {
    const timer = setTimeout(() => resolve(CODES.includes(code)), 500);
    signal.addEventListener('abort', () => (clearTimeout(timer), reject(signal.reason)));
  });

/** 行 1 つの部品。row は getter で受け取る。 */
const LineRow = (row: () => FormRow<Line>) => {
  const { field, remove, move, index } = untrack(row);
  const name = (action: string) => () => `${index() + 1} 行目を${action}`;
  return html`<fieldset style="border: 0; margin: 0; padding: 0; min-width: 0">
    <legend>${index() + 1} 行目</legend>
    ${Grid({ minColumnWidth: '9rem', gap: 3 }, [
      FormField({ field: field('code'), label: '商品コード' }, (f, value) => Input({ ...f, value })),
      FormField({ field: field('quantity'), label: '数量' }, (f, value) => Input({ ...f, value, inputmode: 'numeric' })),
      Stack({ direction: 'horizontal', gap: 1 }, [Button({ size: 'sm', label: name('上へ'), onClick: () => move(-1) }, '↑'), Button({ size: 'sm', label: name('下へ'), onClick: () => move(1) }, '↓'), Button({ size: 'sm', label: name('削除'), onClick: remove }, '削除')]),
    ])}
  </fieldset>`;
};

export default () => {
  const form = createForm<Order>({
    initial: { title: '事務用品', limit: '10', lines: [{ code: 'A-1', quantity: '2' }, { code: 'B-1', quantity: '3' }] },
    validate: (values, issue) => {
      if (!values.lines.length) issue('lines', '1 行以上入れてください');
      values.lines.forEach((line, i) => Number(line.quantity) > 0 || issue(`lines.${i}.quantity`, '1 以上の数を入力してください'));
      const total = values.lines.reduce((sum, line) => sum + (Number(line.quantity) || 0), 0);
      if (total > Number(values.limit)) issue('limit', `数量の合計（${total}）が上限を超えています`);
    },
    // 行の項目は '*' で書く。値が変わると前の確認は中止され、遅れて届いた結果は使わない
    checks: { 'lines.*.code': { run: async (code, { signal }) => ((await exists(code, signal)) ? '' : 'この商品コードはありません（A-1・A-2・B-1）') } },
    onSubmit: values => void toast.success(`${values.lines.length} 行を保存しました`),
  });
  const lines = form.list('lines');
  const count = computed(() => lines.rows().length);
  return html`<form novalidate @submit=${form.handleSubmit}>${Stack({}, [
    FormField({ field: form.field('title'), label: '件名' }, (f, value) => Input({ ...f, value })),
    FormField({ field: form.field('limit'), label: '数量の上限' }, (f, value) => Input({ ...f, value, inputmode: 'numeric' })),
    html`<div>${each(lines.rows(), row => LineRow(() => row), { key: 'key' })}</div>`,
    html`<p role="alert">${lines.error()}</p>`,
    Stack({ direction: 'horizontal', gap: 2 }, [Button({ onClick: () => lines.append({ code: '', quantity: '1' }) }, '行を追加'), Button({ type: 'submit', variant: 'primary', loading: form.saving }, () => `${count()} 行を保存`)]),
  ])}</form>`;
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
createForm<T extends object>(options: FormOptions<T>): Form<T> // フォームの状態（値・変更・検証・保存）。見た目は持たないので、部品を自由に並べられる。部品の関数の中で作る。
focusInvalid(container: Element): void // 最初の誤りの項目へフォーカスを移す。
FormSubmitError: typeof FormSubmitError // onSubmit の中で投げると、項目ごとの誤りとフォーム全体の誤りになる。
FormField<V>(props: FormFieldProps<V>, control: (field: FieldControl, value: Signal<V>) => Content): Renderable // フォームの項目を Field に結び付ける。ラベル・補足・誤りの関連付けは Field と同じ。項目から離れたことも記録する。 `FormField({ field: form.field('name'), label: '名前' }, (f, value) => Input({ ...f, value }))`
formText: FeatureText<"failed" | "checkFailed" | "changed" | "validating"> // フォームの文言（`formText.override({ failed: '…' })` で差し替える）。
```

### CheckContext

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `signal` | `AbortSignal` | **必須** 値が変わった・リセットした・画面が消えたときに中止される。fetch に渡す。 |
| `values` | `T` | **必須** 検証を始めたときの、フォーム全体の値。 |

### Form

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `values` | `ReadSignal<T>` | **必須** いまの値。 |
| `baseline` | `ReadSignal<T>` | **必須** 保存済みの値（変更の有無を比べる基準）。 |
| `field` | `<P extends FieldPath<T>>(path: P) => FormFieldState<PathValue<T, P>>` | **必須**  |
| `list` | `<P extends ListPath<T>>(path: P) => FormList<RowOf<T, P>>` | **必須**  |
| `dirty` | `ReadSignal<boolean>` | **必須** 保存していない変更があるか。 |
| `valid` | `ReadSignal<boolean>` | **必須** 同期の検証に誤りがないか（出す時期に関係ない）。 |
| `saving` | `ReadSignal<boolean>` | **必須** 保存中か（保存前の非同期の検証も含む）。 |
| `error` | `ReadSignal<string>` | **必須** フォーム全体の誤り。 |
| `submit` | `() => Promise<'invalid' \| 'failed' \| 'saved' \| 'busy' \| 'cancelled'>` | **必須** 検証して保存する。保存中に呼んでも、二重には送らない。 |
| `handleSubmit` | `(event: Event) => Promise<'invalid' \| 'failed' \| 'saved' \| 'busy' \| 'cancelled'>` | **必須** `<form novalidate |
| `save` | `() => Promise<boolean>` | **必須** 保存して、できたかを返す（離脱の確認で使う）。保存中なら、その結果を待つ。 |
| `reset` | `(values?: T) => void` | **必須** 保存済みの値（渡せば、その値）に戻し、誤りと操作の状態を消す。保存中なら取り消す。 |
| `discard` | `() => void` | **必須** 変更を捨てる（reset と同じ。離脱の確認で使う）。 |
| `rebase` | `(latest: T) => void` | **必須** 基準だけを新しい値にし、自分の変更はその上に残す（ほかの人の保存と重なったとき）。 |
| `setErrors` | `(errors: FormErrors) => void` | **必須** サーバーの誤りを出す。その項目の値を変えると消える。 |

### FormCheck

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `run` | `(value: V, context: CheckContext<T>) => Promise<string \| void> \| string \| void` | **必須** 誤りの文言を返す。問題なければ ''。通信の失敗は例外のままにする（誤りとも、正しいともしない）。 |
| `delay` | `number` | 値が変わってから始めるまでの待ち時間（既定 300ms）。 |
| `always` | `boolean` | 保存済みの値から変わっていないときも検証する（既定は、しない）。 |

### FormErrors

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `fields` | `Readonly<Record<string, string>>` |  |
| `form` | `string` |  |

### FormFieldState

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `Signal<V>` | **必須**  |
| `error` | `() => string` | **必須** 画面に出す誤り（出す時期になっていなければ ''）。Field の error に渡す。 |
| `issue` | `() => string` | **必須** 出す時期に関係なく、いまの誤り。 |
| `dirty` | `() => boolean` | **必須** 保存済みの値から変わっているか。 |
| `touched` | `() => boolean` | **必須** 一度離れたか。 |
| `validating` | `() => boolean` | **必須** 非同期の検証中か。 |
| `touch` | `() => void` | **必須** 離れたことにする（FormField を使わないとき、@focusout で呼ぶ）。 |

### FormList

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `rows` | `ReadSignal<readonly FormRow<R>[]>` | **必須** 行の並び。`each(list.rows(), row => …, { key: 'key' })` で使う。 |
| `error` | `() => string` | **必須** 配列そのものの誤り（「1 行以上」など）。 |
| `dirty` | `() => boolean` | **必須**  |
| `append` | `(row: R) => void` | **必須**  |
| `insert` | `(index: number, row: R) => void` | **必須**  |

### FormOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `initial` | `T` | **必須** 初期値（保存済みの値）。変更したかどうかは、これと比べて決める。 |
| `onSubmit` | `(values: T, context: { signal: AbortSignal }) => Promise<NoInfer<T> \| void> \| NoInfer<T> \| void` | **必須** 保存する。値をそのまま返すか何も返さなければ成功、例外なら失敗（入力は残る）。項目ごとの誤りは FormSubmitError を投げる。 サーバーが整えた値を返すと、それが新しい基準になる（値の型は initial で決まる）。 |
| `validate` | `(values: T, issue: (path: ErrorPath<T> \| '' \| readonly PropertyKey[], message: string) => void) => void` | 同期の検証。誤りを issue(場所, 文言) で知らせる。ほかの項目の値も見られる。フォーム全体の誤りは場所を '' にする。 |
| `checks` | `{ readonly [P in CheckPath<T>]?: FormCheck<T, PathValue<T, P>> }` | 非同期の検証（重複の確認など）。行の中の項目は 'lines.*.code' と書く。 |
| `showErrors` | `'submit' \| 'touched' \| 'always'` | 誤りを出す時期（既定 touched）。サーバーの誤りは、いつでも出す。 |
| `errorMessage` | `(error: unknown) => string` | FormSubmitError 以外の失敗の文言。既定は「保存できませんでした…」（例外の中身は出さない）。 |

### FormRow

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `key` | `string` | **必須**  |
| `index` | `() => number` | **必須** いまの位置（0 から）。 |
| `field` | `<P extends FieldPath<R>>(path: P) => FormFieldState<PathValue<R, P>>` | **必須** 行の中の項目。 |
| `list` | `<P extends ListPath<R>>(path: P) => FormList<RowOf<R, P>>` | **必須** 行の中の、行の配列。 |
| `remove` | `() => void` | **必須**  |
| `move` | `(offset: number) => void` | **必須** 前後へ動かす（-1 で 1 つ上）。端では何もしない。 |

### FormFieldProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `field` | `FormFieldState<V>` | 作成時 | **必須** 項目の状態（form.field('name')）。 |
| `label` | `Content` | 中身 | **必須** ラベル（<label>）。 |
| `required` | `boolean` | 作成時 | 「必須」の印を出し、中の部品に required を渡す。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |
| `hint` | `Content` | 中身 | 補足の説明。 |

### そのほかの型

```ts
type ShowErrors = 'touched' | 'submit' | 'always';
type SubmitResult = 'saved' | 'invalid' | 'failed' | 'busy' | 'cancelled';
type CheckPath<T> = DeepPath<T, '*'>;
type ErrorPath<T> = DeepPath<T, `${number}`>;
type FieldPath<T> = { [K in Key<T>]-?: NonNullable<T[K]> extends Leaf | readonly unknown[] ? K : K | `${K}.${FieldPath<NonNullable<T[K]>>}`; }[Key<T>];
type ListPath<T> = { [K in Key<T>]-?: NonNullable<T[K]> extends Leaf ? never : NonNullable<T[K]> extends readonly (infer R)[] ? R extends Leaf ? never : K : `${K}.${ListPath<NonNullable<T[K]>>}`; }[Key<T>];
type PathValue<T, P extends string> = P extends `${infer K}.${infer Rest}` ? T extends readonly (infer R)[] ? PathValue<R, Rest> : K extends keyof T ? PathValue<NonNullable<T[K]>, Rest> : never : T extends readonly (infer R)[] ? R : P extends keyof T ? T[P] : never;
```

## 状態の移り変わり

| きっかけ | 値 | 保存済みの値（baseline） | 誤り | 保存中 |
| --- | --- | --- | --- | --- |
| 入力する | 変わる | そのまま | 同期の検証はすぐ。画面に出るのは、項目を離れたあと（`showErrors`）。その項目のサーバーの誤りは消える | そのまま |
| `submit()` で検証の誤り | そのまま | そのまま | すべての項目に出る。`handleSubmit` なら最初の誤りへフォーカス | false のまま（`'invalid'`） |
| `submit()` で保存 | そのまま | そのまま | 消える | true。もう一度呼んでも送らない（`'busy'`） |
| 保存に成功 | `onSubmit` が返した値。**保存中に入力した分は、変更として残る** | 送った値か、`onSubmit` が返した値 | なし | false（`'saved'`） |
| 保存に失敗 | **そのまま残る** | そのまま | `FormSubmitError` の `fields` は項目に、`form` は `form.error()` に | false（`'failed'`） |
| `reset()`・`discard()` | 保存済みの値に戻る | そのまま | 消える | 通信を中止する（`'cancelled'`） |
| `reset(値)` | 渡した値 | 渡した値 | 消える | 同上 |
| `rebase(最新)` | 最新の値に、自分の変更を重ねたもの | 最新の値 | そのまま | そのまま |
| 部品が消える | — | — | — | 通信と非同期の検証を中止する |

`onSubmit` の中で、応答のあとに通知などを出すなら、`if (signal.aborted) return;` で、取り消されていないかを確かめてからにします。

`reset()` は、送った要求の応答を待つのをやめるだけです。**サーバーでは保存が終わっていることがあります。** 保存中に取り消せるようにするなら、そのあとで読み直します。

## 検証

- **同期**（`validate`）: すべての値を受け取り、`issue('場所', '文言')` で知らせます。項目どうしの検証も、ここに書きます。行の中は `issue('lines.0.quantity', …)`、行の配列そのものは `issue('lines', …)`、フォーム全体は `issue('', …)` です。
- **非同期**（`checks`）: 同期の誤りがない項目だけを、値が変わって 300ms 後（`delay`）に確かめます。値が変わると前の確認は中止され、遅れて届いた結果は使いません。変えていない項目は確かめません（`always` で変えられます）。
- 保存を押したときに確認が終わっていなければ、終わるのを待ってから送ります。確認の通信に失敗したら、送らずに `'failed'` になります。
- **重複の確認は、保存のときにサーバーでもう一度行います。** 画面で確かめてから保存するまでの間に、ほかの人が使うことがあるためです。

## 明細行

`form.list('lines')` の `rows()` を `each` に渡し、キーには必ず `key` を使います。値・誤り・フォーカスは、並べ替えや削除をしても、同じ行に付いて動きます。サーバーの誤り（`'lines.1.quantity'`）は、**送ったときの** 2 行目に付きます。

行の値は書き換えず、`field('quantity').value` のシグナルか、`append`・`insert`・`remove`・`move` で変えます。

## 保存の競合

ほかの人が先に保存したことが分かったら（409 など）、最新の値を読んで `form.rebase(最新)` を呼びます。自分が変えた項目は残り、変えていない項目は最新になります。同じ項目を両方が変えていれば、自分の値が残るので、保存の前に人が確かめられるようにします。行は、同じ場所の行どうしを、サーバーの id などの中身で見分けます。

## 注意

- 値は、ふつうのオブジェクト・配列・文字列・数値・真偽値・`null`・`Date`・`File` で持ちます。
- 数値の項目も、入力欄の値は文字列です。値を文字列で持って `onSubmit` で数値に直すか、getter と `onChange` を組にします。
- 既定の誤りの文言には、例外の中身を出しません（`errorMessage` で変えられます）。
- `createForm` は部品の関数の中で呼びます。サーバーから読む値があるときは、**読み込めてから**フォームの部品を作ります。

## 使い分け

**する**

- `FormField({ field: form.field('name'), label: '名前' }, (f, value) => Input({ ...f, value }))` と書き、`value` は呼ばずに渡す。
- `<form novalidate @submit=${form.handleSubmit}>` と `Button({ type: 'submit', loading: form.saving })` で保存する。
- サーバーの誤りは、`onSubmit` の中で `FormSubmitError` に変えて投げる。
- 保存後の値をサーバーが整える（空白を消す・版を増やす）なら、`onSubmit` からその値を返す。

**しない**

- `form.values()` を取り出して書き換える（変更が伝わらない）。
- 行の番号を `each` のキーにする（消したときに、入力とフォーカスがずれる）。
- 画面の検証だけに頼る（サーバーでも同じ検証をする）。
- 読み込み中の空の値で `createForm` を作り、あとから値を入れる（空の値が「保存済み」になる）。
