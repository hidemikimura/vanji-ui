// 配布物（npm pack の中身）を、利用側と同じ形で使えるかを確かめる。
// - 同梱の 2 つの見本（skills/vanji-ui/references）が、配布物の型に合い、本番ビルドできる
// - 業務機能の入口（form など）が、使っていない見本の JS に入らない
// - 開発時だけの診断が、本番の JS に入らず、開発では入る。AI 向けの文書も入らない
// 実行: node scripts/check-consumer.ts（npm run build と npm run gen:ai のあと）
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const root = resolve(import.meta.dirname, '..');
const work = mkdtempSync(join(tmpdir(), 'vanji-ui-consumer-'));
const app = join(work, 'app');
const packageDir = join(app, 'node_modules/@hidemikimura/vanji-ui');
/** 診断（src/internal/diagnostics.ts）の文の一部。'[vanji-ui]' は、ふつうの例外の文にも付く */
const DIAGNOSTIC = '操作した値がどこにも保存されません';
/** 業務機能の入口ごとの、使っていれば JS に残る文字（部品のクラス名）。 */
const FEATURE_MARKS = ['vj-form-field', 'vj-filter-condition', 'vj-column-resizer', 'vj-selection-bar', 'vj-access'];
interface Sample {
  /** skills/vanji-ui/references の中のフォルダー */
  dir: string;
  entry: string;
  title: string;
  usesFeatures: boolean;
}
const SAMPLES: readonly Sample[] = [
  { dir: 'admin', entry: 'members', title: '既存の部品だけの見本', usesFeatures: false },
  { dir: 'recruiting', entry: 'applicants', title: '業務機能を使う見本', usesFeatures: true },
];
const REQUIRED = ['llms.txt', 'llms/table.md', 'skills/vanji-ui/SKILL.md', 'skills/vanji-ui/references/testing.md'];
const problems: string[] = [];

const run = (command: string, args: string[], env: Record<string, string> = {}) => execFileSync(command, args, { cwd: app, env: { ...process.env, ...env }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const bin = (name: string) => join(root, 'node_modules/.bin', name);

function install(): void {
  mkdirSync(packageDir, { recursive: true });
  const [packed] = JSON.parse(execFileSync('npm', ['pack', '--dry-run=false', '--ignore-scripts', '--json', '--pack-destination', work], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })) as { filename: string }[];
  execFileSync('tar', ['-xzf', join(work, packed!.filename), '-C', packageDir, '--strip-components=1']);
  for (const name of ['@hidemikimura/vanji', 'vite']) symlinkSync(join(root, 'node_modules', name), join(app, 'node_modules', name), 'dir');
}

function writeApp(sample: Sample): void {
  rmSync(join(app, 'src'), { recursive: true, force: true });
  cpSync(join(packageDir, 'skills/vanji-ui/references', sample.dir), join(app, 'src'), { recursive: true });
  const files: Record<string, string> = {
    'package.json': '{ "name": "consumer", "private": true, "type": "module" }',
    'index.html': '<!doctype html><html lang="ja"><body><div id="app"></div><script type="module" src="/src/main.ts"></script></body></html>',
    'src/main.ts': `import '@hidemikimura/vanji-ui/style.css';\nimport { mount } from '@hidemikimura/vanji';\nimport Screen from './${sample.entry}';\nmount(Screen, document.getElementById('app')!);\n`,
    'vite.config.js': "import vanji from '@hidemikimura/vanji/vite';\nexport default { plugins: [vanji()], logLevel: 'error' };\n",
    'tsconfig.json': JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', lib: ['ES2023', 'DOM', 'DOM.Iterable'], strict: true, noEmit: true, types: ['vite/client'] }, include: ['src'] }),
  };
  for (const [name, text] of Object.entries(files)) writeFileSync(join(app, name), text);
}

const assets = (dir: string, extension: string) => readdirSync(join(app, dir, 'assets')).filter(f => f.endsWith(extension)).map(f => readFileSync(join(app, dir, 'assets', f))).reduce((a, b) => Buffer.concat([a, b]), Buffer.alloc(0));
const size = (name: string, data: Buffer) => `${name} ${data.length}（gzip ${gzipSync(data).length} / brotli ${brotliCompressSync(data).length}）`;

function checkBuilds(sample: Sample): void {
  run(bin('tsc'), ['-p', 'tsconfig.json']);
  run(bin('vite'), ['build', '--outDir', 'production']);
  run(bin('vite'), ['build', '--outDir', 'development', '--mode', 'development'], { NODE_ENV: 'development' });
  const js = assets('production', '.js');
  if (js.includes(DIAGNOSTIC)) problems.push('本番の JS に、開発時だけの診断が入っています');
  if (js.includes('llms.txt')) problems.push('本番の JS に、AI 向けの文書への参照が入っています');
  if (!assets('development', '.js').includes(DIAGNOSTIC)) problems.push('開発用のビルドに、診断が入っていません（package.json の imports を確かめる）');
  const wrong = FEATURE_MARKS.filter(mark => js.includes(mark) !== sample.usesFeatures);
  if (wrong.length) problems.push(`${sample.title}: 業務機能が${sample.usesFeatures ? '入っていません' : '、使っていないのに入っています'}（${wrong.join('・')}）`);
  console.info(`${sample.title}の本番ビルド（バイト）: ${size('JS', js)}、${size('CSS', assets('production', '.css'))}`);
}

try {
  install();
  problems.push(...REQUIRED.filter(path => !existsSync(join(packageDir, path))).map(path => `配布物に ${path} がありません`));
  for (const sample of SAMPLES) {
    writeApp(sample);
    checkBuilds(sample);
  }
} catch (error) {
  const { stdout = '', stderr = '', message } = error as Error & { stdout?: string; stderr?: string };
  problems.push([message, stdout, stderr].filter(Boolean).join('\n'));
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`利用側での確認に ${problems.length} 件の問題があります:\n${problems.map(p => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
console.info('配布物を、利用側で型検査・ビルドできます（診断は開発だけに入る）');
