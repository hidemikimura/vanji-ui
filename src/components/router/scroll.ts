const PREFIX = 'vj-router-scroll:';

interface SavedScroll {
  /** window の位置 */
  w: number;
  /** 内側の要素（scrollContainer）の位置 */
  c?: number;
}

const storage = (): Storage | undefined => {
  try {
    return globalThis.sessionStorage;
  } catch {
    return undefined;
  }
};

const read = (entryKey: string): SavedScroll | undefined => {
  try {
    const raw = storage()?.getItem(PREFIX + entryKey);
    return raw ? (JSON.parse(raw) as SavedScroll) : undefined;
  } catch {
    return undefined;
  }
};

/** 履歴のエントリーごとに、window と内側の要素のスクロール位置を保存する（リロードしても残るよう sessionStorage に）。 */
export function saveScroll(entryKey: string | undefined, container: Element | null): void {
  if (!entryKey) return;
  const saved: SavedScroll = { w: window.scrollY, c: container?.scrollTop };
  try {
    storage()?.setItem(PREFIX + entryKey, JSON.stringify(saved));
  } catch {
    // 保存できない環境（容量・プライベートブラウズの制限など）では復元しないだけ
  }
}

/** 内側の要素の位置を戻す。保存がなければ false。 */
export function restoreContainerScroll(entryKey: string | undefined, container: Element | null): boolean {
  const saved = entryKey ? read(entryKey) : undefined;
  if (!container || saved?.c === undefined) return false;
  container.scrollTop = saved.c;
  return true;
}

/** window と内側の要素の位置を戻す（リロード・別のページから戻ってきた最初の表示で使う）。 */
export function restoreAllScroll(entryKey: string | undefined, container: Element | null): void {
  const saved = entryKey ? read(entryKey) : undefined;
  if (!saved) return;
  window.scrollTo?.(0, saved.w);
  if (container && saved.c !== undefined) container.scrollTop = saved.c;
}
