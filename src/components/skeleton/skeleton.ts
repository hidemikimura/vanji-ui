import { html } from '@hidemikimura/vanji';
import { cx } from '../../internal/props';

export interface SkeletonProps {
  /** text: 文章の行、rect: 四角、circle: 丸（アバターなど）。 */
  variant?: 'text' | 'rect' | 'circle';
  /** text の行の数（1〜20）。 */
  lines?: number;
  /** 幅（CSS の長さ）。 */
  width?: string;
  /** 高さ（CSS の長さ）。text では 1 行の高さ。 */
  height?: string;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const MAX_LINES = 20;
const SHAPE = 'block bg-surface-sunken motion-safe:animate-pulse';

/** 読み込み中に、あとから出る内容と同じ形の仮の面を出す（読み上げない）。 */
export function Skeleton(props: SkeletonProps = {}) {
  const style = [props.width && `--vj-skeleton-width: ${props.width}`, props.height && `--vj-skeleton-height: ${props.height}`].filter(Boolean).join('; ') || null;
  if (props.variant === 'rect' || props.variant === 'circle') {
    const shape =
      props.variant === 'circle'
        ? '[width:var(--vj-skeleton-width,2.5rem)] [height:var(--vj-skeleton-height,var(--vj-skeleton-width,2.5rem))] rounded-full'
        : '[width:var(--vj-skeleton-width,100%)] [height:var(--vj-skeleton-height,4rem)] [border-radius:var(--vj-radius-md)]';
    return html`<span class=${cx('vj-skeleton block', props.class)} style=${style} aria-hidden="true"><span class=${cx(SHAPE, shape)}></span></span>`;
  }
  const count = props.lines !== undefined && Number.isInteger(props.lines) ? Math.min(MAX_LINES, Math.max(1, props.lines)) : 1;
  const lines = Array.from({ length: count }, (_, i) =>
    html`<span class=${cx(SHAPE, '[height:var(--vj-skeleton-height,0.75rem)] [border-radius:var(--vj-radius-sm)]', count > 1 && i === count - 1 ? 'w-3/5' : 'w-full')}></span>`,
  );
  return html`<span class=${cx('vj-skeleton flex flex-col gap-2 [width:var(--vj-skeleton-width,100%)]', props.class)} style=${style} aria-hidden="true">${lines}</span>`;
}
