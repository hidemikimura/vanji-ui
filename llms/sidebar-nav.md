# Sidebar Nav

`SidebarNav` は、サイドバーに置くリンクの一覧です。`items` に、リンク（`{ label, href, icon }`）と、折りたためるまとまり（`{ label, icon, items: [...] }`）を並べます。`nav` ランドマークで、名前は `label`（既定は「メインメニュー」）です。

```ts
import { SidebarNav } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

nav の名前は `label`（既定「メインメニュー」）。

## 例

### リンクと、折りたためるまとまり（current で現在のページ）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Icon, SidebarNav } from '@hidemikimura/vanji-ui';
import { chartBar, cog6Tooth, home, queueList, users } from '@hidemikimura/vanji-ui/icons';

export default () => {
  // ふつうは location.pathname やルーターから渡す。ここでは押したリンクを current にする
  const current = signal('#orders');
  const onClick = (e: MouseEvent) => {
    const link = (e.target as Element).closest('a');
    if (!link) return;
    e.preventDefault();
    current.set(link.getAttribute('href') ?? '');
  };
  return html`<div style="max-width: 16rem" @click=${onClick}>
    ${SidebarNav({
      current,
      items: [
        { label: 'ダッシュボード', href: '#home', icon: Icon({ icon: home }) },
        { label: '注文', href: '#orders', icon: Icon({ icon: queueList }) },
        { label: '顧客', href: '#customers', icon: Icon({ icon: users }) },
        {
          label: 'レポート',
          icon: Icon({ icon: chartBar }),
          items: [
            { label: '売上', href: '#sales' },
            { label: '在庫', href: '#stock' },
          ],
        },
        {
          label: '設定',
          icon: Icon({ icon: cog6Tooth }),
          items: [
            { label: 'プロフィール', href: '#profile' },
            { label: 'チーム', href: '#team' },
          ],
        },
      ],
    })}
  </div>`;
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
SidebarNav(props: SidebarNavProps): Renderable // サイドバーのナビゲーション（リンクと、折りたためるまとまり）。
```

### NavGroup

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `label` | `string` | **必須** まとまりの名前（開閉のボタンになる）。 |
| `items` | `readonly NavLink[]` | **必須** 中のリンク（まとまりの入れ子はできない）。 |
| `icon` | `Content` |  |
| `open` | `boolean` | 最初から開く（中に現在のページがあれば自動で開く）。 |

### NavLink

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `label` | `string` | **必須** 項目名（細い表示では、読み上げと title に残る）。 |
| `href` | `string` | **必須**  |
| `icon` | `Content` | 項目名の前のアイコン（Icon({ icon }) など）。細い表示では、これだけが見える。 |
| `target` | `string` | '_blank' なら rel="noopener" も付ける。 |
| `current` | `MaybeReactive<boolean>` | 現在のページ。省略すると SidebarNav の current と href を比べる。 |

### SidebarNavProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `items` | `readonly NavEntry[]` | 作成時 | **必須** リンク（NavLink）と、折りたためるまとまり（NavGroup）の並び。 |
| `current` | `MaybeReactive<string \| undefined>` | 追従 | いまのパス（location.pathname など）。href が一致する項目が現在のページになる。 |
| `label` | `string` | 作成時 | nav の名前（既定「メインメニュー」）。 |
| `compact` | `MaybeReactive<boolean>` | 追従 | アイコンだけの細い表示（項目名は読み上げに残る）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type NavEntry = NavLink | NavGroup;
```

## 注意

- 現在のページは `current` に渡したパスと、各項目の `href` を比べて決めます（完全に一致したものが `aria-current="page"` になります）。`current` には `() => location.pathname` やルーターの値を渡します。項目ごとに `current` を渡すと、比べずにその値を使います（`/orders/123` でも「注文」を現在にしたいときなど）。
- 現在のページを含むまとまりは、最初から開きます。まとまりの `open: true` でも、最初から開けます。開閉は見出しのボタンで行います（`aria-expanded`）。
- `compact` を渡すと、アイコンだけの細い表示になります。項目名は読み上げと `title`（マウスを重ねたときの表示）に残ります。アイコンのない項目は、項目名の頭文字が出ます。まとまりの中のリンクも、開閉せずにそのまま並びます（見出しのボタンは `aria-expanded="true"` のままで、押しても閉じません）。
- [App Shell](./app-shell.md) のサイドバーに関数を渡すと、細い表示かどうか（`compact`）を受け取れるので、それをそのまま渡します。
- `items` は最初に 1 回だけ読みます（項目の増減はできません）。`current` が変わっても作り直さず、`aria-current` と色だけが変わります（まとまりの開閉もそのまま残ります）。
- 背景は持ちません。サイドバーの背景は [App Shell](./app-shell.md) の側で決まります。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Tab / Shift + Tab | リンクとまとまりのボタンを順に移動（矢印キーは使わない） |
| Enter | リンクを開く・まとまりを開閉する |
| Space | まとまりを開閉する |

## カスタマイズ

項目の色は CSS 変数で変えられます（`SidebarNav` か、その外側に指定します。[テーマ](https://hidemikimura.github.io/vanji-ui/guide/theming/)）。

| CSS 変数 | 既定値 | 説明 |
| --- | --- | --- |
| `--vj-sidebar-nav-text` | `--vj-color-text` | 項目の文字色 |
| `--vj-sidebar-nav-icon-color` | `--vj-color-text-muted` | アイコンと開閉の矢印の色 |
| `--vj-sidebar-nav-hover-bg` | `--vj-color-surface-sunken` | マウスを重ねた項目の背景（細い表示の頭文字の背景も同じ） |
| `--vj-sidebar-nav-current-bg` | `--vj-color-surface-accent` | 現在のページの背景 |
| `--vj-sidebar-nav-current-text` | `--vj-color-text-accent` | 現在のページの文字色 |
| `--vj-sidebar-nav-ring-focus` | `--vj-color-ring-focus` | フォーカスの輪郭の色 |

## CSS 変数

- `--vj-sidebar-nav-text`: 項目の文字（既定 `var(--vj-color-text)`）
- `--vj-sidebar-nav-hover-bg`: 項目の背景（hover）（既定 `var(--vj-color-surface-sunken)`）
- `--vj-sidebar-nav-current-bg`: 現在のページの背景（既定 `var(--vj-color-surface-accent)`）
- `--vj-sidebar-nav-current-text`: 現在のページの文字（既定 `var(--vj-color-text-accent)`）
- `--vj-sidebar-nav-icon-color`: アイコン（既定 `var(--vj-color-text-muted)`）
- `--vj-sidebar-nav-ring-focus`: フォーカスの輪郭（既定 `var(--vj-color-ring-focus)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-sidebar-nav`: `SidebarNav` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- [App Shell](./app-shell.md) のサイドバーに置き、画面の主な行き先を並べる。
- `current` に今のパスを渡す（どれが今かは、アプリかルーターが決める）。
- 項目にはアイコンを付ける（細い表示でも見分けられる）。関連する項目はまとまり（`items` を持つ項目）にする。

**しない**

- その場の操作（保存・削除）を項目にする。それは [Button](./button.md)。
- 階層を 3 段以上にする（まとまりの中に、まとまりは入れられない）。
- 1 つのページに 2 つ以上置くとき、`label` で名前を変えない。
