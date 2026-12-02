export interface Rgba {
  r: number;
  g: number;
  b: number;
  /** 0〜1 */
  a: number;
}
export interface Hsla {
  /** 0〜360 */
  h: number;
  /** 0〜100 */
  s: number;
  /** 0〜100 */
  l: number;
  /** 0〜1 */
  a: number;
}

const HEX = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const MAX_CHANNEL = 255;

/** '#4F46E5'・'4f46e5'・'#46e'・'#46e8'・'#4f46e580'・全角を読む。読めなければ undefined。alpha が false なら透明度の桁は受け付けない。 */
export function parseColor(input: string, alpha = false): Rgba | undefined {
  const match = HEX.exec(input.normalize('NFKC').trim());
  if (!match) return undefined;
  let hex = match[1];
  if (!alpha && (hex.length === 4 || hex.length === 8)) return undefined;
  if (hex.length <= 4) hex = [...hex].map(c => c + c).join('');
  const n = (i: number) => parseInt(hex.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: hex.length === 8 ? Math.round((n(6) / MAX_CHANNEL) * 100) / 100 : 1 };
}

const hex2 = (n: number) => Math.round(Math.min(MAX_CHANNEL, Math.max(0, n))).toString(16).padStart(2, '0');

/** 小文字の '#rrggbb'（不透明でないときは '#rrggbbaa'）。 */
export const toHex = ({ r, g, b, a }: Rgba): string => `#${hex2(r)}${hex2(g)}${hex2(b)}${a < 1 ? hex2(a * MAX_CHANNEL) : ''}`;

export function rgbToHsl({ r, g, b, a }: Rgba): Hsla {
  const [rn, gn, bn] = [r, g, b].map(v => v / MAX_CHANNEL);
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l: Math.round(l * 100), a };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === rn ? ((gn - bn) / d) % 6 : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
  h = Math.round(h * 60);
  return { h: h < 0 ? h + 360 : h, s: Math.round(s * 100), l: Math.round(l * 100), a };
}

export function hslToRgb({ h, s, l, a }: Hsla): Rgba {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return { r: (r + m) * MAX_CHANNEL, g: (g + m) * MAX_CHANNEL, b: (b + m) * MAX_CHANNEL, a };
}
