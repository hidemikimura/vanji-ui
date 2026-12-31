import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import vanji from '@hidemikimura/vanji/vite';
import { defineConfig, type Plugin } from 'vite';
import { resetApi } from './plugins/api.ts';
import { SUBPATHS } from './plugins/subpaths.ts';
import { generatePages } from './plugins/pages.ts';

const repo = resolve(import.meta.dirname, '..');

/** 本文・例・Do / Don't・部品の型が変わったら、ページを作り直して読み込み直す */
function docsPages(): Plugin {
  return {
    name: 'vanji-docs-pages',
    configureServer(server) {
      const watched = ['content', 'examples', 'dos'].map(d => resolve(import.meta.dirname, d));
      const src = resolve(repo, 'src');
      server.watcher.add([...watched, src]);
      const regenerate = async (file: string) => {
        const inSrc = file.startsWith(src);
        if (!inSrc && !watched.some(w => file.startsWith(w))) return;
        if (inSrc) resetApi();
        try {
          await generatePages();
          server.ws.send({ type: 'full-reload' });
        } catch (error) {
          server.config.logger.error(String(error));
        }
      };
      server.watcher.on('change', regenerate).on('add', regenerate).on('unlink', regenerate);
    },
  };
}

export default defineConfig(async () => {
  const pages = await generatePages();
  return {
    root: import.meta.dirname,
    // GitHub Pages ではリポジトリ名の下に置かれる（SITE_BASE=/vanji-ui/）
    base: process.env.SITE_BASE ?? '/',
    plugins: [vanji(), tailwindcss(), docsPages()],
    resolve: {
      alias: [
        { find: '@hidemikimura/vanji-ui/icons', replacement: resolve(repo, 'src/icons/index.ts') },
        ...SUBPATHS.map(name => ({ find: `@hidemikimura/vanji-ui/${name}`, replacement: resolve(repo, `src/${name}/index.ts`) })),
        { find: /^@hidemikimura\/vanji-ui$/, replacement: resolve(repo, 'src/index.ts') },
      ],
    },
    server: { fs: { allow: [repo] } },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      rollupOptions: { input: pages },
      // light-dark() をそのまま出す（古いブラウザ向けに変換すると、ダークの色が効かなくなる）
      cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    },
  };
});
