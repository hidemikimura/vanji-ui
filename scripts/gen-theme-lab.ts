// theme-lab/src/theme.css（デザイナーが編集するひな形）を、カタログ（theme-lab/src/catalog.ts）と tokens.css から作る。
// 変数が増えたとき・既定値が変わったときに、保守する人が実行する（デザイナーの編集を上書きするので、配布したあとは使わない）。
// 実行: node scripts/gen-theme-lab.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CATALOG } from '../theme-lab/src/catalog.ts';
import { scanDecls } from '../theme-lab/src/merge.ts';

const root = resolve(import.meta.dirname, '..');
const tokensCss = readFileSync(resolve(root, 'src/styles/tokens.css'), 'utf8');
// :root の基本の値と、参照する値の 2 つのかたまり（後ろの余白の段階のかたまりは含めない）
const densityAt = tokensCss.indexOf(':where([data-vj-density');
if (densityAt < 0) throw new Error('tokens.css: 余白の段階（data-vj-density）が見つかりません');
const rootBlock = tokensCss.slice(0, densityAt);
const tokens = new Map(scanDecls(rootBlock).map(d => [d.name, d.value.replace(/\s+/g, ' ')]));

const HEADER = `/*
 * vanji-ui 管理画面のテーマ（デザイナー用）
 *
 * このファイルの値を書き換えて保存すると、開いているブラウザに、すぐに反映されます。
 *   - 色は、#rrggbb・rgb()・oklch() など、CSS の色ならどれでも書けます。
 *   - var(--vj-…) と書いてある値は、ほかの変数を参照しています（その変数を変えると、一緒に変わります）。
 *   - 部品の作りを変えなくても、この変数だけで、色・角丸・高さ・フォント・影を変えられます。
 * ダークモード: 面・文字・枠などの色は light-dark(ライトの色, ダークの色) で書いてあります。
 *   ヘッダーの右の選択（OS に従う・ライト・ダーク）で切り替えて、それぞれの色を確かめてください。
 *   1 つの色だけを書くと、両方のモードで同じ色になります。
 * 変更したら、「コントラスト」ページで、文字と背景の組み合わせが基準（WCAG 2.2 AA）を満たしているか確かめてください。
 * 画面右下の「テーマ調整」からも、その場で試せます（ブラウザの中だけの試し用。決めた値は、このファイルに書きます）。
 *
 * 使うアプリでは、vanji-ui の style.css のあとに、このファイルを読み込みます。
 */
`;

const lines: string[] = [HEADER, ':root {'];
const advanced: string[] = [];
for (const group of CATALOG) {
  const note = group.note ? `\n     ${group.note}` : '';
  lines.push(`  /* ---- ${group.title} ----${note}\n  */`);
  for (const entry of group.entries) {
    const value = entry.def ?? tokens.get(entry.name);
    if (value === undefined) throw new Error(`既定値がありません: ${entry.name}`);
    if (entry.opt) {
      advanced.push(`  （${group.title}: ${entry.label}）`, `  ${entry.name}: ${value};`);
      continue;
    }
    const label = group.scale || entry.name.includes('neutral-') ? '' : ` /* ${entry.label} */`;
    lines.push(`  ${entry.name}: ${value};${label}`);
  }
  lines.push('');
}
lines.push(
  '  /* ---- 上級（コメントアウトしてあります。使うときは、コメントを外して値を書く） ----',
  '     大きさ（sm / md / lg）や種類（primary・secondary・danger・ghost など）ごとに、既定の値が違うものです。',
  '     指定すると、すべての大きさ・すべての種類に、同じ値が効きます。外に出すのは、（ ）の説明の下の 1 行だけにします。',
  ...advanced,
  '  */',
  '}',
  '',
);
const out = lines.join('\n');
writeFileSync(resolve(root, 'theme-lab/src/theme.css'), out);
console.log(`theme-lab/src/theme.css を作りました（${CATALOG.reduce((n, g) => n + g.entries.length, 0)} 項目）`);
