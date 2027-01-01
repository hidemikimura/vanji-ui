// テーマを、部品の内側のセレクタではなく変数だけで書けること。
// 実物の部品をビルドして開き、変数ごとの「指定なし・指定あり」と、セレクタで書いたテーマとの一致を確かめる。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import tailwindcss from '@tailwindcss/vite';
import vanji from '@hidemikimura/vanji/vite';
import { build, type Rolldown } from 'vite';

const root = fileURLToPath(new URL('./fixtures/theme', import.meta.url));
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const selectors = read('./fixtures/theme/selectors.css');
const variables = read('./fixtures/theme/variables.css');
const WIDE = { width: 1280, height: 800 };
const NARROW = { width: 600, height: 800 };

let script = '';
let css = '';
test.beforeAll(async () => {
  const { output } = (await build({ configFile: false, root, logLevel: 'error', plugins: [vanji(), tailwindcss()], build: { write: false } })) as Rolldown.RolldownOutput;
  script = output.filter(f => f.type === 'chunk').map(f => f.code).join('\n');
  css = output.filter(f => f.type === 'asset' && f.fileName.endsWith('.css')).map(f => String((f as Rolldown.OutputAsset).source)).join('\n');
});

async function open(page: Page, theme = '', size = WIDE): Promise<void> {
  await page.setViewportSize(size);
  await page.setContent(`<!doctype html><html lang="ja"><head><style>${css}</style><style>${theme}</style></head><body><div id="app"></div></body></html>`);
  await page.addScriptTag({ content: script, type: 'module' });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

const HEADING = '.vj-page-header [role="heading"]';
const DESCRIPTION = `${HEADING} + div`;
const MAIN = '.vj-app-shell > main';
const CARD_H2 = '.vj-card h2';
const CARD_STRONG = '.vj-card h2 + strong';
const style = (page: Page, selector: string, property: string) => page.locator(selector).evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property);

/** [変数, 要素, プロパティ, 指定なしの値, 指定する値, 指定ありの値] */
const CASES = [
  ['--vj-page-header-heading-size', HEADING, 'font-size', '20px', '2rem', '32px'],
  ['--vj-page-header-heading-line-height', HEADING, 'line-height', '28px', '2', '40px'],
  ['--vj-page-header-heading-letter-spacing', HEADING, 'letter-spacing', 'normal', '2px', '2px'],
  ['--vj-page-header-description-size', DESCRIPTION, 'font-size', '14px', '1rem', '16px'],
  ['--vj-page-header-description-line-height', DESCRIPTION, 'line-height', '20px', '2', '28px'],
  ['--vj-app-shell-main-bg', MAIN, 'background-color', 'rgba(0, 0, 0, 0)', 'rgb(1, 2, 3)', 'rgb(1, 2, 3)'],
  ['--vj-card-heading-weight', CARD_H2, 'font-weight', '400', '600', '600'],
  ['--vj-card-heading-weight', CARD_STRONG, 'font-weight', '700', '600', '600'],
] as const;

for (const [name, selector, property, initial, value, expected] of CASES) {
  test(`${name}（${selector}）: 指定なしは今までどおり、:root に書くと効く`, async ({ page }) => {
    await open(page);
    expect(await style(page, selector, property)).toBe(initial);
    await open(page, `:root { ${name}: ${value}; }`);
    expect(await style(page, selector, property)).toBe(expected);
  });

  test(`${name}（${selector}）: 変数を書いていても、利用側のセレクタの上書きが勝つ`, async ({ page }) => {
    await open(page, `:root { ${name}: ${value}; } ${selector} { ${property}: ${initial}; }`);
    expect(await style(page, selector, property)).toBe(initial);
  });
}

test('--vj-card-heading-weight は、見出しのほかの文字と本文には効かない', async ({ page }) => {
  await open(page, ':root { --vj-card-heading-weight: 600; }');
  expect(await style(page, '.vj-card h2 ~ span', 'font-weight')).toBe('400');
  expect(await page.getByText('本文の strong').evaluate(el => getComputedStyle(el).fontWeight)).toBe('700');
});

for (const [label, size, headingSize] of [['広い画面', WIDE, '24px'], ['狭い画面', NARROW, '20px']] as const) {
  test(`${label}: 変数だけで書いたテーマが、セレクタで書いたテーマと同じ見た目になる`, async ({ page }) => {
    await open(page, '', size);
    const plain = await page.screenshot();
    await open(page, selectors, size);
    const before = await page.screenshot();
    expect(await style(page, HEADING, 'font-size')).toBe(headingSize);
    await open(page, variables, size);
    expect(await style(page, HEADING, 'font-size')).toBe(headingSize);
    const after = await page.screenshot();
    expect(before.equals(plain)).toBe(false);
    expect(after.equals(before)).toBe(true);
  });
}

test('変数で書いたテーマの例は、文書（テーマのページ）と同じ', () => {
  expect(read('../site/content/guide/theming.md')).toContain(variables.trim());
});
