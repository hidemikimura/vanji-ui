# vanji-ui — AI 向けの仕様

管理画面向けの UI 部品（vanji ＋ コンパイル済みの CSS）です。このファイルは、**インストールした版の実装から作られています**（版は、隣の `package.json`）。ここと `llms/<部品>.md` に無い props・部品・バリアントは、存在しません。

## 読む順番

1. `node_modules/@hidemikimura/vanji/llms.txt` … `html`・`signal`・`each`・`when` の規則。このファイルでは繰り返しません。
2. このファイル … すべての部品に共通の決まり。
3. `node_modules/@hidemikimura/vanji-ui/llms/<部品>.md` … **使う部品の分を、書く前に読みます。** props・型・よくある誤り・例があります。
4. 一覧・検索・編集のある画面を作るとき … `node_modules/@hidemikimura/vanji-ui/skills/vanji-ui/references/admin/`（動く見本のソース）。条件ビルダー・列の設定・全件の選択・明細行・離脱の確認・権限が要るときは `references/recruiting/`。
5. テストを書くとき … `node_modules/@hidemikimura/vanji-ui/skills/vanji-ui/references/testing.md`。

## 準備

```sh
npm install @hidemikimura/vanji-ui @hidemikimura/vanji
npm install -D vite
```

`vite.config.ts` に vanji のプラグインが要ります（自分のテンプレートのため）。Tailwind は要りません。

```ts right
import '@hidemikimura/vanji-ui/style.css'; // 1 回だけ。無いと、見た目が付かない
import { html, mount, signal } from '@hidemikimura/vanji';
import { Button, Field, Input } from '@hidemikimura/vanji-ui';

const App = () => {
  const name = signal('');
  return html`<main>
    ${Field({ label: '名前' }, f => Input({ ...f, value: name }))}
    ${Button({ variant: 'primary', onClick: () => console.log(name()) }, '保存')}
  </main>`;
};
mount(App, document.getElementById('app')!);
```

- 部品は、DOM を返す関数です。`部品(props, 中身)` の形で、テンプレートの穴の中で 1 回だけ呼びます。JSX・カスタム要素・`children` はありません。
- 部品は `@hidemikimura/vanji-ui`、アイコンは `@hidemikimura/vanji-ui/icons`、CodeEditor は `@hidemikimura/vanji-ui/code-editor` から読み込みます。業務機能（下の表）も、機能ごとに別の入口です。**本体（`@hidemikimura/vanji-ui`）からは読み込めません。**
- `style.css` に入っているのは、部品が使うクラスだけです。**画面のレイアウトに Tailwind のクラスを書いても効きません。** `Stack`・`Grid` と、`--vj-*` の変数を使った自分の CSS で書きます。

## 値の渡し方

`MaybeReactive<T>` の props には、固定値・getter・シグナルのどれでも渡せます。結果は次のように違います。

| 渡すもの | 利用者が操作したとき | プログラムから変えたとき |
| --- | --- | --- |
| シグナル `value: name` | 部品がシグナルを書き換える。コールバックも呼ばれる | 表示が変わる |
| getter `value: () => form().name`、`computed` | 部品は書き換えない。コールバックで受け取り、自分で書き換える | 表示が変わる |
| 固定値 `value: name()`、`value: ''` | 最初の値。受け取るには、コールバックか `name`（フォームの送信）が要る | **変わらない** |

- **`value: name()` と書くと、固定値になります。** `name` は更新されず、保存すると古い値が送られます。`value: name` と、呼ばずに渡します。
- 1 つのオブジェクトにまとめた状態は、getter とコールバックを組にします。
- コールバックは、シグナルを渡したときも呼ばれます。シグナルを渡したなら、コールバックで同じ値を書く必要はありません。
- プログラムから変えたときは、コールバックは呼ばれません。
- getter で変更を断る（コールバックで書き換えない）ときは、Select・Checkbox・Switch・RadioGroup の表示を、`event.target` で元に戻します。Table の選択は、部品が戻します。
- 保存されない渡し方のまま利用者が操作すると、開発中だけ、コンソールに `[vanji-ui]` の警告が出ます。意図した読み取り専用には `readonly` か `disabled` を使います。

```ts right
const form = signal({ name: '', role: 'member' });
Input({ value: () => form().name, onInput: name => form.update(f => ({ ...f, name })) });
```

`llms/<部品>.md` の表の「読む時」は、次の意味です。

| 読む時 | 意味 |
| --- | --- |
| 双方向 | シグナルを渡すと、操作で書き換わる。getter なら表示だけが追従する |
| 追従 | シグナル・getter を渡すと、変わるたびに表示が変わる。部品は書き換えない |
| 中身 | 文字・ノード・配列。変わる部分は `() => …` で渡す |
| 作成時 | 作るときに 1 回だけ読む。あとから変えられない（変えるなら、部品ごと作り直す） |
| コールバック・関数 | 部品が呼ぶ |

## 一覧の行

`each` は、同じキーの行を残したまま、行の値だけを差し替えます。部品の関数は 1 回しか動かないので、**行の値をそのまま渡すと、差し替えたあとも古い表示が残ります。** getter で渡すか、行を `each` の中に直接書きます。

```ts right name=each-getter
const rows = signal([{ id: 1, name: '山田' }]);
const Row = (row: () => { id: number; name: string }) => html`<li>${row().name}</li>`;
const List = () => html`<ul>${each(rows(), row => Row(() => row), { key: 'id' })}</ul>`;
```

```ts right name=each-inline
const rows = signal([{ id: 1, name: '山田' }]);
const List = () => html`<ul>${each(rows(), row => html`<li>${row.name}</li>`, { key: 'id' })}</ul>`;
```

```ts wrong code=each-row-snapshot name=each-stale
const rows = signal([{ id: 1, name: '山田' }]);
const Row = (row: { id: number; name: string }) => html`<li>${row.name}</li>`;
const List = () => html`<ul>${each(rows(), row => Row(row), { key: 'id' })}</ul>`; // 名前を変えても、画面は変わらない
```

`form.list('lines').rows()` の行（`FormRow`）は、値ではなく**行の取っ手**です。並べ替えても値を変えても、同じ行なら同じオブジェクトなので古くなりません。値は `row.field('code').value()` で読みます。書き方は、ほかの行と同じ `row => LineRow(() => row)` にそろえます（部品の先頭で `untrack(row)` として取り出せます）。

## コールバック

- 入力部品の第 1 引数は、**イベントではなく値**です（`onInput: value => …`）。Input・Textarea・Select・Checkbox・Switch・RadioGroup は、第 2 引数がイベントです。
- `onInput` は入力のたび、`onChange` は確定したとき（フォーカスが外れたときなど）です。**React の `onChange` に当たるのは `onInput` です。** 選ぶ部品（Select・Checkbox・Tabs など）は `onChange` だけです。
- `Button` の `onClick` は、イベントを受け取ります。

## 名前の付け方（アクセシビリティ）

- 入力部品は、`Field({ label }, f => Input({ ...f, … }))` で包みます。包めないときは `label`（aria-label）を渡します。Checkbox・Switch は、第 2 引数の文字が名前になります。
- `iconOnly` のボタンには `label`、Dialog・Drawer・Popover には `heading`（なければ `label`）、Table には `label` を渡します。
- 「必須」の印は、名前に含まれません。

## 止める・待たせる

| したいこと | 使うもの | 注意 |
| --- | --- | --- |
| ボタンの処理中 | `Button({ loading })` | 押せなくなる。フォーカスは残る |
| 表が読み込み中と伝える | `Table({ loading })` | **見た目と読み上げだけ。操作は止まらない** |
| 表の操作を止める | `Table({ disabled })` | 選択・並べ替え・`onRowClick` が止まる。セルに置いたボタンは止まらない |
| ページ送りを止める | `Pagination({ disabled })` | |
| 二重送信を防ぐ | 処理の先頭の `if (saving()) return;` | 画面の抑止だけに頼らない |

## 業務機能（自分で書く前に、これを使う）

| したいこと | 入口 | 使うもの |
| --- | --- | --- |
| 変更の有無・検証・非同期の検証・サーバーの項目ごとの誤り・明細行・保存の競合 | `@hidemikimura/vanji-ui/form` | `createForm`・`FormField` |
| AND / OR の検索条件・保存・URL への変換 | `…/filter` | `createFilter`・`FilterBuilder` |
| 列の表示・順序・幅・固定、ページをまたぐ選択、全件の選択 | `…/data-table` | `createColumns`・`createSelection`・`createTableQuery`（表は本体の `Table`） |
| 保存していない変更の確認 | `…/guard` | `createLeaveGuard`・`LeaveDialog` |
| 権限に応じた表示と、できない理由 | `…/access` | `createAccess`・`AccessButton`・`AccessGate` |
| 入力の下書きの自動保存と復元（正式な保存とは別） | `…/draft` | `createDraft`・`DraftBar`・`browserDrafts` |
| タイムゾーンのある日時（面接・会議の予定など）の入力・変換・表示 | `…/datetime` | `toInstant`・`formatInstant`・`TimeZoneSelect` |

- 状態を作る関数（`create…`）は、**部品の関数の中で 1 回だけ**呼びます。穴の中や、イベントの中では呼びません。部品が消えると、通信や登録も片付きます。
- 検索・一括操作・権限は、**画面の値を信用せず、サーバーが決め直します。** 各ページの「サーバーの責任」を実装するか、無ければ報告に書きます。
- 文言は `formText`・`filterText`・`tableText`・`guardText`・`accessText`・`draftText`・`zoneErrorText` の `.override({ … })` で変えます。`setLocale(en)` にも追従します。
- 2〜3 項目の検索や、1〜2 項目のフォームには使いません。Select・Input・Field とシグナルで足ります。

## React・jimble-ui から推測しやすい誤り

| 誤り | 正しい書き方 |
| --- | --- |
| `Input({ value: name(), onChange: e => set(e.target.value) })` | `Input({ value: name })` |
| `Button({ children: '保存' })` | `Button({}, '保存')` |
| `className` | `class` |
| 状態が変われば部品の関数がもう一度動く、と考える | 1 回だけ動く。変わる値はシグナル・getter で渡す |
| `rows().map(row => Row(row))` を穴に書く | `each(rows(), row => Row(() => row), { key: 'id' })`。`Row` は getter を受け取り、`${row().name}` と読む（「一覧の行」） |
| `<jimble-button variant="primary">`・スロット・`jimble-change` | `Button({ variant: 'primary' }, …)`・props・`onChange` |
| `variant: 'error'`・`'default'`・`'outline'` | `'danger'`・`'neutral'`（Badge）・`'secondary'`（Button） |
| `size: 'small'` | `size: 'sm'` |
| `toast.error(…)` | `toast.danger(…)` |

## 見た目を変える

- 全体: `:root` に `--vj-color-primary-600` などのトークンを書きます。画面の CSS でも、色は `var(--vj-color-text-muted)`、余白は `calc(var(--vj-spacing) * 4)` のように、トークンを使います。
- 部品ごと: `llms/<部品>.md` の「CSS 変数」。画面幅で変えるときは、`@media` の中で同じ変数を上書きします。
- **セレクタに使ってよいのは、`llms/<部品>.md` の「公開クラス」だけです。** 部品のいちばん外側に付く `vj-card` などで、変数の範囲を絞る（`.orders .vj-card { --vj-card-padding: 0; }`）・外側の余白や配置を決める・テストで部品を探すのに使います。
- 中の要素・タグ名・`role`・並び順と、「公開クラス」に無いクラス（`vj-menu` などの内側のクラス、Tailwind のクラス）には頼りません。`.vj-app-shell > main` や `.vj-page-header [role="heading"]` は書かず、`--vj-app-shell-main-bg`・`--vj-page-header-heading-size` などの変数を使います。
- 濃い色の領域: 囲む要素に `data-vj-scheme="dark"` を付け、背景は自分で塗ります。中の Field・Input の文字・枠・フォーカスが、濃い背景用に変わります。ラベルの色を 1 つずつ直しません。
- ライト・ダークは `data-vj-scheme` で切り替えます。`style` 属性やクラスの `color-scheme` は、Vite の既定の本番ビルドでは部品の色に効きません。
- 全体のダークは `<html data-vj-scheme="dark">`、余白の段階は `data-vj-density`、部分的なテーマは `data-vj-theme` です。

## 通信のある画面

- **最後に始めた通信の結果だけを使います。** 始めるたびに前の通信を `AbortController` で中止し、応答のあとでも `signal.aborted` を確かめます。
- 検索・並べ替え・ページは 1 つのシグナルにまとめ、条件を変えたらページを 1 に戻し、選択を消します。
- 編集中の値は、一覧とは別のシグナルに持ちます。保存に失敗しても消しません。
- テナントを切り替えたら、行・選択・条件・詳細・入力を同時に消します。これは画面の片付けで、**テナントの分離と認可は、サーバーが要求ごとに行います。**

`skills/vanji-ui/references/admin/members-store.ts` に、すべてを自分で書いた例があります。業務機能と vanji の `resource` を使うと、大部分を引き受けます（`references/recruiting/`）。

## 入力部品に共通の props

{{control-props}}

## 部品の一覧

{{components}}

## そのほかの公開しているもの

{{others}}
