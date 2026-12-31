---
name: vanji-ui
description: Build and edit admin / SaaS screens with vanji-ui (@hidemikimura/vanji-ui), the component library for vanji. Use this skill whenever a project depends on @hidemikimura/vanji-ui or imports from it — forms, tables, search, dialogs, tabs, tenant switching — and whenever you write, fix or test such screens. 管理画面・一覧・フォームを vanji-ui で作る・直す・テストするときに使う。
---

# vanji-ui で管理画面を作る

vanji-ui の props は、React の UI ライブラリや jimble-ui と似ていて、違います。**記憶で書かず、インストールされている版の仕様を先に読みます。**

## 1. 書く前に読む

1. `node_modules/@hidemikimura/vanji-ui/package.json` の `version` と、`node_modules/@hidemikimura/vanji/llms.txt`
2. `node_modules/@hidemikimura/vanji-ui/llms.txt`（値の渡し方・コールバック・止め方の決まりと、部品の一覧）
3. `node_modules/@hidemikimura/vanji-ui/llms/<部品>.md`（**使う部品の分をすべて**）

この Skill と食い違うときは、`node_modules` の中のものが正しいです。無ければ、`node_modules/@hidemikimura/vanji-ui/dist/types/` の型を読みます。

## 2. 画面の骨組みを選ぶ

一覧・検索・ページ送り・選択・一括操作・詳細・編集のどれかがあれば、[references/admin/](references/admin/) を写してから、項目を差し替えます。

| ファイル | 役目 | 書き換えるところ |
| --- | --- | --- |
| `members-api.ts` | 通信（モック） | 中身を `fetch` に。関数の形と `ApiError` は残す |
| `members-store.ts` | 状態と操作。最後の通信だけを使う・二重送信・テナントの切り替え | 項目と検証 |
| `members.ts` | 画面。デスクトップは右に詳細、狭い画面は Drawer | 列・項目 |
| `members.css` | 配置。トークンだけを使う | 必要なら幅 |

次のどれかがあれば、代わりに [references/recruiting/](references/recruiting/) を写します（入口は `applicants.ts`）。要らない機能は、その部分だけを消せます。

| 要るもの | 見る所 | 仕様 |
| --- | --- | --- |
| AND / OR の検索条件、保存した条件 | `applicant-list.ts` | `llms/filter.md` |
| 列の設定、複数の列の並べ替え、検索結果の全件の選択 | `applicant-list.ts` | `llms/data-table.md` |
| 項目の多い編集、明細行、重複の確認、保存の競合 | `applicant-detail.ts`・`applicant-form.ts` | `llms/form.md` |
| 保存していない変更の確認 | `applicants.ts`・`new-applicant.ts` | `llms/guard.md` |
| 権限に応じた表示 | `applicants.ts` と `AccessButton` の所 | `llms/access.md` |
| 下書きの自動保存と復元 | `applicant-detail.ts` | `llms/draft.md` |
| 面接の予定など、タイムゾーンのある日時 | `schedule.ts`・`meeting-fields.ts` | `llms/datetime.md` |

`export default` の関数が、画面の入口です。検証用の URL パラメーター（`?fail` など）は、`members-api.ts`・`api.ts` ごと無くなります。

## 3. 書くときの決まり

- 双方向の値は、シグナルを**呼ばずに**渡します（`value: name`）。オブジェクトの 1 項目は、getter と `onInput` / `onChange` を組にします。
- 一覧の行を部品にするときは、`each(rows(), row => Row(() => row), { key: 'id' })` と getter で渡します。`Row(row)` では、値を差し替えても古い表示が残ります（ビルドで `each-row-snapshot` の警告が出ます）。
- `Table` の `loading` は表示だけです。止めるには `disabled` も渡し、処理の先頭でも `if (busy()) return;` で止めます。
- 並べ替え・ページの切り出し・選択のリセットは、呼び出し側の仕事です。
- 読み込み中・空・失敗・権限なしの 4 つの表示を、必ず作ります。
- 非同期の検証（`checks`）が対象のほかの項目も使うなら、`dependsOn` に書きます。書かないと、前の組み合わせの結果のまま保存されます。
- 変更の有無・検証・サーバーの誤り・二重送信・列の設定・全件の選択・離脱の確認・権限の表示は、自分で書かずに `@hidemikimura/vanji-ui/form`・`filter`・`data-table`・`guard`・`access`・`draft`・`datetime` を使います。
- 下書き（`draft`）は、正式な保存ではありません。`fields` に秘密の値を書かず、`scope` に利用者とテナントを入れ、「保存しました」とは別に伝えます。
- `DateInput` の値には、タイムゾーンがありません。別の地域と共有する日時は `datetime` の `toInstant` で確定した時点にします。`new Date(値)` では変換しません。
- テナントの切り替えで画面を空にしても、データは分離されません。認可はサーバーの仕事です。無ければ、報告に書きます。
- レイアウトは `Stack`・`Grid` と自分の CSS（`--vj-*` のトークン）で書きます。Tailwind のクラスは効きません。

## 4. 書いたあとに確かめる

順番に行い、失敗したら直してやり直します。

1. 型検査（`tsc --noEmit`）と本番ビルド（`vite build`）。`[vanji]` で始まる警告は、実際の誤りです。0 件にします。
2. 書いた props を `llms/<部品>.md` の表と見比べます。`value: x()`・`error: x()`・`loading: x()` のような、**呼んでから渡しているところ**を検索します（型では見つかりません）。
3. 実ブラウザの操作テスト。[references/testing.md](references/testing.md) の手本を写し、少なくとも「入力 → 保存 → 閉じて開き直す」「検証の誤り → 直して保存」「連打しても 1 回」「遅い応答の順序の逆転」を確かめます。業務機能を使ったら、「非同期の検証の順序」「依存する項目だけを変えたときの検証」「全件の選択 → 除外 → 条件の変更」「離脱の確認の 3 つの答え」「下書きの保存 → 再読み込み → 復元 → 正式な保存」「端末のタイムゾーンを変えた日時」「権限の取得中とテナントの切り替え」も確かめます。
4. 開発サーバーで操作し、コンソールに `[vanji-ui]` の警告が無いことを見ます。
5. 1440px と 390px の幅で、横にはみ出さないこと、詳細がすぐ見えることを見ます。長い名前・長いエラー・0 件も入れます。
6. 報告では、自動で確かめたことと、確かめていないこと（実際の日本語入力、本物の API、スクリーンリーダーなど）を分けて書きます。
