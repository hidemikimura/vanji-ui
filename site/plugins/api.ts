// 部品の props の表を、TypeScript の型（src/index.ts から公開しているインターフェース）から作る。
// 名前・型・必須か・説明（JSDoc）を読む。継承したもの（ControlProps など）も含める。
import { resolve } from 'node:path';
import ts from 'typescript';

export interface ApiMember {
  name: string;
  type: string;
  optional: boolean;
  doc: string;
}

const repoRoot = resolve(import.meta.dirname, '../..');
const MAX_TYPE_LENGTH = 90;

let program: ts.Program | undefined;
let checker: ts.TypeChecker | undefined;
let exportsByName: Map<string, ts.Symbol> | undefined;

/** 型の検査器を、src/index.ts から作る（最初の 1 回だけ。変更を反映するには reset する） */
function load(): void {
  if (program) return;
  const entry = resolve(repoRoot, 'src/index.ts');
  const codeEditor = resolve(repoRoot, 'src/code-editor/index.ts');
  program = ts.createProgram([entry, codeEditor], {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
  });
  checker = program.getTypeChecker();
  exportsByName = new Map();
  for (const file of [entry, codeEditor]) {
    const source = program.getSourceFile(file);
    const moduleSymbol = source && checker.getSymbolAtLocation(source);
    for (const symbol of moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []) exportsByName.set(symbol.getName(), symbol);
  }
}

/** 型の表を作り直す（開発サーバーで、src が変わったとき） */
export function resetApi(): void {
  program = undefined;
  checker = undefined;
  exportsByName = undefined;
}

/** 型の書き方のうち、文字列などのリテラルの和の別名（ButtonVariant など）を、中身に置き換える（読む人が値を知れるように） */
function expandLiteralAliases(node: ts.TypeNode): string {
  const replacements: { start: number; end: number; text: string }[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isTypeReferenceNode(n) && !n.typeArguments) {
      const symbol = checker!.getSymbolAtLocation(n.typeName);
      const target = symbol && symbol.flags & ts.SymbolFlags.Alias ? checker!.getAliasedSymbol(symbol) : symbol;
      if (target && target.flags & ts.SymbolFlags.TypeAlias) {
        const aliased = checker!.getDeclaredTypeOfSymbol(target);
        const parts = aliased.isUnion() ? aliased.types : [aliased];
        if (parts.every(t => t.isLiteral() || t.flags & ts.TypeFlags.BooleanLiteral)) {
          replacements.push({ start: n.getStart(), end: n.getEnd(), text: parts.map(t => checker!.typeToString(t).replace(/"/g, "'")).join(' | ') });
          return;
        }
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(node);
  const base = node.getStart();
  let text = node.getText();
  for (const r of replacements.sort((a, b) => b.start - a.start)) text = text.slice(0, r.start - base) + r.text + text.slice(r.end - base);
  return text;
}

const shorten = (text: string) => (text.length > MAX_TYPE_LENGTH ? `${text.slice(0, MAX_TYPE_LENGTH - 1)}…` : text);

/** インターフェースの名前（'ButtonProps' など）から、メンバーの一覧を返す。見つからなければ undefined */
export function apiMembers(name: string): ApiMember[] | undefined {
  load();
  const exported = exportsByName!.get(name);
  if (!exported) return undefined;
  const symbol = exported.flags & ts.SymbolFlags.Alias ? checker!.getAliasedSymbol(exported) : exported;
  const declaration = symbol.declarations?.[0];
  if (!declaration) return undefined;
  const type = checker!.getDeclaredTypeOfSymbol(symbol);
  return checker!.getPropertiesOfType(type).map(prop => {
    const propDecl = prop.valueDeclaration ?? prop.declarations?.[0];
    const propType = propDecl ? checker!.getTypeOfSymbolAtLocation(prop, propDecl) : checker!.getTypeOfSymbol(prop);
    // 宣言どおりの書き方（MaybeReactive<…> など）を優先する（展開した型は長く読みにくい）
    const written = propDecl && (ts.isPropertySignature(propDecl) || ts.isPropertyDeclaration(propDecl)) && propDecl.type ? expandLiteralAliases(propDecl.type) : checker!.typeToString(propType);
    return {
      name: prop.getName(),
      type: shorten(written.replace(/\s+/g, ' ')),
      optional: (prop.flags & ts.SymbolFlags.Optional) !== 0,
      doc: ts.displayPartsToString(prop.getDocumentationComment(checker)).replace(/\s+/g, ' ').trim(),
    };
  });
}

/** 関数の説明（JSDoc）。部品の関数（'Button' など）の 1 行の説明に使う */
export function apiSummary(name: string): string {
  load();
  const exported = exportsByName!.get(name);
  if (!exported) return '';
  const symbol = exported.flags & ts.SymbolFlags.Alias ? checker!.getAliasedSymbol(exported) : exported;
  return ts.displayPartsToString(symbol.getDocumentationComment(checker)).replace(/\s+/g, ' ').trim();
}
