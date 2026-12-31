// content/**/*.md と examples/**/*.ts から、静的な HTML のページを作る（GitHub Pages に置けるよう、ページごとに 1 つの HTML）。
// 作る先は site/ の直下（index.html, guide/*/index.html, components/*/index.html, frames/*/index.html）。git では管理しない。
//
// Markdown の中で使える指示（行に単独で書く）:
//   ::example <部品>/<名前>   examples/<部品>/<名前>.ts を、動く見本とソースで出す
//   ::source <パス>           examples/<パス> のソースだけを出す（見本を分けたファイル）
//   ::api <型の名前>          props の表（TypeScript の型から。例: ::api ButtonProps）
//   ::dos <部品>              dos/<部品>.md の Do / Don't を 2 つの欄で出す
//   ::tokens                  デザイントークンの表（src/styles/tokens.css から）
//   ::icons                   同梱のアイコンの一覧
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';
import { createHighlighter, type Highlighter } from 'shiki';
import { apiMembers, apiSummary } from './api.ts';

type Markdown = InstanceType<typeof MarkdownIt>;

const siteRoot = resolve(import.meta.dirname, '..');
const repoRoot = resolve(siteRoot, '..');
const LANGS = ['html', 'css', 'ts', 'bash', 'json'];
// コントラストの高いテーマ（WCAG AA）。ライトとダークの色を両方出し、light-dark() でページの color-scheme に合わせる
const THEMES = { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' };
const GENERATED = ['index.html', 'guide', 'components', 'frames'];
/** 部品のページの、サイドバーでのまとまりの順 */
export const CATEGORIES = ['枠組み', '表示', '入力', 'オーバーレイ', '業務機能'];
const GITHUB = 'https://github.com/hidemikimura/vanji-ui';
/** 選んだライト・ダークを、描く前に戻す（一瞬、別の色で描かれないように。src/main.ts と同じキー） */
const SCHEME_SCRIPT = `<script>try{var s=localStorage.getItem('vj-docs-scheme');if(s)document.documentElement.dataset.vjScheme=s}catch(e){}</script>`;

interface Page {
  src: string;
  /** site からの相対パス */
  out: string;
  title: string;
  section: 'top' | 'guide' | 'components';
  category: string;
  order: number;
  description: string;
  body: string;
}

export interface GenerateOptions {
  /** false なら書き出さず、すべてのページを作れるかだけを確かめる（例・型・Do / Don't の参照の誤りを見つける） */
  write?: boolean;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let highlighter: Highlighter | undefined;
const highlight = (code: string, lang: string) =>
  highlighter!.codeToHtml(code.replace(/\n$/, ''), { lang: LANGS.includes(lang) ? lang : 'text', themes: THEMES, defaultColor: 'light-dark()' });

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const code = (s: string) => `<code>${esc(s)}</code>`;
const table = (label: string, head: string[], rows: string[][]) =>
  `<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(label)}（横にスクロールできます）"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows
    .map(r => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`)
    .join('')}</tbody></table></div>`;

// ---- API の表（TypeScript の型から） ----
function apiHtml(name: string, md: Markdown): string {
  const members = apiMembers(name);
  if (!members) throw new Error(`::api ${name}: src/index.ts から公開している型が見つかりません`);
  const component = name.replace(/Props$/, '');
  const summary = apiSummary(component);
  return (
    (summary ? `<p class="api-summary">${md.renderInline(summary)}</p>` : '') +
    table(
      `${name} の表`,
      ['名前', '型', '説明'],
      members.map(m => [code(m.name) + (m.optional ? '' : ' <small class="required">必須</small>'), code(m.type), md.renderInline(m.doc || '')]),
    )
  );
}

// ---- トークンの表 ----
function tokensHtml(): string {
  const css = readFileSync(resolve(repoRoot, 'src/styles/tokens.css'), 'utf8');
  // 余白の段階より前（:root の基本の値と、参照する値の 2 つのかたまり）
  const densityAt = css.indexOf(':where([data-vj-density');
  if (densityAt < 0) throw new Error('tokens.css: 余白の段階（data-vj-density）が見つかりません');
  const rootBlock = css.slice(0, densityAt);
  const decls = [...rootBlock.matchAll(/^\s*(--vj-[\w-]+):\s*([^;]+);/gm)].map(m => ({ name: m[1]!, value: m[2]!.trim() }));
  const scaleRe = /^--vj-color-(primary|neutral|success|warning|danger|info)-(\d+)$/;
  const scales = new Map<string, string[]>();
  const rest: string[][] = [];
  for (const d of decls) {
    const m = scaleRe.exec(d.name);
    if (m) scales.set(m[1]!, [...(scales.get(m[1]!) ?? []), m[2]!]);
    else {
      const pair = /^light-dark\((.*),\s*([^,]*\(?[^,]*\)?)\)$/.exec(d.value);
      rest.push([code(d.name), code(pair ? pair[1]! : d.value), pair ? code(pair[2]!) : '同じ']);
    }
  }
  return (
    '<h3 id="tokens-scales">色の段階</h3>' +
    table('色の段階の表', ['トークン', '段階 {step}'], [...scales].map(([n, steps]) => [code(`--vj-color-${n}-{step}`), esc(steps.join(', '))])) +
    '<h3 id="tokens-others">そのほかのトークン</h3>' +
    table('そのほかのトークンの表', ['トークン', '既定値', 'ダークモード'], rest)
  );
}

// ---- アイコンの一覧（動く側で描く。名前だけを並べる） ----
function iconsHtml(): string {
  const source = readFileSync(resolve(repoRoot, 'src/icons/heroicons.ts'), 'utf8');
  const names = [...source.matchAll(/export const (\w+): IconDef = \{ name: '([\w-]+)'/g)].map(m => ({ id: m[1]!, name: m[2]! }));
  return `<ul class="icon-grid" aria-label="アイコンの一覧">${names.map(n => `<li><span data-icon="${n.id}"></span><code>${n.id}</code></li>`).join('')}</ul>`;
}

// ---- Do / Don't ----
function dosHtml(name: string, md: Markdown): string {
  const file = resolve(siteRoot, 'dos', `${name}.md`);
  if (!existsSync(file)) throw new Error(`::dos ${name}: dos/${name}.md がありません`);
  const text = readFileSync(file, 'utf8');
  const section = (heading: string) => {
    const m = new RegExp(`^## ${heading}\\s*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, 'm').exec(text);
    return m ? m[1]!.trim() : '';
  };
  const col = (cls: string, heading: string, body: string) =>
    `<section class="dos-col ${cls}" aria-labelledby="${cls}"><h3 id="${cls}">${heading}</h3>${md.render(body)}</section>`;
  return `<div class="dos">${col('dos-do', 'Do（こうする）', section('Do'))}${col('dos-dont', "Don't（避ける）", section("Don't"))}</div>`;
}

// ---- 例 ----
// 例のファイルの先頭に `// title: 見出し`、画面全体を使う例（AppShell など）は `// frame: 高さ(px)` を書く。
// frame の例は単体のページ（frames/<id>/）として作り、iframe で出す。
const frames = new Map<string, string>();
function exampleHtml(id: string, fromDir: string): string {
  const file = resolve(siteRoot, 'examples', `${id}.ts`);
  if (!existsSync(file)) throw new Error(`::example ${id}: examples/${id}.ts がありません`);
  let raw = readFileSync(file, 'utf8');
  const title = /^\/\/\s*title:\s*(.+?)\s*$/m.exec(raw)?.[1] ?? id;
  const height = Number(/^\/\/\s*frame:\s*(\d+)\s*$/m.exec(raw)?.[1] ?? 0);
  raw = raw.replace(/^\/\/\s*(title|frame):.*\n/gm, '');
  const source = raw.trim();
  const uid = id.replace(/[^\w]/g, '-');
  let preview = `<div class="example-mount" data-example="${esc(id)}"></div>`;
  if (height) {
    const out = `frames/${id}/index.html`;
    frames.set(
      out,
      `<!doctype html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${esc(title)}</title>\n${SCHEME_SCRIPT}\n<script type="module" src="/src/frame.ts"></script>\n</head>\n<body>\n<div id="app" data-example="${esc(id)}"></div>\n</body>\n</html>\n`,
    );
    const src = `${relative(fromDir, dirname(out)).replace(/\\/g, '/')}/`;
    preview = `<iframe src="${src}" title="${esc(title)}の見本" loading="lazy" class="example-frame" style="height:${height}px"></iframe><p class="example-frame-link"><a href="${src}" target="_blank" rel="noopener">別のタブで開く</a>（画面の幅を変えて確かめられます）</p>`;
  }
  return `<section class="example" aria-labelledby="ex-${uid}">
<div class="example-bar"><h3 id="ex-${uid}">${esc(title)}</h3>
<div role="tablist" aria-label="${esc(title)}の表示"><button type="button" role="tab" id="ex-${uid}-tab-preview" aria-controls="ex-${uid}-preview" aria-selected="true">見本</button><button type="button" role="tab" id="ex-${uid}-tab-source" aria-controls="ex-${uid}-source" aria-selected="false" tabindex="-1">ソース</button></div>
<button type="button" class="example-copy">コピー</button><span class="example-status" role="status"></span></div>
<div role="tabpanel" id="ex-${uid}-preview" aria-labelledby="ex-${uid}-tab-preview" class="example-preview">${preview}</div>
<div role="tabpanel" id="ex-${uid}-source" aria-labelledby="ex-${uid}-tab-source" class="example-source" tabindex="0" hidden>${highlight(source, 'ts')}</div>
<template class="example-raw">${esc(source)}</template>
</section>`;
}

/** 見本の一部のファイル。長いので、たたんで出す */
function sourceHtml(path: string): string {
  const file = resolve(siteRoot, 'examples', path);
  if (!existsSync(file)) throw new Error(`::source ${path}: examples/${path} がありません`);
  return `<details><summary><code>${esc(path.split('/').at(-1)!)}</code></summary>${highlight(readFileSync(file, 'utf8'), path.endsWith('.css') ? 'css' : 'ts')}</details>`;
}

// ---- ページ ----
function loadPages(): Page[] {
  const dir = resolve(siteRoot, 'content');
  return walk(dir)
    .filter(f => f.endsWith('.md'))
    .map(f => {
      const rel = relative(dir, f).replace(/\\/g, '/');
      const { data, content } = matter(readFileSync(f, 'utf8'));
      const isTop = rel === 'index.md';
      const section: Page['section'] = isTop ? 'top' : rel.startsWith('components/') ? 'components' : 'guide';
      if (section === 'components' && !CATEGORIES.includes(String(data.category))) throw new Error(`${rel}: category は ${CATEGORIES.join('・')} のどれかにします`);
      return {
        src: rel,
        out: isTop ? 'index.html' : `${rel.replace(/\.md$/, '')}/index.html`,
        title: String(data.title ?? rel),
        section,
        category: String(data.category ?? ''),
        order: Number(data.order ?? 100),
        description: String(data.description ?? ''),
        body: content,
      };
    })
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'ja'));
}

function render(page: Page, pages: Page[], md: Markdown): string {
  const here = dirname(page.out);
  const href = (out: string) => {
    const r = relative(here, dirname(out)) || '.';
    return (r === '.' ? './' : `${r}/`).replace(/^(?!\.)/, './');
  };
  const source = page.body.replace(/^::(example|source|api|tokens|icons|dos)(?:[ \t]+(\S+))?[ \t]*$/gm, (_: string, kind: string, arg?: string) => `\n<div data-directive="${kind}" data-arg="${arg ?? ''}"></div>\n`);
  const body = md.render(source).replace(/<div data-directive="(example|source|api|tokens|icons|dos)" data-arg="([^"]*)"><\/div>/g, (_, kind: string, arg: string) => {
    switch (kind) {
      case 'example':
        return exampleHtml(arg, here);
      case 'source':
        return sourceHtml(arg);
      case 'api':
        return apiHtml(arg, md);
      case 'dos':
        return dosHtml(arg, md);
      case 'icons':
        return iconsHtml();
      default:
        return tokensHtml();
    }
  });
  const link = (p: Page) => `<li><a href="${href(p.out)}"${p.out === page.out ? ' aria-current="page"' : ''}>${esc(p.title)}</a></li>`;
  const guide = pages.filter(p => p.section === 'guide');
  const components = CATEGORIES.map(category => {
    const list = pages.filter(p => p.section === 'components' && p.category === category);
    return list.length ? `<p class="nav-sub">${category}</p><ul>${list.map(link).join('')}</ul>` : '';
  }).join('');
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}${page.section === 'top' ? '' : ' - vanji-ui'}</title>
${page.description ? `<meta name="description" content="${esc(page.description)}">` : ''}
${SCHEME_SCRIPT}
<script type="module" src="/src/main.ts"></script>
</head>
<body>
<a class="skip" href="#main">本文へ移動</a>
<header class="site-header">
  <a class="brand" href="${href('index.html')}">vanji-ui</a>
  <span class="header-spacer"></span>
  <button type="button" class="scheme-toggle" aria-pressed="false">ダーク</button>
  <a class="gh" href="${GITHUB}">GitHub</a>
</header>
<div class="layout">
  <details class="nav-toggle" open>
    <summary>メニュー</summary>
    <nav aria-label="ドキュメント"><p class="nav-heading">ガイド</p><ul>${guide.map(link).join('')}</ul><p class="nav-heading">コンポーネント</p>${components}</nav>
  </details>
  <main id="main">
    <h1>${esc(page.title)}</h1>
    ${page.description && page.section === 'components' ? `<p class="lead">${esc(page.description)}</p>` : ''}
    ${body}
  </main>
</div>
</body>
</html>
`;
}

/** すべてのページを作って、作った HTML の絶対パスの一覧を返す */
export async function generatePages(options: GenerateOptions = {}): Promise<string[]> {
  const write = options.write ?? true;
  highlighter ??= await createHighlighter({ themes: Object.values(THEMES), langs: LANGS });
  const md = new MarkdownIt({ html: true, highlight: (c, l) => highlight(c, l) });
  const pages = loadPages();
  if (write) for (const g of GENERATED) rmSync(resolve(siteRoot, g), { recursive: true, force: true });
  frames.clear();
  const files: string[] = [];
  const errors: string[] = [];
  for (const page of pages) {
    try {
      const html = render(page, pages, md);
      const out = resolve(siteRoot, page.out);
      if (write) {
        mkdirSync(dirname(out), { recursive: true });
        writeFileSync(out, html);
      }
      files.push(out);
    } catch (error) {
      errors.push(`${page.src}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (errors.length) throw new Error(`ページを作れませんでした:\n${errors.join('\n')}`);
  for (const [rel, content] of frames) {
    const out = resolve(siteRoot, rel);
    if (write) {
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, content);
    }
    files.push(out);
  }
  return files;
}
