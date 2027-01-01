# Field

`Field` は、入力部品にラベル（`label`）・補足の説明（`hint`）・誤りの文言（`error`）を付けます。第 2 引数は関数で、Field が作った id などを受け取ります。それを部品の props に広げると、ラベル・補足・誤りが部品に結び付きます。

```ts
Field({ label: '氏名', hint: '戸籍上の表記', error: nameError }, f => Input({ ...f, value: name }))
```

`f` の中身は次のとおりです。どの入力部品も、同じ名前の props を受け取ります。

| 名前 | 中身 |
| --- | --- |
| `id` | ラベル（`<label for>`）が指す id |
| `labelledBy` | ラベルの id。RadioGroup のように `<label for>` で結べない部品は、`aria-labelledby` に使う |
| `describedBy` | 補足と誤りの文言のうち、出ているものの id（`aria-describedby`） |
| `invalid` | 誤りの文言があるか（部品が誤りの見た目と `aria-invalid` になる） |
| `required` | Field の `required` |

```ts
import { Field } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`label` が、中の部品の名前になります。「必須」の印は名前に含まれません（`getByRole('textbox', { name: '名前', exact: true })` で選べる）。

## よくある誤り

### 中の部品を、関数ではなくそのまま渡す

第 2 引数は関数です。受け取った `f` を `...f` で広げないと、ラベル・誤り・必須が結び付きません。

誤り（型エラーになる）:

```ts
const name = signal('');
Field({ label: '名前' }, Input({ value: name }));
```

誤り（型は通るが、動きが違う）:

```ts
const name = signal('');
Field({ label: '名前' }, () => Input({ value: name }));
```

正しい:

```ts
const name = signal('');
Field({ label: '名前' }, f => Input({ ...f, value: name }));
```

### 誤りを、呼んでから渡す

`error: nameError()` は、作ったときの文言のまま変わりません。

誤り（型は通るが、動きが違う）:

```ts
const name = signal('');
const nameError = computed(() => (name() ? '' : '名前を入力してください'));
Field({ label: '名前', error: nameError() }, f => Input({ ...f, value: name }));
```

正しい:

```ts
const name = signal('');
const nameError = computed(() => (name() ? '' : '名前を入力してください'));
Field({ label: '名前', error: nameError }, f => Input({ ...f, value: name }));
```

## 例

### ラベルと補足（label・hint）

```ts
import { signal } from '@hidemikimura/vanji';
import { Field, Input, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const name = signal('');
  const email = signal('');
  return Stack({ gap: 4 }, [
    Field({ label: '氏名' }, f => Input({ ...f, value: name, autocomplete: 'name' })),
    Field({ label: 'メールアドレス', hint: '請求書の送り先になります' }, f => Input({ ...f, type: 'email', value: email, autocomplete: 'email' })),
  ]);
};
```

### 必須と誤りの文言（required・error）

```ts
import { computed, html, signal } from '@hidemikimura/vanji';
import { Button, Field, Input, Stack, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const code = signal('');
  const submitted = signal(false);
  const problem = computed(() => {
    const value = code().trim();
    if (!value) return '社員番号を入力してください';
    if (!/^\d{6}$/.test(value)) return '社員番号は 6 桁の数字で入力してください';
    return '';
  });
  // 送信を試みるまでは、誤りを出さない（入力の途中で責めない）
  const error = () => (submitted() ? problem() : '');
  const submit = (event: Event) => {
    event.preventDefault();
    submitted.set(true);
    if (!problem()) toast.success(`社員番号 ${code()} を登録しました`);
  };
  return html`<form novalidate @submit=${submit}>
    ${Stack({ gap: 4 }, [
      Field({ label: '社員番号', hint: '6 桁の数字', required: true, error }, f => Input({ ...f, value: code, inputmode: 'numeric', maxlength: 6 })),
      html`<div>${Button({ type: 'submit', variant: 'primary' }, '登録')}</div>`,
    ])}
  </form>`;
};
```

### サーバーが返した誤りを出す

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Button, Field, Input, Stack, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const email = signal('sato@example.com');
  const serverError = signal('');
  const saving = signal(false);
  const save = () => {
    saving.set(true);
    // サーバーへの問い合わせの代わり
    setTimeout(() => {
      saving.set(false);
      if (email().trim() === 'sato@example.com') serverError.set('このメールアドレスは、ほかのアカウントで使われています');
      else toast.success('保存しました');
    }, 600);
  };
  return Stack({ gap: 4 }, [
    Field({ label: 'メールアドレス', hint: '「保存」を押すと、使われているアドレスとして断られます', error: serverError }, f =>
      // 入力し直したら、サーバーの誤りを消す
      Input({ ...f, type: 'email', value: email, onInput: () => serverError.set('') }),
    ),
    html`<div>${Button({ variant: 'primary', loading: saving, onClick: save }, '保存')}</div>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Field(props: FieldProps, control: (field: FieldControl) => Content): Renderable // ラベル・説明・誤りの文言を、中の部品に結び付ける。 `Field({ label: '名前', error: nameError }, f => Input({ ...f, value: name }))`
```

### FieldControl

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `id` | `string` | **必須**  |
| `labelledBy` | `string` | **必須**  |
| `describedBy` | `() => string \| undefined` | **必須**  |
| `invalid` | `() => boolean` | **必須**  |
| `required` | `boolean` | **必須**  |

### FieldProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `label` | `Content` | 中身 | **必須** ラベル（<label>）。 |
| `hint` | `Content` | 中身 | 補足の説明。 |
| `error` | `MaybeReactive<string \| undefined>` | 追従 | 誤りの文言。空文字なら出さない。computed を渡すと入力に合わせて変わる。 |
| `required` | `boolean` | 作成時 | 「必須」の印を出し、中の部品に required を渡す。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

## 検証

Field は値を検証しません。誤りの文言はアプリで作り、`error` に渡します。空文字（または `undefined`）なら出ません。

- `computed` や getter を渡すと、入力に合わせて文言が変わります。入力の途中で誤りを出すと煩わしいので、上の例のように、送信を試みるまでは空にしておくのが一般的です。
- サーバーが返した誤りは、シグナルに入れて渡します。入力し直したら（`onInput`）空に戻します。
- 送信のときの流れは [フォーム](https://hidemikimura.github.io/vanji-ui/guide/forms/) を参照してください。

## 注意

- `required` は、ラベルの横の「必須」の印と、部品の `required`（`aria-required`）を付けます。ブラウザの検証の吹き出しを出さないときは、`<form novalidate>` にします。
- `required` は固定値です。状況で切り替えるときは、部品の `required` にシグナルを渡します。
- ラベルのクリックで部品にフォーカスが移るのは、`<label for>` で結べる部品（Input・Textarea・Select・Combobox・Date Input・Color Input）です。RadioGroup・Dual Listbox・Code Editor などには、`aria-labelledby` で名前だけが付きます。Checkbox・Switch は、ラベルのクリックで切り替わります。
- 誤りの文言は、部品の説明（`aria-describedby`）として読み上げられます。

## 公開クラス

- `vj-field`: `Field` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 入力部品を `Field` で包み、`label`（名前）・`hint`（補足）・`error`（誤り）を付ける。部品には `f => Input({ ...f, value })` のように、受け取った値を広げて渡す。
- 誤りの文言は `computed` で作って `error` に渡す。出すのは、送信を試みた後やフォーカスが外れた後にする。
- サーバーが返した誤りはシグナルに入れて `error` に渡し、入力し直したら消す。
- 必須の項目には `required` を付ける（「必須」の印と、部品の `required` が付く）。

**しない**

- ラベルを `placeholder` だけで済ませる（入力すると消える）。
- 1 つの `Field` に、別々の値の部品を何個も入れて、まとめて 1 つのラベルにする（ラベルは 1 つの部品しか指せない）。
- `f` を広げずに部品を置く（ラベル・補足・誤りが、部品に結び付かない）。
