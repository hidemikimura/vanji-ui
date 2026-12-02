import { html } from '@hidemikimura/vanji';
import { check, minus } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { ariaInvalid, flag, optional, toggleLabelClass, TOGGLE_TEXT, type ControlProps, type ControlSize } from '../../internal/control';
import { cx, pick, read, writeBack, type Content, type MaybeReactive } from '../../internal/props';

export interface CheckboxProps extends Omit<ControlProps, 'labelledBy'> {
  /** チェックの状態。書き込めるシグナルを渡すと双方向。 */
  checked?: MaybeReactive<boolean>;
  /** 一部だけ選ばれている表示（すべて選択のチェックボックスなど）。 */
  indeterminate?: MaybeReactive<boolean>;
  /** フォームで送る値（既定 on。チェックしているときだけ送られる）。 */
  value?: string;
  /** 切り替えたとき。 */
  onChange?: (checked: boolean, event: Event) => void;
}

const BOX: Record<ControlSize, string> = { sm: 'size-3.5', md: 'size-4', lg: 'size-5' };
const MARK: Record<ControlSize, string> = { sm: 'size-2.5', md: 'size-3', lg: 'size-3.5' };
const CONTROL =
  'peer appearance-none rounded-sm bg-surface shadow-sm ring-1 ring-inset ring-line-control checked:bg-primary-600 checked:ring-primary-600 indeterminate:bg-primary-600 indeterminate:ring-primary-600 outline outline-1 outline-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed m-0';

/** チェックボックス。`Checkbox({ checked: agree }, '利用規約に同意する')` */
export function Checkbox(props: CheckboxProps = {}, children?: Content) {
  const size = () => pick(read(props.size), BOX, 'md');
  const onChange = (event: Event) => {
    const checked = (event.target as HTMLInputElement).checked;
    writeBack(props.checked, checked);
    props.onChange?.(checked, event);
  };
  const mark = () => {
    const icon = flag(props.indeterminate) ? minus : check;
    return renderIcon(icon, cx('pointer-events-none absolute inset-0 m-auto hidden text-fg-on-primary peer-checked:block peer-indeterminate:block', MARK[size()]));
  };
  return html`<label class=${cx('vj-checkbox flex min-h-6 items-start gap-2', toggleLabelClass(props), props.class)}>
    <span class=${cx('relative mt-[0.1875rem] inline-flex shrink-0', BOX[size()])}>
      <input
        type="checkbox"
        class=${cx(CONTROL, BOX[size()], flag(props.invalid) && 'ring-invalid')}
        id=${props.id ?? null}
        name=${props.name ?? null}
        value=${props.value ?? 'on'}
        .checked=${flag(props.checked)}
        .indeterminate=${flag(props.indeterminate)}
        ?disabled=${flag(props.disabled)}
        ?required=${flag(props.required)}
        aria-label=${optional(props.label)}
        aria-invalid=${ariaInvalid(props)}
        aria-describedby=${optional(props.describedBy)}
        @change=${onChange}
      />${mark()}
    </span>
    ${children === undefined ? null : html`<span class=${cx('select-none text-fg', TOGGLE_TEXT[size()])}>${read(children)}</span>`}
  </label>`;
}
