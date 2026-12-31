import { signal, type ReadSignal } from '@hidemikimura/vanji';
import { t } from '../../internal/i18n';
import type { Content } from '../../internal/props';
import { clearChunkRecovery, isChunkLoadError, recoverFromChunkError } from './chunk-error';
import { compilePath, matchPath, type CompiledPath, type Params } from './match';
import { getNavigation, type NavigateEventLike, type NavigationResultLike, type NavigationType } from './navigation-types';
import { restoreAllScroll, restoreContainerScroll, saveScroll } from './scroll';

export type { Params } from './match';
export type { NavigationType } from './navigation-types';

export interface RouteContext<D = unknown> {
  /** パスの値（'/users/:id' の id。* は params['*']）。 */
  params: Params;
  /** URL の検索文字列。 */
  query: URLSearchParams;
  /** 表示する URL。 */
  url: URL;
  /** push / replace / reload / traverse（戻る・進む）。最初の表示は undefined。 */
  navigationType?: NavigationType;
  /** navigate の data（1 回きり）。 */
  data?: Record<string, unknown>;
  /** navigate の state（履歴に保存され、戻る・進む・リロードで戻る）。 */
  state?: Record<string, unknown>;
  /** load が返した値。 */
  loaded?: D;
}

export interface Route<D = unknown> {
  /** パスのパターン（'/users/:id'・'/files/*'）。base は付けない。上に書いたものが優先。 */
  path: string;
  /** router.href(name, params) で使う名前。 */
  name?: string;
  /** 表示の前に読み込む。古い遷移は signal で中止される。 */
  load?: (ctx: Omit<RouteContext, 'loaded'> & { signal: AbortSignal }) => Promise<D>;
  /** ページの中身を返す（遷移のたびに呼ぶ。setQuery では呼ばない）。 */
  render: (ctx: RouteContext<D>) => Content;
  /** ページのタイトル（document.title）。 */
  title?: string | ((ctx: RouteContext<D>) => string);
}

/**
 * load の結果の型がルートごとに違う配列を受けるための型。render が ctx を受け取る（反変）ので unknown では受けられない。
 */
export type AnyRoute = Route<any>;

export interface RouterOptions {
  /** ルートの並び。 */
  routes: readonly AnyRoute[];
  /** どのルートにも合わないとき。 */
  notFound?: (ctx: RouteContext) => Content;
  /** load が失敗したとき（render の失敗は含まない）。 */
  error?: (error: unknown, ctx: RouteContext) => Content;
  /** notFound のときのページのタイトル（document.title）。既定は「ページが見つかりません」。 */
  notFoundTitle?: string | ((ctx: RouteContext) => string);
  /** error のときのページのタイトル（document.title）。既定は「ページを読み込めませんでした」。 */
  errorTitle?: string | ((error: unknown, ctx: RouteContext) => string);
  /** アプリが置かれているパス（'/admin' など）。外のリンクはブラウザに任せる。 */
  base?: string;
  /** スクロールが window ではなく内側の要素で起きるときの、その要素のセレクター。履歴ごとに位置を保存・復元する。 */
  scrollContainer?: string;
  /** 動的 import の失敗（古くなった画面）で、通常のページ遷移に切り替えて読み直す自動復旧をしない。 */
  noChunkReload?: boolean;
  /**
   * アプリの中の移動（リンク・navigate・戻る・進む）の前に呼ぶ。false で取りやめ、true でそのまま移動する。
   * Promise を返すと、いったん取りやめ、true になったら同じ移動をやり直す（未保存の確認。`@hidemikimura/vanji-ui/guard` の guard.beforeLeave を渡せる）。
   * setQuery・ページ内リンク・base の外への移動・再読み込みでは呼ばない。ブラウザが取り消しを許さない「戻る」では、呼んでも止められない。
   */
  beforeLeave?: (to: { url: URL; navigationType: NavigationType }) => boolean | Promise<boolean>;
  /** ページが表示されたとき。queryOnly は setQuery による変化。 */
  onChange?: (ctx: RouteContext & { route?: AnyRoute; queryOnly: boolean }) => void;
}

export interface NavigateOptions {
  /** 履歴を増やさず、いまのエントリーを置き換える。 */
  replace?: boolean;
  /** 履歴に保存する値（戻る・進む・リロードで RouteContext の state に戻る）。 */
  state?: Record<string, unknown>;
  /** 遷移先に 1 回だけ渡す値（RouteContext の data。履歴には残らない）。 */
  data?: Record<string, unknown>;
}

export interface RouterState {
  route?: AnyRoute;
  ctx: RouteContext;
  /** 表示するもの（ページ・見つからない・エラー）。 */
  view: () => Content;
  error?: unknown;
}

export interface Router {
  /** いま表示しているルート。 */
  current: ReadSignal<RouterState | undefined>;
  /** load の実行中。 */
  busy: ReadSignal<boolean>;
  /** アプリの中で移動する（終わるまで待てる）。'/' で始まるパスで base の外のものには base を付ける。 */
  navigate: (href: string, options?: NavigateOptions) => Promise<void>;
  /** ページを作り直さず、URL の検索文字列だけを差し替える（値が null・undefined・'' なら消す）。 */
  setQuery: (params: Record<string, string | number | null | undefined>, options?: { replace?: boolean }) => Promise<void>;
  /** 名前のルートの URL を作る（router.href('user', { id: 1 })）。 */
  href: (name: string, params?: Record<string, string | number>) => string;
  /** 監視をやめる。 */
  dispose: () => void;
}

/** navigate / setQuery から navigate イベントへ渡す情報。 */
interface RouterInfo {
  vanjiRouter: true;
  data?: Record<string, unknown>;
  queryOnly?: boolean;
  /** beforeLeave で許可された移動のやり直し */
  allowed?: boolean;
}

interface ResolveOptions {
  signal: AbortSignal;
  navigationType?: NavigationType;
  data?: Record<string, unknown>;
  state?: Record<string, unknown>;
  queryOnly?: boolean;
}

const isRouterInfo = (info: unknown): info is RouterInfo => typeof info === 'object' && info !== null && (info as RouterInfo).vanjiRouter === true;
const asState = (value: unknown): Record<string, unknown> | undefined => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined);

/**
 * シングルページアプリのルーター（Navigation API）。同じオリジンへのリンク・戻る・進むは、そのままアプリの中の移動になる
 * （ダウンロード・ページ内リンク・フォームの送信・data-router-ignore の付いた要素からの移動、base の外はブラウザに任せる）。
 * 表示は RouterView(router)。Navigation API の無いブラウザでは、ふつうのページ遷移になる。
 */
export function createRouter(options: RouterOptions): Router {
  const navigation = getNavigation();
  const base = (options.base ?? '').replace(/\/+$/, '');
  const compiled: { route: AnyRoute; path: CompiledPath }[] = options.routes.map(route => ({ route, path: compilePath(route.path) }));
  const current = signal<RouterState | undefined>(undefined);
  const busy = signal(false);
  let initial: AbortController | undefined = new AbortController();
  let disposed = false;

  const container = () => (options.scrollContainer ? document.querySelector(options.scrollContainer) : null);
  const inBase = (url: URL) => !base || url.pathname === base || url.pathname.startsWith(`${base}/`);
  const stripBase = (pathname: string) => (base && pathname.startsWith(base) ? pathname.slice(base.length) || '/' : pathname);
  // '/' で始まるパスはアプリの中のパスとみなし、base を付ける。すでに base の下のもの（router.href の結果）はそのまま
  const withBase = (href: string) => {
    if (!base || !href.startsWith('/') || href.startsWith('//')) return href;
    const pathname = href.split(/[?#]/)[0];
    return pathname === base || pathname.startsWith(`${base}/`) ? href : base + href;
  };
  // いちばん新しい resolve の番号。古い遷移が busy を書き換えないようにする
  let generation = 0;

  const show = (state: RouterState, queryOnly: boolean) => {
    current.set(state);
    options.onChange?.({ ...state.ctx, route: state.route, queryOnly });
  };

  const resolve = async (url: URL, opts: ResolveOptions): Promise<void> => {
    const id = ++generation;
    // 中止された load が残っていても、いまの遷移に合わせて戻す
    const settle = () => {
      if (id === generation) busy.set(false);
    };
    const found = compiled.map(c => ({ route: c.route, params: matchPath(c.path, stripBase(url.pathname)) })).find(c => c.params);
    const ctx: RouteContext = { params: found?.params ?? {}, query: url.searchParams, url, navigationType: opts.navigationType, data: opts.data, state: opts.state };
    const previous = current();
    if (opts.queryOnly && previous && previous.route === found?.route) {
      settle();
      return show({ ...previous, ctx: { ...previous.ctx, query: url.searchParams, url, navigationType: opts.navigationType } }, true);
    }
    if (previous && !found?.route.load) {
      // render の途中で navigate されると、描いている最中の表示は自分の変化に気づけず、前のページが残る。描き終わってから切り替える
      // （load のあるルートは、load を待つあいだに描き終わる）
      settle();
      await Promise.resolve();
      if (opts.signal.aborted) return;
    }
    if (!found) {
      settle();
      document.title = typeof options.notFoundTitle === 'function' ? options.notFoundTitle(ctx) : (options.notFoundTitle ?? t('router.notFound'));
      return show({ ctx, view: () => options.notFound?.(ctx) ?? null }, false);
    }
    const route = found.route;
    let loaded: unknown;
    if (route.load) {
      busy.set(true);
      try {
        loaded = await route.load({ ...ctx, signal: opts.signal });
      } catch (error) {
        settle();
        if (opts.signal.aborted) return;
        if (!options.noChunkReload && isChunkLoadError(error) && recoverFromChunkError(url)) return;
        document.title = typeof options.errorTitle === 'function' ? options.errorTitle(error, ctx) : (options.errorTitle ?? t('router.error'));
        return show({ route, ctx, error, view: () => options.error?.(error, ctx) ?? null }, false);
      }
      settle();
      if (opts.signal.aborted) return;
    } else settle();
    clearChunkRecovery();
    const full: RouteContext = { ...ctx, loaded };
    if (route.title) document.title = typeof route.title === 'function' ? route.title(full) : route.title;
    show({ route, ctx: full, view: () => route.render(full) }, false);
  };

  const run = async (result: NavigationResultLike): Promise<void> => {
    // 中止（次の遷移が始まった・取りやめた）は失敗ではないので、待つだけにする
    await Promise.allSettled([result.committed, result.finished]);
  };
  /** 取りやめた移動を、確認のあとでやり直す */
  const replay = (e: NavigateEventLike, info: RouterInfo | undefined) => {
    if (!navigation) return;
    const allowed: RouterInfo = { ...info, vanjiRouter: true, allowed: true };
    if (e.navigationType === 'traverse') return void run(navigation.traverseTo(e.destination.key, { info: allowed }));
    void run(navigation.navigate(e.destination.url, { history: e.navigationType === 'replace' ? 'replace' : 'push', state: e.destination.getState(), info: allowed }));
  };
  const canLeave = (e: NavigateEventLike, url: URL, info: RouterInfo | undefined): boolean => {
    // 取り消せない移動（続けて押した「戻る」など）は、確認しても止められない
    if (!options.beforeLeave || !e.cancelable) return true;
    const answer = options.beforeLeave({ url, navigationType: e.navigationType });
    if (answer === true) return true;
    e.preventDefault();
    if (answer !== false) void answer.then(ok => ok && !disposed && replay(e, info));
    return false;
  };

  const onNavigate = (event: Event) => {
    const e = event as NavigateEventLike;
    // リロードは本当に読み直す（デプロイ後の読み直しなど）。位置は pagehide で保存し、最初の表示のあとで戻す
    if (!e.canIntercept || e.navigationType === 'reload' || e.hashChange || e.downloadRequest !== null || e.formData) return;
    const url = new URL(e.destination.url);
    if (!inBase(url) || e.sourceElement?.closest?.('[data-router-ignore]')) return;
    const info = isRouterInfo(e.info) ? e.info : undefined;
    if (!info?.queryOnly && !info?.allowed && !canLeave(e, url, info)) return;
    initial?.abort();
    initial = undefined;
    const queryOnly = !!info?.queryOnly;
    const inner = container();
    saveScroll(navigation?.currentEntry?.key, inner);
    e.intercept({
      focusReset: 'manual',
      // 内側でスクロールするレイアウトは自分で戻す。window はブラウザが、ページの中身が入ったあとで戻す
      scroll: queryOnly || inner ? 'manual' : 'after-transition',
      handler: async () => {
        await resolve(url, { signal: e.signal, navigationType: e.navigationType, data: info?.data, state: asState(e.destination.getState()), queryOnly });
        if (!inner || queryOnly || e.signal.aborted) return;
        const restored = e.navigationType === 'traverse' && restoreContainerScroll(e.destination.key, inner);
        if (!restored) inner.scrollTop = 0;
      },
    });
  };

  const navigate = async (href: string, opts: NavigateOptions = {}): Promise<void> => {
    const url = new URL(withBase(href), location.href);
    if (!navigation) {
      location.assign(url.href);
      return;
    }
    const info: RouterInfo = { vanjiRouter: true, data: opts.data };
    await run(navigation.navigate(url.href, { history: opts.replace ? 'replace' : 'push', state: opts.state, info }));
  };

  const setQuery = async (params: Record<string, string | number | null | undefined>, opts: { replace?: boolean } = {}): Promise<void> => {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries(params)) {
      if (value === null || value === undefined || value === '') url.searchParams.delete(key);
      else url.searchParams.set(key, String(value));
    }
    if (!navigation) {
      location.assign(url.href);
      return;
    }
    const info: RouterInfo = { vanjiRouter: true, queryOnly: true };
    await run(navigation.navigate(url.href, { history: opts.replace ? 'replace' : 'push', state: navigation.currentEntry?.getState(), info }));
  };

  const href = (name: string, params: Record<string, string | number> = {}): string => {
    const route = options.routes.find(r => r.name === name);
    if (!route) throw new Error(`[vanji-ui] route not found: ${name}`);
    return base + route.path.replace(/:(\w+)/g, (_, key: string) => encodeURIComponent(String(params[key] ?? '')));
  };

  const onPageHide = () => saveScroll(navigation?.currentEntry?.key, container());
  navigation?.addEventListener('navigate', onNavigate);
  window.addEventListener('pagehide', onPageHide);

  // 最初の表示（Navigation API は最初の読み込みでは navigate を出さない）。
  // リロード・別のページから戻ってきたときは、ページの中身が入ったあとで位置を戻す
  const first = initial;
  const activation = (navigation as { activation?: { navigationType?: NavigationType } } | undefined)?.activation?.navigationType;
  void resolve(new URL(location.href), { signal: first.signal, navigationType: activation, state: asState(navigation?.currentEntry?.getState()) }).then(() => {
    if (!first.signal.aborted && (activation === 'reload' || activation === 'traverse')) restoreAllScroll(navigation?.currentEntry?.key, container());
  });

  return {
    current,
    busy,
    navigate,
    setQuery,
    href,
    dispose: () => {
      disposed = true;
      initial?.abort();
      navigation?.removeEventListener('navigate', onNavigate);
      window.removeEventListener('pagehide', onPageHide);
    },
  };
}
