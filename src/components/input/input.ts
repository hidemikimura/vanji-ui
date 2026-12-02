import { html } from '@hidemikimura/vanji';
import { ariaInvalid, flag, optional, textFrameClass, TEXT_AFFIX, TEXT_NATIVE, type ControlProps } from '../../internal/control';
import { read, writeBack, type Content, type MaybeReactive } from '../../internal/props';

export interface InputProps extends ControlProps {
  /** 値。書き込めるシグナルを渡すと、入力に合わせて書き換わる（双方向）。 */
  value?: MaybeReactive<string>;
  type?: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number' | 'date' | 'time' | 'datetime-local' | 'month';
  placeholder?: MaybeReactive<string | undefined>;
  readonly?: MaybeReactive<boolean>;
  min?: string | number;
  max?: string | number;
  step?: string | number;
  pattern?: string;
  minlength?: number;
  maxlength?: number;
  autocomplete?: string;
  inputmode?: string;
  prefix?: Content;
  suffix?: Content;
  onInput?: (value: string, event: Event) => void;
  onChange?: (value: string, event: Event) => void;
  onKeydown?: (event: KeyboardEvent) => void;
  ref?: (el: HTMLInputElement) => void;
}

const valueOf = (event: Event): string => (event.target as HTMLInputElement).value;

/** 1 行の入力欄。`Input({ value: name, placeholder: '山田 太郎' })` */
export function Input(props: InputProps = {}) {
  const onInput = (event: Event) => {
    const value = valueOf(event);
    writeBack(props.value, value);
    props.onInput?.(value, event);
  };
  const onChange = (event: Event) => props.onChange?.(valueOf(event), event);
  const onKeydown = (event: KeyboardEvent) => props.onKeydown?.(event);
  const ref = (el: HTMLInputElement) => props.ref?.(el);
  return html`<div class=${textFrameClass(props, 'vj-input items-center')}>
    ${props.prefix ? html`<span class=${TEXT_AFFIX}>${read(props.prefix)}</span>` : null}
    <input
      class=${TEXT_NATIVE}
      id=${props.id ?? null}
      name=${props.name ?? null}
      type=${props.type ?? 'text'}
      .value=${read(props.value) ?? ''}
      placeholder=${optional(props.placeholder)}
      ?disabled=${flag(props.disabled)}
      ?readonly=${flag(props.readonly)}
      ?required=${flag(props.required)}
      min=${props.min ?? null}
      max=${props.max ?? null}
      step=${props.step ?? null}
      pattern=${props.pattern ?? null}
      minlength=${props.minlength ?? null}
      maxlength=${props.maxlength ?? null}
      autocomplete=${props.autocomplete ?? null}
      inputmode=${props.inputmode ?? null}
      aria-label=${optional(props.label)}
      aria-invalid=${ariaInvalid(props)}
      aria-describedby=${optional(props.describedBy)}
      ref=${ref}
      @input=${onInput}
      @change=${onChange}
      @keydown=${onKeydown}
    />
    ${props.suffix ? html`<span class=${TEXT_AFFIX}>${read(props.suffix)}</span>` : null}
  </div>`;
}
