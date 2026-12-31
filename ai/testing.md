# 操作テストの手本

Playwright の例です。vanji-ui のリポジトリで、管理画面の見本（`references/admin/` と `references/recruiting/`）に対して実行しているテスト（`e2e/`）から取り出しています。専用のヘルパーのパッケージはありません。部品は本物の `<input>`・`<select>`・`<table>`・`<dialog>` と ARIA の役割でできているので、Playwright の標準のロケーターで操作できます。

## 要素の選び方

role と名前で選びます。`vj-` のクラスや DOM の並びには頼りません（版が変わると変わります）。

| 部品 | ロケーター |
| --- | --- |
| Input・Textarea（Field で包む） | `getByLabel('メモ')`。似た名前があるときは `getByRole('textbox', { name: '名前', exact: true })`。「必須」の印は名前に入らない |
| Select | `getByLabel('権限').selectOption('admin')`（ネイティブの `<select>`） |
| Combobox | `getByRole('combobox', { name })` に入力 → `getByRole('option', { name })` をクリック |
| DateInput | `getByLabel(…).fill('2026-12-31')` → `press('Enter')`（確定で値が入る） |
| Checkbox | `getByRole('checkbox', { name }).check()` |
| Switch・RadioGroup | **見える文字を押す**: `getByText('お急ぎ便', { exact: true }).click()`。状態は `expect(getByRole('radio', { name: /お急ぎ便/ })).toBeChecked()`（Switch は `'switch'`）。本物の入力欄は見えないように重ねてあるので、`getByRole('radio').check()` では押せない。キーボードなら `focus()` してから `press('Space')` |
| Tabs | `getByRole('tab', { name }).click()`、中身は `getByRole('tabpanel', { name })` |
| Table の行 | `getByRole('table', { name }).getByRole('row').filter({ hasText })` |
| Table の行の選択 | `getByRole('checkbox', { name: '（rowHeader の値） を選択' })`、全体は `すべての行を選択` |
| Table の並べ替え | `getByRole('columnheader', { name }).getByRole('button')`、結果は `aria-sort` |
| Dialog・Drawer | `getByRole('dialog', { name })`、`alert: true` は `getByRole('alertdialog', …)` |
| 検索条件（FilterBuilder） | `getByRole('group', { name: '条件 1' })` の中の `getByLabel('項目')`・`getByLabel('比べ方')`。値は型に合う役割 |
| 列の幅 | `getByRole('separator', { name: '名前 の列の幅' })` に `focus()` → `press('ArrowRight')`、結果は `aria-valuenow` |
| 離脱の確認 | `getByRole('alertdialog', { name: '保存していない変更があります' })` |
| 権限で押せないボタン | `toBeDisabled()` と `toHaveAccessibleDescription(/理由/)`。`focus()` はできる |
| 誤りの文言 | `expect(input).toHaveAccessibleDescription(/…/)`（表示だけでなく、結び付きも確かめる） |

`Table` の `disabled` と `Button` の `loading` は `aria-disabled` です。`toBeDisabled()` / `toBeEnabled()` で判定できます。`click()` は使えるようになるまで待ちますが、**`press()` は待ちません。** 先に `toBeEnabled()` を確かめます。

以下の例は、次の短い関数を使います。

::region helpers

## 入力 → 保存 → 閉じて開き直す

入力した値が状態に届いているかは、画面の入力欄を見ただけでは分かりません（固定値を渡した入力欄にも、打った文字は残ります）。必ず、保存して、閉じて、開き直します。

::region save-and-reopen

## 検証の誤り → 直して保存

::region validation

## 二重送信

::region double-submit

## 遅い応答の順序の逆転

::region out-of-order

## 表の並べ替え・ページ・選択

::region table

## 表の操作の抑止と、解除のあと

::region table-disabled

## テナントの切り替え

::region tenant-switch

## 業務機能

ここからは `references/recruiting/` に対するテストです。次の短い関数を使います。

::region recruiting-helpers

### 明細行のあるフォームの保存と、開き直し

::region form-save-and-reopen

### 非同期の検証の順序

::region async-check-order

### ほかの項目に依存する、非同期の検証

::region dependent-check

### 検索条件・URL からの復元

::region filter-search

### 検索条件に一致する全件の選択と、除外

::region select-all-matching

### 離脱の確認（画面の移動・戻る・テナントの切り替え）

::region leave-guard

### タブの再読み込み

::region before-unload

### 下書きの復元

下書きと予定のテストでは、次の関数を使います。変更を残して開き直すので、先に `page.on('dialog', dialog => void dialog.accept())` を付けておきます。

::region draft-helpers

::region draft-restore

ほかのテナント・ほかのレコードに出ないこと、サーバーの値が変わった項目を上書きしないことも確かめます。

### タイムゾーンのある日時

端末のタイムゾーンを変えて（`test.use({ timezoneId: 'America/New_York' })`）、同じ結果になることを確かめます。`meeting`・`start`・`end` は、次の面接の欄です。

::region meeting-dst

### 権限の取得中と、テナントの切り替え

::region access-while-switching

## モバイル

::region mobile

## 日本語入力（IME）

| 範囲 | 確かめ方 |
| --- | --- |
| 変換中の文字で値が壊れない・確定した文字が値に入る・変換を確定する Enter で送信や選択が起きない | 自動。Chromium の CDP（`Input.imeSetComposition` → `Input.insertText`）で変換を再現する。変換中のイベントと文字の差し替えまでは本物と同じ経路を通る |
| 実際の IME の候補の窓、変換キーの操作、macOS の Safari・Windows・スマートフォンの日本語入力 | **手動。** 自動テストが通っても、保証にはならない |

`fill()` と `pressSequentially()` は、変換を通りません。Chromium では次のように書けます。

```ts
const cdp = await page.context().newCDPSession(page);
await page.getByLabel('名前').focus();
await cdp.send('Input.imeSetComposition', { text: 'やまだ', selectionStart: 3, selectionEnd: 3 });
await cdp.send('Input.insertText', { text: '山田' }); // 確定
await expect(page.getByLabel('名前')).toHaveValue('山田');
```

自分で `@input` や `keydown` を扱うときは、変換中（`event.isComposing`、Safari の確定の Enter は `keyCode === 229`）の Enter では、送信や選択をしません。`isComposing` の間の `input` を捨てるなら、`compositionend` で値を読み直します（捨てたままだと、確定した文字を取りこぼします）。

手動で確かめるときは、「名前の欄で変換 → Enter で確定（送信されない）→ 続けて入力 → 保存 → 開き直す」を、対象のブラウザで行います。
