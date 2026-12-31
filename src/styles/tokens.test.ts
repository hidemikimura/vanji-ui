import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

// カスタムプロパティの var() は、宣言した要素で解決され、子には解決した値が受け継がれる。
// そのため、ほかの変数を参照するトークンは、段階を変える要素（data-vj-theme）でも宣言し直す必要がある。

interface Block {
  selectors: string[];
  decls: { name: string; value: string }[];
}

const dir = resolve(import.meta.dirname);
const tokens = readFileSync(resolve(dir, 'tokens.css'), 'utf8');

function blocks(css: string): Block[] {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...plain.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(m => ({
    selectors: m[1]!.split(',').map(s => s.trim()),
    decls: [...m[2]!.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(d => ({ name: d[1]!, value: d[2]!.trim() })),
  }));
}

const all = blocks(tokens);
const refs = (value: string) => [...value.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]!);
const isDerived = (value: string) => refs(value).length > 0;

describe('tokens.css', () => {
  test('tokens that reference other tokens are declared on :root and on every [data-vj-theme] element', () => {
    const wrong = all
      .flatMap(b => b.decls.filter(d => isDerived(d.value)).map(d => ({ ...d, selectors: b.selectors })))
      .filter(d => !(d.selectors.includes(':root') && d.selectors.includes(':where([data-vj-theme])')))
      .map(d => d.name);
    expect(wrong).toEqual([]);
  });

  test('every token is declared once on :root (base + derived)', () => {
    const names = all.filter(b => b.selectors.includes(':root')).flatMap(b => b.decls.map(d => d.name));
    expect(names.length).toBeGreaterThan(100);
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  });

  test('the derived block comes after the base block (so it can read its values)', () => {
    const rootBlocks = all.filter(b => b.selectors.includes(':root'));
    expect(rootBlocks).toHaveLength(2);
    expect(rootBlocks[0]!.decls.some(d => isDerived(d.value))).toBe(false);
    expect(rootBlocks[1]!.decls.every(d => isDerived(d.value))).toBe(true);
  });

  test('every variable a theme sets is read by a derived token or a component directly (no stale values in scope)', () => {
    // テーマが変える変数のうち、ほかのトークンが参照するものは、すべて派生のかたまりで読み直される
    const derived = all.find(b => b.selectors.includes(':where([data-vj-theme])'))!;
    const readByDerived = new Set(derived.decls.flatMap(d => refs(d.value)));
    const base = new Set(all.find(b => b.selectors.includes(':root'))!.decls.map(d => d.name));
    for (const file of readdirSync(resolve(dir, 'themes'))) {
      const theme = blocks(readFileSync(resolve(dir, 'themes', file), 'utf8'))[0]!;
      expect(theme.selectors).toContain(`[data-vj-theme='${file.replace('.css', '')}']`);
      for (const d of theme.decls) {
        expect(base.has(d.name) || derived.decls.some(x => x.name === d.name), `${file}: ${d.name}`).toBe(true);
      }
    }
    expect(readByDerived.has('--vj-color-primary-600')).toBe(true);
    expect(readByDerived.has('--vj-radius-scale')).toBe(true);
  });

  test('density levels only set variables that no other token derives from', () => {
    // data-vj-density の要素では宣言し直さないので、段階で変わる変数を参照するトークンがあってはいけない
    const density = all.filter(b => b.selectors.some(s => s.includes('data-vj-density')));
    expect(density).toHaveLength(4);
    const setByDensity = new Set(density.flatMap(b => b.decls.map(d => d.name)));
    const readByTokens = all.flatMap(b => b.decls.flatMap(d => refs(d.value)));
    expect(readByTokens.filter(n => setByDensity.has(n))).toEqual([]);
  });
});
