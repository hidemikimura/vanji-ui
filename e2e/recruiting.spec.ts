// 業務機能の見本（site/examples/recruiting）の操作テスト。操作は role と名前だけで行う。
// 「#region 名前」の部分は、skills/vanji-ui/references/testing.md に操作の手本として載る（npm run gen:ai）。
import { expect, test, type Page } from '@playwright/test';

const PAGE = '/frames/recruiting/applicants/';

// #region recruiting-helpers
const table = (page: Page) => page.getByRole('table', { name: '応募者' });
const total = (page: Page, text: string) => page.getByText(text, { exact: true });
const leaveDialog = (page: Page) => page.getByRole('alertdialog', { name: '保存していない変更があります' });
const saveButton = (page: Page) => page.getByRole('button', { name: '保存する' });

/** 開いて、最初の一覧が出るまで待つ。 */
const open = async (page: Page, query = '', count = '137 件') => {
  await page.goto(PAGE + query);
  await expect(total(page, count)).toBeVisible();
};
const openFirst = async (page: Page) => {
  await table(page).getByRole('link').first().click();
  await expect(page.getByLabel('メモ')).toBeVisible();
};
// #endregion

const switchTenant = (page: Page, name: string) => page.getByLabel('テナント', { exact: true }).selectOption({ label: name });
const addCondition = async (page: Page, field: string, operator: string) => {
  await page.getByRole('button', { name: '条件を追加' }).last().click();
  const row = page.getByRole('group', { name: /^条件 \d+$/ }).last();
  await row.getByLabel('項目').selectOption({ label: field });
  await row.getByLabel('比べ方').selectOption({ label: operator });
  return row;
};
const search = (page: Page) => page.getByRole('button', { name: 'この条件で検索' }).click();

const problems: string[] = [];
/** Playwright が Firefox を動かすための内部のスクリプト。ここから出た警告は、見本の問題ではない。 */
const PLAYWRIGHT_INTERNAL = 'chrome://juggler/';
test.beforeEach(({ page }) => {
  problems.length = 0;
  page.on('pageerror', error => problems.push(error.message));
  page.on('console', message => ['error', 'warning'].includes(message.type()) && !message.text().includes(PLAYWRIGHT_INTERNAL) && problems.push(message.text()));
});
test.afterEach(() => expect(problems).toEqual([]));

test('明細行を足して保存し、一覧から開き直しても、保存した値が出る', async ({ page }) => {
  await open(page);
  // #region form-save-and-reopen
  await openFirst(page);
  await page.getByLabel('メモ').pressSequentially('一次面接は良好');
  await page.getByRole('button', { name: '面接を追加' }).click();
  const added = page.getByRole('group', { name: '面接 3' });
  await added.getByLabel('日付', { exact: true }).fill('2026/05/01');
  await added.getByLabel('面接官').pressSequentially('高橋');
  await added.getByLabel('点数').pressSequentially('90');
  // 並べ替えても、入力した値は行と一緒に動く
  await added.getByRole('button', { name: '面接 3 を上へ' }).click();
  await expect(page.getByRole('group', { name: '面接 2' }).getByLabel('面接官')).toHaveValue('高橋');
  await page.getByRole('button', { name: '面接 1 を削除' }).click();
  await saveButton(page).click();
  await expect(page.getByText(/さんを保存しました/)).toBeVisible();
  await expect(saveButton(page)).toBeDisabled();

  // 保存した後は、確認なしで移動できる。開き直して、サーバーの値を確かめる
  await page.getByRole('button', { name: /一覧へ戻る/ }).click();
  await openFirst(page);
  await expect(page.getByLabel('メモ')).toHaveValue('一次面接は良好');
  await expect(page.getByRole('group', { name: /^面接 \d$/ })).toHaveCount(2);
  await expect(page.getByRole('group', { name: '面接 1' }).getByLabel('面接官')).toHaveValue('高橋');
  await expect(page.getByRole('group', { name: '面接 2' }).getByLabel('面接官')).toHaveValue('鈴木');
  // #endregion
});

test('画面の検証とサーバーの検証の誤りが、その行の項目に出て、直すと保存できる', async ({ page }) => {
  await open(page);
  await openFirst(page);
  const second = page.getByRole('group', { name: '面接 2' });
  await second.getByLabel('点数').fill('200');
  await saveButton(page).click();
  await expect(second.getByLabel('点数')).toBeFocused();
  await expect(second.getByLabel('点数')).toHaveAccessibleDescription(/0 〜 100 で入力/);

  await second.getByLabel('点数').fill('80');
  await second.getByLabel('面接官').fill('退職者');
  await saveButton(page).click();
  await expect(second.getByLabel('面接官')).toHaveAccessibleDescription(/もう選べません/);
  // サーバーの誤りは、行を並べ替えても同じ行に付いて動く
  await page.getByRole('button', { name: '面接 2 を上へ' }).click();
  const first = page.getByRole('group', { name: '面接 1' });
  await expect(first.getByLabel('面接官')).toHaveAccessibleDescription(/もう選べません/);
  await first.getByLabel('面接官').fill('田中');
  await saveButton(page).click();
  await expect(page.getByText(/さんを保存しました/)).toBeVisible();
});

test('メールアドレスの確認の応答が前後しても、最後の値の結果だけが出る', async ({ page }) => {
  // #region async-check-order
  // applicant2 の確認だけを遅くする。続けて使える値に直すと、遅れて届く「使われています」は捨てられる
  await open(page, '?slowEmail=applicant2@aoba.example.com');
  await openFirst(page);
  const email = page.getByLabel('メールアドレス');
  await email.fill('applicant2@aoba.example.com');
  await page.waitForTimeout(600); // 遅い確認が始まるまで
  await email.fill('free@example.com');
  await email.blur();
  await page.waitForTimeout(2000); // 遅い応答が届くはずの時間が過ぎるまで
  await expect(email).toHaveAccessibleDescription('');
  await saveButton(page).click();
  await expect(page.getByText(/さんを保存しました/)).toBeVisible();
  // #endregion
});

test('求人だけを変えても、メールアドレスを確かめ直し、誤りがあるあいだは保存しない', async ({ page }) => {
  // #region dependent-check
  // applicant1 は「Web エンジニア」、applicant4 は「法人営業」に応募している
  await open(page);
  await openFirst(page);
  const email = page.getByLabel('メールアドレス');
  const job = page.getByLabel('応募した求人');
  await email.fill('applicant4@aoba.example.com');
  await email.blur();
  await expect(page.getByText('確認しています…')).toBeHidden();
  await expect(email).toHaveAccessibleDescription(''); // いまの求人では使われていない

  await job.selectOption({ label: '法人営業' }); // メールアドレスは変えない
  await expect(email).toHaveAccessibleDescription(/同じ求人のほかの応募者/);
  await saveButton(page).click();
  await expect(email).toBeFocused();
  await expect(page.getByText(/さんを保存しました/)).toHaveCount(0);

  await email.fill('free@example.com');
  await saveButton(page).click();
  await expect(page.getByText(/さんを保存しました/)).toBeVisible();
  // #endregion
});

test('依存する項目を変えて戻したとき、遅れて届いた古い確認の結果は使わない', async ({ page }) => {
  await open(page, '?slowJob=sales');
  await openFirst(page);
  const email = page.getByLabel('メールアドレス');
  const job = page.getByLabel('応募した求人');
  await email.fill('applicant4@aoba.example.com');
  await job.selectOption({ label: '法人営業' });
  await page.waitForTimeout(600); // 遅い確認が始まるまで
  await job.selectOption({ label: 'Web エンジニア' });
  await email.blur();
  await page.waitForTimeout(2000); // 遅い応答が届くはずの時間が過ぎるまで
  await expect(email).toHaveAccessibleDescription('');
  await saveButton(page).click();
  await expect(page.getByText(/さんを保存しました/)).toBeVisible();
});

test('保存に失敗しても入力は残り、連打しても 1 回だけ保存する', async ({ page }) => {
  await open(page, '?fail=save');
  await openFirst(page);
  await page.getByLabel('メモ').fill('残る入力');
  await saveButton(page).click();
  await expect(page.getByText(/サーバーに接続できませんでした/)).toBeVisible();
  await expect(page.getByLabel('メモ')).toHaveValue('残る入力');
  await saveButton(page).dblclick();
  await expect(page.getByText(/さんを保存しました/)).toHaveCount(1);
});

test('ほかの人が先に保存していたら、最新を取り込んで、自分の変更を残したまま保存できる', async ({ page }) => {
  await open(page, '?conflict=1');
  await openFirst(page);
  await page.getByLabel('名前').fill('山田 次郎');
  await saveButton(page).click();
  await expect(page.getByText('ほかの人が先に保存しました。')).toBeVisible();
  await page.getByRole('button', { name: '最新の内容を取り込む' }).click();
  await expect(page.getByLabel('メモ')).toHaveValue('ほかの人が書いたメモ');
  await expect(page.getByLabel('名前')).toHaveValue('山田 次郎');
  await saveButton(page).click();
  await expect(page.getByText('山田 次郎 さんを保存しました')).toBeVisible();
});

test('条件を組み立てて検索し、URL から元に戻り、名前を付けて保存・呼び出しできる', async ({ page }) => {
  await open(page);
  // #region filter-search
  const status = await addCondition(page, 'ステータス', '… のどれか');
  await status.getByRole('combobox', { name: '値' }).click();
  await page.getByRole('option', { name: '未対応' }).click();
  await page.getByRole('option', { name: '面接' }).click();
  await page.keyboard.press('Escape');
  const score = await addCondition(page, '評価', '… 以上');
  await search(page);
  // 値が空のままでは検索せず、誤りの欄へ移る
  await expect(score.getByRole('spinbutton')).toBeFocused();
  await expect(score.getByRole('spinbutton')).toHaveAccessibleDescription('値を入れてください');
  await score.getByRole('spinbutton').pressSequentially('60');
  await page.keyboard.press('Enter');
  await expect(total(page, '137 件')).toHaveCount(0);
  const found = await page.getByText(/^\d+ 件$/).first().textContent();
  await page.reload();
  await expect(total(page, found!)).toBeVisible();
  await expect(page.getByRole('spinbutton')).toHaveValue('60');
  // #endregion

  await page.getByRole('textbox', { name: '保存する名前' }).fill('要確認');
  await page.getByRole('button', { name: 'いまの条件を保存' }).click();
  await expect(page.getByLabel('保存した条件', { exact: true })).toBeEnabled();
  await page.getByRole('button', { name: '条件をクリア' }).click();
  await expect(total(page, '137 件')).toBeVisible();
  await page.getByLabel('保存した条件', { exact: true }).selectOption({ label: '要確認' });
  await expect(total(page, found!)).toBeVisible();
});

test('入れ子の OR と、今月・自分の条件で検索できる', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'グループを追加' }).first().click();
  const group = page.getByRole('group', { name: '条件グループ 1' });
  const first = group.getByRole('group', { name: '条件 1' });
  await first.getByLabel('項目').selectOption({ label: '応募日' });
  await first.getByLabel('比べ方').selectOption({ label: '次の期間: …' });
  await first.getByLabel('値').selectOption({ label: '今月' });
  await group.getByRole('button', { name: '条件を追加' }).click();
  const second = group.getByRole('group', { name: '条件 2' });
  await second.getByLabel('項目').selectOption({ label: '担当者' });
  await second.getByLabel('値').selectOption({ label: '自分' });
  await search(page);
  await expect(total(page, '137 件')).toHaveCount(0);
  await expect(table(page).getByRole('link').first()).toBeVisible();
});

test('一致する全件を選び、別のページで除外し、サーバーが同じ件数を変える', async ({ page }) => {
  await open(page);
  // #region select-all-matching
  await page.getByRole('checkbox', { name: 'すべての行を選択' }).click();
  await expect(page.getByText('20 件を選択中')).toBeVisible();
  await page.getByRole('button', { name: '検索条件に一致する 137 件すべてを選択' }).click();
  await page.getByRole('button', { name: '2 ページ目', exact: true }).click();
  await expect(page.getByText('137 件中 21〜40 件')).toBeVisible();
  // ページを移っても選ばれている。1 件だけ外す
  await table(page).getByRole('checkbox').nth(1).click();
  await expect(page.getByText('検索条件に一致する 136 件を選択中（1 件を除外）')).toBeVisible();
  await page.getByRole('button', { name: 'ステータスを変更' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '変更する' }).click();
  await expect(page.getByText('136 件を「不採用」にしました')).toBeVisible();
  await expect(page.getByText(/選択中/)).toHaveCount(0);
  // #endregion
});

test('検索条件を変えると、選択が消える', async ({ page }) => {
  await open(page);
  await page.getByRole('checkbox', { name: 'すべての行を選択' }).click();
  await page.getByRole('button', { name: '検索条件に一致する 137 件すべてを選択' }).click();
  const name = await addCondition(page, '名前', '… を含む');
  await name.getByRole('textbox').fill('山田');
  await search(page);
  await expect(total(page, '137 件')).toHaveCount(0);
  await expect(page.getByText(/選択中/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'ステータスを変更' })).toBeDisabled();
});

test('列の幅・表示・順序を変えると、再読み込みしても残り、固定した列は横に動かしても見える', async ({ page }) => {
  await open(page);
  const handle = page.getByRole('separator', { name: '名前 の列の幅' });
  await handle.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow', '224');
  // マウスでも変えられる
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + 3, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + 43, box.y + 8, { steps: 4 });
  await page.mouse.up();
  await expect(handle).toHaveAttribute('aria-valuenow', '264');

  await page.getByRole('button', { name: '表の設定' }).click();
  await page.getByRole('checkbox', { name: 'メールアドレス' }).click();
  await page.getByRole('checkbox', { name: 'タグ' }).click();
  await page.getByRole('button', { name: '担当者 を前へ' }).click();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  const headers = table(page).getByRole('columnheader');
  await expect(headers.nth(2)).toContainText('担当者');
  await page.reload();
  await expect(headers.nth(2)).toContainText('担当者');
  await expect(headers.filter({ hasText: 'メールアドレス' })).toHaveCount(0);
  await expect(headers.filter({ hasText: 'タグ' })).toHaveCount(1);
  await expect(handle).toHaveAttribute('aria-valuenow', '264');

  await page.setViewportSize({ width: 600, height: 900 });
  const name = table(page).getByRole('row').nth(1).getByRole('cell').nth(1);
  const before = (await name.boundingBox())!.x;
  await table(page).getByRole('columnheader', { name: /応募日/ }).scrollIntoViewIfNeeded();
  await expect.poll(async () => page.evaluate(() => [...document.querySelectorAll('*')].some(el => el.querySelector('table') && el.scrollLeft > 0))).toBe(true);
  expect(Math.abs((await name.boundingBox())!.x - before)).toBeLessThan(60);
  // 固定した列が、流れてきた列の下に隠れない
  const link = name.getByRole('link');
  const linkBox = (await link.boundingBox())!;
  expect(await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName, [linkBox.x + 5, linkBox.y + 5])).toBe('A');
});

test('Shift を押して 2 つ目の列でも並べ替えられる（キーボードでも）', async ({ page }) => {
  await open(page);
  const header = (name: string) => table(page).getByRole('columnheader', { name: new RegExp(name) });
  await header('ステータス').getByRole('button').click();
  await header('評価').getByRole('button').click({ modifiers: ['Shift'] });
  await expect(header('ステータス')).toHaveAttribute('aria-sort', 'ascending');
  await expect(header('担当者').getByRole('button')).toBeEnabled(); // 読み込みが終わるまで
  await header('担当者').getByRole('button').focus();
  await page.keyboard.press('Shift+Enter');
  await page.getByRole('button', { name: '表の設定' }).click();
  await expect(page.getByLabel(/^並べ替え \d の項目$/)).toHaveCount(3);
});

test('Shift + Space で、前に選んだ行からの範囲をまとめて選べる', async ({ page }) => {
  await open(page);
  const boxes = table(page).getByRole('checkbox', { name: /を選択$/ }); // 先頭は「すべての行を選択」
  await boxes.nth(1).focus();
  await page.keyboard.press('Space');
  await expect(page.getByText('1 件を選択中')).toBeVisible();
  await boxes.nth(4).focus();
  await page.keyboard.press('Shift+Space');
  await expect(page.getByText('4 件を選択中')).toBeVisible();
});

test('保存していない変更は、画面の移動・戻る・テナントの切り替えの前に確認する', async ({ page }) => {
  await open(page);
  // #region leave-guard
  await openFirst(page);
  await page.getByLabel('メモ').fill('まだ保存していない');

  // 画面の移動: 編集を続ける
  await page.getByRole('button', { name: /一覧へ戻る/ }).click();
  await leaveDialog(page).getByRole('button', { name: '編集を続ける' }).click();
  await expect(leaveDialog(page)).toBeHidden();
  await expect(page.getByLabel('メモ')).toHaveValue('まだ保存していない');

  // ブラウザの「戻る」: 画面も URL もそのまま
  const url = page.url();
  await page.evaluate(() => history.back()); // 止められた page.goBack() は、終わりを待ち続ける
  await expect(leaveDialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('メモ')).toHaveValue('まだ保存していない');
  expect(page.url()).toBe(url);

  // テナントの切り替え: やめると選択欄も戻り、保存せずに移動すると切り替わる
  await switchTenant(page, '港北システム');
  await leaveDialog(page).getByRole('button', { name: '編集を続ける' }).click();
  await expect(page.getByLabel('テナント', { exact: true })).toHaveValue('aoba');
  await switchTenant(page, '港北システム');
  await leaveDialog(page).getByRole('button', { name: '保存せずに移動' }).click();
  await expect(total(page, '24 件')).toBeVisible();
  // #endregion
});

test('保存して移動できる。保存できないときは、移動しない', async ({ page }) => {
  await open(page);
  await openFirst(page);
  await page.getByLabel('名前').fill('');
  await page.getByRole('button', { name: /一覧へ戻る/ }).click();
  await leaveDialog(page).getByRole('button', { name: '保存して移動' }).click();
  await expect(leaveDialog(page)).toBeHidden();
  await expect(page.getByLabel('名前')).toHaveAccessibleDescription(/名前を入力してください/);
  await page.getByLabel('名前').fill('山田 花');
  await page.getByRole('button', { name: /一覧へ戻る/ }).click();
  await leaveDialog(page).getByRole('button', { name: '保存して移動' }).click();
  await expect(table(page).getByRole('link', { name: '山田 花' })).toBeVisible();
});

test('変更があるときだけ、タブの再読み込みをブラウザが確認する', async ({ page }) => {
  await open(page);
  // #region before-unload
  const dialogs: string[] = [];
  page.on('dialog', dialog => (dialogs.push(dialog.type()), void dialog.accept()));
  const name = page.getByRole('dialog', { name: '応募者を追加' }).getByLabel('名前');
  await page.getByRole('button', { name: '応募者を追加' }).click();
  await page.reload();
  await expect(total(page, '137 件')).toBeVisible();
  expect(dialogs).toEqual([]);

  await page.getByRole('button', { name: '応募者を追加' }).click();
  await name.pressSequentially('変更'); // 操作していないページでは、ブラウザは確認を出さない
  await page.reload();
  expect(dialogs).toEqual(['beforeunload']);
  // #endregion
});

test('Dialog も、入力が残っていれば閉じる前に確認する', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: '応募者を追加' }).click();
  const dialog = page.getByRole('dialog', { name: '応募者を追加' });
  await dialog.getByLabel('名前').fill('新しい人');
  await page.keyboard.press('Escape');
  await leaveDialog(page).getByRole('button', { name: '編集を続ける' }).click();
  await expect(dialog.getByLabel('名前')).toHaveValue('新しい人');
  await dialog.getByLabel('メールアドレス').fill('applicant1@aoba.example.com');
  await dialog.getByRole('button', { name: '追加する' }).click();
  await expect(dialog.getByLabel('メールアドレス')).toHaveAccessibleDescription(/ほかの応募者が使っています/);
  await dialog.getByLabel('メールアドレス').fill('new@example.com');
  await dialog.getByRole('button', { name: '追加する' }).click();
  await expect(page.getByText('新しい人 さんを追加しました')).toBeVisible();
  await expect(total(page, '138 件')).toBeVisible();
  await page.getByRole('button', { name: '応募者を追加' }).click();
  await expect(dialog.getByLabel('名前')).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('Dialog を閉じるときに「保存して移動」を選んでも、一覧に反映され、次は空の欄で開く', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: '応募者を追加' }).click();
  const dialog = page.getByRole('dialog', { name: '応募者を追加' });
  await dialog.getByLabel('名前').fill('新しい人');
  await dialog.getByLabel('メールアドレス').fill('new@example.com');
  await dialog.getByRole('button', { name: 'キャンセル' }).click();
  await leaveDialog(page).getByRole('button', { name: '保存して移動' }).click();
  await expect(dialog).toBeHidden();
  await expect(total(page, '138 件')).toBeVisible();
  await page.getByRole('button', { name: '応募者を追加' }).click();
  await expect(dialog.getByLabel('名前')).toHaveValue('');
});

test('保存の途中で保存をやめてテナントを切り替えると、前のテナントの通知は出ない', async ({ page }) => {
  await open(page, '?delay=800');
  await openFirst(page);
  await page.getByLabel('メモ').fill('途中でやめる');
  await saveButton(page).click();
  await switchTenant(page, '港北システム');
  await leaveDialog(page).getByRole('button', { name: '保存せずに移動' }).click();
  await expect(total(page, '24 件')).toBeVisible();
  await page.waitForTimeout(1000); // 保存の応答が届くはずの時間が過ぎるまで
  await expect(page.getByText(/さんを保存しました/)).toHaveCount(0);
});

test('権限の取得中は押せず、切り替えた先の権限になり、押せない理由がキーボードでも分かる', async ({ page }) => {
  // #region access-while-switching
  await open(page, '?slowTenant=minato');
  const add = page.getByRole('button', { name: '応募者を追加' });
  await expect(add).toBeEnabled();
  await switchTenant(page, 'みなと監査（閲覧のみ）');
  // 前のテナントの「編集できる」は、取得中も残らない
  await expect(add).toBeDisabled();
  await expect(total(page, '12 件')).toBeVisible();
  await expect(add).toBeDisabled();
  await expect(add).toHaveAccessibleDescription(/閲覧のみのテナント/);
  await add.focus();
  await expect(page.getByRole('tooltip').filter({ hasText: '閲覧のみのテナント' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '書き出し' })).toHaveCount(0);
  // #endregion
  await openFirst(page);
  await expect(page.getByLabel('名前')).toBeDisabled();
  await expect(page.getByText('閲覧のみのテナントです。編集は管理者に依頼してください').last()).toBeVisible();
});

test('権限を確認できないときは操作を止め、確認し直せる', async ({ page }) => {
  await open(page, '?fail=permissions');
  const add = page.getByRole('button', { name: '応募者を追加' });
  await expect(add).toBeDisabled();
  await page.getByRole('button', { name: '権限を確認し直す' }).click();
  await expect(add).toBeEnabled();
});

test('テナントを切り替えると、条件・選択・行が残らない', async ({ page }) => {
  await open(page);
  const name = await addCondition(page, '名前', '… を含む');
  await name.getByRole('textbox').fill('山田');
  await search(page);
  await expect(page).toHaveURL(/filter=/);
  await page.getByRole('checkbox', { name: 'すべての行を選択' }).click();
  await switchTenant(page, '港北システム');
  await expect(total(page, '24 件')).toBeVisible();
  await expect(page).not.toHaveURL(/filter=/);
  await expect(page.getByText(/選択中/)).toHaveCount(0);
  await expect(page.getByRole('group', { name: /^条件 \d+$/ })).toHaveCount(0);
  await expect(table(page).getByText('@aoba.')).toHaveCount(0);
});

test('壊れた条件の URL を開いても、画面は動く', async ({ page }) => {
  await page.goto(`${PAGE}?filter=%7Bbroken`);
  await expect(page.getByRole('button', { name: 'この条件で検索' })).toBeVisible();
  await expect(total(page, '137 件')).toBeVisible();
});

test('390px の幅でも横にはみ出さず、検索・表の設定・編集ができる', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const fits = () => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  const name = await addCondition(page, '名前', '… を含む');
  await name.getByRole('textbox').fill('山田');
  await fits();
  await search(page);
  await expect(total(page, '20 件')).toBeVisible(); // 検索の読み込みが終わるまで
  await page.getByRole('button', { name: '表の設定' }).click();
  await page.getByRole('button', { name: '並べ替えを追加' }).click();
  await expect(page.getByLabel(/^並べ替え \d の項目$/)).toHaveCount(2);
  await page.keyboard.press('Escape');
  // 並べ替えの読み込みが終わるまで（終わると行が描き直され、その瞬間に重なったクリックは消える）
  await expect(table(page).getByRole('columnheader', { name: /応募日/ }).getByRole('button')).toBeEnabled();
  await openFirst(page);
  await fits();
  await page.getByLabel('メモ').fill('スマートフォンから');
  await saveButton(page).click();
  await expect(page.getByText(/さんを保存しました/)).toBeVisible();
});

test.describe('タッチの画面', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('入力欄からそのまま「保存する」をタップしても、1 回で保存の処理が動く', async ({ page }) => {
    await open(page);
    await table(page).getByRole('link').first().tap();
    const score = page.getByRole('group', { name: '面接 2' }).getByLabel('点数');
    await score.fill('200');
    await saveButton(page).tap();
    await expect(score).toBeFocused();
    await expect(score).toHaveAccessibleDescription(/0 〜 100 で入力/);
  });
});
