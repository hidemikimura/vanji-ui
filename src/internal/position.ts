export type Side = 'top' | 'bottom' | 'left' | 'right';
export type Align = 'start' | 'center' | 'end';
/** 'bottom-start' のような位置（揃えを省くと中央）。 */
export type Placement = Side | `${Side}-${Exclude<Align, 'center'>}`;

export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const MARGIN = 8;
const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

export const parsePlacement = (placement: Placement): { side: Side; align: Align } => {
  const [side, align] = placement.split('-') as [Side, Align | undefined];
  return { side, align: align ?? 'center' };
};

const alignOffset = (anchorStart: number, anchorSize: number, size: number, align: Align): number =>
  align === 'start' ? anchorStart : align === 'end' ? anchorStart + anchorSize - size : anchorStart + (anchorSize - size) / 2;

const at = (anchor: Box, float: { width: number; height: number }, side: Side, align: Align, gap: number) => {
  switch (side) {
    case 'top':
      return { top: anchor.top - float.height - gap, left: alignOffset(anchor.left, anchor.width, float.width, align) };
    case 'bottom':
      return { top: anchor.top + anchor.height + gap, left: alignOffset(anchor.left, anchor.width, float.width, align) };
    case 'left':
      return { top: alignOffset(anchor.top, anchor.height, float.height, align), left: anchor.left - float.width - gap };
    case 'right':
      return { top: alignOffset(anchor.top, anchor.height, float.height, align), left: anchor.left + anchor.width + gap };
  }
};

/**
 * 基準の要素の隣に、画面からはみ出さない位置を計算する（入らなければ反対側。どちらも入らなければ画面内に寄せる）。
 * 値は position: fixed の top / left。
 */
export function floatingPosition(
  anchor: Box,
  float: { width: number; height: number },
  placement: Placement,
  viewport: { width: number; height: number },
  gap = 4,
): { top: number; left: number; side: Side } {
  const { side, align } = parsePlacement(placement);
  const fits = (p: { top: number; left: number }) =>
    p.top >= MARGIN && p.left >= MARGIN && p.top + float.height <= viewport.height - MARGIN && p.left + float.width <= viewport.width - MARGIN;
  const fitsMainAxis = (p: { top: number; left: number }, s: Side) =>
    s === 'top' || s === 'bottom' ? p.top >= MARGIN && p.top + float.height <= viewport.height - MARGIN : p.left >= MARGIN && p.left + float.width <= viewport.width - MARGIN;
  const first = at(anchor, float, side, align, gap);
  const flipped = at(anchor, float, OPPOSITE[side], align, gap);
  const [chosen, chosenSide] = fits(first) || fitsMainAxis(first, side) ? [first, side] : fitsMainAxis(flipped, OPPOSITE[side]) ? [flipped, OPPOSITE[side]] : [first, side];
  const clamp = (value: number, size: number, max: number) => Math.min(Math.max(value, MARGIN), Math.max(MARGIN, max - size - MARGIN));
  return { top: clamp(chosen.top, float.height, viewport.height), left: clamp(chosen.left, float.width, viewport.width), side: chosenSide };
}

/** 浮かぶ要素（position: fixed）を基準の要素の隣に置く。 */
export function placeFloating(float: HTMLElement, anchor: Element, placement: Placement, gap = 4): void {
  const rect = anchor.getBoundingClientRect();
  const size = float.getBoundingClientRect();
  const pos = floatingPosition(rect, size, placement, { width: window.innerWidth, height: window.innerHeight }, gap);
  float.style.top = `${pos.top}px`;
  float.style.left = `${pos.left}px`;
  float.dataset.side = pos.side;
}
