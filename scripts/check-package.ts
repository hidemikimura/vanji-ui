// 公開する前に、配布物（dist）が package.json の exports と合っているかを確かめる。
// - exports が指すファイル（型を含む）が、すべてある
// - dist の JS が、src や配らないファイルを読み込んでいない
// - 依存として宣言していないパッケージを読み込んでいない
// 実行: node scripts/check-package.ts（npm run build のあと）
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

interface PackageJson {
  exports: Record<string, string | Record<string, string>>;
  imports?: Record<string, string | Record<string, string>>;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

const root = resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as PackageJson;
const problems: string[] = [];

/** exports の値（文字列か、条件ごとの値）から、ファイルのパスを取り出す。 */
const targetsOf = (value: string | Record<string, string>): string[] => (typeof value === 'string' ? [value] : Object.values(value));

const checkTarget = (key: string, target: string) => {
  if (!target.includes('*')) {
    if (!existsSync(join(root, target))) problems.push(`exports["${key}"] が指す ${target} がありません`);
    return;
  }
  const dir = join(root, dirname(target));
  const suffix = target.slice(target.indexOf('*') + 1);
  const matches = existsSync(dir) ? readdirSync(dir).filter(name => name.endsWith(suffix)) : [];
  if (!matches.length) problems.push(`exports["${key}"] の ${target} に合うファイルがありません`);
};

for (const [key, value] of Object.entries({ ...pkg.exports, ...pkg.imports })) {
  for (const target of targetsOf(value)) checkTarget(key, target);
}

const listJs = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'types' ? [] : listJs(path);
    return entry.name.endsWith('.js') ? [path] : [];
  });

const declared = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.peerDependencies ?? {})]);
const IMPORT = /(?:^|[\s;])(?:import|export)\b[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/gm;
const packageName = (spec: string) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]);

for (const file of listJs(join(root, 'dist'))) {
  const source = readFileSync(file, 'utf8');
  for (const match of source.matchAll(IMPORT)) {
    const spec = match[1] ?? match[2];
    const where = file.slice(root.length + 1);
    if (spec.startsWith('.')) {
      if (!existsSync(resolve(dirname(file), spec))) problems.push(`${where}: ${spec} がありません`);
    } else if (spec.startsWith('#')) {
      if (!pkg.imports?.[spec]) problems.push(`${where}: package.json の imports に無い ${spec} を読み込んでいます`);
    } else if (!declared.has(packageName(spec))) {
      problems.push(`${where}: 依存に無いパッケージ ${spec} を読み込んでいます`);
    }
  }
}

if (problems.length) {
  console.error(`配布物に ${problems.length} 件の問題があります:\n${problems.map(p => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
console.info('配布物は exports と合っています');
