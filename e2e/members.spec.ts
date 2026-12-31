// 管理画面の見本（site/examples/admin）の操作テスト。操作は role と名前だけで行い、部品の内部のクラスには頼らない。
// 「#region 名前」の部分は、skills/vanji-ui/references/testing.md に操作の手本として載る（npm run gen:ai）。
import { expect, test, type Page } from '@playwright/test';

const PAGE = '/frames/admin/members/';

// #region helpers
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
// #endregion

test('入力 → 保存 → 閉じて開き直しても、保存した値が出る', async ({ page }) => {
  await open(page);
  // #region save-and-reopen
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
  // #endregion
});

test('検証の誤り → 直して保存できる', async ({ page }) => {
  await open(page);
  await openMember(page, '佐藤 花子');
  // #region validation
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
  // #endregion
});

test('保存に失敗しても入力が残り、もう一度保存できる', async ({ page }) => {
  await open(page, '?fail=save');
  await openMember(page, '佐藤 花子');
  await page.getByLabel('メモ').fill('消えてはいけないメモ');
  await page.getByRole('button', { name: '保存する' }).click();
  await expect(page.getByRole('alert').filter({ hasText: '保存できませんでした' })).toBeVisible();
  await expect(page.getByLabel('メモ')).toHaveValue('消えてはいけないメモ');
  await page.getByRole('button', { name: '保存する' }).click();
  await expect(page.getByText('さんを保存しました')).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: '保存できませんでした' })).toBeHidden();
});

test('保存中に何度送信しても、保存は 1 回だけ', async ({ page }) => {
  await open(page, '?delay=600');
  await openMember(page, '佐藤 花子');
  // #region double-submit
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
  // #endregion
});

test('遅い検索の応答が後から届いても、新しい結果のまま', async ({ page }) => {
  await open(page, '?slowKeyword=佐藤');
  // #region out-of-order
  await keyword(page).fill('佐藤'); // 応答が 1.5 秒かかる
  await page.waitForTimeout(400); // 待ち時間（250ms）を過ぎて、通信が始まるまで
  await keyword(page).fill('鈴木');
  await expect(memberRow(page, 'member3@aoba')).toBeVisible();
  await page.waitForTimeout(1600); // 遅い応答が届くはずの時刻を過ぎるまで
  await expect(table(page).getByRole('button', { name: /佐藤/ })).toHaveCount(0);
  await expect(memberRow(page, 'member3@aoba')).toBeVisible();
  // #endregion
});

test('並べ替え・ページ送り・絞り込みと、選択のリセット', async ({ page }) => {
  await open(page);
  // #region table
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
  // #endregion

  await page.getByLabel('状態').selectOption('suspended');
  await expect(page.getByText('7 名', { exact: true })).toBeVisible();
  await expect(page.getByText('7 件中 1〜7 件')).toBeVisible();
  await keyword(page).fill('該当しない');
  await expect(table(page).getByText('条件に合うメンバーはいません')).toBeVisible();
  await page.getByRole('button', { name: '条件をクリア' }).click();
  await expect(page.getByText('46 名', { exact: true })).toBeVisible();
  await expect(keyword(page)).toHaveValue('');
});

test('一括操作: 失敗したら選択が残り、やり直せる', async ({ page }) => {
  await open(page, '?fail=bulk');
  await table(page).getByRole('checkbox', { name: 'すべての行を選択' }).check();
  await expect(page.getByText('（10 名を選択）')).toBeVisible();
  const run = async () => {
    await page.getByRole('button', { name: '利用停止にする' }).first().click();
    await page.getByRole('alertdialog').getByRole('button', { name: '利用停止にする' }).click();
    await expect(page.getByRole('alertdialog')).toBeHidden();
  };
  await run();
  await expect(page.getByRole('alert').filter({ hasText: '利用停止にできませんでした' })).toBeVisible();
  await expect(page.getByText('（10 名を選択）')).toBeVisible();
  await run();
  await expect(page.getByText('10 名を利用停止にしました')).toBeVisible();
  await expect(table(page).getByText('利用停止')).toHaveCount(10);
  await expect(page.getByText(/名を選択/)).toBeHidden();
});

test('テナントを切り替えると、前の行・選択・条件・詳細・入力が残らない', async ({ page }) => {
  await open(page, '?delay=500');
  // #region tenant-switch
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
  // #endregion
});

test('前のテナントの詳細の応答が、切り替えたあとに届いても出ない', async ({ page }) => {
  await open(page, '?delay=700');
  await table(page).getByRole('button', { name: '佐藤 花子' }).first().click();
  await page.getByLabel('テナント').selectOption({ label: '港北システム' });
  await expect(page.getByText('18 名', { exact: true })).toBeVisible();
  await page.waitForTimeout(800);
  await expect(page.getByText('メンバーを選んでください')).toBeVisible();
});

test('読み込み中・空・エラー・権限不足・閲覧のみの表示', async ({ page }) => {
  await page.goto(`${PAGE}?delay=600&fail=list`);
  await expect(page.getByText('読み込み中…')).toBeVisible();
  await expect(page.getByRole('heading', { name: '読み込めませんでした' })).toBeVisible();
  await page.getByRole('button', { name: 'もう一度読み込む' }).click();
  await expect(page.getByText('46 名', { exact: true })).toBeVisible();

  const tenant = page.getByLabel('テナント');
  await tenant.selectOption({ label: '北斗物流（権限なし）' });
  await expect(page.getByRole('heading', { name: '表示する権限がありません' })).toBeVisible();
  await expect(table(page)).toHaveCount(0);
  await tenant.selectOption({ label: '新設テナント（0 名）' });
  await expect(table(page).getByText('メンバーはまだいません')).toBeVisible();
  await tenant.selectOption({ label: 'みなと監査（閲覧のみ）' });
  await openMember(page, '佐藤 花子');
  await expect(page.getByText('このテナントでは閲覧だけができます')).toBeVisible();
  await expect(page.getByRole('button', { name: '保存する' })).toHaveCount(0);
  await expect(page.getByLabel('メモ')).toHaveAttribute('readonly', '');
});

test('読み込み中は表の操作が止まり、フォーカスを残したまま戻る', async ({ page }) => {
  await open(page, '?delay=900');
  // #region table-disabled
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
  // #endregion
});

test('モバイル: 詳細は一覧に重ねて出て、横にはみ出さない', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  // #region mobile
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
  // #endregion
});

test('編集中に画面の幅が変わっても、入力は消えない', async ({ page }) => {
  await open(page);
  await openMember(page, '佐藤 花子');
  await page.getByLabel('メモ').fill('書きかけ');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('dialog', { name: 'メンバーの詳細' }).getByLabel('メモ')).toHaveValue('書きかけ');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(detail(page).getByLabel('メモ')).toHaveValue('書きかけ');
});
