// 閉じてすぐ開き直したときの Dialog / Drawer。<dialog> の close イベントは遅れて届くので、実ブラウザで確かめる。
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import tailwindcss from '@tailwindcss/vite';
import vanji from '@hidemikimura/vanji/vite';
import { build, type Rolldown } from 'vite';
import type { DialogFixture } from './fixtures/dialog/main';

const root = fileURLToPath(new URL('./fixtures/dialog', import.meta.url));

let script = '';
let css = '';
test.beforeAll(async () => {
  const { output } = (await build({ configFile: false, root, logLevel: 'error', plugins: [vanji(), tailwindcss()], build: { write: false } })) as Rolldown.RolldownOutput;
  script = output.filter(f => f.type === 'chunk').map(f => f.code).join('\n');
  css = output.filter(f => f.type === 'asset' && f.fileName.endsWith('.css')).map(f => String((f as Rolldown.OutputAsset).source)).join('\n');
});

test.beforeEach(async ({ page }) => {
  await page.setContent(`<!doctype html><html lang="ja"><head><style>${css}</style></head><body><div id="app"></div></body></html>`);
  await page.addScriptTag({ content: script, type: 'module' });
});

type Name = keyof DialogFixture;
/** open を順に書き、close イベントが届き終わるまで待つ */
const write = (page: Page, name: Name, values: boolean[]) =>
  page.evaluate(async ([part, list]) => {
    const { parts } = window as unknown as { parts: DialogFixture };
    for (const value of list) parts[part].open.set(value);
    await new Promise(resolve => setTimeout(resolve, 100));
  }, [name, values] as const);
const state = (page: Page, name: Name) =>
  page.evaluate(part => {
    const { parts } = window as unknown as { parts: DialogFixture };
    return { open: parts[part].open(), closed: [...parts[part].closed], overflow: document.documentElement.style.overflow };
  }, name);

for (const name of ['Dialog', 'Drawer'] as const) {
  test(`${name}: 閉じてすぐ開き直すと、開いたままになり、閉じればスクロールとフォーカスが戻る`, async ({ page }) => {
    const opener = page.getByRole('button', { name: `${name} を開く` });
    const dialog = page.getByRole('dialog', { name });
    await opener.click();
    await write(page, name, [false, true]);
    await expect(dialog).toBeVisible();
    expect(await state(page, name)).toEqual({ open: true, closed: ['api'], overflow: 'hidden' });
    expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect.poll(() => state(page, name)).toEqual({ open: false, closed: ['api', 'escape'], overflow: '' });
    await expect(opener).toBeFocused();
  });

  test(`${name}: 閉じる・開くを続けて繰り返しても、onClose は閉じた回数だけ呼ばれる`, async ({ page }) => {
    await page.getByRole('button', { name: `${name} を開く` }).click();
    await write(page, name, [false, true, false, true, false]);
    await expect(page.getByRole('dialog', { name })).toBeHidden();
    expect(await state(page, name)).toEqual({ open: false, closed: ['api', 'api', 'api'], overflow: '' });
  });

  test(`${name}: form method="dialog" で閉じると、open が false になる`, async ({ page }) => {
    const opener = page.getByRole('button', { name: `${name} を開く` });
    await opener.click();
    await page.getByRole('button', { name: '送信' }).click();
    await expect(page.getByRole('dialog', { name })).toBeHidden();
    await expect.poll(() => state(page, name)).toEqual({ open: false, closed: ['api'], overflow: '' });
    await expect(opener).toBeFocused();
  });
}
