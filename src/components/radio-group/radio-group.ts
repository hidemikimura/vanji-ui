import { each, html } from '@hidemikimura/vanji';
import { flag, optional, toggleLabelClass, TOGGLE_TEXT, type ControlProps, type ControlSize } from '../../internal/control';
import { checkHeld } from '../../internal/diagnostics';
import { cx, pick, read, uid, writeBack, type MaybeReactive } from '../../internal/props';

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps extends ControlProps {
  /** 選んでいる値。書き込めるシグナルを渡すと双方向。 */
  value?: MaybeReactive<string | undefined>;
  /** 選択肢（{ value, label, description?, disabled? } の配列）。 */
  options: MaybeReactive<readonly RadioOption[]>;
  /** 並べる向き（既定 vertical）。 */
  orientation?: 'vertical' | 'horizontal';
  /** 'segmented' はボタンを並べた見た目（表示の切り替えなど）。 */
  appearance?: 'default' | 'segmented';
  /** 選んだとき。 */
  onChange?: (value: string, event: Event) => void;
}

const DOT: Record<ControlSize, string> = { sm: 'size-3.5', md: 'size-4', lg: 'size-5' };
const SEGMENT: Record<ControlSize, string> = { sm: 'px-2.5 py-0.5 text-sm', md: 'px-3 py-1 text-sm', lg: 'px-4 py-1.5 text-base' };
const CIRCLE =
  'mt-[0.1875rem] inline-flex shrink-0 items-center justify-center rounded-full shadow-sm ring-1 ring-inset bg-surface ring-line-control peer-checked:bg-primary-600 peer-checked:ring-primary-600 peer-checked:[&>span]:visible outline outline-1 outline-transparent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus';
const SEGMENT_ITEM =
  'inline-flex items-center rounded-[calc(var(--vj-radius-control)-0.25rem)] text-fg-muted hover:text-fg peer-checked:bg-surface peer-checked:text-fg peer-checked:shadow-sm peer-checked:ring-1 peer-checked:ring-inset peer-checked:ring-line-control peer-checked:font-medium outline outline-1 outline-transparent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-focus';

/** 選択肢から 1 つ選ぶラジオボタンのまとまり（矢印キーで移動）。 */
export function RadioGroup(props: RadioGroupProps) {
  const name = props.name ?? uid('radio');
  const segmented = props.appearance === 'segmented';
  const size = () => pick(read(props.size), DOT, 'md');
  const onChange = (event: Event) => {
    const value = (event.target as HTMLInputElement).value;
    writeBack(props.value, value);
    props.onChange?.(value, event);
    checkHeld(props, { component: 'RadioGroup', prop: 'value', callbacks: 'onChange', source: props.value, next: value, handled: !!(props.onChange || props.name), fixed: true });
  };
  const groupClass = () =>
    cx(
      'vj-radio-group',
      segmented
        ? 'inline-flex flex-row gap-1 rounded-control bg-surface-sunken p-1'
        : cx('flex gap-2', props.orientation === 'horizontal' ? 'flex-row flex-wrap gap-x-6' : 'flex-col'),
      props.class,
    );
  const disabled = (option: RadioOption) => flag(props.disabled) || !!option.disabled;
  return html`<div
    role="radiogroup"
    class=${groupClass()}
    id=${props.id ?? null}
    aria-labelledby=${props.labelledBy ?? null}
    aria-label=${optional(props.label)}
    aria-describedby=${optional(props.describedBy)}
    aria-invalid=${flag(props.invalid) ? 'true' : null}
    aria-required=${flag(props.required) ? 'true' : null}
  >${each(read(props.options), o => html`<label class=${cx('relative flex items-start gap-2', toggleLabelClass({ disabled: disabled(o) }))}>
      <input
        type="radio"
        class="peer sr-only"
        name=${name}
        value=${read(o.value)}
        .checked=${read(props.value) === o.value}
        ?disabled=${disabled(o)}
        ?required=${flag(props.required)}
        @change=${onChange}
      />
      ${segmented
        ? html`<span class=${cx(SEGMENT_ITEM, SEGMENT[size()])}>${read(o.label)}</span>`
        : html`<span class=${cx(CIRCLE, DOT[size()])} aria-hidden="true"><span class="invisible size-1.5 rounded-full bg-fg-on-primary"></span></span><span class="flex flex-col"><span class=${cx('select-none text-fg', TOGGLE_TEXT[size()])}>${read(o.label)}</span>${o.description ? html`<span class="text-sm text-fg-muted">${read(o.description)}</span>` : null}</span>`}
    </label>`, { key: 'value' })}</div>`;
}
