import { signal } from '@hidemikimura/vanji';
import tokensRaw from '@hidemikimura/vanji-ui/tokens.css?raw';
import { toast } from '@hidemikimura/vanji-ui';
import type { Entry, Group } from '../catalog.ts';
import { contrastOfVars, opaqueRgb, resolveVar, toRgb, varHex } from '../color.ts';
import { deriveDark, liftContrast, normalizeValue } from '../darken.ts';
import { notifyThemeChange } from '../lab-events.ts';
import { applyOverrides, findDuplicates, scanDecls, setForScheme, splitLightDark } from '../merge.ts';
import { PAIRS, v } from '../pairs.ts';
import { parseDensityCss, parseThemeCss, type Preset } from '../presets.ts';
import { activeScheme, setScheme } from '../scheme.ts';
import themeRaw from '../theme.css?raw';

/** 段階の割合（基準色 600 を、白・黒と混ぜて作る）。あくまで出発点で、あとで一つずつ直してよい */
const MIX: Record<number, [percent: number, mixWith: 'white' | 'black']> = {
  50: [8, 'white'],
  100: [16, 'white'],
  200: [32, 'white'],
  300: [52, 'white'],
  400: [76, 'white'],
  500: [90, 'white'],
  700: [82, 'black'],
  800: [64, 'black'],
  900: [48, 'black'],
  950: [34, 'black'],
};
/** コントラストを直すとき、組み合わせを見直す回数（1 つ直すと、別の組み合わせが変わることがある） */
const FIX_PASSES = 3;

/** 入っている vanji-ui の既製のテーマ（themes/*.css）と、余白の段階（tokens.css の data-vj-density） */
export const THEMES: Preset[] = Object.values(
  import.meta.glob<string>('/node_modules/@hidemikimura/vanji-ui/dist/themes/*.css', { query: '?raw', import: 'default', eager: true }),
)
  .map(parseThemeCss)
  .sort((a, b) => a.name.localeCompare(b.name));
export const DENSITIES: Preset[] = parseDensityCss(tokensRaw);

/** ライブラリの既定のライト・ダーク（tokens.css の light-dark）。変数名 → [ライト, ダーク] */
const DEFAULTS = new Map(
  // 余白の段階より前（:root の基本の値と、参照する値の 2 つのかたまり）。見つからなければ全体（>>> 0 で -1 が最大値になる）
  scanDecls(tokensRaw.slice(0, tokensRaw.indexOf(':where([data-vj-density') >>> 0)).flatMap(d => {
    const pair = splitLightDark(d.value);
    return pair ? [[d.name, pair] as const] : [];
  }),
);

/** いまの theme.css の中身（保存すると、画面を読み込み直さずに入れ替わる） */
let themeSource: string = themeRaw;
import.meta.hot?.accept('../theme.css?raw', mod => {
  if (mod) themeSource = mod.default as string;
});

const root = () => document.documentElement;
/** theme.css に書いてある値（同じ変数が複数あれば、効いている いちばん下の値） */
const declared = (name: string) => scanDecls(themeSource).findLast(d => d.name === name)?.value;
/** いま効いている値（var() は解決された値）。宣言されていなければ空 */
export const currentValue = (name: string): string => getComputedStyle(root()).getPropertyValue(name).trim();
/** theme.css に同じ変数が複数回あるか（あれば、いちばん下の行だけが効く） */
export const duplicatesNow = () => findDuplicates(themeSource);

/** 試し中の値（変数名 → 値）。ブラウザの中だけ。「theme.css をコピー」で theme.css に入る */
export const overrides = signal<ReadonlyMap<string, string>>(new Map());
export const themeChoice = signal('');
export const densityChoice = signal('');
/** 出発点（既製のテーマ・余白の段階）が当てた変数。選び直したら、前の分を外してから当てる */
let fromPreset: Record<'theme' | 'density', ReadonlySet<string>> = { theme: new Set(), density: new Set() };
/** 「ライトからダークを作る」で作ったダークの値（もう一度押したとき、手で直した色と区別するため） */
let generatedDark: ReadonlyMap<string, string> = new Map();

const withEntry = (name: string, value: string | undefined) => {
  const next = new Map(overrides());
  if (value === undefined) next.delete(name);
  else next.set(name, value);
  overrides.set(next);
  if (value === undefined) root().style.removeProperty(name);
  else root().style.setProperty(name, value);
};

/** 試しの値を当てる。空なら、その変更を取り消す（theme.css の値に戻る） */
export function setValue(name: string, value: string): void {
  withEntry(name, value.trim() === '' ? undefined : value.trim());
  notifyThemeChange();
}

/** いまの値（試し中の値、なければ theme.css の値） */
const now = (name: string) => overrides().get(name) ?? declared(name);

/**
 * 色を、表示中のモード（ライト・ダーク）の側だけ変える。段階（primary-600 など）は、両方のモードで同じ。
 * 1 つの値の変数は、ダークで選ぶと light-dark(いまの値, 選んだ色) になる。
 */
export function setColor(group: Group, entry: Entry, value: string): void {
  if (group.scale || value === '') return setValue(entry.name, value);
  setValue(entry.name, setForScheme(now(entry.name), activeScheme(), value));
}

/** 段階（50〜950）を、600 の色から作る */
export function generateScale(group: Group): void {
  const scaleName = group.scale!;
  const base = varHex(`--vj-color-${scaleName}-600`);
  for (const { name } of group.entries) {
    const mix = MIX[Number(name.split('-').pop())];
    if (mix) withEntry(name, `color-mix(in oklab, ${base} ${mix[0]}%, ${mix[1]})`);
  }
  withEntry(`--vj-color-${scaleName}-600`, base);
  notifyThemeChange();
  toast.info(`${scaleName} の段階を、600 の色から作りました。一つずつ直せます。`);
}

/** 出発点を当てる。前に当てた分を外してから、選んだものの値を、試しの値として入れる */
export function applyPreset(kind: 'theme' | 'density', name: string): void {
  for (const n of fromPreset[kind]) withEntry(n, undefined);
  const preset = (kind === 'theme' ? THEMES : DENSITIES).find(p => p.name === name);
  for (const d of preset?.decls ?? []) withEntry(d.name, d.value);
  fromPreset = { ...fromPreset, [kind]: new Set(preset?.decls.map(d => d.name) ?? []) };
  (kind === 'theme' ? themeChoice : densityChoice).set(preset ? name : '');
  notifyThemeChange();
}

/** 試した変更を、すべて捨てる */
export function resetAll(notify = true): void {
  for (const name of overrides().keys()) root().style.removeProperty(name);
  overrides.set(new Map());
  fromPreset = { theme: new Set(), density: new Set() };
  generatedDark = new Map();
  themeChoice.set('');
  densityChoice.set('');
  if (notify) notifyThemeChange();
}

/** ダークで基準に届かない組み合わせの、前景（names に含まれるものだけ）の明るさを動かす */
function fixDarkContrast(names: ReadonlySet<string>): { fixed: number; failed: number } {
  const fixedNames = new Set<string>();
  for (let pass = 0; pass < FIX_PASSES; pass++) {
    let changed = false;
    for (const [fg, bg, min] of PAIRS) {
      const [fgName, bgName] = [v(fg), v(bg)];
      if (!names.has(fgName)) continue;
      const ratio = contrastOfVars(fgName, bgName, 'dark');
      if (ratio === null || ratio >= min) continue;
      const [fgRgb, bgRgb] = [toRgb(resolveVar(fgName, 'dark')), toRgb(resolveVar(bgName, 'dark'))];
      const lifted = fgRgb && bgRgb ? liftContrast(fgRgb, bgRgb, min) : null;
      if (!lifted) continue;
      withEntry(fgName, setForScheme(now(fgName), 'dark', lifted));
      generatedDark = new Map([...generatedDark, [fgName, lifted]]);
      fixedNames.add(fgName);
      changed = true;
    }
    if (!changed) break;
  }
  const failed = PAIRS.filter(([fg, bg, min]) => {
    const ratio = contrastOfVars(v(fg), v(bg), 'dark');
    return ratio !== null && ratio < min;
  }).length;
  return { fixed: fixedNames.size, failed };
}

/**
 * ライトの色から、ダークの色を作る（darken.ts）。手で直したダークの色は残す。
 * 作ったあと、ダークで基準に届かない組み合わせは、作った文字・枠の明るさを動かして直す。
 */
export function generateDark(): void {
  const made = new Set<string>();
  let kept = 0;
  for (const [name, [defaultLight, defaultDark]] of DEFAULTS) {
    const current = now(name);
    if (!current) continue;
    const pair = splitLightDark(current);
    const isOurs = (dark: string) => [defaultDark, generatedDark.get(name) ?? defaultDark].some(d => normalizeValue(d) === normalizeValue(dark));
    if (pair && !isOurs(pair[1])) {
      kept++;
      continue;
    }
    const light = pair ? pair[0] : current;
    const dark = deriveDark({ light, defaultLight, defaultDark }, opaqueRgb);
    made.add(name);
    generatedDark = new Map([...generatedDark, [name, dark]]);
    const value = `light-dark(${light}, ${dark})`;
    if (normalizeValue(value) !== normalizeValue(current)) withEntry(name, value);
  }
  const { fixed, failed } = fixDarkContrast(made);
  setScheme('dark');
  notifyThemeChange();
  const message =
    `ライトの色から、ダークの色を作りました（${made.size} 個）。` +
    (kept ? `手で直したダークの色 ${kept} 個は、そのままです。` : '') +
    (fixed ? `コントラストのために、${fixed} 個の明るさを直しました。` : '') +
    (failed ? `${failed} 件の組み合わせが基準に届きません。「コントラスト」ページで確かめてください。` : '');
  if (failed) toast.warning(message);
  else toast.success(message);
}

/** theme.css 全体を、調整した値で書き換えた文字列（同じ変数は 1 回だけ。説明のコメントは残る） */
export const mergedThemeCss = (): string => applyOverrides(themeSource, overrides());

/** theme.css 全体をコピーする。ブラウザが許さずにコピーできなければ false */
export async function copyThemeCss(): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(mergedThemeCss());
    toast.success(`theme.css 全体をコピーしました（${overrides().size} 件の変更を反映）。theme.css の中身を、これで置き換えてください（末尾に足さない）。`);
    return true;
  } catch {
    return false;
  }
}

/** theme.css 全体を、ファイルとして保存させる */
export function downloadThemeCss(): void {
  const url = URL.createObjectURL(new Blob([mergedThemeCss()], { type: 'text/css' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: 'theme.css' });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
}

// theme.css を保存して（HMR で）読み込み直されたら、試し中の変更は theme.css の値と食い違うので、捨てる
import.meta.hot?.on('vite:afterUpdate', () => {
  if (overrides().size) resetAll(false);
  notifyThemeChange();
});

const dup = duplicatesNow();
if (dup.length) {
  console.warn(`theme.css に、同じ変数が複数回書かれています（${dup.length} 種類）。いちばん下の行だけが効きます。npm run tidy で整理できます。`, dup.map(d => d.name));
}
