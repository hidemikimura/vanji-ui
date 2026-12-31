// Navigation API のうち、ルーターが使う部分の型（TypeScript 5.9 の lib.dom にはまだ無い）。
// グローバルの型は増やさず、ここだけで使う。

export type NavigationType = 'push' | 'replace' | 'reload' | 'traverse';

export interface NavigationEntryLike {
  readonly key: string;
  readonly url: string | null;
  getState(): unknown;
}

export interface NavigationDestinationLike {
  readonly url: string;
  readonly key: string;
  getState(): unknown;
}

export interface NavigationInterceptOptionsLike {
  handler?: () => Promise<void>;
  focusReset?: 'after-transition' | 'manual';
  scroll?: 'after-transition' | 'manual';
}

export interface NavigateEventLike extends Event {
  readonly navigationType: NavigationType;
  readonly destination: NavigationDestinationLike;
  readonly canIntercept: boolean;
  readonly hashChange: boolean;
  readonly downloadRequest: string | null;
  readonly formData: FormData | null;
  readonly info: unknown;
  readonly signal: AbortSignal;
  readonly sourceElement?: Element | null;
  intercept(options?: NavigationInterceptOptionsLike): void;
}

export interface NavigationResultLike {
  committed: Promise<unknown>;
  finished: Promise<unknown>;
}

export interface NavigationLike extends EventTarget {
  readonly currentEntry: NavigationEntryLike | null;
  navigate(url: string, options?: { state?: unknown; info?: unknown; history?: 'auto' | 'push' | 'replace' }): NavigationResultLike;
  traverseTo(key: string, options?: { info?: unknown }): NavigationResultLike;
}

/** ブラウザの window.navigation（無い環境では undefined）。 */
export const getNavigation = (): NavigationLike | undefined => (globalThis as { navigation?: NavigationLike }).navigation;
