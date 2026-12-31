// 部品の見本（ドキュメントの各ページ）を、実ブラウザで操作する。
import { expect, test, type Locator, type Page } from '@playwright/test';

/** ドキュメントのページにある見本を、見出しで選ぶ。 */
const example = async (page: Page, path: string, title: string): Promise<Locator> => {
  await page.goto(path);
  const region = page.getByRole('region', { name: title });
  await region.scrollIntoViewIfNeeded();
  return region.getByRole('tabpanel', { name: '見本' });
};

/** 文字と背景のコントラスト比を、画面に描かれる色から求める。 */
const contrast = (el: Locator, foreground: string, background: string) =>
  el.evaluate(
    (node, [fg, bg]) => {
      const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
      const luminance = (value: string) => {
        const probe = document.createElement('span');
        probe.style.color = value;
        node.append(probe);
        canvas.fillStyle = getComputedStyle(probe).color;
        probe.remove();
        canvas.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map(c => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const [a, b] = [luminance(fg!), luminance(bg!)];
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    },
    [foreground, background],
  );
const textColor = (el: Locator) => el.evaluate(node => getComputedStyle(node).color);

test('濃い色の領域: ラベル・補足・誤り・枠・フォーカスの輪が読める', async ({ page }) => {
  const NAVY = '#14213d';
  const AA_TEXT = 4.5;
  const AA_NON_TEXT = 3;
  await page.goto('/guide/theming/');
  const region = page.getByRole('region', { name: '契約の検索' });
  for (const el of [region, region.getByText('企業コード', { exact: true }), region.getByText('半角の数字 8 桁'), region.getByText(/企業コードを入力してください/), region.getByText('更新の 30 日前に知らせる')]) {
    expect(await contrast(region, await textColor(el), NAVY)).toBeGreaterThanOrEqual(AA_TEXT);
  }
  expect(await contrast(region, 'var(--vj-color-text)', 'var(--vj-color-surface)')).toBeGreaterThanOrEqual(AA_TEXT);
  expect(await contrast(region, 'var(--vj-color-text-placeholder)', 'var(--vj-color-surface)')).toBeGreaterThanOrEqual(AA_TEXT);
  for (const token of ['ring-control', 'ring-focus', 'ring-invalid']) {
    expect.soft(await contrast(region, `var(--vj-color-${token})`, NAVY), token).toBeGreaterThanOrEqual(AA_NON_TEXT);
  }
});

// skills/vanji-ui/references/testing.md の「要素の選び方」の表のとおりに操作できること
test('Select: 名前で選んで操作すると、値が変わる', async ({ page }) => {
  const select = await example(page, '/components/select/', '選択肢から 1 つ選ぶ');
  await select.getByLabel('注文の状態').selectOption('delivered');
  await expect(select.getByText('値: delivered')).toBeVisible();
});

test('RadioGroup: 名前で選んで操作すると、値が変わる', async ({ page }) => {
  const radio = await example(page, '/components/radio-group/', '選択肢から 1 つ選ぶ（説明つき）');
  await radio.getByText('お急ぎ便', { exact: true }).click();
  await expect(radio.getByRole('radio', { name: /お急ぎ便/ })).toBeChecked();
  await expect(radio.getByText('値: express')).toBeVisible();
  await page.keyboard.press('ArrowUp');
  await expect(radio.getByText('値: standard')).toBeVisible();
});

test('Checkbox: 名前で選んで操作すると、値が変わる', async ({ page }) => {
  const checkbox = await example(page, '/components/checkbox/', '1 つの項目のオン・オフ');
  await expect(checkbox.getByRole('button', { name: '申し込む' })).toBeDisabled();
  await checkbox.getByRole('checkbox', { name: '利用規約に同意する' }).check();
  await expect(checkbox.getByRole('button', { name: '申し込む' })).toBeEnabled();
});

test('Switch: 名前で選んで操作すると、値が変わる', async ({ page }) => {
  const toggle = await example(page, '/components/switch/', '押してすぐに効く設定');
  const slack = toggle.getByRole('switch', { name: 'Slack で通知を受け取る' });
  await toggle.getByText('Slack で通知を受け取る', { exact: true }).click();
  await expect(slack).toBeChecked();
  await expect(page.getByText('Slack の通知をオンにしました').first()).toBeVisible();
  await slack.press('Space');
  await expect(slack).not.toBeChecked();
});

test('DateInput: 名前で選んで操作すると、値が変わる', async ({ page }) => {
  const date = await example(page, '/components/date-input/', '日付（入力するか、カレンダーから選ぶ）');
  await date.getByLabel('支払期日').fill('2026-12-31');
  await date.getByLabel('支払期日').press('Enter');
  await expect(date.getByText('値: 2026-12-31')).toBeVisible();
});

test('Textarea: 名前で選んで操作すると、値が変わる', async ({ page }) => {
  const textarea = await example(page, '/components/textarea/', '文字数の上限と残り');
  await textarea.getByLabel('備考').pressSequentially('置き配');
  await expect(textarea.getByText('残り 197 文字')).toBeVisible();
});

test('Tabs: マウスと矢印キーで切り替わる', async ({ page }) => {
  await page.goto('/components/tabs/');
  const region = page.getByRole('region').filter({ has: page.getByRole('tablist') }).first();
  const tabs = region.getByRole('tabpanel', { name: '見本' }).getByRole('tab');
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Home');
  await expect(tabs.first()).toBeFocused();
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
});

test('Table: 通信中は止まり、セルのボタンも同じシグナルで止まる', async ({ page }) => {
  const preview = await example(page, '/components/table/', '通信中の操作を止める（loading と disabled）');
  const table = preview.getByRole('table', { name: '請求書' });
  await table.getByRole('checkbox', { name: '青葉商事 を選択' }).check();
  const send = preview.getByRole('button', { name: '選んだ請求書を送信' });
  await send.click();
  await expect(table.getByRole('checkbox', { name: 'すべての行を選択' })).toBeDisabled();
  await expect(table.getByRole('button', { name: '送信' }).first()).toBeDisabled();
  await expect(table.getByText('送信済み')).toHaveCount(1);
  await expect(table.getByRole('checkbox', { name: 'すべての行を選択' })).toBeEnabled();
});

test('Table（仮想スクロール）: 並べ替え・選択とスクロールが両立する', async ({ page }) => {
  await page.goto('/components/table/');
  const table = page.getByRole('table').filter({ has: page.locator('xpath=self::*[number(@aria-rowcount) > 1000]') });
  await table.scrollIntoViewIfNeeded();
  expect(await table.getByRole('row').count()).toBeLessThan(60);
  const first = table.getByRole('checkbox').nth(1);
  await first.check();
  const name = await first.getAttribute('aria-label');
  await table.hover();
  await page.mouse.wheel(0, 20_000);
  await expect.poll(async () => Number(await table.getByRole('row').nth(4).getAttribute('aria-rowindex'))).toBeGreaterThan(100);
  await page.mouse.wheel(0, -30_000);
  await expect(table.getByRole('checkbox', { name: name!, exact: true }).first()).toBeChecked();
});

// Chromium の IME 用の命令（CDP）で、変換中の文字と確定を起こす。ブラウザが出すイベントの順は本物と同じだが、
// OS の IME（候補の窓・確定のキー）は通らない。macOS / Windows / iOS / Android の IME と Safari は、手で確かめる。
test('日本語入力: 変換の途中で文字が壊れず、確定した文字がシグナルに入る', async ({ page }) => {
  await page.goto('/frames/admin/members/');
  await expect(page.getByText('46 名', { exact: true })).toBeVisible();
  const ime = await page.context().newCDPSession(page);
  const compose = async (field: Locator, steps: string[], result: string) => {
    await field.focus();
    for (const text of steps) {
      await ime.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
      await expect(field).toHaveValue(text);
    }
    await ime.send('Input.insertText', { text: result });
    await expect(field).toHaveValue(result);
  };
  await compose(page.getByLabel('名前・メールアドレス'), ['す', 'すず', 'すずき', '鈴木'], '鈴木');
  await expect(page.getByRole('table').getByRole('button', { name: /鈴木/ }).first()).toBeVisible();
  await expect(page.getByRole('table').getByRole('button', { name: /佐藤/ })).toHaveCount(0);

  await page.getByRole('table').getByRole('button', { name: /鈴木/ }).first().click();
  await compose(page.getByLabel('メモ'), ['き', 'きょう', '今日'], '今日');
  await page.getByRole('button', { name: '保存する' }).click();
  await expect(page.getByText('さんを保存しました')).toBeVisible();
  await expect(page.getByLabel('メモ')).toHaveValue('今日');
});

test('Combobox: 変換して絞り込み、選べる', async ({ page }) => {
  await page.goto('/components/combobox/');
  const field = page.getByRole('combobox').first();
  await field.scrollIntoViewIfNeeded();
  await field.click();
  const option = page.getByRole('option').first();
  const label = (await option.textContent())!.replace('✓', '').trim();
  const ime = await page.context().newCDPSession(page);
  await field.fill('');
  await ime.send('Input.imeSetComposition', { text: label, selectionStart: label.length, selectionEnd: label.length });
  await ime.send('Input.insertText', { text: label });
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue(label);
  await expect(field).toHaveAttribute('aria-expanded', 'false');
});
