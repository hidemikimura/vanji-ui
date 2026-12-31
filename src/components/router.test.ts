import { effect, html, signal } from '@hidemikimura/vanji';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { installFakeNavigation, type FakeNavigation } from '../test-navigation';
import { $, render } from '../test-utils';
import { isChunkLoadError } from './router/chunk-error';
import { compilePath, matchPath } from './router/match';
import { createRouter, type Router, type RouterOptions } from './router/router';
import { RouterView } from './router/router-view';

let navigation: FakeNavigation;
let uninstall: () => void;
let router: Router | undefined;
const tick = () => new Promise(r => setTimeout(r));

beforeEach(() => {
  history.replaceState(null, '', '/');
  ({ navigation, uninstall } = installFakeNavigation());
});
afterEach(() => {
  router?.dispose();
  router = undefined;
  uninstall();
  sessionStorage.clear();
});

const mountRouter = (options: RouterOptions) => {
  const r = createRouter(options);
  router = r;
  return render(() => RouterView(r));
};

describe('path matching', () => {
  test('params and wildcards', () => {
    expect(matchPath(compilePath('/users/:id'), '/users/42')).toEqual({ id: '42' });
    expect(matchPath(compilePath('/users/:id'), '/users/42/')).toEqual({ id: '42' });
    expect(matchPath(compilePath('/users/:id'), '/users')).toBeUndefined();
    expect(matchPath(compilePath('/files/*'), '/files/a/b.txt')).toEqual({ '*': 'a/b.txt' });
    expect(matchPath(compilePath('/'), '/')).toEqual({});
    expect(matchPath(compilePath('/a.b'), '/axb')).toBeUndefined();
  });

  test('chunk load errors are recognised', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /a.js'))).toBe(true);
    expect(isChunkLoadError(new Error('boom'))).toBe(false);
  });
});

describe('router (Navigation API)', () => {
  const routes: RouterOptions['routes'] = [
    { path: '/', render: () => html`<h1>ホーム</h1><a href="/users/7">7</a><a href="/files/a.pdf" data-router-ignore>pdf</a><a href="/x.csv" download>csv</a>`, title: 'ホーム' },
    { path: '/users/:id', name: 'user', render: ({ params, navigationType }) => html`<h1>ユーザー ${params.id}</h1><p>${navigationType ?? ''}</p>`, title: ({ params }) => `ユーザー ${params.id}` },
  ];

  test('link clicks become app navigations; back and forward work', async () => {
    const host = mountRouter({ routes, notFound: () => html`<h1>見つかりません</h1>` });
    await tick();
    expect($(host, 'h1').textContent).toBe('ホーム');
    $<HTMLAnchorElement>(host, 'a').click();
    await tick();
    expect(location.pathname).toBe('/users/7');
    expect($(host, 'h1').textContent).toBe('ユーザー 7');
    expect($(host, 'p').textContent).toBe('push');
    expect(document.title).toBe('ユーザー 7');
    expect(document.activeElement).toBe($(host, 'h1'));
    await navigation.back().finished;
    expect($(host, 'h1').textContent).toBe('ホーム');
    await navigation.forward().finished;
    expect($(host, 'p').textContent).toBe('traverse');
    expect(navigation.fullNavigations).toEqual([]);
  });

  test('ignored links, downloads and paths outside base are left to the browser', async () => {
    const host = mountRouter({ routes });
    await tick();
    $<HTMLAnchorElement>(host, 'a[data-router-ignore]').click();
    $<HTMLAnchorElement>(host, 'a[download]').click();
    expect(navigation.fullNavigations.map(u => new URL(u).pathname)).toEqual(['/files/a.pdf', '/x.csv']);
    router!.dispose();
    const based = createRouter({ routes, base: '/admin' });
    router = based;
    navigation.navigate('/elsewhere');
    expect(navigation.fullNavigations.at(-1)).toContain('/elsewhere');
  });

  test('navigate passes data once and keeps state in the entry', async () => {
    const seen: unknown[] = [];
    mountRouter({ routes: [{ path: '/', render: () => 'home' }, { path: '/p', render: ({ data, state }) => (seen.push([data?.flash, state?.tab]), 'p') }] });
    await router!.navigate('/p', { data: { flash: '保存しました' }, state: { tab: 'b' } });
    expect(seen).toEqual([['保存しました', 'b']]);
    await navigation.back().finished;
    await navigation.forward().finished;
    expect(seen.at(-1)).toEqual([undefined, 'b']);
  });

  test('load runs before render and stale loads are aborted', async () => {
    const aborted = vi.fn();
    const host = mountRouter({
      routes: [
        { path: '/', render: () => 'home' },
        {
          path: '/slow/:id',
          load: ({ params, signal }) =>
            new Promise<string>(resolve => {
              signal.addEventListener('abort', aborted);
              setTimeout(() => resolve(`loaded ${params.id}`), params.id === '1' ? 30 : 0);
            }),
          render: ({ loaded }) => String(loaded),
        },
      ],
    });
    const first = router!.navigate('/slow/1');
    expect(router!.busy()).toBe(true);
    await router!.navigate('/slow/2');
    await first;
    await new Promise(r => setTimeout(r, 40));
    expect(aborted).toHaveBeenCalled();
    expect(host.textContent).toContain('loaded 2');
    expect(router!.busy()).toBe(false);
  });

  test('busy goes back to false when a load is aborted by a navigation to a page without load', async () => {
    mountRouter({
      routes: [
        { path: '/', render: () => 'home' },
        { path: '/plain', render: () => 'plain' },
        { path: '/slow', load: ({ signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))), render: () => 'slow' },
      ],
    });
    await tick();
    void router!.navigate('/slow');
    expect(router!.busy()).toBe(true);
    await router!.navigate('/plain');
    await tick();
    expect(router!.busy()).toBe(false);
  });

  test('busy goes back to false when a load is aborted by a navigation left to the browser', async () => {
    const host = mountRouter({
      routes: [
        { path: '/', render: () => html`<a href="/files/a.pdf" data-router-ignore>pdf</a>` },
        { path: '/slow', load: () => new Promise<void>(resolve => setTimeout(resolve, 10)), render: () => 'slow' },
      ],
    });
    await tick();
    void router!.navigate('/slow');
    expect(router!.busy()).toBe(true);
    $<HTMLAnchorElement>(host, 'a').click();
    await new Promise(r => setTimeout(r, 20));
    expect(router!.busy()).toBe(false);
  });

  test('not found and error pages set document.title (default text or the title options)', async () => {
    document.title = '前のページ';
    mountRouter({ routes: [{ path: '/', render: () => 'home', title: 'ホーム' }, { path: '/bad', load: async () => Promise.reject(new Error('boom')), render: () => 'x' }] });
    await tick();
    await router!.navigate('/nowhere');
    expect(document.title).toBe('ページが見つかりません');
    await router!.navigate('/bad');
    expect(document.title).toBe('ページを読み込めませんでした');
    router!.dispose();
    router = createRouter({
      routes: [{ path: '/bad', load: async () => Promise.reject(new Error('boom')), render: () => 'x' }],
      notFoundTitle: ({ url }) => `${url.pathname} はありません`,
      errorTitle: error => `失敗: ${(error as Error).message}`,
    });
    await router.navigate('/nowhere');
    expect(document.title).toBe('/nowhere はありません');
    await router.navigate('/bad');
    expect(document.title).toBe('失敗: boom');
  });

  test('navigate adds base to root-relative paths, but not twice', async () => {
    history.replaceState(null, '', '/admin/');
    uninstall();
    ({ navigation, uninstall } = installFakeNavigation());
    const seen: string[] = [];
    router = createRouter({ base: '/admin', routes: [{ path: '/', render: () => 'home' }, { path: '/users/:id', name: 'user', render: () => 'user' }], onChange: ({ params }) => seen.push(params.id) });
    await router.navigate('/users/1');
    expect(location.pathname).toBe('/admin/users/1');
    await router.navigate(router.href('user', { id: 2 }));
    expect(location.pathname).toBe('/admin/users/2');
    await router.navigate('/admin');
    expect(location.pathname).toBe('/admin');
    await router.navigate('/users/3?tab=a');
    expect(location.pathname + location.search).toBe('/admin/users/3?tab=a');
    expect(seen).toEqual([undefined, '1', '2', undefined, '3']);
    expect(navigation.fullNavigations).toEqual([]);
  });

  test('setQuery changes the URL without rebuilding the page', async () => {
    const renders = signal(0);
    const onChange = vi.fn();
    mountRouter({ routes: [{ path: '/', render: ({ query }) => (renders.update(n => n + 1), `page ${query.get('page') ?? '1'}`) }], onChange });
    await tick();
    await router!.setQuery({ page: 2 });
    expect(location.search).toBe('?page=2');
    expect(router!.current()?.ctx.query.get('page')).toBe('2');
    expect(renders()).toBe(1);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ queryOnly: true }));
  });

  test('navigate called while a page is being rendered still shows the new page', async () => {
    const host = mountRouter({
      routes: [
        { path: '/', render: () => { effect(() => void router!.navigate('/next', { replace: true })); return html`<p>最初</p>`; } },
        { path: '/next', render: () => html`<h1>次</h1>`, title: '次' },
        { path: '/other', render: () => { void router!.navigate('/next'); return html`<p>途中</p>`; } },
      ],
    });
    await tick();
    expect([location.pathname, host.textContent?.trim(), document.title]).toEqual(['/next', expect.stringContaining('次'), '次']);
    expect(host.textContent).not.toContain('最初');
    await router!.navigate('/other');
    await tick();
    expect([location.pathname, host.querySelector('h1')?.textContent]).toEqual(['/next', '次']);
    expect(host.textContent).not.toContain('途中');
  });

  test('errors render the error view', async () => {
    const host = mountRouter({ routes: [{ path: '/', load: async () => Promise.reject(new Error('boom')), render: () => 'x' }], error: e => `失敗: ${(e as Error).message}` });
    await tick();
    expect(host.textContent).toContain('失敗: boom');
  });

  test('scrollContainer positions are saved per entry and restored on back', async () => {
    const box = document.createElement('div');
    box.id = 'scroller';
    document.body.append(box);
    mountRouter({ routes: [{ path: '/', render: () => 'a' }, { path: '/b', render: () => 'b' }], scrollContainer: '#scroller' });
    await tick();
    box.scrollTop = 120;
    await router!.navigate('/b');
    expect(box.scrollTop).toBe(0);
    await navigation.back().finished;
    expect(box.scrollTop).toBe(120);
  });

  test('reloads are left to the browser; positions saved on pagehide come back after the first render', async () => {
    mountRouter({ routes: [{ path: '/', render: () => 'a' }] });
    await tick();
    const reload = navigation.reload();
    await reload.finished;
    expect(navigation.fullNavigations).toHaveLength(1);
    // ページを離れる直前の位置を保存し、読み直したあとの最初の表示で戻す
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    Object.defineProperty(window, 'scrollY', { value: 300, configurable: true });
    window.dispatchEvent(new Event('pagehide'));
    router!.dispose();
    Object.defineProperty(navigation, 'activation', { value: { navigationType: 'reload' }, configurable: true });
    const again = createRouter({ routes: [{ path: '/', render: () => 'a' }] });
    router = again;
    await tick();
    expect(scrollTo).toHaveBeenCalledWith(0, 300);
    scrollTo.mockRestore();
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
  });

  test('without the Navigation API, navigate falls back to a full page load', async () => {
    uninstall();
    const assign = vi.fn();
    vi.stubGlobal('location', { ...location, href: 'http://localhost:3000/', assign });
    const r = createRouter({ routes });
    await r.navigate('/users/1');
    expect(assign).toHaveBeenCalledWith('http://localhost:3000/users/1');
    r.dispose();
    vi.unstubAllGlobals();
    ({ navigation, uninstall } = installFakeNavigation());
  });
});
