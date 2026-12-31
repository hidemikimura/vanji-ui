// AI 向けの文書とサイトの本文の中のコードを、vanji のコンパイラに通す。
// - ```ts right と、サイト・README の ```ts … 警告が 1 つも出ないこと
// - ```ts wrong code=<診断>            … 書いた診断が、ちょうど出ること（書いていなければ、警告は出ない = 診断では見つからない誤り）
// - 文章や表の中の `each(…)`           … 行が古いままになる・作り直される書き方でないこと
import { compile } from '@hidemikimura/vanji/compiler';
import ts from 'typescript';
import { withImports, type Snippet } from './snippets.ts';

type Exports = Readonly<Record<string, readonly string[]>>;

const toJs = (code: string) => ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, verbatimModuleSyntax: true } }).outputText;

/** 警告の診断コード。コンパイルエラーは、そのまま文にして返す。 */
export function diagnosticsOf(code: string): string[] {
  try {
    return (compile(toJs(code))?.warnings ?? []).map(w => w.code);
  } catch (error) {
    return [`コンパイルエラー: ${(error as Error).message.split('\n')[0]}`];
  }
}

export function lintSnippets(snippets: readonly Snippet[], exportsOf: Exports): string[] {
  return snippets
    .filter(s => s.kind !== 'type-error')
    .flatMap(({ file, line, kind, code, diagnostic }) => {
      const found = [...new Set(diagnosticsOf(withImports(code, exportsOf)))].join('・');
      return found === (diagnostic ?? '') ? [] : [`${file}:${line}（${kind}）: vanji の診断が「${diagnostic ?? 'なし'}」のはずが「${found || 'なし'}」です`];
    });
}

const PLAIN_FENCE = /^```ts\n([\s\S]*?)^```$/gm;
/** 種類を書いていない ```ts（サイトの本文・README）。 */
export const plainSnippetsIn = (file: string, text: string): Snippet[] =>
  [...text.matchAll(PLAIN_FENCE)].map(m => ({ file, line: text.slice(0, m.index).split('\n').length, kind: 'right', code: m[1]! }));

/** 文章の中の `each(…)`。… で省いたものは、書き方の例ではないので見ない。 */
export function lintInlineEach(file: string, text: string): string[] {
  return text.split('\n').flatMap((content, i) =>
    [...content.matchAll(/`(each\([^`]*\))`/g)]
      .map(m => m[1]!)
      .filter(code => !code.includes('…'))
      .flatMap(code => diagnosticsOf(`import { each, html } from '@hidemikimura/vanji';\nhtml\`<div>\${${code}}</div>\`;`).map(found => `${file}:${i + 1}: \`${code}\` は正しい書き方ではありません（${found}）`)),
  );
}
