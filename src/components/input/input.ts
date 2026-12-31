import { html } from '@hidemikimura/vanji';
import { ariaInvalid, flag, optional, textFrameClass, TEXT_AFFIX, TEXT_NATIVE, type ControlProps } from '../../internal/control';
import { checkHeld } from '../../internal/diagnostics';
import { read, writeBack, type Content, type MaybeReactive } from '../../internal/props';

export interface InputProps extends Omit<ControlProps, 'labelledBy'> {
  /** 値。書き込めるシグナルを渡すと、入力に合わせて書き換わる（双方向）。 */
  value?: MaybeReactive<string>;
  /** 入力の種類（既定 text）。日付は DateInput を使う。 */
  type?: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number' | 'date' | 'time' | 'datetime-local' | 'month';
  /** 空のときに薄く出す文言。ラベルの代わりにはしない。 */
  placeholder?: MaybeReactive<string | undefined>;
  /** 読み取り専用（選択・コピーはでき、フォームでも送られる）。 */
  readonly?: MaybeReactive<boolean>;
  /** 最小値（ネイティブの min）。 */
  min?: string | number;
  /** 最大値（ネイティブの max）。 */
  max?: string | number;
  /** 刻み（ネイティブの step）。 */
  step?: string | number;
  /** 値の形の正規表現（ネイティブの pattern）。 */
  pattern?: string;
  /** 最小の文字数。 */
  minlength?: number;
  /** 最大の文字数（それ以上は入力できない）。 */
  maxlength?: number;
  /** 自動入力の種類（email・tel・postal-code など）。 */
  autocomplete?: string;
  /** 出すソフトウェアキーボードの種類（numeric など）。 */
  inputmode?: string;
  /** 入力欄の前の飾り（単位・アイコンなど）。 */
  prefix?: Content;
  /** 入力欄の後ろの飾り（単位・アイコンなど）。 */
  suffix?: Content;
  /** 入力のたび。 */
  onInput?: (value: string, event: Event) => void;
  /** 値が確定したとき（フォーカスが外れたときなど。ネイティブの change）。 */
  onChange?: (value: string, event: Event) => void;
  /** キーを押したとき。 */
  onKeydown?: (event: KeyboardEvent) => void;
  /** 中の <input> を受け取る（フォーカスを移すときなど）。 */
  ref?: (el: HTMLInputElement) => void;
}

const valueOf = (event: Event): string => (event.target as HTMLInputElement).value;

/** 1 行の入力欄。`Input({ value: name, placeholder: '山田 太郎' })` */
export function Input(props: InputProps = {}) {
  const onInput = (event: Event) => {
    const value = valueOf(event);
    writeBack(props.value, value);
    props.onInput?.(value, event);
    checkHeld(props, { component: 'Input', prop: 'value', callbacks: 'onInput / onChange', source: props.value, next: value, handled: !!(props.onInput || props.onChange || props.name || props.ref), fixed: true });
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
