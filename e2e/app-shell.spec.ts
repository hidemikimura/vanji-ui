// AppShell のメニューの置き場所。ふだんはサイドバー、狭い画面でドロワーを開いている間だけドロワーにある。
import { expect, test, type Page } from '@playwright/test';

const FRAME = '/frames/app-shell/basic/';
const NARROW = { width: 600, height: 800 };
const WIDE = { width: 1280, height: 800 };
const ROUNDS = 20;
const FRAMES_PER_ROUND = 10;
const menuIn = (page: Page, host: string) => page.locator(`${host} .vj-sidebar-nav`);
const COLUMN = '#vj-app-shell-sidebar';

/**
 * 幅 1440px の iframe で見本を繰り返し開き、メニューが通った置き場所を、開いた数だけ返す。
 * 一瞬でもドロワーに入ったら分かるよう、メニューが document に入ったときから記録する。
 */
async function menuPlaces(page: Page, startHidden: boolean): Promise<string[]> {
  await page.route('**/blank', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }));
  await page.goto('/blank');
  return page.evaluate(
    async ({ src, hidden, rounds, count }) => {
      type Recorded = Window & { menuPlaces?: string[] };
      const record = () => {
        const places: string[] = [];
        Object.assign(window, { menuPlaces: places });
        new MutationObserver(() => {
          const nav = document.querySelector('.vj-sidebar-nav');
          const place = nav && (nav.closest('dialog') ? 'ドロワー' : 'サイドバー');
          if (place && places.at(-1) !== place) places.push(place);
        }).observe(document, { childList: true, subtree: true });
      };
      const source = (await (await fetch(src)).text()).replace('<head>', `<head><script>(${record})()</script>`);
      const wait = (ms: number) => new Promise(done => setTimeout(done, ms));
      const open = async () => {
        const frame = document.createElement('iframe');
        frame.style.cssText = `width:1440px;height:900px;border:0;display:${hidden ? 'none' : 'block'}`;
        frame.srcdoc = source;
        document.body.append(frame);
        const places = () => (frame.contentWindow as Recorded | null)?.menuPlaces ?? [];
        while (!places().length) await wait(5);
        frame.style.display = 'block';
        await wait(100); // 遅れて届く change のあとも見る
        const result = places().join(' → ');
        frame.remove();
        return result;
      };
      const all: string[] = [];
      for (let i = 0; i < rounds; i++) all.push(...(await Promise.all(Array.from({ length: count }, open))));
      return all;
    },
    { src: FRAME, hidden: startHidden, rounds: ROUNDS, count: FRAMES_PER_ROUND },
  );
}

for (const [name, startHidden] of [
  ['幅 1440px の iframe を繰り返し開いても', false],
  // 隠れている間は幅が 0 とみなされ、matchMedia が必ず false で始まる（最初のレイアウトより前の、判定の遅れと同じ）
  ['隠れていた iframe を、作ったあとで見せても', true],
] as const) {
  test(`${name}、メニューはいつもサイドバーにある`, async ({ page }) => {
    expect(await menuPlaces(page, startHidden)).toEqual(Array(ROUNDS * FRAMES_PER_ROUND).fill('サイドバー'));
  });
}

const CLOSERS: Record<string, (page: Page) => Promise<void>> = {
  '閉じるボタン': page => page.getByRole('button', { name: 'メニューを閉じる' }).click(),
  Esc: page => page.keyboard.press('Escape'),
  '背景のクリック': page => page.mouse.click(NARROW.width - 10, 400),
  'メニューのリンク': page => page.getByRole('dialog').getByRole('link', { name: '顧客' }).click(),
};
for (const [name, close] of Object.entries(CLOSERS)) {
  test(`狭い画面: ${name}で閉じると、メニューがサイドバーに、フォーカスが開いたボタンに戻る`, async ({ page }) => {
    await page.setViewportSize(NARROW);
    await page.goto(FRAME);
    const button = page.getByRole('button', { name: 'メニューを開く' });
    await expect(menuIn(page, COLUMN)).toBeHidden();
    // 2 回目も同じに動く（後始末が残っていない）
    for (let i = 0; i < 2; i++) {
      await button.press('Enter'); // クリックではボタンにフォーカスしないブラウザがある
      await expect(menuIn(page, 'dialog')).toBeVisible();
      await expect(page.getByRole('button', { name: 'メニューを閉じる' })).toBeFocused();
      await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
      await close(page);
      await expect(menuIn(page, COLUMN)).toHaveCount(1);
      await expect(page.getByRole('dialog')).toBeHidden();
      await expect(button).toBeFocused();
      await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
    }
  });
}

test('開いたまま画面を広げると、ドロワーが閉じてメニューがサイドバーに戻る', async ({ page }) => {
  await page.setViewportSize(NARROW);
  await page.goto(FRAME);
  await page.getByRole('button', { name: 'メニューを開く' }).click();
  await expect(menuIn(page, 'dialog')).toBeVisible();
  await page.setViewportSize(WIDE);
  await expect(menuIn(page, COLUMN)).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
});
