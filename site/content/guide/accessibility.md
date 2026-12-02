---
title: アクセシビリティ
order: 5
description: 部品が引き受けていることと、アプリの側でしてほしいこと
---

vanji-ui は **WCAG 2.2 AA** と **WAI-ARIA Authoring Practices（APG）** を目標にしています。キーボード・スクリーンリーダー・日本語入力で使えることを、部品の側で引き受けます。ただし、名前（ラベル）や見出しの組み立てなど、アプリでしか決められないこともあります。

## 部品が引き受けていること

| 領域 | 内容 |
| --- | --- |
| ネイティブの要素 | ボタンは `<button>`、リンクは `<a>`、入力は `<input>`・`<select>`・`<textarea>`、モーダルは `<dialog>` です。ブラウザと支援技術の既定の扱いを、そのまま受けられます。 |
| ロールと状態 | APG のパターン（dialog・alertdialog・menu button・combobox・listbox・tabs・radio group・tree・grid など）に沿って、ロール・`aria-expanded`・`aria-selected`・`aria-invalid` などを付けます。 |
| キーボード | すべての操作がキーボードでできます。矢印キー・Home / End・文字の頭での移動など、キーの割り当ては各部品のページに表があります。ドラッグで並べ替える部品（Kanban・DualListbox・Combobox のチップ）には、Alt + 矢印キーやボタンの代わりの操作があります。 |
| フォーカス | フォーカスの輪は `:focus-visible` で常に見えます。モーダルの中ではフォーカスが外へ出ず、閉じると開いた要素に戻ります（[オーバーレイ](../overlays/)）。ルーターでページが変わると、新しいページの `h1` へフォーカスを移し、タイトルを読み上げます。AppShell の先頭には「本文へ移動」のボタンがあります（Tab で現れます）。 |
| 知らせ | Alert・Banner・通知は、危険・警告なら `role="alert"`、それ以外は `role="status"` で読み上げます。候補の件数・並べ替えの結果・カードの移動なども、ライブリージョンで伝えます。 |
| 入力の補助 | [Field](../../components/field/) が、ラベル・説明・誤りを `for`・`aria-describedby`・`aria-invalid` で結びます。`autocomplete` は Input にそのまま渡せます。 |
| 日本語入力 | IME の変換中の Enter・Esc・文字の頭での移動を、確定・閉じる・実行として扱いません。Combobox の絞り込みは、ひらがなとカタカナ、全角と半角を区別しません。 |
| 強制色モード | 枠とフォーカスの輪に透明な `outline` を重ねているので、Windows のハイコントラストでも形と位置が見えます。 |
| 動き | `prefers-reduced-motion: reduce` のときは、スピナー・スケルトン・進み具合のアニメーションと、サイドバーの開閉などのトランジションを止めます。 |
| 文言 | 閉じる・読み込み中・必須などの見えない文言は、[言語](../i18n/)の辞書から出します。`setLocale(en)` で読み上げも英語になります。 |

## アプリの側でしてほしいこと

### 名前を付ける

**入力欄・選択部品・アイコンだけのボタンには、必ず名前を付けてください。** 付け忘れても、部品は警告を出しません。

```ts
// 見えるラベルがあるときは Field で
Field({ label: '名前' }, f => Input({ ...f, value: name }));

// 見えるラベルがないとき（検索欄など）は label（aria-label）で
Input({ label: '注文を検索', type: 'search', value: query });

// アイコンだけのボタンは iconOnly と label を組みで
Button({ iconOnly: true, label: '削除' }, Icon({ icon: trash }));
```

- Checkbox・Switch は、中身の文字が名前になります（`Checkbox({ checked }, '同意する')`）。
- 意味のあるアイコンを単独で置くときは、`Icon({ icon, label: '警告' })` のように `label` を付けます。付けなければ装飾として読み上げません。
- 1 ページにナビゲーション（Breadcrumb・SidebarNav・Pagination）を複数置くときは、`label` で区別できる名前にします。
- Popover・Dialog に見出しを出さないときは、`label` で名前を付けます。

### 見出しを組み立てる

見出しの階層は、ページの組み立てを知っているアプリにしか決められません。[PageHeader](../../components/page-header/) と [EmptyState](../../components/empty-state/) は `level` で見出しのレベルを合わせられます。ルーターを使うなら、ページごとに `h1` を 1 つ置いてください（ページの移動のときに、そこへフォーカスが移ります）。

### 色を変えたらコントラストを確かめる

既定の色は、文字 4.5:1、入力欄の枠・フォーカスの輪・アイコン 3:1 を満たすように選んでいます（入力欄の枠がほかの枠より濃いのはこのためです）。[テーマ](../theming/)で色を変えたときは、特に次を確かめてください。

- 主ボタンの塗り（`--vj-color-primary-600`）と白い文字
- 入力欄の枠（`--vj-color-ring-control`）と背景
- 補助の文字（`--vj-color-text-muted`）と面
- ダークモードの組み合わせ

リポジトリの [theme-lab](https://github.com/hidemikimura/vanji-ui/tree/main/theme-lab) の「コントラスト」ページが、いまのテーマのすべての組み合わせを、ライトとダークの両方で計算します。

### 知らせ方に気をつける

- **時間で消える通知に、大事な情報だけを載せないでください。** 読み終える前に消えることがあります。画面の中にも [Alert](../../components/alert/) で出すか、`duration: 0` にします。
- ページを開いた時点で置いてある Alert は、`role="alert"` で読み上げに割り込みます。その画面に本当に要るものだけにします。
- 色だけで状態を伝えないでください。[Badge](../../components/badge/) には文字を入れます。

### 動きを足すとき

アプリで足したアニメーションも、`@media (prefers-reduced-motion: reduce)` で止めてください。トークンの `--vj-duration-*` を使うと、部品とそろった速さになります。

## 確かめ方

部品の側では、Vitest と jsdom で、ロール・名前・キーボード操作・フォーカスの移動などを試験しています。アプリに組み込んだあとの読み上げ・見た目は、実際のブラウザとスクリーンリーダー（VoiceOver・NVDA など）で確かめてください。自動の検査（axe など）は必要条件で、十分条件ではありません。

既知の制約は [制約と jimble-ui との違い](../limitations/) を見てください。
