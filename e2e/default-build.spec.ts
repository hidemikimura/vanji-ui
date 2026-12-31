// 利用側の本番ビルドで、色が消えないこと。
// Vite の既定の対象では、light-dark() が Lightning CSS の変数（--lightningcss-light / -dark）に変換される。
// 変換しないビルドを正解として、画面ごと・領域ごとに、意味の色がすべて同じになることを確かめる。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import tailwindcss from '@tailwindcss/vite';
import { build, type Rolldown } from 'vite';

const root = fileURLToPath(new URL('./fixtures/scheme', import.meta.url));
const tokens = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
/** ライトとダークで変わりうる変数（別名の --vj-color-ring-card なども含む） */
const NAMES = [...new Set([...tokens.matchAll(/^ {2}(--vj-color-(?:surface|item|backdrop|text|ring|icon)[\w-]*):/gm)].map(m => m[1]!))];
const LIGHT_DARK_BROWSERS = ['chrome123', 'edge123', 'firefox120', 'safari17.5'];

async function buildCss(cssTarget?: string[]): Promise<string> {
  const result = (await build({ configFile: false, root, logLevel: 'error', plugins: [tailwindcss()], build: { write: false, ...(cssTarget ? { cssTarget } : {}) } })) as Rolldown.RolldownOutput;
  return result.output.filter(f => f.type === 'asset' && f.fileName.endsWith('.css')).map(f => String((f as Rolldown.OutputAsset).source)).join('\n');
}

const html = readFileSync(`${root}/index.html`, 'utf8').replace(/<link [^>]*>/, '');
let converted = '';
let untouched = '';
test.beforeAll(async () => {
  [converted, untouched] = await Promise.all([buildCss(), buildCss(LIGHT_DARK_BROWSERS)]);
});

/** 領域ごとに、すべての意味の色を、実際に塗った値で読む */
async function colors(page: Page, css: string, scheme?: 'dark' | 'light'): Promise<Record<string, Record<string, string>>> {
  await page.setContent(html.replace('</head>', () => `<style>${css}</style></head>`));
  if (scheme) await page.evaluate(value => { document.documentElement.dataset.vjScheme = value; }, scheme);
  return page.evaluate(names => Object.fromEntries([...document.querySelectorAll<HTMLElement>('[data-probe]')].map(el => {
    const read = (name: string) => {
      const probe = el.appendChild(document.createElement('i'));
      probe.style.backgroundColor = `var(${name})`;
      const color = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return color;
    };
    return [el.dataset.probe!, { 文字: getComputedStyle(el).color, ...Object.fromEntries(names.map(name => [name, read(name)])) }];
  })), NAMES);
}

test('the default target really converts light-dark()', () => {
  expect(NAMES.length).toBeGreaterThan(40);
  expect(converted).not.toContain('light-dark(');
  expect(untouched).toContain('light-dark(');
});

for (const [title, scheme] of [['何も指定しない', undefined], ['ページ全体をダークにする', 'dark'], ['ページ全体をライトにする', 'light']] as const) {
  test(`${title}: 既定の本番ビルドでも、どの領域の色も変わらない`, async ({ page }) => {
    const expected = await colors(page, untouched, scheme);
    expect(expected['濃い領域']!['--vj-color-text']).not.toBe(expected['濃い領域の中の明るいカード']!['--vj-color-text']);
    expect(await colors(page, converted, scheme)).toEqual(expected);
  });
}

test('OS の設定に従う指定（color-scheme: light dark）も、既定の本番ビルドで効く', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  // 利用側の CSS も一緒に変換される
  const own = ':root{color-scheme:light dark}';
  const ownConverted = ':root{--lightningcss-light:initial;--lightningcss-dark: ;color-scheme:light dark}@media (prefers-color-scheme:dark){:root{--lightningcss-light: ;--lightningcss-dark:initial}}';
  expect(await colors(page, converted + ownConverted)).toEqual(await colors(page, untouched + own));
});
