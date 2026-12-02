import { defineConfig } from 'vitest/config';
import vanji from '@hidemikimura/vanji/vite';

export default defineConfig({
  plugins: [vanji()],
  server: { port: 5199, strictPort: false, open: false },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // theme.css の light-dark() を、そのまま出す（ダークモード）。light-dark() に対応していないブラウザを対象にすると、
    // CSS の圧縮が別の変数に置き換えて、色が効かなくなる
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
  },
  test: { include: ['test/**/*.test.ts'], environment: 'node' },
});
