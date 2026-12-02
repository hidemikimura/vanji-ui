/** 見出しのレベルを 1〜6 に丸める。 */
export const headingLevel = (level: number | undefined, fallback: number): number =>
  Math.min(6, Math.max(1, Math.round(level ?? fallback) || fallback));
