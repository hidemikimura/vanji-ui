// 部品の props の表を、TypeScript の型（src/index.ts から公開しているインターフェース）から作る。
// 名前・型・必須か・説明（JSDoc）を読む。継承したもの（ControlProps など）も含める。
import { relative, resolve } from 'node:path';
import ts from 'typescript';
import { SUBPATHS } from './subpaths.ts';

export interface ApiMember {
  name: string;
  /** 表に出す型（長ければ切る） */
  type: string;
  /** 切らない型 */
  fullType: string;
  optional: boolean;
  doc: string;
  /** 宣言しているインターフェースの名前（継承したものなら 'ControlProps' など） */
  owner: string;
}

/** 公開しているもの 1 つ */
export interface ApiExport {
  name: string;
  /** 宣言しているファイル（リポジトリからの相対パス） */
  file: string;
  kind: 'function' | 'interface' | 'type' | 'value';
  /** 関数の宣言（本体を除く）や、型の別名の宣言。interface は空（apiMembers で読む） */
  signature: string;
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
  const entries = [entry, ...SUBPATHS.map(name => resolve(repoRoot, `src/${name}/index.ts`))];
  program = ts.createProgram(entries, {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
  });
  checker = program.getTypeChecker();
  exportsByName = new Map();
  for (const file of entries) {
    const source = program.getSourceFile(file);
    const moduleSymbol = source && checker.getSymbolAtLocation(source);
    for (const symbol of moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []) {
      // 名前だけで引くので、入口が違っても同じ名前は使わない
      if (exportsByName.has(symbol.getName())) throw new Error(`${file}: ${symbol.getName()} は、ほかの入口でも公開しています`);
      exportsByName.set(symbol.getName(), symbol);
    }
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
    const fullType = written.replace(/\s+/g, ' ');
    const parent = propDecl?.parent;
    return {
      name: prop.getName(),
      type: shorten(fullType),
      fullType,
      owner: parent && ts.isInterfaceDeclaration(parent) ? parent.name.text : name,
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

/** 値・関数の宣言から、本体を除いた書き方を作る */
function signatureOf(declaration: ts.Declaration, symbol: ts.Symbol): Pick<ApiExport, 'kind' | 'signature'> {
  const type = checker!.getTypeOfSymbolAtLocation(symbol, declaration);
  const call = type.getCallSignatures()[0];
  const written = (text: string) => text.replace(/\s+/g, ' ').trim();
  if (ts.isFunctionDeclaration(declaration)) {
    const params = declaration.parameters.map(p => p.getText()).join(', ');
    const generics = declaration.typeParameters ? `<${declaration.typeParameters.map(p => p.getText()).join(', ')}>` : '';
    const result = declaration.type?.getText() ?? checker!.typeToString(checker!.getReturnTypeOfSignature(call!));
    return { kind: 'function', signature: written(`${symbol.getName()}${generics}(${params}): ${result}`) };
  }
  if (call && type.getProperties().length === 0) return { kind: 'function', signature: written(symbol.getName() + checker!.signatureToString(call, undefined, ts.TypeFormatFlags.NoTruncation)) };
  return { kind: 'value', signature: written(`${symbol.getName()}: ${checker!.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation)}`) };
}

/** src/index.ts と別の入口（SUBPATHS）から公開しているもの（宣言の順ではなく、公開の順） */
export function apiExports(): ApiExport[] {
  load();
  return [...exportsByName!].map(([name, exported]) => {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker!.getAliasedSymbol(exported) : exported;
    const declaration = symbol.declarations![0]!;
    const base = { name, file: relative(repoRoot, declaration.getSourceFile().fileName), doc: ts.displayPartsToString(symbol.getDocumentationComment(checker)).replace(/\s+/g, ' ').trim() };
    if (ts.isInterfaceDeclaration(declaration)) return { ...base, kind: 'interface', signature: '' };
    if (ts.isTypeAliasDeclaration(declaration)) return { ...base, kind: 'type', signature: declaration.getText().replace(/^export\s+/, '').replace(/\s+/g, ' ') };
    return { ...base, ...signatureOf(declaration, symbol) };
  });
}
