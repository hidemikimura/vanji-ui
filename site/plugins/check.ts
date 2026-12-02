// ページを書き出さずに、すべてのページを作れるかを確かめる（例・型・Do / Don't の参照の誤り）。
// 実行: npm run check:site（例の型の検査は npm run typecheck:site）
import { generatePages } from './pages.ts';

const files = await generatePages({ write: false });
console.log(`すべてのページを作れます（${files.length} ページ）`);
