// 部品ごとの AI 向け仕様（llms/<部品>.md）を、型・JSDoc・サイトの文書・見本・ai/components の手書きのメモから作る。
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import matter from 'gray-matter';
import { apiMembers, type ApiExport, type ApiMember } from '../../site/plugins/api.ts';
import { SUBPATHS } from '../../site/plugins/subpaths.ts';
import { ALL as THEME_VARS } from '../../theme-lab/src/catalog.ts';
import { PUBLIC_CLASSES } from './public-classes.ts';

export const root = resolve(import.meta.dirname, '../..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

/** 同じページで説明する、別のフォルダーの部品 */
const EXTRA_DIRS: Readonly<Record<string, readonly string[]>> = { stack: ['src/components/grid/'] };
const CONTROL = 'ControlProps';

export interface ComponentDoc {
  id: string;
  title: string;
  category: string;
  order: number;
  description: string;
  /** import できる関数・値の名前 */
  names: string[];
  text: string;
}

const dirsOf = (id: string) => [SUBPATHS.includes(id) ? `src/${id}/` : `src/components/${id}/`, ...(EXTRA_DIRS[id] ?? [])];
export const exportsOf = (id: string, all: readonly ApiExport[]) => all.filter(e => dirsOf(id).some(dir => e.file.startsWith(dir)));

/** `| … |` の表の 1 マス */
const cell = (text: string) => text.replace(/\|/g, '\\|');

/** いつ読まれるか。型の書き方と JSDoc から決める（双方向は、JSDoc の「書き込めるシグナル」が目印） */
export function timingOf(member: ApiMember): string {
  if (/^\(.*\) =>|^\(\(/.test(member.fullType) && !member.fullType.includes('MaybeReactive')) return /^on[A-Z]/.test(member.name) ? 'コールバック' : '関数';
  if (member.fullType.startsWith('Signal<')) return 'シグナルが必須';
  if (member.doc.includes('書き込めるシグナル')) return '双方向';
  if (member.fullType.includes('MaybeReactive<')) return '追従';
  if (/\bContent\b/.test(member.fullType)) return '中身';
  return '作成時';
}

const DEFAULT_DOCS: Readonly<Record<string, string>> = { class: '外側の要素に足すクラス。' };

function propsTable(name: string): string {
  const members = apiMembers(name) ?? [];
  // ControlProps 自身の表では、すべてが自分の props
  const isShared = (m: ApiMember) => name !== CONTROL && m.owner === CONTROL;
  const own = members.filter(m => !isShared(m));
  const shared = members.filter(isShared);
  if (!members.length) throw new Error(`${name}: 表に載せる props がありません`);
  const missing = own.filter(m => !m.doc && !DEFAULT_DOCS[m.name] && /Props$/.test(name));
  if (missing.length) throw new Error(`${name}: JSDoc のない props があります（${missing.map(m => m.name).join(', ')}）`);
  const required = (m: ApiMember) => (m.optional ? '' : '**必須** ');
  const isProps = /Props$/.test(name);
  const rows = [...own].sort((a, b) => Number(a.optional) - Number(b.optional)).map(m => `| \`${m.name}\` | \`${cell(m.fullType)}\` | ${isProps ? `${timingOf(m)} | ` : ''}${required(m)}${cell(m.doc || DEFAULT_DOCS[m.name] || '')} |`);
  const head = isProps ? '| 名前 | 型 | 読む時 | 説明 |\n| --- | --- | --- | --- |' : '| 名前 | 型 | 説明 |\n| --- | --- | --- |';
  const common = shared.length ? `\n\n入力部品に共通の props（llms.txt）: ${shared.map(m => `\`${m.name}\``).join('・')}` : '';
  return `### ${name}\n\n${head}\n${rows.join('\n')}${common}`;
}

/** 共通の props（ControlProps）の表。llms.txt に載せる */
export const controlProps = () => propsTable(CONTROL).replace(/^### .*\n\n/, '');

function apiSection(exports: readonly ApiExport[]): string {
  const callable = exports.filter(e => e.kind === 'function' || e.kind === 'value');
  const interfaces = exports.filter(e => e.kind === 'interface');
  const aliases = exports.filter(e => e.kind === 'type');
  return [
    '```ts',
    ...callable.map(e => `${e.signature}${e.doc ? ` // ${e.doc}` : ''}`),
    '```',
    '',
    ...interfaces.map(e => `${propsTable(e.name)}\n`),
    ...(aliases.length ? ['### そのほかの型\n', '```ts', ...aliases.map(e => e.signature), '```'] : []),
  ].join('\n');
}

/** 見本のソース（見出しの行を外す） */
export function exampleSource(id: string): { title: string; code: string } {
  const raw = read(`site/examples/${id}.ts`);
  const title = /^\/\/\s*title:\s*(.+?)\s*$/m.exec(raw)?.[1] ?? id;
  return { title, code: raw.replace(/^\/\/\s*(title|frame):.*\n/gm, '').trim() };
}
const exampleBlock = (id: string) => {
  const { title, code } = exampleSource(id);
  return `### ${title}\n\n\`\`\`ts\n${code}\n\`\`\``;
};

/** ほかのページへのリンクを、同じパッケージの中のファイルへ向ける（ガイドは公開しているサイトへ） */
const relink = (text: string, id: string) =>
  text
    .replace(/\]\((?:\.\.\/)+guide\/([\w-]+)\/\)/g, '](https://hidemikimura.github.io/vanji-ui/guide/$1/)')
    .replace(/\]\((?:\.\.\/)+components\/([\w-]+)\/\)/g, '](./$1.md)')
    .replace(/\]\(\.\.\/([\w-]+)\/\)/g, '](./$1.md)')
    .replaceAll(`](./${id}.md)`, '](#)');

/** 最初の見出しより前の説明 */
const introOf = (body: string) => body.split(/^## /m)[0]!.replace(/^::.*\n?/gm, '').trim();

/** サイトの本文から、使い方の見本と API の表を除いた説明の節を取り出す。指示だけの節は消える */
function siteSections(body: string): string {
  const SKIP = /^(使い方|Do \/ Don't|API|アイコンの一覧)$/;
  return body
    .split(/^(?=## )/m)
    .filter(section => section.startsWith('## ') && !SKIP.test(section.slice(3).split('\n')[0]!.trim()))
    .map(section => section.replace(/^::.*\n?/gm, '').replace(/\n{3,}/g, '\n\n').trim())
    .filter(section => section.includes('\n'))
    .join('\n\n');
}

const SNIPPET_LABEL: Readonly<Record<string, string>> = { wrong: '誤り（型は通るが、動きが違う）', 'type-error': '誤り（型エラーになる）', right: '正しい' };
/** 手書きのメモの ```ts wrong / type-error / right を、見出しの付いたふつうのコードにする */
export const renderSnippets = (text: string) =>
  text.replace(/^```ts (wrong|type-error|right)(?: code=([\w-]+))?(?: name=[\w-]+)?$/gm, (_, kind: string, code?: string) => `${SNIPPET_LABEL[kind]}${code ? `。ビルドで vanji の警告 \`${code}\` が出る` : ''}:\n\n\`\`\`ts`);

const filesUnder = (dir: string): string[] =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? filesUnder(`${dir}${e.name}/`) : e.name.endsWith('.ts') && !e.name.endsWith('.test.ts') ? [`${dir}${e.name}`] : []));

/** その部品が読む、部品ごとの CSS 変数（全体のトークンは除く） */
function cssVariables(id: string): string {
  const source = dirsOf(id).flatMap(filesUnder).map(read).join('\n');
  const all = source + (/\btextFrameClass\b/.test(source) ? read('src/internal/control.ts') : '');
  const used = new Set(all.match(/--vj-[a-z0-9-]+/g) ?? []);
  // Drawer は、Dialog と同じ作りの中身を使う
  const usesDialog = id === 'drawer' ? (name: string) => name === '--vj-dialog-padding' : () => false;
  const own = THEME_VARS.filter(v => v.def !== undefined && (used.has(v.name) || usesDialog(v.name)));
  return own.map(v => `- \`${v.name}\`: ${v.label}（既定 \`${v.def}\`）`).join('\n');
}

/** 公開の目印として保証するクラス */
function publicClasses(id: string): string {
  const classes = Object.entries(PUBLIC_CLASSES[id] ?? {});
  if (!classes.length) return '';
  const list = classes.map(([component, name]) => `- \`${name}\`: \`${component}\` のいちばん外側の要素`).join('\n');
  return `## 公開クラス\n\n${list}\n\n変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。`;
}

const dos = (id: string) => (existsSync(join(root, `site/dos/${id}.md`)) ? read(`site/dos/${id}.md`).replace(/^## Do$/m, '**する**').replace(/^## Don't$/m, '**しない**').trim() : '');

export function componentDoc(id: string, all: readonly ApiExport[]): ComponentDoc {
  const page = matter(read(`site/content/components/${id}.md`));
  const { title, category, order, description } = page.data as { title: string; category: string; order: number; description: string };
  const exports = exportsOf(id, all);
  const names = exports.filter(e => e.kind === 'function' || e.kind === 'value').map(e => e.name);
  if (!names.length) throw new Error(`${id}: 公開している関数がありません`);
  const notePath = `ai/components/${id}.md`;
  if (!existsSync(join(root, notePath))) throw new Error(`${notePath} がありません（名前の付け方と、よくある誤りを書く）`);
  const note = matter(read(notePath));
  const extra = (note.data as { examples?: string[] }).examples ?? [];
  const basic = existsSync(join(root, `site/examples/${id}/basic.ts`)) ? [`${id}/basic`] : [];
  const examples = [...new Set([...basic, ...extra])];
  const vars = cssVariables(id);
  const from = SUBPATHS.includes(id) ? `@hidemikimura/vanji-ui/${id}` : '@hidemikimura/vanji-ui';
  const sections = [
    `# ${title}\n\n${introOf(page.content) || `${description}。`}`,
    `\`\`\`ts\nimport { ${names.join(', ')} } from '${from}';\n\`\`\``,
    renderSnippets(note.content.trim()),
    examples.length ? `## 例\n\n${examples.map(exampleBlock).join('\n\n')}` : '',
    `## API\n\n「読む時」の意味は llms.txt の「値の渡し方」にあります。\n\n${apiSection(exports)}`,
    siteSections(page.content),
    vars ? `## CSS 変数\n\n${vars}\n\n色・角丸などの全体のトークン（\`--vj-color-*\`・\`--vj-radius-*\`）は \`@hidemikimura/vanji-ui/tokens.css\` にあります。` : '',
    publicClasses(id),
    `## 使い分け\n\n${dos(id)}`,
  ];
  const text = relink(sections.filter(Boolean).join('\n\n'), id);
  return { id, title, category, order, description, names, text: `${text.replace(/\n{3,}/g, '\n\n').trim()}\n` };
}
