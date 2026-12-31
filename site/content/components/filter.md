---
title: Filter Builder（検索条件）
category: 業務機能
order: 2
description: AND / OR のグループで検索条件を組み立て、検証・保存・復元・URL への変換をする（createFilter・FilterBuilder）
---

`FilterBuilder` は、項目・比べ方・値を選んで検索条件を組み立てる画面です。出てくるのは SQL ではなく、**版の付いた条件データ**（ふつうの JSON）です。`@hidemikimura/vanji-ui/filter` から読み込みます。

項目が 2〜3 個で固定なら、[Select](../select/) と [Input](../input/) を並べるほうが、利用者には簡単です。

## 使い方

::example filter/basic

::example filter/saved

## 条件データ

```json
{
  "version": 1,
  "root": {
    "match": "all",
    "items": [
      { "field": "appliedAt", "op": "during", "value": "thisMonth" },
      { "match": "any", "items": [
        { "field": "status", "op": "is", "value": "interview" },
        { "field": "score", "op": "gte", "value": 80 }
      ] }
    ]
  }
}
```

| 項目の型 | 演算子（`op`） | 値（`value`） |
| --- | --- | --- |
| `text` | `contains`・`notContains`・`startsWith`・`equals`・`notEquals` | 文字列（200 文字まで） |
| `number` | `gte`・`lte`・`gt`・`lt`・`eq`・`neq` / `between` | 数値 / `[最小, 最大]`（両端を含む） |
| `date` | `on`・`onOrAfter`・`onOrBefore` / `dateBetween` | `'2026-12-31'` / `['2026-01-01', '2026-12-31']`（両端を含む） |
| `date`（相対） | `during` / `lastDays`・`nextDays` | `today`・`yesterday`・`thisWeek`・`lastWeek`・`thisMonth`・`lastMonth`・`thisYear`・`lastYear` / 日数（今日を含む） |
| `select` | `is`・`isNot` / `anyOf`・`noneOf` | 選択肢の値 / 値の配列 |
| `multiselect` | `hasAny`・`hasAll`・`hasNone` | 値の配列 |
| すべて | `empty`・`notEmpty` | なし |

`field` は、項目の `id` です。DB の列名と同じにする必要はありません。サーバーで、許した `id` だけを列に対応づけます。

## 編集中の条件と、検索に使う条件

`filter.draft()` は編集中、`filter.applied()` は検索に使う条件です。**入力のたびには検索しません。** 「この条件で検索」（値の欄での Enter も）で確かめてから、`applied` に移ります。値が空・範囲の外などの誤りがあれば、`applied` は変わらず、誤りの欄へ移ります。

| 操作 | draft | applied |
| --- | --- | --- |
| 条件を足す・変える・消す | 変わる | そのまま（「まだ反映していません」と出る） |
| `apply()` | そのまま | 正しければ draft と同じになる。誤りがあればそのままで `false` |
| `clear()` | 空 | 空 |
| `load(data)`・保存した条件を選ぶ | 読み込んだ条件 | すべて使えるときだけ、同じになる |

## 相対的な日付

「今月」は、いつ・どの地域で数えるかで変わります。条件データには「今月」のまま保存し、**検索に使う直前に `resolveFilter` で日付の範囲に直します。**

```ts
const request = resolveFilter(filter.applied(), { now: new Date(), timeZone: 'Asia/Tokyo' });
// { field: 'appliedAt', op: 'during', value: 'thisMonth' } → { field: 'appliedAt', op: 'dateBetween', value: ['2026-12-01', '2026-12-31'] }
```

- `timeZone` は省略できません。端末の設定ではなく、業務で使う地域を渡します。週の始まりは `weekStartsOn`（既定は月曜）です。
- 一覧と一括操作には、**同じ 1 回の結果**を使います。別々に直すと、日付をまたいだときに対象が変わります。
- サーバーで直すなら、保存した条件データをそのまま送り、サーバーで同じ規則を実装します。`resolveFilter` は DOM を使わないので、Node.js でも動きます。
- 日時（時刻つき）の列と比べるときは、サーバーで「その地域の 0 時から、次の日の 0 時の手前まで」に直します。

## 読み込み・保存

- `encodeFilter` / `decodeFilter`: URL などの文字との変換です。`router.setQuery({ filter: encodeFilter(filter.applied()) })` のように使います。
- `parseFilter`: 保存した値や受け取った値を確かめます。知らない項目・演算子、選択肢に無い値、深さ・数の上限を見ます。
- `createSavedFilters` と `SavedFilterBar`: 名前を付けて保存する画面です。保存先は `{ list, save, remove }` の 3 つの関数でつなぎます。だれが見られるか・消せるかは、サーバーが決めます。

**使えない条件が 1 つでもあれば、`ok` は `false` です。** `usable` は使える条件だけを残したもので、**もとより広く一致します**。人に確かめてもらうために編集欄へ出すだけにし、そのまま検索や一括操作をしません。

上限は、条件が 20 個（`maxConditions`）、グループの深さが 3（`maxDepth`。いちばん外側が 1）です。

## サーバーの責任

画面から届く条件データは、信用しません。サーバーで、次を行います。

1. `version`・項目・演算子・値の形・深さと数の上限を確かめる（`parseFilter` を使える）。
2. 項目の `id` を、許した列に対応づける。値は必ずプレースホルダーで渡す。
3. テナントと権限の絞り込みを、**条件とは別に、いちばん外側の AND で**付ける。
4. `'@me'` のような特別な値を、ログインしている利用者に置き換える。

## 注意

- 選択肢（`options`）に無い値は、使えない条件とみなします。サーバーから読む選択肢は、**読み込めてから** `createFilter` を作ります。
- 候補が多い項目（数千人の担当者など）を、入力しながらサーバーで探すことはできません。
- 1 つの条件に「否定」のグループ（NOT）は付けられません。`isNot`・`noneOf` などを使います。

## Do / Don't

::dos filter

## API

::api FilterOptions

### 項目

::api FilterField

### Filter

::api Filter

### FilterBuilder

::api FilterBuilderProps

### 保存した条件

::api SavedFilterStore

::api SavedFilters

::api SavedFilterBarProps
