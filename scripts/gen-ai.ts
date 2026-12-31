// AI 向けの仕様（llms.txt・llms/*.md）と、Skill の参照（skills/vanji-ui/references）を作る。
// 元: 型と JSDoc（src）、サイトの文書と見本（site）、操作テスト（e2e）、手書きのメモ（ai）。作ったものは git に入れ、npm にも含める。
// 実行: npm run gen:ai
//       npm run check:ai  … 作り直した結果と、今のファイルが同じか、文書の中のコードが型に合うかを確かめる（CI）
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { apiExports, type ApiExport } from '../site/plugins/api.ts';
import { FEATURES, SUBPATHS } from '../site/plugins/subpaths.ts';
import { CATEGORIES } from '../site/plugins/pages.ts';
import { componentDoc, controlProps, exportsOf, renderSnippets, root, type ComponentDoc } from './ai/component-doc.ts';
import { lintInlineEach, lintSnippets, plainSnippetsIn } from './ai/lint-snippets.ts';
import { checkSnippets, snippetsIn, VANJI } from './ai/snippets.ts';

const REFERENCES = 'skills/vanji-ui/references';
/** 見本の画面を、そのまま Skill の参照にする（フォルダーごと）。 */
const SAMPLES = ['admin', 'recruiting'];
const GENERATED_NOTE = '<!-- npm run gen:ai で作ったファイル。直接は書き換えない -->';
/** 操作の手本を取り出すテスト。#region の名前は、すべてのファイルで重ならないようにする */
const SPECS = ['e2e/members.spec.ts', 'e2e/recruiting.spec.ts', 'e2e/draft-datetime.spec.ts'];
const read = (path: string) => readFileSync(join(root, path), 'utf8');
const filesIn = (dir: string) => (existsSync(join(root, dir)) ? readdirSync(join(root, dir)).sort() : []);
const markdownIn = (dir: string) => filesIn(dir).filter(name => name.endsWith('.md'));

const componentIndex = (docs: readonly ComponentDoc[]) =>
  CATEGORIES.map(category => {
    const rows = docs.filter(d => d.category === category).sort((a, b) => a.order - b.order);
    return `### ${category}\n\n${rows.map(d => `- [${d.names.join('・')}](llms/${d.id}.md): ${d.description}`).join('\n')}`;
  }).join('\n\n');

/** 辞書のように長い値は、名前と説明だけを載せる */
const MAX_SIGNATURE = 200;
const othersList = (exports: readonly ApiExport[]) =>
  exports.map(e => `- \`${e.signature && e.signature.length <= MAX_SIGNATURE ? e.signature : e.name}\`${e.doc ? `: ${e.doc}` : ''}`).join('\n');

/** e2e の「// #region 名前」のかたまりを取り出す（字下げを詰める） */
function region(source: string, name: string): string {
  const match = new RegExp(`^( *)// #region ${name}\\n([\\s\\S]*?)^ *// #endregion$`, 'm').exec(source);
  if (!match) throw new Error(`e2e に #region ${name} がありません`);
  return match[2]!.replace(new RegExp(`^${match[1]}`, 'gm'), '').trim();
}

function testingGuide(): string {
  const spec = SPECS.map(read).join('\n');
  return read('ai/testing.md').replace(/^::region ([\w-]+)$/gm, (_, name: string) => `\`\`\`ts\n${region(spec, name)}\n\`\`\``);
}

function generate(): { files: Map<string, string>; exports: ApiExport[] } {
  const exports = apiExports();
  const docs = markdownIn('site/content/components').map(name => componentDoc(name.replace(/\.md$/, ''), exports));
  const covered = new Set(docs.flatMap(d => exportsOf(d.id, exports)));
  const others = exports.filter(e => !covered.has(e) && e.name !== 'ControlProps');
  const llms = renderSnippets(read('ai/llms.md')).replace('{{control-props}}', controlProps).replace('{{components}}', () => componentIndex(docs)).replace('{{others}}', () => othersList(others));
  const files = new Map<string, string>([
    ['llms.txt', llms],
    ...docs.map(d => [`llms/${d.id}.md`, d.text] as const),
    [`${REFERENCES}/testing.md`, `${GENERATED_NOTE}\n\n${testingGuide()}`],
    ...SAMPLES.flatMap(dir => filesIn(`site/examples/${dir}`).map(name => [`${REFERENCES}/${dir}/${name}`, read(`site/examples/${dir}/${name}`)] as const)),
  ]);
  return { files, exports };
}

const markdownUnder = (dir: string): string[] =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? markdownUnder(`${dir}/${e.name}`) : e.name.endsWith('.md') ? [`${dir}/${e.name}`] : []));

const listGenerated = () => [...markdownIn('llms').map(n => `llms/${n}`), ...SAMPLES.flatMap(dir => filesIn(`${REFERENCES}/${dir}`).map(n => `${REFERENCES}/${dir}/${n}`))];

function snippetProblems(exports: readonly ApiExport[], generated: ReadonlyMap<string, string>): string[] {
  const sources = ['ai/llms.md', ...markdownIn('ai/components').map(n => `ai/components/${n}`), 'skills/vanji-ui/SKILL.md'];
  const entryOf = (e: ApiExport) => SUBPATHS.find(name => e.file.startsWith(`src/${name}/`));
  const namesOf = (entry: string | undefined) => exports.filter(e => entryOf(e) === entry).map(e => e.name);
  const values = { '@hidemikimura/vanji-ui': namesOf(undefined), ...Object.fromEntries(FEATURES.map(name => [`@hidemikimura/vanji-ui/${name}`, namesOf(name)])) };
  const orphans = markdownIn('ai/components').filter(n => !existsSync(join(root, 'site/content/components', n))).map(n => `ai/components/${n}: 対応する部品のページがありません`);
  const snippets = sources.flatMap(path => snippetsIn(path, read(path)));
  // 型だけでは「行が古いまま」のような誤りが見つからないので、vanji の診断にも通す
  const prose = ['README.md', ...markdownUnder('site/content'), ...markdownUnder('site/dos')];
  const all = { '@hidemikimura/vanji': VANJI, ...values };
  const plain = prose.flatMap(path => plainSnippetsIn(path, read(path)));
  return [...orphans, ...checkSnippets(snippets, values), ...lintSnippets([...snippets, ...plain], all), ...[...sources, ...prose].flatMap(path => lintInlineEach(path, read(path))), ...[...generated].flatMap(([path, text]) => (path.endsWith('.ts') ? [] : lintInlineEach(path, text)))];
}

const check = process.argv.includes('--check');
const { files, exports } = generate();
const stale = listGenerated().filter(path => !files.has(path));
const problems = snippetProblems(exports, files);

if (check) {
  problems.push(...[...files].filter(([path, text]) => !existsSync(join(root, path)) || read(path) !== text).map(([path]) => `${path}: 実装・文書と合っていません（npm run gen:ai で作り直す）`));
  problems.push(...stale.map(path => `${path}: もう作られないファイルです`));
} else {
  for (const path of stale) rmSync(join(root, path));
  for (const [path, text] of files) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
}

if (problems.length) {
  console.error(`AI 向けの文書に ${problems.length} 件の問題があります:\n${problems.map(p => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
console.info(`AI 向けの文書は実装と合っています（${files.size} ファイル）`);
