<!-- npm run gen:ai で作ったファイル。直接は書き換えない -->

# 操作テストの手本

Playwright の例です。vanji-ui のリポジトリで、管理画面の見本（`references/admin/`）に対して実行しているテスト（`e2e/members.spec.ts`）から取り出しています。専用のヘルパーのパッケージはありません。部品は本物の `<input>`・`<select>`・`<table>`・`<dialog>` と ARIA の役割でできているので、Playwright の標準のロケーターで操作できます。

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
| 誤りの文言 | `expect(input).toHaveAccessibleDescription(/…/)`（表示だけでなく、結び付きも確かめる） |

`Table` の `disabled` と `Button` の `loading` は `aria-disabled` です。`toBeDisabled()` / `toBeEnabled()` で判定できます。`click()` は使えるようになるまで待ちますが、**`press()` は待ちません。** 先に `toBeEnabled()` を確かめます。

以下の例は、次の短い関数を使います。

```ts
const table = (page: Page) => page.getByRole('table', { name: 'メンバー' });
const memberRow = (page: Page, email: string) => table(page).getByRole('row').filter({ hasText: email });
const detail = (page: Page) => page.getByRole('complementary', { name: 'メンバーの詳細' });
const keyword = (page: Page) => page.getByLabel('名前・メールアドレス');

/** 開いて、最初の一覧が出るまで待つ。 */
const open = async (page: Page, query = '') => {
  await page.goto(PAGE + query);
  await expect(memberRow(page, 'member1@aoba')).toBeVisible();
  await expect(page.getByText('46 名', { exact: true })).toBeVisible();
};
const openMember = async (page: Page, name: string) => {
  await table(page).getByRole('button', { name, exact: true }).first().click();
  await expect(page.getByLabel('メモ')).toBeVisible();
};
```

## 入力 → 保存 → 閉じて開き直す

入力した値が状態に届いているかは、画面の入力欄を見ただけでは分かりません（固定値を渡した入力欄にも、打った文字は残ります）。必ず、保存して、閉じて、開き直します。

```ts
await openMember(page, '佐藤 花子');
// fill は値を一度に入れるだけなので、入力の経路はキー入力（pressSequentially）で確かめる
await page.getByRole('textbox', { name: '名前', exact: true }).clear();
await page.getByRole('textbox', { name: '名前', exact: true }).pressSequentially('佐藤 華子');
await page.getByLabel('メモ').pressSequentially('4 月から人事へ');
await page.getByLabel('権限').last().selectOption('admin');
await page.getByRole('button', { name: '保存する' }).click();
await expect(page.getByText('佐藤 華子 さんを保存しました')).toBeVisible();

// 画面の入力欄に残っているだけではないことを、閉じて読み直して確かめる
await detail(page).getByRole('button', { name: '閉じる' }).click();
await openMember(page, '佐藤 華子');
await expect(page.getByRole('textbox', { name: '名前', exact: true })).toHaveValue('佐藤 華子');
await expect(page.getByLabel('メモ')).toHaveValue('4 月から人事へ');
await expect(page.getByLabel('権限').last()).toHaveValue('admin');
```

## 検証の誤り → 直して保存

```ts
const email = page.getByRole('textbox', { name: 'メールアドレス', exact: true });
await email.fill('member2');
await page.getByRole('button', { name: '保存する' }).click();
await expect(email).toHaveAttribute('aria-invalid', 'true');
await expect(email).toBeFocused();
await expect(email).toHaveAccessibleDescription(/メールアドレスの形で入力してください/);

// サーバーが断った誤り（重複）。別の値に直すと消える
await email.fill('member3@aoba.example.com');
await page.getByRole('button', { name: '保存する' }).click();
await expect(email).toHaveAccessibleDescription(/ほかのメンバーが使っています/);
await email.fill('hanako@aoba.example.com');
await expect(email).not.toHaveAttribute('aria-invalid', 'true');
await page.getByRole('button', { name: '保存する' }).click();
await expect(memberRow(page, 'hanako@aoba.example.com')).toBeVisible();
```

## 二重送信

```ts
await page.getByLabel('メモ').fill('二重送信');
const save = page.getByRole('button', { name: '保存する' });
await save.dblclick();
await expect(save).toHaveAttribute('aria-busy', 'true');
// ボタンを通らない送信（Enter）も試す
await page.getByRole('textbox', { name: '名前', exact: true }).press('Enter');
await expect(page.getByText('さんを保存しました')).toBeVisible();
await expect(save).not.toHaveAttribute('aria-busy', 'true');
// 版は、保存 1 回につき 1 増える
await expect(detail(page).getByRole('definition').nth(1)).toHaveText('2');
```

## 遅い応答の順序の逆転

```ts
await keyword(page).fill('佐藤'); // 応答が 1.5 秒かかる
await page.waitForTimeout(400); // 待ち時間（250ms）を過ぎて、通信が始まるまで
await keyword(page).fill('鈴木');
await expect(memberRow(page, 'member3@aoba')).toBeVisible();
await page.waitForTimeout(1600); // 遅い応答が届くはずの時刻を過ぎるまで
await expect(table(page).getByRole('button', { name: /佐藤/ })).toHaveCount(0);
await expect(memberRow(page, 'member3@aoba')).toBeVisible();
```

## 表の並べ替え・ページ・選択

```ts
const emailHeader = table(page).getByRole('columnheader', { name: 'メールアドレス' });
await emailHeader.getByRole('button').click();
await expect(emailHeader).toHaveAttribute('aria-sort', 'ascending');
await expect(emailHeader.getByRole('button')).toBeEnabled(); // 読み込み中は並べ替えられない
await emailHeader.getByRole('button').press('Enter');
await expect(emailHeader).toHaveAttribute('aria-sort', 'descending');
await expect(table(page).getByRole('row').nth(1)).toContainText('member46@');

await table(page).getByRole('checkbox', { name: '伊藤 美咲 を選択' }).check();
await expect(page.getByText('（1 名を選択）')).toBeVisible();
await page.getByRole('navigation', { name: 'ページネーション' }).getByRole('button', { name: '次のページ' }).click();
await expect(page.getByText('46 件中 11〜20 件')).toBeVisible();
await expect(page.getByText(/名を選択/)).toBeHidden();
```

## 表の操作の抑止と、解除のあと

```ts
const header = table(page).getByRole('columnheader', { name: '名前' });
const sort = header.getByRole('button');
const selectAll = table(page).getByRole('checkbox', { name: 'すべての行を選択' });
await sort.click(); // 並べ替えの通信が始まる
await expect(selectAll).toBeDisabled(); // aria-disabled も「無効」と判定される
await page.keyboard.press('Enter'); // フォーカスは見出しのボタンに残っているが、並び順は変わらない
await selectAll.focus();
await page.keyboard.press('Space');
await expect(selectAll).not.toBeChecked();

await expect(selectAll).toBeEnabled();
await expect(selectAll).toBeFocused();
await expect(header).toHaveAttribute('aria-sort', 'ascending');
await page.keyboard.press('Space');
await expect(page.getByText('（10 名を選択）')).toBeVisible();
```

## テナントの切り替え

```ts
await openMember(page, '佐藤 花子');
await table(page).getByRole('checkbox', { name: '山田 太郎 を選択' }).check();
await page.getByLabel('メモ').fill('青葉商事だけのメモ');

const tenant = page.getByLabel('テナント');
await tenant.selectOption({ label: '港北システム' });
const confirm = page.getByRole('alertdialog', { name: '変更を破棄しますか？' });
await confirm.getByRole('button', { name: '編集を続ける' }).click();
await expect(tenant).toHaveValue('aoba'); // 断ったので、選択欄も元のまま
await expect(page.getByLabel('メモ')).toHaveValue('青葉商事だけのメモ');

await tenant.selectOption({ label: '港北システム' });
await confirm.getByRole('button', { name: '破棄する' }).click();
// 応答を待たずに、すぐ消えていること
expect(await page.getByText('@aoba.example.com').count()).toBe(0);
expect(await page.getByLabel('メモ').count()).toBe(0);
await expect(page.getByText('18 名', { exact: true })).toBeVisible();
await expect(page.getByText(/名を選択/)).toBeHidden();
await openMember(page, '佐藤 花子');
await expect(page.getByLabel('メモ')).toHaveValue('');
await expect(page.getByRole('textbox', { name: 'メールアドレス', exact: true })).toHaveValue('member2@kohoku.example.com');
```

## モバイル

```ts
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
expect(await overflow()).toBe(0);
await table(page).getByRole('button', { name: '佐藤 花子' }).first().click();
const drawer = page.getByRole('dialog', { name: 'メンバーの詳細' });
await expect(drawer.getByRole('textbox', { name: '名前', exact: true })).toBeInViewport();
await drawer.getByLabel('メモ').fill('スマートフォンから');
await drawer.getByRole('button', { name: '保存する' }).click();
await expect(page.getByText('さんを保存しました')).toBeVisible();
await page.keyboard.press('Escape');
await expect(drawer).toBeHidden();
expect(await overflow()).toBe(0);
```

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
