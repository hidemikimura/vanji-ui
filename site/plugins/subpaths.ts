// 本体（@hidemikimura/vanji-ui）とは別の入口。使う画面だけが読み込む。
// 増やすときは、package.json の exports と site/tsconfig.json の paths にも足す（npm run check:package と typecheck:site が確かめる）。

/** 業務機能（状態と、その部品）。 */
export const FEATURES = ['form', 'filter', 'data-table', 'guard', 'access', 'draft', 'datetime'] as const;
/** icons を除く、すべての別の入口。 */
export const SUBPATHS: readonly string[] = ['code-editor', ...FEATURES];
