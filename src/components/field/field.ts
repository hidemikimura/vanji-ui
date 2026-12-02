import { html } from '@hidemikimura/vanji';
import { t } from '../../internal/i18n';
import { cx, read, uid, type Content, type MaybeReactive } from '../../internal/props';

/** Field が中の部品に渡す値。`Input({ ...f, value })` のように広げて使う。 */
export interface FieldControl {
  id: string;
  labelledBy: string;
  describedBy: () => string | undefined;
  invalid: () => boolean;
  required: boolean;
}

export interface FieldProps {
  /** ラベル（<label>）。 */
  label: Content;
  /** 補足の説明。 */
  hint?: Content;
  /** 誤りの文言。空文字なら出さない。computed を渡すと入力に合わせて変わる。 */
  error?: MaybeReactive<string | undefined>;
  /** 「必須」の印を出し、中の部品に required を渡す。 */
  required?: boolean;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

/**
 * ラベル・説明・誤りの文言を、中の部品に結び付ける。
 * `Field({ label: '名前', error: nameError }, f => Input({ ...f, value: name }))`
 */
export function Field(props: FieldProps, control: (field: FieldControl) => Content) {
  const id = uid('field');
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const error = () => read(props.error) || '';
  const describedBy = () => [props.hint ? hintId : '', error() ? errorId : ''].filter(Boolean).join(' ') || undefined;
  const field: FieldControl = {
    id,
    labelledBy: labelId,
    describedBy,
    invalid: () => !!error(),
    required: !!props.required,
  };
  return html`<div class=${cx('vj-field flex flex-col gap-1.5', props.class)}>
    <div class="flex items-baseline gap-2">
      <label id=${labelId} for=${id} class="text-sm font-medium text-fg">${props.label}</label>
      ${props.required ? html`<span class="text-xs text-fg-danger" aria-hidden="true">${t('field.required')}</span>` : null}
    </div>
    ${control(field)}
    ${props.hint ? html`<p id=${hintId} class="text-sm text-fg-muted">${props.hint}</p>` : null}
    <p id=${errorId} class="text-sm text-fg-danger" ?hidden=${!error()}>${error()}</p>
  </div>`;
}
