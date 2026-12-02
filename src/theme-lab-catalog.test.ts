import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { ALL } from '../theme-lab/src/catalog';

/** 部品の中だけで使う、テーマで変えない変数 */
const PRIVATE = new Set(['--vj-hh']);
const VAR = /--vj-[a-z0-9-]+/g;

const filesUnder = (dir: string): string[] =>
  readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return filesUnder(path);
    return /\.(ts|css)$/.test(name) && !name.endsWith('.test.ts') ? [path] : [];
  });

/** vanji-ui が読む変数（部品・Tailwind のテーマの対応・トークンの値の中）。トークンを定義している左側は数えない */
function referenced(): Set<string> {
  const found = new Set<string>();
  for (const file of filesUnder('src')) {
    if (file.includes('/themes/')) continue;
    let text = readFileSync(file, 'utf8');
    // 宣言の左側（`--vj-x:`）を消して、値の中の参照だけを残す
    text = text.replace(/--vj-[a-z0-9-]+\s*:/g, ':');
    for (const name of text.match(VAR) ?? []) if (!PRIVATE.has(name)) found.add(name);
  }
  return found;
}

describe('theme-lab catalog', () => {
  const catalog = new Set(ALL.map(e => e.name));
  const used = referenced();

  test('every variable vanji-ui reads is in the catalog', () => {
    expect([...used].filter(name => !catalog.has(name)).sort()).toEqual([]);
  });

  test('every catalog entry is read by vanji-ui (scale steps are a set, so they are exempt)', () => {
    const SCALE_STEP = /^--vj-color-(primary|neutral|success|warning|danger|info)-\d+$/;
    expect([...catalog].filter(name => !used.has(name) && !SCALE_STEP.test(name)).sort()).toEqual([]);
  });

  test('component variables (not tokens) have a default value', () => {
    const tokens = readFileSync('src/styles/tokens.css', 'utf8');
    const missing = ALL.filter(e => !new RegExp(`${e.name}\\s*:`).test(tokens) && e.def === undefined).map(e => e.name);
    expect(missing).toEqual([]);
  });
});
