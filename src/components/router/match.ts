export type Params = Record<string, string>;

export interface CompiledPath {
  pattern: RegExp;
  keys: string[];
}

const escape = (text: string) => text.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

/** '/users/:id'・'/files/*' を正規表現にする。* は残り全部（params['*']）。 */
export function compilePath(path: string): CompiledPath {
  const keys: string[] = [];
  const source = path
    .replace(/\/+$/, '')
    .split('/')
    .map(segment => {
      if (segment === '*') {
        keys.push('*');
        return '(.*)';
      }
      if (segment.startsWith(':')) {
        keys.push(segment.slice(1));
        return '([^/]+)';
      }
      return escape(segment);
    })
    .join('/');
  return { pattern: new RegExp(`^${source || ''}/?$`), keys };
}

/** パスが合えば params を返す。 */
export function matchPath(compiled: CompiledPath, pathname: string): Params | undefined {
  const match = compiled.pattern.exec(pathname);
  if (!match) return undefined;
  return Object.fromEntries(compiled.keys.map((key, i) => [key, decodeURIComponent(match[i + 1] ?? '')]));
}
