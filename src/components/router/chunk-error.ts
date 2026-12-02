const KEY = 'vj-router-chunk-reload';

/** 動的 import の失敗（デプロイで古くなった画面がもう無いチャンクを読もうとした）か。 */
export const isChunkLoadError = (error: unknown): boolean =>
  error instanceof Error &&
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(error.message);

/**
 * 同じ URL で 1 回だけ、通常のページ遷移に切り替えて読み直す。もう試していれば false（無限に読み直さない）。
 */
export function recoverFromChunkError(url: URL): boolean {
  try {
    if (sessionStorage.getItem(KEY) === url.href) return false;
    sessionStorage.setItem(KEY, url.href);
  } catch {
    return false;
  }
  location.assign(url.href);
  return true;
}

/** 表示に成功したら、読み直しの印を消す。 */
export const clearChunkRecovery = (): void => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // 何もしない
  }
};
