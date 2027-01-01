---
title: テーマ
order: 2
description: CSS 変数・ダークモード・余白の段階・既製のテーマで、見た目を変える
---

vanji-ui の見た目は、すべて CSS 変数（`--vj-*`）で決まっています。変える手段は次の 3 段で、手前のものほど影響が広く、更新で壊れにくくなります。

1. **トークン**（`--vj-color-primary-600`・`--vj-radius-scale` など）。すべての部品に効きます。
2. **部品ごとの変数**（`--vj-button-radius`・`--vj-card-padding` など）。その部品だけに効きます。
3. **`class`**。どの部品にも `class` を渡せ、外側の要素に付きます。

部品の内側の形（中の要素・タグ名・並び順・Tailwind のユーティリティ）は公開の API ではありません。それを狙った CSS は、更新で効かなくなることがあります。セレクタに使ってよいクラスは、下の「公開クラス」にあります。まず既製のテーマから選び、足りないところをトークンで変えるのが手早い方法です。

## トークンで変える

`style.css` のあとに読み込む CSS で、`:root` に書きます。

```css
:root {
  --vj-color-primary-500: #0d9488; /* 主ボタンの hover */
  --vj-color-primary-600: #0f766e; /* 主ボタン・チェックの塗り */
  --vj-radius-scale: 1.5; /* 角丸をまとめて 1.5 倍 */
}
```

`style.css` の中身は Tailwind の `@layer` に入っているので、レイヤーの外に書いた利用側の CSS が常に勝ちます。読み込む順も、`style.css` を先にしておけば迷いません。

### 色の段階と意味の色

色は 2 層になっています。

- **色の段階**: `primary`（主色）・`neutral`（灰色）・`success`・`warning`・`danger`・`info` の 6 系統に、`50`〜`950` の 11 段階があります。主ボタンの塗りは `primary-600`、hover は `primary-500` です。
- **意味の色**: 面（`--vj-color-surface`・`-surface-sunken`・`-surface-overlay` など）、文字（`--vj-color-text`・`-text-muted`・`-text-danger` など）、枠（`--vj-color-ring`・`-ring-control`・`-ring-focus` など）。中身は段階への参照で、ライトとダークで別の段階を指します。

段階を変えれば、それを参照する意味の色もまとめて変わります。特定の役割だけを変えたいときは、意味の色を直接書きます。

**ふつうは `:root` に書きます。** 意味の色は、宣言した要素で段階を参照して値が決まり、子の要素へはその決まった値が受け継がれます。意味の色を宣言し直すのは `:root` と、`data-vj-theme`・`data-vj-scheme` の付いた要素だけです。ページの一部だけ色を変えるときは、その要素に `data-vj-theme` を付けて段階を書きます（値は何でもかまいません。下の見本の右側）。その中の意味の色（フォーカスの輪・リンクの色など）も、角丸の倍率 `--vj-radius-scale` も、その要素の値から計算し直します。`data-vj-theme` のない要素に段階だけを書くと、その中の意味の色は元のままです。

::example guide-theming/primary

**主色を変えるときは、白い文字とのコントラストを確かめてください。** 主ボタンは `primary-600` の上に白い文字（`--vj-color-text-on-primary`）を載せるので、4.5:1 以上が要ります。下の theme-lab の「コントラスト」ページで確かめられます。

### 部品ごとの変数

部品にだけ効く変数は、その部品か、囲む要素に書きます。継承で届くので、`class` で範囲を決められます。

```css
.round {
  --vj-button-radius: 9999px;
  --vj-button-primary-bg: #0f766e;
  --vj-button-primary-bg-hover: #115e59;
}
```

```ts
Button({ variant: 'primary', class: 'round' }, '保存');
```

主な変数の例です。どの変数があるかは、theme-lab の `theme.css` にすべて並んでいます。

| 部品 | 変数 |
| --- | --- |
| Button | `--vj-button-radius`・`--vj-button-height`・`--vj-button-padding-x`・`--vj-button-font-weight`・`--vj-button-shadow`・`--vj-button-{primary,secondary,danger,ghost}-bg` / `-bg-hover` |
| Card | `--vj-card-radius`・`--vj-card-padding`・`--vj-card-shadow`・`--vj-card-heading-weight` |
| PageHeader | `--vj-page-header-heading-size`・`--vj-page-header-heading-line-height`・`--vj-page-header-heading-letter-spacing`・`--vj-page-header-heading-weight`・`--vj-page-header-description-size`・`--vj-page-header-description-line-height` |
| Badge / Tag | `--vj-badge-radius`・`--vj-badge-bg`・`--vj-badge-text`・`--vj-tag-radius` |
| Dialog / Drawer | `--vj-dialog-radius`・`--vj-dialog-padding`・`--vj-drawer-radius`・`--vj-backdrop-opacity` |
| Tooltip / Popover / メニュー / 通知 | `--vj-tooltip-bg`・`--vj-tooltip-text`・`--vj-popover-width`・`--vj-menu-radius`・`--vj-toast-radius` |
| AppShell / SidebarNav | `--vj-app-shell-header-bg`・`--vj-app-shell-main-bg`・`--vj-app-shell-sidebar-width`・`--vj-sidebar-nav-current-bg` など |

### 内側のセレクタを変数に書き直す

`.vj-app-shell > main` や `.vj-page-header [role="heading"]` のように、部品の内側の形を狙った CSS は、次のように変数だけで書けます。画面幅で変えるときは、`@media` の中で同じ変数を上書きします。

```css
:root {
  --vj-app-shell-main-bg: #eef2f7;
  --vj-page-header-heading-size: 1.5rem;
  --vj-page-header-heading-line-height: 1.4;
  --vj-page-header-heading-letter-spacing: -0.025em;
  --vj-page-header-description-size: 0.8125rem;
  --vj-page-header-description-line-height: 1.7;
}
@media (max-width: 767px) {
  :root { --vj-page-header-heading-size: 1.25rem; }
}
```

Card の `header` に渡した見出し（`h1`〜`h6`・`strong`・`b`）の太さは `--vj-card-heading-weight` で変えます。`header` に文字をそのまま渡したときは効かないので、`<h2>` などで囲みます。

前からあるセレクタの上書きも、そのまま効きます。両方を書くと、セレクタのほうが勝ちます。

### 公開クラス

部品のいちばん外側の要素には、`vj-card`・`vj-page-header`・`vj-app-shell` のような `vj-<部品名>` のクラスが付きます。**このクラスは公開の目印として保証します。** 名前を変える・外すときは、破壊的な変更として CHANGELOG に書きます。

次のことに使えます。

- 変数の範囲を絞る（`.orders .vj-card { --vj-card-padding: 0; }`）。
- 部品の外側の余白や配置を決める。
- テストで部品を探す。

次のものは保証しません。

- 中の要素・タグ名・`role`・並び順（`.vj-app-shell > main` など）。
- 内側の要素や、開いたパネルに付くクラス（`vj-menu`・`vj-popover-panel`・`vj-tooltip` など）と、Tailwind のユーティリティ。
- 業務機能（`/filter`・`/data-table` など）の部品のクラス。

保証するクラスは、パッケージに入っている `llms/<部品>.md` の「公開クラス」にすべて載っています。

### 全体の倍率

| 変数 | 既定 | 効くもの |
| --- | --- | --- |
| `--vj-radius-scale` | `1` | 角丸の `sm`〜`xl`（ボタン・入力欄・カード・ダイアログなど）。`0` で角なし |
| `--vj-font-size-scale` | `1` | 文字の大きさの `xs`〜`xl` |
| `--vj-spacing` | `0.25rem` | すべての余白の単位（下の「余白の段階」で変わる） |

段階ごとの変数（`--vj-radius-control`・`--vj-radius-card` など）を書くと、倍率より優先します。

## ダークモード

面・文字・枠の色は `light-dark()` で書いてあり、置いた場所の `color-scheme` でライトとダークが切り替わります。**何も書かなければライトです。**

```css
:root { color-scheme: light dark; } /* OS の設定に従う */
:root { color-scheme: dark; }       /* 常にダーク */
```

属性でも切り替えられます。`data-vj-scheme="dark"` / `"light"` は、その要素に `color-scheme` を付け、意味の色を決め直します。

```ts
document.documentElement.dataset.vjScheme = 'dark'; // 常にダーク
document.documentElement.dataset.vjScheme = 'light'; // 常にライト
delete document.documentElement.dataset.vjScheme; // CSS の color-scheme に戻す
```

- ページの一部だけに付けると、その中だけがダークになります。
- 意味の色（`--vj-color-surface` など）を `:root` で上書きしていて、`data-vj-scheme` を付けた一部の中でも同じ値を使うときは、`:root, [data-vj-scheme] { … }` に書きます。段階（`primary-600` など）の上書きは、`:root` だけで中にも効きます。
- 部品が `body` の文字の色とフォントを決めますが、**ページの背景は塗りません。** `body { background: var(--vj-color-surface-muted); }` のように、自分で付けてください。
- 色を 1 つの値で上書きすると、両方のモードで同じ色になります。モードごとに変えるときは `light-dark(ライト, ダーク)` で書きます。
- 主色などの段階（`primary-600` など）は、両方のモードで同じです。ダークで変わるのは、それを参照する意味の色の側です。
- 読み込み直後にライトで一瞬描かれるのを避けるには、覚えておいたモードを `<head>` の中の普通の `<script>` で `<html>` に付けます。

::example guide-theming/scheme

### 本番ビルドでの light-dark()

Vite の既定の設定では、本番ビルドが `light-dark()` を古いブラウザ向けの書き方に変換します。`style.css` は、変換されても色が変わらないように作ってあるので、設定は要りません。ただし、変換後の CSS が切り替わるのは、**一緒にビルドされる CSS** に書いた `color-scheme` と、`data-vj-scheme` だけです。次の書き方は、開発サーバーでは効いても、本番では効きません。

- `<html style="color-scheme: dark">` や、HTML に直接書いた `<style>` の `color-scheme`。`data-vj-scheme` を使います。
- ページの一部のクラスに書いた `color-scheme`。その要素に `data-vj-scheme` を付けます。

どうしても必要なら、変換を止めます。`light-dark()` のない古いブラウザでは、色が付かなくなります。

```ts
// vite.config.ts
export default defineConfig({
  build: { cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'] },
});
```

### 濃い色の領域

ライトの画面の中に、濃紺の帯などを置いて、その中に入力欄を並べるときは、**その要素に `data-vj-scheme="dark"` を付け、背景は自分で塗ります。** 中の Field のラベル・補足・誤り・無効の見た目・フォーカスの輪が、まとめて濃い背景用の色になります。ラベルの色を 1 つずつ CSS で直す必要はありません。

::example guide-theming/dark-region

- 囲みの文字の色も切り替わります（背景は塗りません）。中で開く一覧・カレンダーも、ダークの色になります。
- 濃い色の領域の中に明るいカードを置くときは、そのカードに `data-vj-scheme="light"` を付けます。
- AppShell のヘッダーを濃くするときは、`--vj-app-shell-header-bg` で塗り、`header` に渡す中身を `data-vj-scheme="dark"` の要素で囲みます。
- AppShell のサイドバーを濃くするときは、`sidebarScheme: 'dark'` を渡し、背景を変えるなら `--vj-app-shell-sidebar-bg` で塗ります。狭い画面のドロワーと、その閉じるボタンにも効きます。
- 灰色や主色も領域に合わせるときは、同じ要素に `data-vj-theme` を付けて、色の段階を書きます。
- 背景は、文字とのコントラストが足りる濃さにします（ふつうの文字は 4.5:1、枠とフォーカスの輪は 3:1）。`#14213d` 程度の濃さなら足ります。中くらいの明るさの青などでは、ライトとダークのどちらの文字でも足りないことがあります。

## 余白の段階

ボタン・入力欄の高さと、すべての余白を 4 つの段階から選べます。`style.css` に入っているので、追加の読み込みは要りません。`<html>` か、変えたい範囲の要素に `data-vj-density` を付けます。

| 段階 | 余白の単位 | ボタン・入力欄の高さ（sm / md / lg） | 向いている画面 |
| --- | --- | --- | --- |
| `compact` | 3px | 28 / 32 / 36px | 1 画面に多く並べる一覧・表 |
| `default` | 4px | 32 / 36 / 40px | 既定（付けないときと同じ） |
| `comfortable` | 5px | 36 / 40 / 44px | 入力の多いフォーム・ときどき使う画面 |
| `spacious` | 6px | 40 / 44 / 48px | タッチ操作・読みやすさを優先する画面 |

::example guide-theming/density

- 入れ子にすると内側の段階が効きます。ゆとりのあるページの中に、詰めた表を置けます。
- 変わるのは `--vj-spacing` と `--vj-control-height-*` です。文字の大きさは変わりません（`--vj-font-size-scale` で変えます）。
- 段階は詳細度 0 の `:where()` で書いてあるので、`:root` などに書いた変数が優先します。段階を出発点に、一部だけ変えられます。
- 利用者に選ばせるなら、[RadioGroup](../../components/radio-group/) の `appearance: 'segmented'` が向いています。

## 既製のテーマ

主色と灰色（と角丸）をまとめて変える、既製のテーマが 4 つあります。`style.css` の**あと**に読み込みます。

| 名前 | 見た目 |
| --- | --- |
| `ocean` | 青と、青みのある灰色。角丸を小さくした、落ち着いた見た目 |
| `forest` | 深い緑と、暖かい灰色 |
| `plum` | 紫と、紫みのある灰色 |
| `sand` | 橙と、砂のような灰色。暖かみのある見た目 |

```ts
import '@hidemikimura/vanji-ui/style.css';
import '@hidemikimura/vanji-ui/themes/ocean.css';
```

- テーマが変えるのは、色の段階（`primary-*`・`neutral-*`）と、テーマによっては `--vj-radius-scale` です。ライトとダークの両方に効きます。
- テーマの上に、`:root` で変数を書き足せます。
- **ページの一部だけ別のテーマにする**: テーマの CSS を読み込んだうえで、要素に `data-vj-theme="ocean"` を付けます。テーマの CSS は `:root` にも効くので、ページ全体のテーマを最後に読み込みます。範囲の中では、意味の色と角丸もそのテーマの段階・倍率から計算し直します。そのため、`:root` で意味の色を直接書いていても、範囲の中では既定の計算に戻ります。範囲の中でも変えたいときは、`[data-vj-theme='ocean']` にも書きます。
- `tokens.css`（`@hidemikimura/vanji-ui/tokens.css`）は、トークンの既定値だけを並べたものです。`style.css` に入っているので、ふつうは読み込みません。

## theme-lab でテーマを作る

リポジトリの [`theme-lab/`](https://github.com/hidemikimura/vanji-ui/tree/main/theme-lab) は、vanji-ui で作った管理画面の見本です。色・角丸・影・余白を変えながら、ダッシュボード・一覧・フォームなど実際の画面でテーマを確かめられます。ローカルだけで動き、外部へは通信しません。このフォルダだけを取り出しても使えます。

```bash
cd theme-lab
npm install
npm run dev # http://localhost:5199
```

1. **`src/theme.css` を編集する。** vanji-ui が使うすべての変数が、使い道の説明付きで並んでいます。保存すると画面がすぐ変わります。これが成果物です。
2. **「テーマ調整」で試す。** 主色は 600 の 1 色から 50〜950 の段階を作れます。既製のテーマや余白の段階を出発点にもできます。「theme.css をコピー」で、全体を書き出して `theme.css` を置き換えます。
3. **ダークを作る。** ダークを表示したまま色を選ぶと、ダークの色だけが変わります。「ライトからダークを作る」で、ライトで変えた分をダークへ引き継いだ出発点を作れます。
4. **「コントラスト」ページで確かめる。** 文字 4.5:1、枠・アイコン 3:1（WCAG 2.2 AA）を、ライトとダークの両方で計算します。「不足」が 0 件になるまで直します。

できた `theme.css` は、アプリで `style.css` のあとに読み込みます。

```ts
import '@hidemikimura/vanji-ui/style.css';
import './theme.css';
```

## トークン一覧

`src/styles/tokens.css` の既定値です。「ダークモード」の列は、`light-dark()` で書いてあるトークンのダークの値です。

::tokens
