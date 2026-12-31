---
title: Data Table（表の拡張）
category: 業務機能
order: 3
description: Table に、列の設定・複数の列の並べ替え・サーバー側の検索・ページをまたぐ選択を足す（createColumns・createSelection など）
---

[Table](../table/) に足して使う、状態と部品です。**表そのものは、いつもの `Table`** です。必要なものだけを `@hidemikimura/vanji-ui/data-table` から読み込みます。

| したいこと | 使うもの |
| --- | --- |
| 列の表示・順序・幅・固定と、その保存 | `createColumns` ＋ `Table({ columnState })`、画面は `ColumnSettings` |
| 複数の列で並べ替える | `Table({ sorts })`（本体の機能）、画面は `SortSettings` |
| サーバーで検索・並べ替え・ページ分け | `createTableQuery` |
| ページをまたぐ選択・検索条件に一致する全件の選択 | `createSelection`、画面は `SelectionBar` |

## 使い方

::example data-table/basic

::example data-table/selection

::example data-table/virtual

## 列の設定

`createColumns(COLUMNS)` を `Table` の `columnState` に渡します。**`columns` にも、同じ定義を渡します。**

- 設定は `columns.layout()`（ふつうの JSON）で取り出し、`initial` か `load` で戻します。保存先は、アプリが決めます。
- 読み込むときに確かめます。なくなった列・壊れた値は捨て、あとから増えた列は、定義の位置に足します。
- `required: true` の列と、最後の 1 列は隠せません。
- 幅は、見出しの右端のつまみをドラッグするか、つまみにフォーカスして ← →（Shift で大きく）で変えます。Enter かダブルクリックで元の幅に戻ります。`width` は `rem` か `px` で書きます。
- 固定した列は、左右の端にまとまって並び、横にスクロールしても見えたままです。画面の幅に収まる列数にします。

## 複数の列での並べ替え

`sorts`（`SortState` の配列のシグナル）を渡すと、見出しを押すとその列だけ、**Shift を押しながら押すと、列を足す → 向きを変える → 外す**になります。Shift を使えないタッチの画面のために、`SortSettings` も置きます。`sortRows(rows, sorts())` は配列も受け取ります。

`sort` と `onSort`（1 列だけ）は、これまでどおり使えます。

## サーバー側の検索・並べ替え・ページ分け

`createTableQuery` は、サーバーに送る要求（`request()`）をまとめます。通信はしません。vanji の `resource` のキーに、そのまま渡せます。

- `scope`（テナント・検索条件）か並び順が変わると、ページは**同じ瞬間に** 1 へ戻ります。古いページ番号で、余分に読み込むことはありません。
- 最後に始めた通信の結果だけを使うのは、`resource` の仕事です。

## ページをまたぐ選択

選択は 2 つの形で持ちます。どちらも JSON にできます。

```ts
{ mode: 'some', keys: ['a1', 'a7'] }              // 1 件ずつ選んだ行
{ mode: 'all', query: { … }, except: ['a3'] }     // 検索条件に一致する全件から、外した行を除く
```

「全件」のときに、すべての行の id を読み込むことはありません。件数は `総数 − 外した数` です。

| 起きたこと | 1 件ずつ選んだ行 | 全件の選択 |
| --- | --- | --- |
| ページ・並び順が変わる | 残る | 残る |
| 検索条件（`query`）が変わる | 消える（`keepAcrossQueries: true` なら残る） | **必ず消える** |
| 持ち主（`owner`。テナントなど）が変わる | **必ず消える** | **必ず消える** |

消えるのは同じ瞬間です。変わったあとの条件に、前の選択が付くことはありません。条件や持ち主を元に戻しても、消えた選択は復活しません（`createTableQuery` のページも、1 ページ目からになります）。

## サーバーの責任

`selection.request(total)` は、画面が見ていた内容を伝えるだけです。**対象と権限は、サーバーが決め直します。**

1. 操作の権限を確かめる。
2. `mode: 'all'` は `query` を確かめ、テナントと権限の範囲で検索し直して、`except` を除く。`mode: 'some'` は、id がその範囲にあるかを確かめる。
3. 件数が `expectedCount` と違えば、何もせずに返す（409 など）。画面は、もう一度確かめてもらう。
4. id の数に上限を設ける。件数が多ければ、すぐに終わらせず、ジョブにする。

相対的な日付の条件は、`resolveFilter` で日付に直したものを `query` に渡します。

## 仮想スクロールとの組み合わせ

`rowHeight` を渡すと、列の幅の変更・固定・複数の列の並べ替え・選択を、そのまま組み合わせられます。描くのは、見えている行とその前後だけです。

- **「すべての行を選択」は、`rows` に渡した行すべて**です（描いていない行も含む）。`createSelection` の「全件」は、サーバーにある行も含みます。
- 行が多いときは、並べ替えそのものに時間がかかります。数万行を超えるなら、サーバーで並べ替えます。

## 注意

- 列の定義（`columns`）は、最初に 1 回だけ読みます。変えられるのは、表示・順序・幅・固定です。
- 見出しをドラッグして列を動かすことはできません。`ColumnSettings` の「前へ」「後ろへ」を使います。
- 列のグループ・セルの結合・行の中での編集・集計の行はありません。

## Do / Don't

::dos data-table

## API

### 列

::api ManagedColumn

::api Columns

::api ColumnSettingsProps

### 並べ替え

::api SortSettingsProps

### 一覧の要求

::api TableQueryOptions

::api TableQuery

### 選択

::api SelectionOptions

::api Selection

::api SelectionBarProps
