import { each, html } from '@hidemikimura/vanji';
import { chevronUpDown } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { ariaInvalid, flag, optional, textFrameClass, TEXT_AFFIX, TEXT_NATIVE, type ControlProps } from '../../internal/control';
import { checkHeld } from '../../internal/diagnostics';
import { t } from '../../internal/i18n';
import { cx, read, writeBack, type MaybeReactive } from '../../internal/props';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<ControlProps, 'labelledBy'> {
  /** 選んでいる値。書き込めるシグナルを渡すと双方向。 */
  value?: MaybeReactive<string>;
  /** 選択肢（{ value, label, disabled? } の配列）。 */
  options: MaybeReactive<readonly SelectOption[]>;
  /** 未選択のときの文言。true なら既定の「選択してください」。 */
  placeholder?: string | true;
  /** 選んだとき。 */
  onChange?: (value: string, event: Event) => void;
  /** 中の <select> を受け取る。 */
  ref?: (el: HTMLSelectElement) => void;
}

/** 選択肢から 1 つ選ぶ（ネイティブの <select> を使う）。 */
export function Select(props: SelectProps) {
  const options = (): readonly SelectOption[] => {
    const list = read(props.options);
    if (props.placeholder === undefined) return list;
    const label = props.placeholder === true ? t('select.placeholder') : props.placeholder;
    return [{ value: '', label, disabled: true }, ...list];
  };
  const onChange = (event: Event) => {
    const value = (event.target as HTMLSelectElement).value;
    writeBack(props.value, value);
    props.onChange?.(value, event);
    checkHeld(props, { component: 'Select', prop: 'value', callbacks: 'onChange', source: props.value, next: value, handled: !!(props.onChange || props.name || props.ref), fixed: true });
  };
  const ref = (el: HTMLSelectElement) => props.ref?.(el);
  return html`<div class=${textFrameClass(props, 'vj-select items-center pr-2')}>
    <select
      class=${cx(TEXT_NATIVE, 'h-full min-h-(--_h) appearance-none cursor-pointer pr-6 -my-px')}
      id=${props.id ?? null}
      name=${props.name ?? null}
      ?disabled=${flag(props.disabled)}
      ?required=${flag(props.required)}
      aria-label=${optional(props.label)}
      aria-invalid=${ariaInvalid(props)}
      aria-describedby=${optional(props.describedBy)}
      .value=${read(props.value) ?? ''}
      ref=${ref}
      @change=${onChange}
    >${each(options(), o => html`<option value=${read(o.value)} ?disabled=${o.disabled}>${read(o.label)}</option>`, { key: 'value' })}</select>
    <span class=${cx(TEXT_AFFIX, 'pointer-events-none -ml-6')}>${renderIcon(chevronUpDown, 'size-5')}</span>
  </div>`;
}
