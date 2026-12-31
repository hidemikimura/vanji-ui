---
title: vanji-ui
description: 管理画面向けの UI コンポーネントライブラリ（vanji + Tailwind CSS v4）
---

管理画面向けに密度を詰めた UI コンポーネントです。[vanji](https://www.npmjs.com/package/@hidemikimura/vanji)（`html` テンプレート + シグナル）の関数として書き、ビルド済みの CSS を 1 つ読み込むだけで使えます。

```ts
import '@hidemikimura/vanji-ui/style.css';
import { html, mount, signal } from '@hidemikimura/vanji';
import { Button, toast } from '@hidemikimura/vanji-ui';

const App = () => Button({ variant: 'primary', onClick: () => toast.success('保存しました') }, '保存');
mount(App, document.getElementById('app')!);
```

## 使ってみる

::example button/variants

## 特長

- **部品は関数です。** `Button({ variant: 'primary', onClick }, '保存')` のように、props と中身を渡すと DOM を返します。変わる値はシグナルで渡し、**書き込めるシグナルを渡すと双方向**になります（`Input({ value: name })`）。
- **見た目は [jimble-ui](https://hidemikimura.github.io/jimble-ui/) と同じです。** 密度を詰めた 36px のコントロール、インディゴのアクセント、ライト・ダーク。CSS 変数（`--vj-*`）で色・角丸・影・余白を変えられます（[テーマ](guide/theming/)）。
- **アクセシビリティ** は WCAG 2.2 AA と WAI-ARIA Authoring Practices を目標にしています。キーボード操作・フォーカスの管理・読み上げを、部品の側で行います（[詳しく](guide/accessibility/)）。
- **日本語が既定** で、`setLocale(en)` で英語にできます（[言語](guide/i18n/)）。
- 利用側に Tailwind は要りません。ビルド済みの `style.css` を読み込みます。

## コンポーネント

| 分類 | コンポーネント |
| --- | --- |
| 枠組み | [App Shell](components/app-shell/) · [Sidebar Nav](components/sidebar-nav/) · [Page Header](components/page-header/) · [Breadcrumb](components/breadcrumb/) · [Tabs](components/tabs/) · [Pagination](components/pagination/) · [Stepper](components/stepper/) · [Router](components/router/) · [Stack・Grid](components/stack/) |
| 表示 | [Card](components/card/) · [Badge](components/badge/) · [Avatar](components/avatar/) · [Tag](components/tag/) · [Alert](components/alert/) · [Banner](components/banner/) · [Progress](components/progress/) · [Spinner](components/spinner/) · [Skeleton](components/skeleton/) · [Empty State](components/empty-state/) · [Icon](components/icon/) · [Table](components/table/) · [Description List](components/description-list/) · [Tree](components/tree/) · [Kanban](components/kanban/) |
| 入力 | [Button](components/button/) · [Field](components/field/) · [Input](components/input/) · [Textarea](components/textarea/) · [Select](components/select/) · [Combobox](components/combobox/) · [Checkbox](components/checkbox/) · [Radio Group](components/radio-group/) · [Switch](components/switch/) · [Date Input](components/date-input/) · [Color Input](components/color-input/) · [File Input](components/file-input/) · [Dual Listbox](components/dual-listbox/) · [Code Editor](components/code-editor/) |
| オーバーレイ | [Dialog](components/dialog/) · [Drawer](components/drawer/) · [Popover](components/popover/) · [Dropdown Menu](components/dropdown-menu/) · [Tooltip](components/tooltip/) · [Toast](components/toast/) · [Command Palette](components/command-palette/) |
| 業務機能 | [Form](components/form/) · [Filter Builder](components/filter/) · [Data Table](components/data-table/) · [Leave Guard](components/guard/) · [Access](components/access/) · [Draft](components/draft/) · [Datetime](components/datetime/) |

> 開発中（0.x）です。1.0 までは、マイナーバージョンが変わると互換性が壊れることがあります。
