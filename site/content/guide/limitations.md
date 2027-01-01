---
title: 制約と jimble-ui との違い
order: 7
description: 使う前に知っておくこと（ビルドが要ること・対応ブラウザ・版の決まり）と、jimble-ui からの変更点
---

## ビルドが要る

vanji-ui は、[vanji](https://www.npmjs.com/package/@hidemikimura/vanji) の `html` テンプレートとシグナルで書いた関数の集まりです。vanji のテンプレートはビルドのときに変換されるので、**Vite と vanji のプラグインが要ります**（[はじめに](../getting-started/)）。

- CDN の `<script>` 1 行で読み込んで、素の HTML から使うことはできません。Custom Elements ではないので、`<vj-button>` のようなタグもありません。
- 部品は DOM を返す関数です。サーバーサイドレンダリング（SSR）とハイドレーションは、vanji と同じく対象外です。

## 対応ブラウザ

Chrome / Edge / Firefox / Safari の最新 2 バージョンです。次の標準の機能を使います。

| 機能 | 使う部品 |
| --- | --- |
| `<dialog>` の `showModal()` | Dialog・Drawer・CommandPalette |
| Popover API | Popover・DropdownMenu・Tooltip・通知・Combobox・DateInput・ColorInput |
| `light-dark()` | すべての色（[ダークモード](../theming/)） |
| Navigation API | ルーター（`createRouter`）。無いブラウザでは、ふつうのページ遷移になる |
| Pointer Events | ドラッグ（Kanban・DualListbox と Combobox の並べ替え） |

位置は JavaScript で計算するので、CSS Anchor Positioning は要りません。

## 版の決まり

いまは 0.x です。**1.0 までは、マイナーバージョン（0.2 → 0.3）で互換性のない変更が入ることがあります。** バージョンは `~0.2.0` のように固定して、上げるときは変更点を確かめてください。パッチバージョンでは、互換性を保ちます。

## jimble-ui との違い

vanji-ui は、[jimble-ui](https://www.npmjs.com/package/@hidemikimura/jimble-ui)（Lit の Web Components）と同じデザイン・トークンで、すべての部品（46 種）を関数として作り直したものです。見た目はそろっていますが、使い方は次のように変わっています。

| jimble-ui | vanji-ui |
| --- | --- |
| カスタム要素（`<jimble-button variant="primary">`） | 関数（`Button({ variant: 'primary' }, '保存')`） |
| 属性・プロパティ | props。変わる値はシグナルか getter で渡す。書き込めるシグナルなら双方向 |
| `jimble-*` のカスタムイベント | `onClick`・`onInput(value)`・`onChange(value)` などのコールバック |
| スロット | props（`header`・`footer`・`prefix`・`suffix`・`title`・`actions` など） |
| 子の要素で渡す一覧（`<jimble-option>` など） | データの配列（Select の `options`、Table の `columns`、Tree の `nodes`、DropdownMenu の `items` など） |
| CSS 変数 `--jimble-*` | `--vj-*`（値は同じ） |
| `::part()`・`:state()` | なし。CSS 変数と、部品の `class` で変える |
| `data-jimble-theme`・`data-jimble-density` | `data-vj-theme`・`data-vj-density`。ダークの近道に `data-vj-scheme` |
| `density.css` を別に読み込む | 余白の段階は `style.css` に入っている |
| フォーム関連カスタム要素（`<form>` に参加） | 中がネイティブの `<input>`・`<select>`・`<button>` なので、ブラウザがそのまま扱う。値はシグナルから読む（[フォーム](../forms/)） |
| `jimble-field` の `validate`（非同期の検証） | [Form](../../components/form/) の `checks`。`Field` だけなら `error` に `computed` を渡す |
| 誤りは「触れた後」だけ表示 | `error` に渡したものがそのまま出る。表示の条件はアプリで書く（[Form](../../components/form/) の `FormField` は、触れた後だけ出す） |
| `setMessages` | `setLocale` に一部だけを渡す（[言語](../i18n/)） |
| 独自のリストボックスの Select | ネイティブの `<select>`。絞り込み・複数選択は Combobox |
| 位置は CSS Anchor Positioning | JavaScript で計算（スクロール・画面の大きさの変化に追従） |
| Table の並べ替え | `sortRows(rows, sort)` で、利用側が並べ替える |
| CDN・CLI・`high-contrast` テーマ | なし |

そのほかの細かい違いです。

- **ルーター**は Navigation API を使います（jimble-ui と同じ）。リロード（`location.reload()` を含む）は横取りせず、本当に読み直します。
- **ドラッグ**は Pointer Events で、マウス・ペンは少し動かすと、タッチは長押しで始まります。Esc で取り消せます。
- **Table の仮想スクロール**（`rowHeight`）では、描いていない行はページ内検索にかかりません。フォーカスのある行は、範囲の外へスクロールしても描いたままにします。

## 仕組み上の制約

- **部品の関数は 1 回しか実行されません**（vanji の決まり）。props に固定値を渡すと、あとから変わりません。変わる値はシグナルか getter で渡します。
- **要素の `style` で色の段階だけを変えても、意味の色は変わりません。** 意味の色（文字・面・フォーカスの輪など）を計算し直すのは、`:root` と `data-vj-theme` の付いた要素だけです。ページの一部の色を変えるときは、その要素に `data-vj-theme` を付けます（[テーマ](../theming/)）。
- **部品の内側の形は公開の API ではありません。** 中の要素・タグ名・Tailwind のユーティリティを狙った CSS は、更新で効かなくなることがあります。保証するのは、いちばん外側の `vj-<部品名>` のクラスだけです（[公開クラス](../theming/)）。
- 右から左へ書く言語（RTL）には対応していません。
