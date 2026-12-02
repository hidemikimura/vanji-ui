import { pick, read, type MaybeReactive } from './props';

export type ControlSize = 'sm' | 'md' | 'lg';

/** フォーム部品に共通の props。Field の第 2 引数に渡される値（id・describedBy・invalid・required）をそのまま広げられる。 */
export interface ControlProps {
  /** 入力要素の id（Field の中では Field が渡す）。 */
  id?: string;
  /** フォームで送るときの名前。 */
  name?: string;
  /** 大きさ（既定 md）。 */
  size?: MaybeReactive<ControlSize>;
  /** 操作できなくする。 */
  disabled?: MaybeReactive<boolean>;
  /** 必須（required / aria-required）。見た目の「必須」は Field の required で出す。 */
  required?: MaybeReactive<boolean>;
  /** 入力に誤りがある見た目と aria-invalid。 */
  invalid?: MaybeReactive<boolean>;
  /** aria-describedby に入れる id（空白区切り）。 */
  describedBy?: MaybeReactive<string | undefined>;
  /** aria-labelledby（Field が group 系の部品に渡す）。 */
  labelledBy?: string;
  /** aria-label（見える名前がないとき）。 */
  label?: MaybeReactive<string | undefined>;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

export const flag = (value: MaybeReactive<boolean> | undefined): boolean => !!read(value);
export const optional = (value: MaybeReactive<string | undefined> | undefined): string | null => read(value) || null;
export const ariaInvalid = (props: ControlProps): string | null => (flag(props.invalid) ? 'true' : null);

const TEXT_VARS =
  '[--_bg:var(--vj-input-bg,var(--vj-color-surface))] [--_fg:var(--vj-input-fg,var(--vj-color-text))] [--_ph:var(--vj-input-placeholder,var(--vj-color-text-placeholder))] [--_ring:var(--vj-input-ring,var(--vj-color-ring-control))] [--_ring-focus:var(--vj-input-ring-focus,var(--vj-color-ring-focus))]';
const TEXT_INVALID = '[--_ring:var(--vj-input-ring-invalid,var(--vj-color-ring-invalid))] [--_ring-focus:var(--vj-input-ring-invalid,var(--vj-color-ring-invalid))]';
const TEXT_SIZES: Record<ControlSize, string> = {
  sm: '[--_h:var(--vj-input-height,var(--vj-control-height-sm))] [--_px:var(--vj-input-padding-x,calc(var(--vj-spacing)*2.5))] text-sm',
  md: '[--_h:var(--vj-input-height,var(--vj-control-height-md))] [--_px:var(--vj-input-padding-x,calc(var(--vj-spacing)*3))] text-sm',
  lg: '[--_h:var(--vj-input-height,var(--vj-control-height-lg))] [--_px:var(--vj-input-padding-x,calc(var(--vj-spacing)*3.5))] text-base',
};
const TEXT_BASE =
  'relative isolate flex w-full min-h-(--_h) gap-2 bg-(--_bg) text-(--_fg) px-(--_px) ring-1 ring-inset ring-(--_ring) focus-within:ring-2 focus-within:ring-(--_ring-focus) [border-radius:var(--vj-input-radius,var(--vj-radius-control))] outline outline-1 outline-transparent focus-within:outline-2 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:[box-shadow:var(--vj-input-shadow,var(--vj-shadow-sm))]';
const TEXT_DISABLED = 'cursor-not-allowed opacity-(--vj-opacity-disabled) bg-surface-sunken';

/** 入力欄の枠（input / textarea / select の外側）のクラス。 */
export const textFrameClass = (props: ControlProps, extra = ''): string =>
  [
    TEXT_BASE,
    TEXT_VARS,
    TEXT_SIZES[pick(read(props.size), TEXT_SIZES, 'md')],
    flag(props.invalid) ? TEXT_INVALID : '',
    flag(props.disabled) ? TEXT_DISABLED : '',
    extra,
    props.class ?? '',
  ]
    .filter(Boolean)
    .join(' ');

/** 枠の中のネイティブ要素のクラス。 */
export const TEXT_NATIVE = 'min-w-0 flex-1 bg-transparent p-0 outline-none placeholder:text-(--_ph) disabled:cursor-not-allowed';
/** 前後の飾り（prefix / suffix）のクラス。 */
export const TEXT_AFFIX = 'inline-flex shrink-0 items-center text-fg-muted';

/** チェックボックス・スイッチ・ラジオの文字の大きさ。 */
export const TOGGLE_TEXT: Record<ControlSize, string> = { sm: 'text-sm', md: 'text-sm', lg: 'text-base' };
export const toggleLabelClass = (props: ControlProps): string =>
  flag(props.disabled) ? 'cursor-not-allowed opacity-(--vj-opacity-disabled)' : 'cursor-pointer';
