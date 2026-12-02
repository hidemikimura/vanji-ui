import { describe, expect, test } from 'vitest';
import { contrast, deriveDark, liftContrast, oklchToRgb, rgbToOklch, type RGB } from '../src/darken.ts';

// テスト用の解決: '#rrggbb' だけを読む
const resolve = (value: string): RGB | null => {
  const m = /^#([0-9a-f]{6})$/i.exec(value.trim());
  return m ? [0, 2, 4].map(i => parseInt(m[1]!.slice(i, i + 2), 16)) as RGB : null;
};

describe('deriveDark', () => {
  test('unchanged light keeps the default dark', () => {
    expect(deriveDark({ light: '#ffffff', defaultLight: '#ffffff', defaultDark: 'var(--vj-color-neutral-900)' }, resolve)).toBe('var(--vj-color-neutral-900)');
  });

  test('scale references shift the other way', () => {
    // ライトで 900 → 800（明るく）にしたら、ダークは 100 → 200（暗く）
    const out = deriveDark({ light: 'var(--vj-color-neutral-800)', defaultLight: 'var(--vj-color-neutral-900)', defaultDark: 'var(--vj-color-neutral-100)' }, resolve);
    expect(out).toBe('var(--vj-color-neutral-200)');
  });

  test('a warm white surface becomes a warm dark surface', () => {
    const out = deriveDark({ light: '#fdf6e8', defaultLight: '#ffffff', defaultDark: '#1e293b' }, resolve);
    const m = /oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)/.exec(out)!;
    expect(Number(m[1])).toBeLessThan(40);
    expect(Number(m[2])).toBeGreaterThan(0.005);
  });
});

describe('contrast helpers', () => {
  test('oklch round trip and lifting contrast', () => {
    const rgb: RGB = [79, 70, 229];
    expect(oklchToRgb(rgbToOklch(rgb)).map((v, i) => Math.abs(v - rgb[i]!) <= 1)).toEqual([true, true, true]);
    const bg: RGB = [20, 20, 30];
    const lifted = liftContrast([60, 60, 70], bg, 4.5)!;
    expect(lifted).toMatch(/^oklch\(/);
    const l = Number(/oklch\(([\d.]+)%/.exec(lifted)![1]) / 100;
    expect(contrast(oklchToRgb({ ...rgbToOklch([60, 60, 70]), l }), bg)).toBeGreaterThanOrEqual(4.5);
  });
});
