import { describe, expect, test } from 'vitest';
import { applyOverrides, dedupe, findDuplicates, scanDecls, setForScheme, splitLightDark } from '../src/merge.ts';

const CSS = `:root {
  /* 面 */
  --vj-color-surface: #fff; /* 面（カード） */
  --vj-color-text: light-dark(#111, #eee);
  /* コメントの中の宣言は数えない
  --vj-button-bg: red;
  */
}
`;

describe('merge', () => {
  test('scanDecls skips comments and keeps order', () => {
    expect(scanDecls(CSS).map(d => [d.name, d.value])).toEqual([
      ['--vj-color-surface', '#fff'],
      ['--vj-color-text', 'light-dark(#111, #eee)'],
    ]);
  });

  test('applyOverrides replaces in place, keeps comments, and appends unknown variables', () => {
    const out = applyOverrides(CSS, new Map([['--vj-color-surface', '#fafaf9'], ['--vj-button-bg', 'blue']]));
    expect(out).toContain('--vj-color-surface: #fafaf9; /* 面（カード） */');
    expect(out).toContain('調整した値');
    expect(out.trim().endsWith('--vj-button-bg: blue;\n}')).toBe(true);
    expect(findDuplicates(out)).toEqual([]);
  });

  test('dedupe keeps the last value at the first position', () => {
    const css = ':root {\n  --a: 1; /* 説明 */\n  --b: 2;\n  --a: 3;\n}\n';
    const { css: out, duplicates } = dedupe(css);
    expect(duplicates.map(d => d.name)).toEqual(['--a']);
    expect(out).toBe(':root {\n  --a: 3; /* 説明 */\n  --b: 2;\n}\n');
  });

  test('light-dark helpers change only the shown mode', () => {
    expect(splitLightDark('light-dark(var(--x), color-mix(in oklab, red 50%, blue))')).toEqual(['var(--x)', 'color-mix(in oklab, red 50%, blue)']);
    expect(splitLightDark('#fff')).toBeNull();
    expect(setForScheme('light-dark(#fff, #000)', 'dark', '#111')).toBe('light-dark(#fff, #111)');
    expect(setForScheme('#fff', 'dark', '#111')).toBe('light-dark(#fff, #111)');
    expect(setForScheme('#fff', 'light', '#eee')).toBe('#eee');
  });
});
