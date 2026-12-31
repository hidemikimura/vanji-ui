import { html, signal, untrack } from '@hidemikimura/vanji';
import { Combobox } from '../components/combobox/combobox';
import { DateInput } from '../components/date-input/date-input';
import { Input } from '../components/input/input';
import { Select } from '../components/select/select';
import type { ControlProps } from '../internal/control';
import { isImeKey } from '../internal/keyboard';
import type { Content } from '../internal/props';
import { MAX_DAYS, MAX_TEXT, PERIODS, optionsOf, type FilterField, type Operand } from './model';
import { filterText } from './text';

export interface ValueEditorProps extends Pick<ControlProps, 'disabled' | 'invalid' | 'describedBy'> {
  /** いまの項目（選択肢は変わることがある）。 */
  field: () => FilterField;
  operand: Operand;
  /** 最初の値。 */
  initial: unknown;
  onChange: (value: unknown) => void;
  /** Enter を押したとき。 */
  onEnter: () => void;
}

/** 数値の欄の文字。空は「値なし」、読めない文字は誤りになるように NaN にする。 */
const toNumber = (text: string, event?: Event) => (text.trim() ? Number(text) : (event?.target as HTMLInputElement | null)?.validity?.badInput ? NaN : undefined);

/** 値の入力欄。項目か値の形が変わるたびに作り直す。打っている途中の文字（"1." など）は、ここで持つ。 */
export function ValueEditor(props: ValueEditorProps): Content {
  const { operand, initial, onChange } = props;
  const { min, max } = untrack(props.field);
  const options = () => optionsOf(props.field());
  const base = { disabled: props.disabled, invalid: props.invalid, describedBy: props.describedBy };
  const label = () => filterText('value');
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || isImeKey(event)) return;
    event.preventDefault();
    props.onEnter();
  };
  const numberInput = (name: () => string, start: unknown, change: (value: number | undefined) => void, range: { min?: number; max?: number }) =>
    Input({ ...base, ...range, label: name, type: 'number', step: 'any', value: signal(typeof start === 'number' && !Number.isNaN(start) ? String(start) : ''), onInput: (text, event) => change(toNumber(text, event)), onKeydown });

  switch (operand) {
    case 'none':
      return null;
    case 'text':
      return Input({ ...base, label, maxlength: MAX_TEXT, value: signal(typeof initial === 'string' ? initial : ''), onInput: onChange, onKeydown });
    case 'number':
      return numberInput(label, initial, onChange, { min, max });
    case 'days':
      return numberInput(label, initial, onChange, { min: 1, max: MAX_DAYS });
    case 'numbers': {
      const pair = signal<readonly unknown[]>(Array.isArray(initial) ? initial : [undefined, undefined]);
      const change = (index: number) => (value: number | undefined) => {
        pair.update(old => old.map((item, i) => (i === index ? value : item)));
        onChange(pair.peek());
      };
      return html`<div class="flex items-center gap-2">${numberInput(() => filterText('from'), pair.peek()[0], change(0), { min, max })}<span aria-hidden="true">〜</span>${numberInput(() => filterText('to'), pair.peek()[1], change(1), { min, max })}</div>`;
    }
    case 'date':
      return DateInput({ ...base, label, value: signal(typeof initial === 'string' ? initial : ''), onChange });
    case 'dates':
      return DateInput({ ...base, label, range: true, value: signal(Array.isArray(initial) ? initial.join('/') : ''), onChange: value => onChange(value ? value.split('/') : undefined) });
    case 'period':
      return Select({ ...base, label, placeholder: true, value: signal(typeof initial === 'string' ? initial : ''), options: () => PERIODS.map(value => ({ value, label: filterText(`period.${value}`) })), onChange });
    case 'option':
      return Select({ ...base, label, placeholder: true, value: signal(typeof initial === 'string' ? initial : ''), options, onChange });
    case 'options':
      return Combobox({ ...base, label, multiple: true, values: signal<readonly string[]>(Array.isArray(initial) ? (initial as string[]) : []), options, onChange: (_, values) => onChange(values) });
  }
}
