import { html } from '@hidemikimura/vanji';
import { ariaInvalid, flag, optional, textFrameClass, TEXT_NATIVE, type ControlProps } from '../../internal/control';
import { checkHeld } from '../../internal/diagnostics';
import { cx, read, writeBack, type MaybeReactive } from '../../internal/props';

export interface TextareaProps extends Omit<ControlProps, 'labelledBy'> {
  /** 値。書き込めるシグナルを渡すと双方向。 */
  value?: MaybeReactive<string>;
  /** 空のときに薄く出す文言。 */
  placeholder?: MaybeReactive<string | undefined>;
  /** 読み取り専用（選択・コピーはでき、フォームでも送られる）。 */
  readonly?: MaybeReactive<boolean>;
  /** 最初の行数（既定 3）。 */
  rows?: number;
  /** 内容に合わせて高さを変える。 */
  autosize?: boolean;
  /** 最小の文字数。 */
  minlength?: number;
  /** 最大の文字数（それ以上は入力できない）。 */
  maxlength?: number;
  /** 入力のたび。 */
  onInput?: (value: string, event: Event) => void;
  /** 値が確定したとき（フォーカスが外れたとき）。 */
  onChange?: (value: string, event: Event) => void;
  /** 中の <textarea> を受け取る。 */
  ref?: (el: HTMLTextAreaElement) => void;
}

const valueOf = (event: Event): string => (event.target as HTMLTextAreaElement).value;

/** 複数行の入力欄。 */
export function Textarea(props: TextareaProps = {}) {
  const onInput = (event: Event) => {
    const value = valueOf(event);
    writeBack(props.value, value);
    props.onInput?.(value, event);
    checkHeld(props, { component: 'Textarea', prop: 'value', callbacks: 'onInput / onChange', source: props.value, next: value, handled: !!(props.onInput || props.onChange || props.name || props.ref), fixed: true });
  };
  const onChange = (event: Event) => props.onChange?.(valueOf(event), event);
  const ref = (el: HTMLTextAreaElement) => props.ref?.(el);
  return html`<div class=${textFrameClass(props, 'vj-textarea py-1.5')}>
    <textarea
      class=${cx(TEXT_NATIVE, props.autosize ? 'resize-none [field-sizing:content]' : 'resize-y')}
      id=${props.id ?? null}
      name=${props.name ?? null}
      rows=${props.rows ?? 3}
      .value=${read(props.value) ?? ''}
      placeholder=${optional(props.placeholder)}
      ?disabled=${flag(props.disabled)}
      ?readonly=${flag(props.readonly)}
      ?required=${flag(props.required)}
      minlength=${props.minlength ?? null}
      maxlength=${props.maxlength ?? null}
      aria-label=${optional(props.label)}
      aria-invalid=${ariaInvalid(props)}
      aria-describedby=${optional(props.describedBy)}
      ref=${ref}
      @input=${onInput}
      @change=${onChange}
    ></textarea>
  </div>`;
}
