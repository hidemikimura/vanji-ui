# Router

`createRouter` は、シングルページアプリのルーターを作ります。表示は `RouterView(router)` です。ブラウザの [Navigation API](https://developer.mozilla.org/docs/Web/API/Navigation_API) を使うので、ふつうの `<a href>` のクリック・戻る・進むが、そのままアプリの中の移動になります。リンクのための専用の部品は要りません。

ルーターはページ全体の移動を受け持つので、このページには動く見本を置いていません。

```ts
import { createRouter, RouterView } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

ルートごとに `title` を付け、ページに見出し（PageHeader）を 1 つ置きます。

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
createRouter(options: RouterOptions): Router // シングルページアプリのルーター（Navigation API）。同じオリジンへのリンク・戻る・進むは、そのままアプリの中の移動になる （ダウンロード・ページ内リンク・フォームの送信・data-router-ignore の付いた要素からの移動、base の外はブラウザに任せる）。 表示は RouterView(router)。Navigation API の無いブラウザでは、ふつうのページ遷移になる。
RouterView(router: Router, props: RouterViewProps = {}): Renderable // いまのページを表示する。遷移のたびにページのタイトルを読み上げ、フォーカスをページの見出し（なければ先頭）へ移す。
```

### NavigateOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `replace` | `boolean` | 履歴を増やさず、いまのエントリーを置き換える。 |
| `state` | `Record<string, unknown>` | 履歴に保存する値（戻る・進む・リロードで RouteContext の state に戻る）。 |
| `data` | `Record<string, unknown>` | 遷移先に 1 回だけ渡す値（RouteContext の data。履歴には残らない）。 |

### Route

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `path` | `string` | **必須** パスのパターン（'/users/:id'・'/files/*'）。base は付けない。上に書いたものが優先。 |
| `render` | `(ctx: RouteContext<D>) => Content` | **必須** ページの中身を返す（遷移のたびに呼ぶ。setQuery では呼ばない）。 |
| `name` | `string` | router.href(name, params) で使う名前。 |
| `load` | `(ctx: Omit<RouteContext, 'loaded'> & { signal: AbortSignal }) => Promise<D>` | 表示の前に読み込む。古い遷移は signal で中止される。 |
| `title` | `string \| ((ctx: RouteContext<D>) => string)` | ページのタイトル（document.title）。 |

### RouteContext

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `params` | `Params` | **必須** パスの値（'/users/:id' の id。* は params['*']）。 |
| `query` | `URLSearchParams` | **必須** URL の検索文字列。 |
| `url` | `URL` | **必須** 表示する URL。 |
| `navigationType` | `'push' \| 'replace' \| 'reload' \| 'traverse'` | push / replace / reload / traverse（戻る・進む）。最初の表示は undefined。 |
| `data` | `Record<string, unknown>` | navigate の data（1 回きり）。 |
| `state` | `Record<string, unknown>` | navigate の state（履歴に保存され、戻る・進む・リロードで戻る）。 |
| `loaded` | `D` | load が返した値。 |

### Router

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `current` | `ReadSignal<RouterState \| undefined>` | **必須** いま表示しているルート。 |
| `busy` | `ReadSignal<boolean>` | **必須** load の実行中。 |
| `navigate` | `(href: string, options?: NavigateOptions) => Promise<void>` | **必須** アプリの中で移動する（終わるまで待てる）。'/' で始まるパスで base の外のものには base を付ける。 |
| `setQuery` | `(params: Record<string, string \| number \| null \| undefined>, options?: { replace?: boolean }) => Promise<void>` | **必須** ページを作り直さず、URL の検索文字列だけを差し替える（値が null・undefined・'' なら消す）。 |
| `href` | `(name: string, params?: Record<string, string \| number>) => string` | **必須** 名前のルートの URL を作る（router.href('user', { id: 1 })）。 |
| `dispose` | `() => void` | **必須** 監視をやめる。 |

### RouterOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `routes` | `readonly AnyRoute[]` | **必須** ルートの並び。 |
| `notFound` | `(ctx: RouteContext) => Content` | どのルートにも合わないとき。 |
| `error` | `(error: unknown, ctx: RouteContext) => Content` | load が失敗したとき（render の失敗は含まない）。 |
| `notFoundTitle` | `string \| ((ctx: RouteContext) => string)` | notFound のときのページのタイトル（document.title）。既定は「ページが見つかりません」。 |
| `errorTitle` | `string \| ((error: unknown, ctx: RouteContext) => string)` | error のときのページのタイトル（document.title）。既定は「ページを読み込めませんでした」。 |
| `base` | `string` | アプリが置かれているパス（'/admin' など）。外のリンクはブラウザに任せる。 |
| `scrollContainer` | `string` | スクロールが window ではなく内側の要素で起きるときの、その要素のセレクター。履歴ごとに位置を保存・復元する。 |
| `noChunkReload` | `boolean` | 動的 import の失敗（古くなった画面）で、通常のページ遷移に切り替えて読み直す自動復旧をしない。 |
| `beforeLeave` | `(to: { url: URL; navigationType: 'push' \| 'replace' \| 'reload' \| 'traverse' }) => boolean \| Promise<boolean>` | アプリの中の移動（リンク・navigate・戻る・進む）の前に呼ぶ。false で取りやめ、true でそのまま移動する。 Promise を返すと、いったん取りやめ、true になったら同じ移動をやり直す（未保存の確認。`@hidemikimura/vanji-ui/guard` の guard.beforeLeave を渡せる）。 setQuery・ページ内リンク・base の外への移動・再読み込みでは呼ばない。ブラウザが取り消しを許さない「戻る」では、呼んでも止められない。 |
| `onChange` | `(ctx: RouteContext & { route?: AnyRoute; queryOnly: boolean }) => void` | ページが表示されたとき。queryOnly は setQuery による変化。 |

### RouterState

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `ctx` | `RouteContext` | **必須**  |
| `view` | `() => Content` | **必須** 表示するもの（ページ・見つからない・エラー）。 |
| `route` | `AnyRoute` |  |
| `error` | `unknown` |  |

### RouterViewProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type NavigationType = 'push' | 'replace' | 'reload' | 'traverse';
type Params = Record<string, string>;
```

## ルートの定義

| 項目 | 内容 |
| --- | --- |
| `path` | パスのパターン。`:名前` はその区切りの値（`params.名前`）、最後の `*` は残り全部（`params['*']`）。末尾の `/` はあってもなくてもよい。大文字と小文字は区別する。上に書いたものが優先 |
| `name` | `router.href(name, params)` で URL を作るときの名前 |
| `load(ctx)` | ページを表示する**前**に読み込む。終わるまで画面は切り替わらない。返した値が `ctx.loaded` に入る |
| `render(ctx)` | ページの中身を返す。遷移のたびに呼ばれ、ページは作り直される |
| `title` | `document.title`（文字列、または `ctx` を受け取る関数）。`load` のあとに決める |

`ctx` には、`params`・`query`（`URLSearchParams`）・`url`・`navigationType`（`push`・`replace`・`reload`・`traverse`。最初の表示は `undefined`）・`data`・`state`・`loaded` があります。`load` には、さらに `signal`（別の遷移に置き換わると中止される。`fetch` に渡す）が渡ります。

- どのルートにも合わないときは `notFound(ctx)` を、`load` が失敗したときは `error(error, ctx)` を表示します。指定しないときは、何も表示しません。
- そのときのページのタイトルは `notFoundTitle`・`errorTitle`（文字列、または関数）で決めます。既定は「ページが見つかりません」「ページを読み込めませんでした」です（[言語の切り替え](https://hidemikimura.github.io/vanji-ui/guide/i18n/)に従います）。
- `render` に渡る `ctx` は、そのページを作ったときの値です。`setQuery` で変わる検索文字列は、`router.current()` から読みます（下の「検索文字列だけを差し替える」）。

## 読み込み（load）

`load` の間は `router.busy()` が `true` になり、`RouterView` は画面の上端に細い進み具合の帯を出します（前のページは、そのまま見えています）。新しい遷移が始まると、古い `load` の `signal` が中止され、古い結果は捨てられます。

ページの部品を動的 `import()` で読み込む（コード分割）ときも、`load` の中で行います。

```ts
{
  path: '/reports/:month',
  title: '月次レポート',
  load: async ({ params, signal }) => {
    // 画面のコードと、データの取得を並行して待つ
    const [page, report] = await Promise.all([
      import('./pages/report-page'),
      fetch(`/api/reports/${params.month}`, { signal }).then(r => r.json()),
    ]);
    return { page, report };
  },
  render: ({ loaded }) => loaded.page.ReportPage({ report: loaded.report }),
}
```

**デプロイで古くなった画面の自動復旧**: ビルドのたびにファイル名が変わるバンドラー（Vite など）では、デプロイのあとに古い画面を開いたままだと、動的 `import()` が失敗します。`load` がこの失敗で終わると、ルーターは**同じ URL をふつうのページ遷移で読み直し**て、新しい画面にします。同じ URL では 1 回だけで、読み直しても失敗するときは `error` を表示します。止めるときは `noChunkReload: true` を渡します。

## 移動と値の受け渡し

```ts
await router.navigate('/users/1', { data: { flash: '保存しました' }, state: { tab: 'orders' } });
router.navigate(router.href('user', { id: 2 }), { replace: true });
```

| 渡し方 | 中身 | 戻る・進む・リロード |
| --- | --- | --- |
| `data` | 遷移先に **1 回だけ**渡る値（履歴には残らない） | 渡らない（`undefined`） |
| `state` | 履歴に**保存**される値（structured clone できるもの） | 戻る |

- 同じオリジンの `<a href>` は、そのままアプリの中の移動になります。`navigate` は、保存のあとの移動など、コードから移るときに使います。終わるまで待てる Promise を返します。
- ブラウザに任せるもの: リロード（本当に読み直す）、ページ内リンク（`#` だけの変化）、ダウンロード（`download`）、フォームの POST 送信、別のオリジン、新しいタブで開くクリック、`base` の外。リンク（またはその外側の要素）に `data-router-ignore` を付けると、それもブラウザに任せます（ファイルや、アプリの外の画面へのリンク）。
- `router.current()` で、いま表示しているルート・`ctx`・`error` を読めます（シグナルなので、テンプレートの穴の中ではリアクティブ）。表示が変わるたびに `onChange` も呼ばれます。

## 移動の前に確認する（beforeLeave）

`beforeLeave` は、ほかのページへ移る前に呼ばれます。`false`（または `false` になる Promise）を返すと、移動を取りやめます。保存していない変更の確認には、[Leave Guard](./guard.md) の `guard.beforeLeave` をそのまま渡します。

```ts
const guard = createLeaveGuard();
createRouter({ routes, beforeLeave: guard.beforeLeave });
```

- 呼ばれるのは、`base` の中のページの移動・`navigate()`・戻る・進むです。`setQuery`・ハッシュだけの変更・再読み込み・ほかのサイトへの移動では呼ばれません（再読み込みとほかのサイトへの移動は、`beforeunload` の仕事です）。
- 確認を待つとき、`await router.navigate()` は、移動が終わる前（いったん取りやめた時点）に進みます。移動したあとの処理は、`onChange` か、移動した先の画面に書きます。
- 答えを待つ間、URL も画面も元のままです。待っている間に別の移動が起きると、前の移動は取りやめになります。
- **ブラウザが取り消しを許さない「戻る」「進む」があります**（利用者の操作がないまま続けて戻るときなど）。そのときは呼ばれずに移動します。

## 検索文字列だけを差し替える（setQuery）

```ts
router.setQuery({ page: 2, q: '山田' });     // 今の検索文字列に足す・上書きする（履歴に積む）
router.setQuery({ q: null });                // null・undefined・'' はそのキーを消す
router.setQuery({ q: text }, { replace: true }); // 入力のたびに呼ぶときは、履歴を増やさない

// ページの側では、router.current() から読む（ページは作り直されない）
const page = computed(() => Number(router.current()?.ctx.query.get('page') ?? 1));
```

**ページは作り直されません**（`render` は呼ばれず、入力中の内容も残ります）。フォーカス・スクロールも動かしません。一覧の描き直しは、ページの側で `router.current()` の値に合わせて行います。`onChange` には `queryOnly: true` が渡ります。

## base・スクロール

- **`base`**: アプリが `/admin` の下にあるときは `base: '/admin'` を渡します。ルートの `path` には `base` を付けません（`'/users/:id'`）。`router.href()` は `base` を付けた URL を返します。`navigate()` は、`/` で始まるパスをアプリの中のパスとみなし、`base` を付けます（`router.navigate('/users/1')` は `/admin/users/1` へ）。すでに `base` の下にあるパス（`router.href()` の結果など）には付けません。完全な URL や `users/1` のような相対パスは、そのまま使います。
- **スクロール**: 新しい遷移は先頭へ、戻る・進むは前の位置へ戻ります（ページの中身が入ったあと）。リロード・別のサイトから戻ってきたときも、前の位置へ戻します。
- **`scrollContainer`**: スクロールが window ではなく内側の要素で起きるレイアウトでは、その要素のセレクター（`'#main'` など）を渡します。位置は履歴のエントリーごとに保存されます。[App Shell](./app-shell.md) は本文が window でスクロールするので、要りません。

## アクセシビリティ

- 遷移のたびに、`RouterView` はページのタイトル（`document.title`）を読み上げ（`role="status"`）、フォーカスを**ページの見出し**（`h1`、または [Page Header](./page-header.md) のレベル 1 の見出し）へ移します。見出しがなければ、ページの先頭へ移します。シングルページアプリでは、ブラウザがページの切り替わりを知らせないためです。**ルートごとに `title` を付け、ページに見出しを 1 つ置いてください。**
- 最初の表示と `setQuery` では、フォーカスも読み上げも動かしません。
- `load` の間は、ページの領域に `aria-busy` が付きます（進み具合の帯には、読み上げ用の「読み込み中」の文字があります）。

## 注意

- **1 つのドキュメントに、ルーターは 1 つ**にします。いらなくなったら `router.dispose()` で監視をやめます。
- Navigation API のないブラウザでは、今の URL のページを表示するだけで、リンクはふつうのページ遷移になります（`navigate`・`setQuery` も、ふつうのページ遷移になり、`data`・`state` は渡りません）。
- 直接 URL を開く・リロードのために、**サーバーは、どのパスにも同じ HTML を返す**必要があります（一般的なシングルページアプリと同じです）。
- ルートの入れ子と、リダイレクトの専用の指定は、ありません。リダイレクトは `load` の中で `router.navigate(…, { replace: true })` を呼びます（新しい遷移が始まり、元の遷移は中止されます。元のページは描かれません）。`render` の中で呼んでも移りますが、元のページを一度作ってから切り替えます。
- アプリの中で離れる前の確認は `beforeLeave` で、再読み込みやタブを閉じるときの確認は `beforeunload` で行います。[Leave Guard](./guard.md) は両方を扱います。

## 公開クラス

- `vj-router-view`: `RouterView` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 1 つの HTML で画面を切り替える管理画面（シングルページアプリ）に使う。移動はふつうの `<a href>` で書く。
- ルートごとに `title` を付け、ページに見出し（[Page Header](./page-header.md)）を 1 つ置く（読み上げとフォーカスの移動先になる）。
- 画面に要るデータは `load` で読み、`signal` を `fetch` に渡す（古い遷移の読み込みを止める）。
- 一覧の絞り込み・ページ番号は `setQuery` で URL に残す（ページは作り直されない）。

**しない**

- 1 つのドキュメントに、ルーターを 2 つ作る。
- リンクの代わりに、ボタンの `onClick` で `navigate` を呼ぶ（新しいタブで開けなくなる）。保存のあとの移動など、コードから移るときだけ使う。
- 名前の付いたルートの URL を、文字列をつないで作る（パスを変えたときに壊れる）。`router.href('user', { id: 1 })` を使う。
