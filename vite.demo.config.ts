import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import vanji from '@hidemikimura/vanji/vite';

export default defineConfig({
  root: 'demo',
  plugins: [vanji(), tailwindcss()],
  build: { outDir: '../dist-demo', emptyOutDir: true },
});
