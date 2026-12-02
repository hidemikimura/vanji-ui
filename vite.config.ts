import { defineConfig } from 'vitest/config';
import vanji from '@hidemikimura/vanji/vite';

// ライブラリのビルド。テンプレートはここで vanji がコンパイルするので、利用側はこのパッケージをコンパイルしなくてよい。
export default defineConfig({
  plugins: [vanji()],
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: true,
    minify: false,
    lib: {
      entry: { index: 'src/index.ts', 'icons/index': 'src/icons/index.ts', 'code-editor/index': 'src/code-editor/index.ts' },
      formats: ['es'],
    },
    rolldownOptions: {
      external: [/^@hidemikimura\/vanji(\/.*)?$/, /^@codemirror\//],
      output: { preserveModules: true, preserveModulesRoot: 'src', entryFileNames: '[name].js' },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
    coverage: { include: ['src/**/*.ts'], exclude: ['src/**/*.test.ts', 'src/test-utils.ts', 'src/test-navigation.ts'] },
  },
});
