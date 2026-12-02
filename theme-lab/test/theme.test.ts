import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { ALL } from '../src/catalog.ts';
import { findDuplicates, scanDecls } from '../src/merge.ts';
import { parseDensityCss, parseThemeCss } from '../src/presets.ts';

const theme = readFileSync(resolve(import.meta.dirname, '../src/theme.css'), 'utf8');
const lib = resolve(import.meta.dirname, '../node_modules/@hidemikimura/vanji-ui/dist');

describe('theme.css', () => {
  test('has every catalog entry once; advanced ones only inside the comment', () => {
    const declared = new Set(scanDecls(theme).map(d => d.name));
    expect(ALL.filter(e => !e.opt && !declared.has(e.name)).map(e => e.name)).toEqual([]);
    expect(ALL.filter(e => e.opt && declared.has(e.name)).map(e => e.name)).toEqual([]);
    for (const e of ALL.filter(x => x.opt)) expect(theme).toContain(`${e.name}:`);
    expect(findDuplicates(theme)).toEqual([]);
  });
});

describe('presets from the installed vanji-ui', () => {
  test('themes parse with a name, a description and colors', () => {
    const files = readdirSync(resolve(lib, 'themes')).filter(f => f.endsWith('.css'));
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const file of files) {
      const preset = parseThemeCss(readFileSync(resolve(lib, 'themes', file), 'utf8'));
      expect(preset.name).toBe(file.replace('.css', ''));
      expect(preset.description).not.toBe('');
      expect(preset.decls.some(d => d.name === '--vj-color-primary-600')).toBe(true);
    }
  });

  test('density levels come from tokens.css', () => {
    const levels = parseDensityCss(readFileSync(resolve(lib, 'tokens.css'), 'utf8'));
    expect(levels.map(l => l.name)).toEqual(['compact', 'default', 'comfortable', 'spacious']);
    expect(levels[0]!.decls.map(d => d.name)).toContain('--vj-spacing');
  });
});
