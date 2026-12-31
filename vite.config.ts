import { resolve } from 'node:path';
import { SUBPATHS } from './site/plugins/subpaths';
import { defineConfig, type Plugin } from 'vitest/config';
import vanji from '@hidemikimura/vanji/vite';

/**
 * 開発時だけの診断（src/internal/diagnostics.ts）を、package.json の imports（#diagnostics）から読むようにする。
 * 利用側のバンドラーが、開発では診断を、本番では何もしない diagnostics-off を選ぶ。
 */
const externalDiagnostics = (): Plugin => ({
  name: 'vanji-ui-diagnostics',
  enforce: 'pre',
  apply: (config, { command }) => command === 'build' && !!config.build?.lib,
  resolveId: (source, importer) => (importer && source.endsWith('internal/diagnostics') ? { id: '#diagnostics', external: true } : null),
});

// ライブラリのビルド。テンプレートはここで vanji がコンパイルするので、利用側はこのパッケージをコンパイルしなくてよい。
export default defineConfig({
  plugins: [vanji(), externalDiagnostics()],
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: true,
    minify: false,
    lib: {
      entry: { index: 'src/index.ts', 'icons/index': 'src/icons/index.ts', ...Object.fromEntries(SUBPATHS.map(name => [`${name}/index`, `src/${name}/index.ts`])), 'internal/diagnostics': 'src/internal/diagnostics.ts', 'internal/diagnostics-off': 'src/internal/diagnostics-off.ts' },
      formats: ['es'],
    },
    rolldownOptions: {
      external: [/^@hidemikimura\/vanji(\/.*)?$/, /^@codemirror\//],
      output: { preserveModules: true, preserveModulesRoot: 'src', entryFileNames: '[name].js' },
    },
  },
  resolve: {
    // 文書の例（site/examples）を、利用側と同じ import のまま試すため（テストだけで使う）
    alias: [
      { find: '@hidemikimura/vanji-ui/icons', replacement: resolve(import.meta.dirname, 'src/icons/index.ts') },
      ...SUBPATHS.map(name => ({ find: `@hidemikimura/vanji-ui/${name}`, replacement: resolve(import.meta.dirname, `src/${name}/index.ts`) })),
      { find: /^@hidemikimura\/vanji-ui$/, replacement: resolve(import.meta.dirname, 'src/index.ts') },
    ],
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'site/**/*.test.ts', 'scripts/**/*.test.ts'],
    // 配布物で動かすテストは、npm run check:package が実行する
    exclude: ['**/node_modules/**', 'scripts/consumer/**'],
    coverage: { include: ['src/**/*.ts'], exclude: ['src/**/*.test.ts', 'src/test-utils.ts', 'src/test-navigation.ts'] },
  },
});
