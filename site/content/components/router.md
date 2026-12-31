---
title: Router
category: 枠組み
order: 8
description: シングルページアプリのルーター（Navigation API）
---

`createRouter` は、シングルページアプリのルーターを作ります。表示は `RouterView(router)` です。ブラウザの [Navigation API](https://developer.mozilla.org/docs/Web/API/Navigation_API) を使うので、ふつうの `<a href>` のクリック・戻る・進むが、そのままアプリの中の移動になります。リンクのための専用の部品は要りません。

ルーターはページ全体の移動を受け持つので、このページには動く見本を置いていません。

## 使い方

```ts
import { html, mount } from '@hidemikimura/vanji';
import { AppShell, createRouter, RouterView, SidebarNav } from '@hidemikimura/vanji-ui';
import { HomePage, NotFoundPage, UserPage } from './pages';

const router = createRouter({
  routes: [
    { path: '/', title: 'ホーム', render: () => HomePage() },
    {
      path: '/users/:id',
      name: 'user',
      title: ({ loaded }) => `${loaded.name} さん`,
      load: ({ params, signal }) => fetch(`/api/users/${params.id}`, { signal }).then(r => r.json()),
      render: ({ loaded, data }) => UserPage({ user: loaded, flash: data?.flash }),
    },
  ],
  notFound: () => NotFoundPage(),
  error: () => html`<h1>読み込めませんでした</h1>`,
});

const App = () =>
  AppShell(
    {
      header: html`<strong>管理画面</strong>`,
      sidebar: ({ compact }) =>
        SidebarNav({
          compact,
          current: () => router.current()?.ctx.url.pathname,
          items: [{ label: 'ホーム', href: '/' }, { label: '山田さん', href: router.href('user', { id: 1 }) }],
        }),
    },
    RouterView(router),
  );
mount(App, document.getElementById('app')!);
```

`RouterView` は、ほかの部品と違い、第 1 引数にルーターを受け取ります（`RouterView(router, { class })`）。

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
- そのときのページのタイトルは `notFoundTitle`・`errorTitle`（文字列、または関数）で決めます。既定は「ページが見つかりません」「ページを読み込めませんでした」です（[言語の切り替え](../../guide/i18n/)に従います）。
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

`beforeLeave` は、ほかのページへ移る前に呼ばれます。`false`（または `false` になる Promise）を返すと、移動を取りやめます。保存していない変更の確認には、[Leave Guard](../guard/) の `guard.beforeLeave` をそのまま渡します。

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
- **`scrollContainer`**: スクロールが window ではなく内側の要素で起きるレイアウトでは、その要素のセレクター（`'#main'` など）を渡します。位置は履歴のエントリーごとに保存されます。[App Shell](../app-shell/) は本文が window でスクロールするので、要りません。

## アクセシビリティ

- 遷移のたびに、`RouterView` はページのタイトル（`document.title`）を読み上げ（`role="status"`）、フォーカスを**ページの見出し**（`h1`、または [Page Header](../page-header/) のレベル 1 の見出し）へ移します。見出しがなければ、ページの先頭へ移します。シングルページアプリでは、ブラウザがページの切り替わりを知らせないためです。**ルートごとに `title` を付け、ページに見出しを 1 つ置いてください。**
- 最初の表示と `setQuery` では、フォーカスも読み上げも動かしません。
- `load` の間は、ページの領域に `aria-busy` が付きます（進み具合の帯には、読み上げ用の「読み込み中」の文字があります）。

## 注意

- **1 つのドキュメントに、ルーターは 1 つ**にします。いらなくなったら `router.dispose()` で監視をやめます。
- Navigation API のないブラウザでは、今の URL のページを表示するだけで、リンクはふつうのページ遷移になります（`navigate`・`setQuery` も、ふつうのページ遷移になり、`data`・`state` は渡りません）。
- 直接 URL を開く・リロードのために、**サーバーは、どのパスにも同じ HTML を返す**必要があります（一般的なシングルページアプリと同じです）。
- ルートの入れ子と、リダイレクトの専用の指定は、ありません。リダイレクトは `load` の中で `router.navigate(…, { replace: true })` を呼びます（新しい遷移が始まり、元の遷移は中止されます。元のページは描かれません）。`render` の中で呼んでも移りますが、元のページを一度作ってから切り替えます。
- アプリの中で離れる前の確認は `beforeLeave` で、再読み込みやタブを閉じるときの確認は `beforeunload` で行います。[Leave Guard](../guard/) は両方を扱います。

## Do / Don't

::dos router

## API

### createRouter のオプション

::api RouterOptions

### ルート（Route）

::api Route

### RouteContext

::api RouteContext

### navigate のオプション

::api NavigateOptions

### Router（createRouter の戻り値）

::api Router
