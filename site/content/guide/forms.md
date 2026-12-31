---
title: フォーム
order: 3
description: Field と入力部品の組み合わせ方、値・検証・送信、部品の選び方
---

フォームは、[Field](../../components/field/) で入力部品を包み、値をシグナルで持つのが基本の形です。入力部品はネイティブの `<input>`・`<select>`・`<textarea>` を中に持つふつうの要素なので、`<form>` の送信・Enter での送信・オートフィルは、ブラウザがそのまま扱います。

変更の有無・非同期の検証・サーバーの項目ごとの誤り・明細行が要るフォームには、[Form](../../components/form/)（`createForm`・`FormField`）を使います。このページで自分で書いていることを、まとめて引き受けます。

::example guide-forms/submit

## Field で結び付ける

`Field` は、ラベル・説明（`hint`）・誤り（`error`）・必須の印を出し、第 2 引数の関数に、中の部品へ渡す値を渡します。それを `...f` で広げると、次が結ばれます。

| `f` の値 | 部品の側 |
| --- | --- |
| `id` | `<label for>` の相手（Input・Select・Textarea・Combobox・DateInput など） |
| `labelledBy` | `aria-labelledby`（RadioGroup・DualListbox・ColorInput など、まとまりの部品） |
| `describedBy` | `aria-describedby`。`hint` と、出ているときの `error` |
| `invalid` | `aria-invalid` と赤い枠。`error` が空でないあいだ true |
| `required` | ネイティブの `required`（RadioGroup は `aria-required` も） |

```ts
Field({ label: 'メールアドレス', hint: 'ログインに使います', required: true, error: emailError }, f =>
  Input({ ...f, type: 'email', value: email, autocomplete: 'email' }),
);
```

`Field` を使わないときは、部品の `label`（`aria-label`）で名前を付けます。見えるラベルがある画面では、`Field` を使ってください。

## 値は双方向のシグナルで持つ

`value`・`values`・`checked` に `signal()` を渡すと、入力に合わせて部品が書き換えます（双方向）。送信のときは、シグナルを読めば値がそろっています。

```ts
const name = signal('');
Input({ value: name }); // 入力すると name が変わる
name.set('山田'); // 入力欄も変わる
```

| 渡すもの | 操作したとき | プログラムから変えたとき |
| --- | --- | --- |
| シグナル `value: name` | 部品が書き換える。コールバックも呼ばれる | 表示が変わる |
| getter `value: () => user().name`・`computed` | 部品は書き換えない。`onInput` / `onChange` で受け取って、自分で書き換える | 表示が変わる |
| 固定値 `value: '初期値'` | 最初の値。画面では変わるが、受け取るにはコールバック・`name`・`ref` が要る | 変わらない |

- **`value: name()` と書くと、固定値になります。** 入力しても `name` は変わりません。`value: name` と、呼ばずに渡します。
- getter と固定値で、コールバックも `name` も `ref` もないまま利用者が操作すると、開発中だけコンソールに `[vanji-ui]` の警告が出ます（本番のビルドには入りません）。
- getter を渡して `onChange` の中で変更を断ったときも、Select・Checkbox・RadioGroup の表示は、利用者が選んだままになります。`(event.target as HTMLSelectElement).value = current()` のように、表示も戻します（Table の選択は、部品が戻します）。

## 検証

`Field` の `error` に、`computed` で作った文言を渡します。空文字のあいだは何も出ず、文言が入ると、ラベルの下に出て、部品が `aria-invalid` になり、`aria-describedby` で読み上げられます。

```ts
const nameError = computed(() => (name().trim() ? '' : '名前を入力してください'));
```

`error` に渡したものが、そのまま出ます。**入力の途中で赤くしたくないときは、表示の条件も自分で書きます。** 上の見本では、送信を試みたかどうかを `submitted` に持ち、それまでは空文字を返しています。

```ts
const submitted = signal(false);
const show = (message: string) => (submitted() ? message : '');
const nameError = computed(() => show(name().trim() ? '' : '名前を入力してください'));
```

- 項目を離れたあとに出すなら、`onChange` などで「触れた」を覚えて、同じように条件にします。
- サーバーから返ってきた誤りは、シグナルに入れて `error` に渡します（`computed(() => serverErrors().email ?? '')` など）。
- 項目が多いフォームでは、送信の直後に [Alert](../../components/alert/) で誤りの数を上に出し、最初の誤りの項目へフォーカスを移すと、どこを直せばよいかが伝わります。
- 誤りの文言は、何をすればよいかを書きます（「メールアドレスの形で入力してください（例: taro@example.com）」）。

`Field` だけでは、非同期の検証はできません。サーバーに問い合わせる検証は、[Form](../../components/form/) の `checks` を使います（遅れて届いた古い結果を、使わないようにします）。

## 送信

送信ボタンは `Button({ type: 'submit' })` で、中はネイティブの `<button type="submit">` です。Enter での送信も、ブラウザの規則どおりに動きます（[Textarea](../../components/textarea/) の Enter は改行）。

```ts
html`<form novalidate @submit=${(e: Event) => (e.preventDefault(), save())}>
  …
  ${Button({ type: 'submit', variant: 'primary', loading: saving }, '保存')}
</form>`;
```

- **`novalidate` を付けると、ブラウザの吹き出しの誤り表示が出ません。** `Field` の `required` はネイティブの `required` になるので、付けないと、空のまま送信したときにブラウザの吹き出しが先に出ます。誤りを `Field` で出すなら `novalidate` を付けます。
- 送信中は `loading` を true にします。ボタンが押せなくなり、スピナーと「読み込み中」の読み上げが付きます。
- `Button({ type: 'reset' })` はフォームの `reset` イベントを起こします。シグナルは自動では戻らないので、`@reset` で初期値に戻します。
- **送る値はシグナルから組み立てるのが基本です。** ネイティブのフォームとして送るときは、どの入力部品にも `name` を付けられます。Combobox・DateInput・ColorInput・DualListbox・Tree は、画面の文字ではなく値を隠し入力で送ります。

## 無効・必須・誤り

| 状態 | 書き方 | 見た目と意味 |
| --- | --- | --- |
| 無効 | `disabled: true`（getter も可） | 薄く表示され、操作も送信もされない |
| 読み取り専用 | Input・Textarea の `readonly` | 選んでコピーできるが、書き換えられない |
| 必須 | `Field` の `required` | ラベルの横に「必須」。ネイティブの `required` が付く |
| 誤り | `Field` の `error`、または部品の `invalid` | 赤い枠と `aria-invalid="true"` |

フォーム全体を送信中に止めるときは、ボタンを `loading` にすれば足ります。入力欄まで止めると、フォーカスが外れて読み上げが途切れることがあります。

## 部品の選び方

| 選ぶもの | 部品 | 向いているとき |
| --- | --- | --- |
| 1 つ（少ない） | [RadioGroup](../../components/radio-group/) | 選択肢が 2〜5 個で、すべてを見せて比べたい。表示の切り替えは `appearance: 'segmented'` |
| 1 つ（多い） | [Select](../../components/select/) | 選択肢が 6 個以上で、名前が分かっている。ネイティブの `<select>` なので、スマートフォンでも OS の選択画面になる |
| 1 つ（とても多い・探したい） | [Combobox](../../components/combobox/) | 数十個以上、文字で絞り込みたい、サーバーで探す（`load`）、新しい項目を作る（`creatable`） |
| いくつか（少ない） | [Checkbox](../../components/checkbox/) を並べる | 選択肢が少なく、すべてを見せたい |
| いくつか（多い） | Combobox の `multiple` | 選んだものをチップで見せる。`maxItems`・`reorderable` |
| いくつか（並び順も大事） | [DualListbox](../../components/dual-listbox/) | 多くの候補から選び、選んだ順を並べ替えたい（表示する列の選択など） |
| 入・切 | [Switch](../../components/switch/) | すぐに効く設定。送信して効くものは Checkbox |
| 同意・1 つの真偽 | Checkbox | 「利用規約に同意する」など |
| 階層から選ぶ | [Tree](../../components/tree/) の `selection` | 組織・カテゴリーのような木構造 |
| 日付・期間・日時 | [DateInput](../../components/date-input/) | `range`・`time`・`min` / `max`。`2026/9/29` や `20260929` でも入力できる |
| 色 | [ColorInput](../../components/color-input/) | `#rrggbb`。`alpha`・`presets` |
| ファイル | [FileInput](../../components/file-input/) | ドロップ・形式と大きさの制限・`upload` で進捗 |
| 長い文 | [Textarea](../../components/textarea/) | 複数行。`autosize` |
| そのほかの 1 行 | [Input](../../components/input/) | `type` で email・tel・url・number・password など |

Select と Combobox で迷ったら、文字で探す必要があるかで決めます。探さないなら、ネイティブの Select のほうが、キーボード・スマートフォン・支援技術のどれでも安定しています。

## 関連

- [アクセシビリティ](../accessibility/): ラベルの付け方と、部品が引き受けていること
- [言語](../i18n/): 「必須」や誤りの文言（部品が出すもの）を変える
