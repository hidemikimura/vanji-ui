import { html, signal } from '@hidemikimura/vanji';
import { user } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { currentLocale, t } from '../../internal/i18n';
import { cx, pick, read, type MaybeReactive } from '../../internal/props';
import { initials } from './initials';

export type AvatarSize = 'sm' | 'md' | 'lg';
export type AvatarShape = 'circle' | 'square';

export interface AvatarProps {
  /** 人の名前。読み上げに使い、画像がないときは頭文字を出す。 */
  name?: MaybeReactive<string>;
  /** 画像の URL。読めないときは頭文字に戻る。 */
  src?: MaybeReactive<string | undefined>;
  /** 大きさ（sm 24px・md 32px・lg 40px。既定 md）。 */
  size?: AvatarSize;
  /** 形（既定 circle）。組織・プロジェクトは square。 */
  shape?: AvatarShape;
  /** 隣に名前が書いてあるときなど、読み上げない。 */
  decorative?: boolean;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const SIZES: Record<AvatarSize, string> = {
  sm: 'size-[var(--vj-avatar-size,calc(var(--vj-spacing)*6))] text-xs',
  md: 'size-[var(--vj-avatar-size,calc(var(--vj-spacing)*8))] text-sm',
  lg: 'size-[var(--vj-avatar-size,calc(var(--vj-spacing)*10))] text-base',
};
const SHAPES: Record<AvatarShape, string> = { circle: 'rounded-full', square: '[border-radius:var(--vj-avatar-radius,var(--vj-radius-md))]' };
const BASE =
  'relative inline-flex shrink-0 items-center justify-center overflow-hidden select-none font-medium leading-none bg-(--vj-avatar-bg,var(--vj-color-surface-accent-strong)) [color:var(--vj-avatar-text,var(--vj-color-text-accent))] [box-shadow:0_0_0_2px_var(--vj-avatar-ring,transparent)] outline outline-1 outline-transparent';

/** 人を画像か頭文字の小さな丸で示す。 */
export function Avatar(props: AvatarProps = {}) {
  const failedSrc = signal<string | undefined>(undefined);
  const name = () => (read(props.name) ?? '').trim();
  const hidden = () => props.decorative || !name();
  const content = () => {
    const src = read(props.src);
    if (src && failedSrc() !== src) return html`<img src=${src} alt="" class="size-full object-cover" @error=${() => failedSrc.set(src)} />`;
    const text = initials(name());
    return text ? html`<span aria-hidden="true">${text}</span>` : renderIcon(user, 'size-3/5');
  };
  return html`<span
    class=${cx('vj-avatar', BASE, SIZES[pick(props.size, SIZES, 'md')], SHAPES[pick(props.shape, SHAPES, 'circle')], props.class)}
    role=${hidden() ? null : 'img'}
    aria-label=${hidden() ? null : name()}
    aria-hidden=${hidden() ? 'true' : null}
  >${content()}</span>`;
}

export interface AvatarGroupProps {
  /** 並べる人（名前と、あれば画像の URL）。 */
  people: MaybeReactive<readonly { name: string; src?: string }[]>;
  /** 並べる最大の数。残りは「+N」になる（既定 5）。 */
  max?: number;
  /** アバターの大きさ（既定 md）。 */
  size?: AvatarSize;
  /** まとまりの名前（「担当者」など）。 */
  label?: string;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const MORE =
  'relative -ms-2 inline-flex shrink-0 items-center justify-center rounded-full font-medium leading-none bg-surface-sunken text-fg-secondary [box-shadow:0_0_0_2px_var(--vj-color-surface)]';

/** アバターを重ねて並べる。 */
export function AvatarGroup(props: AvatarGroupProps) {
  const max = props.max !== undefined && Number.isFinite(props.max) && props.max >= 1 ? Math.floor(props.max) : 5;
  const size = pick(props.size, SIZES, 'md');
  const people = () => read(props.people);
  const shown = () => people().slice(0, max);
  const moreLabel = () => {
    const rest = people().slice(max);
    const names = rest.map(p => p.name.trim()).filter(Boolean);
    if (!names.length) return t('avatarGroup.more', { count: rest.length });
    return t('avatarGroup.moreNames', { count: rest.length, names: new Intl.ListFormat(currentLocale(), { type: 'conjunction' }).format(names) });
  };
  return html`<div class=${cx('vj-avatar-group inline-flex items-center [&>*:not(:first-child)]:-ms-2 [&>.vj-avatar]:[--vj-avatar-ring:var(--vj-color-surface)]', props.class)} role=${props.label ? 'group' : null} aria-label=${props.label ?? null}>${shown().map(p => Avatar({ name: p.name, src: p.src, size }))}${people().length > max ? html`<span role="img" aria-label=${moreLabel()} title=${moreLabel()} class=${cx(MORE, SIZES[size])}><span aria-hidden="true">+${people().length - max}</span></span>` : null}</div>`;
}
