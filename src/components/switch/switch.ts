import { html } from '@hidemikimura/vanji';
import { ariaInvalid, flag, optional, toggleLabelClass, TOGGLE_TEXT, type ControlProps, type ControlSize } from '../../internal/control';
import { checkHeld } from '../../internal/diagnostics';
import { cx, pick, read, writeBack, type Content, type MaybeReactive } from '../../internal/props';

export interface SwitchProps extends Omit<ControlProps, 'labelledBy'> {
  /** オンかどうか。書き込めるシグナルを渡すと双方向。 */
  checked?: MaybeReactive<boolean>;
  /** フォームで送る値（既定 on。オンのときだけ送られる）。 */
  value?: string;
  /** 切り替えたとき。 */
  onChange?: (checked: boolean, event: Event) => void;
}

const TRACK: Record<ControlSize, string> = { sm: 'h-5 w-9', md: 'h-6 w-11', lg: 'h-7 w-14' };
const THUMB: Record<ControlSize, string> = {
  sm: 'size-4 peer-checked:translate-x-4',
  md: 'size-5 peer-checked:translate-x-5',
  lg: 'size-6 peer-checked:translate-x-7',
};

/** すぐに効くオン・オフの切り替え。 */
export function Switch(props: SwitchProps = {}, children?: Content) {
  const size = () => pick(read(props.size), TRACK, 'md');
  const onChange = (event: Event) => {
    const checked = (event.target as HTMLInputElement).checked;
    writeBack(props.checked, checked);
    props.onChange?.(checked, event);
    checkHeld(props, { component: 'Switch', prop: 'checked', callbacks: 'onChange', source: props.checked, next: checked, handled: !!(props.onChange || props.name), fixed: true });
  };
  return html`<label class=${cx('vj-switch flex min-h-6 items-center gap-3', toggleLabelClass(props), props.class)}>
    <span class=${cx('relative inline-flex shrink-0', TRACK[size()])}>
      <input
        type="checkbox"
        role="switch"
        class="peer sr-only"
        id=${props.id ?? null}
        name=${props.name ?? null}
        value=${props.value ?? 'on'}
        .checked=${flag(props.checked)}
        ?disabled=${flag(props.disabled)}
        ?required=${flag(props.required)}
        aria-label=${optional(props.label)}
        aria-invalid=${ariaInvalid(props)}
        aria-describedby=${optional(props.describedBy)}
        @change=${onChange}
      />
      <span
        aria-hidden="true"
        class=${cx(
          'absolute inset-0 rounded-full bg-surface-track ring-1 ring-inset transition-colors peer-checked:bg-primary-600 peer-checked:ring-primary-600 outline outline-1 outline-transparent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus',
          flag(props.invalid) ? 'ring-invalid' : 'ring-line-control',
        )}
      ></span>
      <span
        aria-hidden="true"
        class=${cx(
          'pointer-events-none absolute top-0.5 left-0.5 rounded-full shadow-sm ring-1 ring-[color-mix(in_oklab,var(--vj-color-text)_12%,transparent)] [background-color:var(--vj-switch-thumb-bg,var(--vj-color-surface))] transition-transform motion-reduce:transition-none',
          THUMB[size()],
        )}
      ></span>
    </span>
    ${children === undefined ? null : html`<span class=${cx('select-none text-fg', TOGGLE_TEXT[size()])}>${read(children)}</span>`}
  </label>`;
}
