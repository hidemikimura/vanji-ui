import { html } from '@hidemikimura/vanji';
import { lookupIcon } from '../../icons/registry';
import { renderIcon } from '../../icons/render';
import type { IconDef } from '../../icons/types';
import { cx, pick, read, type MaybeReactive } from '../../internal/props';

export type IconSize = 'sm' | 'md' | 'lg' | 'xl';

export interface IconProps {
  /** registerIcons で登録した名前。 */
  name?: MaybeReactive<string>;
  /** アイコンの定義を直接渡す（登録しなくてよい）。 */
  icon?: IconDef;
  /** 大きさ（sm 16px・md 20px・lg 24px・xl 32px。既定 md）。 */
  size?: MaybeReactive<IconSize>;
  /** 意味のあるアイコンに付ける名前。なければ装飾として読み上げない。 */
  label?: MaybeReactive<string | undefined>;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const SIZES: Record<IconSize, string> = {
  sm: '[--_size:var(--vj-icon-size,1rem)]',
  md: '[--_size:var(--vj-icon-size,1.25rem)]',
  lg: '[--_size:var(--vj-icon-size,1.5rem)]',
  xl: '[--_size:var(--vj-icon-size,2rem)]',
};

/** アイコン。`Icon({ icon: home })` か、登録した名前で `Icon({ name: 'home' })`。 */
export function Icon(props: IconProps) {
  const svg = () => {
    const def = props.icon ?? lookupIcon(read(props.name) ?? '');
    return def ? renderIcon(def, 'block size-(--_size)') : null;
  };
  const label = () => read(props.label) || null;
  return html`<span
    class=${cx('vj-icon inline-flex shrink-0', SIZES[pick(read(props.size), SIZES, 'md')], props.class)}
    role=${label() ? 'img' : null}
    aria-label=${label()}
  >${svg()}</span>`;
}
