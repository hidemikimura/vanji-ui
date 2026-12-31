import { html } from '@hidemikimura/vanji';
import { gapValue } from '../../internal/layout';
import { cx, read, type Content, type MaybeReactive } from '../../internal/props';

export type StackDirection = 'vertical' | 'horizontal';
export type StackAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
export type StackJustify = 'start' | 'center' | 'end' | 'between';

export interface StackProps {
  /** 並べる向き（既定 vertical）。 */
  direction?: MaybeReactive<StackDirection>;
  /** 間隔（4px の何倍か）。2 = ボタンの並び、4 = フォームの項目、6 = まとまりの間。既定 4。 */
  gap?: MaybeReactive<number>;
  /** 並びと直角の向きのそろえ方（既定は stretch）。 */
  align?: StackAlign;
  /** 並びの向きのそろえ方（既定 start）。between で両端に分ける。 */
  justify?: StackJustify;
  /** 入りきらないとき折り返す（横の並びで使う）。 */
  wrap?: boolean;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const ALIGN: Record<StackAlign, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
  baseline: 'items-baseline',
};
const JUSTIFY: Record<StackJustify, string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
};

/** 子を同じ間隔で縦（または横）に並べる。 */
export function Stack(props: StackProps = {}, children?: Content) {
  const classes = () =>
    cx(
      'vj-stack flex',
      read(props.direction) === 'horizontal' ? 'flex-row' : 'flex-col',
      props.align && ALIGN[props.align],
      JUSTIFY[props.justify ?? 'start'],
      props.wrap && 'flex-wrap',
      props.class,
    );
  return html`<div class=${classes()} style=${`gap: ${gapValue(read(props.gap))}`}>${read(children)}</div>`;
}
