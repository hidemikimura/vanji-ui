---
title: 業務機能の見本
order: 4.7
description: 検索条件・列の設定・全件の選択・編集・離脱の確認・下書き・日時・権限を組み合わせた、複製して使える管理画面
---

[Form](../../components/form/)・[Filter Builder](../../components/filter/)・[Data Table](../../components/data-table/)・[Leave Guard](../../components/guard/)・[Access](../../components/access/)・[Draft](../../components/draft/)・[Datetime](../../components/datetime/) を、1 つの画面にまとめた見本です。通信はブラウザの中のモックです。

::example recruiting/applicants

それぞれは独立しているので、必要なものだけを使えます。検索と一覧だけの画面なら、もっと小さい [管理画面の見本](../admin/) から始めます。

| ファイル | 役目 |
| --- | --- |
| `applicants.ts` | 入口。テナント・権限・離脱の確認・ルーターを 1 つずつ作り、画面へ渡す |
| `applicant-list.ts` | 検索条件・列の設定・一覧・全件の選択・一括操作 |
| `applicant-detail.ts` | 詳細の編集・明細行・非同期の検証・保存の競合・下書き |
| `schedule.ts`・`meeting-fields.ts` | 次の面接の予定。地域の日時と確定した時点の変換と、その入力欄 |
| `new-applicant.ts` | Dialog の中のフォーム |
| `applicant-form.ts` | 検証と、API の誤りの変換 |
| `api.ts`・`match.ts` | モックのサーバー。`fetch` に差し替える |
| `data.ts`・`app-context.ts` | 型・選択肢・検索できる項目、画面どうしで共有するもの |

::source recruiting/applicant-list.ts

::source recruiting/applicant-detail.ts

::source recruiting/new-applicant.ts

::source recruiting/applicant-form.ts

::source recruiting/schedule.ts

::source recruiting/meeting-fields.ts

::source recruiting/api.ts

::source recruiting/recruiting.css

「別のタブで開く」の URL に次を付けると、うまくいかないときの動きを確かめられます。

| 指定 | 動き |
| --- | --- |
| `?delay=1500` | すべての通信を遅くする |
| `?slowEmail=applicant2@aoba.example.com` | この値の重複の確認だけを遅くする（続けて別の値を入れても、古い結果が出ない） |
| `?slowJob=sales` | この求人の重複の確認だけを遅くする（続けて求人を戻しても、古い結果が出ない） |
| `?slowTenant=minato` | このテナントの権限の取得だけを遅くする（取得中は操作できない） |
| `?fail=save` | 最初の保存を失敗させる。`list`・`bulk`・`permissions` も指定できる（`,` で並べる） |
| `?conflict=1` | 最初の保存の直前に、ほかの人が保存したことにする |

面接官に「退職者」と入れると、サーバーが項目の誤りを返します。

## 組み合わせ方の決まり

- **テナントを変えたら、画面ごと作り直します。** ルートの `render` の中で `ListPage(tenant())` のように、テナントを部品の引数にしています。行・選択・条件・入力を 1 つずつ消す書き忘れがありません。URL の条件も、切り替える前に消します。
- **切り替える前に、離脱の確認を通します。** `await guard.confirm()` が `false` なら、選択欄の表示を元に戻します。
- **一覧と一括操作には、同じ条件を使います。** 相対的な日付を直した条件を 1 つのシグナル（`resolved`）に持ち、`createTableQuery` と `createSelection` の両方に渡します。
- **フォームは、読み込めてから作ります。** 読み込む前の空の値を「保存済み」にしないためです。
- **下書きは、だれの・どのテナントの・どのレコードかを決めて残します。** 正式に保存すると消えます。開き直したときは、知らせてから復元し、ほかの人が変えた項目は、既定では上書きしません。
- **面接の予定は、確定した時点とタイムゾーンで保存します。** 画面では地域の日時で入力し、夏時間で存在しない時刻や 2 回ある時刻は、保存の前に誤りにします。
- **版（`version`）は、フォームの値に入れません。** 画面に出ない値なので、別のシグナルに持ち、保存のたびに新しくします。

## サーバーで行うこと

見本のモックは、次をまねています。本物では、必ずサーバーに実装します。

| 要求 | サーバーが確かめること |
| --- | --- |
| すべて | 利用者がそのテナントに属するか |
| 検索 | 条件データの版・項目・演算子・値・深さと数（`parseFilter`） |
| 保存・追加 | 編集の権限、画面と同じ検証、重複、版が古くないか |
| 一括操作 | 権限、対象を検索し直した結果、件数が画面と同じか |
| 権限の取得 | どのテナントの判定かを、応答に入れる |
