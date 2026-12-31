import { html } from '@hidemikimura/vanji';
import { gapValue } from '../../internal/layout';
import { cx, read, type Content, type MaybeReactive } from '../../internal/props';

export interface GridProps {
  /** 列の数（既定 1）。minColumnWidth があればそちらが優先。 */
  columns?: MaybeReactive<number>;
  /** 列の最小幅（'12rem' など）。幅に合わせて列の数が変わる。 */
  minColumnWidth?: MaybeReactive<string | undefined>;
  /** 間隔（4px の何倍か）。既定 4。 */
  gap?: MaybeReactive<number>;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const LENGTH = /^\d+(\.\d+)?(px|rem|em|ch|%)$/;

export const gridTemplate = (columns: number | undefined, minColumnWidth: string | undefined): string => {
  const min = minColumnWidth?.trim();
  if (min && LENGTH.test(min)) return `repeat(auto-fit, minmax(min(${min}, 100%), 1fr))`;
  const count = columns !== undefined && Number.isInteger(columns) && columns >= 1 ? columns : 1;
  return `repeat(${count}, minmax(0, 1fr))`;
};

/** 子を同じ間隔の格子に並べる。 */
export function Grid(props: GridProps = {}, children?: Content) {
  const style = () =>
    `grid-template-columns: ${gridTemplate(read(props.columns), read(props.minColumnWidth))}; gap: ${gapValue(read(props.gap))}`;
  return html`<div class=${cx('vj-grid grid', props.class)} style=${style()}>${read(children)}</div>`;
}
