# App Shell

`AppShell` は、管理画面の枠組みです。広い画面（48rem 以上）ではサイドバーを常に出し、狭い画面ではヘッダーのボタンで**モーダルのドロワー**として開きます（Esc・背景のクリック・サイドバーのリンクのクリックで閉じる）。ヘッダーは上に固定され、キーボードの利用者のために「本文へ移動」のリンクが最初にあります。

`sidebarCollapsible` を付けると、広い画面で、サイドバーを**アイコンだけの細い表示**に切り替えられます。細い表示でも、マウスを重ねる・キーボードで入ると、項目名つきで広がります。

```ts
import { AppShell } from '@hidemikimura/vanji-ui';
```

## サイドバーを濃い色にする

`sidebarScheme: 'dark'` を渡します。背景の色は、CSS で `--vj-app-shell-sidebar-bg` に書きます。中身を `data-vj-scheme` で囲む方法では、狭い画面の閉じるボタンの色が変わりません。

## 名前の付け方

サイドバーの名前は、中に置く `SidebarNav` の `label` で付けます。

## 例

### ヘッダー・サイドバー・本文

```ts
import { html, signal } from '@hidemikimura/vanji';
import { AppShell, Badge, Card, Icon, PageHeader, SidebarNav } from '@hidemikimura/vanji-ui';
import { cog6Tooth, home, queueList, users } from '@hidemikimura/vanji-ui/icons';

export default () => {
  const collapsed = signal(false);
  return AppShell(
    {
      header: html`<strong>管理画面</strong>`,
      sidebarCollapsible: true,
      sidebarCollapsed: collapsed,
      sidebar: ({ compact }) =>
        SidebarNav({
          compact,
          current: '#orders',
          items: [
            { label: 'ダッシュボード', href: '#home', icon: Icon({ icon: home }) },
            { label: '注文', href: '#orders', icon: Icon({ icon: queueList }) },
            { label: '顧客', href: '#customers', icon: Icon({ icon: users }) },
            { label: '設定', icon: Icon({ icon: cog6Tooth }), items: [{ label: 'プロフィール', href: '#profile' }, { label: 'チーム', href: '#team' }] },
          ],
        }),
    },
    html`<div>
      ${PageHeader({ heading: '注文', description: 'ヘッダー左のボタンで、サイドバーを細くできます', actions: Badge({ variant: 'primary' }, () => (collapsed() ? '細い表示' : '広い表示')) })}
      ${Card({}, '本文がここに入ります。')}
    </div>`,
  );
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
AppShell(props: AppShellProps, main?: Content): Renderable // 管理画面の枠組み: 上部のヘッダー、左のサイドバー、本文。 広い画面（48rem 以上）ではサイドバーを常に出し、狭い画面ではヘッダーのボタンでドロワーとして開く。
```

### AppShellProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `header` | `Content` | 中身 | ヘッダーの中身（ロゴ・検索・ユーザーメニューなど）。 |
| `sidebar` | `Content \| ((ctx: AppShellSidebarContext) => Content)` | 中身 | サイドバーの中身。関数にすると、細い表示かどうかを受け取れる。 |
| `sidebarScheme` | `'light' \| 'dark'` | 作成時 | サイドバーの配色。'dark' で、ドロワーの閉じるボタンも含めて濃い背景用の色になる（背景の色は --vj-app-shell-sidebar-bg で変える）。省略するとページと同じ。 |
| `banner` | `Content` | 中身 | ヘッダーの上に出す知らせ（Banner）。 |
| `sidebarCollapsible` | `boolean` | 作成時 | 広い画面で、サイドバーの幅を切り替えるボタンを出す。 |
| `sidebarCollapsed` | `MaybeReactive<boolean>` | 双方向 | サイドバーを細くしているか。書き込めるシグナルを渡すと双方向。 |
| `sidebarOpen` | `MaybeReactive<boolean>` | 双方向 | 狭い画面で、サイドバーのドロワーを開いているか。書き込めるシグナルを渡すと双方向。 |
| `onSidebarToggle` | `(collapsed: boolean) => void` | コールバック | サイドバーの幅を切り替えたとき。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### AppShellSidebarContext

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `compact` | `() => boolean` | **必須** サイドバーを細く（アイコンだけ）表示しているか。SidebarNav の compact に渡す。 |

## 注意

- サイドバーの中身を関数で渡すと、細い表示かどうか（`compact`）を受け取れます。[Sidebar Nav](./sidebar-nav.md) の `compact` に渡します。
- 細い表示の状態は `sidebarCollapsed` に渡したシグナルに入ります。覚えておくなら `onSidebarToggle` で保存します。
- サイドバーだけを濃い色にするときは、`sidebarScheme: 'dark'` を渡します。背景の色は `--vj-app-shell-sidebar-bg` で変えられます。中身だけを `data-vj-scheme` で囲むと、狭い画面の閉じるボタンが見えにくくなります。
- 本文の背景は `--vj-app-shell-main-bg` で変えられます。指定しないときは透明で、外枠の色（`--vj-color-surface-muted`）が見えます。
- サイドバーの中身は 1 つだけ作られ、ふだんはサイドバーに、狭い画面でドロワーを開いている間だけドロワーに入ります。狭い画面のテストでは、「メニューを開く」を押してから、ドロワーの中の項目を探します。
- 1 つのページに 1 つだけ置きます（本文の `<main>` と「本文へ移動」を持つため）。

## CSS 変数

- `--vj-app-shell-header-bg`: ヘッダーの背景（既定 `var(--vj-color-surface)`）
- `--vj-app-shell-header-text`: ヘッダーの文字（既定 `var(--vj-color-text)`）
- `--vj-app-shell-header-height`: ヘッダーの高さ（既定 `3.5rem`）
- `--vj-app-shell-sidebar-bg`: サイドバーの背景（既定 `var(--vj-color-surface)`）
- `--vj-app-shell-sidebar-width`: サイドバーの幅（既定 `16rem`）
- `--vj-app-shell-sidebar-collapsed-width`: サイドバーの幅（細い表示）（既定 `4rem`）
- `--vj-app-shell-main-bg`: 本文の背景（透明なら外枠の色）（既定 `transparent`）
- `--vj-app-shell-main-padding`: 本文の余白（すべての画面幅）（既定 `1.5rem`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-app-shell`: `AppShell` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- サイドバーには [Sidebar Nav](./sidebar-nav.md) を置き、項目にはアイコンを付ける（細い表示では、アイコンだけになる）。
- ヘッダーには、ロゴ・検索・ユーザーのメニューなど、どの画面でも使うものだけを置く。
- ページの見出しは本文の先頭に [Page Header](./page-header.md) で置く。

**しない**

- 1 つのページに 2 つ置く。
- ヘッダーの背景を濃くしたのに、文字・アイコン・hover の色を変えない（コントラストが足りなくなる）。
