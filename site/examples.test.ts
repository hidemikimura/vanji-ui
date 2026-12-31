// 文書の見本（site/examples）を、すべて実際に描く。例外・[vanji-ui] の警告が出ないこと、入力欄とボタンに名前があることを確かめる。
import { mount } from '@hidemikimura/vanji';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const examples = import.meta.glob<{ default: () => Node }>('./examples/**/*.ts');
/** 見本ではなく、見本から読み込むファイル */
const HELPERS = new Set([
  './examples/admin/members-api.ts',
  './examples/admin/members-store.ts',
  ...['api', 'app-context', 'applicant-detail', 'applicant-form', 'applicant-list', 'data', 'match', 'meeting-fields', 'new-applicant', 'schedule'].map(name => `./examples/recruiting/${name}.ts`),
]);
const paths = Object.keys(examples).filter(path => !HELPERS.has(path));

const nameOf = (el: Element): string =>
  el.getAttribute('aria-label') ||
  (el.getAttribute('aria-labelledby') ?? '').split(' ').map(id => (id ? document.getElementById(id)?.textContent : '')).join('') ||
  ('labels' in el ? [...((el as HTMLInputElement).labels ?? [])].map(l => l.textContent).join('') : '') ||
  (el.tagName === 'BUTTON' ? el.textContent : '') ||
  '';

const errors: unknown[] = [];
beforeEach(() => {
  errors.length = 0;
  document.body.innerHTML = '<div id="app"></div>';
  for (const method of ['error', 'warn'] as const) vi.spyOn(console, method).mockImplementation((...args) => void errors.push(args.join(' ')));
});
afterEach(() => vi.restoreAllMocks());

test('finds the examples', () => expect(paths.length).toBeGreaterThan(100));

test.each(paths)('%s', async path => {
  const { default: Example } = await examples[path]!();
  const unmount = mount(Example, document.getElementById('app')!);
  await new Promise(resolve => setTimeout(resolve));

  const unnamed = [...document.querySelectorAll('input:not([type=hidden]), select, textarea, button, [role=dialog], [role=combobox]')]
    .filter(el => !el.closest('[hidden], [aria-hidden=true], .cm-editor') && !nameOf(el).trim())
    .map(el => el.outerHTML.slice(0, 160));
  expect(document.getElementById('app')!.childNodes.length).toBeGreaterThan(0);
  expect(unnamed).toEqual([]);
  expect(errors).toEqual([]);
  unmount();
});
