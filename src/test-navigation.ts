import type { NavigateEventLike, NavigationDestinationLike, NavigationEntryLike, NavigationInterceptOptionsLike, NavigationLike, NavigationResultLike, NavigationType } from './components/router/navigation-types';

interface FakeEntry extends NavigationEntryLike {
  readonly url: string;
  readonly state: unknown;
}

/**
 * テスト用の Navigation API（jsdom には無い）。ブラウザと同じく、リンクのクリック・navigate()・back()/forward() で
 * navigate イベントを出し、intercept された遷移は URL を変えて handler を待つ。intercept されなければ fullNavigations に残す。
 */
export class FakeNavigation extends EventTarget implements NavigationLike {
  entries: FakeEntry[];
  index = 0;
  /** intercept されなかった遷移（ブラウザならページごと読み込む）。 */
  readonly fullNavigations: string[] = [];
  /** 「戻る」を取り消せるか（ブラウザは、直前にページを操作していないと取り消させない）。 */
  traverseCancelable = true;
  private controller: AbortController | undefined;
  private counter = 0;

  constructor() {
    super();
    this.entries = [this.entry(location.href, undefined)];
    document.addEventListener('click', this.onClick);
  }

  get currentEntry(): FakeEntry {
    return this.entries[this.index];
  }

  navigate(url: string, options: { state?: unknown; info?: unknown; history?: 'auto' | 'push' | 'replace' } = {}): NavigationResultLike {
    const href = new URL(url, location.href).href;
    const type: NavigationType = options.history === 'replace' ? 'replace' : 'push';
    return this.run(type, this.entry(href, options.state), options.info, null);
  }

  back(): NavigationResultLike {
    return this.traverse(this.index - 1);
  }

  traverseTo(key: string, options: { info?: unknown } = {}): NavigationResultLike {
    return this.traverse(this.entries.findIndex(entry => entry.key === key), options.info);
  }

  forward(): NavigationResultLike {
    return this.traverse(this.index + 1);
  }

  reload(): NavigationResultLike {
    return this.run('reload', this.currentEntry, undefined, null);
  }

  dispose(): void {
    document.removeEventListener('click', this.onClick);
  }

  private traverse(to: number, info?: unknown): NavigationResultLike {
    if (to < 0 || to >= this.entries.length) throw new Error('no entry');
    return this.run('traverse', this.entries[to], info, null, to);
  }

  private entry(url: string, state: unknown): FakeEntry {
    const key = `k${++this.counter}`;
    return { key, url, state, getState: () => state };
  }

  private run(type: NavigationType, target: FakeEntry, info: unknown, source: Element | null, traverseTo?: number): NavigationResultLike {
    this.controller?.abort();
    const controller = new AbortController();
    this.controller = controller;
    const destination: NavigationDestinationLike = { url: target.url, key: target.key, getState: () => target.state };
    const from = new URL(location.href);
    const to = new URL(target.url);
    let intercept: NavigationInterceptOptionsLike | undefined;
    const event = Object.assign(new Event('navigate', { cancelable: type !== 'traverse' || this.traverseCancelable }), {
      navigationType: type,
      destination,
      canIntercept: to.origin === from.origin,
      hashChange: type === 'push' && to.hash !== '' && to.pathname === from.pathname && to.search === from.search,
      downloadRequest: source?.hasAttribute('download') ? (source.getAttribute('download') ?? '') : null,
      formData: null,
      info,
      signal: controller.signal,
      sourceElement: source,
      intercept: (options: NavigationInterceptOptionsLike = {}) => (intercept = options),
    }) as NavigateEventLike;
    this.dispatchEvent(event);
    if (event.defaultPrevented) {
      // ブラウザと同じく、取り消した遷移の Promise は AbortError になる
      const aborted = Promise.reject(new DOMException('cancelled', 'AbortError'));
      aborted.catch(() => undefined);
      return { committed: aborted, finished: aborted };
    }
    if (!intercept) {
      this.fullNavigations.push(target.url);
      const settled = Promise.resolve(undefined);
      return { committed: settled, finished: settled };
    }
    // 確定: 履歴と URL を更新する
    if (type === 'push') {
      this.entries = [...this.entries.slice(0, this.index + 1), target];
      this.index = this.entries.length - 1;
    } else if (type === 'replace') {
      this.entries = this.entries.map((e, i) => (i === this.index ? target : e));
    } else if (traverseTo !== undefined) {
      this.index = traverseTo;
    }
    history.replaceState(null, '', target.url);
    const finished = (intercept.handler?.() ?? Promise.resolve()).then(() => {
      if (controller.signal.aborted) throw new DOMException('aborted', 'AbortError');
    });
    finished.catch(() => undefined);
    return { committed: Promise.resolve(target), finished };
  }

  /** ブラウザと同じく、修飾キーなしの左クリックで、同じタブで開くリンクは navigate イベントになる。 */
  private onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
    if (!link || (link.target && link.target !== '_self')) return;
    event.preventDefault();
    this.run('push', this.entry(link.href, undefined), undefined, link);
  };
}

/** window.navigation に FakeNavigation を入れる。戻す関数を返す。 */
export function installFakeNavigation(): { navigation: FakeNavigation; uninstall: () => void } {
  const navigation = new FakeNavigation();
  Object.defineProperty(globalThis, 'navigation', { value: navigation, configurable: true, writable: true });
  return {
    navigation,
    uninstall: () => {
      navigation.dispose();
      delete (globalThis as { navigation?: unknown }).navigation;
    },
  };
}
