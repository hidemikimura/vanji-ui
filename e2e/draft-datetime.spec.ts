// 下書き（draft）と、タイムゾーンのある日時（datetime）の操作テスト。見本は site/examples/recruiting。
// 「#region 名前」の部分は、skills/vanji-ui/references/testing.md に操作の手本として載る（npm run gen:ai）。
import { expect, test, type Page } from '@playwright/test';

// #region draft-helpers
const LIST = '/frames/recruiting/applicants/';
const memo = (page: Page) => page.getByLabel('メモ');
const draftSaved = (page: Page) => page.getByText(/^下書きを保存しました/);
const found = (page: Page) => page.getByRole('status').filter({ hasText: '保存していない下書きがあります' });
const save = async (page: Page) => {
  await page.getByRole('button', { name: '保存する' }).click();
  await expect(page.getByText(/さんを保存しました/)).toBeVisible();
};
/** 一覧から入る（見本の配信では、詳細の URL を直接開けない） */
const openDetail = async (page: Page, query = '') => {
  await page.goto(LIST + query);
  await page.getByRole('table', { name: '応募者' }).getByRole('link').first().click();
  await expect(memo(page)).toBeVisible();
};
/** 変更を残したまま、画面を開き直す */
const reopen = (page: Page) => openDetail(page);
// #endregion
/** 端末に残っている下書きの名前 */
const draftKeys = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('vanji-ui-draft/')));

const problems: string[] = [];
test.beforeEach(({ context, page }) => {
  problems.length = 0;
  page.on('dialog', dialog => void dialog.accept()); // 変更を残したまま移るときの、ブラウザの確認
  context.on('weberror', error => problems.push(error.error().message));
  context.on('console', message => ['error', 'warning'].includes(message.type()) && problems.push(message.text()));
});
test.afterEach(() => expect(problems).toEqual([]));

test('下書きを残して開き直し、キーボードで復元し、正式に保存すると下書きが消える', async ({ page }) => {
  // #region draft-restore
  await openDetail(page);
  await memo(page).fill('一次面接は良好');
  await expect(draftSaved(page)).toBeVisible();
  // 下書きがあっても、正式には保存していない
  await expect(page.getByRole('status').filter({ hasText: '保存していない変更があります' })).toBeVisible();

  await reopen(page);
  await expect(found(page)).toContainText('メモ');
  await expect(memo(page)).toHaveValue(''); // 選ぶまでは反映しない
  await page.getByRole('button', { name: '下書きを復元' }).focus();
  await page.keyboard.press('Enter');
  await expect(memo(page)).toHaveValue('一次面接は良好');
  await expect(found(page)).toBeHidden();

  await save(page);
  await reopen(page);
  await expect(found(page)).toBeHidden();
  // #endregion
  expect(await draftKeys(page)).toEqual([]);
});

test('変更を取り消す・下書きを破棄すると、開き直しても出ない', async ({ page }) => {
  await openDetail(page);
  await memo(page).fill('a');
  await expect(draftSaved(page)).toBeVisible();
  await page.getByRole('button', { name: '変更を取り消す' }).click();
  await reopen(page);
  await expect(found(page)).toBeHidden();

  await memo(page).fill('b');
  await expect(draftSaved(page)).toBeVisible();
  await reopen(page);
  await page.getByRole('button', { name: '下書きを破棄' }).click();
  await reopen(page);
  await expect(found(page)).toBeHidden();
  await expect(memo(page)).toHaveValue('');
});

test('下書きのあとにサーバーの値が変わった項目は、選ばないかぎり上書きしない', async ({ page }) => {
  await openDetail(page);
  const name = page.getByLabel(/^名前/);
  const server = await name.inputValue();
  await name.fill('下書きの名前');
  await memo(page).fill('下書きのメモ');
  await expect(draftSaved(page)).toBeVisible();
  // 下書きを作ったときの、サーバーの名前が違っていたことにする
  const [key] = await draftKeys(page);
  await page.evaluate(key => {
    const record = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...record, base: { ...record.base, name: '前の名前' } }));
  }, key!);
  await reopen(page);
  await expect(found(page)).toContainText('下書きのあとに値が変わった項目: 名前');
  await page.getByRole('button', { name: 'いまの値を残して復元' }).click();
  await expect(name).toHaveValue(server);
  await expect(memo(page)).toHaveValue('下書きのメモ');
});

test('ほかの応募者・ほかのテナントには出ない', async ({ page }) => {
  await openDetail(page);
  await memo(page).fill('青葉商事の下書き');
  await expect(draftSaved(page)).toBeVisible();
  expect((await draftKeys(page))[0]).toContain('/aoba/u1/applicant/');
  await page.goto(LIST);
  await page.getByRole('table', { name: '応募者' }).getByRole('link').nth(1).click();
  await expect(memo(page)).toBeVisible();
  await expect(found(page)).toBeHidden();
  await page.getByLabel('テナント', { exact: true }).selectOption({ label: '港北システム' });
  await page.getByRole('table', { name: '応募者' }).getByRole('link').first().click();
  await expect(memo(page)).toBeVisible();
  await expect(found(page)).toBeHidden();
  await expect(memo(page)).toHaveValue('');
});

test('2 つのタブで同じ応募者を編集すると、あとの下書きは上書きせずに知らせる', async ({ page, context }) => {
  const other = await context.newPage();
  await openDetail(page);
  await openDetail(other);
  await memo(page).fill('タブ 1');
  await expect(draftSaved(page)).toBeVisible();
  await memo(other).fill('タブ 2');
  await expect(other.getByRole('status').filter({ hasText: 'ほかの画面で、同じ内容の下書きが保存されました' })).toBeVisible();
  await other.getByRole('button', { name: '下書きの値で復元' }).click();
  await expect(memo(other)).toHaveValue('タブ 1');
});

test('下書きを保存できないときは、入力を残して知らせ、もう一度保存できる', async ({ page }) => {
  await openDetail(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    let failed = false;
    Storage.prototype.setItem = function (key, value) {
      if (!failed) {
        failed = true;
        throw new Error('storage is full');
      }
      original.call(this, key, value);
    };
  });
  await memo(page).fill('残る');
  await expect(page.getByRole('alert').filter({ hasText: '下書きを保存できませんでした' })).toBeVisible();
  await page.getByRole('button', { name: 'もう一度保存する' }).click();
  await expect(draftSaved(page)).toBeVisible();
  await expect(memo(page)).toHaveValue('残る');
  expect(problems.splice(0)).toHaveLength(1); // 原因はコンソールに出る（文の形はブラウザで違う）
});

test('狭い画面でも、下書きの知らせと予定の欄が横にはみ出さない', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDetail(page);
  await page.getByLabel(/^名前/).fill('とても長い名前'.repeat(12));
  await memo(page).fill('a');
  await expect(draftSaved(page)).toBeVisible();
  await reopen(page);
  await expect(found(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

for (const timezoneId of ['Asia/Tokyo', 'America/New_York', 'Pacific/Kiritimati'])
  test.describe(`端末のタイムゾーン ${timezoneId}`, () => {
    test.use({ timezoneId });

    test('予定は、端末によらず同じ日時で出て、同じ時点で保存される', async ({ page }) => {
      await openDetail(page);
      const meeting = page.getByRole('region', { name: '次の面接' });
      const start = meeting.getByLabel('開始', { exact: true });
      const end = meeting.getByLabel('終了', { exact: true });
      await expect(start).toHaveValue('2026/07/01 10:00');
      await expect(meeting.getByText(/^この端末の時刻では/)).toHaveCount(timezoneId === 'Asia/Tokyo' ? 0 : 1);
      if (timezoneId === 'America/New_York') await expect(meeting.getByText(/^この端末の時刻では/)).toContainText(/6月30日 21:00/);

      // #region meeting-dst
      // 夏時間で存在しない時刻は、ずらさずに誤りにする
      await meeting.getByLabel('タイムゾーン').fill('New_York');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(meeting.getByLabel('タイムゾーン')).toHaveValue(/^America\/New_York/);
      await start.fill('2026/03/08 02:30');
      await end.fill('2026/03/08 04:00');
      await page.keyboard.press('Tab');
      await page.getByRole('button', { name: '保存する' }).click();
      await expect(start).toBeFocused();
      await expect(start).toHaveAccessibleDescription(/存在しない時刻/);

      // 2 回ある時刻は、どちらかを選ぶと保存できる
      await start.fill('2026/11/01 01:30');
      await end.fill('2026/11/01 03:00');
      await page.keyboard.press('Tab');
      await expect(start).toHaveAccessibleDescription(/2 回あります/);
      await meeting.getByLabel('開始は何回目か').selectOption({ label: '2 回目（UTC-05:00）' });
      await save(page);
      // #endregion

      // 保存した時点から、同じ日時と、どちらだったかが戻る
      await page.getByRole('button', { name: /一覧へ戻る/ }).click();
      await page.getByRole('table', { name: '応募者' }).getByRole('link').first().click();
      await expect(start).toHaveValue('2026/11/01 01:30');
      await expect(end).toHaveValue('2026/11/01 03:00');
      await expect(meeting.getByLabel('開始は何回目か')).toHaveValue('later');
      await expect(meeting.getByLabel('タイムゾーン')).toHaveValue('America/New_York（UTC-05:00）');
    });
  });

test.describe('文書の見本', () => {
  test.use({ timezoneId: 'Europe/London' });
  test('日時: 2 回ある時刻を選んで保存すると、確定した時点になる', async ({ page }) => {
    await page.goto('/components/datetime/');
    const view = page.getByRole('region', { name: '面接の開始と終了を、地域を決めて入力し、確定した時点にして保存する' }).getByRole('tabpanel', { name: '見本' });
    await view.scrollIntoViewIfNeeded();
    await view.getByLabel('開始は 1 回目と 2 回目のどちらか').selectOption('earlier');
    await view.getByRole('button', { name: '保存する' }).click();
    const result = view.getByRole('status').filter({ hasText: '保存するデータ' });
    await expect(result).toContainText('"startsAt":"2026-11-01T05:30:00.000Z","endsAt":"2026-11-01T08:00:00.000Z","timeZone":"America/New_York"');
    await expect(result).toContainText(/この端末: 2026年11月1日 5:30 (GMT|UTC)/);
  });

  test('下書き: 閉じて開き直すと復元でき、保存すると出なくなる', async ({ page }) => {
    await page.goto('/components/draft/');
    const view = page.getByRole('region', { name: '入力を下書きに残し、開き直したときに復元する' }).getByRole('tabpanel', { name: '見本' });
    await view.scrollIntoViewIfNeeded();
    await view.getByLabel('備考').fill('請求は月末');
    await view.getByRole('button', { name: /編集を閉じる/ }).click(); // 待たずに閉じても残る
    await view.getByRole('button', { name: '開き直す' }).click();
    await view.getByRole('button', { name: '下書きを復元' }).click();
    await expect(view.getByLabel('備考')).toHaveValue('請求は月末');
    await view.getByRole('button', { name: '保存する' }).click();
    await view.getByRole('button', { name: /編集を閉じる/ }).click();
    await view.getByRole('button', { name: '開き直す' }).click();
    await expect(view.getByLabel('備考')).toHaveValue('請求は月末');
    await expect(view.getByRole('button', { name: '下書きを復元' })).toBeHidden();
  });
});
