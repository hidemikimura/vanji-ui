---
title: Datetime（タイムゾーンのある日時）
category: 業務機能
order: 7
description: 地域を決めた日時と、確定した時点を取り違えずに、入力・変換・表示する（toInstant・formatInstant・TimeZoneSelect）
---

[Date Input](../date-input/) の値は、**タイムゾーンのない日時**です。会議や面接のように、別の地域の人と同じ瞬間を扱うときは、タイムゾーンと組にして、確定した時点に直してから保存します。`@hidemikimura/vanji-ui/datetime` から読み込みます。ブラウザの `Intl` だけで計算し、日時のライブラリや `Temporal` は要りません。

## 4 つの値

| 種類 | 形 | 使うところ | してはいけないこと |
| --- | --- | --- | --- |
| 日付だけ | `'2026-12-31'` | 誕生日・締め日・応募日 | 時差を足し引きする。`new Date('2026-12-31')` で読む |
| 地域のない日時 | `'2026-12-31T10:00'` | `DateInput({ time: true })` の値。店の営業時間など、その場所の時計どおりのもの | そのまま、別の地域と比べる・サーバーに「時点」として送る |
| 確定した時点（`Instant`） | `'2026-12-31T01:00:00.000Z'` | 保存・比較・通信。いつ起きたかの記録 | タイムゾーンを決めずに表示する |
| 地域の日時 | 地域のない日時 + `'Asia/Tokyo'` | 予定の入力と表示 | 時差（`+09:00`）や `'JST'` で地域を表す（夏時間の決まりを持たない） |

端末のタイムゾーンは、どの関数も**暗黙には使いません**。使うときは `browserTimeZone()` を渡します。

## 使い方

::example datetime/basic

例の開始時刻は、ニューヨークの夏時間が終わる日の、2 回ある時刻です。

## 変換

| したいこと | 関数 |
| --- | --- |
| 入力した日時を、確定した時点にする | `toInstant(local, timeZone)` → `{ ok: true, instant }` か `{ ok: false, reason }` |
| 確定した時点を、入力欄の値にする | `toLocalDateTime(instant, timeZone)` |
| サーバーから来た文字を読む | `parseInstant(text)`。`Z` か時差の付いたものだけを読み、UTC にそろえる。ほかは `undefined` |
| 確定した時点を表示する | `formatInstant(instant, { timeZone })`。どこの時刻かも付く |
| 日付だけ・地域のない日時を表示する | `formatLocal(value)`。時差で動かさない |
| タイムゾーンを選ばせる | `TimeZoneSelect({ value })`。名前と、その時点の時差が出る |

`Instant` は、いつも同じ長さの UTC の文字なので、`a < b` でそのまま比べられます。前後は、必ず確定した時点で比べます。

## 夏時間

`toInstant` は、時刻を黙ってずらしません。

| 時刻 | 結果 | 画面ですること |
| --- | --- | --- |
| 1 回だけある | `{ ok: true, instant }` | |
| **存在しない**（夏時間の始まりで飛ばされる） | `{ ok: false, reason: 'gap' }` | 別の時刻を入れてもらう |
| **2 回ある**（夏時間の終わりで戻る） | `{ ok: false, reason: 'ambiguous', candidates }` | どちらかを選んでもらい、`{ ambiguous: 'earlier' }` か `'later'` を渡す |
| 日時の形でない・無い日付 | `{ ok: false, reason: 'invalid' }` | |
| 知らないタイムゾーン | `{ ok: false, reason: 'time-zone' }` | |

`zoneErrorText(reason)` で、項目の誤りの文になります。

## 保存するデータ

- 起きたことの記録（作成日時など）は、確定した時点だけで足ります。
- **これからの予定は、確定した時点・タイムゾーンの両方**を保存します。編集画面で、入力したときの地域の日時に戻せます。
- 遠い先の予定では、夏時間の決まりが法律で変わることがあります。「現地の 10 時」を守るのか、「その瞬間」を守るのかを決め、前者なら地域のない日時も保存します。
- 変換の結果は、ブラウザの持つタイムゾーンの情報に従います。**サーバーでも、前後の関係と形を確かめます。**

`toLocalDateTime` は分までです。秒のある時点を入力欄に出して保存し直すと、秒は 0 になります。2 回ある時刻では、どちらかの選択も失われます。変えていない日時は、元の時点をそのまま送ります。

## ブラウザ

`Intl.supportedValuesOf`（2022 年以降のブラウザ）が要ります。使えない環境では、`zones` で一覧を渡します。

## Do / Don't

::dos datetime

## API

### 表示

::api FormatInstantOptions

### TimeZoneSelect

::api TimeZoneSelectProps

::api TimeZoneOptions
