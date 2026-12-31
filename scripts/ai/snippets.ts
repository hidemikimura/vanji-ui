// AI 向けの文書の中の ```ts right / wrong / type-error を、実際の型で検査する（vanji の診断は lint-snippets.ts）。
// right name=<名前> は、配布物を使う利用側のテスト（scripts/consumer）が、文書から取り出して実際に動かす。
// right と wrong は型が通ること（wrong は動きの誤りなので、型では見つからないことも確かめる）、type-error は型で弾かれること。
import { resolve } from 'node:path';
import ts from 'typescript';
import { root } from './component-doc.ts';

export interface Snippet {
  file: string;
  line: number;
  kind: 'right' | 'wrong' | 'type-error';
  code: string;
  /** 出るはずの vanji の診断（wrong code=…）。 */
  diagnostic?: string;
  /** テストが取り出すための名前（right name=…）。 */
  name?: string;
}

/** 名前が見つからない・構文の誤りは、意図した型エラーとは数えない */
const UNRELATED_CODES = new Set([2304, 2307, 2552]);
const FENCE = /^```ts (right|wrong|type-error)(?: code=([\w-]+))?(?: name=([\w-]+))?\n([\s\S]*?)^```$/gm;

export const snippetsIn = (file: string, text: string): Snippet[] =>
  [...text.matchAll(FENCE)].map(m => ({ file, line: text.slice(0, m.index).split('\n').length, kind: m[1] as Snippet['kind'], diagnostic: m[2], name: m[3], code: m[4]! }));

/** 使っている公開の名前を import する（文書では import を省くため） */
export function withImports(code: string, exportsOf: Readonly<Record<string, readonly string[]>>): string {
  const imports = Object.entries(exportsOf).flatMap(([from, names]) => {
    const used = names.filter(name => new RegExp(`(?<![\\w.$'])${name}\\b(?!:)`).test(code) && !new RegExp(`(const|function|let|import[^;]*\\b)\\s*\\b${name}\\b`).test(code));
    return used.length ? [`import { ${used.join(', ')} } from '${from}';`] : [];
  });
  return `${imports.join(' ')}\n${code}\nexport {};\n`;
}

export const VANJI = ['signal', 'computed', 'effect', 'batch', 'untrack', 'onCleanup', 'onMount', 'html', 'each', 'when', 'mount'];

export function checkSnippets(snippets: readonly Snippet[], uiExports: Readonly<Record<string, readonly string[]>>): string[] {
  const config = ts.readConfigFile(resolve(root, 'site/tsconfig.json'), ts.sys.readFile);
  const { options: base } = ts.parseJsonConfigFileContent(config.config, ts.sys, resolve(root, 'site'));
  const options: ts.CompilerOptions = { ...base, noUnusedLocals: false, noUnusedParameters: false, verbatimModuleSyntax: false };
  const sources = new Map(snippets.map((s, i) => [resolve(root, `site/__snippet-${i}.ts`), { snippet: s, text: withImports(s.code, { '@hidemikimura/vanji': VANJI, ...uiExports }) }]));
  const host = ts.createCompilerHost(options);
  const { getSourceFile, fileExists, readFile } = host;
  host.getSourceFile = (name, version, ...rest) => (sources.has(name) ? ts.createSourceFile(name, sources.get(name)!.text, version) : getSourceFile.call(host, name, version, ...rest));
  host.fileExists = name => sources.has(name) || fileExists.call(host, name);
  host.readFile = name => sources.get(name)?.text ?? readFile.call(host, name);
  const program = ts.createProgram([...sources.keys()], options, host);

  return [...sources].flatMap(([name, { snippet }]) => {
    const file = program.getSourceFile(name)!;
    const errors = [...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file)];
    const where = `${snippet.file}:${snippet.line}`;
    const message = (d: ts.Diagnostic) => ts.flattenDiagnosticMessageText(d.messageText, ' ').slice(0, 200);
    if (snippet.kind !== 'type-error') return errors.map(d => `${where}（${snippet.kind}）: 型が通りません: ${message(d)}`);
    const unrelated = errors.filter(d => UNRELATED_CODES.has(d.code) || d.code < 2000);
    if (unrelated.length) return unrelated.map(d => `${where}（type-error）: 意図した誤りではありません: ${message(d)}`);
    return errors.length ? [] : [`${where}（type-error）: 型エラーになりません`];
  });
}
