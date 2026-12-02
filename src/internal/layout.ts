/** gap の段階（4px の何倍か）を CSS の値にする。負や数でない値は 0。 */
export const gapValue = (gap: number | undefined, fallback = 4): string => {
  const steps = gap === undefined || !Number.isFinite(gap) || gap < 0 ? fallback : gap;
  return `calc(var(--vj-spacing) * ${steps})`;
};
